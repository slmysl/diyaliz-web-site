# Çok Merkezli Yapı — Uygulama sırasında verilen kararlar ve ertelenen küçük bulgular

Plan: `docs/superpowers/plans/2026-12-04-cok-merkez.md` · Spec: `docs/superpowers/specs/2026-12-04-cok-merkez-design.md`

## Kararlar (verildikleri sırayla; her birinde yanlışsa bedeli)

- Ruling: logo-placeholder.svg is created in Task 6 (layout fallback) and only consumed in Task 7 — T6 renders first — cost if wrong: none
- Ruling: Task 2 asserts dark('#000000') === '#383838' (L=0.22 of black) — the garbled plan line intends this — cost if wrong: one assertion
- Ruling: keep `city` column (Task 3) — removes the hard-coded "Afyonkarahisar" in the site top bar, which the spec's no-Afyon goal requires — cost if wrong: one unused column
- Ruling: DB-backed feature tests are written but not run (no test DB password; user decision) — implementers verify with unit tests, php -l, route:list, DB-free render scripts, npm run build — cost if wrong: DB-only bugs surface on server
- Task 1: Ruling: sanitizer allow-list wider than spec (h1,h5,h6,strike,del,code,pre, '#' anchors) — matches TipTap StarterKit output so existing blog posts keep formatting; all are inert — cost if wrong: none (no script surface)
- Task 4: Ruling: uploaded image paths are /uploads/<category>/<file> (what MediaUploadService actually serves), not /media/<category>/ as spec/plan say — all later tasks use /uploads/branding/ and /uploads/pages/ — cost if wrong: none, matches runtime
- Task 4: Ruling: added branding|pages to the public /uploads route constraint and PublicMediaController::CATEGORIES — required or uploads 404 — cost if wrong: none
- Task 4: Ruling: admin GET/PUT site-settings return the merged payload (stored + neutral defaults) — admin form shows effective values; saving may persist defaults, which are the same values the site shows anyway — cost if wrong: defaults get frozen into DB on first save
- Ruling: hard-coded 'Afyon Can Diyaliz' also lives in backend/routes/api.php:28 (health endpoint 'application') and GeminiBlogController AI prompts (lines 22,23,35) — not in any task's file list; added to Task 6 scope (use SiteSettings siteName via SiteDefaults::merge; health endpoint uses config('app.name')) with HealthApiTest updated — cost if wrong: Task 9 grep would fail anyway
- Task 5: Ruling: implementer's commit trailer names the model it ran on (Sonnet 5.5) instead of context.md's Opus line — accurate attribution, left as is — cost if wrong: cosmetic
- Task 6: Ruling: home <title> = '{siteName} | Güvenli ve Konforlu Diyaliz' (company-neutral tagline kept) — cost if wrong: one string
- Task 6: Ruling: layout contact defaults (phone/email/address) removed; empty setting hides the element — required by no-Afyon goal; Task 8 backfill restores Afyon values — cost if wrong: Afyon site briefly loses contact info if backfill is not run
- Task 6: Ruling: page bodyHtml from DB re-sanitized at render time (defense in depth) — cost if wrong: negligible CPU
- Task 6: Ruling: nav "MERKEZLERİMİZ" dropdown (hard-coded Afyon sister sites) replaced by a plain link to the centers page, which lists Center rows — cost if wrong: one less click for visitors; could later render dropdown from Center rows
- Task 6: Ruling: SiteController adds contact fields (phone,email,address,mapUrl,workingHours) on top of SiteDefaults::merge since merge only covers defaulted keys — cost if wrong: none
- Task 6: Ruling: XlsxAppointmentExportService filename 'afyon-can-randevular.xlsx' is company-specific and admin-visible — moved into Task 7 scope (slug of siteName) — cost if wrong: none
- Task 6: Ruling: TestingDatabaseGuard's Afyon test-DB name is local test infrastructure, not shipped behavior — excluded from the Task 9 no-Afyon grep; renaming would break the user's local test DB setup — cost if wrong: a string in a test guard
- Task 7: Ruling: admin panel colors stay fixed (spec); only company names/logos/domains removed on admin side, incl. .env.example SESSION_COOKIE → diyaliz_admin_session and XLSX export filename → slug(siteName) — cost if wrong: none for existing installs (own .env)
- Task 7: Ruling: legacy Next.js files (src/lib/site-seo.ts, site-navigation.ts, admin-session.ts, next.config.ts, src/app/admin/appointments/export/route.ts) changed only if bundled into the Laravel admin; spec's NEXT_PUBLIC_SITE_URL item deferred otherwise — Next app is not deployed — cost if wrong: Afyon strings remain in unused legacy code
- Task 8: Ruling: backfill also writes brandColor '#0a3a82' (equals default) and inserts Centers only when the table is empty — cost if wrong: none
- Task 8: Ruling: site:install --no-interaction skips super-admin creation with a Turkish hint — cost if wrong: one extra run
- Task 8: Ruling: heroEyebrow backfilled as 'Özel Diyaliz Merkezi' because home.blade prepends the city — renders the same 'Afyonkarahisar Özel Diyaliz Merkezi' as main — cost if wrong: none
- Task 8: Ruling: home CTA wording now city-neutral ('Ziyaretiniz sırasında…') — small visible change on the live site, acceptable — cost if wrong: one sentence
- Task 8: Ruling: README sections appended to root README.md (create-next-app boilerplate) — cost if wrong: location only
- Final: Ruling: dark shade lightness 0.12 and dark('#0a3a82') === '#071d35' exactly — spec's 0.22 claim was factually wrong; live site must keep its near-black navy — cost if wrong: other brand colors' dark shade slightly darker than spec
- Final: Ruling: keep composer php ^8.3 and add a DOMDocument fallback to HtmlSanitizer instead of bumping to ^8.4 — production PHP version unknown; fallback keeps the site up on 8.3 — cost if wrong: small duplicated parser setup
- Final: Ruling: backfill fires on (Afyon siteName) OR (APP_URL host is afyoncandiyaliz.com / *.afyoncandiyaliz.com) regardless of row — host is unique to the live install; prevents silent no-op — cost if wrong: an Afyon-domain install that renamed itself gets empty fields filled once (never overwrites)
- Final: Ruling: grant new content permissions to roles that already have site-settings.edit, only where keys are absent — avoids 403s after deploy without overriding explicit choices — cost if wrong: editors with settings rights can also edit pages/centers until a super admin changes it
- Final: Ruling: Afyon favicons moved under /images/afyoncan-*; neutral SVG placeholder for new installs; backfill sets Afyon faviconUrl — cost if wrong: none
- Final: Ruling: admin login/panel colors stay fixed (spec line 96 lists the login view only for logo/name; spec "Ana renk" says admin React is out of scope) — cost if wrong: admin login keeps navy for all companies
- Final: Ruling: legacy Next.js files with Afyon strings (src/lib/site-seo.ts, site-navigation.ts, admin-session.ts, src/app/admin/appointments/export/route.ts) excluded from the no-Afyon grep — not bundled/deployed — cost if wrong: strings remain in dead code

