/**
 * "Custom Plan" tab of the pricing page: tick the modules you need, see the price, and sign
 * up with exactly those. Every module has a price per patient visit for each slab of monthly
 * visits, set in the SaaS admin and sent through api/plans.php; without an offer there, the tab stays hidden.
 *
 * The sign-up link carries only the choice. The bill is made by the SaaS.
 */
(function () {
    'use strict';

    var MAX_VISITS = 1000000;
    var ARRIVED_AT = location.hash;

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function cents(v) { return Math.round(v * 100) / 100; }
    function num(v) { return Number(cents(v)).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
    function plural(n, one) { return n + ' ' + one + (n === 1 ? '' : 's'); }

    /** Price per visit of a module at this number of visits a month (js/payg.js loads first) */
    function rateAt(m, visits) { return window.HO_SLABS.charge(window.HO_SLABS.of(m, m.visit), visits).rate; }
    function sumAt(modules, visits) { return cents(modules.reduce(function (t, m) { return t + rateAt(m, visits); }, 0)); }

    /** The next number of visits from which the chosen modules cost less per visit, or null. */
    function cheaperFrom(picked, visits) {
        var now = sumAt(picked, visits), starts = [];
        picked.forEach(function (m) { (m.slabs || []).forEach(function (s) { if (s.upto >= visits && s.upto) starts.push(s.upto + 1); }); });
        starts.sort(function (a, b) { return a - b; });
        for (var i = 0; i < starts.length; i++) {
            if (sumAt(picked, starts[i]) < now) return { visits: starts[i], rate: sumAt(picked, starts[i]) };
        }
        return null;
    }

    /** The volume slab these visits fall in, like "501 to 5,000", or '' when no price depends on it. */
    function slabAt(modules, visits) {
        var from = 1, to = 0, any = false;
        modules.forEach(function (m) {
            (m.slabs || []).forEach(function (s) {
                any = true;
                if (!s.upto) return;
                if (s.upto < visits) from = Math.max(from, s.upto + 1);
                else to = to ? Math.min(to, s.upto) : s.upto;
            });
        });
        return !any ? '' : to ? num(from) + ' to ' + num(to) : 'Above ' + num(from - 1);
    }

    // Same rules as the SaaS billing engine (perfex_saas_payg_calculate)
    function quote(offer, picked, visits) {
        var lines = picked.map(function (m) { return { name: m.name, rate: rateAt(m, visits), amount: cents(rateAt(m, visits) * visits) }; });
        var subtotal = cents(lines.reduce(function (t, l) { return t + l.amount; }, 0));
        var tax = offer.taxes.map(function (t) { return { name: t.name + ' ' + num(t.rate) + '%', amount: subtotal * t.rate / 100 }; });
        return {
            lines: lines, subtotal: subtotal, tax: tax, rate: sumAt(picked, visits), next: cheaperFrom(picked, visits),
            total: tax.reduce(function (t, x) { return t + x.amount; }, subtotal)
        };
    }

    // "Start from a plan": one tag per pay-as-you-go plan
    function presetTags(presets) {
        return !presets.length ? '' : '<div class="cp-presets" role="group" aria-label="Start from a plan">'
            + '<p><b>Start from a plan</b> Tap one to select its modules, then add or remove any.</p>'
            + presets.map(function (p, i) {
                return '<button type="button" data-p="' + i + '" aria-pressed="false" aria-label="' + esc(p.name + ', ' + plural(p.modules.length, 'module')) + '">'
                    + esc(p.name) + ' <small>' + p.modules.length + '</small></button>';
            }).join('') + '</div>';
    }

    // How to use the tab
    function guide(offer) {
        var steps = [
            [(offer.presets || []).length ? 'Start from a plan, or from zero' : 'Choose your modules',
                (offer.presets || []).length ? 'Tap a ready-made plan to select its modules, then tick or untick any. Or tick modules one by one.' : 'Tick the ones you need. Search finds a module by name.'],
            ['Enter your patient visits', 'Type how many visits you register in a month, or drag the slider. Higher volumes have lower prices per visit.'],
            ['Check the total', 'See the price and monthly total of each module you selected' + (offer.taxes.length ? ', with ' + offer.taxes.map(function (t) { return t.name; }).join(' and ') + ' added' : '') + '.'],
            [offer.trial_days ? 'Start your free trial' : 'Create your account', 'Your account opens with exactly these modules. ' + (offer.trial_days ? 'After ' + plural(offer.trial_days, 'day') + ', you' : 'You') + ' pay monthly for the visits you register.']
        ];
        if (offer.modules.some(about)) steps.splice(1, 0, ['Read about a module', 'Tap the i next to a module to see what it does and watch its video.']);
        return '<details class="plan-feats cp-guide"><summary>How to build your plan</summary><ol>'
            + steps.map(function (s) { return '<li><b>' + esc(s[0]) + '</b>' + esc(s[1]) + '</li>'; }).join('') + '</ol></details>';
    }
    function about(m) { return !!(m.info || m.video); }

    // Where a module's video plays, and where it opens in a new tab
    function player(v) {
        var page = v.type === 'instagram' ? 'https://www.instagram.com/p/' + v.id + '/' : 'https://www.youtube.com/' + (v.type === 'short' ? 'shorts/' : 'watch?v=') + v.id;
        return { page: page, site: v.type === 'instagram' ? 'Instagram' : 'YouTube', src: v.type === 'instagram' ? page + 'embed/' : 'https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0' };
    }

    function render(offer, money) {
        // The slider reaches into the last slab
        var top = offer.modules.reduce(function (t, m) { return (m.slabs || []).reduce(function (x, s) { return Math.max(x, s.upto * 1.5); }, t); }, 5000);
        var groups = [], byName = {}, named = offer.modules.some(function (m) { return m.group; });
        offer.modules.forEach(function (m, i) {
            var name = m.group || (named ? 'More modules' : 'Modules');
            if (!byName[name]) groups.push(byName[name] = { name: name, html: '' });
            byName[name].html += '<div class="cp-item" data-find="' + esc((m.name + ' ' + m.desc + ' ' + name).toLowerCase()) + '"><label class="payg-opt"><input type="checkbox" data-i="' + i + '">'
                + '<span class="payg-opt-text"><b>' + esc(m.name) + '</b>' + (m.desc ? '<small>' + esc(m.desc) + '</small>' : '') + '</span>'
                + '<span class="payg-opt-price"></span></label>'
                + (about(m) ? '<button type="button" class="cp-info" data-i="' + i + '" aria-label="About ' + esc(m.name) + '" title="About this module">i</button>' : '') + '</div>';
        });
        return '<div class="payg-card cp-card"><div>'
            + '<h3>Build your own plan</h3>'
            + '<p class="payg-desc">Choose only the modules you need and pay per patient visit. You can add more at any time.</p>'
            + guide(offer)
            + presetTags(offer.presets || [])
            + '<div class="cp-tools"><input type="search" placeholder="Search ' + offer.modules.length + ' modules" aria-label="Search modules">'
            + '<button type="button" class="cp-clear" hidden>Clear selection</button></div>'
            + groups.map(function (g) {
                return '<fieldset class="cp-group"><legend class="sr-only">' + esc(g.name) + '</legend>'
                    + '<div class="cp-group-head"><span>' + esc(g.name) + '</span><em></em><button type="button" aria-label="Select all in ' + esc(g.name) + '">Select all</button></div>'
                    + '<div class="payg-opts">' + g.html + '</div></fieldset>';
            }).join('')
            + '<p class="cp-none" hidden>No module matches your search.</p>'
            + '<p class="payg-fine">' + esc((offer.users ? 'Up to ' + plural(offer.users, 'user') + '. ' : '')
                + 'Billed monthly for the visits you register, with ' + plural(offer.grace_days, 'day') + ' of grace to pay.'
                + (offer.modules.some(function (m) { return m.slabs && m.slabs.length; }) ? ' Your visits in a month set the price for all of them: more visits, lower price.' : '')
                + (offer.taxes.length ? ' Module prices are before tax.' : '')) + '</p>'
            + '</div>'
            + '<div class="payg-calc">'
            + '<label for="cpVisits">Patient visits a month</label>'
            + '<input type="number" id="cpVisits" min="0" max="' + MAX_VISITS + '" step="1" inputmode="numeric" value="1000">'
            + '<input type="range" class="user-range" min="0" max="' + top + '" step="10" aria-label="Patient visits a month">'
            + '<p class="cp-slab"></p>'
            + '<div class="cp-picked" hidden><p class="cp-count"><span>Modules selected</span><b></b></p>'
            + '<div class="payg-lines cp-lines" tabindex="0" role="region" aria-label="Selected modules"><table>'
            + '<thead><tr><th scope="col">Module name</th><th scope="col">Price <small>per visit</small></th><th scope="col">Total <small>a month</small></th></tr></thead>'
            + '<tbody></tbody></table></div></div><dl class="payg-sum"></dl>'
            + '<div class="payg-pay"><span>Total to pay every month</span><div class="payg-total" aria-live="polite"></div></div><p class="payg-how"></p>'
            + '<a class="btn btn-primary btn-lg cp-go">' + (offer.trial_days ? 'Start ' + offer.trial_days + '-day free trial' : 'Create my account') + '</a>'
            + '<p class="cp-note" role="status"></p>'
            + '</div></div>'
            + '<div class="cp-bar"><div><b></b><span></span></div><a class="btn btn-primary cp-go">' + (offer.trial_days ? 'Free trial' : 'Create account') + '</a></div>'
            + '<dialog class="cp-about" aria-labelledby="cpAboutName"><div class="cp-about-head"><h3 id="cpAboutName"></h3><button type="button" class="cp-about-close" aria-label="Close">&times;</button></div>'
            + '<div class="cp-about-video"></div><p class="cp-about-text"></p><a class="cp-about-link" target="_blank" rel="noopener"></a>'
            + '<div class="cp-about-foot"><span></span><button type="button" class="btn btn-primary"></button></div></dialog>';
    }

    function wire(panel, offer, money) {
        var $ = function (s) { return panel.querySelector(s); };
        var $$ = function (s) { return [].slice.call(panel.querySelectorAll(s)); };
        var rows = $$('.cp-item'), boxes = rows.map(function (r) { return r.querySelector('input'); });
        var tags = $$('.cp-presets button'), groups = $$('.cp-group'), search = $('input[type=search]');
        var input = $('#cpVisits'), range = $('input[type=range]'), visits = 1000, plan = null;
        var taxName = offer.taxes.length === 1 ? offer.taxes[0].name : 'tax';

        function showPrices() {
            rows.forEach(function (r, i) {
                var p = rateAt(offer.modules[i], visits);
                r.querySelector('.payg-opt-price').innerHTML = p ? esc(money(p)) + '<small>per visit</small>' : 'Free';
            });
        }
        function setVisits(source) {
            visits = Math.min(MAX_VISITS, Math.max(0, parseInt(source.value, 10) || 0));
            if (source !== input) input.value = visits;
            if (source !== range) range.value = visits;
            range.style.setProperty('--fill', Math.min(100, visits / range.max * 100) + '%');
            showPrices();
            update();
        }
        // An amount to pay: 450.90, where a price per visit reads 0.2
        function pay(v) { v = cents(v); return money(0).replace('0', v.toLocaleString('en-IN', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })); }
        function line(label, amount) { return '<dt>' + esc(label) + '</dt><dd>' + esc(pay(amount)) + '</dd>'; }

        function update() {
            var picked = boxes.filter(function (b) { return b.checked; }).map(function (b) { return offer.modules[b.dataset.i]; });
            var q = quote(offer, picked, visits), ready = picked.length > 0;

            groups.forEach(function (g) {
                var own = [].slice.call(g.querySelectorAll('input')), on = own.filter(function (b) { return b.checked; });
                var sum = sumAt(on.map(function (b) { return offer.modules[b.dataset.i]; }), visits);
                g.querySelector('em').textContent = on.length ? on.length + ' of ' + own.length + ' · ' + money(sum) + ' per visit' : '';
                g.querySelector('.cp-group-head button').textContent = on.length === own.length ? 'Clear' : 'Select all';
            });

            // The tapped tag stays on while the selection is exactly its plan. Two plans can
            // have the same modules, so the selection alone does not tell which one it is.
            tags.forEach(function (t) {
                var ids = offer.presets[t.dataset.p].modules;
                t.setAttribute('aria-pressed', String(t === plan && ids.length === picked.length
                    && picked.every(function (m) { return ids.indexOf(m.id) !== -1; })));
            });

            $('.payg-total').textContent = pay(ready ? q.total : 0);
            $('.payg-how').textContent = !ready ? 'Choose a module to see your price.'
                : 'That is ' + money(q.rate) + ' per visit' + (q.tax.length ? ' before ' + taxName + '.' : '.')
                    + (q.next ? ' From ' + num(q.next.visits) + ' visits a month: ' + money(q.next.rate) + '.' : '');
            var slab = slabAt(offer.modules, visits);
            $('.cp-slab').textContent = slab ? 'Price slab: ' + slab + ' visits a month' : '';
            $('.cp-count b').textContent = picked.length + ' of ' + offer.modules.length;
            $('.cp-lines tbody').innerHTML = q.lines.map(function (l) {
                return '<tr><th scope="row">' + esc(l.name) + '</th><td>' + esc(l.rate ? money(l.rate) : 'Free') + '</td><td>' + esc(pay(l.amount)) + '</td></tr>';
            }).join('');
            $('.payg-sum').innerHTML = !ready || !q.tax.length ? ''
                : line('Price before ' + taxName, q.subtotal)
                    + q.tax.map(function (t) { return line(t.name, t.amount); }).join('');
            $('.cp-picked').hidden = !ready;
            $('.cp-clear').hidden = !picked.length;
            $('.cp-bar b').textContent = pay(ready ? q.total : 0);
            $('.cp-bar span').textContent = picked.length ? plural(picked.length, 'module') + ', ' + money(q.rate) + ' per visit' : 'No modules chosen';

            var url = offer.signup_url + (offer.signup_url.indexOf('?') === -1 ? '?' : '&')
                + encodeURIComponent(offer.modules_param) + '=' + picked.map(function (m) { return encodeURIComponent(m.id); }).join(',');
            $$('.cp-go').forEach(function (a) {
                a.href = ready ? url : '#panel-custom';
                a.setAttribute('aria-disabled', String(!ready));
            });
            if (ready) $('.cp-note').textContent = '';
        }

        boxes.forEach(function (b) { b.addEventListener('change', update); });

        // The guide stays the way the visitor left it
        var how = $('.cp-guide'), KEY = 'ho_custom_guide';
        how.open = window.innerWidth > 720; // on a phone it would push the modules far down
        try { var last = localStorage.getItem(KEY); if (last) how.open = last === 'open'; } catch (e) { }
        how.addEventListener('toggle', function () { try { localStorage.setItem(KEY, how.open ? 'open' : 'closed'); } catch (e) { } });

        // The "i" of a module: its text and video, and a button to select it
        var box = $('.cp-about'), shown = 0;
        $$('.cp-info').forEach(function (b) {
            b.addEventListener('click', function () {
                shown = +b.dataset.i;
                var m = offer.modules[shown], p = m.video && player(m.video), rate = rateAt(m, visits);
                $('#cpAboutName').textContent = m.name;
                $('.cp-about-text').textContent = m.info || m.desc;
                $('.cp-about-video').className = 'cp-about-video' + (p ? ' is-' + m.video.type : '');
                $('.cp-about-video').innerHTML = p ? '<iframe src="' + esc(p.src) + '" title="' + esc(m.name) + ' video" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>' : '';
                $('.cp-about-link').hidden = !p;
                if (p) { $('.cp-about-link').href = p.page; $('.cp-about-link').textContent = 'Open on ' + p.site; }
                $('.cp-about-foot span').textContent = rate ? money(rate) + ' per visit' : 'Free';
                $('.cp-about-foot button').textContent = boxes[shown].checked ? 'Remove from my plan' : 'Add to my plan';
                box.showModal();
            });
        });
        $('.cp-about-foot button').addEventListener('click', function () { boxes[shown].checked = !boxes[shown].checked; update(); box.close(); });
        $('.cp-about-close').addEventListener('click', function () { box.close(); });
        box.addEventListener('click', function (e) { if (e.target === box) box.close(); }); // the backdrop
        box.addEventListener('close', function () { $('.cp-about-video').innerHTML = ''; }); // stops the video
        input.addEventListener('input', function () { setVisits(input); });
        input.addEventListener('blur', function () { input.value = visits; });
        range.addEventListener('input', function () { setVisits(range); });
        tags.forEach(function (t) {
            t.addEventListener('click', function () {
                var ids = t.getAttribute('aria-pressed') === 'true' ? [] : offer.presets[t.dataset.p].modules;
                plan = t;
                boxes.forEach(function (b) { b.checked = ids.indexOf(offer.modules[b.dataset.i].id) !== -1; });
                update();
            });
        });
        $('.cp-clear').addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); update(); });
        groups.forEach(function (g) {
            g.querySelector('.cp-group-head button').addEventListener('click', function () {
                // With a search on, only what is on screen
                var own = [].slice.call(g.querySelectorAll('.cp-item:not([hidden]) input'));
                var all = own.every(function (b) { return b.checked; });
                own.forEach(function (b) { b.checked = !all; });
                update();
            });
        });
        search.addEventListener('input', function () {
            var words = search.value.toLowerCase().split(/\s+/).filter(Boolean), any = false;
            rows.forEach(function (r) { r.hidden = !words.every(function (w) { return r.dataset.find.indexOf(w) !== -1; }); });
            groups.forEach(function (g) {
                g.hidden = !g.querySelector('.cp-item:not([hidden])');
                any = any || !g.hidden;
            });
            $('.cp-none').hidden = any;
        });
        $$('.cp-go').forEach(function (a) {
            a.addEventListener('click', function (e) {
                if (a.getAttribute('aria-disabled') !== 'true') return;
                e.preventDefault();
                e.stopPropagation();
                $('.cp-note').textContent = 'Choose at least one module first.';
            });
        });
        // Phones: the bar with the price steps aside once the summary itself is on screen
        if (window.IntersectionObserver) {
            new IntersectionObserver(function (entries) {
                $('.cp-bar').classList.toggle('off', entries[entries.length - 1].isIntersecting);
            }, { rootMargin: '0px 0px -90px 0px' }).observe($('.payg-calc .cp-go'));
        }
        setVisits(input);
    }

    function init() {
        var data = window.HO_CUSTOM, panel = document.getElementById('panel-custom'), tab = document.getElementById('tab-custom');
        if (!data || !panel || !tab || !/^https?:\/\//i.test(data.offer.signup_url)) return;

        var section = panel.closest('section');
        function money(v) { return data.currency + num(v); }
        panel.innerHTML = render(data.offer, money);
        wire(panel, data.offer, money);

        // Users, billing cycle and offers above belong to the ready-made plans
        tab.style.display = '';
        section.classList.add('has-custom');
        tab.addEventListener('click', function () { tab.parentNode.scrollLeft = tab.parentNode.scrollWidth; });
        [].forEach.call(section.querySelectorAll('.product-tab'), function (t) {
            t.addEventListener('click', function () { section.classList.toggle('is-custom', t === tab); });
        });
        if (ARRIVED_AT === '#tab-custom' || /[?&]pricing=custom\b/.test(location.search)) tab.click();
    }

    if (window.HO_PRICING_READY) init();
    else document.addEventListener('ho:pricing-ready', init, { once: true });
})();
