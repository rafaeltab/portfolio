import { Balancer } from "react-wrap-balancer";
import { type MouseEvent, useState } from "react";
import {
  HeroVariant,
  useHeroGradientClass,
  useHeroVariant,
} from "./heroVariant";

export function HeroSection() {
  return (
    <div className="">
      <div className="h-screen flex justify-center items-center z-10">
        <div className="items-center flex flex-col">
          <HeroText />
          <HeroSubText />
          <HeroButtonGroup>
            <LearnMoreButton />
            <ContactMeButton />
          </HeroButtonGroup>
        </div>
      </div>
    </div>
  );
}

function useLearnMoreGradientClass(variant: HeroVariant) {
  // Color stops have to live on the ::before that paints the gradient. Tailwind
  // v3 inherited them from the element; v4 does not. The class names stay
  // written out so the compiler can see them.
  const beforeStops: Record<HeroVariant, string> = {
    learn:
      "dark:before:from-green-600 dark:before:via-yellow-600 dark:before:to-red-600 before:from-green-500 before:via-yellow-500 before:to-red-500",
    practice:
      "dark:before:from-blue-600 dark:before:via-cyan-600 dark:before:to-green-600 before:from-blue-500 before:via-cyan-500 before:to-green-500",
    inspire:
      "dark:before:from-red-600 dark:before:via-purple-600 dark:before:to-blue-600 before:from-red-500 before:via-purple-500 before:to-blue-500",
  };
  return `before:-z-20 before:rounded-lg before:absolute before:top-0 before:right-0 before:bottom-0 before:left-0 before:-m-px before:bg-linear-to-br ${beforeStops[variant]}`;
}

function HeroText() {
  const currentVariant = useHeroVariant();
  const transition = "transition-color duration-1000 ";
  const bgGradient = "bg-linear-to-r";
  // pb-2 needed because otherwise the background is smaller than the text, which when clipped leads to smaller letters.
  // text-opacity-* was removed in Tailwind v4; /0 keeps the gradient visible through bg-clip-text.
  const commonClass = `pb-2 ${transition} ${bgGradient} bg-clip-text`;
  const activeTextClass = "text-black/0 dark:text-zinc-300/0";
  const inactiveTextClass = "text-black dark:text-zinc-300";

  const learnClass = `${commonClass} ${useHeroGradientClass("learn")} ${currentVariant == "learn" ? activeTextClass : inactiveTextClass}`;
  const practiceClass = `${commonClass} ${useHeroGradientClass("practice")} ${currentVariant == "practice" ? activeTextClass : inactiveTextClass}`;
  const inspireClass = ` ${commonClass} ${useHeroGradientClass("inspire")} ${currentVariant == "inspire" ? activeTextClass : inactiveTextClass}`;

  return (
    <div id="hero-title" className="lg:w-auto w-min">
      <h1>
        <div className="font-extrabold tracking-wider flex flex-wrap lg:flex-nowrap lg:gap-8 text-7xl sm:text-8xl md:text-8xl lg:text-7xl xl:text-8xl">
          <span className={learnClass}>Learn;</span>
          <span className={practiceClass}>Practice;</span>
          <span className={inspireClass}>Inspire;</span>
        </div>
      </h1>
    </div>
  );
}

function HeroSubText() {
  // text-* line-heights already match the deployed site; leading-relaxed overrides them in v4.
  return (
    <p className="px-4 text-center dark:text-gray-400 text-gray-600 font-light tracking-tight mt-12 md:pb-40 pb-24 text-md sm:text-lg md:text-2xl lg:text-xl xl:text-2xl">
      <Balancer>
        The software engineer with a passion for building and designing
        software, a dedication to helping developers learn, and a commitment to
        enhancing the developer experience.
      </Balancer>
    </p>
  );
}

function scrollToLearnSection(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();

  const heading = document.getElementById("learn");
  const main = heading?.closest("main");
  if (!heading || !(main instanceof HTMLElement)) return;

  const grid =
    document.querySelector<HTMLElement>("#learn-grid .grid") ??
    document.getElementById("learn-grid");
  const headerHeight =
    document.querySelector("header")?.getBoundingClientRect().height ?? 0;
  const visibleHeight = main.clientHeight - headerHeight;
  const headingBlockHeight = grid
    ? grid.getBoundingClientRect().top - heading.getBoundingClientRect().top
    : 0;
  // Keep the Learn heading under the header when a chunk of the card grid
  // still fits beneath it. On a phone the heading block fills the screen, so
  // scroll the grid itself up instead.
  const roomForGrid = visibleHeight - headingBlockHeight;
  const showGrid = grid !== null && roomForGrid < 240;
  const target = showGrid ? grid : heading;
  const top =
    main.scrollTop +
    target.getBoundingClientRect().top -
    main.getBoundingClientRect().top -
    headerHeight;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  main.scrollTo({
    top,
    behavior: reduceMotion ? "auto" : "smooth",
  });
}

function LearnMoreButton() {
  const currentVariant = useHeroVariant();
  const [learnMoreHover, setLearnMoreHover] = useState(false);

  const learnMoreCommonClass = `w-full h-full absolute rounded-lg before:transition-color before:duration-1000`;
  const learnMoreInactiveClass = "before:opacity-0 ";

  const learnMoreLearnClass = `${learnMoreCommonClass} ${useLearnMoreGradientClass("learn")} ${currentVariant == "learn" ? "" : learnMoreInactiveClass} `;
  const learnMorePracticeClass = `${learnMoreCommonClass} ${useLearnMoreGradientClass("practice")} ${currentVariant == "practice" ? "" : learnMoreInactiveClass}`;
  const learnMoreInspireClass = `${learnMoreCommonClass} ${useLearnMoreGradientClass("inspire")} ${currentVariant == "inspire" ? "" : learnMoreInactiveClass}`;

  return (
    <div
      className={`relative  h-12 w-36 ${learnMoreHover ? "backdrop-blurry-after" : ""} after:w-44 after:h-44 after:absolute after:top-1/2 after:right-1/2 after:translate-x-1/2 after:-translate-y-1/2 after:flex after:justify-center after:items-center`}
    >
      <span className={learnMoreLearnClass}></span>
      <span className={learnMorePracticeClass}></span>
      <span className={learnMoreInspireClass}></span>
      <a
        href="#learn"
        onClick={scrollToLearnSection}
        onMouseOver={() => setLearnMoreHover(true)}
        onMouseOut={() => setLearnMoreHover(false)}
        className="left-0 right-0 top-0 bottom-0 justify-center flex items-center z-10 absolute rounded-lg dark:bg-black bg-white dark:text-white text-black"
      >
        Learn more
      </a>
    </div>
  );
}

function HeroButtonGroup(props: React.PropsWithChildren) {
  return <div className="flex gap-16">{props.children}</div>;
}

function ContactMeButton() {
  return (
    <a
      href="mailto:ikbenrafaelbieze2001@gmail.com"
      className="h-12 w-36 rounded-lg dark:text-black dark:bg-white text-white bg-black flex justify-center items-center font-bold"
    >
      Contact me
    </a>
  );
}
