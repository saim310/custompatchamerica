import PageBanner from "@/components/PageBanner";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  ArrowRight,
  CalendarDays,
  UserRound,
  BookOpen,
} from "lucide-react";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { listPosts } from "@/lib/blog-store";

export const dynamic = "force-dynamic";

const BASE_URL = "https://www.custompatchamerica.com";


// SEO METADATA

export const metadata: Metadata = {
  title: {
    absolute:
      "Custom Patch Blog, Guides & Design Tips | Custom Patch America",
  },

  description:
    "Explore expert custom patch guides, design inspiration, backing options, embroidery tips and everything you need to know about custom patches.",

  alternates: {
    canonical: `${BASE_URL}/blog`,
  },

  robots: {
    index: true,
    follow: true,
  },

  openGraph: {
    title: "Custom Patch Blog | Custom Patch America",

    description:
      "Discover custom patch guides, design inspiration and expert advice.",

    url: `${BASE_URL}/blog`,
    siteName: "Custom Patch America",
    type: "website",
    locale: "en_US",
  },

  twitter: {
    card: "summary_large_image",

    title:
      "Custom Patch Blog | Custom Patch America",

    description:
      "Explore custom patch guides and design inspiration.",
  },
};


// FORMAT BLOG DATE

function formatDate(value?: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}


// PUBLIC BLOG LISTING

export default async function BlogPage() {

  const posts = (await listPosts())
    .filter(
      post =>
        post.status === "published" &&
        post.slug !== "test"
    )
    .sort((a, b) => {
      const dateA =
        Date.parse(a.publishedAt || a.updatedAt) || 0;

      const dateB =
        Date.parse(b.publishedAt || b.updatedAt) || 0;

      return dateB - dateA;
    });


  return (

    <div id="top" className="overflow-x-clip">

      <Header servicePage />

      <main>


        {/* BLOG PAGE BANNER */}

        <PageBanner
          badge="The patch journal"

          heading={[
            "Small patches.",
            "Big ideas.",
          ]}

          lead="Inspiration for your next custom patch."

          description="Explore design inspiration, practical guides, and the details that help bring your custom patches to life."

          primary={{
            label: "Explore the guides",
            href: "#articles-heading",
          }}

          secondary={{
            label: "Tell us your idea",
            href: "/contact-us",
          }}
        />


        {/* BLOG ARTICLES */}

        <section
          aria-labelledby="articles-heading"
          className="mx-auto max-w-[1280px] px-6 py-14 sm:py-20"
        >

          <div className="mb-9">

            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#0963d6]">
              CUSTOM PATCH AMERICA BLOG
            </p>

            <h2
              id="articles-heading"
              className="text-3xl font-extrabold text-navy"
            >
              Latest Guides & Articles
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#587092]">
              Expert advice, creative ideas and everything
              you need to know about custom patches.
            </p>

          </div>


          {/* BLOG CARDS */}

          {posts.length > 0 ? (

            <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">

              {posts.map(post => {

                const publishedDate =
                  formatDate(post.publishedAt);

                const description =
                  post.excerpt?.trim() ||
                  post.metaDescription?.trim() ||
                  "";

                return (

                  <article
                    key={post.slug}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#dce8f6] bg-white shadow-[0_10px_30px_#12305508] transition-shadow hover:shadow-lg"
                  >

                    <Link
                      href={`/blog/${post.slug}`}
                      className="flex h-full flex-col focus-visible:outline-2 focus-visible:outline-[#0963d6]"
                    >


                      {/* FEATURED IMAGE */}

                      <div className="relative flex h-[250px] items-center justify-center overflow-hidden bg-[#f1f7ff]">

                        <Image
                          src={post.image}

                          alt={
                            post.imageAlt?.trim() ||
                            post.title
                          }

                          width={640}
                          height={400}

                          sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"

                          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"

                          unoptimized
                        />

                      </div>


                      {/* BLOG INFORMATION */}

                      <div className="flex flex-1 flex-col p-6">


                        {/* CATEGORY */}

                        <p className="text-xs font-bold uppercase tracking-wider text-[#0963d6]">
                          {post.category}
                        </p>


                        {/* AUTHOR AND DATE */}

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#587092]">

                          <span className="inline-flex items-center gap-1.5">

                            <UserRound
                              size={14}
                              aria-hidden="true"
                            />

                            {post.author || "Admin"}

                          </span>

                          {publishedDate && (

                            <span className="inline-flex items-center gap-1.5">

                              <CalendarDays
                                size={14}
                                aria-hidden="true"
                              />

                              <time dateTime={post.publishedAt}>
                                {publishedDate}
                              </time>

                            </span>

                          )}

                        </div>


                        {/* BLOG TITLE */}

                        <h3 className="mt-4 text-xl font-bold leading-snug text-navy transition-colors group-hover:text-[#0963d6]">

                          {post.title}

                        </h3>


                        {/* BLOG DESCRIPTION */}

                        {description && (

                          <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#587092]">

                            {description}

                          </p>

                        )}


                        {/* BLOG TAGS */}

                        {!!post.tags?.length && (

                          <div className="mt-4 flex flex-wrap gap-2">

                            {post.tags
                              .slice(0, 3)
                              .map((tag, index) => (

                                <span
                                  key={`${tag}-${index}`}
                                  className="rounded-full bg-[#f1f7ff] px-3 py-1 text-[11px] font-medium text-[#0963d6]"
                                >

                                  {tag}

                                </span>

                              ))}

                          </div>

                        )}


                        {/* READ MORE */}

                        <div className="mt-auto pt-6">

                          <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0963d6]">

                            Read Article

                            <ArrowRight
                              size={17}
                              aria-hidden="true"
                              className="transition-transform group-hover:translate-x-1"
                            />

                          </span>

                        </div>

                      </div>

                    </Link>

                  </article>

                );

              })}

            </div>

          ) : (

            /* EMPTY BLOG STATE */

            <div className="rounded-2xl border border-dashed border-[#dce8f6] bg-[#f7faff] px-6 py-16 text-center">

              <BookOpen
                size={42}
                className="mx-auto text-[#0963d6]"
                aria-hidden="true"
              />

              <h3 className="mt-5 text-xl font-bold text-navy">

                New stories are coming soon.

              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#587092]">

                We are preparing helpful guides,
                design inspiration and expert advice
                for your next custom patch project.

              </p>

            </div>

          )}


          {/* CALL TO ACTION */}

          <div className="mt-14 rounded-3xl bg-navy px-7 py-10 text-center text-white">

            <h2 className="text-2xl font-bold">

              Have an idea for your next patch?

            </h2>

            <p className="mt-3 text-[#c1d2e8]">

              Tell us about your design and
              we&apos;ll help you take the next step.

            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">

              <Link
                href="/get-a-quote"
                className="inline-block rounded-lg bg-brand-red px-6 py-3 font-bold text-white hover:bg-[#d91825]"
              >

                Get a Free Quote

              </Link>

              <Link
                href="/contact-us"
                className="inline-block rounded-lg border border-white/30 px-6 py-3 font-bold text-white hover:bg-white/10"
              >

                Contact Us

              </Link>

            </div>

          </div>

        </section>

      </main>

      <Footer servicePage />

    </div>

  );

}