package importer

import (
	"context"
	"testing"

	"github.com/aliAljaffer/grooszy/parsers/statement"
)

func TestUploadWithoutPeriodStoresNullPeriod(t *testing.T) {
	store := testStore(t)
	svc := NewService(store)
	ctx := context.Background()

	stmt := testStatement("00000000000003", []statement.Transaction{tx("2026-01-05", 2575, 0, "card purchase one")})
	stmt.PeriodStart = ""
	stmt.PeriodEnd = ""
	p := upload(t, svc, []byte("statement without period"), stmt)

	var start, end *string
	if err := store.pool.QueryRow(ctx, `select period_start::text, period_end::text from statement_import where id = $1`, p.ImportID).Scan(&start, &end); err != nil {
		t.Fatalf("read period: %v", err)
	}
	if start != nil || end != nil {
		t.Fatalf("period = %v to %v, want NULL to NULL", deref(start), deref(end))
	}
	if p.PeriodStart != "" || p.PeriodEnd != "" {
		t.Fatalf("preview period = %q to %q, want empty", p.PeriodStart, p.PeriodEnd)
	}
}
