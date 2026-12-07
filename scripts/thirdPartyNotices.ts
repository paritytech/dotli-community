// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Regenerates THIRD_PARTY_NOTICES.md from the installed dependency tree. Run after dependency changes.
// INTRO speaks for the license families listed, so a license missing from SECTIONS fails the run. Review what it asks
// of the project, then add it.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';

type LockEntry = {
  name?: string;
  license?: unknown;
  link?: boolean;
};

type Lockfile = {
  packages: Record<string, LockEntry>;
};

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = join(REPO_ROOT, 'THIRD_PARTY_NOTICES.md');

/** The notice's sections, in order: permissive first, then the rest. */
const SECTIONS = [
  'MIT',
  'Apache-2.0',
  'Apache-2.0 OR MIT',
  'Apache-2.0 AND MIT',
  'Unlicense OR Apache-2.0',
  'MIT AND BSD-3-Clause',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'BlueOak-1.0.0',
  'Python-2.0',
  'MIT OR CC0-1.0',
  'CC0-1.0',
  'CC-BY-3.0',
  'CC-BY-4.0',
  'OFL-1.1',
  'GPL-3.0-or-later WITH Classpath-exception-2.0',
  'AGPL-3.0-only',
  'Limited W3 License',
  'LGPL-3.0-or-later',
  'MPL-2.0',
  'FSL-1.1-MIT',
  'FSL-1.1-Apache-2.0',
] as const;

/** Spellings of a section's expression that packages declare. */
const ALIASES: Record<string, string> = {
  '(MIT OR CC0-1.0)': 'MIT OR CC0-1.0',
  'MIT OR Apache-2.0': 'Apache-2.0 OR MIT',
  '(Apache-2.0 OR MIT)': 'Apache-2.0 OR MIT',
  'MIT AND Apache-2.0': 'Apache-2.0 AND MIT',
  '(Unlicense OR Apache-2.0)': 'Unlicense OR Apache-2.0',
  '(MIT AND BSD-3-Clause)': 'MIT AND BSD-3-Clause',
  'AGPL v3': 'AGPL-3.0-only',
};

const INTRO = `# Third-Party Notices

dot.li (dotli) is licensed under the GNU Affero General Public License v3.0 (\`AGPL-3.0-only\`). This product depends on
and, where applicable, bundles the third-party open-source packages listed below, each of which remains under its own
license. Packages are grouped by SPDX license identifier and listed alphabetically. Copyright and permission notices for
each package are retained in its distribution under \`node_modules\`.

GPL-family components (GPL-3.0 with the Classpath linking exception) are compatible with this project's AGPL-3.0
outbound license. The shipped \`@parity/polkavm-browser-runtime\` artifacts remain under MPL-2.0. Their full license,
dependency notices, per-file hashes and source provenance are served beside the runtime. Build-time-only tooling
under weak-copyleft or source-available terms is not redistributed as part of the application.

The vendored \`@parity/truapi\` client is MIT-licensed. The matched \`@parity/truapi-host\` distribution is
\`MIT AND AGPL-3.0-only\`: its signing runtime includes Chat, HOP, and Coinage. Their license texts and notices
are retained in the distributions. Exact package, source, and Wasm provenance is recorded in
\`vendor/truapi-host.lock.json\`.

The \`AGPL-3.0-only\` and \`Limited W3 License\` packages are build-time tooling for the Storybook contrast check. apca-w3
is used unmodified under the AGPL terms its license grants outside the W3 agreement.

The application ships a copy of the Public Suffix List (https://publicsuffix.org/list/), under the Mozilla Public
License 2.0 (\`MPL-2.0\`), unmodified and with its license header.

The application bundles font files under the SIL Open Font License 1.1 (\`OFL-1.1\`), which permits bundling fonts with
software under any license. They are served unmodified and are not sold on their own.`;

function getSection(license: unknown, path: string): string {
  if (typeof license !== 'string') {
    throw new Error(`${path}: no SPDX license in package-lock.json (${JSON.stringify(license)})`);
  }
  const section = ALIASES[license] ?? license;
  // Widened to search the tuple for any string, as `section` may be one it does not hold.
  if (!(SECTIONS as readonly string[]).includes(section)) {
    throw new Error(`${path}: license ${license} is not reviewed; add it to SECTIONS in scripts/thirdPartyNotices.ts`);
  }
  return section;
}

/** Each installed third-party package name, with the sections its versions fall under. */
function listInstalledPackages(): Map<string, Set<string>> {
  // npm writes package-lock.json, and only the fields `Lockfile` names are read.
  const lock = JSON.parse(readFileSync(join(REPO_ROOT, 'package-lock.json'), 'utf8')) as Lockfile;
  const packages = new Map<string, Set<string>>();
  for (const [path, entry] of Object.entries(lock.packages)) {
    const at = path.lastIndexOf('node_modules/');
    // The root and workspace folders, the links to workspaces, and optional
    // packages this platform did not install.
    if (at === -1 || entry.link === true || !existsSync(join(REPO_ROOT, path))) {
      continue;
    }
    const name = entry.name ?? path.slice(at + 'node_modules/'.length);
    if (name.startsWith('@dotli/')) {
      continue;
    }
    const sections = packages.get(name) ?? new Set<string>();
    sections.add(getSection(entry.license, path));
    packages.set(name, sections);
  }
  return packages;
}

function renderNotices(packages: Map<string, Set<string>>): string {
  const bySection = new Map<string, string[]>();
  for (const [name, sections] of packages) {
    for (const section of sections) {
      bySection.set(section, [...(bySection.get(section) ?? []), name]);
    }
  }
  const note =
    `> Generated from the resolved dependency tree (${String(packages.size)} distinct third-party packages) by ` +
    '`scripts/thirdPartyNotices.ts`. Platform-specific binary packages (for example `*-darwin-arm64`, `@esbuild/*`, ' +
    '`@rolldown/*`) reflect the build host; other platforms resolve their own equivalents under the same licenses. ' +
    'Regenerate after dependency changes.';
  const sections = SECTIONS.flatMap(section => {
    const names = bySection.get(section);
    return names === undefined ? [] : [`## ${section}\n\n${names.sort().join(', ')}`];
  });
  return [INTRO, note, ...sections].join('\n\n') + '\n';
}

const MARKDOWN = renderNotices(listInstalledPackages());
const options = (await resolveConfig(OUTPUT)) ?? {};
writeFileSync(OUTPUT, await format(MARKDOWN, { ...options, filepath: OUTPUT }));
console.log(`Wrote ${OUTPUT}`);
