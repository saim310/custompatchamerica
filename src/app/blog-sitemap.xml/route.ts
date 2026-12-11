import { getServerSideSitemap } from "next-sitemap";
import { listPosts } from "@/lib/blog-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BASE_URL = "https://www.custompatchamerica.com";

export async function GET() {
  const posts = await listPosts();

  const slugs = [
    ...new Set(
      posts
        .map((post) => post.slug)
        .filter((slug) => slug && slug !== "test")
    ),
  ];

  const fields = slugs.map((slug) => ({
    loc: `${BASE_URL}/blog/${encodeURIComponent(slug)}`,
  }));

  return getServerSideSitemap(fields);
}