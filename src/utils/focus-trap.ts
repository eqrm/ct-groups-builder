/**
 * Focus Trap Utility
 * 
 * Manages keyboard focus within modal dialogs and other containers.
 * Ensures Tab key navigation stays within the trapped container.
 */

const FOCUSABLE_ELEMENTS = [
    'a[href]',
    'area[href]',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'button:not([disabled])',
    'iframe',
    'object',
    'embed',
    '[contenteditable]',
    '[tabindex]:not([tabindex^="-"])'
];

export interface FocusTrapInstance {
    activate: () => void;
    deactivate: () => void;
}

export class FocusTrap {
    private container: HTMLElement;
    private previousActiveElement: Element | null = null;
    private keyListener: ((e: KeyboardEvent) => void) | null = null;
    private isActive = false;

    constructor(container: HTMLElement) {
        this.container = container;
    }

    /**
     * Activate the focus trap
     */
    activate(): void {
        if (this.isActive) return;

        // Save currently focused element to restore later
        this.previousActiveElement = document.activeElement;

        // Focus first focusable element in container
        const focusableElements = this.getFocusableElements();
        if (focusableElements.length > 0) {
            (focusableElements[0] as HTMLElement).focus();
        }

        // Set up keyboard listener
        this.keyListener = (e: KeyboardEvent) => this.handleKeyDown(e);
        this.container.addEventListener('keydown', this.keyListener);

        this.isActive = true;
    }

    /**
     * Deactivate the focus trap
     */
    deactivate(): void {
        if (!this.isActive) return;

        // Remove keyboard listener
        if (this.keyListener) {
            this.container.removeEventListener('keydown', this.keyListener);
            this.keyListener = null;
        }

        // Restore focus to previously focused element
        if (this.previousActiveElement && this.previousActiveElement instanceof HTMLElement) {
            this.previousActiveElement.focus();
        }

        this.previousActiveElement = null;
        this.isActive = false;
    }

    /**
     * Handle Tab key navigation
     */
    private handleKeyDown(e: KeyboardEvent): void {
        if (e.key !== 'Tab') return;

        const focusableElements = this.getFocusableElements();
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        // Shift + Tab: move backwards
        if (e.shiftKey) {
            if (document.activeElement === firstElement) {
                e.preventDefault();
                lastElement.focus();
            }
        }
        // Tab: move forwards
        else {
            if (document.activeElement === lastElement) {
                e.preventDefault();
                firstElement.focus();
            }
        }
    }

    /**
     * Get all focusable elements within the container
     */
    private getFocusableElements(): Element[] {
        const selector = FOCUSABLE_ELEMENTS.join(', ');
        return Array.from(this.container.querySelectorAll(selector));
    }
}

/**
 * Setup focus trap for a container element
 * Returns methods to activate and deactivate the trap
 */
export function setupFocusTrap(container: HTMLElement): FocusTrapInstance {
    const trap = new FocusTrap(container);

    return {
        activate: () => trap.activate(),
        deactivate: () => trap.deactivate()
    };
}
