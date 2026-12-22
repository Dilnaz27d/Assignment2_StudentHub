import { useCallback, useMemo, useState } from 'react';
import { STUDENTS } from '../data/students';
import { addGpaAndRank } from '../lib/ranking';
import { filterAndSortStudents } from '../lib/filterStudents';
import { calculateStats } from '../lib/facultyStats';
import { Toolbar } from '../components/Toolbar';
import { StatsBar } from '../components/StatsBar';
import { StudentTable } from '../components/StudentTable';
import { StudentDetails } from '../components/StudentDetails';
import { ExportButton } from '../components/ExportButton';
import { Card } from '../../../shared/ui/Card';

// КОНТЕЙНЕР: страница студентов (оптимизированная версия).
export function StudentsPageContainer() {
  const [search, setSearch] = useState('');
  const [faculty, setFaculty] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState({ key: 'rank', dir: 'asc' });
  const [selectedId, setSelectedId] = useState(null);

  // ✅ ОПТИМИЗАЦИЯ №2 (useMemo): каждое вычисление выполняется только тогда,
  // когда меняются его входные данные (массив зависимостей).
  const enriched = useMemo(() => addGpaAndRank(STUDENTS), []); // один раз за жизнь страницы
  const visible = useMemo(
    () => filterAndSortStudents(enriched, { search, faculty, status, sortKey: sort.key, sortDir: sort.dir }),
    [enriched, search, faculty, status, sort],
  );
  const stats = useMemo(() => calculateStats(visible), [visible]);
  const selected = useMemo(() => enriched.find((s) => s.id === selectedId), [enriched, selectedId]);

  // ✅ ОПТИМИЗАЦИЯ №1 (useCallback): ссылки на обработчики не меняются между
  // рендерами, поэтому memo-компоненты (строки, заголовок) не перерисовываются зря.
  const handleSelect = useCallback((id) => setSelectedId(id), []);
  const handleSort = useCallback((key) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'gpa' ? 'desc' : 'asc' },
    );
  }, []);

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">Students</h1>
          <p className="muted">Optimized version · React.memo, useMemo, useCallback, react-window, lazy loading</p>
        </div>
        <ExportButton students={visible} />
      </div>

      <StatsBar stats={stats} />

      <div className="layout-2">
        <Card>
          <Toolbar
            search={search}
            faculty={faculty}
            status={status}
            onSearchChange={setSearch}
            onFacultyChange={setFaculty}
            onStatusChange={setStatus}
            shown={visible.length}
            total={STUDENTS.length}
          />
          <StudentTable
            students={visible}
            selectedId={selectedId}
            onSelect={handleSelect}
            sortKey={sort.key}
            sortDir={sort.dir}
            onSort={handleSort}
          />
        </Card>
        <StudentDetails student={selected} />
      </div>
    </div>
  );
}
