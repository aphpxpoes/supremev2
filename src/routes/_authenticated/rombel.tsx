import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CrudTable } from "@/components/crud-table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { listRombel, saveRombel, deleteRombel } from "@/lib/sekolah.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/rombel")({
  head: () => ({ meta: [{ title: "Manajemen Rombel — SUPREME XPOES" }] }),
  component: RombelPage,
});

type Row = {
  id: string;
  name: string | null;
  tingkat: string | null;
  konsentrasi_keahlian: string | null;
  wali_kelas_name: string | null;
  wali_kelas_nip: string | null;
  is_khusus: boolean | null;
};

function RombelPage({ khusus = false }: { khusus?: boolean }) {
  const qc = useQueryClient();
  const fetchFn = useServerFn(listRombel);
  const saveFn = useServerFn(saveRombel);
  const delFn = useServerFn(deleteRombel);

  const { data = [] } = useQuery({
    queryKey: ["rombel", khusus],
    queryFn: () => fetchFn({ data: { khusus } }) as Promise<Row[]>,
  });

  const [editing, setEditing] = useState<Partial<Row> | null>(null);

  const save = useMutation({
    mutationFn: (v: any) => saveFn({ data: v }),
    onSuccess: () => {
      toast.success("Tersimpan");
      qc.invalidateQueries({ queryKey: ["rombel"] });
      setEditing(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => { toast.success("Dihapus"); qc.invalidateQueries({ queryKey: ["rombel"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <>
      <CrudTable<Row>
        title={khusus ? "Rombel Khusus" : "Manajemen Rombel"}
        description={khusus ? "Rombel khusus / kelompok belajar." : "Kelola rombongan belajar (kelas)."}
        rows={data}
        search={(r, q) => `${r.name ?? ""} ${r.tingkat ?? ""} ${r.konsentrasi_keahlian ?? ""} ${r.wali_kelas_name ?? ""}`.toLowerCase().includes(q)}
        columns={[
          { header: "Nama Rombel", cell: (r) => <span className="font-medium">{r.name}</span> },
          { header: "Tingkat", cell: (r) => r.tingkat ?? "—" },
          { header: "Konsentrasi", cell: (r) => r.konsentrasi_keahlian ?? "—" },
          { header: "Wali Kelas", cell: (r) => r.wali_kelas_name ?? "—" },
          { header: "NIP", cell: (r) => r.wali_kelas_nip ?? "—" },
          { header: "Tipe", cell: (r) => r.is_khusus ? <Badge variant="secondary">Khusus</Badge> : <Badge variant="outline">Reguler</Badge> },
        ]}
        onAdd={() => setEditing({ is_khusus: khusus })}
        onEdit={(r) => setEditing(r)}
        onDelete={(r) => del.mutateAsync(r.id)}
      />

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing?.id ? "Edit Rombel" : "Tambah Rombel"}</DialogTitle></DialogHeader>
          {editing && (
            <div className="grid gap-3">
              <div><Label>Nama Rombel *</Label><Input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Tingkat</Label><Input value={editing.tingkat ?? ""} onChange={(e) => setEditing({ ...editing, tingkat: e.target.value })} placeholder="X / XI / XII" /></div>
                <div><Label>Konsentrasi Keahlian</Label><Input value={editing.konsentrasi_keahlian ?? ""} onChange={(e) => setEditing({ ...editing, konsentrasi_keahlian: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Wali Kelas</Label><Input value={editing.wali_kelas_name ?? ""} onChange={(e) => setEditing({ ...editing, wali_kelas_name: e.target.value })} /></div>
                <div><Label>NIP Wali</Label><Input value={editing.wali_kelas_nip ?? ""} onChange={(e) => setEditing({ ...editing, wali_kelas_nip: e.target.value })} /></div>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={!!editing.is_khusus} onCheckedChange={(v) => setEditing({ ...editing, is_khusus: v })} />
                <Label>Rombel Khusus</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Batal</Button>
            <Button
              disabled={save.isPending || !editing?.name}
              onClick={() => save.mutate({
                id: editing?.id,
                name: editing?.name,
                tingkat: editing?.tingkat || null,
                konsentrasi_keahlian: editing?.konsentrasi_keahlian || null,
                wali_kelas_name: editing?.wali_kelas_name || null,
                wali_kelas_nip: editing?.wali_kelas_nip || null,
                is_khusus: !!editing?.is_khusus,
              })}
            >Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export { RombelPage };
