import { useMemo, useState } from 'react';
import { useStore } from '../store/store';
import { useNav } from '../store/nav';
import { EmptyState } from '../components/ui';
import { LateBadge, PriorityBadge, StatusBadge, TypeBadge } from '../components/MailBits';
import { STATUS_LABELS, STATUS_ORDER, cx, fmtDate, isLate } from '../lib/utils';
import type { MailStatus, MailType, Priority } from '../types';

type Tab = 'all' | MailType;

export function MailList() {
  const { state } = useStore();
  const { nav, go } = useNav();
  const now = Date.now();

  const [tab, setTab] = useState<Tab>('all');
  const [statusFilter, setStatusFilter] = useState<MailStatus | 'retard' | 'all'>(nav.mailFilter ?? 'all');
  const [dirFilter, setDirFilter] = useState('all');
  const [prioFilter, setPrioFilter] = useState<Priority | 'all'>('all');
  const [confFilter, setConfFilter] = useState<'all' | 'normal' | 'restreint' | 'confidentiel'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.mails
      .filter((m) => (tab === 'all' ? true : m.type === tab))
      .filter((m) => {
        if (statusFilter === 'all') return true;
        if (statusFilter === 'retard') return isLate(m, now);
        return m.status === statusFilter;
      })
      .filter((m) => dirFilter === 'all' || m.directionId === dirFilter)
      .filter((m) => prioFilter === 'all' || m.priority === prioFilter)
      .filter((m) => confFilter === 'all' || m.confidentiality === confFilter)
      .filter((m) =>
        q === ''
          ? true
          : [m.reference, m.publicRef, m.subject, m.sender, m.recipient, m.nature]
              .join(' ')
              .toLowerCase()
              .includes(q),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.mails, tab, statusFilter, dirFilter, prioFilter, confFilter, query, now]);

  const dirName = (id: string) => state.directions.find((d) => d.id === id)?.name ?? '—';
  const srvName = (id: string) => state.services.find((s) => s.id === id)?.name ?? '—';

  return (
    <div>
      <div className="page-title">
        <div>
          <h1>Courriers</h1>
          <p>
            {filtered.length} courrier{filtered.length > 1 ? 's' : ''} — recherche, filtres et suivi
          </p>
        </div>
        <button type="button" className="btn" onClick={() => go({ page: 'new' })}>
          ➕ Enregistrer un courrier
        </button>
      </div>

      <div className="filters">
        <div className="tabs">
          <button type="button" className={cx('tab', tab === 'all' && 'active')} onClick={() => setTab('all')}>
            Tous
          </button>
          <button
            type="button"
            className={cx('tab', tab === 'arrivee' && 'active')}
            onClick={() => setTab('arrivee')}
          >
            ↓ Arrivée
          </button>
          <button
            type="button"
            className={cx('tab', tab === 'depart' && 'active')}
            onClick={() => setTab('depart')}
          >
            ↑ Départ
          </button>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as MailStatus | 'retard' | 'all')}>
          <option value="all">Tous les statuts</option>
          <option value="retard">⚠ En retard</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select value={dirFilter} onChange={(e) => setDirFilter(e.target.value)}>
          <option value="all">Toutes les directions</option>
          {state.directions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select value={prioFilter} onChange={(e) => setPrioFilter(e.target.value as Priority | 'all')}>
          <option value="all">Toutes priorités</option>
          <option value="urgente">Urgente</option>
          <option value="haute">Haute</option>
          <option value="normale">Normale</option>
          <option value="basse">Basse</option>
        </select>
        <select
          value={confFilter}
          onChange={(e) => setConfFilter(e.target.value as typeof confFilter)}
          style={{ minWidth: 130 }}
        >
          <option value="all">Toute confidentialité</option>
          <option value="normal">Normal</option>
          <option value="restreint">Restreint</option>
          <option value="confidentiel">Confidentiel</option>
        </select>
        <input
          type="search"
          placeholder="Référence, objet, expéditeur…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ minWidth: 220 }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="panel">
          <EmptyState message="Aucun courrier ne correspond à ces critères." hint="Modifiez les filtres ou la recherche." />
        </div>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>N° officiel</th>
                <th>Objet</th>
                <th>Type</th>
                <th>Direction / Service</th>
                <th>Priorité</th>
                <th>Statut</th>
                <th>Échéance</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr
                  key={m.id}
                  className="clickable"
                  onClick={() => go({ page: 'mails', mailFilter: statusFilter, mailId: m.id })}
                >
                  <td>
                    <div className="mail-ref">{m.publicRef}</div>
                    <div className="mail-meta">{m.reference}</div>
                  </td>
                  <td>
                    <div className="mail-subject">{m.subject}</div>
                    <div className="mail-meta">
                      {m.type === 'arrivee' ? `De : ${m.sender}` : `À : ${m.recipient}`}
                      {m.relances > 0 && ` · ${m.relances} relance${m.relances > 1 ? 's' : ''}`}
                    </div>
                  </td>
                  <td><TypeBadge type={m.type} /></td>
                  <td>
                    <div>{dirName(m.directionId)}</div>
                    <div className="mail-meta">{srvName(m.serviceId)}</div>
                  </td>
                  <td><PriorityBadge priority={m.priority} /></td>
                  <td>
                    <StatusBadge status={m.status} /> <LateBadge mail={m} now={now} />
                  </td>
                  <td>
                    <div>{fmtDate(m.dueDate)}</div>
                    {isLate(m, now) && <div className="late-flag">Délai dépassé</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
