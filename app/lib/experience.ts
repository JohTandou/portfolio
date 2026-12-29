import { ExperienceEntry } from "../types";

/** Premier mois en CDI : la première mission chez Talan. */
export const CDI_START_DATE = "04/2024";

export const EXPERIENCE_DATA: ExperienceEntry[] = [
  {
    id: "talan-sncf",
    company: "TALAN",
    role: "Java/Swing Software Engineer",
    client: "SNCF",
    location: "Paris",
    startDate: "06/2024",
    endDate: null,
    status: "active",
    mission:
      "Conception et déploiement d'une application desktop de gestion RH/matériel pour le fret ferroviaire SNCF.",
    impact: [
      "Application utilisée par 200+ utilisateurs",
      "10+ écrans implémentés en Java/Swing",
      "Validateurs et modèles fiabilisés",
      "Export Excel optimisé pour le service RH",
      "Scripts SQL et tests JUnit",
      "Recette, mise en production et support utilisateur",
    ],
    highlight: { value: "200+", label: "utilisateurs" },
    stack: ["Java", "Swing", "Oracle SQL", "JUnit", "Maven", "GitLab", "Eclipse"],
  },
  {
    id: "talan-rd",
    company: "TALAN",
    role: "Angular Software Engineer",
    client: "R&D",
    location: "Paris",
    startDate: CDI_START_DATE,
    endDate: "06/2024",
    status: "completed",
    mission:
      "Conception et développement d'une application web de correction de jeux de données.",
    impact: [
      "Page de vue d'ensemble avec 7 filtres avancés pour faciliter l'analyse des datasets",
      "Intégration d'API REST",
      "Optimisation du rendu des fichiers Excel/CSV de 1M+ lignes, réduisant drastiquement le temps de chargement",
    ],
    highlight: { value: "1M+", label: "lignes par fichier" },
    stack: ["Angular", "TypeScript", "REST API", "GitLab"],
  },
  {
    id: "hardis-react",
    company: "HARDIS GROUP",
    role: "Full-Stack Engineer (Internship)",
    client: "Application de suivi managérial",
    location: "Paris",
    startDate: "04/2023",
    endDate: "09/2023",
    status: "internship",
    mission:
      "Développement d'une application web de suivi managérial avec React et Python.",
    impact: [
      "7 pages interactives et modales de détail",
      "Notifications push en temps réel",
      "Authentification Firebase Auth",
      "API REST en Python/FastAPI + tests Pytest",
      "Déploiement et support direct de 20 utilisateurs finaux",
    ],
    highlight: { value: "20", label: "utilisateurs accompagnés" },
    stack: ["React", "JavaScript", "Python", "FastAPI", "Firebase", "Pytest", "GitLab", "Postman"],
  },
  {
    id: "hardis-java",
    company: "HARDIS GROUP",
    role: "Java Developer (Internship)",
    client: "Application de planification de travaux",
    location: "Paris",
    startDate: "12/2021",
    endDate: "04/2022",
    status: "internship",
    mission:
      "Développement d'une application mobile de planification de travaux d'isolation et de chauffage.",
    impact: [
      "Filtrage intelligent des interventions : temps réduit de 50%",
      "Tests de charge et robustesse en conditions dégradées",
      "64 tests JUnit corrigés, couverture +7%",
    ],
    highlight: { value: "64", label: "tests JUnit corrigés" },
    stack: ["Java", "JUnit", "Android", "GitLab", "Postman"],
  },
  {
    id: "digit-xamarin",
    company: "DIGIT-R",
    role: "Xamarin Developer (Internship)",
    client: "Application chauffeurs VTC",
    location: "Paris",
    startDate: "06/2021",
    endDate: "08/2021",
    status: "internship",
    mission:
      "Refonte d'une application mobile destinée aux chauffeurs de VTC.",
    impact: [
      "6 écrans modernisés en Xamarin.Forms avec MVVM",
      "Notifications push pour alertes de course",
      "Géolocalisation temps réel avec cartes interactives",
      "Participation aux daily scrums en équipe agile",
    ],
    highlight: { value: "6", label: "écrans modernisés" },
    stack: ["Xamarin", "C#", "XAML", "MVVM", "Firebase Cloud Messaging", "JavaScript"],
  },
];

const COMPANY_NAMES: Record<string, string> = { TALAN: "Talan", "HARDIS GROUP": "Hardis Group", "DIGIT-R": "Digit-R" };

/** Nom d'entreprise écrit comme on le lit, sans capitales. */
export const companyName = (company: string) => COMPANY_NAMES[company] ?? company;
