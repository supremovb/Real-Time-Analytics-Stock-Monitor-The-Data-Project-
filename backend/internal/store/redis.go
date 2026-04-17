package store

import (
	"context"
	"encoding/json"
	"fmt"

	"stock-monitor/internal/models"

	"github.com/redis/go-redis/v9"
)

const redisMaxHistory = 3600

var trackedSymbols = []string{"BTC", "ETH", "SOL", "ADA", "DOT"}

// RedisStore is a Redis-backed implementation of Store.
type RedisStore struct {
	client *redis.Client
}

// NewRedisStore creates a new Redis store from a connection URL.
func NewRedisStore(url string) (*RedisStore, error) {
	opts, err := redis.ParseURL(url)
	if err != nil {
		return nil, fmt.Errorf("invalid redis URL: %w", err)
	}

	client := redis.NewClient(opts)
	if err := client.Ping(context.Background()).Err(); err != nil {
		return nil, fmt.Errorf("redis ping failed: %w", err)
	}

	return &RedisStore{client: client}, nil
}

func (s *RedisStore) SavePrice(ctx context.Context, point models.PricePoint) error {
	data, err := json.Marshal(point)
	if err != nil {
		return err
	}

	pipe := s.client.Pipeline()
	latestKey := fmt.Sprintf("latest:%s", point.Symbol)
	historyKey := fmt.Sprintf("history:%s", point.Symbol)

	pipe.Set(ctx, latestKey, data, 0)
	pipe.LPush(ctx, historyKey, data)
	pipe.LTrim(ctx, historyKey, 0, redisMaxHistory-1)

	_, err = pipe.Exec(ctx)
	return err
}

func (s *RedisStore) GetLatestPrices(ctx context.Context) (map[string]models.PricePoint, error) {
	result := make(map[string]models.PricePoint)

	for _, sym := range trackedSymbols {
		data, err := s.client.Get(ctx, fmt.Sprintf("latest:%s", sym)).Bytes()
		if err == redis.Nil {
			continue
		}
		if err != nil {
			return nil, err
		}

		var point models.PricePoint
		if err := json.Unmarshal(data, &point); err != nil {
			continue
		}
		result[sym] = point
	}

	return result, nil
}

func (s *RedisStore) GetHistory(ctx context.Context, symbol string, limit int) ([]models.PricePoint, error) {
	if limit <= 0 {
		limit = 300
	}

	key := fmt.Sprintf("history:%s", symbol)
	data, err := s.client.LRange(ctx, key, 0, int64(limit-1)).Result()
	if err != nil {
		return nil, err
	}

	// Redis list is newest-first (LPUSH), reverse for chronological order
	points := make([]models.PricePoint, 0, len(data))
	for i := len(data) - 1; i >= 0; i-- {
		var point models.PricePoint
		if err := json.Unmarshal([]byte(data[i]), &point); err != nil {
			continue
		}
		points = append(points, point)
	}

	return points, nil
}
