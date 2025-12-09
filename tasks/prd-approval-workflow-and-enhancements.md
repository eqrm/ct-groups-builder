# PRD: Approval Workflow & Template Management Enhancements

**Feature Name:** Group Request Approval System with Enhanced Template Management  
**Version:** 1.0  
**Date:** December 8, 2025  
**Status:** Draft

---

## 1. Introduction/Overview

This PRD describes a major enhancement to the ChurchTools Groups Builder extension that transforms it from a direct group creation tool into a flexible request/approval system with enhanced template management capabilities.

### Current State
- Users with permissions can directly create groups using templates
- Templates are stored globally in a single KV store location
- All fields (including communities) are required
- Limited naming flexibility
- No approval workflow

### Proposed State
- **Toggle-controlled approval workflow:** Admins can enable/reject request system per instance
- **Permission-based template storage:** Templates organized by group type in dedicated Custom Module data categories
- **Flexible field requirements:** Templates control which fields are required vs. optional
- **Dynamic naming system:** Variable-based name parsing (e.g., `{first.name.role.leader}`)
- **Enhanced UX:** Collapsible sections, forward/backward navigation with state preservation
- **Multiple parent groups:** Support for complex group hierarchies

---

## 2. Goals

### Primary Objectives
1. Enable controlled group creation where requests can be reviewed before groups are created
2. Organize templates by group type using ChurchTools' permission system for fine-grained access control
3. Improve template flexibility with variable-based naming and configurable field requirements
4. Enhance user experience with better navigation and information architecture

### Business Value
- **Access Control:** ChurchTools administrators can control who can create groups vs. who can only request them using native CT permissions
- **Quality Assurance:** Admins can review and correct requests before group creation
- **Flexibility:** Same extension serves both direct-creation and request/approval workflows
- **Scalability:** Per-group-type storage enables better organization as churches grow

---

## 3. User Stories

### US-1: Admin Toggles Approval Workflow
**As a** ChurchTools administrator  
**I want to** enable or disable the approval workflow globally  
**So that** I can control whether users create groups directly or submit requests for review

**Acceptance Criteria:**
- Setting stored in `__settings__` Custom Module category
- Setting accessible via a toggle in the extension settings UI
- When disabled, extension works exactly like current system (direct creation)
- When enabled, users without approval permissions see request submission flow
- Setting persists across sessions

---

### US-2: Store Templates by Group Type
**As a** ChurchTools administrator  
**I want** templates organized by group type in separate Custom Module categories  
**So that** I can use ChurchTools' permission system to control who can create/edit templates for specific group types

**Acceptance Criteria:**
- For each group type (e.g., ID=1, name="Team"), create category: `1-Team`
- Category name format: `{groupTypeId}-{groupTypeName}`
- If group type name changes, extension still finds category by ID prefix
- Multiple templates can exist per group type
- Templates have custom names defined by users
- Old global template storage is NOT migrated (clean slate)

---

### US-3: Store Requests by Group Type
**As a** user without group creation permissions  
**I want to** submit a group creation request based on a template  
**So that** an admin can review and approve it

**Acceptance Criteria:**
- For each group type, create request category: `{groupTypeId}-{groupTypeName}-Requests`
- Example: `1-Team-Requests` for Team group type
- Each request stored as separate item in the category
- Request includes: timestamp, requester person ID, template ID, custom field values
- Requests have status: `pending`, `approved`, `rejected`
- Users can only view/create requests if they have CT permissions for that category

---

### US-4: User Creates Request from Template
**As a** user with template access but not group creation permissions  
**I want to** select a template and customize runtime fields  
**So that** I can submit a group creation request

**Acceptance Criteria:**
- User sees only templates they have read permissions for (based on CT category permissions)
- Template selection shows: template name, description, group type
- After selecting template, form shows only runtime fields (fields not pre-filled by template)
- Form validates required fields before submission
- On submit, request saved to `{groupTypeId}-{groupTypeName}-Requests` category
- Success message confirms submission
- User cannot edit request after submission

---

### US-5: Admin Reviews Pending Requests
**As a** ChurchTools administrator with approval permissions  
**I want to** view all pending group creation requests  
**So that** I can approve or reject them

**Acceptance Criteria:**
- Dedicated "Requests" view visible only to users with approval permissions
- Shows all pending requests across all group types
- Display columns: Requester Name, Date, Group Type, Template Name, Status
- Filtering options: Group Type, Status, Date Range, Requester
- Bulk selection checkboxes for multi-approval/rejection
- Click request to view full details
- Requests auto-refresh or manual refresh button available

---

### US-6: Admin Approves Request
**As a** ChurchTools administrator  
**I want to** review request details and approve it  
**So that** the group is created in ChurchTools

**Acceptance Criteria:**
- Clicking request opens detail view with all submitted data
- Detail view shows: requester, template used, all field values (runtime + template)
- Admin can edit any field before approval
- "Approve" button creates group via ChurchTools API
- On approval:
  - Request status → `approved`
  - Group created with all configured settings
  - Request record kept for audit trail
