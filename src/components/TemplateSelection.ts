/**
 * Template Selection Component - Allows users to choose a template or create from scratch
 */

import type { GroupTemplate, Campus, AgeGroup } from '../models/types';
import { getConfirmationDialog } from './ConfirmationDialog';
import { EmptyState } from './EmptyState';
import { toast } from '../utils/toast-instance';

export class TemplateSelection {
    private templates: GroupTemplate[];
    private campusLookup: Record<number, string>;
    private ageGroupLookup: Record<number, string>;
    private onSelectTemplate: (template: GroupTemplate) => void;
    private onCreateFromScratch: () => void;
    private onCreateTemplate: () => void;
    private onEditTemplate?: (template: GroupTemplate) => void;
    private onDeleteTemplate?: (templateId: string) => void;
    private searchQuery: string = '';
    private selectedCampusFilter: number | null = null;
    private campuses: Campus[];
    private searchDebounceId: number | null = null;
    private static readonly DEBOUNCE_DELAY = 300;

    constructor(
        templates: GroupTemplate[],
        campuses: Campus[],
        ageGroups: AgeGroup[],
        onSelectTemplate: (template: GroupTemplate) => void,
        onCreateFromScratch: () => void,
        onCreateTemplate: () => void,
        onEditTemplate?: (template: GroupTemplate) => void,
        onDeleteTemplate?: (templateId: string) => void
    ) {
        this.templates = templates;
        this.campuses = campuses;
        this.campusLookup = campuses.reduce<Record<number, string>>((acc, campus) => {
            acc[campus.id] = campus.name;
            return acc;
        }, {});
        this.ageGroupLookup = ageGroups.reduce<Record<number, string>>((acc, ag) => {
            acc[ag.id] = ag.name;
            return acc;
        }, {});
        this.onSelectTemplate = onSelectTemplate;
        this.onCreateFromScratch = onCreateFromScratch;
        this.onCreateTemplate = onCreateTemplate;
        this.onEditTemplate = onEditTemplate;
        this.onDeleteTemplate = onDeleteTemplate;
    }

    private getFilteredTemplates(): GroupTemplate[] {
        return this.templates.filter((template) => {
            // Search filter
            if (this.searchQuery) {
                const query = this.searchQuery.toLowerCase();
                const nameMatch = template.name.toLowerCase().includes(query);
                const descMatch = template.description?.toLowerCase().includes(query) || false;
                if (!nameMatch && !descMatch) return false;
            }

            // Campus filter
            if (this.selectedCampusFilter !== null && template.campusId !== this.selectedCampusFilter) {
                return false;
            }

            return true;
        });
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'template-selection';

        // Header
        const header = document.createElement('div');
        header.className = 'template-selection-header';
        header.innerHTML = `
            <h2>Wählen Sie eine Vorlage</h2>
            <p>Verwenden Sie eine gespeicherte Vorlage oder erstellen Sie eine neue Gruppe von Grund auf.</p>
        `;
        container.appendChild(header);

        // Search and filter section
        if (this.templates.length > 0) {
            const filterSection = this.createFilterSection();
            container.appendChild(filterSection);
        }

        // Templates List
        const filteredTemplates = this.getFilteredTemplates();
        if (filteredTemplates.length > 0) {
            const templatesList = document.createElement('div');
            templatesList.className = 'template-list';

            filteredTemplates.forEach((template) => {
                const card = this.createTemplateCard(template);
                templatesList.appendChild(card);
            });

            container.appendChild(templatesList);
        } else if (this.templates.length > 0) {
            // Show no results message when filters eliminate all templates
            const emptyState = new EmptyState({
                icon: '🔍',
                title: 'Keine Vorlagen gefunden',
                description: 'Keine Vorlage entspricht Ihren Suchkriterien',
            });
            container.appendChild(emptyState.render());
        } else {
            // Show empty state when no templates at all
            const emptyState = new EmptyState({
                icon: '📋',
                title: 'Keine Vorlagen verfügbar',
                description: 'Erstellen Sie Ihre erste Vorlage, um schneller Gruppen anzulegen',
                actionLabel: 'Neue Vorlage erstellen',
                onAction: () => this.onCreateTemplate(),
            });
            container.appendChild(emptyState.render());
        }

        // Create from Scratch Button
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'template-action-buttons';

        const createButton = document.createElement('button');
        createButton.className = 'btn btn-primary';
        createButton.textContent = 'Von Grund auf neu erstellen';
        createButton.addEventListener('click', () => this.onCreateFromScratch());

        const newTemplateButton = document.createElement('button');
        newTemplateButton.className = 'btn btn-secondary';
        newTemplateButton.textContent = 'Neue Vorlage erstellen';
        newTemplateButton.addEventListener('click', () => this.onCreateTemplate());

        const importButton = document.createElement('button');
        importButton.className = 'btn btn-outline-secondary';
        importButton.textContent = 'Vorlage importieren';
        importButton.addEventListener('click', () => this.showImportDialog());

        buttonContainer.appendChild(createButton);
        buttonContainer.appendChild(newTemplateButton);
        buttonContainer.appendChild(importButton);
        container.appendChild(buttonContainer);

        return container;
    }

