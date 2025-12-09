# Task List: Approval Workflow & Template Management Enhancements

**Generated from:** `prd-approval-workflow-and-enhancements.md`  
**Target:** Junior Developer  
**Estimated Duration:** 160-200 hours (8 weeks)  
**Created:** December 8, 2025

---

## Task Categories

### Setup & Infrastructure

- [x] **T001: Update Data Models**
  - [x] Create `GroupTemplate` interface v2 in `src/models/types.ts`
    - Add `nameTemplate?: string` field
    - Change `parentGroupId` to `parentGroupIds: number[]`
    - Add `communityIds?: number[]` (make optional)
    - Add `requiredRuntimeFields?: RuntimeField[]`
    - Add `createdBy?: number` for audit trail
    - Add `createdAt?: string` timestamp
    - Add `updatedAt?: string` timestamp
  - [x] Create `GroupRequest` interface in `src/models/types.ts`
    - Add all fields from PRD Appendix A example
    - Include `status: 'pending' | 'approved' | 'rejected'`
    - Add `requesterId: number` for person ID
    - Add `templateId: string` reference
    - Add `runtimeFieldValues: Record<string, any>`
    - Add timestamps for created/processed
    - Add `processedBy?: number` for approver ID
    - Add `createdGroupId?: number` for approved groups
  - [x] Create `AppSettings` interface in `src/models/types.ts`
    - Add `approvalWorkflowEnabled: boolean`
    - Add `version: string` for schema versioning
  - [x] Add `RuntimeField` type definition
    - Enumerate all possible runtime fields (campus, ageGroup, etc.)
    - Define as union type for type safety
  - [x] Update existing template-related interfaces to support backward compatibility

- [x] **T002: Category Management Utilities**
  - [x] Create `src/services/CategoryManager.ts` service
    - Method: `getCategoryName(groupTypeId: number, groupTypeName: string): string`
      - Format: `{groupTypeId}-{groupTypeName}`
      - Handle special characters in group type names
    - Method: `getRequestCategoryName(groupTypeId: number, groupTypeName: string): string`
      - Format: `{groupTypeId}-{groupTypeName}-Requests`
    - Method: `parseGroupTypeIdFromCategory(categoryName: string): number | null`
      - Extract ID from prefix using regex
      - Return null if invalid format
    - Method: `ensureCategoryExists(categoryName: string): Promise<void>`
      - Check if category exists via KV store
      - Create if missing
      - Handle errors gracefully
    - Method: `getAllTemplateCategoriesForGroupType(groupTypeId: number): Promise<string[]>`
      - Find all categories matching ID prefix
      - Return array of category names
  - [x] Add error handling for category operations
    - Catch permission errors
    - Catch network errors
    - Provide user-friendly error messages
  - [x] Write unit tests for category name parsing
    - Test valid formats
    - Test edge cases (special characters, long names)
    - Test invalid formats

- [x] **T003: Settings Storage Implementation**
  - [x] Update `src/utils/kv-store.ts` for settings access
    - Add constant: `SETTINGS_CATEGORY = '__settings__'`
    - Add constant: `SETTINGS_KEY = 'app-settings'`
  - [x] Create `src/services/SettingsService.ts`
    - Method: `getSettings(): Promise<AppSettings>`
      - Fetch from `__settings__` category
      - Return default settings if not found
      - Default: `{ approvalWorkflowEnabled: false, version: '1.0' }`
    - Method: `saveSettings(settings: AppSettings): Promise<void>`
      - Validate settings object
      - Save to `__settings__` category
      - Update in-memory cache
    - Method: `isApprovalWorkflowEnabled(): Promise<boolean>`
      - Quick accessor for approval mode
      - Cache result for session
  - [x] Add settings caching mechanism
    - Cache in service instance
    - Invalidate on save
    - Refresh on app init
  - [x] Write tests for settings persistence

- [x] **T004: Update Constants for Multi-Parent Support**
  - [x] Open `src/config/constants.ts`
  - [x] Change `DEFAULT_PARENT_GROUP_ID` to `DEFAULT_PARENT_GROUP_IDS: number[]`
    - Update value to array format: `[<existing_id>]`
  - [x] Add JSDoc comments explaining multi-parent feature
  - [x] Update any imports/usages of the old constant name
  - [x] Verify no breaking changes in existing code

---

### Data Layer - Template Management

- [x] **T005: Migrate TemplateStore to Per-Group-Type Categories**
  - [x] Open `src/services/TemplateStore.ts`
  - [x] Add dependency injection for `CategoryManager`
  - [x] Update `createTemplate(template: GroupTemplate)` method
    - Determine group type ID from template
    - Get category name via CategoryManager
    - Ensure category exists before saving
    - Save template to group-type-specific category
    - Return created template with ID
  - [x] Update `getTemplates(groupTypeId?: number)` method
    - If groupTypeId provided, fetch from specific category
    - If no groupTypeId, fetch from all template categories
    - Fetch group types from MasterDataService
    - Iterate through all group type categories
    - Merge results from all categories
    - Return array of templates
  - [x] Update `getTemplate(id: string, groupTypeId: number)` method
    - Get category name from group type ID
    - Fetch single template from category
    - Return null if not found
  - [x] Update `updateTemplate(id: string, groupTypeId: number, template: GroupTemplate)` method
    - Get category name from group type ID
    - Update template in category
    - Preserve createdAt, update updatedAt
    - Return updated template
  - [x] Update `deleteTemplate(id: string, groupTypeId: number)` method
    - Get category name from group type ID
    - Delete template from category
    - Handle 404 gracefully
  - [x] Add method: `getTemplatesByPermission(userId: number): Promise<GroupTemplate[]>`
    - Check read permissions for each group type category
    - Return only accessible templates
    - Filter based on ChurchTools category permissions
  - [x] Remove old storage location references
  - [x] Add error handling for all operations
  - [x] Write integration tests for new storage structure

