/**
 * Template Store Service - Handles persistent storage of group templates in ChurchTools KV store
 * 
 * Templates are now stored in per-group-type categories for permission isolation.
 * Category naming: "templates-{groupTypeName}" (e.g., "templates-eGroup")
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
} from '../utils/kv-store';
import type { CustomModuleDataCategory } from '../utils/ct-types';
import { CategoryManager } from './CategoryManager';
import { churchtoolsClient } from '@churchtools/churchtools-client';

const CATEGORY_KEY = 'templates';
const CATEGORY_NAME = 'Group Templates';
const CATEGORY_DESCRIPTION = 'Templates for group creation configurations';

export class TemplateStore {
    /**
     * Get or create the templates data category
     */
    private static async getOrCreateCategory(): Promise<CustomModuleDataCategory> {
        let category = await getCustomDataCategory<GroupTemplate>(CATEGORY_KEY);

        if (!category) {
            const module = await getModule();
            category = await createCustomDataCategory({
                customModuleId: module.id,
                shorty: CATEGORY_KEY,
                name: CATEGORY_NAME,
                description: CATEGORY_DESCRIPTION,
            });
            console.log('Created templates category:', category);
        }

        return category;
    }

    /**
     * Load all templates from KV store
     */
    static async loadTemplates(): Promise<GroupTemplate[]> {
        try {
            const category = await this.getOrCreateCategory();
            const values = await getCustomDataValues<GroupTemplate>(category.id) as any[];

            return values.map((val) => {
                const valueId = val.valueId ?? (Number.isFinite(Number(val.id)) ? Number(val.id) : undefined);
                const parsedId = val.id;
                const templateId = (typeof parsedId === 'string' && parsedId.trim() !== '')
                    ? parsedId
                    : (valueId != null ? valueId.toString() : `template_${Date.now()}`);
                const { color: _legacyColor, runtimeFields, ...rest } = Object.fromEntries(
                    Object.entries(val).filter(([key]) => !['id', 'dataCategoryId', 'sortKey', 'value'].includes(key))
                );
                const cleanedRuntime = Array.isArray(runtimeFields)
                    ? runtimeFields.filter((f) => f !== 'color')
                    : undefined;
                return {
                    id: templateId,
                    valueId,
                    runtimeFields: cleanedRuntime,
                    ...rest,
                } as GroupTemplate;
            });
        } catch (error) {
            console.error('Failed to load templates:', error);
            return [];
        }
    }

    /**
     * Save a new template to KV store
     */
    static async saveTemplate(template: GroupTemplate): Promise<GroupTemplate> {
        try {
            const category = await this.getOrCreateCategory();
            const now = new Date().toISOString();

            const { color: _legacyColor, runtimeFields, ...rest } = template as any;
            const templateData: GroupTemplate = {
                ...rest,
                runtimeFields: Array.isArray(runtimeFields) ? runtimeFields.filter((f: string) => f !== 'color') : runtimeFields,
                id: template.id || `template_${Date.now()}`,
                createdAt: template.createdAt || now,
                updatedAt: now,
            };

            const result = await createCustomDataValue(
                {
                    dataCategoryId: category.id,
                    value: JSON.stringify(templateData),
                },
            );

            return {
                ...templateData,
                id: ((result as any).id)?.toString(),
                valueId: (result as any).id,
            };
        } catch (error) {
            console.error('Failed to save template:', error);
            throw new Error(`Failed to save template: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Update an existing template
     */
    static async updateTemplate(templateId: string, updates: Partial<GroupTemplate>): Promise<GroupTemplate> {
        try {
            // Load existing template
            const existing = await this.getTemplate(templateId);
            if (!existing) {
                throw new Error(`Template with ID ${templateId} not found`);
            }

            const category = await this.getOrCreateCategory();
            const now = new Date().toISOString();

            const { color: _legacyColorUpdate, runtimeFields, ...restUpdates } = updates as any;
            const updated: GroupTemplate = {
                ...existing,
                ...restUpdates,
                runtimeFields: Array.isArray(runtimeFields)
                    ? runtimeFields.filter((f: string) => f !== 'color')
                    : existing.runtimeFields?.filter((f) => (f as any) !== 'color'),
                id: templateId,
                updatedAt: now,
            };

            const numericId = Number((updates as any).valueId ?? existing.valueId ?? templateId);
            if (!Number.isFinite(numericId)) {
                // Legacy/non-persisted templates: fall back to creating a new entry
                return this.saveTemplate({ ...updated, id: undefined, valueId: undefined });
            }

            await updateCustomDataValue(
                category.id,
                numericId,
                {
                    value: JSON.stringify(updated),
                },
            );

            return {
                ...updated,
                valueId: numericId,
            };
        } catch (error) {
            console.error('Failed to update template:', error);
            throw new Error(`Failed to update template: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Delete a template from KV store
     */
    static async deleteTemplate(templateId: string): Promise<void> {
        try {
            const category = await this.getOrCreateCategory();
            const template = await this.getTemplate(templateId);
            const numericId = Number(template?.valueId ?? templateId);

            if (!Number.isFinite(numericId)) {
                throw new Error(`Cannot delete template ${templateId}: missing numeric KV id`);
            }

            await deleteCustomDataValue(category.id, numericId);
            console.log(`Deleted template ${templateId} (valueId ${numericId})`);
        } catch (error) {
            console.error('Failed to delete template:', error);
            throw new Error(`Failed to delete template: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Get single template by ID
     */
    static async getTemplate(templateId: string): Promise<GroupTemplate | null> {
        try {
            const templates = await this.loadTemplates();
            return templates.find((t) => t.id === templateId) || null;
        } catch (error) {
            console.error('Failed to load template:', error);
            return null;
        }
    }
}
