import { calculateGpa } from './gpa';

// Добавляет каждому студенту GPA и место в общем рейтинге.
//
// ✅ ОПТИМИЗАЦИЯ №2 (эффективная обработка данных):
// вместо 25 000 000 сравнений (O(n²)) список один раз сортируется по GPA
// (O(n log n) ≈ 60 000 сравнений), а место каждого значения GPA запоминается
// в Map. Результат такой же: место = «сколько студентов имеют GPA выше» + 1.
export function addGpaAndRank(students) {
  const withGpa = students.map((student) => ({ ...student, gpa: calculateGpa(student.grades) }));

  const sorted = [...withGpa].sort((a, b) => b.gpa - a.gpa);
  const rankByGpa = new Map();
  sorted.forEach((student, index) => {
    if (!rankByGpa.has(student.gpa)) rankByGpa.set(student.gpa, index + 1);
  });

  return withGpa.map((student) => ({ ...student, rank: rankByGpa.get(student.gpa) }));
}
