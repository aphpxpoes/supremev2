import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";

export const Route = createFileRoute("/_authenticated/konsentrasi")({
  head: () => ({ meta: [{ title: "Konsentrasi Keahlian — SUPREME XPOES" }] }),
  component: () => <PlaceholderPage title="Konsentrasi Keahlian" description="Kelola daftar konsentrasi keahlian sekolah." />,
});
