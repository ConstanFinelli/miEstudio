import React, { useState, useRef, useEffect } from "react";
import styles from "./NoteEditorHeader.module.css";
import {
  Eye,
  Code,
  Columns,
  BookOpen,
  Trash2,
  Pencil,
  Sparkles,
  Download,
  ChevronDown,
  FileText,
  FileCode,
  Printer,
  Archive,
  CheckCircle2,
  Check,
} from "lucide-react";
import type { ApunteNota } from "../../../../types/academic";
import {
  exportSingleNote,
  exportSingleNoteAsPdf,
  exportSingleNoteDirectPdf,
  exportMateriaNotesZip,
} from "../../../../utils";

interface NoteEditorHeaderProps {
  activeNote: ApunteNota | null;
  materiaNotes?: ApunteNota[];
  materiaCodigo?: string;
  viewMode: "render" | "markdown" | "split";
  onViewModeChange: (mode: "render" | "markdown" | "split") => void;
  showPdfSplit: boolean;
  onToggleSplit: () => void;
  showAiPane?: boolean;
  onToggleAiPane?: () => void;
  onDeleteNote?: (id: string, titulo: string) => void;
  onRenameNote?: (id: string, currentTitulo: string) => void;
  onToggleLeido?: () => void;
  saveStatus?: "idle" | "saving" | "saved" | "error";
}

