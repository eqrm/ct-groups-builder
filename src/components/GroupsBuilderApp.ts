/**
 * Main Application Component - Groups Builder
 */

import type { AppState, FormData, Campus, AgeGroup, GroupTemplate, GroupType, GroupDbField, ProgressStatus } from '../models/types';
import { MasterDataService } from '../services/MasterDataService';
import { GroupCreationOrchestrator } from '../services/GroupCreationOrchestrator';
import { TemplateStore } from '../services/TemplateStore';
import { Step1Form } from './Step1Form';
import { Step2Confirmation } from './Step2Confirmation';
import { LoadingSpinner } from './LoadingSpinner';
import { TemplateSelection } from './TemplateSelection';
import { TemplateEditor } from './TemplateEditor';
import { ProgressBar } from './ProgressBar';
import { GROUP_CONFIG } from '../config/constants';
import { GroupFieldsService } from '../services/GroupFieldsService';
import { SettingsService } from '../services/SettingsService';
import { churchtoolsClient } from '@churchtools/churchtools-client';

export class GroupsBuilderApp {
    private state: AppState;
    private container: HTMLElement;
    private baseUrl: string;
    private campuses: Campus[] = [];
    private ageGroups: AgeGroup[] = [];
    private groupTypes: GroupType[] = [];
    private groupDbFields: GroupDbField[] = [];
    private settingsService: SettingsService;
    private approvalWorkflowEnabled: boolean = false;
    private isAdmin: boolean = false;
    private showSettingsPanel: boolean = false;

export class GroupsBuilderApp {
    private state: AppState;
    private container: HTMLElement;
    private baseUrl: string;
    private campuses: Campus[] = [];
    private ageGroups: AgeGroup[] = [];
    private groupTypes: GroupType[] = [];
    private groupDbFields: GroupDbField[] = [];

    constructor(container: HTMLElement, baseUrl: string) {
        this.container = container;
        this.baseUrl = baseUrl;
        this.settingsService = new SettingsService();
        this.state = {
            currentStep: 0,
            formData: {
                groupName: '',
                campusId: null,
                communityIds: [],
                leaderId: null,
                hubLeaderId: null,
                targetGroupId: null,
                weekday: null,
                meetingTime: '',
                meetingRhythmId: null,
                groupStatusId: GROUP_CONFIG.GROUP_STATUS_ID,
                groupFields: {},
            },
            createdGroupId: null,
            isLoading: true,
            error: null,
            progress: undefined,
            templates: [],
            isEditingTemplate: false,
        };
    }

    async init(): Promise<void> {
        try {
            this.render();
            await Promise.all([
                this.loadMasterData(),
                this.loadTemplates(),
                this.loadSettings(),
                this.checkAdminStatus(),
            ]);
            this.state.isLoading = false;
            this.render();
        } catch (error) {
            this.state.isLoading = false;
            this.state.error =
                error instanceof Error
                    ? error.message
                    : 'Failed to initialize the application. Please refresh the page.';
            this.render();
        }
    }

    private async loadSettings(): Promise<void> {
        try {
            const settings = await this.settingsService.getSettings();
            this.approvalWorkflowEnabled = settings.approvalWorkflowEnabled;
        } catch (error) {
            console.error('Failed to load settings:', error);
            this.approvalWorkflowEnabled = false;
        }
    }

    private async checkAdminStatus(): Promise<void> {
        try {
            const response = await churchtoolsClient.get('/whoami') as any;
            const permissions = response?.data?.permissions ?? response?.permissions ?? [];
            // Check for admin permission (or churchdb:edit or similar high-level permission)
            this.isAdmin = Array.isArray(permissions) && (
                permissions.includes('admin') ||
                permissions.includes('churchdb:edit') ||
                permissions.some((p: string) => p.startsWith('churchdb:'))
            );
        } catch (error) {
            console.error('Failed to check admin status:', error);
            this.isAdmin = false;
        }
    }

