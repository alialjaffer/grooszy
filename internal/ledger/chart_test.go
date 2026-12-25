package ledger

import (
	"encoding/json"
	"testing"
)

func TestChartViewKeepsOnlyDayAndDebit(t *testing.T) {
	res := TransactionResult{
		Rows: []TransactionRow{
			{ID: 1, PostedDate: "2026-01-05", Debit: 2575, Description: "shop", Credit: 0},
			{ID: 2, PostedDate: "2026-01-06", Credit: 900, Description: "salary"},
		},
		TotalCount:  9,
		TotalDebit:  2575,
		TotalCredit: 900,
	}

	b, err := json.Marshal(res.ChartView())
	if err != nil {
		t.Fatal(err)
	}
	var got struct {
		Rows  []map[string]any `json:"rows"`
		Total *int64           `json:"total_count"`
	}
	if err := json.Unmarshal(b, &got); err != nil {
		t.Fatal(err)
	}
	if got.Total == nil || *got.Total != 9 {
		t.Fatalf("total_count = %v, want 9", got.Total)
	}
	if len(got.Rows) != 2 {
		t.Fatalf("rows = %d, want 2", len(got.Rows))
	}
	for _, row := range got.Rows {
		if len(row) != 2 {
			t.Fatalf("row keys = %v, want posted_date and debit only", row)
		}
		if _, ok := row["posted_date"]; !ok {
			t.Fatalf("row %v has no posted_date", row)
		}
		if _, ok := row["debit"]; !ok {
			t.Fatalf("row %v has no debit", row)
		}
	}
}

func TestChartViewOfEmptyResultIsEmptyArray(t *testing.T) {
	b, err := json.Marshal(TransactionResult{}.ChartView())
	if err != nil {
		t.Fatal(err)
	}
	if string(b) != `{"rows":[],"total_count":0}` {
		t.Fatalf("json = %s", b)
	}
}
