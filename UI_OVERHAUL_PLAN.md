# UI/UX Overhaul Implementation Plan

**Project:** ChurchTools Groups Builder Extension  
**Date Created:** December 7, 2025  
**Estimated Duration:** 4-6 weeks  
**Goal:** Transform the extension into a polished, accessible, and delightful user experience

---

## Phase 1: Design System Foundation (Week 1)

### 1.1 CSS Architecture Setup

- [x] **Task 1.1.1** - Create CSS variable system in `src/styles/groups-builder.css`
  - Define complete color palette (primary, secondary, success, error, warning, info, neutral shades)
  - Add semantic color tokens (--color-text-primary, --color-text-secondary, --color-border, --color-bg-primary, etc.)
  - Define spacing scale (--space-xs: 0.25rem, --space-sm: 0.5rem, --space-md: 1rem, --space-lg: 1.5rem, --space-xl: 2rem, --space-2xl: 3rem)
  - Add typography tokens (--font-size-xs, --font-size-sm, --font-size-base, --font-size-lg, --font-size-xl, --font-size-2xl)
  - Define font weight tokens (--font-weight-normal: 400, --font-weight-medium: 500, --font-weight-semibold: 600, --font-weight-bold: 700)
  - Add border radius tokens (--radius-sm: 0.25rem, --radius-md: 0.375rem, --radius-lg: 0.5rem, --radius-xl: 0.75rem, --radius-full: 9999px)
  - Define shadow tokens (--shadow-sm, --shadow-md, --shadow-lg, --shadow-xl)
  - Add transition tokens (--transition-fast: 150ms, --transition-base: 200ms, --transition-slow: 300ms)
  - Define z-index scale (--z-dropdown: 1000, --z-sticky: 1020, --z-fixed: 1030, --z-modal-backdrop: 1040, --z-modal: 1050, --z-toast: 1060)

- [x] **Task 1.1.2** - Implement missing button variants
  - Create `.btn-success` class with green color scheme (background: var(--success-color), hover state, focus ring)
  - Create `.btn-danger` class with red color scheme (background: var(--error-color), hover state, focus ring)
  - Create `.btn-link` class with transparent background and link styling (color: var(--primary-color), no border, underline on hover)
  - Add `.btn-outline-primary`, `.btn-outline-secondary`, `.btn-outline-danger` variants
  - Add `.btn-sm` and `.btn-lg` size variants with appropriate padding and font sizes
  - Add `.btn-icon` class for icon-only buttons with square dimensions
  - Ensure all button variants have consistent focus ring using `:focus-visible`
  - Add disabled state styles for all variants with reduced opacity and cursor-not-allowed

- [x] **Task 1.1.3** - Create badge component styles
  - Implement `.badge` base class (inline-flex, align-items-center, padding, border-radius, font-size)
  - Create `.badge-primary`, `.badge-success`, `.badge-warning`, `.badge-danger`, `.badge-info` variants
  - Add `.badge-outline` variants with border instead of background
  - Add `.badge-sm` and `.badge-lg` size variants
  - Create `.badge-pill` variant with full border radius
  - Add `.badge-dot` variant with colored dot indicator

- [x] **Task 1.1.4** - Create utility classes for common patterns
  - Implement `.text-primary`, `.text-secondary`, `.text-success`, `.text-error`, `.text-warning` for text colors
  - Create margin utility classes (`.mt-*`, `.mb-*`, `.ml-*`, `.mr-*`, `.mx-*`, `.my-*` for all spacing scale values)
  - Create padding utility classes (`.pt-*`, `.pb-*`, `.pl-*`, `.pr-*`, `.px-*`, `.py-*` for all spacing scale values)
  - Add display utilities (`.d-none`, `.d-block`, `.d-flex`, `.d-inline-flex`, `.d-grid`)
  - Add flex utilities (`.flex-column`, `.flex-row`, `.align-items-center`, `.justify-content-between`, `.gap-*`)
  - Create text utilities (`.text-center`, `.text-left`, `.text-right`, `.font-weight-*`, `.text-truncate`)
  - Add visibility utilities (`.sr-only` for screen reader only content, `.visually-hidden`)

### 1.2 Typography System

- [x] **Task 1.2.1** - Define typography hierarchy in CSS
  - Create `.h1`, `.h2`, `.h3`, `.h4`, `.h5`, `.h6` classes with consistent sizing and line-height
  - Define `.text-body`, `.text-small`, `.text-xs` classes for body text variations
  - Add `.text-label` class for form labels (font-weight: 500, color: text-secondary)
  - Create `.text-helper` class for helper text (font-size: 0.875rem, color: text-secondary)
  - Add `.text-error` class for error messages (color: error-color, font-size: 0.875rem)

- [x] **Task 1.2.2** - Update all headings across components
  - Update `GroupsBuilderApp.ts` to use new heading classes instead of inline styles
  - Update `Step1Form.ts` to use consistent typography classes
  - Update `Step2Confirmation.ts` to use typography classes
  - Update `TemplateEditor.ts` to use typography classes
  - Update `TemplateSelection.ts` to use typography classes

