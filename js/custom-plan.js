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
            lines: lines, subtotal: subtotal, tax: tax, rate: sumAt(picked, visits),
            total: tax.reduce(function (t, x) { return t + x.amount; }, subtotal)
        };
    }

    // "Start from a plan": one tag per pay-as-you-go plan
    function presetTags(presets) {
        return !presets.length ? '' : '<div class="cp-presets" role="group" aria-label="Start from a plan">'
            + '<p><b>Start from a plan</b> Tap one or more to select their modules, then add or remove any.</p>'
            + presets.map(function (p, i) {
                return '<button type="button" data-p="' + i + '" aria-pressed="false" aria-label="' + esc(p.name + ', ' + plural(p.modules.length, 'module')) + '">'
                    + esc(p.name) + ' <small>' + p.modules.length + '</small></button>';
            }).join('') + '</div>';
    }

    function about(m) { return !!(m.info || m.video); }

    // Where a module's video plays, and where it opens in a new tab
    function player(v) {
        var page = v.type === 'instagram' ? 'https://www.instagram.com/p/' + v.id + '/' : 'https://www.youtube.com/' + (v.type === 'short' ? 'shorts/' : 'watch?v=') + v.id;
        return { page: page, site: v.type === 'instagram' ? 'Instagram' : 'YouTube', src: v.type === 'instagram' ? page + 'embed/' : 'https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0' };
    }

    function render(offer, currency) {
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
            + presetTags(offer.presets || [])
            + '<div class="cp-tools"><input type="search" placeholder="Search modules" aria-label="Search modules">'
            + '<button type="button" class="cp-clear" hidden>Clear selection</button></div>'
            + groups.map(function (g) {
                return '<fieldset class="cp-group"><legend class="sr-only">' + esc(g.name) + '</legend>'
                    + '<div class="cp-group-head"><span>' + esc(g.name) + '</span><em></em><button type="button" aria-label="Select all in ' + esc(g.name) + '">Select all</button></div>'
                    + '<div class="payg-opts">' + g.html + '</div></fieldset>';
            }).join('')
            + '<p class="cp-none" hidden>No module matches your search.</p>'
            + (offer.users ? '<p class="payg-fine">Up to ' + esc(plural(offer.users, 'user')) + '.</p>' : '')
            + '</div>'
            + '<div class="payg-calc">'
            // Says the currency once: only the price per visit at the end repeats it
            + '<h4 class="payg-title">Your price in ' + esc(currency) + '</h4>'
            + '<div class="payg-visits"><label for="cpVisits">Patient visits a month</label>'
            + '<input type="number" id="cpVisits" min="0" max="' + MAX_VISITS + '" step="1" inputmode="numeric" value="1000"></div>'
            + '<input type="range" class="user-range" min="0" max="' + top + '" step="10" aria-label="Patient visits a month">'
            + '<div class="cp-meta"><p class="cp-slab"></p><p class="cp-count"><span>Modules:</span> <b></b></p></div>'
            + '<div class="cp-picked" hidden>'
            + '<div class="payg-lines cp-lines" tabindex="0" role="region" aria-label="Selected modules"><table>'
            + '<thead><tr><th scope="col">Module name</th><th scope="col">Price<small>/visit</small></th><th scope="col">Total<small>/month</small></th></tr></thead>'
            + '<tbody></tbody></table></div><button type="button" class="cp-more" hidden></button></div><dl class="payg-sum"></dl>'
            + '<div class="payg-pay"><div><span>Total to pay every month</span><p class="payg-how"></p></div><div class="payg-total" aria-live="polite"></div></div>'
            + '<a class="btn btn-primary btn-lg cp-go">' + (offer.trial_days ? 'Start ' + offer.trial_days + '-day free trial' : 'Create my account') + '</a>'
            + '<p class="cp-note" role="status"></p>'
            + '</div></div>'
            + '<div class="cp-bar"><button type="button" class="cp-see"><b></b><span></span></button><a class="btn btn-primary cp-go">' + (offer.trial_days ? 'Free trial' : 'Create account') + '</a></div>'
            + '<dialog class="cp-about" aria-labelledby="cpAboutName"><div class="cp-about-head"><h3 id="cpAboutName"></h3><button type="button" class="cp-about-close" aria-label="Close">&times;</button></div>'
            + '<div class="cp-about-video"></div><p class="cp-about-text"></p><a class="cp-about-link" target="_blank" rel="noopener"></a>'
            + '<div class="cp-about-foot"><span></span><button type="button" class="btn btn-primary"></button></div></dialog>';
    }

    function wire(panel, offer, money) {
        var $ = function (s) { return panel.querySelector(s); };
        var $$ = function (s) { return [].slice.call(panel.querySelectorAll(s)); };
        var rows = $$('.cp-item'), boxes = rows.map(function (r) { return r.querySelector('input'); });
        var tags = $$('.cp-presets button'), groups = $$('.cp-group'), search = $('input[type=search]');
        var input = $('#cpVisits'), range = $('input[type=range]'), visits = 1000;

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
        function pay(v) { v = cents(v); return v.toLocaleString('en-IN', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
        function line(label, amount) { return '<dt>' + esc(label) + '</dt><dd>' + esc(pay(amount)) + '</dd>'; }

        function isOn(tag) { return tag.getAttribute('aria-pressed') === 'true'; }
        function planModules(tag) { return offer.presets[tag.dataset.p].modules; }

        function update() {
            var picked = boxes.filter(function (b) { return b.checked; }).map(function (b) { return offer.modules[b.dataset.i]; });
            var q = quote(offer, picked, visits), ready = picked.length > 0;

            groups.forEach(function (g) {
                var own = [].slice.call(g.querySelectorAll('input')), on = own.filter(function (b) { return b.checked; });
                var sum = sumAt(on.map(function (b) { return offer.modules[b.dataset.i]; }), visits);
                g.querySelector('em').textContent = on.length ? on.length + ' of ' + own.length + ' · ' + money(sum) + ' per visit' : '';
                g.querySelector('.cp-group-head button').textContent = on.length === own.length ? 'Clear' : 'Select all';
            });

            // A tapped tag stays on while all modules of its plan are selected. Plans share
            // modules, so the selection alone does not tell which ones were tapped.
            tags.forEach(function (t) {
                var on = isOn(t) && planModules(t).every(function (id) { return picked.some(function (m) { return m.id === id; }); });
                t.setAttribute('aria-pressed', String(on));
            });

            $('.payg-total').textContent = pay(ready ? q.total : 0);
            // What a visitor compares plans by: stands out, with its own currency symbol
            $('.payg-how').classList.toggle('is-rate', ready);
            $('.payg-how').innerHTML = !ready ? 'Choose a module to see your price.'
                : 'That is <b>' + esc(money(q.rate)) + '</b> per visit';
            var slab = slabAt(offer.modules, visits);
            $('.cp-slab').textContent = slab ? 'Slab: ' + slab + ' visits' : '';
            $('.cp-count b').textContent = picked.length + ' of ' + offer.modules.length;
            $('.cp-lines tbody').innerHTML = q.lines.map(function (l) {
                return '<tr><th scope="row">' + esc(l.name) + '</th><td>' + esc(l.rate ? num(l.rate) : 'Free') + '</td><td>' + esc(pay(l.amount)) + '</td></tr>';
            }).join('');
            $('.payg-sum').innerHTML = !ready || !q.tax.length ? ''
                : line('Grand Total', q.subtotal)
                    + q.tax.map(function (t) { return line(t.name, t.amount); }).join('');
            $('.cp-picked').hidden = !ready;
            showMore();
            $('.cp-clear').hidden = !picked.length;
            $('.cp-bar b').textContent = money(0).replace('0', pay(ready ? q.total : 0)); // not in the box: with its symbol
            $('.cp-bar span').textContent = (picked.length ? plural(picked.length, 'module') : 'No modules') + ', see details';

            var url = offer.signup_url + (offer.signup_url.indexOf('?') === -1 ? '?' : '&')
                + encodeURIComponent(offer.modules_param) + '=' + picked.map(function (m) { return encodeURIComponent(m.id); }).join(',');
            $$('.cp-go').forEach(function (a) {
                a.href = ready ? url : '#panel-custom';
                a.setAttribute('aria-disabled', String(!ready));
            });
            if (ready) $('.cp-note').textContent = '';
        }

        // Phones hide scroll bars: say how many selected modules are further down
        var list = $('.cp-lines'), more = $('.cp-more');
        function showMore() {
            var end = list.getBoundingClientRect().bottom;
            var below = $$('.cp-lines tbody tr').filter(function (r) { return r.getBoundingClientRect().bottom > end + 8; }).length;
            more.hidden = list.scrollHeight <= list.clientHeight + 1; // keeps its place while scrolling
            more.textContent = below ? '↓ ' + plural(below, 'more module') + ', scroll to see' : '↑ Back to the first module';
            more.dataset.end = below ? '' : '1';
        }
        list.addEventListener('scroll', showMore, { passive: true });
        window.addEventListener('resize', showMore);
        more.addEventListener('click', function () {
            list.scrollTo({ top: more.dataset.end ? 0 : list.scrollTop + list.clientHeight - 80, behavior: 'smooth' });
        });

        // On a phone the summary is below the long list of modules
        $('.cp-see').addEventListener('click', function () { $('.payg-calc').scrollIntoView({ behavior: 'smooth', block: 'start' }); });

        boxes.forEach(function (b) { b.addEventListener('change', update); });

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
                // Adds the modules of the plan, or takes away those no other tapped plan has
                var add = !isOn(t), ids = planModules(t);
                t.setAttribute('aria-pressed', String(add));
                var kept = [].concat.apply([], tags.filter(isOn).map(planModules));
                boxes.forEach(function (b) {
                    var id = offer.modules[b.dataset.i].id;
                    if (ids.indexOf(id) !== -1) b.checked = add || kept.indexOf(id) !== -1;
                });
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
            }, { rootMargin: '0px 0px -40px 0px' }).observe($('.payg-calc .payg-total'));
            // The WhatsApp and "to top" buttons would cover it
            new IntersectionObserver(function (entries) {
                document.body.classList.toggle('cp-open', entries[entries.length - 1].isIntersecting);
            }).observe(panel);
        }
        setVisits(input);
    }

    function init() {
        var data = window.HO_CUSTOM, panel = document.getElementById('panel-custom'), tab = document.getElementById('tab-custom');
        if (!data || !panel || !tab || !/^https?:\/\//i.test(data.offer.signup_url)) return;

        var section = panel.closest('section');
        function money(v) { return data.currency + num(v); }
        panel.innerHTML = render(data.offer, data.currency);
        wire(panel, data.offer, money);

        // Users, billing cycle and offers above belong to the ready-made plans
        tab.style.display = '';
        section.classList.add('has-custom');
        [].forEach.call(section.querySelectorAll('.product-tab'), function (t) {
            t.addEventListener('click', function () {
                section.classList.toggle('is-custom', t === tab);
                var row = t.parentNode, a = t.getBoundingClientRect(), b = row.getBoundingClientRect(); // all tabs do not fit on a phone
                row.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
            });
        });
        if (ARRIVED_AT === '#tab-custom' || /[?&]pricing=custom\b/.test(location.search)) tab.click();
    }

    if (window.HO_PRICING_READY) init();
    else document.addEventListener('ho:pricing-ready', init, { once: true });
})();
