<?php
/**
 * partner-apply.php — "Become a Partner" form handler (/partner page).
 *
 * Order matters, so no application is ever lost:
 *   1. STORE  — POST to the CRM's CCX Partners module (…/ccx_partners_api/apply),
 *               key from .env, never exposed to the browser.
 *               If the CRM is unreachable, append to a local backlog file
 *               (.partner-applications-backlog.jsonl — dotfile, web-blocked by
 *               .htaccess) which is replayed on later submissions. Replays are
 *               idempotent: each submission carries a unique client_ref.
 *   2. E-MAIL — notify the team (PARTNER_NOTIFY_EMAIL in .env, comma-separated)
 *               and acknowledge the applicant. A mail failure does not fail the
 *               submission once step 1 succeeded.
 *   3. REPORT — tell the CRM whether the team e-mail went out, so the admin
 *               list flags applications nobody was mailed about.
 */

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require __DIR__ . '/../PHPMailer/Exception.php';
require __DIR__ . '/../PHPMailer/PHPMailer.php';
require __DIR__ . '/../PHPMailer/SMTP.php';

define('HO_PARTNERS_LIB_ONLY', true);
require __DIR__ . '/partners.php'; // ho_load_env() + ho_emit()

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const PA_BACKLOG = __DIR__ . '/../.partner-applications-backlog.jsonl';

function pa_fail(string $msg, int $code = 400): void
{
    ho_emit(['status' => 'error', 'message' => $msg], $code);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    pa_fail('There was a problem with your submission, please try again.', 405);
}

/* ------------------------------------------------------------ spam guards */

// Honeypot filled, or submitted faster than a human could: pretend success.
$ts = (int) ($_POST['ts'] ?? 0);
if (!empty($_POST['company_url']) || ($ts > 0 && time() - $ts < 3)) {
    ho_emit(['status' => 'success', 'application_no' => '']);
}

/* --------------------------------------------------------------- validate */

$clean = static function ($k, $max = 191) {
    return isset($_POST[$k]) && is_string($_POST[$k]) ? mb_substr(trim(strip_tags($_POST[$k])), 0, $max) : '';
};

$types = [
    'referral' => 'Referral Partner', 'reseller' => 'Reseller Partner', 'franchise' => 'Franchise Partner',
    'implementation' => 'Implementation Partner', 'distributor' => 'Distributor',
    'technology' => 'Technology / Integration Partner', 'consultant' => 'Healthcare Consultant Partner',
    'white_label' => 'White-label Partner',
];

$app = [
    'partner_type'        => $clean('partner_type', 30),
    'contact_person'      => $clean('contact_person'),
    'designation'         => $clean('designation', 120),
    'email'               => filter_var($clean('email'), FILTER_SANITIZE_EMAIL),
    'phone'               => $clean('phone', 50),
    'company_name'        => $clean('company_name'),
    'website'             => $clean('website', 255),
    'country'             => $clean('country', 100),
    'state'               => $clean('state', 100),
    'city'                => $clean('city', 100),
    'business_type'       => $clean('business_type', 120),
    'years_in_business'   => $clean('years_in_business', 40),
    'team_size'           => $clean('team_size', 40),
    'coverage_area'       => $clean('coverage_area', 255),
    'healthcare_network'  => $clean('healthcare_network', 80),
    'investment_capacity' => $clean('investment_capacity', 80),
    'expected_deals'      => $clean('expected_deals', 80),
    'heard_from'          => $clean('heard_from', 120),
    'message'             => $clean('message', 5000),
];

if (!isset($types[$app['partner_type']])) {
    pa_fail('Please choose a partnership type.');
}
if ($app['contact_person'] === '' || $app['phone'] === '' || !filter_var($app['email'], FILTER_VALIDATE_EMAIL)
    || $app['country'] === '' || $app['city'] === '' || $app['business_type'] === '') {
    pa_fail('Please fill all required fields (name, valid email, mobile, country, city and current business).');
}
if ($app['company_name'] === '' && !in_array($app['partner_type'], ['referral', 'consultant', 'implementation'], true)) {
    pa_fail('Please enter your company name for this partnership type.');
}
if (empty($_POST['consent'])) {
    pa_fail('Please accept the consent checkbox to continue.');
}

