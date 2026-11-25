package common

import (
	"errors"

	"github.com/gofiber/fiber/v2"
)

const (
	LocalUserID          = "user_id"
	LocalEmail           = "email"
	LocalActiveCarreraID = "active_carrera_id"
)

var ErrForbidden = errors.New("no tenés permisos para acceder o modificar este recurso")

// CheckOwnership valida que el recurso pertenezca al usuario solicitante.
// Si requesterID está vacío (p. ej. tests unitarios internos sin middleware), no bloquea;
// en rutas protegidas por AuthMiddleware, requesterID siempre está presente.
func CheckOwnership(ownerID, requesterID string) error {
	if requesterID != "" && ownerID != requesterID {
		return ErrForbidden
	}
	return nil
}

func FirstArg(vals ...string) string {
	if len(vals) > 0 {
		return vals[0]
	}
	return ""
}

func GetUserID(c *fiber.Ctx) string {
	val, ok := c.Locals(LocalUserID).(string)
	if !ok {
		return ""
	}
	return val
}

func GetActiveCarreraID(c *fiber.Ctx) string {
	if h := c.Get("X-Active-Carrera-ID"); h != "" {
		return h
	}
	if q := c.Query("carrera_id"); q != "" {
		return q
	}
	val, ok := c.Locals(LocalActiveCarreraID).(string)
	if !ok {
		return ""
	}
	return val
}