### 1.3 Responsive Breakpoints

- [x] **Task 1.3.1** - Define responsive breakpoint system
  - Add CSS custom properties for breakpoints (--breakpoint-sm: 640px, --breakpoint-md: 768px, --breakpoint-lg: 1024px, --breakpoint-xl: 1280px)
  - Document breakpoint usage in comments at top of CSS file
  - Create mixins/patterns for mobile-first responsive design

- [x] **Task 1.3.2** - Add tablet breakpoint (768px-1024px)
  - Create `@media (min-width: 768px)` section in CSS
  - Define tablet-specific grid layouts (2-column for template cards)
  - Adjust form field widths for tablet (side-by-side for short fields)
  - Optimize modal widths for tablet screens
  - Adjust button group layouts for tablet (inline but with spacing)

- [x] **Task 1.3.3** - Improve existing mobile styles
  - Review all `@media (max-width: 640px)` rules
  - Ensure touch targets are minimum 44x44px for all interactive elements
  - Add bottom sheet style for modals on mobile (slide up animation)
  - Optimize template card layout for mobile (full width, stacked content)
  - Improve form field spacing on mobile (increase vertical gaps)

---

## Phase 2: Component Refactoring (Week 2)

### 2.1 Toast Notification System

- [x] **Task 2.1.1** - Create ToastNotification component
  - Create new file `src/components/ToastNotification.ts`
  - Implement class with methods: `show(message, type, duration)`, `hide()`, `showSuccess()`, `showError()`, `showWarning()`, `showInfo()`
  - Add toast container to DOM in `main.ts` initialization
  - Create CSS styles in `groups-builder.css` (positioned fixed top-right, z-index: 1060, slide-in animation)
  - Support multiple toasts with stacking
  - Add auto-dismiss after duration (default 5000ms)
  - Add manual dismiss button with X icon
  - Include icon for each toast type (checkmark for success, X for error, etc.)

- [x] **Task 2.1.2** - Replace all alert() calls with toast notifications
  - Find all `alert()` calls in `TemplateEditor.ts` and replace with toast
  - Find all `alert()` calls in `Step1Form.ts` and replace with toast
  - Find all `alert()` calls in `TemplateStore.ts` and replace with toast
  - Find all `alert()` calls in `GroupCreationOrchestrator.ts` and replace with toast
  - Find all `confirm()` calls and replace with modal confirmation component (create in Phase 2.2)

### 2.2 Confirmation Dialog Component

- [x] **Task 2.2.1** - Create ConfirmationDialog component
  - Create new file `src/components/ConfirmationDialog.ts`
  - Implement class with method `show(title, message, confirmText, cancelText): Promise<boolean>`
  - Create modal overlay with backdrop (click outside to cancel)
  - Add two buttons: confirm (primary/danger) and cancel (secondary)
  - Support danger variant for destructive actions (red confirm button)
  - Add keyboard support (Enter to confirm, Escape to cancel)
  - Implement focus trap within modal
  - Create CSS styles with slide-down animation

- [x] **Task 2.2.2** - Replace all confirm() calls with ConfirmationDialog
  - Replace delete confirmation in `TemplateEditor.ts` with dialog (show impact: "This will permanently delete the template")
  - Replace unsaved changes warning (if navigation attempted) with dialog
  - Replace any other `confirm()` calls across codebase

### 2.3 Form Validation System

- [x] **Task 2.3.1** - Create FormValidator utility class
  - Create new file `src/utils/FormValidator.ts`
  - Implement validation rules: `required`, `minLength`, `maxLength`, `pattern`, `custom`
  - Create method `validate(value, rules): ValidationResult` returning `{ valid: boolean, error?: string }`
  - Add method `validateForm(formData, validationSchema): FormValidationResult`
  - Include helpful error message generation (e.g., "Gruppenname ist erforderlich", "Mindestens 3 Zeichen erforderlich")

- [x] **Task 2.3.2** - Create inline validation UI helper
  - Add method to show error message below field (create `.field-error` element)
  - Add method to show success state (green border, checkmark icon)
  - Add method to clear validation state
  - Create CSS for `.form-field-error` (red border on input) and `.field-error` text (red, small font)
  - Create CSS for `.form-field-success` (green border)

- [x] **Task 2.3.3** - Implement field-level validation in Step1Form
  - Add validation to group name field (required, min 3 characters, show error on blur)
  - Add validation to campus field (required, show error on blur)
  - Add validation to communities checkboxes (at least one required, show error on submit attempt)
  - Add validation to leader search field (required, show error on blur)
  - Update submit button state based on form validity (show which fields have errors)
  - Add "Alle Fehler beheben" message if submit attempted with errors

- [x] **Task 2.3.4** - Implement field-level validation in TemplateEditor
  - Add validation to template name field (required, min 3 characters)
  - Add validation to campus selection (required)
  - Add validation to communities selection (at least one required)
  - Add validation to naming scheme fields (show preview updates on valid input)
  - Show inline errors on blur for all required fields
  - Disable save button until form is valid with tooltip explaining why

### 2.4 Extract Large Component Sections

