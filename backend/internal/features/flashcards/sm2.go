package flashcards

import (
	"math"
	"time"
)

// CalculateSM2 aplica el algoritmo SM-2 adaptado a 4 niveles de respuesta:
// quality: 0 (Otra vez), 1 (Difícil), 2 (Bien), 3 (Fácil).
func CalculateSM2(ease float64, interval int, reps int, quality int, now ...time.Time) (float64, int, int, time.Time) {
	refTime := time.Now()
	if len(now) > 0 && !now[0].IsZero() {
		refTime = now[0]
	}

	if ease < 1.3 {
		ease = 2.5
	}

	var newReps int
	var newInterval int
	var newEase float64

	switch {
	case quality <= 0:
		// Otra vez: reiniciar repeticiones y repasar hoy/mañana
		newReps = 0
		newInterval = 1
		newEase = math.Max(1.3, ease-0.2)
	case quality == 1:
		// Difícil
		if reps == 0 {
			newInterval = 1
		} else {
			newInterval = int(math.Max(2, math.Round(float64(interval)*1.2)))
		}
		newReps = reps + 1
		newEase = math.Max(1.3, ease-0.15)
	case quality == 2:
		// Bien
		if reps == 0 {
			newInterval = 1
		} else if reps == 1 {
			newInterval = 6
		} else {
			newInterval = int(math.Max(1, math.Round(float64(interval)*ease)))
		}
		newReps = reps + 1
		newEase = ease
	default:
		// Fácil (quality >= 3)
		if reps == 0 {
			newInterval = 4
		} else if reps == 1 {
			newInterval = 8
		} else {
			newInterval = int(math.Max(1, math.Round(float64(interval)*ease*1.3)))
		}
		newReps = reps + 1
		newEase = math.Min(3.0, ease+0.15)
	}

	newEase = math.Round(newEase*100) / 100
	nextReview := refTime.Add(time.Duration(newInterval) * 24 * time.Hour)
	return newEase, newInterval, newReps, nextReview
}
