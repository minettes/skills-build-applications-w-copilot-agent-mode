import { CapabilityCard } from './CapabilityCard.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  return <CapabilityCard<{ leaderboard: Entry[] }>
    title="Leaderboard"
    description="Compare team point totals."
    path="/api/leaderboard"
    emptyText="No leaderboard scores yet."
    items={({ leaderboard }) => leaderboard.map((entry) =>
      <li key={entry.rank}>#{entry.rank} {entry.teamName}: {entry.totalPoints} points</li>)}
  />;
}
