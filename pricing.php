<?php
$page        = 'pricing';
$title       = 'Pricing — HIMS, LIMS, CIMS & RIS/RIMS Plans | HealthO Pro';
$description = 'HealthO Pro pricing: Startup, Business & Enterprise plans for HIMS, LIMS and CIMS — save up to 20% yearly — and pay-as-you-go pricing per patient.';
$faqs = [
    'Can I switch between billing cycles?' =>
        'Yes. You can pick any billing cycle shown above and switch at renewal. Yearly billing gives the best value with up to 20% savings.',
    'Is there a setup or onboarding fee?' =>
        'Standard onboarding, configuration and data migration are included. Complex enterprise migrations may be scoped separately — your account manager will confirm upfront.',
    'How does RIS pay-as-you-go billing work?' =>
        'You\'re billed per patient processed through the system, at the price shown under the RIS tab. There are no fixed license fees, so your cost scales directly with your imaging volume.',
    'Can I use multiple products together?' =>
        'Absolutely. HIMS, LIMS, CIMS and RIS are built to work together. Combine modules and we\'ll provide a bundled quote tailored to your organization.',
    'Do you offer a free demo before purchase?' =>
        'Yes — book a free, no-obligation demo and our team will walk you through the platform configured for your use case.',
];
require __DIR__ . '/partials/user-stepper.php';
require __DIR__ . '/partials/head.php';
?>
<!-- ===== PAGE HERO ===== -->
<header class="page-hero">
  <div class="hero-glow glow-1"></div>
  <div class="hero-glow glow-2"></div>
  <div class="container">
    <div class="breadcrumb"><a href="/">Home</a><span>›</span>Pricing</div>
    <h1>Simple, transparent <span class="text-grad">pricing</span></h1>
    <p>Flexible plans for every healthcare provider — choose the billing cycle that suits you and save. Choose your product below.</p>
  </div>
</header>

