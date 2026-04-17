import { type Component, createEffect, onCleanup, onMount } from 'solid-js';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import type { PricePoint } from '../types';
import styles from './PriceChart.module.css';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend
);

const ASSET_COLORS: Record<string, { line: string; fill: string }> = {
  BTC: { line: '#f7931a', fill: 'rgba(247,147,26,0.08)' },
  ETH: { line: '#627eea', fill: 'rgba(98,126,234,0.08)' },
  SOL: { line: '#00ffa3', fill: 'rgba(0,255,163,0.08)' },
  ADA: { line: '#0033ad', fill: 'rgba(0,51,173,0.08)' },
  DOT: { line: '#e6007a', fill: 'rgba(230,0,122,0.08)' },
};

interface Props {
  symbol: string;
  data: PricePoint[];
}

const PriceChart: Component<Props> = (props) => {
  let canvasRef!: HTMLCanvasElement;
  let chart: Chart | null = null;

  onMount(() => {
    const colors = ASSET_COLORS[props.symbol] || {
      line: '#888',
      fill: 'rgba(136,136,136,0.08)',
    };

    chart = new Chart(canvasRef, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: props.symbol,
            data: [],
            borderColor: colors.line,
            backgroundColor: colors.fill,
            borderWidth: 2,
            fill: true,
            tension: 0.3,
            pointRadius: 0,
            pointHitRadius: 10,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: {
          intersect: false,
          mode: 'index',
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1a1d29',
            titleColor: '#e1e4e8',
            bodyColor: '#e1e4e8',
            borderColor: '#2d3548',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            displayColors: false,
            titleFont: { family: 'Inter' },
            bodyFont: { family: 'JetBrains Mono', size: 14 },
            callbacks: {
              label: (ctx) =>
                `$${ctx.parsed.y.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            },
          },
        },
        scales: {
          x: {
            display: true,
            grid: { color: 'rgba(255,255,255,0.04)' },
            border: { color: 'rgba(255,255,255,0.06)' },
            ticks: {
              color: '#8b949e',
              maxTicksLimit: 8,
              maxRotation: 0,
              font: { size: 11 },
            },
          },
          y: {
            display: true,
            grid: { color: 'rgba(255,255,255,0.04)' },
            border: { color: 'rgba(255,255,255,0.06)' },
            ticks: {
              color: '#8b949e',
              font: { family: 'JetBrains Mono', size: 11 },
              callback: (val) => {
                const num = Number(val);
                if (num >= 1000) return `$${(num / 1000).toFixed(1)}k`;
                if (num >= 1) return `$${num.toFixed(2)}`;
                return `$${num.toFixed(4)}`;
              },
            },
          },
        },
      },
    });
  });

  createEffect(() => {
    const data = props.data;
    const sym = props.symbol;

    if (!chart || !data || data.length === 0) return;

    const colors = ASSET_COLORS[sym] || {
      line: '#888',
      fill: 'rgba(136,136,136,0.08)',
    };

    chart.data.labels = data.map((d) =>
      new Date(d.timestamp).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    chart.data.datasets[0].data = data.map((d) => d.price);
    chart.data.datasets[0].borderColor = colors.line;
    chart.data.datasets[0].backgroundColor = colors.fill;
    chart.data.datasets[0].label = sym;
    chart.update('none');
  });

  onCleanup(() => {
    chart?.destroy();
    chart = null;
  });

  return (
    <div class={styles.wrapper}>
      <canvas ref={canvasRef} />
    </div>
  );
};

export default PriceChart;
