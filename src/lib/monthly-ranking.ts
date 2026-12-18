import { groupFines, type GroupableFine } from "./group-fines";

export const COURSE_MONTHS = Array.from({ length: 12 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 8 + i, 1));
  return date.toISOString().slice(0, 7);
});

export function monthlyRanking(fines: GroupableFine[], className: string, month: string) {
  return groupFines(fines.filter((fine) => fine.class_name === className && fine.occurred_on.slice(0, 7) === month))
    .map((group) => ({ key: group.key, name: group.student_name, total: group.paid_cents + group.pending_cents }))
    .filter((student) => student.total > 0)
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "es"))
    .slice(0, 3);
}

export function defaultMonth(today: string) {
  const month = today.slice(0, 7);
  const first = COURSE_MONTHS[0] ?? "2026-09";
  const last = COURSE_MONTHS[COURSE_MONTHS.length - 1] ?? "2027-08";
  return month < first ? first : month > last ? last : month;
}
