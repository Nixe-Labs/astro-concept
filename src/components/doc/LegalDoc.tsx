"use client";
import { useEffect, useState } from "react";
import RackTitle from "@/components/ui/RackTitle";
import { site, type LegalDoc as Doc } from "@/lib/content";
import "@/styles/dc.css";

const slug = (s: string) => s.toLowerCase().replace(/^\d+\.\s*/, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** Their Privacy Policy / Terms, verbatim, set as a quiet document with a contents column that follows you. */
export default function LegalDoc({ doc }: { doc: Doc }) {
  const sections = doc.blocks.filter((b) => b.heading).map((b) => ({ id: slug(b.heading!), heading: b.heading! }));
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-30% 0px -60% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
    // sections derive from the static doc
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);

  return (
    <article className="u-section dc" data-theme="light">
      <header className="dc-head u-wrap">
        <p className="t-label">The fine print</p>
        <RackTitle as="h1" className="dc-title t-display" lines={[doc.title]} />
        <p className="dc-meta">Astro Robot Photobooths · ABN {site.abn} · {site.location}</p>
      </header>
      <div className="dc-body u-wrap">
        <nav className="dc-toc" aria-label="Contents">
          <p className="t-label">Contents</p>
          <ol>
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} aria-current={active === s.id ? "true" : undefined}>{s.heading.replace(/^\d+\.\s*/, "")}</a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="dc-text">
          {doc.blocks.map((b, i) => (
            <section key={i} id={b.heading ? slug(b.heading) : undefined} className="dc-block">
              {b.heading && <h2 className="dc-h2">{b.heading}</h2>}
              {b.body.map((p, j) => <p key={j}>{p}</p>)}
              {b.list && <ul>{b.list.map((li, j) => <li key={j}>{li}</li>)}</ul>}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
