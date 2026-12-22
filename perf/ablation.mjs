// Пошаговый вклад каждой техники (ablation study).
//
// Скрипт собирает 5 промежуточных версий: начинает с исходной и добавляет
// оптимизации рендеринга по одной, затем замеряет каждую (runtime.mjs).
// Так видно, какая техника дала какой эффект. Ленивая загрузка здесь не
// участвует — её эффект виден в анализе бандлов и Lighthouse.
//
// Запуск (нужен собранный optimized/node_modules): node ablation.mjs
import { cpSync, mkdirSync, rmSync, symlinkSync, writeFileSync, readFileSync } from 'node:fs';
import { execSync, spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { launchChrome, measureVersion } from './runtime.mjs';

const ROOT = resolve('..');
const STUDENTS = 'src/features/students';
const fromOptimized = (file) => readFileSync(resolve(ROOT, 'optimized', file), 'utf8');

// Вариант таблицы БЕЗ виртуализации, но со стабильным onSelect (для шага 2).
const TABLE_MEMO_NO_VIRTUALIZATION = `import { memo, useEffect } from 'react';
import { TableHeader } from './TableHeader';
import { StudentRow } from './StudentRow';
import { TABLE_HEIGHT } from '../lib/constants';

function StudentTableComponent({ students, selectedId, onSelect, sortKey, sortDir, onSort }) {
  useEffect(() => {
    performance.mark('table-mounted');
  }, []);
  return (
    <div className="table" role="table">
      <TableHeader sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
      <div className="table__body" style={{ height: TABLE_HEIGHT }}>
        {students.map((student) => (
          <StudentRow key={student.id} student={student} isSelected={student.id === selectedId} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );
}
export const StudentTable = memo(StudentTableComponent);
`;

const STAGES = [
  { name: '0. Исходная версия', files: {} },
  {
    name: '1. + useMemo и useCallback',
    files: { [`${STUDENTS}/containers/StudentsPageContainer.jsx`]: fromOptimized(`${STUDENTS}/containers/StudentsPageContainer.jsx`) },
  },
  {
    name: '2. + React.memo',
    files: Object.fromEntries(
      ['StudentRow', 'Toolbar', 'StatsBar', 'TableHeader', 'StudentDetails'].map((c) => [
        `${STUDENTS}/components/${c}.jsx`,
        fromOptimized(`${STUDENTS}/components/${c}.jsx`),
      ]).concat([[`${STUDENTS}/components/StudentTable.jsx`, TABLE_MEMO_NO_VIRTUALIZATION]]),
    ),
  },
  {
    name: '3. + виртуализация (react-window)',
    files: { [`${STUDENTS}/components/StudentTable.jsx`]: fromOptimized(`${STUDENTS}/components/StudentTable.jsx`) },
  },
  {
    name: '4. + рейтинг за O(n log n)',
    files: { [`${STUDENTS}/lib/ranking.js`]: fromOptimized(`${STUDENTS}/lib/ranking.js`) },
  },
];

const work = resolve('.tmp/ablation');
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });

const servers = [];
const versions = [];
let overlay = {};
for (const [i, stage] of STAGES.entries()) {
  overlay = { ...overlay, ...stage.files }; // шаги накапливаются
  const dir = resolve(work, `stage${i}`);
  for (const item of ['src', 'index.html', 'vite.config.js', 'package.json']) {
    cpSync(resolve(ROOT, 'initial', item), resolve(dir, item), { recursive: true });
  }
  symlinkSync(resolve(ROOT, 'optimized', 'node_modules'), resolve(dir, 'node_modules'));
  for (const [file, content] of Object.entries(overlay)) writeFileSync(resolve(dir, file), content);
  execSync('npx vite build --logLevel error', { cwd: dir, stdio: 'inherit' });

  const port = 4180 + i;
  servers.push(spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: dir, stdio: 'ignore' }));
  versions.push({ name: stage.name, url: `http://localhost:${port}` });
}
await new Promise((r) => setTimeout(r, 4000));

const browser = await launchChrome();
const output = { runs: Number(process.env.RUNS ?? 3), date: new Date().toISOString(), stages: [] };
for (const version of versions) {
  const { median } = await measureVersion(browser, version, output.runs);
  output.stages.push({ name: version.name, ...median });
  console.log(version.name, {
    tableRenderMs: median.tableRenderMs,
    selectRowMs: median.selectRowMs,
    typingMs: median.typingMs,
    sortMs: median.sortMs,
    domNodes: median.domNodes,
  });
}
await browser.close();
servers.forEach((s) => s.kill());
writeFileSync('results/ablation.json', JSON.stringify(output, null, 2));
