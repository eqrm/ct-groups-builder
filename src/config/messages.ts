/**
 * Centralized messages and error strings for the Groups Builder extension.
 * 
 * Provides a single source of truth for all user-facing messages, enabling:
 * - Easy localization in the future
 * - Consistent messaging across the application
 * - Centralized maintenance of error messages
 */

/**
 * Error messages for various failure scenarios
 */
export const ERROR_MESSAGES = {
    // General errors
    UNKNOWN_ERROR: 'Ein unbekannter Fehler ist aufgetreten.',
    NETWORK_ERROR: 'Netzwerkfehler. Bitte überprüfen Sie Ihre Verbindung.',
    PERMISSION_DENIED: 'Sie haben keine Berechtigung für diese Aktion.',
    
    // Template errors
    TEMPLATE_LOAD_FAILED: 'Fehler beim Laden der Vorlagen.',
    TEMPLATE_SAVE_FAILED: 'Fehler beim Speichern der Vorlage.',
    TEMPLATE_DELETE_FAILED: 'Fehler beim Löschen der Vorlage.',
    TEMPLATE_NOT_FOUND: 'Vorlage nicht gefunden.',
    TEMPLATE_INVALID: 'Ungültige Vorlagendaten.',
    
    // Group creation errors
    GROUP_CREATE_FAILED: 'Fehler beim Erstellen der Gruppe.',
    GROUP_SETTINGS_FAILED: 'Fehler beim Speichern der Gruppeneinstellungen.',
    GROUP_ROLES_FAILED: 'Fehler beim Zuweisen der Rollen.',
    GROUP_PARENTS_FAILED: 'Fehler beim Setzen der Elterngruppen.',
    GROUP_NAME_RESOLUTION_FAILED: 'Fehler beim Auflösen der Namensvariablen.',
    
    // Request errors
    REQUEST_LOAD_FAILED: 'Fehler beim Laden der Anfragen.',
    REQUEST_CREATE_FAILED: 'Fehler beim Erstellen der Anfrage.',
    REQUEST_UPDATE_FAILED: 'Fehler beim Aktualisieren der Anfrage.',
    REQUEST_APPROVE_FAILED: 'Fehler beim Genehmigen der Anfrage.',
    REQUEST_REJECT_FAILED: 'Fehler beim Ablehnen der Anfrage.',
    REQUEST_NOT_FOUND: 'Anfrage nicht gefunden.',
    
    // Settings errors
    SETTINGS_LOAD_FAILED: 'Fehler beim Laden der Einstellungen.',
    SETTINGS_SAVE_FAILED: 'Fehler beim Speichern der Einstellungen.',
    
    // Master data errors
    CAMPUSES_LOAD_FAILED: 'Fehler beim Laden der Campus-Daten.',
    AGE_GROUPS_LOAD_FAILED: 'Fehler beim Laden der Altersgruppen.',
    GROUP_TYPES_LOAD_FAILED: 'Fehler beim Laden der Gruppentypen.',
    CUSTOM_FIELDS_LOAD_FAILED: 'Fehler beim Laden der benutzerdefinierten Felder.',
    
    // User errors
    USER_LOAD_FAILED: 'Fehler beim Laden der Benutzerdaten.',
    USER_NOT_LOGGED_IN: 'Sie sind nicht angemeldet.',
    
    // Validation errors
    VALIDATION_REQUIRED: 'Dieses Feld ist erforderlich.',
    VALIDATION_INVALID_FORMAT: 'Ungültiges Format.',
    VALIDATION_MIN_LENGTH: (min: number) => `Mindestens ${min} Zeichen erforderlich.`,
    VALIDATION_MAX_LENGTH: (max: number) => `Maximal ${max} Zeichen erlaubt.`,
    
    // Draft errors
    DRAFT_LOAD_FAILED: 'Fehler beim Laden des Entwurfs.',
    DRAFT_SAVE_FAILED: 'Fehler beim Speichern des Entwurfs.',
    
    // Import/Export errors
    IMPORT_INVALID_JSON: 'Fehler beim Importieren: Ungültiges JSON-Format.',
    IMPORT_INVALID_TEMPLATE: 'Fehler beim Importieren: Ungültige Vorlagendatei.',
    EXPORT_FAILED: 'Fehler beim Exportieren.',
} as const;

/**
 * Success messages for various operations
 */
export const SUCCESS_MESSAGES = {
    // Template operations
    TEMPLATE_CREATED: 'Vorlage erfolgreich erstellt.',
    TEMPLATE_UPDATED: 'Vorlage erfolgreich aktualisiert.',
    TEMPLATE_DELETED: 'Vorlage erfolgreich gelöscht.',
    TEMPLATE_DUPLICATED: (name: string) => `Vorlage "${name}" erfolgreich dupliziert.`,
    TEMPLATE_EXPORTED: (name: string) => `Vorlage "${name}" erfolgreich exportiert.`,
    TEMPLATE_IMPORTED: (name: string) => `Vorlage "${name}" erfolgreich importiert.`,
    
    // Group operations
    GROUP_CREATED: 'Gruppe erfolgreich erstellt.',
    GROUP_CREATED_PARTIAL: 'Gruppe erstellt, aber einige Einstellungen konnten nicht gespeichert werden.',
    
    // Request operations
    REQUEST_SUBMITTED: 'Anfrage erfolgreich eingereicht.',
    REQUEST_APPROVED: 'Anfrage erfolgreich genehmigt.',
    REQUEST_REJECTED: 'Anfrage erfolgreich abgelehnt.',
    REQUESTS_APPROVED: (count: number) => `${count} Anfrage(n) erfolgreich genehmigt.`,
    REQUESTS_REJECTED: (count: number) => `${count} Anfrage(n) erfolgreich abgelehnt.`,
    
    // Settings operations
    SETTINGS_SAVED: 'Einstellungen erfolgreich gespeichert.',
    
    // Draft operations
    DRAFT_RESTORED: 'Entwurf wiederhergestellt.',
    DRAFT_DISCARDED: 'Entwurf verworfen.',
} as const;

