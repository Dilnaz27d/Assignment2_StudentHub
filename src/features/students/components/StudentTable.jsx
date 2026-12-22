import { memo, useEffect } from 'react';
import { List } from 'react-window';
import { TableHeader } from './TableHeader';
import { StudentRow } from './StudentRow';
import { ROW_HEIGHT, TABLE_HEIGHT } from '../lib/constants';

// Одна «виртуальная» строка: react-window передаёт index и style (позицию строки).
// style ставится на обёртку, а в memo-строку передаются только стабильные props.
function VirtualRow({ index, style, students, selectedId, onSelect }) {
  const student = students[index];
  return (
    <div style={style}>
      <StudentRow student={student} isSelected={student.id === selectedId} onSelect={onSelect} />
    </div>
  );
}

// ПРЕЗЕНТЕР: таблица студентов.
//
// ✅ ОПТИМИЗАЦИЯ №3 (виртуализация списка, react-window):
// в DOM находятся только видимые строки (~13) и несколько запасных (overscan),
// а не все 5 000. При прокрутке react-window подставляет нужные строки.
function StudentTableComponent({ students, selectedId, onSelect, sortKey, sortDir, onSort }) {
  useEffect(() => {
    performance.mark('table-mounted'); // метка для замера первого рендера
  }, []);

  return (
    <div className="table" role="table" aria-rowcount={students.length}>
      <TableHeader sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
      {students.length === 0 ? (
        <p className="empty" style={{ height: TABLE_HEIGHT }}>
          No students match the filters.
        </p>
      ) : (
        <List
          className="table__body"
          style={{ height: TABLE_HEIGHT }}
          rowComponent={VirtualRow}
          rowCount={students.length}
          rowHeight={ROW_HEIGHT}
          rowProps={{ students, selectedId, onSelect }}
          rowKey={(index, data) => data.students[index].id}
          overscanCount={5}
        />
      )}
    </div>
  );
}

export const StudentTable = memo(StudentTableComponent);
