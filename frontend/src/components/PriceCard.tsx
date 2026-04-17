import { type Component, createMemo } from 'solid-js';
import type { JSX } from 'solid-js';
import type { PricePoint } from '../types';
import styles from './PriceCard.module.css';

const ASSET_COLORS: Record<string, string> = {
  BTC: '#f7931a',
  ETH: '#627eea',
  SOL: '#00ffa3',
  ADA: '#0033ad',
  DOT: '#e6007a',
};

interface Props {
  data: PricePoint;
  selected: boolean;
  onClick: () => void;
}

const PriceCard: Component<Props> = (props) => {
  const isPositive = createMemo(() => props.data.changePct >= 0);
  const color = () => ASSET_COLORS[props.data.symbol] || '#888';

  const formatPrice = (price: number) => {
    if (price >= 1000)
      return price.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    if (price >= 1) return price.toFixed(2);
    return price.toFixed(4);
  };

  const formatVolume = (vol: number) => {
    if (vol >= 1e9) return `$${(vol / 1e9).toFixed(2)}B`;
    if (vol >= 1e6) return `$${(vol / 1e6).toFixed(2)}M`;
    if (vol >= 1e3) return `$${(vol / 1e3).toFixed(2)}K`;
    return `$${vol.toFixed(2)}`;
  };

  const dayRange = createMemo(() => props.data.high - props.data.low);

  const rangePosition = createMemo(() => {
    if (dayRange() <= 0) return 50;
    return ((props.data.price - props.data.low) / dayRange()) * 100;
  });

  const handleKeyDown: JSX.EventHandlerUnion<HTMLDivElement, KeyboardEvent> = (
    event
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      props.onClick();
    }
  };

  return (
    <div
      class={`${styles.card} ${props.selected ? styles.selected : ''}`}
      style={{ '--accent': color() }}
      onClick={props.onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-pressed={props.selected}
    >
      <div class={styles.header}>
        <span class={styles.symbol} style={{ color: color() }}>
          {props.data.symbol}
        </span>
        <span class={styles.name}>{props.data.name}</span>
      </div>

      <div class={styles.price}>${formatPrice(props.data.price)}</div>

      <div
        class={`${styles.change} ${isPositive() ? styles.positive : styles.negative}`}
      >
        <span class={styles.arrow}>{isPositive() ? '▲' : '▼'}</span>
        {Math.abs(props.data.changePct).toFixed(2)}%
        <span class={styles.changeAbs}>
          ({isPositive() ? '+' : '-'}${formatPrice(Math.abs(props.data.change))})
        </span>
      </div>

      <div class={styles.rangeTrack}>
        <div class={styles.rangeFill} style={{ width: `${rangePosition()}%` }} />
      </div>

      <div class={styles.metaGrid}>
        <span>Vol: {formatVolume(props.data.volume)}</span>
        <span>Open: ${formatPrice(props.data.open)}</span>
        <span>Low: ${formatPrice(props.data.low)}</span>
        <span>High: ${formatPrice(props.data.high)}</span>
      </div>
    </div>
  );
};

export default PriceCard;
