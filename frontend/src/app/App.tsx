import { ArrowLeft } from 'lucide-react';
import { Link, Navigate, Route, Routes } from 'react-router';
import { AppLayout } from '../components/AppLayout';
import { PageHeading } from '../components/PageHeading';
import { WorkloadPage } from '../features/workload/WorkloadPage';
import { navigation, workloadPath } from './routes';
import { AttendancePage } from '../features/attendance/AttendancePage';
import { StudentPage } from '../features/attendance/StudentPage';

function PendingPage({ title, unknown = false }: { title: string; unknown?: boolean }) {
  return (
    <>
      <PageHeading title={title} />
      <div className="panel placeholder-panel">
        <p>{unknown ? 'Проверьте адрес или выберите раздел в меню.' : 'Раздел в разработке.'}</p>
        <Link className="text-action" to={workloadPath}>
          <ArrowLeft size={17} aria-hidden="true" /> К генератору нагрузки
        </Link>
      </div>
    </>
  );
}

const pendingRoutes = navigation.flatMap(({ items }) => items).filter(({ path }) => path !== workloadPath && path !== '/attendance');

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to={workloadPath} replace />} />
        <Route path={workloadPath} element={<WorkloadPage apiBase={import.meta.env.VITE_WORKLOAD_API_BASE} />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/student/:studentId" element={<StudentPage />} />
        {pendingRoutes.map(({ path, title }) => (
          <Route key={path} path={path} element={<PendingPage title={title} />} />
        ))}
        <Route path="*" element={<PendingPage title="Страница не найдена" unknown />} />
      </Route>
    </Routes>
  );
}
