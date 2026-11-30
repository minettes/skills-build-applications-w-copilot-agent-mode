import { useState, type FormEvent } from 'react';
import { CapabilityCard } from './CapabilityCard.js';

type Suggestion = { _id?: string; title: string; reason: string; focus?: string; minutes?: number; difficulty?: string };

export default function Workouts() {
  const [email, setEmail] = useState('mona@example.com');
  const [selectedEmail, setSelectedEmail] = useState(email);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSelectedEmail(email.trim());
  }

  return <>
    <form onSubmit={submit} className="mb-3">
      <label htmlFor="workout-email" className="form-label">User email</label>
      <div className="d-flex gap-2">
        <input id="workout-email" className="form-control" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <button className="btn btn-primary" type="submit">Find workouts</button>
      </div>
    </form>
    <CapabilityCard<{ suggestions: Suggestion[] }>
      key={selectedEmail}
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      path={`/api/workouts/suggestions/${encodeURIComponent(selectedEmail)}`}
      emptyText="No workout suggestions found."
      items={({ suggestions }) => suggestions.map((suggestion, index) =>
        <li key={suggestion._id ?? index}>
          <strong>{suggestion.title}</strong>{suggestion.focus ? ` — ${suggestion.focus}` : ''}
          {suggestion.minutes ? `, ${suggestion.minutes} minutes` : ''}{suggestion.difficulty ? `, ${suggestion.difficulty}` : ''}
          <p>{suggestion.reason}</p>
        </li>)}
    />
  </>;
}
