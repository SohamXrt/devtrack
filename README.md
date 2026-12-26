# DevTrack — Make progress visible

DevTrack is a full-stack project and task execution platform for freelance developers who manage multiple client engagements. It brings project plans, task status, deadlines and blockers into one private workspace so developers can see what is moving and what needs attention.

> **Assessment project:** MERN stack technical assessment for Frigga Cloud Labs.

## Problem and solution

Independent developers often track client work across spreadsheets, chat threads and personal notes. That fragmentation makes it difficult to spot overdue work, understand project progress or explain why a task is blocked. DevTrack provides a single authenticated workspace with project-level task boards, deadline tracking, blocker reasons and a cross-project overview.

## Features

- **Account access:** registration, sign-in, password hashing and JWT-protected API routes.
- **Project management:** create, read, update and delete projects; assign a color and target date; see task totals and completion progress.
- **Task management:** create, list, update and delete tasks with priority, status, due date, description and tags.
- **Workflow board:** organize work into To do, In progress, Review, Done and Blocked columns.
- **Blocker tracking:** a task cannot be moved to Blocked without a reason; blocker details remain visible on the task.
- **Deadline awareness:** due-soon and overdue task indicators.
- **Dashboard:** project totals, open/completed/blocked/overdue task counts, completion percentage and upcoming work.
- **Search and filters:** search tasks and filter by project, status and priority.
- **Private workspaces:** server queries scope projects and tasks to the authenticated user.
- **Responsive interface:** desktop sidebar and responsive layouts for smaller screens.
- **GitHub integration:** OAuth connection, public repository linking, branch and open pull-request discovery, task-to-PR linking, and manual pull-request synchronization.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, React Router |
| UI | Custom responsive CSS, Lucide React icons |
| HTTP client | Axios |
| Backend | Node.js, Express 4 |
| Database | MongoDB with Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| Validation | Zod (API request validation) and Mongoose schema validation |
| Security | Helmet, CORS allow-list, authentication rate limit, payload size limits |
| Testing | Node.js test runner, Supertest, mongodb-memory-server |

## Architecture

```text
Browser (React + Vite)
        |
        | Axios / JSON / Bearer JWT
        v
Express REST API
  |-- routes       HTTP endpoints and authentication guards
  |-- middleware   JWT auth, Zod validation, error handling
  |-- controllers  request orchestration and ownership checks
  |-- validators   request schemas
  |-- models       Mongoose User, Project, Task and GitHub OAuth state schemas
  |-- GitHub API   OAuth callback, encrypted token storage and read-only repository sync
  |
  v
MongoDB
```

### Data model

- **User:** name, normalized email and bcrypt password hash.
- **Project:** owner, name, description, color, status and optional due date.
- **Task:** owner, project reference, title, description, priority, workflow status, optional due date, tags, blocker reason and optional GitHub pull-request metadata.
- **GitHub connection:** GitHub account identity and AES-256-GCM encrypted OAuth token fields. Token fields are excluded from normal Mongoose queries.
- **GitHub OAuth state:** one-time hashed state value with a short expiration, tied to the DevTrack user who initiated the flow.

Each project and task is associated with an owner. The API includes the authenticated owner in read, update and delete filters; possession of a MongoDB ID alone does not grant access.

## Project structure

```text
devtrack/
├── client/
│   ├── src/
│   │   ├── components/       # Modal, toast, empty state, task card
│   │   ├── context/          # Authentication context
│   │   ├── layouts/          # Authenticated application shell
│   │   ├── pages/            # Login, register, dashboard, projects, tasks, GitHub integration
│   │   ├── services/         # Axios API client
│   │   ├── utils/            # Date and display helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   └── .env.example
├── server/
│   ├── config/               # MongoDB connection
│   ├── controllers/          # Route handlers, including GitHub OAuth and sync
│   ├── middleware/           # Authentication, validation, errors
│   ├── models/               # Mongoose models
│   ├── routes/               # REST routes
│   ├── tests/                # API integration tests
│   ├── utils/                # API errors, async wrapper, JWT and GitHub token helpers
│   ├── validators/           # Zod schemas
│   ├── app.js
│   └── server.js
├── screenshots/              # 01-dashboard.png through 05-github-integration.png
├── CODE0_LOG.md               # Required AI-tool activity evidence
└── README.md
```

