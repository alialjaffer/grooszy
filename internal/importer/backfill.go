package importer

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

// BackfillMerchants resolves merchant_id for all transactions where merchant_id
// is null and merchant_raw is non-empty. It uses the same normalizer and BNPL
// logic as the import commit, so the results are consistent.
//
// The operation is idempotent: it only touches rows where merchant_id is null.
// It runs in batches to keep memory use safe on large tables.
func BackfillMerchants(ctx context.Context, pool *pgxpool.Pool) error {
	const batchSize = 1000

	for {
		tx, err := pool.Begin(ctx)
		if err != nil {
			return fmt.Errorf("begin transaction: %w", err)
		}

		var count int
		err = tx.QueryRow(ctx, `
			select count(*) from transaction
			where merchant_id is null and merchant_raw != ''`).Scan(&count)
		if err != nil {
			tx.Rollback(ctx)
			return fmt.Errorf("count unresolved: %w", err)
		}
		if count == 0 {
			tx.Rollback(ctx)
			return nil
		}

		rows, err := tx.Query(ctx, `
			select id, merchant_raw, coalesce(biller_code, ''), coalesce(biller_account, '')
			from transaction
			where merchant_id is null and merchant_raw != ''
			limit $1`, batchSize)
		if err != nil {
			tx.Rollback(ctx)
			return fmt.Errorf("query batch: %w", err)
		}

		type legacyRow struct {
			txID          int64
			merchantRaw   string
			billerCode    string
			billerAccount string
		}
		var legacy []legacyRow
		for rows.Next() {
			var row legacyRow
			if err := rows.Scan(&row.txID, &row.merchantRaw, &row.billerCode, &row.billerAccount); err != nil {
				rows.Close()
				tx.Rollback(ctx)
				return fmt.Errorf("scan row: %w", err)
			}
			legacy = append(legacy, row)
		}
		rows.Close()
		if err := rows.Err(); err != nil {
			tx.Rollback(ctx)
			return fmt.Errorf("read batch: %w", err)
		}

		var updates []struct {
			txID       int64
			merchantID int64
		}
		for _, row := range legacy {
			merchantID, err := findOrCreateMerchant(ctx, tx, row.merchantRaw, row.billerCode, row.billerAccount)
			if err != nil {
				tx.Rollback(ctx)
				return fmt.Errorf("resolve merchant for tx %d: %w", row.txID, err)
			}

			updates = append(updates, struct {
				txID       int64
				merchantID int64
			}{row.txID, merchantID})
		}

		for _, u := range updates {
			_, err := tx.Exec(ctx, `
				update transaction set merchant_id = $1
				where id = $2 and merchant_id is null`,
				u.merchantID, u.txID)
			if err != nil {
				tx.Rollback(ctx)
				return fmt.Errorf("update transaction %d: %w", u.txID, err)
			}
		}

		if err := tx.Commit(ctx); err != nil {
			return fmt.Errorf("commit batch: %w", err)
		}

		if len(updates) < batchSize {
			return nil
		}
	}
}
