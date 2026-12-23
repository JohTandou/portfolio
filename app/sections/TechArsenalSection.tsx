"use client";

import { useEffect, useRef, useState } from "react";
import { passage } from "../engine/journey";
import { usePatchbay } from "../hooks/usePatchbay";
import { useRovingFocus } from "../hooks/useRovingFocus";
import { COPY } from "../lib/copy";
import { CABLES, PROJECTS, projectsUsing, TOOL_GROUPS, TOOLS } from "../lib/wiring";

/* Outils : un tableau de brassage.
   À gauche les outils, à droite les projets, entre les deux un câble par
   usage réel. Choisir une prise tend ses câbles. Sur téléphone, les câbles
   deviennent des phrases : chaque outil suivi de ses projets. */

type Plug = { kind: "tool" | "project"; id: string };

const DEFAULT_PLUG: Plug = { kind: "tool", id: "Java" };
const isWired = (tool: string) => projectsUsing(tool).length > 0;
const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

function describePlug({ kind, id }: Plug) {
  if (kind === "project") {
    const project = PROJECTS.find((candidate) => candidate.id === id)!;
    return { count: project.tools.length, unit: project.tools.length > 1 ? "outils" : "outil", subject: `pour ${project.name}` };
  }
  const count = projectsUsing(id).length;
  return count
    ? { count, unit: count > 1 ? "projets" : "projet", subject: `avec ${id}` }
    : { count: 0, unit: "câble", subject: `${id} ne figure dans la pile d’aucun de ces projets.` };
}

export function TechArsenalSection() {
  const boardRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState<Plug>(DEFAULT_PLUG);
  const [aimed, setAimed] = useState<Plug | null>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const projectsRef = useRef<HTMLUListElement>(null);
  usePatchbay(boardRef, CABLES);
  useRovingFocus(toolsRef);
  useRovingFocus(projectsRef);

  const active = aimed ?? pinned;
  const isLit = (cable: { tool: string; project: string }) => cable[active.kind] === active.id;
  const litCables = CABLES.filter(isLit);
  const stateOf = (kind: Plug["kind"], id: string) => {
    if (active.kind === kind) return active.id === id ? "chosen" : "off";
    return litCables.some((cable) => cable[kind] === id) ? "lit" : "off";
  };
  const readout = describePlug(active);

  /* La salle répond : une onde part du fond du couloir */
  useEffect(() => {
    passage.signal = 1;
  }, [active.kind, active.id]);

  const plugProps = (plug: Plug) => ({
    type: "button" as const,
    "data-state": stateOf(plug.kind, plug.id),
    "aria-pressed": pinned.kind === plug.kind && pinned.id === plug.id,
    onClick: () => { setPinned(plug); setAimed(null); },
    onFocus: () => setAimed(plug),
    onBlur: () => setAimed(null),
    onPointerEnter: (event: React.PointerEvent) => event.pointerType === "mouse" && setAimed(plug),
    onPointerLeave: () => setAimed(null),
  });

  return (
    <section id="tech-arsenal" className="tools" aria-labelledby="tools-title">
      <div className="tools__head">
        <h2 id="tools-title" className="tools__title" data-fall="lines">Chaque outil, et là où il a servi.</h2>
        <p className="tools__intro" data-fall="lines">
          {COPY.techArsenalSubtitle}{" : "}{plural(TOOLS.length, "outil")}, {plural(PROJECTS.length, "projet")}, un câble par usage réel.
        </p>
      </div>

      <div ref={boardRef} className="board">
        <svg className="board__cables" aria-hidden="true">
          {CABLES.map((cable, index) => (
            <g key={`${cable.tool}-${cable.project}`} data-cable={index} data-state={isLit(cable) ? "lit" : "off"}>
              {["glow", "jacket", "core"].map((layer) => (
                <path key={layer} className={`cable__${layer}`} d="M0 0Q.5 1 1 0" vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          ))}
          {CABLES.map((cable, index) => (
            <circle key={`${cable.tool}-${cable.project}`} className="cable__spark" data-spark={index} data-state={isLit(cable) ? "lit" : "off"} r="4" />
          ))}
        </svg>

        <div ref={toolsRef} className="board__tools" role="group" aria-label="Outils, flèches pour circuler">
          {TOOL_GROUPS.map(({ title, tools, alsoUses }) => (
            <div key={title} className="board__group">
              <div className="board__label">
                <h3>{title}</h3>
                {alsoUses && <p>avec aussi {alsoUses.join(", ")}</p>}
              </div>
              <ul>
                {tools.map((tool) => (
                  <li key={tool}>
                    <button className="plug plug--tool" {...plugProps({ kind: "tool", id: tool })}>
                      <span className="plug__name">{tool}</span>
                      <span className="sr-only">
                        {projectsUsing(tool).length ? `, utilisé pour ${projectsUsing(tool).map(({ name }) => name).join(", ")}` : ", aucun projet de cette liste"}
                      </span>
                      <span className="plug__jack" data-jack={`tool-${tool}`} data-empty={!projectsUsing(tool).length} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="board__readout" aria-hidden="true">
          <strong key={readout.count}>{readout.count}</strong>
          <span>{readout.unit}</span>
          <span className="board__subject">{readout.subject}</span>
        </p>

        <ul ref={projectsRef} className="board__projects" aria-label="Projets, flèches pour circuler">
          {PROJECTS.map(({ id, name, context, tools }) => (
            <li key={id}>
              <button className="plug plug--project" {...plugProps({ kind: "project", id })}>
                <span className="plug__jack" data-jack={`project-${id}`} data-empty={!tools.length} />
                <span className="plug__name">{name}</span>
                <span className="plug__context">{context}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="tools__list">
        {TOOL_GROUPS.map(({ title, tools, alsoUses }) => (
          <div key={title}>
            <div className="board__label">
              <h3>{title}</h3>
              {alsoUses && <p>avec aussi {alsoUses.join(", ")}</p>}
            </div>
            <dl>
              {tools.filter(isWired).map((tool) => (
                <div key={tool}>
                  <dt>{tool}</dt>
                  <dd>{projectsUsing(tool).map(({ id, name }) => <span key={id}>{name}</span>)}</dd>
                </div>
              ))}
              {tools.some((tool) => !isWired(tool)) && (
                <div>
                  {tools.filter((tool) => !isWired(tool)).map((tool) => <dt key={tool}>{tool}</dt>)}
                  <dd><em>aucun de ces projets</em></dd>
                </div>
              )}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
