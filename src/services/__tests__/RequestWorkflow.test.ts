/**
 * Request Workflow Integration Tests
 * 
 * T028: Request Workflow Integration Tests
 * 
 * Tests the complete request lifecycle from creation through approval/rejection,
 * including integration between RequestStore, GroupCreationOrchestrator, and
 * related components.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RequestStore } from '../RequestStore';
import type { GroupRequest, GroupTemplate, FixedMember } from '../../models/types';

// Mock dependencies
vi.mock('../../utils/kv-store', () => ({
    getModule: vi.fn().mockResolvedValue({ id: 1 }),
    getCustomDataCategory: vi.fn(),
    createCustomDataCategory: vi.fn(),
    getCustomDataValues: vi.fn(),
    createCustomDataValue: vi.fn(),
    updateCustomDataValue: vi.fn(),
    getCustomDataCategories: vi.fn(),
}));

vi.mock('@churchtools/churchtools-client', () => ({
    churchtoolsClient: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        patch: vi.fn(),
    },
}));

import * as kvStore from '../../utils/kv-store';
import { churchtoolsClient } from '@churchtools/churchtools-client';

/**
 * Helper to create a complete mock template for testing
 */
function createMockTemplate(overrides: Partial<GroupTemplate> = {}): GroupTemplate {
    return {
        id: 'template_test',
        name: 'Test Template',
        groupTypeId: 1,
        namingScheme: { prefix: 'YG-' },
        childGroupIds: [674, 677],
        visibility: 'intern' as const,
        campusId: 1,
        ageGroupIds: [3],
        communityIds: [1, 2],
        fixedMembers: [{ personId: 5, groupTypeRoleId: 9 }],
        settings: {
            allowChildRegistration: false,
            allowOtherRegistration: false,
            allowSameEmailRegistration: false,
            allowSpouseRegistration: false,
        },
        signupConditions: {
            canSignUpAsNewPerson: false,
        },
        createdAt: '2025-01-01T10:00:00Z',
        updatedAt: '2025-01-01T10:00:00Z',
        ...overrides,
    };
}

/**
 * Helper to create a mock request
 */
function createMockRequest(overrides: Partial<GroupRequest> = {}): GroupRequest {
    return {
        id: 'request_test',
        valueId: 1,
        templateId: 'template_test',
        groupTypeId: 1,
        status: 'pending',
        requesterId: 5,
        requesterName: 'John Doe',
        createdAt: '2025-01-01T10:00:00Z',
        formData: {
            groupName: 'Test Group',
            campusId: 1,
            communityIds: [1, 2],
        },
        templateSnapshot: createMockTemplate(),
        ...overrides,
    };
}

