/**
 * Unit tests for NameVariableParser
 * 
 * Note: Test framework (vitest) needs to be installed before running tests.
 * Run: npm install -D vitest
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NameVariableParser } from '../NameVariableParser';
import type { FixedMember } from '../../models/types';

// Mock the ChurchTools client
vi.mock('@churchtools/churchtools-client', () => ({
    churchtoolsClient: {
        get: vi.fn(),
    },
}));

import { churchtoolsClient } from '@churchtools/churchtools-client';

describe('NameVariableParser', () => {
    let parser: NameVariableParser;

    beforeEach(() => {
        vi.clearAllMocks();
        parser = new NameVariableParser();
    });

    describe('parseVariables', () => {
        it('should parse first name variable', () => {
            const template = '{first.name.role.9}';
            const result = parser.parseVariables(template);

            expect(result).toHaveLength(1);
            expect(result[0].fullMatch).toBe('{first.name.role.9}');
            expect(result[0].nameType).toBe('first');
            expect(result[0].roleId).toBe(9);
        });

        it('should parse last name variable', () => {
            const template = '{last.name.role.10}';
            const result = parser.parseVariables(template);

            expect(result).toHaveLength(1);
            expect(result[0].fullMatch).toBe('{last.name.role.10}');
            expect(result[0].nameType).toBe('last');
            expect(result[0].roleId).toBe(10);
        });

        it('should parse multiple variables in template', () => {
            const template = 'YG-{first.name.role.9}-{last.name.role.10}';
            const result = parser.parseVariables(template);

            expect(result).toHaveLength(2);
            expect(result[0].nameType).toBe('first');
            expect(result[0].roleId).toBe(9);
            expect(result[1].nameType).toBe('last');
            expect(result[1].roleId).toBe(10);
        });

        it('should parse same role referenced multiple times', () => {
            const template = '{first.name.role.9} {last.name.role.9}';
            const result = parser.parseVariables(template);

            expect(result).toHaveLength(2);
            expect(result[0].roleId).toBe(9);
            expect(result[1].roleId).toBe(9);
        });

        it('should return empty array for template without variables', () => {
            const template = 'YG-Static-Name';
            const result = parser.parseVariables(template);

            expect(result).toHaveLength(0);
        });

        it('should ignore invalid variable formats', () => {
            const template = '{invalid} {first.name} {name.role.9}';
            const result = parser.parseVariables(template);

            expect(result).toHaveLength(0);
        });

        it('should handle multi-digit role IDs', () => {
            const template = '{first.name.role.123}';
            const result = parser.parseVariables(template);

            expect(result).toHaveLength(1);
            expect(result[0].roleId).toBe(123);
        });
    });

    describe('resolveVariables', () => {
        beforeEach(() => {
            // Mock person API responses
            vi.mocked(churchtoolsClient.get).mockImplementation((url: string) => {
                if (url === '/persons/5') {
                    return Promise.resolve({
                        data: { firstName: 'John', lastName: 'Smith' },
                    } as any);
                }
                if (url === '/persons/8') {
                    return Promise.resolve({
                        data: { firstName: 'Jane', lastName: 'Doe' },
                    } as any);
                }
                return Promise.reject(new Error('Person not found'));
            });
        });

        it('should resolve first name variable', async () => {
            const template = 'YG-{first.name.role.9}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
            ];

            const result = await parser.resolveVariables(template, members);

            expect(result).toBe('YG-John');
        });

        it('should resolve last name variable', async () => {
            const template = 'YG-{last.name.role.9}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
            ];

            const result = await parser.resolveVariables(template, members);

            expect(result).toBe('YG-Smith');
        });

        it('should resolve multiple variables', async () => {
            const template = '{first.name.role.9}-{last.name.role.10}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
                { personId: 8, groupTypeRoleId: 10 },
            ];

            const result = await parser.resolveVariables(template, members);

            expect(result).toBe('John-Doe');
        });

        it('should replace with empty string if no member for role', async () => {
            const template = 'YG-{first.name.role.9}-{last.name.role.99}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
            ];

            const result = await parser.resolveVariables(template, members);

            expect(result).toBe('YG-John-');
        });

        it('should handle empty members array', async () => {
            const template = 'YG-{first.name.role.9}';
            const members: FixedMember[] = [];

            const result = await parser.resolveVariables(template, members);

            expect(result).toBe('YG-');
        });

        it('should cache person data', async () => {
            const template = '{first.name.role.9} {last.name.role.9}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
            ];

            const result = await parser.resolveVariables(template, members);

            expect(result).toBe('John Smith');
            // Should only call API once due to caching
            expect(churchtoolsClient.get).toHaveBeenCalledTimes(1);
        });

        it('should handle API errors gracefully', async () => {
            vi.mocked(churchtoolsClient.get).mockRejectedValue(new Error('Network error'));

            const template = 'YG-{first.name.role.9}';
            const members: FixedMember[] = [
                { personId: 999, groupTypeRoleId: 9 },
            ];

            const result = await parser.resolveVariables(template, members);

            // Should replace with empty string on error
            expect(result).toBe('YG-');
        });

        it('should not modify template without variables', async () => {
            const template = 'YG-Static-Name';
            const members: FixedMember[] = [];

            const result = await parser.resolveVariables(template, members);

            expect(result).toBe('YG-Static-Name');
            expect(churchtoolsClient.get).not.toHaveBeenCalled();
        });
    });

    describe('validateVariableConstraints', () => {
        it('should pass validation when each role has ≤1 member', () => {
            const template = '{first.name.role.9}-{last.name.role.10}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
                { personId: 8, groupTypeRoleId: 10 },
            ];

            const errors = parser.validateVariableConstraints(template, members);

            expect(errors).toHaveLength(0);
        });

        it('should allow variable role with no members', () => {
            const template = '{first.name.role.9}';
            const members: FixedMember[] = [];

            const errors = parser.validateVariableConstraints(template, members);

            expect(errors).toHaveLength(0);
        });

        it('should fail validation when role has >1 member', () => {
            const template = '{first.name.role.9}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
                { personId: 8, groupTypeRoleId: 9 },
            ];

            const errors = parser.validateVariableConstraints(template, members);

            expect(errors).toHaveLength(1);
            expect(errors[0]).toContain('Role ID 9');
            expect(errors[0]).toContain('has 2 members');
        });

        it('should report multiple role violations', () => {
            const template = '{first.name.role.9}-{last.name.role.10}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
                { personId: 6, groupTypeRoleId: 9 },
                { personId: 8, groupTypeRoleId: 10 },
                { personId: 9, groupTypeRoleId: 10 },
            ];

            const errors = parser.validateVariableConstraints(template, members);

            expect(errors).toHaveLength(2);
        });

        it('should not validate roles not used in template', () => {
            const template = '{first.name.role.9}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
                { personId: 6, groupTypeRoleId: 10 },
                { personId: 7, groupTypeRoleId: 10 },
                { personId: 8, groupTypeRoleId: 10 },
            ];

            const errors = parser.validateVariableConstraints(template, members);

            // Role 10 has multiple members but not used in template - should pass
            expect(errors).toHaveLength(0);
        });

        it('should pass validation for template without variables', () => {
            const template = 'YG-Static-Name';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
                { personId: 6, groupTypeRoleId: 9 },
            ];

            const errors = parser.validateVariableConstraints(template, members);

            expect(errors).toHaveLength(0);
        });
    });

    describe('hasVariables', () => {
        it('should return true for template with variables', () => {
            expect(parser.hasVariables('{first.name.role.9}')).toBe(true);
            expect(parser.hasVariables('YG-{first.name.role.9}')).toBe(true);
        });

        it('should return false for template without variables', () => {
            expect(parser.hasVariables('YG-Static-Name')).toBe(false);
            expect(parser.hasVariables('')).toBe(false);
        });
    });

    describe('getReferencedRoleIds', () => {
        it('should return all unique role IDs from template', () => {
            const template = '{first.name.role.9}-{last.name.role.10}';
            const roleIds = parser.getReferencedRoleIds(template);

            expect(roleIds).toHaveLength(2);
            expect(roleIds).toContain(9);
            expect(roleIds).toContain(10);
        });

        it('should deduplicate role IDs', () => {
            const template = '{first.name.role.9} {last.name.role.9}';
            const roleIds = parser.getReferencedRoleIds(template);

            expect(roleIds).toHaveLength(1);
            expect(roleIds).toContain(9);
        });

        it('should return empty array for no variables', () => {
            const template = 'YG-Static-Name';
            const roleIds = parser.getReferencedRoleIds(template);

            expect(roleIds).toHaveLength(0);
        });
    });

    describe('clearCache', () => {
        it('should clear person cache', async () => {
            vi.mocked(churchtoolsClient.get).mockResolvedValue({
                data: { firstName: 'John', lastName: 'Smith' },
            } as any);

            const template = '{first.name.role.9}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
            ];

            // First call - should hit API
            await parser.resolveVariables(template, members);
            expect(churchtoolsClient.get).toHaveBeenCalledTimes(1);

            // Second call - should use cache
            await parser.resolveVariables(template, members);
            expect(churchtoolsClient.get).toHaveBeenCalledTimes(1);

            // Clear cache
            parser.clearCache();

            // Third call - should hit API again
            await parser.resolveVariables(template, members);
            expect(churchtoolsClient.get).toHaveBeenCalledTimes(2);
        });
    });

    describe('edge cases', () => {
        it('should handle complex template with mixed content', async () => {
            vi.mocked(churchtoolsClient.get).mockResolvedValue({
                data: { firstName: 'John', lastName: 'Smith' },
            } as any);

            const template = 'YG-{first.name.role.9}-Campus-{last.name.role.9}-2025';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
            ];

            const result = await parser.resolveVariables(template, members);

            expect(result).toBe('YG-John-Campus-Smith-2025');
        });

        it('should handle person with missing name fields', async () => {
            vi.mocked(churchtoolsClient.get).mockResolvedValue({
                data: { firstName: '', lastName: '' },
            } as any);

            const template = '{first.name.role.9}-{last.name.role.9}';
            const members: FixedMember[] = [
                { personId: 5, groupTypeRoleId: 9 },
            ];

            const result = await parser.resolveVariables(template, members);

            expect(result).toBe('-');
        });

        it('should handle role ID 0', () => {
            const template = '{first.name.role.0}';
            const result = parser.parseVariables(template);

            expect(result).toHaveLength(1);
            expect(result[0].roleId).toBe(0);
        });
    });
});
