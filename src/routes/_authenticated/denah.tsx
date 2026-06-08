import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";

export const Route = createFileRoute("/_authenticated/denah")({
  head: () => ({ meta: [{ title: "Manajemen Denah — SUPREME XPOES" }] }),
  component: () => <PlaceholderPage title="Manajemen Denah" description="Kelola denah ruang dan tata letak sekolah." />,
});
