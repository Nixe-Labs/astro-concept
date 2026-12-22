import "@/styles/gs.css";
import RackTitle from "@/components/ui/RackTitle";
import { steps, stepsTitle } from "@/lib/content";

/** Getting started: their four steps, read left to right like a run of film frames. */
export default function Steps() {
  return (
    <section id="steps" className="u-section gs" data-theme="light" aria-labelledby="gs-t">
      <div className="u-wrap">
        <header className="ui-head">
          <p className="t-label">From enquiry to the online gallery</p>
          <RackTitle as="h2" id="gs-t" className="t-display ui-head__t" lines={[stepsTitle.replace(/ \w+$/, ""), <em key="s">{stepsTitle.split(" ").at(-1)}.</em>]} />
        </header>
        <ol className="gs-list">
          {steps.map((s, i) => (
            <li key={s.title} className="gs-step">
              <span className="gs-step__n t-display" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
              <h3 className="gs-step__t">{s.title}</h3>
              <p className="gs-step__copy">{s.copy}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
