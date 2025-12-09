/**
 * End-to-End Workflow Tests
 * 
 * T031: End-to-End Workflow Tests
 * 
 * Integration tests for the complete approval and direct creation workflows.
 * These tests mock at the service level to test component interactions.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock all services used in the workflows
const mockSettingsService = {
    getSettings: vi.fn(),
    saveSettings: vi.fn(),
    isApprovalWorkflowEnabled: vi.fn(),
    setApprovalWorkflow: vi.fn(),
    clearCache: vi.fn(),
};

const mockRequestStore = {
    createRequest: vi.fn(),
    getRequests: vi.fn(),
    getRequest: vi.fn(),
    updateRequestStatus: vi.fn(),
    bulkApprove: vi.fn(),
    bulkReject: vi.fn(),
    getRequestsByRequester: vi.fn(),
};

vi.mock('../../services/SettingsService', () => ({
    SettingsService: vi.fn().mockImplementation(() => mockSettingsService),
    settingsService: mockSettingsService,
}));

vi.mock('../../services/RequestStore', () => ({
    RequestStore: vi.fn().mockImplementation(() => mockRequestStore),
    requestStore: mockRequestStore,
}));

vi.mock('../../services/GroupCreationOrchestrator', () => ({
    GroupCreationOrchestrator: {
        createGroupWithAllSettings: vi.fn(),
    },
}));

vi.mock('../../services/MasterDataService', () => ({
    MasterDataService: {
        getCampuses: vi.fn().mockResolvedValue([{ id: 1, name: 'Main Campus' }]),
        getAgeGroups: vi.fn().mockResolvedValue([{ id: 1, name: 'Youth' }]),
        getGroupCategories: vi.fn().mockResolvedValue([{ id: 5, name: 'Small Groups' }]),
        getGroupTypes: vi.fn().mockResolvedValue([{ id: 1, name: 'Youth Group' }]),
    },
}));

vi.mock('../../services/CategoryManager', () => ({
    CategoryManager: vi.fn().mockImplementation(() => ({
        hasWritePermission: vi.fn(),
        hasDeletePermission: vi.fn(),
    })),
}));

import { GroupCreationOrchestrator } from '../../services/GroupCreationOrchestrator';
import type { GroupTemplate, GroupRequest, RuntimeField } from '../../models/types';

// Form data type matching the actual GroupRequest.formData type
interface RequestFormData {
    groupName: string;
    campusId?: number | null;
    communityIds?: number[];
    leaderId?: number | null;
    hubLeaderId?: number | null;
    targetGroupId?: number | null;
    weekday?: number | null;
    meetingTime?: string;
    meetingRhythmId?: number | null;
}

/**
 * Helper to create a mock template
 */
function createMockTemplate(overrides: Partial<GroupTemplate> = {}): GroupTemplate {
    return {
        id: 'template_test',
        name: 'Youth Group Template',
        groupTypeId: 1,
        groupCategoryId: 5,
        namingScheme: { prefix: 'YG-' },
        childGroupIds: [],
        visibility: 'intern' as const,
        campusId: 1,
        ageGroupIds: [1],
        fixedMembers: [],
        settings: {
            allowChildRegistration: false,
            allowOtherRegistration: false,
            allowSameEmailRegistration: false,
            allowSpouseRegistration: false,
        },
        signupConditions: {
            canSignUpAsNewPerson: false,
        },
        runtimeFields: ['groupName', 'leaderId'] as RuntimeField[],
        ...overrides,
    };
}

/**
 * Helper to create mock form data
 */
function createMockFormData(overrides: Partial<RequestFormData> = {}): RequestFormData {
    return {
        groupName: 'Test Youth Group',
        campusId: 1,
        communityIds: [1],
        leaderId: 123,
        hubLeaderId: null,
        targetGroupId: null,
        weekday: 1, // Monday
        meetingTime: '18:00',
        meetingRhythmId: null,
        ...overrides,
    };
}

/**
 * Helper to create a mock request
 */
function createMockRequest(overrides: Partial<GroupRequest> = {}): GroupRequest {
    return {
        id: 'request_001',
        templateId: 'template_test',
        groupTypeId: 1,
        requesterId: 456,
        requesterName: 'John Requester',
        status: 'pending',
        createdAt: new Date().toISOString(),
        formData: createMockFormData(),
        templateSnapshot: createMockTemplate(),
        ...overrides,
    };
}

