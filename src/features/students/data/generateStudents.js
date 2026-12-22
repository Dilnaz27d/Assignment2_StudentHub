import { createRandom } from '../../../shared/lib/random';
import { COURSES, FACULTIES, STATUSES } from '../lib/constants';

// Генерирует учебный набор данных: N студентов с оценками по 8 дисциплинам.
// Данные вымышленные, но правдоподобные; зерно фиксировано (seed = 2026).

const FIRST_NAMES = [
  'Aigerim', 'Aruzhan', 'Dilnaz', 'Madina', 'Kamila', 'Zhanel', 'Aisulu', 'Dana', 'Tomiris', 'Ayana',
  'Alikhan', 'Nurlan', 'Daniyar', 'Arman', 'Yerlan', 'Timur', 'Sanzhar', 'Dias', 'Askar', 'Bekzat',
  'Anna', 'Maria', 'Elena', 'Ivan', 'Alexei', 'Dmitry', 'Sofia', 'Amir', 'Ali', 'Lina',
];

const LAST_NAMES = [
  'Akhmetov', 'Bekova', 'Serikbayev', 'Nurlanova', 'Omarov', 'Zhumabekova', 'Kassymov', 'Abenova',
  'Tulegenov', 'Iskakova', 'Sadykov', 'Mukanova', 'Ivanov', 'Petrova', 'Kim', 'Li', 'Smagulov',
  'Yesenova', 'Baimukhanov', 'Utegenova', 'Karimov', 'Alieva', 'Dzhaksybekov', 'Orazova',
];

const CITIES = ['Astana', 'Almaty', 'Shymkent', 'Karaganda', 'Aktobe', 'Pavlodar', 'Oskemen', 'Atyrau'];

export function generateStudents(count, seed = 2026) {
  const random = createRandom(seed);
  const students = [];

  for (let i = 0; i < count; i += 1) {
    const firstName = random.pick(FIRST_NAMES);
    const lastName = random.pick(LAST_NAMES);
    const id = 100000 + i;
    const talent = random.int(55, 95); // «средний уровень» студента

    // 80% активных, 8% в академическом отпуске, 12% выпускников
    const roll = random.next();
    const status = roll < 0.8 ? STATUSES[0] : roll < 0.88 ? STATUSES[1] : STATUSES[2];

    students.push({
      id,
      name: `${firstName} ${lastName}`,
      email: `${firstName}.${lastName}.${id}@studenthub.kz`.toLowerCase(),
      faculty: random.pick(FACULTIES),
      year: random.int(1, 4),
      city: random.pick(CITIES),
      status,
      grades: COURSES.map((course) => ({
        course: course.name,
        credits: course.credits,
        score: Math.max(35, Math.min(100, talent + random.int(-15, 15))),
      })),
    });
  }

  return students;
}
