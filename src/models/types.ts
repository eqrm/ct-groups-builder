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
    | 'groupStatusId';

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

    // Group structure - parent/child relationships
    parentGroupId?: number;
    childGroupIds: number[];  // IDs of Flow groups to add as children (e.g., [674, 677, 680, 683, 686])

    // Group settings
    visibility: 'public' | 'intern' | 'restricted' | 'hidden';
    campusId: number;
    ageGroupIds: number[];

    // Group options
    targetGroupId?: number | null;
    weekday?: number | null;
    meetingTime?: string | null;
    meetingRhythmId?: number | null;

    // Fixed members to add with specific roles
    fixedMembers: Array<{
        personId: number;
        groupTypeRoleId: number;  // 9: leader, 73: hub-leader, 47: reporting
        name?: string;  // optional human-readable name for display
    }>;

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
