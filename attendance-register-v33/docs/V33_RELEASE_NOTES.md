# Attendance Register V33: release notes

Source of truth: the supplied `Attendance-system-main` ZIP (project folder `attendance-register-v32`). Logo: the supplied `Logo.png`.

## 1. Security findings and remediation

### Private key in the source distribution (critical, remediated in the package)

| Question | Finding |
| --- | --- |
| What was exposed? | `client/certs/attendance-key.pem` and `client/certs/attendance-cert.pem`. The key matched the certificate. |
| What is it? | An **mkcert development certificate** issued by the developer's own local development CA, valid for `localhost`, loopback addresses and one private LAN address. Its purpose is local HTTPS so phones on the LAN can use the camera for QR attendance. |
| Where was it used? | Only `client/vite.config.js` (`server.https`, read with `fs.readFileSync` at config load). No script, Dockerfile, nginx or CI referenced it. |
| Did it reach the production build? | **No.** The baseline `dist/` contained no key or certificate material (`public/` held none). The exposure was the *source ZIP / repository*, plus the Docker build context (`COPY . .` into the builder stage; the final nginx stage copies only `dist/`). |
| Latent defect | The config read the key **unconditionally**, so `vite build`, `vite preview`, CI and Docker builds crashed if the key was absent. Deleting the files naively would have broken the build. |
| CA root key | `rootCA-key.pem` was **not** in the ZIP. |
| Other secrets | No other private keys, `.env` files or hard-coded credentials found. `server/.env.example` and compose files contain placeholders only. The two Python wheels were not secrets (see deletions). |

**Fix.** `vite.config.js` now enables HTTPS only for `vite`/`vite preview` (never `vite build`) and looks for the pair **outside** the project: `VITE_DEV_HTTPS_KEY`+`VITE_DEV_HTTPS_CERT`, then `$VITE_DEV_CERT_DIR`, then `~/.attendance-register/certs`, then the legacy `client/certs` (git-ignored, docker-ignored, excluded from release ZIPs, warns on use). With nothing found it serves HTTP and prints how to enable HTTPS; `VITE_DEV_HTTPS=false` forces HTTP. `npm run dev:certs` creates a fresh certificate with mkcert (including your current LAN addresses); `npm run dev:certs -- --migrate` moves an existing pair out of the tree. Ignore rules were added at repo, client and server level (`*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.crt`, `*.cer`, `certs/`, `.env*`, `*.whl`). `tools/package-release.mjs` builds the ZIP and then **re-opens the finished archive** and aborts if any key, certificate, `.env` or `BEGIN ... PRIVATE KEY` block is inside (negative-tested with a planted key).

**Verified (executed).** Build succeeds with no certificate present; dev server falls back to HTTP; legacy fallback works and warns; `--migrate` moves the pair out (key mode 600 in the destination); HTTPS served `200` from the external directory; `dist/` and the final ZIP contain no key material.

### Actions for you

1. **Treat the old key as compromised and replace it.** Run `npm run dev:certs` in `client/`, then delete every copy of the old key (including your own `client/certs` and any earlier ZIPs or forks). mkcert has no revocation; because the key is a *leaf* key for `localhost`/LAN names trusted only where your mkcert root CA is installed, replacing the leaf is sufficient unless the root CA key was ever shared (then run `mkcert -uninstall`, delete the CA, and re-install).
2. **Git history could not be inspected**: the ZIP has no `.git` directory. Run these locally and send me the result before any rewrite: `git log --all --full-history -- "*attendance-key.pem"` and `git grep -I -l "PRIVATE KEY" $(git rev-list --all)`. If the key is in history and the repository is public or shared, make it private now. Purging history (for example `git filter-repo --path attendance-register-v32/client/certs --invert-paths`) is destructive for every clone, so I have **not** done it and will not without your explicit approval.
3. Production secrets (`JWT_*`, database, SMTP, ImageKit) must come from the environment, as `server/.env.example` already documents.

## 2. Version migration V32 to V33

| Item | Change |
| --- | --- |
| Project folder | `attendance-register-v32/` to `attendance-register-v33/` (the only path containing "v32") |
| Package versions | `client/package.json`, `server/package.json` and both lockfiles: `30.5.0` to `33.0.0` |
| Docs | `CHANGELOG.md` (new v33 entry), root `README.md` (design, test counts, dev HTTPS and secrets), this file |
| Deliberately unchanged | `docs/openapi.yaml` `info.version: 1.0.0` is the **API contract** version, not the release; `docs/WORKFLOWS_V31_2.md`, `verification/*` and older changelog entries are history |

