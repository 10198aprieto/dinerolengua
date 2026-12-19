import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { PodiumSteps } from "@/components/class-podium";
import { COURSE_MONTHS, defaultMonth, monthlyRanking } from "@/lib/monthly-ranking";

export const Route = createFileRoute("/podio")({
  head: () => ({
    meta: [
      { title: "Ranking mensual | La Hucha de Lengua" },
      { name: "description", content: "Top 3 de cada clase en multas de Lengua, mes a mes." },
      { property: "og:title", content: "Ranking mensual | La Hucha de Lengua" },
      { property: "og:description", content: "Cada mes, un podio nuevo por clase." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PodioPage,
});

const classes = ["3ºA", "4ºA", "4ºB", "4ºC"] as const;
const monthLabel = (month: string) => new Date(`${month}-15T12:00:00`).toLocaleDateString("es-ES", { month: "long", year: "numeric" });

function PodioPage() {
  const [fines, setFines] = useState<Tables<"fines">[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => defaultMonth(new Date().toISOString().slice(0, 10)));
  const [activeClass, setActiveClass] = useState<(typeof classes)[number]>("4ºA");
  useEffect(() => {
    void supabase.from("fines").select("*").then(({ data, error }) => { setFines(data ?? []); setError(Boolean(error)); setLoading(false); }, () => { setError(true); setLoading(false); });
  }, []);
  const ranking = monthlyRanking(fines, activeClass, month);
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link to="/" className="mb-8 inline-flex items-center gap-3"><img src="/android-chrome-512x512.png" alt="Logo de La Hucha de Lengua" width={48} height={48} className="size-12 rounded-md" /><span className="font-display text-lg font-bold">La Hucha de Lengua</span></Link>
        <div className="hero-in mb-7"><p className="mb-1 text-sm font-semibold text-primary">COMPETICIÓN NUEVA CADA MES</p><h1 className="font-display text-3xl font-bold sm:text-4xl">Ranking mensual</h1></div>
        <div className="glass-panel mb-4 grid grid-cols-2 gap-2 rounded-2xl p-1.5 sm:grid-cols-4">
          {classes.map((c) => <Button key={c} variant={activeClass === c ? "default" : "ghost"} className="h-11" onClick={() => setActiveClass(c)}>{c}</Button>)}
        </div>
        <label className="mb-6 flex items-center gap-3 text-sm font-medium"><CalendarDays className="size-4 text-primary" />Mes
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="h-10 rounded-md border border-input bg-card px-3 capitalize">
            {COURSE_MONTHS.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        </label>
        <section className="glass-panel rounded-3xl p-5 sm:p-7" aria-label={`Top 3 de ${activeClass} en ${monthLabel(month)}`}>
          <h2 className="mb-1 flex items-center gap-2 font-display text-2xl font-bold"><Trophy className="size-5 text-primary" />Top 3 de {activeClass}</h2>
          <p className="mb-6 text-sm capitalize text-muted-foreground">{monthLabel(month)} · pagadas y pendientes</p>
          {error ? <p className="py-6 text-center text-muted-foreground">No se pudo cargar la clasificación. Vuelve a intentarlo más tarde.</p> : loading ? <p className="py-6 text-center text-muted-foreground">Cargando clasificación…</p> : ranking.length === 0 ? <p className="py-6 text-center text-muted-foreground">Nadie tiene multas este mes. ¡Mes limpio!</p> : <PodiumSteps ranking={ranking} />}
        </section>
      </div>
    </main>
  );
}
