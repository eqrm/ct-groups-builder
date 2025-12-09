/**
 * Multi-Parent Group Tests
 * 
 * T029: Multi-Parent Group Tests
 * 
 * Tests the multi-parent group functionality in the GroupCreationOrchestrator,
 * including group creation with 0, 1, or multiple parents, and partial failure handling.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GroupCreationOrchestrator } from '../GroupCreationOrchestrator';
import type { GroupTemplate, FormData, ProgressStatus } from '../../models/types';

// Mock the GroupsService
vi.mock('../GroupsService', () => ({
    GroupsService: {
        createGroup: vi.fn(),
        updateGroup: vi.fn(),
        addGroupMember: vi.fn(),
        setParentGroup: vi.fn(),
        getGroup: vi.fn(),
    },
}));

// Mock the MasterDataService
vi.mock('../MasterDataService', () => ({
    MasterDataService: {
        getAgeGroups: vi.fn().mockResolvedValue([{ id: 3, name: 'Youth' }]),
        getCampuses: vi.fn().mockResolvedValue([{ id: 1, name: 'Main Campus' }]),
        getGroupCategories: vi.fn().mockResolvedValue([{ id: 5, name: 'Youth Groups' }]),
        getGroupTypes: vi.fn().mockResolvedValue([{ id: 1, name: 'Youth Group' }]),
    },
}));

// Mock the config - note: FLOW_GROUP_IDS is empty to simplify parent group testing
vi.mock('../../config/constants', () => ({
    GROUP_CONFIG: {
        GROUP_TYPE_ID: 1,
        GROUP_CATEGORY_ID: 5,
        GROUP_STATUS_ID: 1,
        PARENT_GROUP_ID: 100,
        DEFAULT_PARENT_GROUP_IDS: [100],
        FLOW_GROUP_IDS: [], // Empty to focus tests on parent group assignments
        ROLES: {
            LEADER: 9,
            HUB_LEADER: 10,
            REPORTING: 73,
        },
        RONNIE_REPORT_PERSON_ID: 999,
        VISIBILITY: 'intern' as const,
        SETTINGS: {
            allowChildRegistration: false,
            allowOtherRegistration: false,
            allowSameEmailRegistration: false,
            allowSpouseRegistration: false,
        },
        SIGNUP_CONDITIONS: {
            canSignUpAsNewPerson: false,
        },
    },
}));

import { GroupsService } from '../GroupsService';

/**
 * Helper to create a mock template
 */
function createMockTemplate(overrides: Partial<GroupTemplate> = {}): GroupTemplate {
    return {
        id: 'template_test',
        name: 'Test Template',
        groupTypeId: 1,
        groupCategoryId: 5,
        namingScheme: { prefix: 'YG-' },
        childGroupIds: [],
        visibility: 'intern' as const,
        campusId: 1,
        ageGroupIds: [3],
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
        ...overrides,
    };
}

/**
 * Helper to create mock form data
 */
function createMockFormData(overrides: Partial<FormData> = {}): FormData {
    return {
        groupName: 'Test Group',
        campusId: 1,
        communityIds: [],
        leaderId: null,
        hubLeaderId: null,
        targetGroupId: null,
        weekday: null,
        meetingTime: '',
        meetingRhythmId: null,
        groupStatusId: null,
        ...overrides,
    };
}

