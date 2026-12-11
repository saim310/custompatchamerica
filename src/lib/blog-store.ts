import {
  mkdir,
  readFile,
  readdir,
  rename,
  writeFile,
  open,
  unlink,
} from "node:fs/promises";

import { randomUUID } from "node:crypto";
import path from "node:path";
import { posts } from "@/data/blog";
import { mongoConfigured } from "@/lib/mongodb";
import { mongoListPosts, mongoSavePost } from "@/lib/blog-mongo";
import type { BlogPost } from "@/lib/blog-types";
import sanitizeHtml from "sanitize-html";


// STORAGE DIRECTORY

export function storageDirectory() {
  const configured = process.env.BLOG_STORAGE_DIR;

  if (configured && !path.isAbsolute(configured)) {
    throw new Error(
      "BLOG_STORAGE_DIR must be an absolute path."
    );
  }

  if (!configured && process.env.NODE_ENV === "production") {
    throw new Error(
      "Set BLOG_STORAGE_DIR to a private persistent directory before saving posts."
    );
  }

  return configured || path.join(process.cwd(), ".data", "blog");
}


// LIST BLOG POSTS

export async function listPosts(
  includeDrafts = false
): Promise<BlogPost[]> {

  if (mongoConfigured()) {
    return mongoListPosts(includeDrafts);
  }

  const merged = new Map<string, BlogPost>(
    posts.map(post => [
      post.slug,
      {
        ...post,
        status: "published",
        updatedAt: "",
        revision: "seed",
      },
    ])
  );

  if (
    process.env.BLOG_STORAGE_DIR ||
    process.env.NODE_ENV !== "production"
  ) {
    const dir = path.join(storageDirectory(), "posts");

    let names: string[];

    try {
      names = await readdir(dir);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }

      names = [];
    }

    for (const name of names.filter(name =>
      /^[a-z0-9-]+\.json$/.test(name)
    )) {
      const post: BlogPost = JSON.parse(
        await readFile(path.join(dir, name), "utf8")
      );

      merged.set(post.slug, post);
    }
  }

  return [...merged.values()]
    .filter(
      post => includeDrafts || post.status === "published"
    )
    .sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
}


// SAVE OR UPDATE BLOG POST