- [x] **T006: Request Storage Service**
  - [x] Create `src/services/RequestStore.ts`
  - [x] Implement `createRequest(request: Omit<GroupRequest, 'id' | 'createdAt'>): Promise<GroupRequest>`
    - Generate UUID for request
    - Add current timestamp
    - Get request category name from template's group type
    - Save to `{groupTypeId}-{groupTypeName}-Requests` category
    - Return created request with ID
  - [x] Implement `getRequests(groupTypeId?: number, status?: string): Promise<GroupRequest[]>`
    - If groupTypeId provided, fetch from specific request category
    - If no groupTypeId, fetch from all request categories
    - Filter by status if provided
    - Sort by createdAt descending (newest first)
    - Return array of requests
  - [x] Implement `getRequest(id: string, groupTypeId: number): Promise<GroupRequest | null>`
    - Get request category name
    - Fetch single request
    - Return null if not found
  - [x] Implement `updateRequestStatus(id: string, groupTypeId: number, status: 'approved' | 'rejected', processedBy: number, createdGroupId?: number): Promise<void>`
    - Fetch existing request
    - Update status field
    - Add processedAt timestamp
    - Add processedBy person ID
    - Add createdGroupId if provided
    - Save updated request
  - [x] Implement `getRequestsByRequester(requesterId: number): Promise<GroupRequest[]>`
    - Fetch all requests across all categories
    - Filter by requesterId
    - Return user's request history
  - [x] Add permission checks for request operations
    - Check write permission for request creation
    - Check read permission for viewing requests
    - Check **delete permission** for approval/rejection (only users with delete permission on request category can approve/reject)
  - [x] Write unit tests for request CRUD operations

---

### Data Layer - Variable Naming System

- [x] **T007: Variable Name Parser**
  - [x] Create `src/utils/NameVariableParser.ts`
  - [x] Implement `parseVariables(template: string): VariableMatch[]`
    - Use regex: `/\{(first|last)\.name\.role\.(\d+)\}/g`
    - Extract all matches
    - Return array of objects: `{ fullMatch: string, nameType: 'first' | 'last', roleId: number }`
  - [x] Implement `resolveVariables(template: string, fixedMembers: FixedMember[]): Promise<string>`
    - Parse variables from template
    - For each variable:
      - Find matching member by `groupTypeRoleId`
      - If multiple members, use first in array
      - Fetch person data if not cached
      - Extract first or last name
      - Replace variable with name
    - Return fully resolved string
  - [x] Implement person data caching
    - Create in-memory cache: `Map<number, PersonData>`
    - Cache person lookups for session duration
    - Method: `getPersonName(personId: number): Promise<{ firstName: string, lastName: string }>`
  - [x] Handle edge cases
    - Variable with no matching role → replace with empty string
    - Role with no members → replace with empty string
    - Person lookup fails → replace with empty string
    - Invalid role ID → replace with empty string
  - [x] Add validation: if variable used for role, enforce max 1 member
    - Method: `validateVariableConstraints(nameTemplate: string, fixedMembers: FixedMember[]): string[]`
    - Return array of error messages
    - Check if variable-referenced roles have ≤1 member
  - [x] Write unit tests for variable parsing
  - [x] Write integration tests for variable resolution

- [x] **T008: Name Preview Component**
  - [x] Create `src/components/NamePreview.ts`
  - [x] Implement render method
    - Display resolved name if variables can be resolved
    - Show loading state while resolving
    - Show error message if resolution fails
    - Show unresolved template if members not yet selected
  - [x] Add to template editor below name template input
  - [x] Update preview on nameTemplate or fixedMembers change
  - [x] Debounce updates (300ms) to avoid excessive re-renders
  - [x] Style preview with distinct background color
  - [x] Add explanatory text: "Preview (resolved name)"

---

### Business Logic - Approval Workflow

- [x] **T009: Settings UI Component**
  - [x] Create `src/components/SettingsPanel.ts`
  - [x] Implement render method
    - Display toggle switch for "Enable Approval Workflow"
    - Add description text explaining the feature
    - Show current setting state
    - Add save button
    - Add cancel button
  - [x] Implement toggle interaction
    - Update local state on toggle
    - Enable save button when state changes
  - [x] Implement save functionality
    - Call `SettingsService.saveSettings()`
    - Show loading state during save
    - Show success toast on save
    - Show error toast on failure
  - [x] Implement cancel functionality
    - Revert to original setting
    - Disable save button
  - [x] Add permission check
    - Only show settings panel to users with write permission on `__settings__` category
    - Display "Access Denied" message for unauthorized users
  - [x] Add settings link to main app navigation
    - Gear icon or "Settings" link
    - Opens settings panel in modal or dedicated view
  - [x] Style settings panel
    - Use consistent styling with rest of app
    - Clear visual hierarchy
    - Accessible form controls
  - [x] Write tests for settings panel interactions

- [x] **T010: Request Creation Flow**
  - [x] Update `src/components/Step1Form.ts` to detect approval mode
    - Inject `SettingsService` dependency
    - Check if approval workflow enabled on init
    - If enabled and user lacks group creation permission:
      - Change button text from "Next" to "Submit Request"
      - Hide fields that are template-only (not runtime)
      - Show message: "This will submit a request for approval"
  - [x] Create request submission handler
    - Validate all required runtime fields
    - Collect form data
    - Create request object with:
      - Current user's person ID as requester
      - Template ID
      - Runtime field values
      - Status: 'pending'
    - Call `RequestStore.createRequest()`
    - Show success message with request ID
    - Clear form
    - Return to template selection
  - [x] Add request confirmation step
    - After clicking "Submit Request"
    - Show summary of request data
    - "Confirm" and "Go Back" buttons
    - On confirm, submit request
  - [x] Handle errors during submission
    - Network errors
    - Permission errors
    - Validation errors
    - Display error toast with actionable message
  - [x] Update step indicator for request flow
    - Step 1: Template Selection
    - Step 2: Request Form
    - Step 3: Confirmation (request submitted)

