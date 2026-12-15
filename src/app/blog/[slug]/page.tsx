import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { listPosts } from "@/lib/blog-store";

import sanitizeHtml from "sanitize-html";
import styles from "./article.module.css";
import BlogTableOfContents from "./BlogTableOfContents";
import { indexArticle } from "./indexArticle";

export const dynamic = "force-dynamic";

const BASE_URL = "https://www.custompatchamerica.com";

type Props = {
  params: Promise<{ slug: string }>;
};

const getPost = cache(async (slug: string) => {
  const posts = await listPosts();
  return posts.find(
    post =>
      post.slug === slug &&
      post.status === "published"
  );
});

function formatDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function isoDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? undefined
    : date.toISOString();
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) {
    return {
      title: "Blog Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title =
    post.seoTitle?.trim() ||
    `${post.title} | Custom Patch America`;

  const description =
    post.metaDescription?.trim() ||
    post.excerpt;

  const canonical = `${BASE_URL}/blog/${encodeURIComponent(post.slug)}`;
  const imageUrl = new URL(post.image, BASE_URL).toString();

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical,
    },
    robots: {
      index: post.slug !== "test",
      follow: true,
    },
    authors: [
      {
        name: post.author || "Custom Patch America",
      },
    ],
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Custom Patch America",
      type: "article",
      locale: "en_US",
      publishedTime: isoDate(post.publishedAt),
      modifiedTime: isoDate(post.updatedAt),
      authors: [post.author || "Custom Patch America"],
      tags: post.tags || [],
      images: [
        {
          url: imageUrl,
          alt: post.imageAlt || post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

function safeContent(content: string) {
  return sanitizeHtml(content, {
    allowedTags: [
      "p",
      "div",
      "span",
      "br",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "ul",
      "ol",
      "li",
      "blockquote",
      "pre",
      "code",
      "a",
      "img",
      "hr",
      "table",
      "thead",
      "tbody",
      "tfoot",
      "tr",
      "th",
      "td",
      "sup",
      "sub",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "width", "height"],
      li: ["data-list"],
      td: ["colspan", "rowspan", "data-row"],
      th: ["colspan", "rowspan"],
    },
    allowedClasses: {
      "*": [
        "ql-align-center",
        "ql-align-right",
        "ql-align-justify",
        "ql-direction-rtl",
        "ql-indent-1",
        "ql-indent-2",
        "ql-indent-3",
        "ql-size-small",
        "ql-size-large",
        "ql-size-huge",
        "ql-code-block",
        "ql-code-block-container",
      ],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: {
      img: ["http", "https"],
    },
    allowProtocolRelative: false,
  });
}

export default async function BlogArticle({
  params,
}: Props) {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) notFound();

  const publishedDate = formatDate(post.publishedAt);
  const { content, headings } = indexArticle(
    post.content ? safeContent(post.content) : "",
    post.sections || []
  );
  const canonical = `${BASE_URL}/blog/${encodeURIComponent(post.slug)}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    image: new URL(post.image, BASE_URL).toString(),
    url: canonical,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonical,
    },
    datePublished: isoDate(post.publishedAt),
    dateModified: isoDate(post.updatedAt),
    author: {
      "@type": "Organization",
      name: post.author || "Custom Patch America",
    },
    publisher: {
      "@type": "Organization",
      name: "Custom Patch America",
      url: BASE_URL,
    },
    articleSection: post.category,
    keywords: post.tags?.join(", ") || undefined,
  };

  return (
    <div id="top" className="overflow-x-clip">
      <Header servicePage />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <main className="mx-auto max-w-[1180px] px-6 py-12 sm:py-16">
        <div className="mx-auto max-w-[1100px]">
          <Link
            href="/blog"
            className="text-sm font-semibold text-[#0963d6] hover:underline"
          >
            &larr; All guides
          </Link>

          <article className="mt-8">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0963d6]">
              {post.category}
            </p>

            <h1 className="mt-4 text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.15] tracking-tight text-balance text-[#0f2744]">
              {post.title}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-[#587092]">
              <span>By {post.author || "Custom Patch America"}</span>
              {publishedDate && (
                <>
                  <span>•</span>
                  <time dateTime={post.publishedAt}>{publishedDate}</time>
                </>
              )}
            </div>

            {post.excerpt &&
              post.excerpt !== post.metaDescription && (
                <p className="mt-7 max-w-[760px] text-[19px] leading-[1.8] text-[#4f6788]">
                  {post.excerpt}
                </p>
              )}

            <div className="my-10 overflow-hidden rounded-[22px] border border-[#dce8f6] bg-[#f1f7ff] shadow-sm">
              <Image
                src={post.image}
                alt={post.imageAlt || post.title}
                width={1200}
                height={630}
                sizes="(max-width: 768px) 100vw, 860px"
                className="h-auto max-h-[560px] w-full object-cover"
                unoptimized
                priority
              />
            </div>

            <div className={styles.layout}>
              <BlogTableOfContents key={slug} headings={headings} />
              <div id="article-body" className={styles.body}>
              {content ? (
                <div
                  className={styles.content}
                  dangerouslySetInnerHTML={{ __html: content }}
                />
              ) : (
                <div className={styles.content}>
                  {(post.sections || []).map((section, index) => (
                    <section key={index}>
                      <h2 id={headings[index].id} tabIndex={-1}>
                        {section.heading}
                      </h2>
                      <p className="whitespace-pre-wrap">
                        {section.text}
                      </p>
                    </section>
                  ))}
                </div>
              )}

              </div>
            </div>

            <div className={styles.after}>
              {!!post.tags?.length && (
                <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-[#dce8f6] pt-7">
                  <span className="mr-2 text-sm font-semibold text-[#132a45]">
                    Tags:
                  </span>

                  {post.tags.map((tag, index) => (
                    <span
                      key={`${tag}-${index}`}
                      className="rounded-full border border-[#dce8f6] bg-[#f1f7ff] px-4 py-2 text-xs font-medium text-[#0963d6]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-14 rounded-[22px] border border-[#dce8f6] bg-[#f7faff] p-8">
                <h2 className="text-2xl font-bold text-[#132a45]">
                  Ready for the next step?
                </h2>

                <p className="mt-3 text-[15px] leading-7 text-[#587092]">
                  Explore your custom patch options or tell us about your next
                  project.
                </p>

                <div className="mt-6 flex flex-wrap gap-5">
                  <Link
                    href={post.service}
                    className="font-bold text-[#0963d6] underline underline-offset-4"
                  >
                    Explore options
                  </Link>

                  <Link
                    href="/contact-us"
                    className="font-bold text-[#0963d6] underline underline-offset-4"
                  >
                    Contact us
                  </Link>

                  <Link
                    href="/get-a-quote"
                    className="font-bold text-[#0963d6] underline underline-offset-4"
                  >
                    Get a free quote
                  </Link>
                </div>
              </div>
            </div>
          </article>
        </div>
      </main>

      <Footer servicePage />
    </div>
  );
}
