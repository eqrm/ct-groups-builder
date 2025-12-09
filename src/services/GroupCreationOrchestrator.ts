/**
 * Orchestration service for the complete group creation workflow
 */

import { GroupsService } from './GroupsService';
import { GROUP_CONFIG } from '../config/constants';
import { MasterDataService } from './MasterDataService';
import type { FormData, Group, GroupTemplate, ProgressStatus } from '../models/types';

export class GroupCreationOrchestrator {
    /**
     * Execute the complete group creation workflow
     * @param formData Form data from Step 1
     * @param template Optional template to use for group configuration
     * @returns Created group object
     */
    static async createGroupWithAllSettings(
        formData: FormData,
        template?: GroupTemplate,
        onProgress?: (progress: ProgressStatus) => void
    ): Promise<Group> {
        let createdGroup: Group | null = null;

        const reportProgress = (value: number, message: string, extra?: Partial<ProgressStatus>): void => {
            if (!onProgress) return;
            onProgress({
                value,
                message,
                isIndeterminate: false,
                ...extra,
            });
        };

        try {
            reportProgress(5, 'Starte Gruppenerstellung...', {
                estimateText: 'Ca. 10 Sekunden',
            });

            // Apply naming scheme from template if available
            let groupName = formData.groupName;
            if (template?.namingScheme) {
                const prefix = template.namingScheme.prefix || '';
                const suffix = template.namingScheme.suffix || '';
                groupName = `${prefix}${formData.groupName}${suffix}`;
            }

            // Determine visibility - use template or default
            const visibility = template?.visibility || GROUP_CONFIG.VISIBILITY;

            // Determine campus - use form data if selected, otherwise template
            const campusId = formData.campusId ?? template?.campusId ?? null;
            if (campusId === null) {
                throw new Error('Kein Campus gewählt. Bitte wählen Sie einen Campus oder legen Sie ihn in der Vorlage fest.');
            }

            // Resolve group category and type dynamically if configured IDs are missing on this instance
            const resolvedGroupCategoryId = await this.resolveGroupCategoryId(template?.groupCategoryId ?? GROUP_CONFIG.GROUP_CATEGORY_ID);
            const resolvedGroupTypeId = await this.resolveGroupTypeId(template?.groupTypeId ?? GROUP_CONFIG.GROUP_TYPE_ID);

            // Determine age groups (communities) - merge template + form values, handle optional
            const mergedAgeGroupIds = Array.from(new Set([
                ...(template?.ageGroupIds || []),
                ...(template?.communityIds || []),
                ...(formData.communityIds || [])
            ])).filter((id): id is number => id !== null && id !== undefined);

            const targetGroupId = formData.targetGroupId ?? template?.targetGroupId ?? null;
            const weekday = formData.weekday ?? template?.weekday ?? null;
            const meetingTime = (formData.meetingTime || template?.meetingTime || '').trim();
            const meetingRhythmId = formData.meetingRhythmId ?? template?.meetingRhythmId ?? null;
            const groupStatusId = formData.groupStatusId ?? template?.groupStatusId ?? GROUP_CONFIG.GROUP_STATUS_ID;
            const customGroupFields = this.sanitizeCustomGroupFields({
                ...(template?.groupFields || {}),
                ...(formData.groupFields || {}),
            });

            // Determine parent groups - use template array or legacy single ID, fallback to default
            const parentGroupIds: number[] = (() => {
                // Prefer parentGroupIds array from template
                if (template?.parentGroupIds && template.parentGroupIds.length > 0) {
                    return [...template.parentGroupIds];
                }
                // Fallback to legacy parentGroupId
                if (template?.parentGroupId !== undefined) {
                    return [template.parentGroupId];
                }
                // Default from config
                return GROUP_CONFIG.DEFAULT_PARENT_GROUP_IDS || 
                       (GROUP_CONFIG.PARENT_GROUP_ID !== undefined ? [GROUP_CONFIG.PARENT_GROUP_ID] : []);
            })();

            // Determine child group IDs - use template or default, ensure numeric
            const flowGroupIds = (template?.childGroupIds && template.childGroupIds.length > 0
                ? template.childGroupIds
                : GROUP_CONFIG.FLOW_GROUP_IDS)
                .map((id) => Number(id))
                .filter((id) => Number.isFinite(id));

            // Step 1: Create the group
            console.log('Creating group...');
            createdGroup = await GroupsService.createGroup({
                campusId,
                force: true,
                groupCategoryId: resolvedGroupCategoryId,
                groupStatusId,
                groupTypeId: resolvedGroupTypeId,
                name: groupName,
                visibility,
                ageGroupIds: mergedAgeGroupIds,
                ...customGroupFields,
            });

            if (!createdGroup || typeof createdGroup.id !== 'number') {
                throw new Error('Gruppe konnte nicht angelegt werden (keine ID zurückgegeben).');
            }

            console.log('Group created with ID:', createdGroup.id);
            reportProgress(25, 'Gruppe erstellt. Übernehme Einstellungen...', {
                estimateText: 'Ca. 8 Sekunden',
            });

            // Step 2: Update group settings and communities
            console.log('Updating group settings and communities...');
            const settings = { ...GROUP_CONFIG.SETTINGS, ...(template?.settings || {}) };
            const signupConditions = { ...GROUP_CONFIG.SIGNUP_CONDITIONS, ...(template?.signupConditions || {}) };

            await GroupsService.updateGroup(createdGroup.id, {
                ageGroupIds: mergedAgeGroupIds,
                targetGroupId,
                weekday,
                meetingTime: meetingTime || null,
                id_meeting_rhythmus: meetingRhythmId ?? null,
                settings,
                signupConditions,
            });

            reportProgress(40, 'Einstellungen gespeichert. Füge Leiter hinzu...', {
                estimateText: 'Ca. 6 Sekunden',
            });

            // Step 3: Add leader
            if (formData.leaderId) {
                console.log('Adding leader...');
                await GroupsService.addGroupMember(createdGroup.id, formData.leaderId, {
                    groupMemberStatus: 'active',
                    groupTypeRoleId: GROUP_CONFIG.ROLES.LEADER,
                });
            }

            // Step 4: Add hub leader (if provided)
            if (formData.hubLeaderId) {
                console.log('Adding hub leader...');
                await GroupsService.addGroupMember(createdGroup.id, formData.hubLeaderId, {
                    groupMemberStatus: 'active',
                    groupTypeRoleId: GROUP_CONFIG.ROLES.HUB_LEADER,
                });
            }

            // Step 5: Add fixed members from template
            if (template?.fixedMembers && template.fixedMembers.length > 0) {
                console.log('Adding fixed members from template...');
                for (const member of template.fixedMembers) {
                    try {
                        await GroupsService.addGroupMember(createdGroup.id, member.personId, {
                            groupMemberStatus: 'active',
                            groupTypeRoleId: member.groupTypeRoleId,
                        });
                    } catch (error) {
                        console.warn(`Failed to add fixed member ${member.personId}:`, error);
                    }
                }
            }

            // Step 6: Add Ronnie Report
            console.log('Adding Ronnie Report...');
            try {
                await GroupsService.addGroupMember(
                    createdGroup.id,
                    GROUP_CONFIG.RONNIE_REPORT_PERSON_ID,
                    {
                        groupMemberStatus: 'active',
                        groupTypeRoleId: GROUP_CONFIG.ROLES.REPORTING,
                    }
                );
            } catch (error) {
                console.warn('Failed to add Ronnie Report:', error);
            }

            reportProgress(60, 'Leiter und Standardmitglieder hinzugefügt. Setze Beziehungen...', {
                estimateText: 'Ca. 4 Sekunden',
            });

            // Step 7: Set parent groups (can be multiple)
            console.log('Setting parent groups...');
            const parentSetFailures: number[] = [];
            for (const parentId of parentGroupIds) {
                try {
                    await GroupsService.setParentGroup(createdGroup.id, parentId);
                } catch (error) {
                    console.warn(`Failed to set parent group ${parentId}:`, error);
                    parentSetFailures.push(parentId);
                }
            }
            if (parentSetFailures.length > 0 && parentSetFailures.length === parentGroupIds.length) {
                // All parent assignments failed
                throw new Error(`Elterngruppen-Zuordnung fehlgeschlagen für alle Gruppen: ${parentSetFailures.join(', ')}`);
            } else if (parentSetFailures.length > 0) {
                // Some succeeded, some failed - warn but continue
                console.warn(`Some parent group assignments failed: ${parentSetFailures.join(', ')}`);
            }

            // Step 8: Set this group as parent for all Flow groups
            console.log('Setting this group as parent for Flow groups...');
            const parentFailures: number[] = [];
            for (const flowGroupId of flowGroupIds) {
                try {
                    await GroupsService.setParentGroup(flowGroupId, createdGroup.id);
                } catch (error) {
                    console.warn(`Failed to set parent for flow group ${flowGroupId}:`, error);
                    parentFailures.push(flowGroupId);
                }
            }
            if (parentFailures.length > 0) {
                throw new Error(`Eltern-Zuordnung fehlgeschlagen für Gruppen: ${parentFailures.join(', ')}`);
            }

            reportProgress(85, 'Gruppenbeziehungen konfiguriert. Schließe ab...', {
                estimateText: 'Ca. 2 Sekunden',
            });

            console.log('Group creation completed successfully!');
            reportProgress(100, 'Gruppenerstellung abgeschlossen.', {
                estimateText: 'Fertig',
            });
            return createdGroup;
        } catch (error) {
            console.error('Error in group creation workflow:', error);

            // If group was created but subsequent steps failed, inform the user
            if (createdGroup) {
                throw new Error(
                    `Group "${formData.groupName}" was created (ID: ${createdGroup.id}), but some settings could not be applied. Please complete the setup manually in ChurchTools. Error: ${error instanceof Error ? error.message : 'Unknown error'}`
                );
            }

            // If group creation itself failed
            throw new Error(
                `Failed to create group: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
        }
    }

    private static async resolveGroupCategoryId(preferredId?: number): Promise<number> {
        const categories = await MasterDataService.getGroupCategories();
        if (preferredId && categories.some((c) => c.id === preferredId)) return preferredId;
        if (categories.length > 0) return categories[0].id;
        if (preferredId && Number.isFinite(preferredId)) return preferredId;
        throw new Error('Keine Gruppenkategorie verfügbar. Bitte legen Sie eine Kategorie in ChurchTools an.');
    }

    private static async resolveGroupTypeId(preferredId?: number): Promise<number> {
        const types = await MasterDataService.getGroupTypes();
        if (preferredId && types.some((t) => t.id === preferredId)) return preferredId;
        if (types.length > 0) return types[0].id;
        if (preferredId && Number.isFinite(preferredId)) return preferredId;
        throw new Error('Kein Gruppentyp verfügbar. Bitte legen Sie einen Gruppentyp in ChurchTools an.');
    }

    private static sanitizeCustomGroupFields(fields?: Record<string, unknown>): Record<string, unknown> {
        if (!fields) return {};
        return Object.entries(fields).reduce<Record<string, unknown>>((acc, [key, value]) => {
            if (value === undefined || value === null) return acc;
            if (typeof value === 'string' && value.trim() === '') return acc;
            if (Array.isArray(value) && value.length === 0) return acc;
            acc[key] = value;
            return acc;
        }, {});
    }
}