- Success message shows created group name and link
- Admin can navigate to created group in ChurchTools

---

### US-7: Admin Rejects Request
**As a** ChurchTools administrator  
**I want to** reject a group creation request  
**So that** inappropriate or duplicate requests are not created

**Acceptance Criteria:**
- "Reject/Delete" button available in request detail view
- Clicking reject shows confirmation dialog
- On confirm:
  - Request status → `rejected`
  - Request kept in storage for audit trail (not deleted)
- Bulk reject available for multiple selected requests
- No notification sent to requester (status visible if they can view requests category)

---

### US-8: Bulk Approve/Reject Requests
**As a** ChurchTools administrator  
**I want to** approve or reject multiple requests at once  
**So that** I can efficiently process many requests

**Acceptance Criteria:**
- Checkbox selection in request list view
- "Approve Selected" and "Reject Selected" buttons appear when items selected
- Confirmation dialog shows count of requests to process
- Operations run sequentially with progress indicator
- Success summary shows: X approved, Y failed (with reasons)
- Failed requests remain in pending state

---

### US-9: Dynamic Group Naming with Variables
**As a** template creator  
**I want to** use variables in group names that get replaced with actual member data  
**So that** group names automatically include leader names or other dynamic information

**Acceptance Criteria:**
- Naming scheme supports variables: `{first.name.role.<roleId>}`, `{last.name.role.<roleId>}`
- Example: `Connect Group {first.name.role.9}` → "Connect Group Laura"
- Variables resolve from `fixedMembers` in template by matching `groupTypeRoleId`
- If role has multiple members, use first one in array
- If role not found in fixedMembers, variable resolves to empty string
- When variable is used for a role, that role limited to max 1 person in template editor
- Prefix and suffix work alongside variables: prefix + variable resolution + suffix
- Template editor previews resolved name (if possible) during editing

---

### US-10: Make Communities Optional
**As a** user creating a group  
**I want** communities field to be optional  
**So that** I can create groups without assigning communities if not needed

**Acceptance Criteria:**
- Communities field (`communityIds`) no longer requires minimum selection
- Empty array `[]` is valid value
- Form validation accepts 0 communities
- Templates can specify if communities required via `runtimeFields` config
- If template marks communities as required, form enforces minimum 1 selection

---

### US-11: Multiple Parent Groups
**As a** template creator  
**I want to** assign multiple parent groups to a new group  
**So that** groups can exist in multiple organizational hierarchies

**Acceptance Criteria:**
- Template has `parentGroupIds` (plural) field instead of `parentGroupId`
- Type: `number[]` supporting 0 or more parent groups
- UI allows selecting multiple parent groups from dropdown/search
- On group creation, API calls made to set all parent relationships
- Template editor shows all selected parent groups
- Runtime field option allows overriding parent groups at creation time

---

### US-12: Template-Controlled Required Fields
**As a** template creator  
**I want to** specify which fields are required vs. optional in my template  
**So that** different templates can have different validation rules

**Acceptance Criteria:**
- Template has `requiredRuntimeFields?: RuntimeField[]` property
- Fields in this array are validated as required during form submission
- Fields not in array are optional (can be empty/null)
- Communities field defaults to optional unless in `requiredRuntimeFields`
- Form validation shows clear error for missing required fields
- Template editor UI allows toggling required status per runtime field

---

### US-13: Collapsible Sections in Forms
**As a** user creating groups or editing templates  
**I want** form fields organized in collapsible sections  
**So that** I can focus on one area at a time without scrolling through long forms

**Acceptance Criteria:**
- Template editor groups fields into logical sections:
  - Basic Information (name, description, group type)
  - Naming Scheme (prefix, variables, suffix)
  - Group Structure (parent groups, child groups)
  - Master Data (campus, age groups, communities)
  - Fixed Members & Roles
  - Custom Fields
  - Settings & Permissions
- Each section has expand/collapse toggle (▼/▶ icon)
- When creating new template: all sections collapsed except "Basic Information"
- When editing template: all sections collapsed by default
- Section state NOT persisted per user (resets on page reload)
- Group creation form uses similar section organization
- Clicking section header toggles collapse state

---

### US-14: Forward/Backward Navigation
**As a** user in multi-step workflow  
**I want to** navigate forward and backward between steps  
**So that** I can review and change my input without losing data

**Acceptance Criteria:**
- "Back" and "Next" buttons visible on applicable steps
- Going back preserves all form field values
- Going back preserves validation state (shows errors if re-validating)
- If user edits form and clicks "Back", show warning: "You have unsaved changes. Continue?"
- Warning has "Stay" and "Leave" buttons
- "Leave" proceeds to previous step without saving
- Form data preserved in memory during navigation (not persisted)
- Step indicator shows current position in workflow

---

### US-15: Permission-Based Template Visibility
**As a** user  
**I want to** see only templates I have permission to access  
**So that** I'm not confused by templates I cannot use

**Acceptance Criteria:**
- Template list filtered by CT category read permissions
- If user lacks read permission for `{groupTypeId}-{groupTypeName}` category, templates from that group type are hidden
- Edit button shown only if user has write permission for template's category
- Delete button shown only if user has delete permission for template's category
- Empty state message if user has no accessible templates: "No templates available. Contact your administrator."
- Graceful error handling if permission check fails

