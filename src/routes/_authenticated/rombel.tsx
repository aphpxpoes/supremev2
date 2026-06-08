import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";

export const Route = createFileRoute("/_authenticated/rombel")({
  head: () => ({ meta: [{ title: "Manajemen Rombel — SUPREME XPOES" }] }),
  component: () => <PlaceholderPage title="Manajemen Rombel" description="Kelola data rombongan belajar (kelas)." />,
});
