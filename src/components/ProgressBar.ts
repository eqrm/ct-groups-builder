export type ProgressBarSize = 'sm' | 'md' | 'lg';
export type ProgressBarVariant = 'primary' | 'success';

export interface ProgressBarOptions {
    value?: number;
    indeterminate?: boolean;
    size?: ProgressBarSize;
    variant?: ProgressBarVariant;
    label?: string;
}

/**
 * Accessible progress bar component supporting determinate and indeterminate states.
 */
export class ProgressBar {
    private value: number;
    private indeterminate: boolean;
    private size: ProgressBarSize;
    private variant: ProgressBarVariant;
    private label?: string;
    private element?: HTMLElement;
    private fillElement?: HTMLElement;

    constructor(options: ProgressBarOptions = {}) {
        this.value = this.clamp(options.value ?? 0);
        this.indeterminate = Boolean(options.indeterminate);
        this.size = options.size || 'md';
        this.variant = options.variant || 'primary';
        this.label = options.label;
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = `progress-bar progress-${this.size} progress-${this.variant}`;
        container.setAttribute('role', 'progressbar');
        container.setAttribute('aria-valuemin', '0');
        container.setAttribute('aria-valuemax', '100');
        container.setAttribute('aria-live', 'polite');

        if (this.label) {
            container.setAttribute('aria-label', this.label);
        }

        const track = document.createElement('div');
        track.className = 'progress-track';

        const fill = document.createElement('div');
        fill.className = 'progress-fill';
        track.appendChild(fill);

        container.appendChild(track);

        this.element = container;
        this.fillElement = fill;
        this.updateState();

        return container;
    }

    setValue(value: number): void {
        this.value = this.clamp(value);
        this.indeterminate = false;
        this.updateState();
    }

    setIndeterminate(indeterminate: boolean): void {
        this.indeterminate = indeterminate;
        this.updateState();
    }

    private updateState(): void {
        if (!this.element || !this.fillElement) return;

        this.element.classList.toggle('is-indeterminate', this.indeterminate);

        if (this.indeterminate) {
            this.element.removeAttribute('aria-valuenow');
            this.fillElement.style.width = '100%';
            return;
        }

        this.element.setAttribute('aria-valuenow', String(this.value));
        this.fillElement.style.width = `${this.value}%`;
    }

    private clamp(value: number): number {
        if (!Number.isFinite(value)) return 0;
        if (value < 0) return 0;
        if (value > 100) return 100;
        return value;
    }
}
