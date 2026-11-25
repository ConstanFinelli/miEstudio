package study

import (
	"strconv"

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
	group := router.Group("/study-sessions", authMiddleware)
	group.Post("/", h.Create)
	group.Get("/stats", h.GetStats)
}

func (h *Handler) Create(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	var dto CreateStudySessionDTO
	if err := c.BodyParser(&dto); err != nil {
		return common.SendError(c, fiber.StatusBadRequest, "Datos de sesión inválidos", err.Error())
	}

	created, err := h.service.CreateSession(c.Context(), userID, dto)
	if err != nil {
		return common.SendError(c, fiber.StatusBadRequest, err.Error())
	}
	return common.SendCreated(c, created)
}

func (h *Handler) GetStats(c *fiber.Ctx) error {
	userID := common.GetUserID(c)
	days := 30
	if dStr := c.Query("days"); dStr != "" {
		if parsed, err := strconv.Atoi(dStr); err == nil && parsed > 0 {
			days = parsed
		}
	}

	stats, err := h.service.GetStats(c.Context(), userID, days)
	if err != nil {
		return common.SendError(c, fiber.StatusInternalServerError, "Error al obtener estadísticas de estudio", err.Error())
	}
	return common.SendSuccess(c, stats)
}
