"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Logo from "@/components/ui/Logo";
import SoundToggle from "@/components/ui/SoundToggle";
import { XrayToggle } from "@/components/shell/Xray";
import CtaButton from "@/components/ui/CtaButton";
import SmartLink from "@/components/ui/SmartLink";
import { occasions, site } from "@/lib/content";
import { homeAnchor, occasionHref } from "@/lib/links";
import { lockScroll } from "@/lib/scroll";
import { useStage } from "@/lib/stage";

/**
 * The nav. Hides on the way down, returns on the way up, and takes the ink of whichever room it's over (html[data-nav],
 * from the [data-theme] under it). The phone menu opens with an iris from its button.
 */
export default function Header() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuOpen = useStage((s) => s.menuOpen);
  const bar = useRef<HTMLElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const book = homeAnchor("book", pathname);

  useEffect(() => {
    let last = scrollY, raf = 0;
    const html = document.documentElement;
    const theme = () => {
      const h = bar.current;
      const y = (h?.offsetHeight ?? 60) / 2;
      // a night section's seam bows into the paper below it, by a seam's depth under the middle (ui.css)
      const seam = parseFloat(getComputedStyle(html).getPropertyValue("--seam")) || 0;
      const bulge = [...document.querySelectorAll<HTMLElement>(".pl-seam")].find((s) => {
        const b = s.getBoundingClientRect().bottom;
        return b <= y && y < b + seam;
      });
      const under = bulge ?? document.elementsFromPoint(innerWidth / 2, y)
        .find((el) => !h?.contains(el) && el.closest("[data-theme]"))?.closest<HTMLElement>("[data-theme]");
      html.dataset.nav = under?.dataset.theme ?? "dark";
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = scrollY;
        setScrolled(y > 24);
        if (Math.abs(y - last) > 4) setHidden(y > 180 && y > last);
        last = y;
        theme();
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    const t = setTimeout(theme, 60); // after the new page has painted
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  const setMenu = (open: boolean) => {
    if (open && burger.current && menu.current) {
      const r = burger.current.getBoundingClientRect();
      menu.current.style.setProperty("--mx", `${r.left + r.width / 2}px`);
      menu.current.style.setProperty("--my", `${r.top + r.height / 2}px`);
    }
    useStage.setState({ menuOpen: open });
    lockScroll(open);
  };

  useEffect(() => setMenu(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    menu.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        burger.current?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const links = [
    { label: "How it works", href: homeAnchor("how", pathname) },
    { label: "Moments", href: homeAnchor("moments", pathname) },
    { label: "Reviews", href: homeAnchor("reviews", pathname) },
  ];

  return (
    <>
      <header ref={bar} className={`sh-header${hidden && !menuOpen ? " is-hidden" : ""}${scrolled ? " is-scrolled" : ""}`}>
        <nav className="sh-nav" aria-label="Main">
          <Link href="/" className="sh-nav__logo" aria-label={`${site.name} home`} data-cursor="link">
            <Logo blink />
          </Link>
          <div className="sh-nav__links">
            <div className="sh-drop">
              <button type="button" className="sh-nav__link" aria-haspopup="true">Occasions</button>
              <div className="sh-drop__panel">
                {occasions.map((o) => (
                  <Link key={o.slug} href={occasionHref(o)} className="sh-drop__item" data-cursor="link">
                    <span className="sh-drop__t">{o.title}</span>
                    <span className="sh-drop__s">{o.live ? "View" : "Book"}</span>
                  </Link>
                ))}
              </div>
            </div>
            {links.map((l) => (
              <SmartLink key={l.label} href={l.href} className="sh-nav__link" data-cursor="link">{l.label}</SmartLink>
            ))}
          </div>
          <div className="sh-nav__right">
            <XrayToggle variant="nav" />
            <SoundToggle />
            <CtaButton href={book} size="sm" className="sh-nav__cta">Book your event</CtaButton>
            <button ref={burger} type="button" className="sh-burger sh-nav__burger" aria-expanded={menuOpen} aria-controls="sh-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"} onClick={() => setMenu(!menuOpen)}>
              <span /><span />
            </button>
          </div>
        </nav>
      </header>

      <div ref={menu} id="sh-menu" className={`sh-menu${menuOpen ? " is-open" : ""}`} data-theme="dark" aria-hidden={!menuOpen} inert={!menuOpen}>
        <p className="t-label sh-menu__label">Occasions</p>
        <ul className="sh-menu__list">
          {occasions.map((o, i) => (
            <li key={o.slug} className="sh-menu__item" style={{ "--i": i } as CSSProperties}>
              <Link href={occasionHref(o)} className="sh-menu__link t-display" onClick={() => setMenu(false)}>{o.title}</Link>
            </li>
          ))}
        </ul>
        <ul className="sh-menu__more">
          {links.map((l, i) => (
            <li key={l.label} className="sh-menu__item" style={{ "--i": occasions.length + i } as CSSProperties}>
              <SmartLink href={l.href} onClick={() => setMenu(false)}>{l.label}</SmartLink>
            </li>
          ))}
        </ul>
        <div className="sh-menu__item sh-menu__cta" style={{ "--i": occasions.length + links.length } as CSSProperties}>
          <CtaButton href={book} onClick={() => setMenu(false)}>Book your event</CtaButton>
        </div>
        <div className="sh-menu__foot">
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <a href={site.phoneHref}>{site.phone}</a>
          <span>{site.location}</span>
        </div>
      </div>
    </>
  );
}
