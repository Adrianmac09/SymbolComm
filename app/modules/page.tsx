import type { Metadata } from "next";
import { ModulesView } from "@/components/modules-view";

export const metadata: Metadata = { title: "Learn" };

export default function ModulesPage() {
  return <ModulesView />;
}
