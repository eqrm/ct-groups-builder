# Task List: Approval Workflow & Template Management Enhancements

**Generated from:** `prd-approval-workflow-and-enhancements.md`  
**Target:** Junior Developer  
**Estimated Duration:** 200-240 hours (10 weeks)  
**Created:** December 8, 2025  
**Updated:** December 9, 2025

---

## Task Categories

### Setup & Infrastructure

- [x] **T001: Update Data Models**
  - [x] Create `GroupTemplate` interface v2 in `src/models/types.ts`
  - [x] Create `GroupRequest` interface in `src/models/types.ts`
  - [x] Create `AppSettings` interface in `src/models/types.ts`
  - [x] Add `RuntimeField` type definition
  - [x] Update existing template-related interfaces

- [x] **T002: Category Management Utilities**
  - [x] Create `src/services/CategoryManager.ts` service
  - [x] Add error handling for category operations
  - [x] Write unit tests for category name parsing

- [x] **T003: Settings Storage Implementation**
  - [x] Update `src/utils/kv-store.ts` for settings access
  - [x] Create `src/services/SettingsService.ts`
  - [x] Add settings caching mechanism
  - [x] Write tests for settings persistence

- [x] **T004: Update Constants for Multi-Parent Support**
  - [x] Open `src/config/constants.ts`
  - [x] Change `DEFAULT_PARENT_GROUP_ID` to `DEFAULT_PARENT_GROUP_IDS`
  - [x] Add JSDoc comments

---

### Data Layer - Template Management

- [x] **T005: Migrate TemplateStore to Per-Group-Type Categories**
  - [x] Update `TemplateStore.ts` with `CategoryManager` dependency
  - [x] Implement CRUD operations using group-type specific categories
  - [x] Implement `getTemplatesByPermission`
  - [x] Write integration tests

- [x] **T006: Request Storage Service**
  - [x] Create `src/services/RequestStore.ts`
  - [x] Implement request CRUD operations
  - [x] Implement `updateRequestStatus`
  - [x] Add permission checks
  - [x] Write unit tests

---

### Data Layer - Variable Naming System

- [x] **T007: Variable Name Parser**
  - [x] Create `src/utils/NameVariableParser.ts`
  - [x] Implement `parseVariables` and `resolveVariables`
  - [x] Implement person data caching
  - [x] Write unit tests

- [x] **T008: Name Preview Component**
  - [x] Create `src/components/NamePreview.ts`
  - [x] Implement render method with debouncing

---

### Business Logic - Approval Workflow

- [x] **T009: Settings UI Component**
  - [x] Create `src/components/SettingsPanel.ts`
  - [x] Implement toggle interaction and save
  - [x] Add permission check

- [x] **T010: Request Creation Flow**
  - [x] Update `src/components/Step1Form.ts` to detect approval mode
  - [x] Create request submission handler
  - [x] Add request confirmation step

- [x] **T011: Request List View**
  - [x] Create `src/components/RequestList.ts`
  - [x] Implement table layout and data fetching
  - [x] Add filtering controls and logic
  - [x] Add bulk selection and action buttons

- [x] **T012: Request Detail View**
  - [x] Create `src/components/RequestDetail.ts`
  - [x] Implement layout and data loading
  - [x] Implement edit, approve, and reject actions
  - [x] Add breadcrumb navigation

- [x] **T013: Bulk Approve/Reject Operations**
  - [x] Add bulk methods to `RequestStore.ts`
  - [x] Implement bulk handlers in `RequestList.ts`
  - [x] Add progress modal component

---

### User Interface - Template Editor Enhancements

- [x] **T014: Collapsible Section Component**
  - [x] Create `src/components/CollapsibleSection.ts`
  - [x] Implement toggle logic and ARIA attributes

- [x] **T015: Refactor Template Editor with Collapsible Sections**
  - [x] Update `src/components/TemplateEditor.ts`
  - [x] Group fields into logical sections
  - [x] Implement section state management

- [x] **T016: Multi-Parent Group Selector**
  - [x] Update `src/components/TemplateEditor.ts` with multi-select
  - [x] Update `GroupCreationOrchestrator.ts`

- [x] **T017: Optional Communities Field**
  - [x] Update `src/models/types.ts`
  - [x] Update `TemplateEditor.ts` and `Step1Form.ts`
  - [x] Update `FormValidator.ts`

- [x] **T018: Template-Controlled Required Fields**
  - [x] Update `TemplateEditor.ts` with configuration section
  - [x] Update `Step1Form.ts` and `FormValidator.ts`

---

### User Interface - Navigation & State Management

- [x] **T019: Step Navigation Component**
  - [x] Create `src/components/StepNavigation.ts`
  - [x] Implement buttons and keyboard shortcuts

- [x] **T020: Unsaved Changes Warning**
  - [x] Create `src/utils/FormStateTracker.ts`
  - [x] Integrate with app and add browser warning

- [x] **T021: State Preservation During Navigation**
  - [x] Update `src/components/GroupsBuilderApp.ts`
  - [x] Implement state save/restore

- [x] **T022: Enhanced Step Indicator**
  - [x] Update `src/components/StepIndicator.ts`
  - [x] Add completed step tracking and navigation

---

### User Interface - Request Management

- [x] **T023: Request List Filters**
  - [x] Create filter component in `RequestList.ts`
  - [x] Implement all filter types

- [x] **T024: Request Detail Edit Mode**
  - [x] Update `RequestDetail.ts` with edit toggle
  - [x] Implement save/cancel logic

