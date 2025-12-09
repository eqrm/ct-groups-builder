/**
 * Template Editor Component - Create and edit group templates
 * 
 * Organized into collapsible sections:
 * 1. Basic Information - Template name, description, group type
 * 2. Naming Scheme - Prefix, suffix, name template with variable support
 * 3. Group Structure - Parent groups, child groups
 * 4. Master Data - Campus, communities (age groups)
 * 5. Fixed Members & Roles - Fixed member assignments with variable validation
 * 6. Meeting Details - Target group, weekday, time, status
 * 7. Custom Fields - Group-specific dbfields
 * 8. Settings & Permissions - Visibility and signup settings
 * 9. Runtime Configuration - Fields to query at creation time
 */

import type {
    GroupTemplate,
    Campus,
    AgeGroup,
    RuntimeField,
    GroupType,
    GroupDbField,
    GroupFieldValue,
} from '../models/types';
import { SearchService, type SearchResult } from '../services/SearchService';
import { SearchModal } from './SearchModal';
import { GroupsService } from '../services/GroupsService';
import { GROUP_STATUS_OPTIONS, GROUP_CONFIG } from '../config/constants';
import { toast } from '../utils/toast-instance';
import { getConfirmationDialog } from './ConfirmationDialog';
import { FormValidator, ValidationUI } from '../utils/FormValidator';
import { FixedMembersEditor } from './FixedMembersEditor';
import { NamingSchemeEditor, type NamingScheme } from './NamingSchemeEditor';
import { RuntimeFieldsSelector } from './RuntimeFieldsSelector';
import { DraftStore } from '../services/DraftStore';
import { CollapsibleSection } from './CollapsibleSection';

const EXCLUDED_GROUP_FIELD_KEYS = new Set([
    'name',
    'groupTypeId',
    'groupCategoryId',
    'groupStatusId',
    'visibility',
    'campusId',
    'ageGroupIds',
    'targetGroupId',
    'weekday',
    'meetingTime',
    'maxMembers',
    'groupMeetingTemplateId',
    'signUpOpeningDate',
    'signUpClosingDate',
    'color',
    // New person default fields (shown elsewhere in the form)
    'newPersonCampusId',
    'newPersonStatusId',
    'newPersonDepartmentId',
]);

export class TemplateEditor {
    private template: GroupTemplate | null;
    private campuses: Campus[];
    private ageGroups: AgeGroup[];
    private groupTypes: GroupType[];
    private groupDbFields: GroupDbField[];
    private onSave: (template: GroupTemplate) => void;
    private onCancel: () => void;
    private onDelete?: (templateId: string) => void;
    private fixedMembers: GroupTemplate['fixedMembers'];
    private childGroupIds: number[];
    private parentGroupIds: number[];  // Multi-parent support
    private runtimeFields: RuntimeField[];
    private requiredRuntimeFields: RuntimeField[];  // Required runtime fields
    private groupTypeId?: number;
    private baseUrl?: string;
    private groupNameCache = new Map<number, string>();
    private customFieldValues: Record<string, GroupFieldValue>;
    private fixedMembersEditor?: FixedMembersEditor;
    private namingSchemeEditor?: NamingSchemeEditor;
    private namingScheme: NamingScheme;
    private runtimeFieldsSelector?: RuntimeFieldsSelector;
    private draftStore: DraftStore;
    private draftKey: string;
    private autosaveTimer: number | null = null;
    private hasUnsavedChanges: boolean = false;
    private container: HTMLElement | null = null;
    
    // Collapsible section references for validation/expansion
    private sections: Map<string, CollapsibleSection> = new Map();
    constructor(
        template: GroupTemplate | null,
        campuses: Campus[],
        ageGroups: AgeGroup[],
        groupTypes: GroupType[],
        groupDbFields: GroupDbField[],
        onSave: (template: GroupTemplate) => void,
        onCancel: () => void,
        onDelete?: (templateId: string) => void,
        baseUrl?: string
    ) {
        this.template = template;
        this.campuses = campuses;
        this.ageGroups = ageGroups;
        this.groupTypes = groupTypes;
        this.groupDbFields = groupDbFields;
        this.onSave = onSave;
        this.onCancel = onCancel;
        this.onDelete = onDelete;
        this.fixedMembers = template?.fixedMembers ? [...template.fixedMembers] : [];
        this.childGroupIds = template?.childGroupIds ? [...template.childGroupIds] : [];
        
        // Multi-parent support: prefer parentGroupIds, fallback to legacy parentGroupId
        if (template?.parentGroupIds && template.parentGroupIds.length > 0) {
            this.parentGroupIds = [...template.parentGroupIds];
        } else if (template?.parentGroupId) {
            // Convert legacy single parent to array
            this.parentGroupIds = [template.parentGroupId];
        } else {
            this.parentGroupIds = [];
        }
        
        this.groupTypeId = template?.groupTypeId ?? this.groupTypes[0]?.id;
        this.runtimeFields = template?.runtimeFields
            ? [...template.runtimeFields]
            : [
                  'groupName',
                  'campusId',
                  'communityIds',
                  'leaderId',
                  'hubLeaderId',
                  'targetGroupId',
                  'weekday',
                  'meetingTime',
                'groupStatusId',
              ];
        this.requiredRuntimeFields = template?.requiredRuntimeFields
            ? [...template.requiredRuntimeFields]
            : ['groupName', 'campusId', 'leaderId'];  // Default required fields
        this.baseUrl = baseUrl;
        this.customFieldValues = { ...(template?.groupFields || {}) };
        this.namingScheme = {
            prefix: template?.namingScheme.prefix || '',
            suffix: template?.namingScheme.suffix || '',
        };
        
        // Initialize draft functionality
        this.draftStore = new DraftStore();
        this.draftKey = `template-draft-${template?.id || 'new'}`;
        
        // Check for existing draft
        this.checkForDraft();
    }

