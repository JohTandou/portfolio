import type { Metadata } from "next";
import { Rajdhani, JetBrains_Mono, VT323 } from "next/font/google";
import "./globals.css";
import "./styles/system.css";
import "./styles/nav.css";
import "./styles/hero.css";
import "./styles/voyage.css";
import "./styles/identity.css";
import "./styles/experience.css";
import "./styles/missions.css";
import "./styles/passage.css";
import "./styles/team.css";
import "./styles/tools.css";
import "./styles/languages.css";
import "./styles/interests.css";
import "./styles/roadmap.css";
import "./styles/contact.css";
import "./styles/footer.css";
import "./styles/blackout.css";

import { satoshi } from "./fonts";
import { ReducedMotionProvider } from "./providers/ReducedMotionProvider";
import { LenisProvider } from "./providers/LenisProvider";
import { Navigation } from "./components/Navigation";
import { GrainOverlay } from "./components/GrainOverlay";
import { KonamiEasterEgg } from "./components/KonamiEasterEgg";
import { Analytics } from "@vercel/analytics/react";
import { buildSeoGraph } from "./lib/seo";

/* Configuration des polices Google avec next/font */
const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-rajdhani",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const vt323 = VT323({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-vt323",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Joh Tandou — Software Engineer Java & Full-Stack",
    template: "%s · Joh Tandou"
  },
  description: "Portfolio de Joh Tandou — développeur full-stack créant des expériences interactives et des solutions logicielles sur mesure. Expertise Java, React, TypeScript, IA & LLM.",
  keywords: ["développeur full-stack", "react", "next.js", "java", "typescript", "intelligence artificielle", "LLM", "île-de-france", "portfolio"],
  authors: [{ name: "Joh Tandou", url: "https://jtandou.dev" }],
  creator: "Joh Tandou",
  metadataBase: new URL("https://jtandou.dev"),
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "https://jtandou.dev",
    siteName: "Joh Tandou Portfolio",
    title: "Joh Tandou — Software Engineer Java & Full-Stack",
    description: "Portfolio de Joh Tandou — développeur full-stack créant des expériences interactives et des solutions logicielles sur mesure. Expertise Java, React, TypeScript, IA & LLM.",
    images: [
      {
        url: "/backgrounds/hero.jpg",
        width: 1200,
        height: 630,
        alt: "Joh Tandou — Software Engineer Java & Full-Stack",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Joh Tandou — Software Engineer Java & Full-Stack",
    description: "Portfolio de Joh Tandou — développeur full-stack créant des expériences interactives et des solutions logicielles sur mesure. Expertise Java, React, TypeScript, IA & LLM.",
    creator: "@johtnd",
    images: [
      {
        url: "/backgrounds/hero.jpg",
        alt: "Joh Tandou — Software Engineer Java & Full-Stack",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true }
  },
  alternates: {
    canonical: "https://jtandou.dev"
  }
};

const FIRST_PAINT_SCRIPT = `(function(d){
if("scrollRestoration" in history)history.scrollRestoration="manual";
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
d.classList.add("motion");
try{if(localStorage.getItem("visited")!=="true"&&!location.hash&&location.pathname==="/"){
d.classList.add("allumage");setTimeout(function(){d.classList.remove("allumage")},6000)}}catch(e){}
})(document.documentElement)`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      /* Le script d'en-tête ajoute des classes avant l'hydratation */
      suppressHydrationWarning
      className={`${rajdhani.variable} ${satoshi.variable} ${jetbrainsMono.variable} ${vt323.variable}`}
    >
      <head>
        {/* Avant le premier rendu : autorise le mouvement et, à la première
            visite, éteint la ville. Si le reste du script n'arrive jamais,
            le minuteur rend la page lisible. */}
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT_SCRIPT }} />
        <link rel="icon" href="/favicon.png" type="image/png" />
        {/* fallback SVG conservé dans public/icon.svg */}

        <link rel="stylesheet" href="/styles/glass-compat.v1.css" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              buildSeoGraph(
                "Portfolio de Joh Tandou — développeur full-stack créant des expériences interactives et des solutions logicielles sur mesure. Expertise Java, React, TypeScript, IA & LLM."
              )
            ),
          }}
        />
      </head>
      <body className="relative min-h-screen">
        <a
          href="#main-content"
          className="skip-link"
        >
          Aller au contenu principal
        </a>
        {/* Providers globaux imbriqués */}
        <ReducedMotionProvider>
          <LenisProvider>
              {/* Overlay de grain noise subtil */}
              <GrainOverlay />

              {/* Navigation fixe en haut */}
              <Navigation />

              <main id="main-content" tabIndex={-1} className="relative">
                {children}
              </main>

              {/* Easter egg Konami — glitch + console CTF */}
              <KonamiEasterEgg />
          </LenisProvider>
        </ReducedMotionProvider>
        <Analytics />
      </body>
    </html>
  );
}
