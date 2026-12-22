// Поиск, фильтры и сортировка списка студентов. Чистая функция.
export function filterAndSortStudents(students, { search, faculty, status, sortKey, sortDir }) {
  const query = search.trim().toLowerCase();

  const filtered = students.filter((student) => {
    if (faculty !== 'all' && student.faculty !== faculty) return false;
    if (status !== 'all' && student.status !== status) return false;
    if (query && !student.name.toLowerCase().includes(query) && !student.email.includes(query)) return false;
    return true;
  });

  const direction = sortDir === 'asc' ? 1 : -1;
  return filtered.sort((a, b) => {
    const x = a[sortKey];
    const y = b[sortKey];
    if (typeof x === 'string') return x.localeCompare(y) * direction;
    return (x - y) * direction;
  });
}