- [x] **Task 2.4.1** - Extract FixedMembersEditor from TemplateEditor
  - Create new file `src/components/FixedMembersEditor.ts`
  - Move fixed members rendering logic (lines ~800-1000 in TemplateEditor) to new component
  - Create interface `FixedMembersEditorProps { members: FixedMember[], onChange: (members: FixedMember[]) => void }`
  - Implement add member form in component
  - Implement remove member functionality
  - Implement role selection dropdown
  - Create dedicated CSS styles for `.fixed-members-section`

- [x] **Task 2.4.2** - Extract NamingSchemeEditor from TemplateEditor
  - Create new file `src/components/NamingSchemeEditor.ts`
  - Move naming scheme logic (lines ~400-550) to new component
  - Create interface `NamingSchemeEditorProps { scheme: string, onChange: (scheme: string) => void, preview: string }`
  - Add real-time preview as user types
  - Add helper text explaining available variables ({{campus}}, {{ageGroup}}, etc.)
  - Create dedicated CSS styles for `.naming-scheme-section`

- [x] **Task 2.4.3** - Extract RuntimeFieldsSelector from TemplateEditor
  - Create new file `src/components/RuntimeFieldsSelector.ts`
  - Move runtime fields checkbox rendering to new component
  - Create interface `RuntimeFieldsSelectorProps { selectedFields: string[], onChange: (fields: string[]) => void }`
  - Group checkboxes by category (Basic Info, Leaders, Groups, Settings)
  - Add "Select All" / "Deselect All" buttons per category
  - Create dedicated CSS styles for `.runtime-fields-section`

- [x] **Task 2.4.4** - Update TemplateEditor to use extracted components
  - Import and instantiate FixedMembersEditor in TemplateEditor
  - Import and instantiate NamingSchemeEditor in TemplateEditor
  - Import and instantiate RuntimeFieldsSelector in TemplateEditor
  - Wire up onChange callbacks to update TemplateEditor state
  - Remove old code and update render method
  - Verify all functionality still works correctly

### 2.5 Autosave & Draft System

- [x] **Task 2.5.1** - Create DraftStore service
  - Create new file `src/services/DraftStore.ts`
  - Use browser localStorage for draft persistence
  - Implement methods: `saveDraft(key, data)`, `loadDraft(key)`, `deleteDraft(key)`, `hasDraft(key)`
  - Add timestamp to drafts for "Last saved X minutes ago" display
  - Implement draft expiration (delete drafts older than 7 days)

- [x] **Task 2.5.2** - Add autosave to Step1Form
  - Add debounced autosave (save 2 seconds after last user input)
  - Save form data to DraftStore with key `group-creation-draft-${Date.now()}`
  - Show "Draft saved" indicator in UI (small text near form title)
  - On component init, check for existing draft and show "Resume draft?" prompt
  - Add "Discard draft" button if draft exists
  - Clear draft after successful group creation

- [x] **Task 2.5.3** - Add autosave to TemplateEditor
  - Add debounced autosave (save 2 seconds after last user input)
  - Save template data to DraftStore with key `template-draft-${templateId || 'new'}`
  - Show "Draft saved at HH:MM" indicator in UI
  - On component init, check for draft and show resume option
  - Add "Discard changes" button that restores from draft or original
  - Clear draft after successful template save

- [x] **Task 2.5.4** - Add unsaved changes warning
  - Add `hasUnsavedChanges` flag to Step1Form and TemplateEditor
  - Set flag to true when form data differs from initial/saved state
  - On navigation away (back button, template selection), show ConfirmationDialog if hasUnsavedChanges
  - Add `beforeunload` event listener to warn on browser close/refresh
  - Clear warning after successful save

---

## Phase 3: Accessibility Improvements (Week 3)

### 3.1 ARIA Labels & Landmarks

- [x] **Task 3.1.1** - Add ARIA landmarks to GroupsBuilderApp
  - Wrap main content in `<main role="main" aria-label="Groups Builder">`
  - Add `<nav aria-label="Wizard Steps">` if step indicator is added
  - Add `role="region"` to wizard step containers with `aria-labelledby` pointing to step heading

- [x] **Task 3.1.2** - Add ARIA labels to all interactive elements
  - Add `aria-label` to all icon-only buttons (close buttons, delete buttons, etc.)
  - Add `aria-label="Search for person"` to person search input in SearchModal
  - Add `aria-label="Search for group"` to group search input
  - Add `aria-label="Delete template"` to delete button in TemplateSelection cards
  - Add `aria-label="Edit template"` to edit button in TemplateSelection cards
  - Add `aria-describedby` to form fields with helper text
  - Add `aria-required="true"` to required form fields

- [x] **Task 3.1.3** - Add ARIA live regions for dynamic content
  - Add `<div role="status" aria-live="polite" aria-atomic="true">` for form validation messages
  - Add `role="alert" aria-live="assertive"` for critical errors
  - Add `aria-live="polite"` to toast notification container
  - Add `aria-busy="true"` to loading spinners/containers during async operations
  - Update ARIA attributes when content changes (remove aria-busy when loaded)