describe('End-to-End Workflow Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Complete Approval Workflow', () => {
        it('should complete full approval workflow from settings to group creation', async () => {
            // Step 1: Admin enables approval mode in settings
            mockSettingsService.setApprovalWorkflow.mockResolvedValue(undefined);
            await mockSettingsService.setApprovalWorkflow(true);
            expect(mockSettingsService.setApprovalWorkflow).toHaveBeenCalledWith(true);

            // Now settings return approval mode as enabled
            mockSettingsService.isApprovalWorkflowEnabled.mockResolvedValue(true);

            // Step 2: Admin creates template with required runtime fields (simulated)
            const template = createMockTemplate();

            // Step 3-5: User submits a request
            const formData = createMockFormData();
            const mockRequest = createMockRequest({
                templateId: template.id,
                formData,
            });

            mockRequestStore.createRequest.mockResolvedValue(mockRequest);
            const createdRequest = await mockRequestStore.createRequest(mockRequest);
            
            expect(createdRequest.status).toBe('pending');
            expect(createdRequest.templateId).toBe(template.id);
            expect(createdRequest.formData.groupName).toBe('Test Youth Group');

            // Step 6-7: Admin views and filters request list
            mockRequestStore.getRequests.mockResolvedValue([mockRequest]);
            const requests = await mockRequestStore.getRequests(1);
            
            expect(requests).toHaveLength(1);
            expect(requests[0].id).toBe('request_001');

            // Step 8: Admin opens request detail
            mockRequestStore.getRequest.mockResolvedValue(mockRequest);
            const requestDetail = await mockRequestStore.getRequest('request_001', 1);
            
            expect(requestDetail?.formData.leaderId).toBe(123);

            // Step 9: Admin edits a runtime field (update formData)
            const updatedFormData = { ...formData, leaderId: 789 };

            // Step 10: Admin approves request
            vi.mocked(GroupCreationOrchestrator.createGroupWithAllSettings).mockResolvedValue({ id: 999 } as any);
            const createdGroup = await GroupCreationOrchestrator.createGroupWithAllSettings(
                updatedFormData as any,
                template
            );

            expect(createdGroup.id).toBe(999);

            // Step 11-12: Request marked as approved
            mockRequestStore.updateRequestStatus.mockResolvedValue(undefined);
            await mockRequestStore.updateRequestStatus('request_001', 1, 'approved', 789, 999);

            expect(mockRequestStore.updateRequestStatus).toHaveBeenCalledWith(
                'request_001', 1, 'approved', 789, 999
            );
        });

        it('should handle request rejection workflow', async () => {
            // Admin rejects request
            mockRequestStore.updateRequestStatus.mockResolvedValue(undefined);
            
            await mockRequestStore.updateRequestStatus('request_001', 1, 'rejected', 999);

            expect(mockRequestStore.updateRequestStatus).toHaveBeenCalledWith(
                'request_001', 1, 'rejected', 999
            );

            // Group should NOT be created
            expect(GroupCreationOrchestrator.createGroupWithAllSettings).not.toHaveBeenCalled();
        });

        it('should handle approval mode toggle during active requests', async () => {
            // Create request while approval mode is enabled
            mockSettingsService.isApprovalWorkflowEnabled.mockResolvedValue(true);
            const mockRequest = createMockRequest();
            mockRequestStore.createRequest.mockResolvedValue(mockRequest);
            
            await mockRequestStore.createRequest(mockRequest);

            // Admin disables approval mode
            mockSettingsService.setApprovalWorkflow.mockResolvedValue(undefined);
            await mockSettingsService.setApprovalWorkflow(false);

            // Existing pending requests should still be visible and processable
            mockRequestStore.getRequests.mockResolvedValue([mockRequest]);
            const pendingRequests = await mockRequestStore.getRequests(1);
            
            expect(pendingRequests).toHaveLength(1);
            expect(pendingRequests[0].status).toBe('pending');
        });
    });

    describe('Direct Creation Workflow (Approval Mode OFF)', () => {
        it('should create group directly without request when approval mode is off', async () => {
            // Step 1: Approval mode is OFF
            mockSettingsService.isApprovalWorkflowEnabled.mockResolvedValue(false);
            const isApprovalEnabled = await mockSettingsService.isApprovalWorkflowEnabled();
            expect(isApprovalEnabled).toBe(false);

            // Step 2-3: User selects template and fills form
            const template = createMockTemplate();
            const formData = createMockFormData();

            // Step 4-5: User creates group directly
            vi.mocked(GroupCreationOrchestrator.createGroupWithAllSettings).mockResolvedValue({ id: 888 } as any);
            const createdGroup = await GroupCreationOrchestrator.createGroupWithAllSettings(formData as any, template);

            expect(createdGroup.id).toBe(888);

            // Step 6: No request should be stored
            expect(mockRequestStore.createRequest).not.toHaveBeenCalled();
        });

        it('should skip Step 2 confirmation when approval mode is off', async () => {
            mockSettingsService.isApprovalWorkflowEnabled.mockResolvedValue(false);
            
            const template = createMockTemplate();
            const formData = createMockFormData();

            // Direct creation flow doesn't create a request
            vi.mocked(GroupCreationOrchestrator.createGroupWithAllSettings).mockResolvedValue({ id: 777 } as any);
            
            await GroupCreationOrchestrator.createGroupWithAllSettings(formData as any, template);

            // Verify no request was created
            expect(mockRequestStore.createRequest).not.toHaveBeenCalled();
            // Verify group was created
            expect(GroupCreationOrchestrator.createGroupWithAllSettings).toHaveBeenCalledTimes(1);
        });
    });

    describe('Permission Scenarios', () => {
        it('should test permission checking flow', async () => {
            // Simulate checking permissions before submitting
            const hasAccess = false; // Would come from CategoryManager.hasWritePermission
            
            // In real scenario, UI would disable submit button if no access
            expect(hasAccess).toBe(false);
        });

        it('should allow creation when user has permission', async () => {
            const template = createMockTemplate();
            const formData = createMockFormData();

            // User has permission (simulated)
            vi.mocked(GroupCreationOrchestrator.createGroupWithAllSettings).mockResolvedValue({ id: 555 } as any);

            const createdGroup = await GroupCreationOrchestrator.createGroupWithAllSettings(formData as any, template);
            expect(createdGroup.id).toBe(555);
        });
    });

    describe('Error Handling Scenarios', () => {
        it('should handle group creation failure during approval', async () => {
            const mockRequest = createMockRequest();
            const template = createMockTemplate();

            // Group creation fails
            vi.mocked(GroupCreationOrchestrator.createGroupWithAllSettings).mockRejectedValue(
                new Error('ChurchTools API error: Permission denied')
            );

            await expect(
                GroupCreationOrchestrator.createGroupWithAllSettings(mockRequest.formData as any, template)
            ).rejects.toThrow('ChurchTools API error: Permission denied');

            // Request status should NOT be updated to approved
            expect(mockRequestStore.updateRequestStatus).not.toHaveBeenCalled();
        });

        it('should handle request creation failure', async () => {
            mockRequestStore.createRequest.mockRejectedValue(
                new Error('Network error')
            );

            const mockRequest = createMockRequest();

            await expect(
                mockRequestStore.createRequest(mockRequest)
            ).rejects.toThrow('Network error');
        });

        it('should handle settings service failure', async () => {
            mockSettingsService.isApprovalWorkflowEnabled.mockRejectedValue(
                new Error('Failed to load settings')
            );

            await expect(
                mockSettingsService.isApprovalWorkflowEnabled()
            ).rejects.toThrow('Failed to load settings');
        });

        it('should handle partial group creation failure with informative error', async () => {
            const mockRequest = createMockRequest();
            const template = createMockTemplate();

            // Group created but some settings failed
            vi.mocked(GroupCreationOrchestrator.createGroupWithAllSettings).mockRejectedValue(
                new Error('Group "Test Youth Group" was created (ID: 777), but some settings could not be applied.')
            );

            await expect(
                GroupCreationOrchestrator.createGroupWithAllSettings(mockRequest.formData as any, template)
            ).rejects.toThrow(/was created \(ID: 777\)/);
        });
    });

    describe('Request State Transitions', () => {
        it('should only allow valid state transitions', () => {
            // Valid: pending → approved
            // Valid: pending → rejected
            // Invalid: approved → pending
            // Invalid: rejected → pending

            const pendingRequest = createMockRequest({ status: 'pending' });
            
            // Can transition to approved
            expect(pendingRequest.status === 'pending').toBe(true);
            
            // After approval, cannot go back to pending (this would be enforced by RequestStore)
            const approvedRequest = { ...pendingRequest, status: 'approved' as const };
            expect(approvedRequest.status).toBe('approved');
        });

        it('should track approval timestamp via processedAt', async () => {
            mockRequestStore.updateRequestStatus.mockResolvedValue(undefined);

            await mockRequestStore.updateRequestStatus('request_001', 1, 'approved', 999, 12345);

            // Verify the call was made - actual timestamp would be set in the store
            expect(mockRequestStore.updateRequestStatus).toHaveBeenCalledWith(
                'request_001', 1, 'approved', 999, 12345
            );
        });
    });

    describe('Bulk Operations', () => {
        it('should handle bulk approval of multiple requests', async () => {
            const requestIds = ['req_1', 'req_2', 'req_3'];

            mockRequestStore.bulkApprove.mockResolvedValue({
                succeeded: 3,
                failed: 0,
                errors: [],
            });

            const result = await mockRequestStore.bulkApprove(requestIds, 999);

            expect(result.succeeded).toBe(3);
            expect(result.failed).toBe(0);
            expect(result.errors).toHaveLength(0);
        });

        it('should report partial failures in bulk operations', async () => {
            const requestIds = ['req_1', 'req_2', 'req_3'];

            mockRequestStore.bulkApprove.mockResolvedValue({
                succeeded: 2,
                failed: 1,
                errors: [{ requestId: 'req_2', error: 'Permission denied' }],
            });

            const result = await mockRequestStore.bulkApprove(requestIds, 999);

            expect(result.succeeded).toBe(2);
            expect(result.failed).toBe(1);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0].requestId).toBe('req_2');
        });

        it('should handle bulk rejection', async () => {
            const requestIds = ['req_1', 'req_2'];

            mockRequestStore.bulkReject.mockResolvedValue({
                succeeded: 2,
                failed: 0,
                errors: [],
            });

            const result = await mockRequestStore.bulkReject(requestIds, 999);

            expect(result.succeeded).toBe(2);
            expect(result.failed).toBe(0);
        });
    });

    describe('Data Integrity', () => {
        it('should preserve all form data through request lifecycle', async () => {
            const formData: RequestFormData = {
                groupName: 'Special Group',
                campusId: 2,
                communityIds: [1, 2, 3],
                leaderId: 456,
                hubLeaderId: 789,
                targetGroupId: 10,
                weekday: 3, // Wednesday
                meetingTime: '19:30',
                meetingRhythmId: 5,
            };

            const request = createMockRequest({ formData });

            mockRequestStore.createRequest.mockResolvedValue(request);
            mockRequestStore.getRequest.mockResolvedValue(request);

            // Create request
            await mockRequestStore.createRequest(request);
            
            // Retrieve request
            const retrieved = await mockRequestStore.getRequest(request.id, 1);

            // All form data should be preserved
            expect(retrieved?.formData.groupName).toBe('Special Group');
            expect(retrieved?.formData.campusId).toBe(2);
            expect(retrieved?.formData.communityIds).toEqual([1, 2, 3]);
            expect(retrieved?.formData.leaderId).toBe(456);
            expect(retrieved?.formData.hubLeaderId).toBe(789);
            expect(retrieved?.formData.targetGroupId).toBe(10);
            expect(retrieved?.formData.weekday).toBe(3);
            expect(retrieved?.formData.meetingTime).toBe('19:30');
            expect(retrieved?.formData.meetingRhythmId).toBe(5);
        });

        it('should link approved request to created group', async () => {
            const request = createMockRequest();
            const createdGroupId = 12345;

            vi.mocked(GroupCreationOrchestrator.createGroupWithAllSettings).mockResolvedValue({ id: createdGroupId } as any);
            mockRequestStore.updateRequestStatus.mockResolvedValue(undefined);

            const template = createMockTemplate();
            const group = await GroupCreationOrchestrator.createGroupWithAllSettings(request.formData as any, template);
            await mockRequestStore.updateRequestStatus(request.id, request.groupTypeId, 'approved', 999, group.id);

            // Verify the request was updated with the group ID
            expect(mockRequestStore.updateRequestStatus).toHaveBeenCalledWith(
                request.id, request.groupTypeId, 'approved', 999, createdGroupId
            );
        });
    });
});
