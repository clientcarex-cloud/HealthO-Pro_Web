<?php
$page        = 'testimonials';
$title       = 'Testimonials & Client Success Stories | HealthO Pro';
$description = 'Why 1,200+ hospitals, labs, clinics and radiology centers in 8 countries trust HealthO Pro. Watch real client video testimonials.';
$page_type = 'CollectionPage';
require __DIR__ . '/partials/reels.php';
require __DIR__ . '/partials/head.php';
?>
<!-- ===== PAGE HERO ===== -->
<header class="page-hero">
  <div class="hero-glow glow-1"></div>
  <div class="hero-glow glow-2"></div>
  <div class="container">
    <div class="breadcrumb"><a href="/">Home</a><span>›</span>Testimonials</div>
    <h1>Trusted by healthcare <span class="text-grad">providers worldwide</span></h1>
    <p>From single clinics to multi-site hospital chains across 8 countries — here's what our clients say about HealthO Pro.</p>
  </div>
</header>

<!-- ===== CLIENT REELS ===== -->
<section class="section section--soft" aria-label="Client video testimonials">
  <div class="container">
    <?php reels_grid(); ?>
  </div>
</section>

<!-- ===== STATS ===== -->
<section class="section--navy" style="padding:54px 0;">
  <div class="container">
    <div class="stats">
      <div class="stat reveal"><div class="n"><span data-count="1200" data-suffix="+">1,200+</span></div><div class="l">Happy clients</div></div>
      <div class="stat reveal d1"><div class="n"><span data-count="8" data-suffix="">8</span></div><div class="l">Countries</div></div>
      <div class="stat reveal d2"><div class="n"><span data-count="13" data-suffix="+">13+</span></div><div class="l">Years of trust</div></div>
      <div class="stat reveal d3"><div class="n"><span data-count="4.9" data-suffix="/5">4.9/5</span></div><div class="l">Average rating</div></div>
    </div>
  </div>
</section>

<!-- ===== CTA ===== -->
<section class="section section--soft">
  <div class="container">
    <div class="sec-head reveal"><h2 class="h-sec">Join 1,200+ healthcare providers</h2><p class="lead">Become our next success story. See HealthO Pro in action with a free demo.</p></div>
    <div class="center reveal d1"><a href="contact" data-demo class="btn btn-primary btn-lg">Book a Free Demo</a></div>
  </div>
</section>
<?php require __DIR__ . '/partials/foot.php';
