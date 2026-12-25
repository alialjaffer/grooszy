package importer

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5"
)

type merchantKey struct {
	raw, billerCode, billerAccount string
}

type billerKey struct {
	code, account string
}

// merchantResolver answers every merchant lookup of one commit with one query.
// Merchants it creates join its maps, so a later row in the same import finds them.
type merchantResolver struct {
	byCanonical map[string]int64
	byBiller    map[billerKey]int64
	resolved    map[merchantKey]int64
}

func importMerchantKeys(preview *Preview, selected []int) ([]merchantKey, error) {
	var keys []merchantKey
	seen := map[merchantKey]bool{}
	for _, i := range selected {
		if i < 0 || i >= len(preview.Rows) {
			return nil, fmt.Errorf("row %d is out of range", i)
		}
		t := preview.Rows[i].Transaction
		if t.MerchantRaw == "" {
			continue
		}
		k := merchantKey{t.MerchantRaw, t.BillerCode, t.BillerAccount}
		if !seen[k] {
			seen[k] = true
			keys = append(keys, k)
		}
	}
	return keys, nil
}

func hasBiller(k merchantKey) bool {
	return k.billerCode != "" && k.billerAccount != ""
}

func loadMerchantResolver(ctx context.Context, tx pgx.Tx, keys []merchantKey) (*merchantResolver, error) {
	r := &merchantResolver{
		byCanonical: map[string]int64{},
		byBiller:    map[billerKey]int64{},
		resolved:    map[merchantKey]int64{},
	}
	canonicals := []string{}
	billerCodes := []string{}
	billerAccounts := []string{}
	seen := map[string]bool{}
	for _, k := range keys {
		c := NormalizeMerchant(k.raw)
		if !seen[c] {
			seen[c] = true
			canonicals = append(canonicals, c)
		}
		if hasBiller(k) {
			billerCodes = append(billerCodes, k.billerCode)
			billerAccounts = append(billerAccounts, k.billerAccount)
		}
	}
	if len(keys) == 0 {
		return r, nil
	}

	rows, err := tx.Query(ctx, `
		select m.id, m.canonical_name, m.biller_code, m.biller_account
		from merchant m
		where m.canonical_name = any($1)
		   or exists (
		       select 1 from unnest($2::text[], $3::text[]) as b(code, account)
		       where m.biller_code = b.code and m.biller_account = b.account)`,
		canonicals, billerCodes, billerAccounts)
	if err != nil {
		return nil, fmt.Errorf("find merchants: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var id int64
		var canonical string
		var code, account *string
		if err := rows.Scan(&id, &canonical, &code, &account); err != nil {
			return nil, fmt.Errorf("read merchant row: %w", err)
		}
		r.byCanonical[canonical] = id
		if code != nil && account != nil {
			r.byBiller[billerKey{*code, *account}] = id
		}
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("read merchants: %w", err)
	}
	return r, nil
}

// resolve returns the merchant for k, creating it when no biller identity or
// canonical name matches. It checks the biller identity first, as findOrCreateMerchant does.
func (r *merchantResolver) resolve(ctx context.Context, tx pgx.Tx, k merchantKey) (int64, error) {
	if id, ok := r.resolved[k]; ok {
		return id, nil
	}
	canonical := NormalizeMerchant(k.raw)
	if hasBiller(k) {
		if id, ok := r.byBiller[billerKey{k.billerCode, k.billerAccount}]; ok {
			r.resolved[k] = id
			return id, nil
		}
	}
	if id, ok := r.byCanonical[canonical]; ok {
		r.resolved[k] = id
		return id, nil
	}

	id, err := createMerchant(ctx, tx, k.raw, canonical, k.billerCode, k.billerAccount)
	if err != nil {
		return 0, err
	}
	r.byCanonical[canonical] = id
	if hasBiller(k) {
		r.byBiller[billerKey{k.billerCode, k.billerAccount}] = id
	}
	r.resolved[k] = id
	return id, nil
}

func createMerchant(ctx context.Context, tx pgx.Tx, merchantRaw, canonical, billerCode, billerAccount string) (int64, error) {
	isBNPL := IsBNPLMerchant(canonical)
	var id int64
	err := tx.QueryRow(ctx, `
		insert into merchant (canonical_name, biller_code, biller_account, is_bnpl)
		values ($1, nullif($2, ''), nullif($3, ''), $4)
		returning id`,
		canonical, billerCode, billerAccount, isBNPL).Scan(&id)
	if err != nil {
		return 0, fmt.Errorf("create merchant: %w", err)
	}

	if merchantRaw != canonical {
		_, err := tx.Exec(ctx, `
			insert into merchant_alias (merchant_id, raw)
			values ($1, $2)
			on conflict (raw) do nothing`,
			id, merchantRaw)
		if err != nil {
			return 0, fmt.Errorf("create alias: %w", err)
		}
	}
	return id, nil
}
