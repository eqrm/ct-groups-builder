/**
 * Name Preview Component
 * 
 * Displays a preview of the resolved group name when using variable naming templates.
 * Shows the template with variables replaced by actual person names, or shows the
 * unresolved template if members haven't been selected yet.
 */

import type { FixedMember } from '../models/types';
import { nameVariableParser } from '../utils/NameVariableParser';

export class NamePreview {
    private container: HTMLElement;
    private nameTemplate: string;
    private fixedMembers: FixedMember[];
    private updateTimer: number | null = null;
    private isResolving: boolean = false;

    constructor(container: HTMLElement, nameTemplate: string = '', fixedMembers: FixedMember[] = []) {
        this.container = container;
        this.nameTemplate = nameTemplate;
        this.fixedMembers = fixedMembers;
    }

    /**
     * Update the name template
     */
    setNameTemplate(nameTemplate: string): void {
        this.nameTemplate = nameTemplate;
        this.scheduleUpdate();
    }

    /**
     * Update the fixed members
     */
    setFixedMembers(fixedMembers: FixedMember[]): void {
        this.fixedMembers = fixedMembers;
        this.scheduleUpdate();
    }

    /**
     * Schedule a debounced update
     */
    private scheduleUpdate(): void {
        // Clear existing timer
        if (this.updateTimer !== null) {
            window.clearTimeout(this.updateTimer);
        }

        // Schedule new update after 300ms
        this.updateTimer = window.setTimeout(() => {
            this.render();
        }, 300);
    }

    /**
     * Render the preview component
     */
    async render(): Promise<void> {
        // Clear container
        this.container.innerHTML = '';

        // If no template or no variables, don't show preview
        if (!this.nameTemplate || !nameVariableParser.hasVariables(this.nameTemplate)) {
            return;
        }

        // Create preview container
        const previewDiv = document.createElement('div');
        previewDiv.className = 'name-preview';
        previewDiv.setAttribute('role', 'status');
        previewDiv.setAttribute('aria-live', 'polite');

        // Show loading state if currently resolving
        if (this.isResolving) {
            previewDiv.innerHTML = `
                <div class="name-preview-label">Vorschau:</div>
                <div class="name-preview-value loading">Wird geladen...</div>
            `;
            this.container.appendChild(previewDiv);
            return;
        }

        try {
            this.isResolving = true;

            // Validate variable constraints first
            const validationErrors = nameVariableParser.validateVariableConstraints(
                this.nameTemplate,
                this.fixedMembers
            );

            if (validationErrors.length > 0) {
                // Show validation errors
                previewDiv.innerHTML = `
                    <div class="name-preview-label">Vorschau:</div>
                    <div class="name-preview-value error">
                        ${validationErrors.map(err => `<div class="error-message">${err}</div>`).join('')}
                    </div>
                `;
                this.container.appendChild(previewDiv);
                this.isResolving = false;
                return;
            }

            // Try to resolve variables
            const resolvedName = await nameVariableParser.resolveVariables(
                this.nameTemplate,
                this.fixedMembers
            );

            // Check if all variables were resolved
            const hasUnresolvedVariables = nameVariableParser.hasVariables(resolvedName);

            if (hasUnresolvedVariables) {
                // Some variables couldn't be resolved (e.g., members not selected yet)
                previewDiv.innerHTML = `
                    <div class="name-preview-label">Vorschau:</div>
                    <div class="name-preview-value partial">
                        <span class="preview-text">${this.escapeHtml(resolvedName)}</span>
                        <span class="preview-hint">(Wählen Sie Mitglieder aus, um alle Variablen aufzulösen)</span>
                    </div>
                `;
            } else {
                // All variables resolved successfully
                previewDiv.innerHTML = `
                    <div class="name-preview-label">Vorschau:</div>
                    <div class="name-preview-value resolved">
                        <span class="preview-text">${this.escapeHtml(resolvedName)}</span>
                        <span class="preview-hint">(Aufgelöster Name)</span>
                    </div>
                `;
            }

            this.container.appendChild(previewDiv);
        } catch (error) {
            console.error('Failed to render name preview:', error);
            previewDiv.innerHTML = `
                <div class="name-preview-label">Vorschau:</div>
                <div class="name-preview-value error">
                    Fehler beim Auflösen der Variablen
                </div>
            `;
            this.container.appendChild(previewDiv);
        } finally {
            this.isResolving = false;
        }
    }

    /**
     * Escape HTML to prevent XSS
     */
    private escapeHtml(text: string): string {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Clear the preview
     */
    clear(): void {
        this.container.innerHTML = '';
        if (this.updateTimer !== null) {
            window.clearTimeout(this.updateTimer);
            this.updateTimer = null;
        }
    }

    /**
     * Show a specific message in the preview area
     */
    showMessage(message: string, type: 'info' | 'error' | 'warning' = 'info'): void {
        this.container.innerHTML = `
            <div class="name-preview">
                <div class="name-preview-label">Vorschau:</div>
                <div class="name-preview-value ${type}">
                    ${this.escapeHtml(message)}
                </div>
            </div>
        `;
    }
}
