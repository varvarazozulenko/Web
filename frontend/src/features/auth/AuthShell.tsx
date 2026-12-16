import type { ReactNode } from "react";
import { GraduationCap } from "lucide-react";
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
        <div className="auth-mark">
          <GraduationCap size={20} aria-hidden="true" />
        </div>
        <Heading title={title} description={description} />
        {children}
      </div>
    </div>
  );
}
