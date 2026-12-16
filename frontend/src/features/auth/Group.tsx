import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router";
import { authApi } from "./api";
import { Heading } from "../../components/Heading";
export function Group() {
  const user = authApi.currentUser();
  if (!user) return <Navigate to="/login" replace />;
  const query = useQuery({
    queryKey: ["my-group", user.groupId],
    queryFn: () => authApi.group(user),
  });
  return (
    <>
      <Heading
        title="Моя группа"
        description="Студенты группы, связанной с профилем."
      />
      <section className="panel group-card">
        <h2>{query.data?.group?.name || "Загрузка?"}</h2>
        <ul className="group-students">
          {query.data?.students.map((student) => (
            <li key={student.id}>{student.fullName}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
