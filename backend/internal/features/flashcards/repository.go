package flashcards

import (
	"context"
	"time"

	"gorm.io/gorm"
)

type Repository interface {
	List(ctx context.Context, usuarioID, materiaID string, dueOnly bool) ([]Flashcard, error)
	GetStats(ctx context.Context, usuarioID string) (*FlashcardStatsDTO, error)
	GetByID(ctx context.Context, id string) (*Flashcard, error)
	Create(ctx context.Context, card *Flashcard) error
	CreateBatch(ctx context.Context, cards []Flashcard) error
	Update(ctx context.Context, card *Flashcard) error
	Delete(ctx context.Context, id string) error
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &repository{db: db}
}

func (r *repository) List(ctx context.Context, usuarioID, materiaID string, dueOnly bool) ([]Flashcard, error) {
	var cards []Flashcard
	q := r.db.WithContext(ctx).Preload("Materia").Where("usuario_id = ?", usuarioID)
	if materiaID != "" {
		q = q.Where("materia_id = ?", materiaID)
	}
	if dueOnly {
		q = q.Where("next_review_at <= ?", time.Now()).Order("next_review_at asc")
	} else {
		q = q.Order("created_at desc")
	}
	if err := q.Find(&cards).Error; err != nil {
		return nil, err
	}
	return cards, nil
}

func (r *repository) GetStats(ctx context.Context, usuarioID string) (*FlashcardStatsDTO, error) {
	var stats FlashcardStatsDTO
	now := time.Now()

	if err := r.db.WithContext(ctx).Model(&Flashcard{}).
		Where("usuario_id = ?", usuarioID).
		Count(&stats.Total).Error; err != nil {
		return nil, err
	}
	if err := r.db.WithContext(ctx).Model(&Flashcard{}).
		Where("usuario_id = ? AND next_review_at <= ?", usuarioID, now).
		Count(&stats.DueToday).Error; err != nil {
		return nil, err
	}
	if err := r.db.WithContext(ctx).Model(&Flashcard{}).
		Where("usuario_id = ? AND interval_days >= ?", usuarioID, 7).
		Count(&stats.Mastered).Error; err != nil {
		return nil, err
	}

	return &stats, nil
}

func (r *repository) GetByID(ctx context.Context, id string) (*Flashcard, error) {
	var card Flashcard
	if err := r.db.WithContext(ctx).Preload("Materia").First(&card, "id = ?", id).Error; err != nil {
		return nil, err
	}
	return &card, nil
}

func (r *repository) Create(ctx context.Context, card *Flashcard) error {
	return r.db.WithContext(ctx).Create(card).Error
}

func (r *repository) CreateBatch(ctx context.Context, cards []Flashcard) error {
	if len(cards) == 0 {
		return nil
	}
	return r.db.WithContext(ctx).Create(&cards).Error
}

func (r *repository) Update(ctx context.Context, card *Flashcard) error {
	return r.db.WithContext(ctx).Save(card).Error
}

func (r *repository) Delete(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Delete(&Flashcard{}, "id = ?", id).Error
}
