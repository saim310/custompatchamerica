"use client";

import {
  useState,
  useRef,
  useEffect,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

import {
  ArrowUpRight,
  BookOpen,
  FileText,
  ImagePlus,
  LogOut,
  Plus,
  Save,
  Search,
  Eye,
  PenLine,
  CheckCircle2,
  ImageIcon,
  CalendarDays,
  Type,
  ArrowLeft,
  AlertCircle,
  Clock,
  Link2,
  BarChart3,
  Target,
  Table2,
} from "lucide-react";

import type { BlogPost } from "@/lib/blog-types";
import "quill/dist/quill.snow.css";

const BASE_URL = "https://www.custompatchamerica.com";


// DEFAULT BLOG DATA

const blank = (): BlogPost => ({
  slug: "",
  title: "",
  seoTitle: "",
  metaDescription: "",
  focusKeyword: "",
  category: "Patch guide",
  author: "Admin",
  tags: [],
  publishedAt: new Date().toISOString().slice(0, 10),

  image: "/images/categories/EMBROIDERY.png",
  imageAlt: "",

  excerpt: "",
  content: "",

  service: "/contact-us",
  sections: [],

  status: "draft",
  updatedAt: "",
  revision: "",
});


// API REQUEST

async function request(
  url: string,
  options: RequestInit
) {
  const response = await fetch(url, options);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error ||
      "Something went wrong. Please try again."
    );
  }

  return result;
}


// CREATE URL SLUG

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100)
    .replace(/-$/, "");
}


// ESCAPE LEGACY HTML

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}


// CONVERT OLD BLOG CONTENT

function getBlogContent(post: BlogPost) {
  if (post.content?.trim()) {
    return post.content;
  }

  return (post.sections || [])
    .map(
      section =>
        `<h2>${escapeHtml(section.heading)}</h2>` +
        `<p>${escapeHtml(section.text).replace(
          /\n/g,
          "<br>"
        )}</p>`
    )
    .join("");
}


// SEO TEXT NORMALIZATION

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}


// SEO ANALYSIS COMPONENT

