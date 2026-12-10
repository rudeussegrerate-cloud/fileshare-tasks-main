import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import type {
  AppState,
  Attachment,
  CircuitStep,
  Mail,
  MailStatus,
  Notif,
  OnBehalfOf,
  TimelineEvent,
} from '../types';
import { buildSeed } from './seed';
import { nextPublicRef, nextRef, uid } from '../lib/utils';

const STORAGE_KEY = 'courritrack-state-v1';

export interface NewMailInput {
  type: Mail['type'];
  subject: string;
  sender: string;
  recipient: string;
  directionId: string;
  serviceId: string;
  priority: Mail['priority'];
  nature: string;
  dueDate: string;
  summary?: string;
  attachments: Array<{ name: string; size: number }>;
  confidentiality: Mail['confidentiality'];
  tasks: string[];
  onBehalfOf?: OnBehalfOf;
  requiresResponse: boolean;
  /** Étapes du circuit de validation, dans l'ordre. */
  circuit: Array<{ serviceId: string; taskLabel: string }>;
  /** Services destinataires d'une copie pour information. */
  copyServiceIds: string[];
  /** Courrier auquel celui-ci répond. */
  parentId?: string;
}

type Action =
  | { kind: 'set-user'; userId: string }
  | { kind: 'add-direction'; name: string; code: string }
  | { kind: 'add-service'; name: string; directionId: string }
  | { kind: 'add-mail'; input: NewMailInput }
  | { kind: 'assign'; mailId: string; directionId: string; serviceId: string }
  | { kind: 'set-status'; mailId: string; status: MailStatus }
  | { kind: 'consult'; mailId: string }
  | { kind: 'return-mail'; mailId: string }
  | { kind: 'step-act'; mailId: string; stepId: string; action: 'done' | 'rejected'; note?: string }
  | { kind: 'copy-consult'; mailId: string; serviceId: string }
  | { kind: 'relance'; mailId: string }
  | { kind: 'add-attachment'; mailId: string; name: string; size: number }
  | { kind: 'add-comment'; mailId: string; text: string }
  | { kind: 'read-notifs' }
  | { kind: 'reset' };

interface Ctx {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

const StoreContext = createContext<Ctx | null>(null);

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.mails) && Array.isArray(parsed.users)) return parsed;
    }
  } catch {
    /* données corrompues : on repart du jeu de démonstration */
  }
  return buildSeed();
}

function actorName(state: AppState): string {
  return state.users.find((u) => u.id === state.currentUserId)?.name ?? 'Système';
}

function event(state: AppState, mailId: string, type: TimelineEvent['type'], label: string): TimelineEvent {
  return { id: uid(), mailId, ts: new Date().toISOString(), type, actor: actorName(state), label };
}

function notify(mailId: string | undefined, message: string): Notif {
  return { id: uid(), ts: new Date().toISOString(), mailId, message, read: false };
}

function statusLabel(s: MailStatus): string {
  const labels: Record<MailStatus, string> = {
    enregistre: 'Enregistré',
    affecte: 'Affecté',
    consulte: 'Consulté',
    en_cours: 'En cours',
    traite: 'Traité',
    cloture: 'Clôturé',
    retourne: 'Retourné',
  };
  return labels[s];
}

function applyStatus(mails: Mail[], mailId: string, status: MailStatus): Mail[] {
  return mails.map((m) =>
    m.id === mailId
      ? {
          ...m,
          status,
          closedAt: status === 'cloture' ? new Date().toISOString() : m.closedAt,
        }
      : m,
  );
}

