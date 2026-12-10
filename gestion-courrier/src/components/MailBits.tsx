import type { Confidentiality, Mail, MailStatus, Priority, MailType } from '../types';
import { CONFIDENTIALITY_LABELS, PRIORITY_LABELS, STATUS_LABELS, isLate } from '../lib/utils';
import { Badge } from './ui';

const STATUS_TONES: Record<MailStatus, 'blue' | 'gray' | 'amber' | 'green' | 'purple' | 'red'> = {
  enregistre: 'gray',
  affecte: 'blue',
  consulte: 'purple',
  en_cours: 'amber',
  traite: 'green',
  cloture: 'green',
  retourne: 'red',
};

const PRIORITY_TONES: Record<Priority, 'gray' | 'blue' | 'amber' | 'red'> = {
  basse: 'gray',
  normale: 'blue',
  haute: 'amber',
  urgente: 'red',
};

const CONF_TONES: Record<Confidentiality, 'gray' | 'amber' | 'red'> = {
  normal: 'gray',
  restreint: 'amber',
  confidentiel: 'red',
};

export function StatusBadge({ status }: { status: MailStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge tone={PRIORITY_TONES[priority]}>{PRIORITY_LABELS[priority]}</Badge>;
}

export function TypeBadge({ type }: { type: MailType }) {
  return (
    <Badge tone={type === 'arrivee' ? 'blue' : 'purple'}>
      {type === 'arrivee' ? '↓ Arrivée' : '↑ Départ'}
    </Badge>
  );
}

export function LateBadge({ mail, now }: { mail: Mail; now: number }) {
  if (!isLate(mail, now)) return null;
  return <Badge tone="red">⚠ En retard</Badge>;
}

export function ConfidentialityBadge({ confidentiality }: { confidentiality: Confidentiality }) {
  if (confidentiality === 'normal') return null;
  return <Badge tone={CONF_TONES[confidentiality]}>🔒 {CONFIDENTIALITY_LABELS[confidentiality]}</Badge>;
}

export function ResponseBadge({ required }: { required: boolean }) {
  if (!required) return null;
  return <Badge tone="amber">↩ Réponse attendue</Badge>;
}
