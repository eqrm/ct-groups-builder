/**
 * Step Indicator Component
 * Shows current step progress in wizard
 */

export type StepIndicatorStep = {
    id: string;
    label: string;
    completed?: boolean;
};

export class StepIndicator {
    private steps: StepIndicatorStep[];
    private currentStepId: string;
    private onStepClick?: (stepId: string) => void;

    constructor(
        steps: StepIndicatorStep[],
        currentStepId: string,
        onStepClick?: (stepId: string) => void
    ) {
        this.steps = steps;
        this.currentStepId = currentStepId;
        this.onStepClick = onStepClick;
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'step-indicator';
        container.setAttribute('role', 'progressbar');
        container.setAttribute('aria-valuenow', String(this.getStepIndex(this.currentStepId) + 1));
        container.setAttribute('aria-valuemin', '1');
        container.setAttribute('aria-valuemax', String(this.steps.length));

        this.steps.forEach((step, index) => {
            const isCurrent = step.id === this.currentStepId;
            const isPast = this.getStepIndex(this.currentStepId) > index;

            let icon = '';
            if (step.completed || isPast) {
                icon = '✓';
            } else {
                icon = String(index + 1);
            }

            const stepEl = document.createElement('div');
            stepEl.className = 'step-item';
            if (isCurrent) stepEl.classList.add('active');
            if (step.completed || isPast) stepEl.classList.add('completed');

            const circle = document.createElement('div');
            circle.className = 'step-circle';
            circle.textContent = icon;
            circle.setAttribute('aria-label', step.label);

            if (this.onStepClick && (isPast || isCurrent)) {
                const button = document.createElement('button');
                button.className = 'step-button';
                button.type = 'button';
                button.setAttribute('aria-current', isCurrent ? 'step' : 'false');
                button.appendChild(circle);
                button.addEventListener('click', () => this.onStepClick?.(step.id));
                stepEl.appendChild(button);
            } else {
                stepEl.appendChild(circle);
            }

            const label = document.createElement('div');
            label.className = 'step-label';
            label.textContent = step.label;
            stepEl.appendChild(label);

            container.appendChild(stepEl);

            // Add connector between steps
            if (index < this.steps.length - 1) {
                const connector = document.createElement('div');
                connector.className = 'step-connector';
                if (isPast) connector.classList.add('completed');
                container.appendChild(connector);
            }
        });

        return container;
    }

    private getStepIndex(stepId: string): number {
        return this.steps.findIndex((step) => step.id === stepId);
    }

    updateStep(currentStepId: string): void {
        this.currentStepId = currentStepId;
    }
}
