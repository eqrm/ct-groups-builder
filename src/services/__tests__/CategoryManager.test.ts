/**
 * Unit tests for CategoryManager
 * 
 * Note: Test framework (vitest) needs to be installed before running tests.
 * Run: npm install -D vitest
 */

import { describe, it, expect } from 'vitest';
import { CategoryManager } from '../CategoryManager';

describe('CategoryManager', () => {
    const manager = new CategoryManager();

    describe('getCategoryName', () => {
        it('should generate valid category name for standard group type', () => {
            const result = manager.getCategoryName(1, 'eGroup');
            expect(result).toBe('templates-eGroup');
        });

        it('should sanitize group type name with spaces', () => {
            const result = manager.getCategoryName(2, 'Small Group');
            expect(result).toBe('templates-Small-Group');
        });

        it('should remove special characters', () => {
            const result = manager.getCategoryName(3, 'Group@Type#123');
            expect(result).toBe('templates-Group-Type-123');
        });

        it('should handle multiple consecutive special chars', () => {
            const result = manager.getCategoryName(4, 'Group   Type!!!');
            expect(result).toBe('templates-Group-Type');
        });

        it('should trim leading/trailing special chars', () => {
            const result = manager.getCategoryName(5, '  --Group--  ');
            expect(result).toBe('templates-Group');
        });
    });

    describe('getRequestCategoryName', () => {
        it('should generate valid request category name', () => {
            const result = manager.getRequestCategoryName(1, 'eGroup');
            expect(result).toBe('requests-eGroup');
        });

        it('should sanitize group type name with spaces', () => {
            const result = manager.getRequestCategoryName(2, 'Small Group');
            expect(result).toBe('requests-Small-Group');
        });

        it('should remove special characters', () => {
            const result = manager.getRequestCategoryName(3, 'Group@Type#123');
            expect(result).toBe('requests-Group-Type-123');
        });
    });

    describe('isValidCategoryName', () => {
        it('should validate correct template category names', () => {
            expect(manager.isValidCategoryName('templates-eGroup')).toBe(true);
            expect(manager.isValidCategoryName('templates-Small-Group')).toBe(true);
            expect(manager.isValidCategoryName('templates-Group_Type_123')).toBe(true);
        });

        it('should validate correct request category names', () => {
            expect(manager.isValidCategoryName('requests-eGroup')).toBe(true);
            expect(manager.isValidCategoryName('requests-Small-Group')).toBe(true);
        });

        it('should reject invalid category names', () => {
            expect(manager.isValidCategoryName('invalid')).toBe(false);
            expect(manager.isValidCategoryName('templates')).toBe(false);
            expect(manager.isValidCategoryName('templates-')).toBe(false);
            expect(manager.isValidCategoryName('other-eGroup')).toBe(false);
            expect(manager.isValidCategoryName('templates-Group@Type')).toBe(false);
        });
    });

    describe('extractGroupTypeName', () => {
        it('should extract group type name from template category', () => {
            expect(manager.extractGroupTypeName('templates-eGroup')).toBe('eGroup');
            expect(manager.extractGroupTypeName('templates-Small-Group')).toBe('Small-Group');
        });

        it('should extract group type name from request category', () => {
            expect(manager.extractGroupTypeName('requests-eGroup')).toBe('eGroup');
            expect(manager.extractGroupTypeName('requests-Small-Group')).toBe('Small-Group');
        });

        it('should return null for invalid category names', () => {
            expect(manager.extractGroupTypeName('invalid')).toBeNull();
            expect(manager.extractGroupTypeName('templates')).toBeNull();
            expect(manager.extractGroupTypeName('other-eGroup')).toBeNull();
        });
    });

    describe('isTemplateCategory', () => {
        it('should identify template categories', () => {
            expect(manager.isTemplateCategory('templates-eGroup')).toBe(true);
            expect(manager.isTemplateCategory('templates-Small-Group')).toBe(true);
        });

        it('should reject non-template categories', () => {
            expect(manager.isTemplateCategory('requests-eGroup')).toBe(false);
            expect(manager.isTemplateCategory('other-eGroup')).toBe(false);
            expect(manager.isTemplateCategory('eGroup')).toBe(false);
        });
    });

    describe('isRequestCategory', () => {
        it('should identify request categories', () => {
            expect(manager.isRequestCategory('requests-eGroup')).toBe(true);
            expect(manager.isRequestCategory('requests-Small-Group')).toBe(true);
        });

        it('should reject non-request categories', () => {
            expect(manager.isRequestCategory('templates-eGroup')).toBe(false);
            expect(manager.isRequestCategory('other-eGroup')).toBe(false);
            expect(manager.isRequestCategory('eGroup')).toBe(false);
        });
    });
});
