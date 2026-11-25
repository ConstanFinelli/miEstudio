import React, { useState, useEffect, useMemo } from "react";
import styles from "./CalendarioView.module.css";
import type { EventoCalendario, TipoEvento, InstanciaEvaluacion } from "../../types/academic";
import { useCalendario, useEvaluaciones, useMaterias } from "../../hooks";
import { useAuth } from "../../context/AuthContext";
import { exportEventsToIcs } from "../../utils";
import {
  CalendarTopNav,
  CalendarFiltersBar,
  CalendarMonthGrid,
  CalendarEventDetail,
} from "./components";

interface CalendarioViewProps {
  onOpenEvaluationModal: () => void;
}

export const CalendarioView: React.FC<CalendarioViewProps> = ({
  onOpenEvaluationModal,
}) => {
  const { eventos } = useCalendario();
  const { evaluaciones, deleteEvaluacion } = useEvaluaciones();
  const { materias } = useMaterias(undefined, undefined, "ALL");
  const { activeCarrera } = useAuth();

  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [carreraFilter, setCarreraFilter] = useState<"ALL" | "ACTIVE">("ALL");

  const todayStr = useMemo(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, []);

  // Auto-focus and jump month when an evaluation is created or updated
  useEffect(() => {
    const handleEvalCreatedOrUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<InstanciaEvaluacion | undefined>;
      const createdOrUpdated = customEvent.detail;
      if (createdOrUpdated?.id) {
        setSelectedEventId(createdOrUpdated.id);
        if (createdOrUpdated.fecha) {
          const datePart = createdOrUpdated.fecha.includes("T")
            ? createdOrUpdated.fecha.split("T")[0]
            : createdOrUpdated.fecha;
          const parts = datePart.split("-").map(Number);
          if (parts.length >= 2 && parts[0] && parts[1]) {
            setCurrentDate(new Date(parts[0], parts[1] - 1, parts[2] || 1));
          }
        }
      }
    };
    window.addEventListener("evaluaciones:updated", handleEvalCreatedOrUpdated);
    return () =>
      window.removeEventListener(
        "evaluaciones:updated",
        handleEvalCreatedOrUpdated,
      );
  }, []);

  const handleDeleteEvent = async (id: string, titulo: string) => {
    const confirmDelete = window.confirm(
      `¿Estás seguro de que deseas eliminar "${titulo}" del calendario?`,
    );
    if (!confirmDelete) return;

    try {
      await deleteEvaluacion(id);
      if (selectedEventId === id) {
        setSelectedEventId(null);
      }
    } catch (err) {
      console.error("Error al eliminar evaluación:", err);
      alert("Ocurrió un error al eliminar la evaluación.");
    }
  };

  // Merge calendar events with actual academic evaluations (including past evaluations for calendar history)
  const combinedEvents = useMemo(() => {
    const evalAsEvents: EventoCalendario[] = evaluaciones
      .filter((ev): ev is typeof ev & { fecha: string } => Boolean(ev.fecha))
      .map((ev) => {
        const evDate = ev.fecha.includes("T") ? ev.fecha.split("T")[0] : ev.fecha;
        let tipoEvento: TipoEvento = "EXAMEN";
        if (ev.tipo === "TP") tipoEvento = "ENTREGA";
        else if (ev.tipo === "LABORATORIO") tipoEvento = "LABORATORIO";
        else if (ev.tipo === "QUIZ") tipoEvento = "ESTUDIO";
        else tipoEvento = "EXAMEN";

        const matchedMateria = materias.find((m) => m.id === ev.materiaId);
        const matCodigo =
          matchedMateria?.codigo ||
          (ev.materiaCodigo && ev.materiaCodigo !== "MAT"
            ? ev.materiaCodigo
            : "");
        const matNombre =
          matchedMateria?.nombre ||
          (ev.materiaNombre && ev.materiaNombre !== "Materia"
            ? ev.materiaNombre
            : "Materia");
        const evCarreraId = ev.carreraId || matchedMateria?.carreraId;

        return {
          id: ev.id,
          titulo: `${matCodigo ? matCodigo + " - " : ""}${ev.titulo}`,
          materiaId: ev.materiaId,
          materiaCodigo: matCodigo,
          materiaNombre: matNombre,
          carreraId: evCarreraId,
          tipo: tipoEvento,
          fecha: evDate,
          horarioInicio: ev.horario || "09:00",
          horarioFin: "11:00",
          aula: ev.aula,
          modalidad: ev.modalidad,
          impactoAcademico:
            ev.peso > 0 ? `${ev.peso}% de la nota final` : "No aporta a la nota final (0%)",
          esCritico: ev.esAprobatorio || (ev.peso > 0 && ev.peso >= 30),
        };
      });

    const evalIds = new Set(evalAsEvents.map((e) => e.id));
    const otherEvents = eventos
      .filter((e) => !evalIds.has(e.id))
      .map((e) => {
        if (!e.carreraId && e.materiaId) {
          const m = materias.find((mat) => mat.id === e.materiaId);
          return { ...e, carreraId: m?.carreraId };
        }
        return e;
      });

    return [...evalAsEvents, ...otherEvents];
  }, [evaluaciones, eventos, materias]);

  // Filter events based on selected career and type filters
  const filteredEvents = useMemo(() => {
    let list = [...combinedEvents];

    if (carreraFilter === "ACTIVE" && activeCarrera?.id) {
      list = list.filter((e) => {
        const evCarreraId =
          e.carreraId ||
          (e.materiaId ? materias.find((m) => m.id === e.materiaId)?.carreraId : undefined);
        return evCarreraId === activeCarrera.id;
      });
    }

    if (selectedFilter === "EXAMEN") {
      list = list.filter((e) => e.tipo === "EXAMEN");
    } else if (selectedFilter === "TP") {
      list = list.filter((e) => e.tipo === "ENTREGA");
    } else if (selectedFilter === "LAB") {
      list = list.filter((e) => e.tipo === "LABORATORIO");
    } else if (selectedFilter === "ESTUDIO") {
      list = list.filter((e) => e.tipo === "ESTUDIO" || e.tipo === "CONSULTA");
    }

    return list.sort(
      (a, b) =>
        a.fecha.localeCompare(b.fecha) ||
        a.horarioInicio.localeCompare(b.horarioInicio),
    );
  }, [combinedEvents, selectedFilter, carreraFilter, activeCarrera, materias]);

  // Keep selected event in sync: auto-select the next upcoming event from today onward
  useEffect(() => {
    if (filteredEvents.length > 0) {
      if (
        !selectedEventId ||
        !filteredEvents.some((e) => e.id === selectedEventId)
      ) {
        // Select the next upcoming event (today or future)
        const upcomingEvent = filteredEvents
          .filter((e) => e.fecha >= todayStr)
          .sort(
            (a, b) =>
              a.fecha.localeCompare(b.fecha) ||
              a.horarioInicio.localeCompare(b.horarioInicio),
          )[0];

        setSelectedEventId(upcomingEvent ? upcomingEvent.id : null);
      }
    } else {
      setSelectedEventId(null);
    }
  }, [filteredEvents, selectedEventId, todayStr]);

  const selectedEvent = useMemo(() => {
    if (!selectedEventId) return null;
    return filteredEvents.find((e) => e.id === selectedEventId) || null;
  }, [filteredEvents, selectedEventId]);

  // Month navigation handlers
  const handlePrevMonth = () => {
    setCurrentDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
    );
  };

  const handleNextMonth = () => {
    setCurrentDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
    );
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  return (
    <div className={styles.container}>
      {/* 1. Top Navigation Bar with Dynamic Month Navigation */}
      <CalendarTopNav
        currentDate={currentDate}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onToday={handleToday}
        onOpenEvaluationModal={onOpenEvaluationModal}
        onExportIcs={() => exportEventsToIcs(combinedEvents)}
      />

      {/* 2. Filters Row with Career and Type filters */}
      <CalendarFiltersBar
        selectedFilter={selectedFilter}
        onSelectFilter={setSelectedFilter}
        carreraFilter={carreraFilter}
        onSelectCarreraFilter={setCarreraFilter}
        activeCarreraNombre={activeCarrera?.nombre}
      />

      {/* 3. Calendar Grid + Detail Sidebar Split */}
      <div className={styles.calendarSplit}>
        <CalendarMonthGrid
          currentDate={currentDate}
          events={filteredEvents}
          selectedEventId={selectedEventId}
          onSelectEventId={(id) => {
            setSelectedEventId(id);
            setSelectedDateStr(null);
          }}
          selectedDateStr={selectedDateStr}
          onSelectDate={(dateStr) => {
            setSelectedDateStr(dateStr);
            setSelectedEventId(null);
          }}
        />

        <CalendarEventDetail
          selectedEvent={selectedEvent}
          allEvents={filteredEvents}
          onSelectEventId={(id) => {
            setSelectedEventId(id);
            setSelectedDateStr(null);
          }}
          onOpenEvaluationModal={onOpenEvaluationModal}
          onDeleteEvent={handleDeleteEvent}
        />
      </div>
    </div>
  );
};

export default CalendarioView;
