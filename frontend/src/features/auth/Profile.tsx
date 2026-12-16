import { useQuery } from "@tanstack/react-query";
import { Navigate, useNavigate } from "react-router";
import { authApi } from "./api";
import { Heading } from "../../components/Heading";
export function Profile() {
  const navigate = useNavigate();
  const user = authApi.currentUser();
  if (!user) return <Navigate to="/login" replace />;
  const group = useQuery({
    queryKey: ["my-group", user.groupId],
    queryFn: () => authApi.group(user),
  });
  return (
    <>
      <Heading
        title="Личный профиль"
        description="Данные авторизованного пользователя."
      />
      <section className="panel profile-card">
        <div className="avatar">
          {user.fullName
            .split(" ")
            .map((x) => x[0])
            .join("")
            .slice(0, 2)}
        </div>
        <dl>
          <dt>ФИО</dt>
          <dd>{user.fullName}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          <dt>Группа</dt>
          <dd>{group.data?.group?.name || "Загрузка…"}</dd>
        </dl>
        <button
          className="primary-button"
          onClick={() => {
            authApi.logout();
            navigate("/login");
          }}
        >
          Выйти
        </button>
      </section>
    </>
  );
}