function SEOAnalysis({
  post,
}: {
  post: BlogPost;
}) {
  const keyword = normalizeText(
    post.focusKeyword || ""
  );

  const seoTitle = post.seoTitle || "";
  const description = post.metaDescription || "";

  const [analysis, setAnalysis] = useState({
    wordCount: 0,
    characterCount: 0,
    readingTime: 0,
    internalLinks: 0,
    externalLinks: 0,
    imageCount: 0,
    missingAlt: 0,
    headings: 0,
    keywordInContent: false,
    keywordInHeading: false,
    keywordInIntroduction: false,
    keywordOccurrences: 0,
  });

  function containsKeyword(value: string) {
    if (!keyword) return false;

    return ` ${normalizeText(value)} `.includes(
      ` ${keyword} `
    );
  }


  // ANALYZE BLOG CONTENT

  useEffect(() => {
    const document = new DOMParser().parseFromString(
      post.content || "",
      "text/html"
    );

    document
      .querySelectorAll("script, style")
      .forEach(element => element.remove());

    document
      .querySelectorAll("p, div, h2, h3, h4, h5, h6, li, td, br")
      .forEach(element => {
        element.appendChild(
          document.createTextNode(" ")
        );
      });

    const content =
      document.body.textContent?.trim() || "";

    const words = content
      .split(/\s+/)
      .filter(Boolean);

    const headings = Array.from(
      document.querySelectorAll("h2, h3, h4, h5, h6")
    );

    const images = Array.from(
      document.querySelectorAll("img")
    );

    let internalLinks = 0;
    let externalLinks = 0;

    document
      .querySelectorAll("a[href]")
      .forEach(link => {
        const href =
          link.getAttribute("href")?.trim() || "";

        if (!href || href.startsWith("#")) return;

        try {
          const url = new URL(href, BASE_URL);

          if (
            url.protocol !== "http:" &&
            url.protocol !== "https:"
          ) {
            return;
          }

          const hostname = url.hostname
            .toLowerCase()
            .replace(/^www\./, "");

          if (hostname === "custompatchamerica.com") {
            internalLinks++;
          } else {
            externalLinks++;
          }
        } catch {
          // Ignore invalid links.
        }
      });

    const normalizedContent =
      normalizeText(content);

    const matchKeyword = (text: string) =>
      !!keyword &&
      ` ${normalizeText(text)} `.includes(
        ` ${keyword} `
      );

    const occurrences = keyword
      ? (` ${normalizedContent} `.match(
          new RegExp(`\\b${keyword}\\b`, "g")
        ) || []).length
      : 0;

    setAnalysis({
      wordCount: words.length,
      characterCount: content.length,

      readingTime: words.length
        ? Math.ceil(words.length / 220)
        : 0,

      internalLinks,
      externalLinks,

      imageCount: images.length,

      missingAlt: images.filter(
        image => !image.getAttribute("alt")?.trim()
      ).length,

      headings: headings.length,

      keywordInContent: matchKeyword(content),

      keywordInHeading: headings.some(
        heading =>
          matchKeyword(heading.textContent || "")
      ),

      keywordInIntroduction: matchKeyword(
        words.slice(0, 100).join(" ")
      ),

      keywordOccurrences: occurrences,
    });
  }, [post.content, keyword]);


  // SEO SCORING CHECKLIST

  const checks = [
    {
      label: "Focus keyword is configured",
      passed: Boolean(keyword),
      weight: 5,
    },
    {
      label: "Focus keyword appears in SEO title",
      passed: containsKeyword(seoTitle),
      weight: 10,
    },
    {
      label: "Focus keyword appears in meta description",
      passed: containsKeyword(description),
      weight: 10,
    },
    {
      label: "Focus keyword appears in URL slug",
      passed: containsKeyword(
        post.slug.replace(/-/g, " ")
      ),
      weight: 5,
    },
    {
      label: "Focus keyword appears in H1 title",
      passed: containsKeyword(post.title),
      weight: 5,
    },
    {
      label: "Focus keyword appears in article content",
      passed: analysis.keywordInContent,
      weight: 10,
    },
    {
      label: "Focus keyword appears in a subheading",
      passed: analysis.keywordInHeading,
      weight: 5,
    },
    {
      label: "Focus keyword appears within the first 100 words",
      passed: analysis.keywordInIntroduction,
      weight: 5,
    },
    {
      label: "SEO title is between 30 and 60 characters",
      passed:
        seoTitle.length >= 30 &&
        seoTitle.length <= 60,
      weight: 5,
    },
    {
      label: "Meta description is between 120 and 160 characters",
      passed:
        description.length >= 120 &&
        description.length <= 160,
      weight: 5,
    },
    {
      label: "Article contains at least 600 words",
      passed: analysis.wordCount >= 600,
      weight: 10,
    },
    {
      label: "Article contains at least one internal link",
      passed: analysis.internalLinks >= 1,
      weight: 10,
    },
    {
      label: "Featured image has ALT text",
      passed: Boolean(post.imageAlt?.trim()),
      weight: 5,
    },
    {
      label: "All article images have ALT text",
      passed: analysis.missingAlt === 0,
      weight: 5,
    },
    {
      label: "Article contains descriptive subheadings",
      passed: analysis.headings >= 2,
      weight: 5,
    },
  ];

  const score = checks.reduce(
    (total, check) =>
      total + (check.passed ? check.weight : 0),
    0
  );

  const scoreColor =
    score >= 80
      ? "#16a34a"
      : score >= 50
        ? "#d97706"
        : "#dc2626";

  const scoreLabel =
    score >= 80
      ? "Well optimized"
      : score >= 50
        ? "Needs improvement"
        : "Optimization required";


  return (
    <section className="cpa-form-section">

      <h2 className="cpa-section-title">
        <BarChart3 size={16} />
        SEO ANALYSIS
      </h2>

      <div className="cpa-seo-score-card">

        <div
          className="cpa-score-ring"
          style={{
            background: `conic-gradient(
              ${scoreColor} ${score}%,
              #e8edf3 ${score}%
            )`,
          }}
        >
          <div className="cpa-score-inner">

            <strong style={{ color: scoreColor }}>
              {score}
            </strong>

            <small>/ 100</small>

          </div>
        </div>

        <div className="cpa-score-info">

          <h3>SEO Score</h3>

          <p style={{ color: scoreColor }}>
            {scoreLabel}
          </p>

          <small>
            {checks.filter(check => check.passed).length}
            {" of "}
            {checks.length}
            {" checks passed"}
          </small>

        </div>

      </div>


      {/* ARTICLE STATISTICS */}

      <div className="cpa-content-stats">

        <div>
          <FileText size={18} />
          <strong>{analysis.wordCount}</strong>
          <small>Words</small>
        </div>

        <div>
          <Type size={18} />
          <strong>{analysis.characterCount}</strong>
          <small>Characters</small>
        </div>

        <div>
          <Clock size={18} />
          <strong>{analysis.readingTime} min</strong>
          <small>Reading time</small>
        </div>

        <div>
          <Link2 size={18} />
          <strong>{analysis.internalLinks}</strong>
          <small>Internal links</small>
        </div>

        <div>
          <ArrowUpRight size={18} />
          <strong>{analysis.externalLinks}</strong>
          <small>External links</small>
        </div>

        <div>
          <Target size={18} />
          <strong>{analysis.keywordOccurrences}</strong>
          <small>Keyword mentions</small>
        </div>

        <div>
          <ImageIcon size={18} />
          <strong>{analysis.imageCount}</strong>
          <small>Article images</small>
        </div>

        <div>
          <AlertCircle size={18} />
          <strong>{analysis.missingAlt}</strong>
          <small>Missing ALT text</small>
        </div>

      </div>


      {/* SEO CHECKLIST */}

      <div className="cpa-seo-checklist">

        {checks.map(check => (
          <div
            key={check.label}
            className={
              `cpa-seo-check ${
                check.passed ? "passed" : "failed"
              }`
            }
          >
            {check.passed ? (
              <CheckCircle2 size={17} />
            ) : (
              <AlertCircle size={17} />
            )}

            <span>{check.label}</span>

          </div>
        ))}

      </div>

      <p className="cpa-seo-disclaimer">
        This score is an editorial SEO checklist,
        not a Google ranking score. Prioritize useful,
        accurate and naturally written content rather
        than forcing keywords into your article.
      </p>

    </section>
  );
}


// GOOGLE SEARCH PREVIEW

function GooglePreview({
  post,
}: {
  post: BlogPost;
}) {
  return (
    <div className="cpa-google-preview">

      <span className="cpa-google-label">
        GOOGLE SEARCH PREVIEW
      </span>

      <div className="cpa-google-site">

        <div className="cpa-google-favicon">
          <Image
            src="/favicon.ico"
            width={22}
            height={22}
            alt=""
            unoptimized
          />
        </div>

        <div>

          <strong>Custom Patch America</strong>

          <small>
            www.custompatchamerica.com › blog ›
            {" "}
            {post.slug || "your-blog-slug"}
          </small>

        </div>

      </div>

      <div className="cpa-google-title">
        {post.seoTitle ||
          post.title ||
          "Your SEO Title Will Appear Here"}
      </div>

      <p className="cpa-google-description">
        {post.metaDescription ||
          "Your meta description will appear here. Write a helpful summary of your article."}
      </p>

      <small className="cpa-google-note">
        Illustrative preview. Google may rewrite
        or shorten your title and description.
      </small>

    </div>
  );
}


