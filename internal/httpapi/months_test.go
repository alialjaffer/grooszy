package httpapi

import (
	"testing"
	"time"
)

func TestMonthsBackAcrossMonthEnd(t *testing.T) {
	cases := []struct {
		name string
		now  time.Time
		n    int
		want string
	}{
		{"read window from 31 March", time.Date(2026, 3, 31, 12, 0, 0, 0, time.UTC), 11, "2025-04"},
		{"chat window from 31 July", time.Date(2026, 7, 31, 12, 0, 0, 0, time.UTC), 5, "2026-02"},
		{"January crosses year", time.Date(2026, 1, 15, 0, 0, 0, 0, time.UTC), 11, "2025-02"},
		{"zero months is this month", time.Date(2026, 12, 25, 0, 0, 0, 0, time.UTC), 0, "2026-12"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := monthsBack(tc.now, tc.n); got != tc.want {
				t.Fatalf("monthsBack(%s, %d) = %q, want %q", tc.now.Format("2006-01-02"), tc.n, got, tc.want)
			}
		})
	}
}
