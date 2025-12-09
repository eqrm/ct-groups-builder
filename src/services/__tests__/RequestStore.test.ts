/**
 * Unit tests for RequestStore
 * 
 * Note: Test framework (vitest) needs to be installed before running tests.
 * Run: npm install -D vitest
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RequestStore } from '../RequestStore';
import type { GroupRequest } from '../../models/types';

// Mock the dependencies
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
    },
}));

import * as kvStore from '../../utils/kv-store';
import { churchtoolsClient } from '@churchtools/churchtools-client';

describe('RequestStore', () => {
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

        // Mock category creation
        vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue(undefined);
        vi.mocked(kvStore.createCustomDataCategory).mockResolvedValue({
            id: 100,
            shorty: 'requests-eGroup',
            name: 'Requests: eGroup',
        } as any);
    });

    describe('createRequest', () => {
        it('should create a new request with generated ID', async () => {
            const mockRequest: Omit<GroupRequest, 'id' | 'createdAt'> = {
                templateId: 'template_123',
                groupTypeId: 1,
                status: 'pending',
                requesterId: 5,
                formData: {
                    groupName: 'Test Group',
                    campusId: 1,
                    communityIds: [1, 2],
                },
                templateSnapshot: {} as any,
            };

            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({
                id: 999,
            } as any);

            const result = await store.createRequest(mockRequest);

            expect(result.id).toMatch(/^request_\d+_/);
            expect(result.status).toBe('pending');
            expect(result.requesterId).toBe(5);
            expect(result.valueId).toBe(999);
            expect(result.createdAt).toBeDefined();
        });

        it('should throw error if groupTypeId is missing', async () => {
            const mockRequest = {
                templateId: 'template_123',
                status: 'pending',
                requesterId: 5,
                formData: {},
                templateSnapshot: {},
            } as any;

            await expect(store.createRequest(mockRequest)).rejects.toThrow(
                'Request must have a groupTypeId'
            );
        });

        it('should create category if it does not exist', async () => {
            const mockRequest: Omit<GroupRequest, 'id' | 'createdAt'> = {
                templateId: 'template_123',
                groupTypeId: 1,
                status: 'pending',
                requesterId: 5,
                formData: { groupName: 'Test Group' },
                templateSnapshot: {} as any,
            };

            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 999 } as any);

            await store.createRequest(mockRequest);

            expect(kvStore.createCustomDataCategory).toHaveBeenCalledWith(
                expect.objectContaining({
                    shorty: 'requests-eGroup',
                    name: 'Requests: eGroup',
                })
            );
        });
    });

    describe('getRequests', () => {
        it('should get requests for specific group type', async () => {
            const mockRequests = [
                {
                    id: 'request_1',
                    valueId: 1,
                    groupTypeId: 1,
                    status: 'pending',
                    requesterId: 5,
                    createdAt: '2025-01-01T10:00:00Z',
                },
                {
                    id: 'request_2',
                    valueId: 2,
                    groupTypeId: 1,
                    status: 'approved',
                    requesterId: 6,
                    createdAt: '2025-01-02T10:00:00Z',
                },
            ];

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'requests-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const result = await store.getRequests(1);

            expect(result).toHaveLength(2);
            expect(result[0].id).toBe('request_2'); // Sorted by date, newest first
            expect(result[1].id).toBe('request_1');
        });

        it('should filter requests by status', async () => {
            const mockRequests = [
                {
                    id: 'request_1',
                    valueId: 1,
                    groupTypeId: 1,
                    status: 'pending',
                    requesterId: 5,
                    createdAt: '2025-01-01T10:00:00Z',
                },
                {
                    id: 'request_2',
                    valueId: 2,
                    groupTypeId: 1,
                    status: 'approved',
                    requesterId: 6,
                    createdAt: '2025-01-02T10:00:00Z',
                },
            ];

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'requests-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const result = await store.getRequests(1, 'pending');

            expect(result).toHaveLength(1);
            expect(result[0].status).toBe('pending');
        });

        it('should get all requests across group types', async () => {
            const mockCategories = [
                { id: 100, shorty: 'requests-eGroup' },
                { id: 101, shorty: 'requests-Small-Group' },
            ];

            const mockRequests1 = [
                { id: 'request_1', valueId: 1, groupTypeId: 1, status: 'pending', createdAt: '2025-01-01T10:00:00Z' },
            ];
            const mockRequests2 = [
                { id: 'request_2', valueId: 2, groupTypeId: 2, status: 'pending', createdAt: '2025-01-02T10:00:00Z' },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues)
                .mockResolvedValueOnce(mockRequests1 as any)
                .mockResolvedValueOnce(mockRequests2 as any);

            const result = await store.getRequests();

            expect(result).toHaveLength(2);
            expect(result[0].groupTypeId).toBe(2); // Sorted by date
            expect(result[1].groupTypeId).toBe(1);
        });
    });

    describe('getRequest', () => {
        it('should get a single request by ID', async () => {
            const mockRequests = [
                {
                    id: 'request_1',
                    valueId: 1,
                    groupTypeId: 1,
                    status: 'pending',
                    requesterId: 5,
                },
            ];

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'requests-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const result = await store.getRequest('request_1', 1);

            expect(result).not.toBeNull();
            expect(result?.id).toBe('request_1');
        });

        it('should return null if request not found', async () => {
            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'requests-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([]);

            const result = await store.getRequest('nonexistent', 1);

            expect(result).toBeNull();
        });
    });

    describe('updateRequestStatus', () => {
        it('should update request to approved status', async () => {
            const mockRequest = {
                id: 'request_1',
                valueId: 1,
                groupTypeId: 1,
                status: 'pending',
                requesterId: 5,
                createdAt: '2025-01-01T10:00:00Z',
                formData: {},
                templateSnapshot: {},
            };

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'requests-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([mockRequest] as any);

            await store.updateRequestStatus('request_1', 1, 'approved', 10, 555);

            expect(kvStore.updateCustomDataValue).toHaveBeenCalledWith(
                100,
                1,
                expect.objectContaining({
                    value: expect.stringContaining('"status":"approved"'),
                })
            );
        });

        it('should throw error if request not found', async () => {
            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'requests-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([]);

            await expect(
                store.updateRequestStatus('nonexistent', 1, 'approved', 10)
            ).rejects.toThrow('Request with ID nonexistent not found');
        });
    });

    describe('getRequestsByRequester', () => {
        it('should get all requests for a specific requester', async () => {
            const mockCategories = [
                { id: 100, shorty: 'requests-eGroup' },
            ];

            const mockRequests = [
                { id: 'request_1', valueId: 1, groupTypeId: 1, requesterId: 5, createdAt: '2025-01-01T10:00:00Z' },
                { id: 'request_2', valueId: 2, groupTypeId: 1, requesterId: 6, createdAt: '2025-01-02T10:00:00Z' },
                { id: 'request_3', valueId: 3, groupTypeId: 1, requesterId: 5, createdAt: '2025-01-03T10:00:00Z' },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);

            const result = await store.getRequestsByRequester(5);

            expect(result).toHaveLength(2);
            expect(result[0].requesterId).toBe(5);
            expect(result[1].requesterId).toBe(5);
            expect(result[0].id).toBe('request_3'); // Sorted by date, newest first
        });
    });

    describe('bulkApprove', () => {
        it('should approve multiple requests', async () => {
            const mockCategories = [
                { id: 100, shorty: 'requests-eGroup' },
            ];

            const mockRequests = [
                { id: 'request_1', valueId: 1, groupTypeId: 1, status: 'pending', createdAt: '2025-01-01T10:00:00Z' },
                { id: 'request_2', valueId: 2, groupTypeId: 1, status: 'pending', createdAt: '2025-01-02T10:00:00Z' },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);
            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({ id: 100 } as any);

            const result = await store.bulkApprove(['request_1', 'request_2'], 10);

            expect(result.succeeded).toBe(2);
            expect(result.failed).toBe(0);
            expect(result.errors).toHaveLength(0);
        });

        it('should handle errors for individual requests', async () => {
            const mockCategories = [
                { id: 100, shorty: 'requests-eGroup' },
            ];

            const mockRequests = [
                { id: 'request_1', valueId: 1, groupTypeId: 1, status: 'pending', createdAt: '2025-01-01T10:00:00Z' },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);
            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({ id: 100 } as any);

            const result = await store.bulkApprove(['request_1', 'nonexistent'], 10);

            expect(result.succeeded).toBe(1);
            expect(result.failed).toBe(1);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0].requestId).toBe('nonexistent');
        });
    });

    describe('bulkReject', () => {
        it('should reject multiple requests', async () => {
            const mockCategories = [
                { id: 100, shorty: 'requests-eGroup' },
            ];

            const mockRequests = [
                { id: 'request_1', valueId: 1, groupTypeId: 1, status: 'pending', createdAt: '2025-01-01T10:00:00Z' },
                { id: 'request_2', valueId: 2, groupTypeId: 1, status: 'pending', createdAt: '2025-01-02T10:00:00Z' },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockRequests as any);
            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({ id: 100 } as any);

            const result = await store.bulkReject(['request_1', 'request_2'], 10);

            expect(result.succeeded).toBe(2);
            expect(result.failed).toBe(0);
            expect(result.errors).toHaveLength(0);
        });
    });
});
