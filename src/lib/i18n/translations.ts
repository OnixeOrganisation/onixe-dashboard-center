import { academyEn } from "./locales/en/academy";
import { commonEn } from "./locales/en/common";
import { financeEn } from "./locales/en/finance";
import { modulesEn } from "./locales/en/modules";
import { onboardingEn } from "./locales/en/onboarding";
import { pedagogyEn } from "./locales/en/pedagogy";
import { shellEn } from "./locales/en/shell";
import { structureEn } from "./locales/en/structure";
import { workspaceEn } from "./locales/en/workspace";
import { academyFr } from "./locales/fr/academy";
import { commonFr } from "./locales/fr/common";
import { financeFr } from "./locales/fr/finance";
import { modulesFr } from "./locales/fr/modules";
import { onboardingFr } from "./locales/fr/onboarding";
import { pedagogyFr } from "./locales/fr/pedagogy";
import { shellFr } from "./locales/fr/shell";
import { structureFr } from "./locales/fr/structure";
import { workspaceFr } from "./locales/fr/workspace";

export type AppLanguage = "fr" | "en";

export const NAV_TRANSLATIONS: Record<string, { fr: string; en: string }> = {
  // Sidebar Groups
  "Institutional Intelligence": {
    fr: "Intelligence Institutionnelle",
    en: "Institutional Intelligence",
  },
  "Academic Structure": {
    fr: "Structure Académique",
    en: "Academic Structure",
  },
  "Pedagogy & Student Life": {
    fr: "Pédagogie & Vie Étudiante",
    en: "Pedagogy & Student Life",
  },
  "Finance & Operations": {
    fr: "Finances & Opérations",
    en: "Finance & Operations",
  },
  "Workspace & Tools": {
    fr: "Espace de Travail & Outils",
    en: "Workspace & Tools",
  },

  // Sidebar Items
  "Academy Overview": {
    fr: "Vue d'ensemble Académique",
    en: "Academy Overview",
  },
  "Pedagogical Analytics": {
    fr: "Analyses & Décrochage",
    en: "Pedagogical Analytics",
  },
  "Pedagogical Assistance": {
    fr: "Assistance Pédagogique",
    en: "Pedagogical Assistance",
  },
  Tracks: {
    fr: "Filières",
    en: "Tracks",
  },
  Specialties: {
    fr: "Spécialités",
    en: "Specialties",
  },
  Modules: {
    fr: "Modules",
    en: "Modules",
  },
  Promotions: {
    fr: "Promotions",
    en: "Promotions",
  },
  "Departments & Tracks": {
    fr: "Départements & Filières",
    en: "Departments & Tracks",
  },
  "Rooms & Spaces": {
    fr: "Salles & Espaces",
    en: "Rooms & Spaces",
  },
  "Campuses & Classrooms": {
    fr: "Salles & Espaces",
    en: "Rooms & Spaces",
  },
  "Courses & Syllabus": {
    fr: "Cours & Programmes",
    en: "Courses & Syllabus",
  },
  "Cohorts & Classes": {
    fr: "Promotions & Cohortes",
    en: "Cohorts & Classes",
  },
  "Students / Learners": {
    fr: "Étudiants & Apprenants",
    en: "Students / Learners",
  },
  "Instructors / Faculty": {
    fr: "Formateurs & Enseignants",
    en: "Instructors / Faculty",
  },
  "Gradebook & Deliberations": {
    fr: "Carnet de Notes & Examens",
    en: "Gradebook & Deliberations",
  },
  Attendance: {
    fr: "Émargement",
    en: "Attendance",
  },
  "Remediation & Retakes": {
    fr: "Rattrapages & Soutien",
    en: "Remediation & Retakes",
  },
  "Internships & Capstones": {
    fr: "Stages et Alternance",
    en: "Internships & Work-Study",
  },
  "Diplomas & Credentials": {
    fr: "Diplômes & Certificats",
    en: "Diplomas & Credentials",
  },
  "Parent & Mentor Portal": {
    fr: "Portail Parents & Tuteurs",
    en: "Parent & Mentor Portal",
  },
  "Tuition & Invoicing": {
    fr: "Facturation & Scolarité",
    en: "Tuition & Invoicing",
  },
  "Invoice Designer": {
    fr: "Concepteur de Factures",
    en: "Invoice Designer",
  },
  "Scholarships & Grants": {
    fr: "Bourses & Aides",
    en: "Scholarships & Grants",
  },
  "Center Staff & Admin": {
    fr: "Personnel du Centre",
    en: "Center Staff & Admin",
  },
  "Roles & Permissions": {
    fr: "Rôles & Permissions",
    en: "Roles & Permissions",
  },
  "Document Studio": {
    fr: "Studio Documents",
    en: "Document Studio",
  },
  "Campus Calendar": {
    fr: "Planning & Calendrier",
    en: "Campus Calendar",
  },
  "Messages & Chat": {
    fr: "Messagerie & Chat",
    en: "Messages & Chat",
  },
  "Institutional Mail": {
    fr: "Courrier Institutionnel",
    en: "Institutional Mail",
  },
  "Tasks & Workflows": {
    fr: "Tâches & Workflows",
    en: "Tasks & Workflows",
  },
  "Document Vault": {
    fr: "Gestionnaire de Fichiers",
    en: "Document Vault",
  },
  "Coming Soon": {
    fr: "Bientôt disponible",
    en: "Coming Soon",
  },
};

export function translateNavLabel(label: string, locale: AppLanguage): string {
  const match = NAV_TRANSLATIONS[label];
  if (match) {
    return match[locale];
  }
  return label;
}

export const translations = {
  fr: {
    common: commonFr,
    shell: shellFr,
    academy: academyFr,
    onboarding: onboardingFr,
    ...structureFr,
    ...pedagogyFr,
    ...financeFr,
    ...modulesFr,
    workspace: workspaceFr,
  },
  en: {
    common: commonEn,
    shell: shellEn,
    academy: academyEn,
    onboarding: onboardingEn,
    ...structureEn,
    ...pedagogyEn,
    ...financeEn,
    ...modulesEn,
    workspace: workspaceEn,
  },
} as const;