// QUILL TABLE MODULE TYPE

type TableModule = {
  insertTable: (rows: number, columns: number) => void;
  insertRowAbove: () => void;
  insertRowBelow: () => void;
  insertColumnLeft: () => void;
  insertColumnRight: () => void;
  deleteRow: () => void;
  deleteColumn: () => void;
  deleteTable: () => void;
};


// RICH TEXT EDITOR

function RichTextEditor({
  value,
  onChange,
  readOnly = false,
  disabled = false,
  onUploadBusy,
}: {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  disabled?: boolean;
  onUploadBusy?: (busy: boolean) => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);

  const quillRef = useRef<
    import("quill").default | null
  >(null);

  const initialValue = useRef(value);
  const changeRef = useRef(onChange);
  const uploadBusyRef = useRef(onUploadBusy);
  const disabledRef = useRef(disabled);
  const lastSelection = useRef(0);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    changeRef.current = onChange;
    uploadBusyRef.current = onUploadBusy;
  }, [onChange, onUploadBusy]);

  useEffect(() => {
    disabledRef.current = disabled;

    quillRef.current?.enable(
      !disabled && !readOnly
    );
  }, [disabled, readOnly]);


  // INITIALIZE QUILL

  useEffect(() => {
    let active = true;

    let cleanup:
      | (() => void)
      | undefined;

    const container = editorRef.current;

    if (!container) return;

    async function initializeEditor() {
      const { default: Quill } = await import("quill");

      if (!active || !container) return;

      container.innerHTML = "";

      const editor = document.createElement("div");

      container.appendChild(editor);

      const quill = new Quill(editor, {
        theme: "snow",
        readOnly,

        placeholder:
          "Write your blog content here...",

        modules: {
          table: true,

          toolbar: readOnly
            ? false
            : {
                container: [
                  [
                    {
                      header: [2, 3, 4, 5, false],
                    },
                  ],

                  [
                    "bold",
                    "italic",
                    "underline",
                    "strike",
                  ],

                  [
                    { script: "sub" },
                    { script: "super" },
                  ],

                  [
                    { list: "ordered" },
                    { list: "bullet" },
                  ],

                  [
                    { indent: "-1" },
                    { indent: "+1" },
                  ],

                  [{ align: [] }],

                  ["link", "image"],

                  ["blockquote", "code-block"],

                  ["clean"],
                ],

                handlers: {
                  image: function () {
                    if (disabledRef.current) return;

                    const selection =
                      quill.getSelection(true);

                    const index =
                      selection?.index ??
                      quill.getLength() - 1;

                    const input =
                      document.createElement("input");

                    input.type = "file";

                    input.accept =
                      "image/png,image/jpeg,image/webp";

                    input.onchange = async () => {
                      const file = input.files?.[0];

                      if (!file) return;

                      if (file.size > 5 * 1024 * 1024) {
                        window.alert(
                          "Choose an image up to 5 MB."
                        );

                        return;
                      }

                      uploadBusyRef.current?.(true);

                      try {
                        const form = new FormData();

                        form.set("image", file);

                        const result = await request(
                          "/api/admin/uploads",
                          {
                            method: "POST",
                            body: form,
                          }
                        );

                        if (!active) return;

                        const alt =
                          window.prompt(
                            "Enter image ALT text:",
                            ""
                          ) ?? "";

                        const safeIndex = Math.min(
                          index,
                          quill.getLength() - 1
                        );

                        quill.enable(true);

                        quill.insertEmbed(
                          safeIndex,
                          "image",
                          result.url,
                          "user"
                        );

                        if (alt.trim()) {
                          quill.formatText(
                            safeIndex,
                            1,
                            "alt",
                            alt.trim(),
                            "user"
                          );
                        }

                        quill.setSelection(safeIndex + 1);

                      } catch (error) {
                        window.alert(
                          (error as Error).message
                        );
                      } finally {
                        uploadBusyRef.current?.(false);
                      }
                    };

                    input.click();
                  },
                },
              },
        },
      });

      quillRef.current = quill;

      if (initialValue.current) {
        const delta = quill.clipboard.convert({
          html: initialValue.current,
        });

        quill.setContents(delta, "silent");
      }

      quill.enable(
        !readOnly && !disabledRef.current
      );

      const handleChange = () => {
        const html = quill.root.querySelector("table")
          ? quill.root.innerHTML
          : quill.getSemanticHTML();

        changeRef.current(html);
      };

      const handleSelection = (
        range: { index: number; length: number } | null
      ) => {
        if (range) {
          lastSelection.current = range.index;
        }
      };

      if (!readOnly) {
        quill.on("text-change", handleChange);

        quill.on(
          "selection-change",
          handleSelection
        );
      }

      setReady(true);

      cleanup = () => {
        quill.off("text-change", handleChange);

        quill.off(
          "selection-change",
          handleSelection
        );

        quill.disable();

        quillRef.current = null;
      };
    }

    initializeEditor().catch(error => {
      if (active && container) {
        container.textContent =
          "Unable to load editor: " +
          (error as Error).message;
      }
    });

    return () => {
      active = false;

      cleanup?.();

      container.innerHTML = "";
    };

  }, [readOnly]);


  // TABLE OPERATIONS

  function tableAction(
    action:
      | "insertTable"
      | "insertRowAbove"
      | "insertRowBelow"
      | "insertColumnLeft"
      | "insertColumnRight"
      | "deleteRow"
      | "deleteColumn"
      | "deleteTable"
  ) {
    const quill = quillRef.current;

    if (!quill || disabled || readOnly) return;

    const table = quill.getModule(
      "table"
    ) as TableModule | undefined;

    if (!table) {
      window.alert(
        "Table functionality is unavailable."
      );

      return;
    }

    const index = Math.min(
      lastSelection.current,
      quill.getLength() - 1
    );

    quill.setSelection(index, 0, "silent");
    quill.focus();

    if (action === "insertTable") {
      const rowInput = window.prompt(
        "Number of rows:",
        "3"
      );

      if (rowInput === null) return;

      const columnInput = window.prompt(
        "Number of columns:",
        "3"
      );

      if (columnInput === null) return;

      const rows = Number(rowInput);
      const columns = Number(columnInput);

      if (
        !Number.isInteger(rows) ||
        !Number.isInteger(columns) ||
        rows < 1 ||
        rows > 20 ||
        columns < 1 ||
        columns > 10
      ) {
        window.alert(
          "Use 1–20 rows and 1–10 columns."
        );

        return;
      }

      quill.setSelection(index, 0, "silent");

      table.insertTable(rows, columns);

    } else {
      table[action]();
    }

    quill.update("user");

    changeRef.current(
      quill.root.querySelector("table")
        ? quill.root.innerHTML
        : quill.getSemanticHTML()
    );
  }


  return (
    <div className="cpa-rich-editor">

      {!readOnly && (
        <div className="cpa-table-toolbar">

          <button
            type="button"
            disabled={!ready || disabled}
            onMouseDown={event =>
              event.preventDefault()
            }
            onClick={() =>
              tableAction("insertTable")
            }
          >
            <Table2 size={16} />
            Insert Table
          </button>

          <select
            aria-label="Table actions"
            disabled={!ready || disabled}
            value=""
            onChange={event => {
              const action = event.target.value as
                | "insertRowAbove"
                | "insertRowBelow"
                | "insertColumnLeft"
                | "insertColumnRight"
                | "deleteRow"
                | "deleteColumn"
                | "deleteTable";

              if (action) tableAction(action);
            }}
          >
            <option value="">Table Actions</option>

            <option value="insertRowAbove">
              Insert row above
            </option>

            <option value="insertRowBelow">
              Insert row below
            </option>

            <option value="insertColumnLeft">
              Insert column left
            </option>

            <option value="insertColumnRight">
              Insert column right
            </option>

            <option value="deleteRow">
              Delete row
            </option>

            <option value="deleteColumn">
              Delete column
            </option>

            <option value="deleteTable">
              Delete table
            </option>

          </select>

          <small>
            Select a table cell before editing rows
            or columns.
          </small>

        </div>
      )}

      <div ref={editorRef} />

    </div>
  );
}


