import type { ReactNode } from "react";

/* ============================================================
   Un plan au trait par projet, tiré de ses seuls faits (missions.ts).
   Ce sont des schémas de principe, pas des captures : rien n'imite
   une interface. Décoratifs, tout est dit en toutes lettres à côté.
   Trait clair : la structure. Teal : ce qui agit. Ambre : le chiffré.
   ============================================================ */

/** Suite pseudo-aléatoire stable : même dessin côté serveur et navigateur. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const round = (value: number) => Math.round(value * 10) / 10;

function polar(cx: number, cy: number, radius: number, degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  return { x: round(cx + radius * Math.cos(angle)), y: round(cy + radius * Math.sin(angle)) };
}
const points = (list: { x: number; y: number }[]) => list.map(({ x, y }) => `${x},${y}`).join(" ");
const hexagon = (cx: number, cy: number, radius: number) =>
  points([0, 1, 2, 3, 4, 5].map((i) => polar(cx, cy, radius, i * 60 - 90)));

/* Six fonctions reliées au même modèle, tenues par un anneau de garde */
function TopSeeker() {
  const features = ["Analyse ATS", "Lettres DOCX", "Entretiens", "Coaching vocal", "Emails IA", "CV"];
  const guards = [
    { label: "Google OAuth", side: -1, y: 120 }, { label: "Supabase, 2FA", side: -1, y: 250 }, { label: "Stripe", side: -1, y: 380 },
    { label: "Rate limiting", side: 1, y: 120 }, { label: "Monitoring", side: 1, y: 250 }, { label: "Kanban", side: 1, y: 380 },
  ];
  return (
    <>
      <polygon className="t-soft" points={hexagon(400, 250, 225)} strokeDasharray="3 7" />
      <polygon className="t-line" points={hexagon(400, 250, 150)} />
      <polygon className="t-soft" points={hexagon(400, 250, 100)} />
      <polygon className="t-act" points={hexagon(400, 250, 44)} />
      {features.map((label, i) => {
        const from = polar(400, 250, 44, i * 60 - 90);
        const node = polar(400, 250, 150, i * 60 - 90);
        const text = polar(400, 250, 150, i * 60 - 90);
        const isPole = i % 3 === 0;
        return (
          <g key={label}>
            <line className="t-act" x1={from.x} y1={from.y} x2={node.x} y2={node.y} />
            <circle className="t-node" cx={node.x} cy={node.y} r="6" />
            <text x={text.x + (isPole ? 14 : i < 3 ? 14 : -14)} y={text.y + (i === 0 ? -8 : i === 3 ? 22 : 5)} textAnchor={isPole || i < 3 ? "start" : "end"}>{label}</text>
          </g>
        );
      })}
      <text className="t-strong" x="400" y="256" textAnchor="middle">Gemini</text>
      {guards.map(({ label, side, y }) => (
        <g key={label}>
          <line className="t-soft" x1={400 + side * (y === 250 ? 195 : 195)} y1={y} x2={400 + side * 250} y2={y} />
          <text className="t-faint" x={400 + side * 260} y={y + 5} textAnchor={side < 0 ? "end" : "start"}>{label}</text>
        </g>
      ))}
    </>
  );
}

/* Une demande, 5 routes, 9 agents, 2 utilitaires, une validation humaine */
function AgentSwarm() {
  const routes = [90, 170, 250, 330, 410];
  const agents = [
    { x: 300, y: 250, label: "search" }, { x: 380, y: 250, label: "plan", dx: -10 },
    { x: 470, y: 150, label: "front" }, { x: 470, y: 350, label: "back", dy: 34 }, { x: 470, y: 250, label: "" },
    { x: 555, y: 200, label: "tests" }, { x: 555, y: 300, label: "" },
    { x: 625, y: 250, label: "review", dx: 22 }, { x: 625, y: 370, label: "documentation", dy: 34 },
  ];
  const links = [[0, 1], [1, 2], [1, 3], [1, 4], [2, 5], [3, 6], [4, 5], [4, 6], [5, 7], [6, 7], [7, 8]];
  return (
    <>
      {routes.map((y, i) => (
        <g key={y}>
          <path className={i === 2 ? "t-act" : "t-soft"} d={`M70 250 C120 250 120 ${y} 165 ${y} H195 C245 ${y} 245 250 292 250`} />
          <text className="t-faint" x="180" y={y - 10} textAnchor="middle">{i + 1}</text>
        </g>
      ))}
      <rect className="t-node" x="56" y="236" width="28" height="28" />
      <text x="70" y="292" textAnchor="middle">demande</text>
      {links.map(([a, b]) => (
        <line key={`${a}-${b}`} className="t-line" x1={agents[a].x} y1={agents[a].y} x2={agents[b].x} y2={agents[b].y} />
      ))}
      {agents.map(({ x, y, label, dx = 0, dy = -20 }) => (
        <g key={`${x}-${y}`}>
          <circle className="t-node" cx={x} cy={y} r="9" />
          <text x={x + dx} y={y + dy} textAnchor="middle">{label}</text>
        </g>
      ))}
      {[276, 300].map((x) => <circle key={x} className="t-hollow" cx={x} cy="440" r="7" />)}
      <text className="t-faint" x="318" y="445">2 utilitaires</text>
      <line className="t-act" x1="634" y1="250" x2="742" y2="250" />
      <polygon className="t-warm" points="690,232 708,250 690,268 672,250" />
      <text className="t-amber" x="704" y="296" textAnchor="middle">accord humain</text>
      <text className="t-strong" x="752" y="256">PR</text>
    </>
  );
}

