/* Textes du portfolio — source unique. La page / est l'unique route. */

export interface RoadmapTexts {
  subtitle: string;
  now: {
    title: string;
    description: string;
    manifesto: string;
  };
  mid: {
    title: string;
    description: string;
    manifesto: string;
  };
  long: {
    title: string;
    description: string;
    manifesto: string;
  };
}

export interface PortfolioCopy {
  /* Hero */
  heroTitle: string;
  heroSubtitle: (cdiDuration: string) => string;
  heroTagline: string;
  heroStack: string;

  /* Identity */
  identityLocation: string;
  identityBio: string;
  identityStatut: string;
  identityStatement: string;

  /* Experience */
  experienceSubtitle: string;

  /* Tech Arsenal */
  techArsenalSubtitle: string;

  /* Human Protocols */
  humanProtocolsSubtitle: string;

  /* Missions */
  missionsSubtitle: string;

  /* Language Modules */
  languageModulesSubtitle: string;

  /* Interest Feed */
  interestFeedSubtitle: string;

  /* Roadmap */
  roadmapSubtitle: string;

  /* Per-checkpoint roadmap data */
  roadmap: RoadmapTexts;
}

export const COPY: PortfolioCopy = {
  heroTitle: "Software Engineer, Java & Full-Stack",
  heroSubtitle: (cdiDuration) =>
    `3 ans d’expérience (dont ${cdiDuration} en CDI) sur des applications métier, des interfaces web et des produits mis en production.`,
  heroTagline:
    "Du desktop Java/Swing au SaaS full-stack\u00a0: je construis des applications qui résistent au réel.",
  heroStack: "Java/Swing · Angular · React/Next.js · Python/FastAPI · SQL",

  identityLocation: "Île-de-France",
  identityBio:
    "Développeur spécialisé en architectures full-stack, avec un goût marqué pour l’optimisation et les jeux de données complexes.",
  identityStatut: "En CDI chez Talan",
  identityStatement: "De la conception au support, je reste jusqu’au bout.",

  experienceSubtitle: "Cinq missions, du fret ferroviaire aux chauffeurs VTC.",

  techArsenalSubtitle: "Stack, outils et compétences techniques",

  humanProtocolsSubtitle: "Soft skills et méthodologies de travail",

  missionsSubtitle: "TopSeeker, puis cinq autres projets.",

  languageModulesSubtitle: "Langues mobilisées dans des contextes professionnels et internationaux.",

  interestFeedSubtitle: "Ce qui nourrit mon regard, mes réflexes et ma façon de construire.",

  roadmapSubtitle: "Objectifs professionnels et aspirations futures.",

  roadmap: {
    subtitle: "Objectifs professionnels et aspirations futures.",
    now: {
      title: "Consultant chez Talan. Side projects en orbite.",
      description: "CDI chez Talan + développement de projets personnels",
      manifesto:
        "En ce moment, je consolide mon expertise full-stack au sein de Talan tout en développant des side projects ambitieux. Mon objectif est d’approfondir mes compétences en architectures distribuées et en IA appliquée au produit.",
    },
    mid: {
      title: "Faire émerger mes projets personnels en produits viables.",
      description: "Passage à l’échelle des projets personnels",
      manifesto:
        "À moyen terme, l’ambition est de transformer les side projects en produits viables. Cela implique de monter en compétence sur le growth, le marketing produit, et peut-être de constituer une petite équipe autour d’une vision commune.",
    },
    long: {
      title: "Nouveau chapitre\u00a0: relever des défis à l’échelle d’un grand groupe.",
      description: "Évolution vers des responsabilités élargies",
      manifesto:
        "Sur le long terme, je vise des responsabilités techniques élargies au sein d’un grand groupe, en capitalisant sur mon expérience multi-sectorielle pour concevoir et piloter des systèmes à fort impact.",
    },
  },
};
