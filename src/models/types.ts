/**
 * TypeScript interfaces and types for the Groups Builder extension
 */

export interface Campus {
    id: number;
    name: string;
    sortKey?: number;
}

export interface AgeGroup {
    id: number;
    name: string;
    sortKey?: number;
}

export interface Person {
    id: number;
    firstName: string;
    lastName: string;
    email?: string;
    imageUrl?: string;
    avatar?: string;
}

/**
 * All possible runtime fields that can be configured in templates
 */
export type RuntimeField =
    | 'groupName'
    | 'campusId'
    | 'communityIds'
    | 'leaderId'
    | 'hubLeaderId'
    | 'targetGroupId'
    | 'weekday'
    | 'meetingTime'
    | 'meetingRhythmId'
    | 'groupStatusId'
    | 'parentGroupIds'
    | 'fixedMembers';

export interface TargetGroup {
    id: number;
    name: string;
}

export interface GroupCreatePayload {
    campusId: number;
    force: boolean;
    groupCategoryId: number;
    groupStatusId: number;
    groupTypeId: number;
    name: string;
    visibility: 'public' | 'intern' | 'restricted' | 'hidden';
    ageGroupIds?: number[];
    [key: string]: string | number | boolean | number[] | string[] | null | undefined;
}

export interface GroupUpdatePayload {
    ageGroupIds?: number[];
    campusId?: number | null;
    dateOfFoundation?: string | null;
    endDate?: string | null;
    groupCategoryId?: number;
    meetingTime?: string | null;
    weekday?: number | null;
    id_meeting_rhythmus?: number | null;
    targetGroupId?: number | null;
    settings: {
        allowChildRegistration: boolean;
        allowOtherRegistration: boolean;
        allowSameEmailRegistration: boolean;
        allowSpouseRegistration: boolean;
    };
    signupConditions: {
        canSignUpAsNewPerson: boolean;
    };
}

export interface GroupCategory {
    id: number;
    name: string;
}

export interface GroupType {
    id: number;
    name: string;
}

export interface GroupTypeRole {
    id: number;
    groupTypeId: number;
    name: string;
    shorty?: string;
    type?: 'leader' | 'participant' | string;
    sortKey?: number;
    isDefault?: boolean;
}

export type GroupFieldValue = string | number | boolean | null | Array<string | number>;

export interface GroupDbFieldOption {
    id: string | number;
    name: string;
    sortKey?: number;
    color?: string;
    description?: string | null;
    shorty?: string | null;
}

export interface GroupDbField {
    id: number;
    key: string;
    name: string;
    fieldType: {
        id: number;
        internCode: string;
        name: string;
    };
    length?: number | null;
    isNullable?: boolean;
    isNotConfigurable?: boolean;
    hideInFrontend?: boolean;
    createdByChurch?: boolean;
    options?: GroupDbFieldOption[];
}

export interface GroupMemberPayload {
    groupMemberStatus: 'active' | 'inactive';
    groupTypeRoleId: number;
}

export interface Group {
    id: number;
    name: string;
    campusId: number;
    groupCategoryId: number;
    groupStatusId: number;
    groupTypeId: number;
    visibility: string;
}

/**
 * Fixed member with role assignment
 */
export interface FixedMember {
    personId: number;
    groupTypeRoleId: number;
    name?: string;  // optional human-readable name for display
}

export interface GroupTemplate {
    id?: string;  // generated when saved to KV store
    valueId?: number;  // numeric KV ID for update/delete
    groupStatusId?: number; // group status (e.g., draft/active)
    groupCategoryId?: number; // optional override
    groupTypeId?: number; // optional override
    name: string;
    description?: string;

    // Naming scheme for group creation
    namingScheme: {
        prefix?: string;     // e.g., "YG-"
        suffix?: string;     // e.g., "-2025"
    };

    // Variable naming template (e.g., "YG-{first.name.role.9}")
    nameTemplate?: string;

