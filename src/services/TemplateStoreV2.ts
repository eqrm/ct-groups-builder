/**
 * Template Store V2 - Per-Group-Type Storage
 * 
 * This is the new version of TemplateStore that uses per-group-type categories
 * for permission isolation. Each group type has its own template category.
 * 
 * Category naming: "templates-{groupTypeName}" (e.g., "templates-eGroup")
 * 
 * This will eventually replace the old TemplateStore once all components are migrated.
 */

import type { GroupTemplate } from '../models/types';
import {
    getModule,
    getCustomDataCategory,
    createCustomDataCategory,
    getCustomDataValues,
    createCustomDataValue,
    updateCustomDataValue,
    deleteCustomDataValue,
    getCustomDataCategories,
} from '../utils/kv-store';
import type { CustomModuleDataCategory } from '../utils/ct-types';
import { CategoryManager } from './CategoryManager';
import { churchtoolsClient } from '@churchtools/churchtools-client';

export class TemplateStoreV2 {
    private categoryManager: CategoryManager;

    constructor(categoryManager: CategoryManager = new CategoryManager()) {
        this.categoryManager = categoryManager;
    }

    /**
     * Get or create a templates data category for a specific group type
     */
    private async getOrCreateCategory(groupTypeId: number, groupTypeName: string): Promise<CustomModuleDataCategory> {
        const categoryKey = this.categoryManager.getCategoryName(groupTypeId, groupTypeName);
        let category = await getCustomDataCategory<GroupTemplate>(categoryKey);

        if (!category) {
            const module = await getModule();
            category = await createCustomDataCategory({
                customModuleId: module.id,
                shorty: categoryKey,
                name: `Templates: ${groupTypeName}`,
                description: `Group templates for ${groupTypeName}`,
            });
            console.log(`Created templates category for ${groupTypeName}:`, category);
        }

        return category;
    }

    /**
     * Get group type name from group type ID
     */
    private async getGroupTypeName(groupTypeId: number): Promise<string> {
        try {
            const groupTypes = await churchtoolsClient.get('/grouptypes') as any[];
            const groupType = groupTypes.find((gt: any) => gt.id === groupTypeId);
            return groupType?.name || `GroupType-${groupTypeId}`;
        } catch (error) {
            console.error(`Failed to fetch group type name for ID ${groupTypeId}:`, error);
            return `GroupType-${groupTypeId}`;
        }
    }

