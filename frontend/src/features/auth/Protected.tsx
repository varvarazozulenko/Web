import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router";
import { authApi } from "./api";
import { ApiError } from "../../shared/api";
export function Protected({ children }: { children: ReactNode }) {
  const hasToken = Boolean(localStorage.getItem("auth_token"));
  const query = useQuery({
    queryKey: ["current-user"],
    queryFn: authApi.currentUser,
    enabled: hasToken,
    retry: false,
  });
  if (
    !hasToken ||
    (query.error instanceof ApiError && query.error.status === 401)
  )
    return <Navigate to="/login" replace />;
  if (query.isLoading)
    return (
      <main className="main-content">
        <p className="hint">Проверка авторизации…</p>
      </main>
    );
  if (query.isError)
    return (
      <main className="main-content">
        <section className="panel error-box" role="alert">
          <p>{query.error.message}</p>
          <button
            className="text-action"
            type="button"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Повторить
          </button>
        </section>
      </main>
    );
  return <>{children}</>;
}