    // Group structure - parent/child relationships
    parentGroupId?: number;  // Legacy single parent (for backward compatibility)
    parentGroupIds?: number[];  // Multi-parent support
    childGroupIds: number[];  // IDs of Flow groups to add as children (e.g., [674, 677, 680, 683, 686])

    // Group settings
    visibility: 'public' | 'intern' | 'restricted' | 'hidden';
    campusId: number;
    ageGroupIds: number[];
    communityIds?: number[];  // Optional communities

    // Group options
    targetGroupId?: number | null;
    weekday?: number | null;
    meetingTime?: string | null;
    meetingRhythmId?: number | null;

    // Fixed members to add with specific roles
    fixedMembers: FixedMember[];

    // Registration & signup settings
    settings: {
        allowChildRegistration: boolean;
        allowOtherRegistration: boolean;
        allowSameEmailRegistration: boolean;
        allowSpouseRegistration: boolean;
    };
    signupConditions: {
        canSignUpAsNewPerson: boolean;
    };

    // Additional group fields (custom dbfields keyed by field key)
    groupFields?: Record<string, GroupFieldValue>;

    // Metadata
    createdAt?: string;
    updatedAt?: string;

    // Which fields should be entered at runtime instead of being fixed in the template
    runtimeFields?: RuntimeField[];

    // Which runtime fields are required (must be provided at creation time)
    requiredRuntimeFields?: RuntimeField[];
}

/**
 * Group creation request for approval workflow
 */
export interface GroupRequest {
    id: string;  // UUID generated at creation
    valueId?: number;  // numeric KV ID for update/delete
    templateId: string;  // Reference to the template used
    groupTypeId: number;  // Group type for permission checking
    status: 'pending' | 'approved' | 'rejected';
    requesterId: number;  // Person ID who submitted the request
    requesterName?: string;  // Cached requester name for display
    processedBy?: number;  // Person ID who approved/rejected
    processedAt?: string;  // ISO timestamp when processed
    createdAt: string;  // ISO timestamp when created
    createdGroupId?: number;  // Group ID if approved and created

    // Form data submitted by requester
    formData: {
        groupName: string;
        campusId?: number | null;
        communityIds?: number[];
        leaderId?: number | null;
        hubLeaderId?: number | null;
        targetGroupId?: number | null;
        weekday?: number | null;
        meetingTime?: string;
        meetingRhythmId?: number | null;
        groupStatusId?: number | null;
        groupFields?: Record<string, GroupFieldValue>;
        parentGroupIds?: number[];  // Override from template if provided
        fixedMembers?: FixedMember[];
    };

    // Template data snapshot (cached at request time)
    templateSnapshot: GroupTemplate;
}

/**
 * Application settings stored in KV store
 */
export interface AppSettings {
    approvalWorkflowEnabled: boolean;
    version: string;  // Schema version for future migrations
}

/**
 * Result of bulk approve/reject operations
 */
export interface BulkOperationResult {
    succeeded: number;
    failed: number;
    errors: Array<{
        requestId: string;
        error: string;
    }>;
}

export interface FormData {
    groupName: string;
    campusId: number | null;
    communityIds: number[];
    leaderId: number | null;
    hubLeaderId: number | null;
    targetGroupId: number | null;
    weekday: number | null;
    meetingTime: string;
    meetingRhythmId: number | null;
    groupStatusId: number | null;
    groupFields?: Record<string, GroupFieldValue>;
    templateId?: string;  // Optional template identifier
}

export interface ProgressStatus {
    value: number; // 0-100
    message: string;
    isIndeterminate?: boolean;
    estimateText?: string;
}

export interface AppState {
    currentStep: 0 | 0.5 | 1 | 2;
    formData: FormData;
    createdGroupId: number | null;
    isLoading: boolean;
    error: string | null;
    progress?: ProgressStatus;
    selectedTemplate?: GroupTemplate;  // Template selected by user
    templates?: GroupTemplate[];  // Available templates
    isEditingTemplate?: boolean;  // Whether in template editor mode
}

export interface MasterData {
    campuses: Campus[];
    ageGroups: AgeGroup[];
    persons: Person[];
}
