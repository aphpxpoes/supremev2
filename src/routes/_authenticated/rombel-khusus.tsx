import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";

export const Route = createFileRoute("/_authenticated/rombel-khusus")({
  head: () => ({ meta: [{ title: "Rombel Khusus — SUPREME XPOES" }] }),
  component: () => <PlaceholderPage title="Rombel Khusus" description="Kelola rombel khusus seperti ekstrakurikuler / kelompok belajar." />,
});
