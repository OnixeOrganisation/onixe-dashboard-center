export const academyFr = {
  title: "Gestion Académique",
  subtitle: "Bienvenue. Voici la vue opérationnelle et pédagogique de votre centre de formation.",
  actions: {
    courses: "Programmes & Cours",
    newSession: "Nouvelle session",
  },
  kpis: {
    loadError: "Impossible de charger les indicateurs du centre.",
    enrolled: "Apprenants inscrits",
    active: "Actifs",
    attendance: "Taux d'assiduité moyen",
    retention: "rétention",
    curriculum: "Programmes & Examens",
    departments: "Départements & Filières",
  },
  classSchedule: {
    title: "Planning des séances",
    description: "Séances récentes et à venir de votre centre",
    empty: "Aucune séance planifiée pour le moment.",
    live: "En cours",
    upcoming: "À venir",
    completed: "Terminée",
  },
  assignmentStatus: {
    title: "Suivi des évaluations",
    description: "État d'avancement des travaux et remises par cohorte",
  },
  performance: {
    title: "Indicateurs de réussite",
    description: "Synthèse de la progression académique et de la rétention",
  },
  upcomingEvents: {
    title: "Échéances à venir",
    description: "Examens, délibérations et rendez-vous académiques",
    empty: "Aucune échéance à venir.",
  },
  analytics: {
    title: "Analyses & Décrochage",
    subtitle: "Suivez l'assiduité, l'engagement et la progression pédagogique en un seul coup d'œil.",
    tabs: {
      overview: "Vue d'ensemble",
      audience: "Apprenants",
      acquisition: "Inscriptions",
      engagement: "Engagement",
      conversions: "Réussite",
    },
    comingSoonAudience: "Vue des apprenants bientôt disponible.",
    comingSoonAcquisition: "Vue des inscriptions bientôt disponible.",
    comingSoonEngagement: "Vue d'engagement bientôt disponible.",
    comingSoonConversions: "Vue des taux de réussite bientôt disponible.",
  },
};

export type AcademyMessages = typeof academyFr;
