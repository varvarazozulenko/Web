import { lazy } from "react";
import { Link, Navigate, Route, Routes } from "react-router";
import { AppLayout } from "../components/AppLayout";
import { Heading } from "../components/Heading";
import { Performance } from "../features/analytics/Performance";
import { Statistics } from "../features/analytics/Statistics";
import { Attendance } from "../features/attendance/Attendance";
import { Student } from "../features/attendance/Student";
import { Group } from "../features/auth/Group";
import { Login } from "../features/auth/Login";
import { Profile } from "../features/auth/Profile";
import { Protected } from "../features/auth/Protected";
import { Workload } from "../features/workload/Workload";
import { workloadPath } from "./routes";

const Documents = lazy(async () => ({ default: (await import("../features/documents/Documents")).Documents }));
const Scripts = lazy(async () => ({ default: (await import("../features/scripts/Scripts")).Scripts }));
const Observations = lazy(async () => ({ default: (await import("../features/comments/Observations")).Observations }));
const Knowledge = lazy(async () => ({ default: (await import("../features/knowledge/Knowledge")).Knowledge }));
const Article = lazy(async () => ({ default: (await import("../features/knowledge/Knowledge")).Article }));

function NotFound() {
  return (
    <>
      <Heading title="Страница не найдена" />
      <div className="panel">
        <Link className="text-action" to={workloadPath}>К генератору нагрузки</Link>
      </div>
    </>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route element={<Protected />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to={workloadPath} replace />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/group" element={<Group />} />
          <Route path={workloadPath} element={<Workload />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/scripts" element={<Scripts />} />
          <Route path="/comments" element={<Observations />} />
          <Route path="/knowledge" element={<Knowledge />} />
          <Route path="/knowledge/:articleId" element={<Article />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/student/:studentId" element={<Student />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/grades" element={<Performance />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
