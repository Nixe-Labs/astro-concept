"use client";
import "@/styles/pr.css";
import { useCallback, useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import CtaButton from "@/components/ui/CtaButton";
import RackTitle from "@/components/ui/RackTitle";
import { features } from "@/lib/content";
import { flash } from "@/lib/flash";
import { isFinePointer } from "@/lib/motion";
import { sound } from "@/lib/sound";
import { useTier } from "@/lib/stage";
import WelcomeScreen from "./WelcomeScreen";
import PrintSheet, { type Preset, type Snap } from "./PrintSheet";
import PhoneShare from "./PhoneShare";

const STYLES: [Preset, string][] = [["wedding", "Wedding"], ["corporate", "Corporate"], ["birthday", "Birthday"], ["gala", "Gala"]];
const isCalm = () => document.documentElement.dataset.tier === "calm";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const line = (s: Snap) => [s.names.trim(), s.date.trim()].filter(Boolean).join(" · ");
const same = (a: Snap, b: Snap) => a.names === b.names && a.date === b.date && a.preset === b.preset;

function Callout({ n, at = "above" }: { n: 0 | 1 | 2; at?: "above" | "below" }) {
  const f = features[n];
  return (
    <div className={`pr-callout pr-callout--${at} pr-callout--${n + 1}`}>
      <h3 className="pr-callout__t"><span className="pr-callout__n" aria-hidden>0{n + 1}</span>{f.title}</h3>
      <p className="pr-callout__c">{f.copy}</p>
      <i className="pr-callout__line" aria-hidden />
    </div>
  );
}

/**
 * Scene 5 (spec §7.5), the "object that comes alive": the robot's welcome screen, the dye-sub print and a phone.
 * Reused on the occasion pages, pre-styled through `preset`.
 */
export default function PrintScene({
  preset = "wedding", defaultNames = "Sam & Priya", defaultDate = "08.08.26", id = "print",
  label = "CUE 04 · THE PRINT", noun = "event",
}: { preset?: Preset; defaultNames?: string; defaultDate?: string; id?: string; label?: string; noun?: string }) {
  const uid = useId();
  const calm = useTier() === "calm";
  const [names, setNames] = useState(defaultNames);
  const [date, setDate] = useState(defaultDate);
  const [style, setStyle] = useState<Preset>(preset);
  const [count, setCount] = useState(0);
  const [shot, setShot] = useState(0);
  const [run, setRun] = useState(0);
  const [queued, setQueued] = useState(false); // a job waits for the printer to come on screen
  const [printing, setPrinting] = useState(false);
  const [printed, setPrinted] = useState<Snap | null>(null);
  const [offers, setOffers] = useState(0);
  const [invite, setInvite] = useState(false);
  const [status, setStatus] = useState("");

  const sheetRef = useRef<HTMLDivElement>(null);
  const life = useRef<HTMLDivElement>(null);
  const printObj = useRef<HTMLDivElement>(null);
  const namesIn = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false); // a print job is running
  const counting = useRef(false); // the 3·2·1 is running
  const alive = useRef(true);
  const downAt = useRef(0);
  const invited = useRef(false);

  const live: Snap = { names, date, preset: style };
  const busy = count > 0 || printing;
  const shown = calm ? live : printed; // calm: changes land on the print instantly
  const stale = !calm && !busy && !queued && !!printed && !same(printed, live);
  const tone = printing ? "printing" : stale ? "stale" : shown ? "printed" : "idle";
  const message = printing ? "Printing…" : stale ? "Out of date — print again" : shown ? `Printed: ${line(shown)}` : "";

  // calm prints on every keystroke, so its announcement waits for a pause in typing; a calm tap (shot) says it again
  useEffect(() => {
    const t = setTimeout(() => setStatus(message), calm && !printing ? 700 : 0);
    return () => clearTimeout(t);
  }, [message, calm, printing, shot]);

  useEffect(() => {
    alive.current = true;
    const down = () => (downAt.current = performance.now());
    addEventListener("pointerdown", down, true);
    return () => {
      alive.current = false;
      removeEventListener("pointerdown", down, true);
    };
  }, []);

  useEffect(() => {
    if (!invite) return;
    const t = setTimeout(() => setInvite(false), 4200);
    return () => clearTimeout(t);
  }, [invite]);

  const print = useCallback(() => {
    setQueued(true);
    setRun((r) => r + 1);
  }, []);

  const onStart = useCallback(() => {
    busyRef.current = true;
    setQueued(false);
    setPrinting(true);
  }, []);

  /** Touch to start: 3·2·1 on the screen, the camera flash, then the print runs. */
  const capture = useCallback(async (tapped = false) => {
    if (busyRef.current || counting.current) return; // a job still waiting for the printer may be captured again
    if (isCalm()) {
      if (!tapped) return; // calm waits for the visitor: no capture of its own
      // no countdown or passes: a soft flash, the shots on the screen and a fresh "Printed" line answer the tap
      setStatus("");
      setShot((s) => s + 1);
      setRun((r) => r + 1);
      void flash();
      return;
    }
    counting.current = true;
    for (const n of [3, 2, 1]) {
      setCount(n);
      sound.tick();
      await wait(640);
      if (!alive.current) return;
    }
    setCount(0);
    await flash({ streak: true });
    counting.current = false;
    if (!alive.current) return;
    setShot((s) => s + 1);
    if (busyRef.current) return; // a waiting job started meanwhile, with this same content
    print();
    // they asked for this print, so bring it to them (phones stack the printer below the screen)
    if (tapped && !isFinePointer()) printObj.current?.querySelector(".pr-print")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [print]);

  const onPrinted = useCallback((s: Snap) => {
    busyRef.current = false;
    setPrinting(false);
    setPrinted(s);
    setOffers((o) => o + 1);
    if (!invited.current) {
      invited.current = true;
      setInvite(true); // then the controls invite "Make it yours"
    }
  }, []);

  const again = () => {
    if (!busyRef.current) print();
  };

  // reveal each object as it arrives; the first time the glass or the sheet's spot is mostly in view, the capture plays
  useEffect(() => {
    const objs = [...(life.current?.querySelectorAll<HTMLElement>(".pr-obj") ?? [])];
    const reveal = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          reveal.unobserve(e.target);
        }),
      { threshold: 0.12 },
    );
    objs.forEach((o) => reveal.observe(o));
    const auto = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.intersectionRatio >= 0.6)) return; // the first callback also reports slivers
        auto.disconnect();
        void capture();
      },
      { threshold: 0.6 },
    );
    // the glass itself (its callout and camera bar would start the 3·2·1 below the fold), or the sheet for a jump
    life.current?.querySelectorAll(".pr-screen__frame, .pr-feed").forEach((el) => auto.observe(el));
    return () => {
      reveal.disconnect();
      auto.disconnect();
    };
  }, [capture]);

  // phones: when the keyboard goes away, bring the print back into view (not when they tapped somewhere on purpose)
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (isFinePointer() || e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    if (performance.now() - downAt.current < 600) return;
    printObj.current?.scrollIntoView({ behavior: isCalm() ? "auto" : "smooth", block: "center" });
  };
  const onEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") e.currentTarget.blur();
  };

  return (
    <section id={id} className="u-section pr" data-cue="darkroom" aria-labelledby={`${uid}t`}>
      <div className="pr__wrap u-wrap">
        <div className="pr__copy">
          <p className="t-label pr__cue">{label}</p>
          <RackTitle as="h2" id={`${uid}t`} className="t-display pr__title"
            lines={["Made for", <span key="e">your <em className="t-serif">{noun}</em></span>]} />

          <div className={`pr-make${invite ? " is-invite" : ""}`} role="group" aria-labelledby={`${uid}m`} onBlur={onBlur}>
            <p className="pr-make__label t-label" id={`${uid}m`}>Make it yours</p>
            <div className="pr-make__row">
              <label className="pr-field pr-field--names">
                <span className="pr-field__l">Names or event</span>
                <input ref={namesIn} className="pr-field__in" value={names} maxLength={32} autoComplete="off" autoCapitalize="words"
                  enterKeyHint="done" spellCheck={false} onChange={(e) => setNames(e.target.value)} onKeyDown={onEnter} />
              </label>
              <label className="pr-field pr-field--date">
                <span className="pr-field__l">Date</span>
                <input className="pr-field__in" value={date} maxLength={14} autoComplete="off" enterKeyHint="done"
                  spellCheck={false} onChange={(e) => setDate(e.target.value)} onKeyDown={onEnter} />
              </label>
            </div>
            <div className="pr-chips" role="group" aria-label="Style">
              {STYLES.map(([p, label]) => (
                <button key={p} type="button" className="pr-chip" data-p={p} aria-pressed={style === p}
                  onClick={() => {
                    setStyle(p);
                    sound.tick();
                  }}>
                  {label}
                </button>
              ))}
            </div>
            <p className="pr-status" aria-live="polite" data-tone={tone}>{status}</p>
          </div>
        </div>

        <div className="pr-life" ref={life}>
          <div className="pr-obj pr-obj--screen">
            <Callout n={0} />
            <WelcomeScreen names={names} date={date} preset={style} count={count} shot={shot} busy={busy} onStart={() => void capture(true)} />
          </div>
          <div className="pr-obj pr-obj--print" ref={printObj}>
            <Callout n={1} />
            <PrintSheet names={names} date={date} preset={style} run={run} stale={stale} sheetRef={sheetRef}
              onStart={onStart} onPrinted={onPrinted} onAgain={again} />
            <Callout n={2} at="below" />
          </div>
          <div className="pr-obj pr-obj--phone">
            <PhoneShare offer={offers} snap={shown} calm={calm} from={sheetRef} />
            {/* phones: the controls are far above by now, so the invitation comes to them (focus opens the keyboard) */}
            {offers > 0 && (
              <CtaButton className="pr-yours" variant="ghost" size="sm" icon="none" onClick={() => namesIn.current?.focus()}>Make it yours</CtaButton>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