Final recursive search for `v32`/`V32`/`v-32`/`v_32`/`version 32`/`32.0.x` (names and contents, excluding `node_modules`, `dist`, lockfile hashes): **one** hit, `CHANGELOG.md` ("Migrated from the V32 source package"), which is intentional history. The ZIP and folder are named V33.

## 3. Deleted files and why each was safe

| File | Justification |
| --- | --- |
| `client/certs/attendance-cert.pem` | Certificate paired with the key above; it is useless without it and is regenerated by `npm run dev:certs`. |
| `client/certs/attendance-key.pem` | Private key. Must not ship in a source distribution. Replaced by the out-of-tree dev-certificate workflow (see Security). |
| `client/dnspython-2.9.1-py3-none-any.whl` | Stray Python wheel inside the frontend folder. Zero references (no script, Dockerfile, doc or CI). Left over from a `pip download` run during an earlier working session on this project (my session, not yours). |
| `client/public/favicon.png` | Old 1.2 MB favicon with the previous artwork; replaced by favicons generated from the supplied official logo. Only `index.html` referenced it (updated). |
| `client/public/icons.svg` | Unreferenced Vite-template sprite: no `<use>`/`href`/import anywhere in client, server, tests, nginx, Docker or docs. |
| `client/pymongo-4.19.0-cp312-cp312-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl` |   Same as the `dnspython` wheel: a stray Python wheel inside the frontend folder from an earlier `pip download` run in my previous session; zero references anywhere. |
| `client/src/components/dashboard/QuickActionGrid.jsx` | No importers after the three dashboards were rebuilt. |
| `client/src/components/dashboard/RegistrationRequestsCard.jsx` | Superseded by the redesigned HOD dashboard (hero action + "Needs your attention" ledger). No importers. |
| `client/src/components/dashboard/StatCard.jsx` | No importers after the three dashboards were rebuilt. |

Each was checked by repository-wide search (static, dynamic and lazy imports, HTML, scripts, config, tests, Docker, nginx, docs) and had **no references**.

### Removed dependencies
None. Added (for self-hosted fonts, replacing two render-blocking Google Fonts requests): `@fontsource-variable/source-serif-4`, `@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-mono`.

### Left untouched but worth a manual look
- `client/src/pages/hod/SubjectsPage.jsx` has no importers (the routed pages are different), but it is a pre-existing business page, so I did not delete it.
- `@types/react`, `@types/react-dom` (dev) are not imported anywhere; they provide editor IntelliSense in a JavaScript project, so they were kept.

## 4. Modified and renamed functions

- `vite.config.js`: new `resolveDevHttps()`; `defineConfig` now receives `{ command }`; `cssMinify` `false` to `true` (pixel-compared on four screens); fonts no longer loaded from Google.
- `DesktopNav.jsx`: rewritten; `useSidebarState()` and its storage key `attendance-register.sidebar-collapsed` are **unchanged**; the rail now stacks above the top bar (the toggle was otherwise half-unclickable).
- `Topbar.jsx`: mobile brand and 44 px targets, `ThemeToggle`, `notify.warning` on local-only sign-out, search popovers gated per breakpoint (pre-existing duplicate popover fixed).
- `PortalPopover.jsx`: stays mounted ~110 ms for an exit animation; adds `popover-surface`.
- `ThemeContext.jsx`: new `toggleTheme()`, a 260 ms cross-fade skipped for reduced motion.
- `App.jsx`: local `LoadingScreen` replaced by the shared one; `<Toaster>` replaced by `<AppToaster/>`; `MotionConfig reducedMotion="user"`.
- `dashboardController.getHodDashboard`: adds `departments` via new `buildDepartmentOverview()` (read-only aggregates, cached with the existing `memoize`).
- `greeting.js` (new): `greetingFor` (found and fixed a 2 a.m. "afternoon" bug via test), `periodPhase`, `attendanceTone`.

## 5. UI/UX improvements
Distinct editorial layouts per role (hero band, folio figures, hairline ledgers, agenda timeline, department table, subject progress bars with a 75 % marker); real data only. Two designed themes plus a one-tap toggle; official logo in loading screen (HTML splash and React), sidebar and collapsed rail, mobile drawer/header, login and favicons; compact toasts (success, error, warning, info) with progress, de-duplication, a three-toast cap and mobile top placement; discreet developer credit (sidebar, login, page footer) with `mailto:arjunkrishnanps6@gmail.com`; 44 px mobile targets, skip link, reduced-motion support.

## 6. Verification actually executed