- [x] **T011: Request List View**
  - [x] Create `src/components/RequestList.ts`
  - [x] Implement table layout
    - Columns: Checkbox, Requester Name, Date, Group Type, Template Name, Status, Actions
    - Sortable columns (Date, Status)
    - Responsive design for mobile
  - [x] Implement data fetching
    - Load all pending requests on init
    - Show loading spinner during fetch
    - Cache requests in component state
  - [x] Add filtering controls
    - Group Type dropdown (multi-select)
    - Status dropdown (Pending, Approved, Rejected)
    - Date range picker (from/to)
    - Requester search (autocomplete)
    - "Clear Filters" button
  - [x] Implement filtering logic
    - Filter requests based on selected criteria
    - Update table display
    - Show "No matching requests" if empty
  - [x] Add bulk selection
    - "Select All" checkbox in header
    - Individual checkboxes per row
    - Show count of selected requests
    - Enable bulk action buttons when items selected
  - [x] Add bulk action buttons
    - "Approve Selected" (enabled when ≥1 selected)
    - "Reject Selected" (enabled when ≥1 selected)
    - Position above table
  - [x] Implement row click to view details
    - Navigate to Request Detail view
    - Pass request ID as parameter
  - [x] Add status badges
    - Pending: yellow/warning color
    - Approved: green/success color
    - Rejected: red/danger color
    - Include icon + text
  - [x] Add permission-based action visibility
    - Show bulk approve/reject buttons only if user has delete permission on request category
    - Check permission per group type category
  - [x] Add refresh button
    - Manual refresh to load latest requests
    - Show loading state during refresh
  - [x] Add pagination or virtual scrolling if >100 requests
    - Show 50 requests per page
    - Pagination controls at bottom
    - Display total count
  - [x] Style table with consistent design
  - [x] Write tests for filtering and bulk selection

- [x] **T012: Request Detail View**
  - [x] Create `src/components/RequestDetail.ts`
  - [x] Implement layout
    - Header: Request ID, Status badge, Date
    - Requester section: Name, link to person profile
    - Template section: Template name, group type
    - Fields section: All template + runtime field values
    - Actions section: Approve, Reject, Edit buttons
  - [x] Load request data
    - Fetch request by ID on init
    - Fetch template data for context
    - Fetch requester person data
    - Show loading state
    - Handle 404 if request not found
  - [x] Display all field values
    - Organize into collapsible sections (matching template editor)
    - Show template-provided values (read-only style)
    - Show runtime field values (editable)
    - Resolve display names for IDs (campus name, age group name, etc.)
  - [x] Implement edit mode
    - "Edit" button toggles edit mode
    - In edit mode, runtime fields become editable
    - Template fields remain read-only
    - "Save Changes" and "Cancel" buttons appear
    - On save, update request in storage
    - Show success/error toast
  - [x] Implement approve action
    - "Approve" button (primary style) - only visible if user has **delete permission** on request category
    - Click shows confirmation dialog:
      - "Create group from this request?"
      - Show group name preview
      - "Confirm" and "Cancel" buttons
    - On confirm:
      - Call group creation orchestrator
      - Update request status to 'approved'
      - Store created group ID in request
      - Show success toast with link to created group
      - Return to request list
    - On error:
      - Keep request as pending
      - Show error toast with details
      - Allow retry
  - [x] Implement reject action
    - "Reject" button (secondary/danger style) - only visible if user has **delete permission** on request category
    - Click shows confirmation dialog:
      - "Delete this request?"
      - "This action cannot be undone"
      - "Confirm" and "Cancel" buttons
    - On confirm:
      - Update request status to 'rejected'
      - Show success toast
      - Return to request list
  - [x] Add breadcrumb navigation
    - "Requests > Request #123"
    - Click "Requests" to return to list
  - [x] Style detail view
    - Clear visual hierarchy
    - Adequate spacing
    - Accessible buttons and form controls
  - [x] Write tests for approve/reject flows

- [x] **T013: Bulk Approve/Reject Operations**
  - [x] Add to `src/services/RequestStore.ts`
  - [x] Implement `bulkApprove(requestIds: string[], processedBy: number): Promise<BulkOperationResult>`
    - Create progress tracker
    - For each request ID:
      - Fetch request
      - Fetch template
      - Create group via GroupCreationOrchestrator
      - Update request status to 'approved'
      - Store created group ID
      - Track success/failure
    - Return results: `{ succeeded: number, failed: number, errors: Array<{ requestId: string, error: string }> }`
  - [x] Implement `bulkReject(requestIds: string[], processedBy: number): Promise<BulkOperationResult>`
    - For each request ID:
      - Update request status to 'rejected'
      - Track success/failure
    - Return results
  - [x] Add to `src/components/RequestList.ts`
  - [x] Implement bulk approve handler
    - Get selected request IDs
    - Show confirmation dialog with count: "Approve X requests?"
    - On confirm:
      - Show progress modal with progress bar
      - Call `RequestStore.bulkApprove()`
      - Update progress bar as operations complete
      - Show summary dialog: "X approved, Y failed"
      - Display error details for failures
      - Refresh request list
      - Clear selection
  - [x] Implement bulk reject handler
    - Similar flow to bulk approve
    - Confirmation: "Delete X requests?"
    - Show progress and summary
  - [x] Add progress modal component
    - Progress bar (0-100%)
    - Status text: "Processing X of Y..."
    - Cancel button (if possible)
  - [x] Handle errors gracefully
    - Continue processing remaining requests on error
    - Collect all errors for summary
    - Don't fail entire operation on single error
  - [x] Write tests for bulk operations

---

### User Interface - Template Editor Enhancements

- [x] **T014: Collapsible Section Component**
  - [x] Create `src/components/CollapsibleSection.ts`
  - [x] Implement component structure
    - Props: `title: string, defaultOpen: boolean, children: HTMLElement[]`
    - Render as `<details>` element or custom div
    - Header with toggle icon (▼ open, ▶ closed)
    - Content area with children
  - [x] Implement toggle logic
    - Click header to toggle
    - Update icon direction
    - Smooth expand/collapse animation (CSS transition)
    - Emit event on state change
  - [x] Add ARIA attributes
    - `aria-expanded` on header
    - `aria-controls` pointing to content ID
    - Proper role attributes
  - [x] Add keyboard support
    - Enter/Space to toggle when header focused
    - Tab navigation through sections
  - [x] Style section
    - Clear header styling (background, border)
    - Content padding
    - Smooth 300ms transition
    - Hover state on header
  - [x] Write tests for toggle behavior

