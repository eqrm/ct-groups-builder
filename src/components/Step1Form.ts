/**
 * Step 1: Group Creation Form
 */

import type {
    FormData,
    Campus,
    AgeGroup,
    GroupTemplate,
    RuntimeField,
    GroupDbField,
    GroupFieldValue,
    GroupRequest,
} from '../models/types';
import { GROUP_STATUS_OPTIONS } from '../config/constants';
import { SearchService } from '../services/SearchService';
import { SearchModal } from './SearchModal';
import { FormValidator, ValidationUI } from '../utils/FormValidator';
import { DraftStore } from '../services/DraftStore';
import { SettingsService } from '../services/SettingsService';
import { RequestStore } from '../services/RequestStore';
import { toast } from '../utils/toast-instance';
import { ConfirmationDialog } from './ConfirmationDialog';
import { churchtoolsClient } from '@churchtools/churchtools-client';

export class Step1Form {
    private formData: FormData;
    private campuses: Campus[];
    private ageGroups: AgeGroup[];
    private onSubmit: (formData: FormData) => void;
    private onRequestSubmit?: (requestId: string) => void;
    private template?: GroupTemplate;
    private container: HTMLElement | null = null;
    private baseUrl?: string;
    private groupDbFields: GroupDbField[];
    private customFieldValues: Record<string, GroupFieldValue>;
    private draftStore: DraftStore;
    private draftKey: string;
    private autosaveTimer: number | null = null;
    private hasUnsavedChanges: boolean = false;
    private initialFormData: FormData;
    private settingsService: SettingsService;
    private requestStore: RequestStore;
    private approvalWorkflowEnabled: boolean = false;
    private currentUserId: number | null = null;
    private pendingDraftData: FormData | null = null;

    constructor(
        formData: FormData,
        campuses: Campus[],
        ageGroups: AgeGroup[],
        onSubmit: (formData: FormData) => void,
        template?: GroupTemplate,
        baseUrl?: string,
        groupDbFields: GroupDbField[] = [],
        onRequestSubmit?: (requestId: string) => void
    ) {
        this.formData = { ...formData };
        this.campuses = campuses;
        this.ageGroups = ageGroups;
        this.onSubmit = onSubmit;
        this.onRequestSubmit = onRequestSubmit;
        this.template = template;
        this.baseUrl = baseUrl;
        this.groupDbFields = groupDbFields;
        this.customFieldValues = { ...(formData.groupFields || template?.groupFields || {}) };
        this.formData.groupFields = this.customFieldValues;
        
        // Initialize services
        this.draftStore = new DraftStore();
        this.settingsService = new SettingsService();
        this.requestStore = new RequestStore();
        this.draftKey = 'group-creation-draft';
        this.initialFormData = { ...this.formData };
        
        // Load approval workflow setting
        this.loadApprovalWorkflowSetting();
        
        // Get current user ID
        this.loadCurrentUserId();
        
        // Check for existing draft
        this.checkForDraft();
    }

    /**
     * Load approval workflow setting
     */
    private async loadApprovalWorkflowSetting(): Promise<void> {
        try {
            const settings = await this.settingsService.getSettings();
            this.approvalWorkflowEnabled = settings.approvalWorkflowEnabled;
        } catch (error) {
            console.error('Failed to load approval workflow setting:', error);
            this.approvalWorkflowEnabled = false;
        }
    }

