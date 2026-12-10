import type { Confidentiality, Mail, MailStatus, Priority, Role } from '../types';

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function daysBetween(isoA: string, isoB: string): number {
  return Math.floor((new Date(isoB).getTime() - new Date(isoA).getTime()) / 86_400_000);
}

export function isLate(mail: Mail, now: number): boolean {
  if (mail.status === 'traite' || mail.status === 'cloture') return false;
  return new Date(mail.dueDate).getTime() < now;
}

export function daysLeft(mail: Mail, now: number): number {
  return daysBetween(new Date(now).toISOString(), mail.dueDate);
}

export function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export const STATUS_LABELS: Record<MailStatus, string> = {
  enregistre: 'Enregistré',
  affecte: 'Affecté',
  consulte: 'Consulté',
  en_cours: 'En cours',
  traite: 'Traité',
  cloture: 'Clôturé',
  retourne: 'Retourné',
};

export const STATUS_ORDER: MailStatus[] = [
  'enregistre',
  'affecte',
  'consulte',
  'en_cours',
  'traite',
  'cloture',
];

export const CONFIDENTIALITY_LABELS: Record<Confidentiality, string> = {
  normal: 'Normal',
  restreint: 'Restreint',
  confidentiel: 'Confidentiel',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  basse: 'Basse',
  normale: 'Normale',
  haute: 'Haute',
  urgente: 'Urgente',
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrateur',
  secretariat: "Bureau d'ordre",
  agent: 'Agent de service',
};

export function nextRef(seq: number, type: 'arrivee' | 'depart', now: number): string {
  const prefix = type === 'arrivee' ? 'ARR' : 'DEP';
  const year = new Date(now).getFullYear();
  return `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
}

/** Numéro officiel du courrier, style N°0007/2026/ENT/COUR. */
export function nextPublicRef(seq: number, orgCode: string, now: number): string {
  const year = new Date(now).getFullYear();
  return `N°${String(seq).padStart(4, '0')}/${year}/${orgCode}/COUR`;
}

export function cx(...parts: Array<string | false | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
