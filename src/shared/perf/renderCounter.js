// Счётчик рендеров для замеров (одинаковый в обеих версиях).
// Каждый раз, когда React вызывает функцию StudentRow, число rows растёт на 1.
// Из консоли браузера: window.__renderCounter.rows
export const renderCounter = { rows: 0 };

if (typeof window !== 'undefined') {
  window.__renderCounter = renderCounter;
}