    private createFilterSection(): HTMLElement {
        const section = document.createElement('div');
        section.className = 'template-filter-section';

        const searchContainer = document.createElement('div');
        searchContainer.className = 'template-search-container';

        const searchInput = document.createElement('input');
        searchInput.type = 'search';
        searchInput.className = 'template-search-input';
        searchInput.placeholder = 'Nach Vorlage suchen...';
        searchInput.value = this.searchQuery;
        searchInput.setAttribute('aria-label', 'Vorlagen durchsuchen');

        searchInput.addEventListener('input', (e) => {
            const value = (e.target as HTMLInputElement).value;
            // Debounce search input
            if (this.searchDebounceId !== null) {
                window.clearTimeout(this.searchDebounceId);
            }
            this.searchDebounceId = window.setTimeout(() => {
                this.searchQuery = value;
                this.updateTemplateDisplay(this.render());
                this.searchDebounceId = null;
            }, TemplateSelection.DEBOUNCE_DELAY);
        });

        searchContainer.appendChild(searchInput);

        // Campus filter
        const campusFilterContainer = document.createElement('div');
        campusFilterContainer.className = 'template-filter-container';

        const campusLabel = document.createElement('label');
        campusLabel.className = 'template-filter-label';
        campusLabel.textContent = 'Campus:';
        campusLabel.setAttribute('for', 'campus-filter-select');

        const campusSelect = document.createElement('select');
        campusSelect.id = 'campus-filter-select';
        campusSelect.className = 'template-filter-select';

        const allOption = document.createElement('option');
        allOption.value = '';
        allOption.textContent = 'Alle Campus';
        campusSelect.appendChild(allOption);

        this.campuses.forEach((campus) => {
            const option = document.createElement('option');
            option.value = String(campus.id);
            option.textContent = campus.name;
            if (this.selectedCampusFilter === campus.id) {
                option.selected = true;
            }
            campusSelect.appendChild(option);
        });

        campusSelect.addEventListener('change', (e) => {
            const value = (e.target as HTMLSelectElement).value;
            this.selectedCampusFilter = value ? parseInt(value, 10) : null;
            this.updateTemplateDisplay(this.render());
        });

        campusFilterContainer.appendChild(campusLabel);
        campusFilterContainer.appendChild(campusSelect);

        section.appendChild(searchContainer);
        section.appendChild(campusFilterContainer);

        return section;
    }

    private updateTemplateDisplay(newContainer: HTMLElement): void {
        const parent = document.querySelector('.template-selection');
        if (parent) {
            parent.replaceWith(newContainer);
        }
    }

