import { createFileRoute } from "@tanstack/react-router";
import { PembelajaranPlaceholder } from "@/components/pembelajaran-placeholder";

export const Route = createFileRoute("/_authenticated/pembelajaran/administrasi")({
  head: () => ({ meta: [{ title: "Administrasi Pembelajaran — SUPREME XPOES" }] }),
  component: () => <PembelajaranPlaceholder title="Administrasi Pembelajaran" />,
});
