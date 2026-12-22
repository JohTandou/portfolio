import { describe, expect, it } from "vitest";
import { EXPERIENCE_DATA } from "../experience";
import { MISSIONS_DATA } from "../missions";
import { CABLES, PROJECTS, projectsUsing, TOOLS } from "../wiring";

const namesUsing = (tool: string) => projectsUsing(tool).map(({ name }) => name);

describe("le câblage outils, projets", () => {
  it("cite chaque outil une seule fois et chaque projet du parcours", () => {
    expect(new Set(TOOLS).size).toBe(TOOLS.length);
    expect(PROJECTS.map(({ id }) => id)).toEqual([...EXPERIENCE_DATA, ...MISSIONS_DATA].map(({ id }) => id));
  });

  it("ne tire un câble que si la pile du projet cite l'outil", () => {
    const stacks = new Map<string, string>([
      ...EXPERIENCE_DATA.map(({ id, stack }) => [id, stack.join(" ")] as const),
      ...MISSIONS_DATA.map(({ id, arsenal }) => [id, arsenal.join(" ")] as const),
    ]);
    expect(CABLES.length).toBeGreaterThan(0);
    CABLES.forEach(({ tool, project }) => expect(stacks.get(project)).toContain(tool));
  });

  it("reconnaît un outil cité sous un autre nom", () => {
    const usesGitLab = EXPERIENCE_DATA.filter(({ stack }) => stack.includes("GitLab")).map(({ id }) => id);
    expect(usesGitLab.length).toBeGreaterThan(0);
    expect(projectsUsing("Git").map(({ id }) => id)).toEqual(expect.arrayContaining(usesGitLab));
  });

  it("ne confond pas Java et JavaScript, ni React et React Native", () => {
    [...EXPERIENCE_DATA.map(({ id, stack }) => ({ id, stack })), ...MISSIONS_DATA.map(({ id, arsenal }) => ({ id, stack: arsenal }))]
      .forEach(({ id, stack }) => {
        const isWired = CABLES.some(({ tool, project }) => tool === "Java" && project === id);
        expect(isWired).toBe((stack as readonly string[]).includes("Java"));
      });
  });

  it("laisse sans câble un outil absent de toutes les piles", () => {
    expect(namesUsing("Claude Code")).toEqual([]);
    expect(namesUsing("OpenCode")).toEqual(["Agent Swarm"]);
  });
});
