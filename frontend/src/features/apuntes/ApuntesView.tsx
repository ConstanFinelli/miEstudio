import React, { useState, useMemo, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import styles from "./ApuntesView.module.css";
import type { ApunteNota } from "../../types/academic";
import { useApuntes, useMateriales, useMaterias } from "../../hooks";
import { useLayout } from "../../context";
import {
  FoldersSidebar,
  NotesListSidebar,
  NoteEditorHeader,
  FormattingToolbar,
  NoteReaderContent,
  SplitPdfViewerPane,
  AiCopilotPane,
  InsertImageModal,
} from "./components";
import {
  UploadMaterialModal,
  DeleteConfirmModal,
  RenameNoteModal,
} from "../../components/modals";

interface ApuntesViewProps {
  onOpenNoteModal: (materiaId?: string) => void;
}

export const ApuntesView: React.FC<ApuntesViewProps> = ({
  onOpenNoteModal,
}) => {
  const { materias } = useMaterias();
  const {
    apuntes,
    selectedApunte,
    setSelectedApunte,
    updateApunte,
    deleteApunte,
    toggleLeido,
  } = useApuntes();
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [selectedSubFolder, setSelectedSubFolder] = useState<string | null>(
    null,
  );
  const [viewMode, setViewMode] = useState<"render" | "markdown" | "split">(
    "split",
  );
  const [showPdfSplit, setShowPdfSplit] = useState(false);
  const [showAiPane, setShowAiPane] = useState(false);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>("");
  const [isFoldersCollapsed, setIsFoldersCollapsed] = useState(false);
  const [isNotesListCollapsed, setIsNotesListCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isUploadPdfModalOpen, setIsUploadPdfModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<{
    id: string;
    titulo: string;
  } | null>(null);
  const [isDeletingNote, setIsDeletingNote] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [mobilePane, setMobilePane] = useState<"folders" | "list" | "editor">("editor");
  const [searchParams] = useSearchParams();
  const noteIdParam = searchParams.get("noteId");

  useEffect(() => {
    if (noteIdParam && apuntes.length > 0) {
      const target = apuntes.find((a) => a.id === noteIdParam);
      if (target) {
        setSelectedApunte(target);
        setMobilePane("editor");
      }
    }
  }, [noteIdParam, apuntes, setSelectedApunte]);

  const [noteToRename, setNoteToRename] = useState<{
    id: string;
    titulo: string;
    materiaNombre?: string;
  } | null>(null);

  const { isSidebarCollapsed, setIsSidebarCollapsed } = useLayout();
  const wasNavAutoCollapsedRef = useRef(false);

  const filteredNotes = useMemo(() => {
    return apuntes.filter((n) => {
      if (selectedFolder) {
        const mat = materias.find(
          (m) => m.nombre === selectedFolder || m.id === selectedFolder
        );
        const matchesMateria =
          n.materiaNombre === selectedFolder ||
          n.materiaId === selectedFolder ||
          (mat && (n.materiaId === mat.id || n.materiaNombre === mat.nombre));
        if (!matchesMateria) return false;
      } else if (selectedYear !== null && selectedYear !== undefined) {
        const mat = materias.find(
          (m) => m.id === n.materiaId || m.nombre === n.materiaNombre,
        );
        if (selectedYear === 0) {
          if (mat && mat.anio && mat.anio > 0) return false;
        } else {
          if (!mat || mat.anio !== selectedYear) return false;
        }
      }
      if (selectedSubFolder) {
        const matchesSub =
          n.carpeta === selectedSubFolder ||
          n.evaluacionNombre === selectedSubFolder;
        if (!matchesSub) return false;
      }
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        return (
          n.titulo.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [apuntes, selectedFolder, selectedYear, selectedSubFolder, searchQuery, materias]);

  const filterLabel = useMemo(() => {
    if (selectedFolder) {
      return selectedSubFolder
        ? `${selectedFolder} / ${selectedSubFolder}`
        : selectedFolder;
    }
    if (selectedYear !== null && selectedYear !== undefined) {
      return selectedYear > 0 ? `${selectedYear}° Año` : "Otras Materias";
    }
    return undefined;
  }, [selectedFolder, selectedSubFolder, selectedYear]);

  const activeNote: ApunteNota | null =
    selectedApunte || filteredNotes[0] || apuntes[0] || null;

  const currentMateriaNotes = useMemo(() => {
    if (!activeNote) return [];
    return apuntes.filter(
      (a) =>
        (activeNote.materiaId && a.materiaId === activeNote.materiaId) ||
        (activeNote.materiaNombre &&
          a.materiaNombre === activeNote.materiaNombre),
    );
  }, [apuntes, activeNote]);

  const currentMateriaId =
    activeNote?.materiaId ||
    materias.find((m) => m.nombre === selectedFolder || m.id === selectedFolder)
      ?.id ||
    undefined;

  const currentMateriaNombre =
    activeNote?.materiaNombre ||
    materias.find((m) => m.nombre === selectedFolder || m.id === selectedFolder)
      ?.nombre ||
    undefined;

  const currentMateriaCodigo = useMemo(() => {
    if (!activeNote) return undefined;
    const mat = materias.find(
      (m) =>
        (activeNote.materiaId && m.id === activeNote.materiaId) ||
        (activeNote.materiaNombre && m.nombre === activeNote.materiaNombre),
    );
    return mat?.codigo || activeNote.materiaCodigo;
  }, [materias, activeNote]);

  const selectedMateriaId = useMemo(() => {
    if (selectedFolder) {
      const mat = materias.find(
        (m) => m.nombre === selectedFolder || m.id === selectedFolder
      );
      if (mat) return mat.id;
    }
    return activeNote?.materiaId;
  }, [selectedFolder, materias, activeNote]);

  const handleCreateNoteForCurrentFolder = () => {
    onOpenNoteModal(selectedMateriaId);
  };

  // Auto-collapse sidebars (including main navigation sidebar) when activating split mode for a spacious study layout
  const handleToggleSplit = () => {
    if (!showPdfSplit) {
      setShowPdfSplit(true);
      setIsFoldersCollapsed(true);
      setIsNotesListCollapsed(true);
      if (!isSidebarCollapsed) {
        wasNavAutoCollapsedRef.current = true;
        setIsSidebarCollapsed(true);
      }
    } else {
      setShowPdfSplit(false);
      if (!showAiPane) {
        setIsFoldersCollapsed(false);
        setIsNotesListCollapsed(false);
        if (wasNavAutoCollapsedRef.current) {
          wasNavAutoCollapsedRef.current = false;
          setIsSidebarCollapsed(false);
        }
      }
    }
  };

  const handleToggleAiPane = () => {
    if (!showAiPane) {
      setShowAiPane(true);
      setIsFoldersCollapsed(true);
      if (!isSidebarCollapsed && !showPdfSplit) {
        wasNavAutoCollapsedRef.current = true;
        setIsSidebarCollapsed(true);
      }
    } else {
      setShowAiPane(false);
      if (!showPdfSplit) {
        setIsFoldersCollapsed(false);
        if (wasNavAutoCollapsedRef.current) {
          wasNavAutoCollapsedRef.current = false;
          setIsSidebarCollapsed(false);
        }
      }
    }
  };

  const handleOpenAiWithDoc = (docId: string) => {
    setSelectedMaterialId(docId);
    setShowAiPane(true);
    setIsFoldersCollapsed(true);
    if (!isSidebarCollapsed) {
      wasNavAutoCollapsedRef.current = true;
      setIsSidebarCollapsed(true);
    }
  };

  // Restore navigation sidebar on unmount if it was auto-collapsed by split view
  useEffect(() => {
    return () => {
      if (wasNavAutoCollapsedRef.current) {
        setIsSidebarCollapsed(false);
      }
    };
  }, [setIsSidebarCollapsed]);

  // Materials hook for uploading PDFs from the split pane
  const {
    materiales,
    uploadMaterial,
    uploadBatchMaterials,
  } = useMateriales(activeNote?.materiaId);

  const existingUnits = useMemo(() => {
    return Array.from(
      new Set(
        materiales
          .map((m) => m.unidad?.trim())
          .filter((u): u is string => Boolean(u))
      )
    );
  }, [materiales]);

  // Formatting inserter callback ref
  const insertMarkdownRef = useRef<
    ((prefix: string, suffix?: string, defaultText?: string) => void) | null
  >(null);

  const handleInsertMarkdown = (
    prefix: string,
    suffix: string = "",
    defaultText: string = "",
  ) => {
    if (viewMode === "render") {
      setViewMode("split");
    }
    if (insertMarkdownRef.current) {
      insertMarkdownRef.current(prefix, suffix, defaultText);
    }
  };

  // Debounced auto-save for content updates
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleContentChange = (newContent: string) => {
    if (!activeNote) return;

    // Immediately update local note state for instant UI preview
    setSelectedApunte({ ...activeNote, contenidoMarkdown: newContent });
    setSaveStatus("saving");

    // Debounce save to backend by 700ms
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    if (savedResetTimeoutRef.current) clearTimeout(savedResetTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await updateApunte(activeNote.id, { contenidoMarkdown: newContent });
        setSaveStatus("saved");
        savedResetTimeoutRef.current = setTimeout(() => setSaveStatus("idle"), 2500);
      } catch (err) {
        console.error("Error al autoguardar apunte:", err);
        setSaveStatus("error");
      }
    }, 700);
  };

  // Drag & drop move handler between subjects / folders
  const handleMoveNote = async (
    noteId: string,
    targetMateriaId?: string,
    targetCarpeta?: string
  ) => {
    const target = apuntes.find((a) => a.id === noteId);
    if (!target) return;
    const updates: Partial<ApunteNota> = {};
    if (targetMateriaId && targetMateriaId !== target.materiaId) {
      updates.materiaId = targetMateriaId;
    }
    if (targetCarpeta && targetCarpeta !== target.carpeta) {
      updates.carpeta = targetCarpeta;
    }
    if (Object.keys(updates).length === 0) return;
    try {
      await updateApunte(noteId, updates);
    } catch (err) {
      console.error("Error moviendo apunte:", err);
    }
  };

  // Callback to append content generated by AI directly into the active note
  const handleInsertFromAi = (contentToInsert: string) => {
    if (!activeNote) return;
    const current = activeNote.contenidoMarkdown || "";
    const updated = current.trim()
      ? `${current}\n\n${contentToInsert}`
      : contentToInsert;
    handleContentChange(updated);
  };

  // Tag addition & deletion
  const handleAddTag = async (newTag: string) => {
    if (!activeNote) return;
    const currentTags = activeNote.tags || [];
    if (!currentTags.includes(newTag)) {
      const updatedTags = [...currentTags, newTag];
      await updateApunte(activeNote.id, { tags: updatedTags });
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!activeNote) return;
    const updatedTags = (activeNote.tags || []).filter(
      (t) => t !== tagToRemove,
    );
    await updateApunte(activeNote.id, { tags: updatedTags });
  };

  // Note deletion handlers
  const handleDeleteRequest = (id: string, titulo: string) => {
    setNoteToDelete({ id, titulo });
  };

  const handleConfirmDelete = async () => {
    if (!noteToDelete) return;
    try {
      setIsDeletingNote(true);
      await deleteApunte(noteToDelete.id);
      setNoteToDelete(null);
    } catch (err) {
      console.error("Error al eliminar apunte:", err);
      alert("Ocurrió un error al eliminar el apunte.");
    } finally {
      setIsDeletingNote(false);
    }
  };

  // Note renaming handlers
  const handleRenameRequest = (id: string, currentTitulo: string) => {
    const target = apuntes.find((a) => a.id === id);
    setNoteToRename({
      id,
      titulo: currentTitulo,
      materiaNombre: target?.materiaNombre || activeNote?.materiaNombre,
    });
  };

  const handleConfirmRename = async (id: string, newTitulo: string) => {
    const cleanTitle = newTitulo.trim();
    if (!cleanTitle) return;

    const target = apuntes.find((a) => a.id === id);
    let updatedContent = target?.contenidoMarkdown;
    if (target && updatedContent) {
      const escapedOld = target.titulo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const titleRegex = new RegExp(`^#\\s+${escapedOld}(\\r?\\n|$)`, "i");
      if (titleRegex.test(updatedContent.trimStart())) {
        updatedContent = updatedContent.replace(titleRegex, `# ${cleanTitle}$1`);
      }
    }

    const updates: Partial<ApunteNota> = {
      titulo: cleanTitle,
      ...(updatedContent !== target?.contenidoMarkdown
        ? { contenidoMarkdown: updatedContent }
        : {}),
    };

    await updateApunte(id, updates);
    setNoteToRename(null);
  };

  return (
    <div className={styles.container}>
      {/* Mobile responsive pane switcher */}
      <div className={styles.mobileTabBar}>
        <button
          type="button"
          className={`${styles.mobileTabBtn} ${mobilePane === "folders" ? styles.mobileTabBtnActive : ""}`}
          onClick={() => setMobilePane("folders")}
        >
          Carpetas
        </button>
        <button
          type="button"
          className={`${styles.mobileTabBtn} ${mobilePane === "list" ? styles.mobileTabBtnActive : ""}`}
          onClick={() => setMobilePane("list")}
        >
          Apuntes ({filteredNotes.length})
        </button>
        <button
          type="button"
          className={`${styles.mobileTabBtn} ${mobilePane === "editor" ? styles.mobileTabBtnActive : ""}`}
          onClick={() => setMobilePane("editor")}
        >
          Editor / Lectura
        </button>
      </div>

      {/* 1. Left Folders Column (Collapsible) */}
      <div className={mobilePane !== "folders" ? styles.mobileHidden : undefined} style={{ display: "flex", height: "100%" }}>
        <FoldersSidebar
          isCollapsed={isFoldersCollapsed}
          onToggleCollapse={setIsFoldersCollapsed}
          selectedYear={selectedYear}
          onSelectYear={setSelectedYear}
          selectedFolder={selectedFolder}
          onSelectFolder={(f) => {
            setSelectedFolder(f);
            if (window.innerWidth <= 768) setMobilePane("list");
          }}
          selectedSubFolder={selectedSubFolder}
          onSelectSubFolder={setSelectedSubFolder}
          onOpenNoteModal={handleCreateNoteForCurrentFolder}
          notes={apuntes}
          onMoveNote={handleMoveNote}
        />
      </div>

      {/* 2. Middle Notes List Column (Collapsible) */}
      <div className={mobilePane !== "list" ? styles.mobileHidden : undefined} style={{ display: "flex", height: "100%" }}>
        <NotesListSidebar
          isCollapsed={isNotesListCollapsed}
          onToggleCollapse={setIsNotesListCollapsed}
          notes={filteredNotes}
          filterLabel={filterLabel}
          activeNoteId={activeNote?.id || ""}
          onSelectNote={(id) => {
            const found = apuntes.find((a) => a.id === id);
            if (found) {
              setSelectedApunte(found);
              if (window.innerWidth <= 768) setMobilePane("editor");
            }
          }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenNoteModal={handleCreateNoteForCurrentFolder}
          onDeleteNote={handleDeleteRequest}
          onRenameNote={handleRenameRequest}
          onToggleLeido={toggleLeido}
        />
      </div>

      {/* 3. Right Editor / Visualizer Column */}
      <main className={`${styles.editorColumn} ${mobilePane !== "editor" ? styles.mobileHidden : ""}`}>
        {/* Editor Top Bar */}
        <NoteEditorHeader
          activeNote={activeNote}
          materiaNotes={currentMateriaNotes}
          materiaCodigo={currentMateriaCodigo}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          showPdfSplit={showPdfSplit}
          onToggleSplit={handleToggleSplit}
          showAiPane={showAiPane}
          onToggleAiPane={handleToggleAiPane}
          onDeleteNote={handleDeleteRequest}
          onRenameNote={handleRenameRequest}
          onToggleLeido={() => activeNote && toggleLeido(activeNote.id)}
          saveStatus={saveStatus}
        />

        {/* Formatting Toolbar */}
        <FormattingToolbar
          tags={activeNote?.tags || []}
          onInsertMarkdown={handleInsertMarkdown}
          onOpenImageModal={() => setIsImageModalOpen(true)}
          onAddTag={handleAddTag}
          onRemoveTag={handleRemoveTag}
        />

        {/* Main Document Body or Split View */}
        <div
          style={{ flex: 1, display: "flex", width: "100%", overflow: "hidden", minHeight: 0, minWidth: 0 }}
        >
          {/* Note Area */}
          <NoteReaderContent
            activeNote={activeNote}
            viewMode={viewMode}
            onOpenNoteModal={handleCreateNoteForCurrentFolder}
            onContentChange={handleContentChange}
            onRegisterInsert={(inserter) => {
              insertMarkdownRef.current = inserter;
            }}
            onRenameNote={handleRenameRequest}
          />

          {/* PDF Split-View Pane */}
          {showPdfSplit && (
            <SplitPdfViewerPane
              onClose={handleToggleSplit}
              activeMateriaId={activeNote?.materiaId}
              activeMateriaNombre={activeNote?.materiaNombre}
              selectedDocId={selectedMaterialId}
              onSelectDocId={setSelectedMaterialId}
              onOpenUploadModal={() => setIsUploadPdfModalOpen(true)}
              onOpenAiWithDoc={handleOpenAiWithDoc}
            />
          )}

          {/* AI Copilot Pane (Persistent in DOM so conversation & tab states are never lost) */}
          <AiCopilotPane
            isOpen={showAiPane}
            onClose={() => setShowAiPane(false)}
            activeNote={activeNote}
            activeMateriaId={currentMateriaId}
            activeMateriaNombre={currentMateriaNombre}
            selectedMaterialId={selectedMaterialId}
            onSelectMaterialId={setSelectedMaterialId}
            onInsertMarkdown={handleInsertFromAi}
            onOpenUploadModal={() => setIsUploadPdfModalOpen(true)}
          />
        </div>
      </main>

      {/* Modal to upload PDF right from the split viewer or copilot */}
      {isUploadPdfModalOpen && (
        <UploadMaterialModal
          isOpen={isUploadPdfModalOpen}
          onClose={() => setIsUploadPdfModalOpen(false)}
          materiaId={currentMateriaId || materias[0]?.id || ""}
          materiaNombre={
            currentMateriaNombre || materias[0]?.nombre || "Materia"
          }
          existingUnits={existingUnits}
          onUpload={async (file, titulo, categoria, unidad) => {
            const targetId = currentMateriaId || materias[0]?.id || "";
            const created = await uploadMaterial(file, titulo, categoria, targetId, unidad);
            setSelectedMaterialId(created.id);
            return created;
          }}
          onUploadBatch={async (items) => {
            const targetId = currentMateriaId || materias[0]?.id || "";
            const createdList = await uploadBatchMaterials(items, targetId);
            if (createdList[0]?.id) {
              setSelectedMaterialId(createdList[0].id);
            }
            return createdList;
          }}
          onSuccess={(created) => {
            const item = Array.isArray(created) ? created[0] : created;
            if (item && item.id) {
              setSelectedMaterialId(item.id);
            }
          }}
        />
      )}

      {/* Modal to confirm note deletion */}
      {noteToDelete && (
        <DeleteConfirmModal
          isOpen={Boolean(noteToDelete)}
          onClose={() => !isDeletingNote && setNoteToDelete(null)}
          onConfirm={handleConfirmDelete}
          itemName={noteToDelete.titulo}
          itemType="apunte"
          title="¿Eliminar apunte?"
          description="Estás a punto de eliminar este apunte. Se borrará su contenido y notas asociadas de forma permanente."
          isDeleting={isDeletingNote}
        />
      )}

      {/* Modal to rename note */}
      {noteToRename && (
        <RenameNoteModal
          isOpen={Boolean(noteToRename)}
          onClose={() => setNoteToRename(null)}
          note={noteToRename}
          onRename={handleConfirmRename}
        />
      )}

      {/* Modal to insert images (upload file or web URL) */}
      <InsertImageModal
        isOpen={isImageModalOpen}
        onClose={() => setIsImageModalOpen(false)}
        onInsert={(imageMarkdown) => handleInsertMarkdown(imageMarkdown, "", "")}
      />
    </div>
  );
};

export default ApuntesView;
