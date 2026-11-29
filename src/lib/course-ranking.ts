import { groupFines, type GroupableFine } from "./group-fines";

export function courseRanking(fines: GroupableFine[], className: string, startYear = 2026) {
  const start = `${startYear}-09-01`;
  const end = `${startYear + 1}-09-01`;
  return groupFines(fines.filter((fine) => fine.class_name === className && fine.occurred_on >= start && fine.occurred_on < end))
    .map((group) => ({ key: group.key, name: group.student_name, total: group.paid_cents + group.pending_cents }))
    .filter((student) => student.total > 0)
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "es"))
    .slice(0, 3);
}