- [x] **Task 3.1.4** - Improve form field accessibility
  - Ensure all form inputs have associated `<label>` with `for` attribute
  - Add `aria-describedby` to fields with validation errors pointing to error message element
  - Add `aria-invalid="true"` to fields with validation errors
  - Add `aria-required="true"` to required fields
  - Add `<fieldset>` and `<legend>` to checkbox groups (communities selection)
  - Add `aria-checked` state to custom checkboxes if any

### 3.2 Keyboard Navigation

- [x] **Task 3.2.1** - Implement focus trap in modals
  - Create utility function `setupFocusTrap(containerElement)` in `src/utils/focus-trap.ts`
  - On modal open, save last focused element (`document.activeElement`)
  - Trap Tab key navigation within modal (cycle through focusable elements)
  - On modal close, restore focus to saved element
  - Apply to SearchModal, ConfirmationDialog, and any other modals

- [x] **Task 3.2.2** - Add keyboard shortcuts
  - Add Escape key handler to close modals (SearchModal, ConfirmationDialog)
  - Add Enter key handler to submit forms when focused on non-textarea fields
  - Add Ctrl/Cmd+S to save in TemplateEditor (preventDefault and trigger save)
  - Add Ctrl/Cmd+K to open search if applicable
  - Document keyboard shortcuts in help text or tooltip

- [x] **Task 3.2.3** - Improve focus indicators
  - Add custom `:focus-visible` styles to all interactive elements (buttons, inputs, checkboxes)
  - Use 2px solid border with primary color and 2px offset for clear visibility
  - Ensure focus indicator has 3:1 contrast ratio with background
  - Remove `:focus` outline on mouse click, keep for keyboard navigation (using :focus-visible)
  - Test focus indicators on all button variants, form fields, links

- [x] **Task 3.2.4** - Add skip links
  - Add "Skip to main content" link at very top of page (before header if any)
  - Style skip link to be visually hidden until focused (`.sr-only-focusable`)
  - Make skip link jump to main content area
  - Add "Skip to form" link if long instructions precede form

### 3.3 Color Contrast & Visual Accessibility

- [x] **Task 3.3.1** - Audit and fix color contrast issues
  - Test all text colors against backgrounds using WCAG contrast checker
  - Ensure minimum 4.5:1 contrast for normal text (AA standard)
  - Ensure minimum 3:1 contrast for large text (18px+ or 14px+ bold)
  - Fix any failing combinations (adjust color variables if needed)
  - Test button text on primary/success/error backgrounds
  - Test placeholder text contrast (often fails, use darker color)

- [x] **Task 3.3.2** - Add support for reduced motion preference
  - Add `@media (prefers-reduced-motion: reduce)` media query
  - Disable transitions and animations for users with reduced motion preference
  - Keep functional animations (loading spinners) but simplify
  - Test with browser setting enabled

- [x] **Task 3.3.3** - Add support for high contrast mode
  - Add `@media (prefers-contrast: high)` media query
  - Increase border widths and weights in high contrast mode
  - Ensure focus indicators are more prominent
  - Test in Windows High Contrast Mode

- [x] **Task 3.3.4** - Ensure zoom accessibility
  - Test UI at 200% browser zoom
  - Ensure no horizontal scrolling at zoom levels up to 200%
  - Ensure all interactive elements remain accessible and usable
  - Use relative units (rem, em) instead of px where appropriate for better scaling

### 3.4 Screen Reader Testing

- [ ] **Task 3.4.1** - Test with screen readers
  - Test complete wizard flow with NVDA (Windows) or VoiceOver (Mac)
  - Verify all form fields are announced correctly with labels
  - Verify error messages are announced when validation fails
  - Verify modal dialogs are announced when opened
  - Verify loading states are announced
  - Verify success/error toasts are announced

- [ ] **Task 3.4.2** - Fix screen reader issues found
  - Add any missing labels discovered during testing
  - Fix announcement order issues (reorder DOM if needed)
  - Ensure all dynamic content changes are announced
  - Add `aria-describedby` for complex instructions

---

## Phase 4: Visual Hierarchy & Feedback (Week 4)

### 4.1 Loading States & Progress Indicators

- [ ] **Task 4.1.1** - Create ProgressBar component
  - Create new file `src/components/ProgressBar.ts`
  - Implement determinate progress bar (show percentage 0-100%)
  - Implement indeterminate progress bar (animated stripe pattern)
  - Add CSS with smooth transitions
  - Support different sizes (sm, md, lg)
  - Support color variants (primary, success)

- [ ] **Task 4.1.2** - Add progress indicator to group creation
  - Update `GroupCreationOrchestrator.ts` to emit progress events
  - Show progress bar during group creation (0% → 100%)
  - Break down steps: "Creating group (25%)... Adding leaders (50%)... Configuring settings (75%)... Finalizing (100%)"
  - Update LoadingSpinner to show current step text below spinner
  - Add estimated time remaining if possible

