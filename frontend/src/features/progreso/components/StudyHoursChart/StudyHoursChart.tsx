import React, { useEffect, useState } from 'react';
import styles from './StudyHoursChart.module.css';
import { Timer } from 'lucide-react';
import { studyService, type StudyStatsResponse } from '../../../../services';

export const StudyHoursChart: React.FC = () => {
  const [stats, setStats] = useState<StudyStatsResponse | null>(null);

  const loadStats = () => {
    studyService
      .getStats(30)
      .then(setStats)
      .catch(() => setStats(null));
  };

  useEffect(() => {
    loadStats();
    const onStudyUpdate = () => loadStats();
    window.addEventListener('study:updated', onStudyUpdate);
    return () => window.removeEventListener('study:updated', onStudyUpdate);
  }, []);

  const totalHours = stats ? (stats.total_minutos / 60).toFixed(1) : '0.0';
  const maxMins = stats && stats.por_materia.length > 0 ? stats.por_materia[0].minutos : 1;

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h3 className={styles.title}>
            <Timer size={16} color="var(--primary)" />
            <span>Tiempo de Estudio Enfocado (Últimos 30 días)</span>
          </h3>
          <p className={styles.subtitle}>
            Registro automático de tus bloques Pomodoro completados por materia.
          </p>
        </div>
        <div className={styles.summaryPills}>
          <span className={styles.statPill}>{totalHours} hs</span>
          <span className={styles.statPill}>{stats?.total_sesiones ?? 0} sesiones</span>
        </div>
      </div>

      {!stats || stats.por_materia.length === 0 ? (
        <div className={styles.empty}>
          Todavía no hay sesiones registradas. Iniciá el temporizador Pomodoro en la barra superior para medir tus horas de estudio.
        </div>
      ) : (
        <div className={styles.barsList}>
          {stats.por_materia.map((item) => {
            const pct = Math.max(6, Math.round((item.minutos / maxMins) * 100));
            return (
              <div key={item.materia_id || item.materia_nombre} className={styles.barRow}>
                <div className={styles.barMeta}>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                    {item.materia_nombre}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    {item.minutos} min · {item.sesiones} {item.sesiones === 1 ? 'sesión' : 'sesiones'}
                  </span>
                </div>
                <div className={styles.barTrack}>
                  <div className={styles.barFill} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudyHoursChart;
