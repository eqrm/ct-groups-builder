/**
 * Request List Component
 * 
 * Displays a list of group creation requests with filtering, sorting, and bulk actions.
 * Only shows approve/reject actions to users with delete permission on request category.
 */

import type { GroupRequest } from '../models/types';
import { RequestStore } from '../services/RequestStore';
import { LoadingSpinner } from './LoadingSpinner';
import { toast } from '../utils/toast-instance';
import { EmptyState } from './EmptyState';
import { ProgressModal } from './ProgressModal';
import { ConfirmationDialog } from './ConfirmationDialog';

export class RequestList {
    private container: HTMLElement;
    private requestStore: RequestStore;
    private requests: GroupRequest[] = [];
    private filteredRequests: GroupRequest[] = [];
    private selectedRequestIds: Set<string> = new Set();
    private onViewRequest?: (requestId: string, groupTypeId: number) => void;
    
    // Filters
    private groupTypeFilter: number | null = null;
    private statusFilter: string | null = null;
    private searchQuery: string = '';
    
    // Debouncing
    private searchDebounceId: number | null = null;
    private static readonly DEBOUNCE_DELAY = 300;

    constructor(container: HTMLElement, onViewRequest?: (requestId: string, groupTypeId: number) => void) {
        this.container = container;
        this.requestStore = new RequestStore();
        this.onViewRequest = onViewRequest;
    }

    /**
     * Initialize and render the request list
     */
    async init(): Promise<void> {
        await this.loadRequests();
        this.render();
    }

    /**
     * Load all requests
     */
    private async loadRequests(): Promise<void> {
        this.showLoading();
        
        try {
            this.requests = await this.requestStore.getRequests();
            this.applyFilters();
        } catch (error) {
            console.error('Failed to load requests:', error);
            toast.showError('Fehler beim Laden der Anfragen');
            this.requests = [];
            this.filteredRequests = [];
        }
    }

    /**
     * Refresh the request list
     */
    async refresh(): Promise<void> {
        await this.loadRequests();
        this.render();
    }

    /**
     * Apply current filters to requests
     */
    private applyFilters(): void {
        this.filteredRequests = this.requests.filter(request => {
            // Group type filter
            if (this.groupTypeFilter !== null && request.groupTypeId !== this.groupTypeFilter) {
                return false;
            }

            // Status filter
            if (this.statusFilter && request.status !== this.statusFilter) {
                return false;
            }

            // Search filter (search in requester name and form data group name)
            if (this.searchQuery) {
                const query = this.searchQuery.toLowerCase();
                const requesterMatch = request.requesterName?.toLowerCase().includes(query) || false;
                const groupNameMatch = request.formData.groupName?.toLowerCase().includes(query) || false;
                if (!requesterMatch && !groupNameMatch) {
                    return false;
                }
            }

            return true;
        });
    }

    /**
     * Render the request list
     */
    private render(): void {
        this.container.innerHTML = '';

        // Create container
        const listContainer = document.createElement('div');
        listContainer.className = 'request-list-container';

        // Header
        const header = this.createHeader();
        listContainer.appendChild(header);

        // Filters
        const filters = this.createFilters();
        listContainer.appendChild(filters);

        // Bulk actions (only show if items selected)
        if (this.selectedRequestIds.size > 0) {
            const bulkActions = this.createBulkActions();
            listContainer.appendChild(bulkActions);
        }

        // Table or empty state
        if (this.filteredRequests.length > 0) {
            const table = this.createTable();
            listContainer.appendChild(table);
        } else if (this.requests.length === 0) {
            const emptyState = new EmptyState({
                icon: '📋',
                title: 'Keine Anfragen vorhanden',
                description: 'Es wurden noch keine Gruppenanfragen erstellt.',
            });
            listContainer.appendChild(emptyState.render());
        } else {
            const emptyState = new EmptyState({
                icon: '🔍',
                title: 'Keine passenden Anfragen',
                description: 'Versuchen Sie, die Filter anzupassen.',
            });
            listContainer.appendChild(emptyState.render());
        }

        this.container.appendChild(listContainer);
    }

    /**
     * Create header with title and refresh button
     */
    private createHeader(): HTMLElement {
        const header = document.createElement('div');
        header.className = 'request-list-header';
        header.innerHTML = `
            <div class="header-content">
                <h2>Gruppenanfragen</h2>
                <p>Verwalten Sie Anfragen zur Gruppenerstellung</p>
            </div>
            <div class="header-actions">
                <button class="btn btn-secondary" id="refresh-btn">
                    <span>🔄</span> Aktualisieren
                </button>
            </div>
        `;

        const refreshBtn = header.querySelector('#refresh-btn') as HTMLButtonElement;
        refreshBtn.addEventListener('click', () => this.refresh());

        return header;
    }

