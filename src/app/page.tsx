import Intro from "@/components/home/Intro";
import Hero from "@/components/home/Hero";
import FloorPlan from "@/components/home/FloorPlan";
import Overheard from "@/components/home/Overheard";
import PrintScene from "@/components/home/PrintScene";
import Occasions from "@/components/home/Occasions";
import ReviewStack from "@/components/home/ReviewStack";
import FilmStrip from "@/components/home/FilmStrip";
import RunSheet from "@/components/home/RunSheet";
import BookTicket from "@/components/home/BookTicket";

/** The night, in order (spec §7): doors, the floor, the talk, the print, the occasions, the word, the reels, the work, the list. */
export default function Home() {
  return (
    <>
      <Intro />
      <Hero />
      <FloorPlan />
      <Overheard />
      <PrintScene />
      <Occasions />
      <ReviewStack />
      <FilmStrip />
      <RunSheet />
      <BookTicket />
    </>
  );
}
