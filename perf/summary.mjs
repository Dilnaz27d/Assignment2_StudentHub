// Собирает все результаты в одну таблицу «до / после» и считает процент улучшения.
// Результат: results/summary.json и ../docs/RESULTS.md
import { readFileSync, writeFileSync } from 'node:fs';

const read = (file) => JSON.parse(readFileSync(`results/${file}`, 'utf8'));
const bundles = read('bundles.json');
const runtime = read('runtime.json');
const lhDesktop = read('lighthouse-desktop.json');
const lhMobile = read('lighthouse-mobile.json');
const algorithm = read('algorithm.json');

const [bInit, bOpt] = bundles;
const rI = runtime.versions.initial.median;
const rO = runtime.versions.optimized.median;
const dI = lhDesktop.versions.initial.median;
const dO = lhDesktop.versions.optimized.median;
const mI = lhMobile.versions.initial.median;
const mO = lhMobile.versions.optimized.median;

// higherIsBetter = true для Performance score
const row = (group, name, unit, before, after, higherIsBetter = false, digits = 0) => {
  const change = before === 0 ? 0 : ((higherIsBetter ? after - before : before - after) / before) * 100;
  return { group, name, unit, before, after, improvementPct: Math.round(change * 10) / 10, digits };
};
const kb = (bytes) => bytes / 1024;

const rows = [
  row('Загрузка', 'JS, загружаемый при открытии (без сжатия)', 'КБ', kb(bInit.initialJs.raw), kb(bOpt.initialJs.raw), false, 1),
  row('Загрузка', 'JS, загружаемый при открытии (gzip)', 'КБ', kb(bInit.initialJs.gzip), kb(bOpt.initialJs.gzip), false, 1),
  row('Загрузка', 'Lighthouse Performance (desktop)', 'баллы', dI.performanceScore, dO.performanceScore, true),
  row('Загрузка', 'Total Blocking Time (desktop)', 'мс', dI.tbtMs, dO.tbtMs),
  row('Загрузка', 'Speed Index (desktop)', 'мс', dI.speedIndexMs, dO.speedIndexMs),
  row('Загрузка', 'Time to Interactive (desktop)', 'мс', dI.interactiveMs, dO.interactiveMs),
  row('Загрузка', 'Работа главного потока (desktop)', 'мс', dI.mainThreadMs, dO.mainThreadMs),
  row('Загрузка', 'Неиспользуемый JS при загрузке (desktop)', 'КБ', dI.unusedJsKb, dO.unusedJsKb, false, 1),
  row('Загрузка', 'Lighthouse Performance (mobile)', 'баллы', mI.performanceScore, mO.performanceScore, true),
  row('Загрузка', 'Total Blocking Time (mobile)', 'мс', mI.tbtMs, mO.tbtMs),
  row('Загрузка', 'Time to Interactive (mobile)', 'мс', mI.interactiveMs, mO.interactiveMs),
  row('Рендеринг', 'Первый рендер таблицы (app-start → table-mounted)', 'мс', rI.tableRenderMs, rO.tableRenderMs),
  row('Рендеринг', 'DOM-узлов на странице', 'шт.', rI.domNodes, rO.domNodes),
  row('Рендеринг', 'Рендеров StudentRow при загрузке', 'шт.', rI.rowRendersOnLoad, rO.rowRendersOnLoad),
  row('Рендеринг', 'Память JS (heap) после загрузки', 'МБ', rI.heapMb, rO.heapMb, false, 1),
  row('Взаимодействие', 'Клик по строке → кадр на экране', 'мс', rI.selectRowMs, rO.selectRowMs, false, 1),
  row('Взаимодействие', 'Рендеров StudentRow при клике', 'шт.', rI.selectRowRowRenders, rO.selectRowRowRenders),
  row('Взаимодействие', 'Ввод символа в поиск → кадр (среднее 3 нажатий)', 'мс', rI.typingMs, rO.typingMs, false, 1),
  row('Взаимодействие', 'Рендеров StudentRow на одно нажатие', 'шт.', rI.typingRowRenders, rO.typingRowRenders),
  row('Взаимодействие', 'Сортировка по GPA → кадр', 'мс', rI.sortMs, rO.sortMs, false, 1),
  row('Взаимодействие', 'Фильтр по факультету → кадр', 'мс', rI.filterMs, rO.filterMs, false, 1),
  row('Взаимодействие', 'Переход на Analytics (до появления графиков)', 'мс', rI.analyticsNavMs, rO.analyticsNavMs),
  row('Алгоритм', 'Расчёт GPA и рейтинга 5 000 студентов', 'мс', algorithm.initial.medianMs, algorithm.optimized.medianMs, false, 1),
];

writeFileSync('results/summary.json', JSON.stringify(rows, null, 2));

const fmt = (value, digits) => value.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const pct = (r) => `${r.improvementPct > 0 ? '+' : ''}${fmt(r.improvementPct, 1)} %`;

const lines = [
  '# Результаты замеров: до и после оптимизации',
  '',
  `Дата замеров: ${runtime.date.slice(0, 10)}. Обе версии собраны командой \`npm run build\` и открыты через \`npm run preview\`.`,
  `Время взаимодействий — медиана ${runtime.runs} прогонов (Chrome, без замедления CPU). Lighthouse — медиана ${lhDesktop.runs} прогонов.`,
  'Столбец «Улучшение» — насколько оптимизированная версия лучше исходной (для времени и размера: (до − после) / до × 100 %; для баллов Lighthouse: (после − до) / до × 100 %). Отрицательное значение означает ухудшение.',
  '',
  '| Группа | Показатель | Ед. | Исходная | Оптимизированная | Улучшение |',
  '| --- | --- | --- | ---: | ---: | ---: |',
  ...rows.map((r) => `| ${r.group} | ${r.name} | ${r.unit} | ${fmt(r.before, r.digits)} | ${fmt(r.after, r.digits)} | ${pct(r)} |`),
  '',
  'Как повторить: см. `perf/README.md`.',
  '',
];
writeFileSync('../docs/RESULTS.md', lines.join('\n'));
console.log(lines.join('\n'));