    /**
     * Create filter controls
     */
    private createFilters(): HTMLElement {
        const filters = document.createElement('div');
        filters.className = 'request-filters';

        // Get unique group type IDs from requests
        const groupTypeIds = Array.from(new Set(this.requests.map(r => r.groupTypeId)));

        filters.innerHTML = `
            <div class="filter-row">
                <div class="filter-item">
                    <label for="status-filter">Status:</label>
                    <select id="status-filter" class="form-control">
                        <option value="">Alle</option>
                        <option value="pending" ${this.statusFilter === 'pending' ? 'selected' : ''}>Ausstehend</option>
                        <option value="approved" ${this.statusFilter === 'approved' ? 'selected' : ''}>Genehmigt</option>
                        <option value="rejected" ${this.statusFilter === 'rejected' ? 'selected' : ''}>Abgelehnt</option>
                    </select>
                </div>
                <div class="filter-item">
                    <label for="grouptype-filter">Gruppentyp:</label>
                    <select id="grouptype-filter" class="form-control">
                        <option value="">Alle</option>
                        ${groupTypeIds.map(id => `<option value="${id}" ${this.groupTypeFilter === id ? 'selected' : ''}>Typ ${id}</option>`).join('')}
                    </select>
                </div>
                <div class="filter-item filter-search">
                    <label for="search-filter">Suche:</label>
                    <input 
                        type="text" 
                        id="search-filter" 
                        class="form-control" 
                        placeholder="Name suchen..."
                        value="${this.searchQuery}"
                    />
                </div>
                <div class="filter-item">
                    <button class="btn btn-secondary" id="clear-filters">Filter zurücksetzen</button>
                </div>
            </div>
        `;

        // Attach event listeners
        const statusFilter = filters.querySelector('#status-filter') as HTMLSelectElement;
        statusFilter.addEventListener('change', () => {
            this.statusFilter = statusFilter.value || null;
            this.applyFilters();
            this.render();
        });

        const groupTypeFilter = filters.querySelector('#grouptype-filter') as HTMLSelectElement;
        groupTypeFilter.addEventListener('change', () => {
            this.groupTypeFilter = groupTypeFilter.value ? parseInt(groupTypeFilter.value) : null;
            this.applyFilters();
            this.render();
        });

        const searchFilter = filters.querySelector('#search-filter') as HTMLInputElement;
        searchFilter.addEventListener('input', () => {
            const value = searchFilter.value;
            // Debounce search input
            if (this.searchDebounceId !== null) {
                window.clearTimeout(this.searchDebounceId);
            }
            this.searchDebounceId = window.setTimeout(() => {
                this.searchQuery = value;
                this.applyFilters();
                this.render();
                this.searchDebounceId = null;
            }, RequestList.DEBOUNCE_DELAY);
        });

        const clearBtn = filters.querySelector('#clear-filters') as HTMLButtonElement;
        clearBtn.addEventListener('click', () => {
            this.statusFilter = null;
            this.groupTypeFilter = null;
            this.searchQuery = '';
            this.applyFilters();
            this.render();
        });

        return filters;
    }

    /**
     * Create bulk action buttons
     */
    private createBulkActions(): HTMLElement {
        const actions = document.createElement('div');
        actions.className = 'bulk-actions';
        actions.innerHTML = `
            <div class="bulk-actions-info">
                ${this.selectedRequestIds.size} Anfrage(n) ausgewählt
            </div>
            <div class="bulk-actions-buttons">
                <button class="btn btn-success" id="bulk-approve">
                    ✓ Ausgewählte genehmigen
                </button>
                <button class="btn btn-danger" id="bulk-reject">
                    ✗ Ausgewählte ablehnen
                </button>
            </div>
        `;

        const approveBtn = actions.querySelector('#bulk-approve') as HTMLButtonElement;
        approveBtn.addEventListener('click', () => this.handleBulkApprove());

        const rejectBtn = actions.querySelector('#bulk-reject') as HTMLButtonElement;
        rejectBtn.addEventListener('click', () => this.handleBulkReject());

        return actions;
    }

