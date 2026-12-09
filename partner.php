<?php
$page        = 'partner';
$title       = 'Become a Partner — Referral, Reseller, Franchise & Implementation | HealthO Pro';
$description = 'Partner with HealthO Pro: earn as a referral partner, resell or franchise our HIMS, LIMS, CIMS and RIS software, or deliver implementations. Apply online in 2 minutes.';

/**
 * Partner programmes. The slugs are the CCX Partners module's partner types
 * (modules/ccx_partners → ccx_partners_types()), so an approved application
 * converts straight into a partner of the same type.
 *
 * ask = which optional questions the form shows for this type.
 */
$partner_types = [
    'referral' => [
        'title' => 'Referral Partner',
        'tag'   => 'Easiest start',
        'color' => 'bg-green',
        'icon'  => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
        'desc'  => 'Introduce hospitals, labs, clinics or radiology centres to HealthO Pro. We run the demo, close and onboard — you earn a commission on every client that signs.',
        'for'   => 'Doctors, medical reps, consultants, freelancers',
        'ask'   => ['network'],
    ],
    'reseller' => [
        'title' => 'Reseller Partner',
        'tag'   => 'Own the customer',
        'color' => 'bg-cyan',
        'icon'  => '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
        'desc'  => 'Sell HealthO Pro subscriptions under partner pricing, manage your own clients and earn recurring margins on every renewal.',
        'for'   => 'Healthcare IT & software sellers, system integrators',
        'ask'   => ['coverage', 'network', 'deals'],
    ],
    'franchise' => [
        'title' => 'Franchise Partner',
        'tag'   => 'Exclusive territory',
        'color' => 'bg-navy',
        'icon'  => '<path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4"/><path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01"/>',
        'desc'  => 'Run HealthO Pro as a business in your city or region — sales, onboarding and first-line support — with protected territory, training and brand support.',
        'for'   => 'Entrepreneurs ready to build a local team',
        'ask'   => ['coverage', 'investment', 'network', 'deals'],
    ],
    'implementation' => [
        'title' => 'Implementation Partner',
        'tag'   => 'Service revenue',
        'color' => 'bg-amber',
        'icon'  => '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
        'desc'  => 'Deliver go-lives for HealthO Pro clients: data migration, configuration, report templates, staff training and on-site support. Paid per project.',
        'for'   => 'IT service firms, healthcare IT professionals',
        'ask'   => ['coverage', 'network'],
    ],
    'distributor' => [
        'title' => 'Distributor',
        'tag'   => 'State / country',
        'color' => 'bg-cyan',
        'icon'  => '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
        'desc'  => 'Build and manage a network of resellers and referral partners across a state or country, with the best partner pricing and a dedicated partner manager.',
        'for'   => 'Established distributors with a sales network',
        'ask'   => ['coverage', 'investment', 'network', 'deals'],
    ],
    'technology' => [
        'title' => 'Technology / Integration Partner',
        'tag'   => 'Integrate & co-sell',
        'color' => 'bg-navy',
        'icon'  => '<path d="M9 2v6M15 2v6M7 8h10v4a5 5 0 0 1-10 0V8zM12 17v5"/>',
        'desc'  => 'Lab analyser, PACS / modality, hardware, payment or insurance vendors — integrate with HealthO Pro and offer a joint solution to our clients.',
        'for'   => 'Instrument, device & software vendors',
        'ask'   => ['network'],
    ],
    'consultant' => [
        'title' => 'Healthcare Consultant Partner',
        'tag'   => 'Advise & earn',
        'color' => 'bg-green',
        'icon'  => '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
        'desc'  => 'NABL / NABH, hospital-setup and quality consultants: recommend a compliance-ready HIMS / LIMS to the facilities you advise and earn on every sign-up.',
        'for'   => 'NABL / NABH & hospital project consultants',
        'ask'   => ['network'],
    ],
    'white_label' => [
        'title' => 'White-label Partner',
        'tag'   => 'Your brand',
        'color' => 'bg-amber',
        'icon'  => '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/>',
        'desc'  => 'Offer the full HealthO Pro platform under your own brand and domain to your market, backed by our cloud, updates and second-line support.',
        'for'   => 'Software companies & large healthcare groups',
        'ask'   => ['coverage', 'investment', 'network', 'deals'],
    ],
];

$preselect = isset($_GET['type'], $partner_types[$_GET['type']]) ? $_GET['type'] : '';

