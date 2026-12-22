/* Types de base de l'application */

export interface SectionProps {
  id: string;
  className?: string;
}

/* Types pour les sections du Sprint 3 */

export type JobStatus = "active" | "completed" | "internship";

export interface ExperienceEntry {
  id: string;
  company: string;
  role: string;
  client: string;
  location: string;
  startDate: string;
  endDate: string | null;
  status: JobStatus;
  mission: string;
  impact: string[];
  /** Le chiffre à retenir, déjà présent dans `impact`. */
  highlight: { value: string; label: string };
  stack: string[];
}

export type MissionStatus = "shipped" | "in-progress" | "archived";

export interface MissionEntry {
  id: string;
  missionId: string;
  codename: string;
  /** Nom lisible, pour l'affichage. */
  name: string;
  /** Ce que c'est, en une ligne. */
  kind: string;
  classification: string;
  status: MissionStatus;
  timeline: string;
  briefing: string;
  /** Le chiffre à retenir, déjà écrit dans les faits de la mission. */
  highlight?: { value: string; label: string };
  objectives: string[];
  /** Un titre par réalisation : chacune s'ouvre alors en liste détaillée. */
  chapters?: string[];
  arsenal: string[];
  access: {
    label: string;
    url: string;
    type: "demo" | "github" | "case-study";
  }[];
}

export type CheckpointStatus = "active" | "upcoming" | "future";

export interface RoadmapCheckpoint {
  id: string;
  label: string;
  title: string;
  description: string;
  manifesto: string;
  status: CheckpointStatus;
}
