import localFont from "next/font/local";

/* Satoshi (Fontshare), servie par le site : la feuille distante bloquait
   le premier rendu et ajoutait un tiers à contacter. */
export const satoshi = localFont({
  src: [
    { path: "./fonts/satoshi-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/satoshi-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/satoshi-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-satoshi",
  display: "swap",
});