---

### US-16: Admin Settings Interface
**As a** ChurchTools administrator  
**I want** a settings panel to configure the approval workflow  
**So that** I can enable/disable request mode globally

**Acceptance Criteria:**
- Settings button/link in main app interface
- Settings panel shows:
  - Toggle: "Enable Approval Workflow" (on/off)
  - Description: "When enabled, users submit requests for admin approval instead of creating groups directly"
- Settings saved to `__settings__` Custom Module category as JSON
- Settings load on app initialization
- Changes take effect immediately after save
- Settings accessible only to users with admin/write permissions

---

## 4. Functional Requirements

### FR-1: Custom Module Category Structure
- **Template Categories:** `{groupTypeId}-{groupTypeName}` (e.g., `1-Team`, `2-LifeGroup`)
- **Request Categories:** `{groupTypeId}-{groupTypeName}-Requests` (e.g., `1-Team-Requests`)
- **Settings Category:** `__settings__`
- Extension auto-creates categories if missing (with proper error handling)
- Category lookup by ID prefix resilient to name changes

### FR-2: Template Data Model
```typescript
interface GroupTemplate {
    id: string;  // UUID
    valueId: number;  // CT KV store ID
    groupTypeId: number;
    name: string;  // Custom template name
    description?: string;

    // Naming scheme with variable support
    namingScheme: {
        prefix?: string;
        suffix?: string;
        // Example: "Connect Group {first.name.role.9}"
        nameTemplate?: string;  // NEW
    };

    // Multiple parent groups
    parentGroupIds: number[];  // CHANGED from parentGroupId

    childGroupIds: number[];
    visibility: 'public' | 'intern' | 'restricted' | 'hidden';
    campusId: number;
    ageGroupIds: number[];
    communityIds: number[];  // Can be empty []

    targetGroupId?: number | null;
    weekday?: number | null;
    meetingTime?: string | null;
    meetingRhythmId?: number | null;

    fixedMembers: Array<{
        personId: number;
        groupTypeRoleId: number;
    }>;

    settings: { /* ... */ };
    signupConditions: { /* ... */ };
    groupFields?: Record<string, GroupFieldValue>;

    // Runtime configuration
    runtimeFields?: RuntimeField[];
    requiredRuntimeFields?: RuntimeField[];  // NEW

    createdAt: string;
    updatedAt: string;
    createdBy?: number;  // Person ID
}
```

### FR-3: Request Data Model
```typescript
interface GroupRequest {
    id: string;  // UUID
    valueId: number;  // CT KV store ID
    groupTypeId: number;
    templateId: string;  // Reference to template
    status: 'pending' | 'approved' | 'rejected';
    
    // Requester info
    requesterId: number;  // Person ID
    requesterName: string;
    requestedAt: string;  // ISO timestamp

    // Submitted data (runtime fields)
    runtimeData: {
        groupName?: string;
        campusId?: number;
        communityIds?: number[];
        leaderId?: number;
        hubLeaderId?: number;
        targetGroupId?: number;
        weekday?: number;
        meetingTime?: string;
        meetingRhythmId?: number;
        groupStatusId?: number;
        groupFields?: Record<string, GroupFieldValue>;
    };

    // Audit trail
    processedAt?: string;  // ISO timestamp
    processedBy?: number;  // Person ID who approved/rejected
    createdGroupId?: number;  // Set on approval
}
```

### FR-4: Settings Data Model
```typescript
interface AppSettings {
    approvalWorkflowEnabled: boolean;
    version: string;  // Settings schema version
}
```

### FR-5: Variable Name Resolution
- Supported variables: `{first.name.role.<roleId>}`, `{last.name.role.<roleId>}`
- Resolution process:
  1. Parse `nameTemplate` for variables using regex: `/\{(first|last)\.name\.role\.(\d+)\}/g`
  2. For each match, extract role ID
  3. Find matching `fixedMember` with `groupTypeRoleId === roleId`
  4. Fetch person details from ChurchTools API (if not cached)
  5. Replace variable with `person.firstName` or `person.lastName`
  6. Return fully resolved name
- Caching: Person data cached during session to minimize API calls

### FR-6: Permission Checks
- **Template Read:** User must have read permission for `{groupTypeId}-{groupTypeName}` category
- **Template Write:** User must have write permission for template's category
- **Template Delete:** User must have delete permission for template's category
- **Request Create:** User must have write permission for `{groupTypeId}-{groupTypeName}-Requests` category
- **Request Approve:** User must have write permission for requests category + group creation permissions in ChurchTools
- **Settings Access:** User must have write permission for `__settings__` category

### FR-7: Navigation & State Management
- **Step Navigation:**
  - Step 0: Template Selection
  - Step 1: Form Input (runtime fields)
  - Step 2: Confirmation & Review
  - Admin flow includes: Request List → Request Detail → Edit → Approval
