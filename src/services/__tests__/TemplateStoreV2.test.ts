/**
 * Unit tests for TemplateStoreV2 - Permission-Based Template Visibility
 * 
 * Tests the per-group-type storage and permission-based access to templates.
 * T026: Permission-Based Template Visibility Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TemplateStoreV2 } from '../TemplateStoreV2';
import type { GroupTemplate } from '../../models/types';

/**
 * Helper to create a minimal valid GroupTemplate for testing
 */
function createMockTemplate(overrides: Partial<GroupTemplate> = {}): GroupTemplate {
    return {
        id: 'template_test',
        name: 'Test Template',
        groupTypeId: 1,
        namingScheme: {},
        childGroupIds: [],
        visibility: 'public' as const,
        campusId: 1,
        ageGroupIds: [],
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
        createdAt: '2025-01-01T10:00:00Z',
        updatedAt: '2025-01-01T10:00:00Z',
        ...overrides,
    };
}

// Mock the dependencies
vi.mock('../../utils/kv-store', () => ({
    getModule: vi.fn().mockResolvedValue({ id: 1 }),
    getCustomDataCategory: vi.fn(),
    createCustomDataCategory: vi.fn(),
    getCustomDataValues: vi.fn(),
    createCustomDataValue: vi.fn(),
    updateCustomDataValue: vi.fn(),
    deleteCustomDataValue: vi.fn(),
    getCustomDataCategories: vi.fn(),
}));

vi.mock('@churchtools/churchtools-client', () => ({
    churchtoolsClient: {
        get: vi.fn(),
    },
}));

import * as kvStore from '../../utils/kv-store';
import { churchtoolsClient } from '@churchtools/churchtools-client';

