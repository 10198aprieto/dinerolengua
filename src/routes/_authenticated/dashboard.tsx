import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, ChevronRight, Coins, LogOut, Mail, Pencil, Plus, Trash2, UserRound, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
const logoUrl = "/android-chrome-512x512.png";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { sendStudentReminder } from "@/lib/student-reminder.functions";
import { PiggyCelebration, type PiggyCelebrationHandle } from "@/components/piggy-celebration";
import { shouldCelebrateSave } from "@/lib/coin-timeline";
import { bulkFinePayloads, quickFinePayload, QUICK_FINE_CENTS } from "@/lib/quick-fine";
import { groupFines } from "@/lib/group-fines";
import { studentBadges } from "@/lib/badges";
import { studentLink } from "@/lib/reminder-email";
import { Link } from "@tanstack/react-router";
import { ClassPodium } from "@/components/class-podium";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Panel | La Hucha de Lengua" },
      { name: "description", content: "Panel privado para gestionar las multas de Lengua de 4.º A, 4.º B y 4.º C." },
      { property: "og:title", content: "Panel | La Hucha de Lengua" },
      { property: "og:description", content: "Control privado de las multas de Lengua." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

type Fine = Tables<"fines">;
type Student = Tables<"students">;
type ClassName = "3ºA" | "4ºA" | "4ºB" | "4ºC";
const classes: ClassName[] = ["3ºA", "4ºA", "4ºB", "4ºC"];
const money = (cents: number) => `${(cents / 100).toFixed(2).replace(".", ",")} €`;

function Dashboard() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const [fines, setFines] = useState<Fine[]>([]);
  const [profileName, setProfileName] = useState("Profesor");
  const [activeClass, setActiveClass] = useState<ClassName>("4ºA");
  const [status, setStatus] = useState<"all" | "paid" | "pending">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [editing, setEditing] = useState<Fine | null>(null);
  const [loading, setLoading] = useState(true);
  const celebration = useRef<PiggyCelebrationHandle | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentsOpen, setStudentsOpen] = useState(false);
  const [allowedClasses, setAllowedClasses] = useState<ClassName[]>([]);
  const [quickBusy, setQuickBusy] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkIds, setBulkIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [detailKey, setDetailKey] = useState<string | null>(null);

  async function saveStudentEmail(student: Student, email: string) {
    const value = email.trim() || null;
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      toast.error("Correo no válido");
      return;
    }
    const { error } = await supabase.from("students").update({ email: value }).eq("id", student.id);
    if (error) {
      toast.error("No se pudo guardar el correo");
      return;
    }
    setStudents((prev) => prev.map((s) => (s.id === student.id ? { ...s, email: value } : s)));
    toast.success(`Correo de ${student.full_name} guardado`);
  }
  async function sendReminder(student: Student) {
    if (!student.email) {
      toast.error("Este alumno no tiene correo guardado");
      return;
    }
    try {
      const result = await sendStudentReminder({ data: { studentId: student.id } });
      toast.success(`Recordatorio enviado a ${student.full_name} (${money(result.owed)})`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo enviar el recordatorio");
    }
  }
  async function addQuickFine(student: Student) {
    if (quickBusy) return;
    setQuickBusy(student.id);
    celebration.current?.prepare();
    const { error } = await supabase.from("fines").insert(quickFinePayload(user.id, student, new Date().toISOString().slice(0, 10)));
    setQuickBusy(null);
    if (error) {
      toast.error("No se pudo añadir la multa");
      return;
    }
    toast.success(`Añadidos ${money(QUICK_FINE_CENTS)} a ${student.full_name}`);
    celebration.current?.play(`Multa de ${money(QUICK_FINE_CENTS)} para ${student.full_name}`);
    await loadData();
  }
  async function loadData() {
    const [{ data: fineRows, error }, { data: profile }, { data: studentRows }, { data: roleRows }] = await Promise.all([
      supabase.from("fines").select("*").order("occurred_on", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
      supabase.from("students").select("*").order("full_name"),
      supabase.from("user_roles").select("role, class_name").eq("user_id", user.id),
    ]);
    if (error) toast.error("No se pudieron cargar los registros");
    setFines(fineRows ?? []);
    setStudents(studentRows ?? []);
    const roles = roleRows ?? [];
    const allowed = roles.some((r) => r.role === "teacher")
      ? classes
      : classes.filter((c) => roles.some((r) => r.role === "delegate" && r.class_name === c));
    setAllowedClasses(allowed);
    const firstAllowed = allowed[0];
    if (firstAllowed && !allowed.includes(activeClass)) setActiveClass(firstAllowed);
    if (profile?.display_name) setProfileName(profile.display_name);
    else await supabase.from("profiles").upsert({ id: user.id, display_name: "Profesor" });
    setLoading(false);
  }

  useEffect(() => { void loadData(); }, []);

  const classFines = fines.filter((fine) => fine.class_name === activeClass);
  const visibleFines = classFines.filter((fine) => status === "all" || (status === "paid" ? fine.is_paid : !fine.is_paid));
  const groupedFines = groupFines(visibleFines);
  const detailGroup = groupFines(classFines).find((group) => group.key === detailKey);
  const totals = useMemo(() => {
    const paid = classFines.filter((fine) => fine.is_paid).reduce((sum, fine) => sum + fine.amount_cents, 0);
    const pending = classFines.filter((fine) => !fine.is_paid).reduce((sum, fine) => sum + fine.amount_cents, 0);
    return { paid, pending, total: paid + pending };
  }, [classFines]);

  async function saveBulk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (bulkBusy) return;
    const selected = students.filter((student) => student.class_name === activeClass && bulkIds.includes(student.id));
    const form = new FormData(event.currentTarget);
    const cents = Math.round(Number(String(form.get("bulk_amount") ?? "").replace(",", ".")) * 100);
    if (!selected.length) { toast.error("Selecciona al menos un alumno"); return; }
    if (!Number.isFinite(cents) || cents <= 0 || cents > 100000) { toast.error("Escribe un importe válido (máx. 1000 €)"); return; }
    setBulkBusy(true); celebration.current?.prepare();
    try {
      const rows = bulkFinePayloads(user.id, selected, cents, String(form.get("bulk_date")), String(form.get("bulk_notes") ?? "").trim() || null);
      const { error } = await supabase.from("fines").insert(rows);
      if (error) { toast.error("No se pudieron añadir las multas; no se ha guardado ninguna"); return; }
      setBulkOpen(false); setBulkIds([]);
      toast.success(`${selected.length} multas añadidas`);
      celebration.current?.play(`${selected.length} multas añadidas con éxito`);
      await loadData();
    } finally { setBulkBusy(false); }
  }

  async function ensureStudent(name: string, className: ClassName) {
    const existing = students.find((s) => s.class_name === className && s.full_name.toLowerCase() === name.toLowerCase());
    if (existing) return existing.id;
    const { data, error } = await supabase.from("students").insert({ teacher_id: user.id, class_name: className, full_name: name }).select("id").single();
    if (error) {
      const { data: found } = await supabase.from("students").select("id").eq("class_name", className).ilike("full_name", name).maybeSingle();
      return found?.id ?? null;
    }
    return data.id;
  }

  async function saveFine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const studentName = String(form.get("student_name") ?? "").trim();
    if (!studentName) { toast.error("Elige o escribe un alumno"); return; }
    const amountCents = Math.round(Number(String(form.get("amount_euros") ?? "").replace(",", ".")) * 100);
    if (!Number.isFinite(amountCents) || amountCents <= 0 || amountCents > 100000) { toast.error("Escribe un importe válido en euros (máx. 1000 €)"); return; }
    celebration.current?.prepare();
    const studentId = await ensureStudent(studentName, activeClass);
    const payload = {
      teacher_id: user.id,
      class_name: activeClass,
      student_name: studentName,
      student_id: studentId,
      amount_cents: amountCents,
      occurred_on: String(form.get("occurred_on")),
      is_paid: form.get("is_paid") === "on",
      notes: String(form.get("notes") ?? "").trim() || null,
    };
    const wasEditing = Boolean(editing);
    const result = editing
      ? await supabase.from("fines").update(payload).eq("id", editing.id)
      : await supabase.from("fines").insert(payload);
    if (result.error) {
      toast.error("No se pudo guardar la multa");
      return;
    }
    toast.success(wasEditing ? "Multa actualizada" : "Multa añadida");
    setDialogOpen(false);
    setEditing(null);
    if (shouldCelebrateSave(!result.error, wasEditing ? "edit" : "create")) celebration.current?.play();
    await loadData();
  }

  async function togglePaid(fine: Fine) {
    const paying = !fine.is_paid;
    if (paying) celebration.current?.prepare();
    const { error } = await supabase.from("fines").update({ is_paid: paying }).eq("id", fine.id);
    if (error) {
      toast.error("No se pudo cambiar el estado");
      return;
    }
    if (paying) celebration.current?.play(`Deuda de ${fine.student_name} pagada con éxito`);
    else toast.success("Multa marcada como pendiente");
    await loadData();
  }

  async function removeFine(fine: Fine) {
    if (!window.confirm(`¿Eliminar la multa de ${fine.student_name}?`)) return;
    const { error } = await supabase.from("fines").delete().eq("id", fine.id);
    if (error) {
      toast.error("No se pudo eliminar");
      return;
    }
    toast.success("Multa eliminada");
    await loadData();
  }

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/", replace: true });
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const displayName = String(form.get("display_name") ?? "").trim();
    const { error } = await supabase.from("profiles").upsert({ id: user.id, display_name: displayName });
    if (error) {
      toast.error("No se pudo guardar el perfil");
      return;
    }
    setProfileName(displayName);
    setProfileOpen(false);
    toast.success("Perfil actualizado");
  }

  function openCreate() { setEditing(null); setDialogOpen(true); }
  function openEdit(fine: Fine) { setDetailKey(null); setEditing(fine); setActiveClass(fine.class_name as ClassName); setDialogOpen(true); }

  return (
    <main className="min-h-screen bg-background">
      <header className="glass-bar sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src={logoUrl} alt="Logo de La Hucha de Lengua" width={64} height={64} className="size-16 shrink-0 rounded-md object-contain" />
            <div><p className="font-display text-lg font-bold leading-tight">La Hucha de Lengua</p><p className="text-xs text-muted-foreground">CENTRO CULTURAL VALLISOLETANO · 3.º y 4.º ESO</p></div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" className="hidden sm:inline-flex" onClick={() => setProfileOpen(true)}><UserRound />{profileName}</Button>
            <Button variant="ghost" size="icon" onClick={signOut} aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut /></Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
        <div className="hero-in mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="mb-1 text-sm font-semibold text-primary">CURSO 2026 · 2027</p><h1 className="font-display text-3xl font-bold sm:text-4xl">Control de multas</h1><p className="mt-2 text-muted-foreground">Cada palabra cuenta. Cada céntimo también.</p></div>
          <div className="flex flex-wrap gap-2"><Button size="lg" variant="outline" onClick={() => { setBulkIds([]); setBulkOpen(true); }}> <Plus />Varias multas</Button><Button size="lg" variant="outline" onClick={() => setStudentsOpen(true)}><UserRound /> Alumnos</Button><Button size="lg" onClick={openCreate}><Plus /> Nueva multa</Button></div>
        </div>

        <div className="glass-panel mb-6 grid grid-cols-2 gap-2 rounded-2xl p-1.5 sm:grid-cols-4">
          {allowedClasses.map((className) => <Button key={className} variant={activeClass === className ? "default" : "ghost"} className="h-11" onClick={() => setActiveClass(className)}>{className}</Button>)}
        </div>

        <section className="mb-8 grid gap-3 sm:grid-cols-3">
          <Summary icon={<Check />} label="Recaudado" value={money(totals.paid)} tone="success" />
          <Summary icon={<WalletCards />} label="Pendiente" value={money(totals.pending)} tone="warning" />
          <Summary icon={<Coins />} label="Total" value={money(totals.total)} tone="primary" />
        </section>

        <ClassPodium fines={fines} className={activeClass} loading={loading} />
        <Link to="/podio" className="mb-6 inline-block font-semibold text-primary underline">Ver ranking mensual</Link>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-display text-2xl font-bold">Historial de {activeClass}</h2><p className="text-sm text-muted-foreground">{groupedFines.length} {groupedFines.length === 1 ? "alumno" : "alumnos"}</p></div>
            <div className="flex gap-1 rounded-md border border-border bg-card p-1">
              {([['all', 'Todas'], ['pending', 'Pendientes'], ['paid', 'Pagadas']] as const).map(([value, label]) => <Button key={value} size="sm" variant={status === value ? "secondary" : "ghost"} onClick={() => setStatus(value)}>{label}</Button>)}
            </div>
          </div>

          {loading ? <div className="py-16 text-center text-muted-foreground">Cargando registros…</div> : visibleFines.length === 0 ? (
            <div className="empty-state py-16 text-center"><Coins className="mx-auto mb-4 size-10 text-muted-foreground" /><h3 className="font-display text-xl font-bold">La hucha está vacía</h3><p className="mt-1 text-sm text-muted-foreground">No hay multas en esta vista.</p><Button className="mt-5" onClick={openCreate}><Plus /> Añadir la primera</Button></div>
          ) : (
            <div className="stagger space-y-2">
              {groupedFines.map((group) => (
                <article key={group.key} className="record-row grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-border bg-card px-4 py-3 sm:grid-cols-[minmax(0,1fr)_120px_100px_130px]">
                  <div className="min-w-0"><p className="break-words font-semibold">{group.student_name}</p><div className="flex flex-wrap gap-1">{studentBadges(groupFines(classFines).find((g) => g.key === group.key)?.fines ?? [], new Date().toISOString().slice(0, 10)).map((badge) => <span key={badge.id} title={badge.hint} className="glass-chip text-xs">{badge.emoji} {badge.label}</span>)}</div><p className="text-xs text-muted-foreground">{group.pending_cents > 0 && group.paid_cents > 0 && <>Ya pagado: {money(group.paid_cents)} · </>}{group.fines.length} {group.fines.length === 1 ? "multa" : "multas"}</p></div>
                  <p className="font-display text-xl font-bold">{money(group.pending_cents > 0 ? group.pending_cents : group.paid_cents)}</p>
                  <span className="inline-flex items-center gap-2 text-sm">{group.pending_cents > 0 ? <ChevronRight className="size-4" /> : <Check className="size-4" />}{group.pending_cents > 0 ? "Debe" : "Pagado"}</span>
                  <Button variant="outline" size="sm" onClick={() => setDetailKey(group.key)} aria-label={`Ver multas de ${group.student_name}`}><ChevronRight />Ver multas</Button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <Dialog open={bulkOpen} onOpenChange={(open) => { if (!bulkBusy) setBulkOpen(open); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>Varias multas · {activeClass}</DialogTitle><DialogDescription>Una multa del mismo importe para cada alumno seleccionado.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={saveBulk}>
            <div className="flex items-center justify-between"><span className="text-sm font-semibold">{bulkIds.length} seleccionados</span><Button type="button" variant="ghost" size="sm" onClick={() => setBulkIds(bulkIds.length ? [] : students.filter((s) => s.class_name === activeClass).map((s) => s.id))}>{bulkIds.length ? "Quitar selección" : "Seleccionar todos"}</Button></div>
            <div className="max-h-56 overflow-y-auto divide-y divide-border">
              {students.filter((s) => s.class_name === activeClass).map((student) => <label key={student.id} className="flex items-center gap-3 py-3"><input type="checkbox" checked={bulkIds.includes(student.id)} onChange={(e) => setBulkIds((prev) => e.target.checked ? [...prev, student.id] : prev.filter((id) => id !== student.id))} className="size-4 accent-primary" /><span className="min-w-0 break-words text-sm">{student.full_name}</span></label>)}
              {!students.some((s) => s.class_name === activeClass) && <p className="py-4 text-sm text-muted-foreground">No hay alumnos registrados en esta clase.</p>}
            </div>
            <div className="space-y-2"><Label htmlFor="bulk_amount">Importe por alumno (€)</Label><Input id="bulk_amount" name="bulk_amount" inputMode="decimal" defaultValue="0,10" required /></div>
            <div className="space-y-2"><Label htmlFor="bulk_date">Fecha</Label><Input id="bulk_date" name="bulk_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></div>
            <div className="space-y-2"><Label htmlFor="bulk_notes">Nota (opcional)</Label><Textarea id="bulk_notes" name="bulk_notes" maxLength={500} /></div>
            <Button type="submit" className="w-full" disabled={bulkBusy || !bulkIds.length}>{bulkBusy ? "Guardando…" : `Añadir ${bulkIds.length} multas`}</Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(detailGroup)} onOpenChange={(open) => { if (!open) setDetailKey(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle className="break-words font-display text-2xl">Multas de {detailGroup?.student_name}</DialogTitle><DialogDescription>Pendiente: {money(detailGroup?.pending_cents ?? 0)} · Pagado: {money(detailGroup?.paid_cents ?? 0)}</DialogDescription></DialogHeader>
          <div className="divide-y divide-border">
            {detailGroup?.fines.map((fine) => (
              <div key={fine.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1"><p className="font-semibold">{money(fine.amount_cents)}</p><p className="break-words text-xs text-muted-foreground">{new Date(`${fine.occurred_on}T12:00:00`).toLocaleDateString("es-ES")}{fine.notes ? ` · ${fine.notes}` : ""}</p></div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant={fine.is_paid ? "secondary" : "outline"} onClick={() => togglePaid(fine)}>{fine.is_paid ? <Check /> : <ChevronRight />}{fine.is_paid ? "Pagada" : "Pendiente"}</Button>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(fine)} aria-label="Editar multa" title="Editar"><Pencil /></Button>
                  <Button variant="ghost" size="icon" onClick={() => removeFine(fine)} aria-label="Eliminar multa" title="Eliminar"><Trash2 /></Button>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditing(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader><DialogTitle className="font-display text-2xl">{editing ? "Editar multa" : `Nueva multa · ${activeClass}`}</DialogTitle><DialogDescription>Elige el alumno y escribe el importe en euros.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={saveFine}>
            <StudentField key={editing?.id ?? "new"} names={students.filter((s) => s.class_name === activeClass).map((s) => s.full_name)} initial={editing?.student_name ?? ""} />
            <div className="space-y-2"><Label htmlFor="amount_euros">Importe (€)</Label><Input id="amount_euros" name="amount_euros" type="text" inputMode="decimal" autoComplete="off" pattern="^\d{1,4}([.,]\d{1,2})?$" defaultValue={editing ? (editing.amount_cents / 100).toFixed(2).replace(".", ",") : ""} placeholder="Ej.: 0,20" required /><p className="text-xs text-muted-foreground">Usa coma o punto para los céntimos.</p></div>
            <div className="space-y-2"><Label htmlFor="occurred_on">Fecha</Label><Input id="occurred_on" name="occurred_on" type="date" defaultValue={editing?.occurred_on ?? new Date().toISOString().slice(0, 10)} required /></div>
            <label className="flex items-center gap-3 rounded-md border border-border p-3"><input type="checkbox" name="is_paid" defaultChecked={editing?.is_paid} className="size-4 accent-primary" /><span className="text-sm font-medium">Ya está pagada</span></label>
            <div className="space-y-2"><Label htmlFor="notes">Nota <span className="font-normal text-muted-foreground">(opcional)</span></Label><Textarea id="notes" name="notes" defaultValue={editing?.notes ?? ""} placeholder="Contexto o recordatorio" maxLength={500} /></div>
            <Button type="submit" size="lg" className="w-full">{editing ? "Guardar cambios" : "Añadir a la hucha"}</Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={studentsOpen} onOpenChange={setStudentsOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle className="font-display text-2xl">Alumnos de {activeClass}</DialogTitle><DialogDescription>Añade su correo para que reciban el recordatorio de lo que deben. El botón {money(QUICK_FINE_CENTS)} les anota una multa directa.</DialogDescription></DialogHeader>
          {students.filter((s) => s.class_name === activeClass).length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Los alumnos aparecerán aquí al ponerles su primera multa.</p>
          ) : (
            <div className="space-y-3">
              {students.filter((s) => s.class_name === activeClass).map((student) => (
                <form key={student.id} className="space-y-1.5" onSubmit={(e) => { e.preventDefault(); void saveStudentEmail(student, String(new FormData(e.currentTarget).get("email") ?? "")); }}>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`email-${student.id}`}>{student.full_name}</Label>
                    <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => void addQuickFine(student)} disabled={quickBusy === student.id} aria-label={`Añadir ${money(QUICK_FINE_CENTS)} de multa a ${student.full_name}`} title={`Añadir ${money(QUICK_FINE_CENTS)} de multa`}><Plus className="size-3.5" />{money(QUICK_FINE_CENTS)}</Button>
                  </div>
                  <Button type="button" variant="link" size="sm" onClick={() => { void navigator.clipboard.writeText(studentLink(student.access_token)).then(() => toast.success("Enlace personal copiado"), () => toast.error("No se pudo copiar el enlace")); }}>Copiar enlace personal</Button>
                  <div className="flex gap-2"><Input id={`email-${student.id}`} name="email" type="email" defaultValue={student.email ?? ""} placeholder="correo@ejemplo.com" maxLength={255} /><Button type="submit" variant="secondary">Guardar</Button><Button type="button" variant="outline" size="icon" onClick={() => void sendReminder(student)} aria-label={`Enviar recordatorio a ${student.full_name}`} title="Enviar recordatorio" disabled={!student.email}><Mail /></Button></div>
                </form>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="font-display text-2xl">Perfil del profesor</DialogTitle><DialogDescription>Este nombre aparece en la cabecera del panel.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={saveProfile}>
            <div className="space-y-2"><Label htmlFor="display_name">Nombre visible</Label><Input id="display_name" name="display_name" defaultValue={profileName} required maxLength={80} /></div>
            <Button type="submit" className="w-full">Guardar nombre</Button>
          </form>
        </DialogContent>
      </Dialog>
      <PiggyCelebration ref={celebration} />
    </main>
  );
}

function Summary({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone: "success" | "warning" | "primary" }) {
  return <div className="summary-card flex items-center gap-4 rounded-md border border-border bg-card p-4"><div className={`summary-icon summary-icon-${tone} flex size-11 shrink-0 items-center justify-center rounded-md`}>{icon}</div><div><p className="text-xs font-semibold uppercase text-muted-foreground">{label}</p><p className="font-display text-2xl font-bold">{value}</p></div></div>;
}
const NEW_STUDENT = "__new__";

function StudentField({ names, initial }: { names: string[]; initial: string }) {
  const known = names.some((n) => n === initial);
  const [choice, setChoice] = useState(names.length === 0 ? NEW_STUDENT : known ? initial : initial ? NEW_STUDENT : "");
  const [typed, setTyped] = useState(known ? "" : initial);
  const isNew = choice === NEW_STUDENT;
  return (
    <div className="stagger space-y-2">
      <Label htmlFor="student_select">Alumno</Label>
      {names.length > 0 && (
        <select id="student_select" value={choice} onChange={(e) => setChoice(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <option value="" disabled>Elige un alumno ya registrado…</option>
          {names.map((n) => <option key={n} value={n}>{n}</option>)}
          <option value={NEW_STUDENT}>+ Alumno nuevo</option>
        </select>
      )}
      {isNew && <Input id="student_name_new" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Nombre y apellido del alumno nuevo" required maxLength={100} autoComplete="off" />}
      <input type="hidden" name="student_name" value={isNew ? typed : choice} />
    </div>
  );
}
