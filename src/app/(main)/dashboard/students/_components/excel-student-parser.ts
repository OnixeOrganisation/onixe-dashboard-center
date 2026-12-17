import * as XLSX from "xlsx";

export interface ParsedStudentRow {
  matricule?: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  department: string;
  cohort: string;
  guardianName?: string;
  guardianEmail?: string;
  avatar?: string;
  isValid: boolean;
  validationError?: string;
}

function normalizeKey(key: string): string {
  return key
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "");
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function downloadStudentSampleTemplate(): void {
  const templateData = [
    {
      Matricule: "STU-2026-101",
      Nom: "Kouassi",
      Prenom: "Jean-Marc",
      Email: "jm.kouassi@student.onixe.edu",
      Telephone: "+33 6 11 22 33 44",
      Departement: "Computer Science",
      Promotion: "Software Engineering 2026-A",
      NomTuteur: "Paul Kouassi",
      EmailTuteur: "p.kouassi@family.com",
      Photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
    },
    {
      Matricule: "STU-2026-102",
      Nom: "Toure",
      Prenom: "Awa",
      Email: "awa.toure@student.onixe.edu",
      Telephone: "+33 6 55 66 77 88",
      Departement: "Security & Networks",
      Promotion: "Cybersecurity & Cloud Defense",
      NomTuteur: "Fatou Toure",
      EmailTuteur: "f.toure@family.com",
      Photo: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150",
    },
    {
      Matricule: "STU-2026-103",
      Nom: "Dupont",
      Prenom: "Claire",
      Email: "c.dupont@student.onixe.edu",
      Telephone: "+33 6 77 88 99 00",
      Departement: "Artificial Intelligence",
      Promotion: "Data Science & Applied AI",
      NomTuteur: "Michel Dupont",
      EmailTuteur: "m.dupont@family.com",
      Photo: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Etudiants");

  worksheet["!cols"] = [
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 30 },
    { wch: 20 },
    { wch: 24 },
    { wch: 32 },
    { wch: 22 },
    { wch: 28 },
  ];

  XLSX.writeFile(workbook, "Modele_Import_Etudiants_Onixe.xlsx");
}

export async function parseStudentExcelFile(
  file: File,
  defaultDepartment = "Computer Science",
): Promise<ParsedStudentRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new Error("Le classeur Excel ne contient aucune feuille de calcul.");
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: "" });

  if (rawData.length === 0) {
    throw new Error("La feuille de calcul sélectionnée est vide.");
  }

  return rawData.map((rawRow) => {
    const rowMapped: Record<string, string> = {};

    for (const [key, val] of Object.entries(rawRow)) {
      const normKey = normalizeKey(key);
      rowMapped[normKey] = String(val).trim();
    }

    const matricule = rowMapped.matricule || rowMapped.id || rowMapped.studentid || rowMapped.code || undefined;
    const firstName = rowMapped.prenom || rowMapped.firstname || "";
    const lastName = rowMapped.nom || rowMapped.lastname || "";

    let name = rowMapped.name || rowMapped.nomcomplet || rowMapped.fullname || "";
    if (!name && (firstName || lastName)) {
      name = `${firstName} ${lastName}`.trim();
    }

    const email = rowMapped.email || rowMapped.mail || rowMapped.courriel || rowMapped.adresseemail || "";
    const phone = rowMapped.telephone || rowMapped.phone || rowMapped.tel || rowMapped.contact || "+33 6 00 00 00 00";
    const department = rowMapped.departement || rowMapped.department || rowMapped.filiere || defaultDepartment;
    const cohort =
      rowMapped.promotion ||
      rowMapped.promotionetudiante ||
      rowMapped.cohorte ||
      rowMapped.cohort ||
      rowMapped.classe ||
      "Software Engineering 2026-A";
    const guardianName =
      rowMapped.nomtuteur || rowMapped.tuteur || rowMapped.guardianname || rowMapped.parent || undefined;
    const guardianEmail = rowMapped.emailtuteur || rowMapped.guardianemail || rowMapped.mailtuteur || undefined;
    const avatar =
      rowMapped.photo || rowMapped.avatar || rowMapped.image || rowMapped.photourl || rowMapped.urlphoto || undefined;

    let isValid = true;
    let validationError: string | undefined;

    if (!name) {
      isValid = false;
      validationError = "Nom manquant";
    } else if (!email) {
      isValid = false;
      validationError = "Email manquant";
    } else if (!isValidEmail(email)) {
      isValid = false;
      validationError = "Format email invalide";
    }

    return {
      matricule,
      name,
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      email,
      phone,
      department,
      cohort,
      guardianName,
      guardianEmail,
      avatar,
      isValid,
      validationError,
    };
  });
}
