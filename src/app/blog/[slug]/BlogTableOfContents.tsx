"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { Heading } from "./indexArticle";
import styles from "./article.module.css";

export default function BlogTableOfContents({ headings }: { headings: Heading[] }) {
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState("");
  const progress = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const article = document.getElementById("article-body")!;
    const header = document.querySelector("header");
    const targets = headings.flatMap(({ id }) => document.getElementById(id) ?? []);
    let inset = 24;
    let observer: IntersectionObserver;
    let frame = 0;

    function highlight() {
      // Check the heading's top edge even when a fast scroll skips observer entries.
      let low = 0;
      let high = targets.length;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (targets[mid].getBoundingClientRect().top <= inset + 2) low = mid + 1;
        else high = mid;
      }
      setActive(targets[Math.max(0, low - 1)]?.id ?? "");
    }

    function update() {
      frame = 0;
      highlight();
      const rect = article.getBoundingClientRect();
      const distance = Math.max(1, rect.height - window.innerHeight + inset);
      const fraction = rect.bottom <= window.innerHeight ? 1 : (inset - rect.top) / distance;
      if (progress.current) progress.current.style.transform =
        "scaleX(" + Math.max(0, Math.min(1, fraction)) + ")";
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function measure() {
      const pinned = header && ["fixed", "sticky"].includes(getComputedStyle(header).position);
      inset = 24 + (pinned ? header.offsetHeight : 0);
      article.parentElement?.style.setProperty("--inset", inset + "px");
      observer?.disconnect();
      observer = new IntersectionObserver(highlight, { rootMargin: "-" + inset + "px 0px 0px" });
      targets.forEach(el => observer.observe(el));
      highlight();
      schedule();
    }

    const resize = new ResizeObserver(measure);
    resize.observe(article);
    if (header) resize.observe(header);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
    };
  }, [headings]);

  useEffect(() => {
    const nav = list.current;
    const link = nav?.querySelector('[aria-current="location"]');
    if (!nav || !link || !nav.clientHeight) return;
    const bounds = nav.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (item.top < bounds.top || item.bottom > bounds.bottom) {
      nav.scrollTop += item.top - bounds.top - 12;
    }
  }, [active, expanded]);

  function navigate(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    setExpanded(false);
    if (location.hash !== event.currentTarget.hash) history.pushState(null, "", event.currentTarget.hash);
    requestAnimationFrame(() => {
      target.focus({ preventScroll: true });
      target.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    });
  }

  function link(item: Heading) {
    return (
      <a href={"#" + item.id} aria-current={active === item.id ? "location" : undefined}
        onClick={event => navigate(event, item.id)}>
        {item.label}
      </a>
    );
  }

  const groups: { item: Heading; children: Heading[] }[] = [];
  for (const item of headings) {
    const parent = groups.at(-1);
    if (item.level === 3 && parent?.item.level === 2) parent.children.push(item);
    else groups.push({ item, children: [] });
  }

  return (
    <>
      <div ref={progress} className={styles.progress} aria-hidden="true" />
      <aside className={styles.sidebar} aria-label="Article tools">
        {groups.length > 0 && (
          <nav className={styles.toc} aria-label="Table of Contents">
            <strong>Table of Contents</strong>
            <button type="button" aria-expanded={expanded} aria-controls="article-links"
              onClick={() => setExpanded(!expanded)}>
              Table of Contents <ChevronDown size={18} aria-hidden="true" />
            </button>
            <ol ref={list} id="article-links" data-expanded={expanded}>
              {groups.map(({ item, children }) => (
                <li key={item.id}>
                  {link(item)}
                  {children.length > 0 && (
                    <ol>{children.map(child => <li key={child.id}>{link(child)}</li>)}</ol>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className={styles.quote}>
          <strong>Your Idea. Our Stitch.</strong>
          <p>Bring your designs to life with premium custom-made patches.</p>
          <ul>
            <li>Fully Custom Designs</li>
            <li>Premium Quality Patches</li>
            <li>Nationwide Delivery</li>
          </ul>
          <button type="button" aria-haspopup="dialog"
            onClick={() => window.dispatchEvent(new Event("open-quote"))}>
            Get a Free Quote
          </button>
        </div>
      </aside>
    </>
  );
}
