import { memo } from 'react';
import { COLUMNS } from '../lib/constants';

// ПРЕЗЕНТЕР: заголовок таблицы. Клик по колонке меняет сортировку.
function TableHeaderComponent({ sortKey, sortDir, onSort }) {
  return (
    <div className="row row--head" role="row">
      {COLUMNS.map((column) => (
        <button
          key={column.key}
          type="button"
          role="columnheader"
          className={`cell cell--head ${sortKey === column.key ? 'cell--sorted' : ''}`}
          onClick={() => onSort(column.key)}
        >
          {column.label}
          {sortKey === column.key && <span aria-hidden="true">{sortDir === 'asc' ? ' ▲' : ' ▼'}</span>}
        </button>
      ))}
    </div>
  );
}

// ✅ React.memo: заголовок меняется только при смене сортировки.
export const TableHeader = memo(TableHeaderComponent);
