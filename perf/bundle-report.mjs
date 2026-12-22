// Анализ бандлов обеих версий по dist/.vite/manifest.json (после `npm run build`).
// Считает, сколько JavaScript браузер скачивает при первом открытии сайта
// (точка входа + все статически импортированные чанки) и сколько всего JS в сборке.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const VERSIONS = ['initial', 'optimized'];

function sizes(file) {
  const buffer = readFileSync(file);
  return { raw: buffer.length, gzip: gzipSync(buffer, { level: 9 }).length };
}

function analyze(version) {
  const dist = join('..', version, 'dist');
  const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8'));
  const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry);

  // Все чанки, которые загружаются сразу (рекурсивно по статическим imports).
  const initial = new Set();
  const visit = (key) => {
    if (initial.has(key)) return;
    initial.add(key);
    (manifest[key].imports ?? []).forEach(visit);
  };
  visit(entryKey);

  const chunks = Object.entries(manifest)
    .filter(([, chunk]) => chunk.file.endsWith('.js'))
    .map(([key, chunk]) => ({
      file: chunk.file,
      name: chunk.name ?? key,
      loadedAtStart: initial.has(key),
      ...sizes(join(dist, chunk.file)),
    }));

  // На случай чанков, которых нет в manifest как ключей (подстраховка).
  const jsFiles = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.js'));
  const sum = (list, field) => list.reduce((acc, c) => acc + c[field], 0);
  const atStart = chunks.filter((c) => c.loadedAtStart);

  return {
    version,
    chunkCount: jsFiles.length,
    initialJs: { raw: sum(atStart, 'raw'), gzip: sum(atStart, 'gzip') },
    totalJs: { raw: sum(chunks, 'raw'), gzip: sum(chunks, 'gzip') },
    chunks: chunks.sort((a, b) => b.raw - a.raw),
  };
}

const result = VERSIONS.map(analyze);
writeFileSync('results/bundles.json', JSON.stringify(result, null, 2));

for (const r of result) {
  console.log(`\n${r.version}: ${r.chunkCount} JS-файлов`);
  console.log(`  загружается сразу: ${(r.initialJs.raw / 1024).toFixed(1)} КБ (gzip ${(r.initialJs.gzip / 1024).toFixed(1)} КБ)`);
  console.log(`  всего JS:          ${(r.totalJs.raw / 1024).toFixed(1)} КБ (gzip ${(r.totalJs.gzip / 1024).toFixed(1)} КБ)`);
  for (const c of r.chunks) {
    console.log(`    ${c.loadedAtStart ? 'сразу ' : 'позже '} ${(c.raw / 1024).toFixed(1).padStart(8)} КБ  ${c.file}`);
  }
}
