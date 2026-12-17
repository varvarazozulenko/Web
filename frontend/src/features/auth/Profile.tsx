import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useOutletContext } from "react-router";
import { Heading } from "../../components/Heading";
import { authApi, type User } from "./api";

const roles: Record<string, string> = {
  admin: "Администратор",
  teacher: "Преподаватель",
  tutor: "Наставник",
};

export function Profile() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useOutletContext<User>();

  return (
    <>
      <Heading title="Личный профиль" />
      <section className="panel profile-card">
        <div className="avatar" aria-hidden="true">
          {user.fullName.split(" ").map((part) => part[0]).join("").slice(0, 2)}
        </div>
        <dl>
          <dt>ФИО</dt>
          <dd>{user.fullName}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          <dt>Роль</dt>
          <dd>{roles[user.roleId]}</dd>
        </dl>
        <button className="primary-button" type="button" onClick={() => {
          authApi.logout();
          queryClient.clear();
          void navigate("/login", { replace: true });
        }}>Выйти</button>
      </section>
    </>
  );
}