$src = [];
foreach (['lead_source', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
          'click_id', 'first_source', 'landing_page', 'referrer', 'form_page'] as $k) {
    $src[$k] = $clean($k, 300);
}

$payload = $app + $src + [
    'client_ref'   => bin2hex(random_bytes(16)),
    'ip_address'   => mb_substr((string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? ''), 0, 64),
    'user_agent'   => mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
    'submitted_at' => date('c'),
];

/* ------------------------------------------------------------- CRM store */

$env     = ho_load_env(__DIR__ . '/../.env');
$apiBase = rtrim($env['CCX_PARTNERS_API_URL'] ?? '', '/');
$apiKey  = $env['CCX_PARTNERS_API_KEY'] ?? '';
$notify  = array_values(array_filter(array_map('trim', explode(',', $env['PARTNER_NOTIFY_EMAIL'] ?? '')), static function ($e) {
    return filter_var($e, FILTER_VALIDATE_EMAIL);
}));
if (!$notify) {
    $notify = ['sales@healtho.pro'];
}

/** POST form fields to the CCX Partners API. Returns decoded JSON or null. */
function pa_api_post(string $base, string $key, string $endpoint, array $fields, int $timeout = 10): ?array
{
    if ($base === '' || $key === '' || !function_exists('curl_init')) {
        return null;
    }
    $ch = curl_init($base . '/' . $endpoint);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => http_build_query($fields),
        CURLOPT_HTTPHEADER     => ['Authorization: ' . $key, 'Accept: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => $timeout,
        CURLOPT_CONNECTTIMEOUT => 5,
    ]);
    $body = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $json = is_string($body) ? json_decode($body, true) : null;
    if ($code >= 400 || !is_array($json)) {
        error_log("Partner apply: CRM $endpoint failed (HTTP $code): " . substr((string) $body, 0, 300));
        return null;
    }
    return $json;
}

/** Append one record to the local backlog. */
function pa_backlog_add(array $record): bool
{
    $line = json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";
    return @file_put_contents(PA_BACKLOG, $line, FILE_APPEND | LOCK_EX) !== false;
}

/** Replay backlogged applications into the CRM; keeps the ones that still fail. */
function pa_backlog_flush(string $base, string $key, int $max = 10): void
{
    if (!is_file(PA_BACKLOG) || filesize(PA_BACKLOG) === 0) {
        return;
    }
    $fh = @fopen(PA_BACKLOG, 'c+');
    if (!$fh || !flock($fh, LOCK_EX | LOCK_NB)) {
        return; // another request is flushing
    }
    $lines = array_filter(explode("\n", stream_get_contents($fh)), 'strlen');
    $keep  = [];
    $tried = 0;
    foreach ($lines as $line) {
        $rec = json_decode($line, true);
        if (!is_array($rec) || $tried >= $max) {
            $keep[] = $line; // never drop data we cannot parse or have not tried
            continue;
        }
        $tried++;
        $res = pa_api_post($base, $key, 'apply', $rec, 6);
        if (!empty($res['ok'])) {
            if (!empty($rec['_email_status'])) {
                pa_api_post($base, $key, 'apply_email_status', ['application_no' => $res['application_no'], 'email_status' => $rec['_email_status']], 5);
            }
        } else {
            $keep[] = $line;
        }
    }
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, $keep ? implode("\n", $keep) . "\n" : '');
    flock($fh, LOCK_UN);
    fclose($fh);
}

$stored = pa_api_post($apiBase, $apiKey, 'apply', $payload);
$appNo  = !empty($stored['ok']) ? (string) $stored['application_no'] : '';
$queued = false;

/* ---------------------------------------------------------------- e-mail */

$h       = static function ($s) { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); };
$typeLbl = $types[$app['partner_type']];
$loc     = implode(', ', array_filter([$app['city'], $app['state'], $app['country']]));