    /**
     * Check for existing draft and offer to resume
     */
    private checkForDraft(): void {
        const draft = this.draftStore.loadDraft<Partial<GroupTemplate>>(this.draftKey);
        if (draft && draft.data) {
            const timestamp = this.draftStore.getFormattedTimestamp(draft.timestamp);
            if (confirm(`Ein Entwurf wurde gefunden (${timestamp}). Möchten Sie diesen wiederherstellen?`)) {
                // Restore draft data
                const d = draft.data;
                if (d.fixedMembers) this.fixedMembers = [...d.fixedMembers];
                if (d.childGroupIds) this.childGroupIds = [...d.childGroupIds];
                // Multi-parent support: prefer parentGroupIds, fallback to legacy parentGroupId
                if (d.parentGroupIds && d.parentGroupIds.length > 0) {
                    this.parentGroupIds = [...d.parentGroupIds];
                } else if (d.parentGroupId !== undefined) {
                    this.parentGroupIds = [d.parentGroupId];
                }
                if (d.groupTypeId) this.groupTypeId = d.groupTypeId;
                if (d.runtimeFields) this.runtimeFields = [...d.runtimeFields];
                if (d.requiredRuntimeFields) this.requiredRuntimeFields = [...d.requiredRuntimeFields];
                if (d.groupFields) this.customFieldValues = { ...d.groupFields };
                if (d.namingScheme) {
                    this.namingScheme = {
                        prefix: d.namingScheme.prefix || '',
                        suffix: d.namingScheme.suffix || '',
                    };
                }
            } else {
                this.draftStore.deleteDraft(this.draftKey);
            }
        }
    }

    /**
     * Save current template data to draft (debounced)
     */
    private scheduleAutosave(): void {
        if (this.autosaveTimer !== null) {
            clearTimeout(this.autosaveTimer);
        }

        this.autosaveTimer = window.setTimeout(() => {
            this.saveDraft();
        }, 2000);

        this.hasUnsavedChanges = true;
    }

    /**
     * Save draft to localStorage
     */
    private saveDraft(): void {
        const draftData: Partial<GroupTemplate> = {
            fixedMembers: this.fixedMembers,
            childGroupIds: this.childGroupIds,
            parentGroupIds: [...this.parentGroupIds],
            parentGroupId: this.parentGroupIds.length > 0 ? this.parentGroupIds[0] : undefined,
            groupTypeId: this.groupTypeId,
            runtimeFields: this.runtimeFields,
            requiredRuntimeFields: this.requiredRuntimeFields,
            groupFields: this.customFieldValues,
            namingScheme: this.namingScheme,
        };

        this.draftStore.saveDraft(this.draftKey, draftData);
        this.updateDraftIndicator();
    }

    /**
     * Clear draft after successful save
     */
    private clearDraft(): void {
        this.draftStore.deleteDraft(this.draftKey);
        this.hasUnsavedChanges = false;
        this.updateDraftIndicator();
    }

    /**
     * Update draft saved indicator in UI
     */
    private updateDraftIndicator(): void {
        if (!this.container) return;

        const indicator = this.container.querySelector('#draft-indicator');
        if (indicator) {
            const draft = this.draftStore.loadDraft<Partial<GroupTemplate>>(this.draftKey);
            if (draft) {
                const timestamp = this.draftStore.getFormattedTimestamp(draft.timestamp);
                indicator.textContent = `Entwurf gespeichert: ${timestamp}`;
                indicator.classList.add('visible');
            } else {
                indicator.textContent = '';
                indicator.classList.remove('visible');
            }
        }
    }

    /**
     * Discard draft and reset
     */
    private discardDraft(): void {
        if (confirm('Möchten Sie alle Änderungen verwerfen?')) {
            this.draftStore.deleteDraft(this.draftKey);
            this.hasUnsavedChanges = false;
            this.cleanup();
            this.onCancel();
        }
    }

    /**
     * Warn user before leaving page with unsaved changes
     */
    private handleBeforeUnload(e: BeforeUnloadEvent): void {
        if (this.hasUnsavedChanges) {
            e.preventDefault();
            e.returnValue = '';
        }
    }

    /**
     * Cleanup event listeners
     */
    private cleanup(): void {
        // Remove keyboard shortcut handler
        const form = this.container?.querySelector('form');
        if (form) {
            const handler = (form as any)._keydownHandler;
            if (handler) {
                document.removeEventListener('keydown', handler);
                delete (form as any)._keydownHandler;
            }
        }

        // Remove beforeunload handler
        window.removeEventListener('beforeunload', this.handleBeforeUnload.bind(this));
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'template-editor';
        this.container = container;

        // Header
        const header = document.createElement('div');
        header.className = 'template-editor-header';
        header.innerHTML = `
            <div class="step-header">
                <h2>${this.template ? 'Vorlage bearbeiten' : 'Neue Vorlage erstellen'}</h2>
                <div class="draft-status">
                    <span id="draft-indicator" class="draft-indicator"></span>
                    ${this.draftStore.hasDraft(this.draftKey) ? '<button type="button" id="discard-draft-btn" class="btn-link">Änderungen verwerfen</button>' : ''}
                </div>
            </div>
        `;
        container.appendChild(header);

        // Form
        const form = document.createElement('form');
        form.className = 'template-form';

        // Clear section references
        this.sections.clear();

        // Determine if editing existing template (sections collapsed) or creating new (basic info open)
        const isEditing = !!this.template;

        // Section 1: Basic Information
        form.appendChild(this.renderBasicInfoSection(!isEditing));

        // Section 2: Naming Scheme
        form.appendChild(this.renderNamingSchemeSection(false));

        // Section 3: Group Structure
        form.appendChild(this.renderGroupStructureSection(false));

        // Section 4: Master Data (Campus, Communities)
        form.appendChild(this.renderMasterDataSection(false));

        // Section 5: Fixed Members & Roles
        form.appendChild(this.renderFixedMembersSection(false));

        // Section 6: Meeting Details
        form.appendChild(this.renderMeetingDetailsSection(false));

        // Section 7: Custom Fields (if any)
        const customFieldsSection = this.renderCustomFieldsSection(false);
        if (customFieldsSection) {
            form.appendChild(customFieldsSection);
        }

        // Section 8: Settings & Permissions
        form.appendChild(this.renderSettingsSection(false));

        // Section 9: Runtime Configuration
        form.appendChild(this.renderRuntimeConfigSection(false));

        // Action Buttons
        form.appendChild(this.renderActionButtons());

        container.appendChild(form);

        // Setup event handlers after form is in DOM
        this.setupFormEventHandlers(form);

        return container;
    }

    /**
     * Section 1: Basic Information
     */
    private renderBasicInfoSection(defaultOpen: boolean): HTMLElement {
        const children: HTMLElement[] = [];

        // Template Name
        children.push(this.createFormGroup(
            'Vorlagenname',
            'name',
            'text',
            this.template?.name || '',
            true
        ));

        // Description
        children.push(this.createFormGroup(
            'Beschreibung',
            'description',
            'textarea',
            this.template?.description || '',
            false
        ));

        // Group Type
        children.push(this.createSelectGroup(
            'Gruppentyp',
            'groupTypeId',
            this.groupTypes.map((gt) => ({ value: gt.id.toString(), label: gt.name })),
            this.groupTypeId ? this.groupTypeId.toString() : '',
            true
        ));

        const section = new CollapsibleSection({
            title: 'Basisinformationen',
            defaultOpen,
            children,
        });

        this.sections.set('basicInfo', section);
        return section.render();
    }

