package config

import (
	"fmt"
	"log"
	"os"
	"strings"

	"github.com/joho/godotenv"
)

const defaultJWTSecret = "miestudio-super-secret-jwt-key-change-in-production-32bytes"

type Config struct {
	Env                 string
	Port                string
	DBDriver            string
	DatabaseURL         string
	DBUser              string
	DBPassword          string
	DBHost              string
	DBPort              string
	DBName              string
	DBTLS               string
	StorageDir          string
	StorageDriver       string
	R2AccountID         string
	R2AccessKeyID       string
	R2SecretAccessKey   string
	R2BucketName        string
	R2Endpoint          string
	R2PublicURL         string
	R2PresignedRedirect bool
	CORSOrigins         []string
	JWTSecret           string
	EncryptionKey       string
	GeminiAPIKey        string
	GeminiModel         string
	SMTPHost            string
	SMTPPort            string
	SMTPUser            string
	SMTPPassword        string
	SMTPFrom            string
	FrontendURL         string
}

func Load() *Config {
	// Intentar cargar .env desde distintas rutas relativas comunes según desde dónde se lance la app
	candidatePaths := []string{
		".env",
		"../.env",
		"../../.env",
		"backend/.env",
	}
	for _, envPath := range candidatePaths {
		if _, err := os.Stat(envPath); err == nil {
			_ = godotenv.Load(envPath)
			break
		}
	}

	env := strings.ToLower(getEnv("ENV", "development"))
	port := getEnv("PORT", "8080")
	databaseURL := strings.TrimSpace(getEnv("DATABASE_URL", ""))
	dbDriver := strings.ToLower(getEnv("DB_DRIVER", "mysql"))
	if strings.HasPrefix(databaseURL, "postgres://") || strings.HasPrefix(databaseURL, "postgresql://") {
		dbDriver = "postgres"
	}
	dbUser := getEnv("DB_USER", "miestudio")
	dbPassword := getEnv("DB_PASSWORD", "miestudio123")
	dbHost := getEnv("DB_HOST", "127.0.0.1")
	defaultDBPort := "3306"
	if dbDriver == "postgres" || dbDriver == "postgresql" {
		defaultDBPort = "5432"
	}
	dbPort := getEnv("DB_PORT", defaultDBPort)
	dbName := getEnv("DB_NAME", "miestudio")
	dbTLS := strings.TrimSpace(getEnv("DB_TLS", ""))
	storageDir := getEnv("STORAGE_DIR", "./uploads")
	storageDriver := strings.ToLower(getEnv("STORAGE_DRIVER", "local"))
	r2AccountID := getEnv("R2_ACCOUNT_ID", "")
	r2AccessKeyID := getEnv("R2_ACCESS_KEY_ID", "")
	r2SecretAccessKey := getEnv("R2_SECRET_ACCESS_KEY", "")
	r2BucketName := getEnv("R2_BUCKET_NAME", "miestudio-materiales")
	r2Endpoint := getEnv("R2_ENDPOINT", "")
	if r2Endpoint == "" && r2AccountID != "" {
		r2Endpoint = fmt.Sprintf("https://%s.r2.cloudflarestorage.com", r2AccountID)
	}
	r2PublicURL := getEnv("R2_PUBLIC_URL", "")
	r2PresignedRedirect := strings.EqualFold(getEnv("R2_PRESIGNED_REDIRECT", "false"), "true")

	jwtSecret := getEnv("JWT_SECRET", defaultJWTSecret)
	if env == "production" && jwtSecret == defaultJWTSecret {
		log.Fatalf("ERROR CRÍTICO DE SEGURIDAD: JWT_SECRET debe definirse explícitamente cuando ENV=production")
	}
	encryptionKey := getEnv("ENCRYPTION_KEY", jwtSecret)
	geminiAPIKey := getEnv("GEMINI_API_KEY", "")
	geminiModel := getEnv("GEMINI_MODEL", "gemini-3.8-flash")

	smtpHost := getEnv("SMTP_HOST", "")
	smtpPort := getEnv("SMTP_PORT", "587")
	smtpUser := getEnv("SMTP_USER", "")
	smtpPassword := getEnv("SMTP_PASSWORD", "")
	smtpFrom := getEnv("SMTP_FROM", "miEstudio <no-reply@miestudio.app>")
	frontendURL := getEnv("FRONTEND_URL", "http://localhost:5173")

	corsStr := getEnv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
	corsOrigins := strings.Split(corsStr, ",")
	for i := range corsOrigins {
		corsOrigins[i] = strings.TrimSpace(corsOrigins[i])
	}

	return &Config{
		Env:                 env,
		Port:                port,
		DBDriver:            dbDriver,
		DatabaseURL:         databaseURL,
		DBUser:              dbUser,
		DBPassword:          dbPassword,
		DBHost:              dbHost,
		DBPort:              dbPort,
		DBName:              dbName,
		DBTLS:               dbTLS,
		StorageDir:          storageDir,
		StorageDriver:       storageDriver,
		R2AccountID:         r2AccountID,
		R2AccessKeyID:       r2AccessKeyID,
		R2SecretAccessKey:   r2SecretAccessKey,
		R2BucketName:        r2BucketName,
		R2Endpoint:          r2Endpoint,
		R2PublicURL:         r2PublicURL,
		R2PresignedRedirect: r2PresignedRedirect,
		CORSOrigins:         corsOrigins,
		JWTSecret:           jwtSecret,
		EncryptionKey:       encryptionKey,
		GeminiAPIKey:        geminiAPIKey,
		GeminiModel:         geminiModel,
		SMTPHost:            smtpHost,
		SMTPPort:            smtpPort,
		SMTPUser:            smtpUser,
		SMTPPassword:        smtpPassword,
		SMTPFrom:            smtpFrom,
		FrontendURL:         frontendURL,
	}
}

func (c *Config) GetMySQLDSN() string {
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		c.DBUser, c.DBPassword, c.DBHost, c.DBPort, c.DBName)
	if c.DBTLS == "true" || c.DBTLS == "skip-verify" {
		dsn += "&tls=" + c.DBTLS
	}
	return dsn
}

func (c *Config) GetPostgresDSN() string {
	if c.DatabaseURL != "" {
		return c.DatabaseURL
	}
	sslMode := "disable"
	if c.DBTLS == "true" || c.DBTLS == "require" {
		sslMode = "require"
	}
	return fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=%s TimeZone=America/Argentina/Buenos_Aires",
		c.DBHost, c.DBUser, c.DBPassword, c.DBName, c.DBPort, sslMode)
}

func getEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}
