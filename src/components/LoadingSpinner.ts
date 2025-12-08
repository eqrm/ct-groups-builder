/**
 * Loading Component
 */

export class LoadingSpinner {
    private message: string;

    constructor(message: string = 'Gruppe wird erstellt...') {
        this.message = message;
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
        `;

        return container;
    }
}
