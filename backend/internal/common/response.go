package common

import (
	"errors"

	"github.com/gofiber/fiber/v2"
)

type ErrorResponse struct {
	Error   string `json:"error"`
	Details string `json:"details,omitempty"`
}

func SendError(c *fiber.Ctx, status int, message string, details ...string) error {
	resp := ErrorResponse{Error: message}
	if len(details) > 0 {
		resp.Details = details[0]
	}
	return c.Status(status).JSON(resp)
}

// SendServiceError retorna 403 si es ErrForbidden o el status indicado en caso contrario.
func SendServiceError(c *fiber.Ctx, fallbackStatus int, message string, err error) error {
	if errors.Is(err, ErrForbidden) {
		return SendError(c, fiber.StatusForbidden, err.Error())
	}
	return SendError(c, fallbackStatus, message, err.Error())
}

func SendSuccess(c *fiber.Ctx, data interface{}) error {
	return c.Status(fiber.StatusOK).JSON(data)
}

func SendCreated(c *fiber.Ctx, data interface{}) error {
	return c.Status(fiber.StatusCreated).JSON(data)
}
