import Opening from "@/components/home/Opening";
import Stage from "@/components/home/Stage";
import Hero from "@/components/home/Hero";
import Story from "@/components/home/Story";
import Ribbon from "@/components/home/Ribbon";
import Occasions from "@/components/home/Occasions";
import Moments from "@/components/home/Moments";
import Steps from "@/components/home/Steps";
import Included from "@/components/occasion/Included";
import Reviews from "@/components/home/Reviews";
import Book from "@/components/home/Book";

/** Home, in order: the opening; Astro in the white studio (hero, how it works, the prints); their guests; dark to book. */
export default function Home() {
  return (
    <>
      <Opening />
      <Stage>
        <Hero />
        <Story />
      </Stage>
      <Ribbon />
      <Occasions />
      <Moments />
      <Steps />
      <Included n="04" />
      <Reviews num="05" />
      <Book />
    </>
  );
}
