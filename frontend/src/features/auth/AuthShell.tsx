import type { ReactNode } from "react";
import { Heading } from "../../components/Heading";
export function AuthShell({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-mark">?</div>
        <Heading title={title} description={description} />
        {children}
      </div>
    </div>
  );
}