    private async toggleApprovalWorkflow(): Promise<void> {
        try {
            this.approvalWorkflowEnabled = !this.approvalWorkflowEnabled;
            await this.settingsService.setApprovalWorkflow(this.approvalWorkflowEnabled);
            this.render();
        } catch (error) {
            console.error('Failed to toggle approval workflow:', error);
            this.approvalWorkflowEnabled = !this.approvalWorkflowEnabled; // Revert
        }
    }

    private toggleSettingsPanel(): void {
        this.showSettingsPanel = !this.showSettingsPanel;
        this.render();
    }

    private async loadMasterData(): Promise<void> {
        const [campuses, ageGroups, groupTypes, groupDbFields] = await Promise.all([
            MasterDataService.getCampuses(),
            MasterDataService.getAgeGroups(),
            MasterDataService.getGroupTypes(),
            GroupFieldsService.getGroupFields(),
        ]);

        console.log('Loaded campuses:', campuses);
        console.log('Loaded ageGroups:', ageGroups);

        this.campuses = campuses;
        this.ageGroups = ageGroups;
        this.groupTypes = groupTypes;
        this.groupDbFields = groupDbFields;
    }

    private async loadTemplates(): Promise<void> {
        try {
            this.state.templates = await TemplateStore.loadTemplates();
            console.log('Loaded templates:', this.state.templates);
        } catch (error) {
            console.error('Failed to load templates:', error);
            this.state.templates = [];
        }
    }

    private handleSelectTemplate(template: GroupTemplate): void {
        this.state.selectedTemplate = template;
        this.state.formData.templateId = template.id;
        this.state.formData.campusId = template.campusId;
        this.state.formData.communityIds = template.ageGroupIds;
        this.state.formData.targetGroupId = template.targetGroupId ?? null;
        this.state.formData.weekday = template.weekday ?? null;
        this.state.formData.meetingTime = template.meetingTime ?? '';
        this.state.formData.meetingRhythmId = template.meetingRhythmId ?? null;
        this.state.formData.groupStatusId = template.groupStatusId ?? GROUP_CONFIG.GROUP_STATUS_ID;
        this.state.formData.groupFields = { ...(template.groupFields || {}) };
        this.state.currentStep = 1;
        this.state.error = null;
        this.render();
    }

    private handleCreateFromScratch(): void {
        this.state.selectedTemplate = undefined;
        this.state.formData.templateId = undefined;
        this.state.formData.campusId = null;
        this.state.formData.communityIds = [];
        this.state.formData.targetGroupId = null;
        this.state.formData.weekday = null;
        this.state.formData.meetingTime = '';
        this.state.formData.meetingRhythmId = null;
        this.state.formData.groupStatusId = GROUP_CONFIG.GROUP_STATUS_ID;
        this.state.formData.groupFields = {};
        this.state.currentStep = 1;
        this.state.error = null;
        this.render();
    }

    private handleCreateTemplate(): void {
        this.state.selectedTemplate = null as any;
        this.state.isEditingTemplate = true;
        this.state.currentStep = 0.5;
        this.state.error = null;
        this.render();
    }

    private handleEditTemplate(template: GroupTemplate): void {
        this.state.selectedTemplate = template;
        this.state.isEditingTemplate = true;
        this.state.currentStep = 0.5;
        this.state.error = null;
        this.render();
    }

    private async handleSaveTemplate(template: GroupTemplate): Promise<void> {
        this.state.isLoading = true;
        this.state.error = null;
        this.state.progress = undefined;
        this.render();

        try {
            if (template.id) {
                await TemplateStore.updateTemplate(template.id, template);
            } else {
                await TemplateStore.saveTemplate(template);
            }

            await this.loadTemplates();
            this.state.selectedTemplate = undefined;
            this.state.isEditingTemplate = false;
            this.state.currentStep = 0;
            this.state.isLoading = false;
            this.render();
        } catch (error) {
            this.state.isLoading = false;
            this.state.error =
                error instanceof Error
                    ? error.message
                    : 'Failed to save template. Please try again.';
            this.render();
        }
    }

