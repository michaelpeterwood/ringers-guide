// Turn the Central Council methods library into one JSON file per stage (E-01).
//
//   node --import ./scripts/methods/resolve-ts.mjs scripts/methods/build-library.mjs <CCCBR_methods.xml or .xml.zip> [--retrieved YYYY-MM-DD] [--out DIR]
//
// Every method is rung from its place notation and checked against the lead
// length and lead head the library gives. Any failure stops the build.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCccbrXml } from '../../src/methods/cccbrXml.ts';
import { buildLibrary, stageFileName } from '../../src/methods/library.ts';
import { readZipEntry } from './unzip.mjs';

const args = process.argv.slice(2);
const option = (name) => (args.indexOf(name) >= 0 ? args[args.indexOf(name) + 1] : undefined);
const input = args.find((a, i) => !a.startsWith('--') && !['--retrieved', '--out'].includes(args[i - 1]));
if (!input) {
  console.error('Give the path to CCCBR_methods.xml or CCCBR_methods.xml.zip');
  process.exit(2);
}

const raw = readFileSync(input);
const xml = input.endsWith('.zip')
  ? readZipEntry(raw, (name) => name.endsWith('.xml')).data.toString('utf8')
  : raw.toString('utf8');

const { methods, problems } = parseCccbrXml(xml);
const source = {
  name: 'Central Council of Church Bell Ringers methods library',
  url: 'https://methods.cccbr.org.uk/',
  retrieved: option('--retrieved') ?? new Date().toISOString().slice(0, 10),
};
const built = buildLibrary(methods, source);

const outDir = option('--out') ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');
for (const file of built.files) {
  const path = join(outDir, stageFileName(file.stage));
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(file) + '\n');
  console.log(`stage ${file.stage}: ${file.methods.length} methods -> ${path}`);
}
console.log(`${methods.length} read, ${built.skipped} outside stages 4 to 12, ${problems.length} unreadable, ${built.failures.length} failed checks`);
for (const p of problems.slice(0, 20)) console.log(`  unreadable: ${p.where}: ${p.problem}`);
for (const f of built.failures.slice(0, 50)) console.log(`  failed: ${f.title} (${f.stage}): ${f.problem}`);
if (built.failures.length || problems.length) process.exitCode = 1;
