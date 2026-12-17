import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, Outlet, useNavigate } from "react-router";
import { QueryNotice } from "../../components/QueryNotice";
import { ApiError } from "../../shared/api";
import { authApi } from "./api";

const staffRoles = new Set(["teacher", "tutor", "admin"]);

export function Protected() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const hasToken = Boolean(localStorage.getItem("auth_token"));
  const user = useQuery({
    queryKey: ["current-user"],
    queryFn: authApi.currentUser,
    enabled: hasToken,
    retry: false,
  });

  if (!hasToken || (user.error instanceof ApiError && user.error.status === 401)) {
    return <Navigate to="/login" replace />;
  }

  if (user.isLoading || user.isError) {
    return (
      <main className="main-content">
        <QueryNotice loading={user.isLoading} error={user.error} retry={() => void user.refetch()} />
      </main>
    );
  }

  if (!user.data || !staffRoles.has(user.data.roleId)) {
    return (
      <main className="main-content">
        <section className="panel feature-stack" role="alert">
          <h1>Доступ предоставляется сотрудникам и преподавателям</h1>
          <div>
            <button type="button" className="secondary-button" onClick={() => {
              authApi.logout();
              queryClient.clear();
              void navigate("/login", { replace: true });
            }}>Вернуться ко входу</button>
          </div>
        </section>
      </main>
    );
  }

  return <Outlet context={user.data} />;
}
