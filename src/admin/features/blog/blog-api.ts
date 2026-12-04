import { baseApi } from "../../store/base-api";

export type BlogCoverImage = {
  id: string;
  url: string;
  alt: string | null;
  width: number | null;
  height: number | null;
};

export type AdminBlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: unknown;
  coverImageMediaId: string | null;
  coverImage: BlogCoverImage | null;
  authorName: string;
  category: string;
  tags: string[];
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  publishedAt: string | null;
  readingTimeMinutes: number;
  seo: { title?: string; description?: string } | null;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export const blogApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listAdminBlogPosts: build.query<AdminBlogPost[], { status?: "DRAFT" | "ACTIVE" | "ARCHIVED"; q?: string }>({
      query: (params) => ({
        url: "/v1/admin/blog/posts",
        params: {
          ...(params.status ? { status: params.status } : {}),
          ...(params.q ? { q: params.q } : {}),
        },
      }),
    }),
    getAdminBlogPost: build.query<AdminBlogPost, { id: string }>({
      query: ({ id }) => ({ url: `/v1/admin/blog/posts/${encodeURIComponent(id)}` }),
    }),
    createAdminBlogPost: build.mutation<
      AdminBlogPost,
      {
        title: string;
        slug?: string;
        excerpt?: string;
        content?: unknown;
        coverImageMediaId?: string | null;
        authorName?: string;
        category?: string;
        tags?: string[];
        seo?: Record<string, unknown>;
      }
    >({
      query: (body) => ({ url: "/v1/admin/blog/posts", method: "POST", body }),
    }),
    updateAdminBlogPost: build.mutation<
      AdminBlogPost,
      {
        id: string;
        body: {
          title: string;
          slug?: string;
          excerpt?: string;
          content?: unknown;
          coverImageMediaId?: string | null;
          authorName?: string;
          category?: string;
          tags?: string[];
          seo?: Record<string, unknown>;
          version: number;
        };
      }
    >({
      query: ({ id, body }) => ({ url: `/v1/admin/blog/posts/${encodeURIComponent(id)}`, method: "PUT", body }),
    }),
    publishAdminBlogPost: build.mutation<AdminBlogPost, { id: string }>({
      query: ({ id }) => ({ url: `/v1/admin/blog/posts/${encodeURIComponent(id)}/publish`, method: "POST" }),
    }),
    unpublishAdminBlogPost: build.mutation<AdminBlogPost, { id: string }>({
      query: ({ id }) => ({ url: `/v1/admin/blog/posts/${encodeURIComponent(id)}/unpublish`, method: "POST" }),
    }),
    deleteAdminBlogPost: build.mutation<{ deleted: boolean }, { id: string }>({
      query: ({ id }) => ({ url: `/v1/admin/blog/posts/${encodeURIComponent(id)}`, method: "DELETE" }),
    }),
    suggestAdminBlogCopy: build.mutation<
      {
        title: string;
        excerpt: string;
        content: unknown;
        tags: string[];
        seoTitle: string;
        seoDescription: string;
        imagesUsed: number;
      },
      {
        title: string;
        category?: string;
        tags?: string[];
        excerpt?: string;
        currentContent?: unknown;
        coverImageMediaId?: string | null;
        mode?: "write" | "refine";
        tone?: "editorial" | "storytelling" | "casual" | "guide";
        notes?: string;
        model?: string;
        keyId?: string;
      }
    >({
      query: (body) => ({ url: "/v1/admin/blog/ai/suggest", method: "POST", body }),
    }),
  }),
});

export const {
  useListAdminBlogPostsQuery,
  useGetAdminBlogPostQuery,
  useCreateAdminBlogPostMutation,
  useUpdateAdminBlogPostMutation,
  usePublishAdminBlogPostMutation,
  useUnpublishAdminBlogPostMutation,
  useDeleteAdminBlogPostMutation,
  useSuggestAdminBlogCopyMutation,
} = blogApi;
