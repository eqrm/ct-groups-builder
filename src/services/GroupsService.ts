/**
 * Service for managing group-related API calls
 */

import { churchtoolsClient } from '@churchtools/churchtools-client';
import type {
    Group,
    GroupCreatePayload,
    GroupUpdatePayload,
    GroupMemberPayload,
} from '../models/types';

export class GroupsService {
    /**
     * Create a new group
     * @param payload Group creation data
     * @returns Created group object
     */
    static async createGroup(payload: GroupCreatePayload): Promise<Group> {
        try {
            const response = await churchtoolsClient.post('/groups', payload);
            // API sometimes returns the entity directly, sometimes nested under data/data
            const group = (response as any)?.data?.data ?? (response as any)?.data ?? response;

            if (!group || typeof group.id !== 'number') {
                throw new Error('Unexpected response while creating group (missing id).');
            }

            return group as Group;
        } catch (error) {
            console.error('Error creating group:', error);
            throw new Error('Failed to create group. Please check your permissions and try again.');
        }
    }

    /**
     * Update group settings
     * @param groupId Group ID
     * @param payload Update data
     */
    static async updateGroup(groupId: number, payload: GroupUpdatePayload): Promise<void> {
        try {
            await churchtoolsClient.patch(`/groups/${groupId}`, payload);
        } catch (error) {
            console.error('Error updating group:', error);
            throw new Error('Failed to update group settings.');
        }
    }

    /**
     * Add or update a group member with a specific role
     * @param groupId Group ID
     * @param personId Person ID
     * @param payload Member data including role
     */
    static async addGroupMember(
        groupId: number,
        personId: number,
        payload: GroupMemberPayload
    ): Promise<void> {
        try {
            // ChurchTools API expects POST to add members with personId in payload
            await churchtoolsClient.post(`/groups/${groupId}/members`, {
                personId: personId,
                groupTypeRoleId: payload.groupTypeRoleId,
                comment: null,
            });
        } catch (error) {
            console.error('Error adding group member:', error);
            throw new Error(`Failed to add member with ID ${personId} to group.`);
        }
    }

    /**
     * Set a parent group relationship
     * @param groupId Child group ID
     * @param parentGroupId Parent group ID
     */
    static async setParentGroup(groupId: number, parentGroupId: number): Promise<void> {
        try {
            await churchtoolsClient.put(`/groups/${groupId}/parents/${parentGroupId}`, {});
        } catch (error) {
            console.error('Error setting parent group:', error);
            throw new Error(`Failed to set parent group relationship.`);
        }
    }

    /**
     * Get group details by ID
     * @param groupId Group ID
     * @returns Group object
     */
    static async getGroup(groupId: number): Promise<Group> {
        try {
            const response = await churchtoolsClient.get(`/groups/${groupId}`);
            const group = (response as any)?.data?.data ?? (response as any)?.data ?? response;

            if (!group || typeof group.id !== 'number') {
                throw new Error('Unexpected response while fetching group.');
            }

            return group as Group;
        } catch (error) {
            console.error('Error fetching group:', error);
            throw new Error('Failed to load group details.');
        }
    }
}
