package search

import (
	"strings"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"

	"miestudio/backend/internal/common"
	"miestudio/backend/internal/features/evaluaciones"
	"miestudio/backend/internal/features/materials"
	"miestudio/backend/internal/features/notes"
	"miestudio/backend/internal/features/subjects"
)

type Handler struct {
	db *gorm.DB
}

func NewHandler(db *gorm.DB) *Handler {
	return &Handler{db: db}
}

func (h *Handler) RegisterRoutes(router fiber.Router, authMiddleware fiber.Handler) {
	router.Get("/search", authMiddleware, h.GlobalSearch)
}

type SearchResponse struct {
	Materias     []subjects.Materia        `json:"materias"`
	Apuntes      []notes.Apunte            `json:"apuntes"`
	Materiales   []materials.Material      `json:"materiales"`
	Evaluaciones []evaluaciones.Evaluacion `json:"evaluaciones"`
}

func (h *Handler) GlobalSearch(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	q := strings.TrimSpace(c.Query("q"))

	resp := SearchResponse{
		Materias:     []subjects.Materia{},
		Apuntes:      []notes.Apunte{},
		Materiales:   []materials.Material{},
		Evaluaciones: []evaluaciones.Evaluacion{},
	}

	if q == "" {
		return common.SendSuccess(c, resp)
	}

	like := "%" + q + "%"
	ctx := c.Context()

	_ = h.db.WithContext(ctx).
		Where("usuario_id = ? AND (nombre LIKE ? OR codigo LIKE ?)", userID, like, like).
		Limit(6).
		Find(&resp.Materias).Error

	_ = h.db.WithContext(ctx).
		Preload("Materia").
		Where("usuario_id = ? AND (titulo LIKE ? OR contenido LIKE ? OR resumen LIKE ?)", userID, like, like, like).
		Order("updated_at desc").
		Limit(6).
		Find(&resp.Apuntes).Error
	for i := range resp.Apuntes {
		if resp.Apuntes[i].Materia != nil {
			resp.Apuntes[i].MateriaNombre = resp.Apuntes[i].Materia.Nombre
		}
	}

	_ = h.db.WithContext(ctx).
		Where("usuario_id = ? AND (titulo LIKE ? OR archivo_nombre_original LIKE ? OR unidad LIKE ?)", userID, like, like, like).
		Order("created_at desc").
		Limit(6).
		Find(&resp.Materiales).Error

	_ = h.db.WithContext(ctx).
		Preload("Materia").
		Where("usuario_id = ? AND (titulo LIKE ? OR temario LIKE ?)", userID, like, like).
		Order("fecha asc").
		Limit(6).
		Find(&resp.Evaluaciones).Error

	return common.SendSuccess(c, resp)
}
