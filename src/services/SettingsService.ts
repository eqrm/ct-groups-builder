/**
 * SettingsService
 * 
 * Manages application settings stored in ChurchTools Custom Module KV store.
 * Settings are stored in a special '__settings__' category for centralized configuration.
 */

import type { AppSettings } from '../models/types';
import {
    getModule,
    getCustomDataCategory,
    createCustomDataCategory,
    getCustomDataValues,
    createCustomDataValue,
    updateCustomDataValue,
    SETTINGS_CATEGORY,
} from '../utils/kv-store';

/**
 * Default settings when none exist
 */
const DEFAULT_SETTINGS: AppSettings = {
    approvalWorkflowEnabled: false,
    version: '1.0.0',
};

export class SettingsService {
    private cachedSettings: AppSettings | null = null;
    private cacheTimestamp: number = 0;
    private readonly CACHE_TTL = 60000; // 1 minute cache

    /**
     * Get application settings, using cache if available
     * @returns Current application settings
     */
    async getSettings(): Promise<AppSettings> {
        // Check cache first
        const now = Date.now();
        if (this.cachedSettings && (now - this.cacheTimestamp) < this.CACHE_TTL) {
            return this.cachedSettings;
        }

        try {
            // Get or create settings category
            let category = await getCustomDataCategory<AppSettings>(SETTINGS_CATEGORY);
            
            if (!category) {
                console.log('Settings category does not exist, creating...');
                const module = await getModule();
                category = await createCustomDataCategory({
                    customModuleId: module.id,
                    shorty: SETTINGS_CATEGORY,
                    name: 'Application Settings',
                    description: 'Global application settings and configuration',
                });
            }

            // Get settings values
            const values = await getCustomDataValues<AppSettings>(category.id);
            
            let settings: AppSettings;
            
            if (values.length === 0) {
                // No settings exist, create default
                console.log('No settings found, creating defaults...');
                settings = await this.createDefaultSettings(category.id);
            } else {
                // Use first settings value (there should only be one)
                const settingsValue = values[0];
                settings = {
                    approvalWorkflowEnabled: settingsValue.approvalWorkflowEnabled ?? DEFAULT_SETTINGS.approvalWorkflowEnabled,
                    version: settingsValue.version ?? DEFAULT_SETTINGS.version,
                };
            }

            // Update cache
            this.cachedSettings = settings;
            this.cacheTimestamp = now;

            return settings;
        } catch (error) {
            console.error('Error loading settings:', error);
            // Return defaults on error
            return DEFAULT_SETTINGS;
        }
    }

    /**
     * Save application settings
     * @param settings - Settings to save
     */
    async saveSettings(settings: AppSettings): Promise<void> {
        try {
            // Get or create settings category
            let category = await getCustomDataCategory<AppSettings>(SETTINGS_CATEGORY);
            
            if (!category) {
                const module = await getModule();
                category = await createCustomDataCategory({
                    customModuleId: module.id,
                    shorty: SETTINGS_CATEGORY,
                    name: 'Application Settings',
                    description: 'Global application settings and configuration',
                });
            }

            // Get existing values
            const values = await getCustomDataValues<AppSettings>(category.id);
            
            const settingsPayload = {
                value: JSON.stringify(settings),
                dataCategoryId: category.id,
            };

            if (values.length === 0) {
                // Create new settings
                await createCustomDataValue(settingsPayload);
            } else {
                // Update existing settings
                const existingValue = values[0];
                await updateCustomDataValue(
                    category.id,
                    existingValue.id,
                    settingsPayload
                );
            }

            // Update cache
            this.cachedSettings = settings;
            this.cacheTimestamp = Date.now();

            console.log('Settings saved successfully:', settings);
        } catch (error) {
            console.error('Error saving settings:', error);
            throw new Error('Failed to save settings. Please check your permissions.');
        }
    }

    /**
     * Create default settings
     * @param categoryId - Category ID to store settings in
     * @returns Default settings
     */
    private async createDefaultSettings(categoryId: number): Promise<AppSettings> {
        const settingsPayload = {
            value: JSON.stringify(DEFAULT_SETTINGS),
            dataCategoryId: categoryId,
        };

        await createCustomDataValue(settingsPayload);
        return DEFAULT_SETTINGS;
    }

    /**
     * Clear settings cache (useful for testing or forced refresh)
     */
    clearCache(): void {
        this.cachedSettings = null;
        this.cacheTimestamp = 0;
    }

    /**
     * Check if approval workflow is enabled
     * @returns true if approval workflow is enabled
     */
    async isApprovalWorkflowEnabled(): Promise<boolean> {
        const settings = await this.getSettings();
        return settings.approvalWorkflowEnabled;
    }

    /**
     * Toggle approval workflow on/off
     * @param enabled - Whether to enable approval workflow
     */
    async setApprovalWorkflow(enabled: boolean): Promise<void> {
        const settings = await this.getSettings();
        settings.approvalWorkflowEnabled = enabled;
        await this.saveSettings(settings);
    }
}

// Singleton instance
export const settingsService = new SettingsService();
