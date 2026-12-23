import type { Metadata } from "next";
import { Blackout } from "./components/Blackout";

export const metadata: Metadata = {
  title: "Secteur non trouvé",
  description: "Cette adresse ne mène à aucun lieu du portfolio de Joh Tandou.",
  alternates: { canonical: null },
};

export default function NotFoundPage() {
  return <Blackout />;
}
