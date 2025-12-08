/**
 * Fixed Members Editor Component
 * Manages the list of fixed members with roles for a group template
 */

import type { GroupTypeRole } from '../models/types';
import { SearchService } from '../services/SearchService';
import { SearchModal } from './SearchModal';
import { RolesService } from '../services/RolesService';
import { toast } from '../utils/toast-instance';

export interface FixedMember {
    personId: number;
    groupTypeRoleId: number;
    name?: string;
}

interface FixedMembersEditorOptions {
    members: FixedMember[];
    groupTypeId?: number;
    onChange: (members: FixedMember[]) => void;
}

const FALLBACK_ROLE_OPTIONS = [
    { id: 9, name: 'Leiter', sortKey: 1, groupTypeId: 0 },
    { id: 73, name: 'Hub-Leiter', sortKey: 2, groupTypeId: 0 },
    { id: 47, name: 'Reporting', sortKey: 3, groupTypeId: 0 },
] as GroupTypeRole[];

/**
 * Component for editing fixed members with person search and role assignment
 */
export class FixedMembersEditor {
    private container: HTMLElement;
    private options: FixedMembersEditorOptions;
    private members: FixedMember[];
    private groupTypeRoles: GroupTypeRole[] = [];
    private roleSelectEl?: HTMLSelectElement;
    private personNameCache = new Map<number, string>();
    private memberListEl?: HTMLElement;
    private personInputEl?: HTMLInputElement;

    constructor(container: HTMLElement, options: FixedMembersEditorOptions) {
        this.container = container;
        this.options = options;
        this.members = [...options.members];
    }

    async init(): Promise<void> {
        await this.loadRolesForGroupType(this.options.groupTypeId);
        this.render();
    }

    /**
     * Update the group type and reload roles
     */
    async setGroupType(groupTypeId?: number): Promise<void> {
        await this.loadRolesForGroupType(groupTypeId);
        this.updateRoleSelectOptions();
        await this.renderMembersList();
    }

    /**
     * Get current members
     */
    getMembers(): FixedMember[] {
        return [...this.members];
    }

    /**
     * Set members programmatically
     */
    setMembers(members: FixedMember[]): void {
        this.members = [...members];
        void this.renderMembersList();
    }

    private render(): void {
        this.container.innerHTML = '';
        this.container.className = 'fixed-members-editor';

        // Create header
        const header = document.createElement('h3');
        header.textContent = 'Feste Mitglieder';
        this.container.appendChild(header);

        // Create add member form
        const form = document.createElement('div');
        form.className = 'fixed-members-inline';

        // Person search input
        const personInput = document.createElement('input');
        personInput.type = 'text';
        personInput.placeholder = 'Person suchen';
        personInput.autocomplete = 'off';
        personInput.readOnly = true;
        personInput.id = 'fixed-member-search';
        this.personInputEl = personInput;

        const personSearchRow = document.createElement('div');
        personSearchRow.className = 'search-input-display';

        const personSearchButton = document.createElement('button');
        personSearchButton.type = 'button';
        personSearchButton.className = 'btn btn-secondary';
        personSearchButton.textContent = 'Suchen';
        personSearchButton.addEventListener('click', () => this.openPersonSearch());

        personSearchRow.appendChild(personInput);
        personSearchRow.appendChild(personSearchButton);

        // Role select
        const roleSelect = document.createElement('select');
        this.roleSelectEl = roleSelect;
        this.updateRoleSelectOptions();

        // Add button
        const addMemberButton = document.createElement('button');
        addMemberButton.type = 'button';
        addMemberButton.className = 'btn btn-secondary';
        addMemberButton.textContent = 'Hinzufügen';
        addMemberButton.addEventListener('click', () => this.handleAddMember());

        form.appendChild(personSearchRow);
        form.appendChild(roleSelect);
        form.appendChild(addMemberButton);
        this.container.appendChild(form);

        // Create members list
        const membersList = document.createElement('div');
        membersList.className = 'fixed-members-list';
        this.memberListEl = membersList;
        void this.renderMembersList();
        this.container.appendChild(membersList);
    }

