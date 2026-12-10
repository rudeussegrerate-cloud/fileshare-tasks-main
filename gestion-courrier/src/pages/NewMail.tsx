import { useMemo, useState } from 'react';
import { useStore, type NewMailInput } from '../store/store';
import { useNav } from '../store/nav';
import { EmptyState } from '../components/ui';
import { ROLE_LABELS } from '../lib/utils';

const NATURES = ['Administratif', 'Facture', 'Contrat', 'Réclamation', 'Note de service', 'Autre'];

export function NewMail() {
  const { state, dispatch } = useStore();
  const { go } = useNav();
  const user = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const canCreate = user.role === 'admin' || user.role === 'secretariat';

  const [type, setType] = useState<NewMailInput['type']>('arrivee');
  const [subject, setSubject] = useState('');
  const [sender, setSender] = useState('');
  const [recipient, setRecipient] = useState('');
  const [directionId, setDirectionId] = useState(state.directions[0]?.id ?? '');
  const [serviceId, setServiceId] = useState(
    state.services.find((s) => s.directionId === state.directions[0]?.id)?.id ?? '',
  );
  const [priority, setPriority] = useState<NewMailInput['priority']>('normale');
  const [nature, setNature] = useState(NATURES[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date(Date.now() + 5 * 86_400_000);
    return d.toISOString().slice(0, 10);
  });
  const [summary, setSummary] = useState('');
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
      },
    });
    go({ page: 'mails', mailFilter: 'all' });
  }

  return (
    <div>
      <div className="page-title">
        <div>
          <h1>Enregistrer un courrier</h1>
          <p>Le courrier reçoit automatiquement une référence et entre dans le circuit de traitement.</p>
        </div>
      </div>

      <form className="panel" onSubmit={submit}>
        <div className="field" style={{ marginBottom: '1rem' }}>
          <label>Type de courrier</label>
          <div className="tabs" style={{ width: 'fit-content' }}>
            <button
              type="button"
              className={`tab ${type === 'arrivee' ? 'active' : ''}`}
              onClick={() => setType('arrivee')}
            >
              ↓ Courrier arrivée
            </button>
            <button
              type="button"
              className={`tab ${type === 'depart' ? 'active' : ''}`}
              onClick={() => setType('depart')}
            >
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
            Enregistrer le courrier
          </button>
        </div>
      </form>
    </div>
  );
}
