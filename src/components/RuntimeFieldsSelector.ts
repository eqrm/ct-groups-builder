/**
 * Runtime Fields Selector Component
 * Allows selecting which fields should be entered at group creation time
 */

import type { RuntimeField } from '../models/types';

interface RuntimeFieldOption {
    field: RuntimeField;
    label: string;
    category: string;
}

interface RuntimeFieldsSelectorOptions {
    selectedFields: RuntimeField[];
    onChange: (fields: RuntimeField[]) => void;
}

const RUNTIME_FIELD_OPTIONS: RuntimeFieldOption[] = [
    { field: 'groupName', label: 'Gruppenname', category: 'Basic Info' },
    { field: 'campusId', label: 'Campus', category: 'Basic Info' },
    { field: 'communityIds', label: 'Communities', category: 'Basic Info' },
    { field: 'groupStatusId', label: 'Status', category: 'Basic Info' },
    { field: 'leaderId', label: 'Leiter', category: 'Leaders' },
    { field: 'hubLeaderId', label: 'Hub-Leiter', category: 'Leaders' },
    { field: 'targetGroupId', label: 'Zielgruppe', category: 'Groups' },
    { field: 'weekday', label: 'Wochentag', category: 'Settings' },
    { field: 'meetingTime', label: 'Uhrzeit', category: 'Settings' },
];

/**
 * Component for selecting runtime fields with grouped categories
 */
export class RuntimeFieldsSelector {
    private container: HTMLElement;
    private options: RuntimeFieldsSelectorOptions;
    private selectedFields: RuntimeField[];

    constructor(container: HTMLElement, options: RuntimeFieldsSelectorOptions) {
        this.container = container;
        this.options = options;
        this.selectedFields = [...options.selectedFields];
    }

    init(): void {
        this.render();
    }

    /**
     * Get currently selected fields
     */
    getSelectedFields(): RuntimeField[] {
        return [...this.selectedFields];
    }

    /**
     * Set selected fields programmatically
     */
    setSelectedFields(fields: RuntimeField[]): void {
        this.selectedFields = [...fields];
        this.render();
    }

    private render(): void {
        this.container.innerHTML = '';
        this.container.className = 'runtime-fields-selector';

        // Header
        const header = document.createElement('h3');
        header.textContent = 'Felder bei Erstellung abfragen';
        this.container.appendChild(header);

        // Helper text
        const helperText = document.createElement('p');
        helperText.className = 'text-helper mb-md';
        helperText.textContent = 'Wählen Sie aus, welche Felder bei der Gruppenerstellung eingegeben werden sollen. Nicht ausgewählte Felder verwenden die Werte aus der Vorlage.';
        this.container.appendChild(helperText);

        // Group fields by category
        const categories = this.groupByCategory();

        categories.forEach(({ category, fields }) => {
            const categorySection = document.createElement('div');
            categorySection.className = 'runtime-fields-category';

            // Category header with select all/none buttons
            const categoryHeader = document.createElement('div');
            categoryHeader.className = 'runtime-fields-category-header';

            const categoryTitle = document.createElement('h4');
            categoryTitle.textContent = category;
            categoryHeader.appendChild(categoryTitle);

            const categoryActions = document.createElement('div');
            categoryActions.className = 'runtime-fields-category-actions';

            const selectAllBtn = document.createElement('button');
            selectAllBtn.type = 'button';
            selectAllBtn.className = 'btn btn-link btn-sm';
            selectAllBtn.textContent = 'Alle';
            selectAllBtn.addEventListener('click', () => this.selectAllInCategory(fields, true));

            const deselectAllBtn = document.createElement('button');
            deselectAllBtn.type = 'button';
            deselectAllBtn.className = 'btn btn-link btn-sm';
            deselectAllBtn.textContent = 'Keine';
            deselectAllBtn.addEventListener('click', () => this.selectAllInCategory(fields, false));

            categoryActions.appendChild(selectAllBtn);
            categoryActions.appendChild(deselectAllBtn);
            categoryHeader.appendChild(categoryActions);

            categorySection.appendChild(categoryHeader);

            // Category fields
            const fieldsContainer = document.createElement('div');
            fieldsContainer.className = 'runtime-fields-list';

            fields.forEach((opt) => {
                const checkbox = document.createElement('div');
                checkbox.className = 'form-group checkbox';

                const label = document.createElement('label');
                label.className = 'checkbox-label';

                const input = document.createElement('input');
                input.type = 'checkbox';
                input.name = `runtime_${opt.field}`;
                input.checked = this.selectedFields.includes(opt.field);
                input.addEventListener('change', () => this.handleFieldChange(opt.field, input.checked));

                label.appendChild(input);
                label.appendChild(document.createTextNode(opt.label));
                checkbox.appendChild(label);
                fieldsContainer.appendChild(checkbox);
            });

            categorySection.appendChild(fieldsContainer);
            this.container.appendChild(categorySection);
        });
    }

    private groupByCategory(): Array<{ category: string; fields: RuntimeFieldOption[] }> {
        const grouped = new Map<string, RuntimeFieldOption[]>();

        RUNTIME_FIELD_OPTIONS.forEach((opt) => {
            if (!grouped.has(opt.category)) {
                grouped.set(opt.category, []);
            }
            grouped.get(opt.category)!.push(opt);
        });

        return Array.from(grouped.entries()).map(([category, fields]) => ({
            category,
            fields,
        }));
    }

    private handleFieldChange(field: RuntimeField, checked: boolean): void {
        if (checked) {
            if (!this.selectedFields.includes(field)) {
                this.selectedFields.push(field);
            }
        } else {
            this.selectedFields = this.selectedFields.filter((f) => f !== field);
        }
        this.options.onChange(this.selectedFields);
    }

    private selectAllInCategory(fields: RuntimeFieldOption[], select: boolean): void {
        fields.forEach((opt) => {
            if (select) {
                if (!this.selectedFields.includes(opt.field)) {
                    this.selectedFields.push(opt.field);
                }
            } else {
                this.selectedFields = this.selectedFields.filter((f) => f !== opt.field);
            }
        });
        this.render();
        this.options.onChange(this.selectedFields);
    }
}