- [ ] **Task 4.1.3** - Improve loading states across components
  - Replace generic "Loading..." with context-specific messages
  - Step1Form: "Loading master data...", "Loading templates..."
  - TemplateEditor: "Loading template...", "Loading group data..."
  - TemplateSelection: "Loading templates..."
  - Add skeleton screens for template cards while loading (gray placeholder boxes)
  - Use LoadingSpinner component consistently everywhere

- [ ] **Task 4.1.4** - Add loading states to buttons
  - Add `.btn-loading` class with spinner icon inside button
  - Disable button and show spinner when async action in progress
  - Apply to submit buttons in Step1Form, TemplateEditor
  - Replace text with "Saving..." or "Creating..." during action
  - Prevent double-click submissions

### 4.2 Visual Field Styling

- [ ] **Task 4.2.1** - Create distinct required field indicator
  - Style asterisk (*) for required fields with red color and larger size
  - Add optional "(optional)" text label for optional fields in gray
  - Add `.form-label-required` and `.form-label-optional` classes
  - Update all form labels across Step1Form and TemplateEditor

- [ ] **Task 4.2.2** - Add field help text / tooltips
  - Add help text below complex fields explaining what they do
  - Communities field: "Wähle die Altersgruppen für diese Gruppe"
  - Naming scheme: "Verwende Variablen wie {{campus}}, {{ageGroup}}, {{groupType}}"
  - Fixed members: "Personen, die automatisch zu jeder neuen Gruppe hinzugefügt werden"
  - Use `.field-helper-text` CSS class (small, gray, margin-top)
  - Add tooltip icon (info icon) for complex fields that shows popup on hover/click

- [ ] **Task 4.2.3** - Create disabled field explanation
  - For runtime-disabled fields, show "Set by template" badge next to field
  - Style disabled fields differently (light gray background, dashed border)
  - Add tooltip on hover explaining why field is disabled
  - Update existing "Durch Vorlage festgelegt" text to use badge component

- [ ] **Task 4.2.4** - Standardize form field heights
  - Set consistent height for all inputs, selects, textareas (first line)
  - Use CSS variable `--input-height: 2.5rem` (40px)
  - Apply to all `.form-control` elements
  - Ensure multiselect has consistent height (or height auto with max-height)
  - Add consistent padding (0.5rem 0.75rem)

### 4.3 Wizard Step Transitions

- [ ] **Task 4.3.1** - Add step indicator UI
  - Create visual step indicator at top of GroupsBuilderApp
  - Show: "1. Template Selection → 2. Group Details → 3. Confirmation"
  - Highlight current step with primary color
  - Gray out future steps
  - Add checkmark to completed steps
  - Make clickable to navigate back (only to completed steps)

- [ ] **Task 4.3.2** - Add smooth transitions between steps
  - Add CSS transition when switching steps (fade out old step, fade in new step)
  - Use slide transition (old step slides left, new step slides in from right)
  - Duration: 300ms with ease-in-out timing
  - Ensure focus moves to new step heading when transitioning
  - Add loading state between steps if data needs to be fetched

- [ ] **Task 4.3.3** - Add breadcrumb navigation
  - Add breadcrumb trail showing: Home > Templates > Create Group > Confirmation
  - Make breadcrumbs clickable to go back
  - Style with separator icons (›)
  - Truncate long names in breadcrumbs
  - Hide on mobile, show only current step name

### 4.4 Empty States

- [ ] **Task 4.4.1** - Create EmptyState component
  - Create new file `src/components/EmptyState.ts`
  - Include icon, heading, description, and optional action button
  - Create CSS styles (centered, gray color, icon at top)
  - Support different illustrations for different contexts

- [ ] **Task 4.4.2** - Add empty state to TemplateSelection
  - Show EmptyState when no templates exist
  - Message: "No templates yet" / "Create your first template to get started"
  - Action button: "Create Template"
  - Icon: document/template icon

- [ ] **Task 4.4.3** - Add empty state to SearchModal
  - Show EmptyState when search returns no results
  - Message: "No results found" / "Try a different search term"
  - Show for person search and group search

- [ ] **Task 4.4.4** - Add empty state for error scenarios
  - Create error EmptyState with error icon
  - Show when API calls fail with retry button
  - Message: "Failed to load data" / "Something went wrong"
  - Action: "Try Again" button that retries the request

---

## Phase 5: Template Management Polish (Week 5)

### 5.1 Template Preview Cards

- [ ] **Task 5.1.1** - Redesign template cards in TemplateSelection
  - Add header section with template name and badge for category
  - Add preview section showing key info:
    - Campus name
    - Communities count (e.g., "3 age groups")
    - Naming scheme preview
    - Fixed members count (e.g., "2 default members")
  - Add footer with action buttons (Use Template, Edit, Delete)
  - Add hover effect with subtle shadow and border color change
  - Add subtle background color to distinguish from page background

- [ ] **Task 5.1.2** - Add template detail preview modal
  - Create new file `src/components/TemplatePreviewModal.ts`
  - Show complete template details in read-only modal
  - Include all sections: Basic info, Communities, Naming, Fixed members, Child groups, etc.
  - Add "Use Template" and "Edit Template" buttons in modal
  - Add close button (X) and Escape key handler
  - Trigger from "Preview" button or card click in TemplateSelection

