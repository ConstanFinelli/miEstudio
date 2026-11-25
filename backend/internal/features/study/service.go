package study

import (
	"context"
	"errors"
	"sort"
	"strings"
	"time"

	"github.com/google/uuid"
)

type Service interface {
	CreateSession(ctx context.Context, usuarioID string, dto CreateStudySessionDTO) (*StudySession, error)
	GetStats(ctx context.Context, usuarioID string, days int) (*StudyStatsResponse, error)
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) CreateSession(ctx context.Context, usuarioID string, dto CreateStudySessionDTO) (*StudySession, error) {
	if dto.DuracionMinutos <= 0 {
		return nil, errors.New("la duración debe ser mayor a 0 minutos")
	}

	tipo := strings.ToUpper(strings.TrimSpace(dto.Tipo))
	if tipo == "" {
		tipo = "POMODORO"
	}
	materiaNombre := strings.TrimSpace(dto.MateriaNombre)
	if materiaNombre == "" {
		materiaNombre = "Estudio General"
	}
	completada := true
	if dto.Completada != nil {
		completada = *dto.Completada
	}

	session := &StudySession{
		ID:              uuid.New().String(),
		UsuarioID:       usuarioID,
		MateriaID:       strings.TrimSpace(dto.MateriaID),
		MateriaNombre:   materiaNombre,
		DuracionMinutos: dto.DuracionMinutos,
		Tipo:            tipo,
		Completada:      completada,
		CreatedAt:       time.Now(),
	}

	if err := s.repo.Create(ctx, session); err != nil {
		return nil, err
	}
	return session, nil
}

func (s *service) GetStats(ctx context.Context, usuarioID string, days int) (*StudyStatsResponse, error) {
	if days <= 0 {
		days = 30
	}
	since := time.Now().AddDate(0, 0, -days)
	sessions, err := s.repo.GetByUserSince(ctx, usuarioID, since)
	if err != nil {
		return nil, err
	}

	resp := &StudyStatsResponse{
		PorMateria: []MateriaStudyStat{},
		PorDia:     []DailyStudyStat{},
	}

	matMap := make(map[string]*MateriaStudyStat)
	dayMap := make(map[string]*DailyStudyStat)

	for _, sess := range sessions {
		resp.TotalMinutos += sess.DuracionMinutos
		resp.TotalSesiones++

		matKey := sess.MateriaID
		if matKey == "" {
			matKey = "general:" + sess.MateriaNombre
		}
		if _, ok := matMap[matKey]; !ok {
			matMap[matKey] = &MateriaStudyStat{
				MateriaID:     sess.MateriaID,
				MateriaNombre: sess.MateriaNombre,
			}
		}
		matMap[matKey].Minutos += sess.DuracionMinutos
		matMap[matKey].Sesiones++

		dayKey := sess.CreatedAt.Format("2006-01-02")
		if _, ok := dayMap[dayKey]; !ok {
			dayMap[dayKey] = &DailyStudyStat{Fecha: dayKey}
		}
		dayMap[dayKey].Minutos += sess.DuracionMinutos
		dayMap[dayKey].Sesiones++
	}

	for _, stat := range matMap {
		resp.PorMateria = append(resp.PorMateria, *stat)
	}
	sort.Slice(resp.PorMateria, func(i, j int) bool {
		return resp.PorMateria[i].Minutos > resp.PorMateria[j].Minutos
	})

	for _, stat := range dayMap {
		resp.PorDia = append(resp.PorDia, *stat)
	}
	sort.Slice(resp.PorDia, func(i, j int) bool {
		return resp.PorDia[i].Fecha < resp.PorDia[j].Fecha
	})

	return resp, nil
}
