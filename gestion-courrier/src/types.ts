export type Role = 'admin' | 'secretariat' | 'agent';

export interface User {
  id: string;
  name: string;
  role: Role;
  directionId?: string;
  serviceId?: string;
}

export interface Direction {
  id: string;
  name: string;
  code: string;
}

export interface Service {
  id: string;
  name: string;
  directionId: string;
}

export type MailType = 'arrivee' | 'depart';
export type Priority = 'basse' | 'normale' | 'haute' | 'urgente';
export type MailStatus =
  | 'enregistre'
  | 'affecte'
  | 'consulte'
  | 'en_cours'
  | 'traite'
  | 'cloture'
  | 'retourne';

export type Confidentiality = 'normal' | 'restreint' | 'confidentiel';

/** Tâches prédéfinies demandées au destinataire (cases à cocher multiples). */
export const TASK_LABELS = [
  'Pour visa',
  'Pour avis',
  'Pour traitement',
  'Pour information',
  'Pour suite à donner',
  'Pour classement',
] as const;

/** Étape d'un circuit de validation séquentiel (ordre strict). */
export interface CircuitStep {
  id: string;
  order: number;
  serviceId: string;
  taskLabel: string;
  status: 'waiting' | 'active' | 'done' | 'rejected';
  actor?: string;
  actedAt?: string;
  note?: string;
}

/** Copie « pour information » envoyée à un autre service (ampliation). */
export interface MailCopy {
  serviceId: string;
  consultedAt?: string;
}

export interface OnBehalfOf {
  kind: 'internal' | 'external';
  name: string;
  fonction?: string;
}

export interface Attachment {
  id: string;
  name: string;
  size: number;
  addedBy: string;
  addedAt: string;
}

export interface Mail {
  id: string;
  reference: string;
  /** Numéro officiel du courrier (ex : N°0007/2026/ENT/COUR). */
  publicRef: string;
  type: MailType;
  subject: string;
  sender: string;
  recipient: string;
  directionId: string;
  serviceId: string;
  priority: Priority;
  nature: string;
  status: MailStatus;
  confidentiality: Confidentiality;
  /** Tâches prédéfinies demandées au destinataire. */
  tasks: string[];
  /** « De la part de » : interne (agent) ou externe (justificatif). */
  onBehalfOf?: OnBehalfOf;
  /** Une réponse est attendue du destinataire. */
  requiresResponse: boolean;
  /** Circuit de validation séquentiel (optionnel). */
  circuit: CircuitStep[];
  /** Copies pour information (ampliations). */
  copies: MailCopy[];
  /** Courrier parent si celui-ci est une réponse. */
  parentId?: string;
  createdAt: string;
  dueDate: string;
  closedAt?: string;
  summary?: string;
  attachments: Attachment[];
  relances: number;
}

export type EventType =
  | 'creation'
  | 'affectation'
  | 'statut'
  | 'relance'
  | 'commentaire'
  | 'piece_jointe'
  | 'consultation'
  | 'circuit'
  | 'retour'
  | 'cloture';

export interface TimelineEvent {
  id: string;
  mailId: string;
  ts: string;
  type: EventType;
  actor: string;
  label: string;
}

export interface Notif {
  id: string;
  ts: string;
  mailId?: string;
  message: string;
  read: boolean;
}

export interface AppState {
  users: User[];
  currentUserId: string;
  directions: Direction[];
  services: Service[];
  mails: Mail[];
  events: TimelineEvent[];
  notifs: Notif[];
  seq: number;
}

export type Page = 'dashboard' | 'mails' | 'new' | 'admin';

export interface Nav {
  page: Page;
  mailId?: string;
  mailFilter?: MailStatus | 'retard' | 'all';
  /** Ouvrir le formulaire en mode réponse à un courrier existant. */
  replyTo?: string;
}
