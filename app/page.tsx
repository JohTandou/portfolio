"use client";

import dynamic from "next/dynamic";
import { Passage } from "./components/Passage";
import { Voyage } from "./components/Voyage";
import { HeroSection } from "./sections/HeroSection";
import { IdentitySection } from "./sections/IdentitySection";
import { ExperienceLogSection } from "./sections/ExperienceLogSection";
import { TechArsenalSection } from "./sections/TechArsenalSection";
import { HumanProtocolsSection } from "./sections/HumanProtocolsSection";
import { MissionsArchiveSection } from "./sections/MissionsArchiveSection";
import { LanguageModulesSection } from "./sections/LanguageModulesSection";
import { InterestFeedSection } from "./sections/InterestFeedSection";
import { FutureRoadmapSection } from "./sections/FutureRoadmapSection";
import { FooterSection } from "./sections/FooterSection";

/* Lazy-load du formulaire de contact pour réduire le First Load JS */
const ContactTerminalSection = dynamic(
  () => import("./sections/ContactTerminalSection").then((m) => m.ContactTerminalSection),
  { ssr: false }
);

/* Page d'accueil. Même ordre que app/lib/places.ts : les missions suivent
   l'expérience, et les murs sombres des images alternent d'un lieu à l'autre. */
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <Voyage>
        <IdentitySection />
        <ExperienceLogSection />
        <MissionsArchiveSection />
      </Voyage>
      <Passage>
        <HumanProtocolsSection />
        <TechArsenalSection />
        <LanguageModulesSection />
        <InterestFeedSection />
      </Passage>
      <FutureRoadmapSection />
      <ContactTerminalSection />
      <FooterSection />
    </>
  );
}
