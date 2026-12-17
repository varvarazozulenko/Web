import { ArrowLeft } from "lucide-react";
import { Link, Navigate, Route, Routes } from "react-router";
import { AppLayout } from "../components/AppLayout";
import { Heading } from "../components/Heading";
import { Workload } from "../features/workload/Workload";
import { Attendance } from "../features/attendance/Attendance";
import { Student } from "../features/attendance/Student";
import { Login } from "../features/auth/Login";
import { Register } from "../features/auth/Register";
import { Group } from "../features/auth/Group";
import { Profile } from "../features/auth/Profile";
import { Protected } from "../features/auth/Protected";
import { Statistics } from "../features/analytics/Statistics";
import { Performance } from "../features/analytics/Performance";
import { navigation, workloadPath } from "./routes";

function Pending({
  title,
  unknown = false,
}: {
  title: string;
  unknown?: boolean;
}) {
  return (
    <>
      <Heading title={title} />
      <div className="panel placeholder-panel">
        <p>
          {unknown
            ? "Проверьте адрес или выберите раздел в меню."
            : "Раздел в разработке."}
        </p>
        <Link className="text-action" to={workloadPath}>
          <ArrowLeft size={17} aria-hidden="true" /> К генератору нагрузки
        </Link>
      </div>
    </>
  );
}

const pendingRoutes = navigation
  .flatMap(({ items }) => items)
  .filter(
    ({ path }) =>
      ![workloadPath, "/attendance", "/grades", "/statistics"].includes(path),
  );

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to={workloadPath} replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/profile"
          element={
            <Protected>
              <Profile />
            </Protected>
          }
        />
        <Route
          path="/group"
          element={
            <Protected>
              <Group />
            </Protected>
          }
        />
        <Route
          path={workloadPath}
          element={
            <Protected>
              <Workload />
            </Protected>
          }
        />
        <Route
          path="/attendance"
          element={
            <Protected>
              <Attendance />
            </Protected>
          }
        />
        <Route
          path="/student/:studentId"
          element={
            <Protected>
              <Student />
            </Protected>
          }
        />
        <Route
          path="/statistics"
          element={
            <Protected>
              <Statistics />
            </Protected>
          }
        />
        <Route
          path="/grades"
          element={
            <Protected>
              <Performance />
            </Protected>
          }
        />
        {pendingRoutes.map(({ path, title }) => (
          <Route key={path} path={path} element={<Pending title={title} />} />
        ))}
        <Route
          path="*"
          element={<Pending title="Страница не найдена" unknown />}
        />
      </Route>
    </Routes>
  );
}
