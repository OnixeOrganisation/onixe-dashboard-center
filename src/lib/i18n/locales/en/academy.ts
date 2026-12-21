import type { AcademyMessages } from "../fr/academy";

export const academyEn: AcademyMessages = {
  title: "Academy Management",
  subtitle: "Welcome back. Here is the operational and pedagogical overview of your training center today.",
  actions: {
    courses: "Curriculum & Programs",
    newSession: "New Training Session",
  },
  kpis: {
    loadError: "Unable to load center overview metrics.",
    enrolled: "Enrolled Learners",
    active: "Active",
    attendance: "Avg. Attendance Rate",
    retention: "retention",
    curriculum: "Curriculum & Exams",
    departments: "Departments & Tracks",
  },
  classSchedule: {
    title: "Class Schedule",
    description: "Recent and upcoming sessions across your center",
    empty: "No scheduled sessions yet.",
    live: "Live",
    upcoming: "Upcoming",
    completed: "Completed",
  },
  assignmentStatus: {
    title: "Assessment Progress",
    description: "Submission and grading progress across cohorts",
  },
  performance: {
    title: "Performance Highlights",
    description: "Academic progression and retention overview",
  },
  upcomingEvents: {
    title: "Upcoming Events",
    description: "Exams, deliberations and academic milestones",
    empty: "No upcoming events.",
  },
  analytics: {
    title: "Pedagogical Analytics",
    subtitle: "Monitor attendance, engagement and academic progression in one view.",
    tabs: {
      overview: "Overview",
      audience: "Learners",
      acquisition: "Enrollments",
      engagement: "Engagement",
      conversions: "Outcomes",
    },
    comingSoonAudience: "Learners view coming soon.",
    comingSoonAcquisition: "Enrollments view coming soon.",
    comingSoonEngagement: "Engagement view coming soon.",
    comingSoonConversions: "Outcomes view coming soon.",
  },
};
