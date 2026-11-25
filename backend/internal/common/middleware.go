package common

import (
	"fmt"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/limiter"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"

	"miestudio/backend/internal/config"
)

func SetupMiddlewares(app *fiber.App, cfg *config.Config) {
	app.Use(recover.New())
	app.Use(logger.New(logger.Config{
		Format: "[${time}] ${status} - ${latency} ${method} ${path}\n",
	}))

	allowedOrigins := strings.Join(cfg.CORSOrigins, ", ")
	app.Use(cors.New(cors.Config{
		AllowOrigins:     allowedOrigins,
		AllowHeaders:     "Origin, Content-Type, Accept, Authorization, Range, X-Active-Carrera-ID",
		AllowMethods:     "GET, POST, HEAD, PUT, DELETE, PATCH, OPTIONS",
		AllowCredentials: true,
		ExposeHeaders:    "Content-Range, Accept-Ranges, Content-Length, Content-Disposition",
	}))
}

// NewRateLimiter crea un middleware de rate limiting por usuario autenticado o IP.
func NewRateLimiter(max int, expiration time.Duration) fiber.Handler {
	return limiter.New(limiter.Config{
		Max:        max,
		Expiration: expiration,
		KeyGenerator: func(c *fiber.Ctx) string {
			if uid := GetUserID(c); uid != "" {
				return fmt.Sprintf("rl_u_%s_%s", c.Route().Path, uid)
			}
			return fmt.Sprintf("rl_ip_%s_%s", c.Route().Path, c.IP())
		},
		LimitReached: func(c *fiber.Ctx) error {
			return SendError(
				c,
				fiber.StatusTooManyRequests,
				"Demasiadas solicitudes. Por favor, aguardá un momento antes de volver a intentarlo.",
			)
		},
	})
}