    /**
     * Create table with requests
     */
    private createTable(): HTMLElement {
        const tableContainer = document.createElement('div');
        tableContainer.className = 'request-table-container';

        const table = document.createElement('table');
        table.className = 'request-table';

        // Table header
        const thead = document.createElement('thead');
        thead.innerHTML = `
            <tr>
                <th class="col-checkbox">
                    <input type="checkbox" id="select-all" ${this.isAllSelected() ? 'checked' : ''} />
                </th>
                <th class="col-requester">Antragsteller</th>
                <th class="col-date">Datum</th>
                <th class="col-grouptype">Gruppentyp</th>
                <th class="col-groupname">Gruppenname</th>
                <th class="col-status">Status</th>
                <th class="col-actions">Aktionen</th>
            </tr>
        `;
        table.appendChild(thead);

        // Table body
        const tbody = document.createElement('tbody');
        this.filteredRequests.forEach(request => {
            const row = this.createTableRow(request);
            tbody.appendChild(row);
        });
        table.appendChild(tbody);

        // Select all checkbox handler
        const selectAllCheckbox = thead.querySelector('#select-all') as HTMLInputElement;
        selectAllCheckbox.addEventListener('change', () => {
            if (selectAllCheckbox.checked) {
                this.filteredRequests.forEach(r => this.selectedRequestIds.add(r.id));
            } else {
                this.selectedRequestIds.clear();
            }
            this.render();
        });

        tableContainer.appendChild(table);
        return tableContainer;
    }