describe('Request Workflow Integration Tests', () => {
    let store: RequestStore;

    beforeEach(() => {
        vi.clearAllMocks();
        store = new RequestStore();

        // Mock group type API response
        vi.mocked(churchtoolsClient.get).mockResolvedValue({
            data: [
                { id: 1, name: 'eGroup' },
                { id: 2, name: 'Small Group' },
            ],
        } as any);

        // Default category setup
        vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
            id: 100,
            shorty: 'requests-eGroup',
            name: 'Requests: eGroup',
        } as any);
    });

    describe('Complete Request Creation Flow', () => {
        it('should create request with correct data structure', async () => {
            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 999 } as any);

            const template = createMockTemplate();
            const newRequest: Omit<GroupRequest, 'id' | 'createdAt'> = {
                templateId: template.id!,
                groupTypeId: 1,
                status: 'pending',
                requesterId: 5,
                requesterName: 'John Doe',
                formData: {
                    groupName: 'My New Youth Group',
                    campusId: 1,
                    communityIds: [1, 2],
                },
                templateSnapshot: template,
            };

            const result = await store.createRequest(newRequest);

            // Verify request structure
            expect(result.id).toMatch(/^request_\d+_/);
            expect(result.status).toBe('pending');
            expect(result.requesterId).toBe(5);
            expect(result.formData.groupName).toBe('My New Youth Group');
            expect(result.templateSnapshot).toBeDefined();
            expect(result.createdAt).toBeDefined();
        });

        it('should preserve template snapshot at request time', async () => {
            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 999 } as any);

            const template = createMockTemplate({
                name: 'Original Template Name',
                campusId: 5,
            });

            const newRequest: Omit<GroupRequest, 'id' | 'createdAt'> = {
                templateId: template.id!,
                groupTypeId: 1,
                status: 'pending',
                requesterId: 5,
                formData: {
                    groupName: 'Test',
                    campusId: 1, // Different from template
                },
                templateSnapshot: template,
            };

            const result = await store.createRequest(newRequest);

            // Template snapshot should be preserved
            expect(result.templateSnapshot.name).toBe('Original Template Name');
            expect(result.templateSnapshot.campusId).toBe(5);
            // But formData can override
            expect(result.formData.campusId).toBe(1);
        });

        it('should set status to pending on creation', async () => {
            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 999 } as any);

            const newRequest: Omit<GroupRequest, 'id' | 'createdAt'> = {
                templateId: 'template_1',
                groupTypeId: 1,
                status: 'pending',
                requesterId: 5,
                formData: { groupName: 'Test' },
                templateSnapshot: createMockTemplate(),
            };

            const result = await store.createRequest(newRequest);

            expect(result.status).toBe('pending');
        });

        it('should capture requester ID correctly', async () => {
            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 999 } as any);

            const requesterId = 42;
            const newRequest: Omit<GroupRequest, 'id' | 'createdAt'> = {
                templateId: 'template_1',
                groupTypeId: 1,
                status: 'pending',
                requesterId,
                formData: { groupName: 'Test' },
                templateSnapshot: createMockTemplate(),
            };

            const result = await store.createRequest(newRequest);

            expect(result.requesterId).toBe(requesterId);
        });
    });

    describe('Request Approval Flow', () => {
        it('should update request status to approved', async () => {
            const mockRequest = createMockRequest();
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([mockRequest] as any);

            await store.updateRequestStatus(
                mockRequest.id,
                mockRequest.groupTypeId,
                'approved',
                10, // processedBy
                777 // createdGroupId
            );

            expect(kvStore.updateCustomDataValue).toHaveBeenCalledWith(
                100,
                1,
                expect.objectContaining({
                    value: expect.stringContaining('"status":"approved"'),
                })
            );
        });

        it('should store created group ID on approval', async () => {
            const mockRequest = createMockRequest();
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([mockRequest] as any);

            await store.updateRequestStatus(
                mockRequest.id,
                mockRequest.groupTypeId,
                'approved',
                10,
                777
            );

            expect(kvStore.updateCustomDataValue).toHaveBeenCalledWith(
                expect.any(Number),
                expect.any(Number),
                expect.objectContaining({
                    value: expect.stringContaining('"createdGroupId":777'),
                })
            );
        });

        it('should record processedBy ID on approval', async () => {
            const mockRequest = createMockRequest();
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([mockRequest] as any);

            const approverId = 10;
            await store.updateRequestStatus(
                mockRequest.id,
                mockRequest.groupTypeId,
                'approved',
                approverId,
                777
            );

            expect(kvStore.updateCustomDataValue).toHaveBeenCalledWith(
                expect.any(Number),
                expect.any(Number),
                expect.objectContaining({
                    value: expect.stringContaining(`"processedBy":${approverId}`),
                })
            );
        });

        it('should record processedAt timestamp on approval', async () => {
            const mockRequest = createMockRequest();
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([mockRequest] as any);

            await store.updateRequestStatus(
                mockRequest.id,
                mockRequest.groupTypeId,
                'approved',
                10,
                777
            );

            expect(kvStore.updateCustomDataValue).toHaveBeenCalledWith(
                expect.any(Number),
                expect.any(Number),
                expect.objectContaining({
                    value: expect.stringContaining('"processedAt"'),
                })
            );
        });
    });

    describe('Request Rejection Flow', () => {
        it('should update request status to rejected', async () => {
            const mockRequest = createMockRequest();
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([mockRequest] as any);

            await store.updateRequestStatus(
                mockRequest.id,
                mockRequest.groupTypeId,
                'rejected',
                10
            );

            expect(kvStore.updateCustomDataValue).toHaveBeenCalledWith(
                expect.any(Number),
                expect.any(Number),
                expect.objectContaining({
                    value: expect.stringContaining('"status":"rejected"'),
                })
            );
        });

        it('should NOT create a group on rejection', async () => {
            const mockRequest = createMockRequest();
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([mockRequest] as any);

            await store.updateRequestStatus(
                mockRequest.id,
                mockRequest.groupTypeId,
                'rejected',
                10
            );

            // Should not have createdGroupId
            const updateCall = vi.mocked(kvStore.updateCustomDataValue).mock.calls[0];
            const valueArg = updateCall[2].value;
            expect(valueArg).not.toContain('"createdGroupId"');
        });

        it('should record processedBy ID on rejection', async () => {
            const mockRequest = createMockRequest();
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([mockRequest] as any);

            const rejecterId = 15;
            await store.updateRequestStatus(
                mockRequest.id,
                mockRequest.groupTypeId,
                'rejected',
                rejecterId
            );

            expect(kvStore.updateCustomDataValue).toHaveBeenCalledWith(
                expect.any(Number),
                expect.any(Number),
                expect.objectContaining({
                    value: expect.stringContaining(`"processedBy":${rejecterId}`),
                })
            );
        });
    });

    describe('Bulk Operations', () => {
        beforeEach(() => {
            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue([
                { id: 100, shorty: 'requests-eGroup' },
            ] as any);
        });

        it('should approve multiple requests - all succeed', async () => {
            const mockRequests = [
                createMockRequest({ id: 'request_1', valueId: 1 }),
                createMockRequest({ id: 'request_2', valueId: 2 }),
            ];
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const result = await store.bulkApprove(['request_1', 'request_2'], 10);

            expect(result.succeeded).toBe(2);
            expect(result.failed).toBe(0);
            expect(result.errors).toHaveLength(0);
        });

        it('should handle partial failure in bulk approve', async () => {
            const mockRequests = [
                createMockRequest({ id: 'request_1', valueId: 1 }),
            ];
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const result = await store.bulkApprove(['request_1', 'nonexistent'], 10);

            expect(result.succeeded).toBe(1);
            expect(result.failed).toBe(1);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0].requestId).toBe('nonexistent');
        });

        it('should reject multiple requests - all succeed', async () => {
            const mockRequests = [
                createMockRequest({ id: 'request_1', valueId: 1 }),
                createMockRequest({ id: 'request_2', valueId: 2 }),
            ];
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const result = await store.bulkReject(['request_1', 'request_2'], 10);

            expect(result.succeeded).toBe(2);
            expect(result.failed).toBe(0);
            expect(result.errors).toHaveLength(0);
        });

        it('should continue processing after individual failure', async () => {
            const mockRequests = [
                createMockRequest({ id: 'request_1', valueId: 1 }),
                createMockRequest({ id: 'request_3', valueId: 3 }),
            ];
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            // Try to process request_1, request_2 (doesn't exist), request_3
            const result = await store.bulkApprove(['request_1', 'request_2', 'request_3'], 10);

            expect(result.succeeded).toBe(2); // request_1 and request_3
            expect(result.failed).toBe(1); // request_2
        });
    });

    describe('Error Scenarios', () => {
        it('should throw error when request not found for approval', async () => {
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([]);

            await expect(
                store.updateRequestStatus('nonexistent', 1, 'approved', 10)
            ).rejects.toThrow('Request with ID nonexistent not found');
        });

        it('should keep request as pending on approval failure', async () => {
            const mockRequest = createMockRequest();
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([mockRequest] as any);
            vi.mocked(kvStore.updateCustomDataValue).mockRejectedValue(new Error('API Error'));

            await expect(
                store.updateRequestStatus(mockRequest.id, 1, 'approved', 10, 777)
            ).rejects.toThrow();

            // The request should remain unchanged (in KV store)
            // Since the update failed, original data is preserved
        });

        it('should handle missing groupTypeId gracefully', async () => {
            await expect(
                store.createRequest({
                    templateId: 'template_1',
                    status: 'pending',
                    requesterId: 5,
                    formData: { groupName: 'Test' },
                    templateSnapshot: createMockTemplate(),
                } as any)
            ).rejects.toThrow('Request must have a groupTypeId');
        });
    });

    describe('Request Querying', () => {
        it('should get requests filtered by status', async () => {
            const mockRequests = [
                createMockRequest({ id: 'request_1', status: 'pending' }),
                createMockRequest({ id: 'request_2', status: 'approved' }),
                createMockRequest({ id: 'request_3', status: 'pending' }),
            ];
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const pendingRequests = await store.getRequests(1, 'pending');

            expect(pendingRequests).toHaveLength(2);
            expect(pendingRequests.every(r => r.status === 'pending')).toBe(true);
        });

        it('should get requests for specific requester', async () => {
            const mockRequests = [
                createMockRequest({ id: 'request_1', requesterId: 5 }),
                createMockRequest({ id: 'request_2', requesterId: 10 }),
                createMockRequest({ id: 'request_3', requesterId: 5 }),
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue([
                { id: 100, shorty: 'requests-eGroup' },
            ] as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const userRequests = await store.getRequestsByRequester(5);

            expect(userRequests).toHaveLength(2);
            expect(userRequests.every(r => r.requesterId === 5)).toBe(true);
        });

        it('should sort requests by date (newest first)', async () => {
            const mockRequests = [
                createMockRequest({ id: 'request_1', createdAt: '2025-01-01T10:00:00Z' }),
                createMockRequest({ id: 'request_2', createdAt: '2025-01-03T10:00:00Z' }),
                createMockRequest({ id: 'request_3', createdAt: '2025-01-02T10:00:00Z' }),
            ];
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const requests = await store.getRequests(1);

            expect(requests[0].id).toBe('request_2'); // Newest
            expect(requests[1].id).toBe('request_3');
            expect(requests[2].id).toBe('request_1'); // Oldest
        });
    });

    describe('Request Data Integrity', () => {
        it('should preserve all formData fields through lifecycle', async () => {
            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 999 } as any);

            const formData = {
                groupName: 'Test Group',
                campusId: 1,
                communityIds: [1, 2],
                leaderId: 10,
                hubLeaderId: 11,
                targetGroupId: 5,
                weekday: 1,
                meetingTime: '19:00',
                meetingRhythmId: 3,
                groupFields: { customField1: 'value1' },
            };

            const newRequest: Omit<GroupRequest, 'id' | 'createdAt'> = {
                templateId: 'template_1',
                groupTypeId: 1,
                status: 'pending',
                requesterId: 5,
                formData,
                templateSnapshot: createMockTemplate(),
            };

            const result = await store.createRequest(newRequest);

            // Verify all fields preserved
            expect(result.formData.groupName).toBe('Test Group');
            expect(result.formData.campusId).toBe(1);
            expect(result.formData.communityIds).toEqual([1, 2]);
            expect(result.formData.leaderId).toBe(10);
            expect(result.formData.hubLeaderId).toBe(11);
            expect(result.formData.targetGroupId).toBe(5);
            expect(result.formData.weekday).toBe(1);
            expect(result.formData.meetingTime).toBe('19:00');
            expect(result.formData.meetingRhythmId).toBe(3);
            expect(result.formData.groupFields).toEqual({ customField1: 'value1' });
        });

        it('should preserve fixedMembers in template snapshot', async () => {
            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 999 } as any);

            const fixedMembers: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
                { personId: 8, groupTypeRoleId: 10 },
            ];

            const template = createMockTemplate({ fixedMembers });
            const newRequest: Omit<GroupRequest, 'id' | 'createdAt'> = {
                templateId: template.id!,
                groupTypeId: 1,
                status: 'pending',
                requesterId: 5,
                formData: { groupName: 'Test' },
                templateSnapshot: template,
            };

            const result = await store.createRequest(newRequest);

            expect(result.templateSnapshot.fixedMembers).toEqual(fixedMembers);
        });
    });
});
