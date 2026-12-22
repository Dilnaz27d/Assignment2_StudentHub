import { memo } from 'react';
import { FACULTIES, STATUSES } from '../lib/constants';

// ПРЕЗЕНТЕР: поиск и фильтры.
function ToolbarComponent({ search, faculty, status, onSearchChange, onFacultyChange, onStatusChange, shown, total }) {
  return (
    <div className="toolbar">
      <input
        className="toolbar__search"
        type="search"
        placeholder="Search by name or email..."
        aria-label="Search students"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
      />
      <select aria-label="Faculty" value={faculty} onChange={(event) => onFacultyChange(event.target.value)}>
        <option value="all">All faculties</option>
        {FACULTIES.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>
      <select aria-label="Status" value={status} onChange={(event) => onStatusChange(event.target.value)}>
        <option value="all">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <span className="toolbar__count">
        Showing <strong>{shown.toLocaleString('en-US')}</strong> of {total.toLocaleString('en-US')}
      </span>
    </div>
  );
}

// ✅ React.memo: не перерисовывается, если поиск и фильтры не изменились (например, при клике по строке).
export const Toolbar = memo(ToolbarComponent);
