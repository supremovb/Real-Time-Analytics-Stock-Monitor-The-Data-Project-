package store

import (
	"context"
	"sync"

	"stock-monitor/internal/models"
)

const maxHistorySize = 3600

// MemoryStore is an in-memory implementation of Store.
type MemoryStore struct {
	latest  map[string]models.PricePoint
	history map[string][]models.PricePoint
	mu      sync.RWMutex
}

// NewMemoryStore creates a new in-memory store.
func NewMemoryStore() *MemoryStore {
	return &MemoryStore{
		latest:  make(map[string]models.PricePoint),
		history: make(map[string][]models.PricePoint),
	}
}

func (s *MemoryStore) SavePrice(_ context.Context, point models.PricePoint) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.latest[point.Symbol] = point

	hist := s.history[point.Symbol]
	hist = append(hist, point)
	if len(hist) > maxHistorySize {
		hist = hist[len(hist)-maxHistorySize:]
	}
	s.history[point.Symbol] = hist

	return nil
}

func (s *MemoryStore) GetLatestPrices(_ context.Context) (map[string]models.PricePoint, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	result := make(map[string]models.PricePoint, len(s.latest))
	for k, v := range s.latest {
		result[k] = v
	}
	return result, nil
}

func (s *MemoryStore) GetHistory(_ context.Context, symbol string, limit int) ([]models.PricePoint, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	hist := s.history[symbol]
	if limit > 0 && len(hist) > limit {
		hist = hist[len(hist)-limit:]
	}

	result := make([]models.PricePoint, len(hist))
	copy(result, hist)
	return result, nil
}
