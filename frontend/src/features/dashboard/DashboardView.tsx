import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers, ArrowRight } from 'lucide-react';
import styles from './DashboardView.module.css';
import { flashcardsService, type FlashcardStats } from '../../services';
import {
  DashboardWelcomeBar,
  DashboardKpis,
  UpcomingEvaluations,
  ScheduleBanner,
  RecentNotesWidget
} from './components';

interface DashboardViewProps {
  onNavigate?: (view: 'dashboard' | 'materias' | 'calendario' | 'apuntes' | 'horarios') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate
}) => {
  const navigate = useNavigate();
  const [srsStats, setSrsStats] = useState<FlashcardStats | null>(null);

  useEffect(() => {
    flashcardsService.getStats().then(setSrsStats).catch(() => setSrsStats(null));
  }, []);

  const goTo = (view: string, query?: string) => {
    if (onNavigate) onNavigate(view as any);
    navigate('/' + view + (query ? `?${query}` : ''));
  };

  return (
    <div className={styles.container}>
      {/* 1. Header / Welcome Banner */}
      <DashboardWelcomeBar />

      {/* SRS Due Today Reminder */}
      {srsStats && srsStats.due_today > 0 && (
        <div
          onClick={() => navigate('/repaso')}
          role="button"
          tabIndex={0}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.14), rgba(16, 185, 129, 0.08))',
            border: '1px solid var(--primary-border)',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Layers size={18} color="var(--primary)" />
            <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>
              Tenés <strong>{srsStats.due_today}</strong>{' '}
              {srsStats.due_today === 1 ? 'tarjeta para repasar hoy' : 'tarjetas para repasar hoy'} en tu mazo de repetición espaciada.
            </span>
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--primary)',
            }}
          >
            Repasar ahora <ArrowRight size={13} />
          </span>
        </div>
      )}

      {/* 2. Academic KPIs Grid */}
      <DashboardKpis
        onGoToMaterias={(materiaId) =>
          goTo('materias', materiaId ? `materiaId=${encodeURIComponent(materiaId)}` : undefined)
        }
        onGoToCalendario={() => goTo('calendario')}
        onGoToHorarios={() => goTo('horarios')}
      />

      {/* 3. Main 2-Column Split */}
      <div className={styles.dashboardSplit}>
        {/* Left Column: Próximas Evaluaciones + Calendario Banner */}
        <div className={styles.leftColumn}>
          <UpcomingEvaluations
            onGoToMaterias={(materiaId, carreraId) => {
              const params = new URLSearchParams();
              if (materiaId) params.set('materiaId', materiaId);
              if (carreraId) params.set('carreraId', carreraId);
              goTo('materias', params.toString() || undefined);
            }}
            onGoToApuntes={() => goTo('apuntes')}
          />

          <ScheduleBanner onGoToCalendario={() => goTo('calendario')} />
        </div>

        {/* Right Column: Notas Recientes */}
        <div className={styles.rightColumn}>
          <RecentNotesWidget onGoToApuntes={() => goTo('apuntes')} />
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