    /**
     * Section 2: Naming Scheme
     */
    private renderNamingSchemeSection(defaultOpen: boolean): HTMLElement {
        const sectionContent = document.createElement('div');
        sectionContent.className = 'naming-scheme-section-content';

        this.namingSchemeEditor = new NamingSchemeEditor(sectionContent, {
            scheme: this.namingScheme,
            onChange: (scheme) => {
                this.namingScheme = scheme;
                this.scheduleAutosave();
            },
        });
        this.namingSchemeEditor.init();

        const section = new CollapsibleSection({
            title: 'Namensschema',
            defaultOpen,
            children: [sectionContent],
        });

        this.sections.set('namingScheme', section);
        return section.render();
    }

    /**
     * Section 3: Group Structure (Parent/Child Groups)
     */
    private renderGroupStructureSection(defaultOpen: boolean): HTMLElement {
        const children: HTMLElement[] = [];

        // Parent Groups (multi-select search)
        const parentGroupsBlock = document.createElement('div');
        parentGroupsBlock.className = 'form-group';
        parentGroupsBlock.innerHTML = `
            <label for="parent-group-search">Übergeordnete Gruppen (optional)</label>
            <div class="search-input-display">
                <input type="text" id="parent-group-search" placeholder="Gruppe hinzufügen" autocomplete="off" readonly />
                <button type="button" class="btn btn-secondary" id="parent-group-open-modal" aria-label="Übergeordnete Gruppe suchen">Suchen</button>
            </div>
            <div id="parent-group-list" class="badge-list"></div>
            <p class="text-helper text-small">Sie können mehrere übergeordnete Gruppen auswählen.</p>
        `;
        children.push(parentGroupsBlock);

        // Child Groups (multi-select search + list)
        const childGroupsBlock = document.createElement('div');
        childGroupsBlock.className = 'form-group';
        childGroupsBlock.innerHTML = `
            <label for="child-group-search">Untergeordnete Gruppen (optional)</label>
            <div class="search-input-display">
                <input type="text" id="child-group-search" placeholder="Gruppennamen suchen" autocomplete="off" readonly />
                <button type="button" class="btn btn-secondary" id="child-group-open-modal" aria-label="Untergeordnete Gruppe suchen">Suchen</button>
            </div>
            <div id="child-group-list" class="badge-list"></div>
        `;
        children.push(childGroupsBlock);

        const section = new CollapsibleSection({
            title: 'Gruppenstruktur',
            defaultOpen,
            children,
        });

        this.sections.set('groupStructure', section);
        return section.render();
    }

    /**
     * Section 4: Master Data (Campus, Communities)
     */
    private renderMasterDataSection(defaultOpen: boolean): HTMLElement {
        const children: HTMLElement[] = [];

        // Campus
        children.push(this.createSelectGroup(
            'Campus',
            'campusId',
            this.campuses.map(c => ({ value: c.id.toString(), label: c.name })),
            this.template?.campusId?.toString() || '',
            true
        ));

        // Age Groups (Communities)
        const ageGroupsGroup = document.createElement('div');
        ageGroupsGroup.className = 'form-group';
        
        const fieldset = document.createElement('fieldset');
        const legend = document.createElement('legend');
        legend.className = 'required';
        legend.textContent = 'Communities';
        fieldset.appendChild(legend);

        const checkboxContainer = document.createElement('div');
        checkboxContainer.className = 'checkbox-group';
        checkboxContainer.setAttribute('role', 'group');
        checkboxContainer.setAttribute('aria-required', 'true');
        this.ageGroups.forEach(ag => {
            const checkboxItem = document.createElement('div');
            checkboxItem.className = 'checkbox-item';
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = `agegroup-${ag.id}`;
            checkbox.name = `agegroup_${ag.id}`;
            checkbox.value = ag.id.toString();
            checkbox.checked = (this.template?.ageGroupIds || []).includes(ag.id);
            
            const label = document.createElement('label');
            label.setAttribute('for', `agegroup-${ag.id}`);
            label.textContent = ag.name;
            
            checkboxItem.appendChild(checkbox);
            checkboxItem.appendChild(label);
            checkboxContainer.appendChild(checkboxItem);
        });
        fieldset.appendChild(checkboxContainer);
        ageGroupsGroup.appendChild(fieldset);
        children.push(ageGroupsGroup);

        const section = new CollapsibleSection({
            title: 'Stammdaten',
            defaultOpen,
            children,
        });

        this.sections.set('masterData', section);
        return section.render();
    }

    /**
     * Section 5: Fixed Members & Roles
     */
    private renderFixedMembersSection(defaultOpen: boolean): HTMLElement {
        const sectionContent = document.createElement('div');
        sectionContent.className = 'fixed-members-section-content';

        this.fixedMembersEditor = new FixedMembersEditor(sectionContent, {
            members: this.fixedMembers,
            groupTypeId: this.groupTypeId,
            onChange: (members) => {
                this.fixedMembers = members;
                this.scheduleAutosave();
            },
        });
        void this.fixedMembersEditor.init();

        const section = new CollapsibleSection({
            title: 'Feste Mitglieder & Rollen',
            defaultOpen,
            children: [sectionContent],
        });

        this.sections.set('fixedMembers', section);
        return section.render();
    }

    /**
     * Section 6: Meeting Details (Target Group, Weekday, Time, Status)
     */
    private renderMeetingDetailsSection(defaultOpen: boolean): HTMLElement {
        const children: HTMLElement[] = [];

        children.push(
            this.createSelectGroup(
                'Zielgruppe',
                'targetGroupId',
                [{ value: '33', label: 'Keine (33)' }],
                this.template?.targetGroupId?.toString() || '',
                false
            )
        );

        const weekdayOptions = [
            { value: '0', label: 'Sonntag' },
            { value: '1', label: 'Montag' },
            { value: '2', label: 'Dienstag' },
            { value: '3', label: 'Mittwoch' },
            { value: '4', label: 'Donnerstag' },
            { value: '5', label: 'Freitag' },
            { value: '6', label: 'Samstag' },
        ];
        children.push(
            this.createSelectGroup(
                'Wochentag',
                'weekday',
                weekdayOptions,
                this.template?.weekday?.toString() ?? '',
                false
            )
        );

        children.push(
            this.createFormGroup(
                'Uhrzeit (HH:MM)',
                'meetingTime',
                'time',
                this.template?.meetingTime || '',
                false
            )
        );

        children.push(
            this.createSelectGroup(
                'Status',
                'groupStatusId',
                GROUP_STATUS_OPTIONS.map(({ value, label }) => ({ value: value.toString(), label })),
                (this.template?.groupStatusId ?? GROUP_CONFIG.GROUP_STATUS_ID).toString(),
                true
            )
        );

        const section = new CollapsibleSection({
            title: 'Treffen-Details',
            defaultOpen,
            children,
        });

        this.sections.set('meetingDetails', section);
        return section.render();
    }

