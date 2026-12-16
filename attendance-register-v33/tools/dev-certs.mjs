#!/usr/bin/env node
/**
 * Development HTTPS certificates, kept OUTSIDE the source tree.
 *
 *   npm run dev:certs               create a fresh localhost + LAN certificate with mkcert
 *   npm run dev:certs -- --migrate  move an existing client/certs key pair out of the project
 *
 * Output directory: $VITE_DEV_CERT_DIR or ~/.attendance-register/certs (mode 700, key mode 600).
 * Requires mkcert (https://github.com/FiloSottile/mkcert) for creation; --migrate needs nothing.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectCerts = path.resolve(here, '..', 'client', 'certs');
const outDir = process.env.VITE_DEV_CERT_DIR || path.join(os.homedir(), '.attendance-register', 'certs');
const keyFile = path.join(outDir, 'attendance-key.pem');
const certFile = path.join(outDir, 'attendance-cert.pem');

function ensureOutDir() {
  fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
  try { fs.chmodSync(outDir, 0o700); } catch { /* not supported on this platform */ }
}

function lanAddresses() {
  return Object.values(os.networkInterfaces()).flat().filter((nic) => nic && nic.family === 'IPv4' && !nic.internal).map((nic) => nic.address);
}

if (process.argv.includes('--migrate')) {
  const oldKey = path.join(projectCerts, 'attendance-key.pem');
  const oldCert = path.join(projectCerts, 'attendance-cert.pem');
  if (!fs.existsSync(oldKey) || !fs.existsSync(oldCert)) {
    console.log('Nothing to migrate: no key pair found in client/certs.');
    process.exit(0);
  }
  ensureOutDir();
  fs.copyFileSync(oldKey, keyFile);
  fs.copyFileSync(oldCert, certFile);
  try { fs.chmodSync(keyFile, 0o600); } catch { /* not supported on this platform */ }
  fs.rmSync(oldKey);
  fs.rmSync(oldCert);
  console.log(`Moved the key pair to ${outDir} and removed it from the project.`);
  console.log('That private key was previously distributed with the source. Replace it: run `npm run dev:certs`.');
  process.exit(0);
}

try {
  execFileSync('mkcert', ['-version'], { stdio: 'ignore' });
} catch {
  console.error('mkcert was not found. Install it first (https://github.com/FiloSottile/mkcert), run `mkcert -install` once, then rerun this command.');
  process.exit(1);
}
ensureOutDir();
const hosts = ['localhost', '127.0.0.1', '::1', ...lanAddresses()];
execFileSync('mkcert', ['-key-file', keyFile, '-cert-file', certFile, ...hosts], { stdio: 'inherit' });
try { fs.chmodSync(keyFile, 0o600); } catch { /* not supported on this platform */ }
console.log(`\nCreated ${certFile}\nValid for: ${hosts.join(', ')}\nPhones must trust the mkcert root CA (see mkcert docs) to open the LAN address without warnings.`);
