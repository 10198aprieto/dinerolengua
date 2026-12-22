import { createServerFn } from "@tanstack/react-start";

export type PublicFine = {
  id: string;
  class_name: string;
  student_name: string;
  amount_cents: number;
  occurred_on: string;
  is_paid: boolean;
};

export const getPublicFines = createServerFn({ method: "GET" }).handler(async (): Promise<PublicFine[]> => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("fines")
    .select("id, class_name, student_name, amount_cents, occurred_on, is_paid, created_at")
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Public fines query failed", error.message);
    throw new Error("No se pudieron cargar las multas");
  }

  return (data ?? []).map((fine) => ({
    id: fine.id,
    class_name: fine.class_name,
    student_name: fine.student_name,
    amount_cents: fine.amount_cents,
    occurred_on: fine.occurred_on,
    is_paid: fine.is_paid,
  }));
});
