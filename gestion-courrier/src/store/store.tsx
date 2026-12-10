import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import type { AppState, Attachment, Mail, MailStatus, Notif, TimelineEvent } from '../types';
import { buildSeed } from './seed';
import { nextRef, uid } from '../lib/utils';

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
}

type Action =
  | { kind: 'set-user'; userId: string }
  | { kind: 'add-direction'; name: string; code: string }
  | { kind: 'add-service'; name: string; directionId: string }
  | { kind: 'add-mail'; input: NewMailInput }
  | { kind: 'assign'; mailId: string; directionId: string; serviceId: string }
  | { kind: 'set-status'; mailId: string; status: MailStatus }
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

function event(state: AppState, mailId: string, type: TimelineEvent['type'], label: string): TimelineEvent {
  const actor = state.users.find((u) => u.id === state.currentUserId)?.name ?? 'Système';
  return { id: uid(), mailId, ts: new Date().toISOString(), type, actor, label };
}

function notify(mailId: string | undefined, message: string): Notif {
  return { id: uid(), ts: new Date().toISOString(), mailId, message, read: false };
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
      const mail: Mail = {
        id: uid(),
        reference: nextRef(state.seq, input.type, now),
        type: input.type,
        subject: input.subject,
        sender: input.sender,
        recipient: input.recipient,
        directionId: input.directionId,
        serviceId: input.serviceId,
        priority: input.priority,
        nature: input.nature,
        status: 'enregistre',
        createdAt: new Date(now).toISOString(),
        dueDate: input.dueDate,
        summary: input.summary,
        attachments: input.attachments.map(
          (a): Attachment => ({
            id: uid(),
            name: a.name,
            size: a.size,
            addedBy: state.users.find((u) => u.id === state.currentUserId)?.name ?? '',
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
        m.id === action.mailId && m.status === 'enregistre' ? { ...m, status: 'affecte' as const } : m,
      );
      const notif = notify(action.mailId, `Courrier affecté à ${dir} / ${srv}`);
      return { ...state, mails, events: [...state.events, ev], notifs: [notif, ...state.notifs] };
    }

    case 'set-status': {
      const mail = state.mails.find((m) => m.id === action.mailId);
      if (!mail || mail.status === action.status) return state;
      const labels: Record<MailStatus, string> = {
        enregistre: 'Enregistré',
        affecte: 'Affecté',
        en_cours: 'En cours',
        traite: 'Traité',
        cloture: 'Clôturé',
      };
      const type = action.status === 'cloture' ? 'cloture' : 'statut';
      const ev = event(
        state,
        action.mailId,
        type,
        `Statut : ${labels[mail.status]} → ${labels[action.status]}`,
      );
      const mails = state.mails.map((m) =>
        m.id === action.mailId
          ? {
              ...m,
              status: action.status,
              closedAt: action.status === 'cloture' ? new Date().toISOString() : m.closedAt,
            }
          : m,
      );
      return { ...state, mails, events: [...state.events, ev] };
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
      const who = state.users.find((u) => u.id === state.currentUserId)?.name ?? '';
      const att: Attachment = {
        id: uid(),
        name: action.name,
        size: action.size,
        addedBy: who,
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
