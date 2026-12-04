import type { Metadata } from "next";
import { Suspense } from "react";
import { BlogEditorScreen } from "@/src/admin/features/blog/blog-editor-screen";

export const metadata: Metadata = { title: "Edit blog post" };

export default async function AdminBlogEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <BlogEditorScreen id={id} />
    </Suspense>
  );
}