- **State Preservation:** Form data stored in component state during navigation
- **Unsaved Changes Warning:** Triggered when:
  - User clicks "Back" after editing any form field
  - User attempts to navigate away from form
  - Implemented via form dirty state tracking

### FR-8: Collapsible Section Logic
- Sections implemented as `<details>` elements or custom components
- Default state for new templates: first section open, rest collapsed
- Default state for edit: all collapsed
- Toggle via click on section header
- Smooth animation (CSS transition)

### FR-9: Draft Handling & Restore Prompt Removal
- Remove automatic draft restore modals and prompts such as: "Ein Entwurf wurde gefunden (Last saved 3 minutes ago). Möchten Sie diesen wiederherstellen?"
- Drafts may still be auto-saved for convenience, but the UI must not interrupt users with a modal on load.
- Provide a non-intrusive path to restore drafts: a "Restore Draft" option in the form actions or settings (disabled by default) or a lightweight, dismissible toast without blocking the UI.
- Optional admin toggle: Allow enabling the restore prompt per instance, default OFF. If enabled, the prompt appears only when users have edit rights to the relevant savings category.
- Tests: Integration test that verifies no automatic modal appears on load when a draft exists, and that manual restore is possible via a non-intrusive action.

---

## 5. Non-Goals

The following are explicitly **NOT** included in this version:

- ❌ Migration of existing templates from old storage format
- ❌ Backwards compatibility with old template structure
- ❌ Notification system for requesters when requests are approved/rejected
- ❌ Comments/feedback on rejected requests
- ❌ Request editing by requesters after submission
- ❌ Draft request functionality (save without submitting)
- ❌ Per-group-type approval workflow toggle
- ❌ Persisting user's collapsed section preferences
- ❌ Template versioning or change history
- ❌ Audit log UI (data stored, but no dedicated view)
- ❌ Request assignment to specific approvers

---

## 6. Design Considerations

### 6.1 UI/UX Requirements

#### Main App Flow (Approval Mode OFF)
```
┌─────────────────────┐
│ Template Selection  │
│ - List templates    │
│ - Create new        │
│ - Edit existing     │
└──────────┬──────────┘
           │
           v
┌─────────────────────┐
│ Group Creation Form │
│ (Collapsible)       │
│ - Runtime fields    │
│ - Preview           │
└──────────┬──────────┘
           │
           v
┌─────────────────────┐
│ Confirmation        │
│ - Review & Create   │
└─────────────────────┘
```

#### Main App Flow (Approval Mode ON)
```
User View:
┌─────────────────────┐
│ Template Selection  │
│ (Read-only)         │
└──────────┬──────────┘
           │
           v
┌─────────────────────┐
│ Request Form        │
│ - Runtime fields    │
│ - Submit request    │
└──────────┬──────────┘
           │
           v
┌─────────────────────┐
│ Confirmation        │
│ - Request submitted │
└─────────────────────┘

Admin View:
┌─────────────────────┐
│ Request List        │
│ - Filter/Search     │
│ - Bulk actions      │
└──────────┬──────────┘
           │
           v
┌─────────────────────┐
│ Request Detail      │
│ - View data         │
│ - Edit fields       │
│ - Approve/Reject    │
└─────────────────────┘
```

#### Collapsible Sections Layout
```
┌─────────────────────────────────┐
│ ▼ Basic Information             │  ← Open by default (new template)
│   Name: [____________]          │
│   Description: [________]       │
│   Group Type: [Dropdown ▼]     │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│ ▶ Naming Scheme                 │  ← Collapsed
└─────────────────────────────────┘

┌─────────────────────────────────┐
│ ▶ Group Structure               │  ← Collapsed
└─────────────────────────────────┘

┌─────────────────────────────────┐
│ ▶ Master Data                   │  ← Collapsed
└─────────────────────────────────┘

...etc
```

### 6.2 Information Architecture

**Template Editor Sections:**
1. **Basic Information**
   - Template Name
   - Description
   - Group Type (locked after creation)

2. **Naming Scheme**
   - Prefix
   - Name Template (with variable builder)
   - Suffix
   - Preview (shows resolved name if possible)

3. **Group Structure**
   - Parent Groups (multi-select)
   - Child Groups (multi-select)

4. **Master Data**
   - Campus
   - Age Groups
   - Communities (optional)

5. **Fixed Members & Roles**
   - Add/Remove members
   - Role assignment
   - Variable constraints (max 1 if used in naming)

6. **Meeting Details**
   - Target Group
   - Weekday
   - Meeting Time
   - Meeting Rhythm

7. **Custom Fields**
   - Group-specific dbfields
   - Field values or runtime flags

8. **Settings & Permissions**
   - Visibility
   - Registration settings
   - Signup conditions

9. **Runtime Configuration**
   - Which fields to collect at creation time
   - Which runtime fields are required

### 6.3 Error Handling

