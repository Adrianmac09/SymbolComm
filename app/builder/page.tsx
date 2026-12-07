import type { Metadata } from "next";
import { BuilderView } from "@/components/builder-view";

export const metadata: Metadata = { title: "Build" };

export default function BuilderPage() {
  return <BuilderView />;
}
