import React from "react";
import { Clouds } from "./Decor";

interface PageHeroProps {
  title: string;
  description: string;
  children?: React.ReactNode;
}

export const HERO_BLUE =
  "linear-gradient(180deg, #06305A 0%, #0B4F8A 26%, #2F86C4 62%, #7CC4F0 100%)";

export const PageHero: React.FC<PageHeroProps> = ({ title, description, children }) => (
  <section
    className="relative overflow-hidden text-white"
    style={{ backgroundImage: HERO_BLUE }}
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 right-[-10%] size-[420px] rounded-full bg-[radial-gradient(circle_at_center,rgba(244,184,96,0.35),rgba(244,184,96,0)_65%)]"
    />
    <Clouds variant="hero" />
    <div className="relative mx-auto max-w-[1120px] px-5 pt-28 pb-16 sm:px-8 sm:pt-36 sm:pb-20">
      <h1 className="max-w-3xl text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-5xl lg:text-6xl">
        {title}
      </h1>
      <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
        {description}
      </p>
      {children}
    </div>
  </section>
);
