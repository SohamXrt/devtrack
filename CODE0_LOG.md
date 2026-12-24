# Code0 development activity log

The Frigga Cloud Labs assessment requires 3–5 genuine development activities using the Code0 VS Code extension. Record only work actually performed with Code0. For each activity, keep the prompt or task summary and verify the generated/modified code yourself.

> This log is intentionally a template. The extension runs in the candidate's local VS Code session, which is not available to this build environment. Do not represent these suggested activities as completed until you have performed them.

## Activity 1 — API validation review

- Date:
- File(s): `server/validators/`, `server/middleware/validate.js`
- Task sent to Code0:
- How Code0 helped:
- Independent verification: Test valid and invalid registration, project and task payloads with the API test suite; inspect HTTP status and field-level errors.
- Final outcome:

## Activity 2 — Resource ownership and authorization

- Date:
- File(s): `server/controllers/projectController.js`, `server/controllers/taskController.js`, `server/middleware/auth.js`
- Task sent to Code0:
- How Code0 helped:
- Independent verification: Create two users; verify one user cannot read, update or delete the other user's project/task by ID.
- Final outcome:

## Activity 3 — Blocker workflow

- Date:
- File(s): `server/controllers/taskController.js`, `client/src/pages/ProjectDetailPage.jsx`, `client/src/components/TaskCard.jsx`
- Task sent to Code0:
- How Code0 helped:
- Independent verification: Move a task to Blocked without a reason (must fail), then with a reason (must succeed); verify the reason is visible.
- Final outcome:

## Activity 4 — Dashboard calculations

- Date:
- File(s): `server/controllers/dashboardController.js`, `client/src/pages/DashboardPage.jsx`
- Task sent to Code0:
- How Code0 helped:
- Independent verification: Compare project/task fixtures with the dashboard totals, completion rate, overdue count and due-soon list.
- Final outcome:

## Activity 5 — Frontend error and empty states

- Date:
- File(s): `client/src/pages/`, `client/src/components/`
- Task sent to Code0:
- How Code0 helped:
- Independent verification: Test no-data, failed API, loading and populated states; inspect the browser console and network responses.
- Final outcome:


## GitHub integration — evidence to complete during local development

The following are prompts for genuine Code0 development activities. Fill in the tool assistance and verification only after using Code0 locally; do not present these as completed AI-assisted work until verified.

- OAuth flow: inspect state-token validation, callback handling and token exchange.
- Token security: review AES-256-GCM encryption/decryption and environment-key validation.
- Repository linking: test public-repository selection and project ownership checks.
- Pull-request linking: verify a PR can only be attached to a task in the selected project.
- PR synchronization: verify open PRs map to `review`, merged PRs map to `done`, and closed-unmerged PRs do not change status.