    /**
     * Create a new template
     */
    async createTemplate(template: GroupTemplate): Promise<GroupTemplate> {
        if (!template.groupTypeId) {
            throw new Error('Template must have a groupTypeId');
        }

        try {
            const groupTypeName = await this.getGroupTypeName(template.groupTypeId);
            const category = await this.getOrCreateCategory(template.groupTypeId, groupTypeName);
            const now = new Date().toISOString();

            const templateData: GroupTemplate = {
                ...template,
                id: template.id || `template_${Date.now()}`,
                createdAt: template.createdAt || now,
                updatedAt: now,
            };

            const result = await createCustomDataValue({
                dataCategoryId: category.id,
                value: JSON.stringify(templateData),
            });

            return {
                ...templateData,
                id: ((result as any).id)?.toString() || templateData.id,
                valueId: (result as any).id,
            };
        } catch (error) {
            console.error('Failed to create template:', error);
            throw new Error(`Failed to create template: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Get templates for a specific group type or all templates
     */
    async getTemplates(groupTypeId?: number): Promise<GroupTemplate[]> {
        try {
            if (groupTypeId) {
                const groupTypeName = await this.getGroupTypeName(groupTypeId);
                const category = await this.getOrCreateCategory(groupTypeId, groupTypeName);
                const values = await getCustomDataValues<GroupTemplate>(category.id);
                return values.map(val => this.normalizeTemplate(val));
            } else {
                const allCategories = await getCustomDataCategories<GroupTemplate>();
                const templateCategories = allCategories.filter(cat => 
                    this.categoryManager.isTemplateCategory(cat.shorty)
                );

                const allTemplates: GroupTemplate[] = [];
                for (const category of templateCategories) {
                    const values = await getCustomDataValues<GroupTemplate>(category.id);
                    const templates = values.map(val => this.normalizeTemplate(val));
                    allTemplates.push(...templates);
                }

                return allTemplates;
            }
        } catch (error) {
            console.error('Failed to load templates:', error);
            return [];
        }
    }

    /**
     * Get a single template by ID
     */
    async getTemplate(id: string, groupTypeId: number): Promise<GroupTemplate | null> {
        try {
            const templates = await this.getTemplates(groupTypeId);
            return templates.find(t => t.id === id) || null;
        } catch (error) {
            console.error('Failed to load template:', error);
            return null;
        }
    }

    /**
     * Update an existing template
     */
    async updateTemplate(id: string, groupTypeId: number, template: Partial<GroupTemplate>): Promise<GroupTemplate> {
        try {
            const existing = await this.getTemplate(id, groupTypeId);
            if (!existing) {
                throw new Error(`Template with ID ${id} not found`);
            }

            const groupTypeName = await this.getGroupTypeName(groupTypeId);
            const category = await this.getOrCreateCategory(groupTypeId, groupTypeName);
            const now = new Date().toISOString();

            const updated: GroupTemplate = {
                ...existing,
                ...template,
                id,
                groupTypeId,
                updatedAt: now,
            };

            const numericId = existing.valueId || existing.id;
            if (!numericId || !Number.isFinite(Number(numericId))) {
                throw new Error(`Cannot update template ${id}: missing numeric KV id`);
            }

            await updateCustomDataValue(
                category.id,
                Number(numericId),
                { value: JSON.stringify(updated) }
            );

            return {
                ...updated,
                valueId: Number(numericId),
            };
        } catch (error) {
            console.error('Failed to update template:', error);
            throw new Error(`Failed to update template: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Delete a template
     */
    async deleteTemplate(id: string, groupTypeId: number): Promise<void> {
        try {
            const groupTypeName = await this.getGroupTypeName(groupTypeId);
            const category = await this.getOrCreateCategory(groupTypeId, groupTypeName);
            const template = await this.getTemplate(id, groupTypeId);

            if (!template) {
                throw new Error(`Template with ID ${id} not found`);
            }

            const numericId = template.valueId || template.id;
            if (!numericId || !Number.isFinite(Number(numericId))) {
                throw new Error(`Cannot delete template ${id}: missing numeric KV id`);
            }

            await deleteCustomDataValue(category.id, Number(numericId));
            console.log(`Deleted template ${id} (valueId ${numericId})`);
        } catch (error) {
            console.error('Failed to delete template:', error);
            throw new Error(`Failed to delete template: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Get templates that the current user has permission to read
     */
    async getTemplatesByPermission(): Promise<GroupTemplate[]> {
        try {
            const allCategories = await getCustomDataCategories<GroupTemplate>();
            const templateCategories = allCategories.filter(cat => 
                this.categoryManager.isTemplateCategory(cat.shorty)
            );

            const accessibleTemplates: GroupTemplate[] = [];
            
            for (const category of templateCategories) {
                try {
                    const values = await getCustomDataValues<GroupTemplate>(category.id);
                    const templates = values.map(val => this.normalizeTemplate(val));
                    accessibleTemplates.push(...templates);
                } catch (error) {
                    console.log(`No read permission for category ${category.shorty}`);
                }
            }

            return accessibleTemplates;
        } catch (error) {
            console.error('Failed to load templates by permission:', error);
            return [];
        }
    }

    /**
     * Normalize a template value from KV store
     */
    private normalizeTemplate(val: any): GroupTemplate {
        const valueId = val.valueId ?? (Number.isFinite(Number(val.id)) ? Number(val.id) : undefined);
        const parsedId = val.id;
        const templateId = (typeof parsedId === 'string' && parsedId.trim() !== '')
            ? parsedId
            : (valueId != null ? valueId.toString() : `template_${Date.now()}`);
        
        const { color: _legacyColor, runtimeFields, ...rest } = Object.fromEntries(
            Object.entries(val).filter(([key]) => !['id', 'dataCategoryId', 'sortKey', 'value', 'valueId'].includes(key))
        );
        
        const cleanedRuntime = Array.isArray(runtimeFields)
            ? runtimeFields.filter((f: string) => f !== 'color')
            : undefined;
        
        return {
            id: templateId,
            valueId,
            runtimeFields: cleanedRuntime,
            ...rest,
        } as GroupTemplate;
    }
}

// Singleton instance
export const templateStoreV2 = new TemplateStoreV2();
