<?php
$page        = 'pricing';
$title       = 'Pricing — HIMS, LIMS, CIMS & RIS/RIMS Plans | HealthO Pro';
$description = 'HealthO Pro pricing: pay per patient visit for HIMS, LIMS, CIMS, RIS, pharmacy and blood bank, or build a Custom Plan. Billed monthly, no fixed licence fee.';
$faqs = [
    'How does pay as you go pricing work?' =>
        'You pay for the patient visits you register in HealthO Pro each month, at the price per visit shown above. There is no fixed licence fee, so a quiet month costs less and a busy month costs more. Enter your monthly visits in the calculator to see your total.',
    'Does the price per visit go down as I grow?' =>
        'Yes. Each product has volume slabs, and the price per visit drops as your monthly visits go up. The slab you reach sets one price for all your visits of that month, not only the extra ones.',
    'What is the Custom Plan?' =>
        'It lets you choose only the modules you need. Every module has its own small price per visit, and your price is the sum of the modules you pick. You can start from HIMS, LIMS, CIMS, RIS, PMS or BBMS and then add or leave out modules.',
    'Can I add or remove modules later?' =>
        'Yes, on the Custom Plan you can change your modules at any time. A module you add is charged from the day you add it, and one you remove is charged only up to that day.',
    'When do I pay, and is GST included?' =>
        'You are billed once a month for that month\'s visits and have 7 days to pay. Prices per visit are before tax. The calculator shows the GST and the total you pay.',
    'Is there a setup or onboarding fee?' =>
        'Standard onboarding, configuration and data migration are included. Complex enterprise migrations may be scoped separately — your account manager will confirm upfront.',
    'Can I use multiple products together?' =>
        'Yes. All products work together on one patient record. In the Custom Plan you can combine them, and a module they share is charged only once.',
    'Can I try it before I pay?' =>
        'Yes. Book a free, no-obligation demo and our team will walk you through the platform for your use case. Plans that come with a free trial show it on their sign-up button.',
    'I already have a half-yearly or yearly plan. What changes for me?' =>
        'Nothing changes on its own. Your current plan continues as it is. If you would like to move to pay as you go, contact us and we will help you compare the two.',
];
require __DIR__ . '/partials/user-stepper.php';
require __DIR__ . '/partials/reels.php';
require __DIR__ . '/partials/head.php';
?>
<!-- ===== PAGE HERO ===== -->
<header class="page-hero">
  <div class="hero-glow glow-1"></div>
  <div class="hero-glow glow-2"></div>
  <div class="container">
    <div class="breadcrumb"><a href="/">Home</a><span>›</span>Pricing</div>
    <h1>Simple, transparent <span class="text-grad">pricing</span></h1>
    <p>Pay only for the patient visits you register, with no fixed licence fee. Choose your product below, or build a plan with just the modules you need.</p>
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
          <h3 class="h-sec" style="margin-bottom:14px;"><a href="#plan-ris-payg" style="color:inherit;text-decoration:none;">RIS — billed per visit</a></h3>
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
          <div class="big">Pay</div>
          <div class="sub">per patient visit</div>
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

    <!-- ===== CLIENT REELS ===== -->
<?php reels_row('Hear it from our clients', 'Healthcare teams on what changed after they moved to HealthO Pro.'); ?>

    <!-- ===== TECHNOLOGY & COMPLIANCE ===== -->
<?php require __DIR__ . '/partials/technology.php'; ?>

    <!-- ===== FAQ ===== -->
<?php faq_section($faqs, 'Pricing questions, answered', 'section'); ?>

    <!-- ===== CTA ===== -->
<section class="section section--soft">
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
