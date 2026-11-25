package flashcards

import (
	"testing"
	"time"
)

func TestCalculateSM2(t *testing.T) {
	now := time.Date(2026, 11, 24, 12, 0, 0, 0, time.UTC)

	// 1. Bien en tarjeta nueva -> intervalo 1 día, reps 1
	ease, interval, reps, next := CalculateSM2(2.5, 0, 0, 2, now)
	if interval != 1 || reps != 1 || ease != 2.5 {
		t.Fatalf("step 1 unexpected: ease=%v interval=%d reps=%d", ease, interval, reps)
	}
	if !next.Equal(now.Add(24 * time.Hour)) {
		t.Errorf("expected next review +1d, got %v", next)
	}

	// 2. Segunda vez Bien -> intervalo 6 días, reps 2
	ease, interval, reps, _ = CalculateSM2(ease, interval, reps, 2, now)
	if interval != 6 || reps != 2 {
		t.Fatalf("step 2 unexpected: ease=%v interval=%d reps=%d", ease, interval, reps)
	}

	// 3. Tercera vez Fácil -> crece intervalo y ease
	ease, interval, reps, _ = CalculateSM2(ease, interval, reps, 3, now)
	if interval <= 6 || reps != 3 || ease <= 2.5 {
		t.Fatalf("step 3 unexpected: ease=%v interval=%d reps=%d", ease, interval, reps)
	}

	// 4. Olvidada (quality 0) -> reinicia reps a 0 y reduce ease
	newEase, newInterval, newReps, _ := CalculateSM2(ease, interval, reps, 0, now)
	if newReps != 0 || newInterval != 1 || newEase >= ease {
		t.Fatalf("reset unexpected: ease=%v interval=%d reps=%d", newEase, newInterval, newReps)
	}
}
