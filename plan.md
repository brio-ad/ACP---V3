# ACP V3 implementation plan

## Phase 1 — inspection and specification

Lead inspects the current routes, Workspace tabs, summary, User Management, shared primitives and Brio guidance. Write `spec.md` and this plan before implementation. Preserve existing demo boundaries and do not modify services.

## Phase 2 — parallel implementation

- **Navigation agent:** owns `src/components/Shell.tsx` and any new sidebar-specific component/configuration. Build the searchable, two-level navigation, desktop collapse and mobile sheet. Coordinate route shape with lead; do not edit routing or page files.
- **Workspace agent:** owns `src/pages/CustomerDetail.tsx` and new Overview-specific components. Move the existing summary into Overview, retain all eight page implementations and improve their top-level layout. Do not edit shared routing or sidebar files.
- **Layout/QA agent:** owns individual migrated page files under `src/pages/tabs/` and Email Recall page files only when refinement is needed. Inspect full-width/responsive behavior and preserve interactions. Report findings and test recommendations; avoid shared shell/routing files.
- **Lead:** owns `src/store.tsx`, `src/App.tsx`, integration, routing/history, shared fixes, final verification and documentation. Establish `overview` as a Workspace destination and coordinate interface details before integration.

## Dependencies and integration

All work begins after these documents exist. Agents use the existing `CustomerTab` route property; the lead extends it with `overview` and implements URL serialization/history. Sidebar and Workspace changes integrate through that route contract. Agents communicate assumptions and avoid concurrent edits to shared files. The lead reviews every change, resolves integration issues, formats touched code and verifies no service changes were introduced.

## QA

Run `npm run build`, `npx tsc --noEmit`, and existing relevant tests. Start the local preview and inspect Workspace default, every destination, User Management, direct routes, history, expanded/collapsed navigation, search and mobile sheet at representative viewport widths. Report any checks that cannot be performed and any pre-existing limitations.
