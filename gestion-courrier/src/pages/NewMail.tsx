import { useMemo, useState } from 'react';
import { useStore, type NewMailInput } from '../store/store';
import { useNav } from '../store/nav';
import { EmptyState } from '../components/ui';
import { ROLE_LABELS, uid } from '../lib/utils';
import { TASK_LABELS } from '../types';

const NATURES = ['Administratif', 'Facture', 'Contrat', 'Réclamation', 'Note de service', 'Autre'];
const STEP_TASKS = ['Pour visa', 'Pour avis', 'Pour traitement', 'Pour information', 'Pour suite à donner'];

interface DraftStep {
  key: string;
  serviceId: string;
  taskLabel: string;
}

export function NewMail() {
  const { state, dispatch } = useStore();
  const { nav, go } = useNav();
  const user = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const canCreate = user.role === 'admin' || user.role === 'secretariat';

  const parent = useMemo(
    () => (nav.replyTo ? state.mails.find((m) => m.id === nav.replyTo) : undefined),
    [nav.replyTo, state.mails],
  );

  const [type, setType] = useState<NewMailInput['type']>(parent ? 'depart' : 'arrivee');
  const [subject, setSubject] = useState(parent ? `RE : ${parent.subject}` : '');
  const [sender, setSender] = useState(parent ? parent.recipient : '');
  const [recipient, setRecipient] = useState(parent ? parent.sender : '');
  const [directionId, setDirectionId] = useState(parent?.directionId ?? state.directions[0]?.id ?? '');
  const [serviceId, setServiceId] = useState(
    parent?.serviceId ?? state.services.find((s) => s.directionId === state.directions[0]?.id)?.id ?? '',
  );
  const [priority, setPriority] = useState<NewMailInput['priority']>('normale');
  const [nature, setNature] = useState(NATURES[0]);
  const [confidentiality, setConfidentiality] = useState<NewMailInput['confidentiality']>('normal');
  const [tasks, setTasks] = useState<string[]>([]);
  const [behalfKind, setBehalfKind] = useState<'none' | 'internal' | 'external'>('none');
  const [behalfName, setBehalfName] = useState('');
  const [behalfFonction, setBehalfFonction] = useState('');
  const [requiresResponse, setRequiresResponse] = useState(false);
  const [circuit, setCircuit] = useState<DraftStep[]>([]);
  const [stepService, setStepService] = useState(state.services[0]?.id ?? '');
  const [stepTask, setStepTask] = useState(STEP_TASKS[0]);
  const [copyServiceIds, setCopyServiceIds] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date(Date.now() + 5 * 86_400_000);
    return d.toISOString().slice(0, 10);
  });
  const [summary, setSummary] = useState(parent ? `En réponse au courrier ${parent.publicRef}.` : '');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachments, setAttachments] = useState<Array<{ name: string; size: number }>>([]);
  const [error, setError] = useState('');

  const availableServices = useMemo(
    () => state.services.filter((s) => s.directionId === directionId),
    [state.services, directionId],
  );

  if (!canCreate) {
    return (
      <div className="panel">
        <EmptyState
          message="Seul le bureau d'ordre (secrétariat) ou un administrateur peut enregistrer un courrier."
          hint={`Vous êtes connecté en tant que ${user.name} — ${ROLE_LABELS[user.role]}. Changez d'utilisateur en haut à droite pour tester ce rôle.`}
        />
      </div>
    );
  }

  function toggle<T>(list: T[], value: T, set: (v: T[]) => void) {
    set(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  }

  function addCircuitStep() {
    if (!stepService) return;
    setCircuit((c) => [...c, { key: uid(), serviceId: stepService, taskLabel: stepTask }]);
  }

  function addAttachment() {
    const name = attachmentName.trim();
    if (!name) return;
    setAttachments((a) => [...a, { name, size: Math.floor(50_000 + Math.random() * 2_000_000) }]);
    setAttachmentName('');
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !sender.trim() || !recipient.trim() || !serviceId || !dueDate) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    setError('');
    const onBehalfOf =
      behalfKind === 'none' || !behalfName.trim()
        ? undefined
        : { kind: behalfKind as 'internal' | 'external', name: behalfName.trim(), fonction: behalfFonction.trim() || undefined };
    dispatch({
      kind: 'add-mail',
      input: {
        type,
        subject: subject.trim(),
        sender: sender.trim(),
        recipient: recipient.trim(),
        directionId,
        serviceId,
        priority,
        nature,
        dueDate: new Date(dueDate).toISOString(),
        summary: summary.trim() || undefined,
        attachments,
        confidentiality,
        tasks,
        onBehalfOf,
        requiresResponse,
        circuit: circuit.map((s) => ({ serviceId: s.serviceId, taskLabel: s.taskLabel })),
        copyServiceIds,
        parentId: parent?.id,
      },
    });
    go({ page: 'mails', mailFilter: 'all' });
  }

  return (
    <div>
      <div className="page-title">
        <div>
          <h1>{parent ? 'Répondre à un courrier' : 'Enregistrer un courrier'}</h1>
          <p>
            {parent
              ? `Réponse au courrier ${parent.publicRef} — ${parent.subject}`
              : 'Le courrier reçoit automatiquement une référence interne et un numéro officiel.'}
          </p>
        </div>
      </div>

      {parent && (
        <div className="panel" style={{ borderLeft: '4px solid var(--primary)' }}>
          <strong>Courrier d'origine</strong>
          <p style={{ margin: '0.3rem 0 0' }} className="mail-meta">
            {parent.publicRef} · {parent.subject} — {parent.sender}
          </p>
        </div>
      )}

      <form className="panel" onSubmit={submit}>
        <div className="field" style={{ marginBottom: '1rem' }}>
          <label>Type de courrier</label>
          <div className="tabs" style={{ width: 'fit-content' }}>
            <button type="button" className={`tab ${type === 'arrivee' ? 'active' : ''}`} onClick={() => setType('arrivee')}>
              ↓ Courrier arrivée
            </button>
            <button type="button" className={`tab ${type === 'depart' ? 'active' : ''}`} onClick={() => setType('depart')}>
              ↑ Courrier départ
            </button>
          </div>
        </div>

        <div className="form-grid">
          <div className="field full">
            <label htmlFor="subject">Objet *</label>
            <input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Objet du courrier" />
          </div>
          <div className="field">
            <label htmlFor="sender">{type === 'arrivee' ? 'Expéditeur *' : 'Direction émettrice *'}</label>
            <input id="sender" value={sender} onChange={(e) => setSender(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="recipient">{type === 'arrivee' ? 'Destinataire *' : 'Destinataire externe *'}</label>
            <input id="recipient" value={recipient} onChange={(e) => setRecipient(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="direction">Direction destinataire *</label>
            <select
              id="direction"
              value={directionId}
              onChange={(e) => {
                setDirectionId(e.target.value);
                const first = state.services.find((s) => s.directionId === e.target.value);
                setServiceId(first?.id ?? '');
              }}
            >
              {state.directions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="service">Service affecté *</label>
            <select id="service" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
              {availableServices.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="priority">Priorité</label>
            <select id="priority" value={priority} onChange={(e) => setPriority(e.target.value as NewMailInput['priority'])}>
              <option value="basse">Basse</option>
              <option value="normale">Normale</option>
              <option value="haute">Haute</option>
              <option value="urgente">Urgente</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="conf">Confidentialité</label>
            <select
              id="conf"
              value={confidentiality}
              onChange={(e) => setConfidentiality(e.target.value as NewMailInput['confidentiality'])}
            >
              <option value="normal">Normal</option>
              <option value="restreint">Restreint</option>
              <option value="confidentiel">Confidentiel</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="nature">Nature</label>
            <select id="nature" value={nature} onChange={(e) => setNature(e.target.value)}>
              {NATURES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="due">Échéance de traitement *</label>
            <input id="due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="field full">
            <label>Tâches demandées au destinataire</label>
            <div className="action-row">
              {TASK_LABELS.map((t) => (
                <label key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 400 }}>
                  <input
                    type="checkbox"
                    checked={tasks.includes(t)}
                    onChange={() => toggle(tasks, t, setTasks)}
                    style={{ width: 'auto' }}
                  />
                  {t}
                </label>
              ))}
            </div>
          </div>
          <div className="field full">
            <label>De la part de (facultatif)</label>
            <div className="action-row">
              <select value={behalfKind} onChange={(e) => setBehalfKind(e.target.value as typeof behalfKind)}>
                <option value="none">—</option>
                <option value="internal">Interne (un agent)</option>
                <option value="external">Externe (justificatif)</option>
              </select>
              {behalfKind !== 'none' && (
                <>
                  <input
                    type="text"
                    placeholder="Nom *"
                    value={behalfName}
                    onChange={(e) => setBehalfName(e.target.value)}
                    style={{ flex: 1, minWidth: 140 }}
                  />
                  <input
                    type="text"
                    placeholder="Fonction"
                    value={behalfFonction}
                    onChange={(e) => setBehalfFonction(e.target.value)}
                    style={{ flex: 1, minWidth: 140 }}
                  />
                </>
              )}
            </div>
          </div>
          <div className="field full">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text)' }}>
              <input
                type="checkbox"
                checked={requiresResponse}
                onChange={(e) => setRequiresResponse(e.target.checked)}
                style={{ width: 'auto' }}
              />
              Une réponse est attendue du destinataire
            </label>
          </div>
          <div className="field full">
            <label>Circuit de validation (étapes séquentielles, facultatif)</label>
            <div className="action-row">
              <select value={stepService} onChange={(e) => setStepService(e.target.value)}>
                {state.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {state.directions.find((d) => d.id === s.directionId)?.code} — {s.name}
                  </option>
                ))}
              </select>
              <select value={stepTask} onChange={(e) => setStepTask(e.target.value)}>
                {STEP_TASKS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <button type="button" className="btn secondary" onClick={addCircuitStep}>
                + Ajouter l'étape
              </button>
            </div>
            {circuit.map((s, i) => (
              <div key={s.key} className="attach-row">
                <span>#{i + 1}</span>
                <span style={{ flex: 1 }}>
                  {s.taskLabel} — {state.services.find((x) => x.id === s.serviceId)?.name}
                </span>
                <button type="button" className="link-btn" onClick={() => setCircuit((c) => c.filter((x) => x.key !== s.key))}>
                  Retirer
                </button>
              </div>
            ))}
          </div>
          <div className="field full">
            <label>Copies pour information (ampliation)</label>
            <div className="action-row" style={{ flexWrap: 'wrap' }}>
              {state.services
                .filter((s) => s.id !== serviceId)
                .map((s) => (
                  <label key={s.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 400 }}>
                    <input
                      type="checkbox"
                      checked={copyServiceIds.includes(s.id)}
                      onChange={() => toggle(copyServiceIds, s.id, setCopyServiceIds)}
                      style={{ width: 'auto' }}
                    />
                    {s.name}
                  </label>
                ))}
            </div>
          </div>
          <div className="field full">
            <label htmlFor="summary">Résumé / observations</label>
            <textarea id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} />
          </div>
          <div className="field full">
            <label htmlFor="attach">Pièces jointes (simulation)</label>
            <div className="action-row">
              <input
                id="attach"
                type="text"
                placeholder="Nom du fichier (ex : facture.pdf)"
                value={attachmentName}
                onChange={(e) => setAttachmentName(e.target.value)}
                style={{ flex: 1 }}
              />
              <button type="button" className="btn secondary" onClick={addAttachment} disabled={!attachmentName.trim()}>
                Ajouter
              </button>
            </div>
            {attachments.map((a) => (
              <div key={a.name} className="attach-row">
                <span>📎</span>
                <span style={{ flex: 1 }}>{a.name}</span>
                <button type="button" className="link-btn" onClick={() => setAttachments((list) => list.filter((x) => x.name !== a.name))}>
                  Retirer
                </button>
              </div>
            ))}
          </div>
        </div>

        {error && <p style={{ color: 'var(--danger)', marginBottom: 0 }}>{error}</p>}

        <div className="form-actions">
          <button type="button" className="btn secondary" onClick={() => go({ page: 'mails', mailFilter: 'all' })}>
            Annuler
          </button>
          <button type="submit" className="btn">
            {parent ? 'Envoyer la réponse' : 'Enregistrer le courrier'}
          </button>
        </div>
      </form>
    </div>
  );
}
