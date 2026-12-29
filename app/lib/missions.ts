import { MissionEntry } from "../types";

export const MISSIONS_DATA: MissionEntry[] = [
  {
    id: "topseeker",
    missionId: "#001",
    codename: "TOPSEEKER",
    name: "TopSeeker",
    kind: "Coaching carrière, en ligne sur topseeker.fr",
    classification: "SAAS · COACHING CARRIÈRE IA",
    status: "shipped",
    timeline: "02/2026 → EN COURS",
    briefing:
      "SaaS de coaching carrière assisté par IA, utilisé par plus de 100 utilisateurs.",
    pitch:
      "De l’analyse du CV au coaching vocal, l’IA prépare toute la candidature. Plus de 100 personnes s’en servent.",
    objectives: [
      "Analyse ATS, CV & lettres DOCX, préparation entretiens, coaching vocal, emails IA",
      "Kanban, Google OAuth, Stripe, Supabase/2FA, rate limiting, monitoring, intégration Gemini",
    ],
    chapters: ["Pour préparer sa candidature", "Pour faire vivre le produit"],
    highlight: { value: "100+", label: "utilisateurs" },
    arsenal: ["Next.js", "FastAPI", "Supabase", "Cloudflare R2", "Render", "Vercel"],
    access: [
      { label: "SAAS_URL", url: "https://topseeker.fr", type: "demo" },
    ],
  },
  {
    id: "swarm-wiki",
    missionId: "#002",
    codename: "AGENT_SWARM",
    name: "Agent Swarm",
    kind: "Pipeline agentique, projet personnel",
    classification: "PERSONAL · AGENTIC PIPELINE",
    status: "shipped",
    timeline: "05/2026 → EN COURS",
    briefing:
      "Pipeline agentique OpenCode orchestrant la recherche, la planification, l'implémentation, les tests et la revue, avec validation humaine aux étapes critiques.",
    pitch:
      "9 agents cherchent, planifient, codent, testent et relisent. Un humain valide les étapes critiques.",
    objectives: [
      "Classification en 5 routes + orchestration de 9 agents spécialisés + 2 agents utilitaires",
      "Pipeline : search, plan, front, back, tests, review, documentation, PR automatisées",
      "Documentation live sur swarm-wiki.vercel.app",
    ],
    highlight: { value: "9", label: "agents spécialisés" },
    arsenal: ["Angular", "OpenCode", "DeepSeek V4 Pro", "Vercel"],
    access: [
      { label: "GitHub", url: "https://github.com/JohTandou/agent-swarm", type: "github" },
      { label: "Documentation", url: "https://swarm-wiki.vercel.app", type: "demo" },
    ],
  },
  {
    id: "bible-ai",
    missionId: "#003",
    codename: "SCRIPTURA",
    name: "Scriptura",
    kind: "Étude de la Bible, en ligne sur scripturabible.fr",
    classification: "PERSONAL · APP D'ÉTUDE IA",
    status: "shipped",
    timeline: "03/2026 → EN COURS",
    briefing:
      "Application d’étude et de méditation de la Bible, assistée par IA. 30 jours offerts pour l’essayer, sans carte bancaire.",
    pitch:
      "Recherche par le sens, plans de lecture sur mesure, réponses dont on peut vérifier les sources.",
    objectives: [
      "Moteur de recherche sémantique",
      "Génération de plans de lecture personnalisés",
      "Chatbot théologique avec sources vérifiables",
      "Synchronisation cross-device",
    ],
    highlight: { value: "30", label: "jours offerts pour l’essayer" },
    arsenal: ["Flutter", "Supabase", "FastAPI", "Render", "Vercel"],
    access: [
      { label: "SAAS_URL", url: "https://scripturabible.fr", type: "demo" },
    ],
  },
  {
    id: "zero-waste",
    missionId: "#004",
    codename: "USEFOOD",
    name: "UseFood",
    kind: "Application mobile anti-gaspillage, EFREI",
    classification: "ACADEMIC · EFREI",
    status: "archived",
    timeline: "01/2022 → 03/2023",
    briefing:
      "Plateforme mobile anti-gaspillage alimentaire.",
    pitch:
      "Un scan du code-barres, un rappel avant la péremption, une recette avec ce qu’il reste.",
    objectives: [
      "Scan de code-barres pour identification rapide des produits",
      "Rappels automatiques avant péremption",
      "Suggestions de recettes basées sur les produits disponibles",
      "Stockage et synchronisation via Cloud Firestore",
    ],
    arsenal: ["Flutter", "Firebase", "Android", "iOS"],
    access: [],
  },
  {
    id: "strategy-ai",
    missionId: "#005",
    codename: "STRATEGY_AI",
    name: "Strategy AI",
    kind: "IA de jeu de stratégie, Université Paris",
    classification: "ACADEMIC · UNIVERSITÉ PARIS",
    status: "archived",
    timeline: "01/2021 → 04/2021",
    briefing:
      "IA de jeu de stratégie.",
    pitch:
      "Un module par type d’unité, et des décisions adaptées à l’état du jeu.",
    objectives: [
      "Prise de décision adaptée à l'état du jeu",
      "Architecture modulaire pour différents types d'unités",
      "Simulation et test en conditions réelles",
    ],
    arsenal: ["C#", "Unity"],
    access: [],
  },
  {
    id: "puck-collector",
    missionId: "#006",
    codename: "PUCK_COLLECTOR",
    name: "Puck Collector",
    kind: "Robot ramasseur de palets, Université Paris",
    classification: "ACADEMIC · UNIVERSITÉ PARIS",
    status: "archived",
    timeline: "01/2020 → 04/2020",
    briefing:
      "Robot ramasseur de palets.",
    pitch:
      "Le robot suit des lignes de couleur, détecte les palets et les dépose en zone cible.",
    objectives: [
      "Détection et suivi de lignes colorées au sol",
      "Détection des palets par capteurs",
      "Ramassage et dépôt automatique en zone cible",
    ],
    arsenal: ["Java", "Eclipse", "SVN"],
    access: [],
  },
];
