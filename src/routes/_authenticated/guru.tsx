import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";

export const Route = createFileRoute("/_authenticated/guru")({
  head: () => ({ meta: [{ title: "Manajemen Guru — SUPREME XPOES" }] }),
  component: () => <PlaceholderPage title="Manajemen Guru" description="Kelola data guru dan tenaga pendidik." />,
});
