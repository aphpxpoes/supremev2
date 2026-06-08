import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";

export const Route = createFileRoute("/_authenticated/periode")({
  head: () => ({ meta: [{ title: "Manajemen Periode — SUPREME XPOES" }] }),
  component: () => <PlaceholderPage title="Manajemen Periode" description="Kelola tahun ajaran dan semester aktif." />,
});
