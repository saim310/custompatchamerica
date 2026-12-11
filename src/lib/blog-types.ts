export type BlogPost = {
  slug: string;

  // SEO Settings
  seoTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;

  // Blog Information
  title: string;
  excerpt: string;
  category: string;
  author?: string;
  tags?: string[];
  publishedAt?: string;

  // Featured Image
  image: string;
  imageAlt?: string;

  // Rich Text Content
  content?: string;

  // Legacy Content Compatibility
  sections: {
    heading: string;
    text: string;
  }[];

  // Related Service
  service: string;

  // Publishing Settings
  status: "draft" | "published";
  updatedAt: string;
  revision: string;
};