// MAIN BLOG ADMIN

export default function BlogAdmin({
  authenticated,
  configured,
  initialPosts,
}: {
  authenticated: boolean;
  configured: boolean;
  initialPosts: BlogPost[];
}) {
  const router = useRouter();

  const [posts, setPosts] =
    useState(initialPosts);

  const [editing, setEditing] =
    useState<BlogPost | null>(null);

  const [dirty, setDirty] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);

  const [editorUploading, setEditorUploading] =
    useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);

  const [editorVersion, setEditorVersion] =
    useState(0);

  const uploadRef = useRef<HTMLInputElement>(null);

  const locked = busy || editorUploading;


  // WARN ABOUT UNSAVED CHANGES

  useEffect(() => {
    if (!dirty) return;

    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };

    window.addEventListener(
      "beforeunload",
      warn
    );

    return () =>
      window.removeEventListener(
        "beforeunload",
        warn
      );

  }, [dirty]);


  const published = posts.filter(
    post => post.status === "published"
  ).length;


  // OPEN BLOG EDITOR

  function open(post: BlogPost | null) {
    if (locked) return;

    if (
      dirty &&
      !window.confirm(
        "Discard your unsaved changes?"
      )
    ) {
      return;
    }

    if (post) {
      setEditing({
        ...structuredClone(post),

        seoTitle:
          post.seoTitle || post.title,

        metaDescription:
          post.metaDescription || post.excerpt,

        focusKeyword:
          post.focusKeyword || "",

        imageAlt:
          post.imageAlt || post.title,

        author:
          post.author || "Admin",

        tags:
          post.tags || [],

        publishedAt:
          post.publishedAt ||
          (
            post.revision
              ? ""
              : new Date()
                  .toISOString()
                  .slice(0, 10)
          ),

        content:
          getBlogContent(post),
      });

      setEditorVersion(
        current => current + 1
      );
    } else {
      setEditing(null);
    }

    setDirty(false);
    setPreview(false);
    setError("");
    setMessage("");
  }


  // UPDATE BLOG FIELDS

  function update(fields: Partial<BlogPost>) {
    setEditing(current =>
      current
        ? {
            ...current,
            ...fields,
          }
        : current
    );

    setDirty(true);
    setMessage("");
  }


  // ADMIN LOGIN

  async function login(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setBusy(true);
    setError("");

    try {
      await request("/api/admin/session", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          password: new FormData(
            event.currentTarget
          ).get("password"),
        }),
      });

      router.refresh();

    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }


  // SAVE OR PUBLISH BLOG

  async function save(
    status: "draft" | "published"
  ) {
    if (!editing || locked) return;

    setError("");
    setMessage("");

    if (!editing.title.trim()) {
      setError("Please enter the H1 title.");
      return;
    }

    if (!editing.slug.trim()) {
      setError("Please enter a URL slug.");
      return;
    }

    if (status === "published") {
      if (!editing.seoTitle?.trim()) {
        setError("Please enter an SEO title.");
        return;
      }

      if (!editing.metaDescription?.trim()) {
        setError("Please enter a meta description.");
        return;
      }

      if (!editing.imageAlt?.trim()) {
        setError(
          "Please enter featured image ALT text."
        );

        return;
      }
    }

    setBusy(true);

    try {
      const payload: BlogPost = {
        ...editing,

        excerpt:
          editing.excerpt ||
          editing.metaDescription ||
          "",

        sections: [],

        tags: (editing.tags || [])
          .map(tag => tag.trim())
          .filter(Boolean),

        status,
      };

      const { post } = await request(
        "/api/admin/posts",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify(payload),
        }
      );

      setPosts(current => [
        post,
        ...current.filter(
          item => item.slug !== post.slug
        ),
      ]);

      setEditing(post);

      setEditorVersion(
        current => current + 1
      );

      setDirty(false);

      setMessage(
        status === "published"
          ? "Your blog has been published successfully."
          : "Your blog draft has been saved successfully."
      );

    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }


  // FEATURED IMAGE UPLOAD

  async function upload(file?: File) {
    if (!file || locked) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("Choose an image up to 5 MB.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const form = new FormData();

      form.set("image", file);

      const result = await request(
        "/api/admin/uploads",
        {
          method: "POST",
          body: form,
        }
      );

      update({
        image: result.url,
      });

    } catch (error) {
      setError((error as Error).message);

    } finally {
      setBusy(false);

      if (uploadRef.current) {
        uploadRef.current.value = "";
      }
    }
  }


  // LOGIN SCREEN

  if (!authenticated) {
    return (
      <div className="blog-admin admin-login">

        <div className="login-brand">

          <span className="brand-symbol">
            C<span>PA</span>
          </span>

          <span>CUSTOM PATCH AMERICA</span>

        </div>

        <main className="login-card">

          <span className="admin-eyebrow">
            THE PATCH JOURNAL
          </span>

          <h1>A space for your ideas.</h1>

          <p>
            Sign in to write, edit, and publish
            your next story.
          </p>

          {!configured && (
            <div className="admin-alert">
              Configure ADMIN_PASSWORD and
              ADMIN_SESSION_SECRET in your
              server environment to enable sign-in.
            </div>
          )}

          <form onSubmit={login}>

            <label>

              Admin password

              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
                maxLength={1024}
                autoFocus
              />

            </label>

            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}

            <button
              className="admin-primary"
              disabled={busy || !configured}
            >
              {busy
                ? "Signing in..."
                : "Sign in to your workspace"}

              <ArrowUpRight size={18} />

            </button>

          </form>

          <Link href="/">
            ← Back to the website
          </Link>

        </main>

        <p className="login-foot">
          CUSTOM PATCH AMERICA · CONTENT WORKSPACE
        </p>

      </div>
    );
  }


  // FILTER AND SEARCH

  const shown = posts.filter(
    post =>
      (
        filter === "all" ||
        post.status === filter
      ) &&
      `${post.title} ${post.category}`
        .toLowerCase()
        .includes(query.toLowerCase())
  );


  return (
    <div className="blog-admin admin-shell">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <Link href="/admin" className="admin-brand">

          <span className="brand-symbol">
            C<span>PA</span>
          </span>

          <span>
            CUSTOM PATCH
            <br />
            AMERICA

            <small>Admin workspace</small>

          </span>

        </Link>

        <p className="sidebar-label">
          WORKSPACE
        </p>

        <button
          className="sidebar-active"
          disabled={locked}
          onClick={() => open(null)}
        >
          <BookOpen size={18} />

          Blog posts

          <span>{posts.length}</span>

        </button>

        <div className="sidebar-bottom">

          <p>
            Your ideas. Our journal.

            <small>
              Stories that bring patches to life.
            </small>

          </p>

          <Link href="/blog" target="_blank">
            View website
            <ArrowUpRight size={16} />
          </Link>

          <button
            disabled={locked}
            onClick={async () => {
              if (
                dirty &&
                !window.confirm(
                  "Sign out and discard unsaved changes?"
                )
              ) {
                return;
              }

              setBusy(true);

              try {
                await request(
                  "/api/admin/session",
                  {
                    method: "DELETE",
                  }
                );

                router.refresh();

              } catch (error) {
                setError((error as Error).message);

              } finally {
                setBusy(false);
              }
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>

        </div>

      </aside>


      {/* MAIN CONTENT */}

      <div className="admin-content">

        <header className="admin-topbar">

          <span>
            Workspace / Blog

            {editing &&
              (
                editing.revision
                  ? " / Edit post"
                  : " / New post"
              )}
          </span>

          <span className="admin-account">
            <span />
            Administrator
          </span>

        </header>

        <main className="admin-main">

          {editing ? (

            <div className="cpa-blog-form">

              {/* EDITOR HEADER */}

              <div className="cpa-form-header">

                <div className="cpa-header-icon">
                  <PenLine size={23} />
                </div>

                <div>

                  <span className="cpa-eyebrow">
                    {editing.revision
                      ? "EDIT BLOG"
                      : "CREATE BLOG"}
                  </span>

                  <h1>
                    {editing.revision
                      ? "Edit Your Blog"
                      : "Create Your Blog"}
                  </h1>

                </div>

                <button
                  className="cpa-back-button"
                  disabled={locked}
                  onClick={() => open(null)}
                >
                  <ArrowLeft size={16} />
                  All posts
                </button>

              </div>

              {error && (
                <p className="admin-error" role="alert">
                  {error}
                </p>
              )}

              {message && (
                <p className="admin-success" role="status">

                  <CheckCircle2 size={17} />

                  {message}

                  {editing.status === "published" && (
                    <Link
                      href={`/blog/${editing.slug}`}
                      target="_blank"
                    >
                      View blog ↗
                    </Link>
                  )}

                </p>
              )}


              {preview ? (

                /* PREVIEW MODE */

                <article className="cpa-preview">

                  <span className="cpa-eyebrow">
                    {editing.category}
                  </span>

                  <h1>
                    {editing.title || "Untitled blog"}
                  </h1>

                  <p>
                    By {editing.author || "Admin"}
                  </p>

                  <Image
                    unoptimized
                    src={editing.image}
                    alt={
                      editing.imageAlt ||
                      editing.title
                    }
                    width={800}
                    height={450}
                    className="cpa-preview-image"
                  />

                  <RichTextEditor
                    key={`preview-${editorVersion}`}
                    value={editing.content || ""}
                    onChange={() => {}}
                    readOnly
                  />

                </article>

              ) : (

                <fieldset
                  disabled={busy}
                  className="cpa-editor-fieldset"
                >

                  {/* SEO SETTINGS */}

                  <section className="cpa-form-section">

                    <h2 className="cpa-section-title">
                      <Search size={16} />
                      SEO SETTINGS
                    </h2>

                    <label>

                      SEO Title *

                      <input
                        maxLength={180}
                        value={editing.seoTitle || ""}
                        onChange={event => {
                          const seoTitle =
                            event.target.value;

                          update({
                            seoTitle,

                            ...(
                              !editing.revision &&
                              (
                                !editing.slug ||
                                editing.slug ===
                                  createSlug(
                                    editing.seoTitle || ""
                                  )
                              )
                                ? {
                                    slug: createSlug(
                                      seoTitle
                                    ),
                                  }
                                : {}
                            ),
                          });
                        }}
                        placeholder="Enter your SEO title"
                      />

                    </label>

                    <small className="cpa-counter">
                      {(editing.seoTitle || "").length}
                      {" characters · Recommended: 50–60"}
                    </small>

                    <div className="cpa-length-track">

                      <div
                        style={{
                          width: `${Math.min(
                            (
                              (editing.seoTitle || "")
                                .length / 60
                            ) * 100,
                            100
                          )}%`,

                          background:
                            (editing.seoTitle || "")
                              .length > 60
                              ? "#dc2626"
                              : "#16a34a",
                        }}
                      />

                    </div>


                    <label>

                      Meta Description *

                      <textarea
                        rows={3}
                        maxLength={500}
                        value={
                          editing.metaDescription || ""
                        }
                        onChange={event =>
                          update({
                            metaDescription:
                              event.target.value,
                          })
                        }
                        placeholder="Enter your SEO meta description"
                      />

                    </label>

                    <small className="cpa-counter">
                      {
                        (editing.metaDescription || "")
                          .length
                      }
                      {" characters · Recommended: 150–160"}
                    </small>

                    <div className="cpa-length-track">

                      <div
                        style={{
                          width: `${Math.min(
                            (
                              (editing.metaDescription || "")
                                .length / 160
                            ) * 100,
                            100
                          )}%`,

                          background:
                            (editing.metaDescription || "")
                              .length > 160
                              ? "#dc2626"
                              : "#16a34a",
                        }}
                      />

                    </div>


                    <label>

                      URL Slug *

                      <input
                        maxLength={100}
                        value={editing.slug}
                        disabled={!!editing.revision}
                        onChange={event =>
                          update({
                            slug: event.target.value,
                          })
                        }
                        onBlur={() => {
                          if (!editing.revision) {
                            update({
                              slug: createSlug(
                                editing.slug
                              ),
                            });
                          }
                        }}
                        placeholder="custom-patches-guide"
                      />

                    </label>

                    <small className="cpa-counter">
                      {BASE_URL}/blog/
                      {editing.slug || "your-blog-title"}
                    </small>

                    {editing.revision && (
                      <small className="cpa-counter">
                        Existing blog URLs are locked to
                        prevent broken links.
                      </small>
                    )}


                    {/* FOCUS KEYWORD */}

                    <label>

                      Focus Keyword

                      <input
                        maxLength={150}
                        value={
                          editing.focusKeyword || ""
                        }
                        onChange={event =>
                          update({
                            focusKeyword:
                              event.target.value,
                          })
                        }
                        placeholder="e.g. Custom Embroidered Patches"
                      />

                    </label>

                    <small className="cpa-counter">
                      Enter the primary keyword you want
                      this article to target.
                    </small>


                    {/* GOOGLE PREVIEW */}

                    <GooglePreview post={editing} />

                  </section>


                  {/* FEATURED IMAGE */}

                  <section className="cpa-form-section">

                    <h2 className="cpa-section-title">
                      <ImageIcon size={16} />
                      FEATURED IMAGE
                    </h2>

                    <div className="cpa-grid-two">

                      <div>

                        <label>
                          Upload Image (Max 5 MB)
                        </label>

                        <input
                          ref={uploadRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          hidden
                          onChange={event =>
                            upload(
                              event.target.files?.[0]
                            )
                          }
                        />

                        <button
                          className="cpa-upload"
                          disabled={locked}
                          onClick={() =>
                            uploadRef.current?.click()
                          }
                        >
                          <ImagePlus size={17} />

                          Choose Image

                        </button>

                      </div>

                      <label>

                        Image ALT Text *

                        <input
                          maxLength={250}
                          value={editing.imageAlt || ""}
                          onChange={event =>
                            update({
                              imageAlt:
                                event.target.value,
                            })
                          }
                          placeholder="Describe the featured image"
                        />

                      </label>

                    </div>

                    {editing.image && (
                      <div className="cpa-image-preview">

                        <Image
                          unoptimized
                          src={editing.image}
                          alt={
                            editing.imageAlt ||
                            "Featured image preview"
                          }
                          width={240}
                          height={150}
                        />

                      </div>
                    )}

                  </section>


                  {/* POST INFORMATION */}

                  <section className="cpa-form-section">

                    <h2 className="cpa-section-title">
                      <CalendarDays size={16} />
                      POST INFORMATION
                    </h2>

                    <div className="cpa-grid-four">

                      <label>

                        Publication Date

                        <input
                          type="date"
                          value={
                            (
                              editing.publishedAt || ""
                            ).slice(0, 10)
                          }
                          onChange={event =>
                            update({
                              publishedAt:
                                event.target.value,
                            })
                          }
                        />

                      </label>

                      <label>

                        Tags

                        <input
                          value={
                            (editing.tags || []).join(",")
                          }
                          onChange={event =>
                            update({
                              tags:
                                event.target.value.split(","),
                            })
                          }
                          placeholder="Patches, Design"
                        />

                      </label>

                      <label>

                        Category

                        <input
                          maxLength={80}
                          value={editing.category}
                          onChange={event =>
                            update({
                              category:
                                event.target.value,
                            })
                          }
                          placeholder="Patch guide"
                        />

                      </label>

                      <label>

                        Author

                        <input
                          maxLength={100}
                          value={editing.author || ""}
                          onChange={event =>
                            update({
                              author:
                                event.target.value,
                            })
                          }
                          placeholder="Admin"
                        />

                      </label>

                    </div>

                  </section>


                  {/* H1 TITLE */}

                  <section className="cpa-form-section">

                    <h2 className="cpa-section-title">
                      <Type size={16} />
                      H1 TITLE
                    </h2>

                    <label>

                      Blog H1 Title *

                      <input
                        maxLength={180}
                        value={editing.title}
                        onChange={event => {
                          const title =
                            event.target.value;

                          update({
                            title,

                            ...(
                              !editing.revision &&
                              (
                                !editing.slug ||
                                editing.slug ===
                                  createSlug(
                                    editing.title
                                  )
                              )
                                ? {
                                    slug:
                                      createSlug(title),
                                  }
                                : {}
                            ),
                          });
                        }}
                        placeholder="Enter your main blog heading"
                      />

                    </label>

                  </section>


                  {/* BLOG CONTENT */}

                  <section className="cpa-form-section">

                    <h2 className="cpa-section-title">
                      <FileText size={16} />
                      BLOG CONTENT
                    </h2>

                    <RichTextEditor
                      key={`editor-${editorVersion}`}
                      value={editing.content || ""}
                      onChange={content =>
                        update({ content })
                      }
                      disabled={locked}
                      onUploadBusy={setEditorUploading}
                    />

                    {editorUploading && (
                      <p className="cpa-counter">
                        Uploading article image...
                      </p>
                    )}

                  </section>


                  {/* SEO ANALYSIS PANEL */}

                  <SEOAnalysis post={editing} />


                  {/* ADDITIONAL SETTINGS */}

                  <section className="cpa-form-section">

                    <h2 className="cpa-section-title">
                      <BookOpen size={16} />
                      ADDITIONAL SETTINGS
                    </h2>

                    <label>

                      Short Introduction

                      <textarea
                        rows={3}
                        maxLength={500}
                        value={editing.excerpt}
                        onChange={event =>
                          update({
                            excerpt:
                              event.target.value,
                          })
                        }
                        placeholder="Optional summary for your blog listing"
                      />

                    </label>

                    <label>

                      Related Service Page

                      <select
                        value={editing.service}
                        onChange={event =>
                          update({
                            service:
                              event.target.value,
                          })
                        }
                      >
                        {[
                          [
                            "/contact-us",
                            "Contact us",
                          ],
                          [
                            "/embroidered-patches",
                            "Embroidered patches",
                          ],
                          [
                            "/embroidered-patches#patch-options",
                            "Patch backing options",
                          ],
                          [
                            "/woven-patches",
                            "Woven patches",
                          ],
                          [
                            "/pvc-patches",
                            "PVC patches",
                          ],
                          [
                            "/chenille-patches",
                            "Chenille patches",
                          ],
                          [
                            "/leather-patches",
                            "Leather patches",
                          ],
                          [
                            "/sublimated-patches",
                            "Sublimated patches",
                          ],
                        ].map(([value, label]) => (

                          <option
                            key={value}
                            value={value}
                          >
                            {label}
                          </option>

                        ))}
                      </select>

                    </label>

                  </section>

                </fieldset>
              )}


              {/* PUBLISHING BUTTONS */}

              <div className="cpa-form-actions">

                <button
                  className="admin-primary"
                  disabled={locked}
                  onClick={() =>
                    save("published")
                  }
                >

                  <Save size={17} />

                  {busy
                    ? "Saving..."
                    : editing.status === "published"
                      ? "Update Blog"
                      : "Publish Blog"}

                </button>

                <button
                  className="cpa-secondary-button"
                  disabled={locked}
                  onClick={() =>
                    save("draft")
                  }
                >
                  {editing.status === "published"
                    ? "Unpublish to Draft"
                    : "Save Draft"}
                </button>

                <button
                  className="cpa-secondary-button"
                  disabled={locked}
                  onClick={() =>
                    setPreview(!preview)
                  }
                >
                  <Eye size={16} />

                  {preview
                    ? "Back to Editor"
                    : "Preview"}

                </button>

                <button
                  className="cpa-secondary-button"
                  disabled={locked}
                  onClick={() => open(null)}
                >
                  Cancel
                </button>

                <span
                  className={
                    `status-badge ${editing.status}`
                  }
                >
                  {editing.status}
                </span>

              </div>

              {dirty && (
                <small className="cpa-counter">
                  You have unsaved changes.
                </small>
              )}

            </div>

          ) : (

            /* BLOG DASHBOARD */

            <>

              <div className="admin-page-heading">

                <div>

                  <span className="admin-eyebrow">
                    THE PATCH JOURNAL
                  </span>

                  <h1>Good stories start here.</h1>

                  <p>
                    Create, manage, and share ideas
                    with your community.
                  </p>

                </div>

                <button
                  className="admin-primary"
                  onClick={() => open(blank())}
                >
                  <Plus size={18} />
                  Create post
                </button>

              </div>

              {error && (
                <p className="admin-error" role="alert">
                  {error}
                </p>
              )}

              {message && (
                <p className="admin-success" role="status">
                  {message}
                </p>
              )}


              {/* STATISTICS */}

              <div className="admin-stats">

                {[
                  {
                    label: "Total posts",
                    count: posts.length,
                    Icon: BookOpen,
                    description:
                      "Your growing collection",
                  },
                  {
                    label: "Published",
                    count: published,
                    Icon: CheckCircle2,
                    description:
                      "Live on your website",
                  },
                  {
                    label: "Drafts",
                    count:
                      posts.length - published,
                    Icon: FileText,
                    description:
                      "Ideas in the making",
                  },
                ].map(
                  ({
                    label,
                    count,
                    Icon,
                    description,
                  }) => (

                    <div key={label}>

                      <span>
                        {label}
                        <Icon size={19} />
                      </span>

                      <strong>
                        {
                          String(count)
                            .padStart(2, "0")
                        }
                      </strong>

                      <small>{description}</small>

                    </div>

                  )
                )}

              </div>


              {/* BLOG POSTS TABLE */}

              <section className="admin-posts">

                <div className="post-toolbar">

                  <div className="post-tabs">

                    {[
                      "all",
                      "published",
                      "draft",
                    ].map(value => (

                      <button
                        key={value}
                        className={
                          filter === value
                            ? "selected"
                            : ""
                        }
                        onClick={() =>
                          setFilter(value)
                        }
                      >
                        {value === "all"
                          ? "All posts"
                          : value === "draft"
                            ? "Drafts"
                            : "Published"}
                      </button>

                    ))}

                  </div>

                  <label className="admin-search">

                    <Search size={17} />

                    <input
                      aria-label="Search posts"
                      placeholder="Search your posts..."
                      value={query}
                      onChange={event =>
                        setQuery(event.target.value)
                      }
                    />

                  </label>

                </div>


                <div className="post-table-heading">

                  <span>POST</span>

                  <span>STATUS</span>

                  <span>LAST UPDATED</span>

                  <span>ACTIONS</span>

                </div>


                {shown.length ? (

                  shown.map(post => (

                    <div
                      className="post-row"
                      key={post.slug}
                    >

                      <div className="post-identity">

                        <div className="post-thumbnail">

                          <Image
                            unoptimized
                            width={600}
                            height={400}
                            src={post.image}
                            alt={post.imageAlt || ""}
                          />

                        </div>

                        <div>

                          <span className="post-category">
                            {post.category}
                          </span>

                          <button
                            onClick={() => open(post)}
                          >
                            {post.title}
                          </button>

                          <small>
                            /blog/{post.slug}
                          </small>

                        </div>

                      </div>

                      <span
                        className={
                          `status-badge ${post.status}`
                        }
                      >
                        {post.status}
                      </span>

                      <span className="post-date">

                        {post.updatedAt
                          ? new Date(
                              post.updatedAt
                            ).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                                timeZone: "UTC",
                              }
                            )
                          : "Original guide"}

                      </span>

                      <div className="cpa-post-actions">

                        <button
                          className="edit-post"
                          onClick={() => open(post)}
                          aria-label={`Edit ${post.title}`}
                          title="Edit blog"
                        >
                          <PenLine size={17} />
                        </button>

                        {post.status === "published" && (
                          <Link
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            title="View blog"
                            aria-label={
                              `View ${post.title}`
                            }
                          >
                            <Eye size={17} />
                          </Link>
                        )}

                      </div>

                    </div>

                  ))

                ) : (

                  <div className="posts-empty">

                    <BookOpen size={30} />

                    <h2>
                      {query
                        ? "No matching stories"
                        : "Your next story is waiting"}
                    </h2>

                    <p>
                      {query
                        ? "Try a different search."
                        : "Create a post to get started."}
                    </p>

                  </div>

                )}


                <footer className="posts-footer">

                  {shown.length}
                  {" "}
                  {shown.length === 1
                    ? "post"
                    : "posts"}

                  <span>
                    Made to inspire. Ready to share.
                  </span>

                </footer>

              </section>

            </>
          )}

        </main>

        <footer className="admin-footer">

          CUSTOM PATCH AMERICA

          <span>Content workspace</span>

        </footer>

      </div>

    </div>
  );
}