import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../layout/AppLayout';
import { StudentsPage } from '../../features/students';
import { Loader } from '../../shared/ui/Loader';

// ✅ ОПТИМИЗАЦИЯ №4 (ленивая загрузка маршрута, React.lazy + Suspense):
// страница Analytics и библиотека Recharts выносятся в отдельный чанк.
// Он скачивается только тогда, когда пользователь открывает /analytics.
const AnalyticsPage = lazy(() =>
  import('../../features/analytics').then((module) => ({ default: module.AnalyticsPage })),
);

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppLayout version="optimized" />}>
        <Route index element={<Navigate to="/students" replace />} />
        <Route path="/students" element={<StudentsPage />} />
        <Route
          path="/analytics"
          element={
            <Suspense fallback={<Loader text="Loading analytics..." />}>
              <AnalyticsPage />
            </Suspense>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/students" replace />} />
    </Routes>
  );
}