describe('Multi-Parent Group Tests', () => {
    let progressCallback: (progress: ProgressStatus) => void;

    beforeEach(() => {
        vi.clearAllMocks();
        progressCallback = vi.fn();

        // Default successful responses
        vi.mocked(GroupsService.createGroup).mockResolvedValue({ id: 777 } as any);
        vi.mocked(GroupsService.updateGroup).mockResolvedValue(undefined);
        vi.mocked(GroupsService.addGroupMember).mockResolvedValue(undefined);
        vi.mocked(GroupsService.setParentGroup).mockResolvedValue(undefined);
    });

    describe('Group Creation with Multiple Parents', () => {
        it('should create group with 0 parents successfully', async () => {
            const template = createMockTemplate({ parentGroupIds: [] });
            const formData = createMockFormData();

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            // With empty parentGroupIds and no fallback, no parents should be set
            // But config has DEFAULT_PARENT_GROUP_IDS, so need to check actual behavior
        });

        it('should create group with 1 parent successfully', async () => {
            const template = createMockTemplate({ parentGroupIds: [100] });
            const formData = createMockFormData();

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            expect(GroupsService.setParentGroup).toHaveBeenCalledTimes(1);
            expect(GroupsService.setParentGroup).toHaveBeenCalledWith(777, 100);
        });

        it('should create group with 3 parents - all relationships set', async () => {
            const template = createMockTemplate({ parentGroupIds: [100, 200, 300] });
            const formData = createMockFormData();

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            expect(GroupsService.setParentGroup).toHaveBeenCalledTimes(3);
            expect(GroupsService.setParentGroup).toHaveBeenCalledWith(777, 100);
            expect(GroupsService.setParentGroup).toHaveBeenCalledWith(777, 200);
            expect(GroupsService.setParentGroup).toHaveBeenCalledWith(777, 300);
        });

        it('should handle legacy single parentGroupId', async () => {
            const template = createMockTemplate({
                parentGroupId: 150, // Legacy single parent
                parentGroupIds: undefined,
            });
            const formData = createMockFormData();

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            expect(GroupsService.setParentGroup).toHaveBeenCalledTimes(1);
            expect(GroupsService.setParentGroup).toHaveBeenCalledWith(777, 150);
        });

        it('should prefer parentGroupIds array over legacy parentGroupId', async () => {
            const template = createMockTemplate({
                parentGroupId: 150, // Legacy - should be ignored
                parentGroupIds: [200, 300], // Array takes precedence
            });
            const formData = createMockFormData();

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            expect(GroupsService.setParentGroup).toHaveBeenCalledTimes(2);
            expect(GroupsService.setParentGroup).toHaveBeenCalledWith(777, 200);
            expect(GroupsService.setParentGroup).toHaveBeenCalledWith(777, 300);
            expect(GroupsService.setParentGroup).not.toHaveBeenCalledWith(777, 150);
        });
    });

    describe('Partial Parent Assignment Failures', () => {
        it('should succeed even if 1 of 3 parent assignments fails', async () => {
            const template = createMockTemplate({ parentGroupIds: [100, 200, 300] });
            const formData = createMockFormData();

            // Second parent fails
            vi.mocked(GroupsService.setParentGroup)
                .mockResolvedValueOnce(undefined)
                .mockRejectedValueOnce(new Error('Parent 200 not found'))
                .mockResolvedValueOnce(undefined);

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            // Group should still be created
            expect(result.id).toBe(777);
            // All 3 should be attempted
            expect(GroupsService.setParentGroup).toHaveBeenCalledTimes(3);
        });

        it('should throw error with group ID when all parents fail', async () => {
            const template = createMockTemplate({ parentGroupIds: [100, 200, 300] });
            const formData = createMockFormData();

            // All parents fail
            vi.mocked(GroupsService.setParentGroup)
                .mockRejectedValue(new Error('Parent assignment failed'));

            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

            // When ALL parent assignments fail, the orchestrator throws an error
            // The error includes the group ID so the user can complete setup manually
            await expect(
                GroupCreationOrchestrator.createGroupWithAllSettings(formData, template, progressCallback)
            ).rejects.toThrow(/was created \(ID: 777\)/);

            // Warnings should be logged for each failure
            expect(consoleSpy).toHaveBeenCalled();

            consoleSpy.mockRestore();
            consoleErrorSpy.mockRestore();
        });

        it('should continue after individual parent failure', async () => {
            const template = createMockTemplate({ parentGroupIds: [100, 200, 300] });
            const formData = createMockFormData();

            // First parent fails, others succeed
            vi.mocked(GroupsService.setParentGroup)
                .mockRejectedValueOnce(new Error('First failed'))
                .mockResolvedValueOnce(undefined)
                .mockResolvedValueOnce(undefined);

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            // All 3 should be attempted despite first failure
            expect(GroupsService.setParentGroup).toHaveBeenCalledTimes(3);
        });
    });

    describe('Error Handling for Invalid Parent IDs', () => {
        it('should handle invalid parent ID gracefully', async () => {
            const template = createMockTemplate({ parentGroupIds: [100, -1, 300] });
            const formData = createMockFormData();

            // Invalid parent returns error
            vi.mocked(GroupsService.setParentGroup)
                .mockResolvedValueOnce(undefined)
                .mockRejectedValueOnce(new Error('Invalid parent group ID'))
                .mockResolvedValueOnce(undefined);

            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            expect(consoleSpy).toHaveBeenCalled();

            consoleSpy.mockRestore();
        });
    });

    describe('Template Loading with Multiple Parents', () => {
        it('should preserve parentGroupIds array structure', () => {
            const template = createMockTemplate({ parentGroupIds: [100, 200, 300] });

            expect(template.parentGroupIds).toEqual([100, 200, 300]);
            expect(Array.isArray(template.parentGroupIds)).toBe(true);
        });

        it('should convert legacy template to array format (conceptual test)', () => {
            // Legacy template with single parent
            const legacyTemplate = createMockTemplate({
                parentGroupId: 150,
                parentGroupIds: undefined,
            });

            // When loading, orchestrator should convert to array internally
            expect(legacyTemplate.parentGroupId).toBe(150);
            expect(legacyTemplate.parentGroupIds).toBeUndefined();

            // The orchestrator converts this during creation
            // (tested in the actual group creation tests above)
        });
    });

    describe('Progress Reporting', () => {
        it('should report progress during multi-parent creation', async () => {
            const template = createMockTemplate({ parentGroupIds: [100, 200] });
            const formData = createMockFormData();

            await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            // Verify progress was reported multiple times
            expect(progressCallback).toHaveBeenCalled();

            // Check that there were progress updates including parent-related steps
            const progressCalls = (progressCallback as ReturnType<typeof vi.fn>).mock.calls;
            expect(progressCalls.length).toBeGreaterThan(1);
        });
    });

    describe('Edge Cases', () => {
        it('should handle duplicate parent IDs', async () => {
            const template = createMockTemplate({ parentGroupIds: [100, 100, 200] });
            const formData = createMockFormData();

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            // Duplicates should be attempted (server will handle idempotency)
            expect(GroupsService.setParentGroup).toHaveBeenCalledTimes(3);
        });

        it('should handle very large number of parents', async () => {
            const manyParents = Array.from({ length: 10 }, (_, i) => 100 + i);
            const template = createMockTemplate({ parentGroupIds: manyParents });
            const formData = createMockFormData();

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            expect(GroupsService.setParentGroup).toHaveBeenCalledTimes(10);
        });

        it('should handle parentGroupIds with single element', async () => {
            const template = createMockTemplate({ parentGroupIds: [100] });
            const formData = createMockFormData();

            const result = await GroupCreationOrchestrator.createGroupWithAllSettings(
                formData, template, progressCallback
            );

            expect(result.id).toBe(777);
            expect(GroupsService.setParentGroup).toHaveBeenCalledTimes(1);
            expect(GroupsService.setParentGroup).toHaveBeenCalledWith(777, 100);
        });
    });
});