    private async handleDeleteTemplate(templateId: string): Promise<void> {
        this.state.isLoading = true;
        this.state.error = null;
        this.state.progress = undefined;
        this.render();

        try {
            await TemplateStore.deleteTemplate(templateId);
            await this.loadTemplates();
            this.state.selectedTemplate = undefined;
            this.state.isEditingTemplate = false;
            this.state.currentStep = 0;
            this.state.isLoading = false;
            this.render();
        } catch (error) {
            this.state.isLoading = false;
            this.state.error =
                error instanceof Error
                    ? error.message
                    : 'Failed to delete template. Please try again.';
            this.render();
        }
    }

    private async handleFormSubmit(formData: FormData): Promise<void> {
        this.state.isLoading = true;
        this.state.error = null;
        this.state.progress = {
            value: 5,
            message: 'Starte Gruppenerstellung...',
            estimateText: 'Ca. 10 Sekunden',
        };
        this.render();

        const handleProgress = (progress: ProgressStatus): void => {
            this.state.progress = progress;
            this.render();
        };

        try {
            const createdGroup = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData,
                this.state.selectedTemplate,
                handleProgress
            );

            this.state.formData = formData;
            this.state.createdGroupId = createdGroup.id;
            this.state.currentStep = 2;
            this.state.isLoading = false;
            this.state.progress = undefined;
            this.render();
        } catch (error) {
            this.state.isLoading = false;
            this.state.progress = undefined;
            this.state.error =
                error instanceof Error
                    ? error.message
                    : 'An unexpected error occurred. Please try again.';
            this.render();
        }
    }

    private handleCreateAnother(): void {
        this.state = {
            currentStep: 0,
            formData: {
                groupName: '',
                campusId: null,
                communityIds: [],
                leaderId: null,
                hubLeaderId: null,
                targetGroupId: null,
                weekday: null,
                meetingTime: '',
                meetingRhythmId: null,
                groupStatusId: GROUP_CONFIG.GROUP_STATUS_ID,
                groupFields: {},
            },
            createdGroupId: null,
            isLoading: false,
            error: null,
            progress: undefined,
            templates: this.state.templates,
            isEditingTemplate: false,
        };
        this.render();
    }

    render(): void {
        this.container.innerHTML = '';

        const wrapper = document.createElement('div');
        wrapper.className = 'groups-builder';

        // Skip link for accessibility
        const skipLink = document.createElement('a');
        skipLink.href = '#main-content';
        skipLink.className = 'skip-link';
        skipLink.textContent = 'Zum Hauptinhalt springen';
        wrapper.appendChild(skipLink);

        // Header with settings gear for admins
        const header = document.createElement('header');
        header.setAttribute('role', 'banner');
        header.className = 'app-header';
        header.innerHTML = `
            <div class="header-content">
                <div class="header-title">
                    <h1 id="app-title">Groups Builder</h1>
                    <p class="subtitle">Erstellen Sie einfach und schnell neue eGroups mit allen erforderlichen Einstellungen.</p>
                </div>
                ${this.isAdmin ? `
                    <button type="button" class="btn btn-icon settings-gear" id="settings-toggle" aria-label="Einstellungen öffnen" title="Einstellungen">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="3"></circle>
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                        </svg>
                    </button>
                ` : ''}
            </div>
        `;
        wrapper.appendChild(header);

        // Settings panel (inline, visible when toggled)
        if (this.isAdmin && this.showSettingsPanel) {
            const settingsPanel = this.renderSettingsPanel();
            wrapper.appendChild(settingsPanel);
        }

        // Main content area
        const mainContent = document.createElement('main');
        mainContent.id = 'main-content';
        mainContent.setAttribute('role', 'main');
        mainContent.setAttribute('aria-label', 'Groups Builder');

        // Error Message
        if (this.state.error) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'error-message';
            errorDiv.setAttribute('role', 'alert');
            errorDiv.setAttribute('aria-live', 'assertive');
            errorDiv.textContent = this.state.error;
            mainContent.appendChild(errorDiv);
        }