| Error Scenario | User Message | System Behavior |
|---------------|--------------|-----------------|
| Category not found | "Template storage not initialized. Contact administrator." | Attempt auto-creation, fallback to error state |
| Permission denied | "You don't have permission to perform this action." | Hide UI elements, show message |
| Variable resolution fails | "Could not resolve name variable. Using template as-is." | Use unresolved template, log warning |
| Duplicate template name | "A template with this name already exists in this group type." | Block save, show validation error |
| Request submission fails | "Failed to submit request. Please try again." | Keep form data, allow retry |
| Approval fails | "Failed to create group: [API error]" | Keep request in pending state |
| Network error | "Connection error. Please check your internet and try again." | Retry option, maintain state |

### 6.4 Loading States

- **Template List:** Skeleton cards while loading
- **Request List:** Skeleton table rows while loading
- **Form Submission:** Disable form, show spinner on submit button
- **Bulk Operations:** Progress bar showing "Processing X of Y..."
- **Name Variable Resolution:** Inline spinner next to name preview

### 6.5 Accessibility

- Collapsible sections use proper ARIA attributes (`aria-expanded`, `aria-controls`)
- Focus management: clicking section header toggles and maintains focus
- Keyboard navigation: Enter/Space to toggle sections
- Form validation errors announced to screen readers
- Loading states announced to screen readers
- Color not sole indicator of status (use icons + text)

---

## 7. Technical Considerations

### 7.1 Performance

- **Template Loading:** Load templates for current group type only (lazy load others)
- **Request List Pagination:** If >100 requests, implement pagination or virtual scrolling
- **Person Lookup Caching:** Cache person data during session to minimize API calls
- **Debounced Search:** 300ms debounce on request filtering
- **Optimistic Updates:** Update UI immediately on approval/rejection, rollback on error

### 7.2 Security

- **Permission Enforcement:** All CRUD operations check ChurchTools category permissions
- **XSS Prevention:** Sanitize all user input before rendering (template names, descriptions)
- **CSRF Protection:** Use ChurchTools client's built-in CSRF handling
- **Input Validation:** Validate on client and rely on ChurchTools API server-side validation
- **Audit Trail:** Store requester/processor person IDs for all operations

### 7.3 Data Migration Strategy

**No automatic migration.** Fresh start approach:
1. Old templates remain in old storage (not deleted)
2. Users create new templates in new category structure
3. Old templates can be manually recreated if needed
4. Admin can delete old KV store entries via ChurchTools UI

### 7.4 API Integration

**ChurchTools API Calls Required:**
- `GET /api/grouptypes` - Fetch group types for category naming
- `GET /api/persons/{id}` - Resolve person details for name variables
- `POST /api/groups` - Create group on approval
- `GET /api/groups/{id}` - Verify group creation
- `POST /api/groups/{id}/members` - Add fixed members
- `PUT /api/groups/{id}` - Update group fields

**Custom Module API Calls:**
- `GET /api/modules/{key}/data` - List all categories
- `GET /api/modules/{key}/data/{category}` - Get templates/requests/settings
- `POST /api/modules/{key}/data/{category}` - Create template/request
- `PUT /api/modules/{key}/data/{category}/{id}` - Update template/request
- `DELETE /api/modules/{key}/data/{category}/{id}` - Delete template

### 7.5 Scalability Considerations

- **Large Template Sets:** Implement search/filter in template selection
- **High Request Volume:** Consider date-based archiving of old requests
- **Many Group Types:** UI should handle 50+ group types gracefully
- **Concurrent Approvals:** Optimistic locking via version numbers to prevent conflicts

### 7.6 Browser Compatibility

- Target: Modern browsers (Chrome, Firefox, Safari, Edge - last 2 versions)
- ES6+ features OK (transpiled by Vite)
- CSS Grid and Flexbox for layouts
- No IE11 support required

---

## 8. Success Metrics

### Quantitative Metrics

1. **Adoption Rate**
   - % of churches that enable approval workflow within 30 days
   - Target: >50% for churches with >5 group types

2. **Request Processing Time**
   - Average time from request submission to approval/rejection
   - Target: <24 hours

3. **Template Utilization**
   - Avg number of templates created per group type
   - Target: >2 templates per active group type

4. **Error Rate**
   - % of group creations that fail on approval
   - Target: <5%

5. **User Engagement**
   - % of requests approved vs. rejected
   - Target: >80% approval rate (indicates quality requests)

### Qualitative Metrics

1. **User Satisfaction**
   - Survey: "How satisfied are you with the new request workflow?" (1-5)
   - Target: >4.0 average

2. **Admin Feedback**
   - "Does the approval workflow improve your control over group creation?"
   - Target: >80% yes

3. **Usability**
   - "Are the collapsible sections helpful for navigating the form?"
   - Target: >75% yes

### Technical Metrics

1. **Performance**
   - Template list load time: <2 seconds
   - Request list load time: <3 seconds (with 100 requests)
   - Group creation time: <5 seconds

2. **Reliability**
   - Uptime: 99.9% (depends on ChurchTools availability)
   - Failed request submissions: <1%

---

## 9. Open Questions

### Resolved
✅ Should approval be per-request or bulk-only? → **Both individual and bulk**  
✅ How to handle name changes of group types? → **Lookup by ID prefix**  
✅ Should communities be optional? → **Yes, templates control if required**  
✅ Multiple parent groups supported? → **Yes**