/* Recherche par le sens : les passages les plus proches de la question */
function Scriptura() {
  const cloud = Array.from({ length: 74 }, (_, i) => polar(400, 250, 52 + 190 * Math.sqrt(noise(i + 3)), 360 * noise(i * 2.3 + 40)));
  const byDistance = [...cloud].sort((a, b) => Math.hypot(a.x - 400, a.y - 250) - Math.hypot(b.x - 400, b.y - 250));
  const nearest = byDistance.slice(0, 6);
  const journeyStops = [polar(400, 250, 205, 200), polar(400, 250, 190, 228), polar(400, 250, 210, 254), polar(400, 250, 186, 284), polar(400, 250, 212, 312), polar(400, 250, 200, 340)];
  return (
    <>
      {[70, 130, 185, 238].map((radius, i) => <circle key={radius} className={i === 0 ? "t-line" : "t-soft"} cx="400" cy="250" r={radius} strokeDasharray={i ? "2 7" : undefined} />)}
      {cloud.map(({ x, y }) => <circle key={`${x}-${y}`} className="t-speck" cx={x} cy={y} r="2.6" />)}
      {nearest.map(({ x, y }) => (
        <g key={`near-${x}`}>
          <line className="t-act" x1="400" y1="250" x2={x} y2={y} />
          <circle className="t-node" cx={x} cy={y} r="6" />
        </g>
      ))}
      <polyline className="t-line" points={points(journeyStops)} />
      {journeyStops.map(({ x, y }) => <rect key={x} className="t-node" x={x - 5} y={y - 5} width="10" height="10" />)}
      <circle className="t-act" cx="400" cy="250" r="16" />
      <text x="652" y="150">plan de lecture</text>
      <line className="t-soft" x1="602" y1="172" x2="645" y2="150" />
      <text x="652" y="300">sources proches</text>
      <line className="t-soft" x1="470" y1="262" x2="645" y2="296" />
      <text className="t-strong" x="148" y="256" textAnchor="end">question</text>
      <line className="t-soft" x1="156" y1="250" x2="384" y2="250" />
    </>
  );
}

/* Un code-barres, une échéance, une recette */
function UseFood() {
  let cursor = 90;
  const bars = Array.from({ length: 30 }, (_, i) => {
    const width = 3 + Math.floor(noise(i + 11) * 4) * 2.6;
    const x = cursor;
    cursor += width + 3 + noise(i + 60) * 5;
    return { x: round(x), width: round(width) };
  });
  const end = round(cursor);
  return (
    <>
      {bars.map(({ x, width }, i) => <rect key={x} className="t-bar" x={x} y="130" width={width} height={i % 9 === 0 ? 220 : 200} />)}
      <line className="t-act" x1="62" y1="236" x2={end + 26} y2="236" strokeWidth="3" />
      <text x="90" y="384">scan du produit</text>
      <path className="t-act" d={`M${end + 26} 236 H470`} />
      <line className="t-line" x1="470" y1="236" x2="740" y2="236" />
      {Array.from({ length: 10 }, (_, i) => <line key={i} className={i > 7 ? "t-warm" : "t-line"} x1={470 + i * 30} y1="224" x2={470 + i * 30} y2="248" />)}
      <circle className="t-node" cx="650" cy="236" r="8" />
      <text x="650" y="206" textAnchor="middle">rappel</text>
      <text className="t-amber" x="740" y="274" textAnchor="end">péremption</text>
      <path className="t-act" d="M650 244 C650 320 600 320 600 356" />
      {[0, 1, 2].map((i) => <circle key={i} className="t-hollow" cx={576 + i * 24} cy="372" r="16" />)}
      <text x="600" y="418" textAnchor="middle">recette</text>
    </>
  );
}

