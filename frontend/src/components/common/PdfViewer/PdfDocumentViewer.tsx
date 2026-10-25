import React, { useState, useEffect, useRef, useCallback, memo } from 'react';
import styles from './PdfDocumentViewer.module.css';
import { pdfjsLib } from '../../../utils/pdfViewerHelper';
import { AlertCircle, Loader2 } from 'lucide-react';

interface PdfDocumentViewerProps {
  url: string;
  initialPage?: number;
  currentPage?: number;
  zoom?: number; // e.g. 100
  onPageChange?: (page: number) => void;
  onTotalPagesLoaded?: (totalPages: number) => void;
  onError?: (err: Error) => void;
  className?: string;
  fallbackIframeSrc?: string;
}

interface SinglePageProps {
  pdfDoc: any;
  pageNum: number;
  pageWidth: number;
  pageHeight: number;
  scale: number;
  isVisible: boolean;
  registerRef: (el: HTMLDivElement | null) => void;
  isActive: boolean;
}

const SinglePage: React.FC<SinglePageProps> = memo(({
  pdfDoc,
  pageNum,
  pageWidth,
  pageHeight,
  scale,
  isVisible,
  registerRef,
  isActive
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<any>(null);
  const [isRendered, setIsRendered] = useState(false);

  useEffect(() => {
    if (!isVisible || !pdfDoc) return;

    let isCancelled = false;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (isCancelled) return;

        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.scale(dpr, dpr);

        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // Task already completed or cancelled
          }
        }

        const renderTask = page.render({
          canvasContext: ctx,
          viewport
        });
        renderTaskRef.current = renderTask;

        await renderTask.promise;
        if (!isCancelled) {
          setIsRendered(true);
        }
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error(`Error al renderizar página ${pageNum}:`, err);
        }
      }
    };

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNum, scale, isVisible]);

  return (
    <div
      ref={registerRef}
      data-page-number={pageNum}
      className={`${styles.pageSlot} ${isActive ? styles.pageSlotActive : ''}`}
      style={{
        width: `${pageWidth}px`,
        height: `${pageHeight}px`,
        minHeight: `${pageHeight}px`
      }}
    >
      {isVisible ? (
        <canvas ref={canvasRef} className={styles.pageCanvas} />
      ) : (
        <div className={styles.pagePlaceholder}>
          <span>Página {pageNum}</span>
        </div>
      )}
      {!isRendered && isVisible && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255, 255, 255, 0.7)',
            zIndex: 1
          }}
        >
          <Loader2 size={20} className="animate-spin" color="var(--primary, #6366f1)" />
        </div>
      )}
    </div>
  );
});

SinglePage.displayName = 'SinglePage';

