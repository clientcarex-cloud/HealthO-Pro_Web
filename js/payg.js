/**
 * Pay-as-you-go pricing: the Subscription / Pay as you go switch, one price card per
 * product with its volume slabs, the modules a visitor can add, and a live monthly estimate.
 * The picked modules travel to the sign-up page in the link.
 *
 * Everything (prices, slabs, which model is offered and which opens first) comes from the
 * SaaS admin through api/plans.php. With nothing sold per visit, this file does nothing.
 */
(function () {
    'use strict';

    var NAMES = { hims: 'HIMS', lims: 'LIMS', cims: 'CIMS', ris: 'RIS', pms: 'PMS', bbms: 'BBMS' };
    var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    var ARRIVED_AT = location.hash; // selecting a tab rewrites it later

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function num(v) { return Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
    function link(url) { return /^https?:\/\//i.test(url) ? url : 'contact'; }

    // Same rules as the SaaS billing engine (perfex_saas_payg_calculate). n: visits to pay for.
    // By volume, the slab reached sets one price for all; graduated, each slab counts at its own.
    function charge(slabs, n, graduated) {
        var from = 1, stepped = 0, reached = 0;
        for (var i = 0; i < slabs.length; i++) {
            var s = slabs[i];
            if (n >= from) {
                reached = i;
                stepped += ((s.upto ? Math.min(n, s.upto) : n) - from + 1) * s.rate;
            }
            if (!s.upto) break;
            from = s.upto + 1;
        }
        return { slab: reached, rate: slabs[reached].rate, amount: graduated ? stepped : n * slabs[reached].rate };
    }
    /** A module has slabs, or one price for any number of visits. */
    function slabsOf(module, price) { return module.slabs && module.slabs.length ? module.slabs : [{ upto: 0, rate: price }]; }
    window.HO_SLABS = { charge: charge, of: slabsOf }; // for js/custom-plan.js

    function estimate(plan, visits, picked) {
        var n = Math.max(0, visits - plan.free_units), graduated = plan.slab_mode === 'graduated';
        var base = charge(plan.slabs, n, graduated), usage = base.amount, reached = base.slab;
        var modules = picked.map(function (o) {
            return { name: o.name, amount: o.per === 'month' ? o.price : charge(slabsOf(o, o.price), n, graduated).amount };
        });
        var sum = modules.reduce(function (t, m) { return t + m.amount; }, usage);
        var subtotal = Math.max(plan.minimum, sum);
        var tax = (plan.taxes || []).map(function (t) { return { name: t.name + ' ' + num(t.rate) + '%', amount: subtotal * t.rate / 100 }; });
        return {
            slab: reached, rate: plan.slabs[reached].rate, chargeable: n, usage: usage, modules: modules, topup: subtotal - sum, subtotal: subtotal, tax: tax,
            total: tax.reduce(function (t, x) { return t + x.amount; }, subtotal)
        };
    }

    function slabLabel(slabs, i) {
        var from = i ? slabs[i - 1].upto + 1 : 1;
        if (!slabs[i].upto) return i ? 'Above ' + num(from - 1) : 'All visits';
        return num(from) + ' – ' + num(slabs[i].upto);
    }

    function optionsHtml(plan, cur) {
        if (!plan.options.length) return '';
        var groups = [], byName = {};
        plan.options.forEach(function (o, i) {
            var name = o.group || (plan.options.some(function (x) { return x.group; }) ? 'More modules' : '');
            if (!byName[name]) groups.push(byName[name] = { name: name, html: '' });
            byName[name].html += '<label class="payg-opt"><input type="checkbox" data-i="' + i + '"' + (o['default'] ? ' checked' : '') + '>'
                + '<span class="payg-opt-text"><b>' + esc(o.name) + '</b>' + (o.desc ? '<small>' + esc(o.desc) + '</small>' : '') + '</span>'
                + '<span class="payg-opt-price"></span></label>';
        });
        return '<h4 class="payg-sub">Add the modules you need</h4>'
            + groups.map(function (g) { return '<fieldset class="payg-opts"><legend' + (g.name ? '' : ' class="sr-only"') + '>' + esc(g.name || 'Modules') + '</legend>' + g.html + '</fieldset>'; }).join('');
    }

    function cardHtml(product, plan, cur, index) {
        var id = 'payg-' + product + '-' + index;
        var freeBase = plan.slabs.every(function (s) { return !s.rate; }); // charged by module only
        var fine = [];
        if (plan.slabs.length > 1) {
            fine.push(plan.slab_mode === 'graduated' ? 'Visits in each slab are charged at that slab\'s price.' : 'The slab you reach sets one price for all visits of the month.');
        }
        if (plan.free_units) fine.push('First ' + num(plan.free_units) + ' visits free every month.');
        if (plan.minimum) fine.push('Minimum ' + cur + num(plan.minimum) + ' a month.');
        fine.push('Billed monthly, with ' + plan.grace_days + ' days of grace to pay.' + (plan.taxes ? (plan.taxes.length ? ' Prices are before tax.' : '') : ' GST extra.'));

        function list(names) {
            return '<ul class="payg-feats">' + names.map(function (f) { return '<li>' + CHECK + '<span>' + esc(f) + '</span></li>'; }).join('') + '</ul>';
        }
        var modules = plan.modules || [];

        return '<div class="payg-card" id="' + id + '">'
            + '<div>'
            + (plan.badge ? '<span class="payg-badge">' + esc(plan.badge) + '</span>' : '')
            + '<h3>' + esc(plan.name || NAMES[product] + ' Pay as you go') + '</h3>'
            + '<p class="payg-desc">' + esc(plan.desc || 'Pay only for the patient visits you register. No fixed licence fee.') + '</p>'
            + (freeBase ? '' : '<table class="payg-slabs"><thead><tr><th scope="col">Patient visits a month</th><th scope="col">Price per visit</th></tr></thead><tbody>'
            + plan.slabs.map(function (s, i) { return '<tr><td>' + slabLabel(plan.slabs, i) + '</td><td>' + esc(cur) + num(s.rate) + '</td></tr>'; }).join('')
            + '</tbody></table>')
            + optionsHtml(plan, cur)
            + '<p class="payg-fine">' + esc(fine.join(' ')) + '</p>'
            + (plan.features.length ? list(plan.features) : '')
            + (modules.length ? '<details class="plan-feats"><summary>' + (modules.length === 1 ? '1 module' : modules.length + ' modules') + ' included</summary>' + list(modules) + '</details>' : '')
            + '</div>'
            + '<div class="payg-calc">'
            // The one currency symbol of this box: the amounts below go without
            + '<h4 class="payg-title">Your price in ' + esc(cur) + '</h4>'
            + '<div class="payg-visits"><label for="' + id + '-n">Patient visits a month</label>'
            + '<input type="number" id="' + id + '-n" min="0" max="1000000" step="1" inputmode="numeric" value="1000"></div>'
            + '<input type="range" class="user-range" min="0" step="10" aria-label="Patient visits a month">'
            + '<dl class="payg-lines"></dl><dl class="payg-sum"></dl>'
            + '<div class="payg-pay"><div><span>Total to pay every month</span><p class="payg-how"></p></div><div class="payg-total" aria-live="polite"></div></div>'
            + '<a class="btn btn-primary btn-lg payg-go" href="' + esc(link(plan.signup_url)) + '">' + (plan.trial_days ? 'Start ' + plan.trial_days + '-day free trial' : 'Get started') + '</a>'
            + '</div></div>';
    }

    function wireCard(card, plan, cur) {
        var input = card.querySelector('input[type=number]'), range = card.querySelector('input[type=range]');
        var rows = card.querySelectorAll('.payg-slabs tbody tr');
        var last = plan.slabs.length > 1 ? plan.slabs[plan.slabs.length - 2].upto : 0;
        range.max = Math.max(5000, Math.ceil(last * 1.5 / 100) * 100);
        var boxes = [].slice.call(card.querySelectorAll('.payg-opt input')), go = card.querySelector('.payg-go');
        function pay(v) { v = Math.round(v * 100) / 100; return v.toLocaleString('en-IN', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
        function line(label, amount) { return '<dt>' + esc(label) + '</dt><dd>' + esc(pay(amount)) + '</dd>'; }

        function update(source) {
            var visits = Math.min(1000000, Math.max(0, parseInt(source.value, 10) || 0));
            if (source !== input) input.value = visits;
            if (source !== range) range.value = visits;
            range.style.setProperty('--fill', Math.min(100, visits / range.max * 100) + '%');

            var picked = boxes.filter(function (b) { return b.checked; }).map(function (b) { return plan.options[b.dataset.i]; });
            var e = estimate(plan, visits, picked);
            boxes.forEach(function (b) { // the price of each module in the slab reached
                var o = plan.options[b.dataset.i], rate = o.per === 'month' ? o.price : charge(slabsOf(o, o.price), e.chargeable).rate;
                b.closest('.payg-opt').querySelector('.payg-opt-price').innerHTML = rate ? '+' + esc(cur) + num(rate) + '<small>per ' + o.per + '</small>' : 'Free';
            });
            card.querySelector('.payg-total').textContent = pay(e.total);
            card.querySelector('.payg-how').textContent = plan.taxes ? '' : 'GST is extra.';
            card.querySelector('.payg-lines').innerHTML =
                (e.usage || !picked.length ? line(num(e.chargeable) + (plan.free_units ? ' paid' : '') + (e.chargeable === 1 ? ' visit' : ' visits')
                    + (plan.slab_mode === 'graduated' && plan.slabs.length > 1 ? '' : ' × ' + num(e.rate)), e.usage) : '')
                + e.modules.map(function (m) { return line(m.name, m.amount); }).join('')
                + (e.topup > 0.004 ? line('Up to the minimum charge', e.topup) : '');
            card.querySelector('.payg-sum').innerHTML = !e.tax.length ? ''
                : line('Grand Total', e.subtotal)
                    + e.tax.map(function (t) { return line(t.name, t.amount); }).join('');
            if (plan.options.length && /^https?:/i.test(plan.signup_url)) {
                go.href = plan.signup_url + (plan.signup_url.indexOf('?') === -1 ? '?' : '&') + encodeURIComponent(plan.param) + '='
                    + picked.map(function (o) { return encodeURIComponent(o.id); }).join(',');
            }
            rows.forEach(function (r, i) { r.classList.toggle('on', i === e.slab); });
        }
        input.addEventListener('input', function () { update(input); });
        input.addEventListener('blur', function () { input.value = parseInt(input.value, 10) || 0; });
        range.addEventListener('input', function () { update(range); });
        boxes.forEach(function (b) { b.addEventListener('change', function () { update(input); }); });
        update(input);
    }

    function init() {
        var data = window.HO_PAYG;
        if (!data || !data.groups) return;

        var section = null, soldPerVisit = {};
        Object.keys(data.groups).forEach(function (product) {
            var panel = document.getElementById('panel-' + product);
            if (!panel) return;
            section = section || panel.closest('section');
            soldPerVisit[product] = true;

            var box = document.createElement('div');
            box.className = 'payg-live';
            box.innerHTML = data.groups[product].map(function (p, i) { return cardHtml(product, p, data.currency, i); }).join('');
            data.groups[product].forEach(function (p, i) { wireCard(box.children[i], p, data.currency); });

            var fixed = panel.querySelector('.payg'); // RIS: the built-in block gives way to live prices
            if (fixed) { fixed.remove(); box.classList.add('always'); }
            panel.appendChild(box);
        });
        if (!section) return;

        // The Custom Plan tab is the same for both models (js/custom-plan.js)
        var tabs = [].slice.call(section.querySelectorAll('.product-tab:not([data-product="custom"])'));
        var toggle = section.querySelector('.model-toggle');

        // What the subscription side sells was already decided by script.js: it hides the rest
        var bySubscription = {};
        tabs.forEach(function (t) { bySubscription[t.dataset.product] = t.style.display !== 'none'; });
        var hasSubscription = tabs.length ? tabs.some(function (t) { return bySubscription[t.dataset.product]; }) : section.style.display !== 'none';

        function apply(model) {
            var payg = model === 'payg';
            section.classList.toggle('is-payg', payg);
            if (toggle) toggle.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.model === model)); });

            if (!tabs.length) {
                if (payg) {
                    section.style.display = '';
                    var only = section.querySelector('.price-panel');
                    only.style.display = '';
                    only.classList.add('active');
                }
                return;
            }
            tabs.forEach(function (t) {
                var product = t.dataset.product, show = payg ? !!soldPerVisit[product] : bySubscription[product];
                var panel = document.getElementById('panel-' + product);
                t.style.display = show ? '' : 'none';
                if (panel) panel.style.display = show ? '' : 'none';
            });
            var active = section.querySelector('.product-tab.active');
            if (!active || active.style.display === 'none') {
                var first = tabs.filter(function (t) { return t.style.display !== 'none'; })[0];
                if (first) first.click();
            }
        }

        var both = data.mode === 'both' && hasSubscription;
        if (toggle && both) {
            toggle.hidden = false;
            toggle.addEventListener('click', function (e) {
                var b = e.target.closest('button');
                if (b) apply(b.dataset.model);
            });
        }

        // Links: ?pricing=payg or ?pricing=subscription, and #plan-... opens the subscription card
        var wanted = (/[?&]pricing=(payg|subscription)\b/.exec(location.search) || [])[1];
        if (!wanted && /^#plan-/.test(ARRIVED_AT)) wanted = 'subscription';
        // #tab-pms: script.js could not open a tab that was still hidden
        var product = (/^#tab-(\w+)$/.exec(ARRIVED_AT) || [])[1];
        var tab = tabs.filter(function (t) { return t.dataset.product === product; })[0];
        if (!wanted && soldPerVisit[product] && !bySubscription[product]) wanted = 'payg';
        apply(!both ? 'payg' : (wanted || data.first || 'subscription'));
        if (tab && tab.style.display !== 'none' && !tab.classList.contains('active')) tab.click();
    }

    if (window.HO_PRICING_READY) init();
    else document.addEventListener('ho:pricing-ready', init, { once: true });
})();