/* Un plateau, des unités de trois types, une décision parmi d'autres */
function StrategyAi() {
  const at = (column: number, row: number) => ({ x: round(400 + (column - row) * 46), y: round(66 + (column + row) * 26) });
  const lines = Array.from({ length: 9 }, (_, i) => i);
  const tile = (column: number, row: number) => points([at(column, row), at(column + 1, row), at(column + 1, row + 1), at(column, row + 1)]);
  const middle = (column: number, row: number) => { const { x, y } = at(column, row); return { x, y: y + 26 }; };
  const unit = middle(2, 5);
  const options = [middle(5, 5), middle(4, 3), middle(2, 2), middle(5, 7)];
  const allies = [middle(1, 6), middle(3, 7)];
  const foes = [middle(6, 2), middle(7, 4), middle(5, 1)];
  return (
    <>
      {lines.map((i) => (
        <g key={i}>
          <line className="t-soft" x1={at(i, 0).x} y1={at(i, 0).y} x2={at(i, 8).x} y2={at(i, 8).y} />
          <line className="t-soft" x1={at(0, i).x} y1={at(0, i).y} x2={at(8, i).x} y2={at(8, i).y} />
        </g>
      ))}
      <polygon className="t-chosen" points={tile(4, 3)} />
      {options.map((target, i) => (
        <line key={`${target.x}-${target.y}`} className={i === 1 ? "t-act" : "t-line"} x1={unit.x} y1={unit.y} x2={target.x} y2={target.y} strokeDasharray={i === 1 ? undefined : "4 7"} />
      ))}
      <circle className="t-node" cx={unit.x} cy={unit.y} r="12" />
      {allies.map(({ x, y }) => <rect key={`${x}-${y}`} className="t-hollow" x={x - 10} y={y - 10} width="20" height="20" />)}
      {foes.map(({ x, y }) => <polygon key={`${x}-${y}`} className="t-hollow" points={`${x},${y - 13} ${x + 13},${y + 9} ${x - 13},${y + 9}`} />)}
      <text x="96" y="120">état du jeu</text>
      <line className="t-soft" x1="120" y1="132" x2="150" y2="240" />
      <text className="t-strong" x="690" y="120">décision</text>
      <line className="t-act" x1="684" y1="124" x2={middle(4, 3).x + 20} y2={middle(4, 3).y} />
    </>
  );
}

/* Le terrain vu de haut : lignes au sol, palets, zone de dépôt */
function PuckCollector() {
  const columns = [200, 320, 440];
  const rows = [150, 250, 350];
  const route = [{ x: 96, y: 250 }, { x: 200, y: 250 }, { x: 200, y: 150 }, { x: 320, y: 150 }, { x: 320, y: 350 }, { x: 440, y: 350 }, { x: 440, y: 250 }, { x: 640, y: 250 }];
  const picked = new Set(["200-250", "200-150", "320-150", "320-350", "440-350", "440-250"]);
  return (
    <>
      <rect className="t-line" x="60" y="70" width="680" height="360" />
      {columns.map((x) => <line key={x} className="t-soft" x1={x} y1="70" x2={x} y2="430" />)}
      {rows.map((y) => <line key={y} className="t-soft" x1="60" y1={y} x2="740" y2={y} />)}
      <rect className="t-chosen" x="620" y="70" width="120" height="360" />
      <polyline className="t-act" points={points(route)} />
      {columns.flatMap((x) => rows.map((y) => (
        <circle key={`${x}-${y}`} className={picked.has(`${x}-${y}`) ? "t-node" : "t-hollow"} cx={x} cy={y} r="13" />
      )))}
      <g transform="translate(96 250)">
        <rect className="t-robot" x="-22" y="-18" width="44" height="36" />
        <line className="t-act" x1="22" y1="-14" x2="36" y2="-22" />
        <line className="t-act" x1="22" y1="14" x2="36" y2="22" />
      </g>
      <text x="96" y="300" textAnchor="middle">robot</text>
      <text x="320" y="458" textAnchor="middle">lignes et palets</text>
      <text x="680" y="458" textAnchor="middle">zone cible</text>
    </>
  );
}

const PLANS: Record<string, () => ReactNode> = {
  topseeker: TopSeeker,
  "swarm-wiki": AgentSwarm,
  "bible-ai": Scriptura,
  "zero-waste": UseFood,
  "strategy-ai": StrategyAi,
  "puck-collector": PuckCollector,
};

export function MissionPlan({ missionId }: { missionId: string }) {
  const Drawing = PLANS[missionId];
  if (!Drawing) return null;
  return (
    <svg className="trace" viewBox="0 0 800 500" aria-hidden="true" focusable="false">
      <Drawing />
    </svg>
  );
}
