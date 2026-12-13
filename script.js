/* ==========================================================================
   HealthO Pro — Site Interactions
   ========================================================================== */
(function () {
    'use strict';

    /* ---------- Preloader ----------
       Dismissed as soon as the DOM is parsed. Waiting for 'load' would hold a
       blank screen until every image and third-party tag had finished. */
    var hidePreloader = function () {
        var pl = document.getElementById('preloader');
        if (pl) pl.classList.add('done');
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hidePreloader);
    } else {
        hidePreloader();
    }

    /* ---------- Lead source tracking ----------
       Remembers how the visitor arrived (UTM tags, ad click IDs, referrer) so
       every lead form can tell the CRM where the lead came from. First touch
       is kept for 90 days; last touch updates on every new campaign visit. */
    var leadSource = (function () {
        var KEY = 'ho_lead_src', TTL = 90 * 864e5;
        var store = {
            get: function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
            set: function (v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
        };
        var q = new URLSearchParams(location.search);
        var ref = document.referrer, refHost = '';
        try { refHost = ref ? new URL(ref).hostname.replace(/^www\./, '') : ''; } catch (e) { /* bad referrer */ }
        if (refHost === location.hostname.replace(/^www\./, '')) refHost = ''; // internal navigation

        var touch = null;
        var utm = {};
        ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) {
            if (q.get(k)) utm[k] = q.get(k).slice(0, 150);
        });
        var clickId = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid', 'li_fat_id'].filter(function (k) { return q.get(k); })[0];

        if (utm.utm_source || clickId) {
            touch = utm;
            if (clickId) {
                touch.click_id = clickId + ':' + q.get(clickId).slice(0, 200);
                if (!touch.utm_source) touch.utm_source = /^(gclid|gbraid|wbraid)$/.test(clickId) ? 'google' : clickId === 'fbclid' ? 'facebook' : clickId === 'msclkid' ? 'bing' : 'linkedin';
                if (!touch.utm_medium) touch.utm_medium = 'cpc';
            }
        } else if (refHost) {
            var search = /(^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia)\./.exec(refHost);
            var social = /(^|\.)(facebook|fb|instagram|linkedin|lnkd|t|twitter|x|youtube|whatsapp|pinterest|reddit|quora)\.(com|co|me|in)$/.exec(refHost);
            touch = search ? { utm_source: search[2], utm_medium: 'organic' }
                  : social ? { utm_source: social[2] === 'lnkd' ? 'linkedin' : social[2] === 't' ? 'twitter' : social[2], utm_medium: 'social' }
                  : { utm_source: refHost, utm_medium: 'referral' };
        }

        var saved = store.get(), now = Date.now();
        if (!saved.first || now - (saved.first.ts || 0) > TTL) {
            saved.first = touch || { utm_source: 'direct', utm_medium: 'none' };
            saved.first.ts = now;
            saved.first.landing = location.pathname + location.search;
            saved.first.referrer = ref.slice(0, 300);
        }
        if (touch) {
            saved.last = touch;
            saved.last.ts = now;
            saved.last.landing = location.pathname + location.search;
        }
        store.set(saved);
        if (!saved.last) saved.last = saved.first;

        /** Hidden fields sent with every lead form. */
        return function () {
            var f = saved.first, l = saved.last;
            return {
                lead_source: (l.utm_source || 'direct') + ' / ' + (l.utm_medium || 'none'),
                utm_source: l.utm_source || '',
                utm_medium: l.utm_medium || '',
                utm_campaign: l.utm_campaign || '',
                utm_term: l.utm_term || '',
                utm_content: l.utm_content || '',
                click_id: l.click_id || '',
                first_source: (f.utm_source || 'direct') + ' / ' + (f.utm_medium || 'none') + (f.utm_campaign ? ' / ' + f.utm_campaign : ''),
                landing_page: f.landing || '',
                referrer: f.referrer || '',
                form_page: location.pathname
            };
        };
    })();

    /* ---------- Visitor pop-up: leave people who already wrote to us alone ----------
       Set here, not in js/visitor-popup.js, because a lead can come from a page
       that does not load the pop-up (e.g. /contact). */
    var quietVisitorPopup = function () {
        try { localStorage.setItem('ho_vp_quiet', String(Date.now() + 90 * 864e5)); } catch (e) { /* storage blocked */ }
    };

    document.addEventListener('DOMContentLoaded', function () {

        /* ---------- Demo popup: details → pick a time → confirmed ----------
           Step 1 sends the lead to api/contact.php (CRM + team e-mail) in the
           background and moves on at once. Step 2 shows live slots from the CRM
           demo calendar (api/demo-booking.php), pre-loaded while the visitor
           types, and books in place. The CRM links the booking to the same lead
           (matched by e-mail / phone) and sends the calendar invite. */
        (function () {
            var modal = document.querySelector('.demo-modal');
            if (!modal) return;

            var API = '/api/demo-booking.php';
            var FALLBACK_URL = 'https://healtho.pro/book/demo';
            var STORE = 'ho_demo_lead';
            var INTEREST_TO_ORG = { 'HIMS': 'Hospital', 'LIMS': 'Laboratory', 'CIMS': 'Clinic', 'RIS / RIMS': 'Radiology Center' };
            var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

            var dlg = modal.querySelector('.dm');
            var f1 = modal.querySelector('[data-pane="1"]');
            var f2 = modal.querySelector('[data-pane="2"]');
            var p3 = modal.querySelector('[data-pane="3"]');
            var sub = modal.querySelector('[data-sub]');
            var daysEl = f2.querySelector('[data-days]');
            var timesEl = f2.querySelector('[data-times]');
            var pickedEl = f2.querySelector('[data-picked]');
            var bookBtn = f2.querySelector('button[type="submit"]');
            var pageInterest = modal.getAttribute('data-page-interest') || '';
            var lastFocused = null;

            var st = { step: 1, lead: null, slots: {}, page: null, loadedTo: '', day: '', slot: null, loading: null, loadedAt: 0, failed: false };

            /* ---- booking memory ----
               A confirmed booking is kept (localStorage + cookie) until the demo
               is over, so reopening the popup shows that booking instead of a
               fresh form. The CRM enforces one upcoming demo per e-mail/phone
               anyway — this just saves an honest visitor a confusing retry. */
            var BOOKED = 'ho_demo_booked';
            var readCookie = function (n) {
                var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)'));
                return m ? decodeURIComponent(m[1]) : '';
            };
            var getBooking = function () {
                var raw = '';
                try { raw = localStorage.getItem(BOOKED) || ''; } catch (e) { /* storage blocked */ }
                if (!raw) raw = readCookie(BOOKED);
                try {
                    var b = JSON.parse(raw || 'null');
                    return b && b.until > Date.now() ? b : null;
                } catch (e) { return null; }
            };
            var saveBooking = function (b) {
                var json = JSON.stringify(b);
                try { localStorage.setItem(BOOKED, json); } catch (e) { /* storage blocked */ }
                document.cookie = BOOKED + '=' + encodeURIComponent(json) + '; expires=' + new Date(b.until).toUTCString() + '; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
            };
            // CRM times are wall-clock in the calendar's zone (IST for this site).
            var slotMs = function (str) {
                var tz = (st.page && st.page.timezone) || 'Asia/Kolkata';
                return Date.parse(String(str).replace(' ', 'T') + (tz === 'Asia/Kolkata' ? '+05:30' : ''));
            };
            var digits = function (v) { return String(v || '').replace(/\D/g, '').slice(-10); };

            var esc = function (s) {
                return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
                    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
                });
            };
            var pad = function (n) { return (n < 10 ? '0' : '') + n; };
            var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
            var parseYmd = function (s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); };
            var addDays = function (s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
            var prettyDay = function (s) { var d = parseYmd(s); return WD[d.getDay()] + ', ' + d.getDate() + ' ' + MON[d.getMonth()]; };

            var status = function (form, type, msg) {
                var el = form.querySelector('.form-status');
                if (!el) return;
                el.className = 'form-status' + (msg ? ' show ' + (type === 'ok' ? 'ok' : 'bad') : '');
                el.innerHTML = msg || '';
            };

            /* ---- slots ---- */
            var loadSlots = function (from, to) {
                return fetch(API + '?from=' + from + '&to=' + to, { headers: { Accept: 'application/json' } })
                    .then(function (r) { return r.json(); })
                    .then(function (res) {
                        if (!res || !res.ok) throw new Error(res && res.error || 'unavailable');
                        if (res.page) st.page = res.page;
                        Object.keys(res.slots || {}).forEach(function (k) { st.slots[k] = res.slots[k]; });
                        st.loadedTo = to;
                        st.failed = false;
                        return res;
                    });
            };
            var prefetch = function (force) {
                // Slots go stale as people book; refresh after two minutes.
                if (!force && st.loading && Date.now() - st.loadedAt < 120000) return st.loading;
                var from = ymd(new Date());
                st.slots = {};
                st.loadedAt = Date.now();
                st.loading = loadSlots(from, addDays(from, 13)).catch(function (e) { st.failed = true; st.loading = null; throw e; });
                return st.loading;
            };

            var renderDays = function () {
                var today = ymd(new Date());
                var html = '';
                var firstFree = '';
                for (var d = today; d <= st.loadedTo; d = addDays(d, 1)) {
                    var list = st.slots[d] || [];
                    var date = parseYmd(d);
                    if (list.length && !firstFree) firstFree = d;
                    html += '<button type="button" class="dm-day" role="option" data-day="' + d + '"'
                        + (list.length ? '' : ' disabled') + ' aria-selected="' + (d === st.day) + '"'
                        + ' aria-label="' + prettyDay(d) + (list.length ? ', ' + list.length + ' slots' : ', no slots') + '">'
                        + '<small>' + (d === today ? 'Today' : WD[date.getDay()]) + '</small>'
                        + '<b>' + date.getDate() + '</b>'
                        + '<i>' + (list.length ? MON[date.getMonth()] : 'Full') + '</i></button>';
                }
                var last = st.page && st.page.last_date;
                if (!last || st.loadedTo < last) {
                    html += '<button type="button" class="dm-day dm-day--more" data-more><small>More</small><b>›</b><i>dates</i></button>';
                }
                daysEl.innerHTML = html;
                return firstFree;
            };

            var renderTimes = function () {
                var list = st.slots[st.day] || [];
                if (!list.length) {
                    timesEl.innerHTML = '<div class="dm-empty">No free slots on this day — try another date.</div>';
                    return;
                }
                var groups = { Morning: [], Afternoon: [], Evening: [] };
                list.forEach(function (s) {
                    var h = parseInt(s.time, 10);
                    groups[h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'].push(s);
                });
                var html = '';
                Object.keys(groups).forEach(function (g) {
                    if (!groups[g].length) return;
                    html += '<div class="dm-period">' + g + '</div><div class="dm-slots">';
                    groups[g].forEach(function (s) {
                        html += '<button type="button" class="dm-slot" data-start="' + esc(s.start) + '" aria-pressed="'
                            + (st.slot && st.slot.start === s.start) + '">' + esc(s.label) + '</button>';
                    });
                    html += '</div>';
                });
                var tz = (st.page && st.page.timezone) || 'Asia/Kolkata';
                html += '<p class="dm-tz">All times in ' + esc(tz === 'Asia/Kolkata' ? 'IST (India Standard Time)' : tz) + '</p>';
                timesEl.innerHTML = html;
            };

            var setPicked = function () {
                f2.querySelector('input[name="slot"]').value = st.slot ? st.slot.start : '';
                bookBtn.disabled = !st.slot;
                pickedEl.innerHTML = st.slot
                    ? '<b>' + esc(prettyDay(st.day)) + ' · ' + esc(st.slot.label) + '</b>' + esc(((st.page && st.page.duration) || 30) + ' min · ' + ((st.page && st.page.platform) || 'Online meeting'))
                    : 'Select a time slot above';
            };

            var selectDay = function (d) {
                st.day = d;
                daysEl.querySelectorAll('.dm-day').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-day') === d); });
                renderTimes();
            };

            var renderQuestions = function () {
                var box = f2.querySelector('[data-questions]');
                var qs = (st.page && st.page.questions) || [];
                box.innerHTML = qs.map(function (q, i) {
                    var input = q.type === 'textarea'
                        ? '<textarea name="q' + i + '" rows="2"' + (q.required ? ' required' : '') + '></textarea>'
                        : '<input type="text" name="q' + i + '"' + (q.required ? ' required' : '') + '>';
                    return '<div class="field"><label>' + esc(q.label) + (q.required ? ' <span class="req">*</span>' : '') + '</label>' + input + '</div>';
                }).join('');
                if (qs.some(function (q) { return q.required; })) f2.querySelector('.dm-more').open = true;
            };

            var showCalendar = function () {
                status(f2, '', '');
                timesEl.innerHTML = '<div class="dm-skel">' + new Array(10).join('<span></span>') + '</div>';
                daysEl.innerHTML = '';
                (st.loading || prefetch()).then(function () {
                    renderQuestions();
                    var first = renderDays();
                    if (!first) {
                        var hasMore = !(st.page && st.page.last_date) || st.loadedTo < st.page.last_date;
                        timesEl.innerHTML = '<div class="dm-empty">No free slots in the next two weeks'
                            + (hasMore ? ' — tap <b>More dates</b>.' : '.') + '<br>Or relax — our team will call you to fix a time.</div>';
                        return;
                    }
                    selectDay(st.day && st.slots[st.day] ? st.day : first);
                    var sel = daysEl.querySelector('[aria-selected="true"]');
                    if (sel) daysEl.scrollLeft = Math.max(0, sel.offsetLeft - daysEl.offsetLeft - 8);
                }).catch(function () {
                    daysEl.innerHTML = '';
                    timesEl.innerHTML = '<div class="dm-empty">We couldn\'t load the calendar just now.<br>'
                        + 'Your details are saved — our team will call you within one business day.<br>'
                        + '<a class="link-cyan" href="' + FALLBACK_URL + '" target="_blank" rel="noopener">Open the booking page →</a></div>';
                });
            };

            /* ---- steps ---- */
            var SUBS = {
                1: 'Tell us about you, then pick a time that suits you.',
                2: 'Pick a day and time — the invite reaches you instantly.',
                3: 'All set. See you at the demo!'
            };
            var go = function (n) {
                st.step = n;
                dlg.setAttribute('data-step', n);
                [f1, f2, p3].forEach(function (p, i) {
                    p.hidden = i + 1 !== n;
                    p.classList.toggle('dm-in', i + 1 === n);
                    p.scrollTop = 0;
                });
                modal.querySelectorAll('[data-dot]').forEach(function (li) {
                    var k = +li.getAttribute('data-dot');
                    li.classList.toggle('on', k === n);
                    li.classList.toggle('done', k < n || n === 3);
                });
                if (n === 2 && st.lead) {
                    sub.textContent = 'Hi ' + st.lead.first + '! ' + SUBS[2];
                } else {
                    sub.textContent = SUBS[n];
                }
                if (n === 2) showCalendar();
            };

            var reset = function () {
                st.slot = null; st.day = '';
                f2.reset();
                setPicked();
                status(f1, '', ''); status(f2, '', '');
                go(1);
            };

            /* ---- open / close ---- */
            var setInterest = function (val) {
                f1.querySelector('input[name="interest"]').value = val || '';
                var org = INTEREST_TO_ORG[val];
                if (!org) return;
                var r = f1.querySelector('input[name="orgType"][value="' + org + '"]');
                if (r && !f1.querySelector('input[name="orgType"]:checked')) r.checked = true;
            };

            var restore = function () {
                try {
                    var saved = JSON.parse(localStorage.getItem(STORE) || 'null');
                    if (!saved) return;
                    ['fullName', 'phone', 'email', 'company', 'position'].forEach(function (k) {
                        var el = f1.elements[k];
                        if (el && !el.value && saved[k]) el.value = saved[k];
                    });
                    if (saved.orgType && !f1.querySelector('input[name="orgType"]:checked')) {
                        var r = f1.querySelector('input[name="orgType"][value="' + saved.orgType + '"]');
                        if (r) r.checked = true;
                    }
                } catch (e) { /* storage blocked */ }
            };

            var openModal = function (interest) {
                lastFocused = document.activeElement;
                var booked = st.forOther ? null : getBooking();
                if (booked) {
                    showBooked(booked);
                } else {
                    if (st.step === 3) reset();
                    restore();
                    setInterest(interest);
                }
                var menu = document.getElementById('navMenu');
                var toggle = document.getElementById('navToggle');
                if (menu && menu.classList.contains('open')) {
                    menu.classList.remove('open');
                    if (toggle) toggle.classList.remove('open');
                    document.body.style.overflow = '';
                }
                modal.classList.add('open');
                document.body.classList.add('demo-open');
                if (!booked) prefetch().catch(function () { /* shown on step 2 */ });
                if (!booked && st.step === 1 && window.innerWidth > 600) {
                    var first = f1.querySelector('input:not([type="hidden"])');
                    // Phones: no auto-focus, so the keyboard doesn't cover the form on open.
                    setTimeout(function () { if (first && !first.value) first.focus(); }, 120);
                }
            };
            var closeModal = function () {
                modal.classList.remove('open');
                document.body.classList.remove('demo-open');
                if (lastFocused && lastFocused.focus) lastFocused.focus();
            };
            window.openDemoModal = openModal;

            modal.querySelector('.demo-modal__close').addEventListener('click', closeModal);
            modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
            });
            p3.querySelector('[data-close]').addEventListener('click', closeModal);
            f2.querySelector('[data-back]').addEventListener('click', function () { go(1); });

            // Intercept every demo trigger in the capture phase so neither the
            // smooth-scroll nor the mobile-menu handlers also fire.
            var DEMO_SELECTOR = '[data-demo], a[href="#demo"]';
            document.addEventListener('click', function (e) {
                var trigger = e.target.closest && e.target.closest(DEMO_SELECTOR);
                if (!trigger || modal.contains(trigger)) return;
                e.preventDefault();
                e.stopPropagation();
                openModal(trigger.getAttribute('data-demo-interest') || pageInterest);
            }, true);

            /* ---- step 1: lead ---- */
            f1.addEventListener('change', function (e) {
                if (e.target.name === 'orgType') {
                    f1.querySelector('input[name="interest"]').value = e.target.getAttribute('data-interest') || '';
                    e.target.closest('.field').classList.remove('error');
                }
            });
            [f1, f2].forEach(function (f) {
                f.addEventListener('input', function (e) {
                    var field = e.target.closest('.field');
                    if (field) field.classList.remove('error');
                });
            });

            f1.addEventListener('submit', function (e) {
                e.preventDefault();
                var v = function (n) { return (f1.elements[n].value || '').trim(); };
                var checks = {
                    fullName: v('fullName').length >= 2,
                    position: v('position').length >= 2,
                    phone: v('phone').replace(/\D/g, '').length >= 7,
                    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))
                };
                var bad = null;
                Object.keys(checks).forEach(function (k) {
                    var field = f1.elements[k].closest('.field');
                    field.classList.toggle('error', !checks[k]);
                    if (!checks[k] && !bad) bad = f1.elements[k];
                });
                var org = f1.querySelector('input[name="orgType"]:checked');
                f1.querySelector('.dm-org').classList.toggle('error', !org);
                if (!org && !bad) bad = f1.querySelector('input[name="orgType"]');
                if (bad) { bad.focus(); return; }

                st.lead = {
                    name: v('fullName'), first: v('fullName').replace(/^(dr\.?|mr\.?|mrs\.?|ms\.?)\s+/i, '').split(/\s+/)[0],
                    phone: v('phone'), email: v('email'), company: v('company'), position: v('position'), orgType: org.value
                };
                var prev = getBooking();
                if (prev && !st.forOther && ((prev.email && prev.email.toLowerCase() === st.lead.email.toLowerCase()) || (prev.phone && prev.phone === digits(st.lead.phone)))) {
                    showBooked(prev);
                    return;
                }
                try { localStorage.setItem(STORE, JSON.stringify({ fullName: st.lead.name, phone: st.lead.phone, email: st.lead.email, company: st.lead.company, position: st.lead.position, orgType: org.value })); } catch (err) { /* storage blocked */ }

                // Capture the lead now — even if they never pick a slot, sales can call.
                var key = [st.lead.name, st.lead.phone, st.lead.email, st.lead.orgType, st.lead.company, st.lead.position].join('|');
                if (st.sentKey !== key) {
                    st.sentKey = key;
                    var data = new FormData(f1);
                    var src = leadSource();
                    Object.keys(src).forEach(function (k) { if (!data.has(k)) data.append(k, src[k]); });
                    // lead_ref = the CRM lead just created; the booking is attached to it.
                    st.leadRef = fetch('/api/contact.php', { method: 'POST', body: data, keepalive: true })
                        .then(function (r) { return r.json(); })
                        .then(function (res) { return (res && res.lead_ref) || ''; })
                        .catch(function () { return ''; /* booking then matches / creates the lead */ });
                    var interest = data.get('interest') || '';
                    if (window.fbq) window.fbq('track', 'Lead', { content_name: interest });
                    if (window.gtag) window.gtag('event', 'generate_lead', { interest: interest, form: 'demo_popup' });
                    quietVisitorPopup();
                }
                go(2);
            });

            /* ---- step 2: slot ---- */
            daysEl.addEventListener('click', function (e) {
                var b = e.target.closest('.dm-day');
                if (!b || b.disabled) return;
                if (b.hasAttribute('data-more')) {
                    b.disabled = true;
                    b.querySelector('b').textContent = '…';
                    var from = addDays(st.loadedTo, 1);
                    var x = daysEl.scrollLeft;
                    loadSlots(from, addDays(from, 13)).then(function () {
                        var hadDay = st.day;
                        var first = renderDays();
                        daysEl.scrollLeft = x;
                        if (!hadDay && first) selectDay(first); else if (hadDay) selectDay(hadDay);
                        var next = daysEl.querySelector('[data-day="' + from + '"]');
                        if (next) daysEl.scrollTo({ left: next.offsetLeft - daysEl.offsetLeft - 8, behavior: 'smooth' });
                    }).catch(function () { b.disabled = false; b.querySelector('b').textContent = '›'; });
                    return;
                }
                selectDay(b.getAttribute('data-day'));
            });
            f2.querySelectorAll('[data-scroll]').forEach(function (b) {
                b.addEventListener('click', function () {
                    daysEl.scrollBy({ left: +b.getAttribute('data-scroll') * 296, behavior: 'smooth' });
                });
            });
            timesEl.addEventListener('click', function (e) {
                var b = e.target.closest('.dm-slot');
                if (!b) return;
                var start = b.getAttribute('data-start');
                st.slot = (st.slots[st.day] || []).filter(function (s) { return s.start === start; })[0] || null;
                timesEl.querySelectorAll('.dm-slot').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
                setPicked();
                status(f2, '', '');
            });

            f2.addEventListener('submit', function (e) {
                e.preventDefault();
                if (!st.slot || !st.lead) return;
                var missing = null;
                f2.querySelectorAll('[data-questions] [required]').forEach(function (q) {
                    var ok = q.value.trim() !== '';
                    q.closest('.field').classList.toggle('error', !ok);
                    if (!ok && !missing) missing = q;
                });
                if (missing) { f2.querySelector('.dm-more').open = true; missing.focus(); return; }

                var data = new FormData(f2);
                data.append('name', st.lead.name);
                data.append('email', st.lead.email);
                data.append('phone', st.lead.phone);
                data.append('company', st.lead.company || st.lead.orgType);
                data.append('position', st.lead.position);
                var label = bookBtn.innerHTML;
                bookBtn.disabled = true;
                bookBtn.innerHTML = 'Booking…';

                // Wait (briefly) for step 1's lead so the demo lands on that lead.
                var leadRef = Promise.race([st.leadRef || Promise.resolve(''), new Promise(function (r) { setTimeout(function () { r(''); }, 8000); })]);
                leadRef.then(function (ref) {
                    if (ref) data.append('lead_ref', ref);
                    return fetch(API, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
                })
                    .then(function (r) { return r.json(); })
                    .then(function (res) {
                        if (res && res.ok) { done(res.meeting || {}); return; }
                        if (res && res.already_booked) {
                            if (res.already_booked.can_reschedule && st.slot) askMove(res.already_booked);
                            else showBooked({ first: st.lead.first, when: res.already_booked.label, email: '' }, res.error);
                            return;
                        }
                        if (res && res.rate_limited) {
                            status(f2, 'bad', esc(res.error));
                            return;
                        }
                        if (res && res.slot_gone) {
                            st.slot = null; setPicked();
                            status(f2, 'bad', 'Someone just took that slot — please pick another time.');
                            prefetch(true).then(function () { renderDays(); selectDay(st.slots[st.day] ? st.day : (Object.keys(st.slots).sort()[0] || st.day)); });
                            return;
                        }
                        throw new Error(res && res.error);
                    })
                    .catch(function (err) {
                        status(f2, 'bad', esc(err && err.message || 'Booking failed.') + ' <a class="link-cyan" href="' + FALLBACK_URL + '" target="_blank" rel="noopener">Book on our calendar page →</a>');
                    })
                    .finally(function () { bookBtn.innerHTML = label; bookBtn.disabled = !st.slot; });
            });

            /* ---- step 3: confirmed ---- */
            /* b: { first, email, when, duration, platform, host, ref, ics_url, manage_url, fresh }
               note: shown instead of the usual line (e.g. the CRM's "already booked" message). */
            var setAskMode = function (on) {
                p3.querySelector('[data-tick]').hidden = on;
                p3.querySelector('[data-ask-ico]').hidden = !on;
                p3.querySelector('[data-move]').hidden = !on;
                p3.querySelector('[data-close]').hidden = on;
                if (on) {
                    p3.querySelector('[data-ticket]').innerHTML = '';
                    p3.querySelector('[data-actions]').innerHTML = '';
                    p3.querySelector('[data-other]').hidden = true;
                }
            };

            var showBooked = function (b, note) {
                setAskMode(false);
                var rows = [['When', b.when ? b.when + ' IST' : ''], ['Duration', b.duration ? b.duration + ' minutes' : ''],
                    ['Where', b.platform || ''], ['With', b.host || ''], ['Ref', b.ref || '']];
                p3.querySelector('[data-done-title]').textContent = b.fresh
                    ? 'You\'re booked, ' + b.first + '!'
                    : 'You already have a demo booked' + (b.first ? ', ' + b.first : '') + '!';
                p3.querySelector('[data-done-text]').innerHTML = note ? esc(note)
                    : b.fresh ? 'A calendar invite with the joining link is on its way to <b>' + esc(b.email) + '</b>.'
                    : 'Need a different time? Reschedule it below — no need to book again.';
                p3.querySelector('[data-ticket]').innerHTML = rows.filter(function (r) { return r[1]; }).map(function (r) {
                    return '<div><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>';
                }).join('');
                var acts = '';
                if (b.ics_url) acts += '<a class="btn btn-primary" href="' + esc(b.ics_url) + '">Add to calendar</a>';
                if (b.manage_url) acts += '<a class="btn btn-outline" href="' + esc(b.manage_url) + '" target="_blank" rel="noopener">Reschedule / cancel</a>';
                p3.querySelector('[data-actions]').innerHTML = acts;
                p3.querySelector('[data-other]').hidden = !!b.fresh;
                go(3);
                if (!b.fresh) sub.textContent = 'Your demo is already scheduled.';
            };

            var done = function (m) {
                var startMs = slotMs(m.start_time || (st.slot && st.slot.start));
                var dur = m.duration || (st.page && st.page.duration) || 30;
                var b = {
                    first: st.lead.first, email: st.lead.email, phone: digits(st.lead.phone),
                    when: st.slot ? prettyDay(st.day) + ' · ' + st.slot.label : m.start_time,
                    duration: dur, platform: m.platform || (st.page && st.page.platform) || 'Online meeting',
                    host: m.host || 'A HealthO Pro specialist', ref: m.reference || '',
                    ics_url: m.ics_url || '', manage_url: m.manage_url || '',
                    // Remembered until the demo is over (fallback: a day).
                    until: (startMs || Date.now() + 864e5) + dur * 60000
                };
                saveBooking(b);
                st.forOther = false;
                b.fresh = true;
                showBooked(b);
                if (window.fbq) window.fbq('track', 'Schedule');
                if (window.gtag) window.gtag('event', 'book_demo', { slot: st.slot && st.slot.start });
                st.loading = null; // the booked slot is gone from the feed
            };

            /* ---- "We found your demo — move it to the slot you picked?" ---- */
            var askMove = function (existing) {
                st.moveFrom = existing;
                setAskMode(true);
                p3.querySelector('[data-done-title]').textContent = 'We found your demo, ' + st.lead.first + '!';
                p3.querySelector('[data-done-text]').textContent = 'You already have a demo scheduled. Would you like to move it to the time you just picked?';
                p3.querySelector('[data-move-from]').textContent = existing.label + ' IST';
                p3.querySelector('[data-move-to]').textContent = prettyDay(st.day) + ' · ' + st.slot.label + ' IST';
                status(p3.querySelector('[data-move]'), '', '');
                go(3);
                sub.textContent = 'One click and your demo moves — no new booking needed.';
                p3.querySelector('[data-move-yes]').focus();
            };

            p3.querySelector('[data-move-no]').addEventListener('click', function () {
                showBooked({ first: st.lead.first, when: st.moveFrom.label, email: '' },
                    'No problem — your demo stays as it is. Use the link in your invite e-mail if you need to change it later.');
            });

            p3.querySelector('[data-move-yes]').addEventListener('click', function () {
                var yes = this, box = p3.querySelector('[data-move]'), label = yes.innerHTML;
                var data = new FormData();
                data.append('action', 'reschedule');
                data.append('name', st.lead.name);
                data.append('email', st.lead.email);
                data.append('phone', st.lead.phone);
                data.append('slot', st.slot.start);
                yes.disabled = true;
                yes.innerHTML = 'Moving…';
                // The visitor's lead, so the moved demo shows in its Demos tab.
                Promise.race([st.leadRef || Promise.resolve(''), new Promise(function (r) { setTimeout(function () { r(''); }, 8000); })])
                    .then(function (ref) {
                        if (ref) data.append('lead_ref', ref);
                        return fetch(API, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
                    })
                    .then(function (r) { return r.json(); })
                    .then(function (res) {
                        if (!res || !res.ok) {
                            if (res && res.slot_gone) {
                                // That slot went meanwhile: back to the picker.
                                st.slot = null; setPicked(); go(2);
                                status(f2, 'bad', 'That slot was just taken — pick another time and we\'ll move your demo there.');
                                return;
                            }
                            throw new Error(res && res.error);
                        }
                        var m = res.meeting || {};
                        var startMs = slotMs(m.start_time || st.slot.start);
                        var dur = m.duration || 30;
                        var b = {
                            first: st.lead.first, email: st.lead.email, phone: digits(st.lead.phone),
                            when: prettyDay(st.day) + ' · ' + st.slot.label, duration: dur,
                            platform: m.platform || (st.page && st.page.platform) || 'Online meeting',
                            host: m.host || 'A HealthO Pro specialist', ref: m.reference || '',
                            until: (startMs || Date.now() + 864e5) + dur * 60000
                        };
                        saveBooking(b);
                        showBooked(b, 'Your demo has been moved. An updated invite is on its way to ' + st.lead.email + '.');
                        p3.querySelector('[data-done-title]').textContent = 'Rescheduled, ' + st.lead.first + '!';
                        p3.querySelector('[data-other]').hidden = true;
                        sub.textContent = 'All set. See you at the demo!';
                        if (window.gtag) window.gtag('event', 'reschedule_demo', { slot: st.slot.start });
                        st.loading = null;
                    })
                    .catch(function (err) {
                        status(box, 'bad', esc(err && err.message || 'Could not move your demo.'));
                    })
                    .finally(function () { yes.disabled = false; yes.innerHTML = label; });
            });

            // A colleague may book their own demo — with their own e-mail/phone.
            p3.querySelector('[data-other]').addEventListener('click', function () {
                st.forOther = true;
                st.sentKey = '';
                reset();
                f1.reset();
                f1.querySelector('input[name="fullName"]').focus();
            });
        })();

        /* ---------- Organization Type ⇄ Interested In ----------
           Picking one fills the other on any lead form (page or popup), but
           only while that other field is empty or was filled this way — a
           choice the visitor made by hand is never overwritten. */
        (function () {
            var ORG_TO_INTEREST = {
                'Hospital': 'HIMS',
                'Laboratory': 'LIMS',
                'Clinic': 'CIMS',
                'Radiology Center': 'RIS / RIMS',
                'Other': ['Multiple / Not sure', 'General Enquiry']
            };
            var INTEREST_TO_ORG = { 'HIMS': 'Hospital', 'LIMS': 'Laboratory', 'CIMS': 'Clinic', 'RIS / RIMS': 'Radiology Center' };

            var fill = function (sel, wanted) {
                if (!sel || (sel.value && !sel.hasAttribute('data-auto'))) return;
                wanted = [].concat(wanted || []);
                for (var i = 0; i < sel.options.length; i++) {
                    if (sel.options[i].value && wanted.indexOf(sel.options[i].value) !== -1) {
                        sel.selectedIndex = i;
                        sel.setAttribute('data-auto', '');
                        return;
                    }
                }
            };

            document.addEventListener('change', function (e) {
                var sel = e.target;
                if (!sel.form || (sel.name !== 'orgType' && sel.name !== 'interest')) return;
                sel.removeAttribute('data-auto');
                if (sel.name === 'orgType') {
                    fill(sel.form.querySelector('select[name="interest"]'), ORG_TO_INTEREST[sel.value]);
                } else {
                    fill(sel.form.querySelector('select[name="orgType"]'), INTEREST_TO_ORG[sel.value]);
                }
            });
        })();

        /* ---------- Sticky navbar shadow ---------- */
        var navbar = document.getElementById('navbar');
        var onScroll = function () {
            if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 20);
            var tt = document.getElementById('toTop');
            if (tt) tt.classList.toggle('show', window.scrollY > 500);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        /* ---------- Mobile nav toggle ---------- */
        var toggle = document.getElementById('navToggle');
        var menu = document.getElementById('navMenu');
        if (toggle && menu) {
            toggle.addEventListener('click', function () {
                var open = menu.classList.toggle('open');
                toggle.classList.toggle('open', open);
                document.body.style.overflow = open ? 'hidden' : '';
            });
            menu.querySelectorAll('a').forEach(function (a) {
                a.addEventListener('click', function () {
                    if (!a.closest('.has-drop') || window.innerWidth > 860) {
                        menu.classList.remove('open');
                        toggle.classList.remove('open');
                        document.body.style.overflow = '';
                    }
                });
            });
        }

        /* ---------- Mobile dropdown expand ---------- */
        document.querySelectorAll('.nav-item.has-drop > .nav-link').forEach(function (link) {
            link.addEventListener('click', function (e) {
                if (window.innerWidth <= 860) {
                    e.preventDefault();
                    link.closest('.nav-item').classList.toggle('open');
                }
            });
        });

        /* ---------- Scroll reveal ---------- */
        var reveals = document.querySelectorAll('.reveal');
        if ('IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (en) {
                    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
            reveals.forEach(function (el) { io.observe(el); });
        } else {
            reveals.forEach(function (el) { el.classList.add('in'); });
        }

        /* ---------- Sticky pricing control bar: condense once it docks under the nav ---------- */
        var pricingBar = document.getElementById('pricingBar');
        if (pricingBar) {
            var navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 76;
            var syncBar = function () {
                pricingBar.classList.toggle('stuck', pricingBar.getBoundingClientRect().top <= navH + 1);
            };
            window.addEventListener('scroll', syncBar, { passive: true });
            window.addEventListener('resize', syncBar);
            syncBar();
        }

        /* ---------- Animated counters ---------- */
        var counters = document.querySelectorAll('[data-count]');
        var animate = function (el) {
            var target = parseFloat(el.getAttribute('data-count'));
            var suffix = el.getAttribute('data-suffix') || '';
            var prefix = el.getAttribute('data-prefix') || '';
            var dec = (target % 1 !== 0) ? 1 : 0;
            var start = 0, dur = 1600, t0 = null;
            var step = function (ts) {
                if (!t0) t0 = ts;
                var p = Math.min((ts - t0) / dur, 1);
                var eased = 1 - Math.pow(1 - p, 3);
                var val = (start + (target - start) * eased).toFixed(dec);
                el.textContent = prefix + Number(val).toLocaleString('en-IN') + suffix;
                if (p < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        };
        if ('IntersectionObserver' in window && counters.length) {
            var cio = new IntersectionObserver(function (entries) {
                entries.forEach(function (en) {
                    if (en.isIntersecting) { animate(en.target); cio.unobserve(en.target); }
                });
            }, { threshold: 0.5 });
            counters.forEach(function (c) { cio.observe(c); });
        }

        /* ---------- Dynamic pricing plans (served by the secure /plans proxy) ----------
           Pricing is configured only in the SaaS admin. plans.php fetches it server-side
           (the API key never reaches the browser) and returns plans grouped by HIMS/LIMS/CIMS.
           We rebuild the same .price-card markup the calculator already binds to, so the
           billing toggle, user scaler, GST and savings keep working untouched. */
        var PLAN_CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg>';

        function planEsc(s) {
            return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
            });
        }

        /* ---------- Sale offers (SaaS admin ▸ SaaS ▸ Sale Offer) ----------
           An offer is a live, time-boxed discount. plans.php already returns the
           discounted per-user price in price_* and the untouched list price in list_*,
           so the calculator needs no special casing — the offer layer only adds the
           urgency furniture: banner, countdowns, ribbons and the strike-through. */
        var OFFERS = {
            list: [],          // banner-eligible offers, strongest first
            skewMs: 0,         // server clock - browser clock, so countdowns can't be faked/skewed
            reloading: false
        };

        // Accent palette per theme name (mirrors the choices in the SaaS admin). Every piece
        // of offer furniture — banner gradient, card border, ribbon, coupon, savings row —
        // is derived from ONE entry, so an offer never mixes two accent colours.
        //   g1/g2 = banner gradient · solid = ribbon & borders · tint/ink = soft chips
        var OFFER_THEMES = {
            amber:  { g1: '#F59E0B', g2: '#EA580C', solid: '#D97706', tint: '#FEF3C7', ink: '#92400E', rgb: '217,119,6' },
            red:    { g1: '#EF4444', g2: '#B91C1C', solid: '#DC2626', tint: '#FEE2E2', ink: '#B91C1C', rgb: '220,38,38' },
            green:  { g1: '#10B981', g2: '#047857', solid: '#059669', tint: '#D1FAE5', ink: '#047857', rgb: '5,150,105' },
            cyan:   { g1: '#00B4D8', g2: '#0369A1', solid: '#0284C7', tint: '#E0F2FE', ink: '#075985', rgb: '2,132,199' },
            navy:   { g1: '#1E3D7B', g2: '#0C1F45', solid: '#1E3D7B', tint: '#E7ECF7', ink: '#122B5C', rgb: '30,61,123' },
            purple: { g1: '#7C3AED', g2: '#4C1D95', solid: '#7C3AED', tint: '#EDE9FE', ink: '#5B21B6', rgb: '124,58,237' }
        };

        function offerTheme(name) { return OFFER_THEMES[name] || OFFER_THEMES.amber; }

        // The CSS custom properties every offer element reads.
        function offerThemeVars(t) {
            return '--of-accent:' + t.solid + '; --of-tint:' + t.tint + '; --of-ink:' + t.ink
                + '; --of-glow:rgba(' + t.rgb + ',.28); --of-line:rgba(' + t.rgb + ',.35);';
        }

        function offerNow() { return Date.now() + OFFERS.skewMs; }

        // Remaining time as parts, or null once the offer has ended.
        function offerRemaining(endsTs) {
            var ms = (Number(endsTs) * 1000) - offerNow();
            if (!(ms > 0)) return null;
            return {
                d: Math.floor(ms / 86400000),
                h: Math.floor(ms / 3600000) % 24,
                m: Math.floor(ms / 60000) % 60,
                s: Math.floor(ms / 1000) % 60
            };
        }

        function pad2(n) { return (n < 10 ? '0' : '') + n; }

        // The offer that should headline a given product tab: group-specific beats
        // site-wide, then the admin's priority order (plans.php sorts by priority).
        function offerForGroup(groupKey) {
            var scoped = null, global = null;
            OFFERS.list.forEach(function (o) {
                var keys = o.group_keys || [];
                if (keys.length) {
                    if (!scoped && keys.indexOf(groupKey) !== -1) scoped = o;
                } else if (!global) {
                    global = o;
                }
            });
            return scoped || global;
        }

        var COUPON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 12a2 2 0 0 1 2-2V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v3a2 2 0 0 1 0 4v3a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-3a2 2 0 0 1-2-2Z"/><path d="M13 5v14" stroke-dasharray="2 3"/></svg>';
        var CLOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
        var FIRE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2s5 4.5 5 9a5 5 0 0 1-10 0c0-1.6.6-2.9 1.3-3.9C8.9 8.6 9.6 9.4 10 10c0-2.7 2-6.4 2-8Z"/><path d="M7 17a5 5 0 0 0 10 0"/></svg>';

        function buildCountdown(endsTs, dark) {
            if (!endsTs) return '';
            return ''
                + '<div class="offer-countdown" data-offer-ends="' + planEsc(endsTs) + '">'
                +   '<span class="offer-countdown-lbl">Ends in</span>'
                +   '<div class="oc-unit"><b data-oc="d">00</b><span>Days</span></div>'
                +   '<div class="oc-unit"><b data-oc="h">00</b><span>Hrs</span></div>'
                +   '<div class="oc-unit"><b data-oc="m">00</b><span>Min</span></div>'
                +   '<div class="oc-unit oc-sec"><b data-oc="s">00</b><span>Sec</span></div>'
                + '</div>';
        }

        function buildOfferBanner(offer) {
            var t = offerTheme(offer.theme);
            var style = '--ob-1:' + t.g1 + '; --ob-2:' + t.g2 + '; --ob-ink:' + t.ink + ';';

            // Scarcity meter. The caption stays short because the urgency note beside it
            // already carries the message — no "12 slots left" twice.
            var meter = '';
            if (offer.seats_total && offer.seats_left !== null && offer.seats_left !== undefined) {
                var total = Number(offer.seats_total), left = Math.max(0, Number(offer.seats_left));
                var taken = total > 0 ? Math.max(0, Math.min(100, Math.round(((total - left) / total) * 100))) : 0;
                meter = '<div class="offer-meter">'
                    + '<div class="offer-meter-head"><span>' + taken + '% claimed</span><span>' + left + ' of ' + total + ' left</span></div>'
                    + '<div class="offer-meter-bar"><div class="offer-meter-fill" style="width:' + taken + '%;"></div></div>'
                    + '</div>';
            }

            var note = offer.urgency_note
                ? '<div class="offer-note">' + FIRE_SVG + '<span>' + planEsc(offer.urgency_note) + '</span></div>' : '';

            var coupon = offer.coupon_code
                ? '<button type="button" class="offer-coupon offer-copy" data-code="' + planEsc(offer.coupon_code) + '">'
                    + COUPON_SVG + '<span class="offer-coupon-lbl">Code</span>'
                    + '<span class="offer-copy-text">' + planEsc(offer.coupon_code) + '</span></button>' : '';

            var countdown = (offer.show_countdown && offer.ends_ts) ? buildCountdown(offer.ends_ts) : '';

            return ''
                + '<div class="offer-banner" style="' + style + '" data-offer-id="' + planEsc(offer.id) + '">'
                +   '<div class="offer-main">'
                +     '<div class="offer-tags">'
                +       '<span class="offer-badge"><span class="offer-dot"></span>' + planEsc(offer.badge || 'Limited Time') + '</span>'
                +       (offer.discount_label ? '<span class="offer-save">' + planEsc(offer.discount_label) + '</span>' : '')
                +     '</div>'
                +     (offer.headline ? '<div class="offer-headline">' + planEsc(offer.headline) + '</div>' : '')
                +     (offer.subtext ? '<div class="offer-sub">' + planEsc(offer.subtext) + '</div>' : '')
                +     ((note || meter) ? '<div class="offer-facts">' + note + meter + '</div>' : '')
                +   '</div>'
                +   '<div class="offer-side">'
                +     (countdown ? '<div class="offer-side-row">' + countdown + '</div>' : '')
                +     (coupon ? '<div class="offer-side-row">' + coupon + '</div>' : '')
                +   '</div>'
                + '</div>';
        }

        // Show the banner belonging to the product tab currently in view.
        function renderOfferBanner(groupKey) {
            var mount = document.getElementById('offerBanner');
            if (!mount) return;
            var offer = OFFERS.list.length ? offerForGroup(groupKey) : null;
            if (!offer || (offer.ends_ts && !offerRemaining(offer.ends_ts))) {
                mount.innerHTML = '';
                return;
            }
            mount.innerHTML = buildOfferBanner(offer);
            tickOfferCountdowns();
        }

        // One timer drives every countdown on the page (banner + cards).
        function tickOfferCountdowns() {
            var expired = false;

            document.querySelectorAll('.offer-countdown[data-offer-ends]').forEach(function (el) {
                var r = offerRemaining(el.getAttribute('data-offer-ends'));
                if (!r) { expired = true; return; }
                var set = function (k, v) {
                    var n = el.querySelector('[data-oc="' + k + '"]');
                    if (n) n.textContent = v;
                };
                set('d', pad2(r.d)); set('h', pad2(r.h)); set('m', pad2(r.m)); set('s', pad2(r.s));
            });

            document.querySelectorAll('.plan-offer-ends[data-offer-ends]').forEach(function (el) {
                var r = offerRemaining(el.getAttribute('data-offer-ends'));
                var txt = el.querySelector('b');
                if (!r) { expired = true; if (txt) txt.textContent = 'ended'; return; }
                if (!txt) return;
                txt.textContent = r.d > 0
                    ? (r.d + 'd ' + pad2(r.h) + 'h ' + pad2(r.m) + 'm')
                    : (pad2(r.h) + ':' + pad2(r.m) + ':' + pad2(r.s));
            });

            // An offer that runs out while the page is open must not keep selling:
            // pull fresh pricing once (list prices come back automatically).
            if (expired && !OFFERS.reloading) {
                OFFERS.reloading = true;
                setTimeout(function () { location.reload(); }, 1500);
            }
        }
        setInterval(tickOfferCountdowns, 1000);

        // Copy a coupon code (banner chip and per-card chip share this handler).
        document.addEventListener('click', function (e) {
            var btn = e.target && e.target.closest ? e.target.closest('.offer-copy') : null;
            if (!btn) return;
            e.preventDefault();
            var code = btn.getAttribute('data-code') || '';
            var label = btn.querySelector('.offer-copy-text');
            var flash = function () {
                if (!label) return;
                var prev = label.getAttribute('data-code-label') || label.textContent;
                label.setAttribute('data-code-label', prev);
                label.textContent = 'Copied!';
                setTimeout(function () { label.textContent = prev; }, 1600);
            };
            var fallback = function () {
                try {
                    var ta = document.createElement('textarea');
                    ta.value = code; ta.style.position = 'fixed'; ta.style.opacity = '0';
                    document.body.appendChild(ta); ta.select();
                    document.execCommand('copy'); document.body.removeChild(ta);
                } catch (err) {}
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code).then(flash, function () { fallback(); flash(); });
            } else { fallback(); flash(); }
        });

        // Prices are rendered with Indian digit grouping so the headline figure and the
        // struck-through list price read as one set (₹12,000 next to ₹9,000, not ₹9000).
        function planNum(v) {
            var n = Number(v);
            return isNaN(n) ? planEsc(v) : planEsc(n.toLocaleString('en-IN'));
        }

        // The money box is written to be skimmed, not read: one plain multiplication, the
        // monthly total, then the single amount actually charged. GST stays deliberately
        // small — it is flagged, and the with-GST figure sits in fine print so it can never
        // be mistaken for the price itself.
        function buildPlanCalc(cur) {
            return ''
                + '<div class="plan-calc">'
                +   '<div class="calc-row">'
                +     '<span class="calc-row-label"><b class="calc-users">1</b> users &times; ' + cur + '<b class="calc-per-user">0</b> each'
                +       '<span class="calc-min-note">min <b class="calc-min">0</b></span></span>'
                +     '<span class="calc-row-note">a month</span>'
                +   '</div>'
                +   '<div class="calc-row calc-row-sum">'
                +     '<span class="calc-row-label">All users together</span>'
                +     '<span class="calc-row-value">' + cur + '<b class="calc-base">0</b> <span class="calc-row-note">a month</span></span>'
                +   '</div>'
                +   '<div class="calc-offer-row"><span class="calc-offer-label">Sale discount</span><span>&minus; ' + cur + '<span class="calc-offer-saving">0</span></span></div>'
                +   '<div class="calc-pay">'
                +     '<div class="calc-pay-label">You pay</div>'
                +     '<div class="calc-pay-amount">' + cur + '<span class="calc-pay-value">0</span></div>'
                +     '<div class="calc-pay-freq">one payment &middot; covers <b class="calc-months">12</b> months</div>'
                +     '<div class="calc-gst-note">+ 18% GST <span class="calc-gst-total">(' + cur + '<span class="calc-with-gst">0</span> in total)</span></div>'
                +     '<div class="calc-savings-row"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg><span>You save ' + cur + '<span class="calc-savings">0</span> a year<span class="calc-savings-note"></span></span></div>'
                +   '</div>'
                + '</div>';
        }

        function buildPlanCard(group, plan, cur) {
            var tierKey = String(plan.tier || 'plan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
            var id = 'plan-' + group + '-' + (tierKey || 'plan');
            var py = plan.price_year, ph = plan.price_half, pq = plan.price_quarter;
            var offer = plan.offer || null;

            // A cycle is "on sale" when the SaaS attached an offer to that cycle. A percentage
            // offer already discounted the per-user price (so the card can strike the list
            // rate); a flat offer is a fixed amount off the cycle total, applied by the
            // calculator — exactly how the invoice applies it.
            var listOf = { year: plan.list_year, half: plan.list_half, quarter: plan.list_quarter };
            var priceOf = { year: py, half: ph, quarter: pq };
            var offerIdOf = { year: plan.offer_year, half: plan.offer_half, quarter: plan.offer_quarter };
            var isFlat = !!(offer && offer.discount_type === 'flat');
            var flatAmount = isFlat ? Number(offer.discount_value || 0) : 0;
            var onSale = {};
            ['year', 'half', 'quarter'].forEach(function (c) {
                onSale[c] = !!(offer && offerIdOf[c] != null);
            });

            // The headline quotes a per-user-per-MONTH rate, so every price on the card —
            // headline, struck-through "was", and the calculator's first line — is the same
            // number, and the tiers compare as 999 / 1,199 / 1,499 instead of five-digit
            // cycle totals. The amount actually charged is spelled out by the calculator.
            var CARD_MONTHS = { year: 12, half: 6, quarter: 4 };
            var perMonth = function (v, cycle) {
                var n = Number(v);
                return isNaN(n) ? v : Math.round(n / (CARD_MONTHS[cycle] || 12));
            };

            // Struck-through reference price, also per month. During a sale it is this
            // cycle's own list price; otherwise it falls back to the dearest rate the plan
            // really sells — which is what makes the longer cycle look like the deal it is.
            var strikeFor = function (cycle) {
                if (onSale[cycle] && !isFlat && listOf[cycle] != null && Number(listOf[cycle]) > Number(priceOf[cycle])) {
                    var pct = Math.round((1 - Number(priceOf[cycle]) / Number(listOf[cycle])) * 100);
                    return '<span class="plan-was">' + cur + planNum(perMonth(listOf[cycle], cycle)) + '</span>'
                        + (pct > 0 ? '<span class="plan-off" data-plan-off>Save ' + pct + '%</span>' : '');
                }
                if (cycle !== 'year') return '';
                // Only a cycle the plan really sells (its own active package) may be used as
                // the struck-through "before" price — a price copied from another cycle is
                // not an offer the customer could have taken. Both sides are monthly rates,
                // so a 4-monthly package and a yearly one compare like for like.
                var origCycle = plan.native_quarter ? 'quarter' : (plan.native_half ? 'half' : null);
                if (!origCycle || py == null) return '';
                var origMonthly = perMonth(origCycle === 'quarter' ? pq : ph, origCycle);
                var yearMonthly = perMonth(py, 'year');
                return (Number(origMonthly) > Number(yearMonthly))
                    ? '<span class="plan-was">' + cur + planNum(origMonthly) + '</span>' : '';
            };

            // One cycle's headline: was-price on its own line (so the rate never has to
            // share a row and wrap), then the big monthly rate.
            var priceLine = function (cycle, price) {
                var was = strikeFor(cycle);
                return (was ? '<div class="plan-price-was">' + was + '</div>' : '')
                    + '<span class="cur">' + cur + '</span>'
                    + '<span class="amt">' + planNum(perMonth(price, cycle)) + '</span>'
                    + '<span class="per">/ user / month</span>';
            };

            var offerStyle = offer ? offerThemeVars(offerTheme(offer.theme)) : '';
            var offerTag = offer
                ? '<span class="plan-offer-tag">' + planEsc(offer.discount_label || 'Sale') + '</span>' : '';
            var offerEnds = (offer && offer.ends_ts)
                ? '<div class="plan-offer-ends" data-offer-ends="' + planEsc(offer.ends_ts) + '">' + CLOCK_SVG
                    + '<span>Offer ends in <b>—</b></span></div>' : '';
            var offerCoupon = (offer && offer.coupon_code)
                ? '<button type="button" class="plan-coupon offer-copy" data-code="' + planEsc(offer.coupon_code) + '">'
                    + COUPON_SVG + '<span>Use code <span class="offer-copy-text">' + planEsc(offer.coupon_code) + '</span></span></button>' : '';
            var featuredCls = plan.featured ? ' featured' : '';
            var btnCls = plan.featured ? 'btn-primary' : 'btn-outline';
            var signupYear = plan.signup_year || plan.signup_half || plan.signup_quarter || 'contact';
            var signupHalf = plan.signup_half || plan.signup_year || plan.signup_quarter || 'contact';
            var signupQuarter = plan.signup_quarter || plan.signup_half || plan.signup_year || 'contact';
            // Features may be plain strings (legacy) or objects {name, desc} from the
            // improved plans API. Show the namesake name; attach the description as a
            // tooltip when present. Order and visibility are already handled by the API.
            var features = (plan.features || []).map(function (f) {
                var name = (f && typeof f === 'object') ? (f.name || '') : f;
                var desc = (f && typeof f === 'object') ? (f.desc || '') : '';
                // A custom feature the admin marked with *asterisks* in Smart Plans.
                var hi = !!(f && typeof f === 'object' && f.highlight);
                var titleAttr = desc ? ' title="' + planEsc(desc) + '"' : '';
                var cls = hi ? ' class="feat-hi"' : '';
                return '<li' + cls + titleAttr + '><span class="ck">' + PLAN_CHECK_SVG + '</span><span>' + planEsc(name) + '</span></li>';
            }).join('');

            return ''
                + '<div id="' + id + '" class="price-card' + featuredCls + '"'
                +   (offerStyle ? ' style="' + offerStyle + '"' : '') + '>'
                +   offerTag
                +   '<div class="plan-name">' + planEsc(plan.tier) + '</div>'
                +   '<div class="plan-desc">' + planEsc(plan.desc) + '</div>'
                +   '<div class="plan-price" style="display:flex; flex-direction:column; align-items:flex-start;">'
                +     '<div data-year>' + priceLine('year', py) + '</div>'
                +     '<div data-half style="display:none;">' + priceLine('half', ph) + '</div>'
                +     '<div data-quarter style="display:none;">' + priceLine('quarter', pq) + '</div>'
                +   '</div>'
                +   offerEnds
                +   '<div class="plan-users">'
                +     '<select class="user-select" data-base="' + planEsc(plan.base_users || 1) + '" data-price-year="' + planEsc(py) + '" data-price-half="' + planEsc(ph) + '" data-price-quarter="' + planEsc(pq) + '"'
                +       ' data-list-year="' + planEsc(plan.list_year != null ? plan.list_year : py) + '"'
                +       ' data-list-half="' + planEsc(plan.list_half != null ? plan.list_half : ph) + '"'
                +       ' data-list-quarter="' + planEsc(plan.list_quarter != null ? plan.list_quarter : pq) + '"'
                +       ' data-native-year="' + (plan.native_year ? 1 : 0) + '" data-native-half="' + (plan.native_half ? 1 : 0) + '" data-native-quarter="' + (plan.native_quarter ? 1 : 0) + '"'
                +       ' data-sale-year="' + (onSale.year ? 1 : 0) + '" data-sale-half="' + (onSale.half ? 1 : 0) + '" data-sale-quarter="' + (onSale.quarter ? 1 : 0) + '"'
                +       ' data-flat-off="' + planEsc(flatAmount) + '"></select>'
                +   '</div>'
                +   buildPlanCalc(cur)
                +   offerCoupon
                +   (features ? '<details class="plan-feats"><summary>See all ' + plan.features.length + ' features</summary>'
                +     '<ul class="checks">' + features + '</ul></details>' : '')
                +   '<a href="' + planEsc(signupYear) + '" class="btn ' + btnCls + ' btn-block plan-signup" data-signup-year="' + planEsc(signupYear) + '" data-signup-half="' + planEsc(signupHalf) + '" data-signup-quarter="' + planEsc(signupQuarter) + '">⚡ Sign Up Now</a>'
                +   '<button type="button" class="plan-share" data-share="' + planEsc(signupYear) + '" data-share-year="' + planEsc(signupYear) + '" data-share-half="' + planEsc(signupHalf) + '" data-share-quarter="' + planEsc(signupQuarter) + '" style="margin-top:10px; width:100%; background:none; border:none; cursor:pointer; color:var(--cyan-dark); font-weight:700; font-size:0.85rem; display:inline-flex; align-items:center; justify-content:center; gap:6px;">'
                +     '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>'
                +     '<span class="plan-share-text">Share plan link</span>'
                +   '</button>'
                + '</div>';
        }

        // Visible diagnostic box: show the REAL reason a panel is empty instead of blank space.
        function planErrorHtml(title, detail) {
            return '<div style="grid-column:1/-1; padding:26px; text-align:left; border:1px solid #f1b0b7; background:#fff5f5; border-radius:12px; color:#842029;">'
                + '<p style="font-weight:800; margin:0 0 8px; font-size:1rem;">⚠ ' + planEsc(title) + '</p>'
                + (detail ? '<pre style="white-space:pre-wrap; word-break:break-word; font-size:.8rem; line-height:1.5; background:#fff; border:1px solid #f1d0d4; border-radius:8px; padding:10px 12px; margin:0 0 14px; color:#6a1a21; max-height:200px; overflow:auto;">' + planEsc(detail) + '</pre>' : '')
                + '<button type="button" class="btn btn-outline plan-retry" style="margin-right:10px;">Retry</button>'
                + '<a href="contact" class="btn btn-primary">Contact Sales</a></div>';
        }

        /* A product whose group has no active, public plan in the SaaS is not advertised at
           all: its tab and panel are taken off the page instead of showing an empty grid or
           a developer diagnostic. On the single-product pages (hims/lims/cims) there is no
           tab, so the whole pricing section goes. */
        function hideProductGroup(gk, mount) {
            if (window.console && console.warn) {
                console.warn('[pricing] no active "' + gk + '" plans returned by the API — hiding that tab.');
            }
            var tab = document.querySelector('.product-tab[data-product="' + gk + '"]');
            var panel = document.getElementById('panel-' + gk)
                || (mount && mount.closest ? mount.closest('.price-panel') : null);
            if (tab) {
                tab.style.display = 'none';
                tab.classList.remove('active');
            }
            if (panel) {
                panel.classList.remove('active');
                panel.style.display = 'none';
            }
            if (!tab && mount && mount.closest) {
                var section = mount.closest('section');
                if (section) section.style.display = 'none';
            }
            if (mount) mount.innerHTML = '';
        }

        // Keep one product selected once the empty ones have been hidden.
        function ensureVisibleProductTab() {
            var tabs = [].slice.call(document.querySelectorAll('.product-tab')).filter(function (t) {
                return t.style.display !== 'none';
            });
            if (!tabs.length) return;
            if (tabs.some(function (t) { return t.classList.contains('active'); })) return;

            document.querySelectorAll('.product-tab').forEach(function (t) { t.classList.remove('active'); });
            document.querySelectorAll('.price-panel').forEach(function (p) { p.classList.remove('active'); });
            tabs[0].classList.add('active');
            var panel = document.getElementById('panel-' + tabs[0].getAttribute('data-product'));
            if (panel && panel.style.display !== 'none') panel.classList.add('active');
        }

        function renderDynamicPlans(done) {
            var mounts = document.querySelectorAll('.dynamic-plans[data-group]');
            if (!mounts.length) { if (done) done(); return; }

            mounts.forEach(function (m) {
                m.innerHTML = '<div style="grid-column:1/-1; padding:40px; text-align:center; color:var(--text-soft);">Loading plans…</div>';
            });
            var finish = function () { if (done) done(); };
            var fail = function (title, detail) {
                if (window.console && console.error) console.error('[pricing] ' + title + (detail ? '\n' + detail : ''));
                mounts.forEach(function (m) { m.innerHTML = planErrorHtml(title, detail); });
                finish();
            };

            var httpStatus = 0, ctype = '';
            fetch('api/plans.php?ts=' + Date.now(), { headers: { 'Accept': 'application/json' } })
                .then(function (r) {
                    httpStatus = r.status;
                    ctype = (r.headers && r.headers.get) ? (r.headers.get('content-type') || '') : '';
                    return r.text().then(function (body) { return { ok: r.ok, body: body }; });
                })
                .then(function (res) {
                    var data;
                    try { data = JSON.parse(res.body); }
                    catch (e) {
                        return fail(
                            'Pricing service did not return JSON (HTTP ' + httpStatus + ').',
                            'plans.php is likely not deployed at the site root, or the URL is being handled by the CRM / a 404 page.\n'
                            + 'Content-Type: ' + (ctype || 'n/a') + '\n'
                            + 'Response starts with:\n' + String(res.body).slice(0, 300)
                        );
                    }
                    if (!res.ok || !data || data.ok === false) {
                        return fail(
                            'Pricing service returned an error (HTTP ' + httpStatus + ').',
                            'error: ' + ((data && data.error) ? data.error : 'unknown') + '\n\n'
                            + 'If this says "Invalid credential" → the SaaS API is rejecting the key (Authorization header stripped, or token/permission mismatch).\n'
                            + 'If this says "API not configured" → the .env (API key/URL) is missing on the server.\n'
                            + 'If this says "Unable to load plans" → plans.php could not reach https://healtho.pro/saas/api/plans.'
                        );
                    }
                    var groups = data.groups || {};
                    var cur = data.currency || '₹';
                    window.HO_PAYG = data.payg ? { currency: cur, mode: data.payg.mode, first: data.payg.default, groups: data.payg.groups || {} } : null;
                    window.HO_CUSTOM = data.custom ? { currency: cur, offer: data.custom } : null;

                    // Sale offers: trust the SERVER clock for every countdown.
                    OFFERS.list = (data.offers || []).filter(function (o) {
                        return !o.ends_ts || (Number(o.ends_ts) * 1000) > (data.now_ts ? Number(data.now_ts) * 1000 : Date.now());
                    });
                    OFFERS.skewMs = data.now_ts ? (Number(data.now_ts) * 1000 - Date.now()) : 0;

                    mounts.forEach(function (m) {
                        var gk = m.getAttribute('data-group');
                        var g = groups[gk];
                        // The API answered fine — a group with nothing in it simply has no
                        // active plan right now, so the product is hidden (not diagnosed).
                        if (!g || !g.plans || !g.plans.length) {
                            hideProductGroup(gk, m);
                            return;
                        }
                        var cards = g.plans.map(function (p) { return buildPlanCard(gk, p, cur); }).join('');
                        m.innerHTML = '<div class="grid grid-3">' + cards + '</div>';
                    });
                    ensureVisibleProductTab();
                    finish();
                })
                .catch(function (e) {
                    fail(
                        'Could not reach the pricing service.',
                        'fetch(plans.php) failed: ' + ((e && e.message) ? e.message : String(e)) + '\n'
                        + 'Possible causes: blocked by Content-Security-Policy (connect-src), a network/CORS error, or plans.php missing.'
                    );
                });
        }

        // Retry button inside the diagnostic box — reload to re-run the full pricing init cleanly.
        document.addEventListener('click', function (e) {
            var rb = e.target && e.target.closest ? e.target.closest('.plan-retry') : null;
            if (!rb) return;
            e.preventDefault();
            location.reload();
        });

        // Copy a plan's share link to the clipboard (event delegation, bound once).
        document.addEventListener('click', function (e) {
            var btn = e.target && e.target.closest ? e.target.closest('.plan-share') : null;
            if (!btn) return;
            e.preventDefault();
            var url = btn.getAttribute('data-share') || '';
            if (!url) return;
            var label = btn.querySelector('.plan-share-text');
            var flash = function () {
                if (!label) return;
                var prev = label.getAttribute('data-label') || label.textContent;
                label.setAttribute('data-label', prev);
                label.textContent = 'Link copied!';
                setTimeout(function () { label.textContent = prev; }, 1800);
            };
            var fallback = function () {
                try {
                    var ta = document.createElement('textarea');
                    ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
                    document.body.appendChild(ta); ta.select();
                    document.execCommand('copy'); document.body.removeChild(ta);
                } catch (err) {}
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(flash, function () { fallback(); flash(); });
            } else { fallback(); flash(); }
        });

        function initPricing() {
        /* ---------- Pricing: billing toggle ---------- */
        var billBtns = document.querySelectorAll('.billing-toggle button');

        /* ---------- Global user scaler + real-time pricing ---------- */
        var currentBillingCycle = 'year';
        var slider = document.getElementById('userSlider');
        var numInput = document.getElementById('globalUsers');
        var presetBtns = document.querySelectorAll('.user-scaler-presets button');
        var recText = document.querySelector('.user-scaler-rec-text');
        var SLIDER_MIN = 5, SLIDER_MAX = 100;
        var TIER_NAMES = { startup: 'Startup', business: 'Business', corporate: 'Corporate' };

        // Volume → recommended plan tier
        var recommendTier = function (users) {
            if (users < 10) return 'startup';
            if (users < 25) return 'business';
            return 'corporate';
        };

        var getGlobalUsers = function () {
            var v = parseInt(numInput && numInput.value, 10);
            if (isNaN(v)) v = SLIDER_MIN;
            return Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, v));
        };

        var recalculate = function () {
            var globalUsers = getGlobalUsers();
            var tier = recommendTier(globalUsers);

            document.querySelectorAll('.user-select').forEach(function (select) {
                var card = select.closest('.price-card');
                if (!card) return;

                var base = parseInt(select.getAttribute('data-base'), 10) || 1;
                var users = Math.max(globalUsers, base);
                var pricePerUser = parseInt(select.getAttribute('data-price-' + currentBillingCycle), 10);

                // Sale offer. A percentage offer already moved the per-user price, so its
                // saving is the gap to the list rate; a flat offer comes off the cycle total
                // once — the same way the SaaS discounts the invoice.
                var listPerUser = parseInt(select.getAttribute('data-list-' + currentBillingCycle), 10);
                var onSale = select.getAttribute('data-sale-' + currentBillingCycle) === '1';
                card.classList.toggle('has-offer', onSale);

                // pricePerUser is the price per user for the WHOLE billing cycle.
                var CYCLE_MONTHS = { year: 12, half: 6, quarter: 4 };
                var months = CYCLE_MONTHS[currentBillingCycle] || 12;
                var cycleBase = users * pricePerUser;          // pre-GST, billed once per cycle
                var flatOff = onSale ? Math.min(parseFloat(select.getAttribute('data-flat-off')) || 0, cycleBase) : 0;
                cycleBase = cycleBase - flatOff;

                if (onSale && !isNaN(listPerUser)) {
                    var offerSaving = ((listPerUser - pricePerUser) * users) + flatOff;
                    var savingEl2 = card.querySelector('.calc-offer-saving');
                    if (savingEl2) savingEl2.textContent = Math.round(offerSaving).toLocaleString('en-IN');
                    var offerLabel = card.querySelector('.calc-offer-label');
                    var tagEl = card.querySelector('.plan-offer-tag');
                    if (offerLabel && tagEl) offerLabel.textContent = tagEl.textContent;
                }

                var gst = Math.round(cycleBase * 0.18);
                var cycleTotal = cycleBase + gst;              // incl GST, billed once per cycle
                var monthly = cycleBase / months;              // monthly-equivalent (pre-GST)

                var setTxt = function (sel, val) {
                    var el = card.querySelector(sel);
                    if (el) el.textContent = val.toLocaleString('en-IN');
                };
                setTxt('.calc-users', users);
                setTxt('.calc-per-user', Math.round(pricePerUser / months));
                setTxt('.calc-base', Math.round(monthly));
                setTxt('.calc-months', months);
                // The headline is the price itself (pre-GST); the tax-inclusive figure is
                // kept as fine print. Both are whole rupees — gst is already rounded.
                setTxt('.calc-pay-value', cycleBase);
                setTxt('.calc-with-gst', cycleTotal);

                // "You save X a year" — the real, total annual saving versus the worst deal
                // this plan offers: the dearest annualised LIST rate among the billing cycles
                // the plan actually sells (a cycle copied from another one is not a real
                // alternative, so it is skipped). That single baseline covers both sources of
                // saving — a longer billing cycle and a running sale — so the row keeps
                // working for plans that have no separate quarterly package.
                var savingsRow = card.querySelector('.calc-savings-row');
                var savingsEl = card.querySelector('.calc-savings');
                var savingsNote = card.querySelector('.calc-savings-note');

                var baselineAnnual = 0;
                ['quarter', 'half', 'year'].forEach(function (c) {
                    if (select.getAttribute('data-native-' + c) !== '1') return;
                    var listC = parseInt(select.getAttribute('data-list-' + c), 10);
                    if (isNaN(listC)) return;
                    var annual = listC * (12 / (CYCLE_MONTHS[c] || 12));
                    if (annual > baselineAnnual) baselineAnnual = annual;
                });

                var currentAnnual = (pricePerUser - (users > 0 ? flatOff / users : 0)) * (12 / months);
                // Pre-GST, so the saving is on the same basis as the "You pay" figure above.
                var savings = Math.round((baselineAnnual - currentAnnual) * users);

                if (savingsRow) {
                    if (baselineAnnual > 0 && savings > 0) {
                        savingsRow.style.display = 'flex';
                        if (savingsEl) savingsEl.textContent = savings.toLocaleString('en-IN');
                        if (savingsNote) savingsNote.textContent = onSale ? ' with this offer' : '';
                    } else {
                        savingsRow.style.display = 'none';
                    }
                }

                // Minimum-seats note, shown only when the plan bills for more users than
                // the visitor asked for — the seat count itself is already in the sum above.
                var minNote = card.querySelector('.calc-min-note');
                var minEl = card.querySelector('.calc-min');
                if (minNote) {
                    minNote.style.display = globalUsers < base ? 'inline-block' : 'none';
                    if (minEl) minEl.textContent = base;
                }

                // Volume-based recommendation highlight (overrides static "Most Popular")
                var cardTier = card.id.split('-').pop();
                card.classList.remove('featured');
                card.classList.toggle('recommended', cardTier === tier);
            });

            if (recText) {
                recText.innerHTML = 'For <strong>' + globalUsers + ' user' + (globalUsers > 1 ? 's' : '')
                    + '</strong>, we recommend the <strong>' + TIER_NAMES[tier] + '</strong> plan.';
            }
        };

        var syncUsers = function (value, source) {
            value = parseInt(value, 10);
            if (isNaN(value)) value = SLIDER_MIN;
            value = Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, value));
            if (numInput && source !== 'num') numInput.value = value;
            if (slider && source !== 'slider') slider.value = value;
            if (slider) slider.style.setProperty('--fill', ((value - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN) * 100) + '%');
            presetBtns.forEach(function (b) { b.classList.toggle('active', parseInt(b.dataset.users, 10) === value); });
            recalculate();
        };

        if (slider) slider.addEventListener('input', function () { syncUsers(slider.value, 'slider'); });
        if (numInput) {
            numInput.addEventListener('input', function () { syncUsers(numInput.value, 'num'); });
            numInput.addEventListener('blur', function () { syncUsers(numInput.value, 'blur'); });
        }
        document.querySelectorAll('.us-step').forEach(function (btn) {
            btn.addEventListener('click', function () { syncUsers(getGlobalUsers() + parseInt(btn.dataset.step, 10), 'step'); });
        });
        presetBtns.forEach(function (b) {
            b.addEventListener('click', function () { syncUsers(b.dataset.users, 'preset'); });
        });

        /* ---------- "Save X%" badges on the billing toggle ----------
           Computed from the plans actually on screen instead of a hardcoded number: for
           each cycle, compare its annualised LIST price against the dearest alternative
           cycle the same plan really sells. The badge disappears when there is nothing
           genuine to claim. */
        var CYCLE_MONTHS_STATIC = { year: 12, half: 6, quarter: 4 };

        var updateCycleBadges = function () {
            var panel = document.querySelector('.price-panel.active');
            var selects = panel ? panel.querySelectorAll('.user-select') : [];
            if (!selects.length) return; // no plans on this tab (e.g. RIS) — leave as-is

            ['year', 'half', 'quarter'].forEach(function (cycle) {
                var btn = document.querySelector('.billing-toggle button[data-cycle="' + cycle + '"]');
                if (!btn) return;
                var badge = btn.querySelector('.save-badge');

                var pcts = [];
                selects.forEach(function (sel) {
                    if (sel.getAttribute('data-native-' + cycle) !== '1') return;
                    var mine = parseInt(sel.getAttribute('data-list-' + cycle), 10);
                    if (isNaN(mine)) return;
                    mine = mine * (12 / CYCLE_MONTHS_STATIC[cycle]);

                    var baseline = 0;
                    ['quarter', 'half', 'year'].forEach(function (c) {
                        if (c === cycle || sel.getAttribute('data-native-' + c) !== '1') return;
                        var lp = parseInt(sel.getAttribute('data-list-' + c), 10);
                        if (isNaN(lp)) return;
                        var annual = lp * (12 / CYCLE_MONTHS_STATIC[c]);
                        if (annual > baseline) baseline = annual;
                    });

                    if (!baseline) return;
                    var pct = Math.round((1 - mine / baseline) * 100);
                    if (pct > 0) pcts.push(pct);
                });

                if (!pcts.length) {
                    if (badge) badge.remove();
                    return;
                }
                var min = Math.min.apply(null, pcts), max = Math.max.apply(null, pcts);
                if (!badge) {
                    badge = document.createElement('span');
                    badge.className = 'save-badge';
                    btn.appendChild(badge);
                }
                badge.textContent = (min === max ? 'Save ' : 'Save up to ') + max + '%';
            });
        };

        var setBilling = function (cycle) {
            currentBillingCycle = cycle;
            billBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.cycle === cycle); });
            ['year', 'half', 'quarter'].forEach(function (c) {
                document.querySelectorAll('[data-' + c + ']').forEach(function (el) {
                    el.style.display = (cycle === c) ? '' : 'none';
                });
            });
            // A plan that does not sell this cycle itself is taken off the grid for it: the
            // page must never quote a price copied from a cycle the SaaS has deactivated.
            document.querySelectorAll('.price-card').forEach(function (card) {
                var sel = card.querySelector('.user-select');
                if (!sel || !sel.hasAttribute('data-native-' + cycle)) return;
                card.style.display = (sel.getAttribute('data-native-' + cycle) === '1') ? '' : 'none';
            });
            // Point Sign Up + Share at the package matching the active billing cycle
            document.querySelectorAll('.plan-signup').forEach(function (a) {
                var u = a.getAttribute('data-signup-' + cycle);
                if (u) a.setAttribute('href', u);
            });
            document.querySelectorAll('.plan-share').forEach(function (b) {
                var u = b.getAttribute('data-share-' + cycle);
                if (u) b.setAttribute('data-share', u);
            });
            recalculate();
        };
        /* ---------- Billing cycles that are actually sold ----------
           A cycle button is shown only when at least one plan on the visible panel really
           sells that cycle (it has its own active package in the SaaS). Deactivate every
           quarterly package and the Quarterly tab disappears, instead of quoting a rate
           copied over from another cycle. */
        var cycleIsSold = function (panel, cycle) {
            var selects = panel ? panel.querySelectorAll('.user-select') : [];
            for (var i = 0; i < selects.length; i++) {
                if (selects[i].getAttribute('data-native-' + cycle) === '1') return true;
            }
            return false;
        };

        var updateCycleOptions = function () {
            if (!billBtns.length) return;
            var toggle = document.querySelector('.billing-toggle');
            var divider = toggle ? toggle.previousElementSibling : null;
            var panel = document.querySelector('.price-panel.active');
            var selects = panel ? panel.querySelectorAll('.user-select') : [];

            var show = function (el, on) { if (el) el.style.display = on ? '' : 'none'; };

            // Static panel (e.g. RIS pay-as-you-go): no packages to read, so the control is
            // left exactly as the last plan-backed panel set it — never re-showing a cycle
            // that nothing is sold on.
            if (!selects.length) return;

            var sold = ['year', 'half', 'quarter'].filter(function (c) { return cycleIsSold(panel, c); });
            billBtns.forEach(function (b) { show(b, sold.indexOf(b.dataset.cycle) !== -1); });
            // One remaining cycle is not a choice — drop the control (and its divider) too.
            show(toggle, sold.length > 1);
            if (divider && divider.classList.contains('pb-div')) show(divider, sold.length > 1);

            if (sold.length && sold.indexOf(currentBillingCycle) === -1) {
                setBilling(sold[0]); // ordered year → half → quarter, so the longest cycle wins
            }
        };

        billBtns.forEach(function (b) {
            b.addEventListener('click', function () { setBilling(b.dataset.cycle); });
        });
        if (slider) syncUsers(getGlobalUsers(), 'init');
        if (billBtns.length) setBilling('year');
        updateCycleOptions();

        /* ---------- Pricing: product tabs ---------- */
        var prodTabs = document.querySelectorAll('.product-tab');
        prodTabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                prodTabs.forEach(function (t) { t.classList.remove('active'); });
                tab.classList.add('active');
                document.querySelectorAll('.price-panel').forEach(function (p) { p.classList.remove('active'); });
                var panel = document.getElementById('panel-' + tab.dataset.product);
                if (panel) panel.classList.add('active');
                renderOfferBanner(tab.dataset.product);
                updateCycleOptions();
                updateCycleBadges();
            });
        });

        // Banner + cycle badges for the tab that is active on load.
        var activeTab = document.querySelector('.product-tab.active');
        renderOfferBanner(activeTab ? activeTab.dataset.product : 'hims');
        updateCycleBadges();

        /* ---------- Handle hash on load for pricing plans & tabs ---------- */
        if (window.location.hash) {
            var fullHash = window.location.hash.substring(1);
            var billingMatch = fullHash.match(/-(year|half|quarter)$/);
            if (billingMatch) {
                // Only honour a cycle that is still on sale (its button is visible).
                var linkedBtn = document.querySelector('.billing-toggle button[data-cycle="' + billingMatch[1] + '"]');
                if (linkedBtn && linkedBtn.style.display !== 'none') setBilling(billingMatch[1]);
            }
            var hash = fullHash.replace(/-(year|half|quarter)$/, '');
            var productMatch = hash.match(/-(hims|lims|cims|ris|pms|bbms)/);
            if (productMatch) {
                var tabToActivate = document.querySelector('.product-tab[data-product="' + productMatch[1] + '"]');
                if (tabToActivate && tabToActivate.style.display === 'none') tabToActivate = null; // product no longer sold
                if (tabToActivate) {
                    tabToActivate.click();
                    if (hash.startsWith('plan-')) {
                        setTimeout(function() {
                            var el = document.getElementById(hash);
                            if (el) {
                                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                el.style.transition = 'box-shadow 0.3s ease';
                                var oldShadow = el.style.boxShadow;
                                el.style.boxShadow = '0 0 0 4px var(--cyan)';
                                setTimeout(function() { el.style.boxShadow = oldShadow; }, 1500);
                            }
                        }, 100);
                    }
                }
            }
        }
        } // end initPricing

        /* ---------- Pricing brochure ----------
           The sheet is read off the cards that are on screen at the moment of the
           click, so it carries the visitor's own product, team size and billing
           cycle rather than a generic price list. This file only gathers the
           numbers; js/brochure.js turns them into a vector PDF and saves it. */
        function initBrochure() {
            var buttons = document.querySelectorAll('.js-brochure');
            if (!buttons.length) return;

            var GROUP_NAMES = { hims: 'HIMS', lims: 'LIMS', cims: 'CIMS', ris: 'RIS' };
            var GROUP_LONG = {
                hims: 'Hospital Information Management System',
                lims: 'Laboratory Information Management System',
                cims: 'Clinic Information Management System',
                ris: 'Radiology Information System'
            };
            var CYCLE_NAMES = { year: 'Yearly', half: 'Half-yearly', quarter: 'Quarterly' };

            var txt = function (root, sel) {
                var n = root && root.querySelector(sel);
                return n ? n.textContent.trim() : '';
            };

            var planData = function (card, currency) {
                // Only one billing cycle's price block is on screen at a time.
                var cycleBox = null;
                card.querySelectorAll('.plan-price > div').forEach(function (d) {
                    if (d.offsetParent !== null) cycleBox = d;
                });
                var savings = card.querySelector('.calc-savings-row');
                var signup = card.querySelector('.plan-signup');
                return {
                    name: txt(card, '.plan-name'),
                    recommended: card.classList.contains('recommended'),
                    was: txt(cycleBox, '.plan-was'),
                    amount: txt(cycleBox, '.amt'),
                    users: txt(card, '.calc-users'),
                    perUser: txt(card, '.calc-per-user'),
                    base: txt(card, '.calc-base'),
                    months: txt(card, '.calc-months'),
                    pay: txt(card, '.calc-pay-value'),
                    withGst: txt(card, '.calc-with-gst'),
                    savings: savings && savings.offsetParent !== null ? txt(card, '.calc-savings') : '',
                    signup: signup ? signup.href : '',
                    features: [].map.call(card.querySelectorAll('.checks li'), function (li) {
                        var label = li.querySelector('span:last-child');
                        return { text: (label ? label.textContent : li.textContent).trim(), hi: li.classList.contains('feat-hi') };
                    })
                };
            };

            var collect = function (btn) {
                var panel = document.querySelector('.price-panel.active') || document.querySelector('.price-panel');
                var mount = panel && panel.querySelector('.dynamic-plans');
                var cards = panel ? panel.querySelectorAll('.price-card') : [];
                if (!cards.length) return null;

                var group = mount ? (mount.getAttribute('data-group') || '') : '';
                var cycleBtn = document.querySelector('.billing-toggle button.active');
                var cycle = cycleBtn ? (cycleBtn.getAttribute('data-cycle') || 'year') : 'year';
                var usersEl = document.getElementById('globalUsers');
                var first = cards[0].querySelector('.plan-price > div .cur');

                return {
                    product: GROUP_NAMES[group] || 'HealthO Pro',
                    productLong: GROUP_LONG[group] || '',
                    currency: first ? first.textContent.trim() : '₹',
                    users: usersEl ? String(usersEl.value) : '',
                    cycleLabel: CYCLE_NAMES[cycle] || 'Yearly',
                    cycleLower: (CYCLE_NAMES[cycle] || 'Yearly').toLowerCase(),
                    today: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
                    site: btn.getAttribute('data-site') || '',
                    phone: btn.getAttribute('data-phone') || '',
                    email: btn.getAttribute('data-email') || '',
                    wa: btn.getAttribute('data-wa') || '',
                    plans: [].map.call(cards, function (c) { return planData(c); })
                };
            };

            var toast = function (msg) {
                var t = document.querySelector('.br-toast');
                if (!t) {
                    t = document.createElement('div');
                    t.className = 'br-toast';
                    document.body.appendChild(t);
                }
                t.textContent = msg;
                t.classList.add('show');
                clearTimeout(t._hide);
                t._hide = setTimeout(function () { t.classList.remove('show'); }, 6000);
            };

            // RIS/RIMS is pay-as-you-go — its panel has no plan cards, so there is no
            // sheet to take away. Offer the button only where it can deliver something.
            var syncVisibility = function () {
                var panel = document.querySelector('.price-panel.active') || document.querySelector('.price-panel');
                var has = !!(panel && panel.querySelector('.price-card'));
                document.querySelectorAll('.plans-toolbar').forEach(function (bar) {
                    bar.style.display = has ? '' : 'none';
                });
            };
            document.querySelectorAll('.product-tab').forEach(function (tab) {
                tab.addEventListener('click', function () { setTimeout(syncVisibility, 0); });
            });
            syncVisibility();

            // The renderer and its embedded font are a few hundred kilobytes that
            // most visitors never need, so they are fetched on the first click.
            var loadRenderer = function () {
                if (window.HealthOBrochure) return Promise.resolve();
                return new Promise(function (resolve, reject) {
                    var s = document.createElement('script');
                    s.src = '/js/brochure.js?v=' + (window.HP_ASSET_VER || '1');
                    s.onload = function () { window.HealthOBrochure ? resolve() : reject(new Error('brochure.js empty')); };
                    s.onerror = function () { reject(new Error('brochure.js failed')); };
                    document.head.appendChild(s);
                });
            };

            buttons.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    if (btn.disabled) return;
                    var data = collect(btn);
                    if (!data) { toast('Plans are still loading — try again in a moment.'); return; }

                    var label = btn.querySelector('span');
                    var was = label ? label.textContent : '';
                    btn.disabled = true;
                    if (label) label.textContent = 'Preparing PDF…';

                    loadRenderer()
                        .then(function () { return window.HealthOBrochure.download(data); })
                        .then(function () { toast('Brochure downloaded.'); })
                        .catch(function () { toast('The brochure could not be prepared — please try again.'); })
                        .then(function () {
                            btn.disabled = false;
                            if (label) label.textContent = was;
                        });
                });
            });
        }

        // Build cards from the secure proxy first, then wire up the pricing interactions.
        renderDynamicPlans(function () {
            initPricing();
            initBrochure();
            window.HO_PRICING_READY = true;
            document.dispatchEvent(new CustomEvent('ho:pricing-ready')); // js/payg.js takes it from here
        });

        /* ---------- FAQ accordion ---------- */
        document.querySelectorAll('.faq-q').forEach(function (q) {
            q.addEventListener('click', function () {
                var item = q.closest('.faq-item');
                var ans = item.querySelector('.faq-a');
                var isOpen = item.classList.contains('open');
                item.parentElement.querySelectorAll('.faq-item.open').forEach(function (o) {
                    o.classList.remove('open');
                    o.querySelector('.faq-a').style.maxHeight = null;
                });
                if (!isOpen) {
                    item.classList.add('open');
                    ans.style.maxHeight = ans.scrollHeight + 'px';
                }
            });
        });

        /* ---------- Year in footer ---------- */
        document.querySelectorAll('[data-yr]').forEach(function (el) {
            el.textContent = new Date().getFullYear();
        });

        /* ---------- Auto-detect location (city / state / country) from IP ---------- */
        (function () {
            var geoForms = document.querySelectorAll('form[data-ajax], form[data-geo]');
            if (!geoForms.length) return;

            // Ensure each form carries hidden geo fields
            geoForms.forEach(function (form) {
                ['city', 'state', 'country'].forEach(function (name) {
                    if (!form.querySelector('input[name="' + name + '"]')) {
                        var inp = document.createElement('input');
                        inp.type = 'hidden';
                        inp.name = name;
                        form.appendChild(inp);
                    }
                });
            });

            var applyGeo = function (city, state, country) {
                geoForms.forEach(function (form) {
                    if (city) form.querySelector('input[name="city"]').value = city;
                    if (state) form.querySelector('input[name="state"]').value = state;
                    if (country) form.querySelector('input[name="country"]').value = country;
                });
            };

            // Primary provider, with a fallback — geo is best-effort and never blocks the form
            fetch('https://ipwho.is/')
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    if (d && d.success !== false) {
                        applyGeo(d.city || '', d.region || '', d.country || '');
                    } else {
                        throw new Error('primary geo unavailable');
                    }
                })
                .catch(function () {
                    fetch('https://ipapi.co/json/')
                        .then(function (r) { return r.json(); })
                        .then(function (d) { if (d) applyGeo(d.city || '', d.region || '', d.country_name || d.country || ''); })
                        .catch(function () { /* geo optional — ignore */ });
                });
        })();

        /* ---------- Forms (AJAX to contact.php with graceful fallback) ---------- */
        document.querySelectorAll('form[data-ajax]').forEach(function (form) {
            var status = form.querySelector('.form-status');

            var showStatus = function (type, msg) {
                if (!status) return;
                status.className = 'form-status show ' + (type === 'ok' ? 'ok' : 'bad');
                status.textContent = msg;
                status.scrollIntoView({ behavior: 'smooth', block: 'center' });
            };

            form.addEventListener('submit', function (e) {
                e.preventDefault();
                var valid = true;
                form.querySelectorAll('[required]').forEach(function (f) {
                    var field = f.closest('.field');
                    var ok = f.value.trim() !== '' && !(f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value));
                    if (field) field.classList.toggle('error', !ok);
                    if (!ok) valid = false;
                });
                if (!valid) { showStatus('bad', 'Please complete the required fields correctly.'); return; }

                var btn = form.querySelector('button[type="submit"]');
                var btnText = btn ? btn.innerHTML : '';
                if (btn) { btn.disabled = true; btn.innerHTML = 'Sending…'; }

                var data = new FormData(form);
                var src = leadSource();
                Object.keys(src).forEach(function (k) { if (!data.has(k)) data.append(k, src[k]); });
                // Careers general application: also file it into the CRM's
                // Careers → Applications (careers_embed/apply_general), straight
                // from the browser so the CV and the candidate's IP reach it.
                // The e-mail via contact.php still goes out; either one landing
                // counts as received.
                var careersEndpoint = form.getAttribute('data-careers-endpoint');
                var crm = careersEndpoint
                    ? fetch(careersEndpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
                        .then(function (r) { return r.json(); })
                        .catch(function () { return null; })
                    : Promise.resolve(null);
                var mail = fetch('/api/contact.php', { method: 'POST', body: data })
                    .then(function (r) {
                        return r.json().catch(function () {
                            throw new Error('Invalid response from server.');
                        });
                    });
                Promise.all([mail.catch(function (err) { return { status: 'error', _err: err }; }), crm])
                    .then(function (both) {
                        var res = both[0], c = both[1];
                        if (c && (c.ok || c.duplicate)) {
                            if (res.status !== 'success') res = { status: 'success', message: c.message || c.error };
                        } else if (res._err) {
                            throw res._err;
                        }
                        return res;
                    })
                    .then(function (res) {
                        if (res.status === 'success') {
                            showStatus('ok', res.message || '✓ Thank you! Our team will get back to you within one business day.');
                            // Conversion events for ad platforms (no-ops when not loaded).
                            var interest = data.get('interest') || '';
                            if (window.fbq) window.fbq('track', 'Lead', { content_name: interest });
                            if (window.gtag) window.gtag('event', 'generate_lead', { interest: interest });
                            form.reset();
                            quietVisitorPopup();
                            form.dispatchEvent(new CustomEvent('ho:lead-sent', { bubbles: true }));
                        } else {
                            showStatus('bad', res.message || 'Something went wrong. Please email digicarelynx@gmail.com.');
                        }
                    })
                    .catch(function (error) {
                        showStatus('bad', 'Could not send message. ' + (error.message || 'Please email digicarelynx@gmail.com directly.'));
                    })
                    .finally(function () {
                        if (btn) { btn.disabled = false; btn.innerHTML = btnText; }
                    });
            });

            form.querySelectorAll('.file-drop input[type="file"]').forEach(function (f) {
                var name = f.closest('.file-drop').querySelector('.file-drop-name');
                f.addEventListener('change', function () {
                    var picked = f.files[0];
                    if (picked && picked.size > 5 * 1048576) {
                        f.value = '';
                        name.textContent = '';
                        showStatus('bad', 'Your CV is larger than 5 MB. Please attach a smaller file.');
                        return;
                    }
                    name.textContent = picked ? picked.name + ' (' + (picked.size / 1048576).toFixed(1) + ' MB)' : '';
                });
                form.addEventListener('reset', function () { name.textContent = ''; });
            });

            form.querySelectorAll('input, textarea, select').forEach(function (f) {
                f.addEventListener('input', function () {
                    var field = f.closest('.field');
                    if (field) field.classList.remove('error');
                });
            });
        });

        /* ---------- Testimonial reels row (partials/reels.php) ---------- */
        document.querySelectorAll('[data-reels]').forEach(function (box) {
            var track = box.querySelector('.reels-track');
            var btns = box.querySelectorAll('.reels-btn');
            var sync = function () {
                var max = track.scrollWidth - track.clientWidth;
                btns[0].disabled = track.scrollLeft <= 8;
                btns[1].disabled = track.scrollLeft >= max - 8;
            };
            btns.forEach(function (b) {
                b.addEventListener('click', function () {
                    var card = track.querySelector('.reel');
                    var step = card.offsetWidth + 22;
                    var n = Math.max(1, Math.floor(track.clientWidth / step));
                    track.scrollBy({ left: n * step * Number(b.dataset.dir), behavior: 'smooth' });
                });
            });
            track.addEventListener('scroll', sync, { passive: true });
            window.addEventListener('resize', sync);
            sync();
        });

        /* ---------- Smooth scroll for in-page anchors ---------- */
        document.querySelectorAll('a[href^="#"]:not([href="#"])').forEach(function (a) {
            a.addEventListener('click', function (e) {
                var href = a.getAttribute('href');
                var targetId = href;
                var billingMatch = href.match(/-(year|half|quarter)$/);
                if (billingMatch) {
                    setBilling(billingMatch[1]);
                    targetId = href.replace(/-(year|half|quarter)$/, '');
                }
                var el = document.querySelector(targetId);
                if (el) { 
                    e.preventDefault(); 
                    var productMatch = targetId.match(/-(hims|lims|cims|ris|pms|bbms)/);
                    if (productMatch) {
                        var tabToActivate = document.querySelector('.product-tab[data-product="' + productMatch[1] + '"]');
                        if (tabToActivate) tabToActivate.click();
                    }
                    setTimeout(function() {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 50);
                    if (history.pushState) {
                        history.pushState(null, null, href);
                    }
                }
            });
        });
    });
})();
