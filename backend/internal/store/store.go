package store

import (
	"context"

	"stock-monitor/internal/models"
)

// Store defines the interface for price data persistence.
type Store interface {
	SavePrice(ctx context.Context, point models.PricePoint) error
	GetLatestPrices(ctx context.Context) (map[string]models.PricePoint, error)
	GetHistory(ctx context.Context, symbol string, limit int) ([]models.PricePoint, error)
}