    /**
     * Section 7: Custom Fields (Dynamic dbfields)
     */
    private renderCustomFieldsSection(defaultOpen: boolean): HTMLElement | null {
        const fields = this.getVisibleGroupFields();
        if (fields.length === 0) return null;

        const children: HTMLElement[] = [];

        fields.forEach((field) => {
            const group = document.createElement('div');
            group.className = 'form-group';

            const labelEl = document.createElement('label');
            labelEl.textContent = field.name || field.key;
            group.appendChild(labelEl);

            const control = this.createCustomFieldControl(field);
            group.appendChild(control);

            children.push(group);
        });

        const section = new CollapsibleSection({
            title: 'Zusätzliche Gruppenfelder',
            defaultOpen,
            children,
        });

        this.sections.set('customFields', section);
        return section.render();
    }

    /**
     * Section 8: Settings & Permissions (Visibility, Signup)
     */
    private renderSettingsSection(defaultOpen: boolean): HTMLElement {
        const children: HTMLElement[] = [];

        // Visibility
        children.push(this.createSelectGroup(
            'Sichtbarkeit',
            'visibility',
            [
                { value: 'public', label: 'Public' },
                { value: 'intern', label: 'Internal' },
                { value: 'restricted', label: 'Protected' },
                { value: 'hidden', label: 'Hidden' }
            ],
            this.template?.visibility || 'public',
            true
        ));

        // Registration Settings
        const settingsHeader = document.createElement('h4');
        settingsHeader.className = 'subsection-header';
        settingsHeader.textContent = 'Anmelde-Optionen';
        children.push(settingsHeader);

        const settings = this.template?.settings || {
            allowChildRegistration: false,
            allowOtherRegistration: false,
            allowSameEmailRegistration: false,
            allowSpouseRegistration: false,
        };

        children.push(this.createCheckboxGroup(
            'allowOtherRegistration',
            'Additional people may also be signed up',
            settings.allowOtherRegistration,
            'The person signing up may also sign up persons other than themselves.'
        ));

        children.push(this.createCheckboxGroup(
            'allowSameEmailRegistration',
            'People with the same e-mail address',
            settings.allowSameEmailRegistration,
            'If several people are registered in ChurchTools with the same e-mail address, they can be signed up together.'
        ));

        children.push(this.createCheckboxGroup(
            'allowSpouseRegistration',
            'Spouse',
            settings.allowSpouseRegistration,
            'If spouses are maintained in ChurchTools via relationships, they can also be signed up.'
        ));

        children.push(this.createCheckboxGroup(
            'allowChildRegistration',
            'Your own children',
            settings.allowChildRegistration,
            'If children are maintained in ChurchTools via relationships, they may be registered until they reach the age of 16.'
        ));

        const signupConditions = this.template?.signupConditions || { canSignUpAsNewPerson: false };
        children.push(this.createCheckboxGroup(
            'canSignUpAsNewPerson',
            'Any persons',
            signupConditions.canSignUpAsNewPerson,
            'Any other persons may also be signed up, provided they give their consent.'
        ));

        const section = new CollapsibleSection({
            title: 'Einstellungen & Berechtigungen',
            defaultOpen,
            children,
        });

        this.sections.set('settings', section);
        return section.render();
    }

    /**
     * Section 9: Runtime Configuration
     */
    private renderRuntimeConfigSection(defaultOpen: boolean): HTMLElement {
        const sectionContent = document.createElement('div');
        sectionContent.className = 'runtime-fields-section-content';

        // Runtime fields selector
        this.runtimeFieldsSelector = new RuntimeFieldsSelector(sectionContent, {
            selectedFields: this.runtimeFields,
            onChange: (fields) => {
                this.runtimeFields = fields;
                // Remove any required fields that are no longer runtime fields
                this.requiredRuntimeFields = this.requiredRuntimeFields.filter(f => fields.includes(f));
                this.updateRequiredFieldsUI();
                this.scheduleAutosave();
            },
        });
        this.runtimeFieldsSelector.init();

        // Required fields section
        const requiredSection = document.createElement('div');
        requiredSection.className = 'required-fields-section mt-lg';
        requiredSection.innerHTML = `
            <h3>Erforderliche Felder</h3>
            <p class="text-helper mb-md">Markieren Sie Felder, die bei der Gruppenerstellung zwingend ausgefüllt werden müssen. Nur Felder, die oben als Laufzeitfelder aktiviert sind, können als erforderlich markiert werden.</p>
            <div class="required-fields-list"></div>
        `;
        sectionContent.appendChild(requiredSection);

        // Render required fields checkboxes
        this.updateRequiredFieldsUI();

        const section = new CollapsibleSection({
            title: 'Laufzeit-Konfiguration',
            defaultOpen,
            children: [sectionContent],
        });

        this.sections.set('runtimeConfig', section);
        return section.render();
    }

    /**
     * Update the required fields UI based on current runtime fields
     */
    private updateRequiredFieldsUI(): void {
        const container = this.container?.querySelector('.required-fields-list');
        if (!container) return;

        container.innerHTML = '';

        const fieldLabels: Record<RuntimeField, string> = {
            groupName: 'Gruppenname',
            campusId: 'Campus',
            communityIds: 'Communities',
            leaderId: 'Leiter',
            hubLeaderId: 'Hub-Leiter',
            targetGroupId: 'Zielgruppe',
            weekday: 'Wochentag',
            meetingTime: 'Uhrzeit',
            meetingRhythmId: 'Rhythmus',
            groupStatusId: 'Status',
            parentGroupIds: 'Elterngruppen',
            fixedMembers: 'Feste Mitglieder',
        };

        // Only show fields that are currently runtime fields
        this.runtimeFields.forEach((field) => {
            const checkbox = document.createElement('div');
            checkbox.className = 'form-group checkbox';

            const label = document.createElement('label');
            label.className = 'checkbox-label';

            const input = document.createElement('input');
            input.type = 'checkbox';
            input.name = `required_${field}`;
            input.checked = this.requiredRuntimeFields.includes(field);
            input.addEventListener('change', () => {
                if (input.checked) {
                    if (!this.requiredRuntimeFields.includes(field)) {
                        this.requiredRuntimeFields.push(field);
                    }
                } else {
                    this.requiredRuntimeFields = this.requiredRuntimeFields.filter(f => f !== field);
                }
                this.scheduleAutosave();
            });

            label.appendChild(input);
            label.appendChild(document.createTextNode(fieldLabels[field] || field));
            checkbox.appendChild(label);
            container.appendChild(checkbox);
        });

        if (this.runtimeFields.length === 0) {
            const message = document.createElement('p');
            message.className = 'text-helper text-muted';
            message.textContent = 'Keine Laufzeitfelder ausgewählt. Wählen Sie oben zuerst Laufzeitfelder aus.';
            container.appendChild(message);
        }
    }

