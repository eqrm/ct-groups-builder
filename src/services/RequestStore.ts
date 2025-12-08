/**
 * Request Store - Per-Group-Type Storage
 * 
 * Manages group creation requests for approval workflow.
 * Each group type has its own request category for permission isolation.
 * 
 * Category naming: "requests-{groupTypeName}" (e.g., "requests-eGroup")
 */

import type { GroupRequest, BulkOperationResult } from '../models/types';
import {
    getModule,
    getCustomDataCategory,
    createCustomDataCategory,
    getCustomDataValues,
    createCustomDataValue,
    updateCustomDataValue,
    getCustomDataCategories,
} from '../utils/kv-store';
import type { CustomModuleDataCategory } from '../utils/ct-types';
import { CategoryManager } from './CategoryManager';
import { churchtoolsClient } from '@churchtools/churchtools-client';

export class RequestStore {
    private categoryManager: CategoryManager;

    constructor(categoryManager: CategoryManager = new CategoryManager()) {
        this.categoryManager = categoryManager;
    }

    /**
     * Get or create a requests data category for a specific group type
     */
    private async getOrCreateCategory(groupTypeId: number, groupTypeName: string): Promise<CustomModuleDataCategory> {
        const categoryKey = this.categoryManager.getRequestCategoryName(groupTypeId, groupTypeName);
        let category = await getCustomDataCategory<GroupRequest>(categoryKey);

        if (!category) {
            const module = await getModule();
            category = await createCustomDataCategory({
                customModuleId: module.id,
                shorty: categoryKey,
                name: `Requests: ${groupTypeName}`,
                description: `Group creation requests for ${groupTypeName}`,
            });
            console.log(`Created requests category for ${groupTypeName}:`, category);
        }

        return category;
    }

    /**
     * Get group type name from group type ID
     */
    private async getGroupTypeName(groupTypeId: number): Promise<string> {
        try {
            const response = await churchtoolsClient.get('/grouptypes') as { data: any[] };
            const groupTypes = response.data || [];
            const groupType = groupTypes.find((gt: any) => gt.id === groupTypeId);
            return groupType?.name || `GroupType-${groupTypeId}`;
        } catch (error) {
            console.error(`Failed to fetch group type name for ID ${groupTypeId}:`, error);
            return `GroupType-${groupTypeId}`;
        }
    }

