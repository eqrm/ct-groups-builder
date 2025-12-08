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
            await this.loadMasterData();
            await this.loadTemplates();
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

        // Header
        const header = document.createElement('header');
        header.setAttribute('role', 'banner');
        header.innerHTML = `
            <h1 id="app-title">Groups Builder</h1>
            <p class="subtitle">Erstellen Sie einfach und schnell neue eGroups mit allen erforderlichen Einstellungen.</p>
        `;
        wrapper.appendChild(header);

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
    }
}
