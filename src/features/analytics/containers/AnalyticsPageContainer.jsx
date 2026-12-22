import { useMemo } from 'react';
import { STUDENTS, calculateGpa, FACULTIES, STATUSES } from '../../students';
import { buildChartData } from '../lib/buildChartData';
import { GpaByFacultyChart, GpaHistogram, StatusByYearChart } from '../components/Charts';

// КОНТЕЙНЕР: страница аналитики с графиками.
export function AnalyticsPageContainer() {
  // useMemo: данные для графиков считаются один раз при открытии страницы.
  const data = useMemo(
    () => buildChartData(STUDENTS, { calculateGpa, faculties: FACULTIES, statuses: STATUSES }),
    [],
  );

  return (
    <div className="page">
      <h1 className="page__title">Analytics</h1>
      <div className="grid-2">
        <GpaByFacultyChart data={data.byFaculty} />
        <StatusByYearChart data={data.byYear} statuses={STATUSES} />
      </div>
      <GpaHistogram data={data.histogram} />
    </div>
  );
}
