import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/kbm")({
  head: () => ({ meta: [{ title: "KBM — SUPREME XPOES" }] }),
  component: () => (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Kegiatan Belajar Mengajar</h1>
      <Card>
        <CardHeader><CardTitle className="text-base">Segera hadir</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Modul KBM (input agenda, laporan, berkas pembelajaran) sedang disiapkan.
        </CardContent>
      </Card>
    </div>
  ),
});
