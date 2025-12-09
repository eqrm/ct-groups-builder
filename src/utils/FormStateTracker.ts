/**
 * Form State Tracker Utility
 * Tracks unsaved changes in forms and provides warning functionality
 */

export interface FormStateTrackerOptions {
    onDirtyChange?: (isDirty: boolean) => void;
}

/**
 * Utility class to track dirty state of forms
 */
export class FormStateTracker {
    private isDirtyState: boolean = false;
    private initialValues: Map<string, string> = new Map();
    private form: HTMLFormElement | null = null;
    private options: FormStateTrackerOptions;
    private inputListener: ((e: Event) => void) | null = null;
    private beforeUnloadHandler: ((e: BeforeUnloadEvent) => void) | null = null;

    constructor(options: FormStateTrackerOptions = {}) {
        this.options = options;
    }

    /**
     * Start tracking a form's state
     */
    track(form: HTMLFormElement): void {
        this.form = form;
        this.captureInitialValues();
        this.setupInputListeners();
        this.setupBeforeUnloadWarning();
    }

    /**
     * Stop tracking and clean up event listeners
     */
    untrack(): void {
        this.cleanup();
        this.form = null;
        this.initialValues.clear();
        this.isDirtyState = false;
    }

    /**
     * Mark form as clean (e.g., after successful save)
     */
    markClean(): void {
        this.isDirtyState = false;
        if (this.form) {
            this.captureInitialValues();
        }
        this.options.onDirtyChange?.(false);
    }

    /**
     * Mark form as dirty
     */
    markDirty(): void {
        if (!this.isDirtyState) {
            this.isDirtyState = true;
            this.options.onDirtyChange?.(true);
        }
    }

    /**
     * Check if form has unsaved changes
     */
    isDirty(): boolean {
        return this.isDirtyState;
    }

    /**
     * Check if current form values differ from initial values
     */
    hasChanges(): boolean {
        if (!this.form) return false;

        // Check text inputs, textareas, and selects
        const inputs = this.form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
            'input:not([type="checkbox"]):not([type="radio"]), textarea, select'
        );
        
        for (const input of inputs) {
            const initialValue = this.initialValues.get(input.name) ?? '';
            const currentValue = input.value;
            if (initialValue !== currentValue) {
                return true;
            }
        }

        // Check checkboxes separately
        const checkboxes = this.form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
        for (const checkbox of checkboxes) {
            const initialValue = this.initialValues.get(checkbox.name) ?? 'false';
            const currentValue = checkbox.checked ? 'true' : 'false';
            if (initialValue !== currentValue) {
                return true;
            }
        }

        return false;
    }

    /**
     * Show confirmation dialog before leaving
     * @returns true if user confirms leaving, false if they want to stay
     */
    confirmLeave(message?: string): boolean {
        if (!this.isDirtyState) return true;

        return confirm(
            message || 
            'Sie haben ungespeicherte Änderungen. Möchten Sie wirklich fortfahren?'
        );
    }

    /**
     * Async confirmation dialog using custom dialog component if available
     */
    async confirmLeaveAsync(
        confirmDialog?: { show: (options: { title: string; message: string; confirmText?: string; cancelText?: string }) => Promise<boolean> }
    ): Promise<boolean> {
        if (!this.isDirtyState) return true;

        if (confirmDialog) {
            return confirmDialog.show({
                title: 'Ungespeicherte Änderungen',
                message: 'Sie haben ungespeicherte Änderungen. Wenn Sie fortfahren, gehen diese verloren.',
                confirmText: 'Fortfahren',
                cancelText: 'Abbrechen',
            });
        }

        return this.confirmLeave();
    }

    /**
     * Capture current form values as initial state
     */
    private captureInitialValues(): void {
        if (!this.form) return;

        this.initialValues.clear();
        
        // Capture text inputs, textareas, and selects
        const inputs = this.form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
            'input:not([type="checkbox"]):not([type="radio"]), textarea, select'
        );
        
        for (const input of inputs) {
            this.initialValues.set(input.name, input.value);
        }

        // Capture checkbox states separately
        const checkboxes = this.form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
        for (const checkbox of checkboxes) {
            this.initialValues.set(checkbox.name, checkbox.checked ? 'true' : 'false');
        }
    }

    /**
     * Set up listeners for form input changes
     */
    private setupInputListeners(): void {
        if (!this.form) return;

        this.inputListener = (_e: Event) => {
            if (this.hasChanges() && !this.isDirtyState) {
                this.markDirty();
            }
        };

        // Listen to various input events
        this.form.addEventListener('input', this.inputListener);
        this.form.addEventListener('change', this.inputListener);
    }

    /**
     * Set up browser's beforeunload warning
     */
    private setupBeforeUnloadWarning(): void {
        this.beforeUnloadHandler = (e: BeforeUnloadEvent) => {
            if (this.isDirtyState) {
                e.preventDefault();
                // Modern browsers ignore custom messages, but returnValue must be set
                e.returnValue = 'Sie haben ungespeicherte Änderungen.';
                return e.returnValue;
            }
        };

        window.addEventListener('beforeunload', this.beforeUnloadHandler);
    }

    /**
     * Clean up event listeners
     */
    private cleanup(): void {
        if (this.form && this.inputListener) {
            this.form.removeEventListener('input', this.inputListener);
            this.form.removeEventListener('change', this.inputListener);
        }

        if (this.beforeUnloadHandler) {
            window.removeEventListener('beforeunload', this.beforeUnloadHandler);
        }

        this.inputListener = null;
        this.beforeUnloadHandler = null;
    }
}

/**
 * Singleton instance for global form state tracking
 */
let globalTracker: FormStateTracker | null = null;

/**
 * Get global form state tracker instance
 */
export function getFormStateTracker(): FormStateTracker {
    if (!globalTracker) {
        globalTracker = new FormStateTracker();
    }
    return globalTracker;
}
