/**
 * Pay-as-you-go pricing: the Subscription / Pay as you go switch, one price card per
 * product with its volume slabs, and a live monthly estimate.
 *
 * Everything (prices, slabs, which model is offered and which opens first) comes from the
 * SaaS admin through api/plans.php. With nothing sold per visit, this file does nothing.
 */
(function () {
    'use strict';

    var NAMES = { hims: 'HIMS', lims: 'LIMS', cims: 'CIMS', ris: 'RIS / RIMS' };
    var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    var FEATURES_SHOWN = 12;
    var ARRIVED_AT = location.hash; // selecting a tab rewrites it later

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function num(v) { return Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
    function link(url) { return /^https?:\/\//i.test(url) ? url : 'contact'; }

    // Same rules as the SaaS billing engine (perfex_saas_payg_calculate)
    function estimate(plan, visits) {
        var n = Math.max(0, visits - plan.free_units), from = 1, stepped = 0, reached = 0;
        for (var i = 0; i < plan.slabs.length; i++) {
            var s = plan.slabs[i];
            if (n >= from) {
                reached = i;
                stepped += ((s.upto ? Math.min(n, s.upto) : n) - from + 1) * s.rate;
            }
            if (!s.upto) break;
            from = s.upto + 1;
        }
        var usage = plan.slab_mode === 'graduated' ? stepped : n * plan.slabs[reached].rate;
        return { slab: reached, rate: plan.slabs[reached].rate, chargeable: n, total: Math.max(plan.minimum, usage), minimum: plan.minimum > usage };
    }

    function slabLabel(slabs, i) {
        var from = i ? slabs[i - 1].upto + 1 : 1;
        if (!slabs[i].upto) return i ? 'Above ' + num(from - 1) : 'All visits';
        return num(from) + ' – ' + num(slabs[i].upto);
    }

    function cardHtml(product, plan, cur, index) {
        var id = 'payg-' + product + '-' + index;
        var fine = [];
        if (plan.slabs.length > 1) {
            fine.push(plan.slab_mode === 'graduated' ? 'Visits in each slab are charged at that slab\'s price.' : 'The slab you reach sets one price for all visits of the month.');
        }
        if (plan.free_units) fine.push('First ' + num(plan.free_units) + ' visits free every month.');
        if (plan.minimum) fine.push('Minimum ' + cur + num(plan.minimum) + ' a month.');
        fine.push('Billed monthly, with ' + plan.grace_days + ' days of grace to pay. GST extra.');

        var feats = plan.features.map(function (f, i) {
            return '<li' + (i >= FEATURES_SHOWN ? ' hidden' : '') + '>' + CHECK + '<span>' + esc(f) + '</span></li>';
        }).join('');

        return '<div class="payg-card" id="' + id + '">'
            + '<div>'
            + (plan.badge ? '<span class="payg-badge">' + esc(plan.badge) + '</span>' : '')
            + '<h3>' + esc(plan.name || NAMES[product] + ' Pay as you go') + '</h3>'
            + '<p class="payg-desc">' + esc(plan.desc || 'Pay only for the patient visits you register. No fixed licence fee.') + '</p>'
            + '<table class="payg-slabs"><thead><tr><th scope="col">Patient visits a month</th><th scope="col">Price per visit</th></tr></thead><tbody>'
            + plan.slabs.map(function (s, i) { return '<tr><td>' + slabLabel(plan.slabs, i) + '</td><td>' + esc(cur) + num(s.rate) + '</td></tr>'; }).join('')
            + '</tbody></table>'
            + '<p class="payg-fine">' + esc(fine.join(' ')) + '</p>'
            + (feats ? '<ul class="payg-feats">' + feats + '</ul>' : '')
            + (plan.features.length > FEATURES_SHOWN ? '<button type="button" class="payg-more">Show all ' + plan.features.length + ' features</button>' : '')
            + '</div>'
            + '<div class="payg-calc">'
            + '<label for="' + id + '-n">Patient visits a month</label>'
            + '<input type="number" id="' + id + '-n" min="0" max="1000000" step="1" inputmode="numeric" value="1000">'
            + '<input type="range" class="user-range" min="0" step="10" aria-label="Patient visits a month">'
            + '<div class="payg-total" aria-live="polite"></div>'
            + '<p class="payg-how"></p>'
            + '<a class="btn btn-primary btn-lg" href="' + esc(link(plan.signup_url)) + '">' + (plan.trial_days ? 'Start ' + plan.trial_days + '-day free trial' : 'Get started') + '</a>'
            + '</div></div>';
    }

    function wireCard(card, plan, cur) {
        var input = card.querySelector('input[type=number]'), range = card.querySelector('input[type=range]');
        var rows = card.querySelectorAll('.payg-slabs tbody tr');
        var last = plan.slabs.length > 1 ? plan.slabs[plan.slabs.length - 2].upto : 0;
        range.max = Math.max(5000, Math.ceil(last * 1.5 / 100) * 100);

        function update(source) {
            var visits = Math.min(1000000, Math.max(0, parseInt(source.value, 10) || 0));
            if (source !== input) input.value = visits;
            if (source !== range) range.value = visits;
            range.style.setProperty('--fill', Math.min(100, visits / range.max * 100) + '%');

            var e = estimate(plan, visits);
            card.querySelector('.payg-total').textContent = cur + num(Math.round(e.total * 100) / 100);
            card.querySelector('.payg-how').textContent = e.minimum ? 'a month, the minimum charge'
                : !e.chargeable ? 'a month'
                : plan.slab_mode === 'graduated' ? 'a month, about ' + cur + num(e.total / e.chargeable) + ' per visit'
                : 'a month: ' + num(e.chargeable) + (plan.free_units ? ' paid' : '') + (e.chargeable === 1 ? ' visit × ' : ' visits × ') + cur + num(e.rate);
            rows.forEach(function (r, i) { r.classList.toggle('on', i === e.slab); });
        }
        input.addEventListener('input', function () { update(input); });
        input.addEventListener('blur', function () { input.value = parseInt(input.value, 10) || 0; });
        range.addEventListener('input', function () { update(range); });
        update(input);

        var more = card.querySelector('.payg-more');
        if (more) more.addEventListener('click', function () {
            card.querySelectorAll('.payg-feats li[hidden]').forEach(function (li) { li.hidden = false; });
            more.remove();
        });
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

        var tabs = [].slice.call(section.querySelectorAll('.product-tab'));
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
        apply(!both ? 'payg' : (wanted || data.first || 'subscription'));
    }

    if (window.HO_PRICING_READY) init();
    else document.addEventListener('ho:pricing-ready', init, { once: true });
})();
