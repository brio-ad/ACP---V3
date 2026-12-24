# Brio customer Workspace local preview

This is an isolated copy of the existing React app for testing the customer-facing flow. The original app and its configured port are untouched.

Run from `customer-portal-test`:

```powershell
npm run dev
```

Open http://localhost:5188/. Dependencies resolve from the parent workspace's `node_modules` directory. If running independently outside that workspace, run `npm install` first.

Use `admin@brio.example` / `demo1234` for the local preview account. After sign-in, setup validates the structure of a service account JSON file. It checks `GET /api/workspace/capabilities` before any upload; when a secure backend confirms this tenant is supported, it can send `POST /api/workspace/connect`. The repository has no secure authentication, credential storage, Google connection verifier, or administrative API. No upload marks the Workspace connected without a verified API response. **Do not use real service account keys in this preview.** Use **Preview demo Workspace** to inspect the existing signature, delegate, directory, and history workflows with local sample records.

The forwarding, vacation, and domains tabs show integration-required states. All local records are demo data. The browser store is not a tenant security boundary. Production deployment requires backend authentication, tenant authorization for every read/write, encrypted credential storage, permission verification, and real Google Workspace operations.

User Management is a separate sidebar module. It reuses the existing directory search, filters, and pagination and includes an Add user dialog. The first account to complete setup or enter the demo Workspace receives the Super Admin role in local preview data. Add user selects an existing active directory user and grants an Admin or Super Admin role in this browser's demo access list. It does not create a Google account or enforce permissions on a backend.

Email Recall is available from the My Workspace tab. In **Preview demo Workspace**, it uses the existing local directory, sample sent messages, and simulated recall outcomes. Demo recall history is saved in this browser and cleared by Reset demo. No mailbox is changed. When a verified Workspace connection is present, Email Recall uses `/api/email-recall`; the required API contract is in `EMAIL_RECALL_INTEGRATION.md`. The reviewed target layout and acceptance checks are in `EMAIL_RECALL_WORKSPACE_PROMPT.md`. To check the UI code, run `npm test` (Node API contract tests and Vitest/Testing Library interaction tests), `npx tsc --noEmit`, and `npm run build`.

Directory → Onboard employee opens a modal that collects first name, last name, work email, department and role. Selecting a department checks its default groups and chat spaces. Selecting a role adds memberships from its matching rule. Use the search field to find other memberships, and check or uncheck any item to adjust the final selection. Creating the profile saves the final memberships in the local Directory and Activity History. No Workspace changes are made.

### GAM integration

The Vite app runs in demo mode. The server-only adapter in `server/gamOnboarding.ts` is deliberately disconnected from browser storage. A verified host must authenticate the admin, authorize profile creation and membership changes, load department memberships and an approved group and space catalog, and call `provisionEmployee` with the tenant's configured GAM runner. Use Workspace group addresses and Chat resource names such as `spaces/ABC`. Never pass the demo catalog or browser-supplied commands to GAM.

The adapter creates an account with a random password. Arrange first sign-in through the organization's account recovery or password reset process. Role and tags are profile information only. Persist them and the returned membership confirmations in the host. Reconcile unconfirmed operations against Workspace before retrying. Never retry by applying access to an existing email after a failed create.

### Onboarding Rules

Open Onboarding Rules → Create department. Enter the department name and roles, choose default groups and chat spaces, then select Save department. On the Rules tab, choose a department and role, select the additional memberships, and select Save & Apply.

For a live integration the authorized host must resolve the department and its memberships from trusted storage, check the final selection against current rules and permissions, and pass the workspace membership defaults and only server-approved changes to the GAM adapter.
