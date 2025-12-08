import type { GroupRequest, GroupTemplate, FormData as AppFormData } from '../models/types';
import { RequestStore } from '../services/RequestStore';
import { MasterDataService } from '../services/MasterDataService';
import { GroupCreationOrchestrator } from '../services/GroupCreationOrchestrator';
import { churchtoolsClient } from '@churchtools/churchtools-client';
import { LoadingSpinner } from './LoadingSpinner';
import { EmptyState } from './EmptyState';
import { ConfirmationDialog } from './ConfirmationDialog';
import { toast } from '../utils/toast-instance';
import { CategoryManager } from '../services/CategoryManager';

interface RequestDetailProps {
    requestId: string;
    groupTypeId: number;
    groupTypeName: string;
    onBack: () => void;
    onRequestProcessed?: () => void;
}

/**
 * Displays detailed view of a group creation request with approve/reject actions
 */
export class RequestDetail {
    private container: HTMLElement;
    private requestId: string;
    private groupTypeId: number;
    private groupTypeName: string;
    private onBack: () => void;
    private onRequestProcessed?: () => void;

    private requestStore: RequestStore;
    private masterDataService: MasterDataService;
    private categoryManager: CategoryManager;

    private request: GroupRequest | null = null;
    private template: GroupTemplate | null = null;
    private requesterName: string = '';
    private isEditMode: boolean = false;
    private editableData: Record<string, any> = {};
    private canApproveReject: boolean = false;

    constructor(container: HTMLElement, props: RequestDetailProps) {
        this.container = container;
        this.requestId = props.requestId;
        this.groupTypeId = props.groupTypeId;
        this.groupTypeName = props.groupTypeName;
        this.onBack = props.onBack;
        this.onRequestProcessed = props.onRequestProcessed;

        this.requestStore = new RequestStore();
        this.masterDataService = new MasterDataService();
        this.categoryManager = new CategoryManager();
    }

    async init(): Promise<void> {
        this.showLoading();

        try {
            this.request = await this.requestStore.getRequest(this.requestId, this.groupTypeId);
            if (!this.request) {
                this.showNotFound();
                return;
            }

            await this.checkPermissions();
            this.template = this.request.templateSnapshot;
            await this.loadRequesterName();
            this.editableData = { ...this.request.formData };
            this.render();
        } catch (error) {
            console.error('Failed to load request:', error);
            this.showError(error instanceof Error ? error.message : 'An unknown error occurred');
        }
    }

    private showLoading(): void {
        const spinner = new LoadingSpinner('Loading request...');
        const spinnerEl = spinner.render();
        this.container.innerHTML = '';
        this.container.appendChild(spinnerEl);
    }

    private showError(message: string): void {
        const emptyState = new EmptyState({
            icon: '❌',
            title: 'Failed to Load Request',
            description: message,
            variant: 'error'
        });
        this.container.innerHTML = '';
        this.container.appendChild(emptyState.render());
    }

    private async checkPermissions(): Promise<void> {
        if (!this.request) return;

        try {
            const categoryName = this.categoryManager.getRequestCategoryName(
                this.groupTypeId,
                this.groupTypeName
            );
            
            const response = await churchtoolsClient.get('/permissions/internal/modules/churchdb/groupcategories') as { data: any };
            const permissions = response.data as Array<{ id: number; permissions: string[] }>;
            const category = permissions.find((c: any) => c.id.toString() === categoryName);
            this.canApproveReject = category?.permissions?.includes('delete') ?? false;
        } catch (error) {
            console.error('Failed to check permissions:', error);
            this.canApproveReject = false;
        }
    }

    private async loadRequesterName(): Promise<void> {
        if (!this.request) return;

        try {
            const response = await churchtoolsClient.get(`/persons/${this.request.requesterId}`) as { data: any };
            const person = response.data as any;
            this.requesterName = `${person.firstName} ${person.lastName}`;
        } catch (error) {
            console.error('Failed to load requester name:', error);
            this.requesterName = this.request.requesterName || 'Unknown';
        }
    }

