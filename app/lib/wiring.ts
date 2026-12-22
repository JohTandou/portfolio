import { companyName, EXPERIENCE_DATA } from "./experience";
import { MISSIONS_DATA } from "./missions";

/* ============================================================
   Le câblage : quel outil a servi à quel projet.
   Rien n'est écrit à la main : chaque câble vient des piles
   d'experience.ts et de missions.ts. Un outil absent de ces piles
   n'a pas de câble, et la page le dit.
   ============================================================ */

export interface ToolGroup {
  title: string;
  tools: readonly string[];
  /** Outils déjà cités dans un groupe précédent, rappelés en toutes lettres. */
  alsoUses?: readonly string[];
}

export const TOOL_GROUPS: readonly ToolGroup[] = [
  {
    title: "Professionnel",
    tools: [
      "Java", "Swing", "Angular", "TypeScript", "React", "Next.js", "Python",
      "FastAPI", "Oracle SQL", "JUnit", "Maven", "Pytest", "Git",
    ],
  },
  {
    title: "Produits livrés",
    tools: ["Supabase", "Firebase", "Flutter", "Xamarin"],
    alsoUses: ["Next.js", "FastAPI", "Swing"],
  },
  { title: "IA et automatisation", tools: ["Claude Code", "OpenCode", "Codex", "OpenClaw"] },
];

export const TOOLS: readonly string[] = TOOL_GROUPS.flatMap(({ tools }) => tools);

/** Noms sous lesquels un outil apparaît aussi dans les piles. */
const OTHER_NAMES: Record<string, readonly string[]> = {
  Git: ["GitLab"],
  Firebase: ["Firebase Cloud Messaging"],
};

export interface WiredProject {
  id: string;
  name: string;
  context: string;
  tools: readonly string[];
}

const toolsIn = (stack: readonly string[]) =>
  TOOLS.filter((tool) => [tool, ...(OTHER_NAMES[tool] ?? [])].some((name) => stack.includes(name)));

/** « Application de planification de travaux » devient « Planification de travaux ». */
function shortName(client: string) {
  const short = client.replace(/^Application (de )?/, "");
  return short.charAt(0).toUpperCase() + short.slice(1);
}

export const PROJECTS: readonly WiredProject[] = [
  ...EXPERIENCE_DATA.map(({ id, client, company, stack }) => ({
    id, name: shortName(client), context: companyName(company), tools: toolsIn(stack),
  })),
  ...MISSIONS_DATA.map(({ id, name, kind, arsenal }) => ({
    id, name, context: kind.split(", ")[0], tools: toolsIn(arsenal),
  })),
];

export interface Cable {
  tool: string;
  project: string;
}

export const CABLES: readonly Cable[] = PROJECTS.flatMap(({ id, tools }) =>
  tools.map((tool) => ({ tool, project: id })));

export const projectsUsing = (tool: string) => PROJECTS.filter(({ tools }) => tools.includes(tool));
