package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"stock-monitor/internal/store"
)

// API handles REST endpoints.
type API struct {
	store store.Store
}

// NewAPI creates a new API handler.
func NewAPI(s store.Store) *API {
	return &API{store: s}
}

// GetPrices returns the latest prices for all tracked assets.
func (a *API) GetPrices(w http.ResponseWriter, r *http.Request) {
	prices, err := a.store.GetLatestPrices(r.Context())
	if err != nil {
		http.Error(w, "Failed to fetch prices", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(prices)
}

// GetHistory returns price history for a specific symbol.
func (a *API) GetHistory(w http.ResponseWriter, r *http.Request) {
	// Extract symbol from path: /api/history/{symbol}
	parts := strings.Split(strings.TrimPrefix(r.URL.Path, "/api/history/"), "/")
	if len(parts) == 0 || parts[0] == "" {
		http.Error(w, "Symbol required", http.StatusBadRequest)
		return
	}
	symbol := strings.ToUpper(parts[0])

	limit := 300
	if l := r.URL.Query().Get("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil && parsed > 0 && parsed <= 3600 {
			limit = parsed
		}
	}

	history, err := a.store.GetHistory(r.Context(), symbol, limit)
	if err != nil {
		http.Error(w, "Failed to fetch history", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(history)
}
