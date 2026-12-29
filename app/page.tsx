import { Finale } from "./components/Finale";
import { Passage } from "./components/Passage";
import { Voyage } from "./components/Voyage";
import { formatElapsed } from "./lib/dates";
import { CDI_START_DATE } from "./lib/experience";
import { HeroSection } from "./sections/HeroSection";
import { IdentitySection } from "./sections/IdentitySection";
import { ExperienceLogSection } from "./sections/ExperienceLogSection";
import { TechArsenalSection } from "./sections/TechArsenalSection";
import { HumanProtocolsSection } from "./sections/HumanProtocolsSection";
import { MissionsArchiveSection } from "./sections/MissionsArchiveSection";
import { LanguageModulesSection } from "./sections/LanguageModulesSection";
import { InterestFeedSection } from "./sections/InterestFeedSection";
import { ContactTerminalSection } from "./sections/ContactTerminalSection";
import { FutureRoadmapSection } from "./sections/FutureRoadmapSection";
import { FooterSection } from "./sections/FooterSection";

/* La durée du CDI est calculée ici, côté serveur, et refaite chaque jour.
   Le navigateur reçoit le texte tout prêt : aucun écart possible entre les deux. */
export const revalidate = 86400;

/* Page d'accueil. Même ordre que app/lib/places.ts : les missions suivent
   l'expérience, et les murs sombres des images alternent d'un lieu à l'autre. */
export default function HomePage() {
  return (
    <>
      <HeroSection cdiDuration={formatElapsed(CDI_START_DATE, new Date())} />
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
      <Finale>
        <FutureRoadmapSection />
        <ContactTerminalSection />
        <FooterSection />
      </Finale>
    </>
  );
}
