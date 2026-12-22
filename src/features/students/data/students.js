import { generateStudents } from './generateStudents';

// Набор данных приложения: 5 000 студентов (требование задания — не меньше 2 000).
export const STUDENT_COUNT = 5000;
export const STUDENTS = generateStudents(STUDENT_COUNT);
