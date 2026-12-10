import type { CircuitStep } from '../types';
import { fmtDateTime } from '../lib/utils';
import { useStore } from '../store/store';
import { EmptyState } from './ui';

const STEP_ICON: Record<CircuitStep['status'], string> = {
  waiting: '○',
  active: '▶',
  done: '✔',
  rejected: '✖',
};

export function CircuitPath({
  circuit,
  canAct,
  onAct,
}: {
  circuit: CircuitStep[];
  canAct: (step: CircuitStep) => boolean;
  onAct: (step: CircuitStep, action: 'done' | 'rejected') => void;
}) {
  const { state } = useStore();

  if (circuit.length === 0) {
    return <EmptyState message="Aucun circuit de validation défini pour ce courrier." />;
  }

  const ordered = [...circuit].sort((a, b) => a.order - b.order);
  const serviceName = (id: string) => state.services.find((s) => s.id === id)?.name ?? '—';

  return (
    <ol className="circuit">
      {ordered.map((step, i) => (
        <li key={step.id} className={`circuit-step step-${step.status}`}>
          <span className="circuit-icon">{STEP_ICON[step.status]}</span>
          <div className="circuit-body">
            <div className="circuit-title">
              Étape {i + 1} · {step.taskLabel}
            </div>
            <div className="circuit-meta">
              <span>🏢 {serviceName(step.serviceId)}</span>
              {step.status === 'waiting' && <span>En attente</span>}
              {step.status === 'active' && <strong>À traiter</strong>}
              {step.status === 'done' && <span>Validée{step.actor ? ` par ${step.actor}` : ''}</span>}
              {step.status === 'rejected' && <span className="late-flag">Rejetée{step.actor ? ` par ${step.actor}` : ''}</span>}
              {step.actedAt && <span>· {fmtDateTime(step.actedAt)}</span>}
            </div>
            {step.note && <div className="circuit-note">« {step.note} »</div>}
            {step.status === 'active' && canAct(step) && (
              <div className="action-row" style={{ marginTop: '0.5rem' }}>
                <button type="button" className="btn success small" onClick={() => onAct(step, 'done')}>
                  ✔ Valider l'étape
                </button>
                <button type="button" className="btn danger small" onClick={() => onAct(step, 'rejected')}>
                  ✖ Rejeter (retourner)
                </button>
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
