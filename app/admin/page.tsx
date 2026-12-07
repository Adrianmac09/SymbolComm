import type { Metadata } from "next";
import { AdminView } from "@/components/admin-view";

export const metadata: Metadata = { title: "Parent" };

export default function AdminPage() {
  return <AdminView />;
}
