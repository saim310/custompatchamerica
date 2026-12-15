import { DomUtils, parseDocument } from "htmlparser2";

export type Heading = { id: string; label: string; level: 2 | 3 };

// Only accept sanitized article HTML. Preserve the editor's markup between anchors.
export function indexArticle(content: string, sections: { heading: string }[]) {
  const headings: Heading[] = [];
  const used = new Set<string>();
  function add(text: string, level: 2 | 3) {
    const label = text.replace(/\s+/g, " ").trim();
    const base = "section-" + (label.normalize("NFKD").toLowerCase()
      .replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "topic");
    let id = base;
    for (let n = 2; used.has(id); n++) id = base + "-" + n;
    used.add(id);
    headings.push({ id, label, level });
    return id;
  }

  if (!content) {
    sections.forEach(({ heading }) => add(heading, 2));
    return { content, headings };
  }

  const doc = parseDocument(content, { withStartIndices: true });
  const nodes = DomUtils.findAll(el => el.name === "h2" || el.name === "h3", doc.children);
  let start = 0;
  let html = "";
  for (const node of nodes) {
    const text = DomUtils.getText(node).trim();
    if (!text || node.startIndex == null) continue;
    const id = add(text, node.name === "h2" ? 2 : 3);
    const offset = node.startIndex + 1 + node.name.length;
    html += content.slice(start, offset) + ' id="' + id + '" tabindex="-1"';
    start = offset;
  }
  return { content: html + content.slice(start), headings };
}
