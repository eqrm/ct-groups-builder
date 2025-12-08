/**
 * Name Variable Parser
 * 
 * Parses and resolves variable placeholders in group name templates.
 * Supports variables like {first.name.role.9} and {last.name.role.9}
 * where 9 is the role ID.
 * 
 * Example:
 * Template: "YG-{first.name.role.9}-{last.name.role.10}"
 * With members: [{ personId: 5, roleId: 9 }, { personId: 8, roleId: 10 }]
 * Result: "YG-John-Smith"
 */

import type { FixedMember } from '../models/types';
import { churchtoolsClient } from '@churchtools/churchtools-client';

/**
 * Represents a parsed variable from the template
 */
export interface VariableMatch {
    fullMatch: string;       // e.g., "{first.name.role.9}"
    nameType: 'first' | 'last';  // Type of name to extract
    roleId: number;          // Role ID to look up
}

/**
 * Person data cached from API
 */
interface PersonData {
    firstName: string;
    lastName: string;
}

/**
 * Validation error for variable constraints
 */
export interface VariableValidationError {
    roleId: number;
    message: string;
}

/**
 * Name Variable Parser Service
 */
export class NameVariableParser {
    private personCache: Map<number, PersonData> = new Map();

    /**
     * Parse all variables from a template string
     * @param template - Template string (e.g., "YG-{first.name.role.9}")
     * @returns Array of parsed variable matches
     */
    parseVariables(template: string): VariableMatch[] {
        const regex = /\{(first|last)\.name\.role\.(\d+)\}/g;
        const matches: VariableMatch[] = [];
        
        let match: RegExpExecArray | null;
        while ((match = regex.exec(template)) !== null) {
            matches.push({
                fullMatch: match[0],
                nameType: match[1] as 'first' | 'last',
                roleId: parseInt(match[2], 10),
            });
        }
        
        return matches;
    }

    /**
     * Resolve all variables in a template using fixed members
     * @param template - Template string with variables
     * @param fixedMembers - Array of fixed members with person and role info
     * @returns Resolved string with variables replaced
     */
    async resolveVariables(template: string, fixedMembers: FixedMember[]): Promise<string> {
        const variables = this.parseVariables(template);
        let resolved = template;
        
        for (const variable of variables) {
            const member = fixedMembers.find(m => m.groupTypeRoleId === variable.roleId);
            
            if (!member) {
                // No member assigned to this role - replace with empty string
                resolved = resolved.replace(variable.fullMatch, '');
                continue;
            }
            
            try {
                const personData = await this.getPersonName(member.personId);
                const name = variable.nameType === 'first' 
                    ? personData.firstName 
                    : personData.lastName;
                
                resolved = resolved.replace(variable.fullMatch, name);
            } catch (error) {
                console.error(`Failed to resolve variable ${variable.fullMatch}:`, error);
                // Replace with empty string on error
                resolved = resolved.replace(variable.fullMatch, '');
            }
        }
        
        return resolved;
    }

    /**
     * Fetch person name from ChurchTools API with caching
     * @param personId - Person ID to fetch
     * @returns Person's first and last name
     */
    async getPersonName(personId: number): Promise<PersonData> {
        // Check cache first
        if (this.personCache.has(personId)) {
            return this.personCache.get(personId)!;
        }
        
        try {
            const response = await churchtoolsClient.get(`/persons/${personId}`) as { data: any };
            const person = response.data;
            
            const personData: PersonData = {
                firstName: person.firstName || '',
                lastName: person.lastName || '',
            };
            
            // Cache the result
            this.personCache.set(personId, personData);
            
            return personData;
        } catch (error) {
            console.error(`Failed to fetch person ${personId}:`, error);
            throw new Error(`Failed to fetch person ${personId}`);
        }
    }

    /**
     * Validate that variables in template have at most one member per role
     * @param nameTemplate - Template string with variables
     * @param fixedMembers - Array of fixed members
     * @returns Array of validation error messages (empty if valid)
     */
    validateVariableConstraints(nameTemplate: string, fixedMembers: FixedMember[]): string[] {
        const variables = this.parseVariables(nameTemplate);
        const errors: string[] = [];
        
        // Track which roles are used in variables
        const variableRoleIds = new Set(variables.map(v => v.roleId));
        
        // Count members per role
        const roleMemberCounts = new Map<number, number>();
        for (const member of fixedMembers) {
            const count = roleMemberCounts.get(member.groupTypeRoleId) || 0;
            roleMemberCounts.set(member.groupTypeRoleId, count + 1);
        }
        
        // Check that variable-referenced roles have at most 1 member
        for (const roleId of variableRoleIds) {
            const count = roleMemberCounts.get(roleId) || 0;
            if (count > 1) {
                errors.push(
                    `Role ID ${roleId} is used in name template but has ${count} members assigned. ` +
                    `Variables require exactly 0 or 1 member per role.`
                );
            }
        }
        
        return errors;
    }

    /**
     * Check if a template contains any variables
     * @param template - Template string to check
     * @returns true if template contains variables
     */
    hasVariables(template: string): boolean {
        return this.parseVariables(template).length > 0;
    }

    /**
     * Clear the person name cache
     * Useful for testing or when person data may have changed
     */
    clearCache(): void {
        this.personCache.clear();
    }

    /**
     * Get all role IDs referenced in variables
     * @param template - Template string
     * @returns Array of unique role IDs
     */
    getReferencedRoleIds(template: string): number[] {
        const variables = this.parseVariables(template);
        const roleIds = new Set(variables.map(v => v.roleId));
        return Array.from(roleIds);
    }
}

// Singleton instance
export const nameVariableParser = new NameVariableParser();