$rows = [
    'Application No'          => $appNo !== '' ? $appNo : 'Not yet in CRM (queued on website — will sync automatically)',
    'Partnership Type'        => $typeLbl,
    'Name'                    => $app['contact_person'],
    'Designation'             => $app['designation'],
    'Email'                   => $app['email'],
    'Mobile / WhatsApp'       => $app['phone'],
    'Company'                 => $app['company_name'],
    'Website'                 => $app['website'],
    'Location'                => $loc,
    'Current Business'        => $app['business_type'],
    'Years in Business'       => $app['years_in_business'],
    'Team Size'               => $app['team_size'],
    'Territory'               => $app['coverage_area'],
    'Healthcare Contacts'     => $app['healthcare_network'],
    'Investment Capacity'     => $app['investment_capacity'],
    'Expected Clients / Year' => $app['expected_deals'],
    'Heard From'              => $app['heard_from'],
    'Lead Source'             => $src['lead_source'],
    'First Visit Source'      => $src['first_source'],
    'Campaign'                => $src['utm_campaign'],
    'Referrer'                => $src['referrer'],
];

$rowsHtml = '';
$plain    = "New Partner Application — HealthO Pro\n" . str_repeat('-', 44) . "\n";
$i        = 0;
foreach ($rows as $label => $val) {
    if ($val === '') {
        continue;
    }
    $bg = ($i++ % 2 === 0) ? '#f6f9fc' : '#ffffff';
    $rowsHtml .= '<tr><td style="padding:12px 18px;background:' . $bg . ';border-bottom:1px solid #e4ecf4;font-size:13px;color:#64748b;font-weight:600;width:40%;vertical-align:top;">' . $h($label)
        . '</td><td style="padding:12px 18px;background:' . $bg . ';border-bottom:1px solid #e4ecf4;font-size:14px;color:#0f1b33;font-weight:500;vertical-align:top;">' . $h($val) . '</td></tr>';
    $plain .= "$label: $val\n";
}
$plain  .= str_repeat('-', 44) . "\nMessage:\n" . ($app['message'] !== '' ? $app['message'] : '— none —') . "\n";
$msgHtml = $app['message'] !== '' ? nl2br($h($app['message'])) : '<span style="color:#94a3b8;">— No message provided —</span>';

$wrap = static function (string $kicker, string $headline, string $inner) {
    $year = date('Y');
    return <<<HTML
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#eef4fa;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef4fa;padding:30px 12px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 28px rgba(15,27,51,.10);">
<tr><td align="center" style="padding:28px 30px 20px;"><img src="https://healtho.pro/assets/images/logo.png" alt="HealthO Pro" width="190" style="display:block;border:0;width:190px;max-width:60%;height:auto;"></td></tr>
<tr><td style="height:4px;background:#00B4D8;background:linear-gradient(90deg,#122B5C 0%,#00B4D8 100%);font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:24px 30px;background:#122B5C;"><div style="font-size:12px;letter-spacing:.09em;text-transform:uppercase;color:#48CAE4;font-weight:700;">$kicker</div><div style="font-size:21px;color:#ffffff;font-weight:700;margin-top:5px;">$headline</div></td></tr>
$inner
<tr><td style="padding:22px 30px;background:#0C1F45;text-align:center;"><div style="font-size:15px;color:#ffffff;font-weight:700;">HealthO Pro</div><div style="font-size:12px;color:rgba(255,255,255,.55);margin-top:8px;">&copy; $year Healthocare Private Limited. All rights reserved.</div></td></tr>
</table></td></tr></table></body></html>
HTML;
};

