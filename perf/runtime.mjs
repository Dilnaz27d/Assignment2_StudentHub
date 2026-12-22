// Замеры скорости работы интерфейса в настоящем браузере Chrome (playwright-core).
//
// Перед запуском обе версии должны быть собраны и открыты через `npm run preview`:
//   initial   -> http://localhost:4173
//   optimized -> http://localhost:4174
// Путь к Chrome можно задать переменной CHROME_PATH (иначе используется установленный Chrome).
//
// Для каждой версии делается RUNS прогонов (каждый в новой вкладке) и берётся медиана.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const VERSIONS = [
  { name: 'initial', url: 'http://localhost:4173' },
  { name: 'optimized', url: 'http://localhost:4174' },
];
const RUNS = Number(process.env.RUNS ?? 5);

// Выполняет действие внутри страницы и измеряет время «действие → следующий кадр на экране».
// React 18 обрабатывает клики и ввод синхронно, поэтому весь рендер попадает в этот интервал.
const MEASURE_IN_PAGE = `
window.__measure = async (action) => {
  const before = window.__renderCounter.rows;
  const start = performance.now();
  action();
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  return { ms: performance.now() - start, rowRenders: window.__renderCounter.rows - before };
};
window.__typeInto = (selector, value) => {
  const input = document.querySelector(selector);
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
window.__selectValue = (selector, value) => {
  const select = document.querySelector(selector);
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
  setter.call(select, value);
  select.dispatchEvent(new Event('change', { bubbles: true }));
};
`;

async function heapMb(cdp) {
  await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const used = metrics.find((m) => m.name === 'JSHeapUsedSize').value;
  return used / 1024 / 1024;
}

async function oneRun(browser, version) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');

  // 1. Первая загрузка страницы студентов
  await page.goto(`${version.url}/students`, { waitUntil: 'load' });
  await page.waitForFunction(() => performance.getEntriesByName('table-mounted').length > 0);
  await page.waitForTimeout(300);
  const load = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const paint = performance.getEntriesByName('first-contentful-paint')[0];
    return {
      tableRenderMs: performance.measure('first-render', 'app-start', 'table-mounted').duration,
      tableReadyMs: performance.getEntriesByName('table-mounted')[0].startTime,
      fcpMs: paint ? paint.startTime : null,
      domContentLoadedMs: nav.domContentLoadedEventEnd,
      domNodes: document.getElementsByTagName('*').length,
      rowRendersOnLoad: window.__renderCounter.rows,
    };
  });
  load.heapMb = await heapMb(cdp);
  await page.addScriptTag({ content: MEASURE_IN_PAGE });

  // 2. Клик по строке (выбор студента)
  const selectRow = await page.evaluate(() =>
    window.__measure(() => document.querySelectorAll('.table__body [role="row"]')[4].click()),
  );

  // 3. Ввод в поиск: три нажатия «a», «al», «ali»
  const typing = [];
  for (const value of ['a', 'al', 'ali']) {
    typing.push(await page.evaluate((v) => window.__measure(() => window.__typeInto('.toolbar__search', v)), value));
  }
  await page.evaluate(() => window.__measure(() => window.__typeInto('.toolbar__search', '')));

  // 4. Сортировка по GPA (клик по заголовку)
  const sortGpa = await page.evaluate(() =>
    window.__measure(() => [...document.querySelectorAll('.cell--head')].find((b) => b.textContent.startsWith('GPA')).click()),
  );

  // 5. Фильтр по факультету
  const filterFaculty = await page.evaluate(() =>
    window.__measure(() => window.__selectValue('select[aria-label="Faculty"]', 'Data Science')),
  );

  // 6. Переход на Analytics (с загрузкой чанка в оптимизированной версии)
  const navStart = Date.now();
  await page.click('a[href="/analytics"]');
  await page.waitForSelector('.recharts-surface');
  const analyticsNavMs = Date.now() - navStart;

  await context.close();

  const avg = (list, field) => list.reduce((acc, x) => acc + x[field], 0) / list.length;
  return {
    ...load,
    selectRowMs: selectRow.ms,
    selectRowRowRenders: selectRow.rowRenders,
    typingMs: avg(typing, 'ms'),
    typingRowRenders: avg(typing, 'rowRenders'),
    sortMs: sortGpa.ms,
    sortRowRenders: sortGpa.rowRenders,
    filterMs: filterFaculty.ms,
    filterRowRenders: filterFaculty.rowRenders,
    analyticsNavMs,
  };
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export function launchChrome() {
  return chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    channel: process.env.CHROME_PATH ? undefined : 'chrome',
    args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'],
  });
}

// Замеры одной версии: прогревочный прогон + runs прогонов, медиана по каждой метрике.
export async function measureVersion(browser, version, runs = RUNS) {
  await oneRun(browser, version); // прогрев (кэш диска, JIT) — не учитывается
  const results = [];
  for (let i = 0; i < runs; i += 1) results.push(await oneRun(browser, version));
  const metrics = Object.keys(results[0]).filter((key) => typeof results[0][key] === 'number');
  return {
    median: Object.fromEntries(metrics.map((key) => [key, median(results.map((r) => r[key]))])),
    runs: results,
  };
}

// Запуск как скрипта: node runtime.mjs
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const browser = await launchChrome();
  const output = { runs: RUNS, date: new Date().toISOString(), versions: {} };
  for (const version of VERSIONS) {
    output.versions[version.name] = await measureVersion(browser, version);
    console.log(version.name, output.versions[version.name].median);
  }
  await browser.close();
  writeFileSync('results/runtime.json', JSON.stringify(output, null, 2));
}
