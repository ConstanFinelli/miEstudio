package study

import (
	"time"
)

type StudySession struct {
	ID              string    `gorm:"primaryKey;type:varchar(36)" json:"id"`
	UsuarioID       string    `gorm:"type:varchar(36);not null;index" json:"usuario_id"`
	MateriaID       string    `gorm:"type:varchar(36);default:'';index" json:"materia_id"`
	MateriaNombre   string    `gorm:"type:varchar(255);default:'General'" json:"materia_nombre"`
	DuracionMinutos int       `gorm:"not null" json:"duracion_minutos"`
	Tipo            string    `gorm:"type:varchar(30);default:'POMODORO'" json:"tipo"`
	Completada      bool      `gorm:"default:true" json:"completada"`
	CreatedAt       time.Time `gorm:"index" json:"created_at"`
}

func (StudySession) TableName() string {
	return "study_sessions"
}

type CreateStudySessionDTO struct {
	MateriaID       string `json:"materia_id"`
	MateriaNombre   string `json:"materia_nombre"`
	DuracionMinutos int    `json:"duracion_minutos"`
	Tipo            string `json:"tipo"`
	Completada      *bool  `json:"completada"`
}

type MateriaStudyStat struct {
	MateriaID     string `json:"materia_id"`
	MateriaNombre string `json:"materia_nombre"`
	Minutos       int    `json:"minutos"`
	Sesiones      int    `json:"sesiones"`
}

type DailyStudyStat struct {
	Fecha    string `json:"fecha"`
	Minutos  int    `json:"minutos"`
	Sesiones int    `json:"sesiones"`
}

type StudyStatsResponse struct {
	TotalMinutos  int                `json:"total_minutos"`
	TotalSesiones int                `json:"total_sesiones"`
	PorMateria    []MateriaStudyStat `json:"por_materia"`
	PorDia        []DailyStudyStat   `json:"por_dia"`
}
