/**
 * Settings Panel Component
 * 
 * Displays and manages application-wide settings, particularly the approval workflow toggle.
 * Only accessible to users with write permission on the __settings__ category.
 */

import type { AppSettings } from '../models/types';
import { SettingsService } from '../services/SettingsService';
import { toast } from '../utils/toast-instance';
import { LoadingSpinner } from './LoadingSpinner';

export class SettingsPanel {
    private container: HTMLElement;
    private settingsService: SettingsService;
    private currentSettings: AppSettings | null = null;
    private originalSettings: AppSettings | null = null;
    private isDirty: boolean = false;
    private hasPermission: boolean = true;

    constructor(container: HTMLElement) {
        this.container = container;
        this.settingsService = new SettingsService();
    }

    /**
     * Initialize the settings panel
     */
    async init(): Promise<void> {
        this.showLoading();
        
        try {
            // Load current settings
            this.currentSettings = await this.settingsService.getSettings();
            this.originalSettings = { ...this.currentSettings };
            this.hasPermission = true;
            
            // Render the panel
            this.render();
        } catch (error) {
            console.error('Failed to load settings:', error);
            
            // Check if it's a permission error
            if (error instanceof Error && error.message.includes('permission')) {
                this.hasPermission = false;
                this.showAccessDenied();
            } else {
                this.showError('Fehler beim Laden der Einstellungen. Bitte versuchen Sie es später erneut.');
            }
        }
    }

    /**
     * Render the settings panel
     */
    private render(): void {
        if (!this.currentSettings) {
            return;
        }

        this.container.innerHTML = '';

        // Create panel container
        const panel = document.createElement('div');
        panel.className = 'settings-panel';

        // Header
        const header = document.createElement('div');
        header.className = 'settings-header';
        header.innerHTML = `
            <h2>Einstellungen</h2>
            <p>Konfigurieren Sie globale Anwendungseinstellungen</p>
        `;
        panel.appendChild(header);

        // Settings form
        const form = document.createElement('div');
        form.className = 'settings-form';

        // Approval workflow toggle
        const workflowSection = this.createToggleSetting(
            'approvalWorkflowEnabled',
            'Genehmigungs-Workflow aktivieren',
            'Wenn aktiviert, werden neue Gruppenanfragen zur Genehmigung eingereicht, anstatt sofort erstellt zu werden.',
            this.currentSettings.approvalWorkflowEnabled
        );
        form.appendChild(workflowSection);

        // Version info (read-only)
        const versionSection = document.createElement('div');
        versionSection.className = 'settings-section version-info';
        versionSection.innerHTML = `
            <div class="setting-label">Version</div>
            <div class="setting-value">${this.currentSettings.version}</div>
        `;
        form.appendChild(versionSection);

        panel.appendChild(form);

        // Action buttons
        const actions = document.createElement('div');
        actions.className = 'settings-actions';
        
        const saveButton = document.createElement('button');
        saveButton.className = 'btn btn-primary';
        saveButton.textContent = 'Speichern';
        saveButton.disabled = !this.isDirty;
        saveButton.addEventListener('click', () => this.handleSave());
        
        const cancelButton = document.createElement('button');
        cancelButton.className = 'btn btn-secondary';
        cancelButton.textContent = 'Abbrechen';
        cancelButton.disabled = !this.isDirty;
        cancelButton.addEventListener('click', () => this.handleCancel());
        
        actions.appendChild(saveButton);
        actions.appendChild(cancelButton);
        panel.appendChild(actions);

        this.container.appendChild(panel);
    }

    /**
     * Create a toggle setting row
     */
    private createToggleSetting(
        key: keyof AppSettings,
        label: string,
        description: string,
        value: boolean
    ): HTMLElement {
        const section = document.createElement('div');
        section.className = 'settings-section';

        const labelElement = document.createElement('div');
        labelElement.className = 'setting-label';
        labelElement.textContent = label;

        const descElement = document.createElement('div');
        descElement.className = 'setting-description';
        descElement.textContent = description;

        const toggle = document.createElement('label');
        toggle.className = 'toggle-switch';
        toggle.setAttribute('role', 'switch');
        toggle.setAttribute('aria-checked', value.toString());

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = value;
        input.addEventListener('change', (e) => {
            const target = e.target as HTMLInputElement;
            this.handleToggleChange(key, target.checked);
            toggle.setAttribute('aria-checked', target.checked.toString());
        });

        const slider = document.createElement('span');
        slider.className = 'toggle-slider';

        toggle.appendChild(input);
        toggle.appendChild(slider);

        const container = document.createElement('div');
        container.className = 'setting-row';
        
        const textContainer = document.createElement('div');
        textContainer.className = 'setting-text';
        textContainer.appendChild(labelElement);
        textContainer.appendChild(descElement);
        
        container.appendChild(textContainer);
        container.appendChild(toggle);
        
        section.appendChild(container);

        return section;
    }

    /**
     * Handle toggle change
     */
    private handleToggleChange(key: keyof AppSettings, value: boolean): void {
        if (!this.currentSettings) return;

        // Type guard to ensure we only set boolean values
        if (key === 'approvalWorkflowEnabled') {
            this.currentSettings[key] = value;
            this.checkDirty();
            this.render();
        }
    }

    /**
     * Check if settings have been modified
     */
    private checkDirty(): void {
        if (!this.currentSettings || !this.originalSettings) {
            this.isDirty = false;
            return;
        }

        this.isDirty = 
            this.currentSettings.approvalWorkflowEnabled !== this.originalSettings.approvalWorkflowEnabled;
    }

    /**
     * Handle save button click
     */
    private async handleSave(): Promise<void> {
        if (!this.currentSettings) return;

        this.showLoading();

        try {
            await this.settingsService.saveSettings(this.currentSettings);
            
            // Update original settings
            this.originalSettings = { ...this.currentSettings };
            this.isDirty = false;
            
            toast.showSuccess('Einstellungen erfolgreich gespeichert');
            this.render();
        } catch (error) {
            console.error('Failed to save settings:', error);
            toast.showError('Fehler beim Speichern der Einstellungen');
            this.render();
        }
    }

    /**
     * Handle cancel button click
     */
    private handleCancel(): void {
        if (!this.originalSettings) return;

        // Revert to original settings
        this.currentSettings = { ...this.originalSettings };
        this.isDirty = false;
        this.render();
    }

    /**
     * Show loading state
     */
    private showLoading(): void {
        const spinner = new LoadingSpinner('Laden...');
        this.container.innerHTML = '';
        this.container.appendChild(spinner.render());
    }

    /**
     * Show error message
     */
    private showError(message: string): void {
        this.container.innerHTML = `
            <div class="settings-panel">
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <p class="error-message">${message}</p>
                </div>
            </div>
        `;
    }

    /**
     * Show access denied message
     */
    private showAccessDenied(): void {
        this.container.innerHTML = `
            <div class="settings-panel">
                <div class="access-denied">
                    <div class="access-denied-icon">🔒</div>
                    <h2>Zugriff verweigert</h2>
                    <p>Sie haben keine Berechtigung, die Einstellungen anzuzeigen oder zu ändern.</p>
                    <p class="access-denied-detail">
                        Um auf die Einstellungen zugreifen zu können, benötigen Sie Schreibrechte 
                        für die Kategorie "__settings__" im ChurchTools Custom Module.
                    </p>
                </div>
            </div>
        `;
    }

    /**
     * Get current settings
     */
    getCurrentSettings(): AppSettings | null {
        return this.currentSettings;
    }

    /**
     * Check if user has permission to view settings
     */
    hasViewPermission(): boolean {
        return this.hasPermission;
    }
}
