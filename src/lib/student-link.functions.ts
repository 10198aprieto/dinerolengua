import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

export type StudentLinkData = {
  full_name: string;
  class_name: string;
  fines: Array<{ id: string; amount_cents: number; is_paid: boolean; occurred_on: string }>;
};

export const getStudentByToken = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ token: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    setResponseHeader("Referrer-Policy", "no-referrer");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: student, error } = await supabaseAdmin.rpc("get_student_by_token", { _token: data.token });
    if (error) throw new Error("No se pudo cargar la ficha");
    if (!student) throw notFound();
    return student as unknown as StudentLinkData;
  });
