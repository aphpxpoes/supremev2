import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  FileText, CalendarClock, Users, FileCheck2, FileX2, CheckCircle2, TrendingUp,
  Hourglass, AlertTriangle, FileClock, Pencil, ChevronLeft, ChevronRight,
  ArrowUpDown, ExternalLink, Download,
} from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import {
  getAdministrasiRefs, listAdministrasi, upsertAdministrasi,
} from "@/lib/administrasi-pembelajaran.functions";

export const Route = createFileRoute("/_authenticated/pembelajaran/administrasi")({
  head: () => ({ meta: [{ title: "Administrasi Pembelajaran — SUPREME XPOES" }] }),
  component: AdministrasiPage,
  errorComponent: ({ error }) => <div className="text-destructive p-6">Gagal: {error.message}</div>,
});

type Ket = "belum" | "menunggu" | "valid" | "perbaikan";
type SortKey =
  | "no_asc" | "no_desc"
  | "rombel_asc" | "rombel_desc"
  | "mapel_asc" | "mapel_desc"
  | "guru_asc" | "guru_desc"
  | "kelengkapan_asc" | "kelengkapan_desc"
  | "keterangan_asc" | "keterangan_desc";

function AdministrasiPage() {
  const qc = useQueryClient();
  const refsFn = useServerFn(getAdministrasiRefs);
  const listFn = useServerFn(listAdministrasi);
  const upsertFn = useServerFn(upsertAdministrasi);

  const [rombelId, setRombelId] = useState("all");
  const [mapelId, setMapelId] = useState("all");
  const [guruId, setGuruId] = useState("all");
  const [keterangan, setKeterangan] = useState<"all" | Ket>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sort, setSort] = useState<SortKey>("rombel_asc");
  const [editRow, setEditRow] = useState<any | null>(null);

  const { data: refs } = useQuery({
    queryKey: ["administrasi-refs"],
    queryFn: () => refsFn(),
  });

  const { data: list, isFetching } = useQuery({
    queryKey: ["administrasi", { rombelId, mapelId, guruId, keterangan, page, pageSize, sort }],
    queryFn: () => listFn({ data: { rombel_id: rombelId, mapel_id: mapelId, guru_id: guruId, keterangan, page, pageSize, sort } }),
  });

  const upsertM = useMutation({
    mutationFn: (v: any) => upsertFn({ data: v }),
    onSuccess: () => {
      toast.success("Berkas disimpan");
      setEditRow(null);
      qc.invalidateQueries({ queryKey: ["administrasi"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const total = list?.total ?? 0;
  const stats = list?.stats;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const deadlineText = useMemo(() => {
    if (!refs?.deadline) return "";
    const d = new Date(refs.deadline);
    if (isNaN(d.getTime())) return "";
    const formatted = d.toLocaleString("id-ID", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    }).replace(/\./g, ":");
    return `${formatted} WIB`;
  }, [refs?.deadline]);

  const sortIcon = (col: "rombel" | "mapel" | "guru" | "kelengkapan" | "keterangan") => (
    <button
      type="button"
      className="inline-flex items-center gap-1 hover:text-foreground"
      onClick={() =>
        setSort(sort === `${col}_asc` ? `${col}_desc` as SortKey : `${col}_asc` as SortKey)
      }
    >
      <ArrowUpDown className="h-3 w-3" />
    </button>
  );

  const progressPct = stats && stats.total > 0
    ? Math.round((stats.sudah_input / stats.total) * 100)
    : 0;

  const exportExcel = () => {
    const rows = (list?.rows ?? []).map((r: any, i: number) => ({
      No: (page - 1) * pageSize + i + 1,
      Rombel: r.rombel_name,
      "Mata Pelajaran": r.mapel_nama,
      "Guru Pengampu": r.guru_nama,
      Prota: r.prota_link ?? "",
      Promes: r.promes_link ?? "",
      ATP: r.atp_link ?? "",
      "Modul Ajar": r.modul_ajar_link ?? "",
      "Kelengkapan (%)": r.kelengkapan,
      Keterangan: labelKet(r.keterangan),
      "Diperiksa Oleh": r.diperiksa_oleh_nama ?? "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Administrasi");
    XLSX.writeFile(wb, "administrasi-pembelajaran.xlsx");
  };

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
          <FileText className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Administrasi Pembelajaran</h1>
          <p className="text-sm text-muted-foreground">
            Input berkas pembelajaran (Prota, Promes, ATP, Modul Ajar)
          </p>
        </div>
      </div>

      {/* Deadline banner */}
      {deadlineText && (
        <div className="rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/20 p-3 flex gap-2">
          <CalendarClock className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
          <div className="text-sm text-amber-900 dark:text-amber-200">
            <span className="font-medium">Batas Waktu Pengumpulan Berkas</span>
            <div className="text-xs mt-0.5 text-amber-800/90 dark:text-amber-100/80">
              Harap lengkapi semua berkas pembelajaran (Prota, Promes, ATP, Modul Ajar) paling lambat{" "}
              <span className="font-semibold">{deadlineText}</span>. Pastikan semua link sudah terisi dan dapat diakses.
            </div>
          </div>
        </div>
      )}

      {/* Stats row 1 */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard icon={<Users className="h-4 w-4 text-blue-600" />} label="Total Data" value={stats?.total ?? 0} tint="blue" />
        <StatCard icon={<FileCheck2 className="h-4 w-4 text-blue-600" />} label="Sudah Input" value={stats?.sudah_input ?? 0}
          suffix={pctSuffix(stats?.sudah_input, stats?.total)} tint="blue" />
        <StatCard icon={<FileX2 className="h-4 w-4 text-muted-foreground" />} label="Belum Input" value={stats?.belum_input ?? 0}
          suffix={pctSuffix(stats?.belum_input, stats?.total)} />
        <StatCard icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />} label="Valid" value={stats?.valid ?? 0}
          suffix={pctSuffix(stats?.valid, stats?.total)} tint="emerald" />
        <StatCard icon={<TrendingUp className="h-4 w-4 text-emerald-600" />} label="Lengkap 100%" value={stats?.lengkap_100 ?? 0}
          suffix={pctSuffix(stats?.lengkap_100, stats?.total)} tint="emerald" />
      </div>

      {/* Stats row 2 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={<Hourglass className="h-4 w-4 text-amber-600" />} label="Menunggu Validasi" value={stats?.menunggu ?? 0} tint="amber" />
        <StatCard icon={<AlertTriangle className="h-4 w-4 text-rose-600" />} label="Butuh Perbaikan" value={stats?.perbaikan ?? 0} tint="rose" />
        <StatCard icon={<FileClock className="h-4 w-4 text-amber-600" />} label="Berkas Parsial" value={stats?.parsial ?? 0} tint="amber" />
        <Card>
          <CardContent className="p-3">
            <div className="text-xs text-muted-foreground">Progress Keseluruhan</div>
            <div className="flex items-center gap-2 mt-2">
              <Progress value={progressPct} className="h-2 flex-1" />
              <span className="text-sm font-semibold">{progressPct}%</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Info panel */}
      <Card className="bg-muted/40">
        <CardContent className="p-4 text-sm space-y-2">
          <div className="font-medium">Menggunakan Xpoes Cloud</div>
          <a href="https://cloud.smkn1pusakanagara.id/" target="_blank" rel="noreferrer"
             className="text-blue-600 hover:underline text-xs">https://cloud.smkn1pusakanagara.id/</a>
          <p className="text-xs text-muted-foreground">
            Pastikan link sudah diatur agar dapat diakses oleh publik dan tanggal kadaluarsa tidak perlu diisi.
          </p>
          <div className="text-xs">
            <div className="font-medium mt-2">Contoh Link:</div>
            <ul className="list-disc ml-5 text-muted-foreground">
              <li>https://cloud.smkn1pusakanagara.id/s/[file-id]</li>
            </ul>
            <div className="font-medium mt-3">Jika Menggunakan Google Drive:</div>
            <p className="text-muted-foreground">
              Masukkan link Google Drive untuk setiap berkas pembelajaran. Pastikan file sudah diatur agar dapat diakses oleh publik (Anyone with the link can view).
            </p>
            <div className="font-medium mt-2">Format link yang valid:</div>
            <ul className="list-disc ml-5 text-muted-foreground">
              <li>https://drive.google.com/file/d/[file-id]/view</li>
              <li>https://drive.google.com/open?id=[file-id]</li>
              <li>https://docs.google.com/document/d/[doc-id]/…</li>
              <li>https://drive.google.com/drive/folders/[folder-id]</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-semibold">Daftar Berkas Pembelajaran</h2>
            <Button variant="outline" size="sm" onClick={exportExcel}>
              <Download className="h-4 w-4 mr-2" />Export Excel
            </Button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <Select value={rombelId} onValueChange={(v) => { setPage(1); setRombelId(v); }}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Filter Rombel" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Rombel</SelectItem>
                {(refs?.rombel ?? []).map((r: any) => (
                  <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={guruId} onValueChange={(v) => { setPage(1); setGuruId(v); }}>
              <SelectTrigger className="w-[200px]"><SelectValue placeholder="Filter Guru" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Guru</SelectItem>
                {(refs?.guru ?? []).map((g: any) => (
                  <SelectItem key={g.id} value={g.id}>{g.nama}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={mapelId} onValueChange={(v) => { setPage(1); setMapelId(v); }}>
              <SelectTrigger className="w-[200px]"><SelectValue placeholder="Filter Mapel" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Mapel</SelectItem>
                {(refs?.mapel ?? []).map((m: any) => (
                  <SelectItem key={m.id} value={m.id}>{m.nama}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={keterangan} onValueChange={(v) => { setPage(1); setKeterangan(v as any); }}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Filter Keterangan" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Keterangan</SelectItem>
                <SelectItem value="belum">Belum Menginput</SelectItem>
                <SelectItem value="menunggu">Menunggu Validasi</SelectItem>
                <SelectItem value="valid">Valid</SelectItem>
                <SelectItem value="perbaikan">Butuh Perbaikan</SelectItem>
              </SelectContent>
            </Select>
            <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setPage(1); }}>
              <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[10, 20, 50, 100].map((n) => (
                  <SelectItem key={n} value={String(n)}>{n} / halaman</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="text-xs text-muted-foreground">
            Menampilkan {(list?.rows ?? []).length === 0 ? 0 : (page - 1) * pageSize + 1}
            –{(page - 1) * pageSize + (list?.rows ?? []).length} dari {total} data
          </div>

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="w-12">No</TableHead>
                  <TableHead>Rombel {sortIcon("rombel")}</TableHead>
                  <TableHead>Mata Pelajaran {sortIcon("mapel")}</TableHead>
                  <TableHead>Guru Pengampu {sortIcon("guru")}</TableHead>
                  <TableHead className="text-center">Prota</TableHead>
                  <TableHead className="text-center">Promes</TableHead>
                  <TableHead className="text-center">ATP</TableHead>
                  <TableHead className="text-center">Modul Ajar</TableHead>
                  <TableHead>Kelengkapan {sortIcon("kelengkapan")}</TableHead>
                  <TableHead>Keterangan {sortIcon("keterangan")}</TableHead>
                  <TableHead>Diperiksa Oleh</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isFetching && (list?.rows ?? []).length === 0 && (
                  <TableRow><TableCell colSpan={12} className="text-center text-muted-foreground py-8">Memuat…</TableCell></TableRow>
                )}
                {!isFetching && (list?.rows ?? []).length === 0 && (
                  <TableRow><TableCell colSpan={12} className="text-center text-muted-foreground py-8">Tidak ada data</TableCell></TableRow>
                )}
                {(list?.rows ?? []).map((r: any, idx: number) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm text-muted-foreground">{(page - 1) * pageSize + idx + 1}</TableCell>
                    <TableCell className="font-medium">{r.rombel_name}</TableCell>
                    <TableCell className="text-sm">{r.mapel_nama}</TableCell>
                    <TableCell className="text-sm">{r.guru_nama}</TableCell>
                    <LinkCell href={r.prota_link} />
                    <LinkCell href={r.promes_link} />
                    <LinkCell href={r.atp_link} />
                    <LinkCell href={r.modul_ajar_link} />
                    <TableCell>
                      <div className="flex items-center gap-2 w-[110px]">
                        <Progress value={r.kelengkapan} className="h-2 flex-1" />
                        <span className="text-xs text-muted-foreground w-9 text-right">{r.kelengkapan}%</span>
                      </div>
                    </TableCell>
                    <TableCell><KetBadge ket={r.keterangan} /></TableCell>
                    <TableCell className="text-xs">
                      {r.diperiksa_oleh_nama ? (
                        <div>
                          <div>{r.diperiksa_oleh_nama}</div>
                          {r.diperiksa_at && (
                            <div className="text-muted-foreground">
                              {new Date(r.diperiksa_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                            </div>
                          )}
                        </div>
                      ) : <span className="text-muted-foreground">-</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setEditRow(r)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="text-xs text-muted-foreground">Halaman {page} dari {totalPages}</div>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(1)}>«</Button>
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <EditDialog
        row={editRow}
        onOpenChange={(o) => { if (!o) setEditRow(null); }}
        onSubmit={(v) => upsertM.mutate(v)}
        loading={upsertM.isPending}
      />
    </div>
  );
}

function pctSuffix(v: number | undefined, total: number | undefined) {
  if (!v || !total) return undefined;
  return `(${Math.round((v / total) * 100)}%)`;
}

function StatCard({ icon, label, value, suffix, tint }: {
  icon: React.ReactNode;
  label: string;
  value: number;
  suffix?: string;
  tint?: "blue" | "emerald" | "amber" | "rose";
}) {
  const tintClass = tint === "blue" ? "text-blue-600"
    : tint === "emerald" ? "text-emerald-600"
    : tint === "amber" ? "text-amber-600"
    : tint === "rose" ? "text-rose-600"
    : "text-foreground";
  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {icon}<span>{label}</span>
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className={`text-2xl font-bold ${tintClass}`}>{value}</span>
          {suffix && <span className="text-xs text-muted-foreground">{suffix}</span>}
        </div>
      </CardContent>
    </Card>
  );
}

function LinkCell({ href }: { href: string | null }) {
  if (!href) return <TableCell className="text-center text-muted-foreground">-</TableCell>;
  return (
    <TableCell className="text-center">
      <a href={href} target="_blank" rel="noreferrer"
         className="inline-flex items-center gap-1 text-blue-600 hover:underline text-xs">
        <ExternalLink className="h-3 w-3" />Lihat
      </a>
    </TableCell>
  );
}

function labelKet(k: Ket) {
  return k === "valid" ? "Valid"
    : k === "menunggu" ? "Menunggu Validasi"
    : k === "perbaikan" ? "Butuh Perbaikan"
    : "Belum Menginput";
}

function KetBadge({ ket }: { ket: Ket }) {
  const cls =
    ket === "valid" ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : ket === "menunggu" ? "bg-amber-50 text-amber-700 border-amber-200"
    : ket === "perbaikan" ? "bg-rose-50 text-rose-700 border-rose-200"
    : "bg-muted text-muted-foreground border-border";
  return <Badge variant="outline" className={`${cls} font-normal`}>{labelKet(ket)}</Badge>;
}

// ================ Edit Dialog ================
function EditDialog({ row, onOpenChange, onSubmit, loading }: {
  row: any | null;
  onOpenChange: (o: boolean) => void;
  onSubmit: (v: any) => void;
  loading: boolean;
}) {
  const [prota, setProta] = useState("");
  const [promes, setPromes] = useState("");
  const [atp, setAtp] = useState("");
  const [modul, setModul] = useState("");

  const open = !!row;
  // Reset when row changes
  useMemo(() => {
    if (row) {
      setProta(row.prota_link ?? "");
      setPromes(row.promes_link ?? "");
      setAtp(row.atp_link ?? "");
      setModul(row.modul_ajar_link ?? "");
    }
  }, [row?.id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Input Berkas Pembelajaran</DialogTitle>
        </DialogHeader>
        {row && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2 text-xs bg-muted/40 rounded-md p-3">
              <div><span className="text-muted-foreground">Rombel: </span>{row.rombel_name}</div>
              <div><span className="text-muted-foreground">Mapel: </span>{row.mapel_nama}</div>
              <div className="col-span-2"><span className="text-muted-foreground">Guru: </span>{row.guru_nama}</div>
            </div>
            {row.catatan_perbaikan && (
              <div className="rounded-md border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">
                <div className="font-medium">Catatan Perbaikan</div>
                <div>{row.catatan_perbaikan}</div>
              </div>
            )}
            <div>
              <Label className="text-xs">Link Prota</Label>
              <Input value={prota} onChange={(e) => setProta(e.target.value)} placeholder="https://…" className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Link Promes</Label>
              <Input value={promes} onChange={(e) => setPromes(e.target.value)} placeholder="https://…" className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Link ATP</Label>
              <Input value={atp} onChange={(e) => setAtp(e.target.value)} placeholder="https://…" className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Link Modul Ajar</Label>
              <Input value={modul} onChange={(e) => setModul(e.target.value)} placeholder="https://…" className="mt-1" />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700"
            disabled={loading || !row}
            onClick={() => row && onSubmit({
              rombel_mata_pelajaran_id: row.id,
              prota_link: prota.trim(),
              promes_link: promes.trim(),
              atp_link: atp.trim(),
              modul_ajar_link: modul.trim(),
            })}
          >
            {loading ? "Menyimpan…" : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
