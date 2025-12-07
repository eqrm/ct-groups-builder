---
applyTo: '**'
---

# ChurchTools Groups Builder Extension

This is a ChurchTools extension that provides an automated, opinionated workflow for creating eGroups with pre-configured templates. It's a TypeScript application using Vite that integrates with the ChurchTools API and Custom Module KV store.

## Important Notes

- **ChurchTools API**: Use `@churchtools/churchtools-client` for all API interactions
- **ChurchTools types**: Reference types from `src/utils/ct-types.d.ts` for ChurchTools API types
- **KV Store**: Template data is persisted in ChurchTools Custom Module data store via `src/utils/kv-store.ts`
- **Configuration**: All ChurchTools instance-specific defaults are in `src/config/constants.ts`

## Project Overview

### What is ChurchTools?

ChurchTools is a comprehensive church management software used by churches across Germany and beyond. It handles member management, group organization, events, services, and more.

### What is Groups Builder?

Groups Builder is a ChurchTools extension that:

- Provides a two-step wizard for creating fully configured eGroups
- Uses templates (stored in CT KV store) to streamline group creation
- Automatically configures group types, roles, parent/child relations, and custom fields
- Applies project-specific defaults (group category, status, parent group, flow groups, roles, settings)
- Runs embedded in the ChurchTools web interface using CT's authentication

## Repository Structure

```
ct-groups-builder/
├── src/
│   ├── main.ts              # Entry point (ChurchTools client setup, dev auto-login)
│   ├── components/          # UI components
│   │   ├── GroupsBuilderApp.ts       # Main orchestrator
│   │   ├── Step1Form.ts              # Group creation form
│   │   ├── Step2Confirmation.ts      # Confirmation step
│   │   ├── TemplateSelection.ts      # Template picker
│   │   ├── TemplateEditor.ts         # Template CRUD
│   │   ├── SearchModal.ts            # Person search
│   │   └── LoadingSpinner.ts         # Loading UI
│   ├── config/
│   │   └── constants.ts     # ChurchTools instance-specific configuration
│   ├── models/
│   │   └── types.ts         # TypeScript interfaces
│   ├── services/            # Business logic services
│   │   ├── GroupCreationOrchestrator.ts  # Creates groups via API
│   │   ├── GroupFieldsService.ts         # Manages custom DB fields
│   │   ├── GroupsService.ts              # Group API wrapper
│   │   ├── MasterDataService.ts          # Fetch campuses, age groups, etc.
│   │   ├── RolesService.ts               # Role assignment logic
│   │   ├── SearchService.ts              # Person search
│   │   └── TemplateStore.ts              # KV store for templates
│   ├── styles/
│   │   └── groups-builder.css  # Main styles
│   └── utils/
│       ├── ct-types.d.ts    # ChurchTools API type definitions
│       ├── kv-store.ts      # Custom Module KV store client
│       └── reset.css        # Dev-only CSS reset
├── scripts/
│   └── package.js           # Build packaging script (creates ZIP)
├── releases/                # Generated ZIP files for deployment
├── index.html               # Entry HTML
├── vite.config.ts           # Vite configuration
├── tsconfig.json            # TypeScript configuration
└── package.json             # Dependencies and scripts
```

## Technology Stack

- **Language**: TypeScript (strict mode)
- **Build Tool**: Vite
- **ChurchTools Client**: `@churchtools/churchtools-client`
- **Runtime**: Vanilla TypeScript (no framework) - components are classes
- **Styling**: Plain CSS

## Coding Conventions

### TypeScript Components

1. **Class-based components** - Components are TypeScript classes (e.g., `GroupsBuilderApp`, `Step1Form`)
2. **Component naming**: PascalCase for component files (e.g., `TemplateEditor.ts`)
3. **Types location**: Store types in `src/models/types.ts`
4. **Strict typing**: Avoid `any` - define proper interfaces

### Component Structure

