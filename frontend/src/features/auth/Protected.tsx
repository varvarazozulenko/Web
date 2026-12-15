import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { authApi } from "./api";
export function Protected({ children }: { children: ReactNode }) {
  return authApi.currentUser() ? (
    <>{children}</>
  ) : (
    <Navigate to="/login" replace />
  );
}