### Still Open

1. **Variable System Extension**
   - Q: Should we support other variable types beyond person names (e.g., `{campus.name}`, `{date.year}`)?
   - Impact: Scope of variable parser

2. **Request Expiration**
   - Q: Should pending requests auto-expire after X days?
   - Impact: Data cleanup strategy

3. **Template Permissions Inheritance**
   - Q: If user can read template category but not create groups, should we allow request submission?
   - Impact: Permission matrix complexity

4. **Section Grouping Customization**
   - Q: Should admins be able to customize which fields go in which sections?
   - Impact: Configuration complexity

5. **Approval Workflow Override**
   - Q: Should certain users (e.g., super admins) bypass approval even when enabled?
   - Impact: Permission logic

6. **Request History View**
   - Q: Should there be a dedicated "My Requests" view for users to see their submission history?
   - Impact: UI scope

7. **Template Import/Export**
   - Q: Should templates be exportable/importable between instances or group types?
   - Impact: Data portability

---

## 10. Implementation Phases

### Phase 1: Foundation (Week 1-2)
- Implement new data models (Template v2, Request, Settings)
- Create Custom Module category management utilities
- Build settings interface for approval toggle
- Update constants for multi-parent support

**Deliverable:** Settings can be saved, categories auto-create, data models defined

### Phase 2: Template Management (Week 3-4)
- Migrate TemplateStore to use per-group-type categories
- Build collapsible section UI component
- Implement variable naming system
- Add multi-parent group selector
- Update template editor with new sections

**Deliverable:** Templates can be created/edited/deleted in new structure with all new features

### Phase 3: Request System (Week 5-6)
- Build request creation flow
- Implement request list view with filters
- Build request detail view
- Add approval/rejection logic
- Implement bulk operations

**Deliverable:** Full request submission and approval workflow functional

### Phase 4: Navigation & UX (Week 7)
- Implement forward/backward navigation
- Add unsaved changes warning
- Build step indicator component
- Enhance loading states
- Polish collapsible sections

**Deliverable:** Smooth navigation experience with state preservation

### Phase 5: Polish & Testing (Week 8)
- Comprehensive testing of all flows
- Permission checks across all operations
- Error handling improvements
- Performance optimization
- Documentation updates

**Deliverable:** Production-ready feature

---

## 11. Dependencies

- **ChurchTools API:** Requires stable API for groups, persons, grouptypes
- **Custom Module API:** Requires permissions system to work correctly
- **Browser Support:** Modern browser with ES6+ support
- **User Permissions:** Requires admin setup of category permissions in ChurchTools

---

## 12. Risks & Mitigations

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| Category permissions too complex for admins | High | Medium | Provide clear documentation, default permission templates |
| Variable resolution slow with many members | Medium | Low | Implement caching, limit variable usage |
| Request volume overwhelming admins | High | Medium | Add filtering, bulk actions, email notifications (future) |
| Breaking changes to existing workflows | Critical | Low | Toggle allows gradual rollout, old flow still works |
| ChurchTools API changes | High | Low | Use stable API endpoints, version checks |
| Storage quota limits on KV store | Medium | Low | Monitor usage, implement archival strategy |

---

## 13. Acceptance Criteria Summary

The feature is considered complete when:

- ✅ Settings can be toggled between direct creation and approval workflow
- ✅ Templates stored in `{groupTypeId}-{groupTypeName}` categories
- ✅ Requests stored in `{groupTypeId}-{groupTypeName}-Requests` categories
- ✅ Variable naming system works for `{first.name.role.X}` and `{last.name.role.X}`
- ✅ Multiple parent groups can be assigned
- ✅ Communities field is optional (controllable per template)
- ✅ Collapsible sections implemented in template editor and group creation form
- ✅ Forward/backward navigation with unsaved changes warning
- ✅ Permission checks enforce read/write/delete based on ChurchTools category permissions
- ✅ Admin can view, filter, approve, and reject requests
- ✅ Bulk approve/reject operations work
- ✅ All sections in template editor and group form are logically organized
- ✅ Template-controlled required fields validation works
- ✅ Error messages are clear and actionable
- ✅ Loading states provide feedback during operations
- ✅ No migration code for old templates

---

## Appendix A: Data Examples

### Example Template (Team)
```json
{
  "id": "uuid-123",
  "valueId": 42,
  "groupTypeId": 1,
  "name": "Standard Team Template",
  "description": "Default template for teams",
  "namingScheme": {
    "prefix": "Team-",
    "suffix": "-2025",
    "nameTemplate": "{prefix}Connect Group {first.name.role.9}{suffix}"
  },
  "parentGroupIds": [32, 45],
  "childGroupIds": [674, 677],
  "visibility": "public",
  "campusId": 1,
  "ageGroupIds": [1, 2, 3],
  "communityIds": [],
  "fixedMembers": [
    { "personId": 100, "groupTypeRoleId": 9 },
    { "personId": 169, "groupTypeRoleId": 47 }
  ],
  "runtimeFields": ["leaderId", "hubLeaderId", "campusId"],
  "requiredRuntimeFields": ["leaderId"],
  "settings": {
    "allowChildRegistration": true,
    "allowOtherRegistration": true,
    "allowSameEmailRegistration": true,
    "allowSpouseRegistration": true
  },
  "signupConditions": {
    "canSignUpAsNewPerson": true
  },
  "createdAt": "2025-12-08T10:00:00Z",
  "updatedAt": "2025-12-08T10:00:00Z",
  "createdBy": 42
}
```

