/**
 * Step 2: Confirmation Screen
 */

import type { GroupTemplate } from '../models/types';
import { GROUP_CONFIG } from '../config/constants';
import { toast } from '../utils/toast-instance';

export class Step2Confirmation {
    private groupId: number;
    private groupName: string;
    private baseUrl: string;
    private onCreateAnother: () => void;
    private onSaveAsTemplate?: (template: GroupTemplate) => void;

    constructor(
        groupId: number,
        groupName: string,
        baseUrl: string,
        onCreateAnother: () => void,
        onSaveAsTemplate?: (template: GroupTemplate) => void
    ) {
        this.groupId = groupId;
        this.groupName = groupName;
        this.baseUrl = baseUrl;
        this.onCreateAnother = onCreateAnother;
        this.onSaveAsTemplate = onSaveAsTemplate;
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'step-container';

        const normalizedBase = this.baseUrl.replace(/\/$/, '');
        const groupUrl = `${normalizedBase}/groups/${this.groupId}/dashboard`;

        container.innerHTML = `
            <div class="success-card">
                <div class="success-icon">✓</div>
                <h2>Gruppe erfolgreich erstellt!</h2>
                <p>Die Gruppe <strong>"${this.groupName}"</strong> wurde erfolgreich angelegt.</p>
                <p>Alle Einstellungen, Communities, Leiter und Verknüpfungen wurden gesetzt.</p>
                
                <div class="button-group">
                    <button id="edit-group-btn" class="btn btn-primary">
                        Gruppe in ChurchTools bearbeiten
                    </button>
                    ${this.onSaveAsTemplate ? '<button id="save-template-btn" class="btn btn-secondary">Einstellungen als Vorlage speichern</button>' : ''}
                    <button id="create-another-btn" class="btn btn-secondary">
                        Weitere Gruppe anlegen
                    </button>
                </div>
            </div>
        `;

        // Attach event listeners
        const editBtn = container.querySelector('#edit-group-btn') as HTMLButtonElement;
        editBtn.addEventListener('click', () => {
            window.open(groupUrl, '_blank');
        });

        const saveTemplateBtn = container.querySelector('#save-template-btn') as HTMLButtonElement | null;
        if (saveTemplateBtn) {
            saveTemplateBtn.addEventListener('click', () => {
                this.showSaveTemplateDialog();
            });
        }

        const createAnotherBtn = container.querySelector('#create-another-btn') as HTMLButtonElement;
        createAnotherBtn.addEventListener('click', () => {
            this.onCreateAnother();
        });

        return container;
    }

    private showSaveTemplateDialog(): void {
        const dialog = document.createElement('div');
        dialog.className = 'template-save-dialog-overlay';
        dialog.innerHTML = `
            <div class="template-save-dialog">
                <h3>Einstellungen als Vorlage speichern</h3>
                <form id="save-template-form">
                    <div class="form-group">
                        <label for="template-name" class="required">Vorlagenname</label>
                        <input 
                            type="text" 
                            id="template-name" 
                            value="${this.groupName}"
                            placeholder="z.B. Youth Group Template"
                            required
                        />
                    </div>
                    <div class="form-group">
                        <label for="template-description">Beschreibung (optional)</label>
                        <textarea 
                            id="template-description" 
                            placeholder="Beschreiben Sie diese Vorlage..."
                        ></textarea>
                    </div>
                    <div class="button-group">
                        <button type="submit" class="btn btn-primary">Speichern</button>
                        <button type="button" id="cancel-save-template" class="btn btn-secondary">Abbrechen</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(dialog);

        const form = dialog.querySelector('#save-template-form') as HTMLFormElement;
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = (dialog.querySelector('#template-name') as HTMLInputElement).value;
            const description = (dialog.querySelector('#template-description') as HTMLTextAreaElement).value;

            if (name.trim() && this.onSaveAsTemplate) {
                const template: GroupTemplate = {
                    name: name.trim(),
                    description: description.trim() || undefined,
                    namingScheme: {},
                    visibility: 'intern',
                    groupStatusId: GROUP_CONFIG.GROUP_STATUS_ID,
                    campusId: 0, // Will be set by user in template editor
                    ageGroupIds: [],
                    childGroupIds: [],
                    fixedMembers: [],
                    settings: {
                        allowChildRegistration: false,
                        allowOtherRegistration: false,
                        allowSameEmailRegistration: false,
                        allowSpouseRegistration: false,
                    },
                    signupConditions: {
                        canSignUpAsNewPerson: false,
                    },
                };

                this.onSaveAsTemplate(template);
                dialog.remove();
            } else {
                toast.showError('Bitte geben Sie einen Vorlagennamen ein.');
            }
        });

        const cancelBtn = dialog.querySelector('#cancel-save-template') as HTMLButtonElement;
        cancelBtn.addEventListener('click', () => {
            dialog.remove();
        });

        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) {
                dialog.remove();
            }
        });
    }
}