/**
 * Information messages and labels
 */
export const INFO_MESSAGES = {
    // Loading states
    LOADING: 'Laden...',
    LOADING_TEMPLATES: 'Vorlagen werden geladen...',
    LOADING_REQUESTS: 'Anfragen werden geladen...',
    LOADING_SETTINGS: 'Einstellungen werden geladen...',
    LOADING_MASTER_DATA: 'Stammdaten werden geladen...',
    
    // Empty states
    NO_TEMPLATES: 'Keine Vorlagen verfügbar.',
    NO_REQUESTS: 'Keine Anfragen vorhanden.',
    NO_RESULTS: 'Keine Ergebnisse gefunden.',
    NO_OPTIONS: 'Keine Optionen verfügbar.',
    
    // Draft notifications
    DRAFT_FOUND: (timestamp: string) => `Entwurf gefunden (${timestamp})`,
    DRAFT_SAVED: 'Entwurf gespeichert',
    
    // Confirmation prompts
    CONFIRM_DELETE_TEMPLATE: (name: string) => `Möchten Sie die Vorlage "${name}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`,
    CONFIRM_DISCARD_DRAFT: 'Möchten Sie den Entwurf wirklich verwerfen? Diese Aktion kann nicht rückgängig gemacht werden.',
    CONFIRM_BULK_APPROVE: (count: number) => `Möchten Sie ${count} Anfrage(n) wirklich genehmigen?`,
    CONFIRM_BULK_REJECT: (count: number) => `Möchten Sie ${count} Anfrage(n) wirklich ablehnen?`,
    
    // Variable system
    VARIABLE_PREVIEW_LOADING: 'Wird geladen...',
    VARIABLE_PREVIEW_ERROR: 'Fehler beim Auflösen der Variablen',
    VARIABLE_PREVIEW_PARTIAL: '(Wählen Sie Mitglieder aus, um alle Variablen aufzulösen)',
    VARIABLE_PREVIEW_RESOLVED: '(Aufgelöster Name)',
} as const;

/**
 * Button and action labels
 */
export const LABELS = {
    // General actions
    SAVE: 'Speichern',
    CANCEL: 'Abbrechen',
    DELETE: 'Löschen',
    EDIT: 'Bearbeiten',
    CREATE: 'Erstellen',
    CLOSE: 'Schließen',
    BACK: 'Zurück',
    NEXT: 'Weiter',
    CONFIRM: 'Bestätigen',
    
    // Template actions
    SELECT_TEMPLATE: 'Auswählen',
    CREATE_TEMPLATE: 'Neue Vorlage erstellen',
    CREATE_FROM_SCRATCH: 'Von Grund auf neu erstellen',
    DUPLICATE_TEMPLATE: 'Duplizieren',
    EXPORT_TEMPLATE: 'Exportieren',
    IMPORT_TEMPLATE: 'Vorlage importieren',
    
    // Request actions
    APPROVE: 'Genehmigen',
    REJECT: 'Ablehnen',
    BULK_APPROVE: 'Ausgewählte genehmigen',
    BULK_REJECT: 'Ausgewählte ablehnen',
    VIEW_DETAILS: 'Details anzeigen',
    
    // Draft actions
    RESTORE_DRAFT: 'Wiederherstellen',
    DISCARD_DRAFT: 'Entwurf verwerfen',
    
    // Search
    SEARCH: 'Suchen',
    SEARCH_PLACEHOLDER: 'Suchen...',
    CLEAR_FILTERS: 'Filter zurücksetzen',
    
    // Person search
    SEARCH_PERSON: 'Person suchen',
    ADD_MEMBER: 'Hinzufügen',
    REMOVE_MEMBER: 'Entfernen',
} as const;

/**
 * Tooltip and help text
 */
export const HELP_TEXT = {
    // Template fields
    NAMING_SCHEME: 'Präfix und Suffix werden automatisch zum Gruppennamen hinzugefügt.',
    NAMING_VARIABLES: 'Verwenden Sie Variablen wie {first.name.role.9} um dynamische Namen zu erstellen.',
    RUNTIME_FIELDS: 'Felder, die bei der Gruppenerstellung ausgefüllt werden sollen.',
    REQUIRED_RUNTIME_FIELDS: 'Pflichtfelder bei der Gruppenerstellung.',
    FIXED_MEMBERS: 'Mitglieder, die automatisch zur Gruppe hinzugefügt werden.',
    
    // Approval workflow
    APPROVAL_WORKFLOW: 'Wenn aktiviert, werden neue Gruppenanfragen zur Genehmigung eingereicht.',
    
    // Categories
    CATEGORY_INFO: 'Kategorien werden automatisch pro Gruppentyp erstellt für Berechtigungsisolierung.',
} as const;

