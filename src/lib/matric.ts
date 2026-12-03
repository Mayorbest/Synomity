// UNILAG EEE matric numbers: YY + 040 (Engineering) + 3 (EEE) + NNN
// NNN 001-499 = UTME, 501-999 = Direct Entry (DE students join the previous year's set)
export const MATRIC_RE = /^(\d{2})0403(\d{3})$/;

export type MatricInfo = {
  matric: string;
  admissionYear: number;
  entry: 'UTME' | 'DE';
  set: number; // the class set the student belongs to
};

export function parseMatric(input: string): MatricInfo | null {
  const matric = input.trim();
  const m = MATRIC_RE.exec(matric);
  if (!m) return null;
  const yy = Number(m[1]);
  const pos = Number(m[2]);
  const thisYY = new Date().getFullYear() % 100;
  if (yy < 15 || yy > thisYY) return null;
  if (pos === 0 || pos === 500) return null;
  const entry = pos >= 501 ? 'DE' : 'UTME';
  const admissionYear = 2000 + yy;
  return { matric, admissionYear, entry, set: entry === 'DE' ? admissionYear - 1 : admissionYear };
}

export function matricFromStudentEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const m = /^(\d{9})@live\.unilag\.edu\.ng$/i.exec(email.trim());
  return m ? m[1] : null;
}

// Students who sign up manually get a private login email that never receives mail.
export const syntheticEmail = (matric: string) => `${matric}@students.synomity.app`;
