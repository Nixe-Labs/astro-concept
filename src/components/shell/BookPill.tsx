"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { occasions } from "@/lib/content";
import { bookHref, homeAnchor } from "@/lib/links";
import SmartLink from "@/components/ui/SmartLink";

/** Phones: a floating "Check your date" pill after the first screen, hidden again near the booking form and the footer. */
export default function BookPill() {
  const pathname = usePathname();
  const [shown, setShown] = useState(false);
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
    addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      io.disconnect();
      removeEventListener("scroll", update);
    };
  }, [pathname]);

  return (
    <SmartLink className={`sh-pill${shown ? " is-shown" : ""}`} href={href} aria-hidden={!shown} tabIndex={shown ? 0 : -1}>
      <i /> Check your date
    </SmartLink>
  );
}
