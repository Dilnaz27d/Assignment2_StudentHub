import { memo } from 'react';
// ПРЕЗЕНТЕР: сводные показатели по выбранным студентам.
function StatsBarComponent({ stats }) {
  return (
    <div className="stats">
      <div className="stat">
        <p className="stat__label">Students</p>
        <p className="stat__value">{stats.total.toLocaleString('en-US')}</p>
      </div>
      <div className="stat">
        <p className="stat__label">Average GPA</p>
        <p className="stat__value">{stats.avgGpa.toFixed(2)}</p>
      </div>
      <div className="stat">
        <p className="stat__label">Excellent (GPA ≥ 3.67)</p>
        <p className="stat__value">{stats.excellent.toLocaleString('en-US')}</p>
      </div>
      <div className="stat stat--wide">
        <p className="stat__label">Average GPA by faculty</p>
        <ul className="stat__faculties">
          {stats.byFaculty.map((f) => (
            <li key={f.faculty}>
              <span>{f.faculty}</span>
              <strong>{f.count ? f.avgGpa.toFixed(2) : '—'}</strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ✅ React.memo: перерисовывается только при новых stats (они из useMemo).
export const StatsBar = memo(StatsBarComponent);
