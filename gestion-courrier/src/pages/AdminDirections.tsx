import { useState } from 'react';
import { useStore } from '../store/store';
import { EmptyState } from '../components/ui';
import { ROLE_LABELS } from '../lib/utils';

export function AdminDirections() {
  const { state, dispatch } = useStore();
  const user = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const canAdmin = user.role === 'admin';

  const [dirName, setDirName] = useState('');
  const [dirCode, setDirCode] = useState('');
  const [svcName, setSvcName] = useState('');
  const [svcDir, setSvcDir] = useState(state.directions[0]?.id ?? '');
  const [error, setError] = useState('');

  if (!canAdmin) {
    return (
      <div className="panel">
        <EmptyState
          message="Seul un administrateur peut gérer les directions et services."
          hint={`Vous êtes connecté en tant que ${user.name} — ${ROLE_LABELS[user.role]}. Changez d'utilisateur en haut à droite pour tester ce rôle.`}
        />
      </div>
    );
  }

  function addDirection(e: React.FormEvent) {
    e.preventDefault();
    if (!dirName.trim() || !dirCode.trim()) {
      setError('Nom et code de la direction sont obligatoires.');
      return;
    }
    if (state.directions.some((d) => d.code === dirCode.trim().toUpperCase())) {
      setError('Ce code direction existe déjà.');
      return;
    }
    dispatch({ kind: 'add-direction', name: dirName.trim(), code: dirCode.trim() });
    setDirName('');
    setDirCode('');
    setError('');
  }

  function addService(e: React.FormEvent) {
    e.preventDefault();
    if (!svcName.trim()) {
      setError('Le nom du service est obligatoire.');
      return;
    }
    dispatch({ kind: 'add-service', name: svcName.trim(), directionId: svcDir });
    setSvcName('');
    setError('');
  }

  const mailCount = (serviceId: string) =>
    state.mails.filter((m) => m.serviceId === serviceId).length;

  return (
    <div>
      <div className="page-title">
        <div>
          <h1>Directions & services</h1>
          <p>Organigramme de l'entreprise : chaque service appartient à une direction.</p>
        </div>
      </div>

      <div className="grid-2">
        <form className="panel" onSubmit={addDirection}>
          <h2>Ajouter une direction</h2>
          <div className="field" style={{ marginBottom: '0.8rem' }}>
            <label htmlFor="dname">Nom de la direction *</label>
            <input id="dname" value={dirName} onChange={(e) => setDirName(e.target.value)} placeholder="Ex : Direction Commerciale" />
          </div>
          <div className="field" style={{ marginBottom: '0.8rem' }}>
            <label htmlFor="dcode">Code *</label>
            <input id="dcode" value={dirCode} onChange={(e) => setDirCode(e.target.value)} placeholder="Ex : COM" maxLength={6} />
          </div>
          <button type="submit" className="btn">Ajouter la direction</button>
        </form>

        <form className="panel" onSubmit={addService}>
          <h2>Ajouter un service</h2>
          <div className="field" style={{ marginBottom: '0.8rem' }}>
            <label htmlFor="sdir">Direction de rattachement *</label>
            <select id="sdir" value={svcDir} onChange={(e) => setSvcDir(e.target.value)}>
              {state.directions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: '0.8rem' }}>
            <label htmlFor="sname">Nom du service *</label>
            <input id="sname" value={svcName} onChange={(e) => setSvcName(e.target.value)} placeholder="Ex : Marketing" />
          </div>
          <button type="submit" className="btn">Ajouter le service</button>
        </form>
      </div>

      {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}

      <div className="panel">
        <h2>Organigramme</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Direction</th>
                <th>Code</th>
                <th>Services</th>
              </tr>
            </thead>
            <tbody>
              {state.directions.map((d) => {
                const services = state.services.filter((s) => s.directionId === d.id);
                return (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 600 }}>{d.name}</td>
                    <td><span className="badge badge-blue">{d.code}</span></td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {services.length === 0 && <span className="mail-meta">Aucun service</span>}
                        {services.map((s) => (
                          <span key={s.id} className="service-tag">
                            {s.name}
                            <span className="mail-meta">({mailCount(s.id)} courrier{mailCount(s.id) > 1 ? 's' : ''})</span>
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h2>Utilisateurs de la démonstration</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Rôle</th>
                <th>Rattachement</th>
              </tr>
            </thead>
            <tbody>
              {state.users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 600 }}>{u.name}</td>
                  <td>{ROLE_LABELS[u.role]}</td>
                  <td>
                    {u.role === 'agent'
                      ? [
                          state.directions.find((d) => d.id === u.directionId)?.name,
                          state.services.find((s) => s.id === u.serviceId)?.name,
                        ]
                          .filter(Boolean)
                          .join(' / ')
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
