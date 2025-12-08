/**
 * Template Selection Component - Allows users to choose a template or create from scratch
 */

import type { GroupTemplate, Campus, AgeGroup } from '../models/types';
import { getConfirmationDialog } from './ConfirmationDialog';
import { toast } from '../main';

export class TemplateSelection {
    private templates: GroupTemplate[];
    private campusLookup: Record<number, string>;
    private ageGroupLookup: Record<number, string>;
    private onSelectTemplate: (template: GroupTemplate) => void;
    private onCreateFromScratch: () => void;
    private onCreateTemplate: () => void;
    private onEditTemplate?: (template: GroupTemplate) => void;
    private onDeleteTemplate?: (templateId: string) => void;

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

        // Templates List
        if (this.templates.length > 0) {
            const templatesList = document.createElement('div');
            templatesList.className = 'template-list';

            this.templates.forEach((template) => {
                const card = this.createTemplateCard(template);
                templatesList.appendChild(card);
            });

            container.appendChild(templatesList);
        } else {
            const emptyState = document.createElement('div');
            emptyState.className = 'template-empty-state';
            emptyState.innerHTML = `
                <p>Keine Vorlagen verfügbar. Erstellen Sie eine neue Vorlage, indem Sie eine Gruppe von Grund auf erstellen und die Einstellungen speichern.</p>
            `;
            container.appendChild(emptyState);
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

        buttonContainer.appendChild(createButton);
        buttonContainer.appendChild(newTemplateButton);
        container.appendChild(buttonContainer);

        return container;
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
            editButton.className = 'btn btn-secondary';
            editButton.textContent = 'Bearbeiten';
            editButton.setAttribute('aria-label', `Vorlage "${template.name}" bearbeiten`);
            editButton.addEventListener('click', () => this.onEditTemplate!(template));
            buttons.appendChild(editButton);
        }

        if (this.onDeleteTemplate && template.id) {
            const deleteButton = document.createElement('button');
            deleteButton.className = 'btn btn-danger';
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
