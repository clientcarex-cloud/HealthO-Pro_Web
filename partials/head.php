<?php
/**
 * Shared document head + navbar.
 *
 * Pages set these before including this file:
 *   $page        slug used for the canonical URL and the active nav item ('' = home)
 *   $title       <title> text
 *   $description meta description
 * Optional:
 *   $canonical   full URL, defaults to https://healtho.pro/$page
 *   $head_extra  raw HTML appended inside <head> (page styles, page-specific JSON-LD, …)
 *   $faqs, $schema, $crumbs, $robots, $og_image, $og_type, $page_type — see partials/seo.php
 */
require_once __DIR__ . '/site.php';
require_once __DIR__ . '/seo.php';

$page        = $page        ?? '';
$title       = $title       ?? 'HealthO Pro — Empowering Healthcare Providers';
$description = $description ?? '';
$canonical   = $canonical   ?? SITE_URL . '/' . $page;
$head_extra  = $head_extra  ?? '';
$faqs        = $faqs        ?? [];

// Product pages keep the Solutions tab lit.
$nav_active = in_array($page, ['solutions', 'features', 'add-on-services', 'hims', 'lims', 'cims', 'ris'], true) ? 'solutions' : $page;
if (in_array($page, ['partner', 'verify-partner'], true)) { $nav_active = 'partners'; }
$active = static fn(string $slug): string => $slug === $nav_active ? ' active' : '';
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= h($title) ?></title>
<meta name="description" content="<?= h($description) ?>">
<meta name="theme-color" content="#122B5C">
<link rel="canonical" href="<?= h($canonical) ?>">
<!-- Google needs a square favicon that is a multiple of 48px, or it shows a letter icon. -->
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="/assets/images/favicon-48.png">
<link rel="icon" type="image/png" sizes="96x96" href="/assets/images/favicon-96.png">
<link rel="icon" type="image/png" sizes="192x192" href="/assets/images/favicon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/images/apple-touch-icon.png">
<?= seo_head([
    'page'        => $page,
    'title'       => $title,
    'description' => $description,
    'canonical'   => $canonical,
    'faqs'        => $faqs,
    'schema'      => $schema ?? [],
    'crumbs'      => $crumbs ?? null,
    'robots'      => $robots ?? '',
    'og_image'    => $og_image ?? '',
    'og_image_alt' => $og_image_alt ?? '',
    'og_type'     => $og_type ?? '',
    'page_type'   => $page_type ?? '',
]) ?>

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="<?= FONT_CSS ?>">
<link rel="stylesheet" href="<?= FONT_CSS ?>" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="<?= FONT_CSS ?>"></noscript>
<link rel="stylesheet" href="/styles.css?v=<?= ASSET_VER ?>">
<link rel="preload" as="image" href="/assets/images/logo.webp">
<?= $head_extra ?>

<link rel="dns-prefetch" href="https://www.googletagmanager.com">
<link rel="dns-prefetch" href="https://www.clarity.ms">
<script async src="https://www.googletagmanager.com/gtag/js?id=<?= GA_ID ?>"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '<?= GA_ID ?>');
  /* Clarity is a session recorder — hold it back until the page is interactive. */
  addEventListener('load', function () {
    (function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "<?= CLARITY_ID ?>");
  });
</script>
<?php if (META_PIXEL_ID !== ''): ?>
<script>
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', '<?= h(META_PIXEL_ID) ?>');
  fbq('track', 'PageView');
</script>
<noscript><img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id=<?= h(META_PIXEL_ID) ?>&amp;ev=PageView&amp;noscript=1"></noscript>
<?php endif; ?>
</head>
<body>
<div class="preloader" id="preloader"><div class="spinner"></div></div>

<!-- ===== NAVBAR ===== -->
<nav class="navbar" id="navbar">
  <div class="topbar">
    <div class="container topbar-inner">
      <div class="topbar-contacts">
        <a href="tel:+919700730044"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"/></svg><b>Sales:</b> +91 97007 30044</a>
        <a href="tel:+919700710055"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg><b>Support:</b> +91 97007 10055</a>
        <a href="mailto:enquiry@healtho.pro" class="topbar-email"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><path d="m22 6-10 7L2 6"/></svg>enquiry@healtho.pro</a>
      </div>
      <?= social_links('socials') ?>
    </div>
  </div>
  <div class="container nav-inner">
    <a href="/" class="nav-logo" aria-label="HealthO Pro home">
      <img src="/assets/images/logo.webp" alt="HealthO Pro — Empowering Healthcare Providers" width="187" height="40" fetchpriority="high">
    </a>
    <ul class="nav-menu" id="navMenu">
      <li class="nav-item"><a href="/" class="nav-link<?= $active('') ?>">Home</a></li>
      <li class="nav-item has-drop">
        <a href="/solutions" class="nav-link<?= $active('solutions') ?>">Solutions</a>
        <div class="dropdown">
<?php foreach (PRODUCTS as $slug => $p): ?>
          <a href="/<?= $slug ?>" class="drop-item">
            <span class="drop-ic drop-ic-img"><img src="/assets/images/icon-<?= $slug ?>.webp" alt="" width="38" height="38" loading="lazy" decoding="async"></span>
            <span><span class="drop-tt"><?= h($p['short']) ?></span><span class="drop-ds"><?= h($p['long']) ?></span></span>
          </a>
<?php endforeach; ?>
          <a href="/features" class="drop-item">
            <span class="drop-ic bg-navy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></span>
            <span><span class="drop-tt">All Features</span><span class="drop-ds">Every module, with a guide for each</span></span>
          </a>
        </div>
      </li>
      <li class="nav-item"><a href="/pricing" class="nav-link<?= $active('pricing') ?>">Pricing</a></li>
      <li class="nav-item"><a href="/our-clients" class="nav-link<?= $active('our-clients') ?>">Clients</a></li>
      <li class="nav-item"><a href="/testimonials" class="nav-link<?= $active('testimonials') ?>">Testimonials</a></li>
      <li class="nav-item"><a href="/partners" class="nav-link<?= $active('partners') ?>">Partners</a></li>
      <li class="nav-item"><a href="/careers" class="nav-link<?= $active('careers') ?>">Careers</a></li>
      <li><a href="https://healtho.pro/login" class="btn btn-primary mobile-cta" style="display:none;">Login / Sign Up</a></li>
    </ul>
    <div class="nav-actions">
      <a href="https://healtho.pro/login" class="btn btn-primary nav-cta">Login / Sign Up</a>
      <button class="nav-toggle" id="navToggle" aria-label="Toggle menu"><span></span><span></span><span></span></button>
    </div>
  </div>
</nav>
