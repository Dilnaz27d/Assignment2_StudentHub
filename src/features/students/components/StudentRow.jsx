import { memo } from 'react';
import { renderCounter } from '../../../shared/perf/renderCounter';

// ПРЕЗЕНТЕР: одна строка таблицы.
//
// ✅ ОПТИМИЗАЦИЯ №1 (React.memo):
// компонент обёрнут в memo, поэтому React пропускает его повторный рендер,
// если props не изменились (student — тот же объект, isSelected — то же значение,
// onSelect — та же функция благодаря useCallback в контейнере).
// При клике по строке перерисовываются только 2 строки: старая и новая выбранная.
function StudentRowComponent({ student, isSelected, onSelect }) {
  renderCounter.rows += 1; // только для замеров

  return (
    <div
      role="row"
      className={`row ${isSelected ? 'row--selected' : ''}`}
      onClick={() => onSelect(student.id)}
    >
      <span className="cell cell--muted">{student.id}</span>
      <span className="cell cell--strong">{student.name}</span>
      <span className="cell cell--muted">{student.email}</span>
      <span className="cell">{student.faculty}</span>
      <span className="cell">{student.year}</span>
      <span className="cell cell--num">{student.gpa.toFixed(2)}</span>
      <span className="cell cell--num">#{student.rank}</span>
      <span className="cell">
        <span className={`badge badge--${student.status.split(' ')[0].toLowerCase()}`}>{student.status}</span>
      </span>
    </div>
  );
}

export const StudentRow = memo(StudentRowComponent);
