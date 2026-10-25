import React, { useState, useEffect, useRef } from 'react';
import styles from './PdfViewerModal.module.css';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  BookOpen,
  ExternalLink,
  CheckCircle2,
  Check
} from 'lucide-react';
import { getAuthenticatedFileUrl, materialesService } from '../../../services';
import { PdfDocumentViewer } from '../../common/PdfViewer';

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  pdfTitle: string;
  pdfUrl?: string;
  cantPaginas?: number;
  materialId?: string;
  initialPage?: number;
  isLeido?: boolean;
  onOpenSplitNote?: () => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  isOpen,
  onClose,
  pdfTitle,
  pdfUrl,
  cantPaginas,
  materialId,
  initialPage = 1,
  isLeido = false,
  onOpenSplitNote
}) => {
  const safeInitialPage = Math.max(1, initialPage || 1);
  const [page, setPage] = useState<number>(safeInitialPage);
  const [pageInput, setPageInput] = useState<string>(String(safeInitialPage));
  const [leidoState, setLeidoState] = useState<boolean>(Boolean(isLeido));
  const [detectedTotalPages, setDetectedTotalPages] = useState<number | undefined>(cantPaginas);
  const totalPages = detectedTotalPages || cantPaginas || 18;
  const [zoom, setZoom] = useState(100);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isOpen) {
      const p = Math.max(1, initialPage || 1);
      setPage(p);
      setPageInput(String(p));
      setLeidoState(Boolean(isLeido));
      if (cantPaginas) {
        setDetectedTotalPages(cantPaginas);
      }
    }
  }, [isOpen, initialPage, isLeido, cantPaginas]);

  if (!isOpen) return null;

  const handlePageChange = (newPage: number) => {
    const maxPage = totalPages || 9999;
    const clamped = Math.max(1, Math.min(newPage, maxPage));
    setPage(clamped);
    setPageInput(String(clamped));

    if (materialId) {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(async () => {
        try {
          await materialesService.updateMaterial(materialId, { paginaActual: clamped });
        } catch (err) {
          console.error('Error al guardar página actual:', err);
        }
      }, 500);
    }
  };

  const handleToggleLeido = async () => {
    const nextLeido = !leidoState;
    setLeidoState(nextLeido);
    if (materialId) {
      try {
        await materialesService.updateMaterial(materialId, { leido: nextLeido });
      } catch (err) {
        console.error('Error al actualizar estado leído:', err);
        setLeidoState(!nextLeido);
      }
    }
  };

  const rawPdfUrl = getAuthenticatedFileUrl(pdfUrl);
  const authPdfUrl = rawPdfUrl ? `${rawPdfUrl}#page=${page}` : '';

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className={styles.topBar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
            <span className={styles.pdfBadge}>
              {cantPaginas ? `${cantPaginas} ${cantPaginas === 1 ? 'PÁG' : 'PÁGS'}` : 'PDF'}
            </span>
            <span
              className={styles.titleText}
              style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              title={pdfTitle}
            >
              {pdfTitle || 'Visualizador de Documento'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Page Marker Controls (for both native PDF iframe and paper canvas) */}
            <div className={styles.controlPill} title="Página que estás leyendo (se guarda automáticamente)">
              <button
                className={styles.iconBtn}
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                title="Página anterior"
              >
                <ChevronLeft size={14} />
              </button>

              <span style={{ fontSize: '10px', color: 'var(--text-dim)' }}>Pág.</span>
              <input
                type="text"
                className={styles.pageInput}
                value={pageInput}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || /^\d+$/.test(val)) {
                    setPageInput(val);
                    const parsed = parseInt(val, 10);
                    if (!isNaN(parsed) && parsed >= 1) {
                      handlePageChange(parsed);
                    }
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                onBlur={() => {
                  const parsed = parseInt(pageInput, 10);
                  if (isNaN(parsed) || parsed < 1) {
                    setPageInput(String(page));
                  } else {
                    handlePageChange(parsed);
                  }
                }}
                title="Escribí el número de página que estás leyendo"
              />
              <span style={{ fontSize: '10px', color: 'var(--text-dim)' }}>/ {totalPages}</span>

              <button
                className={styles.iconBtn}
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
                title="Página siguiente"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            {/* Mark as read button */}
            <button
              type="button"
              className={`${styles.btnMarkRead} ${leidoState ? styles.btnMarkReadActive : ''}`}
              onClick={handleToggleLeido}
              title={
                leidoState
                  ? 'Documento ya leído. Clic para marcar como pendiente.'
                  : 'Marcar este documento como ya leído'
              }
            >
              {leidoState ? (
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

            {/* Zoom controls */}
            <div className={styles.controlPill}>
              <button
                className={styles.iconBtn}
                onClick={() => setZoom(z => Math.max(50, z - 10))}
                title="Reducir zoom"
              >
                <ZoomOut size={13} />
              </button>
              <span>{zoom}%</span>
              <button
                className={styles.iconBtn}
                onClick={() => setZoom(z => Math.min(200, z + 10))}
                title="Aumentar zoom"
              >
                <ZoomIn size={13} />
              </button>
            </div>

            {authPdfUrl && (
              <a
                href={authPdfUrl}
                target="_blank"
                rel="noreferrer"
                className={styles.btnAction}
                style={{ textDecoration: 'none' }}
                title="Abrir en ventana completa"
              >
                <ExternalLink size={12} />
                <span>Abrir Completo</span>
              </a>
            )}

            {/* Split view trigger */}
            {onOpenSplitNote && (
              <button
                className={styles.btnAction}
                onClick={() => {
                  onClose();
                  onOpenSplitNote();
                }}
              >
                <BookOpen size={12} color="var(--primary)" />
                <span>Modo Estudio</span>
              </button>
            )}

            <button
              className={styles.iconBtn}
              onClick={onClose}
              style={{ marginLeft: '4px' }}
              title="Cerrar (Esc)"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Progress bar */}
        {totalPages && (
          <div className={styles.progressBarContainer}>
            <div
              className={`${styles.progressBar} ${leidoState ? styles.progressBarRead : ''}`}
              style={{
                width: `${Math.min(100, Math.max(4, (page / totalPages) * 100))}%`
              }}
              title={`Progreso: ${Math.round((page / totalPages) * 100)}% (Pág. ${page} de ${totalPages})`}
            />
          </div>
        )}

        {/* Real PDF dynamic reader with real-time page scroll tracking, or Paper Document Canvas */}
        {rawPdfUrl ? (
          <PdfDocumentViewer
            url={rawPdfUrl}
            initialPage={initialPage}
            currentPage={page}
            zoom={zoom}
            onPageChange={(scrolledPage) => {
              handlePageChange(scrolledPage);
            }}
            onTotalPagesLoaded={(loadedTotal) => {
              if (loadedTotal && loadedTotal !== detectedTotalPages) {
                setDetectedTotalPages(loadedTotal);
              }
            }}
            fallbackIframeSrc={authPdfUrl}
          />
        ) : (
          <div className={styles.canvasArea}>
            <div
              className={styles.paperSheet}
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            >
            {/* Paper Header */}
            <div className={styles.paperHeader}>
              <h1 className={styles.paperTitle}>
                {pdfTitle || 'Documento de Cátedra'}
              </h1>
              <div className={styles.paperAuthors}>
                Material de Cátedra y Bibliografía Oficial
              </div>
            </div>

            {/* Abstract */}
            <div className={styles.abstractBox}>
              <strong>Abstract —</strong> Raft is a consensus algorithm for managing a replicated log.
              It produces a result equivalent to (multi-Paxos), and it is as efficient as Paxos,
              but its structure makes it more understandable. In order to enhance understandability,
              Raft separates the key elements of consensus, such as leader election, log replication,
              and safety, and it enforces a stronger degree of coherency to reduce the number of states
              that must be considered.
            </div>

            {/* Academic 2-column layout */}
            <div className={styles.columnLayout}>
              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  1. Introduction
                </strong>
                <p>
                  Consensus algorithms allow a collection of machines to work as a coherent group that can
                  survive the failures of some of its members. Because of this, they play a key role in
                  building reliable large-scale software systems. Paxos has dominated the discussion of consensus
                  algorithms over the last decade...
                </p>
                <p style={{ marginTop: '8px' }}>
                  Unfortunately, Paxos is quite difficult to understand, in spite of numerous attempts to make it
                  more approachable. Furthermore, its architecture requires complex changes to support practical systems.
                </p>
              </div>

              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  2. Replicated State Machines
                </strong>
                <p>
                  Consensus algorithms typically arise in the context of replicated state machines. In this approach,
                  state machines on a collection of servers compute identical copies of the same state and can continue
                  operating even if some of the servers are down.
                </p>
                {/* Diagram box */}
                <div style={{
                  border: '1px dashed var(--border-hover)',
                  borderRadius: 'var(--radius-xs)',
                  padding: '8px',
                  textAlign: 'center',
                  marginTop: '10px',
                  backgroundColor: 'var(--surface-1)'
                }}>
                  <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--emerald)' }}>
                    [Figure 1: Replicated State Machine Architecture]
                  </div>
                  <div style={{ fontSize: '9px', color: 'var(--text-dim)', marginTop: '2px' }}>
                    Clients → Consensus Module → Replicated Log → State Machine
                  </div>
                </div>
              </div>
            </div>

            {/* Paper Footer */}
            <div className={styles.paperFooter}>
              <span>USENIX Annual Technical Conference (ATC &apos;14)</span>
              <span>Página {page} de {totalPages}</span>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};

export default PdfViewerModal;
