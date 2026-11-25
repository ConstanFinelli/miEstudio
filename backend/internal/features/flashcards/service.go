package flashcards

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"miestudio/backend/internal/common"
)

type Service interface {
	List(ctx context.Context, usuarioID, materiaID string, dueOnly bool) ([]Flashcard, error)
	GetStats(ctx context.Context, usuarioID string) (*FlashcardStatsDTO, error)
	Create(ctx context.Context, usuarioID string, dto CreateFlashcardDTO) (*Flashcard, error)
	CreateBatch(ctx context.Context, usuarioID string, dto BatchCreateFlashcardsDTO) ([]Flashcard, error)
	Review(ctx context.Context, usuarioID, id string, quality int) (*Flashcard, error)
	Delete(ctx context.Context, usuarioID, id string) error
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func populateMateriaNombre(cards []Flashcard) {
	for i := range cards {
		if cards[i].Materia != nil {
			cards[i].MateriaNombre = cards[i].Materia.Nombre
		}
	}
}

func (s *service) List(ctx context.Context, usuarioID, materiaID string, dueOnly bool) ([]Flashcard, error) {
	cards, err := s.repo.List(ctx, usuarioID, materiaID, dueOnly)
	if err != nil {
		return nil, err
	}
	populateMateriaNombre(cards)
	return cards, nil
}

func (s *service) GetStats(ctx context.Context, usuarioID string) (*FlashcardStatsDTO, error) {
	return s.repo.GetStats(ctx, usuarioID)
}

func buildFlashcard(usuarioID string, dto CreateFlashcardDTO) (*Flashcard, error) {
	frente := strings.TrimSpace(dto.Frente)
	dorso := strings.TrimSpace(dto.Dorso)
	if frente == "" || dorso == "" {
		return nil, errors.New("el frente y el dorso de la tarjeta son obligatorios")
	}
	if strings.TrimSpace(dto.MateriaID) == "" {
		return nil, errors.New("materia_id es requerido")
	}
	dif := strings.ToUpper(strings.TrimSpace(dto.Dificultad))
	if dif == "" {
		dif = "MEDIA"
	}

	return &Flashcard{
		ID:           uuid.New().String(),
		UsuarioID:    usuarioID,
		MateriaID:    strings.TrimSpace(dto.MateriaID),
		MaterialID:   strings.TrimSpace(dto.MaterialID),
		Frente:       frente,
		Dorso:        dorso,
		Dificultad:   dif,
		Categoria:    strings.TrimSpace(dto.Categoria),
		EaseFactor:   2.5,
		IntervalDays: 0,
		Repetitions:  0,
		NextReviewAt: time.Now(),
	}, nil
}

func (s *service) Create(ctx context.Context, usuarioID string, dto CreateFlashcardDTO) (*Flashcard, error) {
	card, err := buildFlashcard(usuarioID, dto)
	if err != nil {
		return nil, err
	}
	if err := s.repo.Create(ctx, card); err != nil {
		return nil, err
	}
	return s.repo.GetByID(ctx, card.ID)
}

func (s *service) CreateBatch(ctx context.Context, usuarioID string, dto BatchCreateFlashcardsDTO) ([]Flashcard, error) {
	if len(dto.Cards) == 0 {
		return nil, errors.New("debés enviar al menos una flashcard")
	}
	cards := make([]Flashcard, 0, len(dto.Cards))
	for _, item := range dto.Cards {
		if item.MateriaID == "" {
			item.MateriaID = dto.MateriaID
		}
		if item.MaterialID == "" {
			item.MaterialID = dto.MaterialID
		}
		card, err := buildFlashcard(usuarioID, item)
		if err != nil {
			return nil, err
		}
		cards = append(cards, *card)
	}
	if err := s.repo.CreateBatch(ctx, cards); err != nil {
		return nil, err
	}
	return cards, nil
}

func (s *service) Review(ctx context.Context, usuarioID, id string, quality int) (*Flashcard, error) {
	card, err := s.repo.GetByID(ctx, id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("flashcard no encontrada")
		}
		return nil, err
	}
	if err := common.CheckOwnership(card.UsuarioID, usuarioID); err != nil {
		return nil, err
	}

	now := time.Now()
	newEase, newInterval, newReps, nextReview := CalculateSM2(
		card.EaseFactor, card.IntervalDays, card.Repetitions, quality, now,
	)
	card.EaseFactor = newEase
	card.IntervalDays = newInterval
	card.Repetitions = newReps
	card.NextReviewAt = nextReview
	card.LastReviewedAt = &now

	if err := s.repo.Update(ctx, card); err != nil {
		return nil, err
	}
	if card.Materia != nil {
		card.MateriaNombre = card.Materia.Nombre
	}
	return card, nil
}

func (s *service) Delete(ctx context.Context, usuarioID, id string) error {
	card, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := common.CheckOwnership(card.UsuarioID, usuarioID); err != nil {
		return err
	}
	return s.repo.Delete(ctx, id)
}