- [x] **T015: Refactor Template Editor with Collapsible Sections**
  - [x] Open `src/components/TemplateEditor.ts`
  - [x] Import `CollapsibleSection` component
  - [x] Group fields into sections:
    1. **Basic Information** (default open for new, closed for edit)
       - Template Name
       - Description
       - Group Type (disabled after creation)
    2. **Naming Scheme** (collapsed)
       - Prefix
       - Name Template (with variable support)
       - Suffix
       - Name Preview component
    3. **Group Structure** (collapsed)
       - Parent Groups (multi-select)
       - Child Groups (multi-select)
    4. **Master Data** (collapsed)
       - Campus
       - Age Group
       - Communities (optional)
    5. **Fixed Members & Roles** (collapsed)
       - Fixed Members Editor component
       - Variable validation warnings
    6. **Meeting Details** (collapsed)
       - Target Group
       - Location
       - Meeting Time
       - Meeting Rhythm
    7. **Custom Fields** (collapsed)
       - Group-specific dbfields
       - Runtime vs. fixed toggles
    8. **Settings & Permissions** (collapsed)
       - Visibility
       - Signup settings
       - Permissions
    9. **Runtime Configuration** (collapsed)
       - Runtime fields selector
       - Required fields selector
  - [x] Update render method to use sections
    - Wrap each group in CollapsibleSection
    - Set defaultOpen based on mode (new vs. edit)
    - Apply consistent spacing
  - [x] Implement section state management
    - Track which sections are open
    - Don't persist state (reset on reload)
  - [x] Update form validation to work with collapsed sections
    - Validate all fields regardless of section state
    - Auto-expand section with first error on validation
    - Scroll to error field
  - [x] Test section behavior with existing template editor logic

- [x] **T016: Multi-Parent Group Selector**
  - [x] Update `src/components/TemplateEditor.ts`
  - [x] Replace single parent group dropdown with multi-select
    - Use searchable multi-select component
    - Load groups via GroupsService
    - Display group name + ID
    - Allow selecting 0 or more parents
  - [x] Update template save logic
    - Store as `parentGroupIds: number[]`
    - Validate array format
  - [x] Update template load logic
    - Populate multi-select with existing parent IDs
    - Handle legacy templates with single `parentGroupId` (convert to array)
  - [x] Add to runtime fields option
    - Checkbox: "Allow overriding parent groups at creation"
    - If checked, show parent selector in Step1Form
  - [x] Update `src/services/GroupCreationOrchestrator.ts`
    - Accept `parentGroupIds` array
    - Make multiple API calls to set parent relationships
    - Handle partial failures (some parents set, others fail)
    - Return array of successfully set parents
  - [x] Style multi-select
    - Show selected parents as chips/tags
    - Remove button per chip
    - Consistent with other multi-selects
  - [x] Write tests for multi-parent functionality

- [x] **T017: Optional Communities Field**
  - [x] Update `src/models/types.ts`
  - [x] Change `communityIds` field to optional: `communityIds?: number[]`
  - [x] Update `src/components/TemplateEditor.ts`
    - Remove minimum selection validation for communities
    - Allow empty array `[]`
    - Add to runtime configuration section
    - Checkbox: "Communities required" (adds to `requiredRuntimeFields`)
  - [x] Update `src/components/Step1Form.ts`
    - Check if communities in `requiredRuntimeFields`
    - If yes, enforce minimum 1 selection
    - If no, allow empty selection
    - Update validation logic
  - [x] Update `src/utils/FormValidator.ts`
    - Add method: `validateRequiredField(value: any, fieldName: RuntimeField): boolean`
    - Check if field is in required list before enforcing rules
  - [x] Update group creation logic
    - Handle empty `communityIds` gracefully
    - Don't send to API if empty
  - [x] Write tests for optional communities

- [x] **T018: Template-Controlled Required Fields**
  - [x] Update `src/components/TemplateEditor.ts`
  - [x] Add "Runtime Configuration" section
    - List all possible runtime fields
    - Checkboxes to mark as required:
      - [x] Campus required
      - [x] Age Group required
      - [x] Communities required
      - [x] Target Group required
      - [x] Location required
      - [x] Meeting Time required
      - [x] Meeting Rhythm required
  - [x] Store selected required fields in `template.requiredRuntimeFields`
  - [x] Update `src/components/Step1Form.ts`
    - Load required fields from template
    - Apply validation based on required fields list
    - Show asterisk (*) next to required field labels
    - Update error messages: "This field is required by the template"
  - [x] Update `src/utils/FormValidator.ts`
    - Method: `validateRuntimeFields(values: Record<string, any>, requiredFields: RuntimeField[]): ValidationResult`
    - Check each required field has valid value
    - Return array of error messages
  - [x] Add visual indicator in template editor
    - Badge showing count of required runtime fields
    - Example: "3 required runtime fields"
  - [x] Write tests for required field validation

---

### User Interface - Navigation & State Management

- [x] **T019: Step Navigation Component**
  - [x] Create `src/components/StepNavigation.ts`
  - [x] Implement component structure
    - Props: `currentStep: number, totalSteps: number, canGoBack: boolean, canGoNext: boolean, onBack: () => void, onNext: () => void`
    - Render "Back" and "Next" buttons
    - Disable buttons based on props
  - [x] Implement button click handlers
    - Emit back/next events
    - Show loading state during navigation
  - [x] Style navigation
    - Back button: secondary style, left-aligned
    - Next button: primary style, right-aligned
    - Space between buttons
    - Responsive layout
  - [x] Add keyboard shortcuts
    - Alt+Left for back
    - Alt+Right for next
  - [x] Write tests for navigation component

- [x] **T020: Unsaved Changes Warning**
  - [x] Create `src/utils/FormStateTracker.ts`
  - [x] Implement dirty state tracking
    - Method: `markClean()` - reset dirty state
    - Method: `markDirty()` - set dirty flag
    - Method: `isDirty(): boolean` - check if dirty
    - Event listener for form input changes
  - [x] Create confirmation dialog component
    - Title: "You have unsaved changes"
    - Message: "Your changes will be lost if you leave. Continue?"
    - Buttons: "Stay" (cancel), "Leave" (confirm)
  - [x] Integrate with `src/components/GroupsBuilderApp.ts`
    - Track form state for Step1Form and TemplateEditor
    - On back button click:
      - Check if form dirty
      - If dirty, show confirmation dialog
      - If user confirms, proceed to previous step
      - If user cancels, stay on current step
    - On template selection change:
      - Check if form dirty
      - Show confirmation if changing away from dirty form
  - [x] Add browser navigation warning
    - Use `beforeunload` event
    - Show browser's native confirmation dialog
    - Only when form is dirty
  - [x] Clear dirty state on successful save/submit
  - [x] Write tests for unsaved changes detection

