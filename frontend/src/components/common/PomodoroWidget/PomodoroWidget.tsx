import React, { useState, useRef, useEffect } from 'react';
import styles from './PomodoroWidget.module.css';
import { Timer, Play, Pause, RotateCcw, Coffee, X } from 'lucide-react';
import { usePomodoro } from '../../../context';
import { useMaterias } from '../../../hooks';

const formatMMSS = (secs: number): string => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const PomodoroWidget: React.FC = () => {
  const {
    mode,
    preset,
    secondsLeft,
    isRunning,
    materiaId,
    toggleRunning,
    resetTimer,
    setPreset,
    setMode,
    setTargetMateria,
  } = usePomodoro();
  const { materias } = useMaterias();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', onOutside);
    }
    return () => document.removeEventListener('mousedown', onOutside);
  }, [isOpen]);

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <button
        type="button"
        className={`${styles.pillBtn} ${
          isRunning ? (mode === 'break' ? styles.pillBtnBreak : styles.pillBtnRunning) : ''
        }`}
        onClick={() => setIsOpen((o) => !o)}
        title="Temporizador Pomodoro vinculado a tus materias"
      >
        {mode === 'break' ? <Coffee size={13} /> : <Timer size={13} />}
        <span>{formatMMSS(secondsLeft)}</span>
      </button>

      {isOpen && (
        <div className={styles.popover}>
          <div className={styles.popoverHeader}>
            <span>Pomodoro de Estudio</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              aria-label="Cerrar Pomodoro"
            >
              <X size={13} />
            </button>
          </div>

          <div className={styles.modeTabs}>
            <button
              type="button"
              className={`${styles.modeTab} ${mode === 'focus' ? styles.modeTabActive : ''}`}
              onClick={() => setMode('focus')}
            >
              Enfoque
            </button>
            <button
              type="button"
              className={`${styles.modeTab} ${mode === 'break' ? styles.modeTabActive : ''}`}
              onClick={() => setMode('break')}
            >
              Descanso
            </button>
          </div>

          <div className={styles.timerDisplay}>{formatMMSS(secondsLeft)}</div>

          <div className={styles.presetRow}>
            <button
              type="button"
              className={`${styles.presetBtn} ${preset === '25/5' ? styles.presetBtnActive : ''}`}
              onClick={() => setPreset('25/5')}
            >
              25 / 5 min
            </button>
            <button
              type="button"
              className={`${styles.presetBtn} ${preset === '50/10' ? styles.presetBtnActive : ''}`}
              onClick={() => setPreset('50/10')}
            >
              50 / 10 min
            </button>
          </div>

          <select
            className={styles.selectMateria}
            value={materiaId}
            onChange={(e) => {
              const id = e.target.value;
              const found = materias.find((m) => m.id === id);
              setTargetMateria(id, found?.nombre || 'Estudio General');
            }}
            aria-label="Materia para registrar sesión"
          >
            <option value="">Estudio General</option>
            {materias.map((m) => (
              <option key={m.id} value={m.id}>
                {m.codigo ? `${m.codigo} · ` : ''}{m.nombre}
              </option>
            ))}
          </select>

          <div className={styles.controlsRow}>
            <button type="button" className={styles.primaryCtrlBtn} onClick={toggleRunning}>
              {isRunning ? <Pause size={13} /> : <Play size={13} />}
              <span>{isRunning ? 'Pausar' : 'Iniciar'}</span>
            </button>
            <button
              type="button"
              className={styles.iconCtrlBtn}
              onClick={resetTimer}
              title="Reiniciar temporizador"
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PomodoroWidget;
