import { FACULTIES } from './constants';

// Сводка по выбранным студентам: всего, средний GPA, отличники,
// а также средний GPA по каждому факультету.
export function calculateStats(students) {
  const total = students.length;
  const sum = students.reduce((acc, s) => acc + s.gpa, 0);
  const excellent = students.filter((s) => s.gpa >= 3.67).length;

  const byFaculty = FACULTIES.map((faculty) => {
    const group = students.filter((s) => s.faculty === faculty);
    const avg = group.length ? group.reduce((acc, s) => acc + s.gpa, 0) / group.length : 0;
    return { faculty, count: group.length, avgGpa: Math.round(avg * 100) / 100 };
  });

  return {
    total,
    avgGpa: total ? Math.round((sum / total) * 100) / 100 : 0,
    excellent,
    byFaculty,
  };
}
