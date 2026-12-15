import type { ReactNode } from 'react';

export function PageHeading({
  title,
  description,
  status,
}: {
  title: string;
  description?: string;
  status?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {status}
    </header>
  );
}