- [ ] **Task 5.1.3** - Add visual indicators to template cards
  - Add icon badges for template features:
    - Badge for "Has fixed members" (person icon)
    - Badge for "Has child groups" (hierarchy icon)
    - Badge for "Custom fields" (settings icon)
  - Show last used date (e.g., "Last used 3 days ago")
  - Show created date (e.g., "Created Nov 15, 2025")
  - Add usage count if tracked (e.g., "Used 12 times")

### 5.2 Template Search & Filtering

- [ ] **Task 5.2.1** - Add search input to TemplateSelection
  - Add search input at top of template list
  - Implement client-side filtering by template name
  - Show search results count (e.g., "3 templates found")
  - Show "No results" message if search returns empty
  - Clear button (X) to reset search
  - Focus search input on page load

- [ ] **Task 5.2.2** - Add filter options
  - Add dropdown to filter by campus ("All Campuses", "Campus 1", "Campus 2")
  - Add filter by communities (show checkboxes for each age group)
  - Add "Has fixed members" checkbox filter
  - Add "Has child groups" checkbox filter
  - Show active filter count (e.g., "2 filters active")
  - Add "Clear filters" button

- [ ] **Task 5.2.3** - Add sorting options
  - Add sort dropdown with options:
    - "Name (A-Z)"
    - "Name (Z-A)"
    - "Recently created"
    - "Recently used"
    - "Most used"
  - Implement sorting logic in TemplateSelection
  - Save sort preference to localStorage
  - Show sort indicator (↑ or ↓ icon) next to selected option

### 5.3 Template Actions

- [ ] **Task 5.3.1** - Add template duplication feature
  - Add "Duplicate" button to each template card (or in dropdown menu)
  - On click, create copy of template with name "Copy of [Original Name]"
  - Open duplicated template in TemplateEditor
  - Show success toast "Template duplicated successfully"
  - Add keyboard shortcut Ctrl/Cmd+D in template preview modal

- [ ] **Task 5.3.2** - Improve delete confirmation
  - Use ConfirmationDialog with danger variant (red confirm button)
  - Show impact summary: "This will permanently delete the template '[Name]'"
  - If template has been used, show: "This template has been used X times"
  - Confirm button text: "Delete Template"
  - Cancel button text: "Keep Template"
  - After deletion, show success toast and remove from list with animation

- [ ] **Task 5.3.3** - Add bulk actions (optional, if time permits)
  - Add checkbox to each template card for selection
  - Add "Select All" / "Deselect All" buttons
  - Show bulk action bar when templates selected (fixed to bottom)
  - Actions: Delete Selected, Export Selected
  - Show count of selected templates
  - Implement bulk delete with confirmation

### 5.4 Template Export/Import

- [ ] **Task 5.4.1** - Add export template feature
  - Add "Export" button to template card dropdown menu
  - Export template as JSON file download
  - Filename: `template-${templateName}-${date}.json`
  - Include all template data (communities, naming scheme, fixed members, etc.)
  - Show success toast "Template exported"

- [ ] **Task 5.4.2** - Add import template feature
  - Add "Import Template" button in TemplateSelection header
  - Show file picker for JSON file
  - Validate JSON structure before importing
  - Show error if JSON is invalid format
  - On successful import, add to template list and show success toast
  - Open imported template in TemplateEditor for review

---

## Phase 6: Responsive Design Optimization (Week 6)

### 6.1 Mobile Optimizations

- [ ] **Task 6.1.1** - Optimize Step1Form for mobile
  - Stack all form fields vertically (full width)
  - Increase touch target size for checkboxes to 44x44px
  - Add more spacing between fields (1.5rem margin-bottom)
  - Make search buttons full width on mobile
  - Increase font size for inputs to prevent iOS zoom (min 16px)
  - Adjust modal dialogs to slide up from bottom on mobile (bottom sheet)

- [ ] **Task 6.1.2** - Optimize TemplateSelection for mobile
  - Template cards full width on mobile
  - Stack action buttons vertically in cards
  - Larger touch targets for edit/delete buttons
  - Hide some metadata on mobile (show only essential info)
  - Add pull-to-refresh if feasible
  - Optimize search and filter UI for mobile (collapsible filter panel)

- [ ] **Task 6.1.3** - Optimize TemplateEditor for mobile
  - Collapse sections with accordion pattern (expand/collapse buttons)
  - Fixed headers while scrolling long forms
  - Sticky save/cancel buttons at bottom on mobile
  - Reduce padding in sections for more content visibility
  - Larger tap targets for all buttons and checkboxes

- [ ] **Task 6.1.4** - Optimize SearchModal for mobile
  - Full screen on mobile instead of centered modal
  - Larger search input and results
  - Add "Done" button to close on mobile
  - Better keyboard handling (close keyboard on result select)
  - Improved scrolling for results list

### 6.2 Tablet Optimizations

- [ ] **Task 6.2.1** - Create 2-column layout for forms on tablet
  - Group related fields side-by-side (e.g., group name + campus)
  - Use CSS Grid with 2 columns on tablet breakpoint (768px+)
  - Keep complex fields full width (checkboxes, multiselect)
  - Adjust spacing for optimal use of space