### Example Request
```json
{
  "id": "uuid-456",
  "valueId": 78,
  "groupTypeId": 1,
  "templateId": "uuid-123",
  "status": "pending",
  "requesterId": 55,
  "requesterName": "John Doe",
  "requestedAt": "2025-12-08T14:30:00Z",
  "runtimeData": {
    "groupName": "Connect Group Laura",
    "leaderId": 100,
    "hubLeaderId": 200,
    "campusId": 2
  }
}
```

### Example Settings
```json
{
  "approvalWorkflowEnabled": true,
  "version": "1.0"
}
```

---

## Appendix B: Variable Naming Examples

| Template | Leader (ID 100) | Result |
|----------|----------------|--------|
| `Connect Group {first.name.role.9}` | Laura Smith | `Connect Group Laura` |
| `{last.name.role.9}'s Team` | Laura Smith | `Smith's Team` |
| `Team-{first.name.role.9}-2025` | John Doe | `Team-John-2025` |
| `YG {first.name.role.9} & {first.name.role.73}` | Laura (9), Mike (73) | `YG Laura & Mike` |
| `{prefix}{first.name.role.9}{suffix}` | (prefix="CG-", suffix="-25") Laura | `CG-Laura-25` |

---

## Appendix C: Permission Matrix

| Action | Required Permission | Notes |
|--------|-------------------|-------|
| View template list | Read on `{groupTypeId}-{groupTypeName}` | Only shows templates user can read |
| Create template | Write on `{groupTypeId}-{groupTypeName}` | Must select group type first |
| Edit template | Write on template's category | Edit button hidden otherwise |
| Delete template | Delete on template's category | Delete button hidden otherwise |
| Submit request | Write on `{groupTypeId}-{groupTypeName}-Requests` | Create groups permission NOT required |
| View request list | Read on any `*-Requests` category | Shows requests from accessible categories |
| Approve request | Write on requests category + Group creation permission | Creates actual group |
| Reject request | Write on requests category | Just updates status |
| View settings | Read on `__settings__` | Anyone can view |
| Edit settings | Write on `__settings__` | Admin only |



## UI Analysis & Missing Features

This section summarizes the front-end UX issues that were reported, missing features, and the recommended improvements with clear acceptance criteria.

### UI Audit Summary
- Visual Offset: The app must render below ChurchTools' blue top bar (56px). Implement spacing or CSS variable to ensure nobody sees UI elements under the CT header.
- Missing Gear Icon: Provide a Settings gear when users have admin permission. Place it top-right within the extension container so it’s obvious and accessible.
- Clean, Modern UI: Use simple typography, adequate whitespace, subtle shadows, and consistent iconography. Prefer button styles from CT’s design tokens. Avoid dense forms; use collapsible sections and grouped fields.
- High-Performance Interaction: Ensure click handlers are non-blocking and preview rendering is async; show immediate feedback with spinners for long operations.
- Keyboard UX: Ensure modal dialogs obey keyboard conventions - ESC closes modal; ENTER submits forms only when focus is on primary action; TAB navigation follows logical order; use focus trap in modals.
- Accessible Focus & ARIA: Focus should move to dialog content when opened and restore to trigger element on close. Implement `aria-expanded`, `aria-controls`, and `aria-live` regions for dynamic updates.
- Visual Feedback: On long operations (bulk approve, create group), show progress bars or spinner overlays and disable appropriate UI elements.
- Error Display: Errors must be user-friendly and actionable (e.g., "No options available for this field; configure in ChurchTools").
- Drafts UX: Remove intrusive draft restore prompt. Instead provide toast or 'Restore Draft' action that does not interrupt workflow.
- Modal Behavior: ESC closes modals; clicking outside should close only if there are no unsaved changes; otherwise warn users.

### Missing Features / UX Gaps
- No Settings Gear for admins: Add a gear icon and modal for admin configs.
- No per-category approval toggle: Allow admins to configure approval per data category / group type.
- Communities are required by default: Make communities optional unless marked required in template.
- No dynamic roles: Fetch roles based on group type to build `fixedMembers` dynamically.
- No data-category mapping UI: Admins need mapping UI to assign per-group-type category for templates and requests.
- No manual template migration UI: Provide an admin tool to move templates into the new category structure if desired.
- Back/Forward navigation missing: Implement history state so the browser Back/Forward works and State is preserved.
- No accessibility/keyboard handling in modals: Add ESC-close, ENTER-on-submit, and proper tab order.
- Draft restore prompt is intrusive: Remove the modal prompt and replace with a non-blocking manual restore option.
- No role-based visibility for Requests & Templates: Ensure CT data category ACLs are consulted and UI controls are toggled accordingly.