Components follow a class-based pattern:

```typescript
export class MyComponent {
    private container: HTMLElement;
    private state: MyState;

    constructor(container: HTMLElement) {
        this.container = container;
    }

    async init(): Promise<void> {
        // Initialize component
        this.render();
    }

    private render(): void {
        // Update DOM
    }
}
```

### Services

1. **Service naming**: Use descriptive names matching the domain (e.g., `GroupsService`, `TemplateStore`)
2. **Service location**: `src/services/` directory
3. **Async methods**: Handle errors and return meaningful data
4. **Single responsibility**: Each service handles one domain concern

### Imports

1. **Relative imports**: Use relative paths within the project
   ```ts
   import { GroupTemplate } from '../models/types';
   import { kvStore } from '../utils/kv-store';
   ```

### Configuration

All ChurchTools instance-specific settings are centralized in `src/config/constants.ts`:

- Group category, type, and status IDs
- Parent group ID
- Flow group IDs (children to assign)
- Role IDs (Leader, Hub Leader, Reporting)
- Default group settings and signup conditions

**Always reference these constants** rather than hardcoding IDs.

### Data Persistence

Templates are stored using the ChurchTools Custom Module KV store via `TemplateStore`:

```typescript
import { TemplateStore } from '../services/TemplateStore';

const store = new TemplateStore();

// CRUD operations
await store.createTemplate(template);
await store.getTemplates();
await store.getTemplate(id);
await store.updateTemplate(id, template);
await store.deleteTemplate(id);
```

The KV store client (`src/utils/kv-store.ts`) provides low-level access to the Custom Module API.

## Development Workflow

1. **Install dependencies**: `npm install`
2. **Setup environment**: Create `.env` with:
   ```
   VITE_BASE_URL=https://your.church.tools
   VITE_KEY=groups-builder
   VITE_USERNAME=dev.user@church.tools  # Optional for auto-login
   VITE_PASSWORD=your-password          # Optional for auto-login
   ```
3. **Adjust configuration**: Update `src/config/constants.ts` to match your ChurchTools instance
4. **Start dev server**: `npm run dev`
5. **Build**: `npm run build`
6. **Package for deployment**: `npm run deploy` (creates ZIP in `releases/`)

## Common Patterns

### Loading States

```typescript
private showLoading(): void {
    this.container.innerHTML = '<div class="loading">Loading...</div>';
}

private showError(message: string): void {
    this.container.innerHTML = `<div class="error">${message}</div>`;
}
```

### ChurchTools API Calls

```typescript
import { churchtoolsClient } from '@churchtools/churchtools-client';

// GET request
const response = await churchtoolsClient.get('/groups');
const groups = response.data;

// POST request
await churchtoolsClient.post('/groups', {
    name: 'My Group',
    campusId: 1,
    // ...
});
```

### Custom Module KV Store

```typescript
import { kvStore } from '../utils/kv-store';
import { KEY } from '../main';

// Save data
await kvStore.setItem(KEY, 'my-key', { some: 'data' });

// Retrieve data
const data = await kvStore.getItem<MyType>(KEY, 'my-key');

// List all keys
const allData = await kvStore.getAllItems(KEY);

// Delete
await kvStore.deleteItem(KEY, 'my-key');
```

## Extension Deployment

The extension is packaged as a ZIP file containing the built `dist/` folder:

1. Run `npm run deploy` to build and package
2. Upload the generated ZIP from `releases/` folder to ChurchTools
3. The extension key in ChurchTools must match `VITE_KEY` from `.env`

## Architecture Notes

- **Main orchestrator**: `GroupsBuilderApp` manages the wizard flow and step transitions
- **Step 1**: Template selection or creation → Group form with master data
- **Step 2**: Review and create group, assign roles, set custom fields
- **Services layer**: Handles all ChurchTools API interactions
- **No external UI framework**: Pure TypeScript classes with direct DOM manipulation
