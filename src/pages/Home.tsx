import { BalanceCard } from '../components/BalanceCard';
import { lazy, Suspense } from 'react';
import { ExpenseRow } from '../components/ExpenseRow';
import { PaidBars } from '../components/PaidBars';
import { StatTiles } from '../components/StatTiles';
import { Card, SectionTitle } from '../components/ui';
import { navigate } from '../hooks/useHashRoute';
import { useOpenSheet } from '../hooks/useSheets';
import { useTripData } from '../hooks/useTripData';

// The chart library is large; load it after the rest of the screen.
const CategoryDonut = lazy(() => import('../components/CategoryDonut').then((m) => ({ default: m.CategoryDonut })));
const DailyTrend = lazy(() => import('../components/DailyTrend').then((m) => ({ default: m.DailyTrend })));

function ChartPlaceholder() {
  return <div className="card-3d h-[420px] animate-pulse opacity-60" />;
}

export function Home() {
  const { trip, expenses, loaded } = useTripData();
  const openSheet = useOpenSheet();
  const recent = expenses.slice(0, 5);

  return (
    <div className="space-y-4">
      <BalanceCard />
      <StatTiles />
      <Suspense fallback={<ChartPlaceholder />}>
        <CategoryDonut />
      </Suspense>
      <PaidBars />
      <Suspense fallback={null}>
        <DailyTrend />
      </Suspense>
      <Card className="!px-1 !pb-1" delay={400}>
        <div className="px-3">
          <SectionTitle
            aside={
              expenses.length > 0 && (
                <button onClick={() => navigate(`/t/${trip.id}/activity`, true)} className="min-h-11 text-sm font-bold text-primary">
                  See all →
                </button>
              )
            }
          >
            Recent
          </SectionTitle>
        </div>
        {!loaded ? (
          <p className="px-3 pb-4 text-sm text-muted">Loading…</p>
        ) : recent.length === 0 ? (
          <p className="px-3 pb-4 text-sm text-muted">Nothing yet. Tap + to add your first expense.</p>
        ) : (
          <div className="divide-y divide-line/70">
            {recent.map((e) => (
              <ExpenseRow key={e.id} e={e} onClick={() => openSheet({ kind: 'expense', expense: e })} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
