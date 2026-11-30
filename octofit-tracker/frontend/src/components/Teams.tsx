import { CapabilityCard } from './CapabilityCard.js';

type Team = { _id?: string; name: string; mascot?: string; members: string[] };

export default function Teams() {
  return <CapabilityCard<{ teams: Team[] }>
    title="Teams"
    description="Manage teams and members."
    path="/api/teams"
    emptyText="No teams yet."
    items={({ teams }) => teams.map((team, index) =>
      <li key={team._id ?? index}>{team.name}{team.mascot ? ` (${team.mascot})` : ''} — {team.members.length} members</li>)}
  />;
}
