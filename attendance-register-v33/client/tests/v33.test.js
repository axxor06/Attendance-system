import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendanceTone, firstNameOf, greetingFor, periodPhase, timeToMinutes } from '../src/utils/greeting.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(here, '..');
const repoDir = path.resolve(clientDir, '..');
const read = (relative) => fs.readFileSync(path.join(clientDir, relative), 'utf8');
const css = read('src/index.css');

function walk(dir, visit) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, visit); else visit(full);
  }
}

// ---- Security -----------------------------------------------------------------------------
test('no private key material or key/cert files exist anywhere in the source tree', () => {
  const offenders = [];
  walk(repoDir, (file) => {
    if (/\.(pem|key|p12|pfx|crt|cer|csr|jks|whl)$/i.test(file)) offenders.push(path.relative(repoDir, file));
    else if (fs.statSync(file).size < 2_000_000 && !/\.(png|webp|ico|woff2?)$/i.test(file)) {
      if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(fs.readFileSync(file, 'latin1')) && !file.endsWith('v33.test.js') && !file.endsWith('package-release.mjs')) offenders.push(path.relative(repoDir, file));
    }
  });
  assert.deepEqual(offenders, []);
});

test('Vite reads development HTTPS keys only when serving, from outside the project by default', () => {
  const config = read('vite.config.js');
  assert.match(config, /command === 'serve' \? resolveDevHttps\(\) : undefined/);
  assert.match(config, /os\.homedir\(\), '\.attendance-register', 'certs'/);
  assert.match(config, /VITE_DEV_HTTPS_KEY/);
  assert.match(config, /VITE_DEV_HTTPS=false|VITE_DEV_HTTPS \|\| ''\)\.toLowerCase\(\) === 'false'/);
  // The only in-project location is the documented, git-ignored legacy fallback.
  assert.doesNotMatch(config, /readFileSync\(\s*['"`]\.\/certs/);
  assert.doesNotMatch(config, /https:\s*\{\s*key:/);
});

test('git, docker and release packaging all exclude key material', () => {
  for (const file of ['.gitignore', 'client/.gitignore', 'client/.dockerignore', 'server/.dockerignore']) {
    const text = fs.readFileSync(path.join(repoDir, file), 'utf8');
    for (const pattern of ['*.pem', '*.key', 'certs/', '.env']) assert.ok(text.includes(pattern), `${file} should ignore ${pattern}`);
  }
  const packager = fs.readFileSync(path.join(repoDir, 'tools/package-release.mjs'), 'utf8');
  assert.match(packager, /BEGIN \[A-Z \]\*PRIVATE KEY/);
  assert.match(packager, /PACKAGING FAILED/);
  assert.ok(fs.existsSync(path.join(repoDir, 'tools/dev-certs.mjs')));
});

// ---- Branding -----------------------------------------------------------------------------
test('official logo assets exist, keep the artwork aspect ratio and replace the old favicon', () => {
  const pngSize = (file) => { const b = fs.readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const ratios = [96, 192, 384].map((h) => { const [w, ht] = pngSize(path.join(clientDir, `public/brand/logo-${h}.png`)); assert.equal(ht, h); assert.ok(fs.existsSync(path.join(clientDir, `public/brand/logo-${h}.webp`))); return w / ht; });
  for (const ratio of ratios) assert.ok(Math.abs(ratio - ratios[0]) < 0.01, 'all sizes share one aspect ratio');
  assert.ok(Math.abs(ratios[0] - 0.9677) < 0.015, 'aspect matches the supplied artwork (0.9677)');
  assert.ok(!fs.existsSync(path.join(clientDir, 'public/favicon.png')));
  for (const file of ['favicon.ico', 'favicon-32.png', 'icon-192.png', 'apple-touch-icon.png']) assert.ok(fs.existsSync(path.join(clientDir, 'public', file)), file);
  for (const file of fs.readdirSync(path.join(clientDir, 'public/brand'))) assert.ok(fs.statSync(path.join(clientDir, 'public/brand', file)).size < 200_000, `${file} stays optimised`);
});

test('logo is integrated in loading screen, sidebar, mobile header, login and the HTML splash', () => {
  const logo = read('src/components/brand/Logo.jsx');
  assert.match(logo, /\/brand\/logo-\$\{asset\}\.webp/);
  assert.match(logo, /maxWidth: 'none'/, 'percentage max-width must not collapse the image');
  assert.match(read('src/components/common/LoadingScreen.jsx'), /<Logo size="xl"/);
  assert.match(read('src/components/layout/DesktopNav.jsx'), /<Logo size="sm" plate="always"/);
  assert.match(read('src/components/layout/Topbar.jsx'), /<Logo size="xs"/);
  assert.match(read('src/components/layout/MobileNav.jsx'), /<Logo size="sm" plate="always"/);
  assert.match(read('src/components/layout/AuthLayout.jsx'), /<Logo size="lg" plate="always"/);
  const html = read('index.html');
  assert.match(html, /class="boot"/);
  assert.match(html, /logo-384\.webp/);
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic/);
  assert.doesNotMatch(css, /fonts\.googleapis|fonts\.gstatic/);
});

test('developer attribution is discreet, static, accessible and uses the supplied address', () => {
  const credit = read('src/components/common/DeveloperCredit.jsx');
  assert.match(credit, /arjunkrishnanps6@gmail\.com/);
  assert.match(credit, /mailto:\$\{SUPPORT_EMAIL\}/);
  assert.match(credit, /Developed &amp; maintained by Arjun Krishnan/);
  assert.match(credit, /Need help\? Contact Developer Support/);
  const code = credit.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(code, /\b(fixed|absolute|sticky)\b/, 'attribution must never float over content');
  assert.match(read('src/components/layout/DashboardLayout.jsx'), /DeveloperCredit variant="footer"/);
  assert.match(read('src/components/layout/DesktopNav.jsx'), /DeveloperCredit variant="sidebar"/);
  assert.match(read('src/components/layout/AuthLayout.jsx'), /DeveloperCredit variant="inline"/);
});

// ---- Themes -------------------------------------------------------------------------------
function tokens(block) {
  return Object.fromEntries([...block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6});/g)].map((m) => [m[1], m[2]]));
}
const lightTokens = tokens(css.slice(css.indexOf('@theme {'), css.indexOf(':root {')));
const darkTokens = tokens(css.slice(css.indexOf(':root[data-theme="dark"] {'), css.indexOf('/* Filled coloured surfaces')));

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test('light and dark themes define exactly the same colour tokens', () => {
  assert.ok(Object.keys(lightTokens).length >= 24);
  assert.deepEqual(Object.keys(darkTokens).sort(), Object.keys(lightTokens).sort());
  assert.notEqual(darkTokens.canvas, lightTokens.canvas);
  // Dark is a designed palette, not an inversion: its page background is dark and its ink is light.
  assert.ok(luminance(darkTokens.canvas) < 0.02 && luminance(darkTokens.ink) > 0.6);
  assert.ok(luminance(lightTokens.canvas) > 0.7 && luminance(lightTokens.ink) < 0.05);
});

