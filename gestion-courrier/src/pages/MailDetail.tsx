import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store/store';
import { useNav } from '../store/nav';
import { Badge, EmptyState, Modal } from '../components/ui';
import {
  ConfidentialityBadge,
  LateBadge,
  PriorityBadge,
  ResponseBadge,
  StatusBadge,
  TypeBadge,
} from '../components/MailBits';
import { CircuitPath } from '../components/CircuitPath';
import {
  CONFIDENTIALITY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  fmtDateTime,
  fmtDate,
  fmtSize,
  isLate,
  uid,
} from '../lib/utils';
import type { CircuitStep, MailStatus } from '../types';

export function MailDetail() {
  const { state, dispatch } = useStore();
  const { nav, go } = useNav();
  const now = Date.now();
  const [assignOpen, setAssignOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [attachName, setAttachName] = useState('');

  const mail = useMemo(() => state.mails.find((m) => m.id === nav.mailId), [state.mails, nav.mailId]);

  const user = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const isBureau = user.role === 'admin' || user.role === 'secretariat';

  const canConsult = !!mail && mail.status === 'affecte' && (isBureau || mail.serviceId === user.serviceId);

  useEffect(() => {
    if (mail && canConsult) dispatch({ kind: 'consult', mailId: mail.id });
  }, [canConsult, mail]);

  if (!mail) {
    return (
      <div className="panel">
        <EmptyState message="Courrier introuvable." />
        <div style={{ textAlign: 'center' }}>
          <button type="button" className="btn secondary" onClick={() => go({ page: 'mails', mailFilter: 'all' })}>
            Retour à la liste
          </button>
        </div>
      </div>
    );
  }

  const isOwnService = user.role !== 'agent' || mail.serviceId === user.serviceId;

  const direction = state.directions.find((d) => d.id === mail.directionId);
  const service = state.services.find((s) => s.id === mail.serviceId);
  const events = state.events
    .filter((e) => e.mailId === mail.id)
    .sort((a, b) => a.ts.localeCompare(b.ts));
  const parent = mail.parentId ? state.mails.find((m) => m.id === mail.parentId) : undefined;
  const replies = state.mails.filter((m) => m.parentId === mail.id);

  const transitions: Partial<Record<MailStatus, MailStatus[]>> = {
    enregistre: ['en_cours'],
    affecte: ['en_cours'],
    consulte: ['en_cours'],
    en_cours: ['traite'],
    traite: isBureau ? ['cloture'] : [],
    cloture: [],
    retourne: [],
  };
  const nextStatuses = (transitions[mail.status] ?? []).filter(() => isBureau || isOwnService);
  const canReturn =
    isBureau && ['affecte', 'consulte', 'en_cours'].includes(mail.status) && mail.circuit.length === 0;
  const canReply = mail.status !== 'cloture';

  function setStatus(status: MailStatus) {
    dispatch({ kind: 'set-status', mailId: mail!.id, status });
  }

  function submitAssign(directionId: string, serviceId: string) {
    dispatch({ kind: 'assign', mailId: mail!.id, directionId, serviceId });
    setAssignOpen(false);
  }

  function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    dispatch({ kind: 'add-comment', mailId: mail!.id, text: comment.trim() });
    setComment('');
  }

  function submitAttachment(e: React.FormEvent) {
    e.preventDefault();
    if (!attachName.trim()) return;
    dispatch({
      kind: 'add-attachment',
      mailId: mail!.id,
      name: attachName.trim(),
      size: Math.floor(50_000 + Math.random() * 2_000_000),
    });
    setAttachName('');
  }

  function actOnStep(step: CircuitStep, action: 'done' | 'rejected') {
    const note = window.prompt(action === 'done' ? 'Note de validation (facultatif) :' : 'Motif du rejet :');
    if (action === 'rejected' && note === null) return;
    dispatch({
      kind: 'step-act',
      mailId: mail!.id,
      stepId: step.id,
      action,
      note: note?.trim() || undefined,
    });
  }

  return (
    <div>
      <div className="detail-head">
        <div>
          <button
            type="button"
            className="link-btn"
            onClick={() => go({ page: 'mails', mailFilter: nav.mailFilter ?? 'all' })}
          >
            ← Retour à la liste
          </button>
          <h1 style={{ marginTop: '0.4rem' }}>{mail.subject}</h1>
          <div className="mail-ref" style={{ fontSize: '0.95rem' }}>{mail.publicRef}</div>
          <div className="mail-meta" style={{ marginBottom: '0.4rem' }}>Réf. interne : {mail.reference}</div>
          <div className="detail-badges">
            <TypeBadge type={mail.type} />
            <StatusBadge status={mail.status} />
            <PriorityBadge priority={mail.priority} />
            <ConfidentialityBadge confidentiality={mail.confidentiality} />
            <ResponseBadge required={mail.requiresResponse} />
            <LateBadge mail={mail} now={now} />
            {mail.relances > 0 && <Badge tone="red">{mail.relances} relance{mail.relances > 1 ? 's' : ''}</Badge>}
          </div>
        </div>
        <button type="button" className="btn secondary" onClick={() => window.print()}>
          🖨 Imprimer la fiche
        </button>
      </div>

      <div className="panel">
        <h2>Actions</h2>
        <div className="action-row">
          {isBureau && (
            <button type="button" className="btn" onClick={() => setAssignOpen(true)}>
              🏢 {mail.status === 'enregistre' ? 'Affecter à un service' : 'Réaffecter'}
            </button>
          )}
          {isOwnService &&
            nextStatuses.map((s) => (
              <button
                key={s}
                type="button"
                className={s === 'cloture' ? 'btn secondary' : s === 'traite' ? 'btn success' : 'btn secondary'}
                onClick={() => setStatus(s)}
              >
                {s === 'en_cours' && '▶ '}
                {s === 'traite' && '✔ '}
                Passer à « {STATUS_LABELS[s]} »
              </button>
            ))}
          {isBureau && isLate(mail, now) && (
            <button type="button" className="btn danger" onClick={() => dispatch({ kind: 'relance', mailId: mail.id })}>
              🔔 Envoyer une relance
            </button>
          )}
          {canReturn && (
            <button type="button" className="btn danger" onClick={() => dispatch({ kind: 'return-mail', mailId: mail.id })}>
              ↩ Retourner à l'expéditeur
            </button>
          )}
          {canReply && (
            <button type="button" className="btn secondary" onClick={() => go({ page: 'new', replyTo: mail.id })}>
              ✍ Répondre à ce courrier
            </button>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div>
          <div className="panel">
            <h2>Fiche du courrier</h2>
            <div className="info-grid">
              <div className="info-item"><span className="k">Type</span><span className="v">{mail.type === 'arrivee' ? 'Courrier arrivée' : 'Courrier départ'}</span></div>
              <div className="info-item"><span className="k">Priorité</span><span className="v">{PRIORITY_LABELS[mail.priority]}</span></div>
              <div className="info-item"><span className="k">Nature</span><span className="v">{mail.nature}</span></div>
              <div className="info-item"><span className="k">Statut</span><span className="v">{STATUS_LABELS[mail.status]}</span></div>
              <div className="info-item"><span className="k">Confidentialité</span><span className="v">{CONFIDENTIALITY_LABELS[mail.confidentiality]}</span></div>
              <div className="info-item"><span className="k">{mail.type === 'arrivee' ? 'Expéditeur' : 'Destinataire interne'}</span><span className="v">{mail.sender}</span></div>
              <div className="info-item"><span className="k">{mail.type === 'arrivee' ? 'Destinataire' : 'Destinataire externe'}</span><span className="v">{mail.recipient}</span></div>
              <div className="info-item"><span className="k">Direction</span><span className="v">{direction?.name ?? '—'}</span></div>
              <div className="info-item"><span className="k">Service</span><span className="v">{service?.name ?? '—'}</span></div>
              {mail.onBehalfOf && (
                <div className="info-item">
                  <span className="k">De la part de ({mail.onBehalfOf.kind === 'internal' ? 'interne' : 'externe'})</span>
                  <span className="v">{mail.onBehalfOf.name}{mail.onBehalfOf.fonction ? ` — ${mail.onBehalfOf.fonction}` : ''}</span>
                </div>
              )}
              <div className="info-item"><span className="k">Enregistré le</span><span className="v">{fmtDateTime(mail.createdAt)}</span></div>
              <div className="info-item"><span className="k">Échéance de traitement</span><span className="v">{fmtDate(mail.dueDate)}{isLate(mail, now) && ' (dépassée)'}</span></div>
              {mail.closedAt && (
                <div className="info-item"><span className="k">Clôturé le</span><span className="v">{fmtDateTime(mail.closedAt)}</span></div>
              )}
              {mail.relances > 0 && (
                <div className="info-item"><span className="k">Relances</span><span className="v">{mail.relances}</span></div>
              )}
            </div>

            {mail.tasks.length > 0 && (
              <>
                <h2 style={{ marginTop: '1.1rem' }}>Tâches demandées</h2>
                <div>
                  {mail.tasks.map((t) => (
                    <span key={t} className="task-tag">{t}</span>
                  ))}
                </div>
              </>
            )}

            {mail.summary && (
              <>
                <h2 style={{ marginTop: '1.1rem' }}>Résumé / observations</h2>
                <p style={{ margin: 0 }}>{mail.summary}</p>
              </>
            )}

            {(parent || replies.length > 0) && (
              <>
                <h2 style={{ marginTop: '1.1rem' }}>Fil du courrier</h2>
                {parent && (
                  <button type="button" className="attach-row" style={{ width: '100%' }} onClick={() => go({ page: 'mails', mailFilter: 'all', mailId: parent.id })}>
                    <span>↩</span>
                    <span style={{ flex: 1, textAlign: 'left' }}>En réponse à : {parent.publicRef} — {parent.subject}</span>
                  </button>
                )}
                {replies.map((r) => (
                  <button key={r.id} type="button" className="attach-row" style={{ width: '100%' }} onClick={() => go({ page: 'mails', mailFilter: 'all', mailId: r.id })}>
                    <span>↪</span>
                    <span style={{ flex: 1, textAlign: 'left' }}>Réponse : {r.publicRef} — {r.subject}</span>
                    <StatusBadge status={r.status} />
                  </button>
                ))}
              </>
            )}

            <h2 style={{ marginTop: '1.1rem' }}>Pièces jointes ({mail.attachments.length})</h2>
            {mail.attachments.map((a) => (
              <div key={a.id} className="attach-row">
                <span>📎</span>
                <span style={{ flex: 1 }}>{a.name}</span>
                <span className="size">{fmtSize(a.size)} · ajoutée par {a.addedBy}</span>
              </div>
            ))}
            {isOwnService && (
              <form onSubmit={submitAttachment} className="action-row">
                <input
                  type="text"
                  placeholder="Nom du fichier (ex : reponse.pdf)"
                  value={attachName}
                  onChange={(e) => setAttachName(e.target.value)}
                  style={{ flex: 1, minWidth: 180 }}
                />
                <button type="submit" className="btn secondary" disabled={!attachName.trim()}>
                  Joindre (simulation)
                </button>
              </form>
            )}
          </div>

          {mail.copies.length > 0 && (
            <div className="panel">
              <h2>Copies pour information (ampliation)</h2>
              {mail.copies.map((c) => {
                const srv = state.services.find((s) => s.id === c.serviceId);
                return (
                  <div key={c.serviceId} className="attach-row">
                    <span>👁</span>
                    <span style={{ flex: 1 }}>{srv?.name ?? '—'}</span>
                    {c.consultedAt ? (
                      <Badge tone="green">Consultée le {fmtDate(c.consultedAt)}</Badge>
                    ) : (
                      <>
                        <Badge tone="gray">Non consultée</Badge>
                        {(isBureau || user.serviceId === c.serviceId) && (
                          <button
                            type="button"
                            className="btn secondary small"
                            onClick={() => dispatch({ kind: 'copy-consult', mailId: mail.id, serviceId: c.serviceId })}
                          >
                            Marquer consultée
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel">
          <h2>Parcours du courrier (circuit de validation)</h2>
          <CircuitPath
            circuit={mail.circuit}
            canAct={(step) => {
              if (step.status !== 'active') return false;
              return isBureau || user.serviceId === step.serviceId;
            }}
            onAct={actOnStep}
          />

          <h2 style={{ marginTop: '1.2rem' }}>Historique de traçabilité</h2>
          <ul className="timeline">
            {events.map((ev) => (
              <li key={ev.id} className={`ev-${ev.type}`}>
                <div className="ev-label">{ev.label}</div>
                <div className="ev-meta">
                  <span>👤 {ev.actor}</span>
                  <span>🕒 {fmtDateTime(ev.ts)}</span>
                </div>
              </li>
            ))}
          </ul>
          <form onSubmit={submitComment} style={{ marginTop: '1rem' }}>
            <div className="field">
              <label htmlFor="comment">Ajouter un commentaire (visible dans l'historique)</label>
              <textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Votre observation…"
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn" disabled={!comment.trim()}>
                Commenter
              </button>
            </div>
          </form>
        </div>
      </div>

      {assignOpen && (
        <AssignModal
          directions={state.directions}
          services={state.services}
          currentDirectionId={mail.directionId}
          currentServiceId={mail.serviceId}
          onSubmit={submitAssign}
          onClose={() => setAssignOpen(false)}
        />
      )}

      <div className="print-area">
        <h1>Fiche courrier — {mail.publicRef}</h1>
        <table className="print-table">
          <tbody>
            <tr><td className="k">Objet</td><td>{mail.subject}</td></tr>
            <tr><td className="k">Type</td><td>{mail.type === 'arrivee' ? 'Courrier arrivée' : 'Courrier départ'}</td></tr>
            <tr><td className="k">Référence interne</td><td>{mail.reference}</td></tr>
            <tr><td className="k">Expéditeur</td><td>{mail.sender}</td></tr>
            <tr><td className="k">Destinataire</td><td>{mail.recipient}</td></tr>
            <tr><td className="k">Direction / Service</td><td>{direction?.name} / {service?.name}</td></tr>
            <tr><td className="k">Priorité</td><td>{PRIORITY_LABELS[mail.priority]}</td></tr>
            <tr><td className="k">Confidentialité</td><td>{CONFIDENTIALITY_LABELS[mail.confidentiality]}</td></tr>
            <tr><td className="k">Statut</td><td>{STATUS_LABELS[mail.status]}</td></tr>
            <tr><td className="k">Tâches demandées</td><td>{mail.tasks.join(', ') || '—'}</td></tr>
            <tr><td className="k">Enregistré le</td><td>{fmtDateTime(mail.createdAt)}</td></tr>
            <tr><td className="k">Échéance</td><td>{fmtDate(mail.dueDate)}</td></tr>
            <tr><td className="k">Pièces jointes</td><td>{mail.attachments.map((a) => a.name).join(', ') || 'Aucune'}</td></tr>
          </tbody>
        </table>
        {mail.circuit.length > 0 && (
          <>
            <h3 style={{ marginTop: '1.2rem' }}>Circuit de validation</h3>
            <ul>
              {mail.circuit.map((s, i) => (
                <li key={s.id}>
                  Étape {i + 1} ({s.taskLabel}) — {state.services.find((x) => x.id === s.serviceId)?.name} : {s.status}
                  {s.actor ? ` (${s.actor})` : ''}
                </li>
              ))}
            </ul>
          </>
        )}
        <h3 style={{ marginTop: '1.2rem' }}>Historique</h3>
        <ul>
          {events.map((ev) => (
            <li key={ev.id}>{fmtDateTime(ev.ts)} — {ev.label} ({ev.actor})</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function AssignModal({
  directions,
  services,
  currentDirectionId,
  currentServiceId,
  onSubmit,
  onClose,
}: {
  directions: Array<{ id: string; name: string }>;
  services: Array<{ id: string; name: string; directionId: string }>;
  currentDirectionId: string;
  currentServiceId: string;
  onSubmit: (directionId: string, serviceId: string) => void;
  onClose: () => void;
}) {
  const [directionId, setDirectionId] = useState(currentDirectionId);
  const [serviceId, setServiceId] = useState(currentServiceId);
  const key = uid();
  const available = services.filter((s) => s.directionId === directionId);

  return (
    <Modal title="Affecter le courrier" onClose={onClose}>
      <div className="field">
        <label htmlFor={`dir-${key}`}>Direction</label>
        <select
          id={`dir-${key}`}
          value={directionId}
          onChange={(e) => {
            setDirectionId(e.target.value);
            const first = services.find((s) => s.directionId === e.target.value);
            setServiceId(first?.id ?? '');
          }}
        >
          {directions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`srv-${key}`}>Service</label>
        <select id={`srv-${key}`} value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
          {available.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="form-actions">
        <button type="button" className="btn secondary" onClick={onClose}>
          Annuler
        </button>
        <button
          type="button"
          className="btn"
          disabled={!serviceId}
          onClick={() => onSubmit(directionId, serviceId)}
        >
          Affecter
        </button>
      </div>
    </Modal>
  );
}
