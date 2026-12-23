/* Types partagés par les données et les sections. */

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
  /** Ce que le projet fait, en une phrase : lu sur la page, sans ouvrir le dossier. */
  pitch: string;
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