<!-- ===== PRICING ===== -->
<section class="section section--soft section--bar">

  <!-- ===== SALE OFFER BANNER — filled by script.js from the SaaS "Sale Offer" module ===== -->
  <div class="container">
    <div class="offer-mount" id="offerBanner"></div>
    <!-- Shown by js/payg.js when the SaaS sells both pricing models -->
    <div class="model-toggle" hidden role="group" aria-label="Pricing model">
      <button type="button" data-model="subscription" aria-pressed="true">Subscription</button>
      <button type="button" data-model="payg" aria-pressed="false">Pay as you go</button>
    </div>
  </div>

  <!-- ===== SMART CONTROL BAR — product + team size + billing cycle in one sticky row ===== -->
  <div class="pricing-bar" id="pricingBar">
    <div class="container">
      <div class="pb-inner">

        <!-- Product -->
        <div class="product-tabs pb-products">
          <a href="#tab-hims" id="tab-hims" class="product-tab active" data-product="hims"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4"/></svg>HIMS</a>
          <a href="#tab-lims" id="tab-lims" class="product-tab" data-product="lims"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6l-4 8a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-4-8V3"/><path d="M7 14h10"/></svg>LIMS</a>
          <a href="#tab-cims" id="tab-cims" class="product-tab" data-product="cims"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/></svg>CIMS</a>
          <a href="#tab-ris" id="tab-ris" class="product-tab" data-product="ris"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18M3 12h18"/></svg>RIS</a>
          <!-- Shown by js/payg.js when the SaaS has a plan for them -->
          <a href="#tab-pms" id="tab-pms" class="product-tab" data-product="pms" style="display:none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="2" width="12" height="4.5" rx="1"/><path d="M8 6.5v1.2A4 4 0 0 0 5 11.5V19a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7.5a4 4 0 0 0-3-3.8V6.5M12 11.5v6M9 14.5h6"/></svg>PMS</a>
          <a href="#tab-bbms" id="tab-bbms" class="product-tab" data-product="bbms" style="display:none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4.5" y="4" width="15" height="15" rx="3"/><path d="M9 4V1.5M15 4V1.5M12 19v3.5"/><path d="M12 7s3 3.2 3 5.4a3 3 0 0 1-6 0C9 10.2 12 7 12 7Z" fill="currentColor" stroke="none"/></svg>BBMS</a>
          <!-- Shown by js/custom-plan.js when the SaaS offers it -->
          <a href="#tab-custom" id="tab-custom" class="product-tab" data-product="custom" style="display:none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="8" cy="18" r="2" fill="currentColor"/></svg>Custom Plan</a>
        </div>

        <span class="pb-div"></span>

        <!-- Team size -->
        <div class="pb-users">
          <?php user_stepper(); user_slider(); ?>
        </div>

        <span class="pb-div"></span>

        <!-- Billing cycle -->
        <div class="billing-toggle pb-cycle">
          <button data-cycle="quarter">Quarterly</button>
          <button data-cycle="half">Half-Yearly</button>
          <button data-cycle="year" class="active">Yearly<span class="save-badge">Save 20%</span></button>
        </div>
      </div>
    </div>
  </div>

  <div class="container">
    <!-- Takes away exactly what the bar above is showing -->
    <div class="plans-toolbar"><?php brochure_button(); ?></div>

    <!-- ===== HIMS PANEL ===== -->
    <div class="price-panel active" id="panel-hims">
      <div class="dynamic-plans" data-group="hims"></div>
    </div>

    <!-- ===== LIMS PANEL ===== -->
    <div class="price-panel" id="panel-lims">
      <div class="dynamic-plans" data-group="lims"></div>
    </div>

    <!-- ===== CIMS PANEL ===== -->
    <div class="price-panel" id="panel-cims">
      <div class="dynamic-plans" data-group="cims"></div>
    </div>

    <!-- ===== RIS PANEL ===== -->
    <div class="price-panel" id="panel-ris">
      <div id="plan-ris-payg" class="payg">
        <div>
          <span class="eyebrow">Pay-As-You-Go</span>
          <h3 class="h-sec" style="margin-bottom:14px;"><a href="#plan-ris-payg" style="color:inherit;text-decoration:none;">RIS — billed per patient</a></h3>
          <p style="color:var(--text-soft);margin-bottom:22px;">Get the complete Radiology Information System with no fixed license fees. You only pay for the patients you process — pricing that scales naturally with your imaging volume.</p>
          <ul class="checks">
            <li><span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></span><span>All core RIS features included</span></li>
            <li><span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></span><span>Scheduling, DICOM &amp; templated reporting</span></li>
            <li><span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></span><span>Free onboarding &amp; 24×7 support</span></li>
            <li><span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></span><span>No long-term lock-in</span></li>
          </ul>
          <a href="contact" class="btn btn-primary" style="margin-top:26px;">Get Started</a>
        </div>
        <div class="payg-price">
          <div style="font-size:.85rem;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.7);">Pay-As-You-Go</div>
          <div class="big">₹5</div>
          <div class="sub">per patient</div>
        </div>
      </div>
    </div>

    <!-- ===== PMS AND BBMS PANELS — filled by js/payg.js ===== -->
    <div class="price-panel" id="panel-pms"></div>
    <div class="price-panel" id="panel-bbms"></div>

    <!-- ===== CUSTOM PLAN PANEL — filled by js/custom-plan.js ===== -->
    <div class="price-panel" id="panel-custom"></div>

  </div>
</section>

    <!-- ===== INCLUDED IN EVERY PLAN ===== -->
<section class="section">
  <div class="container">
    <div class="sec-head reveal"><span class="eyebrow">Every Plan Includes</span><h2 class="h-sec">More value, built in</h2></div>
    <div class="grid grid-4">
      <div class="feat reveal"><span class="feat-ic bg-green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10Z"/></svg></span><div><h4>Cloud hosting</h4><p>Secure, reliable &amp; always available.</p></div></div>
      <div class="feat reveal d1"><span class="feat-ic bg-cyan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg></span><div><h4>Data security</h4><p>Encryption, backups &amp; audit logs.</p></div></div>
      <div class="feat reveal d2"><span class="feat-ic bg-navy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg></span><div><h4>Onboarding</h4><p>Guided setup &amp; data migration.</p></div></div>
      <div class="feat reveal d3"><span class="feat-ic bg-amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/></svg></span><div><h4>Free updates</h4><p>Continuous improvements at no cost.</p></div></div>
    </div>
  </div>
</section>

    <!-- ===== FAQ ===== -->
<?php faq_section($faqs, 'Pricing questions, answered', 'section section--soft'); ?>

    <!-- ===== CTA ===== -->
<section class="section">
  <div class="container">
    <div class="cta-band reveal">
      <h2 class="h-sec">Get a custom quote in minutes</h2>
      <p>Tell us about your organization and we'll recommend the right plan and pricing for you.</p>
      <div class="cta-actions">
        <a href="contact" class="btn btn-primary btn-lg">Talk to Sales</a>
        <a href="tel:+919700730044" class="btn btn-ghost-light btn-lg">Call +91 97007 30044</a>
      </div>
    </div>
  </div>
</section>

    
<?php $foot_scripts = ['js/payg.js', 'js/custom-plan.js']; require __DIR__ . '/partials/foot.php';
