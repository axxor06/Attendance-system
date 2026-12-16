#!/usr/bin/env node
/**
 * Builds a distributable ZIP of the repository WITHOUT secrets, then re-opens the finished
 * archive and fails if any key material or credential file slipped in.
 *
 *   node tools/package-release.mjs [outputZip]
 *
 * Excludes: node_modules, dist, .git, any .pem/.key/.p12/.pfx/.crt/.cer, certs/ directories,
 * .env files (except .env.example), stray *.whl and logs. Requires the `zip` and `unzip` CLIs.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(here, '..');
const repoDir = path.resolve(projectDir, '..');
const wrapper = path.basename(repoDir);
const output = path.resolve(process.argv[2] || path.join(repoDir, '..', `${path.basename(projectDir)}.zip`));

const EXCLUDES = [
  '*/node_modules/*', '*/dist/*', '*/.git/*', '*/build/*', '*/coverage/*',
  '*.pem', '*.key', '*.p12', '*.pfx', '*.crt', '*.cer', '*.csr', '*.jks',
  '*/certs/*', '*/.env', '*/.env.*', '*.whl', '*.log', '*/.DS_Store',
];
const KEEP_ENV_EXAMPLE = /\.env\.example$/;

fs.rmSync(output, { force: true });
execFileSync('zip', ['-qr', output, wrapper, ...EXCLUDES.flatMap((pattern) => ['-x', pattern])], { cwd: path.dirname(repoDir), stdio: 'inherit' });
// `zip -x '*/.env.*'` also drops .env.example; add the examples back explicitly.
const examples = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (KEEP_ENV_EXAMPLE.test(entry.name)) examples.push(path.relative(path.dirname(repoDir), full));
  }
})(repoDir);
if (examples.length) execFileSync('zip', ['-q', output, ...examples], { cwd: path.dirname(repoDir), stdio: 'inherit' });

// ---- Verify the artefact itself, not our intentions -------------------------------------
const listing = execFileSync('unzip', ['-Z1', output], { encoding: 'utf8' }).split('\n').filter(Boolean);
const badNames = listing.filter((name) => /\.(pem|key|p12|pfx|crt|cer|csr|jks|whl)$/i.test(name) || /(^|\/)certs\//.test(name) || (/(^|\/)\.env(\.|$)/.test(name) && !KEEP_ENV_EXAMPLE.test(name)));
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'package-verify-'));
execFileSync('unzip', ['-q', output, '-d', scratch]);
const badContent = [];
(function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { scan(full); continue; }
    if (fs.statSync(full).size > 5_000_000) continue;
    const text = fs.readFileSync(full, 'latin1');
    if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) badContent.push(path.relative(scratch, full));
  }
})(scratch);
fs.rmSync(scratch, { recursive: true, force: true });

if (badNames.length || badContent.length) {
  fs.rmSync(output, { force: true });
  console.error('PACKAGING FAILED. Sensitive material would have shipped:');
  for (const name of [...badNames, ...badContent]) console.error('  -', name);
  process.exit(1);
}
console.log(`OK: ${output} (${listing.length} entries) contains no private keys, certificates, or .env files.`);
