// Готовит данные для трёх графиков страницы Analytics. Чистая функция.
export function buildChartData(students, { calculateGpa, faculties, statuses }) {
  const withGpa = students.map((s) => ({ ...s, gpa: calculateGpa(s.grades) }));

  // 1. Средний GPA по факультетам
  const byFaculty = faculties.map((faculty) => {
    const group = withGpa.filter((s) => s.faculty === faculty);
    const avg = group.reduce((acc, s) => acc + s.gpa, 0) / (group.length || 1);
    return { faculty, avgGpa: Math.round(avg * 100) / 100, count: group.length };
  });

  // 2. Количество студентов по курсам и статусам
  const byYear = [1, 2, 3, 4].map((year) => {
    const row = { year: `Year ${year}` };
    for (const status of statuses) {
      row[status] = withGpa.filter((s) => s.year === year && s.status === status).length;
    }
    return row;
  });

  // 3. Распределение GPA (шаг 0.25)
  const bins = [];
  for (let from = 0; from < 4; from += 0.25) {
    bins.push({ range: `${from.toFixed(2)}`, from, to: from + 0.25, count: 0 });
  }
  for (const s of withGpa) {
    const index = Math.min(bins.length - 1, Math.floor(s.gpa / 0.25));
    bins[index].count += 1;
  }

  return { byFaculty, byYear, histogram: bins };
}
