import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const ROLES = ["admin", "wakasek", "kaprog", "guru", "murid", "admin_sarpras", "admin_persuratan", "admin_tpg"] as const;

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
  if (!data) throw new Error("Forbidden: hanya admin yang dapat mengelola pengguna");
}

export const listUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ search: z.string().optional() }).optional().parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profiles, error } = await supabaseAdmin
      .from("profiles")
      .select("id, email, full_name, nip, nis, is_active, default_landing_page, created_at")
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    const { data: roles } = await supabaseAdmin.from("user_roles").select("user_id, role");
    const rolesByUser = new Map<string, string[]>();
    for (const r of roles ?? []) {
      const arr = rolesByUser.get((r as any).user_id) ?? [];
      arr.push((r as any).role);
      rolesByUser.set((r as any).user_id, arr);
    }
    let rows = (profiles ?? []).map((p: any) => ({ ...p, roles: rolesByUser.get(p.id) ?? [] }));
    if (data?.search) {
      const s = data.search.toLowerCase();
      rows = rows.filter((r) =>
        (r.email ?? "").toLowerCase().includes(s) ||
        (r.full_name ?? "").toLowerCase().includes(s) ||
        (r.nip ?? "").toLowerCase().includes(s) ||
        (r.nis ?? "").toLowerCase().includes(s),
      );
    }
    return rows;
  });

export const createUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    email: z.string().email(),
    password: z.string().min(6),
    full_name: z.string().min(1),
    nip: z.string().optional().nullable(),
    nis: z.string().optional().nullable(),
    roles: z.array(z.enum(ROLES)).min(1),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name },
    });
    if (error) throw new Error(error.message);
    const uid = created.user!.id;
    await supabaseAdmin.from("profiles").update({
      full_name: data.full_name,
      nip: data.nip ?? null,
      nis: data.nis ?? null,
    }).eq("id", uid);
    const rolesPayload = data.roles.map((role) => ({ user_id: uid, role }));
    const { error: rerr } = await supabaseAdmin.from("user_roles").insert(rolesPayload);
    if (rerr) throw new Error(rerr.message);
    return { ok: true, id: uid };
  });

export const updateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid(),
    full_name: z.string().min(1),
    nip: z.string().optional().nullable(),
    nis: z.string().optional().nullable(),
    is_active: z.boolean(),
    roles: z.array(z.enum(ROLES)),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: perr } = await supabaseAdmin.from("profiles").update({
      full_name: data.full_name,
      nip: data.nip ?? null,
      nis: data.nis ?? null,
      is_active: data.is_active,
      updated_at: new Date().toISOString(),
    }).eq("id", data.id);
    if (perr) throw new Error(perr.message);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", data.id);
    if (data.roles.length > 0) {
      const { error: rerr } = await supabaseAdmin.from("user_roles").insert(
        data.roles.map((role) => ({ user_id: data.id, role })),
      );
      if (rerr) throw new Error(rerr.message);
    }
    return { ok: true };
  });

export const resetPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), password: z.string().min(6) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.id, { password: data.password });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.id === context.userId) throw new Error("Tidak dapat menghapus akun sendiri");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("user_roles").delete().eq("user_id", data.id);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const userSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profiles } = await supabaseAdmin.from("profiles").select("is_active");
    const { data: roles } = await supabaseAdmin.from("user_roles").select("role");
    const total = profiles?.length ?? 0;
    const active = (profiles ?? []).filter((p: any) => p.is_active !== false).length;
    const byRole: Record<string, number> = {};
    for (const r of roles ?? []) {
      const k = (r as any).role;
      byRole[k] = (byRole[k] ?? 0) + 1;
    }
    return { total, active, inactive: total - active, byRole };
  });
