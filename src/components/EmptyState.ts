/**
 * Empty State Component
 * Displays a centered message when no content is available
 */

export type EmptyStateVariant = 'empty' | 'error' | 'no-results';

export interface EmptyStateOptions {
    icon?: string;
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
    variant?: EmptyStateVariant;
}

export class EmptyState {
    private icon?: string;
    private title: string;
    private description?: string;
    private actionLabel?: string;
    private onAction?: () => void;
    private variant: EmptyStateVariant;

    constructor(options: EmptyStateOptions) {
        this.icon = options.icon;
        this.title = options.title;
        this.description = options.description;
        this.actionLabel = options.actionLabel;
        this.onAction = options.onAction;
        this.variant = options.variant || 'empty';
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = `empty-state empty-state-${this.variant}`;

        let iconHtml = '';
        if (this.icon) {
            iconHtml = `<div class="empty-state-icon">${this.icon}</div>`;
        }

        let descriptionHtml = '';
        if (this.description) {
            descriptionHtml = `<p class="empty-state-description">${this.description}</p>`;
        }

        let actionHtml = '';
        if (this.actionLabel && this.onAction) {
            actionHtml = `<button id="empty-state-action" class="btn btn-primary" type="button">${this.actionLabel}</button>`;
        }

        container.innerHTML = `
            ${iconHtml}
            <h3 class="empty-state-title">${this.title}</h3>
            ${descriptionHtml}
            ${actionHtml}
        `;

        if (this.onAction) {
            const button = container.querySelector('#empty-state-action');
            if (button) {
                button.addEventListener('click', () => this.onAction?.());
            }
        }

        return container;
    }
}