    private openPersonSearch(): void {
        const modal = new SearchModal({
            title: 'Person suchen',
            placeholder: 'Name eingeben...',
            fetchResults: (query: string) => SearchService.searchPersons(query),
            onSelect: (result) => {
                if (this.personInputEl) {
                    this.personInputEl.value = result.name;
                    this.personInputEl.dataset.personId = result.id.toString();
                    this.personInputEl.dataset.personName = result.name;
                }
                modal.close();
            },
        });
        modal.open();
    }

    private handleAddMember(): void {
        if (!this.personInputEl || !this.roleSelectEl) return;

        const personId = parseInt(this.personInputEl.dataset.personId || '', 10);
        const personName = this.personInputEl.dataset.personName || '';
        const roleId = parseInt(this.roleSelectEl.value, 10);

        if (Number.isNaN(personId)) {
            toast.showError('Bitte wählen Sie eine Person über die Suche aus.');
            return;
        }

        this.members.push({
            personId,
            groupTypeRoleId: roleId,
            name: personName || undefined,
        });

        // Clear input
        this.personInputEl.value = '';
        this.personInputEl.dataset.personId = '';
        this.personInputEl.dataset.personName = '';

        // Update UI and notify parent
        void this.renderMembersList();
        this.options.onChange(this.members);
    }

    private async renderMembersList(): Promise<void> {
        if (!this.memberListEl) return;

        this.memberListEl.innerHTML = '';

        if (this.members.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'text-muted';
            empty.textContent = 'Keine festen Mitglieder hinzugefügt.';
            this.memberListEl.appendChild(empty);
            return;
        }

        const rows = await Promise.all(
            this.members.map(async (member, index) => {
                const row = document.createElement('div');
                row.className = 'fixed-member-row';
                
                const roleLabel = this.getRoleLabel(member.groupTypeRoleId);
                const resolvedName = member.name || (await this.resolvePersonName(member.personId));
                const personLabel = resolvedName 
                    ? `${resolvedName} (ID ${member.personId})` 
                    : `Person ${member.personId}`;
                
                row.innerHTML = `${personLabel} – ${roleLabel}`;

                const removeBtn = document.createElement('button');
                removeBtn.type = 'button';
                removeBtn.className = 'btn btn-link';
                removeBtn.textContent = 'Entfernen';
                removeBtn.addEventListener('click', () => this.handleRemoveMember(index));

                row.appendChild(removeBtn);
                return row;
            })
        );

        rows.forEach((row) => this.memberListEl?.appendChild(row));
    }

    private handleRemoveMember(index: number): void {
        this.members.splice(index, 1);
        void this.renderMembersList();
        this.options.onChange(this.members);
    }

    private async loadRolesForGroupType(groupTypeId?: number): Promise<void> {
        this.groupTypeRoles = await RolesService.getRoles(groupTypeId);
    }

    private updateRoleSelectOptions(): void {
        if (!this.roleSelectEl) return;

        const roles = this.groupTypeRoles.length > 0 
            ? this.groupTypeRoles 
            : FALLBACK_ROLE_OPTIONS;

        this.roleSelectEl.innerHTML = '';
        roles
            .sort((a, b) => (a.sortKey ?? a.id) - (b.sortKey ?? b.id))
            .forEach((role) => {
                const option = document.createElement('option');
                option.value = role.id.toString();
                option.textContent = `${role.name} (${role.id})`;
                this.roleSelectEl?.appendChild(option);
            });
    }

    private getRoleLabel(roleId: number): string {
        const role = this.groupTypeRoles.find((r) => r.id === roleId);
        if (role) return `${role.name} (${role.id})`;
        
        const fallback = FALLBACK_ROLE_OPTIONS.find((r) => r.id === roleId);
        if (fallback) return `${fallback.name} (${fallback.id})`;
        
        return roleId.toString();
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
}
