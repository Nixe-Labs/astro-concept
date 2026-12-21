import { site } from "@/lib/content";
import { GoogleG, Star } from "./icons";

/** "5.0 on Google", linking to their listing. */
export default function GoogleBadge({ className = "" }: { className?: string }) {
  return (
    <a className={`ui-google ${className}`} href={site.google.url} target="_blank" rel="noreferrer" data-cursor="link"
      aria-label={`Rated ${site.google.score} out of 5 on Google`}>
      <GoogleG size={18} />
      <span className="ui-google__stars" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => <Star key={i} size={13} />)}
      </span>
      <span aria-hidden>{site.google.score} on Google</span>
    </a>
  );
}