    /**
     * Render action buttons (Save, Cancel, Delete)
     */
    private renderActionButtons(): HTMLElement {
        const buttons = document.createElement('div');
        buttons.className = 'template-form-buttons';

        const saveButton = document.createElement('button');
        saveButton.type = 'button';
        saveButton.className = 'btn btn-primary';
        saveButton.textContent = this.template ? 'Aktualisieren' : 'Speichern';
        saveButton.id = 'template-save-btn';
        buttons.appendChild(saveButton);

        const cancelButton = document.createElement('button');
        cancelButton.type = 'button';
        cancelButton.className = 'btn btn-secondary';
        cancelButton.textContent = 'Abbrechen';
        cancelButton.id = 'template-cancel-btn';
        buttons.appendChild(cancelButton);

        if (this.onDelete && this.template?.id) {
            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'btn btn-danger';
            deleteButton.textContent = 'Löschen';
            deleteButton.id = 'template-delete-btn';
            buttons.appendChild(deleteButton);
        }

        return buttons;
    }

    /**
     * Setup all event handlers after form is rendered
     */
    private setupFormEventHandlers(form: HTMLFormElement): void {
        // Discard draft button
        const discardDraftBtn = this.container?.querySelector('#discard-draft-btn') as HTMLButtonElement;
        if (discardDraftBtn) {
            discardDraftBtn.addEventListener('click', () => this.discardDraft());
        }

        // Initialize draft indicator
        this.updateDraftIndicator();

        // Add beforeunload warning for unsaved changes
        window.addEventListener('beforeunload', this.handleBeforeUnload.bind(this));

        // Add keyboard shortcuts
        this.setupKeyboardShortcuts(form);

        // Save button
        const saveBtn = form.querySelector('#template-save-btn');
        saveBtn?.addEventListener('click', () => this.handleSave(form));

        // Cancel button
        const cancelBtn = form.querySelector('#template-cancel-btn');
        cancelBtn?.addEventListener('click', () => {
            if (this.hasUnsavedChanges) {
                if (confirm('Sie haben ungespeicherte Änderungen. Möchten Sie wirklich abbrechen?')) {
                    this.cleanup();
                    this.onCancel();
                }
            } else {
                this.cleanup();
                this.onCancel();
            }
        });

        // Delete button
        const deleteBtn = form.querySelector('#template-delete-btn');
        if (deleteBtn && this.onDelete && this.template?.id) {
            deleteBtn.addEventListener('click', async () => {
                const confirmed = await getConfirmationDialog().show({
                    title: 'Vorlage löschen',
                    message: 'Möchten Sie diese Vorlage wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.',
                    confirmText: 'Löschen',
                    cancelText: 'Abbrechen',
                    isDanger: true
                });
                if (confirmed) {
                    this.onDelete!(this.template!.id!);
                }
            });
        }

        // Template name validation
        const templateNameInput = form.querySelector('input[name="name"]') as HTMLInputElement;
        if (templateNameInput) {
            templateNameInput.addEventListener('input', () => {
                this.scheduleAutosave();
            });
            templateNameInput.addEventListener('blur', () => {
                this.validateTemplateName(templateNameInput);
            });
        }

        // Description
        const descriptionInput = form.querySelector('textarea[name="description"]') as HTMLTextAreaElement;
        if (descriptionInput) {
            descriptionInput.addEventListener('input', () => {
                this.scheduleAutosave();
            });
        }

        // Campus validation
        const campusSelect = form.querySelector('select[name="campusId"]') as HTMLSelectElement;
        if (campusSelect) {
            campusSelect.addEventListener('change', () => {
                this.scheduleAutosave();
                this.validateCampus(campusSelect);
            });
        }

        // Communities validation
        const communitiesCheckboxGroup = form.querySelector('.form-group .checkbox-group') as HTMLElement;
        if (communitiesCheckboxGroup) {
            const checkboxes = communitiesCheckboxGroup.querySelectorAll('input[type="checkbox"]');
            checkboxes.forEach((checkbox) => {
                checkbox.addEventListener('change', () => {
                    this.scheduleAutosave();
                    this.validateCommunities(communitiesCheckboxGroup);
                });
            });
        }

        // Group type changes (refresh roles)
        const groupTypeSelect = form.querySelector('select[name="groupTypeId"]') as HTMLSelectElement | null;
        if (groupTypeSelect) {
            groupTypeSelect.addEventListener('change', (e) => {
                const value = (e.target as HTMLSelectElement).value;
                this.groupTypeId = value ? parseInt(value, 10) : undefined;
                this.scheduleAutosave();
                void this.fixedMembersEditor?.setGroupType(this.groupTypeId);
            });
        }

        // Parent group search (modal)
        this.setupParentGroupSearch(form);

        // Child group search (modal)
        this.setupChildGroupSearch(form);
    }

