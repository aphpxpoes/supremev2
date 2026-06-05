import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const today = new Date().toISOString().slice(0, 10);

    const [guru, murid, rombel, presensi] = await Promise.all([
      supabase.from("guru").select("*", { count: "exact", head: true }),
      supabase.from("students").select("*", { count: "exact", head: true }),
      supabase.from("rombel").select("*", { count: "exact", head: true }),
      supabase.from("attendance_records").select("*", { count: "exact", head: true }).eq("date", today),
    ]);

    return {
      guru: guru.count ?? 0,
      murid: murid.count ?? 0,
      rombel: rombel.count ?? 0,
      presensiHariIni: presensi.count ?? 0,
    };
  });
