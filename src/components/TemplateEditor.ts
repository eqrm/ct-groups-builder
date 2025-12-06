/**
 * Template Editor Component - Create and edit group templates
 */

import type {
    GroupTemplate,
    Campus,
    AgeGroup,
    RuntimeField,
    GroupType,
    GroupTypeRole,
    GroupDbField,
    GroupFieldValue,
} from '../models/types';
import { SearchService, type SearchResult } from '../services/SearchService';
import { SearchModal } from './SearchModal';
import { GroupsService } from '../services/GroupsService';
import { GROUP_STATUS_OPTIONS, GROUP_CONFIG } from '../config/constants';
import { RolesService } from '../services/RolesService';

const ROLE_OPTIONS = [
    { value: 9, label: 'Leiter (9)' },
    { value: 73, label: 'Hub-Leiter (73)' },
    { value: 47, label: 'Reporting (47)' },
];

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
    private parentGroupId?: number;
    private runtimeFields: RuntimeField[];
    private groupTypeId?: number;
    private groupTypeRoles: GroupTypeRole[] = [];
    private baseUrl?: string;
    private groupNameCache = new Map<number, string>();
    private personNameCache = new Map<number, string>();
    private roleSelectEl?: HTMLSelectElement;
    private customFieldValues: Record<string, GroupFieldValue>;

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
        this.parentGroupId = template?.parentGroupId;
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
        this.baseUrl = baseUrl;
                this.customFieldValues = { ...(template?.groupFields || {}) };
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'template-editor';

        // Header
        const header = document.createElement('div');
        header.className = 'template-editor-header';
        header.innerHTML = `
            <h2>${this.template ? 'Vorlage bearbeiten' : 'Neue Vorlage erstellen'}</h2>
        `;
        container.appendChild(header);

        // Form
        const form = document.createElement('form');
        form.className = 'template-form';

        // Template Name
        form.appendChild(this.createFormGroup(
            'Vorlagenname',
            'name',
            'text',
            this.template?.name || '',
            true
        ));

        // Description
        form.appendChild(this.createFormGroup(
            'Beschreibung',
            'description',
            'textarea',
            this.template?.description || '',
            false
        ));

        // Naming Scheme Section
        const namingSection = document.createElement('div');
        namingSection.className = 'template-form-section';
        namingSection.innerHTML = '<h3>Namensschema</h3>';

        namingSection.appendChild(this.createFormGroup(
            'Präfix (z.B. "YG-")',
            'prefix',
            'text',
            this.template?.namingScheme.prefix || '',
            false
        ));

        namingSection.appendChild(this.createFormGroup(
            'Suffix (z.B. "-2025")',
            'suffix',
            'text',
            this.template?.namingScheme.suffix || '',
            false
        ));

        // Preview
        const preview = document.createElement('div');
        preview.className = 'template-preview';
        preview.innerHTML = `<strong>Vorschau:</strong> <span id="naming-preview">${this.getNamingPreview()}</span>`;
        namingSection.appendChild(preview);

        form.appendChild(namingSection);

        // Group Structure Section
        const structureSection = document.createElement('div');
        structureSection.className = 'template-form-section';
        structureSection.innerHTML = '<h3>Gruppenstruktur</h3>';

        // Group Type
        structureSection.appendChild(this.createSelectGroup(
            'Gruppentyp',
            'groupTypeId',
            this.groupTypes.map((gt) => ({ value: gt.id.toString(), label: gt.name })),
            this.groupTypeId ? this.groupTypeId.toString() : '',
            true
        ));

        // Campus
        structureSection.appendChild(this.createSelectGroup(
            'Campus',
            'campusId',
            this.campuses.map(c => ({ value: c.id.toString(), label: c.name })),
            this.template?.campusId?.toString() || '',
            true
        ));

        // Age Groups (Communities)
        const ageGroupsGroup = document.createElement('div');
        ageGroupsGroup.className = 'form-group';
        ageGroupsGroup.innerHTML = '<label>Communities</label>';

        const checkboxContainer = document.createElement('div');
        checkboxContainer.className = 'checkbox-group';
        this.ageGroups.forEach(ag => {
            const label = document.createElement('label');
            label.className = 'checkbox-label';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.name = `agegroup_${ag.id}`;
            checkbox.value = ag.id.toString();
            checkbox.checked = (this.template?.ageGroupIds || []).includes(ag.id);
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(ag.name));
            checkboxContainer.appendChild(label);
        });
        ageGroupsGroup.appendChild(checkboxContainer);
        structureSection.appendChild(ageGroupsGroup);

        // Parent Group (search)
        const parentGroup = document.createElement('div');
        parentGroup.className = 'form-group';
        parentGroup.innerHTML = `
            <label>Übergeordnete Gruppe (optional)</label>
            <div class="search-input-display">
                <input type="text" id="parent-group-search" placeholder="Gruppe auswählen" value="${this.parentGroupId ? `ID ${this.parentGroupId}` : ''}" autocomplete="off" readonly />
                <button type="button" class="btn btn-secondary" id="parent-group-open-modal">Suchen</button>
            </div>
            ${this.parentGroupId ? `<small class="text-muted">Aktuell: ID ${this.parentGroupId}</small>` : ''}
        `;
        structureSection.appendChild(parentGroup);

        // Child Groups (search + list)
        const childGroupsBlock = document.createElement('div');
        childGroupsBlock.className = 'form-group';
        childGroupsBlock.innerHTML = `
            <label>Untergeordnete Gruppen (optional)</label>
            <div class="search-input-display">
                <input type="text" id="child-group-search" placeholder="Gruppennamen suchen" autocomplete="off" readonly />
                <button type="button" class="btn btn-secondary" id="child-group-open-modal">Suchen</button>
            </div>
            <div id="child-group-list" class="badge-list"></div>
        `;
        structureSection.appendChild(childGroupsBlock);

        form.appendChild(structureSection);

            // Group Options Section
            const optionsSection = document.createElement('div');
            optionsSection.className = 'template-form-section';
            optionsSection.innerHTML = '<h3>Gruppen-Optionen</h3>';

            optionsSection.appendChild(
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
            optionsSection.appendChild(
                this.createSelectGroup(
                    'Wochentag',
                    'weekday',
                    weekdayOptions,
                    this.template?.weekday?.toString() ?? '',
                    false
                )
            );

            optionsSection.appendChild(
                this.createFormGroup(
                    'Uhrzeit (HH:MM)',
                    'meetingTime',
                    'time',
                    this.template?.meetingTime || '',
                    false
                )
            );

            optionsSection.appendChild(
                this.createSelectGroup(
                    'Status',
                    'groupStatusId',
                    GROUP_STATUS_OPTIONS.map(({ value, label }) => ({ value: value.toString(), label })),
                    (this.template?.groupStatusId ?? GROUP_CONFIG.GROUP_STATUS_ID).toString(),
                    true
                )
            );

            form.appendChild(optionsSection);

            // Additional group fields (dynamic dbfields)
            const customFieldsSection = this.renderCustomGroupFieldsSection();
            if (customFieldsSection) {
                form.appendChild(customFieldsSection);
            }

        // Fixed Members Section
        const fixedMembersSection = document.createElement('div');
        fixedMembersSection.className = 'template-form-section';
        fixedMembersSection.innerHTML = '<h3>Feste Mitglieder</h3>';

        const fixedMemberForm = document.createElement('div');
        fixedMemberForm.className = 'fixed-members-inline';

        const personInput = document.createElement('input');
        personInput.type = 'text';
        personInput.placeholder = 'Person suchen';
        personInput.autocomplete = 'off';
        personInput.readOnly = true;
        personInput.id = 'fixed-member-search';

        const personSearchRow = document.createElement('div');
        personSearchRow.className = 'search-input-display';

        const personSearchButton = document.createElement('button');
        personSearchButton.type = 'button';
        personSearchButton.className = 'btn btn-secondary';
        personSearchButton.textContent = 'Suchen';
        personSearchButton.id = 'fixed-member-open-modal';

        const roleSelect = document.createElement('select');
        this.roleSelectEl = roleSelect;

        const addMemberButton = document.createElement('button');
        addMemberButton.type = 'button';
        addMemberButton.className = 'btn btn-secondary';
        addMemberButton.textContent = 'Hinzufügen';
        addMemberButton.addEventListener('click', () => {
            const personId = parseInt(personInput.dataset.personId || '', 10);
            const personName = personInput.dataset.personName || '';
            const roleId = parseInt(roleSelect.value, 10);

            if (Number.isNaN(personId)) {
                alert('Bitte wählen Sie eine Person über die Suche aus.');
                return;
            }

            this.fixedMembers.push({
                personId,
                groupTypeRoleId: roleId,
                name: personName || undefined,
            });

            personInput.value = '';
            personInput.dataset.personId = '';
            personInput.dataset.personName = '';
            void this.renderFixedMembersList(fixedMembersList);
        });

        personSearchRow.appendChild(personInput);
        personSearchRow.appendChild(personSearchButton);

        fixedMemberForm.appendChild(personSearchRow);
        fixedMemberForm.appendChild(roleSelect);
        fixedMemberForm.appendChild(addMemberButton);
        fixedMembersSection.appendChild(fixedMemberForm);

        const fixedMembersList = document.createElement('div');
        fixedMembersList.className = 'fixed-members-list';
        void this.renderFixedMembersList(fixedMembersList);
        fixedMembersSection.appendChild(fixedMembersList);

        form.appendChild(fixedMembersSection);

        // Load roles for current group type and keep role select in sync
        void this.loadRolesForGroupType(this.groupTypeId, roleSelect, fixedMembersList);

        // Visibility Section
        const visibilitySection = document.createElement('div');
        visibilitySection.className = 'template-form-section';
        visibilitySection.innerHTML = '<h3>Sichtbarkeit</h3>';

        visibilitySection.appendChild(this.createSelectGroup(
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

        form.appendChild(visibilitySection);

        // Registration Settings Section
        const settingsSection = document.createElement('div');
        settingsSection.className = 'template-form-section';
        settingsSection.innerHTML = '<h3>Anmelde-Optionen (optional)</h3>';

        const settings = this.template?.settings || {
            allowChildRegistration: false,
            allowOtherRegistration: false,
            allowSameEmailRegistration: false,
            allowSpouseRegistration: false,
        };

        settingsSection.appendChild(this.createCheckboxGroup(
            'allowOtherRegistration',
            'Additional people may also be signed up',
            settings.allowOtherRegistration,
            'The person signing up may also sign up persons other than themselves.'
        ));

        settingsSection.appendChild(this.createCheckboxGroup(
            'allowSameEmailRegistration',
            'People with the same e-mail address',
            settings.allowSameEmailRegistration,
            'If several people are registered in ChurchTools with the same e-mail address, they can be signed up together.'
        ));

        settingsSection.appendChild(this.createCheckboxGroup(
            'allowSpouseRegistration',
            'Spouse',
            settings.allowSpouseRegistration,
            'If spouses are maintained in ChurchTools via relationships, they can also be signed up.'
        ));

        settingsSection.appendChild(this.createCheckboxGroup(
            'allowChildRegistration',
            'Your own children',
            settings.allowChildRegistration,
            'If children are maintained in ChurchTools via relationships, they may be registered until they reach the age of 16.'
        ));

        const signupConditions = this.template?.signupConditions || { canSignUpAsNewPerson: false };
        settingsSection.appendChild(this.createCheckboxGroup(
            'canSignUpAsNewPerson',
            'Any persons',
            signupConditions.canSignUpAsNewPerson,
            'Any other persons may also be signed up, provided they give their consent.'
        ));

        form.appendChild(settingsSection);

        // Runtime fields section
        const runtimeSection = document.createElement('div');
        runtimeSection.className = 'template-form-section';
        runtimeSection.innerHTML = '<h3>Felder bei Erstellung abfragen</h3>';

        const runtimeOptions: { field: RuntimeField; label: string }[] = [
            { field: 'groupName', label: 'Gruppenname' },
            { field: 'campusId', label: 'Campus' },
            { field: 'communityIds', label: 'Communities' },
            { field: 'leaderId', label: 'Leiter' },
            { field: 'hubLeaderId', label: 'Hub-Leiter' },
            { field: 'targetGroupId', label: 'Zielgruppe' },
            { field: 'weekday', label: 'Wochentag' },
            { field: 'meetingTime', label: 'Uhrzeit' },
            { field: 'groupStatusId', label: 'Status' },
        ];

        runtimeOptions.forEach((opt) => {
            const checkbox = document.createElement('div');
            checkbox.className = 'form-group checkbox';
            checkbox.innerHTML = `
                <label class="checkbox-label">
                    <input type="checkbox" name="runtime_${opt.field}" ${this.runtimeFields.includes(opt.field) ? 'checked' : ''} />
                    ${opt.label}
                </label>
            `;
            runtimeSection.appendChild(checkbox);
        });

        form.appendChild(runtimeSection);

        // Action Buttons
        const buttons = document.createElement('div');
        buttons.className = 'template-form-buttons';

        const saveButton = document.createElement('button');
        saveButton.type = 'button';
        saveButton.className = 'btn btn-primary';
        saveButton.textContent = this.template ? 'Aktualisieren' : 'Speichern';
        saveButton.addEventListener('click', () => this.handleSave(form));
        buttons.appendChild(saveButton);

        const cancelButton = document.createElement('button');
        cancelButton.type = 'button';
        cancelButton.className = 'btn btn-secondary';
        cancelButton.textContent = 'Abbrechen';
        cancelButton.addEventListener('click', () => this.onCancel());
        buttons.appendChild(cancelButton);

        if (this.onDelete && this.template?.id) {
            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'btn btn-danger';
            deleteButton.textContent = 'Löschen';
            deleteButton.addEventListener('click', () => {
                if (confirm('Möchten Sie diese Vorlage wirklich löschen?')) {
                    this.onDelete!(this.template!.id!);
                }
            });
            buttons.appendChild(deleteButton);
        }

        form.appendChild(buttons);
        container.appendChild(form);

        // Add event listeners for live preview
        const updatePreview = () => {
            const previewEl = form.querySelector('#naming-preview');
            if (previewEl) {
                previewEl.textContent = this.getNamingPreview(form);
            }
        };

        form.querySelectorAll('input[name="prefix"], input[name="suffix"]').forEach((input) => {
            input.addEventListener('input', updatePreview);
        });

        updatePreview();

        // React to group type changes to refresh roles
        const groupTypeSelect = form.querySelector('select[name="groupTypeId"]') as HTMLSelectElement | null;
        if (groupTypeSelect) {
            groupTypeSelect.addEventListener('change', (e) => {
                const value = (e.target as HTMLSelectElement).value;
                this.groupTypeId = value ? parseInt(value, 10) : undefined;
                void this.loadRolesForGroupType(this.groupTypeId, roleSelect, fixedMembersList);
            });
        }

        // Parent group search (modal)
        const parentSearch = form.querySelector('#parent-group-search') as HTMLInputElement;
        const parentBtn = form.querySelector('#parent-group-open-modal') as HTMLButtonElement;
        if (parentSearch && parentBtn) {
            const parentGroupLabel = parentSearch.closest('.form-group')?.querySelector('small.text-muted');
            const setParentDisplay = (id: number, name?: string) => {
                const label = name ? `${name} (ID ${id})` : `ID ${id}`;
                parentSearch.value = label;
                if (parentGroupLabel) {
                    parentGroupLabel.textContent = `Aktuell: ${label}`;
                }
            };

            const openParentModal = () => {
                this.openGroupModal('Übergeordnete Gruppe auswählen', (group: SearchResult) => {
                    this.parentGroupId = group.id;
                    this.groupNameCache.set(group.id, group.name);
                    setParentDisplay(group.id, group.name);
                });
            };

            // Hydrate existing parent name if known
            if (this.parentGroupId) {
                void this.resolveGroupName(this.parentGroupId).then((name) => setParentDisplay(this.parentGroupId as number, name));
            }

            parentSearch.addEventListener('click', openParentModal);
            parentSearch.addEventListener('keydown', (e: KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openParentModal();
                }
            });
            parentBtn.addEventListener('click', openParentModal);
        }

        // Child group search (modal)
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

        // Fixed member search
        const fixedMemberInput = form.querySelector('#fixed-member-search') as HTMLInputElement;
        const fixedMemberBtn = form.querySelector('#fixed-member-open-modal') as HTMLButtonElement;
        if (fixedMemberInput && fixedMemberBtn) {
            const openPersonModal = () => {
                this.openPersonModal('Mitglied auswählen', (person: SearchResult) => {
                    fixedMemberInput.value = `${person.name} (ID ${person.id})`;
                    fixedMemberInput.dataset.personId = person.id.toString();
                    fixedMemberInput.dataset.personName = person.name;
                    this.personNameCache.set(person.id, person.name);
                });
            };

            fixedMemberInput.addEventListener('click', openPersonModal);
            fixedMemberInput.addEventListener('keydown', (e: KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openPersonModal();
                }
            });
            fixedMemberBtn.addEventListener('click', openPersonModal);
        }

        // Runtime fields
        form.querySelectorAll('input[name^="runtime_"]').forEach((checkbox) => {
            checkbox.addEventListener('change', () => {
                const field = (checkbox as HTMLInputElement).name.replace('runtime_', '') as RuntimeField;
                if ((checkbox as HTMLInputElement).checked) {
                    if (!this.runtimeFields.includes(field)) {
                        this.runtimeFields.push(field);
                    }
                } else {
                    this.runtimeFields = this.runtimeFields.filter((f) => f !== field);
                }
            });
        });

        return container;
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
        group.appendChild(labelEl);

        const select = document.createElement('select');
        select.name = name;
        select.required = required;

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

    private createCheckboxGroup(name: string, label: string, checked: boolean, description?: string): HTMLElement {
        const group = document.createElement('div');
        group.className = 'form-group checkbox';

        const labelEl = document.createElement('label');
        labelEl.className = 'checkbox-label';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.name = name;
        checkbox.checked = checked;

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
            .filter((field) => field.createdByChurch === true || ALLOWED_SYSTEM_FIELDS.has(field.key) || (Array.isArray(field.options) && field.options.length > 0))
            .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    private renderCustomGroupFieldsSection(): HTMLElement | null {
        const fields = this.getVisibleGroupFields();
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
            input.addEventListener('change', () => this.setCustomFieldValue(field.key, input.checked));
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
            });
            return input;
        }

        if (type === 'textarea') {
            const textarea = document.createElement('textarea');
            textarea.value = typeof currentValue === 'string' ? currentValue : '';
            textarea.addEventListener('input', () => {
                const value = textarea.value;
                this.setCustomFieldValue(field.key, value === '' ? undefined : value);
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

    private openPersonModal(title: string, onSelect: (person: SearchResult) => void): void {
        const modal = new SearchModal({
            title,
            placeholder: 'Name oder ID eingeben',
            fetchResults: (query) => SearchService.searchPersons(query),
            baseUrl: this.baseUrl,
            onSelect: (person) => onSelect(person),
        });
        modal.open();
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

    private getNamingPreview(form?: HTMLFormElement): string {
        const prefixInput = form?.querySelector('input[name="prefix"]') as HTMLInputElement | null;
        const suffixInput = form?.querySelector('input[name="suffix"]') as HTMLInputElement | null;

        const prefix = prefixInput?.value ?? this.template?.namingScheme.prefix ?? '';
        const suffix = suffixInput?.value ?? this.template?.namingScheme.suffix ?? '';

        return `${prefix}[Gruppenname]${suffix}`;
    }

    private async renderFixedMembersList(listEl: HTMLElement): Promise<void> {
        listEl.innerHTML = '';

        if (this.fixedMembers.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'text-muted';
            empty.textContent = 'Keine festen Mitglieder hinzugefügt.';
            listEl.appendChild(empty);
            return;
        }

        const rows = await Promise.all(
            this.fixedMembers.map(async (member, index) => {
                const row = document.createElement('div');
                row.className = 'fixed-member-row';
                const roleLabel = this.getRoleLabel(member.groupTypeRoleId);
                const resolvedName = member.name || (await this.resolvePersonName(member.personId));
                const personLabel = resolvedName ? `${resolvedName} (ID ${member.personId})` : `Person ${member.personId}`;
                row.innerHTML = `${personLabel} – ${roleLabel}`;

                const removeBtn = document.createElement('button');
                removeBtn.type = 'button';
                removeBtn.className = 'btn btn-link';
                removeBtn.textContent = 'Entfernen';
                removeBtn.addEventListener('click', () => {
                    this.fixedMembers.splice(index, 1);
                    void this.renderFixedMembersList(listEl);
                });

                row.appendChild(removeBtn);
                return row;
            })
        );

        rows.forEach((row) => listEl.appendChild(row));
    }

    private async loadRolesForGroupType(groupTypeId?: number, roleSelect?: HTMLSelectElement, fixedMembersList?: HTMLElement): Promise<void> {
        this.groupTypeRoles = await RolesService.getRoles(groupTypeId);
        this.updateRoleSelectOptions(roleSelect ?? this.roleSelectEl);
        if (fixedMembersList) {
            void this.renderFixedMembersList(fixedMembersList);
        }
    }

    private updateRoleSelectOptions(selectEl?: HTMLSelectElement): void {
        if (!selectEl) return;
        const roles = this.groupTypeRoles.length > 0
            ? this.groupTypeRoles
            : ROLE_OPTIONS.map((r) => ({ id: r.value, name: r.label, groupTypeId: this.groupTypeId ?? 0 } as unknown as GroupTypeRole));
        selectEl.innerHTML = '';
        roles
            .sort((a, b) => (a.sortKey ?? a.id) - (b.sortKey ?? b.id))
            .forEach((role) => {
                const option = document.createElement('option');
                option.value = role.id.toString();
                option.textContent = `${role.name} (${role.id})`;
                selectEl.appendChild(option);
            });
    }

    private getRoleLabel(roleId: number): string {
        const role = this.groupTypeRoles.find((r) => r.id === roleId);
        if (role) return `${role.name} (${role.id})`;
        const fallback = ROLE_OPTIONS.find((r) => r.value === roleId);
        if (fallback) return `${fallback.label} (${fallback.value})`;
        return roleId.toString();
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

    private async resolvePersonName(id: number): Promise<string | undefined> {
        if (this.personNameCache.has(id)) return this.personNameCache.get(id);
        try {
            const results = await SearchService.searchPersons(id.toString());
            const match = results.find((r) => r.id === id) || results[0];
            const name = match?.name;
            if (name) this.personNameCache.set(id, name);
            return name;
        } catch (e) {
            console.warn(`Konnte Personennamen für ID ${id} nicht laden:`, e);
            return undefined;
        }
    }

    private handleSave(form: HTMLFormElement): void {
        if (!this.validateForm(form)) {
            alert('Bitte füllen Sie alle erforderlichen Felder aus.');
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

        const runtimeFields: RuntimeField[] = [];
        form.querySelectorAll('input[name^="runtime_"]').forEach((input) => {
            const cb = input as HTMLInputElement;
            if (cb.checked) {
                runtimeFields.push(cb.name.replace('runtime_', '') as RuntimeField);
            }
        });

        const template: GroupTemplate = {
            id: this.template?.id,
            name: formData.get('name') as string,
            description: (formData.get('description') as string) || undefined,
            namingScheme: {
                prefix: (formData.get('prefix') as string) || undefined,
                suffix: (formData.get('suffix') as string) || undefined,
            },
            parentGroupId: this.parentGroupId,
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
            runtimeFields,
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
            alert('Vorlagenname ist erforderlich.');
            return false;
        }

        if (!campusId) {
            alert('Campus ist erforderlich.');
            return false;
        }

        if (!hasAgeGroup) {
            alert('Mindestens eine Community muss ausgewählt werden.');
            return false;
        }

        return true;
    }
}
