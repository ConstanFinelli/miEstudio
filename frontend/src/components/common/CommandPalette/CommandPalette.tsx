import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './CommandPalette.module.css';
import {
  Search,
  BookOpen,
  FileText,
  File,
  Calendar,
  PlusCircle,
  Layers,
  TrendingUp,
  Loader2,
} from 'lucide-react';
import { searchService, type GlobalSearchResponse } from '../../../services';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNoteModal?: () => void;
  onOpenEvaluationModal?: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onOpenNoteModal,
  onOpenEvaluationModal,
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults(null);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    const q = query.trim();
    if (!isOpen || q.length < 2) {
      setResults(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchService.search(q);
        setResults(res);
      } catch {
        setResults(null);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query, isOpen]);

  if (!isOpen) return null;

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const hasResults =
    results &&
    (results.materias.length > 0 ||
      results.apuntes.length > 0 ||
      results.materiales.length > 0 ||
      results.evaluaciones.length > 0);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.palette} onClick={(e) => e.stopPropagation()}>
        <div className={styles.searchBar}>
          <Search size={16} color="var(--text-muted)" />
          <input
            ref={inputRef}
            type="text"
            className={styles.searchInput}
            placeholder="Buscar materias, apuntes, PDFs, exámenes o acciones..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {isLoading && <Loader2 size={14} className="animate-spin" color="var(--primary)" />}
          <span className={styles.escBadge} onClick={onClose}>
            ESC
          </span>
        </div>

        <div className={styles.resultsBody}>
          {query.trim().length < 2 ? (
            <div>
              <div className={styles.groupTitle}>Acciones rápidas</div>
              <button
                type="button"
                className={styles.itemBtn}
                onClick={() => {
                  onClose();
                  onOpenNoteModal?.();
                }}
              >
                <div className={styles.itemLeft}>
                  <PlusCircle size={14} color="var(--primary)" />
                  <span className={styles.itemTitle}>Crear nuevo apunte Markdown</span>
                </div>
                <span className={styles.itemMeta}>ACCIÓN</span>
              </button>
              <button
                type="button"
                className={styles.itemBtn}
                onClick={() => {
                  onClose();
                  onOpenEvaluationModal?.();
                }}
              >
                <div className={styles.itemLeft}>
                  <Calendar size={14} color="var(--emerald)" />
                  <span className={styles.itemTitle}>Registrar nueva evaluación / examen</span>
                </div>
                <span className={styles.itemMeta}>ACCIÓN</span>
              </button>
              <button type="button" className={styles.itemBtn} onClick={() => go('/repaso')}>
                <div className={styles.itemLeft}>
                  <Layers size={14} color="#a855f7" />
                  <span className={styles.itemTitle}>Ir a Repaso Espaciado (SRS)</span>
                </div>
                <span className={styles.itemMeta}>VISTA</span>
              </button>
              <button type="button" className={styles.itemBtn} onClick={() => go('/progreso')}>
                <div className={styles.itemLeft}>
                  <TrendingUp size={14} color="#f59e0b" />
                  <span className={styles.itemTitle}>Ver Progreso y Horas de Estudio</span>
                </div>
                <span className={styles.itemMeta}>VISTA</span>
              </button>
            </div>
          ) : !isLoading && !hasResults ? (
            <div className={styles.emptyMsg}>No encontramos coincidencias para "{query.trim()}".</div>
          ) : (
            results && (
              <>
                {results.materias.length > 0 && (
                  <div>
                    <div className={styles.groupTitle}>Materias</div>
                    {results.materias.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={styles.itemBtn}
                        onClick={() => go(`/materias?materiaId=${encodeURIComponent(m.id)}`)}
                      >
                        <div className={styles.itemLeft}>
                          <BookOpen size={14} color="var(--primary)" />
                          <span className={styles.itemTitle}>
                            {m.codigo ? `${m.codigo} · ` : ''}{m.nombre}
                          </span>
                        </div>
                        <span className={styles.itemMeta}>{m.estado || 'MATERIA'}</span>
                      </button>
                    ))}
                  </div>
                )}

                {results.apuntes.length > 0 && (
                  <div>
                    <div className={styles.groupTitle}>Apuntes</div>
                    {results.apuntes.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        className={styles.itemBtn}
                        onClick={() => go(`/apuntes?noteId=${encodeURIComponent(a.id)}`)}
                      >
                        <div className={styles.itemLeft}>
                          <FileText size={14} color="var(--emerald)" />
                          <span className={styles.itemTitle}>{a.titulo}</span>
                        </div>
                        <span className={styles.itemMeta}>{a.materia_nombre || a.carpeta || 'APUNTE'}</span>
                      </button>
                    ))}
                  </div>
                )}

                {results.materiales.length > 0 && (
                  <div>
                    <div className={styles.groupTitle}>Materiales PDF</div>
                    {results.materiales.map((mat) => (
                      <button
                        key={mat.id}
                        type="button"
                        className={styles.itemBtn}
                        onClick={() => go(`/materias?materiaId=${encodeURIComponent(mat.materia_id)}`)}
                      >
                        <div className={styles.itemLeft}>
                          <File size={14} color="#f59e0b" />
                          <span className={styles.itemTitle}>{mat.titulo}</span>
                        </div>
                        <span className={styles.itemMeta}>{mat.categoria || 'PDF'}</span>
                      </button>
                    ))}
                  </div>
                )}

                {results.evaluaciones.length > 0 && (
                  <div>
                    <div className={styles.groupTitle}>Evaluaciones y Temarios</div>
                    {results.evaluaciones.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        className={styles.itemBtn}
                        onClick={() => go(`/materias?materiaId=${encodeURIComponent(ev.materia_id)}`)}
                      >
                        <div className={styles.itemLeft}>
                          <Calendar size={14} color="#ec4899" />
                          <span className={styles.itemTitle}>{ev.titulo}</span>
                        </div>
                        <span className={styles.itemMeta}>{ev.tipo || 'EVALUACIÓN'}</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
