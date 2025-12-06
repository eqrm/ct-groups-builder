# Groups Builder (ChurchTools Extension)

An opinionated [ChurchTools](https://www.church.tools) extension that builds eGroups end-to-end: select or design a template, collect the minimal inputs, and create a fully configured group (type, roles, parent/child relations, and custom fields) in one go.

## What it does
- Two-step wizard for group creation with confirmation and “create another” flow.
- Template management (create, edit, delete) backed by the ChurchTools custom module KV store.
- Pulls master data (campuses, age/target groups, group types, custom DB fields) directly from the API.
- Applies the project defaults from `src/config/constants.ts` (group category, status, parent group, flow groups, default roles, settings).
- Packs a ready-to-upload ZIP (`npm run deploy` → `releases/`).

## Prerequisites
- Node.js 18+ and npm.
- ChurchTools account with permission to install/upload extensions and manage the target custom module.

## Setup
1. Install dependencies:
     ```bash
     npm install
     ```
2. Create `.env` with your ChurchTools details (used for local dev and packaging):
     ```bash
     VITE_BASE_URL=https://your.church.tools
     VITE_KEY=groups-builder            # Must match the extension shorty in ChurchTools
     VITE_USERNAME=dev.user@church.tools # Optional: auto-login for dev server
     VITE_PASSWORD=your-password         # Optional: auto-login for dev server
     ```
     - In production, `base_url` is injected by ChurchTools; `VITE_BASE_URL` is only needed for local dev.
     - `VITE_KEY` is also used to look up the custom module for template storage.
3. Adjust default IDs and settings in `src/config/constants.ts` to match your ChurchTools instance (group category/type/status IDs, parent group, flow group IDs, role IDs, and signup settings).

## Local development
- Start the Vite dev server with hot reload:
    ```bash
    npm run dev
    ```
- Make sure your ChurchTools instance allows requests from your dev origin (e.g., `http://localhost:5173`). If Safari blocks login, use HTTPS locally (e.g., via mkcert) and/or a Vite proxy so cookies are treated as first-party.

## Build & preview
- Production build:
    ```bash
    npm run build
    ```
- Preview the built app locally:
    ```bash
    npm run preview
    ```

## Package & deploy to ChurchTools
- Create an installable ZIP (build + package):
    ```bash
    npm run deploy
    ```
    Output: `releases/<name>-v<version>-<git-hash>.zip`.
- In ChurchTools Admin: `Extensions → Upload Extension`, select the ZIP, and install. The extension key must match `VITE_KEY`.

## How it works (high level)
- `src/main.ts` bootstraps the app, sets the ChurchTools base URL, performs optional dev auto-login, and exposes the extension key.
- `GroupsBuilderApp` orchestrates the UI steps:
    - Template selection or creation (`TemplateSelection`, `TemplateEditor`, stored via `TemplateStore` in the CT KV store for this extension).
    - Group form (`Step1Form`) prefilled from a template and enriched with master data (campuses, age groups, group types, custom DB fields via `MasterDataService` and `GroupFieldsService`).
    - Group creation and confirmation (`GroupCreationOrchestrator`, `Step2Confirmation`).
- Packaging is handled by `scripts/package.js`, which zips `dist/` (maps excluded) into `releases/` with version and git hash.

## API note
The extension uses the ChurchTools custom module API (see `src/utils/kv-store.ts`) to persist templates in the module whose shorty matches `VITE_KEY`.

## Support
For questions about the ChurchTools API, visit the [Forum](https://forum.church.tools).