    /**
     * Generate a unique UUID for request
     */
    private generateUUID(): string {
        return `request_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Create a new group creation request
     */
    async createRequest(request: Omit<GroupRequest, 'id' | 'createdAt'>): Promise<GroupRequest> {
        if (!request.groupTypeId) {
            throw new Error('Request must have a groupTypeId');
        }

        try {
            const groupTypeName = await this.getGroupTypeName(request.groupTypeId);
            const category = await this.getOrCreateCategory(request.groupTypeId, groupTypeName);
            const now = new Date().toISOString();

            const requestData: GroupRequest = {
                ...request,
                id: this.generateUUID(),
                createdAt: now,
                status: request.status || 'pending',
            };

            const result = await createCustomDataValue({
                dataCategoryId: category.id,
                value: JSON.stringify(requestData),
            });

            return {
                ...requestData,
                valueId: (result as any).id,
            };
        } catch (error) {
            console.error('Failed to create request:', error);
            throw new Error(`Failed to create request: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Get requests for a specific group type or all requests, optionally filtered by status
     */
    async getRequests(groupTypeId?: number, status?: string): Promise<GroupRequest[]> {
        try {
            let allRequests: GroupRequest[] = [];

            if (groupTypeId) {
                // Get requests for specific group type
                const groupTypeName = await this.getGroupTypeName(groupTypeId);
                const category = await this.getOrCreateCategory(groupTypeId, groupTypeName);
                const values = await getCustomDataValues<GroupRequest>(category.id);
                allRequests = values.map(val => this.normalizeRequest(val));
            } else {
                // Get all requests across all group types
                const allCategories = await getCustomDataCategories<GroupRequest>();
                const requestCategories = allCategories.filter(cat => 
                    this.categoryManager.isRequestCategory(cat.shorty)
                );

                for (const category of requestCategories) {
                    try {
                        const values = await getCustomDataValues<GroupRequest>(category.id);
                        const requests = values.map(val => this.normalizeRequest(val));
                        allRequests.push(...requests);
                    } catch (error) {
                        console.log(`No read permission for request category ${category.shorty}`);
                    }
                }
            }

            // Filter by status if provided
            if (status) {
                allRequests = allRequests.filter(req => req.status === status);
            }

            // Sort by creation date (newest first)
            allRequests.sort((a, b) => 
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );

            return allRequests;
        } catch (error) {
            console.error('Failed to load requests:', error);
            return [];
        }
    }

    /**
     * Get a single request by ID
     */
    async getRequest(id: string, groupTypeId: number): Promise<GroupRequest | null> {
        try {
            const groupTypeName = await this.getGroupTypeName(groupTypeId);
            const category = await this.getOrCreateCategory(groupTypeId, groupTypeName);
            const values = await getCustomDataValues<GroupRequest>(category.id);
            const request = values.find(val => {
                const normalized = this.normalizeRequest(val);
                return normalized.id === id;
            });
            return request ? this.normalizeRequest(request) : null;
        } catch (error) {
            console.error('Failed to load request:', error);
            return null;
        }
    }

    /**
     * Update request status (approve/reject)
     */
    async updateRequestStatus(
        id: string,
        groupTypeId: number,
        status: 'approved' | 'rejected',
        processedBy: number,
        createdGroupId?: number
    ): Promise<void> {
        try {
            const existing = await this.getRequest(id, groupTypeId);
            if (!existing) {
                throw new Error(`Request with ID ${id} not found`);
            }

            const groupTypeName = await this.getGroupTypeName(groupTypeId);
            const category = await this.getOrCreateCategory(groupTypeId, groupTypeName);
            const now = new Date().toISOString();

            const updated: GroupRequest = {
                ...existing,
                status,
                processedBy,
                processedAt: now,
                createdGroupId,
            };

            const numericId = existing.valueId || existing.id;
            if (!numericId || !Number.isFinite(Number(numericId))) {
                throw new Error(`Cannot update request ${id}: missing numeric KV id`);
            }

            await updateCustomDataValue(
                category.id,
                Number(numericId),
                { value: JSON.stringify(updated) }
            );

            console.log(`Updated request ${id} status to ${status}`);
        } catch (error) {
            console.error('Failed to update request status:', error);
            throw new Error(`Failed to update request: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Get all requests submitted by a specific person
     */
    async getRequestsByRequester(requesterId: number): Promise<GroupRequest[]> {
        try {
            const allCategories = await getCustomDataCategories<GroupRequest>();
            const requestCategories = allCategories.filter(cat => 
                this.categoryManager.isRequestCategory(cat.shorty)
            );

            const requesterRequests: GroupRequest[] = [];

            for (const category of requestCategories) {
                try {
                    const values = await getCustomDataValues<GroupRequest>(category.id);
                    const requests = values
                        .map(val => this.normalizeRequest(val))
                        .filter(req => req.requesterId === requesterId);
                    requesterRequests.push(...requests);
                } catch (error) {
                    console.log(`No read permission for category ${category.shorty}`);
                }
            }

            // Sort by creation date (newest first)
            requesterRequests.sort((a, b) => 
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );

            return requesterRequests;
        } catch (error) {
            console.error('Failed to load requests by requester:', error);
            return [];
        }
    }

    /**
     * Bulk approve requests
     * Note: Only users with delete permission on request category can approve
     */
    async bulkApprove(requestIds: string[], processedBy: number): Promise<BulkOperationResult> {
        const result: BulkOperationResult = {
            succeeded: 0,
            failed: 0,
            errors: [],
        };

        for (const requestId of requestIds) {
            try {
                // Find the request across all group types
                const allCategories = await getCustomDataCategories<GroupRequest>();
                const requestCategories = allCategories.filter(cat => 
                    this.categoryManager.isRequestCategory(cat.shorty)
                );

                let found = false;
                for (const category of requestCategories) {
                    try {
                        const values = await getCustomDataValues<GroupRequest>(category.id);
                        const request = values.find(val => {
                            const normalized = this.normalizeRequest(val);
                            return normalized.id === requestId;
                        });

                        if (request) {
                            const normalized = this.normalizeRequest(request);
                            await this.updateRequestStatus(
                                requestId,
                                normalized.groupTypeId,
                                'approved',
                                processedBy
                            );
                            result.succeeded++;
                            found = true;
                            break;
                        }
                    } catch (error) {
                        // No permission or other error
                        continue;
                    }
                }

                if (!found) {
                    result.failed++;
                    result.errors.push({
                        requestId,
                        error: 'Request not found or no permission',
                    });
                }
            } catch (error) {
                result.failed++;
                result.errors.push({
                    requestId,
                    error: error instanceof Error ? error.message : 'Unknown error',
                });
            }
        }

        return result;
    }

    /**
     * Bulk reject requests
     * Note: Only users with delete permission on request category can reject
     */
    async bulkReject(requestIds: string[], processedBy: number): Promise<BulkOperationResult> {
        const result: BulkOperationResult = {
            succeeded: 0,
            failed: 0,
            errors: [],
        };

        for (const requestId of requestIds) {
            try {
                // Find the request across all group types
                const allCategories = await getCustomDataCategories<GroupRequest>();
                const requestCategories = allCategories.filter(cat => 
                    this.categoryManager.isRequestCategory(cat.shorty)
                );

                let found = false;
                for (const category of requestCategories) {
                    try {
                        const values = await getCustomDataValues<GroupRequest>(category.id);
                        const request = values.find(val => {
                            const normalized = this.normalizeRequest(val);
                            return normalized.id === requestId;
                        });

                        if (request) {
                            const normalized = this.normalizeRequest(request);
                            await this.updateRequestStatus(
                                requestId,
                                normalized.groupTypeId,
                                'rejected',
                                processedBy
                            );
                            result.succeeded++;
                            found = true;
                            break;
                        }
                    } catch (error) {
                        // No permission or other error
                        continue;
                    }
                }

                if (!found) {
                    result.failed++;
                    result.errors.push({
                        requestId,
                        error: 'Request not found or no permission',
                    });
                }
            } catch (error) {
                result.failed++;
                result.errors.push({
                    requestId,
                    error: error instanceof Error ? error.message : 'Unknown error',
                });
            }
        }

        return result;
    }

    /**
     * Normalize a request value from KV store
     */
    private normalizeRequest(val: any): GroupRequest {
        const valueId = val.valueId ?? (Number.isFinite(Number(val.id)) ? Number(val.id) : undefined);
        const parsedId = val.id;
        const requestId = (typeof parsedId === 'string' && parsedId.trim() !== '')
            ? parsedId
            : (valueId != null ? valueId.toString() : this.generateUUID());
        
        const { ...rest } = Object.fromEntries(
            Object.entries(val).filter(([key]) => !['dataCategoryId', 'sortKey', 'value', 'valueId'].includes(key))
        );
        
        return {
            id: requestId,
            valueId,
            ...rest,
        } as GroupRequest;
    }
}

// Singleton instance
export const requestStore = new RequestStore();
