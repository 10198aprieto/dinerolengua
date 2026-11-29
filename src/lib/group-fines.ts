export type GroupableFine = {
  id: string;
  student_name: string;
  class_name: string;
  amount_cents: number;
  is_paid: boolean;
  occurred_on: string;
};

export function groupFines<T extends GroupableFine>(fines: T[]) {
  const groups = new Map<string, { key: string; student_name: string; paid_cents: number; pending_cents: number; occurred_on: string; fines: T[] }>();
  for (const fine of fines) {
    const name = fine.student_name.normalize("NFC").trim().replace(/\s+/g, " ");
    const key = `${fine.class_name}|${name.toLocaleLowerCase("es")}`;
    const group = groups.get(key) ?? { key, student_name: name, paid_cents: 0, pending_cents: 0, occurred_on: fine.occurred_on, fines: [] };
    if (fine.is_paid) group.paid_cents += fine.amount_cents;
    else group.pending_cents += fine.amount_cents;
    if (fine.occurred_on > group.occurred_on) group.occurred_on = fine.occurred_on;
    group.fines.push(fine);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.pending_cents - a.pending_cents || b.occurred_on.localeCompare(a.occurred_on));
}