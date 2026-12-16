import { useQuery } from "@tanstack/react-query";
import { Navigate, useNavigate } from "react-router";
import { authApi } from "./api";
import { Heading } from "../../components/Heading";
import { ApiError } from "../../shared/api";

export function Profile() {
  const navigate = useNavigate();
  const userQuery = useQuery({
    queryKey: ["current-user"],
    queryFn: authApi.currentUser,
    retry: false,
  });
  if (
    !localStorage.getItem("auth_token") ||
    (userQuery.error instanceof ApiError && userQuery.error.status === 401)
  )
    return <Navigate to="/login" replace />;
  if (userQuery.isError && !userQuery.data)
    return (
      <>
        <Heading title="Личный профиль" />
        <section className="panel error-box" role="alert">
          <p>{userQuery.error.message}</p>
          <button
            className="text-action"
            type="button"
            disabled={userQuery.isFetching}
            onClick={() => void userQuery.refetch()}
          >
            Повторить
          </button>
        </section>
      </>
    );
  if (userQuery.isLoading || !userQuery.data)
    return <p className="hint">Загрузка профиля…</p>;
  const user = userQuery.data;
  return (
    <>
      <Heading
        title="Личный профиль"
        description="Данные авторизованного пользователя."
      />
      {userQuery.isError && (
        <section className="error-box" role="alert">
          <p>{userQuery.error.message}</p>
          <button
            className="text-action"
            type="button"
            disabled={userQuery.isFetching}
            onClick={() => void userQuery.refetch()}
          >
            Повторить
          </button>
        </section>
      )}
      <section className="panel profile-card">
        <div className="avatar">
          {user.fullName
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)}
        </div>
        <dl>
          <dt>ФИО</dt>
          <dd>{user.fullName}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          <dt>Роль</dt>
          <dd>{user.roleId}</dd>
        </dl>
        <button
          className="primary-button"
          type="button"
          onClick={() => {
            authApi.logout();
            void navigate("/login");
          }}
        >
          Выйти
        </button>
      </section>
    </>
  );
}
