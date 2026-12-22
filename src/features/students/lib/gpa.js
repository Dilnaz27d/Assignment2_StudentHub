// Перевод балла (0–100) в GPA по 4-балльной шкале (кредитная система РК).
function scoreToPoints(score) {
  if (score >= 95) return 4.0;
  if (score >= 90) return 3.67;
  if (score >= 85) return 3.33;
  if (score >= 80) return 3.0;
  if (score >= 75) return 2.67;
  if (score >= 70) return 2.33;
  if (score >= 65) return 2.0;
  if (score >= 60) return 1.67;
  if (score >= 55) return 1.33;
  if (score >= 50) return 1.0;
  return 0;
}

// Средневзвешенный GPA студента (вес — кредиты дисциплины).
export function calculateGpa(grades) {
  let points = 0;
  let credits = 0;
  for (const grade of grades) {
    points += scoreToPoints(grade.score) * grade.credits;
    credits += grade.credits;
  }
  return credits === 0 ? 0 : Math.round((points / credits) * 100) / 100;
}