| Check | Result |
| --- | --- |
| Baseline (before changes) | client build OK; lint 0 warnings; client tests **40/43** (3 failing); server unit 96/96 |
| Client tests (final) | **59/59** (43 existing, 3 baseline failures fixed by correcting wrong assertions, 16 new) |
| Server tests (final) | **145 pass, 0 fail, 7 skipped** (96 unit + 49 real-MongoDB integration; skipped = opt-in scale suite) |
| Lint | `oxlint`: 0 warnings, 0 errors |
| Production build | passes; repeated clean builds |
| Browser sweep | every navigation route for HOD, Faculty, Student; light and dark; desktop 1366, tablet 820, phone 390; **no horizontal overflow, no runtime errors, no blank pages** |
| Behaviours | login for all three roles; sidebar collapse/expand/persist/reload; skip link; reduced-motion loader; toasts (all 4 variants, de-dup, cap); notification panel + Escape; mobile search; modals; drawer + Escape |
| Network | 3-4 API calls per dashboard load, no duplicates |

## 7. Not tested / known issues / manual steps
- **Docker image build** and the nginx edge config were not executed (no Docker in the test environment). The Dockerfile no longer depends on any key.
- Redis rate limiting, SMTP delivery, production TLS/cookies, and QR **camera on a physical phone** were not tested.
- Intermittent tooling flake: `vite build` occasionally failed with an opaque Rolldown "Build failed with 1 error" right after file edits and passed on immediate retry (not reproducible in 20+ controlled runs, no source cause found).
- The pre-existing `/auth/refresh` limiter allows only a few session restores per window, so many rapid hard reloads can return 429 (test servers lifted it). Not changed.
- Fonts: Latin and Latin-Extended only; other scripts fall back to system fonts.
- The seed script `server/src/utils/seed_government_polytechnic.js` references an undefined `department` variable (pre-existing, untouched).
- Visual QA used Chromium only (no Safari/Firefox).

## 8. File inventory (vs the V32 ZIP)

### Renamed
- `attendance-register-v32/` to `attendance-register-v33/`

### Added (30)
- `.gitignore`
- `client/public/apple-touch-icon.png`
- `client/public/brand/logo-192.png`
- `client/public/brand/logo-192.webp`
- `client/public/brand/logo-384.png`
- `client/public/brand/logo-384.webp`
- `client/public/brand/logo-96.png`
- `client/public/brand/logo-96.webp`
- `client/public/favicon-32.png`
- `client/public/favicon.ico`
- `client/public/icon-192.png`
- `client/src/components/brand/Logo.jsx`
- `client/src/components/charts/chartTheme.js`
- `client/src/components/common/AppToaster.jsx`
- `client/src/components/common/DeveloperCredit.jsx`
- `client/src/components/common/LoadingScreen.jsx`
- `client/src/components/common/ThemeToggle.jsx`
- `client/src/components/dashboard/Agenda.jsx`
- `client/src/components/dashboard/DashHero.jsx`
- `client/src/components/dashboard/DashStates.jsx`
- `client/src/components/dashboard/RingGauge.jsx`
- `client/src/components/dashboard/Section.jsx`
- `client/src/hooks/useMediaQuery.js`
- `client/src/utils/greeting.js`
- `client/src/utils/notify.js`
- `client/tests/v33.test.js`
- `docs/V33_RELEASE_NOTES.md`
- `tests/server/integration/dashboard.test.js`
- `tools/dev-certs.mjs`
- `tools/package-release.mjs`

### Modified (29)
- `CHANGELOG.md`
- `client/.dockerignore`
- `client/.gitignore`
- `client/index.html`
- `client/package-lock.json`
- `client/package.json`
- `client/src/App.jsx`
- `client/src/components/charts/AttendanceTrendChart.jsx`
- `client/src/components/charts/MonthlyAttendanceChart.jsx`
- `client/src/components/charts/SubjectAttendanceChart.jsx`
- `client/src/components/common/EmptyState.jsx`
- `client/src/components/common/PortalPopover.jsx`
- `client/src/components/layout/AuthLayout.jsx`
- `client/src/components/layout/DashboardLayout.jsx`
- `client/src/components/layout/DesktopNav.jsx`
- `client/src/components/layout/MobileNav.jsx`
- `client/src/components/layout/SidebarProfile.jsx`
- `client/src/components/layout/Topbar.jsx`
- `client/src/context/ThemeContext.jsx`
- `client/src/index.css`
- `client/src/pages/faculty/FacultyDashboardPage.jsx`
- `client/src/pages/hod/HodDashboardPage.jsx`
- `client/src/pages/student/StudentDashboardPage.jsx`
- `client/tests/uiContracts.test.js`
- `client/vite.config.js`
- `server/.dockerignore`
- `server/package-lock.json`
- `server/package.json`
- `server/src/controllers/dashboardController.js`

(Also modified outside the project folder: `Attendance-system-main/README.md`. Added: `Attendance-system-main/.gitignore`.)
