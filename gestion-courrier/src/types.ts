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
export type MailStatus = 'enregistre' | 'affecte' | 'en_cours' | 'traite' | 'cloture';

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
  type: MailType;
  subject: string;
  sender: string;
  recipient: string;
  directionId: string;
  serviceId: string;
  priority: Priority;
  nature: string;
  status: MailStatus;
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
}
