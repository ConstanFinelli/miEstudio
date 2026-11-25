import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { studyService } from '../services';

export type PomodoroMode = 'focus' | 'break';
export type PomodoroPreset = '25/5' | '50/10';

interface PomodoroContextType {
  mode: PomodoroMode;
  preset: PomodoroPreset;
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  materiaId: string;
  materiaNombre: string;
  toggleRunning: () => void;
  resetTimer: () => void;
  setPreset: (preset: PomodoroPreset) => void;
  setMode: (mode: PomodoroMode) => void;
  setTargetMateria: (id: string, nombre: string) => void;
}

const PomodoroContext = createContext<PomodoroContextType | undefined>(undefined);

const PRESET_DURATIONS: Record<PomodoroPreset, { focus: number; break: number }> = {
  '25/5': { focus: 25 * 60, break: 5 * 60 },
  '50/10': { focus: 50 * 60, break: 10 * 60 },
};

const playGentleChime = () => {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.52);
    });
  } catch {
    // Ignorar si AudioContext no está disponible
  }
};

export const PomodoroProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preset, setPresetState] = useState<PomodoroPreset>('25/5');
  const [mode, setModeState] = useState<PomodoroMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(PRESET_DURATIONS['25/5'].focus);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [materiaId, setMateriaId] = useState<string>('');
  const [materiaNombre, setMateriaNombre] = useState<string>('Estudio General');

  const modeRef = useRef(mode);
  const presetRef = useRef(preset);
  const materiaIdRef = useRef(materiaId);
  const materiaNombreRef = useRef(materiaNombre);

  modeRef.current = mode;
  presetRef.current = preset;
  materiaIdRef.current = materiaId;
  materiaNombreRef.current = materiaNombre;

  const totalSeconds = PRESET_DURATIONS[preset][mode];

  const handlePhaseComplete = useCallback(async () => {
    playGentleChime();
    const currentMode = modeRef.current;
    const currentPreset = presetRef.current;

    if (currentMode === 'focus') {
      const durationMins = PRESET_DURATIONS[currentPreset].focus / 60;
      try {
        await studyService.createSession({
          materia_id: materiaIdRef.current || undefined,
          materia_nombre: materiaNombreRef.current || 'Estudio General',
          duracion_minutos: durationMins,
          tipo: 'POMODORO',
          completada: true,
        });
        window.dispatchEvent(new CustomEvent('study:updated'));
      } catch (err) {
        console.warn('[Pomodoro] No se pudo registrar la sesión de estudio:', err);
      }
      setModeState('break');
      setSecondsLeft(PRESET_DURATIONS[currentPreset].break);
    } else {
      setModeState('focus');
      setSecondsLeft(PRESET_DURATIONS[currentPreset].focus);
    }
    setIsRunning(false);
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          void handlePhaseComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, handlePhaseComplete]);

  const toggleRunning = () => setIsRunning((r) => !r);

  const resetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(PRESET_DURATIONS[preset][mode]);
  };

  const setPreset = (nextPreset: PomodoroPreset) => {
    setIsRunning(false);
    setPresetState(nextPreset);
    setSecondsLeft(PRESET_DURATIONS[nextPreset][mode]);
  };

  const setMode = (nextMode: PomodoroMode) => {
    setIsRunning(false);
    setModeState(nextMode);
    setSecondsLeft(PRESET_DURATIONS[preset][nextMode]);
  };

  const setTargetMateria = (id: string, nombre: string) => {
    setMateriaId(id);
    setMateriaNombre(nombre || 'Estudio General');
  };

  return (
    <PomodoroContext.Provider
      value={{
        mode,
        preset,
        secondsLeft,
        totalSeconds,
        isRunning,
        materiaId,
        materiaNombre,
        toggleRunning,
        resetTimer,
        setPreset,
        setMode,
        setTargetMateria,
      }}
    >
      {children}
    </PomodoroContext.Provider>
  );
};

export const usePomodoro = (): PomodoroContextType => {
  const ctx = useContext(PomodoroContext);
  if (!ctx) {
    throw new Error('usePomodoro debe usarse dentro de un PomodoroProvider');
  }
  return ctx;
};