test('text/background pairs meet WCAG AA (4.5:1) in both themes', () => {
  const pairs = [['ink', 'surface'], ['ink', 'paper'], ['ink-light', 'surface'], ['slate', 'surface'], ['slate', 'paper'], ['slate', 'paper-dim'], ['accent', 'surface'], ['accent', 'accent-light'], ['amber', 'surface'], ['amber', 'amber-light'], ['sage', 'sage-light'], ['clay', 'clay-light'], ['indigo', 'indigo-light'], ['violet', 'violet-light'], ['clay', 'surface'], ['sage', 'surface']];
  for (const [theme, set] of [['light', lightTokens], ['dark', darkTokens]]) {
    for (const [fg, bg] of pairs) assert.ok(contrast(set[fg], set[bg]) >= 4.5, `${theme}: ${fg} on ${bg} = ${contrast(set[fg], set[bg]).toFixed(2)}`);
  }
  const onSolid = css.match(/--color-on-solid:\s*(#[0-9a-fA-F]{6})/g).map((m) => m.slice(-7));
  const [lightOn, darkOn] = onSolid;
  for (const tone of ['accent', 'amber', 'sage', 'clay', 'indigo']) {
    assert.ok(contrast(lightOn, lightTokens[tone]) >= 4.5, `light solid ${tone}`);
    assert.ok(contrast(darkOn, darkTokens[tone]) >= 4.5, `dark solid ${tone}`);
  }
});

test('theme system: data-theme on the root, no flash, quick toggle, no !important dark patches', () => {
  assert.match(css, /@custom-variant dark/);
  assert.match(read('index.html'), /dataset\.theme = dark \? 'dark' : 'light'/);
  assert.match(read('src/context/ThemeContext.jsx'), /toggleTheme/);
  assert.match(read('src/components/layout/Topbar.jsx'), /<ThemeToggle/);
  assert.doesNotMatch(css.slice(css.indexOf(':root[data-theme="dark"] {')), /\.bg-white\s*\{[^}]*!important/);
});

// ---- Motion, toasts, layout -----------------------------------------------------------------
test('motion respects reduced-motion preferences everywhere', () => {
  assert.match(read('src/App.jsx'), /<MotionConfig reducedMotion="user">/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(read('src/components/dashboard/RingGauge.jsx'), /useReducedMotion/);
  assert.match(read('src/components/charts/chartTheme.js'), /TOOLTIP_STYLE/);
  for (const chart of ['AttendanceTrendChart', 'MonthlyAttendanceChart', 'SubjectAttendanceChart']) assert.match(read(`src/components/charts/${chart}.jsx`), /useReducedMotion/);
});

test('toasts: four variants, de-duplication, capped stack, mobile placement, accessible roles', () => {
  const toaster = read('src/components/common/AppToaster.jsx');
  for (const variant of ['success', 'error', 'warning', 'info']) assert.match(toaster, new RegExp(`${variant}:`));
  assert.match(toaster, /MAX_VISIBLE = 3/);
  assert.match(toaster, /toast\.dismiss\(t\.id\)/);
  assert.match(toaster, /top-center/);
  assert.match(toaster, /safe-area-inset-top/);
  assert.match(toaster, /role=\{variant === 'error' \? 'alert' : 'status'\}/);
  assert.match(toaster, /aria-label="Dismiss notification"/);
  const notify = read('src/utils/notify.js');
  assert.match(notify, /warning:/);
  assert.match(notify, /info:/);
  assert.match(read('src/App.jsx'), /<AppToaster \/>/);
});

test('charts survive Recharts 3 zero-width wrapper (no percentage max-width on wrapper or svg)', () => {
  assert.match(css, /\.chart-frame \.recharts-wrapper,\s*\n\.chart-frame \.recharts-surface \{\s*\n\s*min-width: 0;\s*\n\s*max-width: none;/);
});

test('search results are mounted once per breakpoint (no duplicate popovers on mobile)', () => {
  const topbar = read('src/components/layout/Topbar.jsx');
  assert.match(topbar, /isOpen=\{searchOpen && !mobileSearchOpen && query\.trim\(\)\.length >= 2\}/);
  assert.match(topbar, /isOpen=\{searchOpen && mobileSearchOpen && query\.trim\(\)\.length >= 2\}/);
});

test('sidebar collapse behaviour and its storage key are preserved', () => {
  const nav = read('src/components/layout/DesktopNav.jsx');
  assert.match(nav, /attendance-register\.sidebar-collapsed/);
  assert.match(nav, /export function useSidebarState/);
  assert.match(nav, /aria-expanded=\{!collapsed\}/);
  assert.match(nav, /aria-label=\{collapsed \? 'Expand navigation' : 'Collapse navigation'\}/);
  assert.match(nav, /transition-\[width\]/);
  // The toggle hangs over the content edge; the rail must out-stack the topbar (z-20) or half the button is unclickable.
  assert.match(nav, /relative z-30 hidden h-full/);
});

test('dashboards use only API data: no hard-coded figures in the three role pages', () => {
  for (const file of ['src/pages/hod/HodDashboardPage.jsx', 'src/pages/faculty/FacultyDashboardPage.jsx', 'src/pages/student/StudentDashboardPage.jsx']) {
    const source = read(file);
    assert.match(source, /dashboardApi\./);
    assert.doesNotMatch(source, /Math\.random|faker|lorem|mockData|sampleData/i);
  }
  assert.match(read('src/pages/hod/HodDashboardPage.jsx'), /departments = \[\]/);
});

// ---- Pure helpers ---------------------------------------------------------------------------
test('greeting, tone and period helpers', () => {
  assert.equal(greetingFor(new Date('2026-01-01T09:00:00')), 'Good morning');
  assert.equal(greetingFor(new Date('2026-01-01T14:00:00')), 'Good afternoon');
  assert.equal(greetingFor(new Date('2026-01-01T20:00:00')), 'Good evening');
  assert.equal(greetingFor(new Date('2026-01-01T02:00:00')), 'Good evening');
  assert.equal(firstNameOf('Arjun Krishnan'), 'Arjun');
  assert.equal(firstNameOf('', 'there'), 'there');
  assert.deepEqual([60, 75, 80, 85, 99].map(attendanceTone), ['clay', 'amber', 'amber', 'sage', 'sage']);
  assert.equal(attendanceTone(undefined), 'slate');
  assert.equal(timeToMinutes('09:30'), 570);
  assert.equal(timeToMinutes('x'), null);
  const at = (h, m) => new Date(2026, 0, 1, h, m);
  assert.equal(periodPhase('09:00', '09:50', at(8, 0)), 'upcoming');
  assert.equal(periodPhase('09:00', '09:50', at(9, 20)), 'now');
  assert.equal(periodPhase('09:00', '09:50', at(10, 0)), 'done');
  assert.equal(periodPhase(null, null, at(10, 0)), 'upcoming');
});
