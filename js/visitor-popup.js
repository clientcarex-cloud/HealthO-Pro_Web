/* ==========================================================================
   Visitor pop-up — opens partials/visitor-popup.php when a visitor
     idle    does nothing for 45 seconds
     exit    moves the mouse out of the top of the window, or (phones) flicks
             back up after reading a good part of the page
     return  comes back after 20+ seconds in another tab
   Shown at most once every 3 days, and not for 90 days after any enquiry
   (script.js sets that). Preview any version with ?visitor-popup=idle|exit|return
   ========================================================================== */
(function () {
    'use strict';

    var IDLE_MS = 45000, AWAY_MS = 20000, MIN_STAY_MS = 8000, QUIET_MS = 3 * 864e5;
    var KEY = 'ho_vp_quiet'; // timestamp until which the pop-up stays away

    var COPY = {
        exit: ['Leaving without your prescription?', 'Take a 30-second check-up. Tap what hurts at your facility.'],
        idle: ['Still there? Let’s check the pulse.', 'Take a 30-second check-up. Tap what hurts at your facility.'],
        'return': ['Welcome back. Ready for your check-up?', 'It takes 30 seconds. Tap what hurts at your facility.']
    };

    var init = function () {
        var vp = document.getElementById('visitorPopup');
        if (!vp) return;

        var dialog = vp.querySelector('.vp-dialog');
        var form = vp.querySelector('form');
        var message = form.elements.message;
        var list = vp.querySelector('[data-rx-list]');
        var symptoms = [].slice.call(vp.querySelectorAll('.vp-symptom'));
        var loadedAt = Date.now();
        var finished = false; // shown, or not wanted, on this page view
        var lastFocus = null;

        var isOpen = function () { return vp.classList.contains('open'); };
        var quietUntil = function () { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } };
        var setQuiet = function (until) {
            try { localStorage.setItem(KEY, String(Math.max(until, quietUntil()))); } catch (e) { /* storage blocked */ }
        };

        /* ---------- Open / close ---------- */
        // Never on top of something the visitor is already doing.
        var busy = function () {
            var a = document.activeElement;
            return document.hidden
                || document.body.classList.contains('demo-open')
                || document.body.style.overflow === 'hidden'           // mobile menu
                || (a && (a.form || a.tagName === 'IFRAME'))            // filling in a form (the price calculator is not one), or watching a video
                || Date.now() - loadedAt < MIN_STAY_MS;
        };

        var open = function (why) {
            finished = true;
            setQuiet(Date.now() + QUIET_MS);
            vp.querySelector('#vpTitle').textContent = COPY[why][0];
            vp.querySelector('#vpSub').textContent = COPY[why][1];
            // Shows in the CRM and the e-mail as the page the lead came from.
            form.elements.form_page.value = location.pathname + ' (visitor pop-up: ' + why + ')';
            var pageInterest = vp.getAttribute('data-page-interest');
            if (pageInterest && !form.elements.interest.value) form.elements.interest.value = pageInterest;
            lastFocus = document.activeElement;
            vp.classList.add('open');
            document.body.classList.add('vp-open');
            dialog.focus({ preventScroll: true }); // the card, not a field: keeps phone keyboards closed
            if (window.gtag) window.gtag('event', 'visitor_popup_open', { trigger: why });
        };

        var tryOpen = function (why) {
            if (finished || busy() || quietUntil() > Date.now()) return;
            open(why);
        };

        var close = function () {
            vp.classList.remove('open');
            document.body.classList.remove('vp-open');
            if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        };

        vp.querySelector('.vp-close').addEventListener('click', close);
        vp.addEventListener('mousedown', function (e) { if (e.target === vp) close(); });
        document.addEventListener('keydown', function (e) {
            if (!isOpen()) return;
            if (e.key === 'Escape') { close(); return; }
            if (e.key !== 'Tab') return;
            var f = [].filter.call(dialog.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea'), function (el) {
                return !el.disabled && el.offsetParent !== null;
            });
            var first = f[0], last = f[f.length - 1], at = document.activeElement;
            if (e.shiftKey && (at === first || at === dialog)) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
        });

        /* ---------- Check-up: symptoms -> prescription + message ---------- */
        var written = ''; // the message we wrote; never touch one the visitor typed
        var prescribe = function () {
            var on = symptoms.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; });
            vp.querySelector('[data-pad]').classList.toggle('has-rx', on.length > 0);
            vp.querySelector('[data-pad]').classList.toggle('is-long', on.length > 2);
            vp.querySelector('[data-empty]').hidden = on.length > 0;
            vp.querySelector('[data-dose]').hidden = on.length === 0;

            symptoms.forEach(function (b, i) {
                var row = list.querySelector('[data-i="' + i + '"]');
                var want = on.indexOf(b) !== -1;
                if (row && !want) row.remove();
                if (!row && want) {
                    row = document.createElement('li');
                    row.setAttribute('data-i', i);
                    var name = document.createElement('b'), why = document.createElement('span');
                    name.textContent = b.getAttribute('data-rx');
                    why.textContent = b.getAttribute('data-why');
                    row.appendChild(name);
                    row.appendChild(why);
                    list.appendChild(row);
                    list.scrollTop = list.scrollHeight;
                }
            });

            if (message.value.trim() === '' || message.value === written) {
                written = on.length ? 'We need help with: ' + on.map(function (b) { return b.textContent.trim().toLowerCase(); }).join(', ') + '.' : '';
                message.value = written;
                if (written) message.closest('.field').classList.remove('error');
            }
        };
        symptoms.forEach(function (b) {
            b.addEventListener('click', function () {
                b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
                prescribe();
            });
        });
        form.elements.orgType.addEventListener('change', function () {
            var v = this.value;
            vp.querySelector('[data-patient]').textContent = v && v !== 'Other' ? 'your ' + v.toLowerCase() : 'your facility';
        });

        form.addEventListener('ho:lead-sent', function () {
            var done = vp.querySelector('[data-vp-done]');
            vp.querySelector('[data-vp-form]').hidden = true;
            done.hidden = false;
            if (isOpen()) done.focus();
        });

        /* ---------- Preview link ---------- */
        var preview = new URLSearchParams(location.search).get('visitor-popup');
        if (Object.prototype.hasOwnProperty.call(COPY, preview || '')) { open(preview); return; }

        /* ---------- Already in touch: an enquiry on this page, or a call / WhatsApp / e-mail click ---------- */
        document.addEventListener('ho:lead-sent', function () { finished = true; });
        document.addEventListener('click', function (e) {
            if (e.target.closest && e.target.closest('a[href^="tel:"], a[href^="mailto:"], a[href*="wa.me"]')) finished = true;
        });
        // Started filling in a form on the page itself: let them finish.
        document.addEventListener('input', function (e) {
            if (e.target.closest && e.target.closest('form') && !vp.contains(e.target)) finished = true;
        });

        /* ---------- Trigger: idle ---------- */
        var idleTimer;
        var restartIdle = function () {
            clearTimeout(idleTimer);
            if (finished) return;
            idleTimer = setTimeout(function () { tryOpen('idle'); restartIdle(); }, IDLE_MS);
        };
        ['mousemove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (ev) {
            window.addEventListener(ev, restartIdle, { passive: true });
        });
        restartIdle();

        /* ---------- Trigger: exit (mouse leaves towards the tabs / address bar) ---------- */
        document.addEventListener('mouseout', function (e) {
            if (!e.relatedTarget && e.clientY <= 0) tryOpen('exit');
        });

        /* ---------- Trigger: exit on phones (quick flick back up, finger-driven only) ---------- */
        var deepest = 0, lastTouch = 0, trail = [];
        window.addEventListener('touchmove', function () { lastTouch = Date.now(); }, { passive: true });
        window.addEventListener('scroll', function () {
            var now = Date.now(), y = window.scrollY;
            var room = document.documentElement.scrollHeight - window.innerHeight;
            if (room > 0) deepest = Math.max(deepest, y / room);
            trail.push([now, y]);
            while (now - trail[0][0] > 400) trail.shift();
            if (deepest > 0.35 && now - lastTouch < 800 && trail[0][1] - y > window.innerHeight) tryOpen('exit');
        }, { passive: true });

        /* ---------- Trigger: return from another tab ---------- */
        var leftAt = 0;
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) { leftAt = Date.now(); clearTimeout(idleTimer); return; }
            restartIdle();
            if (leftAt && Date.now() - leftAt >= AWAY_MS) setTimeout(function () { tryOpen('return'); }, 600);
        });
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
