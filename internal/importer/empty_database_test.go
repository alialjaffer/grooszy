package importer

import (
	"context"
	"encoding/json"
	"testing"
)

func TestHistoryReturnsEmptyArrayNotNull(t *testing.T) {
	store := testStore(t)
	defer store.Close()

	history, err := store.History(context.Background(), 999)
	if err != nil {
		t.Fatalf("History failed: %v", err)
	}

	if history == nil {
		t.Fatal("History returned nil instead of empty slice")
	}

	if len(history) != 0 {
		t.Fatalf("Expected empty slice, got %d rows", len(history))
	}

	data, err := json.Marshal(history)
	if err != nil {
		t.Fatalf("Marshal failed: %v", err)
	}

	if string(data) == `null` {
		t.Fatal("JSON contains null instead of []")
	}
}
