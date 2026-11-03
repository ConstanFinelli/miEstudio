import React, { useState, useEffect, useRef } from 'react';
import styles from './RenameNoteModal.module.css';
import { X, FileText, Check, Loader2, AlertCircle } from 'lucide-react';

interface RenameNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  note: { id: string; titulo: string; materiaNombre?: string } | null;
  onRename: (id: string, newTitulo: string) => Promise<void> | void;
}

export const RenameNoteModal: React.FC<RenameNoteModalProps> = ({
  isOpen,
  onClose,
  note,
  onRename,
}) => {
  const [titulo, setTitulo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (note && isOpen) {
      setTitulo(note.titulo || '');
      setErrorMessage(null);
      // Auto-focus and select text for effortless renaming
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.select();
        }
      }, 50);
    }
  }, [note, isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !note) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titulo.trim();
    if (!cleanTitle) {
      setErrorMessage('El nombre del apunte no puede estar vacío.');
      return;
    }

    if (cleanTitle === note.titulo.trim()) {
      onClose();
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      await onRename(note.id, cleanTitle);
      onClose();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Error al renombrar el apunte.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={isSubmitting ? undefined : onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Top bar */}
        <div className={styles.topBar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>● APUNTES / CAMBIAR NOMBRE</span>
            <span className={styles.tagBadge}>RENOMBRAR</span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            disabled={isSubmitting}
            title="Cerrar (Esc)"
          >
            <span>ESC</span>
            <X size={14} />
          </button>
        </div>

        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Renombrar Apunte</h2>
          <p className={styles.subtitle}>
            El nuevo nombre se actualizará en tus notas, la barra de navegación y se utilizará al exportar el apunte a PDF o Markdown.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className={styles.form}>
          {note.materiaNombre && (
            <div className={styles.noteMetaBanner}>
              <FileText size={16} color="var(--primary)" />
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Materia: </span>
                <strong style={{ color: 'var(--text-primary)' }}>{note.materiaNombre}</strong>
              </div>
            </div>
          )}

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="note-title-input">
              <span>Nombre del Apunte *</span>
              <span style={{ color: 'var(--text-dim)', fontWeight: 400 }}>
                {titulo.length}/255
              </span>
            </label>
            <input
              id="note-title-input"
              ref={inputRef}
              type="text"
              className={styles.input}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Unidad 2 - Protocolos de Transporte"
              maxLength={255}
              disabled={isSubmitting}
              autoComplete="off"
            />
            <span className={styles.fieldHint}>
              Tip: Presiona Enter para guardar o Escape para cancelar.
            </span>
          </div>

          {errorMessage && (
            <div className={styles.errorBanner}>
              <AlertCircle size={14} />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.btnCancel}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={styles.btnSubmit}
              disabled={isSubmitting || !titulo.trim()}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Check size={13} />
                  <span>Guardar Nombre</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RenameNoteModal;

