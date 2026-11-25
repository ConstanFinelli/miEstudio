package study

import (
	"context"
	"time"

	"gorm.io/gorm"
)

type Repository interface {
	Create(ctx context.Context, session *StudySession) error
	GetByUserSince(ctx context.Context, usuarioID string, since time.Time) ([]StudySession, error)
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &repository{db: db}
}

func (r *repository) Create(ctx context.Context, session *StudySession) error {
	return r.db.WithContext(ctx).Create(session).Error
}

func (r *repository) GetByUserSince(ctx context.Context, usuarioID string, since time.Time) ([]StudySession, error) {
	var sessions []StudySession
	if err := r.db.WithContext(ctx).
		Where("usuario_id = ? AND created_at >= ?", usuarioID, since).
		Order("created_at asc").
		Find(&sessions).Error; err != nil {
		return nil, err
	}
	return sessions, nil
}
