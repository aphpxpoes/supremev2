import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, GraduationCap, BookOpen, CalendarCheck } from "lucide-react";
import { getDashboardStats } from "@/lib/dashboard.functions";

const statsQO = queryOptions({
  queryKey: ["dashboard-stats"],
  queryFn: () => getDashboardStats(),
});

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — SUPREME XPOES" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(statsQO),
  component: Dashboard,
  errorComponent: ({ error }) => <div className="text-destructive">Gagal memuat: {error.message}</div>,
});

function Dashboard() {
  const { data } = useSuspenseQuery(statsQO);
  const stats = [
    { label: "Guru", value: data.guru, icon: Users },
    { label: "Murid", value: data.murid, icon: GraduationCap },
    { label: "Rombel", value: data.rombel, icon: BookOpen },
    { label: "Presensi Hari Ini", value: data.presensiHariIni, icon: CalendarCheck },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Ringkasan operasional madrasah.</p>
      </div>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
              <s.icon className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{s.value.toLocaleString("id-ID")}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle>Selamat datang di SUPREME XPOES</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>Gunakan menu di sisi kiri untuk mengakses modul:</p>
          <ul className="list-disc pl-5">
            <li><span className="font-medium text-foreground">Presensi</span> — input kehadiran siswa per rombel</li>
            <li><span className="font-medium text-foreground">KBM</span> — agenda dan laporan kegiatan belajar (segera)</li>
            <li><span className="font-medium text-foreground">Master Data</span> — daftar rombel, guru, mata pelajaran</li>
            <li><span className="font-medium text-foreground">Impor Backup</span> — status data lama</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
