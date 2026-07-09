import { createFileRoute } from "@tanstack/react-router";
import { PembelajaranPlaceholder } from "@/components/pembelajaran-placeholder";

export const Route = createFileRoute("/_authenticated/pembelajaran/pengaturan")({
  head: () => ({ meta: [{ title: "Pengaturan Pembelajaran — SUPREME XPOES" }] }),
  component: () => <PembelajaranPlaceholder title="Pengaturan Pembelajaran" />,
});
