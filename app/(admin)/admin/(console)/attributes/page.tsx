import type { Metadata } from "next";
import { Suspense } from "react";
import { AttributesScreen } from "@/src/admin/features/attributes/attributes-screen";

export const metadata: Metadata = { title: "Attributes" };

export default function Page() {
  return (
    <Suspense>
      <AttributesScreen />
    </Suspense>
  );
}
