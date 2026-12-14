<?php
/**
 * /compare            all comparisons
 * /compare/{slug}     one comparison (rewrite in .htaccess, and in the CRM's root .htaccess)
 * /compare?c={slug}   the same page on a server without that rule. Do NOT redirect it to the
 *                     pretty address: the CRM redirects the pretty address back to this one.
 */
require __DIR__ . '/partials/compare-data.php';
require_once __DIR__ . '/partials/seo.php';

$asked = is_string($_GET['c'] ?? null) ? $_GET['c'] : ''; // not $slug: head.php uses that name
$all   = compare_pages();
$email = compare_feed()['corrections_email'] ?? 'legal@healtho.pro';
$c     = $asked !== '' ? ($all[$asked] ?? null) : null;
$page  = 'compare';
$demo_interest = '';

if ($asked !== '' && !$c) {
    http_response_code($all === null ? 503 : 404);
    $robots = 'noindex, follow';
}

$head_extra = compare_styles();

/* ------------------------------------------------------------------ one comparison */
if ($c) {
    $short     = PRODUCTS[$c['product']]['short'] ?? strtoupper($c['product']);
    $kind      = ['hims' => 'hospital software', 'lims' => 'laboratory software', 'cims' => 'clinic software', 'ris' => 'radiology software', 'pms' => 'pharmacy software', 'bbms' => 'blood bank software'][$c['product']] ?? 'healthcare software';
    $them      = $c['competitor']['product_name'];
    $name      = $c['competitor']['name'];
    $demo_interest = PRODUCTS[$c['product']]['short'] ?? '';
    $title       = 'HealthO Pro vs ' . $name . ': ' . ucfirst($kind) . ' compared';
    $description = 'HealthO Pro and ' . $name . ' side by side: prices and features of their ' . $kind . ', with a source and date for every fact. Last checked ' . compare_date($c['checked']) . '.';
    $canonical   = compare_url($asked, true);
    $crumbs      = ['Compare' => compare_url('', true), 'HealthO Pro vs ' . $name => $canonical];
    $offerNames  = ['free_trial' => 'Free trial', 'free_demo' => 'Free demo', 'free_setup' => 'Free setup or training', 'money_back' => 'Money back offer'];

    $price_text = $c['prices']
        ? $name . ' shows these prices on its website: ' . implode('; ', array_map(static fn($p) => $p['plan'] . ' ' . $p['text'], array_slice($c['prices'], 0, 4))) . '. Checked on ' . compare_date($c['checked']) . '.'
        : ($c['prices_withheld'] ? 'We are checking the prices of ' . $name . ' again. Please see its website for current prices.' : 'We found no price on the pages of ' . $name . ' that we checked. Please ask them for a quote.');
    $faqs = [
        'How much does ' . $them . ' cost?' => $price_text,
        'How much does HealthO Pro cost?' => ($c['our_price'] !== '' ? 'HealthO Pro ' . $short . ': ' . $c['our_price'] . '. ' : '') . 'You pay as you go, with no fixed licence fee. Current prices are on healtho.pro/pricing.',
        'How was this comparison made?' => 'We read the public website of ' . $name . ' and list only what it states there, with a link and a date. If we did not find a feature, we say so. We do not claim that it is missing.',
        'How do I choose between them?' => 'Ask both companies for a demo with your own daily work: one real patient, one real bill and one real report. Compare the total yearly cost for your number of visits and users, and ask how your old data is moved.',
    ];

    require __DIR__ . '/partials/head.php';
    ?>
<header class="page-hero">
  <div class="hero-glow glow-1"></div>
  <div class="hero-glow glow-2"></div>
  <div class="container">
    <div class="breadcrumb"><a href="/">Home</a><span>›</span><a href="/compare">Compare</a><span>›</span><?= h($name) ?></div>
    <h1>HealthO Pro vs <?= h($name) ?></h1>
    <p><?= h(ucfirst($kind)) ?> side by side: prices and features, with a source for every fact about <?= h($name) ?>.</p>
    <p class="cmp-meta">Last checked <?= h(compare_date($c['checked'])) ?> · <a href="#about-this-comparison" style="text-decoration:underline">Made by HealthO Pro</a></p>
  </div>
</header>

<section class="section">
  <div class="container"><div class="cmp-wrap">
    <h2 class="cmp-h" id="price">Prices</h2>
    <div class="cmp-scroll"><table class="cmp-table">
      <thead><tr><th scope="col">HealthO Pro <?= h($short) ?></th><th scope="col"><?= h($them) ?></th></tr></thead>
      <tbody><tr>
        <td style="width:50%"><?php if ($c['our_price'] !== ''): ?><p class="cmp-price"><b><?= h($c['our_price']) ?></b></p><?php endif; ?><p class="cmp-price">Pay as you go, with no fixed licence fee. <a class="cmp-src" href="/pricing">Current prices</a></p></td>
        <td>
<?php foreach ($c['prices'] as $p): ?>
          <p class="cmp-price"><b><?= h($p['plan']) ?></b>: <?= h($p['text']) ?><br><span class="cmp-small"><?= h(compare_date($p['checked'])) ?> · <?= compare_source($p['url']) ?></span></p>
<?php endforeach; ?>
<?php if (!$c['prices']): ?>
          <p class="cmp-price cmp-none"><?= $c['prices_withheld'] ? 'We are checking these prices again.' : 'No price found on the pages we checked.' ?> <?= compare_source($c['competitor']['website'], 'See their website') ?></p>
<?php endif; ?>
        </td>
      </tr></tbody>
    </table></div>
    <p class="cmp-small" style="margin-top:10px">The two are charged in different ways. Work out the yearly total for your own number of visits and users before you compare.</p>

    <h2 class="cmp-h" id="features">Features</h2>
    <div class="cmp-scroll"><table class="cmp-table">
      <thead><tr><th scope="col">Feature</th><th scope="col">HealthO Pro</th><th scope="col"><?= h($them) ?></th></tr></thead>
      <tbody>
<?php foreach ($c['sections'] as $section => $rows): ?>
        <tr class="cmp-sec"><th scope="colgroup" colspan="3"><?= h($section) ?></th></tr>
<?php foreach ($rows as $r): ?>
        <tr>
          <th scope="row"><?= h($r['name']) ?></th>
          <td><?php if ($r['ours']): ?><span class="cmp-yes">Yes</span><?php if ($r['link']): ?> · <a class="cmp-src" href="<?= h($r['link']) ?>">Details</a><?php endif; ?><?php else: ?><span class="cmp-none">Not available</span><?php endif; ?></td>
          <td><?php if ($r['theirs']): ?><span class="cmp-yes">Listed on their website</span> · <?= compare_source($r['theirs']['url']) ?><?php else: ?><span class="cmp-none">Not found on the pages we checked</span><?php endif; ?></td>
        </tr>
<?php endforeach; endforeach; ?>
<?php if ($c['offers']): ?>
        <tr class="cmp-sec"><th scope="colgroup" colspan="3">Try before you buy</th></tr>
        <tr><th scope="row">Offers</th><td><span class="cmp-yes">Free demo</span> · <a class="cmp-src" href="/contact">Book</a></td><td><?php foreach ($c['offers'] as $key => $o): ?><div><?= h($offerNames[$key] ?? $key) ?> · <?= compare_source($o['url']) ?></div><?php endforeach; ?></td></tr>
<?php endif; ?>
      </tbody>
    </table></div>

    <h2 class="cmp-h" id="sources">Pages we checked</h2>
    <ul class="cmp-list">
<?php foreach ($c['sources'] as $url => $checked): ?>
      <li><?= compare_source($url, preg_replace('~^https?://(www\.)?~', '', rtrim($url, '/'))) ?> <span class="cmp-small">checked <?= h(compare_date($checked)) ?></span></li>
<?php endforeach; ?>
    </ul>

<?php if (count($c['history']) > 1): ?>
    <h2 class="cmp-h" id="changes">Changes to this page</h2>
    <ul class="cmp-list">
<?php foreach ($c['history'] as $v): ?>
      <li><b><?= h(compare_date($v['date'])) ?></b>: <?= h($v['note']) ?></li>
<?php endforeach; ?>
    </ul>
<?php endif; ?>

<?php compare_notice($c, $email); ?>

    <div style="text-align:center;margin-top:44px">
      <h2 class="cmp-h" style="margin-top:0">See HealthO Pro with your own work</h2>
      <p style="margin-bottom:20px">A free 30-minute demo. No obligation.</p>
      <a href="/contact" class="btn btn-primary btn-lg" data-demo>Book a free demo</a>
    </div>
  </div></div>
</section>
<?php
    faq_section($faqs, 'Common questions', 'section section--soft');
    require __DIR__ . '/partials/foot.php';
    return;
}