$emailStatus = 'failed';
try {
    $mail = new PHPMailer(true);
    $mail->isMail();
    $mail->CharSet = 'UTF-8';
    $mail->setFrom('info@healtho.pro', 'HealthO Pro Website');
    $mail->Sender = 'info@healtho.pro';
    $mail->addReplyTo($app['email'], $app['contact_person']);
    foreach ($notify as $to) {
        $mail->addAddress($to);
    }
    $mail->isHTML(true);
    $mail->Subject = 'New Partner Application: ' . $typeLbl . ' — ' . $app['contact_person'] . ($appNo !== '' ? " ($appNo)" : '');
    $mail->Body = $wrap('New Partner Application', $h($typeLbl) . ' — ' . $h($app['contact_person']),
        '<tr><td style="padding:24px 30px 8px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e4ecf4;border-radius:10px;overflow:hidden;">' . $rowsHtml . '</table></td></tr>'
        . '<tr><td style="padding:10px 30px 28px;"><div style="font-size:13px;color:#64748b;font-weight:600;margin-bottom:9px;">Message</div><div style="background:#f6f9fc;border:1px solid #e4ecf4;border-left:4px solid #00B4D8;border-radius:8px;padding:16px 18px;font-size:14px;color:#334155;line-height:1.65;">' . $msgHtml . '</div>'
        . '<p style="font-size:12px;color:#94a3b8;margin:16px 0 0;">Also saved in CRM → CCX Partners → Partner Applications.</p></td></tr>');
    $mail->AltBody = $plain;
    $mail->send();
    $emailStatus = 'sent';
} catch (Exception $e) {
    error_log('Partner apply: team e-mail failed: ' . $e->getMessage());
}

// Acknowledge the applicant (best effort).
try {
    $ack = new PHPMailer(true);
    $ack->isMail();
    $ack->CharSet = 'UTF-8';
    $ack->setFrom('info@healtho.pro', 'HealthO Pro Partnerships');
    $ack->Sender = 'info@healtho.pro';
    $ack->addReplyTo('sales@healtho.pro', 'HealthO Pro Sales');
    $ack->addAddress($app['email'], $app['contact_person']);
    $ack->isHTML(true);
    $ack->Subject = 'We received your HealthO Pro partner application' . ($appNo !== '' ? " ($appNo)" : '');
    $ack->Body = $wrap('Partner Application Received', 'Thank you, ' . $h($app['contact_person']) . '!',
        '<tr><td style="padding:26px 30px;font-size:15px;color:#334155;line-height:1.7;">'
        . '<p style="margin:0 0 14px;">We have received your application to become a <b>' . $h($typeLbl) . '</b> of HealthO Pro.</p>'
        . ($appNo !== '' ? '<p style="margin:0 0 14px;">Your application number is <b style="font-family:monospace;color:#122B5C;">' . $h($appNo) . '</b>. Please quote it in any communication.</p>' : '')
        . '<p style="margin:0 0 14px;">Our partnerships team will review it and contact you, usually within two business days.</p>'
        . '<p style="margin:0;">Questions meanwhile? Call or WhatsApp <a href="tel:+919700730044" style="color:#0096B7;">+91 97007 30044</a> or write to <a href="mailto:sales@healtho.pro" style="color:#0096B7;">sales@healtho.pro</a>.</p>'
        . '</td></tr>');
    $ack->AltBody = "Thank you for applying to become a $typeLbl of HealthO Pro."
        . ($appNo !== '' ? " Your application number is $appNo." : '')
        . ' Our team will contact you within two business days. Questions: +91 97007 30044 / sales@healtho.pro';
    $ack->send();
} catch (Exception $e) {
    error_log('Partner apply: applicant acknowledgement failed: ' . $e->getMessage());
}

/* ---------------------------------------------------------- report / queue */

if ($appNo !== '') {
    pa_api_post($apiBase, $apiKey, 'apply_email_status', ['application_no' => $appNo, 'email_status' => $emailStatus], 5);
} else {
    // CRM unreachable: keep it on disk until a later request syncs it.
    $queued = pa_backlog_add($payload + ['_email_status' => $emailStatus]);
}

if ($appNo === '' && !$queued && $emailStatus !== 'sent') {
    // Nothing saved anywhere — the visitor must know.
    pa_fail('We could not submit your application right now. Please try again in a minute, or WhatsApp us at +91 97007 30044.', 500);
}

// Respond first, then use the spare time to replay older backlogged submissions.
$response = json_encode(['status' => 'success', 'application_no' => $appNo], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
header('Content-Length: ' . strlen($response));
echo $response;
if (function_exists('fastcgi_finish_request')) {
    fastcgi_finish_request();
}
if ($appNo !== '') {
    pa_backlog_flush($apiBase, $apiKey);
}