export const PdfDocumentViewer: React.FC<PdfDocumentViewerProps> = ({
  url,
  initialPage = 1,
  currentPage,
  zoom = 100,
  onPageChange,
  onTotalPagesLoaded,
  onError,
  className,
  fallbackIframeSrc
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(800);
  const [basePageDimensions, setBasePageDimensions] = useState<{ width: number; height: number }>({
    width: 595,
    height: 842
  });
  const [visiblePages, setVisiblePages] = useState<Set<number>>(new Set([1, 2]));
  const [useIframeFallback, setUseIframeFallback] = useState<boolean>(false);

  const pageSlotRefs = useRef<{ [pageNum: number]: HTMLDivElement | null }>({});
  const lastReportedPageRef = useRef<number>(initialPage || 1);
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const programmaticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasInitialScrolledRef = useRef<boolean>(false);

  // ResizeObserver to track container width
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 0) {
          setContainerWidth(w);
        }
      }
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Load document
  useEffect(() => {
    if (!url) {
      setPdfDoc(null);
      setNumPages(0);
      setIsLoading(false);
      return;
    }

    let isCancelled = false;
    setIsLoading(true);
    setError(null);
    setUseIframeFallback(false);
    hasInitialScrolledRef.current = false;
    setVisiblePages(new Set([initialPage || 1]));

    const loadingTask = pdfjsLib.getDocument({
      url,
      withCredentials: false
    });

    loadingTask.promise
      .then(async (doc) => {
        if (isCancelled) return;
        setPdfDoc(doc);
        const count = doc.numPages;
        setNumPages(count);
        onTotalPagesLoaded?.(count);

        try {
          const firstPage = await doc.getPage(1);
          if (isCancelled) return;
          const vp = firstPage.getViewport({ scale: 1 });
          setBasePageDimensions({
            width: vp.width,
            height: vp.height
          });
        } catch {
          // ignore
        }
        setIsLoading(false);
      })
      .catch((err) => {
        if (isCancelled) return;
        console.error('Error al cargar PDF con pdfjs:', err);
        setError(err instanceof Error ? err.message : 'Error al procesar el archivo PDF');
        onError?.(err instanceof Error ? err : new Error(String(err)));
        setIsLoading(false);
      });

    return () => {
      isCancelled = true;
      try {
        loadingTask.destroy();
      } catch {
        // ignore
      }
    };
  }, [url]);

  // Compute responsive page scale
  const aspectRatio = basePageDimensions.height / basePageDimensions.width;
  const paddingHoriz = 40;
  const availableWidth = Math.max(280, containerWidth - paddingHoriz);
  const targetWidth = Math.min(availableWidth, 900) * (zoom / 100);
  const scale = targetWidth / basePageDimensions.width;
  const targetHeight = targetWidth * aspectRatio;

  // IntersectionObserver for lazy rendering pages
  useEffect(() => {
    const container = containerRef.current;
    if (!container || numPages === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setVisiblePages((prev) => {
          const next = new Set(prev);
          let changed = false;
          entries.forEach((entry) => {
            const pageNum = Number(entry.target.getAttribute('data-page-number'));
            if (!pageNum) return;

            if (entry.isIntersecting) {
              if (!next.has(pageNum)) {
                next.add(pageNum);
                changed = true;
              }
            }
          });
          return changed ? next : prev;
        });
      },
      {
        root: container,
        rootMargin: '800px 0px',
        threshold: 0
      }
    );

    for (let p = 1; p <= numPages; p++) {
      const el = pageSlotRefs.current[p];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [numPages, containerWidth, scale]);

  // Handle scroll to track focal page dynamically
  const handleScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current) return;
    const container = containerRef.current;
    if (!container || numPages === 0) return;

    const containerRect = container.getBoundingClientRect();
    // Focal point where the reader's attention rests (~30% down the viewer)
    const focalY = containerRect.top + Math.min(240, containerRect.height * 0.3);

    let bestPage = 1;
    let minDistance = Infinity;

    for (let p = 1; p <= numPages; p++) {
      const el = pageSlotRefs.current[p];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top <= focalY && rect.bottom >= focalY) {
        bestPage = p;
        break;
      }
      const dist = Math.abs(rect.top - focalY);
      if (dist < minDistance) {
        minDistance = dist;
        bestPage = p;
      }
    }

    if (bestPage !== lastReportedPageRef.current) {
      lastReportedPageRef.current = bestPage;
      onPageChange?.(bestPage);
    }
  }, [numPages, onPageChange]);

  // Initial scroll to initialPage once document loaded
  useEffect(() => {
    if (numPages > 0 && initialPage > 1 && !hasInitialScrolledRef.current) {
      hasInitialScrolledRef.current = true;
      const timer = setTimeout(() => {
        const el = pageSlotRefs.current[initialPage];
        if (el) {
          isProgrammaticScrollRef.current = true;
          lastReportedPageRef.current = initialPage;
          el.scrollIntoView({ behavior: 'auto', block: 'start' });
          setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 350);
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [numPages, initialPage]);

  // Programmatic scroll when parent updates currentPage (e.g. arrows or input)
  useEffect(() => {
    if (
      currentPage &&
      currentPage !== lastReportedPageRef.current &&
      currentPage >= 1 &&
      currentPage <= numPages
    ) {
      const el = pageSlotRefs.current[currentPage];
      if (el && containerRef.current) {
        isProgrammaticScrollRef.current = true;
        lastReportedPageRef.current = currentPage;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });

        if (programmaticTimerRef.current) clearTimeout(programmaticTimerRef.current);
        programmaticTimerRef.current = setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, 450);
      }
    }
  }, [currentPage, numPages]);

  if (useIframeFallback && (fallbackIframeSrc || url)) {
    return (
      <div style={{ flex: 1, width: '100%', height: '100%', position: 'relative' }}>
        <iframe
          src={fallbackIframeSrc || url}
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="Visor PDF"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.viewerContainer}>
        <div className={styles.errorState}>
          <AlertCircle size={28} color="var(--amber, #f59e0b)" />
          <div className={styles.errorTitle}>No se pudo renderizar con el visor dinámico</div>
          <p className={styles.errorDesc}>
            Podés abrir el documento utilizando el visor integrado nativo del navegador.
          </p>
          <button
            type="button"
            className={styles.fallbackBtn}
            onClick={() => setUseIframeFallback(true)}
          >
            Usar visor nativo del navegador
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`${styles.viewerContainer} ${className || ''}`}
      onScroll={handleScroll}
    >
      {isLoading ? (
        <div className={styles.loadingOverlay}>
          <div className={styles.spinner} />
          <span>Cargando documento PDF y preparando páginas...</span>
        </div>
      ) : (
        <div className={styles.pagesWrapper}>
          {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => (
            <SinglePage
              key={p}
              pdfDoc={pdfDoc}
              pageNum={p}
              pageWidth={Math.floor(targetWidth)}
              pageHeight={Math.floor(targetHeight)}
              scale={scale}
              isVisible={visiblePages.has(p)}
              registerRef={(el) => {
                pageSlotRefs.current[p] = el;
              }}
              isActive={currentPage === p}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default PdfDocumentViewer;

