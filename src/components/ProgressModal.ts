/**
 * Progress Modal Component
 * 
 * Displays a modal with a progress bar for long-running operations.
 * Shows progress percentage, status text, and optional cancel button.
 */

import { ProgressBar } from './ProgressBar';
import { setupFocusTrap, type FocusTrapInstance } from '../utils/focus-trap';

export interface ProgressModalOptions {
    title: string;
    cancelable?: boolean;
    onCancel?: () => void;
}

export class ProgressModal {
    private container: HTMLElement;
    private overlay: HTMLElement;
    private progressBar: ProgressBar;
    private statusText: HTMLElement;
    private options: ProgressModalOptions;
    private isCanceled: boolean = false;
    private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
    private focusTrap: FocusTrapInstance | null = null;

    constructor(options: ProgressModalOptions) {
        this.options = options;
        this.progressBar = new ProgressBar({
            value: 0,
            size: 'lg',
            variant: 'primary',
            label: options.title
        });

        // Create modal structure
        this.overlay = document.createElement('div');
        this.overlay.className = 'modal-overlay';
        this.overlay.setAttribute('role', 'dialog');
        this.overlay.setAttribute('aria-modal', 'true');
        this.overlay.setAttribute('aria-labelledby', 'progress-modal-title');

        this.container = document.createElement('div');
        this.container.className = 'progress-modal';

        this.statusText = document.createElement('p');
        this.statusText.className = 'progress-status';
        this.statusText.textContent = 'Starten...';

        this.render();
    }

    /**
     * Render the modal
     */
    private render(): void {
        this.container.innerHTML = `
            <div class="progress-modal-content">
                <h3 id="progress-modal-title">${this.escapeHtml(this.options.title)}</h3>
                <div class="progress-modal-body">
                    <div class="progress-bar-container"></div>
                    <p class="progress-status"></p>
                </div>
                ${this.options.cancelable ? `
                    <div class="progress-modal-footer">
                        <button type="button" class="btn btn-secondary" data-action="cancel">
                            Abbrechen
                        </button>
                    </div>
                ` : ''}
            </div>
        `;

        const progressContainer = this.container.querySelector('.progress-bar-container');
        if (progressContainer) {
            progressContainer.appendChild(this.progressBar.render());
        }

        const statusElement = this.container.querySelector('.progress-status');
        if (statusElement) {
            this.statusText = statusElement as HTMLElement;
        }

        // Attach cancel handler
        if (this.options.cancelable) {
            const cancelBtn = this.container.querySelector('[data-action="cancel"]');
            if (cancelBtn) {
                cancelBtn.addEventListener('click', () => this.handleCancel());
            }
        }

        this.overlay.appendChild(this.container);
    }

    /**
     * Show the modal
     */
    show(): void {
        document.body.appendChild(this.overlay);
        document.body.style.overflow = 'hidden';
        
        // Setup keyboard handler for ESC (only if cancelable)
        if (this.options.cancelable) {
            this.keydownHandler = (e: KeyboardEvent) => {
                if (e.key === 'Escape') {
                    this.handleCancel();
                }
            };
            document.addEventListener('keydown', this.keydownHandler);
        }

        // Setup focus trap
        this.focusTrap = setupFocusTrap(this.container);
        this.focusTrap.activate();
    }

    /**
     * Hide the modal
     */
    hide(): void {
        // Deactivate focus trap
        if (this.focusTrap) {
            this.focusTrap.deactivate();
            this.focusTrap = null;
        }

        // Remove keyboard handler
        if (this.keydownHandler) {
            document.removeEventListener('keydown', this.keydownHandler);
            this.keydownHandler = null;
        }

        if (this.overlay.parentNode) {
            this.overlay.parentNode.removeChild(this.overlay);
        }
        document.body.style.overflow = '';
    }

    /**
     * Update progress
     * @param current - Current item count
     * @param total - Total item count
     * @param statusMessage - Optional status message
     */
    updateProgress(current: number, total: number, statusMessage?: string): void {
        const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
        this.progressBar.setValue(percentage);

        const defaultMessage = `Verarbeite ${current} von ${total}...`;
        this.statusText.textContent = statusMessage || defaultMessage;
    }

    /**
     * Set indeterminate state
     */
    setIndeterminate(message: string = 'Wird verarbeitet...'): void {
        this.progressBar.setIndeterminate(true);
        this.statusText.textContent = message;
    }

    /**
     * Mark as complete
     */
    setComplete(message: string = 'Abgeschlossen!'): void {
        this.progressBar.setValue(100);
        this.statusText.textContent = message;
    }

    /**
     * Handle cancel button click
     */
    private handleCancel(): void {
        this.isCanceled = true;
        if (this.options.onCancel) {
            this.options.onCancel();
        }
    }

    /**
     * Check if operation was canceled
     */
    wasCanceled(): boolean {
        return this.isCanceled;
    }

    /**
     * Escape HTML to prevent XSS
     */
    private escapeHtml(text: string): string {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
