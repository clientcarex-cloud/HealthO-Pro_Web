<?php
/**
 * Client video testimonials — Instagram reels from @healthocare.
 * Add, remove or reorder posts in REELS and every page follows.
 *
 *   reels_row()   one row that scrolls sideways (pricing, our-clients)
 *   reels_grid()  every reel at once (testimonials)
 */
require_once __DIR__ . '/site.php';

/** Instagram post IDs (the part after /p/ in the link), in display order. */
const REELS = [
    'Dgb6kXMSiyq',
    'DghEJ3ky75z',
    'De9cnJZSdue',
    'DeyLsH_q18T',
    'De0xfQUq-1d',
    'DevmbT4qPgL',
    'DeqfDm7KiM7',
];

function reel_cards(): string
{
    $out = '';
    foreach (REELS as $i => $id) {
        $out .= '<div class="reel"><iframe src="https://www.instagram.com/p/' . h($id) . '/embed/"'
              . ' title="Client video testimonial ' . ($i + 1) . ' of ' . count(REELS) . '" loading="lazy"'
              . ' allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen scrolling="no"></iframe></div>' . "\n";
    }
    return $out;
}

/** One horizontally scrolling row. The arrows are wired up in script.js. */
function reels_row(string $title, string $lead, string $class = 'section'): void
{
    ?>
<section class="<?= h($class) ?>" id="client-reels">
  <div class="container">
    <div class="sec-head reveal">
      <span class="eyebrow">Testimonials</span>
      <h2 class="h-sec"><?= h($title) ?></h2>
      <p class="lead"><?= h($lead) ?></p>
    </div>
    <div class="reels reveal" data-reels>
      <div class="reels-track" role="region" aria-label="Client video testimonials" tabindex="0">
<?= reel_cards() ?>
      </div>
      <div class="reels-nav">
        <button type="button" class="reels-btn" data-dir="-1" aria-label="Previous testimonials"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m15 18-6-6 6-6"/></svg></button>
        <a href="/testimonials" class="reels-all">View all testimonials</a>
        <button type="button" class="reels-btn" data-dir="1" aria-label="Next testimonials"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 18 6-6-6-6"/></svg></button>
      </div>
    </div>
  </div>
</section>
    <?php
}

/** Every reel, wrapped and centred. */
function reels_grid(): void
{
    echo '<div class="reels-grid">' . "\n" . reel_cards() . '</div>' . "\n";
}
