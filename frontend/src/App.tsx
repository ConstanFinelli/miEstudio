import React, { useState, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { LoginView, RegisterView, ForgotPasswordView, ResetPasswordView, VerifyEmailView } from "./features/auth";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";

const DashboardView = lazy(() => import("./features/dashboard/DashboardView"));
const MateriasView = lazy(() => import("./features/materias/MateriasView"));
const CalendarioView = lazy(() => import("./features/calendario/CalendarioView"));
const HorariosView = lazy(() => import("./features/horarios/HorariosView"));
const ApuntesView = lazy(() => import("./features/apuntes/ApuntesView"));
const ProgresoView = lazy(() =>
  import("./features/progreso/ProgresoView").then((m) => ({ default: m.ProgresoView }))
);
const MallaCurricularView = lazy(() =>
  import("./features/malla/MallaCurricularView").then((m) => ({ default: m.MallaCurricularView }))
);
const FlashcardsView = lazy(() => import("./features/flashcards/FlashcardsView"));

import {
  EvaluationModal,
  NoteModal,
  PdfViewerModal,
  MateriaModal,
} from "./components/modals";
import { Toast } from "./features/components";
import type { EstadoMateria, InstanciaEvaluacion } from "./types/academic";

export const App: React.FC = () => {
  const navigate = useNavigate();
  const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false);
  const [evaluationToEdit, setEvaluationToEdit] =
    useState<InstanciaEvaluacion | null>(null);
  const [evaluationInitialMateriaId, setEvaluationInitialMateriaId] = useState<
    string | undefined
  >(undefined);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteInitialMateriaId, setNoteInitialMateriaId] = useState<
    string | undefined
  >(undefined);
  const [isMateriaModalOpen, setIsMateriaModalOpen] = useState(false);
  const [materiaInitialEstado, setMateriaInitialEstado] = useState<
    EstadoMateria | undefined
  >(undefined);
  const [activePdf, setActivePdf] = useState<{
    title: string;
    url: string;
    cantPaginas?: number;
    materialId?: string;
    initialPage?: number;
    isLeido?: boolean;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleOpenNoteModal = (materiaId?: string) => {
    setNoteInitialMateriaId(materiaId);
    setIsNoteModalOpen(true);
  };

  const handleOpenEvaluationModal = (materiaId?: string) => {
    setEvaluationToEdit(null);
    setEvaluationInitialMateriaId(materiaId);
    setIsEvaluationModalOpen(true);
  };

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<LoginView />} />
      <Route path="/register" element={<RegisterView />} />
      <Route path="/forgot-password" element={<ForgotPasswordView />} />
      <Route path="/reset-password" element={<ResetPasswordView />} />
      <Route path="/verify-email" element={<VerifyEmailView />} />

      {/* Protected Academic Workspace Routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout
              onOpenEvaluationModal={() => handleOpenEvaluationModal()}
              onOpenNoteModal={handleOpenNoteModal}
              onOpenMateriaModal={(estado) => {
                setMateriaInitialEstado(estado);
                setIsMateriaModalOpen(true);
              }}
            >
              {/* Toast Notification */}
              <Toast message={toastMessage} />

              {/* Main Routed Views */}
              <Suspense
                fallback={
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      height: "100%",
                      color: "var(--text-muted)",
                      fontSize: "13px",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    Cargando módulo...
                  </div>
                }
              >
                <Routes>
                  <Route
                    path="/"
                    element={<Navigate to="/dashboard" replace />}
                  />
                  <Route path="/dashboard" element={<DashboardView />} />
                  <Route
                    path="/materias"
                    element={
                      <MateriasView
                        onOpenEvaluationModal={handleOpenEvaluationModal}
                        onEditEvaluation={(evaluation) => {
                          setEvaluationToEdit(evaluation);
                          setEvaluationInitialMateriaId(evaluation.materiaId);
                          setIsEvaluationModalOpen(true);
                        }}
                        onOpenMateriaModal={() => {
                          setMateriaInitialEstado(undefined);
                          setIsMateriaModalOpen(true);
                        }}
                        onOpenNoteModal={handleOpenNoteModal}
                        onViewPdf={(title, url, cantPaginas, materialId, initialPage, isLeido) =>
                          setActivePdf({ title, url, cantPaginas, materialId, initialPage, isLeido })
                        }
                      />
                    }
                  />
                  <Route
                    path="/plan-de-estudio"
                    element={<MallaCurricularView />}
                  />
                  <Route path="/progreso" element={<ProgresoView />} />
                  <Route path="/horarios" element={<HorariosView />} />
                  <Route
                    path="/calendario"
                    element={
                      <CalendarioView
                        onOpenEvaluationModal={() => handleOpenEvaluationModal()}
                      />
                    }
                  />
                  <Route
                    path="/apuntes"
                    element={
                      <ApuntesView
                        onOpenNoteModal={handleOpenNoteModal}
                      />
                    }
                  />
                  <Route path="/repaso" element={<FlashcardsView />} />
                  <Route
                    path="*"
                    element={<Navigate to="/dashboard" replace />}
                  />
                </Routes>
              </Suspense>

              {/* Materia Modal (Registro de Cursada & Materias Aprobadas) */}
              <MateriaModal
                isOpen={isMateriaModalOpen}
                onClose={() => {
                  setIsMateriaModalOpen(false);
                  setMateriaInitialEstado(undefined);
                }}
                initialEstado={materiaInitialEstado}
                onSuccess={(created) => {
                  showToast(
                    `✓ Materia "${created.nombre}" registrada con éxito`,
                  );
                  navigate("/materias");
                }}
              />

              {/* Evaluation Modal */}
              <EvaluationModal
                isOpen={isEvaluationModalOpen}
                evaluationToEdit={evaluationToEdit}
                initialMateriaId={evaluationInitialMateriaId}
                onClose={() => {
                  setIsEvaluationModalOpen(false);
                  setEvaluationToEdit(null);
                  setEvaluationInitialMateriaId(undefined);
                }}
                onSuccess={(saved) => {
                  const isEdit = !!evaluationToEdit;
                  showToast(
                    isEdit
                      ? `✓ Evaluación "${saved?.titulo || "Instancia"}" actualizada con éxito`
                      : `✓ Evaluación "${saved?.titulo || "Nueva instancia"}" registrada con éxito`,
                  );
                }}
              />

              {/* Note Modal */}
              <NoteModal
                isOpen={isNoteModalOpen}
                initialMateriaId={noteInitialMateriaId}
                onClose={() => {
                  setIsNoteModalOpen(false);
                  setNoteInitialMateriaId(undefined);
                }}
                onSuccess={(title) => {
                  showToast(`✓ Apunte "${title.slice(0, 25)}..." creado`);
                  navigate("/apuntes");
                }}
              />

              {/* PDF Viewer Modal */}
              <PdfViewerModal
                isOpen={!!activePdf}
                onClose={() => setActivePdf(null)}
                pdfTitle={activePdf?.title || ""}
                pdfUrl={activePdf?.url}
                cantPaginas={activePdf?.cantPaginas}
                materialId={activePdf?.materialId}
                initialPage={activePdf?.initialPage}
                isLeido={activePdf?.isLeido}
                onOpenSplitNote={() => {
                  setActivePdf(null);
                  navigate("/apuntes");
                }}
              />
            </AppLayout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

export default App;