        // Content based on state
        if (this.state.isLoading) {
            const progressState = this.state.progress;
            const loadingMessage = progressState
                ? 'Gruppe wird erstellt...'
                : this.state.currentStep === 0
                    ? 'Lade Daten...'
                    : this.state.currentStep === 1
                        ? 'Lade Formular...'
                        : this.state.currentStep === 2
                            ? 'Gruppe wird erstellt... Dies kann einen Moment dauern.'
                            : 'Wird geladen...';

            const loadingDetail = progressState?.message || null;

            const loading = new LoadingSpinner(loadingMessage, loadingDetail || undefined);
            const loadingContainer = document.createElement('div');
            loadingContainer.setAttribute('role', 'region');
            loadingContainer.setAttribute('aria-label', 'Laden');
            loadingContainer.setAttribute('aria-busy', 'true');
            loadingContainer.appendChild(loading.render());

            if (progressState) {
                const progressBar = new ProgressBar({
                    value: progressState.value,
                    indeterminate: progressState.isIndeterminate,
                    variant: 'primary',
                    size: 'md',
                    label: 'Fortschritt der Gruppenerstellung',
                });
                const progressElement = progressBar.render();

                if (progressState.isIndeterminate) {
                    progressBar.setIndeterminate(true);
                }

                progressElement.classList.add('mt-sm');
                loadingContainer.appendChild(progressElement);

                if (progressState.estimateText) {
                    const meta = document.createElement('p');
                    meta.className = 'loading-meta';
                    meta.textContent = progressState.estimateText;
                    loadingContainer.appendChild(meta);
                }
            }
            mainContent.appendChild(loadingContainer);
        } else if (this.state.currentStep === 0 && !this.state.isEditingTemplate) {
            const stepContainer = document.createElement('div');
            stepContainer.setAttribute('role', 'region');
            stepContainer.setAttribute('aria-labelledby', 'step-template-selection');
            
            const stepHeading = document.createElement('h2');
            stepHeading.id = 'step-template-selection';
            stepHeading.className = 'sr-only';
            stepHeading.textContent = 'Schritt 1: Vorlagenauswahl';
            stepContainer.appendChild(stepHeading);
            
            const templateSelection = new TemplateSelection(
                this.state.templates || [],
                this.campuses,
                this.ageGroups,
                this.handleSelectTemplate.bind(this),
                this.handleCreateFromScratch.bind(this),
                this.handleCreateTemplate.bind(this),
                this.handleEditTemplate.bind(this),
                this.handleDeleteTemplate.bind(this)
            );
            stepContainer.appendChild(templateSelection.render());
            mainContent.appendChild(stepContainer);
        } else if (this.state.currentStep === 0.5 && this.state.isEditingTemplate) {
            const stepContainer = document.createElement('div');
            stepContainer.setAttribute('role', 'region');
            stepContainer.setAttribute('aria-labelledby', 'step-template-editor');
            
            const stepHeading = document.createElement('h2');
            stepHeading.id = 'step-template-editor';
            stepHeading.className = 'sr-only';
            stepHeading.textContent = this.state.selectedTemplate ? 'Vorlage bearbeiten' : 'Neue Vorlage erstellen';
            stepContainer.appendChild(stepHeading);
            
            const templateEditor = new TemplateEditor(
                this.state.selectedTemplate || null,
                this.campuses,
                this.ageGroups,
                this.groupTypes,
                this.groupDbFields,
                this.handleSaveTemplate.bind(this),
                () => {
                    this.state.isEditingTemplate = false;
                    this.state.currentStep = 0;
                    this.render();
                },
                this.handleDeleteTemplate.bind(this),
                this.baseUrl
            );
            stepContainer.appendChild(templateEditor.render());
            mainContent.appendChild(stepContainer);
        } else if (this.state.currentStep === 1) {
            const stepContainer = document.createElement('div');
            stepContainer.setAttribute('role', 'region');
            stepContainer.setAttribute('aria-labelledby', 'step-group-details');
            
            const stepHeading = document.createElement('h2');
            stepHeading.id = 'step-group-details';
            stepHeading.className = 'sr-only';
            stepHeading.textContent = 'Schritt 2: Gruppendetails';
            stepContainer.appendChild(stepHeading);
            
            const step1 = new Step1Form(
                this.state.formData,
                this.campuses,
                this.ageGroups,
                this.handleFormSubmit.bind(this),
                this.state.selectedTemplate,
                this.baseUrl,
                this.groupDbFields
            );
            stepContainer.appendChild(step1.render());
            mainContent.appendChild(stepContainer);
        } else if (this.state.currentStep === 2 && this.state.createdGroupId) {
            const stepContainer = document.createElement('div');
            stepContainer.setAttribute('role', 'region');
            stepContainer.setAttribute('aria-labelledby', 'step-confirmation');
            
            const stepHeading = document.createElement('h2');
            stepHeading.id = 'step-confirmation';
            stepHeading.className = 'sr-only';
            stepHeading.textContent = 'Schritt 3: Bestätigung';
            stepContainer.appendChild(stepHeading);
            
            const step2 = new Step2Confirmation(
                this.state.createdGroupId,
                this.state.formData.groupName,
                this.baseUrl,
                this.handleCreateAnother.bind(this),
                async (template) => {
                    this.state.isLoading = true;
                    this.render();
                    try {
                        await TemplateStore.saveTemplate(template);
                        await this.loadTemplates();
                        this.state.error = 'Vorlage erfolgreich gespeichert!';
                    } catch (error) {
                        this.state.error = 'Fehler beim Speichern der Vorlage.';
                    }
                    this.state.isLoading = false;
                    this.render();
                }
            );
            stepContainer.appendChild(step2.render());
            mainContent.appendChild(stepContainer);
        }

