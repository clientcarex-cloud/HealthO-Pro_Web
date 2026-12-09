/* Partner programme page (/partner): type-aware questions + AJAX submit to
   api/partner-apply.php, which stores the application in the CRM's CCX
   Partners module first and only then e-mails the team. */
(function () {
    'use strict';

    var form = document.getElementById('partnerForm');
    if (!form) return;

    var status = form.querySelector('.form-status');
    var pick = document.getElementById('ppTypePick');
    var consent = document.getElementById('ppConsent');
    var companyInput = form.querySelector('input[name="company_name"]');
    var companyReq = form.querySelector('[data-company-req]');

    // Individuals may apply for these without a company.
    var NO_COMPANY_NEEDED = ['referral', 'consultant', 'implementation'];

    function selectedType() {
        var r = form.querySelector('input[name="partner_type"]:checked');
        return r ? r : null;
    }

    function syncQuestions() {
        var r = selectedType();
        var ask = r ? (r.getAttribute('data-ask') || '').split(' ') : ['network'];
        form.querySelectorAll('.field[data-ask]').forEach(function (f) {
            f.hidden = ask.indexOf(f.getAttribute('data-ask')) === -1;
        });
        var needCompany = r && NO_COMPANY_NEEDED.indexOf(r.value) === -1;
        companyReq.hidden = !needCompany;
        companyInput.required = !!needCompany;
        companyInput.placeholder = needCompany ? 'Your company name' : 'Leave empty if applying as an individual';
        if (!needCompany) companyInput.closest('.field').classList.remove('error');
    }

    function choose(slug) {
        var r = form.querySelector('input[name="partner_type"][value="' + slug + '"]');
        if (r) { r.checked = true; pick.classList.remove('error'); syncQuestions(); }
    }

    form.querySelectorAll('input[name="partner_type"]').forEach(function (r) {
        r.addEventListener('change', function () { pick.classList.remove('error'); syncQuestions(); });
    });

    // Programme cards' "Apply as …" links pick the type without reloading.
    document.querySelectorAll('[data-pick]').forEach(function (a) {
        a.addEventListener('click', function (e) {
            e.preventDefault();
            choose(a.getAttribute('data-pick'));
            history.replaceState(null, '', '?type=' + a.getAttribute('data-pick') + '#apply');
            document.getElementById('apply').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    syncQuestions();

    // Best-effort location prefill — only fills fields the visitor left empty.
    fetch('https://ipwho.is/')
        .then(function (r) { return r.json(); })
        .then(function (d) {
            if (!d || d.success === false) return;
            [['country', d.country], ['state', d.region], ['city', d.city]].forEach(function (p) {
                var el = form.querySelector('input[name="' + p[0] + '"]');
                if (el && !el.value && p[1]) el.value = p[1];
            });
        })
        .catch(function () { /* optional */ });

    function leadSource() {
        var s = {};
        try { s = JSON.parse(localStorage.getItem('ho_lead_src')) || {}; } catch (e) { /* blocked */ }
        var f = s.first || {}, l = s.last || f;
        return {
            lead_source: (l.utm_source || 'direct') + ' / ' + (l.utm_medium || 'none'),
            utm_source: l.utm_source || '', utm_medium: l.utm_medium || '', utm_campaign: l.utm_campaign || '',
            utm_term: l.utm_term || '', utm_content: l.utm_content || '', click_id: l.click_id || '',
            first_source: (f.utm_source || 'direct') + ' / ' + (f.utm_medium || 'none') + (f.utm_campaign ? ' / ' + f.utm_campaign : ''),
            landing_page: f.landing || '', referrer: f.referrer || '', form_page: location.pathname
        };
    }

    function showStatus(type, msg) {
        status.className = 'form-status show ' + (type === 'ok' ? 'ok' : 'bad');
        status.textContent = msg;
        status.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var valid = true;

        if (!selectedType()) { pick.classList.add('error'); valid = false; }
        form.querySelectorAll('[required]').forEach(function (f) {
            if (f.type === 'radio' || f.type === 'checkbox') return;
            var field = f.closest('.field');
            if (field && field.hidden) return;
            var ok = f.value.trim() !== '' && !(f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
            if (field) field.classList.toggle('error', !ok);
            if (!ok) valid = false;
        });
        var consentBox = form.querySelector('input[name="consent"]');
        consent.classList.toggle('error', !consentBox.checked);
        if (!consentBox.checked) valid = false;

        if (!valid) { showStatus('bad', 'Please complete the required fields correctly.'); return; }

        var btn = form.querySelector('button[type="submit"]');
        var btnText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = 'Submitting…';

        var data = new FormData(form);
        // Hidden questions are not part of this type's application.
        form.querySelectorAll('.field[data-ask][hidden] [name]').forEach(function (f) { data.delete(f.name); });
        var src = leadSource();
        Object.keys(src).forEach(function (k) { data.append(k, src[k]); });

        fetch('/api/partner-apply.php', { method: 'POST', body: data, headers: { Accept: 'application/json' } })
            .then(function (r) { return r.json().catch(function () { throw new Error('Invalid response from server.'); }); })
            .then(function (res) {
                if (res.status !== 'success') {
                    showStatus('bad', res.message || 'Something went wrong. Please try again.');
                    return;
                }
                var type = selectedType();
                var typeName = type ? type.parentNode.textContent.trim() : 'Partner';
                if (window.fbq) window.fbq('track', 'Lead', { content_name: 'Partner: ' + typeName });
                if (window.gtag) window.gtag('event', 'generate_lead', { interest: 'Partner: ' + typeName });

                form.parentNode.innerHTML =
                    '<div class="pp-done">' +
                    '<div class="pp-done-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg></div>' +
                    '<h3>Application received — thank you!</h3>' +
                    '<p>Your <b>' + esc(typeName) + '</b> application has been submitted.</p>' +
                    (res.application_no ? '<span class="pp-appno">' + esc(res.application_no) + '</span>' : '<br>') +
                    '<p>Our partnerships team will contact you, usually within two business days.</p>' +
                    '<p style="margin-top:18px;"><a href="/partners" class="btn btn-outline">View our partner network</a></p>' +
                    '</div>';
                document.getElementById('apply').scrollIntoView({ behavior: 'smooth', block: 'start' });
            })
            .catch(function (err) {
                showStatus('bad', 'Could not submit your application. ' + (err.message || '') + ' Please try again or WhatsApp us at +91 97007 30044.');
            })
            .finally(function () {
                if (document.body.contains(btn)) { btn.disabled = false; btn.innerHTML = btnText; }
            });
    });

    form.querySelectorAll('input, textarea, select').forEach(function (f) {
        f.addEventListener('input', function () {
            var field = f.closest('.field');
            if (field) field.classList.remove('error');
        });
    });
})();
