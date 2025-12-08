/**
 * Loading Component
 */

export class LoadingSpinner {
    private message: string;
    private detail?: string;

    constructor(message: string = 'Gruppe wird erstellt...', detail?: string) {
        this.message = message;
        this.detail = detail;
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'loading';
        container.setAttribute('role', 'status');
        container.setAttribute('aria-live', 'polite');
        container.setAttribute('aria-busy', 'true');

        container.innerHTML = `
            <div class="spinner" aria-hidden="true"></div>
            <p class="loading-text">${this.message}</p>
            ${this.detail ? `<p class="loading-detail">${this.detail}</p>` : ''}
        `;

        return container;
    }
}