describe('TemplateStoreV2', () => {
    let store: TemplateStoreV2;

    beforeEach(() => {
        vi.clearAllMocks();
        store = new TemplateStoreV2();

        // Mock group type API response
        vi.mocked(churchtoolsClient.get).mockResolvedValue([
            { id: 1, name: 'eGroup' },
            { id: 2, name: 'Small Group' },
            { id: 3, name: 'Ministry Team' },
        ] as any);
    });

    describe('getTemplatesByPermission', () => {
        it('should return empty array when user has no read permission on any category', async () => {
            // No template categories exist
            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue([]);

            const result = await store.getTemplatesByPermission();

            expect(result).toEqual([]);
        });

        it('should return templates only from categories user can read', async () => {
            // Two template categories exist
            const mockCategories = [
                { id: 100, shorty: 'templates-eGroup', name: 'Templates: eGroup' },
                { id: 101, shorty: 'templates-Small-Group', name: 'Templates: Small Group' },
            ];

            const eGroupTemplates = [
                {
                    id: 'template_1',
                    valueId: 1,
                    name: 'eGroup Template 1',
                    groupTypeId: 1,
                    createdAt: '2025-01-01T10:00:00Z',
                    updatedAt: '2025-01-01T10:00:00Z',
                },
            ];

            const smallGroupTemplates = [
                {
                    id: 'template_2',
                    valueId: 2,
                    name: 'Small Group Template',
                    groupTypeId: 2,
                    createdAt: '2025-01-02T10:00:00Z',
                    updatedAt: '2025-01-02T10:00:00Z',
                },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues)
                .mockResolvedValueOnce(eGroupTemplates as any)
                .mockResolvedValueOnce(smallGroupTemplates as any);

            const result = await store.getTemplatesByPermission();

            expect(result).toHaveLength(2);
            expect(result.map(t => t.name)).toContain('eGroup Template 1');
            expect(result.map(t => t.name)).toContain('Small Group Template');
        });

        it('should handle permission denied errors gracefully (skip inaccessible categories)', async () => {
            // Two categories exist, but user only has permission to read one
            const mockCategories = [
                { id: 100, shorty: 'templates-eGroup', name: 'Templates: eGroup' },
                { id: 101, shorty: 'templates-Small-Group', name: 'Templates: Small Group' },
            ];

            const eGroupTemplates = [
                {
                    id: 'template_1',
                    valueId: 1,
                    name: 'eGroup Template 1',
                    groupTypeId: 1,
                },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues)
                .mockResolvedValueOnce(eGroupTemplates as any)
                .mockRejectedValueOnce(new Error('Permission denied')); // Second category throws

            const result = await store.getTemplatesByPermission();

            // Should only return templates from accessible category
            expect(result).toHaveLength(1);
            expect(result[0].name).toBe('eGroup Template 1');
        });

        it('should return all templates when user has read permission on all group types', async () => {
            const mockCategories = [
                { id: 100, shorty: 'templates-eGroup' },
                { id: 101, shorty: 'templates-Small-Group' },
                { id: 102, shorty: 'templates-Ministry-Team' },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues)
                .mockResolvedValueOnce([{ id: '1', valueId: 1, name: 'T1', groupTypeId: 1 }] as any)
                .mockResolvedValueOnce([{ id: '2', valueId: 2, name: 'T2', groupTypeId: 2 }] as any)
                .mockResolvedValueOnce([{ id: '3', valueId: 3, name: 'T3', groupTypeId: 3 }] as any);

            const result = await store.getTemplatesByPermission();

            expect(result).toHaveLength(3);
        });

        it('should ignore non-template categories', async () => {
            const mockCategories = [
                { id: 100, shorty: 'templates-eGroup' },
                { id: 101, shorty: 'requests-eGroup' }, // Request category, not templates
                { id: 102, shorty: 'settings' }, // Other category
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues)
                .mockResolvedValueOnce([{ id: '1', valueId: 1, name: 'T1', groupTypeId: 1 }] as any);

            const result = await store.getTemplatesByPermission();

            expect(result).toHaveLength(1);
            expect(kvStore.getCustomDataValues).toHaveBeenCalledTimes(1);
        });
    });

    describe('createTemplate', () => {
        it('should create template in correct group-type category', async () => {
            const newTemplate = createMockTemplate({
                id: '',
                name: 'New eGroup Template',
                groupTypeId: 1,
                description: 'Test template',
                createdAt: '',
                updatedAt: '',
            });

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue(undefined);
            vi.mocked(kvStore.createCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 999 } as any);

            const result = await store.createTemplate(newTemplate);

            expect(kvStore.createCustomDataCategory).toHaveBeenCalledWith(
                expect.objectContaining({
                    shorty: 'templates-eGroup',
                    name: 'Templates: eGroup',
                })
            );
            expect(result.valueId).toBe(999);
            expect(result.groupTypeId).toBe(1);
        });

        it('should throw error if groupTypeId is missing', async () => {
            const newTemplate = {
                name: 'Template without groupTypeId',
            } as any;

            await expect(store.createTemplate(newTemplate)).rejects.toThrow(
                'Template must have a groupTypeId'
            );
        });

        it('should reuse existing category if already created', async () => {
            const newTemplate = createMockTemplate({
                id: '',
                name: 'Another Template',
                groupTypeId: 1,
                createdAt: '',
                updatedAt: '',
            });

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 888 } as any);

            await store.createTemplate(newTemplate);

            expect(kvStore.createCustomDataCategory).not.toHaveBeenCalled();
            expect(kvStore.createCustomDataValue).toHaveBeenCalledWith(
                expect.objectContaining({
                    dataCategoryId: 100,
                })
            );
        });

        it('should set timestamps on new template', async () => {
            const newTemplate = createMockTemplate({
                id: '',
                name: 'Timestamped Template',
                groupTypeId: 1,
                createdAt: '',
                updatedAt: '',
            });

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.createCustomDataValue).mockResolvedValue({ id: 777 } as any);

            const beforeCreate = new Date().toISOString();
            const result = await store.createTemplate(newTemplate);
            const afterCreate = new Date().toISOString();

            expect(result.createdAt).toBeDefined();
            expect(result.updatedAt).toBeDefined();
            expect(result.createdAt! >= beforeCreate).toBe(true);
            expect(result.createdAt! <= afterCreate).toBe(true);
        });
    });

    describe('getTemplates', () => {
        it('should get templates for specific group type', async () => {
            const mockTemplates = [
                { id: 'template_1', valueId: 1, name: 'eGroup Template 1', groupTypeId: 1 },
                { id: 'template_2', valueId: 2, name: 'eGroup Template 2', groupTypeId: 1 },
            ];

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockTemplates as any);

            const result = await store.getTemplates(1);

            expect(result).toHaveLength(2);
            expect(result.every(t => t.groupTypeId === 1)).toBe(true);
        });

        it('should get all templates when no groupTypeId specified', async () => {
            const mockCategories = [
                { id: 100, shorty: 'templates-eGroup' },
                { id: 101, shorty: 'templates-Small-Group' },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues)
                .mockResolvedValueOnce([{ id: '1', valueId: 1, name: 'T1', groupTypeId: 1 }] as any)
                .mockResolvedValueOnce([{ id: '2', valueId: 2, name: 'T2', groupTypeId: 2 }] as any);

            const result = await store.getTemplates();

            expect(result).toHaveLength(2);
        });

        it('should return empty array on error', async () => {
            vi.mocked(kvStore.getCustomDataCategory).mockRejectedValue(new Error('API error'));

            const result = await store.getTemplates(1);

            expect(result).toEqual([]);
        });
    });

    describe('getTemplate', () => {
        it('should get single template by ID and groupTypeId', async () => {
            const mockTemplates = [
                { id: 'template_1', valueId: 1, name: 'Target Template', groupTypeId: 1 },
                { id: 'template_2', valueId: 2, name: 'Other Template', groupTypeId: 1 },
            ];

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(mockTemplates as any);

            const result = await store.getTemplate('template_1', 1);

            expect(result).not.toBeNull();
            expect(result?.name).toBe('Target Template');
        });

        it('should return null if template not found', async () => {
            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([]);

            const result = await store.getTemplate('nonexistent', 1);

            expect(result).toBeNull();
        });
    });

    describe('updateTemplate', () => {
        it('should update template in correct category', async () => {
            const existingTemplate = {
                id: 'template_1',
                valueId: 1,
                name: 'Original Name',
                groupTypeId: 1,
                createdAt: '2025-01-01T10:00:00Z',
                updatedAt: '2025-01-01T10:00:00Z',
            };

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([existingTemplate] as any);

            const result = await store.updateTemplate('template_1', 1, { name: 'Updated Name' });

            expect(result.name).toBe('Updated Name');
            expect(kvStore.updateCustomDataValue).toHaveBeenCalledWith(
                100,
                1,
                expect.objectContaining({
                    value: expect.stringContaining('Updated Name'),
                })
            );
        });

        it('should throw error if template not found', async () => {
            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([]);

            await expect(
                store.updateTemplate('nonexistent', 1, { name: 'Updated' })
            ).rejects.toThrow('Template with ID nonexistent not found');
        });

        it('should update timestamp on update', async () => {
            const existingTemplate = {
                id: 'template_1',
                valueId: 1,
                name: 'Original Name',
                groupTypeId: 1,
                createdAt: '2025-01-01T10:00:00Z',
                updatedAt: '2025-01-01T10:00:00Z',
            };

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([existingTemplate] as any);

            const beforeUpdate = new Date().toISOString();
            const result = await store.updateTemplate('template_1', 1, { description: 'New desc' });
            const afterUpdate = new Date().toISOString();

            expect(result.updatedAt).not.toBe(existingTemplate.updatedAt);
            expect(result.updatedAt! >= beforeUpdate).toBe(true);
            expect(result.updatedAt! <= afterUpdate).toBe(true);
            expect(result.createdAt).toBe(existingTemplate.createdAt); // createdAt unchanged
        });
    });

    describe('deleteTemplate', () => {
        it('should delete template from correct category', async () => {
            const existingTemplate = {
                id: 'template_1',
                valueId: 1,
                name: 'To Delete',
                groupTypeId: 1,
            };

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([existingTemplate] as any);

            await store.deleteTemplate('template_1', 1);

            expect(kvStore.deleteCustomDataValue).toHaveBeenCalledWith(100, 1);
        });

        it('should throw error if template not found', async () => {
            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([]);

            await expect(store.deleteTemplate('nonexistent', 1)).rejects.toThrow(
                'Template with ID nonexistent not found'
            );
        });

        it('should throw error if template has no numeric ID', async () => {
            const existingTemplate = {
                id: 'template_noid',
                // No valueId - can't delete
                name: 'No Numeric ID',
                groupTypeId: 1,
            };

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue([existingTemplate] as any);

            await expect(store.deleteTemplate('template_noid', 1)).rejects.toThrow(
                'missing numeric KV id'
            );
        });
    });

    describe('template normalization', () => {
        it('should normalize template data from KV store', async () => {
            const rawTemplates = [
                {
                    id: 'template_1',
                    valueId: 1,
                    dataCategoryId: 100, // Should be stripped
                    sortKey: 0, // Should be stripped
                    value: '{}', // Should be stripped
                    name: 'Test Template',
                    groupTypeId: 1,
                    color: 'red', // Legacy field, should be stripped
                    runtimeFields: ['campus', 'color', 'ageGroup'], // color should be filtered
                },
            ];

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(rawTemplates as any);

            const result = await store.getTemplates(1);

            expect(result).toHaveLength(1);
            expect(result[0]).not.toHaveProperty('dataCategoryId');
            expect(result[0]).not.toHaveProperty('sortKey');
            expect(result[0]).not.toHaveProperty('value');
            expect(result[0]).not.toHaveProperty('color');
            expect(result[0].runtimeFields).toEqual(['campus', 'ageGroup']);
        });

        it('should generate ID if missing', async () => {
            const rawTemplates = [
                {
                    valueId: 1,
                    name: 'No ID Template',
                    groupTypeId: 1,
                },
            ];

            vi.mocked(kvStore.getCustomDataCategory).mockResolvedValue({
                id: 100,
                shorty: 'templates-eGroup',
            } as any);
            vi.mocked(kvStore.getCustomDataValues).mockResolvedValue(rawTemplates as any);

            const result = await store.getTemplates(1);

            expect(result[0].id).toBe('1'); // Falls back to valueId.toString()
        });
    });

    describe('permission scenarios', () => {
        it('should handle complete permission denied for all categories', async () => {
            const mockCategories = [
                { id: 100, shorty: 'templates-eGroup' },
                { id: 101, shorty: 'templates-Small-Group' },
            ];

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues)
                .mockRejectedValueOnce(new Error('Permission denied'))
                .mockRejectedValueOnce(new Error('Permission denied'));

            const result = await store.getTemplatesByPermission();

            expect(result).toEqual([]);
        });

        it('should not expose sensitive data on permission error', async () => {
            const mockCategories = [
                { id: 100, shorty: 'templates-eGroup' },
            ];

            const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

            vi.mocked(kvStore.getCustomDataCategories).mockResolvedValue(mockCategories as any);
            vi.mocked(kvStore.getCustomDataValues).mockRejectedValueOnce(
                new Error('Permission denied: You do not have access to category 100')
            );

            const result = await store.getTemplatesByPermission();

            expect(result).toEqual([]);
            // Verify the error message logged doesn't expose full error details to users
            // (internal log is OK for debugging)
            expect(consoleSpy).toHaveBeenCalledWith(
                expect.stringContaining('No read permission for category')
            );

            consoleSpy.mockRestore();
        });
    });
});
