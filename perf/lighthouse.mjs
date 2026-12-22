// Lighthouse для обеих версий (режим desktop, 3 прогона, медиана).
// Обе версии должны быть открыты через `npm run preview` (порты 4173 и 4174).
// HTML-отчёт медианного прогона сохраняется в results/lighthouse-<версия>.html.
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { writeFileSync } from 'node:fs';

const VERSIONS = [
  { name: 'initial', url: 'http://localhost:4173/students' },
  { name: 'optimized', url: 'http://localhost:4174/students' },
];
const RUNS = Number(process.env.LH_RUNS ?? 3);
const PRESET = process.env.LH_PRESET ?? 'desktop'; // desktop | mobile

const config =
  PRESET === 'desktop'
    ? (await import('lighthouse/core/config/desktop-config.js')).default
    : undefined; // undefined = стандартный мобильный профиль Lighthouse

const pick = (lhr) => ({
  performanceScore: Math.round(lhr.categories.performance.score * 100),
  fcpMs: lhr.audits['first-contentful-paint'].numericValue,
  lcpMs: lhr.audits['largest-contentful-paint'].numericValue,
  tbtMs: lhr.audits['total-blocking-time'].numericValue,
  speedIndexMs: lhr.audits['speed-index'].numericValue,
  cls: lhr.audits['cumulative-layout-shift'].numericValue,
  interactiveMs: lhr.audits['interactive'].numericValue,
  domSize: lhr.audits['dom-size-insight']?.numericValue ?? null,
  unusedJsKb: (lhr.audits['unused-javascript'].details?.overallSavingsBytes ?? 0) / 1024,
  bootupMs: lhr.audits['bootup-time'].numericValue,
  mainThreadMs: lhr.audits['mainthread-work-breakdown'].numericValue,
  transferKb: lhr.audits['total-byte-weight'].numericValue / 1024,
});

const chrome = await chromeLauncher.launch({
  chromePath: process.env.CHROME_PATH || undefined,
  chromeFlags: ['--headless=new', '--no-sandbox'],
});

const output = { preset: PRESET, runs: RUNS, date: new Date().toISOString(), versions: {} };
for (const version of VERSIONS) {
  const runs = [];
  for (let i = 0; i < RUNS; i += 1) {
    const result = await lighthouse(
      version.url,
      { port: chrome.port, output: 'html', onlyCategories: ['performance'], logLevel: 'error' },
      config,
    );
    runs.push({ metrics: pick(result.lhr), html: result.report });
  }
  // медианный прогон — по Performance score, затем по TBT
  runs.sort((a, b) => a.metrics.performanceScore - b.metrics.performanceScore || a.metrics.tbtMs - b.metrics.tbtMs);
  const medianRun = runs[Math.floor(runs.length / 2)];
  writeFileSync(`results/lighthouse-${PRESET}-${version.name}.html`, medianRun.html);
  output.versions[version.name] = { median: medianRun.metrics, runs: runs.map((r) => r.metrics) };
  console.log(version.name, medianRun.metrics);
}

await chrome.kill();
writeFileSync(`results/lighthouse-${PRESET}.json`, JSON.stringify(output, null, 2));
