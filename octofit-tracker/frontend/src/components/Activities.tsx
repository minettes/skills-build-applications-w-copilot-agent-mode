import { CapabilityCard } from './CapabilityCard.js';

type Activity = { _id?: string; type: string; minutes: number; points: number };

export default function Activities() {
  return <CapabilityCard<{ activities: Activity[] }>
    title="Activities"
    description="Track student activity minutes and points."
    path="/api/activities"
    emptyText="No activities yet."
    items={({ activities }) => activities.map((activity, index) =>
      <li key={activity._id ?? index}>{activity.type}: {activity.minutes} minutes, {activity.points} points</li>)}
  />;
}