    /**
     * Setup parent group search functionality (multi-select)
     */
    private setupParentGroupSearch(form: HTMLFormElement): void {
        const parentSearch = form.querySelector('#parent-group-search') as HTMLInputElement;
        const parentBtn = form.querySelector('#parent-group-open-modal') as HTMLButtonElement;
        const parentList = form.querySelector('#parent-group-list') as HTMLElement;
        
        // Render existing parent groups
        if (parentList) {
            void this.renderParentGroupList(parentList);
        }
        
        if (parentSearch && parentBtn && parentList) {
            const openParentModal = () => {
                this.openGroupModal('Übergeordnete Gruppe hinzufügen', (group: SearchResult) => {
                    // Add to array if not already present
                    if (!this.parentGroupIds.includes(group.id)) {
                        this.parentGroupIds.push(group.id);
                        this.groupNameCache.set(group.id, group.name);
                        this.scheduleAutosave();
                    }
                    parentSearch.value = '';
                    void this.renderParentGroupList(parentList);
                });
            };

            parentSearch.addEventListener('click', openParentModal);
            parentSearch.addEventListener('keydown', (e: KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openParentModal();
                }
            });
            parentBtn.addEventListener('click', openParentModal);
        }
    }

    /**
     * Render the list of parent groups as chips/badges
     */
    private async renderParentGroupList(listEl: HTMLElement): Promise<void> {
        listEl.innerHTML = '';
        if (this.parentGroupIds.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'text-muted text-small';
            empty.textContent = 'Keine übergeordneten Gruppen ausgewählt.';
            listEl.appendChild(empty);
            return;
        }

        const rows = await Promise.all(
            this.parentGroupIds.map(async (id, index) => {
                const badge = document.createElement('span');
                badge.className = 'badge badge-primary';
                const name = await this.resolveGroupName(id);
                badge.textContent = name ? `${name} (ID ${id})` : `ID ${id}`;

                const remove = document.createElement('button');
                remove.type = 'button';
                remove.className = 'btn btn-link btn-sm';
                remove.textContent = '×';
                remove.setAttribute('aria-label', `Gruppe ${name || id} entfernen`);
                remove.addEventListener('click', () => {
                    this.parentGroupIds.splice(index, 1);
                    this.scheduleAutosave();
                    void this.renderParentGroupList(listEl);
                });

                const row = document.createElement('div');
                row.className = 'fixed-member-row';
                row.appendChild(badge);
                row.appendChild(remove);
                return row;
            })
        );

        rows.forEach((row) => listEl.appendChild(row));
    }

    /**
     * Setup child group search functionality
     */
    private setupChildGroupSearch(form: HTMLFormElement): void {
        const childSearch = form.querySelector('#child-group-search') as HTMLInputElement;
        const childBtn = form.querySelector('#child-group-open-modal') as HTMLButtonElement;
        const childList = form.querySelector('#child-group-list') as HTMLElement;
        
        if (childList) {
            void this.renderChildGroupList(childList);
        }
        
        if (childSearch && childBtn && childList) {
            const openChildModal = () => {
                this.openGroupModal('Untergeordnete Gruppe auswählen', (group: SearchResult) => {
                    if (!this.childGroupIds.includes(group.id)) {
                        this.childGroupIds.push(group.id);
                        this.groupNameCache.set(group.id, group.name);
                        this.scheduleAutosave();
                    }
                    childSearch.value = '';
                    void this.renderChildGroupList(childList);
                });
            };
            childSearch.addEventListener('click', openChildModal);
            childSearch.addEventListener('keydown', (e: KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openChildModal();
                }
            });
            childBtn.addEventListener('click', openChildModal);
        }
    }

    /**
     * Expand section containing the given element
     */
    private expandSectionContainingElement(element: HTMLElement): void {
        // Find the closest collapsible section
        const sectionEl = element.closest('.collapsible-section') as HTMLDetailsElement;
        if (sectionEl) {
            sectionEl.open = true;
        }
    }

    private createFormGroup(label: string, name: string, type: string, value: string, required: boolean): HTMLElement {
        const group = document.createElement('div');
        group.className = 'form-group';

        const labelEl = document.createElement('label');
        labelEl.textContent = label + (required ? ' *' : '');
        group.appendChild(labelEl);

        let input: HTMLElement;
        if (type === 'textarea') {
            input = document.createElement('textarea');
            (input as HTMLTextAreaElement).value = value;
        } else {
            input = document.createElement('input');
            (input as HTMLInputElement).type = type;
            (input as HTMLInputElement).value = value;
        }

        (input as HTMLInputElement).name = name;
        (input as HTMLInputElement).required = required;
        group.appendChild(input);

        return group;
    }

    private createSelectGroup(label: string, name: string, options: Array<{ value: string; label: string }>, value: string, required: boolean): HTMLElement {
        const group = document.createElement('div');
        group.className = 'form-group';

        const labelEl = document.createElement('label');
        labelEl.textContent = label + (required ? ' *' : '');
        labelEl.setAttribute('for', `select-${name}`);
        group.appendChild(labelEl);

        const select = document.createElement('select');
        select.id = `select-${name}`;
        select.name = name;
        select.required = required;
        if (required) {
            select.setAttribute('aria-required', 'true');
        }
        select.addEventListener('change', () => {
            this.scheduleAutosave();
        });

        if (!required) {
            const emptyOption = document.createElement('option');
            emptyOption.value = '';
            emptyOption.textContent = '- Nicht gesetzt -';
            select.appendChild(emptyOption);
        }

        options.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.label;
            option.selected = opt.value === value;
            select.appendChild(option);
        });

        group.appendChild(select);
        return group;
    }

    private validateTemplateName(input: HTMLInputElement): void {
        const result = FormValidator.validate(input.value, [
            { type: 'required', message: 'Vorlagenname ist erforderlich' },
            { type: 'minLength', value: 3, message: 'Vorlagenname muss mindestens 3 Zeichen lang sein' }
        ]);

        if (result.valid) {
            ValidationUI.showSuccess(input);
        } else {
            ValidationUI.showError(input, result.error!);
        }
    }

    private validateCampus(select: HTMLSelectElement): void {
        const result = FormValidator.validate(select.value, [
            { type: 'required', message: 'Bitte wählen Sie einen Campus aus' }
        ]);

        if (result.valid) {
            ValidationUI.showSuccess(select);
        } else {
            ValidationUI.showError(select, result.error!);
        }
    }

    private validateCommunities(container: HTMLElement): void {
        const checkboxes = container.querySelectorAll('input[type="checkbox"]');
        const checkedCount = Array.from(checkboxes).filter((cb: Element) => (cb as HTMLInputElement).checked).length;

        if (checkedCount === 0) {
            ValidationUI.showError(container, 'Bitte wählen Sie mindestens eine Community aus');
        } else {
            ValidationUI.clearValidation(container);
        }
    }

    private createCheckboxGroup(name: string, label: string, checked: boolean, description?: string): HTMLElement {
        const group = document.createElement('div');
        group.className = 'form-group checkbox';

        const labelEl = document.createElement('label');
        labelEl.className = 'checkbox-label';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.name = name;
        checkbox.checked = checked;
        checkbox.addEventListener('change', () => {
            this.scheduleAutosave();
        });

        labelEl.appendChild(checkbox);
        labelEl.appendChild(document.createTextNode(label));
        group.appendChild(labelEl);

        if (description) {
            const desc = document.createElement('div');
            desc.className = 'checkbox-help';
            desc.textContent = description;
            group.appendChild(desc);
        }

        return group;
    }

    private getVisibleGroupFields(): GroupDbField[] {
        const ALLOWED_SYSTEM_FIELDS = new Set(['meetingRhythmId']);

        return this.groupDbFields
            .filter((field) => !EXCLUDED_GROUP_FIELD_KEYS.has(field.key))
            .filter((field) => !field.hideInFrontend)
            .filter((field) => field.createdByChurch === true || ALLOWED_SYSTEM_FIELDS.has(field.key))
            .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    private createCustomFieldControl(field: GroupDbField): HTMLElement {
        const type = field.fieldType?.internCode;
        const currentValue = this.customFieldValues[field.key];

        if (type === 'checkbox') {
            const wrapper = document.createElement('div');
            wrapper.className = 'form-group checkbox';
            const label = document.createElement('label');
            label.className = 'checkbox-label';
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.checked = Boolean(currentValue);
            input.addEventListener('change', () => {
                this.setCustomFieldValue(field.key, input.checked);
                this.scheduleAutosave();
            });
            label.appendChild(input);
            label.appendChild(document.createTextNode('Aktiv'));
            wrapper.appendChild(label);
            return wrapper;
        }

        if (type === 'select' || type === 'radioselect') {
            const select = document.createElement('select');
            select.name = `dbfield_${field.key}`;

            const options = Array.isArray(field.options) ? field.options : [];
            const hasEmpty = field.isNullable !== false;
            if (hasEmpty) {
                const emptyOption = document.createElement('option');
                emptyOption.value = '';
                emptyOption.textContent = '- Nicht gesetzt -';
                select.appendChild(emptyOption);
            }

            const sortedOptions = options
                .slice()
                .sort((a, b) => (a.sortKey ?? 0) - (b.sortKey ?? 0));

            if (sortedOptions.length === 0) {
                const noOpt = document.createElement('option');
                noOpt.value = '';
                noOpt.disabled = true;
                noOpt.textContent = 'Keine Optionen verfügbar';
                select.appendChild(noOpt);
            } else {
                sortedOptions.forEach((opt) => {
                    const option = document.createElement('option');
                    option.value = String(opt.id);
                    option.textContent = opt.name;
                    option.selected = String(currentValue ?? '') === String(opt.id);
                    select.appendChild(option);
                });
            }

            select.addEventListener('change', () => {
                const value = select.value;
                if (value === '') {
                    this.setCustomFieldValue(field.key, undefined);
                } else {
                    this.setCustomFieldValue(field.key, this.parseValue(value));
                }
                this.scheduleAutosave();
            });

            return select;
        }

        if (type === 'multiselect') {
            const select = document.createElement('select');
            select.name = `dbfield_${field.key}`;
            select.multiple = true;

            const options = Array.isArray(field.options) ? field.options : [];
            const currentSet = new Set(
                Array.isArray(currentValue)
                    ? currentValue.map((v) => String(v))
                    : typeof currentValue === 'string'
                        ? currentValue.split(',').map((v) => v.trim()).filter(Boolean)
                        : []
            );

            const sortedOptions = options
                .slice()
                .sort((a, b) => (a.sortKey ?? 0) - (b.sortKey ?? 0));

            if (sortedOptions.length === 0) {
                const noOpt = document.createElement('option');
                noOpt.value = '';
                noOpt.disabled = true;
                noOpt.textContent = 'Keine Optionen verfügbar';
                select.appendChild(noOpt);
            } else {
                sortedOptions.forEach((opt) => {
                    const option = document.createElement('option');
                    option.value = String(opt.id);
                    option.textContent = opt.name;
                    option.selected = currentSet.has(String(opt.id));
                    select.appendChild(option);
                });
            }

            // Make options visible without extra click
            const visibleRows = Math.min(6, Math.max(sortedOptions.length || 3, 3));
            select.size = visibleRows;

            select.addEventListener('change', () => {
                const selectedValues = Array.from(select.selectedOptions).map((o) => this.parseValue(o.value));
                this.setCustomFieldValue(field.key, selectedValues.length > 0 ? selectedValues : undefined);
                this.scheduleAutosave();
            });

            return select;
        }

        if (type === 'number') {
            const input = document.createElement('input');
            input.type = 'number';
            input.value = currentValue != null ? String(currentValue) : '';
            input.addEventListener('input', () => {
                const value = input.value;
                this.setCustomFieldValue(field.key, value === '' ? undefined : Number(value));
                this.scheduleAutosave();
            });
            return input;
        }

        if (type === 'date' || type === 'datetime') {
            const input = document.createElement('input');
            input.type = type === 'datetime' ? 'datetime-local' : 'date';
            input.value = typeof currentValue === 'string' ? currentValue : '';
            input.addEventListener('input', () => {
                const value = input.value;
                this.setCustomFieldValue(field.key, value === '' ? undefined : value);
                this.scheduleAutosave();
            });
            return input;
        }

        if (type === 'textarea') {
            const textarea = document.createElement('textarea');
            textarea.value = typeof currentValue === 'string' ? currentValue : '';
            textarea.addEventListener('input', () => {
                const value = textarea.value;
                this.setCustomFieldValue(field.key, value === '' ? undefined : value);
                this.scheduleAutosave();
            });
            return textarea;
        }

        // Fallback: text input
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentValue != null ? String(currentValue) : '';
        input.addEventListener('input', () => {
            const value = input.value;
            this.setCustomFieldValue(field.key, value === '' ? undefined : value);
            this.scheduleAutosave();
        });
        return input;
    }

    private setCustomFieldValue(key: string, value: GroupFieldValue | undefined): void {
        if (value === undefined || value === null || value === '') {
            delete this.customFieldValues[key];
        } else {
            this.customFieldValues[key] = value;
        }
    }

    private parseValue(raw: string): string | number {
        const num = Number(raw);
        return Number.isFinite(num) && raw.trim() !== '' ? num : raw;
    }

    private sanitizeCustomFieldValues(): Record<string, GroupFieldValue> {
        const result: Record<string, GroupFieldValue> = {};
        Object.entries(this.customFieldValues).forEach(([key, value]) => {
            if (value === undefined || value === null) return;
            if (typeof value === 'string' && value.trim() === '') return;
            if (Array.isArray(value) && value.length === 0) return;
            result[key] = value;
        });
        return result;
    }

    private openGroupModal(title: string, onSelect: (group: SearchResult) => void): void {
        const modal = new SearchModal({
            title,
            placeholder: 'Gruppennamen eingeben',
            fetchResults: (query) => SearchService.searchGroups(query),
            baseUrl: this.baseUrl,
            onSelect: (group) => onSelect(group),
        });
        modal.open();
    }

    private async renderChildGroupList(listEl: HTMLElement): Promise<void> {
        listEl.innerHTML = '';
        if (this.childGroupIds.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'text-muted';
            empty.textContent = 'Keine Untergruppen ausgewählt.';
            listEl.appendChild(empty);
            return;
        }

        const rows = await Promise.all(
            this.childGroupIds.map(async (id, index) => {
                const badge = document.createElement('span');
                badge.className = 'badge';
                const name = await this.resolveGroupName(id);
                badge.textContent = name ? `${name} (ID ${id})` : `ID ${id}`;

                const remove = document.createElement('button');
                remove.type = 'button';
                remove.className = 'btn btn-link';
                remove.textContent = 'Entfernen';
                remove.addEventListener('click', () => {
                    this.childGroupIds.splice(index, 1);
                    this.scheduleAutosave();
                    void this.renderChildGroupList(listEl);
                });

                const row = document.createElement('div');
                row.className = 'fixed-member-row';
                row.appendChild(badge);
                row.appendChild(remove);
                return row;
            })
        );

        rows.forEach((row) => listEl.appendChild(row));
    }

    private async resolveGroupName(id: number): Promise<string | undefined> {
        if (this.groupNameCache.has(id)) return this.groupNameCache.get(id);
        try {
            const group = await GroupsService.getGroup(id);
            const name = group?.name;
            if (name) this.groupNameCache.set(id, name);
            return name;
        } catch (e) {
            console.warn(`Konnte Gruppennamen für ID ${id} nicht laden:`, e);
            return undefined;
        }
    }

    private handleSave(form: HTMLFormElement): void {
        if (!this.validateForm(form)) {
            toast.showError('Bitte füllen Sie alle erforderlichen Felder aus.');
            return;
        }

        const formData = new FormData(form);

        const targetGroupIdRaw = formData.get('targetGroupId') as string | null;
        const groupTypeIdRaw = formData.get('groupTypeId') as string | null;
        const groupStatusRaw = formData.get('groupStatusId') as string | null;

        const ageGroupIds: number[] = [];
        this.ageGroups.forEach(ag => {
            const checkbox = form.querySelector(`input[name="agegroup_${ag.id}"]`) as HTMLInputElement;
            if (checkbox?.checked) {
                ageGroupIds.push(ag.id);
            }
        });

        const template: GroupTemplate = {
            id: this.template?.id,
            name: formData.get('name') as string,
            description: (formData.get('description') as string) || undefined,
            namingScheme: {
                prefix: this.namingScheme.prefix || undefined,
                suffix: this.namingScheme.suffix || undefined,
            },
            // Multi-parent support: save as parentGroupIds array
            parentGroupIds: [...this.parentGroupIds],
            // Legacy field for backward compatibility (use first parent if any)
            parentGroupId: this.parentGroupIds.length > 0 ? this.parentGroupIds[0] : undefined,
            childGroupIds: [...this.childGroupIds],
            groupTypeId: groupTypeIdRaw ? parseInt(groupTypeIdRaw, 10) : this.groupTypeId,
            visibility: (formData.get('visibility') as string) as 'public' | 'intern' | 'restricted' | 'hidden',
            campusId: parseInt(formData.get('campusId') as string, 10),
            ageGroupIds,
            targetGroupId: targetGroupIdRaw ? parseInt(targetGroupIdRaw, 10) : null,
            weekday: (formData.get('weekday') as string) ? parseInt(formData.get('weekday') as string, 10) : null,
            meetingTime: (formData.get('meetingTime') as string) || null,
            groupStatusId: groupStatusRaw ? parseInt(groupStatusRaw, 10) : GROUP_CONFIG.GROUP_STATUS_ID,
            fixedMembers: this.fixedMembers,
            runtimeFields: this.runtimeFields,
            requiredRuntimeFields: this.requiredRuntimeFields,
            settings: {
                allowChildRegistration: (form.querySelector('input[name="allowChildRegistration"]') as HTMLInputElement)?.checked || false,
                allowOtherRegistration: (form.querySelector('input[name="allowOtherRegistration"]') as HTMLInputElement)?.checked || false,
                allowSameEmailRegistration: (form.querySelector('input[name="allowSameEmailRegistration"]') as HTMLInputElement)?.checked || false,
                allowSpouseRegistration: (form.querySelector('input[name="allowSpouseRegistration"]') as HTMLInputElement)?.checked || false,
            },
            signupConditions: {
                canSignUpAsNewPerson: (form.querySelector('input[name="canSignUpAsNewPerson"]') as HTMLInputElement)?.checked || false,
            },
            groupFields: this.sanitizeCustomFieldValues(),
            createdAt: this.template?.createdAt,
            updatedAt: new Date().toISOString(),
        };

        this.clearDraft();
        this.cleanup();
        this.onSave(template);
    }

    private validateForm(form: HTMLFormElement): boolean {
        const name = (form.querySelector('input[name="name"]') as HTMLInputElement)?.value.trim();
        const campusId = (form.querySelector('select[name="campusId"]') as HTMLSelectElement)?.value;
        const hasAgeGroup = this.ageGroups.some((ag) => {
            const checkbox = form.querySelector(`input[name="agegroup_${ag.id}"]`) as HTMLInputElement | null;
            return checkbox?.checked;
        });

        if (!name) {
            const nameInput = form.querySelector('input[name="name"]') as HTMLElement;
            toast.showError('Vorlagenname ist erforderlich.');
            this.expandSectionContainingElement(nameInput);
            nameInput?.focus();
            return false;
        }

        if (!campusId) {
            const campusSelect = form.querySelector('select[name="campusId"]') as HTMLElement;
            toast.showError('Campus ist erforderlich.');
            this.expandSectionContainingElement(campusSelect);
            campusSelect?.focus();
            return false;
        }

        if (!hasAgeGroup) {
            const checkboxGroup = form.querySelector('.checkbox-group') as HTMLElement;
            toast.showError('Mindestens eine Community muss ausgewählt werden.');
            this.expandSectionContainingElement(checkboxGroup);
            checkboxGroup?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return false;
        }

        return true;
    }

    private setupKeyboardShortcuts(form: HTMLFormElement): void {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ctrl/Cmd + S to save
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                this.handleSave(form);
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        
        // Store reference for cleanup
        (form as any)._keydownHandler = handleKeyDown;
    }
}
