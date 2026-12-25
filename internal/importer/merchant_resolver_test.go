package importer

import (
	"context"
	"testing"

	"github.com/aliAljaffer/grooszy/parsers/statement"
)

func TestCommitReusesMerchantCreatedEarlierInSameImport(t *testing.T) {
	store := testStore(t)
	svc := NewService(store)
	ctx := context.Background()

	a := tx("2026-01-05", 2000, 0, "shop visit a")
	a.MerchantRaw = "SAMPLE SHOP #A1"
	b := tx("2026-01-06", 3000, 0, "shop visit b")
	b.MerchantRaw = "SAMPLE SHOP #B2"
	p := upload(t, svc, []byte("same merchant twice"), testStatement("00000000000021", []statement.Transaction{a, b}))
	if _, err := svc.Commit(ctx, p.ImportID, nil); err != nil {
		t.Fatalf("commit: %v", err)
	}

	var merchants int
	if err := store.pool.QueryRow(ctx, `select count(*) from merchant where canonical_name = 'SAMPLE SHOP'`).Scan(&merchants); err != nil {
		t.Fatal(err)
	}
	if merchants != 1 {
		t.Fatalf("merchants = %d, want 1", merchants)
	}
	var distinct int
	if err := store.pool.QueryRow(ctx, `select count(distinct merchant_id) from transaction where import_id = $1`, p.ImportID).Scan(&distinct); err != nil {
		t.Fatal(err)
	}
	if distinct != 1 {
		t.Fatalf("distinct merchant_id across rows = %d, want 1", distinct)
	}
}

func TestCommitMatchesExistingMerchantByBillerIdentity(t *testing.T) {
	store := testStore(t)
	svc := NewService(store)
	ctx := context.Background()

	first := tx("2026-01-05", 5000, 0, "biller payment one")
	first.MerchantRaw = "UTILITY CO"
	first.BillerCode = "1234"
	first.BillerAccount = "5678"
	p1 := upload(t, svc, []byte("biller one"), testStatement("00000000000022", []statement.Transaction{first}))
	if _, err := svc.Commit(ctx, p1.ImportID, nil); err != nil {
		t.Fatalf("commit one: %v", err)
	}

	second := tx("2026-01-09", 6000, 0, "biller payment two")
	second.MerchantRaw = "UTILITY COMPANY NEW NAME"
	second.BillerCode = "1234"
	second.BillerAccount = "5678"
	p2 := upload(t, svc, []byte("biller two"), testStatement("00000000000022", []statement.Transaction{second}))
	if _, err := svc.Commit(ctx, p2.ImportID, nil); err != nil {
		t.Fatalf("commit two: %v", err)
	}

	var merchants int
	if err := store.pool.QueryRow(ctx, `select count(*) from merchant where biller_code = '1234' and biller_account = '5678'`).Scan(&merchants); err != nil {
		t.Fatal(err)
	}
	if merchants != 1 {
		t.Fatalf("merchants with the biller identity = %d, want 1", merchants)
	}
}