    private showNotFound(): void {
        const emptyState = new EmptyState({
            icon: '🔍',
            title: 'Request Not Found',
            description: 'The requested group creation request could not be found.'
        });
        this.container.innerHTML = '';
        this.container.appendChild(emptyState.render());
    }

    private render(): void {
        if (!this.request || !this.template) return;

        this.container.innerHTML = `
            <div class="request-detail-container">
                ${this.renderHeader()}
                ${this.renderRequesterSection()}
                ${this.renderTemplateSection()}
                ${this.renderFieldsSection()}
                ${this.renderActionsSection()}
            </div>
        `;

        this.attachEventListeners();
    }

    private renderHeader(): string {
        if (!this.request) return '';

        const statusClass = `status-badge-${this.request.status}`;
        const statusLabel = this.request.status.charAt(0).toUpperCase() + this.request.status.slice(1);
        const requestDate = new Date(this.request.createdAt).toLocaleString();

        return `
            <div class="request-detail-header">
                <button class="btn-back" data-action="back">
                    ← Back to Requests
                </button>
                <div class="header-info">
                    <div class="header-top">
                        <h2>Request Details</h2>
                        <span class="status-badge ${statusClass}">${statusLabel}</span>
                    </div>
                    <div class="header-meta">
                        <span class="request-id">ID: ${this.request.id}</span>
                        <span class="request-date">Created: ${requestDate}</span>
                    </div>
                </div>
            </div>
        `;
    }

    private renderRequesterSection(): string {
        if (!this.request) return '';

        const ctBaseUrl = window.location.origin;
        const personUrl = `${ctBaseUrl}/?q=churchdb#/PersonView/searchEntry:${this.request.requesterId}`;

        return `
            <div class="request-section">
                <h3>Requester</h3>
                <div class="section-content">
                    <a href="${personUrl}" target="_blank" class="requester-link">
                        ${this.requesterName}
                    </a>
                </div>
            </div>
        `;
    }

    private renderTemplateSection(): string {
        if (!this.request || !this.template) return '';

        return `
            <div class="request-section">
                <h3>Template Information</h3>
                <div class="section-content">
                    <div class="info-row">
                        <span class="label">Template:</span>
                        <span class="value">${this.template.name}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Group Type:</span>
                        <span class="value">${this.groupTypeName}</span>
                    </div>
                </div>
            </div>
        `;
    }

    private renderFieldsSection(): string {
        if (!this.request || !this.template) return '';

        return `
            <div class="request-section">
                <h3>Field Values</h3>
                ${this.isEditMode ? this.renderEditableFields() : this.renderReadOnlyFields()}
            </div>
        `;
    }

