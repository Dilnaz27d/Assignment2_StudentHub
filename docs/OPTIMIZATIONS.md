# Описание техник оптимизации

Здесь каждая проблема исходной версии сопоставлена с её исправлением. Пути указаны внутри `src/`. Цифры взяты из [RESULTS.md](RESULTS.md) и `perf/results/ablation.json`.

## Как были найдены проблемы

| Инструмент | Что показал |
| --- | --- |
| Lighthouse (`perf/lighthouse.mjs`) | Performance 71, Total Blocking Time 1 140 мс; подсказки «Minimize main-thread work — 2,1 s», «Reduce unused JavaScript — 257 KiB», «Optimize DOM size» (≈50 000 элементов) |
| Профайлер CPU Chrome — тот же, что во вкладке Performance (`perf/cpu-profile.mjs`) | При клике по строке ~78 % времени CPU уходит на `addGpaAndRank`, а при загрузке больше половины — на стили и раскладку 50 000 DOM-узлов |
| Счётчик рендеров (`shared/perf/renderCounter.js`) | Клик по одной строке перерисовывает все 5 000 строк `StudentRow` |
| Карта бандла (`bundle-report.html`, rollup-plugin-visualizer) | Recharts и jsPDF лежат в главном JS-файле размером 1 042 КБ |

---

## 1. React.memo и useCallback: убрать лишние рендеры

**Проблема.** `StudentRow` — обычная функция-компонент. Любое изменение состояния страницы (`selectedId`, `search`, `sort`) вызывает рендер `StudentsPageContainer`, а за ним и всех 5 000 строк. Кроме того, каждая строка получает новую стрелочную функцию `onSelect={() => onSelect(student.id)}`, поэтому её props каждый раз «новые».

```jsx
// initial: features/students/components/StudentTable.jsx
<StudentRow student={student} isSelected={student.id === selectedId} onSelect={() => onSelect(student.id)} />
```

**Решение.**

```jsx
// optimized: features/students/components/StudentRow.jsx
export const StudentRow = memo(StudentRowComponent); // строка сама вызывает onSelect(student.id)

// optimized: features/students/containers/StudentsPageContainer.jsx
const handleSelect = useCallback((id) => setSelectedId(id), []);           // одна и та же функция всегда
const handleSort = useCallback((key) => setSort((prev) => /* ... */), []); // функциональное обновление — без зависимостей
```

В `memo` обёрнуты также `Toolbar`, `StatsBar`, `TableHeader`, `StudentDetails`, `StudentTable` и `ExportButton`.

**Эффект (шаг 1 → шаг 2):** клик по строке 194 мс → 44 мс. Число рендеров строк при клике: 5 000 → 1 (перерисовывается только строка, у которой изменился `isSelected`; при смене выбора — две строки).

## 2. useMemo и эффективный алгоритм: не пересчитывать тяжёлые данные

**Проблема.** В исходном контейнере все вычисления выполняются прямо в теле компонента, то есть при каждом рендере. Самое дорогое — рейтинг: для каждого из 5 000 студентов перебираются все 5 000 (O(n²), 25 млн сравнений, ≈227 мс).

```jsx
// initial: StudentsPageContainer.jsx
const enriched = addGpaAndRank(STUDENTS);   // каждый рендер!
const visible = filterAndSortStudents(enriched, { search, faculty, status, sortKey, sortDir });
const stats = calculateStats(visible);
```

**Решение.**

```jsx
// optimized: StudentsPageContainer.jsx
const enriched = useMemo(() => addGpaAndRank(STUDENTS), []);   // один раз
const visible = useMemo(() => filterAndSortStudents(enriched, { ... }), [enriched, search, faculty, status, sort]);
const stats = useMemo(() => calculateStats(visible), [visible]);
```

Алгоритм рейтинга заменён: список один раз сортируется по GPA (O(n log n)), место каждого значения GPA запоминается в `Map`. Результат проверен скриптом `perf/algorithm-benchmark.mjs`: места всех 5 000 студентов совпадают. Время расчёта: 227 мс → 2,5 мс.

**Эффект:** `useMemo` (шаг 0 → шаг 1): клик 560 мс → 194 мс, ввод в поиск 468 мс → 110 мс. Новый алгоритм (шаг 3 → шаг 4): первый рендер таблицы 498 мс → 48 мс.

## 3. Виртуализация списка (react-window)

**Проблема.** В DOM создаются все строки: 5 000 × 9 элементов ≈ 50 000 узлов, хотя видно около 13 строк. Браузер тратит сотни миллисекунд на стили и раскладку, а React — на создание и сравнение тысяч элементов.

**Решение.**

```jsx
// optimized: features/students/components/StudentTable.jsx
<List
  rowComponent={VirtualRow}
  rowCount={students.length}
  rowHeight={ROW_HEIGHT}                 // 44 px — все строки одной высоты
  rowProps={{ students, selectedId, onSelect }}
  rowKey={(index, data) => data.students[index].id}
  overscanCount={5}                      // 5 запасных строк сверху и снизу для плавной прокрутки
  style={{ height: TABLE_HEIGHT }}
/>
```

**Эффект (шаг 2 → шаг 3):** DOM-узлы 50 091 → 290, первый рендер таблицы 1 089 мс → 498 мс, ввод в поиск 91 мс → 13 мс, память JS 19,4 МБ → 7,0 МБ (вместе с ленивой загрузкой — 4,5 МБ).

## 4. Ленивая загрузка: React.lazy, Suspense и динамический import()

**Проблема.** Страница Analytics (с библиотекой Recharts) и экспорт PDF (jsPDF + jspdf-autotable) импортируются статически и попадают в главный JS-файл: 1 042 КБ (323 КБ gzip) при каждом открытии сайта, хотя на стартовой странице они не нужны.

**Решение: маршрут.**

```jsx
// optimized: app/router/AppRouter.jsx
const AnalyticsPage = lazy(() =>
  import('../../features/analytics').then((module) => ({ default: module.AnalyticsPage })),
);
// ...
<Suspense fallback={<Loader text="Loading analytics..." />}>
  <AnalyticsPage />
</Suspense>
```

**Решение: компонент (загрузка по клику).**

```jsx
// optimized: features/students/components/ExportButton.jsx
const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
```

**Эффект:** JS при открытии страницы 1 042 КБ → 207 КБ (gzip 323 → 69 КБ), неиспользуемый JS 257 → 28 КБ, Lighthouse 71 → 100, Total Blocking Time 1 140 → 0 мс.

**Цена:** первый переход на Analytics стал медленнее на ≈50 мс (247 → 294 мс), потому что чанк скачивается в момент перехода. Первый экспорт PDF ждёт загрузки jsPDF.

---

## Компромиссы

| Техника | Плюс | Минус |
| --- | --- | --- |
| React.memo | Пропускает рендер, если props не изменились | Сравнение props тоже стоит времени; не работает, если передавать новые объекты и функции; больше кода |
| useCallback / useMemo | Стабильные ссылки, нет повторных расчётов | Нужно следить за массивом зависимостей (ошибка → устаревшие данные); результат хранится в памяти |
| Новый алгоритм рейтинга | В 90 раз быстрее | Дополнительный отсортированный массив и `Map` (память O(n)) |
| Виртуализация | Постоянное число DOM-узлов при любом объёме данных | Фиксированная высота строк, Ctrl+F браузера не находит строки вне экрана, сложнее доступность и печать; новая зависимость (react-window) |
| Ленивая загрузка | Маленький стартовый бандл | Задержка при первом открытии лениво загружаемой части; нужен fallback (`Suspense`) и обработка ошибок сети |
