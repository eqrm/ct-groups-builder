/**
 * ToastNotification Component
 * 
 * A toast notification system for displaying temporary messages to users.
 * Supports multiple toast types (success, error, warning, info) and auto-dismissal.
 */

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastOptions {
    message: string;
    type: ToastType;
    duration?: number; // in milliseconds, 0 = no auto-dismiss
    actionLabel?: string;
    onAction?: () => void;
}

interface Toast extends ToastOptions {
    id: string;
    element: HTMLElement;
}

export class ToastNotification {
    private container: HTMLElement;
    private toasts: Map<string, Toast> = new Map();
    private nextId = 1;

    constructor() {
        this.container = this.createContainer();
        document.body.appendChild(this.container);
    }

    private createContainer(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'toast-container';
        container.setAttribute('role', 'region');
        container.setAttribute('aria-live', 'polite');
        container.setAttribute('aria-label', 'Notifications');
        return container;
    }

    /**
     * Show a toast notification
     */
    show(message: string, type: ToastType = 'info', duration: number = 5000): string {
        return this.showWithOptions({ message, type, duration });
    }

    /**
     * Show a toast with full options including action button
     */
    showWithOptions(options: Partial<ToastOptions> & { message: string }): string {
        const id = `toast-${this.nextId++}`;
        const { message, type = 'info', duration = 5000, actionLabel, onAction } = options;
        const element = this.createToastElement(message, type, id, actionLabel, onAction);
        
        const toast: Toast = {
            id,
            message,
            type,
            duration,
            actionLabel,
            onAction,
            element
        };

        this.toasts.set(id, toast);
        this.container.appendChild(element);

        // Trigger animation
        requestAnimationFrame(() => {
            element.classList.add('toast-show');
        });

        // Auto-dismiss if duration > 0
        if (duration > 0) {
            setTimeout(() => this.hide(id), duration);
        }

        return id;
    }

    /**
     * Show a success toast
     */
    showSuccess(message: string, duration?: number): string {
        return this.show(message, 'success', duration);
    }

    /**
     * Show an error toast
     */
    showError(message: string, duration?: number): string {
        return this.show(message, 'error', duration);
    }

    /**
     * Show a warning toast
     */
    showWarning(message: string, duration?: number): string {
        return this.show(message, 'warning', duration);
    }

    /**
     * Show an info toast
     */
    showInfo(message: string, duration?: number): string {
        return this.show(message, 'info', duration);
    }

    /**
     * Hide a specific toast
     */
    hide(id: string): void {
        const toast = this.toasts.get(id);
        if (!toast) return;

        toast.element.classList.remove('toast-show');
        toast.element.classList.add('toast-hide');

        // Remove from DOM after animation
        setTimeout(() => {
            if (toast.element.parentNode) {
                toast.element.parentNode.removeChild(toast.element);
            }
            this.toasts.delete(id);
        }, 300); // Match animation duration
    }

    /**
     * Hide all toasts
     */
    hideAll(): void {
        this.toasts.forEach((_, id) => this.hide(id));
    }

    private createToastElement(message: string, type: ToastType, id: string, actionLabel?: string, onAction?: () => void): HTMLElement {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
        toast.setAttribute('id', id);

        // Icon
        const icon = document.createElement('span');
        icon.className = 'toast-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML = this.getIcon(type);
        toast.appendChild(icon);

        // Message
        const messageEl = document.createElement('span');
        messageEl.className = 'toast-message';
        messageEl.textContent = message;
        toast.appendChild(messageEl);

        // Action button (if provided)
        if (actionLabel && onAction) {
            const actionBtn = document.createElement('button');
            actionBtn.className = 'toast-action';
            actionBtn.setAttribute('type', 'button');
            actionBtn.textContent = actionLabel;
            actionBtn.addEventListener('click', () => {
                onAction();
                this.hide(id);
            });
            toast.appendChild(actionBtn);
        }

        // Close button
        const closeBtn = document.createElement('button');
        closeBtn.className = 'toast-close';
        closeBtn.setAttribute('type', 'button');
        closeBtn.setAttribute('aria-label', 'Schließen');
        closeBtn.innerHTML = '&times;';
        closeBtn.addEventListener('click', () => this.hide(id));
        toast.appendChild(closeBtn);

        return toast;
    }

    private getIcon(type: ToastType): string {
        switch (type) {
            case 'success':
                return '✓';
            case 'error':
                return '✕';
            case 'warning':
                return '⚠';
            case 'info':
                return 'ℹ';
            default:
                return 'ℹ';
        }
    }
}

// Global singleton instance
let toastInstance: ToastNotification | null = null;

export function getToastInstance(): ToastNotification {
    if (!toastInstance) {
        toastInstance = new ToastNotification();
    }
    return toastInstance;
}