    /**
     * Load current user ID from ChurchTools with retry logic
     */
    private async loadCurrentUserId(): Promise<void> {
        const maxRetries = 3;
        let lastError: Error | null = null;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                const response = await churchtoolsClient.get('/whoami') as any;
                // Handle different response structures
                const data = response?.data ?? response;
                const userId = data?.id ?? data?.personId;
                
                if (typeof userId === 'number' && userId > 0) {
                    this.currentUserId = userId;
                    return;
                } else {
                    console.warn(`Attempt ${attempt}: Invalid user ID in response:`, data);
                }
            } catch (error) {
                lastError = error instanceof Error ? error : new Error(String(error));
                console.warn(`Attempt ${attempt} to load current user failed:`, error);
                
                // Wait before retry (exponential backoff)
                if (attempt < maxRetries) {
                    await new Promise(resolve => setTimeout(resolve, attempt * 500));
                }
            }
        }

        console.error('Failed to load current user after all retries:', lastError);
        this.currentUserId = null;
    }

    private getVisibleGroupFields(): GroupDbField[] {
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

        const ALLOWED_SYSTEM_FIELDS = new Set(['meetingRhythmId']);

        return this.groupDbFields
            .filter((field) => !EXCLUDED_GROUP_FIELD_KEYS.has(field.key))
            .filter((field) => !field.hideInFrontend)
            .filter((field) => field.createdByChurch === true || ALLOWED_SYSTEM_FIELDS.has(field.key))
            .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    private setCustomFieldValue(key: string, value: GroupFieldValue | undefined): void {
        if (value === undefined || value === null || value === '') {
            delete this.customFieldValues[key];
        } else {
            this.customFieldValues[key] = value;
        }
        this.formData.groupFields = { ...this.customFieldValues };
    }

    private parseValue(raw: string): string | number {
        const num = Number(raw);
        return Number.isFinite(num) && raw.trim() !== '' ? num : raw;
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

            // Make multiselect options visible without extra click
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

    private isRuntime(field: RuntimeField): boolean {
        if (!this.template?.runtimeFields || this.template.runtimeFields.length === 0) {
            return true;
        }
        return this.template.runtimeFields.includes(field);
    }

    private validateGroupName(input: HTMLInputElement): void {
        if (!this.isRuntime('groupName')) return;
        
        const result = FormValidator.validate(input.value, [
            { type: 'required', message: 'Gruppenname ist erforderlich' },
            { type: 'minLength', value: 3, message: 'Gruppenname muss mindestens 3 Zeichen lang sein' }
        ]);

        if (result.valid) {
            ValidationUI.showSuccess(input);
        } else {
            ValidationUI.showError(input, result.error!);
        }
    }

    private validateCampus(select: HTMLSelectElement): void {
        if (!this.isRuntime('campusId')) return;

        const result = FormValidator.validate(select.value, [
            { type: 'required', message: 'Bitte wählen Sie einen Standort aus' }
        ]);

        if (result.valid) {
            ValidationUI.showSuccess(select);
        } else {
            ValidationUI.showError(select, result.error!);
        }
    }

    private validateCommunities(): void {
        if (!this.isRuntime('communityIds')) return;

        const container = this.container?.querySelector('#communities-group') as HTMLElement;
        if (!container) return;

        // Communities are only required if:
        // 1. The template has requiredRuntimeFields defined AND communityIds is in the list
        // 2. OR if requiredRuntimeFields is not defined (legacy templates), communities are NOT required by default
        const isRequired = this.template?.requiredRuntimeFields?.includes('communityIds') ?? false;

        if (isRequired && this.formData.communityIds.length === 0) {
            ValidationUI.showError(container, 'Bitte wählen Sie mindestens eine Community aus');
        } else {
            ValidationUI.clearValidation(container);
        }
    }

    private validateLeader(input: HTMLInputElement): void {
        if (!this.isRuntime('leaderId')) return;

        const result = FormValidator.validate(this.formData.leaderId?.toString() || '', [
            { type: 'required', message: 'Bitte wählen Sie einen Leiter aus' }
        ]);

        if (result.valid) {
            ValidationUI.showSuccess(input);
        } else {
            ValidationUI.showError(input, result.error!);
        }
    }

    private isFormValid(): boolean {
        // Helper to check if a field is required based on template configuration
        const isFieldRequired = (field: RuntimeField): boolean => {
            // Field must be a runtime field AND marked as required
            if (!this.isRuntime(field)) return false;
            return this.template?.requiredRuntimeFields?.includes(field) ?? false;
        };

        // Group name is always required if it's a runtime field (unless pre-filled by template)
        const groupNameValid = !this.isRuntime('groupName') || !!this.formData.groupName.trim();
        
        // Campus validation - required by default for runtime fields
        const campusValid = !this.isRuntime('campusId') || this.formData.campusId !== null;
        
        // Communities are only required if explicitly marked as required in requiredRuntimeFields
        const communitiesValid = !isFieldRequired('communityIds') || this.formData.communityIds.length > 0;
        
        // Leader is required by default for runtime fields
        const leaderValid = !this.isRuntime('leaderId') || this.formData.leaderId !== null;
        
        // Group status is required by default for runtime fields
        const statusValid = !this.isRuntime('groupStatusId') || this.formData.groupStatusId !== null;

        return groupNameValid && campusValid && communitiesValid && leaderValid && statusValid;
    }

    private async handleSubmit(e: Event): Promise<void> {
        e.preventDefault();
        if (!this.isFormValid()) {
            return;
        }

        // Check if approval workflow is enabled
        if (this.approvalWorkflowEnabled) {
            await this.handleRequestSubmit();
        } else {
            // Direct group creation
            this.clearDraft();
            this.cleanup();
            this.onSubmit(this.formData);
        }
    }

    /**
     * Handle request submission for approval workflow
     */
    private async handleRequestSubmit(): Promise<void> {
        if (!this.template) {
            toast.showError('Vorlage ist erforderlich für die Anfrage-Übermittlung');
            return;
        }

        if (!this.currentUserId) {
            toast.showError('Benutzer-ID konnte nicht geladen werden');
            return;
        }

        if (!this.template.groupTypeId) {
            toast.showError('Gruppentyp ist in der Vorlage nicht definiert');
            return;
        }

        try {
            // Validate all required runtime fields
            const requiredFields = this.template.requiredRuntimeFields || [];
            const missingFields: string[] = [];

            for (const field of requiredFields) {
                if (field === 'groupName' && !this.formData.groupName) {
                    missingFields.push('Gruppenname');
                } else if (field === 'campusId' && !this.formData.campusId) {
                    missingFields.push('Standort');
                } else if (field === 'communityIds' && (!this.formData.communityIds || this.formData.communityIds.length === 0)) {
                    missingFields.push('Altersgruppen');
                } else if (field === 'leaderId' && !this.formData.leaderId) {
                    missingFields.push('Leiter');
                } else if (field === 'hubLeaderId' && !this.formData.hubLeaderId) {
                    missingFields.push('Hub-Leiter');
                }
            }

            if (missingFields.length > 0) {
                toast.showError(`Bitte füllen Sie alle erforderlichen Felder aus: ${missingFields.join(', ')}`);
                return;
            }

            // Get requester name
            const whoami = await churchtoolsClient.get('/whoami') as { data: { firstName: string, lastName: string } };
            const requesterName = `${whoami.data.firstName} ${whoami.data.lastName}`;

            // Create request object
            const request: Omit<GroupRequest, 'id' | 'createdAt'> = {
                templateId: this.template.id || '',
                groupTypeId: this.template.groupTypeId,
                status: 'pending',
                requesterId: this.currentUserId,
                requesterName,
                formData: {
                    groupName: this.formData.groupName,
                    campusId: this.formData.campusId,
                    communityIds: this.formData.communityIds,
                    leaderId: this.formData.leaderId,
                    hubLeaderId: this.formData.hubLeaderId,
                    targetGroupId: this.formData.targetGroupId,
                    weekday: this.formData.weekday,
                    meetingTime: this.formData.meetingTime,
                    meetingRhythmId: this.formData.meetingRhythmId,
                    groupStatusId: this.formData.groupStatusId,
                    groupFields: this.formData.groupFields,
                },
                templateSnapshot: this.template,
            };

            // Submit request
            const createdRequest = await this.requestStore.createRequest(request);

            // Clear draft and cleanup
            this.clearDraft();
            this.cleanup();

            // Show success message
            toast.showSuccess('Anfrage erfolgreich übermittelt und wartet auf Genehmigung');

            // Call onRequestSubmit callback if provided
            if (this.onRequestSubmit) {
                this.onRequestSubmit(createdRequest.id);
            }
        } catch (error) {
            console.error('Failed to submit request:', error);
            toast.showError('Fehler beim Übermitteln der Anfrage. Bitte versuchen Sie es erneut.');
        }
    }

    /**
     * Cleanup event listeners
     */
    private cleanup(): void {
        window.removeEventListener('beforeunload', this.handleBeforeUnload.bind(this));
    }

    private handleCommunityChange(ageGroupId: number, checked: boolean): void {
        if (checked) {
            this.formData.communityIds = [...this.formData.communityIds, ageGroupId];
        } else {
            this.formData.communityIds = this.formData.communityIds.filter(
                (id) => id !== ageGroupId
            );
        }
        this.updateSubmitButton();
    }

    private updateSubmitButton(): void {
        if (this.container) {
            const submitBtn = this.container.querySelector('button[type="submit"]') as HTMLButtonElement;
            if (submitBtn) {
                submitBtn.disabled = !this.isFormValid();
            }
        }
    }

    private openPersonModal(label: string, onSelect: (id: number, display: string) => void): void {
        const modal = new SearchModal({
            title: label,
            placeholder: 'Name oder ID eingeben',
            fetchResults: (query) => SearchService.searchPersons(query),
            baseUrl: this.baseUrl,
            onSelect: (person) => {
                const display = `${person.name} (ID ${person.id})`;
                onSelect(person.id, display);
            },
        });
        modal.open();
    }

    private getNamingPreview(): string {
        if (!this.template) return '';
        const prefix = this.template.namingScheme.prefix || '';
        const suffix = this.template.namingScheme.suffix || '';
        return `${prefix}${this.formData.groupName || '[Name]'}${suffix}`;
    }

    /**
     * Check for existing draft and show non-intrusive toast notification
     */
    private checkForDraft(): void {
        const draft = this.draftStore.loadDraft<FormData>(this.draftKey);
        if (draft) {
            const timestamp = this.draftStore.getFormattedTimestamp(draft.timestamp);
            // Store draft data for later restore
            this.pendingDraftData = draft.data;
            // Show non-blocking toast with restore action
            toast.showWithOptions({
                message: `Entwurf gefunden (${timestamp})`,
                type: 'info',
                duration: 10000, // Show for 10 seconds
                actionLabel: 'Wiederherstellen',
                onAction: () => this.restoreDraft()
            });
        }
    }

    /**
     * Restore draft data from pending draft
     */
    private restoreDraft(): void {
        if (this.pendingDraftData) {
            this.formData = { ...this.pendingDraftData };
            this.customFieldValues = { ...(this.pendingDraftData.groupFields || {}) };
            this.initialFormData = { ...this.pendingDraftData };
            this.pendingDraftData = null;
            // Re-render the form with restored data
            this.render();
            toast.showSuccess('Entwurf wiederhergestellt');
        }
    }

    /**
     * Save current form data to draft (debounced)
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
        this.draftStore.saveDraft(this.draftKey, this.formData);
        this.updateDraftIndicator();
    }

    /**
     * Clear draft after successful submission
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
            const draft = this.draftStore.loadDraft<FormData>(this.draftKey);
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
     * Discard draft and reset to initial state
     */
    private async discardDraft(): Promise<void> {
        const dialog = new ConfirmationDialog();
        const confirmed = await dialog.show({
            title: 'Entwurf verwerfen?',
            message: 'Möchten Sie den Entwurf wirklich verwerfen? Diese Aktion kann nicht rückgängig gemacht werden.',
            confirmText: 'Verwerfen',
            cancelText: 'Abbrechen',
            isDanger: true
        });

        if (confirmed) {
            this.draftStore.deleteDraft(this.draftKey);
            this.formData = { ...this.initialFormData };
            this.hasUnsavedChanges = false;
            this.pendingDraftData = null;
            this.render();
            toast.showSuccess('Entwurf verworfen');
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

    render(): HTMLElement {
        this.container = document.createElement('div');
        this.container.className = 'step-container';

        let templateInfo = '';
        if (this.template) {
            templateInfo = `
                <div class="template-info-box">
                    <strong>Verwendete Vorlage:</strong> ${this.template.name}
                    ${this.template.description ? `<p>${this.template.description}</p>` : ''}
                </div>
            `;
        }

        this.container.innerHTML = `
            <div class="step-header">
                <h2>Schritt 1: Gruppendaten eingeben</h2>
                <div class="draft-status">
                    <span id="draft-indicator" class="draft-indicator"></span>
                    ${this.draftStore.hasDraft(this.draftKey) ? '<button type="button" id="discard-draft-btn" class="btn-link">Entwurf verwerfen</button>' : ''}
                </div>
            </div>
            <p class="subtitle">Füllen Sie die folgenden Felder aus, um eine neue Group anzulegen.</p>
            ${templateInfo}
            
            <form id="group-form">
                <!-- Group Name -->
                <div class="form-group">
                    <label for="group-name" class="required">Name der eGroup</label>
                    <input 
                        type="text" 
                        id="group-name" 
                        value="${this.formData.groupName}"
                        placeholder="z.B. Youth Group Berlin"
                        ${this.isRuntime('groupName') ? '' : 'disabled'}
                        required
                        aria-required="true"
                        ${this.template ? 'aria-describedby="naming-preview"' : ''}
                    />
                    ${this.template ? `<small id="naming-preview" style="color: var(--text-secondary); display: block; margin-top: 0.5rem;">Vorschau: ${this.getNamingPreview()}</small>` : ''}
                    ${!this.isRuntime('groupName') ? '<small class="text-muted">Durch Vorlage festgelegt</small>' : ''}
                </div>

                <!-- Campus -->
                <div class="form-group">
                    <label for="campus-select" class="required">Standort</label>
                    <select 
                        id="campus-select" 
                        ${this.isRuntime('campusId') ? '' : 'disabled'} 
                        required
                        aria-required="true"
                    >
                        <option value="">-- Bitte wählen --</option>
                        ${this.campuses
                            .map(
                                (campus) => `
                            <option value="${campus.id}" ${this.formData.campusId === campus.id ? 'selected' : ''}>
                                ${campus.name}
                            </option>
                        `
                            )
                            .join('')}
                    </select>
                    ${!this.isRuntime('campusId') ? '<small class="text-muted">Durch Vorlage festgelegt</small>' : ''}
                </div>

                <!-- Communities -->
                <div class="form-group">
                    <fieldset>
                        <legend class="required">Communities</legend>
                        <div class="checkbox-group" id="communities-group" role="group" aria-required="true">
                            ${this.ageGroups
                                .map((ageGroup) => {
                                    const isChecked = this.formData.communityIds.includes(ageGroup.id);
                                    return `
                                    <div class="checkbox-item">
                                        <input 
                                            type="checkbox" 
                                            id="community-${ageGroup.id}" 
                                            value="${ageGroup.id}"
                                            ${isChecked ? 'checked' : ''}
                                            ${this.isRuntime('communityIds') ? '' : 'disabled'}
                                        />
                                        <label for="community-${ageGroup.id}">${ageGroup.name}</label>
                                    </div>
                                `;
                                })
                                .join('')}
                        </div>
                        ${!this.isRuntime('communityIds') ? '<small class="text-muted">Durch Vorlage festgelegt</small>' : ''}
                    </fieldset>
                </div>

                <!-- Leader -->
                <div class="form-group">
                    <label for="leader-search" class="required">Leiter</label>
                    ${this.isRuntime('leaderId')
                        ? `
                            <div class="search-input-display">
                                <input 
                                    type="text" 
                                    id="leader-search" 
                                    value="${this.formData.leaderId ? `ID ${this.formData.leaderId}` : ''}"
                                    placeholder="Person auswählen"
                                    autocomplete="off"
                                    readonly
                                    required
                                    aria-required="true"
                                />
                                <button type="button" class="btn btn-secondary" id="leader-open-modal" aria-label="Leiter suchen und auswählen">Suchen</button>
                            </div>
                          `
                        : '<small class="text-muted">Durch Vorlage festgelegt</small>'}
                </div>

                <!-- Hub Leader (optional) -->
                <div class="form-group">
                    <label for="hub-leader-search">Hub-Leiter (optional)</label>
                    ${this.isRuntime('hubLeaderId')
                        ? `
                            <div class="search-input-display">
                                <input 
                                    type="text" 
                                    id="hub-leader-search" 
                                    value="${this.formData.hubLeaderId ? `ID ${this.formData.hubLeaderId}` : ''}"
                                    placeholder="Person auswählen"
                                    autocomplete="off"
                                    readonly
                                />
                                <button type="button" class="btn btn-secondary" id="hub-leader-open-modal" aria-label="Hub-Leiter suchen und auswählen">Suchen</button>
                            </div>
                          `
                        : '<small class="text-muted">Durch Vorlage festgelegt</small>'}
                </div>

                <div class="form-group">
                    <label for="target-group-id">Zielgruppe</label>
                    ${this.isRuntime('targetGroupId')
                        ? `
                            <select id="target-group-id">
                                <option value="">-- Nicht gesetzt --</option>
                                <option value="33" ${this.formData.targetGroupId === 33 ? 'selected' : ''}>Keine (33)</option>
                            </select>
                          `
                        : '<small class="text-muted">Durch Vorlage festgelegt</small>'}
                </div>

                <div class="form-group">
                    <label for="weekday-select">Wochentag</label>
                    ${this.isRuntime('weekday')
                        ? `
                            <select id="weekday-select">
                                <option value="">-- Nicht gesetzt --</option>
                                <option value="0" ${this.formData.weekday === 0 ? 'selected' : ''}>Sonntag</option>
                                <option value="1" ${this.formData.weekday === 1 ? 'selected' : ''}>Montag</option>
                                <option value="2" ${this.formData.weekday === 2 ? 'selected' : ''}>Dienstag</option>
                                <option value="3" ${this.formData.weekday === 3 ? 'selected' : ''}>Mittwoch</option>
                                <option value="4" ${this.formData.weekday === 4 ? 'selected' : ''}>Donnerstag</option>
                                <option value="5" ${this.formData.weekday === 5 ? 'selected' : ''}>Freitag</option>
                                <option value="6" ${this.formData.weekday === 6 ? 'selected' : ''}>Samstag</option>
                            </select>
                          `
                        : '<small class="text-muted">Durch Vorlage festgelegt</small>'}
                </div>

                <div class="form-group">
                    <label for="meeting-time">Uhrzeit</label>
                    ${this.isRuntime('meetingTime')
                        ? `
                            <input
                                type="time"
                                id="meeting-time"
                                value="${this.formData.meetingTime || ''}"
                                placeholder="HH:MM"
                            />
                          `
                        : '<small class="text-muted">Durch Vorlage festgelegt</small>'}
                </div>

                <div class="form-group">
                    <label for="group-status">Status</label>
                    ${this.isRuntime('groupStatusId')
                        ? `
                            <select id="group-status">
                                ${GROUP_STATUS_OPTIONS.map(({ value, label }) => `
                                    <option value="${value}" ${this.formData.groupStatusId === value ? 'selected' : ''}>${label}</option>
                                `).join('')}
                            </select>
                          `
                        : '<small class="text-muted">Durch Vorlage festgelegt</small>'}
                </div>

                <div class="button-group">
                    <button type="submit" class="btn btn-primary" ${!this.isFormValid() ? 'disabled' : ''}>
                        ${this.approvalWorkflowEnabled ? 'Anfrage einreichen' : 'Gruppe erstellen'}
                    </button>
                </div>
            </form>
        `;

        // Insert dynamic custom group fields before the button group
        const formEl = this.container.querySelector('#group-form') as HTMLFormElement;
        const customFieldsSection = this.buildCustomGroupFieldsSection();
        if (formEl && customFieldsSection) {
            const buttonGroup = formEl.querySelector('.button-group');
            if (buttonGroup) {
                formEl.insertBefore(customFieldsSection, buttonGroup);
            } else {
                formEl.appendChild(customFieldsSection);
            }
        }

        // Attach event listeners
        const form = this.container.querySelector('#group-form') as HTMLFormElement;
        form.addEventListener('submit', this.handleSubmit.bind(this));

        // Discard draft button
        const discardDraftBtn = this.container.querySelector('#discard-draft-btn') as HTMLButtonElement;
        if (discardDraftBtn) {
            discardDraftBtn.addEventListener('click', () => this.discardDraft());
        }

        // Initialize draft indicator
        this.updateDraftIndicator();

        // Add beforeunload warning for unsaved changes
        window.addEventListener('beforeunload', this.handleBeforeUnload.bind(this));

        const groupNameInput = this.container.querySelector('#group-name') as HTMLInputElement;
        groupNameInput?.addEventListener('input', (e) => {
            this.formData.groupName = (e.target as HTMLInputElement).value;
            if (this.template) {
                const preview = this.container?.querySelector('#naming-preview');
                if (preview) {
                    preview.textContent = `Vorschau: ${this.getNamingPreview()}`;
                }
            }
            this.scheduleAutosave();
            this.updateSubmitButton();
        });
        groupNameInput?.addEventListener('blur', () => {
            this.validateGroupName(groupNameInput);
        });

        const campusSelect = this.container.querySelector('#campus-select') as HTMLSelectElement;
        campusSelect?.addEventListener('change', (e) => {
            const value = (e.target as HTMLSelectElement).value;
            this.formData.campusId = value ? parseInt(value) : null;
            this.scheduleAutosave();
            this.validateCampus(campusSelect);
            this.updateSubmitButton();
        });

        const communityCheckboxes = this.container.querySelectorAll(
            '#communities-group input[type="checkbox"]'
        );
        communityCheckboxes.forEach((checkbox: Element) => {
            checkbox.addEventListener('change', (e: Event) => {
                const input = e.target as HTMLInputElement;
                this.handleCommunityChange(parseInt(input.value), input.checked);
                this.scheduleAutosave();
                this.validateCommunities();
            });
        });

        const leaderInput = this.container.querySelector('#leader-search') as HTMLInputElement;
        const leaderBtn = this.container.querySelector('#leader-open-modal') as HTMLButtonElement;
        if (leaderInput && leaderBtn && this.isRuntime('leaderId')) {
            const openLeaderModal = () => {
                this.openPersonModal('Leiter auswählen', (id, display) => {
                    this.formData.leaderId = id;
                    leaderInput.value = display;
                    this.scheduleAutosave();
                    this.validateLeader(leaderInput);
                    this.updateSubmitButton();
                });
            };
            leaderInput.addEventListener('click', openLeaderModal);
            leaderInput.addEventListener('keydown', (e: KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openLeaderModal();
                }
            });
            leaderBtn.addEventListener('click', openLeaderModal);
        }

        const hubInput = this.container.querySelector('#hub-leader-search') as HTMLInputElement;
        const hubBtn = this.container.querySelector('#hub-leader-open-modal') as HTMLButtonElement;
        if (hubInput && hubBtn && this.isRuntime('hubLeaderId')) {
            const openHubModal = () => {
                this.openPersonModal('Hub-Leiter auswählen', (id, display) => {
                    this.formData.hubLeaderId = id;
                    hubInput.value = display;
                    this.scheduleAutosave();
                });
            };
            hubInput.addEventListener('click', openHubModal);
            hubInput.addEventListener('keydown', (e: KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openHubModal();
                }
            });
            hubBtn.addEventListener('click', openHubModal);
        }

        const targetGroupInput = this.container.querySelector('#target-group-id') as HTMLSelectElement;
        if (targetGroupInput && this.isRuntime('targetGroupId')) {
            targetGroupInput.addEventListener('change', (e) => {
                const value = (e.target as HTMLSelectElement).value;
                this.formData.targetGroupId = value === '' ? null : parseInt(value, 10);
                this.scheduleAutosave();
            });
        }

        const weekdaySelect = this.container.querySelector('#weekday-select') as HTMLSelectElement;
        if (weekdaySelect && this.isRuntime('weekday')) {
            weekdaySelect.addEventListener('change', (e) => {
                const value = (e.target as HTMLSelectElement).value;
                this.formData.weekday = value === '' ? null : parseInt(value, 10);
                this.scheduleAutosave();
            });
        }

        const meetingTimeInput = this.container.querySelector('#meeting-time') as HTMLInputElement;
        if (meetingTimeInput && this.isRuntime('meetingTime')) {
            meetingTimeInput.addEventListener('input', (e) => {
                this.formData.meetingTime = (e.target as HTMLInputElement).value;
                this.scheduleAutosave();
            });
        }

        const groupStatusSelect = this.container.querySelector('#group-status') as HTMLSelectElement;
        if (groupStatusSelect && this.isRuntime('groupStatusId')) {
            groupStatusSelect.addEventListener('change', (e) => {
                const value = (e.target as HTMLSelectElement).value;
                this.formData.groupStatusId = value ? parseInt(value, 10) : null;
                this.scheduleAutosave();
                this.updateSubmitButton();
            });
        }

        return this.container;
    }

    private buildCustomGroupFieldsSection(): HTMLElement | null {
        const fields = this.getVisibleGroupFields();
        console.log('=== Custom Fields Debug ===');
        console.log('Total group dbfields:', this.groupDbFields.length);
        console.log('Visible fields after filtering:', fields.length);
        fields.forEach(f => {
            console.log(`  - ${f.key} (${f.name}), createdByChurch: ${f.createdByChurch}`);
        });
        console.log('===========================');
        
        if (fields.length === 0) return null;

        const section = document.createElement('div');
        section.className = 'template-form-section';
        section.innerHTML = '<h3>Zusätzliche Gruppenfelder</h3>';

        fields.forEach((field) => {
            const group = document.createElement('div');
            group.className = 'form-group';

            const labelEl = document.createElement('label');
            labelEl.textContent = field.name || field.key;
            group.appendChild(labelEl);

            const control = this.createCustomFieldControl(field);
            group.appendChild(control);

            section.appendChild(group);
        });

        return section;
    }
}
