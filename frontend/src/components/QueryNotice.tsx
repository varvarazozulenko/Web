export function QueryNotice({
  loading,
  error,
  retry,
}: {
  loading: boolean;
  error: Error | null;
  retry: () => void;
}) {
  if (loading) return <p className="hint" role="status">Загрузка…</p>;
  if (!error) return null;

  return (
    <div className="error-box" role="alert">
      <span>{error.message}</span>{" "}
      <button className="text-action" type="button" onClick={retry}>Повторить</button>
    </div>
  );
}
