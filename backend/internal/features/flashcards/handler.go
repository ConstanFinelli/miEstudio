package flashcards

import (
	"github.com/gofiber/fiber/v2"
	"miestudio/backend/internal/common"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) RegisterRoutes(router fiber.Router, authMiddleware fiber.Handler) {
	group := router.Group("/flashcards", authMiddleware)
	group.Get("/", h.List)
	group.Get("/due", h.ListDue)
	group.Get("/stats", h.Stats)
	group.Post("/", h.Create)
	group.Post("/batch", h.CreateBatch)
	group.Post("/:id/review", h.Review)
	group.Delete("/:id", h.Delete)
}

func (h *Handler) List(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	materiaID := c.Query("materia_id")
	cards, err := h.service.List(c.Context(), userID, materiaID, false)
	if err != nil {
		return common.SendError(c, fiber.StatusInternalServerError, "Error al obtener flashcards", err.Error())
	}
	return common.SendSuccess(c, cards)
}

func (h *Handler) ListDue(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	materiaID := c.Query("materia_id")
	cards, err := h.service.List(c.Context(), userID, materiaID, true)
	if err != nil {
		return common.SendError(c, fiber.StatusInternalServerError, "Error al obtener tarjetas para repasar", err.Error())
	}
	return common.SendSuccess(c, cards)
}

func (h *Handler) Stats(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	stats, err := h.service.GetStats(c.Context(), userID)
	if err != nil {
		return common.SendError(c, fiber.StatusInternalServerError, "Error al obtener estadísticas de repaso", err.Error())
	}
	return common.SendSuccess(c, stats)
}

func (h *Handler) Create(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	var dto CreateFlashcardDTO
	if err := c.BodyParser(&dto); err != nil {
		return common.SendError(c, fiber.StatusBadRequest, "Datos de flashcard inválidos", err.Error())
	}
	created, err := h.service.Create(c.Context(), userID, dto)
	if err != nil {
		return common.SendError(c, fiber.StatusBadRequest, err.Error())
	}
	return common.SendCreated(c, created)
}

func (h *Handler) CreateBatch(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	var dto BatchCreateFlashcardsDTO
	if err := c.BodyParser(&dto); err != nil {
		return common.SendError(c, fiber.StatusBadRequest, "Datos de lote de flashcards inválidos", err.Error())
	}
	created, err := h.service.CreateBatch(c.Context(), userID, dto)
	if err != nil {
		return common.SendError(c, fiber.StatusBadRequest, err.Error())
	}
	return common.SendCreated(c, created)
}

func (h *Handler) Review(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	id := c.Params("id")
	var dto ReviewFlashcardDTO
	if err := c.BodyParser(&dto); err != nil {
		return common.SendError(c, fiber.StatusBadRequest, "Calificación inválida", err.Error())
	}
	updated, err := h.service.Review(c.Context(), userID, id, dto.Quality)
	if err != nil {
		return common.SendServiceError(c, fiber.StatusBadRequest, err.Error(), err)
	}
	return common.SendSuccess(c, updated)
}

func (h *Handler) Delete(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	id := c.Params("id")
	if err := h.service.Delete(c.Context(), userID, id); err != nil {
		return common.SendServiceError(c, fiber.StatusInternalServerError, "Error al eliminar flashcard", err)
	}
	return common.SendSuccess(c, fiber.Map{"deleted": true, "id": id})
}
