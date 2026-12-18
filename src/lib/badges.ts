export type BadgeFine = { amount_cents: number; is_paid: boolean; occurred_on: string };
export type Badge = { id: "puntual" | "semana-limpia" | "mes-limpio"; label: string; emoji: string; hint: string };

const daysBetween = (from: string, to: string) => Math.floor((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

/** Badges reward good behaviour of one student, given all of that student's fines and today's date (YYYY-MM-DD). */
export function studentBadges(fines: BadgeFine[], today: string): Badge[] {
  const first = fines[0];
  if (!first) return [];
  const last = fines.reduce((max, fine) => (fine.occurred_on > max ? fine.occurred_on : max), first.occurred_on);
  const quiet = daysBetween(last, today);
  const badges: Badge[] = [];
  if (fines.every((fine) => fine.is_paid)) badges.push({ id: "puntual", label: "Pagador puntual", emoji: "💰", hint: "No debe nada" });
  if (quiet >= 30) badges.push({ id: "mes-limpio", label: "Mes limpio", emoji: "🌟", hint: "30 días sin multas" });
  else if (quiet >= 7) badges.push({ id: "semana-limpia", label: "Semana limpia", emoji: "✨", hint: "7 días sin multas" });
  return badges;
}