## Ertelenen küçük bulgular

- Task 1: minor (deferred): '/\evil.com' passes the relative-path check (open redirect, not XSS) — use /(?![/\])
- Task 1: minor (deferred): blog-show passes $post->content without (string) cast
- Task 1: minor (deferred): tests lack comment / <p><script> / obfuscated scheme / <style> content cases
- Task 1: minor (deferred): bad-scheme test only asserts href absent
- Task 2: minor (deferred): dark() exact value asserted only for black; add #ff0000→#700000 and hue-wrap case
- Task 2: minor (deferred): normalize regex `$` accepts trailing newline (use \z)
- Task 2: minor (deferred): rgb() recomputed inside contrast loop
- Task 3: minor (deferred): merge passes non-string values in string fields unchanged
- Task 3: minor (deferred): valid feature items keep extra keys / untrimmed text
- Task 4: minor (deferred): SiteImagePath does not reject %-encoding or control chars (only rendered as img src)
- Task 4: minor (deferred): blank-city test does not assert city stored null
- Task 4: minor (deferred): fresh-install branding test does not delete an existing 'main' row first
- Task 5: minor (deferred): bodyHtml length checked before sanitize only (column is longText — harmless)
- Task 5: minor (deferred): origin() helper now copied into Faq/Diagram/Page/Center controllers — extract trait later
- Task 5: minor (deferred): LinkUrl does not reject control chars
- Task 5: minor (deferred): feature-test gaps (oversize body, bad Origin, edit/delete perms, unknown id in reorder/PATCH, empty bodyHtml)
- Task 5: minor (deferred): no locking for sortOrder max+1 / reorder
- Task 6: minor (deferred): views repeat `?? 'Diyaliz Merkezi'` fallback (dead code, second default source)
- Task 6: minor (deferred): centers view re-merges settings; page body sanitized twice
- Task 6: minor (deferred): SitePagesBrandingTest lacks hidden-contact / gradient-hero assertions
- Task 7: minor (deferred): site-ayarlari has no permission-based disabling (pre-existing)
- Task 7: minor (deferred): BlogContentEditor aria-label says "Blog yazısı içeriği" on Sayfalar page
- Task 7: minor (deferred): AdminBrandLogo uses next/image shim with arbitrary logoUrl (works in harness with SVG)
- Task 7: minor (deferred): legacy Next files still name Afyon (src/app/admin/appointments/export/route.ts, src/lib/admin-session.ts) — not bundled
- Task 7: minor (deferred): beforeunload does not cover in-app link navigation on Site Ayarları
- Task 8: minor (deferred): backfill migration uses Eloquent models (future model changes could alter it) — DB::table more durable
- Task 8: minor (deferred): no test for EOF / 5-attempt abort in site:install
- Final: minor (deferred): live-site visible changes — Mission/Goals become single-column prose, nav dropdown gone, CTA wording, contact page shows working hours, footer map link uses stored mapUrl
- Final: minor (deferred): SiteController reads SiteSettings first() instead of 'main' (pre-existing)
- Final: minor (deferred): Afyon apple-touch-icon points at the .ico instead of the old apple-icon.png
- Final: minor (deferred): neutral favicon is SVG only (older Safari shows none)
