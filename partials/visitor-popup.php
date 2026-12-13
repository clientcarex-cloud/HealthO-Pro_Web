<?php
/**
 * Visitor pop-up — the contact form, offered when a visitor goes quiet or is
 * about to leave. js/visitor-popup.js decides when it opens.
 *
 * Left: a "30-second check-up". The visitor taps what hurts, the prescription
 * fills in, and the same points are written into the form's message.
 * Right: the form from /contact.
 *
 * Included by foot.php. Sets $visitor_popup so foot.php knows to load the script.
 */

// Only where people are weighing up the product. Not on /contact (same form is
// already there), careers, partner, legal or support pages.
$visitor_popup = in_array($page ?? '', ['', 'hims', 'lims', 'cims', 'ris', 'solutions', 'features', 'pricing',
    'add-on-services', 'our-clients', 'testimonials', 'blog'], true);
if (!$visitor_popup) {
    return;
}

/** [what hurts, what we prescribe, how it helps]. The middle one uses names from /features. */
$vp_symptoms = [
    ['Long billing queues',    'Billing + Token System',          'Faster invoices, orderly counters'],
    ['Late reports',           'LIS Integration + TATs',          'Results straight from the analyzers'],
    ['Missed follow-ups',      'Follow-ups for Appointments',     'Patients come back on time'],
    ['Stock running out',      'Inventory + Purchase Management', 'Reorder before the shelf is empty'],
    ['Collections don’t tally', 'Manage Payments + Shift Reports', 'See what is collected and what is due'],
    ['Files still on paper',   'Medical Records + Prescription',  'Full patient history on one screen'],
];
?>
<div class="vp" id="visitorPopup" role="dialog" aria-modal="true" aria-labelledby="vpTitle" aria-describedby="vpSub" data-page-interest="<?= h($demo_interest ?? '') ?>">
  <div class="vp-dialog" tabindex="-1">
    <button type="button" class="vp-close" aria-label="Close">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>

    <div class="vp-left">
      <svg class="vp-ecg" viewBox="0 0 400 60" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path class="vp-ecg-base" d="M0 34h92l9-7 9 7h14l7 9 12-37 13 48 9-20h18l10-9 11 9h62l9-7 9 7h14l7 9 12-37 13 48 9-20h18l10-9 11 9h32"/>
        <path class="vp-ecg-beat" pathLength="100" d="M0 34h92l9-7 9 7h14l7 9 12-37 13 48 9-20h18l10-9 11 9h62l9-7 9 7h14l7 9 12-37 13 48 9-20h18l10-9 11 9h32"/>
      </svg>
      <h2 class="vp-title" id="vpTitle">Leaving without your prescription?</h2>
      <p class="vp-sub" id="vpSub">Take a 30-second check-up. Tap what hurts at your facility.</p>

      <div class="vp-symptoms" role="group" aria-label="What hurts at your facility?">
<?php foreach ($vp_symptoms as [$hurts, $rx, $why]): ?>
        <button type="button" class="vp-symptom" aria-pressed="false" data-rx="<?= h($rx) ?>" data-why="<?= h($why) ?>"><?= h($hurts) ?></button>
<?php endforeach; ?>
      </div>

      <div class="vp-pad" data-pad>
        <div class="vp-pad-head"><span class="vp-rx" aria-hidden="true">Rx</span><span>For <b data-patient>your facility</b></span></div>
        <p class="vp-pad-empty" data-empty>Your prescription will appear here.</p>
        <ul class="vp-pad-list" data-rx-list aria-live="polite"></ul>
        <p class="vp-pad-foot" data-dose hidden>To be taken with one free demo.</p>
      </div>

      <p class="vp-trust">1,200+ healthcare clients in 8 countries, since 2011</p>
    </div>

    <div class="vp-right">
      <div data-vp-form>
        <h3 class="h-card">Send us a message</h3>
        <p class="vp-lead">Tell us a little about your needs and we'll be in touch.</p>
        <?php contact_form(['dedupe' => '1', 'form_page' => '']); ?>
      </div>
      <div class="vp-done" data-vp-done hidden tabindex="-1">
        <span class="vp-done-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></span>
        <h3>Thank you, we have your message</h3>
        <p>Our team will get back to you within one business day. Need us sooner?</p>
        <div class="vp-done-btns">
          <a class="btn btn-green" href="<?= WHATSAPP_URL ?>" target="_blank" rel="noopener">Chat on WhatsApp</a>
          <a class="btn btn-outline" href="tel:<?= str_replace(' ', '', PHONE_SALES) ?>">Call Sales</a>
        </div>
      </div>
    </div>
  </div>
</div>

