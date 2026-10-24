package evaluaciones

import (
	"context"
	"testing"
	"time"
)

func TestToResponseDTO_WithAndWithoutFecha(t *testing.T) {
	// Caso 1: Evaluación sin fecha (instancia pasada o no fijada)
	evSinFecha := Evaluacion{
		ID:        "ev-1",
		UsuarioID: "user-1",
		MateriaID: "mat-1",
		Titulo:    "Evaluación Pasada",
		Tipo:      "PARCIAL",
		Fecha:     nil,
		Horario:   "09:00",
		Modalidad: "Presencial",
		Peso:      0,
	}

	dtoSinFecha := ToResponseDTO(evSinFecha)
	if dtoSinFecha.Fecha != nil {
		t.Errorf("expected Fecha to be nil, got %v", *dtoSinFecha.Fecha)
	}
	if dtoSinFecha.Titulo != "Evaluación Pasada" {
		t.Errorf("expected Titulo 'Evaluación Pasada', got %s", dtoSinFecha.Titulo)
	}
	if dtoSinFecha.Peso != 0 {
		t.Errorf("expected Peso 0, got %d", dtoSinFecha.Peso)
	}

	// Caso 2: Evaluación con fecha
	ahora := time.Date(2026, 9, 15, 10, 0, 0, 0, time.UTC)
	evConFecha := Evaluacion{
		ID:        "ev-2",
		UsuarioID: "user-1",
		MateriaID: "mat-1",
		Titulo:    "Parcial Programado",
		Tipo:      "PARCIAL",
		Fecha:     &ahora,
		Horario:   "10:00",
		Modalidad: "Presencial",
		Peso:      50,
	}

	dtoConFecha := ToResponseDTO(evConFecha)
	if dtoConFecha.Fecha == nil {
		t.Fatalf("expected Fecha to be non-nil")
	}
	if *dtoConFecha.Fecha != ahora {
		t.Errorf("expected Fecha %v, got %v", ahora, *dtoConFecha.Fecha)
	}
	if dtoConFecha.Peso != 50 {
		t.Errorf("expected Peso 50, got %d", dtoConFecha.Peso)
	}
}

type mockEvalRepository struct {
	evals map[string]*Evaluacion
}

func newMockEvalRepository() *mockEvalRepository {
	return &mockEvalRepository{evals: make(map[string]*Evaluacion)}
}

func (m *mockEvalRepository) GetByMateria(ctx context.Context, usuarioID string, materiaID string) ([]Evaluacion, error) {
	var list []Evaluacion
	for _, e := range m.evals {
		if e.MateriaID == materiaID {
			list = append(list, *e)
		}
	}
	return list, nil
}

func (m *mockEvalRepository) GetProximas(ctx context.Context, usuarioID string, limit int) ([]Evaluacion, error) {
	return nil, nil
}

func (m *mockEvalRepository) GetByID(ctx context.Context, id string) (*Evaluacion, error) {
	e, ok := m.evals[id]
	if !ok {
		return nil, gormErrNotFound()
	}
	copy := *e
	return &copy, nil
}

func (m *mockEvalRepository) Create(ctx context.Context, evaluacion *Evaluacion) error {
	copy := *evaluacion
	m.evals[evaluacion.ID] = &copy
	return nil
}

func (m *mockEvalRepository) Update(ctx context.Context, evaluacion *Evaluacion) error {
	copy := *evaluacion
	m.evals[evaluacion.ID] = &copy
	return nil
}

func (m *mockEvalRepository) Delete(ctx context.Context, id string) error {
	delete(m.evals, id)
	return nil
}

func (m *mockEvalRepository) RecalcularPromedioMateria(ctx context.Context, materiaID string) error {
	return nil
}

func (m *mockEvalRepository) SincronizarPromedios(ctx context.Context) error {
	return nil
}

func gormErrNotFound() error {
	return context.Canceled // generic error for mock
}

func TestService_CreateAndUpdateEvaluacion_PesoZero(t *testing.T) {
	repo := newMockEvalRepository()
	svc := NewService(repo)
	ctx := context.Background()

	// 1. Crear con Peso = 0 (ej: recuperatorio / no define nota final)
	zero := 0
	dtoZero := CreateEvaluacionDTO{
		UsuarioID: "u-1",
		MateriaID: "m-1",
		Titulo:    "Parcial 1 (Fue a recuperatorio)",
		Tipo:      "PARCIAL",
		Peso:      &zero,
	}
	ev1, err := svc.CreateEvaluacion(ctx, dtoZero)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if ev1.Peso != 0 {
		t.Errorf("expected Peso 0, got %d", ev1.Peso)
	}

	// 2. Crear con Peso = nil (debe tomar default 100)
	dtoNil := CreateEvaluacionDTO{
		UsuarioID: "u-1",
		MateriaID: "m-1",
		Titulo:    "Parcial 2",
		Tipo:      "PARCIAL",
		Peso:      nil,
	}
	ev2, err := svc.CreateEvaluacion(ctx, dtoNil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if ev2.Peso != 100 {
		t.Errorf("expected default Peso 100, got %d", ev2.Peso)
	}

	// 3. Actualizar ev2 fijando Peso = 0
	dtoUpdateZero := UpdateEvaluacionDTO{
		Peso: &zero,
	}
	updated, err := svc.UpdateEvaluacion(ctx, ev2.ID, dtoUpdateZero)
	if err != nil {
		t.Fatalf("unexpected error updating: %v", err)
	}
	if updated.Peso != 0 {
		t.Errorf("expected updated Peso 0, got %d", updated.Peso)
	}
}
