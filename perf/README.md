# Замеры производительности

Скрипты измеряют обе версии в настоящем браузере Chrome. Все результаты лежат в [`results/`](results), итоговая таблица — в [`../docs/RESULTS.md`](../docs/RESULTS.md).

## Подготовка

1. Соберите и откройте обе версии (каждую в своём терминале):
   ```bash
   cd ../initial   && npm install && npm run build && npm run preview                 # порт 4173
   cd ../optimized && npm install && npm run build && npm run preview   # порт 4174
   ```
2. Установите зависимости скриптов: `npm install` в этой папке.
3. Нужен установленный Google Chrome. Если он не находится автоматически, укажите путь:
   `CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"` (Windows) или
   `CHROME_PATH=/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome` (macOS).

## Скрипты

| Команда | Что измеряет | Результат |
| --- | --- | --- |
| `node bundle-report.mjs` | Размер JS: что загружается сразу, что — по требованию (по `dist/.vite/manifest.json`) | `results/bundles.json` |
| `node runtime.mjs` | Первый рендер таблицы, DOM-узлы, память, время отклика на клик, ввод, сортировку, фильтр, переход на Analytics, число рендеров `StudentRow`. 1 прогревочный + 5 прогонов, медиана | `results/runtime.json` |
| `node lighthouse.mjs` | Lighthouse (desktop), 3 прогона, медиана. `LH_PRESET=mobile` — мобильный профиль | `results/lighthouse-*.json`, HTML-отчёты |
| `node algorithm-benchmark.mjs` | Только расчёт рейтинга: O(n²) против O(n log n), проверка одинакового результата | `results/algorithm.json` |
| `node cpu-profile.mjs` | Профиль CPU (как во вкладке Performance) загрузки и клика; время по группам функций | `results/cpu-profile.json`, `*.cpuprofile` |
| `node ablation.mjs` | Вклад каждой техники: 5 промежуточных версий, оптимизации добавляются по одной | `results/ablation.json` |
| `node summary.mjs` | Таблица «до / после» с процентом улучшения | `../docs/RESULTS.md` |
| `python make_charts.py` | Графики для отчёта (нужен matplotlib) | `../docs/screenshots/chart-*.png` |

`npm run all` запускает bundles → runtime → lighthouse → summary. Скрипты `lighthouse.mjs` (mobile), `algorithm-benchmark.mjs`, `cpu-profile.mjs` и `ablation.mjs` запускаются отдельно и тоже нужны для `summary.mjs`.

## Как измеряется время отклика

Внутри страницы выполняется действие (клик, ввод текста, выбор в списке), затем скрипт ждёт следующий кадр (`requestAnimationFrame`).
React 18 обрабатывает клики и ввод синхронно, поэтому весь рендер попадает в измеренный интервал — это близко к метрике INP (Interaction to Next Paint).
Число рендеров строк считает `src/shared/perf/renderCounter.js` (одинаковый в обеих версиях).

Файлы `results/*.cpuprofile` можно открыть в Chrome: DevTools → вкладка **Performance** → кнопка **Load profile**.

## Условия последних замеров

- Chrome (headless), Linux, 2 ядра CPU, без замедления CPU и сети для `runtime.mjs`;
- Lighthouse 13: desktop-профиль и стандартный mobile-профиль (симуляция замедленного CPU и сети);
- абсолютные значения на другом компьютере будут другими, но соотношение «до / после» сохраняется.
