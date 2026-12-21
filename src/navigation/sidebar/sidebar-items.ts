import {
  Award,
  BookOpen,
  Briefcase,
  Building,
  Building2,
  Calendar,
  CheckSquare,
  Clock,
  DollarSign,
  FileCheck,
  FileSignature,
  FolderOpen,
  Gauge,
  GraduationCap,
  HeartHandshake,
  Layers,
  Lock,
  type LucideIcon,
  Mail,
  MessageSquare,
  Receipt,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";

export type NavBadge = "new" | "soon";

export interface NavSubItem {
  id: string;
  title: string;
  url: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

interface NavItemBase {
  id: string;
  title: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

export interface NavMainLinkItem extends NavItemBase {
  url: string;
  subItems?: never;
}

export interface NavMainParentItem extends NavItemBase {
  subItems: NavSubItem[];
}

export type NavMainItem = NavMainLinkItem | NavMainParentItem;

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Institutional Intelligence",
    items: [
      {
        id: "academy",
        title: "Academy Overview",
        url: "/dashboard/academy",
        icon: GraduationCap,
      },
      {
        id: "analytics",
        title: "Pedagogical Analytics",
        url: "/dashboard/analytics",
        icon: Gauge,
      },
      {
        id: "ai-tools",
        title: "Pedagogical Assistance",
        url: "/dashboard/ai-tools",
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    id: 2,
    label: "Academic Structure",
    items: [
      {
        id: "filieres",
        title: "Tracks",
        url: "/dashboard/filieres",
        icon: Layers,
      },
      {
        id: "specialties",
        title: "Specialties",
        url: "/dashboard/specialties",
        icon: GraduationCap,
      },
      {
        id: "courses",
        title: "Modules",
        url: "/dashboard/courses",
        icon: BookOpen,
      },
      {
        id: "cohorts",
        title: "Promotions",
        url: "/dashboard/cohorts",
        icon: Building,
      },
      {
        id: "campuses",
        title: "Rooms & Spaces",
        url: "/dashboard/campuses",
        icon: Building2,
      },
    ],
  },
  {
    id: 3,
    label: "Pedagogy & Student Life",
    items: [
      {
        id: "students",
        title: "Students / Learners",
        url: "/dashboard/students",
        icon: GraduationCap,
      },
      {
        id: "instructors",
        title: "Instructors / Faculty",
        url: "/dashboard/instructors",
        icon: UserCheck,
      },
      {
        id: "gradebook",
        title: "Gradebook & Deliberations",
        url: "/dashboard/gradebook",
        icon: FileCheck,
      },
      {
        id: "attendance",
        title: "Attendance",
        url: "/dashboard/attendance",
        icon: Clock,
      },
      {
        id: "remediation",
        title: "Remediation & Retakes",
        url: "/dashboard/remediation",
        icon: RefreshCw,
      },
      {
        id: "internships",
        title: "Internships & Capstones",
        url: "/dashboard/internships",
        icon: Briefcase,
      },
      {
        id: "certifications",
        title: "Diplomas & Credentials",
        url: "/dashboard/certifications",
        icon: Award,
      },
      {
        id: "parents",
        title: "Parent & Mentor Portal",
        url: "/dashboard/parents",
        icon: HeartHandshake,
      },
    ],
  },
  {
    id: 4,
    label: "Finance & Operations",
    items: [
      {
        id: "finance",
        title: "Tuition & Invoicing",
        url: "/dashboard/finance",
        icon: DollarSign,
      },
      {
        id: "staff",
        title: "Center Staff & Admin",
        url: "/dashboard/staff",
        icon: ShieldCheck,
      },
      {
        id: "roles",
        title: "Roles & Permissions",
        url: "/dashboard/roles",
        icon: Lock,
      },
    ],
  },
  {
    id: 5,
    label: "Workspace & Tools",
    items: [
      {
        id: "calendar",
        title: "Campus Calendar",
        url: "/dashboard/calendar",
        icon: Calendar,
      },
      {
        id: "file-manager",
        title: "Document Vault",
        url: "/dashboard/file-manager",
        icon: FolderOpen,
      },
      {
        id: "coming-soon",
        title: "Coming Soon",
        url: "/dashboard/coming-soon",
        icon: Clock,
      },
    ],
  },
];