- [ ] **Task 6.2.2** - Optimize template grid for tablet
  - Show 2 columns of template cards on tablet
  - Use CSS Grid with auto-fit and minmax for responsive columns
  - Adjust card content for 2-column layout
  - Ensure cards remain accessible and readable

- [ ] **Task 6.2.3** - Optimize modals for tablet
  - Increase modal width on tablet (600px instead of 500px)
  - Center modals vertically and horizontally
  - Add more padding inside modals
  - Optimize button layouts (inline instead of stacked)

### 6.3 Large Screen Optimizations

- [ ] **Task 6.3.1** - Add max-width constraints
  - Set max-width for main content area (1200px)
  - Center content on very large screens
  - Prevent form fields from stretching too wide (max 600px for single column)
  - Add subtle background or shadow to content area

- [ ] **Task 6.3.2** - Optimize template grid for desktop
  - Show 3 columns of template cards on large screens (1024px+)
  - Use CSS Grid with gap for spacing
  - Ensure cards scale proportionally
  - Add hover effects that are mouse-specific

- [ ] **Task 6.3.3** - Add sidebar navigation (optional, if time permits)
  - Create sidebar with quick links to sections
  - Show on large screens only (1280px+)
  - Highlight current section as user scrolls
  - Make sidebar sticky while scrolling

### 6.4 Cross-browser Testing

- [ ] **Task 6.4.1** - Test in Chrome/Edge
  - Test complete wizard flow
  - Test all interactive elements
  - Test responsive breakpoints
  - Verify animations and transitions
  - Test accessibility features

- [ ] **Task 6.4.2** - Test in Firefox
  - Test complete wizard flow
  - Test all interactive elements
  - Verify CSS Grid and Flexbox layouts
  - Test accessibility features
  - Fix any Firefox-specific issues

- [ ] **Task 6.4.3** - Test in Safari
  - Test complete wizard flow (especially important for iOS)
  - Test touch interactions on iPad
  - Verify form autofill behavior
  - Test iOS-specific rendering issues
  - Fix any Safari-specific CSS issues (flex, grid, animations)

- [ ] **Task 6.4.4** - Test on mobile devices
  - Test on real iOS device (iPhone)
  - Test on real Android device
  - Test touch interactions and gestures
  - Test mobile Safari and Chrome
  - Verify keyboard behavior on mobile
  - Test in both portrait and landscape orientations

---

## Phase 7: Final Polish & Testing (Week 6 continued)

### 7.1 Animation & Micro-interactions

- [ ] **Task 7.1.1** - Add button hover effects
  - Add subtle transform scale on hover (scale: 1.02)
  - Add smooth color transition on hover
  - Add ripple effect on click (optional)
  - Ensure effects respect prefers-reduced-motion

- [ ] **Task 7.1.2** - Add form field focus effects
  - Add subtle glow/shadow on focus
  - Add smooth border color transition
  - Add label animation (float up) if using floating labels
  - Ensure effects are visible and accessible

- [ ] **Task 7.1.3** - Add list item animations
  - Add fade-in animation for template cards when loading
  - Add stagger effect (cards appear one by one with delay)
  - Add slide-out animation when deleting items
  - Ensure animations don't cause layout shift

- [ ] **Task 7.1.4** - Add toast animations
  - Slide-in from top-right with bounce effect
  - Fade out when dismissing
  - Slide up when multiple toasts stack
  - Add progress bar showing auto-dismiss countdown

### 7.2 Performance Optimization

- [ ] **Task 7.2.1** - Optimize component rendering
  - Review all components for unnecessary re-renders
  - Debounce expensive operations (search, validation)
  - Lazy load components that aren't immediately needed
  - Minimize DOM manipulations (batch updates where possible)

- [ ] **Task 7.2.2** - Optimize CSS
  - Remove unused CSS rules
  - Combine duplicate selectors
  - Minimize use of expensive selectors (e.g., `*`, `[attribute^="value"]`)
  - Use CSS containment where appropriate
  - Minify CSS in production build

- [ ] **Task 7.2.3** - Optimize images and assets
  - Compress any images used (if any)
  - Use SVG for icons instead of icon fonts or images
  - Lazy load images if used in template previews
  - Use appropriate image formats (WebP with PNG fallback)

- [ ] **Task 7.2.4** - Test performance
  - Test initial load time in browser DevTools
  - Check Lighthouse performance score (target 90+)
  - Test on slow 3G network simulation
  - Identify and fix any performance bottlenecks
  - Ensure Time to Interactive < 3 seconds

### 7.3 Comprehensive Testing

- [ ] **Task 7.3.1** - User acceptance testing
  - Test complete workflow: template selection → group creation → confirmation
  - Test template creation and editing workflow
  - Test template deletion workflow
  - Test search functionality (persons, groups)
  - Test all form validations
  - Test error scenarios (network errors, invalid data)
  - Test with real ChurchTools instance

