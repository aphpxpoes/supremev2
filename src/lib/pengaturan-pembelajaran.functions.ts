import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const SETTING_DEADLINE = "berkas_pembelajaran_deadline";
const SETTING_KBM_QR = "kbm_qr_validation_enabled";

// ============ Settings ============

export const getPembelajaranSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("app_settings")
      .select("key, value")
      .in("key", [SETTING_DEADLINE, SETTING_KBM_QR]);
    if (error) throw new Error(error.message);
    const map: Record<string, string> = {};
    for (const r of data ?? []) map[(r as any).key] = (r as any).value;
    return {
      deadline: map[SETTING_DEADLINE] ?? "",
      kbm_qr_enabled: map[SETTING_KBM_QR] === "true",
    };
  });

async function upsertSetting(supabase: any, key: string, value: string) {
  const { data: existing } = await supabase
    .from("app_settings")
    .select("id")
    .eq("key", key)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase
      .from("app_settings")
      .update({ value, updated_at: new Date().toISOString() })
      .eq("id", (existing as any).id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from("app_settings")
      .insert({ key, value });
    if (error) throw new Error(error.message);
  }
}

export const saveDeadline = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ deadline: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    await upsertSetting(context.supabase, SETTING_DEADLINE, data.deadline);
    return { ok: true };
  });

export const setKbmQrValidation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ enabled: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await upsertSetting(context.supabase, SETTING_KBM_QR, data.enabled ? "true" : "false");
    return { ok: true };
  });

// ============ References for dropdowns ============

export const listPembelajaranRefs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: rombel }, { data: mapel }, { data: guru }] = await Promise.all([
      context.supabase.from("rombel").select("id, name, tingkat, konsentrasi_keahlian").order("name"),
      context.supabase.from("mata_pelajaran").select("id, nama, kelompok, kode").order("nama"),
      context.supabase.from("guru").select("id, nama, nip").order("nama"),
    ]);
    return {
      rombel: rombel ?? [],
      mapel: mapel ?? [],
      guru: guru ?? [],
    };
  });

// ============ Rombel Mata Pelajaran CRUD ============

export const listRombelMapel = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    rombel_id: z.string().optional(),
    mapel_id: z.string().optional(),
    guru_id: z.string().optional(),
    page: z.number().optional(),
    pageSize: z.number().optional(),
    trashed: z.boolean().optional(),
    sort: z.enum([
      "no_asc", "no_desc",
      "rombel_asc", "rombel_desc",
      "kelompok_asc", "kelompok_desc",
      "mapel_asc", "mapel_desc",
      "guru_asc", "guru_desc",
    ]).optional(),
  }).optional().parse(d))
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("rombel_mata_pelajaran")
      .select(
        `id, rombel_id, mata_pelajaran_id, guru_id, created_at, deleted_at,
         rombel:rombel_id(id, name),
         mapel:mata_pelajaran_id(id, nama, kelompok),
         guru:guru_id(id, nama, nip)`,
        { count: "exact" },
      );

    if (data?.trashed) q = q.not("deleted_at", "is", null);
    else q = q.is("deleted_at", null);
    if (data?.rombel_id && data.rombel_id !== "all") q = q.eq("rombel_id", data.rombel_id);
    if (data?.mapel_id && data.mapel_id !== "all") q = q.eq("mata_pelajaran_id", data.mapel_id);
    if (data?.guru_id && data.guru_id !== "all") q = q.eq("guru_id", data.guru_id);

    const page = Math.max(1, data?.page ?? 1);
    const pageSize = Math.max(5, Math.min(200, data?.pageSize ?? 20));
    const start = (page - 1) * pageSize;
    q = q.order("created_at", { ascending: false }).range(start, start + pageSize - 1);

    const { data: rows, error, count } = await q;
    if (error) throw new Error(error.message);

    let mapped = (rows ?? []).map((r: any) => ({
      id: r.id,
      rombel_id: r.rombel_id,
      mata_pelajaran_id: r.mata_pelajaran_id,
      guru_id: r.guru_id,
      created_at: r.created_at,
      deleted_at: r.deleted_at,
      rombel_name: r.rombel?.name ?? "—",
      mapel_nama: r.mapel?.nama ?? "—",
      mapel_kelompok: r.mapel?.kelompok ?? "—",
      guru_nama: r.guru?.nama ?? "—",
      guru_nip: r.guru?.nip ?? null,
    }));

    // Client-side sort for joined columns (Postgres sort on joined table via order isn't as clean)
    const sort = data?.sort ?? "no_asc";
    const cmp = (a: any, b: any) => {
      const dir = sort.endsWith("_desc") ? -1 : 1;
      const key = sort.replace(/_(asc|desc)$/, "");
      switch (key) {
        case "rombel": return dir * a.rombel_name.localeCompare(b.rombel_name);
        case "kelompok": return dir * a.mapel_kelompok.localeCompare(b.mapel_kelompok);
        case "mapel": return dir * a.mapel_nama.localeCompare(b.mapel_nama);
        case "guru": return dir * a.guru_nama.localeCompare(b.guru_nama);
        default: return 0;
      }
    };
    if (sort !== "no_asc" && sort !== "no_desc") mapped.sort(cmp);

    return { rows: mapped, total: count ?? 0, page, pageSize };
  });

export const createRombelMapel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    rombel_id: z.string().uuid(),
    mata_pelajaran_id: z.string().uuid(),
    guru_id: z.string().uuid(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("rombel_mata_pelajaran").insert({
      rombel_id: data.rombel_id,
      mata_pelajaran_id: data.mata_pelajaran_id,
      guru_id: data.guru_id,
      created_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const softDeleteRombelMapel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("rombel_mata_pelajaran")
      .update({ deleted_at: new Date().toISOString(), deleted_by: context.userId })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const restoreRombelMapel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("rombel_mata_pelajaran")
      .update({ deleted_at: null, deleted_by: null })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const purgeRombelMapel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("rombel_mata_pelajaran")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const softDeleteAllRombelMapel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error, count } = await context.supabase
      .from("rombel_mata_pelajaran")
      .update({ deleted_at: new Date().toISOString(), deleted_by: context.userId }, { count: "exact" })
      .is("deleted_at", null);
    if (error) throw new Error(error.message);
    return { ok: true, affected: count ?? 0 };
  });