function buildCircuit(input: NewMailInput): CircuitStep[] {
  return input.circuit.map((s, i) => ({
    id: uid(),
    order: i,
    serviceId: s.serviceId,
    taskLabel: s.taskLabel,
    status: i === 0 ? ('active' as const) : ('waiting' as const),
  }));
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.kind) {
    case 'set-user':
      return { ...state, currentUserId: action.userId };

    case 'add-direction':
      return {
        ...state,
        directions: [
          ...state.directions,
          { id: uid(), name: action.name, code: action.code.toUpperCase() },
        ],
      };

    case 'add-service':
      return {
        ...state,
        services: [
          ...state.services,
          { id: uid(), name: action.name, directionId: action.directionId },
        ],
      };

    case 'add-mail': {
      const now = Date.now();
      const input = action.input;
      const orgCode =
        state.directions.find(
          (d) => d.id === (input.type === 'arrivee' ? input.directionId : undefined),
        )?.code ?? 'ENT';
      const mail: Mail = {
        id: uid(),
        reference: nextRef(state.seq, input.type, now),
        publicRef: nextPublicRef(state.seq, orgCode, now),
        type: input.type,
        subject: input.subject,
        sender: input.sender,
        recipient: input.recipient,
        directionId: input.directionId,
        serviceId: input.serviceId,
        priority: input.priority,
        nature: input.nature,
        status: 'enregistre',
        confidentiality: input.confidentiality,
        tasks: input.tasks,
        onBehalfOf: input.onBehalfOf,
        requiresResponse: input.requiresResponse,
        circuit: buildCircuit(input),
        copies: input.copyServiceIds.map((serviceId) => ({ serviceId })),
        parentId: input.parentId,
        createdAt: new Date(now).toISOString(),
        dueDate: input.dueDate,
        summary: input.summary,
        attachments: input.attachments.map(
          (a): Attachment => ({
            id: uid(),
            name: a.name,
            size: a.size,
            addedBy: actorName(state),
            addedAt: new Date(now).toISOString(),
          }),
        ),
        relances: 0,
      };
      const ev = event(state, mail.id, 'creation', 'Courrier enregistré au bureau d\'ordre');
      return { ...state, mails: [mail, ...state.mails], events: [...state.events, ev], seq: state.seq + 1 };
    }

    case 'assign': {
      const dir = state.directions.find((d) => d.id === action.directionId)?.name ?? '';
      const srv = state.services.find((s) => s.id === action.serviceId)?.name ?? '';
      const ev = event(state, action.mailId, 'affectation', `Affecté à ${dir} / ${srv}`);
      const mails = state.mails.map((m) =>
        m.id === action.mailId && (m.status === 'enregistre' || m.status === 'retourne')
          ? { ...m, status: 'affecte' as const }
          : m,
      );
      const notif = notify(action.mailId, `Courrier affecté à ${dir} / ${srv}`);
      return { ...state, mails, events: [...state.events, ev], notifs: [notif, ...state.notifs] };
    }

    case 'set-status': {
      const mail = state.mails.find((m) => m.id === action.mailId);
      if (!mail || mail.status === action.status) return state;
      const type = action.status === 'cloture' ? 'cloture' : 'statut';
      const ev = event(
        state,
        action.mailId,
        type,
        `Statut : ${statusLabel(mail.status)} → ${statusLabel(action.status)}`,
      );
      return {
        ...state,
        mails: applyStatus(state.mails, action.mailId, action.status),
        events: [...state.events, ev],
      };
    }

    case 'consult': {
      const mail = state.mails.find((m) => m.id === action.mailId);
      if (!mail || mail.status !== 'affecte') return state;
      const ev = event(state, action.mailId, 'consultation', 'Courrier consulté par le service destinataire');
      return {
        ...state,
        mails: applyStatus(state.mails, action.mailId, 'consulte'),
        events: [...state.events, ev],
      };
    }

    case 'return-mail': {
      const mail = state.mails.find((m) => m.id === action.mailId);
      if (!mail || mail.status === 'retourne' || mail.status === 'cloture') return state;
      const ev = event(state, action.mailId, 'retour', 'Courrier retourné à l\'expéditeur pour complément');
      const notif = notify(action.mailId, `Courrier retourné : « ${mail.subject} »`);
      return {
        ...state,
        mails: applyStatus(state.mails, action.mailId, 'retourne'),
        events: [...state.events, ev],
        notifs: [notif, ...state.notifs],
      };
    }

    case 'step-act': {
      const mail = state.mails.find((m) => m.id === action.mailId);
      if (!mail) return state;
      const step = mail.circuit.find((s) => s.id === action.stepId);
      if (!step || (step.status !== 'active' && step.status !== 'waiting')) return state;
      const who = actorName(state);
      const srv = state.services.find((s) => s.id === step.serviceId)?.name ?? '';
      const circuit = mail.circuit.map((s) => {
        if (s.id === action.stepId) {
          return {
            ...s,
            status: (action.action === 'done' ? 'done' : 'rejected') as CircuitStep['status'],
            actor: who,
            actedAt: new Date().toISOString(),
            note: action.note,
          };
        }
        if (action.action === 'done' && s.status === 'waiting' && s.order === step.order + 1) {
          return { ...s, status: 'active' as const };
        }
        return s;
      });
      const allDone = circuit.every((s) => s.status === 'done');
      const ev = event(
        state,
        mail.id,
        'circuit',
        action.action === 'done'
          ? `Étape « ${step.taskLabel} » validée (${srv})`
          : `Étape « ${step.taskLabel} » rejetée (${srv})`,
      );
      let events = [...state.events, ev];
      let mails = state.mails.map((m) => (m.id === mail.id ? { ...m, circuit } : m));
      if (action.action === 'done' && allDone && mail.status !== 'traite') {
        events = [
          ...events,
          event(state, mail.id, 'statut', `Statut : ${statusLabel(mail.status)} → Traité (circuit complet)`),
        ];
        mails = applyStatus(mails, mail.id, 'traite');
      }
      if (action.action === 'rejected') {
        events = [
          ...events,
          event(state, mail.id, 'retour', 'Courrier retourné à l\'expéditeur pour complément'),
        ];
        mails = applyStatus(mails, mail.id, 'retourne');
      }
      return { ...state, mails, events };
    }

    case 'copy-consult': {
      const mail = state.mails.find((m) => m.id === action.mailId);
      if (!mail) return state;
      const srv = state.services.find((s) => s.id === action.serviceId)?.name ?? '';
      const copies = mail.copies.map((c) =>
        c.serviceId === action.serviceId && !c.consultedAt
          ? { ...c, consultedAt: new Date().toISOString() }
          : c,
      );
      const ev = event(state, mail.id, 'consultation', `Copie pour information consultée (${srv})`);
      return {
        ...state,
        mails: state.mails.map((m) => (m.id === mail.id ? { ...m, copies } : m)),
        events: [...state.events, ev],
      };
    }

    case 'relance': {
      const mail = state.mails.find((m) => m.id === action.mailId);
      if (!mail) return state;
      const ev = event(state, action.mailId, 'relance', 'Relance envoyée au service (délai dépassé)');
      const notif = notify(action.mailId, `Relance sur « ${mail.subject} »`);
      return {
        ...state,
        mails: state.mails.map((m) => (m.id === action.mailId ? { ...m, relances: m.relances + 1 } : m)),
        events: [...state.events, ev],
        notifs: [notif, ...state.notifs],
      };
    }

    case 'add-attachment': {
      const att: Attachment = {
        id: uid(),
        name: action.name,
        size: action.size,
        addedBy: actorName(state),
        addedAt: new Date().toISOString(),
      };
      const ev = event(state, action.mailId, 'piece_jointe', `Pièce jointe ajoutée : ${action.name}`);
      return {
        ...state,
        mails: state.mails.map((m) =>
          m.id === action.mailId ? { ...m, attachments: [...m.attachments, att] } : m,
        ),
        events: [...state.events, ev],
      };
    }

    case 'add-comment': {
      const ev = event(state, action.mailId, 'commentaire', action.text);
      return { ...state, events: [...state.events, ev] };
    }

    case 'read-notifs':
      return { ...state, notifs: state.notifs.map((n) => ({ ...n, read: true })) };

    case 'reset':
      localStorage.removeItem(STORAGE_KEY);
      return buildSeed();

    default:
      return state;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota dépassé : on ignore */
    }
  }, [state]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore doit être utilisé dans StoreProvider');
  return ctx;
}
