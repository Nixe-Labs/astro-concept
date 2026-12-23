"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import SmartLink from "@/components/ui/SmartLink";
import { Facebook, Instagram, TikTok } from "@/components/ui/icons";
import { follow, occasions, site } from "@/lib/content";
import { homeAnchor, occasionHref } from "@/lib/links";

/** Lights down again: the links, their socials, and the name across the whole width. */
export default function Footer() {
  const pathname = usePathname();
  const social = [
    { label: "Instagram", href: site.instagram, icon: <Instagram size={18} /> },
    { label: "Facebook", href: site.facebook, icon: <Facebook size={18} /> },
    { label: "TikTok", href: site.tiktok, icon: <TikTok size={18} /> },
  ];
  return (
    <footer className="sh-footer" data-theme="dark" data-sheet="Follow">
      <div className="u-wrap">
        <div className="sh-footer__cols">
          <div className="sh-footer__col sh-footer__follow">
            <p className="sh-footer__follow-t t-display">
              {follow.title} <a href={site.instagram} target="_blank" rel="noreferrer" data-cursor="link"><em>{site.instagramHandle}</em></a>
            </p>
            <p className="sh-footer__follow-s">{follow.sub}</p>
            <ul className="sh-footer__social">
              {social.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer" aria-label={s.label} data-cursor="link">{s.icon}</a>
                </li>
              ))}
            </ul>
          </div>
          <div className="sh-footer__col">
            <h3 className="t-label">Occasions</h3>
            <ul>{occasions.map((o) => <li key={o.slug}><Link href={occasionHref(o)}>{o.title}</Link></li>)}</ul>
          </div>
          <div className="sh-footer__col">
            <h3 className="t-label">Astro</h3>
            <ul>
              <li><SmartLink href={homeAnchor("how", pathname)}>How it works</SmartLink></li>
              <li><SmartLink href={homeAnchor("moments", pathname)}>Moments</SmartLink></li>
              <li><SmartLink href={homeAnchor("reviews", pathname)}>Reviews</SmartLink></li>
              <li><SmartLink href={homeAnchor("book", pathname)}>Book your event</SmartLink></li>
            </ul>
          </div>
          <div className="sh-footer__col">
            <h3 className="t-label">Reach out</h3>
            <ul>
              <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
              <li><a href={site.phoneHref}>{site.phone}</a></li>
              <li>{site.location}</li>
            </ul>
          </div>
        </div>
      </div>

      <p className="sh-footer__name t-display" aria-hidden>Astro</p>

      <div className="u-wrap sh-footer__legal">
        <span>© 2026 {site.name} · ABN {site.abn}</span>
        <nav aria-label="Legal">
          <Link href="/privacy/">Privacy</Link>
          <Link href="/terms/">Terms</Link>
          <span>Concept by Nixe</span>
        </nav>
      </div>
    </footer>
  );
}
