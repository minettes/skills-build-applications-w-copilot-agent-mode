# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep each capability in its existing React page component and use the shared API client for relative `/api` requests. Each page exposes loading, meaningful empty, successful-data, and accessible error states. The workout page defaults to the seeded `mona@example.com` and allows another email to be selected.
- Logic tier decision: Keep request validation and capability behavior in the backend service layer, with Express routes translating the service results into the documented response shapes. Reject invalid input and missing resources with deliberate 4xx responses rather than cast errors or placeholder successes.
- Data tier decision: Enforce required fields and sensible defaults in the Mongoose models. Keep seed data idempotent and non-destructive; do not remove unrelated users, teams, activities, or workouts.
- Activity tracking approach: Validate the request fields and both ObjectId formats, then confirm the referenced user and team exist before creating a record. Store those references with the submitted type and minutes, compute points on the server as one point per minute, and set `occurredAt` when the activity is created.
- Team management approach: Reject a missing or blank name or mascot, malformed member IDs, and nonexistent members with `400`; create teams with the submitted name and mascot and a default empty members array when omitted. Preserve and return member references on create and list.
- Leaderboard approach: Aggregate activity points by team, including teams without activity at zero points; sort totals descending (then name for ties), and assign ranks starting at 1.
- Workout suggestions approach: Find the requested user by email or return `404`. Prefer workouts matching the user's fitness goal, then the 20 most recent activity patterns; return a reason for each recommendation. If no workout matches, return an empty list.

## Test plan

Run the focused contract suites after the corresponding tier changes, then run both builds and all suites as the final check. A failing assertion indicates the named contract is unmet; setup, connection, or compilation errors indicate the test environment or implementation could not reach that contract.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — model validation/default failures point to the schema; seed failures point to missing, non-idempotent, or destructive fixtures.
- API command: `npm run test:api --prefix octofit-tracker/backend` — failures identify incorrect status codes, response fields, persistence, points/ranking, references, or recommendation behavior.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — failures identify missing API requests, rendered content, loading/empty states, or accessible error handling.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — a failure indicates TypeScript compilation or type errors.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — a failure indicates TypeScript compilation or production Vite build errors.

Baseline before implementation: data tests had 4 failures and 1 pass (missing model required-field validation); API tests had 4 failures (placeholder create handlers, empty leaderboard, and missing workout recommendation reason); frontend tests had 15 failures (capability pages still show pending placeholders). Both backend and frontend builds passed.

After implementation: `npm test --prefix octofit-tracker/backend` passed all 12 data and API tests, and `npm test --prefix octofit-tracker/frontend` passed all 16 frontend tests. Both build commands passed.
