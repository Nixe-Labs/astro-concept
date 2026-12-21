"use client";
import Link from "next/link";
import { useEffect, useRef, type MouseEventHandler, type ReactNode } from "react";
import { gsap, isFinePointer } from "@/lib/motion";
import { ArrowUpRight } from "./icons";

interface Props {
  children: ReactNode;
  href?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  variant?: "primary" | "ghost";
  size?: "md" | "sm";
  icon?: "arrow" | "none";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}

/** Their electric-blue CTA, refined: magnetic on a mouse, a sheen on hover. Routes use <Link>, "#x" stays an anchor. */
export default function CtaButton({
  children, href, onClick, variant = "primary", size = "md", icon = "arrow", type = "button", disabled, className = "",
}: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !isFinePointer() || document.documentElement.dataset.tier === "calm") return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.7, ease: "elastic.out(1, 0.45)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.7, ease: "elastic.out(1, 0.45)" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.16);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.26);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, []);

  const cls = `ui-cta ui-cta--${variant}${size === "sm" ? " ui-cta--sm" : ""} ${className}`;
  const inner = (
    <>
      <span className="ui-cta__label">{children}</span>
      {icon === "arrow" && <span className="ui-cta__icon"><ArrowUpRight /></span>}
    </>
  );

  if (href?.startsWith("/"))
    return <Link ref={ref as React.Ref<HTMLAnchorElement>} href={href} className={cls} data-cursor="link" onClick={onClick}>{inner}</Link>;
  if (href)
    return (
      <a ref={ref as React.Ref<HTMLAnchorElement>} href={href} className={cls} data-cursor="link" onClick={onClick}
        {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
        {inner}
      </a>
    );
  return (
    <button ref={ref as React.Ref<HTMLButtonElement>} type={type} className={cls} data-cursor="link" onClick={onClick} disabled={disabled}>
      {inner}
    </button>
  );
}