## Prerequisites

- For local development: Node.js 20 or later, npm 10 or later, and MongoDB locally or MongoDB Atlas.
- For containerized execution: Docker Engine and the Docker Compose plugin.
- Git.

## Installation and execution

1. Clone the repository and enter the project directory:

   ```bash
   git clone https://github.com/SohamXrt/devtrack.git
   cd devtrack
   ```

2. Install all workspace dependencies from the root:

   ```bash
   npm install
   ```

3. Create environment files:

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

4. Set `MONGO_URI` and a long, random `JWT_SECRET` in `server/.env`. Keep `.env` files private and never commit them. For local MongoDB, the example URI is `mongodb://127.0.0.1:27017/devtrack`.

5. Start the API and frontend together:

   ```bash
   npm run dev
   ```

   - Frontend: http://localhost:5173
   - API: http://localhost:5000
   - Health check: http://localhost:5000/api/health

6. Register a new account in the application. There is no shared demo account or default password.

### Environment variables

**`server/.env`**

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | API port | `5000` |
| `NODE_ENV` | Runtime environment | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/devtrack` |
| `JWT_SECRET` | Private signing secret | Use a long random value |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_URL` | Allowed frontend origin | `http://localhost:5173` |
| `GITHUB_CLIENT_ID` | GitHub OAuth App client ID | Optional |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth App secret | Optional |
| `GITHUB_CALLBACK_URL` | Exact OAuth callback URL | `http://localhost:5000/api/github/callback` |
| `GITHUB_TOKEN_ENCRYPTION_KEY` | 32-byte hex key for token encryption | Generate with `openssl rand -hex 32` |

**`client/.env`**

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | API base URL | `http://localhost:5000/api` |

## GitHub integration

DevTrack can connect a GitHub account, link a **public** repository to a project, display its open pull requests and branches, and associate a pull request with a DevTrack task. Use **Sync linked PRs** to refresh pull-request state on demand; this first version does not use webhooks or perform background synchronization. An open pull request moves the linked task to `review` unless it is blocked; a merged pull request moves it to `done`; a closed, unmerged pull request moves a task from `review` back to `in_progress`.

The current assessment implementation is read-only for repository and pull-request operations: it requests the `read:user` OAuth scope, lists public repositories, and uses GitHub GET requests to read repository, branch and pull-request data. The OAuth authorization-code exchange itself uses a POST request. DevTrack does not push commits, create branches, edit pull requests, or change repository settings. Private repositories are not supported in this version. GitHub documents that OAuth scopes control token access and recommends GitHub Apps when finer-grained permissions are needed ([OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps), [OAuth web flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)).

### Register a GitHub OAuth App

1. Open GitHub **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Set the Homepage URL to `http://localhost:8080`.
3. Set the Authorization callback URL to `http://localhost:5000/api/github/callback`.
4. Create the app and copy its Client ID. Generate a Client Secret.
5. Add the values to the root `.env` file. Generate a dedicated 256-bit encryption key with `openssl rand -hex 32`.
6. Restart the stack with `docker compose up --build -d`.
7. Open DevTrack → GitHub, connect your account, choose a project and public repository, then link pull requests to tasks.

Required root `.env` variables:

```env
GITHUB_CLIENT_ID=your-oauth-client-id
GITHUB_CLIENT_SECRET=your-oauth-client-secret
GITHUB_CALLBACK_URL=http://localhost:5000/api/github/callback
GITHUB_TOKEN_ENCRYPTION_KEY=64-character-hex-value-from-openssl-rand
```

