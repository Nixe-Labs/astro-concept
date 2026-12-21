"use client";
import { useEffect, useState } from "react";
import ReviewStack from "@/components/home/ReviewStack";
import { reviews } from "@/lib/content";

/**
 * Dev-only: the reviews scene between stand-ins for its neighbours' cues (occasions before, the film strip after).
 * `?weddings` shows it the way the Weddings page uses it: that occasion's reviews, its own id and title.
 */
export default function Lab() {
  const [weddings, setWeddings] = useState(false);
  useEffect(() => setWeddings(new URLSearchParams(location.search).has("weddings")), []);
  return (
    <>
      <div style={{ height: "40svh" }} data-cue="dim" />
      {weddings ? (
        <ReviewStack key="weddings" reviews={reviews.filter((r) => r.occasions.includes("weddings"))} id="wedding-reviews"
          title="What couples and guests say" />
      ) : (
        <ReviewStack />
      )}
      <div style={{ height: "80svh" }} data-cue="neon" />
    </>
  );
}