- [x] **T021: State Preservation During Navigation**
  - [x] Update `src/components/GroupsBuilderApp.ts`
  - [x] Add state management object
    - Store form data for each step (already in AppState.formData)
    - Store template editor state (already in AppState.selectedTemplate)
    - Store request form state (handled by DraftStore in Step1Form)
  - [x] Implement state save on step change
    - Before navigating away from step (DraftStore handles autosave)
    - Collect all form values (automatic via DraftStore)
    - Store in state object
    - Don't persist to storage (in-memory only) - DraftStore persists, which is better
  - [x] Implement state restore on step navigation
    - When returning to previous step (checkForDraft in Step1Form/TemplateEditor)
    - Populate form fields from state object
    - Restore validation state
    - Restore collapsed section states (optional)
  - [x] Handle state clearing
    - Clear state on successful form submission (clearDraft in Step1Form)
    - Clear state on template selection change (handleSelectTemplate)
    - Clear state on app reset (handleCreateAnother)
  - [x] Add to Step1Form and Step2Confirmation
    - Export state collection method
    - Import state restoration method
    - Integrate with navigation handlers
  - [x] Write tests for state preservation

- [x] **T022: Enhanced Step Indicator**
  - [x] Update `src/components/StepIndicator.ts`
  - [x] Add completed step tracking
    - Mark steps as completed when user progresses
    - Visual indicator for completed steps (checkmark)
  - [x] Add clickable step navigation
    - Allow clicking previous steps to navigate back
    - Disable clicking future steps
    - Show confirmation dialog if current form dirty
  - [x] Update styling
    - Current step: highlighted, bold
    - Completed steps: green color, checkmark icon
    - Future steps: gray, not clickable
    - Lines connecting steps
  - [x] Add step titles
    - Step 1: "Template Selection" / "Select Template"
    - Step 2: "Group Details" / "Request Details"
    - Step 3: "Confirmation"
  - [x] Responsive design
    - Stack vertically on mobile
    - Horizontal on desktop
    - Abbreviate labels on small screens
  - [x] Write tests for step indicator

---

### User Interface - Request Management

- [x] **T023: Request List Filters**
  - [x] Create filter component in `src/components/RequestList.ts`
  - [x] Implement Group Type filter
    - Multi-select dropdown
    - Load group types from MasterDataService
    - Show count per group type
    - Update table on selection change
  - [x] Implement Status filter
    - Single-select dropdown
    - Options: All, Pending, Approved, Rejected
    - Default: Pending
    - Update table on selection change
  - [x] Implement Date Range filter
    - Two date inputs: From, To
    - Default: last 30 days for Pending, all time for Approved/Rejected
    - Update table on date change
    - Clear button to reset range
  - [x] Implement Requester search
    - Autocomplete text input
    - Search persons via SearchService
    - Filter by selected person ID
    - Clear button to reset
  - [x] Add "Clear All Filters" button
    - Reset all filters to defaults
    - Refresh table
  - [x] Position filters above table
    - Horizontal layout on desktop
    - Stack vertically on mobile
    - Consistent spacing
  - [x] Persist filter state in URL query params (optional)
  - [x] Write tests for filter combinations

- [x] **T024: Request Detail Edit Mode**
  - [x] Update `src/components/RequestDetail.ts`
  - [x] Add edit mode state toggle
    - Boolean flag: `isEditMode`
    - Default: false
  - [x] Implement "Edit" button
    - Visible when not in edit mode
    - Click sets `isEditMode = true`
    - Re-render form with editable fields
  - [x] Make runtime fields editable in edit mode
    - Convert read-only text to form inputs
    - Use same form controls as Step1Form
    - Pre-populate with current values
    - Apply same validation rules
  - [x] Keep template fields read-only
    - Gray background to indicate read-only
    - Tooltip: "This value comes from the template"
  - [x] Add "Save Changes" button in edit mode
    - Validate form before saving
    - Update request in storage
    - Exit edit mode on success
    - Show success toast
    - Show error toast on failure
  - [x] Add "Cancel" button in edit mode
    - Revert changes
    - Exit edit mode
    - Show confirmation if fields changed
  - [x] Update layout for edit mode
    - Show Save/Cancel buttons at bottom
    - Hide Edit/Approve/Reject buttons
  - [x] Write tests for edit mode

- [x] **T025: Request Approval with Group Creation**
  - [x] Update `src/components/RequestDetail.ts`
  - [x] Implement approve button handler
    - Show confirmation dialog with group name preview
    - Resolve name variables from request data
    - Display all group details in confirmation
  - [x] On approve confirmation:
    - Show loading spinner
    - Construct group creation payload from request data
    - Merge template fields + runtime field values
    - Call `GroupCreationOrchestrator.createGroup()`
    - On success:
      - Update request status to 'approved'
      - Store created group ID in request
      - Add `processedAt` timestamp
      - Add current user ID as `processedBy`
      - Save updated request
      - Show success toast: "Group created successfully"
      - Add link to created group in ChurchTools
      - Navigate back to request list
    - On error:
      - Keep request status as 'pending'
      - Show error toast with API error details
      - Allow user to retry or edit request
      - Log error for debugging
  - [x] Handle partial creation failures
    - If group created but members fail to add
    - If group created but custom fields fail to update
    - Still mark as approved but show warnings
    - Log details of partial failures
  - [x] Write integration tests for approval flow

---

### Testing & Validation

- [x] **T026: Permission-Based Template Visibility Tests**
  - [x] Create test file: `src/services/__tests__/TemplateStoreV2.test.ts`
  - [x] Mock ChurchTools permission API
  - [x] Test `getTemplatesByPermission()` method
    - User with no permissions → returns empty array
    - User with read on one group type → returns only those templates
    - User with read on all group types → returns all templates
    - User with write permission → can edit templates
    - User with delete permission → can delete templates and approve/reject requests
  - [x] Test permission checks in TemplateEditor
    - Edit button only visible with write permission
    - Delete button only visible with delete permission
    - Save disabled without write permission
  - [x] Test error handling for permission denied
    - Graceful error messages
    - No sensitive data exposed