export const NoteEditorHeader: React.FC<NoteEditorHeaderProps> = ({
  activeNote,
  materiaNotes = [],
  materiaCodigo,
  viewMode,
  onViewModeChange,
  showPdfSplit,
  onToggleSplit,
  showAiPane,
  onToggleAiPane,
  onDeleteNote,
  onRenameNote,
  onToggleLeido,
  saveStatus = "idle",
}) => {
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  const hasActiveNote = Boolean(activeNote && activeNote.id !== "nota-default");

  // Close export dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setIsExportMenuOpen(false);
      }
    };
    if (isExportMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isExportMenuOpen]);

  return (
    <header className={styles.editorTopBar}>
      <div className={styles.editorBreadcrumbs}>
        <span>Notas</span>
        <span>/</span>
        <span title={activeNote?.materiaNombre || "Apuntes"}>
          {materiaCodigo ||
            activeNote?.materiaCodigo ||
            activeNote?.materiaNombre ||
            "Apuntes"}
        </span>
        {activeNote?.evaluacionNombre && (
          <>
            <span>/</span>
            <span className={styles.parcialBadge}>
              {activeNote.evaluacionNombre}
            </span>
          </>
        )}
        {activeNote?.carpeta && (
          <>
            <span>/</span>
            <span>{activeNote.carpeta}</span>
          </>
        )}
        {hasActiveNote && activeNote && (
          <>
            <span>/</span>
            <button
              type="button"
              className={styles.breadcrumbTitleBtn}
              onClick={() => onRenameNote?.(activeNote.id, activeNote.titulo)}
              title={`Clic para cambiar el nombre a "${activeNote.titulo}"`}
            >
              <span className={styles.breadcrumbTitleText}>{activeNote.titulo}</span>
              <Pencil size={10} className={styles.pencilIcon} />
            </button>
          </>
        )}
        {hasActiveNote && saveStatus !== "idle" && (
          <span
            style={{
              fontSize: "10px",
              fontFamily: "var(--font-mono)",
              padding: "1px 6px",
              borderRadius: "4px",
              marginLeft: "4px",
              color:
                saveStatus === "error"
                  ? "var(--red)"
                  : saveStatus === "saving"
                  ? "var(--text-muted)"
                  : "#10b981",
              backgroundColor:
                saveStatus === "saved" ? "rgba(16, 185, 129, 0.1)" : "var(--surface-2)",
              whiteSpace: "nowrap",
            }}
          >
            {saveStatus === "saving"
              ? "Guardando..."
              : saveStatus === "saved"
              ? "Guardado ✓"
              : "Error al guardar"}
          </span>
        )}
      </div>

      <div className={styles.editorActionsRight}>
        {/* View Mode Toggle */}
        <div className={styles.viewModeToggle}>
          <button
            className={`${styles.viewModeBtn} ${viewMode === "render" ? styles.viewModeBtnActive : ""}`}
            onClick={() => onViewModeChange("render")}
          >
            <Eye size={12} />
            <span>Render</span>
          </button>
          <button
            className={`${styles.viewModeBtn} ${viewMode === "markdown" ? styles.viewModeBtnActive : ""}`}
            onClick={() => onViewModeChange("markdown")}
          >
            <Code size={12} />
            <span>Markdown</span>
          </button>
          <button
            className={`${styles.viewModeBtn} ${viewMode === "split" ? styles.viewModeBtnActive : ""}`}
            onClick={() => onViewModeChange("split")}
          >
            <Columns size={12} />
            <span>Split</span>
          </button>
        </div>

        {/* Mark as read toggle button */}
        {onToggleLeido && hasActiveNote && (
          <button
            type="button"
            className={`${styles.btnMarkRead} ${activeNote?.leido ? styles.btnMarkReadActive : ""}`}
            onClick={onToggleLeido}
            title={
              activeNote?.leido
                ? "Apunte marcado como leído. Clic para marcar como pendiente de lectura."
                : "Marcar este apunte como ya leído"
            }
          >
            {activeNote?.leido ? (
              <>
                <CheckCircle2 size={13} color="#10b981" />
                <span>Leído</span>
              </>
            ) : (
              <>
                <Check size={13} />
                <span>Marcar leído</span>
              </>
            )}
          </button>
        )}

        {/* AI Copilot Mode Toggle Button */}
        {onToggleAiPane && (
          <button
            type="button"
            className={`${styles.btnAiCopilot} ${showAiPane ? styles.btnAiCopilotActive : ""}`}
            onClick={onToggleAiPane}
            title={
              showAiPane
                ? "Cerrar Copiloto IA"
                : "Abrir Copiloto IA (Chat, Resúmenes, Flashcards y Quiz de Materiales PDF)"
            }
          >
            <Sparkles size={12} />
            <span>{showAiPane ? "Cerrar IA" : "Copiloto IA"}</span>
          </button>
        )}

        {/* Export Notes Dropdown */}
        <div className={styles.exportContainer} ref={exportMenuRef}>
          <button
            type="button"
            className={styles.btnExport}
            onClick={() => setIsExportMenuOpen((prev) => !prev)}
            disabled={!hasActiveNote}
            title="Exportar notas (apunte individual o materia completa)"
          >
            <Download size={12} />
            <span>Exportar</span>
            <ChevronDown size={11} style={{ opacity: 0.6 }} />
          </button>

          {isExportMenuOpen && (
            <div className={styles.exportMenu}>
              {/* Opción 1: Descargar en PDF */}
              <button
                type="button"
                className={styles.exportMenuItem}
                onClick={async () => {
                  if (activeNote) {
                    setIsExportMenuOpen(false);
                    await exportSingleNoteDirectPdf(activeNote);
                  }
                }}
              >
                <div className={styles.exportMenuIcon}>
                  <FileText size={14} color="var(--primary)" />
                </div>
                <div className={styles.exportMenuText}>
                  <span className={styles.exportMenuTitle}>
                    Descargar apunte en PDF
                  </span>
                  <span className={styles.exportMenuDesc}>
                    Documento PDF (.pdf) listo para estudiar
                  </span>
                </div>
              </button>

              {/* Opción 2: Imprimir o Guardar como PDF Vectorial */}
              <button
                type="button"
                className={styles.exportMenuItem}
                onClick={async () => {
                  if (activeNote) {
                    setIsExportMenuOpen(false);
                    await exportSingleNoteAsPdf(activeNote);
                  }
                }}
              >
                <div className={styles.exportMenuIcon}>
                  <Printer size={14} color="#8b5cf6" />
                </div>
                <div className={styles.exportMenuText}>
                  <span className={styles.exportMenuTitle}>
                    Imprimir / Vector PDF
                  </span>
                  <span className={styles.exportMenuDesc}>
                    Abre diálogo nativo de impresión
                  </span>
                </div>
              </button>

              {/* Opción 3: Descargar en Markdown */}
              <button
                type="button"
                className={styles.exportMenuItem}
                onClick={() => {
                  if (activeNote) {
                    exportSingleNote(activeNote);
                  }
                  setIsExportMenuOpen(false);
                }}
              >
                <div className={styles.exportMenuIcon}>
                  <FileCode size={14} color="var(--text-secondary)" />
                </div>
                <div className={styles.exportMenuText}>
                  <span className={styles.exportMenuTitle}>
                    Descargar Markdown
                  </span>
                  <span className={styles.exportMenuDesc}>
                    Archivo fuente (.md) para Obsidian
                  </span>
                </div>
              </button>

              {materiaNotes && materiaNotes.length > 0 && (
                <button
                  type="button"
                  className={styles.exportMenuItem}
                  onClick={async () => {
                    if (activeNote) {
                      setIsExportMenuOpen(false);
                      await exportMateriaNotesZip(
                        activeNote.materiaNombre || "Materia",
                        materiaNotes,
                      );
                    }
                  }}
                >
                  <div className={styles.exportMenuIcon}>
                    <Archive size={14} color="var(--emerald)" />
                  </div>
                  <div className={styles.exportMenuText}>
                    <span className={styles.exportMenuTitle}>
                      Descargar materia ({materiaNotes.length} notas)
                    </span>
                    <span className={styles.exportMenuDesc}>
                      Paquete comprimido (.zip con PDFs y .md)
                    </span>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Split PDF Mode Toggle Button */}
        <button
          className={`${styles.btnNewFolder} ${showPdfSplit ? styles.viewModeBtnActive : ""}`}
          onClick={onToggleSplit}
          title="Abrir visor de material PDF lado a lado con notas (auto-colapsa barras laterales para máxima amplitud)"
        >
          <BookOpen size={12} />
          <span>{showPdfSplit ? "Cerrar PDF" : "Ver PDF"}</span>
        </button>

        {hasActiveNote && onRenameNote && activeNote && (
          <button
            type="button"
            className={styles.btnNewFolder}
            style={{ width: "auto", padding: "4px 8px" }}
            onClick={() => onRenameNote(activeNote.id, activeNote.titulo)}
            title={`Cambiar nombre del apunte actual ("${activeNote.titulo}")`}
          >
            <Pencil size={12} />
            <span>Renombrar</span>
          </button>
        )}

        {activeNote && onDeleteNote && (
          <button
            className={`${styles.btnNewFolder} ${styles.btnDangerAction}`}
            style={{ width: "auto", padding: "4px 8px" }}
            onClick={() => onDeleteNote(activeNote.id, activeNote.titulo)}
            title={`Eliminar "${activeNote.titulo}"`}
          >
            <Trash2 size={12} />
            <span>Eliminar</span>
          </button>
        )}
      </div>
    </header>
  );
};

export default NoteEditorHeader;
