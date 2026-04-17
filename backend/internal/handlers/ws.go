package handlers

import (
	"encoding/json"
	"log"
	"net/http"

	"stock-monitor/internal/hub"
	"stock-monitor/internal/models"
	"stock-monitor/internal/store"

	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

// WebSocket handles WebSocket connections.
type WebSocket struct {
	hub   *hub.Hub
	store store.Store
}

// NewWebSocket creates a new WebSocket handler.
func NewWebSocket(h *hub.Hub, s store.Store) *WebSocket {
	return &WebSocket{hub: h, store: s}
}

// Handle upgrades HTTP to WebSocket and registers the client.
func (ws *WebSocket) Handle(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WebSocket upgrade failed: %v", err)
		return
	}

	// Send initial snapshot before starting pumps
	ctx := r.Context()
	prices, _ := ws.store.GetLatestPrices(ctx)

	historyData := make(map[string][]models.PricePoint)
	for symbol := range prices {
		h, err := ws.store.GetHistory(ctx, symbol, 300)
		if err == nil {
			historyData[symbol] = h
		}
	}

	snapshot := models.WSMessage{
		Type: "snapshot",
		Data: map[string]interface{}{
			"prices":  prices,
			"history": historyData,
		},
	}

	if data, err := json.Marshal(snapshot); err == nil {
		conn.WriteMessage(websocket.TextMessage, data)
	}

	// Register client and start pumps
	client := ws.hub.NewClient(conn)
	go client.WritePump()
	go client.ReadPump()
}
