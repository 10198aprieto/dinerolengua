import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Coins, WalletCards } from "lucide-react";
import { getStudentByToken } from "@/lib/student-link.functions";
import { studentBadges } from "@/lib/badges";
import { Button } from "@/components/ui/button";

const money = (cents: number) => `${(cents / 100).toFixed(2).replace(".", ",")} €`;

export const Route = createFileRoute("/alumno")({
  head: () => ({
    meta: [
      { title: "Mis multas | La Hucha de Lengua" },
      { name: "description", content: "Tu resumen personal de multas e insignias en La Hucha de Lengua." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Mis multas | La Hucha de Lengua" },
      { property: "og:description", content: "Tu resumen personal de La Hucha de Lengua." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StudentPage,
});

function Message({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return <main className="mx-auto max-w-lg px-4 py-24 text-center"><h1 className="font-display text-3xl font-bold">{title}</h1><p className="mt-2 text-muted-foreground">{text}</p><div className="mt-6 flex justify-center gap-2">{action}<Button asChild variant="outline"><Link to="/">Ir al contador</Link></Button></div></main>;
}

function StudentPage() {
  const loadStudent = useServerFn(getStudentByToken);
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    const stored = window.location.hash.slice(1) || (window as Window & { studentAccessToken?: string }).studentAccessToken || "";
    setToken(stored);
    if (stored) { try { sessionStorage.setItem("student-personal-token", stored); } catch {} }
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  }, []);
  const query = useQuery({ queryKey: ["student-personal", token], queryFn: () => loadStudent({ data: { token: token ?? "" } }), enabled: Boolean(token && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)), retry: false });
  if (token === null || (token && query.isPending && query.fetchStatus !== "idle")) return <main className="mx-auto max-w-lg px-4 py-24 text-center">Cargando tu ficha…</main>;
  if (!query.data) return <Message title="Enlace no válido" text="Abre el enlace personal completo que aparece en tu correo." />;
  const student = query.data;
  const pending = student.fines.filter((f) => !f.is_paid).reduce((s, f) => s + f.amount_cents, 0);
  const paid = student.fines.filter((f) => f.is_paid).reduce((s, f) => s + f.amount_cents, 0);
  const badges = studentBadges(student.fines, new Date().toISOString().slice(0, 10));
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link to="/" className="mb-8 inline-flex items-center gap-3"><img src="/android-chrome-512x512.png" alt="Logo de La Hucha de Lengua" width={48} height={48} className="size-12 rounded-md" /><span className="font-display text-lg font-bold">La Hucha de Lengua</span></Link>
        <div className="hero-in mb-7"><p className="mb-1 text-sm font-semibold text-primary">TU FICHA · {student.class_name}</p><h1 className="break-words font-display text-3xl font-bold sm:text-4xl">Hola, {student.full_name}</h1></div>
        <section className="mb-6 grid gap-3 sm:grid-cols-3">
          <Stat icon={<WalletCards />} label="Debes" value={money(pending)} />
          <Stat icon={<Check />} label="Pagado" value={money(paid)} />
          <Stat icon={<Coins />} label="Multas" value={String(student.fines.length)} />
        </section>
        <section className="glass-panel mb-6 rounded-3xl p-5">
          <h2 className="mb-3 font-display text-xl font-bold">Tus insignias</h2>
          {badges.length === 0 ? <p className="text-sm text-muted-foreground">Aún no tienes insignias. Pasa una semana sin multas o paga todo lo que debes para ganar una.</p> : (
            <ul className="flex flex-wrap gap-2">{badges.map((b) => <li key={b.id} className="glass-chip badge-pop rounded-full px-4 py-2 text-sm font-semibold" title={b.hint}><span aria-hidden="true">{b.emoji}</span> {b.label}</li>)}</ul>
          )}
        </section>
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Tus multas</h2>
          {student.fines.length === 0 ? <p className="text-muted-foreground">No tienes multas. ¡Sigue así!</p> : (
            <div className="stagger space-y-2">{student.fines.map((f) => (
              <div key={f.id} className="record-row flex items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-3">
                <span className="text-sm text-muted-foreground">{new Date(`${f.occurred_on}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}</span>
                <span className="font-display text-lg font-bold">{money(f.amount_cents)}</span>
                <span className="text-sm font-medium">{f.is_paid ? "Pagada" : "Pendiente"}</span>
              </div>
            ))}</div>
          )}
        </section>
      </div>
    </main>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="summary-card flex items-center gap-4 rounded-md border border-border bg-card p-4"><div className="summary-icon summary-icon-primary flex size-11 shrink-0 items-center justify-center rounded-md">{icon}</div><div><p className="text-xs font-semibold uppercase text-muted-foreground">{label}</p><p className="font-display text-2xl font-bold">{value}</p></div></div>;
}