        wrapper.appendChild(mainContent);
        this.container.appendChild(wrapper);

        // Add event listeners after DOM is rendered
        this.setupEventListeners();
    }

    /**
     * Setup event listeners after render
     */
    private setupEventListeners(): void {
        const settingsToggle = this.container.querySelector('#settings-toggle');
        if (settingsToggle) {
            settingsToggle.addEventListener('click', () => this.toggleSettingsPanel());
        }

        const approvalToggle = this.container.querySelector('#approval-workflow-toggle');
        if (approvalToggle) {
            approvalToggle.addEventListener('change', () => this.toggleApprovalWorkflow());
        }
    }

    /**
     * Render inline settings panel
     */
    private renderSettingsPanel(): HTMLElement {
        const panel = document.createElement('div');
        panel.className = 'settings-panel';
        panel.setAttribute('role', 'region');
        panel.setAttribute('aria-label', 'Einstellungen');
        panel.innerHTML = `
            <div class="settings-panel-header">
                <h3>Einstellungen</h3>
                <button type="button" class="btn btn-icon btn-sm" id="settings-close" aria-label="Einstellungen schließen">×</button>
            </div>
            <div class="settings-panel-body">
                <div class="settings-item">
                    <label class="toggle-label" for="approval-workflow-toggle">
                        <span class="toggle-text">
                            <strong>Genehmigungsworkflow</strong>
                            <span class="toggle-description">Wenn aktiviert, müssen Gruppenanfragen von einem Administrator genehmigt werden.</span>
                        </span>
                        <div class="toggle-switch">
                            <input 
                                type="checkbox" 
                                id="approval-workflow-toggle" 
                                ${this.approvalWorkflowEnabled ? 'checked' : ''}
                            />
                            <span class="toggle-slider"></span>
                        </div>
                    </label>
                </div>
            </div>
        `;

        // Add close button handler
        const closeBtn = panel.querySelector('#settings-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.toggleSettingsPanel());
        }

        return panel;
    }
}