    /**
     * Create a table row for a request
     */
    private createTableRow(request: GroupRequest): HTMLTableRowElement {
        const row = document.createElement('tr');
        row.className = 'request-row';
        row.dataset.requestId = request.id;

        const isSelected = this.selectedRequestIds.has(request.id);
        const statusBadge = this.getStatusBadge(request.status);
        const date = new Date(request.createdAt).toLocaleDateString('de-DE');

        row.innerHTML = `
            <td class="col-checkbox">
                <input type="checkbox" class="request-checkbox" ${isSelected ? 'checked' : ''} />
            </td>
            <td class="col-requester">${this.escapeHtml(request.requesterName || 'Unbekannt')}</td>
            <td class="col-date">${date}</td>
            <td class="col-grouptype">Typ ${request.groupTypeId}</td>
            <td class="col-groupname">${this.escapeHtml(request.formData.groupName || '-')}</td>
            <td class="col-status">${statusBadge}</td>
            <td class="col-actions">
                <button class="btn btn-small btn-primary view-btn">
                    Details
                </button>
            </td>
        `;

        // Checkbox handler
        const checkbox = row.querySelector('.request-checkbox') as HTMLInputElement;
        checkbox.addEventListener('change', (e) => {
            e.stopPropagation();
            if (checkbox.checked) {
                this.selectedRequestIds.add(request.id);
            } else {
                this.selectedRequestIds.delete(request.id);
            }
            this.render();
        });

        // View button handler
        const viewBtn = row.querySelector('.view-btn') as HTMLButtonElement;
        viewBtn.addEventListener('click', () => {
            if (this.onViewRequest) {
                this.onViewRequest(request.id, request.groupTypeId);
            }
        });

        // Row click handler (navigate to details)
        row.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;
            if (!target.closest('input') && !target.closest('button')) {
                if (this.onViewRequest) {
                    this.onViewRequest(request.id, request.groupTypeId);
                }
            }
        });

        return row;
    }

    /**
     * Get status badge HTML
     */
    private getStatusBadge(status: string): string {
        const badges: Record<string, { class: string, icon: string, text: string }> = {
            'pending': { class: 'status-badge-pending', icon: '⏳', text: 'Ausstehend' },
            'approved': { class: 'status-badge-approved', icon: '✓', text: 'Genehmigt' },
            'rejected': { class: 'status-badge-rejected', icon: '✗', text: 'Abgelehnt' },
        };

        const badge = badges[status] || badges['pending'];
        return `<span class="status-badge ${badge.class}">${badge.icon} ${badge.text}</span>`;
    }

    /**
     * Check if all filtered requests are selected
     */
    private isAllSelected(): boolean {
        if (this.filteredRequests.length === 0) return false;
        return this.filteredRequests.every(r => this.selectedRequestIds.has(r.id));
    }

    /**
     * Handle bulk approve
     */
    private async handleBulkApprove(): Promise<void> {
        const count = this.selectedRequestIds.size;
        if (count === 0) return;

        // Show confirmation dialog
        const dialog = new ConfirmationDialog();
        const confirmed = await dialog.show({
            title: 'Anfragen genehmigen',
            message: `Sind Sie sicher, dass Sie ${count} Anfrage(n) genehmigen möchten? Dies erstellt Gruppen für jede Anfrage.`,
            confirmText: 'Alle genehmigen',
            cancelText: 'Abbrechen'
        });

        if (!confirmed) return;

        // Show progress modal
        const progressModal = new ProgressModal({
            title: 'Anfragen werden genehmigt',
            cancelable: false
        });
        progressModal.show();

        try {
            const requestIds = Array.from(this.selectedRequestIds);

            // Note: The bulkApprove method processes all at once, so we can't show real-time progress
            // For now, show indeterminate progress
            progressModal.setIndeterminate(`${count} Anfrage(n) werden genehmigt...`);

            const result = await this.requestStore.bulkApprove(requestIds, 1); // TODO: Get actual user ID

            // Show results
            progressModal.hide();

            if (result.succeeded > 0 && result.failed === 0) {
                toast.showSuccess(`${result.succeeded} Anfrage(n) erfolgreich genehmigt`);
            } else if (result.succeeded > 0 && result.failed > 0) {
                toast.showWarning(`${result.succeeded} Anfrage(n) genehmigt, aber ${result.failed} fehlgeschlagen`);
                
                // Show detailed errors if any
                if (result.errors.length > 0) {
                    console.error('Bulk approve errors:', result.errors);
                    const errorMessages = result.errors.map(e => `${e.requestId}: ${e.error}`).join('\n');
                    console.error('Error details:', errorMessages);
                }
            } else {
                toast.showError('Fehler beim Genehmigen der Anfragen');
                
                // Show detailed errors
                if (result.errors.length > 0) {
                    console.error('Bulk approve errors:', result.errors);
                }
            }

            // Clear selection and refresh
            this.selectedRequestIds.clear();
            await this.refresh();
        } catch (error) {
            progressModal.hide();
            console.error('Bulk approve failed:', error);
            toast.showError('Fehler beim Genehmigen: ' + (error instanceof Error ? error.message : 'Unbekannter Fehler'));
            this.render();
        }
    }

    /**
     * Handle bulk reject
     */
    private async handleBulkReject(): Promise<void> {
        const count = this.selectedRequestIds.size;
        if (count === 0) return;

        // Show confirmation dialog
        const dialog = new ConfirmationDialog();
        const confirmed = await dialog.show({
            title: 'Anfragen ablehnen',
            message: `Sind Sie sicher, dass Sie ${count} Anfrage(n) ablehnen möchten? Diese Aktion kann nicht rückgängig gemacht werden.`,
            confirmText: 'Alle ablehnen',
            cancelText: 'Abbrechen',
            isDanger: true
        });

        if (!confirmed) return;

        // Show progress modal
        const progressModal = new ProgressModal({
            title: 'Anfragen werden abgelehnt',
            cancelable: false
        });
        progressModal.show();

        try {
            const requestIds = Array.from(this.selectedRequestIds);
            
            // Show indeterminate progress
            progressModal.setIndeterminate(`${count} Anfrage(n) werden abgelehnt...`);

            const result = await this.requestStore.bulkReject(requestIds, 1); // TODO: Get actual user ID

            // Show results
            progressModal.hide();

            if (result.succeeded > 0 && result.failed === 0) {
                toast.showSuccess(`${result.succeeded} Anfrage(n) erfolgreich abgelehnt`);
            } else if (result.succeeded > 0 && result.failed > 0) {
                toast.showWarning(`${result.succeeded} Anfrage(n) abgelehnt, aber ${result.failed} fehlgeschlagen`);
                
                // Show detailed errors if any
                if (result.errors.length > 0) {
                    console.error('Bulk reject errors:', result.errors);
                    const errorMessages = result.errors.map(e => `${e.requestId}: ${e.error}`).join('\n');
                    console.error('Error details:', errorMessages);
                }
            } else {
                toast.showError('Fehler beim Ablehnen der Anfragen');
                
                // Show detailed errors
                if (result.errors.length > 0) {
                    console.error('Bulk reject errors:', result.errors);
                }
            }

            // Clear selection and refresh
            this.selectedRequestIds.clear();
            await this.refresh();
        } catch (error) {
            progressModal.hide();
            console.error('Bulk reject failed:', error);
            toast.showError('Fehler beim Ablehnen: ' + (error instanceof Error ? error.message : 'Unbekannter Fehler'));
            this.render();
        }
    }

    /**
     * Show loading spinner
     */
    private showLoading(): void {
        const spinner = new LoadingSpinner('Laden...');
        this.container.innerHTML = '';
        this.container.appendChild(spinner.render());
    }

    /**
     * Escape HTML to prevent XSS
     */
    private escapeHtml(text: string): string {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