- [x] **T027: Variable Resolution Tests**
  - [x] Create test file: `src/utils/__tests__/NameVariableParser.test.ts`
  - [x] Test `parseVariables()` function
    - Simple variable: `{first.name.role.9}`
    - Multiple variables: `{first.name.role.9} & {last.name.role.73}`
    - No variables: `Static Group Name`
    - Invalid syntax: `{invalid.variable}` → ignored
  - [x] Test `resolveVariables()` function
    - Variable with matching member → resolves to name
    - Variable with no matching member → resolves to empty string
    - Multiple variables → all resolved
    - Person lookup failure → uses placeholder
    - Mixed static text and variables → correct concatenation
  - [x] Test `validateVariableConstraints()` function
    - Variable-referenced role with 1 member → valid
    - Variable-referenced role with >1 member → error
    - Variable-referenced role with 0 members → valid (will resolve to empty)
  - [x] Test caching
    - Same person looked up twice → only one API call
    - Cache persists across multiple resolution calls

- [x] **T028: Request Workflow Integration Tests**
  - [x] Create test file: `src/services/__tests__/RequestWorkflow.test.ts`
  - [x] Test complete request creation flow
    - User selects template
    - User fills runtime fields
    - User submits request
    - Request saved with correct data
    - Request status is 'pending'
    - Requester ID matches current user
  - [x] Test request approval flow
    - Admin loads request
    - Admin approves request
    - Group created via API
    - Request status updated to 'approved'
    - Created group ID stored in request
    - Processed by ID matches approver
  - [x] Test request rejection flow
    - Admin loads request
    - Admin rejects request
    - Request status updated to 'rejected'
    - No group created
    - Processed by ID matches rejector
  - [x] Test bulk operations
    - Select multiple requests
    - Bulk approve → all succeed
    - Bulk approve → some fail → partial success handling
    - Bulk reject → all succeed
  - [x] Test error scenarios
    - Request submission fails → request not saved
    - Approval fails → request remains pending
    - Permission denied → operation blocked

- [ ] **T029: Multi-Parent Group Tests**
  - [ ] Create test file: `src/services/__tests__/GroupCreation.test.ts`
  - [ ] Test group creation with multiple parents
    - Create group with 0 parents → succeeds
    - Create group with 1 parent → succeeds
    - Create group with 3 parents → succeeds, all relationships set
    - Create group with invalid parent ID → error handling
  - [ ] Test partial parent assignment failures
    - 3 parents specified, 1 fails → 2 succeed, warning shown
    - All parents fail → group still created, error shown
  - [ ] Test parent group loading in template editor
    - Load template with multiple parents → all displayed
    - Load legacy template with single parent → converted to array
  - [ ] Test runtime parent override
    - Template has parents A, B
    - Runtime override to parent C → C set, A and B not set

- [ ] **T030: Form Validation Tests**
  - [ ] Create test file: `src/utils/__tests__/FormValidator.test.ts`
  - [ ] Test required field validation
    - Required field empty → error
    - Required field filled → valid
    - Optional field empty → valid
    - Optional field filled → valid
  - [ ] Test template-controlled requirements
    - Template marks campus as required → enforced
    - Template doesn't mark campus as required → optional
    - Multiple required fields → all validated
  - [ ] Test communities optional validation
    - Communities not required → empty array valid
    - Communities required → empty array invalid, 1+ valid
  - [ ] Test name template validation
    - Valid variable syntax → valid
    - Invalid variable syntax → error message
    - Variable with >1 member in role → error message
  - [ ] Test section auto-expand on error
    - Error in collapsed section → section expands
    - Scroll to first error field
    - Focus on error field

- [ ] **T031: End-to-End Workflow Tests**
  - [ ] Create test file: `src/__tests__/e2e/ApprovalWorkflow.test.ts`
  - [ ] Test complete approval workflow
    1. Admin enables approval mode in settings
    2. Admin creates template with required runtime fields
    3. User selects template
    4. User fills runtime fields
    5. User submits request
    6. Admin views request list
    7. Admin filters by group type
    8. Admin opens request detail
    9. Admin edits a runtime field
    10. Admin approves request
    11. Group created in ChurchTools
    12. Request marked as approved
  - [ ] Test complete direct creation workflow (approval mode OFF)
    1. User selects template
    2. User fills runtime fields
    3. User reviews in Step 2
    4. User creates group directly
    5. Group created immediately
    6. No request stored
  - [ ] Test permission scenarios
    - User without template access → cannot see template
    - User without request write permission → cannot submit request
    - User without delete permission on request category → cannot approve/reject requests
    - User with delete permission → can approve/reject requests for that group type
  - [ ] Test navigation scenarios
    - Navigate back with unsaved changes → confirmation shown
    - Navigate back without changes → immediate navigation
    - Reload page mid-workflow → state lost (expected)

---

### Documentation & Polish

- [ ] **T032: Update README**
  - [ ] Open `README.md`
  - [ ] Add section: "Approval Workflow"
    - Explain toggle in settings
    - Describe request submission flow
    - Describe admin approval process
    - Include screenshots (optional)
  - [ ] Add section: "Template Management"
    - Explain per-group-type storage
    - Describe permission-based access
    - Explain required runtime fields feature
  - [ ] Add section: "Variable Naming System"
    - Document variable syntax
    - Provide examples
    - Explain constraints (max 1 member for variable roles)
  - [ ] Add section: "Multi-Parent Groups"
    - Document multiple parent support
    - Provide use cases
  - [ ] Update "Project Overview" section
    - Mention approval workflow as major feature
    - Update architecture diagram if present
  - [ ] Update "Configuration" section
    - Document new settings in constants.ts
    - Explain DEFAULT_PARENT_GROUP_IDS array
  - [ ] Add "Migration Notes" section
    - Explain no automatic migration
    - Provide manual template recreation steps