- [ ] **Task 7.3.2** - Edge case testing
  - Test with very long group names (truncation, wrapping)
  - Test with many communities selected (UI overflow)
  - Test with many fixed members (scrolling, performance)
  - Test with empty data (no campuses, no communities)
  - Test with slow network (loading states)
  - Test with network failures (error handling)
  - Test rapid clicking (prevent double submissions)

- [ ] **Task 7.3.3** - Accessibility testing
  - Run automated accessibility checker (axe DevTools, Lighthouse)
  - Fix all critical and serious accessibility violations
  - Test with keyboard only (no mouse)
  - Test with screen reader (NVDA or VoiceOver)
  - Test with high contrast mode
  - Test at 200% zoom
  - Verify all WCAG AA criteria are met

- [ ] **Task 7.3.4** - Regression testing
  - Verify all original functionality still works
  - Test backwards compatibility with existing templates in KV store
  - Test API integration with ChurchTools
  - Verify group creation with all options
  - Test role assignments
  - Test custom field assignments
  - Test parent/child group relationships

### 7.4 Documentation

- [ ] **Task 7.4.1** - Update README.md
  - Document new UI features
  - Update screenshots if any
  - Document new keyboard shortcuts
  - Document accessibility features

- [ ] **Task 7.4.2** - Create user guide
  - Document wizard flow with screenshots
  - Explain template system
  - Explain runtime fields
  - Provide examples of naming schemes
  - Document keyboard shortcuts

- [ ] **Task 7.4.3** - Create developer documentation
  - Document new components and their APIs
  - Update architecture diagrams if needed
  - Document CSS architecture and design tokens
  - Document accessibility implementation
  - Update coding conventions in agent.instructions.md

- [ ] **Task 7.4.4** - Create changelog
  - List all UI/UX improvements
  - List all new features
  - List all bug fixes
  - List breaking changes if any
  - Document migration notes for existing users

---

## Phase 8: Deployment & Monitoring

### 8.1 Pre-deployment

- [ ] **Task 8.1.1** - Code review
  - Review all changed files for code quality
  - Check for console.log statements (remove in production)
  - Check for TODO comments (resolve or document)
  - Verify no sensitive data in code
  - Check for proper error handling everywhere

- [ ] **Task 8.1.2** - Build optimization
  - Run production build: `npm run build`
  - Verify build completes without errors
  - Check bundle size (should be reasonable)
  - Test production build locally
  - Verify source maps are generated for debugging

- [ ] **Task 8.1.3** - Create deployment package
  - Run `npm run deploy` to create ZIP
  - Verify ZIP contains all necessary files
  - Test ZIP extraction and file structure
  - Document deployment steps
  - Create backup of current production version

### 8.2 Deployment

- [ ] **Task 8.2.1** - Deploy to staging environment
  - Upload ZIP to ChurchTools staging instance
  - Verify extension loads correctly
  - Test core functionality in staging
  - Test with staging data
  - Fix any deployment issues

- [ ] **Task 8.2.2** - Deploy to production
  - Create backup of production instance
  - Upload ZIP to ChurchTools production
  - Verify extension loads correctly
  - Monitor for errors in browser console
  - Test core functionality in production

- [ ] **Task 8.2.3** - User communication
  - Announce UI overhaul to users
  - Provide quick start guide
  - Highlight key improvements
  - Provide support contact information
  - Gather initial user feedback

### 8.3 Post-deployment Monitoring

- [ ] **Task 8.3.1** - Monitor for errors
  - Check browser console for JavaScript errors
  - Monitor ChurchTools logs for API errors
  - Set up error tracking if available
  - Fix critical errors immediately

- [ ] **Task 8.3.2** - Gather user feedback
  - Create feedback form or channel
  - Monitor user reports and questions
  - Track feature requests
  - Identify pain points in new UI
  - Plan follow-up improvements

- [ ] **Task 8.3.3** - Performance monitoring
  - Monitor page load times
  - Monitor API response times
  - Track user engagement metrics if available
  - Identify performance bottlenecks
  - Optimize based on real-world usage data

---

## Summary

**Total Tasks:** 273 tasks across 8 phases  
**Estimated Duration:** 6-8 weeks  
**Team Size:** 1-2 developers  

### Key Milestones

- **End of Week 1:** Design system foundation complete
- **End of Week 2:** Major component refactoring complete
- **End of Week 3:** Accessibility improvements complete
- **End of Week 4:** Visual hierarchy and feedback complete
- **End of Week 5:** Template management polish complete
- **End of Week 6:** Responsive design and final polish complete
- **Week 7-8:** Testing, deployment, and monitoring

### Success Criteria

- [ ] All 273 tasks completed
- [ ] WCAG AA accessibility compliance achieved
- [ ] Lighthouse score > 90 for performance and accessibility
- [ ] Zero critical bugs in production
- [ ] Positive user feedback on new UI/UX
- [ ] No regression in core functionality
- [ ] All browsers tested and working
- [ ] Documentation complete and accurate

---

**Note:** This plan is comprehensive and may be adjusted based on team capacity, priorities, and user feedback. Some optional tasks can be deferred to future iterations if timeline is tight.
