"use client";
import Link from "next/link";
import BookTicket from "@/components/home/BookTicket";

/** Dev-only: scene 10, the ticket, after a stand-in for the run sheet's cue. The link is the nav's same-page `?type=` hop. */
export default function BookLab() {
  return (
    <>
      <div style={{ height: "40svh", display: "grid", placeItems: "center" }} data-cue="work">
        <Link href="/lab/book/?type=corporate#book" className="t-label">lab: ?type=corporate#book</Link>
      </div>
      <BookTicket />
      <div style={{ height: "80svh" }} />
    </>
  );
}
