/**
 * Configuration constants for Groups Builder
 * These values are specific to the ChurchTools instance requirements
 */

export const GROUP_CONFIG = {
    // Group type and category
    GROUP_CATEGORY_ID: 8, // eGroup
    GROUP_STATUS_ID: 2, // Entwurf (Draft)
    GROUP_TYPE_ID: 1, // Groups
    VISIBILITY: 'public' as const,

    // Parent group(s) - support for multiple parents
    // Legacy single parent for backward compatibility
    PARENT_GROUP_ID: 32, // Bereich eGroups
    // New multi-parent support - array of parent group IDs
    DEFAULT_PARENT_GROUP_IDS: [32], // Bereich eGroups

    // Flow groups that should have the new group as parent
    FLOW_GROUP_IDS: [674, 677, 680, 683, 686],

    // Role IDs
    ROLES: {
        LEADER: 9,
        HUB_LEADER: 73,
        REPORTING: 47,
    },

    // Ronnie Report person ID
    RONNIE_REPORT_PERSON_ID: 169,

    // Group settings
    SETTINGS: {
        allowChildRegistration: true,
        allowOtherRegistration: true,
        allowSameEmailRegistration: true,
        allowSpouseRegistration: true,
    },

    // Signup conditions
    SIGNUP_CONDITIONS: {
        canSignUpAsNewPerson: true,
    },
};

export const GROUP_STATUS_OPTIONS = [
    { value: 2, label: 'Draft' },
    { value: 1, label: 'Active' },
    { value: 3, label: 'Finished' },
    { value: 4, label: 'Archived' },
];