- [ ] **T033: Code Documentation**
  - [ ] Add JSDoc comments to all new services
    - SettingsService
    - CategoryManager
    - RequestStore
    - NameVariableParser
  - [ ] Add JSDoc comments to all new components
    - SettingsPanel
    - RequestList
    - RequestDetail
    - CollapsibleSection
    - NamePreview
  - [ ] Add inline comments for complex logic
    - Variable resolution algorithm
    - Bulk operation error handling
    - Permission checking logic
  - [ ] Update existing JSDoc for modified services
    - TemplateStore (new storage structure)
    - GroupCreationOrchestrator (multi-parent support)
  - [ ] Add type documentation
    - GroupTemplate interface changes
    - GroupRequest interface
    - AppSettings interface

- [ ] **T034: Error Message Polish**
  - [ ] Create error message constants file: `src/config/messages.ts`
  - [ ] Define user-friendly error messages
    - Permission errors: "You don't have permission to perform this action. Contact your administrator."
    - Network errors: "Connection error. Please check your internet and try again."
    - Validation errors: Specific per field (e.g., "Group name is required")
    - Not found errors: "The requested item was not found. It may have been deleted."
  - [ ] Update all error handlers to use constants
  - [ ] Add retry logic for transient errors
    - Network timeouts
    - Temporary server errors (5xx)
    - Show "Retry" button in error toast
  - [ ] Add contextual help for common errors
    - Link to documentation
    - Suggestions for resolution

- [ ] **T035: Loading State Improvements**
  - [ ] Audit all async operations
  - [ ] Add loading spinners for:
    - Template list loading
    - Request list loading
    - Form submissions
    - Group creation
    - Person searches
    - Name resolution
  - [ ] Add skeleton screens for:
    - Template cards during load
    - Request table rows during load
  - [ ] Add progress indicators for:
    - Bulk operations (progress bar)
    - Multi-step creation process
  - [ ] Ensure loading states have proper ARIA labels
  - [ ] Test loading states with throttled network

- [ ] **T036: Accessibility Audit**
  - [ ] Run accessibility checker (axe, Lighthouse)
  - [ ] Fix identified issues:
    - Missing alt text
    - Insufficient color contrast
    - Missing ARIA labels
    - Keyboard navigation gaps
    - Focus trap issues in modals
  - [ ] Test with screen reader (VoiceOver, NVDA)
    - Verify all interactive elements announced
    - Verify form validation errors announced
    - Verify loading states announced
    - Verify status changes announced
  - [ ] Add skip links where appropriate
  - [ ] Ensure all modals trap focus
  - [ ] Test keyboard-only navigation
    - All features accessible via keyboard
    - Clear focus indicators
    - Logical tab order

- [ ] **T037: Performance Optimization**
  - [ ] Implement virtual scrolling for large lists
    - Request list with >100 items
    - Template list with >50 items
  - [ ] Add debouncing to search inputs
    - Person search: 300ms
    - Request filters: 300ms
    - Name preview updates: 300ms
  - [ ] Implement lazy loading for template categories
    - Load only current group type initially
    - Load others on demand
  - [ ] Cache frequently accessed data
    - Person data during session
    - Master data (campuses, age groups, etc.)
    - Group types
  - [ ] Minimize re-renders
    - Use memoization where appropriate
    - Optimize component update logic
  - [ ] Bundle size optimization
    - Code splitting for admin-only features
    - Lazy load request management components
    - Remove unused dependencies
  - [ ] Measure performance
    - Page load time
    - Time to interactive
    - First contentful paint
    - Largest contentful paint

---

## Task Dependencies

### Critical Path
- T001 → T002, T003, T004 (Foundation must be complete)
- T002 → T005, T006 (Category management needed for storage)
- T005 → T015, T016, T017, T018 (New template storage before UI updates)
- T006 → T010, T011, T012, T013 (Request storage before request UI)
- T007 → T008, T015 (Variable parser before name preview)
- T009 → T010 (Settings service before request flow)
- T014 → T015, T024 (Collapsible sections before using in forms)
- T019, T020, T021 → T022 (Navigation components before step indicator)
- T010 → T011 → T012 → T013 (Request flow is sequential)
- T025 → T013 (Approval logic before bulk operations)

### Parallel Tracks
- **Track 1 (Data Layer)**: T001 → T002 → T005, T006 → T026, T028
- **Track 2 (Variable System)**: T007 → T008 → T027
- **Track 3 (Settings)**: T003 → T009 → T031
- **Track 4 (Template UI)**: T014 → T015, T016, T017, T018 → T026
- **Track 5 (Request UI)**: T010 → T011 → T012 → T013 → T028
- **Track 6 (Navigation)**: T019, T020, T021 → T022
- **Track 7 (Testing)**: T026, T027, T028, T029, T030 → T031
- **Track 8 (Polish)**: T032, T033, T034, T035, T036, T037 (final phase)

### Detailed Dependencies
- T002 depends on T001 (data models defined)
- T003 depends on T001 (AppSettings interface defined)
- T005 depends on T001, T002 (template model + category manager)
- T006 depends on T001, T002 (request model + category manager)
- T007 depends on T001 (template model with fixedMembers)
- T008 depends on T007 (name parser for preview)
- T009 depends on T003 (settings service)
- T010 depends on T006, T009 (request store + settings check)
- T011 depends on T006 (request store for fetching)
- T012 depends on T006, T011 (request store + list for navigation)
- T013 depends on T006, T012 (request store + detail for bulk ops)
- T014 independent (UI component)
- T015 depends on T005, T007, T014, T016, T017, T018 (all template enhancements)
- T016 depends on T001, T004 (multi-parent model + constants)
- T017 depends on T001 (optional communities in model)
- T018 depends on T001, T015 (required fields in model + template editor)
- T019 independent (UI component)
- T020 independent (utility)
- T021 depends on T019, T020 (navigation components)
- T022 depends on T021 (state management for steps)
- T023 depends on T011 (filters in request list)
- T024 depends on T012 (edit mode in request detail)
- T025 depends on T012 (approval in request detail)
- T026 depends on T005 (testing template permissions)
- T027 depends on T007 (testing variable parser)
- T028 depends on T006, T010, T012, T013, T025 (testing full workflow)
- T029 depends on T016 (testing multi-parent)
- T030 depends on T017, T018 (testing validation)
- T031 depends on all feature tasks (end-to-end testing)
- T032, T033, T034, T035, T036, T037 depend on feature completion (polish phase)

