// Сравнение двух алгоритмов расчёта рейтинга (без React, чистый JavaScript):
//   initial/src/features/students/lib/ranking.js   — O(n²)
//   optimized/src/features/students/lib/ranking.js — O(n log n)
// Исходники собираются esbuild (он уже есть в node_modules версии initial)
// и выполняются на тех же 5 000 студентах. Выводится медиана из 15 запусков.
import { build } from '../initial/node_modules/esbuild/lib/main.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

mkdirSync('.tmp', { recursive: true });

async function load(version) {
  const outfile = resolve(`.tmp/ranking-${version}.mjs`);
  await build({
    stdin: {
      contents: `
        export { addGpaAndRank } from './src/features/students/lib/ranking.js';
        export { generateStudents } from './src/features/students/data/generateStudents.js';`,
      resolveDir: resolve(`../${version}`),
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    logLevel: 'error',
  });
  return import(pathToFileURL(outfile).href);
}

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const results = {};

for (const version of ['initial', 'optimized']) {
  const { addGpaAndRank, generateStudents } = await load(version);
  const students = generateStudents(5000);
  addGpaAndRank(students); // прогрев
  const times = [];
  let output;
  for (let i = 0; i < 15; i += 1) {
    const start = performance.now();
    output = addGpaAndRank(students);
    times.push(performance.now() - start);
  }
  results[version] = { medianMs: median(times), firstFiveRanks: output.slice(0, 5).map((s) => s.rank) };
  console.log(version, results[version]);
}

// Проверка, что оптимизированный алгоритм даёт тот же результат
const a = (await load('initial')).addGpaAndRank((await load('initial')).generateStudents(5000));
const b = (await load('optimized')).addGpaAndRank((await load('optimized')).generateStudents(5000));
results.sameRanks = a.every((s, i) => s.rank === b[i].rank);
console.log('Одинаковые места у всех 5 000 студентов:', results.sameRanks);

writeFileSync('results/algorithm.json', JSON.stringify(results, null, 2));
