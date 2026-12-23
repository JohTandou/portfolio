/* Les dix lieux du trajet, dans l'ordre de la page.
   Source unique de la navigation, du plan et de la position affichée. */

export interface Place {
  /** Ancre de la section. */
  id: string;
  name: string;
  /** Ce qu'on y trouve, en une ligne. */
  hint: string;
  image: string;
  /** Côté du mur sombre dans l'image : il alterne d'un lieu à l'autre. */
  wall: "left" | "right";
}

export const PLACES: readonly Place[] = [
  { id: "hero", name: "Accueil", hint: "Le nom, le métier", image: "/backgrounds/hero.jpg", wall: "right" },
  { id: "identity", name: "Identité", hint: "Portrait et formation", image: "/backgrounds/about.jpg", wall: "left" },
  { id: "experience", name: "Expérience", hint: "Talan, Hardis et la suite", image: "/backgrounds/professional-experience.jpg", wall: "right" },
  { id: "missions", name: "Missions", hint: "TopSeeker et mes projets", image: "/backgrounds/achievements.jpg", wall: "left" },
  { id: "human-protocols", name: "En équipe", hint: "Ma façon de travailler", image: "/backgrounds/soft-skills.jpg", wall: "right" },
  { id: "tech-arsenal", name: "Outils", hint: "Langages et frameworks", image: "/backgrounds/technical-skills.jpg", wall: "left" },
  { id: "languages", name: "Langues", hint: "Français, anglais, espagnol", image: "/backgrounds/languages.jpg", wall: "right" },
  { id: "interests", name: "Intérêts", hint: "Hors du code", image: "/backgrounds/interests.jpg", wall: "left" },
  { id: "roadmap", name: "Objectifs", hint: "Aujourd’hui et après", image: "/backgrounds/goals.jpg", wall: "right" },
  { id: "contact", name: "Contact", hint: "M’écrire directement", image: "/backgrounds/contact.jpg", wall: "left" },
];
