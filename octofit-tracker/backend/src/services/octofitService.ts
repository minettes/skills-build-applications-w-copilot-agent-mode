import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function badRequest(message: string): Error & { status: number } {
  return Object.assign(new Error(message), { status: 400 });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input) || !isId(input.userId) || !isId(input.teamId) ||
      typeof input.type !== 'string' || !input.type.trim() ||
      typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes < 1) {
    throw badRequest('A valid user, team, activity type, and positive minutes are required');
  }
  const [user, team] = await Promise.all([User.exists({ _id: input.userId }), Team.exists({ _id: input.teamId })]);
  if (!user || !team) throw badRequest('The user and team must exist');
  return Activity.create({
    user: input.userId,
    team: input.teamId,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input) || typeof input.name !== 'string' || !input.name.trim() ||
      typeof input.mascot !== 'string' || !input.mascot.trim() ||
      (input.members !== undefined && (!Array.isArray(input.members) || !input.members.every(isId)))) {
    throw badRequest('A team name, mascot, and valid member IDs are required');
  }
  const members: string[] = input.members ?? [];
  const uniqueMembers = [...new Set(members.map((id) => id.toLowerCase()))];
  if (uniqueMembers.length && await User.countDocuments({ _id: { $in: uniqueMembers } }) !== uniqueMembers.length) {
    throw badRequest('Team members must exist');
  }
  return Team.create({ name: input.name.trim(), mascot: input.mascot.trim(), members });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: pointsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const [activities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(20).lean(),
    Workout.find().lean(),
  ]);
  const goal = user.fitnessGoal.toLowerCase();
  const recentTypes = activities.map((activity) => activity.type.toLowerCase());
  const activityFocus = recentTypes.map((type) =>
    ['run', 'walk', 'cycle'].includes(type) ? 'endurance' : type,
  );

  return workouts.flatMap((workout) => {
    const focus = workout.focus.toLowerCase();
    if (focus === goal) {
      return [{ ...workout, reason: `Supports your ${user.fitnessGoal} fitness goal.`, priority: 0 }];
    }
    const activityIndex = activityFocus.indexOf(focus);
    if (activityIndex !== -1) {
      return [{ ...workout, reason: `Matches your recent ${recentTypes[activityIndex]} activity.`, priority: activityIndex + 1 }];
    }
    return [];
  }).sort((a, b) => a.priority - b.priority)
    .map(({ priority: _priority, ...workout }) => workout);
}

export { User };
