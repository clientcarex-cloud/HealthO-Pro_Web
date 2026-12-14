<?php
/**
 * Approved comparison pages from the HealthO Pro master (SaaS > Competitors).
 *
 * The master publishes only facts proved on the competitor's own website, approved by
 * a person, and kept up to date on a schedule. This site adds nothing to them: change
 * a fact in the admin, never here.
 *
 *   compare_pages()      [slug => page], [] when there are none, null when unavailable
 *   compare_url($slug)   address of one page
 *
 * Read server-side and cached in the system temp dir. If the master cannot be reached,
 * the last copy is used for up to a week, then nothing: old facts about other companies
 * must not stay online by accident.
 *
 * .env (optional): COMPARE_API_URL, COMPARE_CACHE_TTL (seconds, default 300)
 */
require_once __DIR__ . '/site.php';
require_once __DIR__ . '/legal-live.php'; // legal_live_env()

const COMPARE_MAX_AGE = 7 * 86400;

function compare_url(string $slug = '', bool $absolute = false): string
{
    return ($absolute ? SITE_URL : '') . '/compare' . ($slug !== '' ? '/' . rawurlencode($slug) : '');
}

function compare_feed(): ?array
{
    static $data = false;
    if ($data !== false) {
        return $data;
    }

    $api    = legal_live_env('COMPARE_API_URL', 'https://healtho.pro/perfex_saas/compare_feed/pages');
    $ttl    = max(30, (int) legal_live_env('COMPARE_CACHE_TTL', '300'));
    $cache  = rtrim(sys_get_temp_dir(), '/') . '/healtho_compare_' . md5($api) . '.json';
    $cached = is_readable($cache) ? json_decode((string) @file_get_contents($cache), true) : null;
    $cached = is_array($cached) && isset($cached['next'], $cached['read_at']) ? $cached : ['next' => 0, 'read_at' => 0, 'feed' => null];
    $usable = is_array($cached['feed']) && $cached['read_at'] > time() - COMPARE_MAX_AGE ? $cached['feed'] : null;
    if ($cached['next'] > time()) {
        return $data = $usable;
    }

    $fresh = null;
    if (function_exists('curl_init')) {
        $ch = curl_init($api);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 5, CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_HTTPHEADER => ['Accept: application/json']]);
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if (is_string($body) && $code === 200) {
            $fresh = json_decode($body, true);
        }
    }
    if (is_array($fresh) && !empty($fresh['ok']) && is_array($fresh['pages'] ?? null)) {
        @file_put_contents($cache, json_encode(['next' => time() + $ttl, 'read_at' => time(), 'feed' => $fresh]), LOCK_EX);

        return $data = $fresh;
    }

    // Unavailable: try again in a minute, so visitors do not each wait for the timeout
    @file_put_contents($cache, json_encode(['next' => time() + 60] + $cached), LOCK_EX);

    return $data = $usable;
}

function compare_pages(): ?array
{
    $feed = compare_feed();

    return $feed === null ? null : $feed['pages'];
}

function compare_date(?string $ymd): string
{
    $ts = $ymd ? strtotime($ymd) : false;

    return $ts ? date('j F Y', $ts) : '';
}

/** Link to a page of a competitor: a source, not a recommendation. */
function compare_source(string $url, string $label = 'Source'): string
{
    return preg_match('~^https?://~i', $url)
        ? '<a class="cmp-src" href="' . h($url) . '" target="_blank" rel="nofollow noopener noreferrer">' . h($label) . '</a>'
        : '';
}

function compare_styles(): string
{
    return '<style>
.cmp-meta{font-size:var(--text-sm);opacity:.85;margin-top:14px!important}
.cmp-wrap{max-width:980px;margin:0 auto}
.cmp-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:20px}
.cmp-card{display:block;background:#fff;border:1px solid var(--line);border-radius:var(--r-md);padding:22px;box-shadow:var(--e1);color:var(--text)}
a.cmp-card:hover{border-color:var(--cyan);box-shadow:var(--e2)}
.cmp-card h3{font-size:1.15rem;margin:0 0 8px;color:var(--ink)}
.cmp-card p{margin:0 0 8px}.cmp-small{font-size:var(--text-sm);color:var(--text-soft)}
.cmp-scroll{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r-md);background:#fff;box-shadow:var(--e1)}
.cmp-table{width:100%;min-width:560px;border-collapse:collapse}
.cmp-table th,.cmp-table td{text-align:left;vertical-align:top;padding:13px 16px;border-bottom:1px solid var(--line-soft)}
.cmp-table thead th{background:var(--navy);color:#fff;font-weight:700}
.cmp-table tbody th{width:34%;font-weight:600;color:var(--ink)}
.cmp-table tr.cmp-sec th{background:var(--bg-soft);color:var(--navy);font-weight:700}
.cmp-table tbody tr:last-child>*{border-bottom:0}
@media(max-width:640px){.cmp-table{min-width:0;table-layout:fixed;font-size:.9rem}.cmp-table th,.cmp-table td{padding:10px 8px;overflow-wrap:break-word;hyphens:auto}.cmp-table thead th:first-child:nth-last-child(3){width:37%}.cmp-table thead th:nth-child(2):nth-last-child(2){width:27%}.cmp-src{white-space:normal}}
.cmp-yes{font-weight:600;color:#15803d}.cmp-none{color:var(--text-soft)}
.cmp-src{font-size:var(--text-sm);color:var(--cyan-dark);text-decoration:underline;white-space:nowrap}
.cmp-price{margin:0 0 10px}.cmp-price:last-child{margin:0}.cmp-price b{color:var(--ink)}
.cmp-h{font-size:1.5rem;margin:44px 0 14px;color:var(--ink)}
.cmp-wrap>.cmp-h:first-child{margin-top:0}
.cmp-list{list-style:disc;padding-left:22px}.cmp-list li{margin-bottom:8px;overflow-wrap:anywhere}
.cmp-legal{margin-top:44px;padding:22px;border:1px solid var(--line);border-radius:var(--r-md);background:var(--bg);font-size:.95rem}
.cmp-legal h2{font-size:1.1rem;margin:0 0 10px}.cmp-legal p{margin:0 0 10px}.cmp-legal p:last-child{margin:0}.cmp-legal a{color:var(--cyan-dark);font-weight:600}
</style>';
}

/** The notice under every comparison. Keep every sentence true: the admin relies on them. */
function compare_notice(?array $page, string $email): void
{
    $who = $page ? h($page['competitor']['name']) : 'the other company';
    ?>
      <div class="cmp-legal" id="about-this-comparison">
        <h2>About this comparison</h2>
        <p>HealthO Pro made this comparison. We are not independent: we sell one of the products. We are not connected with, or approved by, <?= $who ?>.</p>
        <p>The details about <?= $who ?> come from its own public website on the dates shown. Products and prices change, so please confirm them with <?= $who ?> before you decide. “Not found on the pages we checked” means only that: the product may well have the feature.</p>
        <p>Product and company names are trademarks of their owners. We use them only to say which product we mean.</p>
        <p>Is something wrong or out of date? Write to <a href="mailto:<?= h($email) ?>?subject=<?= rawurlencode('Comparison page correction' . ($page ? ': ' . $page['competitor']['name'] : '')) ?>"><?= h($email) ?></a> with a link to the right information, and we will correct it.</p>
      </div>
    <?php
}
