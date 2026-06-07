import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Pencil, KeyRound } from "lucide-react";
import { toast } from "sonner";
import {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword,
  userSummary,
} from "@/lib/users.functions";

export const Route = createFileRoute("/_authenticated/users")({
  head: () => ({ meta: [{ title: "Manajemen User — SUPREME XPOES" }] }),
  component: UsersPage,
  errorComponent: ({ error }) => <div className="text-destructive">Gagal: {error.message}</div>,
});

const ROLES = ["admin", "wakasek", "kaprog", "guru", "murid", "admin_sarpras", "admin_persuratan", "admin_tpg"] as const;
type Role = typeof ROLES[number];

const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  wakasek: "Wakasek",
  kaprog: "Ka. Prog",
  guru: "Guru",
  murid: "Murid",
  admin_sarpras: "Admin Sarpras",
  admin_persuratan: "Admin Persuratan",
  admin_tpg: "Admin TPG",
};

function UsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [resetFor, setResetFor] = useState<any>(null);

  const fetchList = useServerFn(listUsers);
  const fetchSum = useServerFn(userSummary);
  const createFn = useServerFn(createUser);
  const updateFn = useServerFn(updateUser);
  const delFn = useServerFn(deleteUser);
  const resetFn = useServerFn(resetPassword);

  const { data } = useSuspenseQuery({
    queryKey: ["users", search],
    queryFn: () => fetchList({ data: { search: search || undefined } }),
  });
  const { data: sum } = useQuery({ queryKey: ["users-sum"], queryFn: () => fetchSum() });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["users"] });
    qc.invalidateQueries({ queryKey: ["users-sum"] });
  };

  const create = useMutation({
    mutationFn: (v: any) => createFn({ data: v }),
    onSuccess: () => { toast.success("User dibuat"); setOpen(false); invalidate(); },
    onError: (e: any) => toast.error(e.message),
  });
  const upd = useMutation({
    mutationFn: (v: any) => updateFn({ data: v }),
    onSuccess: () => { toast.success("Tersimpan"); setOpen(false); setEdit(null); invalidate(); },
    onError: (e: any) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => { toast.success("Terhapus"); invalidate(); },
    onError: (e: any) => toast.error(e.message),
  });
  const reset = useMutation({
    mutationFn: (v: { id: string; password: string }) => resetFn({ data: v }),
    onSuccess: () => { toast.success("Password direset"); setResetFor(null); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Manajemen User</h1>
          <p className="text-sm text-muted-foreground">Kelola akun, role, dan akses pengguna</p>
        </div>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setEdit(null); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Tambah User</Button>
          </DialogTrigger>
          <UserFormDialog
            edit={edit}
            onSubmit={(v) => edit ? upd.mutate({ ...v, id: edit.id }) : create.mutate(v)}
            loading={create.isPending || upd.isPending}
          />
        </Dialog>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SumCard title="Total User" value={sum?.total ?? 0} />
        <SumCard title="Aktif" value={sum?.active ?? 0} tone="text-green-700" />
        <SumCard title="Nonaktif" value={sum?.inactive ?? 0} tone="text-red-700" />
        <SumCard title="Admin" value={sum?.byRole?.admin ?? 0} tone="text-primary" />
      </div>

      <Card>
        <CardHeader>
          <Input placeholder="Cari nama / email / NIP / NIS…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-md" />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>NIP / NIS</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">Belum ada user</TableCell></TableRow>
              )}
              {data.map((u: any) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.full_name ?? "—"}</TableCell>
                  <TableCell className="text-sm">{u.email ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{u.nip || u.nis || "—"}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {u.roles.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
                      {u.roles.map((r: Role) => (
                        <Badge key={r} variant="secondary" className="text-xs">{ROLE_LABEL[r] ?? r}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    {u.is_active === false
                      ? <Badge className="bg-red-500/10 text-red-700">Nonaktif</Badge>
                      : <Badge className="bg-green-500/10 text-green-700">Aktif</Badge>}
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button size="sm" variant="ghost" onClick={() => setResetFor(u)}><KeyRound className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => { setEdit(u); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => { if (confirm(`Hapus user "${u.full_name ?? u.email}"?`)) del.mutate(u.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!resetFor} onOpenChange={(o) => !o && setResetFor(null)}>
        {resetFor && (
          <ResetPasswordDialog
            user={resetFor}
            onSubmit={(pw) => reset.mutate({ id: resetFor.id, password: pw })}
            loading={reset.isPending}
          />
        )}
      </Dialog>
    </div>
  );
}

function SumCard({ title, value, tone }: { title: string; value: number; tone?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{title}</CardTitle></CardHeader>
      <CardContent><div className={`text-2xl font-bold ${tone ?? ""}`}>{value}</div></CardContent>
    </Card>
  );
}

function UserFormDialog({ edit, onSubmit, loading }: { edit: any; onSubmit: (v: any) => void; loading: boolean }) {
  const [form, setForm] = useState<any>(() => ({
    email: edit?.email ?? "",
    password: "",
    full_name: edit?.full_name ?? "",
    nip: edit?.nip ?? "",
    nis: edit?.nis ?? "",
    is_active: edit?.is_active !== false,
    roles: edit?.roles ?? ["guru"],
  }));
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const toggleRole = (r: Role) =>
    set("roles", form.roles.includes(r) ? form.roles.filter((x: Role) => x !== r) : [...form.roles, r]);

  const canSubmit = form.full_name && form.roles.length > 0 && (edit || (form.email && form.password.length >= 6));

  return (
    <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>{edit ? "Edit" : "Tambah"} User</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <div>
          <Label>Email {edit && <span className="text-xs text-muted-foreground">(tidak dapat diubah)</span>}</Label>
          <Input value={form.email} disabled={!!edit} onChange={(e) => set("email", e.target.value)} placeholder="user@xpoes.sch.id" />
        </div>
        {!edit && (
          <div>
            <Label>Password Awal</Label>
            <Input type="text" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="min 6 karakter" />
          </div>
        )}
        <div>
          <Label>Nama Lengkap</Label>
          <Input value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>NIP</Label><Input value={form.nip ?? ""} onChange={(e) => set("nip", e.target.value)} /></div>
          <div><Label>NIS</Label><Input value={form.nis ?? ""} onChange={(e) => set("nis", e.target.value)} /></div>
        </div>
        {edit && (
          <div className="flex items-center justify-between rounded-md border p-3">
            <div><Label>Akun Aktif</Label><p className="text-xs text-muted-foreground">User nonaktif tidak dapat melakukan aksi</p></div>
            <Switch checked={form.is_active} onCheckedChange={(v) => set("is_active", v)} />
          </div>
        )}
        <div>
          <Label className="mb-2 block">Role (pilih satu atau lebih)</Label>
          <div className="grid grid-cols-2 gap-2 rounded-md border p-3">
            {ROLES.map((r) => (
              <label key={r} className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={form.roles.includes(r)} onCheckedChange={() => toggleRole(r)} />
                {ROLE_LABEL[r]}
              </label>
            ))}
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button onClick={() => onSubmit(form)} disabled={loading || !canSubmit}>Simpan</Button>
      </DialogFooter>
    </DialogContent>
  );
}

function ResetPasswordDialog({ user, onSubmit, loading }: { user: any; onSubmit: (pw: string) => void; loading: boolean }) {
  const [pw, setPw] = useState("");
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Reset Password</DialogTitle>
        <p className="text-sm text-muted-foreground">{user.full_name ?? user.email}</p>
      </DialogHeader>
      <div>
        <Label>Password Baru</Label>
        <Input type="text" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="min 6 karakter" />
      </div>
      <DialogFooter>
        <Button onClick={() => onSubmit(pw)} disabled={loading || pw.length < 6}>Reset</Button>
      </DialogFooter>
    </DialogContent>
  );
}