- [x] **T025: Request Approval with Group Creation**
  - [x] Update `RequestDetail.ts` approve handler
  - [x] Handle partial creation failures

---

### Testing & Validation

- [x] **T026: Permission-Based Template Visibility Tests**
  - [x] Create `TemplateStoreV2.test.ts`

- [x] **T027: Variable Resolution Tests**
  - [x] Create `NameVariableParser.test.ts`

- [x] **T028: Request Workflow Integration Tests**
  - [x] Create `RequestWorkflow.test.ts`

- [x] **T029: Multi-Parent Group Tests**
  - [x] Create `GroupCreation.test.ts`
  - [x] Test group creation with multiple parents
  - [x] Test partial parent assignment failures

- [x] **T030: Form Validation Tests**
  - [x] Create `FormValidator.test.ts`
  - [x] Test required field validation
  - [x] Test template-controlled requirements

- [x] **T031: End-to-End Workflow Tests**
  - [x] Create `e2e/ApprovalWorkflow.test.ts`
  - [x] Test complete approval workflow
  - [x] Test complete direct creation workflow

---

### Phase 6: UI Polish & Bug Fixes (New)

- [x] **T038: UI Layout & Visual Polish**
  - [x] **Visual Offset**: Add top margin/padding to ensure app renders below ChurchTools blue bar (56px).
  - [x] **Settings Gear**: Add settings gear icon (top-right) for admins to access configuration.
  - [x] **Modern UI**: Audit and update typography, whitespace, and shadows to match CT design tokens.
  - [x] **Loading States**: Ensure all long-running actions (bulk approve, create) show progress bars or spinners.

- [x] **T039: Modal & Keyboard Accessibility**
  - [x] **Keyboard Support**: Implement ESC to close modals, Enter to submit (primary action).
  - [x] **Focus Management**: Implement focus trap in modals (focus stays within modal).
  - [x] **Tab Order**: Ensure logical tab navigation order in all forms and dialogs.
  - [x] **ARIA Attributes**: Verify `aria-expanded`, `aria-controls`, and `aria-live` usage.

- [x] **T040: Drafts UX Overhaul**
  - [x] **Remove Modal**: Remove the intrusive "Restore Draft" modal on app load.
  - [x] **Toast Notification**: Implement a non-blocking toast/notification for found drafts.
  - [x] **Manual Restore**: Add a "Restore Draft" button/action in the UI (toast action button).

- [x] **T041: Dynamic Roles & Data Fetching**
  - [x] **Dynamic Roles**: Update `RolesService` and `TemplateEditor` to fetch roles based on the selected `groupTypeId`.
  - [x] **Empty Options Handling**: Update `GroupFieldsService` to handle missing options gracefully (no error throw).
  - [x] **Fallback UI**: Show "No options available" message for Select/Radio fields when options are missing.

- [x] **T042: Performance Optimizations**
  - [x] **Async Handlers**: Refactor `TemplateSelection` click handlers to be async/non-blocking.
  - [x] **Debouncing**: Ensure name preview and search inputs are properly debounced (300ms).
  - [x] **Event Loop**: Verify no long tasks block the main thread during user interactions.

- [x] **T043: Critical Bug Fixes (Appendix D)**
  - [x] **Current User Fix**: Robustly check `currentUser` existence; add retry/fallback if undefined.
  - [x] **KV Store Category**: Ensure templates are created in the correct per-group-type category (TemplateStoreV2 handles this).
  - [x] **Approval Init**: Fix `GroupsBuilderApp.init()` to correctly route based on approval toggle and permissions.
  - [x] **Communities Validation**: Fix bug where communities are required even when configured as optional.

- [x] **T044: Admin Mapping UI**
  - [x] **Category Mapping**: Add UI in Settings to verify/configure category mapping for group types (if auto-creation fails).
  - [x] **Permission Check**: Ensure only admins see this configuration.

---

### Documentation & Polish

- [x] **T045: Update Documentation**
  - [x] Update `README.md` with new features (Approval, Variables, Multi-parent).
  - [x] Add JSDoc comments to all new services and components.
  - [x] Create `src/config/messages.ts` for centralized error messages.
  - [x] Run accessibility audit and fix remaining issues.

---

## Task Dependencies

### Critical Path Updates
- **T043 (Bug Fixes)** should be prioritized immediately to unblock testing.
- **T041 (Dynamic Roles)** is required for correct template creation.
- **T038 & T039 (UI/A11y)** should be done before final E2E testing (T031).

### Revised Dependency Chain
- T001-T028 (Completed)
- T043 (Fixes) → T029, T030 (Tests)
- T041 (Roles) → T015 (Template Editor update)
- T038, T039, T040 (UI Polish) → T031 (E2E Tests)
- T045 (Docs) → Final Release

## Relevant Files

### New/Modified for Phase 6
- `src/components/GroupsBuilderApp.ts` (Layout, Init fix)
- `src/components/SettingsPanel.ts` (Gear icon, Mapping UI)
- `src/services/RolesService.ts` (Dynamic roles)
- `src/services/GroupFieldsService.ts` (Empty options fix)
- `src/services/DraftStore.ts` (UX changes)
- `src/utils/focus-trap.ts` (New utility)
- `src/styles/groups-builder.css` (Visual polish)

## Success Criteria

✅ All 45 tasks completed.
✅ No critical bugs from Appendix D remain.
✅ UI passes accessibility audit (Keyboard, ARIA).
✅ Approval workflow functions correctly with dynamic roles.
✅ Drafts system is non-intrusive.
