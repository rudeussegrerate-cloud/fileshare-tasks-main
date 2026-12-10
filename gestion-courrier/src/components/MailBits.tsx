import type { Mail, MailStatus, Priority, MailType } from '../types';
import { PRIORITY_LABELS, STATUS_LABELS, isLate } from '../lib/utils';
import { Badge } from './ui';

const STATUS_TONES: Record<MailStatus, 'blue' | 'gray' | 'amber' | 'green' | 'purple'> = {
  enregistre: 'gray',
  affecte: 'blue',
  en_cours: 'amber',
  traite: 'green',
  cloture: 'purple',
};

const PRIORITY_TONES: Record<Priority, 'gray' | 'blue' | 'amber' | 'red'> = {
  basse: 'gray',
  normale: 'blue',
  haute: 'amber',
  urgente: 'red',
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
