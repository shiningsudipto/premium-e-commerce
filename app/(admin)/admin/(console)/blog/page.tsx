import type { Metadata } from "next";
import { Suspense } from "react";
import { BlogListScreen } from "@/src/admin/features/blog/blog-list-screen";

export const metadata: Metadata = { title: "Blog" };

export default function AdminBlogPage() {
  return (
    <Suspense>
      <BlogListScreen />
    </Suspense>
  );
}
