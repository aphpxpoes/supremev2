import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";

export const Route = createFileRoute("/_authenticated/mapel")({
  head: () => ({ meta: [{ title: "Manajemen Mata Pelajaran — SUPREME XPOES" }] }),
  component: () => <PlaceholderPage title="Manajemen Mata Pelajaran" description="Kelola daftar mata pelajaran." />,
});
