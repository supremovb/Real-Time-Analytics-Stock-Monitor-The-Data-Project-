package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"stock-monitor/internal/handlers"
	"stock-monitor/internal/hub"
	"stock-monitor/internal/simulator"
	"stock-monitor/internal/store"
)

func main() {
	port := env("PORT", "8080")
	redisURL := env("REDIS_URL", "")

	// Initialize data store
	var dataStore store.Store
	if redisURL != "" {
		rs, err := store.NewRedisStore(redisURL)
		if err != nil {
			log.Printf("Redis connection failed: %v — using in-memory store", err)
			dataStore = store.NewMemoryStore()
		} else {
			log.Println("Connected to Redis")
			dataStore = rs
		}
	} else {
		log.Println("No REDIS_URL set — using in-memory store")
		dataStore = store.NewMemoryStore()
	}

	// Initialize WebSocket hub
	h := hub.New()
	go h.Run()

	// Start price simulator
	sim := simulator.New(dataStore, h)
	go sim.Start()

	// Setup HTTP routes
	mux := http.NewServeMux()
	api := handlers.NewAPI(dataStore)
	ws := handlers.NewWebSocket(h, dataStore)

	mux.HandleFunc("/api/prices", api.GetPrices)
	mux.HandleFunc("/api/history/", api.GetHistory)
	mux.HandleFunc("/ws", ws.Handle)

	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      cors(mux),
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown
	go func() {
		sig := make(chan os.Signal, 1)
		signal.Notify(sig, syscall.SIGINT, syscall.SIGTERM)
		<-sig
		log.Println("Shutting down...")
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		srv.Shutdown(ctx)
	}()

	log.Printf("Server listening on :%s", port)
	if err := srv.ListenAndServe(); err != http.ErrServerClosed {
		log.Fatalf("Server error: %v", err)
	}
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
