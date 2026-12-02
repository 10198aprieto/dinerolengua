import { Trophy } from "lucide-react";
import { courseRanking } from "@/lib/course-ranking";
import type { GroupableFine } from "@/lib/group-fines";

const money = (cents: number) => `${(cents / 100).toFixed(2).replace(".", ",")} €`;

export function ClassPodium({ fines, className, loading }: { fines: GroupableFine[]; className: string; loading: boolean }) {
  const ranking = courseRanking(fines, className);
  return (
    <section className="glass-panel mb-8 rounded-3xl p-5 sm:p-7" aria-label={`Top 3 de ${className}`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="flex items-center gap-2 font-display text-2xl font-bold"><Trophy className="size-5 text-primary" />Top 3 de {className}</h2><p className="mt-1 text-sm text-muted-foreground">Total de multas · Curso 2026–2027 · Pagadas y pendientes</p></div>
      </div>
      {loading ? <p className="py-6 text-center text-muted-foreground">Cargando clasificación…</p> : ranking.length === 0 ? <p className="py-6 text-center text-muted-foreground">Todavía no hay multas este curso.</p> : (
        <PodiumSteps ranking={ranking} />
      )}
    </section>
  );
}
export function PodiumSteps({ ranking }: { ranking: Array<{ key: string; name: string; total: number }> }) {
  return (
    <ol className="podium mx-auto grid max-w-xl grid-cols-3 items-end gap-2 sm:gap-5">
      {ranking.map((student, index) => (
        <li key={student.key} className={`podium-place podium-place-${index + 1} flex min-w-0 flex-col text-center`}>
          <p className="mb-2 break-words text-sm font-semibold sm:text-base">{student.name}</p>
          <p className="mb-3 font-display text-lg font-bold sm:text-2xl">{money(student.total)}</p>
          <div className="podium-step flex items-center justify-center rounded-t-md font-display text-3xl font-bold" aria-label={`Puesto ${index + 1}`}>{index + 1}</div>
        </li>
      ))}
    </ol>
  );
}
