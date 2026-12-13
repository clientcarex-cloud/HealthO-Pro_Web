/**
 * "Custom Plan" tab of the pricing page: tick the modules you need, see the price, and sign
 * up with exactly those. Modules, prices and billing periods come from the SaaS admin through
 * api/plans.php; without an offer there, the tab stays hidden.
 *
 * The sign-up link carries only the choice. The SaaS works the price out again.
 */
(function () {
    'use strict';

    var PERIODS = { 1: 'Monthly', 3: 'Quarterly', 6: 'Half-yearly', 12: 'Yearly' };
    var ARRIVED_AT = location.hash;

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function cents(v) { return Math.round(v * 100) / 100; }
    function plural(n, one) { return n + ' ' + one + (n === 1 ? '' : 's'); }

    // Same rules as the SaaS: perfex_saas_module_period_price, perfex_saas_custom_plan_quote
    function modulePrice(m, months) {
        return months >= 12 && m.year !== null ? cents(m.year * months / 12) : cents(m.month * months);
    }
    function quote(offer, picked, months, users) {
        var extra = Math.max(0, users - offer.users);
        var seats = cents(extra * offer.user_price * months);
        var modules = picked.reduce(function (t, m) { return t + modulePrice(m, months); }, 0);
        var subtotal = cents(seats + modules);
        var tax = offer.taxes.map(function (t) { return { name: t.name + ' ' + t.rate + '%', amount: subtotal * t.rate / 100 }; });
        return {
            extra: extra, seats: seats, modules: cents(modules), subtotal: subtotal, tax: tax,
            total: tax.reduce(function (t, x) { return t + x.amount; }, subtotal)
        };
    }

    function render(offer, money) {
        var groups = [], byName = {}, named = offer.modules.some(function (m) { return m.group; });
        offer.modules.forEach(function (m, i) {
            var name = m.group || (named ? 'More modules' : 'Modules');
            if (!byName[name]) groups.push(byName[name] = { name: name, html: '' });
            byName[name].html += '<label class="payg-opt" data-find="' + esc((m.name + ' ' + m.desc + ' ' + name).toLowerCase()) + '"><input type="checkbox" data-i="' + i + '">'
                + '<span class="payg-opt-text"><b>' + esc(m.name) + '</b>' + (m.desc ? '<small>' + esc(m.desc) + '</small>' : '') + '</span>'
                + '<span class="payg-opt-price"></span></label>';
        });
        var users = offer.users && offer.user_price > 0;

        return '<div class="payg-card cp-card"><div>'
            + '<h3>Build your own plan</h3>'
            + '<p class="payg-desc">Choose only the modules you need. You can add more at any time.</p>'
            + '<div class="cp-tools"><input type="search" placeholder="Search ' + offer.modules.length + ' modules" aria-label="Search modules">'
            + '<button type="button" class="cp-clear" hidden>Clear selection</button></div>'
            + groups.map(function (g) {
                return '<fieldset class="cp-group"><legend class="sr-only">' + esc(g.name) + '</legend>'
                    + '<div class="cp-group-head"><span>' + esc(g.name) + '</span><em></em><button type="button" aria-label="Select all in ' + esc(g.name) + '">Select all</button></div>'
                    + '<div class="payg-opts">' + g.html + '</div></fieldset>';
            }).join('')
            + '<p class="cp-none" hidden>No module matches your search.</p>'
            + '</div>'
            + '<div class="payg-calc">'
            + (offer.months.length > 1 ? '<div class="cp-periods" role="group" aria-label="Billing period">' + offer.months.map(function (m) {
                return '<button type="button" data-months="' + m + '">' + esc(PERIODS[m] || m + ' months') + '</button>';
            }).join('') + '</div>' : '')
            + (users ? '<div class="cp-users"><span id="cpUsersLabel">Users</span><div class="cp-stepper">'
                + '<button type="button" data-step="-1" aria-label="One user less">−</button>'
                + '<input type="number" min="' + offer.users + '" max="' + offer.max_users + '" value="' + offer.users + '" inputmode="numeric" aria-labelledby="cpUsersLabel">'
                + '<button type="button" data-step="1" aria-label="One user more">+</button></div></div>' : '')
            + '<div class="payg-total" aria-live="polite"></div><p class="payg-how"></p><dl class="payg-lines"></dl>'
            + '<a class="btn btn-primary btn-lg cp-go">' + (offer.trial_days ? 'Start ' + offer.trial_days + '-day free trial' : 'Create my account') + '</a>'
            + '<p class="cp-note" role="status"></p>'
            + '</div></div>'
            + '<div class="cp-bar"><div><b></b><span></span></div><a class="btn btn-primary cp-go">' + (offer.trial_days ? 'Free trial' : 'Create account') + '</a></div>';
    }

    function wire(panel, offer, money) {
        var $ = function (s) { return panel.querySelector(s); };
        var $$ = function (s) { return [].slice.call(panel.querySelectorAll(s)); };
        var rows = $$('.payg-opt'), boxes = rows.map(function (r) { return r.querySelector('input'); });
        var groups = $$('.cp-group'), usersInput = $('.cp-users input'), search = $('input[type=search]');
        var months = Math.max.apply(null, offer.months), priced = 0;

        function users() {
            if (!usersInput) return offer.users;
            return Math.min(offer.max_users, Math.max(offer.users, parseInt(usersInput.value, 10) || 0));
        }
        function line(label, amount) { return '<dt>' + esc(label) + '</dt><dd>' + esc(money(amount)) + '</dd>'; }

        function update() {
            var picked = boxes.filter(function (b) { return b.checked; }).map(function (b) { return offer.modules[b.dataset.i]; });
            var q = quote(offer, picked, months, users()), ready = picked.length > 0 && q.subtotal > 0;

            if (priced !== months) { // module prices follow the billing period, quoted per month
                priced = months;
                rows.forEach(function (r, i) {
                    var p = modulePrice(offer.modules[i], months) / months;
                    r.querySelector('.payg-opt-price').innerHTML = p ? esc(money(p)) + '<small>per month</small>' : 'Free';
                });
                $$('.cp-periods button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.months === months)); });
            }
            groups.forEach(function (g) {
                var own = [].slice.call(g.querySelectorAll('input')), on = own.filter(function (b) { return b.checked; });
                var sum = on.reduce(function (t, b) { return t + modulePrice(offer.modules[b.dataset.i], months) / months; }, 0);
                g.querySelector('em').textContent = on.length ? on.length + ' of ' + own.length + ' · ' + money(sum) : '';
                g.querySelector('.cp-group-head button').textContent = on.length === own.length ? 'Clear' : 'Select all';
            });

            var period = months === 1 ? 'a month' : months === 12 ? 'a year' : 'every ' + months + ' months';
            $('.payg-total').textContent = money(ready ? q.total : 0);
            $('.payg-how').textContent = !ready ? 'Choose a module to see your price.'
                : period + (q.tax.length ? ', tax included' : '') + (months > 1 ? '. That is ' + money(q.total / months) + ' a month.' : '');
            $('.payg-lines').innerHTML = !ready ? ''
                : picked.map(function (m) { return line(m.name, modulePrice(m, months)); }).join('')
                    + (q.seats ? line(plural(q.extra, 'extra user'), q.seats) : '')
                    + q.tax.map(function (t) { return line(t.name, t.amount); }).join('');
            $('.payg-lines').hidden = !ready;
            $('.cp-clear').hidden = !picked.length;
            $('.cp-bar b').textContent = money(ready ? q.total : 0);
            $('.cp-bar span').textContent = picked.length ? plural(picked.length, 'module') + ', ' + period : 'No modules chosen';

            var url = offer.signup_url + (offer.signup_url.indexOf('?') === -1 ? '?' : '&')
                + encodeURIComponent(offer.modules_param) + '=' + picked.map(function (m) { return encodeURIComponent(m.id); }).join(',')
                + '&' + encodeURIComponent(offer.terms_param) + '=' + months + '-' + users();
            $$('.cp-go').forEach(function (a) {
                a.href = ready ? url : '#panel-custom';
                a.setAttribute('aria-disabled', String(!ready));
            });
            if (ready) $('.cp-note').textContent = '';
        }

        $('.payg-card').addEventListener('change', update);
        $$('.cp-periods button').forEach(function (b) { b.addEventListener('click', function () { months = +b.dataset.months; update(); }); });
        if (usersInput) {
            usersInput.addEventListener('input', update);
            usersInput.addEventListener('blur', function () { usersInput.value = users(); });
            $$('.cp-stepper button').forEach(function (b) {
                b.addEventListener('click', function () { usersInput.value = users() + (+b.dataset.step); usersInput.value = users(); update(); });
            });
        }
        $('.cp-clear').addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); update(); });
        groups.forEach(function (g) {
            g.querySelector('.cp-group-head button').addEventListener('click', function () {
                // With a search on, only what is on screen
                var own = [].slice.call(g.querySelectorAll('.payg-opt:not([hidden]) input'));
                var all = own.every(function (b) { return b.checked; });
                own.forEach(function (b) { b.checked = !all; });
                update();
            });
        });
        search.addEventListener('input', function () {
            var words = search.value.toLowerCase().split(/\s+/).filter(Boolean), any = false;
            rows.forEach(function (r) { r.hidden = !words.every(function (w) { return r.dataset.find.indexOf(w) !== -1; }); });
            groups.forEach(function (g) {
                g.hidden = !g.querySelector('.payg-opt:not([hidden])');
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
        update();
    }

    function init() {
        var data = window.HO_CUSTOM, panel = document.getElementById('panel-custom'), tab = document.getElementById('tab-custom');
        if (!data || !panel || !tab || !/^https?:\/\//i.test(data.offer.signup_url)) return;

        var section = panel.closest('section');
        function money(v) { return data.currency + Number(cents(v)).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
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
