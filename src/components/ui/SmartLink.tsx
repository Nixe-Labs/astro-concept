import Link from "next/link";
import type { AnchorHTMLAttributes } from "react";

/** "/x" goes through Next <Link> (keeps the base path and the page transition); "#x", mailto:, http… stay plain. */
export default function SmartLink({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  if (href.startsWith("/")) return <Link href={href} {...rest} />;
  return <a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} {...rest} />;
}
