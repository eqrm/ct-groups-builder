/**
 * ConfirmationDialog Component
 * 
 * A modal dialog for confirming user actions with support for dangerous operations.
 */

import { setupFocusTrap, type FocusTrapInstance } from '../utils/focus-trap';

export interface ConfirmationDialogOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean; // Use red button for destructive actions
}

export class ConfirmationDialog {
    private overlay: HTMLElement | null = null;
    private dialog: HTMLElement | null = null;
    private resolveCallback: ((confirmed: boolean) => void) | null = null;
    private focusTrap: FocusTrapInstance | null = null;
    private keydownHandler: ((e: KeyboardEvent) => void) | null = null;

    /**
     * Show a confirmation dialog and return a promise that resolves with the user's choice
     */
    show(options: ConfirmationDialogOptions): Promise<boolean> {
        return new Promise((resolve) => {
            this.resolveCallback = resolve;
            this.render(options);
            this.setupKeyboardHandlers();
            this.setupFocusTrap();
        });
    }

    private render(options: ConfirmationDialogOptions): void {
        const {
            title,
            message,
            confirmText = 'Bestätigen',
            cancelText = 'Abbrechen',
            isDanger = false
        } = options;

        // Create overlay
        this.overlay = document.createElement('div');
        this.overlay.className = 'confirmation-overlay';
        this.overlay.setAttribute('role', 'dialog');
        this.overlay.setAttribute('aria-modal', 'true');
        this.overlay.setAttribute('aria-labelledby', 'confirmation-title');
        this.overlay.setAttribute('aria-describedby', 'confirmation-message');

        // Create dialog
        this.dialog = document.createElement('div');
        this.dialog.className = 'confirmation-dialog';

        // Title
        const titleEl = document.createElement('h3');
        titleEl.id = 'confirmation-title';
        titleEl.className = 'confirmation-title';
        titleEl.textContent = title;
        this.dialog.appendChild(titleEl);

        // Message
        const messageEl = document.createElement('p');
        messageEl.id = 'confirmation-message';
        messageEl.className = 'confirmation-message';
        messageEl.textContent = message;
        this.dialog.appendChild(messageEl);

        // Buttons
        const buttonsEl = document.createElement('div');
        buttonsEl.className = 'confirmation-buttons';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn btn-secondary';
        cancelBtn.textContent = cancelText;
        cancelBtn.addEventListener('click', () => this.handleCancel());
        buttonsEl.appendChild(cancelBtn);

        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'button';
        confirmBtn.className = isDanger ? 'btn btn-danger' : 'btn btn-primary';
        confirmBtn.textContent = confirmText;
        confirmBtn.setAttribute('autofocus', '');
        confirmBtn.addEventListener('click', () => this.handleConfirm());
        buttonsEl.appendChild(confirmBtn);

        this.dialog.appendChild(buttonsEl);
        this.overlay.appendChild(this.dialog);

        // Click outside to cancel
        this.overlay.addEventListener('click', (e) => {
            if (e.target === this.overlay) {
                this.handleCancel();
            }
        });

        document.body.appendChild(this.overlay);

        // Trigger animation
        requestAnimationFrame(() => {
            this.overlay?.classList.add('confirmation-show');
        });
    }

    private setupKeyboardHandlers(): void {
        this.keydownHandler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                this.handleCancel();
            } else if (e.key === 'Enter' && e.target instanceof HTMLButtonElement) {
                // Let button click handler take care of it
                return;
            }
        };

        document.addEventListener('keydown', this.keydownHandler);
    }

    private setupFocusTrap(): void {
        if (!this.dialog) return;

        this.focusTrap = setupFocusTrap(this.dialog);
        this.focusTrap.activate();
    }

    private handleConfirm(): void {
        this.close(true);
    }

    private handleCancel(): void {
        this.close(false);
    }

    private close(confirmed: boolean): void {
        // Deactivate focus trap
        if (this.focusTrap) {
            this.focusTrap.deactivate();
            this.focusTrap = null;
        }

        // Remove keydown handler
        if (this.keydownHandler) {
            document.removeEventListener('keydown', this.keydownHandler);
            this.keydownHandler = null;
        }

        if (this.overlay) {
            this.overlay.classList.remove('confirmation-show');
            this.overlay.classList.add('confirmation-hide');

            setTimeout(() => {
                if (this.overlay && this.overlay.parentNode) {
                    this.overlay.parentNode.removeChild(this.overlay);
                }
                this.overlay = null;
                this.dialog = null;
            }, 200); // Match animation duration
        }

        if (this.resolveCallback) {
            this.resolveCallback(confirmed);
            this.resolveCallback = null;
        }
    }
}

// Global singleton instance
let confirmationInstance: ConfirmationDialog | null = null;

export function getConfirmationDialog(): ConfirmationDialog {
    if (!confirmationInstance) {
        confirmationInstance = new ConfirmationDialog();
    }
    return confirmationInstance;
}
