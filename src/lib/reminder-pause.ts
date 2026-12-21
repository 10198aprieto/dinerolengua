export const REMINDERS_PAUSED_FROM = "2026-12-21";
export const REMINDERS_PAUSED_THROUGH = "2027-01-10";

export function remindersPaused(dateKey: string) {
  return dateKey >= REMINDERS_PAUSED_FROM && dateKey <= REMINDERS_PAUSED_THROUGH;
}

export function madridDate(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}