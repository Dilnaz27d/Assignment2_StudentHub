// Профилирование CPU (тот же профайлер, что во вкладке Performance в Chrome DevTools).
//
// Обе версии собираются БЕЗ минификации (чтобы в профиле были настоящие имена функций),
// затем записывается профиль двух сценариев: загрузка страницы и клик по строке.
// Результат:
//   results/cpu-<версия>-<сценарий>.cpuprofile — можно открыть в Chrome DevTools
//     (вкладка Performance → кнопка «Load profile»)
//   results/cpu-profile.json — время по группам функций
import { execSync, spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launchChrome } from './runtime.mjs';

const VERSIONS = [
  { name: 'initial', port: 4190 },
  { name: 'optimized', port: 4191 },
];

// Каждый «сэмпл» профиля относится к группе по стеку вызовов:
// ищем ближайшую известную функцию среди вызывающих (от листа к корню).
const RULES = [
  [/^addGpaAndRank$/, 'Расчёт GPA и рейтинга (addGpaAndRank)'],
  [/^filterAndSortStudents$/, 'Фильтр и сортировка'],
  [/^calculateStats$/, 'Сводная статистика'],
  [/^generateStudents$/, 'Генерация данных'],
  [/^StudentRow(Component)?$/, 'Рендер строк StudentRow'],
  [/^(StatsBar|Toolbar|TableHeader|StudentDetails|StudentTable|VirtualRow|ExportButton|Card)(Component)?$/, 'Рендер остальных компонентов'],
];

function categorize(stack) {
  const leaf = stack[0];
  if (leaf === '(idle)' || leaf === '(root)') return null;
  if (leaf === '(garbage collector)') return 'Сборка мусора';
  if (leaf === '(program)') return 'Браузер: стили, раскладка, отрисовка';
  for (const name of stack) {
    for (const [pattern, label] of RULES) if (pattern.test(name)) return label;
  }
  return 'React: служебная работа и изменение DOM';
}

function summarize(profile) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const stackOf = (id) => {
    const names = [];
    for (let cur = id; cur !== undefined; cur = parent.get(cur)) names.push(byId.get(cur).callFrame.functionName || '(anonymous)');
    return names;
  };
  const groups = {};
  const { samples, timeDeltas } = profile;
  for (let i = 0; i < samples.length; i += 1) {
    const ms = (timeDeltas[i + 1] ?? 0) / 1000;
    const g = categorize(stackOf(samples[i]));
    if (g) groups[g] = (groups[g] ?? 0) + ms;
  }
  for (const k of Object.keys(groups)) groups[k] = Math.round(groups[k] * 10) / 10;
  const totalMs = Math.round(Object.values(groups).reduce((a, b) => a + b, 0));
  return { totalMs, groups };
}

const servers = [];
for (const v of VERSIONS) {
  const dir = resolve('..', v.name);
  execSync(`npx vite build --minify false --outDir ${resolve('.tmp/profile-' + v.name)} --emptyOutDir --logLevel error`, {
    cwd: dir,
    stdio: 'inherit',
  });
  servers.push(
    spawn('npx', ['vite', 'preview', '--outDir', resolve('.tmp/profile-' + v.name), '--port', String(v.port), '--strictPort'], {
      cwd: dir,
      stdio: 'ignore',
    }),
  );
}
await new Promise((r) => setTimeout(r, 4000));

const browser = await launchChrome();
const output = {};
for (const v of VERSIONS) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 100 });

  // Сценарий 1: загрузка страницы
  await cdp.send('Profiler.start');
  await page.goto(`http://localhost:${v.port}/students`);
  await page.waitForFunction(() => performance.getEntriesByName('table-mounted').length > 0);
  const load = (await cdp.send('Profiler.stop')).profile;

  // Сценарий 2: клик по строке
  await page.waitForTimeout(500);
  await cdp.send('Profiler.start');
  await page.evaluate(async () => {
    document.querySelectorAll('.table__body [role="row"]')[4].click();
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  });
  const click = (await cdp.send('Profiler.stop')).profile;

  writeFileSync(`results/cpu-${v.name}-load.cpuprofile`, JSON.stringify(load));
  writeFileSync(`results/cpu-${v.name}-click.cpuprofile`, JSON.stringify(click));
  output[v.name] = { load: summarize(load), click: summarize(click) };
  console.log(v.name, JSON.stringify(output[v.name], null, 1));
  await context.close();
}
await browser.close();
servers.forEach((s) => s.kill());
writeFileSync('results/cpu-profile.json', JSON.stringify(output, null, 2));
