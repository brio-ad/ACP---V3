# ACP V3 specification

## Workspace navigation (existing)

ACP V3 is a React 19, TypeScript, Vite and Tailwind frontend. `src/store.tsx` owns local demo data and state-based routes; `src/App.tsx` selects screens; `src/components/Shell.tsx` contains the current top-level sidebar and header. Shared controls and Brio tokens live in `src/components/ui.tsx`, `src/components/ui/` and `src/index.css`. The project uses Radix Dialog and a shadcn-style Sheet and form primitives. User Management has a directory table and local ACP access management.

My Workspace currently displays six summary fields above eight horizontal tabs: Signatures, Delegates, Forwarding, Vacation, Domains, Email Recall, Shared Contacts and History. Signatures and Delegates have management flows; Email Recall has directory and user detail screens; Shared Contacts and History have their existing interfaces. Forwarding, Vacation and Domains currently show integration-needed states. These states must be retained, not presented as functioning integrations. Signature template and assignment wizards and recall detail routes remain reachable.

## Navigation and migration

- My Workspace is an expandable top-level group containing Overview followed by all eight existing destinations in the same order and with their exact labels.
- User Management remains a separate top-level destination with its existing functionality. Help and profile controls remain available.
- Overview is the default when entering My Workspace. It contains the existing contact, directory, plan, connection, website and address details, alongside company identity and active/suspended user counts. The existing data model does not provide a GWS licence count; show it as unavailable rather than fabricate a number.
- Each destination retains its current content, controls, state and nested workflows. Summary cards appear only in Overview. The existing local demo and unavailable-service messaging remains honest.
- Navigation is configuration-driven, searchable, expandable and limited to two levels. Desktop supports a deliberate expanded/collapsed state with labels or tooltips; mobile uses the existing accessible Radix-backed sheet. Active and focus states are clear. Search filters existing destinations without introducing placeholders.
- Routes are addressable and support browser back/forward, including existing detail and wizard routes. Setup and login gating remain intact.

## Layout and design

Viewport → collapsible sidebar → flexible main application area → page content. The sidebar changes the space available to the main area instead of covering it. Pages use consistent responsive padding and stretch tables and content containers where appropriate, with internal overflow for genuinely wide data. Preserve reasonable reading widths where useful for forms or text, and image proportions. Reassess page headings, actions, filters and tables at desktop, laptop, tablet and mobile widths.

Use the existing Brio tokens: Inter, neutral surfaces, sparse #FFE11E emphasis, 4px spacing, accessible focus and reduced motion. Reuse Tailwind, existing shadcn-style components and Radix primitives. No backend, API, database, authentication or production integration changes.

## Acceptance criteria

1. Overview opens on Workspace entry and shows the available summary without fabricated licence data.
2. All eight former tabs are reachable and retain their functionality; User Management remains separate and functional.
3. Search, group expansion, desktop collapse and mobile navigation work by keyboard and pointer; active destination is apparent.
4. Direct URLs and browser history work for destinations and nested flows without bypassing login or setup.
5. Content fills the available workspace without overlap or unwanted horizontal page overflow at representative widths.
6. Existing build, TypeScript and relevant tests pass; affected flows are checked in a browser where available.

## Group & Space Rules

Directory → Onboard employee collects first name, last name, work email, department and role. The department selects a matching template automatically. Active rules and the template supply the editable membership preview. Creating the profile saves the final memberships in the local Directory and Activity History. No Workspace changes are made.

Use Directory → Onboard employee to create employees and #/groups-and-spaces/rules to create, edit, pause and delete rules. Rule changes apply to future profiles. Live provisioning requires a verified backend and Workspace targets.
