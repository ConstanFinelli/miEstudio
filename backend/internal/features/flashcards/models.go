package flashcards

import (
	"time"

	"gorm.io/gorm"
	"miestudio/backend/internal/features/subjects"
)

type Flashcard struct {
	ID             string            `gorm:"primaryKey;type:varchar(36)" json:"id"`
	UsuarioID      string            `gorm:"type:varchar(36);not null;index" json:"usuario_id"`
	MateriaID      string            `gorm:"type:varchar(36);not null;index" json:"materia_id"`
	Materia        *subjects.Materia `gorm:"foreignKey:MateriaID;references:ID;constraint:false" json:"materia,omitempty"`
	MateriaNombre  string            `gorm:"-" json:"materia_nombre,omitempty"`
	MaterialID     string            `gorm:"type:varchar(36);default:'';index" json:"material_id"`
	Frente         string            `gorm:"type:text;not null" json:"frente"`
	Dorso          string            `gorm:"type:text;not null" json:"dorso"`
	Dificultad     string            `gorm:"type:varchar(20);default:'MEDIA'" json:"dificultad"`
	Categoria      string            `gorm:"type:varchar(100);default:''" json:"categoria"`
	EaseFactor     float64           `gorm:"default:2.5" json:"ease_factor"`
	IntervalDays   int               `gorm:"default:0" json:"interval_days"`
	Repetitions    int               `gorm:"default:0" json:"repetitions"`
	NextReviewAt   time.Time         `gorm:"index" json:"next_review_at"`
	LastReviewedAt *time.Time        `json:"last_reviewed_at,omitempty"`
	CreatedAt      time.Time         `json:"created_at"`
	UpdatedAt      time.Time         `json:"updated_at"`
	DeletedAt      gorm.DeletedAt    `gorm:"index" json:"-"`
}

func (Flashcard) TableName() string {
	return "flashcards"
}

type CreateFlashcardDTO struct {
	MateriaID  string `json:"materia_id"`
	MaterialID string `json:"material_id"`
	Frente     string `json:"frente"`
	Dorso      string `json:"dorso"`
	Dificultad string `json:"dificultad"`
	Categoria  string `json:"categoria"`
}

type BatchCreateFlashcardsDTO struct {
	MateriaID  string               `json:"materia_id"`
	MaterialID string               `json:"material_id"`
	Cards      []CreateFlashcardDTO `json:"cards"`
}

// ReviewFlashcardDTO recibe quality: 0=Otra vez, 1=Difícil, 2=Bien, 3=Fácil
type ReviewFlashcardDTO struct {
	Quality int `json:"quality"`
}

type FlashcardStatsDTO struct {
	Total    int64 `json:"total"`
	DueToday int64 `json:"due_today"`
	Mastered int64 `json:"mastered"`
}