$faqs = [
    'Is there a fee to become a HealthO Pro partner?' => 'No. Referral, Consultant, Implementation and Technology partnerships are free to join. Franchise, Distributor and White-label partnerships involve a territory or onboarding commitment that we discuss with you before anything is signed.',
    'How much can I earn as a referral partner?' => 'Referral partners earn a commission on every client that subscribes through their introduction. The exact percentage depends on the plan and is shared in your partner agreement after we review your application.',
    'Do I need technical knowledge to sell HealthO Pro?' => 'No. We train every partner on the product, run demos with you for your first clients and provide sales material, price lists and a partner portal. Implementation partners receive deeper technical training.',
    'Which countries do you accept partners from?' => 'We welcome partners from India and internationally — HealthO Pro already serves healthcare providers in India, the GCC, Egypt and Canada, and we are actively looking for partners in new regions.',
    'What happens after I apply?' => 'You receive an application number by e-mail right away. Our partnerships team reviews it and contacts you, usually within two business days, for an introductory call. If it is a fit we share the partner agreement, onboard and train you, and issue your verifiable partnership certificate.',
    'Can I apply for more than one partnership type?' => 'Yes. Choose the type that fits you best and mention any others in the message field — we can combine them, for example Reseller + Implementation.',
];

$head_extra = <<<'HTML'
<style>
/* ── Partner programme page ── */
.pp-types { display:grid; grid-template-columns:repeat(4, 1fr); gap:22px; }
.pp-type { display:flex; flex-direction:column; gap:12px; padding:28px 24px; }
.pp-type .pp-ic { width:52px; height:52px; border-radius:15px; display:grid; place-items:center; color:#fff; box-shadow:var(--e2); }
.pp-type .pp-ic svg { width:26px; height:26px; }
.pp-type h3 { font-size:1.08rem; margin:0; color:var(--ink); }
.pp-type p { color:var(--text-soft); font-size:.9rem; line-height:1.55; margin:0; flex:1; }
.pp-type .pp-for { font-size:.8rem; color:var(--text-mute); border-top:1px dashed var(--line); padding-top:12px; }
.pp-type .pp-for b { color:var(--ink); font-weight:600; }
.pp-tag { position:absolute; top:22px; right:20px; font-size:.68rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:var(--cyan-dark); background:var(--cyan-tint); padding:4px 10px; border-radius:99px; }
.pp-apply { font-weight:700; font-size:.88rem; color:var(--cyan-dark); display:inline-flex; align-items:center; gap:6px; background:none; border:0; padding:0; cursor:pointer; align-self:flex-start; }
.pp-apply svg { width:15px; height:15px; transition:transform .25s; }
.pp-type:hover .pp-apply svg { transform:translateX(4px); }

.pp-why { display:grid; grid-template-columns:repeat(3, 1fr); gap:22px; }
.pp-why-item { display:flex; gap:14px; align-items:flex-start; }
.pp-why-item .ci { flex:0 0 44px; width:44px; height:44px; border-radius:12px; display:grid; place-items:center; color:#fff; }
.pp-why-item .ci svg { width:22px; height:22px; }
.pp-why-item h4 { margin:0 0 4px; font-size:1rem; color:var(--ink); }
.pp-why-item p { margin:0; color:var(--text-soft); font-size:.9rem; line-height:1.55; }

.pp-steps { display:grid; grid-template-columns:repeat(4, 1fr); gap:22px; counter-reset:pp; }
.pp-step { position:relative; background:var(--surface); border:1px solid var(--line); border-radius:var(--r-lg); padding:26px 22px; }
.pp-step::before { counter-increment:pp; content:counter(pp); width:36px; height:36px; border-radius:50%; background:var(--grad-cyan); color:#fff; font-weight:700; display:grid; place-items:center; margin-bottom:14px; }
.pp-step h4 { margin:0 0 6px; font-size:1rem; color:var(--ink); }
.pp-step p { margin:0; color:var(--text-soft); font-size:.88rem; line-height:1.55; }

.pp-form-wrap { display:grid; grid-template-columns:minmax(0, 1fr) 340px; gap:40px; align-items:start; }
.pp-form-wrap .form-card { padding:36px; }
.pp-fieldset { border:0; margin:0 0 8px; padding:0; }
.pp-fieldset legend { font-weight:700; color:var(--ink); font-size:1rem; margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid var(--line); width:100%; }
.pp-type-pick { display:grid; grid-template-columns:repeat(2, 1fr); gap:10px; margin-bottom:18px; }
.pp-type-pick label { display:flex; align-items:center; gap:10px; border:1.5px solid var(--line); border-radius:var(--r-sm); padding:11px 14px; cursor:pointer; font-weight:600; font-size:.9rem; color:var(--ink); transition:border-color .2s, background .2s; margin:0; }
.pp-type-pick input { accent-color:var(--cyan-dark); width:16px; height:16px; flex:0 0 16px; margin:0; }
.pp-type-pick label:has(input:checked) { border-color:var(--cyan); background:var(--cyan-tint); }
.pp-type-pick.error label { border-color:#EF4444; }
.pp-type-err { display:none; color:#EF4444; font-size:var(--text-sm); margin:-10px 0 16px; }
.pp-type-pick.error + .pp-type-err { display:block; }
.form-row-3 { display:grid; grid-template-columns:repeat(3, 1fr); gap:18px; }
.pp-consent { display:flex; gap:10px; align-items:flex-start; font-size:.86rem; color:var(--text-soft); margin:4px 0 20px; }
.pp-consent input { margin-top:3px; accent-color:var(--cyan-dark); width:16px; height:16px; flex:0 0 16px; }
.pp-consent.error { color:#DC2626; }
.pp-hp { position:absolute !important; left:-9999px !important; width:1px; height:1px; overflow:hidden; }
.pp-done { text-align:center; padding:20px 6px; }
.pp-done .pp-done-ic { width:64px; height:64px; border-radius:50%; background:var(--green-tint); color:var(--green-dark); display:grid; place-items:center; margin:0 auto 16px; }
.pp-done .pp-done-ic svg { width:32px; height:32px; }
.pp-done h3 { margin:0 0 8px; color:var(--ink); }
.pp-done p { color:var(--text-soft); margin:0 0 6px; }
.pp-done .pp-appno { display:inline-block; margin:10px 0 18px; font-family:monospace; font-size:1.05rem; font-weight:700; color:var(--navy); background:var(--navy-tint); padding:8px 16px; border-radius:10px; }

.pp-aside { position:sticky; top:100px; display:flex; flex-direction:column; gap:18px; }
.pp-aside-card { background:var(--surface); border:1px solid var(--line); border-radius:var(--r-lg); padding:24px; }
.pp-aside-card h4 { margin:0 0 12px; font-size:1rem; color:var(--ink); }
.pp-aside-card ul { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:10px; }
.pp-aside-card li { display:flex; gap:10px; font-size:.9rem; color:var(--text-soft); line-height:1.5; }
.pp-aside-card li svg { flex:0 0 18px; width:18px; height:18px; color:var(--green-dark); margin-top:2px; }
.pp-aside-card a { color:var(--cyan-dark); font-weight:600; }

@media (max-width:1100px) { .pp-types { grid-template-columns:repeat(2, 1fr); } .pp-steps { grid-template-columns:repeat(2, 1fr); } .pp-form-wrap { grid-template-columns:1fr; } .pp-aside { position:static; } }
@media (max-width:760px) { .pp-why { grid-template-columns:1fr; } .form-row-3 { grid-template-columns:1fr; } .pp-type-pick { grid-template-columns:1fr; } .pp-form-wrap .form-card { padding:24px 18px; } }
@media (max-width:560px) { .pp-types, .pp-steps { grid-template-columns:1fr; } }
</style>
HTML;
$foot_scripts = ['js/partner.js'];
require __DIR__ . '/partials/head.php';

$check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>';
$arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
?>
<!-- ===== PAGE HERO ===== -->
<header class="page-hero">
  <div class="hero-glow glow-1"></div>
  <div class="hero-glow glow-2"></div>
  <div class="container">
    <div class="breadcrumb"><a href="/">Home</a><span>›</span>Become a Partner</div>
    <h1>Grow with <span class="text-grad">HealthO Pro</span> as a partner</h1>
    <p>Refer, resell, franchise or implement the healthcare software suite trusted by hospitals, labs, clinics and radiology centres across eight countries — and build recurring revenue with us.</p>
    <div style="display:flex; gap:14px; flex-wrap:wrap; justify-content:center; margin-top:26px;">
      <a href="#apply" class="btn btn-primary btn-lg">Apply Now</a>
      <a href="#programmes" class="btn btn-outline btn-lg">Explore Programmes</a>
    </div>
  </div>
</header>

<!-- ===== PROGRAMMES ===== -->
<section class="section section--soft" id="programmes">
  <div class="container">
    <div class="sec-head reveal">
      <span class="eyebrow">Partner Programmes</span>
      <h2 class="h-sec">Choose how you want to partner</h2>
      <p class="lead">Eight ways to work with us — from simply introducing a client to running HealthO Pro under your own brand.</p>
    </div>
    <div class="pp-types">
<?php $i = 0; foreach ($partner_types as $slug => $t): ?>
      <div class="card pp-type reveal<?= $i % 4 ? ' d' . ($i % 4) : '' ?>">
        <span class="pp-tag"><?= h($t['tag']) ?></span>
        <span class="pp-ic <?= h($t['color']) ?>"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><?= $t['icon'] ?></svg></span>
        <h3><?= h($t['title']) ?></h3>
        <p><?= h($t['desc']) ?></p>
        <div class="pp-for"><b>Ideal for:</b> <?= h($t['for']) ?></div>
        <a href="?type=<?= h($slug) ?>#apply" class="pp-apply" data-pick="<?= h($slug) ?>">Apply as <?= h(strtok($t['title'], ' /')) ?> <?= $arrow ?></a>
      </div>
<?php $i++; endforeach; ?>
    </div>
  </div>
</section>

<!-- ===== WHY ===== -->
<section class="section">
  <div class="container">
    <div class="sec-head reveal"><span class="eyebrow">Why Partner With Us</span><h2 class="h-sec">Everything you need to succeed</h2></div>
    <div class="pp-why">
      <div class="pp-why-item reveal"><span class="ci bg-green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></span><div><h4>Recurring revenue</h4><p>Subscription software means commissions and margins that continue with every renewal, not just one-time sales.</p></div></div>
      <div class="pp-why-item reveal d1"><span class="ci bg-cyan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg></span><div><h4>A complete product suite</h4><p>HIMS, LIMS, CIMS and RIS / RIMS plus add-ons — one partner relationship covers every type of healthcare facility.</p></div></div>
      <div class="pp-why-item reveal d2"><span class="ci bg-navy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg></span><div><h4>Training & certification</h4><p>Product, sales and implementation training, plus a QR-verifiable partnership certificate your clients can check online.</p></div></div>
      <div class="pp-why-item reveal"><span class="ci bg-amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/></svg></span><div><h4>Demo & sales support</h4><p>We join your first demos, share proposals, brochures and price lists, and help you close.</p></div></div>
      <div class="pp-why-item reveal d1"><span class="ci bg-green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></span><div><h4>Second-line support</h4><p>Our product and cloud teams stand behind you — hosting, updates, backups and escalations are handled by us.</p></div></div>
      <div class="pp-why-item reveal d2"><span class="ci bg-cyan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="10" r="3"/><path d="M12 21.7C17.3 17 20 13 20 10a8 8 0 1 0-16 0c0 3 2.7 7 8 11.7z"/></svg></span><div><h4>Listed in our directory</h4><p>Active partners appear in our public <a href="/partners" class="link-cyan">partner directory</a>, so clients in your region can find you.</p></div></div>
    </div>
  </div>
</section>

<!-- ===== HOW IT WORKS ===== -->
<section class="section section--soft">
  <div class="container">
    <div class="sec-head reveal"><span class="eyebrow">How It Works</span><h2 class="h-sec">From application to first client</h2></div>
    <div class="pp-steps">
      <div class="pp-step reveal"><h4>Apply online</h4><p>Fill the short form below. You get an application number by e-mail instantly.</p></div>
      <div class="pp-step reveal d1"><h4>Introductory call</h4><p>Our partnerships team calls you, usually within two business days, to understand your goals.</p></div>
      <div class="pp-step reveal d2"><h4>Agreement & training</h4><p>Sign the partner agreement for your programme, then get trained on the product and sales process.</p></div>
      <div class="pp-step reveal d3"><h4>Certified & live</h4><p>Receive your verifiable partner certificate, directory listing and start onboarding clients.</p></div>
    </div>
  </div>
</section>

<!-- ===== APPLICATION FORM ===== -->
<section class="section" id="apply">
  <div class="container">
    <div class="sec-head reveal"><span class="eyebrow">Partner Application</span><h2 class="h-sec">Apply to become a partner</h2><p class="lead">Takes about two minutes. Fields marked <span style="color:#EF4444;">*</span> are required.</p></div>

    <div class="pp-form-wrap">
      <div class="form-card">
        <form id="partnerForm" novalidate>
          <div class="form-status"></div>
          <input type="hidden" name="ts" value="<?= time() ?>">
          <div class="pp-hp" aria-hidden="true"><label>Leave this empty <input type="text" name="company_url" tabindex="-1" autocomplete="off"></label></div>

          <fieldset class="pp-fieldset">
            <legend>1. Partnership type <span class="req" style="color:#EF4444;">*</span></legend>
            <div class="pp-type-pick" id="ppTypePick">
<?php foreach ($partner_types as $slug => $t): ?>
              <label><input type="radio" name="partner_type" value="<?= h($slug) ?>" data-ask="<?= h(implode(' ', $t['ask'])) ?>"<?= $preselect === $slug ? ' checked' : '' ?>> <?= h($t['title']) ?></label>
<?php endforeach; ?>
            </div>
            <div class="pp-type-err">Please choose a partnership type.</div>
          </fieldset>

          <fieldset class="pp-fieldset">
            <legend>2. Your details</legend>
            <div class="form-row">
              <div class="field"><label>Full Name <span class="req">*</span></label><input type="text" name="contact_person" placeholder="Your name" required maxlength="191" autocomplete="name"><span class="err-msg">Please enter your name.</span></div>
              <div class="field"><label>Designation</label><input type="text" name="designation" placeholder="e.g. Director, Sales Manager" maxlength="120" autocomplete="organization-title"></div>
            </div>
            <div class="form-row">
              <div class="field"><label>Email <span class="req">*</span></label><input type="email" name="email" placeholder="you@company.com" required maxlength="191" autocomplete="email"><span class="err-msg">Enter a valid email.</span></div>
              <div class="field"><label>Mobile / WhatsApp <span class="req">*</span></label><input type="tel" name="phone" placeholder="+91 ..." required maxlength="50" autocomplete="tel"><span class="err-msg">Please enter your mobile number.</span></div>
            </div>
            <div class="form-row">
              <div class="field"><label>Company / Business Name <span class="req" data-company-req hidden>*</span></label><input type="text" name="company_name" placeholder="Leave empty if applying as an individual" maxlength="191" autocomplete="organization"><span class="err-msg">Please enter your company name.</span></div>
              <div class="field"><label>Website / LinkedIn</label><input type="text" name="website" placeholder="https://" maxlength="255" autocomplete="url"></div>
            </div>
            <div class="form-row-3">
              <div class="field"><label>Country <span class="req">*</span></label><input type="text" name="country" placeholder="Country" required maxlength="100" autocomplete="country-name" list="ppCountries"><span class="err-msg">Please enter your country.</span></div>
              <div class="field"><label>State / Province</label><input type="text" name="state" placeholder="State" maxlength="100" autocomplete="address-level1"></div>
              <div class="field"><label>City <span class="req">*</span></label><input type="text" name="city" placeholder="City" required maxlength="100" autocomplete="address-level2"><span class="err-msg">Please enter your city.</span></div>
            </div>
            <datalist id="ppCountries"><option>India</option><option>United Arab Emirates</option><option>Saudi Arabia</option><option>Qatar</option><option>Kuwait</option><option>Bahrain</option><option>Oman</option><option>Egypt</option><option>Bangladesh</option><option>Nepal</option><option>Sri Lanka</option><option>Kenya</option><option>Nigeria</option><option>Canada</option><option>United States</option><option>United Kingdom</option></datalist>
          </fieldset>

          <fieldset class="pp-fieldset">
            <legend>3. About your business</legend>
            <div class="form-row">
              <div class="field"><label>Current Business <span class="req">*</span></label>
                <select name="business_type" required>
                  <option value="">Select…</option>
                  <option>Healthcare IT / Software Reseller</option>
                  <option>IT Services / System Integrator</option>
                  <option>Medical Equipment / Lab Instrument Supplier</option>
                  <option>Pharma / Medical Representative</option>
                  <option>Healthcare Consultant (NABL / NABH / Setup)</option>
                  <option>Hospital / Lab / Clinic Owner</option>
                  <option>Doctor / Healthcare Professional</option>
                  <option>Software Product Company</option>
                  <option>Individual / Freelancer</option>
                  <option>Other</option>
                </select><span class="err-msg">Please select your current business.</span></div>
              <div class="field"><label>Years in Business</label>
                <select name="years_in_business"><option value="">Select…</option><option>Just starting</option><option>Less than 1 year</option><option>1–3 years</option><option>3–5 years</option><option>5–10 years</option><option>10+ years</option></select></div>
            </div>
            <div class="form-row">
              <div class="field"><label>Team Size</label>
                <select name="team_size"><option value="">Select…</option><option>Just me</option><option>2–5</option><option>6–20</option><option>21–50</option><option>50+</option></select></div>
              <div class="field" data-ask="network"><label>Healthcare facilities you have contacts with</label>
                <select name="healthcare_network"><option value="">Select…</option><option>None yet</option><option>1–10</option><option>11–50</option><option>51–200</option><option>200+</option></select></div>
            </div>
            <div class="field" data-ask="coverage" hidden><label>Territory you want to cover</label><input type="text" name="coverage_area" placeholder="e.g. Hyderabad & Telangana, or all of UAE" maxlength="255"></div>
            <div class="form-row">
              <div class="field" data-ask="investment" hidden><label>Investment capacity</label>
                <select name="investment_capacity"><option value="">Select…</option><option>Up to ₹5 Lakh</option><option>₹5 – 15 Lakh</option><option>₹15 – 50 Lakh</option><option>₹50 Lakh+</option><option>Prefer to discuss</option></select></div>
              <div class="field" data-ask="deals" hidden><label>Clients you expect to sign in year one</label>
                <select name="expected_deals"><option value="">Select…</option><option>1–5</option><option>6–20</option><option>21–50</option><option>50+</option><option>Not sure yet</option></select></div>
            </div>
            <div class="field"><label>How did you hear about us?</label>
              <select name="heard_from"><option value="">Select…</option><option>Google Search</option><option>LinkedIn</option><option>Facebook / Instagram</option><option>YouTube</option><option>An existing HealthO Pro client</option><option>An existing partner</option><option>Event / Exhibition</option><option>Other</option></select></div>
            <div class="field"><label>Tell us about yourself and your plans</label><textarea name="message" placeholder="Your experience, the clients or region you serve, and what you'd like from the partnership…" maxlength="5000"></textarea></div>
          </fieldset>

          <label class="pp-consent" id="ppConsent"><input type="checkbox" name="consent" value="1" required> <span>I agree that HealthO Pro may contact me about this application by phone, WhatsApp and e-mail, and I accept the <a href="/privacy-policy" class="link-cyan">Privacy Policy</a>.</span></label>
          <button type="submit" class="btn btn-primary btn-block btn-lg">Submit Application</button>
        </form>
      </div>

      <aside class="pp-aside">
        <div class="pp-aside-card reveal">
          <h4>What you get</h4>
          <ul>
            <li><?= $check ?>Partner pricing & recurring commissions</li>
            <li><?= $check ?>Product, sales & implementation training</li>
            <li><?= $check ?>Joint demos and proposal support</li>
            <li><?= $check ?>QR-verifiable partnership certificate</li>
            <li><?= $check ?>Listing in our public partner directory</li>
            <li><?= $check ?>Dedicated partner manager</li>
          </ul>
        </div>
        <div class="pp-aside-card reveal d1">
          <h4>Questions first?</h4>
          <ul>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"/></svg><span><a href="tel:+919700730044">+91 97007 30044</a></span></li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><path d="m22 6-10 7L2 6"/></svg><span><a href="mailto:sales@healtho.pro">sales@healtho.pro</a></span></li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/></svg><span><a href="https://wa.me/919700730044?text=<?= rawurlencode('Hi, I would like to know more about the HealthO Pro partner programme.') ?>" target="_blank" rel="noopener">Chat on WhatsApp</a></span></li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</section>

<?php faq_section($faqs, 'Partner programme FAQs', 'section section--soft'); ?>

<!-- ===== DIRECTORY CTA ===== -->
<section class="section">
  <div class="container">
    <div class="cta-band reveal" style="background:var(--grad-hero);">
      <div>
        <h3>Already working with a HealthO Pro partner?</h3>
        <p>Find authorized partners near you, or check that a partnership certificate is genuine.</p>
      </div>
      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        <a href="/partners" class="btn btn-white btn-lg">Partner Directory</a>
        <a href="/verify-partner" class="btn btn-outline btn-lg" style="color:#fff; border-color:rgba(255,255,255,.6);">Verify a Certificate</a>
      </div>
    </div>
  </div>
</section>
<?php require __DIR__ . '/partials/foot.php';