Keep the Client Secret and encryption key private. Never commit `.env`. GitHub access tokens are encrypted at rest using AES-256-GCM; the encryption key must remain stable across restarts and must be backed up securely. If the key is lost or changed, users must reconnect their GitHub accounts. Disconnecting GitHub removes the stored token from the user's DevTrack record.

For local Vite development, use `CLIENT_URL=http://localhost:5173` and set the OAuth callback URL to the backend URL that the browser can reach. Update the OAuth App callback URL to match exactly.

### GitHub API endpoints

All endpoints below require the DevTrack JWT except the OAuth callback, which is protected by the one-time state value created by `/connect`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/github/connect` | Create a short-lived OAuth state and return the GitHub authorization URL |
| `GET` | `/api/github/callback` | Validate state, exchange the OAuth code and encrypt the access token |
| `GET` | `/api/github/status` | Return connection status and safe account metadata |
| `DELETE` | `/api/github/disconnect` | Remove the stored GitHub credentials |
| `GET` | `/api/github/repositories` | List accessible public repositories |
| `PUT` | `/api/github/projects/:projectId/repository` | Link a public repository to a project |
| `GET` | `/api/github/projects/:projectId/pull-requests` | List open pull requests and branches for a linked repository |
| `POST` | `/api/github/projects/:projectId/pull-requests/:number/link` | Attach a pull request to a task in that project |
| `POST` | `/api/github/projects/:projectId/sync` | Refresh linked PRs and apply the documented task status mapping |
| `DELETE` | `/api/github/projects/:projectId/repository` | Remove the repository link and associated task PR links |

## Run with Docker Compose (recommended)

Docker Compose starts MongoDB, the Express API and the production React/Nginx frontend together. You do not need to install Node.js or MongoDB on your host; you only need Docker Engine with the Compose plugin.

1. Copy the root environment template and change the secrets:

   ```bash
   cp .env.example .env
   ```

   Set a unique, long `JWT_SECRET` and change `MONGO_PASSWORD` before using this outside a disposable local environment. Keep `.env` private. Use an alphanumeric MongoDB password in this Compose example so it can be safely embedded in the MongoDB URI.

2. Build and start all services:

   ```bash
   docker compose up --build -d
   ```

3. Open the application and check service health:

   - Frontend: http://localhost:8080
   - API health: http://localhost:5000/api/health

   ```bash
   docker compose ps
   docker compose logs -f server
   ```

4. Stop the application:

   ```bash
   docker compose down
   ```

   MongoDB data is stored in the named `devtrack-mongo-data` volume and remains available after `docker compose down`. To delete the database volume as well (destructive), run `docker compose down -v`.

The frontend Nginx container proxies `/api/*` requests to the API container, so the browser uses a same-origin API URL. The API is also published on host port `5000` for local debugging; change `API_PORT` or `WEB_PORT` in `.env` if either port is already in use.

### Docker services

| Service | Image/build | Purpose |
| --- | --- | --- |
| `mongo` | `mongo:7.0` | Authenticated MongoDB with persistent named volume and health check |
| `server` | `server/Dockerfile` | Production Node.js/Express API; waits for MongoDB health |
| `client` | `client/Dockerfile` | Multi-stage React build served by Nginx; proxies API requests |

## API overview

All application routes except health, register and login require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API health check |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in |
| `GET` | `/api/auth/me` | Current account |
| `GET` | `/api/dashboard` | Dashboard aggregates and upcoming tasks |
| `GET` | `/api/projects` | List the signed-in user's projects |
| `POST` | `/api/projects` | Create a project |
| `GET` | `/api/projects/:id` | Project details and tasks |
| `PATCH` | `/api/projects/:id` | Update a project |
| `DELETE` | `/api/projects/:id` | Delete a project and its tasks |
| `GET` | `/api/tasks` | List tasks; supports `project`, `status`, `priority`, `search` filters |
| `POST` | `/api/tasks` | Create a task in an owned project |
| `PATCH` | `/api/tasks/:id` | Update task fields/status |
| `DELETE` | `/api/tasks/:id` | Delete a task |

Responses use a consistent JSON shape with `success`, `data` or `message`. Validation errors return HTTP 400 with field-level details; unauthenticated requests return HTTP 401; inaccessible or missing resources return HTTP 404.

## Testing

The recommended local test database is the MongoDB service from Docker Compose. It avoids downloading a separate MongoDB binary during tests (which can fail on restricted or slow networks). The test suite clears only a database whose name contains `test` or `ci`; it refuses other database names.

```bash
# One-time setup; edit .env and keep TEST_MONGO_URI credentials in sync
# with MONGO_USERNAME and MONGO_PASSWORD.
cp .env.example .env

# Start only MongoDB, then run the API integration suite on the host.
docker compose up -d mongo
npm test

# Stop the database container when finished (data volume is retained).
docker compose stop mongo
```

Alternatively, set `TEST_MONGO_URI` to a dedicated local or CI MongoDB database. If it is not set, the tests fall back to `mongodb-memory-server`, which downloads a MongoDB binary and therefore requires access to `fastdl.mongodb.org`. Never point `TEST_MONGO_URI` at a production database.

The tests cover:

- Health-check response.
- Registration validation and password omission from responses.
- Duplicate registration and login behavior.
- Protected route behavior, current-user endpoint and GitHub connection status authorization.
- Project creation, listing, update validation and owner isolation.
- Task validation, blocker reason requirement, status update, filtering and deletion.
- Cascading task deletion when a project is deleted.
- GitHub API request headers and safe error handling.
- GitHub token encryption, key validation and tamper detection.

Run the GitHub integration's offline unit checks (no MongoDB or network required):

```bash
npm run test:unit
```

Build the production frontend bundle:

```bash
npm run build
```

## Screenshots / demonstration

The screenshots below should be captured from the running DevTrack application and stored in the `screenshots/` directory using these exact filenames. They show the main workflows requested for this assessment.

1. **Dashboard** — project and task overview: `screenshots/01-dashboard.png`

   ![DevTrack dashboard](screenshots/01-dashboard.png)

2. **Projects** — project cards and progress indicators: `screenshots/02-projects.png`

   ![DevTrack projects](screenshots/02-projects.png)

3. **Kanban board** — workflow columns and a blocked task with its reason: `screenshots/03-kanban.png`

   ![DevTrack Kanban board](screenshots/03-kanban.png)

4. **Task list** — task search and applied project/status/priority filters: `screenshots/04-task-list.png`

   ![DevTrack task list](screenshots/04-task-list.png)

5. **GitHub integration** — linked repository, pull requests and task-linking workflow: `screenshots/05-github-integration.png`

   ![DevTrack GitHub integration](screenshots/05-github-integration.png)

A short screen recording may also be linked here after it has been uploaded. Do not include screenshots containing passwords, access tokens, API keys or other private information.

## Code0 Usage Experience

Code0 (CodeZero by Frigga Labs) was used during the assessment to analyse the existing DevTrack codebase, investigate potential issues and improve the testing strategy.

### Activity 1: Application Architecture Analysis

**Objective:** Understand the architecture and organization of the DevTrack MERN application.

**How Code0 helped:**
- Analysed the React frontend and Express backend structure.
- Identified major components, routes, controllers and middleware.
- Explained MongoDB models and their relationships.
- Reviewed authentication, JWT handling and GitHub OAuth integration.

**Independent verification:**
- Reviewed `client/src/App.jsx` and `client/src/services/api.js`.
- Inspected backend models, controllers, routes and authentication middleware.
- Checked the existing backend test structure.

**Outcome:** Gained a clear understanding of the application's architecture and how its frontend, backend and database interact. This activity was performed in read-only mode without modifying project files.

### Activity 2: GitHub Integration Bug Investigation

**Objective:** Investigate potential edge cases in DevTrack's GitHub Pull Request synchronization feature.

**How Code0 helped:**
- Analysed GitHub API error handling and timeout scenarios.
- Investigated deleted or unavailable pull requests.
- Identified potential duplicate PR-to-task linking.
- Examined task status synchronization and ownership checks.

**Independent verification:**
- Reviewed `server/controllers/githubController.js`.
- Inspected `server/utils/githubApi.js` and `server/models/Task.js`.
- Checked `server/routes/githubRoutes.js` and `server/middleware/auth.js`.
- Cross-checked the reported scenarios against the implementation.

**Outcome:** Identified potential stale GitHub metadata, API error-handling limitations, duplicate PR linking and task status synchronization issues. No production code was modified.

### Activity 3: Backend Test Coverage Analysis

**Objective:** Identify missing test coverage for GitHub integration and task synchronization.

**How Code0 helped:**
- Analysed existing API and unit tests.
- Identified missing controller-level GitHub integration tests.
- Proposed 12 additional test scenarios.
- Suggested approaches for mocking GitHub API requests and testing authentication, ownership and PR status transitions.

**Independent verification:**
- Reviewed `server/tests/api.test.js`.
- Inspected `server/tests/githubApi.test.js`.
- Checked `server/tests/githubTokenCrypto.test.js`.
- Reviewed the proposed test expectations against the GitHub controller implementation.

**Outcome:** Produced and reviewed a 12-case test plan for GitHub integration, covering pull-request status transitions, API failures, duplicate linking and cross-user access. The plan was not implemented during this activity, and no additional tests are claimed as passing.

### Overall Experience

Code0 helped me understand the existing application architecture, investigate potential edge cases and identify gaps in backend test coverage. I reviewed its recommendations against the project implementation rather than accepting them blindly. The activities improved my understanding of code quality, API reliability, security and testing practices.

## Build troubleshooting

This project uses plain CSS and does not use Tailwind CSS or a PostCSS plugin. If Vite reports that `postcss.config.js` cannot find `tailwindcss`, remove a stale root-level or client-level PostCSS config copied from another project, then reinstall dependencies from the DevTrack root:

```bash
rm -f postcss.config.js postcss.config.cjs client/postcss.config.js client/postcss.config.cjs
npm install
npm run build
```

Run commands from the directory containing the DevTrack root `package.json`, `client/`, `server/`, and `docker-compose.yml`.

## Known limitations and next steps

- The current release is designed for one account owner per project; project collaboration, invitations and role-based team access are not included.
- JWTs are stored in browser local storage for this assessment build. A production deployment should consider secure, same-site, HTTP-only cookies and a refresh-token strategy.
- Email verification, password reset, file attachments, notifications and audit history are not implemented.
- Task assignment to multiple team members and recurring tasks are outside the current scope.
- The UI uses browser prompts for the reason when moving a task to Blocked; a dedicated blocker form would be a future UX improvement.
- No production hosting configuration or live demo URL is included; deploy the API and frontend separately and configure environment variables before public hosting.
- GitHub pull-request synchronization is manual and has no webhook-based updates. A failed or unavailable pull request can leave previously stored PR metadata on its task.
- Synchronization can change a task's manually selected status: an open PR can move a task to `review`, and a merged PR can move it to `done` and clear its blocker reason. Review this behaviour before relying on GitHub sync for tasks with manually managed statuses.
- The current implementation does not enforce a unique PR-to-task link within a project, so the same pull request may be linked to more than one task.

## Security notes

- Passwords are hashed using bcryptjs; plaintext passwords are never returned.
- Protected endpoints verify JWTs and query resources using the current user's ID.
- Zod validates incoming request payloads, and Mongoose validates persisted data.
- Helmet, CORS origin configuration, JSON payload limits and authentication rate limiting are enabled.
- Secrets belong in environment variables and must never be committed.

## License

MIT. See [LICENSE](./LICENSE).