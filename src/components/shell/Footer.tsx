"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import RackTitle from "@/components/ui/RackTitle";
import Logo from "@/components/ui/Logo";
import SmartLink from "@/components/ui/SmartLink";
import { Facebook, Instagram, Mail, Phone, TikTok } from "@/components/ui/icons";
import { follow, occasions, site } from "@/lib/content";
import { homeAnchor, occasionHref } from "@/lib/links";

/** The house lights come up at the end of the night (cue "house"). */
export default function Footer() {
  const pathname = usePathname();
  const social = [
    { label: "Instagram", href: site.instagram, icon: <Instagram /> },
    { label: "Facebook", href: site.facebook, icon: <Facebook /> },
    { label: "TikTok", href: site.tiktok, icon: <TikTok /> },
  ];
  return (
    <footer className="sh-footer" data-cue="house">
      <div className="sh-footer__glow" aria-hidden />
      <div className="sh-footer__wrap u-wrap">
        <RackTitle as="p" className="sh-footer__wrap-title t-display" lines={["That's a", <em key="w" className="t-serif">wrap.</em>]} />

        <div className="sh-footer__follow">
          <div>
            <p className="sh-footer__follow-t">
              {follow.title} <a href={site.instagram} target="_blank" rel="noreferrer" data-cursor="link">{site.instagramHandle}</a>
            </p>
            <p className="t-lead">{follow.sub}</p>
          </div>
          <ul className="sh-footer__social">
            {social.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noreferrer" aria-label={s.label} data-cursor="link">{s.icon}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="sh-footer__cols">
          <div className="sh-footer__col">
            <Logo />
          </div>
          <div className="sh-footer__col">
            <h3 className="t-label">Occasions</h3>
            <ul>{occasions.map((o) => <li key={o.slug}><Link href={occasionHref(o)}>{o.title}</Link></li>)}</ul>
          </div>
          <div className="sh-footer__col">
            <h3 className="t-label">The night</h3>
            <ul>
              <li><SmartLink href={homeAnchor("how", pathname)}>How it works</SmartLink></li>
              <li><SmartLink href={homeAnchor("reviews", pathname)}>Reviews</SmartLink></li>
              <li><SmartLink href={homeAnchor("book", pathname)}>Book your event</SmartLink></li>
            </ul>
          </div>
          <div className="sh-footer__col">
            <h3 className="t-label">Reach out</h3>
            <ul>
              <li><a href={`mailto:${site.email}`}><Mail size={14} /> {site.email}</a></li>
              <li><a href={site.phoneHref}><Phone size={14} /> {site.phone}</a></li>
              <li>{site.location}</li>
            </ul>
          </div>
        </div>

        <div className="sh-footer__legal">
          <span>© 2026 {site.name}. All rights reserved. · ABN {site.abn}</span>
          <nav aria-label="Legal">
            <Link href="/privacy/">Privacy</Link>
            <Link href="/terms/">Terms</Link>
            <span>Concept by Nixe</span>
          </nav>
        </div>
      </div>
    </footer>
  );
}
