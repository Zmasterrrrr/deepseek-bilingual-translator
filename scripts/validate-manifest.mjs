import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const exists = (rel) => fs.existsSync(path.join(root, rel));

const manifest = readJson('manifest.json');
const pkg = readJson('package.json');

assert.equal(manifest.manifest_version, 3, 'manifest_version must be 3');
assert.match(manifest.version, /^\d+\.\d+\.\d+$/, 'manifest version must be semver');
assert.equal(manifest.version, pkg.version, 'manifest.json and package.json versions must match');
assert.equal(pkg.license, 'MIT', 'package.json must declare the MIT license');
assert.equal(manifest.default_locale, undefined, 'do not add locale switching without _locales');
assert.ok(manifest.name && manifest.description, 'name and description are required');

const requiredPermissions = ['storage', 'contextMenus', 'scripting'];
for (const permission of requiredPermissions) assert.ok(manifest.permissions.includes(permission), 'missing permission: ' + permission);
assert.ok(manifest.host_permissions.includes('<all_urls>'), 'host_permissions must include <all_urls> for content scripts and configured API');
assert.ok(!manifest.permissions.includes('tabs'), 'tabs permission is not needed');

assert.ok(Array.isArray(manifest.content_scripts) && manifest.content_scripts.length === 1, 'expected one content_scripts entry');
const cs = manifest.content_scripts[0];
assert.ok(cs.matches.includes('http://*/*') && cs.matches.includes('https://*/*'), 'content scripts must cover http(s) pages');
assert.equal(cs.all_frames, true, 'content scripts must support iframes (all_frames)');
assert.equal(cs.match_about_blank, true, 'content scripts must support about:blank email iframes');
for (const rel of [...cs.js, ...(cs.css || [])]) assert.ok(exists(rel), 'missing content script resource: ' + rel);

for (const rel of Object.values(manifest.icons || {})) assert.ok(exists(rel), 'missing icon: ' + rel);
for (const rel of Object.values(manifest.action?.default_icon || {})) assert.ok(exists(rel), 'missing action icon: ' + rel);
assert.ok(exists(manifest.background.service_worker), 'missing service worker: ' + manifest.background.service_worker);
assert.ok(exists(manifest.action.default_popup), 'missing popup html');
assert.ok(exists(manifest.options_ui.page), 'missing options page');
assert.ok(manifest.commands['_execute_action'] && manifest.commands['toggle-bilingual'] && manifest.commands['translate-selection'], 'expected action and shortcut commands');

assert.ok(fs.readFileSync(path.join(root, 'LICENSE'), 'utf8').startsWith('MIT License'), 'LICENSE must be MIT');
assert.ok(exists('README.md') && exists('CHANGELOG.md'), 'README and CHANGELOG are required');
assert.ok(exists('PRIVACY.md') && exists('SECURITY.md') && exists('CONTRIBUTING.md'), 'community docs are required');
assert.ok(exists('docs/ARCHITECTURE.md') && exists('docs/TEST_REPORT.md'), 'architecture and test report are required');

const zipName = `deepseek-bilingual-translator-v${manifest.version}.zip`;
const zipPath = path.join(root, 'dist', zipName);
assert.ok(fs.existsSync(zipPath), 'missing release archive: dist/' + zipName + ' (run python scripts/build_release.py)');
const digest = crypto.createHash('sha256').update(fs.readFileSync(zipPath)).digest('hex');
const sums = fs.readFileSync(path.join(root, 'dist', 'SHA256SUMS.txt'), 'utf8');
assert.ok(sums.includes(digest + '  ' + zipName), 'dist/SHA256SUMS.txt does not match the current zip');
assert.ok(exists('docs/screenshots/mail-like-bilingual.png'), 'missing mail iframe regression screenshot');

console.log(`Manifest/package validation passed: ${manifest.name} v${manifest.version} (MIT)`);
console.log(`Release archive: dist/${zipName} · sha256 ${digest.slice(0, 12)}…`);