    private createTemplateCard(template: GroupTemplate): HTMLElement {
        const card = document.createElement('div');
        card.className = 'template-card';

        const title = document.createElement('div');
        title.className = 'template-card-title';
        title.textContent = template.name;
        card.appendChild(title);

        if (template.description) {
            const description = document.createElement('div');
            description.className = 'template-card-description';
            description.textContent = template.description;
            card.appendChild(description);
        }

        const info = document.createElement('div');
        info.className = 'template-card-info';

        // Naming scheme preview
        if (template.namingScheme.prefix || template.namingScheme.suffix) {
            const namingPreview = document.createElement('div');
            namingPreview.className = 'template-info-item';
            const prefix = template.namingScheme.prefix || '';
            const suffix = template.namingScheme.suffix || '';
            namingPreview.innerHTML = `<strong>Namensschema:</strong> ${prefix}[Name]${suffix}`;
            info.appendChild(namingPreview);
        }

        // Communities count
        const communityNames = this.formatAgeGroups(template.ageGroupIds);
        const communitiesItem = document.createElement('div');
        communitiesItem.className = 'template-info-item';
        communitiesItem.innerHTML = `<strong>Communities:</strong> ${communityNames || 'Keine angegeben'}`;
        info.appendChild(communitiesItem);

        // Campus info
        const campusItem = document.createElement('div');
        campusItem.className = 'template-info-item';
        const campusName = this.campusLookup[template.campusId] ?? `Campus ID ${template.campusId}`;
        campusItem.innerHTML = `<strong>Campus:</strong> ${campusName}`;
        info.appendChild(campusItem);

        // Fixed members count
        if (template.fixedMembers && template.fixedMembers.length > 0) {
            const membersItem = document.createElement('div');
            membersItem.className = 'template-info-item';
            membersItem.innerHTML = `<strong>Feste Mitglieder:</strong> ${template.fixedMembers.length}`;
            info.appendChild(membersItem);
        }

        // Visibility
        const visibilityItem = document.createElement('div');
        visibilityItem.className = 'template-info-item';
        visibilityItem.innerHTML = `<strong>Sichtbarkeit:</strong> ${this.getVisibilityLabel(template.visibility)}`;
        info.appendChild(visibilityItem);

        card.appendChild(info);

        // Action buttons
        const buttons = document.createElement('div');
        buttons.className = 'template-card-buttons';

        const selectButton = document.createElement('button');
        selectButton.className = 'btn btn-success';
        selectButton.textContent = 'Auswählen';
        selectButton.addEventListener('click', () => this.onSelectTemplate(template));
        buttons.appendChild(selectButton);

        if (this.onEditTemplate) {
            const editButton = document.createElement('button');
            editButton.className = 'btn btn-secondary btn-sm';
            editButton.textContent = 'Bearbeiten';
            editButton.setAttribute('aria-label', `Vorlage "${template.name}" bearbeiten`);
            editButton.addEventListener('click', () => this.onEditTemplate!(template));
            buttons.appendChild(editButton);
        }

        // Duplicate button
        const duplicateButton = document.createElement('button');
        duplicateButton.className = 'btn btn-secondary btn-sm';
        duplicateButton.textContent = 'Duplizieren';
        duplicateButton.setAttribute('aria-label', `Vorlage "${template.name}" duplizieren`);
        duplicateButton.addEventListener('click', () => {
            this.duplicateTemplate(template);
        });
        buttons.appendChild(duplicateButton);

        // Export button
        const exportButton = document.createElement('button');
        exportButton.className = 'btn btn-outline-secondary btn-sm';
        exportButton.textContent = 'Exportieren';
        exportButton.setAttribute('aria-label', `Vorlage "${template.name}" exportieren`);
        exportButton.addEventListener('click', () => {
            this.exportTemplate(template);
        });
        buttons.appendChild(exportButton);

        if (this.onDeleteTemplate && template.id) {
            const deleteButton = document.createElement('button');
            deleteButton.className = 'btn btn-danger btn-sm';
            deleteButton.textContent = 'Löschen';
            deleteButton.setAttribute('aria-label', `Vorlage "${template.name}" löschen`);
            deleteButton.addEventListener('click', async () => {
                const confirmed = await getConfirmationDialog().show({
                    title: 'Vorlage löschen',
                    message: `Möchten Sie die Vorlage "${template.name}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`,
                    confirmText: 'Löschen',
                    cancelText: 'Abbrechen',
                    isDanger: true
                });
                if (confirmed) {
                    this.onDeleteTemplate!(template.id!);
                    toast.showSuccess('Vorlage erfolgreich gelöscht');
                }
            });
            buttons.appendChild(deleteButton);
        }

        card.appendChild(buttons);

        return card;
    }

    private duplicateTemplate(template: GroupTemplate): void {
        const newTemplate: GroupTemplate = {
            ...template,
            id: `${template.id}-copy-${Date.now()}`,
            name: `Kopie von ${template.name}`,
        };
        
        // Trigger template creation with duplicated data
        if (this.onEditTemplate) {
            this.onEditTemplate(newTemplate);
        }
        
        toast.showSuccess(`Vorlage "${template.name}" erfolgreich dupliziert`);
    }

    private exportTemplate(template: GroupTemplate): void {
        const dataStr = JSON.stringify(template, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        const timestamp = new Date().toISOString().split('T')[0];
        link.download = `template-${template.name.replace(/\s+/g, '-')}-${timestamp}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        toast.showSuccess(`Vorlage "${template.name}" erfolgreich exportiert`);
    }

    private showImportDialog(): void {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.addEventListener('change', (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const content = event.target?.result as string;
                    const importedTemplate = JSON.parse(content) as GroupTemplate;
                    
                    // Validate template structure
                    if (!importedTemplate.name || !importedTemplate.campusId) {
                        toast.showError('Ungültige Vorlagendatei: Name und Campus erforderlich');
                        return;
                    }

                    // Generate new ID for imported template
                    importedTemplate.id = `imported-${Date.now()}`;
                    
                    // Let parent handle the imported template
                    this.onEditTemplate?.(importedTemplate);
                    toast.showSuccess(`Vorlage "${importedTemplate.name}" erfolgreich importiert`);
                } catch (error) {
                    toast.showError('Fehler beim Importieren der Vorlage: Ungültiges JSON-Format');
                }
            };
            reader.readAsText(file);
        });

        input.click();
    }

    private formatAgeGroups(ageGroupIds: number[]): string {
        if (!ageGroupIds || ageGroupIds.length === 0) return '';
        const names = ageGroupIds.map((id) => this.ageGroupLookup[id] || `ID ${id}`);
        return names.join(', ');
    }

    private getVisibilityLabel(visibility: string): string {
        const labels: { [key: string]: string } = {
            public: 'Public',
            intern: 'Internal',
            restricted: 'Protected',
            hidden: 'Hidden',
        };
        return labels[visibility] || visibility;
    }
}