### UX Acceptance Criteria
- UX-1: Modals obey keyboard conventions: ESC closes, ENTER triggers submit only when focused on a primary action, TAB order is logical.
- UX-2: No automatic obstructive modal appears for drafts; if drafts exist, a dismissible non-blocking option or toast is shown.
- UX-3: Settings gear is visible to admin users and opens the settings modal with mapping options.
- UX-4: Communities field optional by default unless marked required in a template.
- UX-5: Role lists in the template editor are fetched dynamically based on group type selection.
- UX-6: All long-running actions show progress and disable related UI controls.
- UX-7: Visual design adheres to a lightweight, modern standard: high-contrast text, legible fonts, consistent spacing, and icons.
- UX-8: Focus management & ARIA attributes implemented across interactive components to improve accessibility.

---

## Appendix D: Known Runtime Errors & Fixes

This appendix lists the specific errors reported by users in development and the recommended fixes, plus verification steps.

1) Missing Current User (Cannot read properties of undefined)
- Observed Log: `installHook.js:1 Failed to load current user: TypeError: Cannot read properties of undefined (reading 'id')`
- Root Cause: `churchtoolsClient.currentUser` or `currentUser.id` not guaranteed after client init; race condition or missing auth data.
- Fix: Robustly check `currentUser` and `currentUser.id` before usage. Add a fallback for unauthenticated sessions (show friendly message or auto-login if dev mode enabled). Add retries backoff if initial client call returns undefined.
- Tests: Unit test for `Step1Form.loadCurrentUserId` when `currentUser` is undefined; integration test for guest/unauthenticated sessions.

2) Empty Options for Select/Radio Fields
- Observed Logs include multiple entries like:
  - `installHook.js:1 Field visibility (radioselect): no options returned`
  - `installHook.js:1 Field defaultPostNotificationScope (select): no options returned`
  - `installHook.js:1 Field signUpOverrideRoleId (select): no options returned`
  - `installHook.js:1 Field defaultPostVisibility (radioselect): no options returned`
- Root Cause: CT GroupFields API returns no options for some field IDs or the options endpoint differs for system fields. The GroupFieldsService currently assumes options always exist.
- Fixes:
  - Update `GroupFieldsService` to treat missing options as a valid state: include an empty array and add a debug log instead of throwing errors.
  - Where user interaction depends on options (radio/select), render a small inline message: "No options available for this field; configure in ChurchTools" and disable the field if relevant.
  - Add throttled retry for option retrieval in case of momentary CT API issues.
- Tests: Unit test simulating GroupFieldsService fetching a field with no options and UI showing the placeholder message.

3) Slow Click Handlers and Event Violations
- Observed: `TemplateSelection.ts:284 [Violation] 'click' handler took 1681ms`
- Root Cause: Synchronous heavy computations inside click handlers (e.g., template selection triggers fetching/calc on main thread).
- Fixes:
  - Move heavy computations off the click handler via asynchronous operations and show a spinner immediately.
  - Debounce expensive operations (like name resolution) during template preview.
- Tests: Measure event loop blocking by asserting click handlers return quickly and long operations are async.

4) Missing Field Options in GroupFieldsService logs for `weekday` and other fields
- Observed logs show `Field weekday (select): loaded 7 options` as expected but some fields show "no options".
- Fix: Normalize option loading and ensure fallback values for common fields (such as `weekday`), or map missing options using a default list if CT doesn't provide them.

5) KV-store: Templates not in separate per-group-type category
- Observed: `kv-store.ts:249 Created data value in category 5: {id: 11, dataCategoryId: 5 ...}` indicates templates still being created in one category.
- Fix: On template creation, check the `groupTypeId` and write to mapped category from settings; if no mapping, use `groupTemplateDefaultCategory` and mark for admin migration.
- Tests: Unit test that `TemplateStore` creates entries under category mapping and that missing category triggers an admin-only warning.

6) Approval Workflow Toggle Not Affecting Flow
- Observed: `approvalWorkflowEnabled` set to true but the UI still shows a Create Group flow.
- Fix: Add a top-level initialization check in `GroupsBuilderApp.init()` which determines initial view: if approval is enabled and user has no create rights show Request List; if approval is enabled and user has create rights show both controls (Create + Request); if approval disabled show Create flow by default.
- Tests: Integration tests for different combinations of approval toggles and user rights.

7) Communities Field Required Despite Setting
- Observed: Communities still required in forms.
- Fix: Ensure validation for `communityIds` follows `requiredRuntimeFields` logic; default optional unless included in required list.
- Tests: Form validation test verifying that communities can be empty and no server call fails.

8) Roles not dynamic
- Observed: roles are static (not fetched from CT or dynamic based on group type)
- Fix: Ensure `RolesService` and template editor fetch dynamic role list for the selected group type and adapt `fixedMembers` role IDs accordingly.
- Tests: Unit test to verify dynamic fetching and template creation using dynamic roles.

---

**End of PRD**