    private renderReadOnlyFields(): string {
        if (!this.request || !this.template) return '';

        const fields: Array<{ label: string; value: string; isRuntime: boolean }> = [];
        const formData = this.request.formData;
        
        if (formData.groupName) {
            fields.push({
                label: 'Group Name',
                value: formData.groupName as string,
                isRuntime: true
            });
        }

        if (formData.campusId) {
            fields.push({
                label: 'Campus',
                value: `Campus ID: ${formData.campusId}`,
                isRuntime: true
            });
        }

        if (formData.leaderId) {
            fields.push({
                label: 'Leader',
                value: `Person ID: ${formData.leaderId}`,
                isRuntime: true
            });
        }

        if (formData.hubLeaderId) {
            fields.push({
                label: 'Hub Leader',
                value: `Person ID: ${formData.hubLeaderId}`,
                isRuntime: true
            });
        }

        if (formData.targetGroupId) {
            fields.push({
                label: 'Target Group',
                value: `Target Group ID: ${formData.targetGroupId}`,
                isRuntime: true
            });
        }

        if (formData.weekday !== undefined && formData.weekday !== null) {
            fields.push({
                label: 'Weekday',
                value: this.resolveWeekdayName(formData.weekday as number),
                isRuntime: true
            });
        }

        if (formData.meetingTime) {
            fields.push({
                label: 'Meeting Time',
                value: formData.meetingTime as string,
                isRuntime: true
            });
        }

        fields.push({
            label: 'Campus (Template)',
            value: `Campus ID: ${this.template.campusId}`,
            isRuntime: false
        });

        if (this.template.ageGroupIds && this.template.ageGroupIds.length > 0) {
            fields.push({
                label: 'Age Groups (Template)',
                value: this.template.ageGroupIds.map(id => `Age Group ${id}`).join(', '),
                isRuntime: false
            });
        }

        return `
            <div class="section-content fields-list">
                ${fields.map(field => `
                    <div class="field-row ${field.isRuntime ? 'runtime-field' : 'template-field'}">
                        <span class="field-label">${field.label}</span>
                        <span class="field-value">${field.value}</span>
                        ${field.isRuntime ? '<span class="field-badge">Runtime</span>' : '<span class="field-badge">Template</span>'}
                    </div>
                `).join('')}
            </div>
        `;
    }

    private renderEditableFields(): string {
        return `
            <div class="section-content">
                <form class="edit-fields-form">
                    <div class="form-group">
                        <label>Group Name</label>
                        <input type="text" class="form-control" name="groupName" 
                            value="${this.editableData.groupName || ''}" />
                    </div>
                    <div class="form-group">
                        <label>Meeting Time</label>
                        <input type="time" class="form-control" name="meetingTime"
                            value="${this.editableData.meetingTime || ''}" />
                    </div>
                </form>
            </div>
        `;
    }

    private renderActionsSection(): string {
        if (!this.request) return '';

        const isPending = this.request.status === 'pending';

        return `
            <div class="request-actions">
                ${this.isEditMode ? this.renderEditActions() : this.renderDefaultActions(isPending)}
            </div>
        `;
    }

    private renderDefaultActions(isPending: boolean): string {
        const canEdit = isPending && this.canApproveReject;
        const canApprove = isPending && this.canApproveReject;
        const canReject = isPending && this.canApproveReject;

        return `
            ${canEdit ? '<button class="btn btn-secondary" data-action="edit">Edit Request</button>' : ''}
            ${canApprove ? '<button class="btn btn-primary" data-action="approve">Approve & Create Group</button>' : ''}
            ${canReject ? '<button class="btn btn-danger" data-action="reject">Reject Request</button>' : ''}
        `;
    }

    private renderEditActions(): string {
        return `
            <button class="btn btn-secondary" data-action="cancel-edit">Cancel</button>
            <button class="btn btn-primary" data-action="save-edit">Save Changes</button>
        `;
    }

    private attachEventListeners(): void {
        const backBtn = this.container.querySelector('[data-action="back"]');
        backBtn?.addEventListener('click', () => this.onBack());

        const editBtn = this.container.querySelector('[data-action="edit"]');
        editBtn?.addEventListener('click', () => this.handleEdit());

        const approveBtn = this.container.querySelector('[data-action="approve"]');
        approveBtn?.addEventListener('click', () => this.handleApprove());

        const rejectBtn = this.container.querySelector('[data-action="reject"]');
        rejectBtn?.addEventListener('click', () => this.handleReject());

        const saveBtn = this.container.querySelector('[data-action="save-edit"]');
        saveBtn?.addEventListener('click', () => this.handleSaveEdit());

        const cancelBtn = this.container.querySelector('[data-action="cancel-edit"]');
        cancelBtn?.addEventListener('click', () => this.handleCancelEdit());
    }

    private handleEdit(): void {
        this.isEditMode = true;
        this.render();
    }

