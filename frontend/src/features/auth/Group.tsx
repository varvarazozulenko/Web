import { useQuery } from "@tanstack/react-query";
import { attendanceApi } from "../attendance/model";
import { Heading } from "../../components/Heading";

export function Group() {
  const groupsQuery = useQuery({
    queryKey: ["groups"],
    queryFn: ({ signal }) => attendanceApi.groups(signal),
    staleTime: 30_000,
  });
  const groups = groupsQuery.data ?? [];
  const studentsQuery = useQuery({
    queryKey: ["students-all-groups", groups.map((group) => group.id)],
    queryFn: async ({ signal }) =>
      Promise.all(
        groups.map(async (group) => ({
          group,
          students: await attendanceApi.students(group.id, signal),
        })),
      ),
    enabled: groupsQuery.isSuccess,
  });
  const error = groupsQuery.error ?? studentsQuery.error;
  return (
    <>
      <Heading
        title="Учебные группы"
        description="Группы и списки студентов, загруженные с сервера."
      />
      {error && (
        <section className="panel error-box" role="alert">
          <p>{error.message}</p>
          <button
            className="text-action"
            type="button"
            onClick={() =>
              void Promise.all([groupsQuery.refetch(), studentsQuery.refetch()])
            }
          >
            Повторить
          </button>
        </section>
      )}
      {(groupsQuery.isLoading || studentsQuery.isLoading) && (
        <section className="panel">
          <p className="hint">Загрузка групп…</p>
        </section>
      )}
      {groupsQuery.isSuccess && groups.length === 0 && (
        <section className="panel">
          <p className="hint">Группы не найдены.</p>
        </section>
      )}
      {studentsQuery.data?.map(({ group, students }) => (
        <section className="panel group-card" key={group.id}>
          <h2>{group.name}</h2>
          {students.length ? (
            <ul className="group-students">
              {students.map((student) => (
                <li key={student.id}>{student.fullName}</li>
              ))}
            </ul>
          ) : (
            <p className="hint">В группе пока нет студентов.</p>
          )}
        </section>
      ))}
    </>
  );
}
