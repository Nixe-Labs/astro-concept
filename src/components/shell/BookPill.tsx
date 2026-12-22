"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { occasions } from "@/lib/content";
import { bookHref, homeAnchor } from "@/lib/links";
import SmartLink from "@/components/ui/SmartLink";

/**
 * A floating "Check your date" pill with Astro's face after the first screen (its eyes follow the pointer), hidden again
 * near the booking form and the footer.
 */
export default function BookPill() {
  const pathname = usePathname();
  const [shown, setShown] = useState(false);
  const face = useRef<HTMLSpanElement>(null);
  const slug = occasions.find((o) => pathname.startsWith(`/${o.slug}`))?.slug;
  const href = slug ? bookHref(slug) : homeAnchor("book", pathname);

  useEffect(() => {
    const near = new Set<Element>();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target)));
      update();
    }, { rootMargin: "0px 0px 20% 0px" });
    function update() {
      setShown(scrollY > innerHeight * 0.85 && !near.size);
    }
    [document.getElementById("book"), document.querySelector("footer")].forEach((t) => t && io.observe(t));
    const look = (e: PointerEvent) => {
      const f = face.current;
      if (!f || e.pointerType !== "mouse") return;
      const r = f.getBoundingClientRect();
      f.style.setProperty("--ex", String(Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 400))));
      f.style.setProperty("--ey", String(Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / 300))));
    };
    addEventListener("pointermove", look, { passive: true });
    addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      io.disconnect();
      removeEventListener("scroll", update);
      removeEventListener("pointermove", look);
    };
  }, [pathname]);

  return (
    <SmartLink className={`sh-pill${shown ? " is-shown" : ""}`} href={href} aria-hidden={!shown} tabIndex={shown ? 0 : -1}>
      <span ref={face} className="sh-pill__face" aria-hidden><b><i /><i /></b></span> Check your date
    </SmartLink>
  );
}