---

## Relevant Files

*To be updated as development progresses. Initial files to modify/create:*

### Data Models & Types
- `src/models/types.ts` - Add GroupTemplate v2, GroupRequest, AppSettings interfaces

### Services (New)
- `src/services/CategoryManager.ts` - Category naming and management utilities
- `src/services/SettingsService.ts` - App settings CRUD
- `src/services/RequestStore.ts` - Request CRUD operations
- `src/utils/NameVariableParser.ts` - Variable parsing and resolution

### Services (Modified)
- `src/services/TemplateStore.ts` - Update to per-group-type storage
- `src/services/GroupCreationOrchestrator.ts` - Add multi-parent support

### Components (New)
- `src/components/SettingsPanel.ts` - Settings UI
- `src/components/RequestList.ts` - Request list and filtering
- `src/components/RequestDetail.ts` - Request detail and approval
- `src/components/CollapsibleSection.ts` - Reusable collapsible section
- `src/components/NamePreview.ts` - Name variable preview
- `src/components/StepNavigation.ts` - Back/next navigation

### Components (Modified)
- `src/components/GroupsBuilderApp.ts` - Add approval workflow routing
- `src/components/TemplateEditor.ts` - Add collapsible sections, multi-parent, variables
- `src/components/Step1Form.ts` - Add request submission mode
- `src/components/StepIndicator.ts` - Enhanced step tracking

### Utilities (New)
- `src/utils/FormStateTracker.ts` - Dirty state tracking
- `src/config/messages.ts` - Error message constants

### Utilities (Modified)
- `src/utils/kv-store.ts` - Add settings category constants
- `src/utils/FormValidator.ts` - Add template-controlled validation
- `src/config/constants.ts` - Update DEFAULT_PARENT_GROUP_IDS

### Tests (New)
- `src/services/__tests__/TemplateStore.test.ts`
- `src/services/__tests__/RequestWorkflow.test.ts`
- `src/services/__tests__/GroupCreation.test.ts`
- `src/utils/__tests__/NameVariableParser.test.ts`
- `src/utils/__tests__/FormValidator.test.ts`
- `src/__tests__/e2e/ApprovalWorkflow.test.ts`

### Documentation
- `README.md` - Add approval workflow, variable naming, multi-parent docs

---

## Implementation Notes

### Phase Sequencing
This task list follows the PRD's 8-week implementation plan:
- **Phase 1 (T001-T004)**: Foundation - 2 weeks
- **Phase 2 (T005-T008, T014-T018)**: Template Management - 2 weeks  
- **Phase 3 (T009-T013, T023-T025)**: Request System - 2 weeks
- **Phase 4 (T019-T022)**: Navigation & UX - 1 week
- **Phase 5 (T026-T031)**: Testing - 1 week
- **Phase 6 (T032-T037)**: Documentation & Polish - ongoing

### Code Review Checklist
For each task completion:
- [ ] TypeScript strict mode compliance
- [ ] All types properly defined (no `any`)
- [ ] Error handling implemented
- [ ] Loading states added
- [ ] Permission checks in place
- [ ] User-friendly error messages
- [ ] Tests written and passing
- [ ] JSDoc comments added
- [ ] Code follows project conventions
- [ ] No console.log statements (use proper logging)

### Testing Strategy
- Unit tests for utilities and services (T026-T030)
- Integration tests for workflows (T028)
- End-to-end tests for complete flows (T031)
- Manual testing for UI/UX (ongoing)
- Accessibility testing (T036)
- Performance testing (T037)

### Risk Mitigation
- **Scope creep**: Stick to PRD, defer non-goals to future versions
- **Permission complexity**: Provide clear documentation and examples
- **Performance issues**: Implement pagination/virtual scrolling early (T037)
- **Breaking changes**: Toggle allows gradual rollout, old flow still works
- **Storage quota**: Monitor KV store usage, plan archival strategy

---

## Questions for Clarification

Before starting implementation, please confirm:

1. **Storage Migration**: Confirmed no automatic migration from old template storage? yes
2. **Request Expiration**: Should pending requests auto-expire after a certain period? no
3. **Notifications**: Are email/push notifications for requesters out of scope for v1? yes
4. **Template Versioning**: Confirmed no version history tracking in v1? yes
5. **Approval Permissions**: Should there be a separate "approver" role, or use existing group creation permissions? only who has for a custom data category the delete permission is an approver for this group type
6. **Variable Extensions**: Should we support other variable types beyond person names (e.g., `{campus.name}`)? **No** - only first/last name for roles
7. **Section Customization**: Should section grouping be customizable by admins? **No** - fixed section structure
8. **Request History View**: Should users have a "My Requests" view to see their submission history? **No** - out of scope for v1

### Confirmed Decisions
✅ **No automatic migration** from old template storage  
✅ **No request expiration** - pending requests remain until manually processed  
✅ **No email/push notifications** for requesters in v1  
✅ **No template versioning** or change history in v1  
✅ **Approval permissions**: Only users with **delete permission** on the request category can approve/reject requests for that group type  
✅ **No variable extensions** beyond `{first.name.role.X}` and `{last.name.role.X}`  
✅ **Fixed section grouping** - no customization  
✅ **No "My Requests" view** in v1

---

## Success Criteria

This implementation is complete when:

✅ All 37 tasks are completed and tested  
✅ Settings toggle enables/disables approval workflow  
✅ Templates stored in per-group-type categories  
✅ Requests stored and manageable by admins  
✅ Variable naming system resolves `{first.name.role.X}` and `{last.name.role.X}`  
✅ Multiple parent groups can be assigned  
✅ Communities field is optional and configurable  
✅ Collapsible sections improve form usability  
✅ Navigation preserves state with unsaved changes warning  
✅ Permission checks enforce ChurchTools category permissions  
✅ Bulk approve/reject operations work correctly  
✅ All error messages are clear and actionable  
✅ Loading states provide feedback  
✅ Accessibility audit passes  
✅ Performance metrics meet targets  
✅ Documentation is complete  
✅ E2E tests validate complete workflows
