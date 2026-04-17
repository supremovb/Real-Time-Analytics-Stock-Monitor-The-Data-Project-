import { type Component, For, Show, createEffect, createMemo, createSignal } from 'solid-js';
import { useWebSocket } from '../hooks/useWebSocket';
import PriceCard from './PriceCard';
import PriceChart from './PriceChart';
import styles from './Dashboard.module.css';

const SYMBOLS = ['BTC', 'ETH', 'SOL', 'ADA', 'DOT'];
const RANGE_OPTIONS = [30, 90, 180, 300];

type SortMode = 'default' | 'gainers' | 'price' | 'volume';

interface ActivityItem {
  id: string;
  symbol: string;
  message: string;
  tone: 'up' | 'down';
  time: string;
}

function formatCompactCurrency(value: number) {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
  return `$${value.toFixed(2)}`;
}

const Dashboard: Component = () => {
  const [selectedSymbol, setSelectedSymbol] = createSignal('BTC');
  const [search, setSearch] = createSignal('');
  const [sortBy, setSortBy] = createSignal<SortMode>('gainers');
  const [paused, setPaused] = createSignal(false);
  const [chartRange, setChartRange] = createSignal(90);
  const [watchlist, setWatchlist] = createSignal<string[]>(['BTC', 'ETH']);
  const [activity, setActivity] = createSignal<ActivityItem[]>([]);
  const { connected, prices, history } = useWebSocket({ paused });

  const seenTimestamps: Record<string, number> = {};

  createEffect(() => {
    for (const symbol of SYMBOLS) {
      const point = prices[symbol];
      if (!point || seenTimestamps[symbol] === point.timestamp) continue;

      seenTimestamps[symbol] = point.timestamp;
      const tone = point.changePct >= 0 ? 'up' : 'down';

      setActivity((prev) =>
        [
          {
            id: `${symbol}-${point.timestamp}`,
            symbol,
            message: `${symbol} ${tone === 'up' ? 'gained' : 'slipped'} ${Math.abs(point.changePct).toFixed(2)}%`,
            tone,
            time: new Date(point.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
          },
          ...prev,
        ].slice(0, 7)
      );
    }
  });

  const filteredSymbols = createMemo(() => {
    const query = search().trim().toLowerCase();
    const items = SYMBOLS.filter((symbol) => {
      const point = prices[symbol];
      if (!query) return true;
      return (
        symbol.toLowerCase().includes(query) ||
        point?.name.toLowerCase().includes(query)
      );
    });

    return [...items].sort((a, b) => {
      const left = prices[a];
      const right = prices[b];
      if (!left || !right) return 0;

      switch (sortBy()) {
        case 'gainers':
          return right.changePct - left.changePct;
        case 'price':
          return right.price - left.price;
        case 'volume':
          return right.volume - left.volume;
        default:
          return SYMBOLS.indexOf(a) - SYMBOLS.indexOf(b);
      }
    });
  });

  const selectedPrice = createMemo(() => prices[selectedSymbol()]);
  const selectedData = createMemo(() => {
    const data = history[selectedSymbol()] || [];
    return data.slice(-chartRange());
  });

  const totalMarketChange = createMemo(() => {
    let total = 0;
    let count = 0;
    for (const sym of SYMBOLS) {
      const point = prices[sym];
      if (!point) continue;
      total += point.changePct;
      count += 1;
    }
    return count ? total / count : 0;
  });

  const totalVolume = createMemo(() =>
    SYMBOLS.reduce((sum, sym) => sum + (prices[sym]?.volume || 0), 0)
  );

  const topMover = createMemo(() => {
    return SYMBOLS.reduce((best, sym) => {
      const current = prices[sym];
      const leader = prices[best];
      if (!current) return best;
      if (!leader || Math.abs(current.changePct) > Math.abs(leader.changePct)) {
        return sym;
      }
      return best;
    }, 'BTC');
  });

  const dayRangePosition = createMemo(() => {
    const point = selectedPrice();
    if (!point || point.high === point.low) return 50;
    return ((point.price - point.low) / (point.high - point.low)) * 100;
  });

  const isFavorite = createMemo(() => watchlist().includes(selectedSymbol()));

  const toggleWatchlist = () => {
    const symbol = selectedSymbol();
    setWatchlist((list) =>
      list.includes(symbol)
        ? list.filter((item) => item !== symbol)
        : [...list, symbol]
    );
  };

  return (
    <div class={styles.dashboard}>
      <section class={styles.hero}>
        <div class={styles.heroCopy}>
          <div class={styles.badgeRow}>
            <span class={styles.badge}>Live analytics</span>
            <span class={styles.badgeMuted}>WebSocket stream</span>
          </div>
          <h1 class={styles.title}>
            <span class={styles.titleIcon}>◈</span>
            CryptoStream Command Center
          </h1>
          <p class={styles.subtitle}>
            Monitor simulated crypto ticks, inspect intraday movement, and react to live market momentum.
          </p>
        </div>

        <div class={styles.heroStats}>
          <div class={styles.statCard}>
            <span class={styles.statLabel}>Market avg</span>
            <strong class={totalMarketChange() >= 0 ? styles.positive : styles.negative}>
              {totalMarketChange() >= 0 ? '+' : ''}
              {totalMarketChange().toFixed(2)}%
            </strong>
          </div>
          <div class={styles.statCard}>
            <span class={styles.statLabel}>Tracked volume</span>
            <strong>{formatCompactCurrency(totalVolume())}</strong>
          </div>
          <div class={styles.statCard}>
            <span class={styles.statLabel}>Top mover</span>
            <strong>{topMover()}</strong>
          </div>
        </div>
      </section>

      <section class={styles.toolbar}>
        <div class={styles.toolbarGroup}>
          <input
            class={styles.searchInput}
            type="text"
            placeholder="Search asset"
            value={search()}
            onInput={(event) => setSearch(event.currentTarget.value)}
          />

          <select
            class={styles.selectInput}
            value={sortBy()}
            onInput={(event) => setSortBy(event.currentTarget.value as SortMode)}
          >
            <option value="gainers">Top gainers</option>
            <option value="price">Highest price</option>
            <option value="volume">Highest volume</option>
            <option value="default">Default order</option>
          </select>
        </div>

        <div class={styles.toolbarRight}>
          <div class={styles.status}>
            <span class={`${styles.dot} ${connected() ? styles.online : styles.offline}`} />
            {connected() ? 'Live' : 'Reconnecting...'}
          </div>
          <button class={styles.toggleButton} onClick={() => setPaused(!paused())}>
            {paused() ? 'Resume live feed' : 'Pause live feed'}
          </button>
        </div>
      </section>

      <Show
        when={filteredSymbols().length > 0}
        fallback={<div class={styles.emptyState}>No assets matched your search.</div>}
      >
        <div class={styles.cards}>
          <For each={filteredSymbols()}>
            {(symbol) => (
              <Show when={prices[symbol]}>
                <PriceCard
                  data={prices[symbol]}
                  selected={selectedSymbol() === symbol}
                  onClick={() => setSelectedSymbol(symbol)}
                />
              </Show>
            )}
          </For>
        </div>
      </Show>

      <Show
        when={selectedData().length > 0}
        fallback={
          <div class={styles.loading}>
            <div class={styles.spinner} />
            <span>Waiting for market data...</span>
          </div>
        }
      >
        <div class={styles.mainGrid}>
          <div class={styles.chartSection}>
            <div class={styles.chartHeader}>
              <div>
                <h2 class={styles.chartTitle}>
                  {selectedPrice()?.name || selectedSymbol()} trend
                </h2>
                <Show when={selectedPrice()}>
                  <div class={styles.chartMeta}>
                    <span>O {selectedPrice()!.open.toLocaleString()}</span>
                    <span>H {selectedPrice()!.high.toLocaleString()}</span>
                    <span>L {selectedPrice()!.low.toLocaleString()}</span>
                    <span>C {selectedPrice()!.price.toLocaleString()}</span>
                  </div>
                </Show>
              </div>

              <div class={styles.rangeButtons}>
                <For each={RANGE_OPTIONS}>
                  {(value) => (
                    <button
                      class={`${styles.rangeButton} ${chartRange() === value ? styles.activeButton : ''}`}
                      onClick={() => setChartRange(value)}
                    >
                      {value}s
                    </button>
                  )}
                </For>
              </div>
            </div>

            <PriceChart symbol={selectedSymbol()} data={selectedData()} />
          </div>

          <aside class={styles.sidePanel}>
            <div class={styles.infoCard}>
              <div class={styles.infoHeader}>
                <h3>{selectedSymbol()} overview</h3>
                <button class={styles.watchButton} onClick={toggleWatchlist}>
                  {isFavorite() ? '★ Watching' : '☆ Add watch'}
                </button>
              </div>

              <Show when={selectedPrice()}>
                <>
                  <div class={styles.metricRow}>
                    <span>Current price</span>
                    <strong>${selectedPrice()!.price.toLocaleString()}</strong>
                  </div>
                  <div class={styles.metricRow}>
                    <span>Daily move</span>
                    <strong class={selectedPrice()!.changePct >= 0 ? styles.positive : styles.negative}>
                      {selectedPrice()!.changePct >= 0 ? '+' : ''}
                      {selectedPrice()!.changePct.toFixed(2)}%
                    </strong>
                  </div>
                  <div class={styles.metricRow}>
                    <span>Intraday range</span>
                    <strong>
                      ${selectedPrice()!.low.toLocaleString()} – ${selectedPrice()!.high.toLocaleString()}
                    </strong>
                  </div>
                  <div class={styles.rangeBar}>
                    <div class={styles.rangeFill} style={{ width: `${dayRangePosition()}%` }} />
                  </div>
                </>
              </Show>
            </div>

            <div class={styles.infoCard}>
              <div class={styles.infoHeader}>
                <h3>Watchlist</h3>
              </div>
              <div class={styles.watchlist}>
                <For each={watchlist()}>
                  {(symbol) => (
                    <button
                      class={`${styles.watchPill} ${selectedSymbol() === symbol ? styles.watchPillActive : ''}`}
                      onClick={() => setSelectedSymbol(symbol)}
                    >
                      {symbol}
                    </button>
                  )}
                </For>
              </div>
            </div>

            <div class={styles.infoCard}>
              <div class={styles.infoHeader}>
                <h3>Recent activity</h3>
              </div>
              <div class={styles.activityList}>
                <For each={activity()}>
                  {(item) => (
                    <div class={styles.activityItem}>
                      <div>
                        <strong>{item.symbol}</strong>
                        <p>{item.message}</p>
                      </div>
                      <span class={item.tone === 'up' ? styles.positive : styles.negative}>
                        {item.time}
                      </span>
                    </div>
                  )}
                </For>
              </div>
            </div>
          </aside>
        </div>
      </Show>

      <footer class={styles.footer}>
        <span>Powered by Go, SolidJS, WebSockets, and Redis</span>
        <span>Simulated market stream for portfolio demos</span>
      </footer>
    </div>
  );
};

export default Dashboard;
