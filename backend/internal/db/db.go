package db

import (
	"fmt"
	"log"
	"time"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"miestudio/backend/internal/config"
	"miestudio/backend/internal/features/auth"
	"miestudio/backend/internal/features/calendar"
	"miestudio/backend/internal/features/carreras"
	"miestudio/backend/internal/features/evaluaciones"
	"miestudio/backend/internal/features/flashcards"
	"miestudio/backend/internal/features/materials"
	"miestudio/backend/internal/features/notes"
	"miestudio/backend/internal/features/profile"
	"miestudio/backend/internal/features/schedules"
	"miestudio/backend/internal/features/study"
	"miestudio/backend/internal/features/subjects"
)

func Init(cfg *config.Config) (*gorm.DB, error) {
	dsn := cfg.GetMySQLDSN()
	log.Printf("[DB] Conectando a MySQL en %s:%s/%s...", cfg.DBHost, cfg.DBPort, cfg.DBName)

	db, err := gorm.Open(mysql.Open(dsn), &gorm.Config{
		Logger:                                   logger.Default.LogMode(logger.Warn),
		DisableForeignKeyConstraintWhenMigrating: true,
	})
	if err != nil {
		return nil, fmt.Errorf("falló conexión a MySQL: %w", err)
	}

	// Configurar pool de conexiones para estabilidad y límites en hosting gratuito
	if sqlDB, err := db.DB(); err == nil {
		sqlDB.SetMaxOpenConns(20)
		sqlDB.SetMaxIdleConns(5)
		sqlDB.SetConnMaxLifetime(30 * time.Minute)
		sqlDB.SetConnMaxIdleTime(5 * time.Minute)
	}

	log.Println("[DB] Conexión establecida. Ejecutando migraciones automáticas...")
	err = db.AutoMigrate(
		&auth.Usuario{},
		&auth.RefreshToken{},
		&auth.PasswordResetToken{},
		&auth.EmailVerificationToken{},
		&carreras.Carrera{},
		&carreras.AprobacionHistorica{},
		&subjects.Materia{},
		&evaluaciones.Evaluacion{},
		&notes.Apunte{},
		&calendar.EventoCalendario{},
		&materials.Material{},
		&profile.Perfil{},
		&schedules.HorarioCursada{},
		&flashcards.Flashcard{},
		&study.StudySession{},
	)
	if err != nil {
		return nil, fmt.Errorf("error durante migraciones: %w", err)
	}

	// Permitir fecha nula en evaluaciones (para evaluaciones pasadas o sin fecha exacta)
	_ = db.Exec("ALTER TABLE evaluacions MODIFY COLUMN fecha datetime(3) NULL")

	log.Println("[DB] Migraciones ejecutadas con éxito.")
	return db, nil
}