export async function savePost(input: unknown) {

  if (!input || typeof input !== "object") {
    throw new Error("Invalid post.");
  }

  const value = input as Record<string, unknown>;

  const text = (
    key: string,
    max: number,
    required = true
  ) => {
    const field = value[key];

    if (
      typeof field !== "string" ||
      field.length > max ||
      (required && !field.trim())
    ) {
      throw new Error(
        `Please check ${key} (maximum ${max} characters).`
      );
    }

    return field.trim();
  };

  const optionalText = (key: string, max: number) => {
    if (value[key] === undefined) return "";

    return text(key, max, false);
  };


  // URL SLUG VALIDATION

  const slug = text("slug", 100);

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(
      "Use lowercase letters, numbers and single hyphens in the URL slug."
    );
  }


  // FEATURED IMAGE VALIDATION

  const image = text("image", 200);

  if (
    !/^\/images\/[a-zA-Z0-9_./ -]+$/.test(image) &&
    !/^\/api\/blog-images\/[a-f0-9-]+\.(png|jpg|webp)$/.test(image)
  ) {
    throw new Error(
      "Please upload a cover image or select an existing image."
    );
  }


  // RELATED SERVICE PAGE

  const service = text("service", 200);

  if (!/^\/(?!\/)[a-zA-Z0-9/#-]*$/.test(service)) {
    throw new Error(
      "The related page must be a local website path."
    );
  }


  // PUBLISHING STATUS

  if (
    value.status !== "draft" &&
    value.status !== "published"
  ) {
    throw new Error("Invalid post status.");
  }


  // SANITIZE RICH TEXT HTML CONTENT

  const content = sanitizeHtml(
    optionalText("content", 200000),
    {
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
        a: ["href", "title"],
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
          "ql-indent-*",
          "ql-size-small",
          "ql-size-large",
          "ql-size-huge",
          "ql-code-block",
          "ql-code-block-container",
        ],
      },

      allowedSchemes: [
        "http",
        "https",
        "mailto",
        "tel",
      ],

      allowedSchemesByTag: {
        img: ["http", "https"],
      },

      allowProtocolRelative: false,
    }
  );


  // EXISTING BLOG SECTIONS
  // Retained for compatibility with older articles.

  const sections = Array.isArray(value.sections)
    ? value.sections
        .filter(
          section =>
            section &&
            typeof section.heading === "string" &&
            typeof section.text === "string" &&
            section.heading.trim() &&
            section.text.trim()
        )
        .map(section => ({
          heading: section.heading.trim().slice(0, 200),
          text: section.text.trim().slice(0, 20000),
        }))
        .slice(0, 40)
    : [];


  // CHECK THAT PUBLISHED BLOG HAS CONTENT

  const plainContent = sanitizeHtml(content, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/&nbsp;/g, " ")
    .trim();

  if (
    value.status === "published" &&
    !plainContent &&
    sections.length === 0
  ) {
    throw new Error("Please enter your blog content.");
  }


  // BLOG TAGS

  const tags = Array.isArray(value.tags)
    ? [
        ...new Set(
          value.tags
            .filter(
              (tag): tag is string =>
                typeof tag === "string"
            )
            .map(tag => tag.trim().slice(0, 80))
            .filter(Boolean)
        ),
      ].slice(0, 30)
    : [];


  // PUBLICATION DATE

  const publishedAt = optionalText("publishedAt", 40);

  if (
    publishedAt &&
    Number.isNaN(Date.parse(publishedAt))
  ) {
    throw new Error("Invalid publication date.");
  }


  // COMPLETE BLOG DATA

  const post: BlogPost = {

    // URL
    slug,

    // SEO settings
seoTitle: optionalText("seoTitle", 180),
metaDescription: optionalText("metaDescription", 500),
focusKeyword: optionalText("focusKeyword", 150),

    // Blog information
    title: text("title", 180),
    category: text("category", 80),
    excerpt: optionalText("excerpt", 500),

    author: optionalText("author", 100) || "Admin",
    tags,

    publishedAt:
      publishedAt ||
      (
        value.status === "published"
          ? new Date().toISOString()
          : ""
      ),

    // Featured image
    image,
    imageAlt: optionalText("imageAlt", 250),

    // Rich text content
    content,

    // Legacy content
    sections,

    // Related service
    service,

    // Publishing information
    status: value.status,
    updatedAt: new Date().toISOString(),
    revision: randomUUID(),
  };


  // SAVE TO MONGODB

  if (mongoConfigured()) {
    return mongoSavePost(post, value.revision);
  }


  // LOCAL FILE STORAGE FALLBACK

  const dir = path.join(storageDirectory(), "posts");

  await mkdir(dir, { recursive: true });

  let lock;

  try {
    lock = await open(
      path.join(dir, ".write-lock"),
      "wx"
    );
  } catch {
    throw new Error(
      "Another post is being saved. Please retry."
    );
  }

  const temporary = path.join(
    dir,
    `.${randomUUID()}.tmp`
  );

  try {

    const existing = (await listPosts(true)).find(
      item => item.slug === slug
    );

    if (
      existing &&
      value.revision !== existing.revision
    ) {
      throw new Error(
        "This URL already exists or the post changed in another tab. Reload before editing."
      );
    }

    if (!existing && value.revision) {
      throw new Error(
        "The original post could not be found. Reload before editing."
      );
    }

    await writeFile(
      temporary,
      JSON.stringify(post),
      { flag: "wx" }
    );

    await rename(
      temporary,
      path.join(dir, `${slug}.json`)
    );

  } finally {

    await unlink(temporary).catch(() => {});

    await lock.close();

    await unlink(path.join(dir, ".write-lock"));
  }

  return post;
}