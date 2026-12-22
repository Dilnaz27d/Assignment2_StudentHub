// Справочники и настройки таблицы.

export const FACULTIES = [
  'Computer Science',
  'Software Engineering',
  'Cybersecurity',
  'Data Science',
  'Media Technologies',
  'Digital Business',
];

export const STATUSES = ['Active', 'Academic leave', 'Graduated'];

export const COURSES = [
  { name: 'Algorithms', credits: 5 },
  { name: 'Databases', credits: 5 },
  { name: 'Web Technologies', credits: 5 },
  { name: 'Mathematics', credits: 6 },
  { name: 'Physics', credits: 4 },
  { name: 'English', credits: 3 },
  { name: 'History of Kazakhstan', credits: 3 },
  { name: 'Machine Learning', credits: 5 },
];

// Колонки таблицы: key — поле студента, label — заголовок.
export const COLUMNS = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'faculty', label: 'Faculty' },
  { key: 'year', label: 'Year' },
  { key: 'gpa', label: 'GPA' },
  { key: 'rank', label: 'Rank' },
  { key: 'status', label: 'Status' },
];

export const ROW_HEIGHT = 44; // высота строки таблицы в пикселях
export const TABLE_HEIGHT = 560; // высота области прокрутки таблицы
