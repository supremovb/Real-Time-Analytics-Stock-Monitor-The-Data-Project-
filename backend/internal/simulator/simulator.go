package simulator

import (
	"context"
	"encoding/json"
	"log"
	"math"
	"math/rand"
	"time"

	"stock-monitor/internal/hub"
	"stock-monitor/internal/models"
	"stock-monitor/internal/store"
)

type assetConfig struct {
	Symbol     string
	Name       string
	BasePrice  float64
	Volatility float64 // per-tick volatility
}

var assets = []assetConfig{
	{"BTC", "Bitcoin", 95000, 0.0008},
	{"ETH", "Ethereum", 5500, 0.0012},
	{"SOL", "Solana", 250, 0.0018},
	{"ADA", "Cardano", 0.85, 0.0015},
	{"DOT", "Polkadot", 12, 0.0014},
}

// Simulator generates realistic price data using geometric Brownian motion.
type Simulator struct {
	store   store.Store
	hub     *hub.Hub
	prices  map[string]float64
	opens   map[string]float64
	highs   map[string]float64
	lows    map[string]float64
	volumes map[string]float64
	rng     *rand.Rand
}

// New creates a new Simulator.
func New(s store.Store, h *hub.Hub) *Simulator {
	prices := make(map[string]float64)
	opens := make(map[string]float64)
	highs := make(map[string]float64)
	lows := make(map[string]float64)
	volumes := make(map[string]float64)

	for _, a := range assets {
		prices[a.Symbol] = a.BasePrice
		opens[a.Symbol] = a.BasePrice
		highs[a.Symbol] = a.BasePrice
		lows[a.Symbol] = a.BasePrice
	}

	return &Simulator{
		store:   s,
		hub:     h,
		prices:  prices,
		opens:   opens,
		highs:   highs,
		lows:    lows,
		volumes: volumes,
		rng:     rand.New(rand.NewSource(time.Now().UnixNano())),
	}
}

// Start begins generating price data every second.
func (s *Simulator) Start() {
	log.Println("Price simulator started")
	ticker := time.NewTicker(1 * time.Second)
	defer ticker.Stop()

	for range ticker.C {
		s.tick()
	}
}

func (s *Simulator) tick() {
	ctx := context.Background()
	now := time.Now().UnixMilli()

	for _, asset := range assets {
		sym := asset.Symbol

		// Geometric Brownian Motion: S(t+1) = S(t) * exp(sigma * Z)
		z := s.rng.NormFloat64()
		change := math.Exp(asset.Volatility * z)
		newPrice := s.prices[sym] * change

		// Clamp to prevent extreme drift
		if newPrice < asset.BasePrice*0.5 {
			newPrice = asset.BasePrice * 0.5
		}
		if newPrice > asset.BasePrice*2.0 {
			newPrice = asset.BasePrice * 2.0
		}

		s.prices[sym] = newPrice

		if newPrice > s.highs[sym] {
			s.highs[sym] = newPrice
		}
		if newPrice < s.lows[sym] {
			s.lows[sym] = newPrice
		}

		// Simulate trading volume
		s.volumes[sym] += math.Abs(s.rng.NormFloat64()) * asset.BasePrice * 100

		changeAbs := newPrice - s.opens[sym]
		changePct := (changeAbs / s.opens[sym]) * 100

		point := models.PricePoint{
			Symbol:    sym,
			Name:      asset.Name,
			Price:     roundTo(newPrice, 2),
			Open:      roundTo(s.opens[sym], 2),
			High:      roundTo(s.highs[sym], 2),
			Low:       roundTo(s.lows[sym], 2),
			Volume:    roundTo(s.volumes[sym], 2),
			Change:    roundTo(changeAbs, 2),
			ChangePct: roundTo(changePct, 2),
			Timestamp: now,
		}

		if err := s.store.SavePrice(ctx, point); err != nil {
			log.Printf("Failed to save price for %s: %v", sym, err)
		}

		msg := models.WSMessage{
			Type:   "update",
			Symbol: sym,
			Data:   point,
		}
		data, err := json.Marshal(msg)
		if err != nil {
			continue
		}
		s.hub.Broadcast(data)
	}
}

func roundTo(val float64, decimals int) float64 {
	pow := math.Pow(10, float64(decimals))
	return math.Round(val*pow) / pow
}
