package ledger

// ChartDay is the part of a transaction that the spending chart plots.
type ChartDay struct {
	PostedDate string `json:"posted_date"`
	Debit      int64  `json:"debit"`
}

// ChartTransactions is the chart view of a TransactionResult. It keeps the same
// rows and total_count, reduced to the fields the chart reads.
type ChartTransactions struct {
	Rows       []ChartDay `json:"rows"`
	TotalCount int64      `json:"total_count"`
}

func (r TransactionResult) ChartView() ChartTransactions {
	days := make([]ChartDay, len(r.Rows))
	for i, t := range r.Rows {
		days[i] = ChartDay{PostedDate: t.PostedDate, Debit: t.Debit}
	}
	return ChartTransactions{Rows: days, TotalCount: r.TotalCount}
}
