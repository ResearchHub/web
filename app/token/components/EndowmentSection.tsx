'use client';

import Link from 'next/link';
import { Line } from 'react-chartjs-2';
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
  type ScriptableContext,
} from 'chart.js';
import { ArrowRight } from 'lucide-react';
import { AMOUNT } from '@/components/Home/OpenFundingCard';
import { useStakingYieldHistory, useStakingYieldStats } from '@/hooks/useStakingYield';
import type { StakingYieldRange } from '@/services/staking-yield.service';
import { formatCompactAmount } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/styles';
import { ENDOWMENT_ANCHOR, STEPS } from './content';
import { FOCUS, FRAME, SECTION_TITLE, SectionMark } from './parts';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

const RANGES: ReadonlyArray<{ value: StakingYieldRange; label: string }> = [
  { value: '30d', label: '30D' },
  { value: '90d', label: '90D' },
  { value: 'all', label: 'All' },
];

const BLUE = '#3971FF';
const NAVY = '#0b1530';

const percent = (n: number) => `${n.toFixed(1)}%`;

/**
 * The endowment: what it is, its total value locked and supply yield over
 * time (the same figures as /endowment), and how it works in three steps.
 */
export function EndowmentSection() {
  const { stats } = useStakingYieldStats();
  const { history, isLoading, range, setRange } = useStakingYieldHistory('90d');
  const rows = history?.results ?? [];
  const labels = rows.map((r) => formatDate(r.accrual_date, 'MMM D'));
  const tvl = rows.map((r) =>
    r.total_value_locked_usd != null ? parseFloat(r.total_value_locked_usd) : null
  );
  const tvlNow =
    stats?.total_value_locked_usd != null
      ? parseFloat(stats.total_value_locked_usd)
      : (tvl.at(-1) ?? null);
  const yieldNow = stats?.apy ?? rows.at(-1)?.apy ?? null;

  return (
    <section id={ENDOWMENT_ANCHOR} className={cn(FRAME, 'scroll-mt-20 py-16 tablet:py-24')}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <SectionMark>ResearchHub Endowment</SectionMark>
          <h2 className={cn(SECTION_TITLE, 'mt-3')}>Hold it. Fund science free.</h2>
          <p className="mt-4 max-w-[46ch] text-lg leading-snug text-gray-600">
            ResearchCoin in your account earns Funding Credits daily. Spend them on research and
            RFPs.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-gray-100 p-1" role="group" aria-label="Range">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={range === r.value}
              onClick={() => setRange(r.value)}
              className={cn(
                'h-8 px-3 font-mono text-xs font-medium tabular-nums transition-colors',
                range === r.value
                  ? 'bg-white text-navy shadow-sm'
                  : 'text-gray-500 hover:text-navy',
                FOCUS
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-4 tablet:grid-cols-2 tablet:gap-5 [&>*]:min-w-0">
        <ChartCard
          label="Total value locked"
          value={tvlNow != null ? formatCompactAmount(tvlNow) : '-'}
          note="ResearchCoin held in endowments, in dollars"
          loading={isLoading}
          empty={rows.length === 0}
        >
          <Line
            data={{
              labels,
              datasets: [
                {
                  data: tvl,
                  borderColor: BLUE,
                  backgroundColor: blueFade,
                  fill: true,
                  tension: 0.3,
                  pointRadius: 0,
                  pointHoverRadius: 4,
                  borderWidth: 2,
                },
              ],
            }}
            options={chartOptions((v) => formatCompactAmount(v))}
          />
        </ChartCard>

        <ChartCard
          label="Supply yield"
          value={yieldNow != null ? percent(yieldNow) : '-'}
          note={
            stats
              ? `${percent(stats.apy_30d_avg)} on average over 30 days`
              : 'Paid as Funding Credits'
          }
          loading={isLoading}
          empty={rows.length === 0}
        >
          <Line
            data={{
              labels,
              datasets: [
                {
                  data: rows.map((r) => r.apy),
                  borderColor: NAVY,
                  backgroundColor: 'transparent',
                  tension: 0.3,
                  pointRadius: 0,
                  pointHoverRadius: 4,
                  borderWidth: 2,
                },
              ],
            }}
            options={chartOptions((v) => `${Math.round(v)}%`, percent)}
          />
        </ChartCard>
      </div>

      <ol className="mt-16 grid gap-8 tablet:grid-cols-3 tablet:gap-10">
        {STEPS.map((step, i) => (
          <li key={step.word} className="border-t-2 border-navy pt-5">
            <span className={cn(AMOUNT, 'text-sm text-gray-400')}>0{i + 1}</span>
            <p className="mt-3 text-[40px] font-semibold leading-[0.9] tracking-[-0.05em] tablet:text-[48px]">
              {step.word}
            </p>
            <p className="mt-3 max-w-[28ch] text-base leading-snug text-gray-600">{step.line}</p>
          </li>
        ))}
      </ol>

      <Link
        href="/endowment"
        className={cn(
          'mt-10 inline-flex items-center gap-2 rounded-sm text-sm font-medium text-gray-500 transition-colors hover:text-navy',
          FOCUS
        )}
      >
        More on the endowment
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}

function ChartCard({
  label,
  value,
  note,
  loading,
  empty,
  children,
}: {
  readonly label: string;
  readonly value: string;
  readonly note: string;
  readonly loading: boolean;
  readonly empty: boolean;
  readonly children: React.ReactNode;
}) {
  return (
    <div className="border border-gray-200 p-5 tablet:p-7">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p
        className={cn(
          AMOUNT,
          'mt-2 text-[40px] font-semibold leading-none tracking-[-0.04em] tablet:text-[48px]'
        )}
      >
        {value}
      </p>
      <p className="mt-2 text-sm text-gray-500">{note}</p>
      <div className="relative mt-6 h-[200px]">
        {loading ? (
          <div className="h-full w-full animate-pulse bg-gray-100" />
        ) : empty ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            No data for this period
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function blueFade(context: ScriptableContext<'line'>) {
  const { ctx, chartArea } = context.chart;
  if (!chartArea) return undefined;
  const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
  gradient.addColorStop(0, 'rgba(57, 113, 255, 0.28)');
  gradient.addColorStop(1, 'rgba(57, 113, 255, 0.02)');
  return gradient;
}

/** A quiet chart: few ticks, no legend, one tooltip line. */
function chartOptions(
  tick: (value: number) => string,
  tip: (value: number) => string = tick
): ChartOptions<'line'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: 'index' },
    plugins: {
      legend: { display: false },
      tooltip: {
        displayColors: false,
        backgroundColor: NAVY,
        padding: 10,
        cornerRadius: 0,
        callbacks: { label: (ctx) => (ctx.parsed.y == null ? '' : tip(ctx.parsed.y)) },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { maxTicksLimit: 4, maxRotation: 0, color: '#9ca3af', font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: '#f3f4f6' },
        border: { display: false },
        ticks: {
          maxTicksLimit: 4,
          color: '#9ca3af',
          font: { size: 11 },
          callback: (value) => tick(Number(value)),
        },
      },
    },
  };
}
