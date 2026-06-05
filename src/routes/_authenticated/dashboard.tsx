import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, GraduationCap, BookOpen, CalendarCheck } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

const stats = [
  { label: "Guru", value: "—", icon: Users },
  { label: "Murid", value: "—", icon: GraduationCap },
  { label: "Rombel", value: "—", icon: BookOpen },
  { label: "Presensi Hari Ini", value: "—", icon: CalendarCheck },
];

function Dashboard() {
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
              <div className="text-3xl font-bold">{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Selamat datang</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>Aplikasi sedang dibangun ulang. Modul yang akan tersedia berikutnya:</p>
          <ul className="list-disc pl-5">
            <li>Impor data dari backup JSON</li>
            <li>Presensi (input, laporan, revisi)</li>
            <li>KBM (input, agenda, berkas)</li>
            <li>Modul lain (perpustakaan, sarpras, persuratan, TPG, dsb.)</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
