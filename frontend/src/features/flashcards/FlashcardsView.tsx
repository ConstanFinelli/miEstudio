import React, { useState, useEffect, useCallback } from 'react';
import styles from './FlashcardsView.module.css';
import katex from 'katex';
import { Layers, RotateCw, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import {
  flashcardsService,
  type FlashcardSRS,
  type FlashcardStats,
} from '../../services';
import { useMaterias } from '../../hooks';

const renderMathText = (text: string): React.ReactNode => {
  const parts = text.split(/(\$[^$]+\$)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const formula = part.slice(1, -1);
      try {
        return (
          <span
            key={idx}
            dangerouslySetInnerHTML={{
              __html: katex.renderToString(formula, { throwOnError: false }),
            }}
          />
        );
      } catch {
        return <code key={idx}>{formula}</code>;
      }
    }
    return <span key={idx}>{part}</span>;
  });
};

export const FlashcardsView: React.FC = () => {
  const { materias } = useMaterias();
  const [activeTab, setActiveTab] = useState<'due' | 'all'>('due');
  const [selectedMateriaId, setSelectedMateriaId] = useState<string>('');
  const [dueCards, setDueCards] = useState<FlashcardSRS[]>([]);
  const [allCards, setAllCards] = useState<FlashcardSRS[]>([]);
  const [stats, setStats] = useState<FlashcardStats>({ total: 0, due_today: 0, mastered: 0 });
  const [isFlipped, setIsFlipped] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newMateriaId, setNewMateriaId] = useState('');
  const [newFrente, setNewFrente] = useState('');
  const [newDorso, setNewDorso] = useState('');
  const [newCategoria, setNewCategoria] = useState('');

  const loadData = useCallback(async () => {
    try {
      const matParam = selectedMateriaId || undefined;
      const [due, all, st] = await Promise.all([
        flashcardsService.getDue(matParam),
        flashcardsService.getAll(matParam),
        flashcardsService.getStats(),
      ]);
      setDueCards(due);
      setAllCards(all);
      setStats(st);
    } catch (err) {
      console.error('Error cargando flashcards SRS:', err);
    }
  }, [selectedMateriaId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!newMateriaId && materias.length > 0) {
      setNewMateriaId(materias[0].id);
    }
  }, [materias, newMateriaId]);

  const currentCard = dueCards[0] || null;

  const handleReview = useCallback(
    async (quality: 0 | 1 | 2 | 3) => {
      if (!currentCard) return;
      try {
        await flashcardsService.review(currentCard.id, quality);
        setIsFlipped(false);
        await loadData();
      } catch (err) {
        console.error('Error al calificar flashcard:', err);
      }
    },
    [currentCard, loadData]
  );

  // Atajos de teclado: Espacio voltea, 1-4 califica
  useEffect(() => {
    if (activeTab !== 'due' || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (isFlipped) {
        if (e.key === '1') void handleReview(0);
        if (e.key === '2') void handleReview(1);
        if (e.key === '3') void handleReview(2);
        if (e.key === '4') void handleReview(3);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, currentCard, isFlipped, handleReview]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMateriaId || !newFrente.trim() || !newDorso.trim()) return;
    await flashcardsService.create({
      materia_id: newMateriaId,
      frente: newFrente.trim(),
      dorso: newDorso.trim(),
      categoria: newCategoria.trim(),
      dificultad: 'MEDIA',
    });
    setNewFrente('');
    setNewDorso('');
    setNewCategoria('');
    setIsCreating(false);
    await loadData();
  };

  const handleDelete = async (id: string) => {
    await flashcardsService.delete(id);
    await loadData();
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Repaso Espaciado (SRS)</h1>
          <p className={styles.subtitle}>
            Tarjetas de estudio activo con algoritmo SM-2. Guardalas desde el Copiloto IA o crealas manualmente.
          </p>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statBox}>
            <span className={styles.statLabel}>Pendientes Hoy</span>
            <span className={styles.statVal} style={{ color: 'var(--primary)' }}>
              {stats.due_today}
            </span>
          </div>
          <div className={styles.statBox}>
            <span className={styles.statLabel}>Dominadas (≥7d)</span>
            <span className={styles.statVal} style={{ color: '#10b981' }}>
              {stats.mastered}
            </span>
          </div>
          <div className={styles.statBox}>
            <span className={styles.statLabel}>Total Mazo</span>
            <span className={styles.statVal}>{stats.total}</span>
          </div>
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.tabs}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'due' ? styles.tabBtnActive : ''}`}
            onClick={() => {
              setActiveTab('due');
              setIsFlipped(false);
            }}
          >
            Repasar Hoy ({dueCards.length})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('all')}
          >
            Todas las Tarjetas ({allCards.length})
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <select
            className={styles.selectFilter}
            value={selectedMateriaId}
            onChange={(e) => setSelectedMateriaId(e.target.value)}
          >
            <option value="">Todas las materias</option>
            {materias.map((m) => (
              <option key={m.id} value={m.id}>
                {m.codigo ? `${m.codigo} · ` : ''}{m.nombre}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => setIsCreating((c) => !c)}
          >
            <Plus size={14} />
            <span>Nueva Tarjeta</span>
          </button>
        </div>
      </div>

      {isCreating && (
        <form className={styles.createForm} onSubmit={handleCreate}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <select
              className={styles.input}
              value={newMateriaId}
              onChange={(e) => setNewMateriaId(e.target.value)}
              required
            >
              {materias.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
            <input
              type="text"
              className={styles.input}
              placeholder="Unidad / Tema (opcional)"
              value={newCategoria}
              onChange={(e) => setNewCategoria(e.target.value)}
            />
          </div>
          <textarea
            className={styles.textarea}
            rows={2}
            placeholder="Frente: Pregunta o concepto (soporta $LaTeX$)"
            value={newFrente}
            onChange={(e) => setNewFrente(e.target.value)}
            required
          />
          <textarea
            className={styles.textarea}
            rows={2}
            placeholder="Dorso: Respuesta o demostración"
            value={newDorso}
            onChange={(e) => setNewDorso(e.target.value)}
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              className={styles.tabBtn}
              onClick={() => setIsCreating(false)}
            >
              Cancelar
            </button>
            <button type="submit" className={styles.btnPrimary}>
              Guardar Tarjeta
            </button>
          </div>
        </form>
      )}

      {activeTab === 'due' ? (
        currentCard ? (
          <div className={styles.reviewStage}>
            <div
              className={styles.flashcard}
              onClick={() => setIsFlipped((f) => !f)}
              role="button"
              tabIndex={0}
            >
              <div className={styles.cardMeta}>
                <span>
                  {currentCard.materia_nombre || 'Materia'}
                  {currentCard.categoria ? ` · ${currentCard.categoria}` : ''}
                </span>
                <span>
                  {isFlipped ? 'RESPUESTA' : 'PREGUNTA'} · Quedan {dueCards.length}
                </span>
              </div>

              <div className={styles.cardText}>
                {renderMathText(isFlipped ? currentCard.dorso : currentCard.frente)}
              </div>

              <div className={styles.cardHint}>
                <RotateCw size={12} />
                <span>
                  {isFlipped
                    ? 'Calificá tu recuerdo abajo (teclas 1–4)'
                    : 'Clic o Espacio para ver la respuesta'}
                </span>
              </div>
            </div>

            {isFlipped && (
              <div className={styles.ratingRow}>
                <button
                  type="button"
                  className={styles.rateBtn}
                  onClick={() => void handleReview(0)}
                >
                  <span style={{ color: '#ef4444' }}>1 · Otra vez</span>
                  <span className={styles.rateSub}>Reiniciar (1d)</span>
                </button>
                <button
                  type="button"
                  className={styles.rateBtn}
                  onClick={() => void handleReview(1)}
                >
                  <span style={{ color: '#f59e0b' }}>2 · Difícil</span>
                  <span className={styles.rateSub}>Corto plazo</span>
                </button>
                <button
                  type="button"
                  className={styles.rateBtn}
                  onClick={() => void handleReview(2)}
                >
                  <span style={{ color: 'var(--primary)' }}>3 · Bien</span>
                  <span className={styles.rateSub}>Intervalo normal</span>
                </button>
                <button
                  type="button"
                  className={styles.rateBtn}
                  onClick={() => void handleReview(3)}
                >
                  <span style={{ color: '#10b981' }}>4 · Fácil</span>
                  <span className={styles.rateSub}>Intervalo largo</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className={styles.emptyBox}>
            <CheckCircle2 size={32} color="#10b981" style={{ margin: '0 auto 10px' }} />
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '6px' }}>
              ¡Estás al día con tu repaso!
            </h3>
            <p style={{ fontSize: '13px' }}>
              No tenés tarjetas pendientes para hoy. Generá más flashcards desde tus PDFs con el Copiloto IA o creá una tarjeta nueva.
            </p>
          </div>
        )
      ) : allCards.length === 0 ? (
        <div className={styles.emptyBox}>
          <Layers size={28} style={{ margin: '0 auto 8px' }} />
          <p>Todavía no guardaste ninguna flashcard en tu mazo SRS.</p>
        </div>
      ) : (
        <div className={styles.cardsGrid}>
          {allCards.map((c) => (
            <div key={c.id} className={styles.miniCard}>
              <div className={styles.cardMeta}>
                <span>{c.materia_nombre || c.categoria || 'Tarjeta'}</span>
                <button
                  type="button"
                  onClick={() => void handleDelete(c.id)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                  title="Eliminar tarjeta"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                {c.frente}
              </strong>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
                {c.dorso}
              </p>
              <div className={styles.cardMeta} style={{ marginTop: 'auto', paddingTop: '6px' }}>
                <span>Intervalo: {c.interval_days}d</span>
                <span>
                  Próximo: {new Date(c.next_review_at).toLocaleDateString('es-AR')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FlashcardsView;
