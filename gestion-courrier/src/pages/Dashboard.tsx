import { useMemo } from 'react';
import { useStore } from '../store/store';
import { useNav } from '../store/nav';
import { StatCard, EmptyState } from '../components/ui';
import { LateBadge, PriorityBadge } from '../components/MailBits';
import { STATUS_LABELS, STATUS_ORDER, fmtDate, isLate } from '../lib/utils';

export function Dashboard() {
  const { state } = useStore();
  const { go } = useNav();
  const now = Date.now();

  const stats = useMemo(() => {
    const mails = state.mails;
    const late = mails.filter((m) => isLate(m, now));
    const open = mails.filter((m) => m.status !== 'traite' && m.status !== 'cloture');
    const urgent = mails.filter(
      (m) => m.priority === 'urgente' && m.status !== 'traite' && m.status !== 'cloture',
    );
    const closedThisMonth = mails.filter(
      (m) => m.status === 'cloture' && m.closedAt && new Date(m.closedAt).getMonth() === new Date(now).getMonth(),
    );
    return { total: mails.length, late, open, urgent, closed: closedThisMonth };
  }, [state.mails, now]);

  const byDirection = useMemo(() => {
    const rows = state.directions.map((d) => ({
      name: `${d.name} (${d.code})`,
      count: state.mails.filter((m) => m.directionId === d.id).length,
    }));
    const max = Math.max(1, ...rows.map((r) => r.count));
    return { rows, max };
  }, [state.directions, state.mails]);

  const byStatus = useMemo(
    () =>
      STATUS_ORDER.map((s) => ({
        status: s,
        count: state.mails.filter((m) => m.status === s).length,
      })),
    [state.mails],
  );

  const recentEvents = useMemo(
    () =>
      [...state.events]
        .sort((a, b) => b.ts.localeCompare(a.ts))
        .slice(0, 8),
    [state.events],
  );

  const toWatch = useMemo(
    () =>
      state.mails
        .filter((m) => m.status !== 'traite' && m.status !== 'cloture')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5),
    [state.mails],
  );

  return (
    <div>
      <div className="page-title">
        <div>
          <h1>Tableau de bord</h1>
          <p>Vue d'ensemble du courrier interne — {fmtDate(new Date(now).toISOString())}</p>
        </div>
        <button type="button" className="btn" onClick={() => go({ page: 'new' })}>
          ➕ Enregistrer un courrier
        </button>
      </div>

      <div className="stats">
        <StatCard
          label="Courriers en cours de traitement"
          value={stats.open.length}
          tone="blue"
          hint={`sur ${stats.total} au total`}
          onClick={() => go({ page: 'mails', mailFilter: 'all' })}
        />
        <StatCard
          label="En retard"
          value={stats.late.length}
          tone="red"
          hint="délai de traitement dépassé"
          onClick={() => go({ page: 'mails', mailFilter: 'retard' })}
        />
        <StatCard
          label="Urgents non traités"
          value={stats.urgent.length}
          tone="amber"
          onClick={() => go({ page: 'mails', mailFilter: 'all' })}
        />
        <StatCard
          label="Clôturés ce mois"
          value={stats.closed.length}
          tone="green"
          onClick={() => go({ page: 'mails', mailFilter: 'cloture' })}
        />
      </div>

      <div className="grid-2">
        <div className="panel">
          <h2>Répartition par direction</h2>
          <div className="bar-chart">
            {byDirection.rows.map((r) => (
              <div key={r.name} className="bar-row">
                <span>{r.name}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${(r.count / byDirection.max) * 100}%` }} />
                </div>
                <span className="bar-count">{r.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h2>Répartition par statut</h2>
          <div className="bar-chart">
            {byStatus.map((r) => (
              <div key={r.status} className="bar-row">
                <span>{STATUS_LABELS[r.status]}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${(r.count / Math.max(1, stats.total)) * 100}%` }}
                  />
                </div>
                <span className="bar-count">{r.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <h2>À traiter en priorité (échéances proches)</h2>
          {toWatch.length === 0 ? (
            <EmptyState message="Aucun courrier en attente." />
          ) : (
            <div className="table-wrap">
              <table>
                <tbody>
                  {toWatch.map((m) => (
                    <tr
                      key={m.id}
                      className="clickable"
                      onClick={() => go({ page: 'mails', mailFilter: 'all', mailId: m.id })}
                    >
                      <td className="mail-ref">{m.reference}</td>
                      <td>
                        <div className="mail-subject">{m.subject}</div>
                        <div className="mail-meta">Échéance : {fmtDate(m.dueDate)}</div>
                      </td>
                      <td><PriorityBadge priority={m.priority} /></td>
                      <td><LateBadge mail={m} now={now} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel">
          <h2>Derniers mouvements (traçabilité)</h2>
          <ul className="timeline">
            {recentEvents.map((ev) => (
              <li key={ev.id} className={`ev-${ev.type}`}>
                <div className="ev-label">{ev.label}</div>
                <div className="ev-meta">
                  <span>{ev.actor}</span>
                  <span>{fmtDate(ev.ts)}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