/* ------------------------------------------------------------------ all comparisons */
$title       = 'Compare HealthO Pro with other healthcare software';
$description = 'HealthO Pro side by side with other hospital, laboratory, clinic and radiology software. Prices and features with a source and date for every fact.';
if (!$all && $asked === '') {
    $robots = 'noindex, follow'; // nothing to index yet
}
require __DIR__ . '/partials/head.php';

$groups = [];
foreach ($all ?? [] as $s => $p) {
    $groups[$p['product']][$s] = $p;
}
$headings = ['hims' => 'Hospital software', 'lims' => 'Laboratory software', 'cims' => 'Clinic software', 'ris' => 'Radiology software', 'pms' => 'Pharmacy software', 'bbms' => 'Blood bank software'];
?>
<header class="page-hero">
  <div class="hero-glow glow-1"></div>
  <div class="hero-glow glow-2"></div>
  <div class="container">
    <div class="breadcrumb"><a href="/">Home</a><span>›</span>Compare</div>
    <h1>Compare HealthO Pro</h1>
    <p>Prices and features next to other healthcare software, with a source and a date for every fact.</p>
  </div>
</header>

<section class="section section--soft">
  <div class="container"><div class="cmp-wrap">
<?php if ($asked !== ''): ?>
    <div class="cmp-card" style="margin-bottom:28px"><h3><?= $all === null ? 'This comparison cannot be shown right now' : 'This comparison is not available' ?></h3><p><?= $all === null ? 'Please try again in a few minutes.' : 'It may have been taken down while we check its facts again.' ?></p></div>
