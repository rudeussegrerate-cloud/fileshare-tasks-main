import { useState } from 'react';
import { useStore } from '../store/store';
import { useNav } from '../store/nav';
import { ROLE_LABELS, cx } from '../lib/utils';
import type { Page } from '../types';

const NAV_ITEMS: Array<{ page: Page; label: string; icon: string }> = [
  { page: 'dashboard', label: 'Tableau de bord', icon: '📊' },
  { page: 'mails', label: 'Courriers', icon: '✉️' },
  { page: 'new', label: 'Enregistrer', icon: '➕' },
  { page: 'admin', label: 'Directions & services', icon: '🏢' },
];

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'à l\'instant';
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `il y a ${days} j`;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { state, dispatch } = useStore();
  const { nav, go } = useNav();
  const [notifOpen, setNotifOpen] = useState(false);
  const [search, setSearch] = useState('');

  const user = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const unread = state.notifs.filter((n) => !n.read).length;


  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    go({ page: 'mails', mailFilter: 'all', mailId: search.trim() || undefined });
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">📮</span>
          <div>
            <div className="brand-name">CourriTrack</div>
            <div className="brand-sub">Courrier interne</div>
          </div>
        </div>
        <nav>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.page}
              type="button"
              className={cx('nav-item', nav.page === item.page && 'active')}
              onClick={() => go({ page: item.page, mailFilter: 'all' })}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button type="button" className="link-btn" onClick={() => dispatch({ kind: 'reset' })}>
            Réinitialiser la démo
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <form className="search" onSubmit={submitSearch}>
            <input
              type="search"
              placeholder="Rechercher une référence, un objet, un expéditeur…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>
          <div className="topbar-right">
            <div className="notif-wrap">
              <button
                type="button"
                className="btn-icon bell"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
              >
                🔔
                {unread > 0 && <span className="bell-dot">{unread}</span>}
              </button>
              {notifOpen && (
                <div className="notif-panel">
                  <div className="notif-head">
                    <strong>Notifications</strong>
                    {unread > 0 && (
                      <button type="button" className="link-btn" onClick={() => dispatch({ kind: 'read-notifs' })}>
                        Tout marquer comme lu
                      </button>
                    )}
                  </div>
                  {state.notifs.length === 0 && <p className="notif-empty">Aucune notification.</p>}
                  {state.notifs.slice(0, 8).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className={cx('notif-item', !n.read && 'unread')}
                      onClick={() => {
                        setNotifOpen(false);
                        if (n.mailId) go({ page: 'mails', mailFilter: 'all', mailId: n.mailId });
                      }}
                    >
                      <span>{n.message}</span>
                      <span className="notif-time">{timeAgo(n.ts)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <label className="user-switch">
              <span className="user-avatar">{user.name.slice(0, 1)}</span>
              <select
                value={user.id}
                onChange={(e) => dispatch({ kind: 'set-user', userId: e.target.value })}
                aria-label="Utilisateur connecté"
              >
                {state.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} — {ROLE_LABELS[u.role]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