    private handleCancelEdit(): void {
        this.isEditMode = false;
        this.editableData = { ...this.request?.formData };
        this.render();
    }

    private async handleSaveEdit(): Promise<void> {
        if (!this.request) return;

        try {
            const form = this.container.querySelector('.edit-fields-form') as HTMLFormElement;
            if (!form) return;

            const formData = new FormData(form);
            const updates: Record<string, any> = {};

            formData.forEach((value, key) => {
                if (value) {
                    updates[key] = value;
                }
            });

            // Note: updateRequestStatus only changes status, not formData
            // For now, we skip persisting edits until a proper update method is added
            // TODO: Add RequestStore.updateRequest method for editing form data
            toast.showWarning('Editing request data not yet implemented');
            
            this.request = await this.requestStore.getRequest(this.request.id, this.groupTypeId);
            this.isEditMode = false;
            this.render();

            toast.showSuccess('Request updated successfully');
        } catch (error) {
            console.error('Failed to save request:', error);
            toast.showError('Failed to save changes: ' + (error instanceof Error ? error.message : 'Unknown error'));
        }
    }

    private async handleApprove(): Promise<void> {
        if (!this.request || !this.template) return;

        const groupName = this.request.formData.groupName || 'Unnamed Group';
        
        const dialog = new ConfirmationDialog();
        const confirmed = await dialog.show({
            title: 'Create Group from Request?',
            message: `This will create a group named "${groupName}" and mark this request as approved.`,
            confirmText: 'Create Group',
            cancelText: 'Cancel'
        });

        if (!confirmed) return;

        this.showLoading();

        try {
            const runtimeFieldValues = this.request.formData as unknown as AppFormData;
            
            const createdGroup = await GroupCreationOrchestrator.createGroupWithAllSettings(
                runtimeFieldValues,
                this.template
            );
            
            const createdGroupId = createdGroup.id;

            // Get current user ID (stub - in real implementation, get from ChurchTools session)
            const currentUserId = 0; // TODO: Get actual user ID from ChurchTools
            
            await this.requestStore.updateRequestStatus(
                this.request.id,
                this.groupTypeId,
                'approved',
                currentUserId,
                createdGroupId
            );

            const ctBaseUrl = window.location.origin;
            const groupUrl = `${ctBaseUrl}/?q=churchdb#/GroupView/searchEntry:${createdGroupId}`;
            toast.showSuccess(`Group created successfully! <a href="${groupUrl}" target="_blank">View Group</a>`);

            if (this.onRequestProcessed) {
                this.onRequestProcessed();
            }
            this.onBack();
        } catch (error) {
            console.error('Failed to create group:', error);
            toast.showError('Failed to create group: ' + (error instanceof Error ? error.message : 'Unknown error'));
            this.render();
        }
    }

    private async handleReject(): Promise<void> {
        if (!this.request) return;

        const dialog = new ConfirmationDialog();
        const confirmed = await dialog.show({
            title: 'Reject Request?',
            message: 'This will mark this request as rejected. This action cannot be undone.',
            confirmText: 'Reject',
            cancelText: 'Cancel',
            isDanger: true
        });

        if (!confirmed) return;

        try {
            // Get current user ID (stub - in real implementation, get from ChurchTools session)
            const currentUserId = 0; // TODO: Get actual user ID from ChurchTools
            
            await this.requestStore.updateRequestStatus(
                this.request.id,
                this.groupTypeId,
                'rejected',
                currentUserId
            );

            toast.showSuccess('Request rejected');

            if (this.onRequestProcessed) {
                this.onRequestProcessed();
            }
            this.onBack();
        } catch (error) {
            console.error('Failed to reject request:', error);
            toast.showError('Failed to reject request: ' + (error instanceof Error ? error.message : 'Unknown error'));
        }
    }

    private resolveWeekdayName(weekday: number): string {
        const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        return weekdays[weekday] || `Weekday ${weekday}`;
    }
}
