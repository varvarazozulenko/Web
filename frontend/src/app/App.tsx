import { ArrowLeft } from 'lucide-react';
import { Link, Navigate, Route, Routes } from 'react-router';
import { AppLayout } from '../components/AppLayout';
import { Heading } from '../components/Heading';
import { Workload } from '../features/workload/Workload';
import { navigation, workloadPath } from './routes';
import { Attendance } from '../features/attendance/Attendance';
import { Student } from '../features/attendance/Student';
import { Login } from '../features/auth/Login';
import { Register } from '../features/auth/Register';
import { Group } from '../features/auth/Group';
import { Profile } from '../features/auth/Profile';
import { Protected } from '../features/auth/Protected';
import { Statistics } from '../features/analytics/Statistics';
import { Performance } from '../features/analytics/Performance';

function Pending({ title, unknown = false }: { title: string; unknown?: boolean }) {
  return (
    <>
      <Heading title={title} />
      <div className="panel placeholder-panel">
        <p>{unknown ? 'РџСЂРѕРІРµСЂСЊС‚Рµ Р°РґСЂРµСЃ РёР»Рё РІС‹Р±РµСЂРёС‚Рµ СЂР°Р·РґРµР» РІ РјРµРЅСЋ.' : 'Р Р°Р·РґРµР» РІ СЂР°Р·СЂР°Р±РѕС‚РєРµ.'}</p>
        <Link className="text-action" to={workloadPath}>
          <ArrowLeft size={17} aria-hidden="true" /> Рљ РіРµРЅРµСЂР°С‚РѕСЂСѓ РЅР°РіСЂСѓР·РєРё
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
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/group" element={<Protected><Group /></Protected>} />
        <Route path={workloadPath} element={<Workload apiBase={import.meta.env.VITE_WORKLOAD_API_BASE} />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/student/:studentId" element={<Student />} />
        <Route path="/statistics" element={<Statistics />} />
        <Route path="/grades" element={<Performance />} />
        {pendingRoutes.map(({ path, title }) => (
          <Route key={path} path={path} element={<Pending title={title} />} />
        ))}
        <Route path="*" element={<Pending title="РЎС‚СЂР°РЅРёС†Р° РЅРµ РЅР°Р№РґРµРЅР°" unknown />} />
      </Route>
    </Routes>
  );
}