<?php endif; ?>
<?php foreach (array_intersect_key($headings, $groups) as $key => $heading): ?>
    <h2 class="cmp-h"><?= h($heading) ?></h2>
    <div class="cmp-cards">
<?php foreach ($groups[$key] as $s => $p): ?>
      <a class="cmp-card" href="<?= h(compare_url($s)) ?>">
        <h3>HealthO Pro vs <?= h($p['competitor']['name']) ?></h3>
        <p><?= (int) $p['count']['total'] ?> features<?= $p['prices'] ? ' and prices' : '' ?> side by side</p>
        <span class="cmp-small">Last checked <?= h(compare_date($p['checked'])) ?></span>
      </a>
<?php endforeach; ?>
    </div>
<?php endforeach; ?>
<?php if (!$groups && $asked === ''): ?>
    <div class="cmp-card"><h3>Our comparisons are being prepared</h3><p>Until then, see <a href="/features" style="color:var(--cyan-dark);font-weight:600">all features</a> and <a href="/pricing" style="color:var(--cyan-dark);font-weight:600">current prices</a> of HealthO Pro.</p></div>
<?php endif; ?>
<?php if ($groups) { compare_notice(null, $email); } ?>
  </div></div>
</section>
<?php require __DIR__ . '/partials/foot.php';
