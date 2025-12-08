/**
 * CategoryManager Service
 * 
 * Manages ChurchTools Custom Module data store categories for group-type-specific storage.
 * Templates and requests are stored in categories based on group type for permission isolation.
 * 
 * Category naming convention:
 * - Templates: "templates-{groupTypeName}" (e.g., "templates-eGroup")
 * - Requests: "requests-{groupTypeName}" (e.g., "requests-eGroup")
 */

export class CategoryManager {
    /**
     * Get the category name for storing templates of a specific group type
     * @param _groupTypeId - The group type ID (reserved for future use)
     * @param groupTypeName - The group type name
     * @returns Category name for templates (e.g., "templates-eGroup")
     */
    getCategoryName(_groupTypeId: number, groupTypeName: string): string {
        // Sanitize group type name: remove spaces, special chars, convert to lowercase
        const sanitizedName = groupTypeName
            .trim()
            .replace(/[^a-zA-Z0-9-_]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');
        
        return `templates-${sanitizedName}`;
    }

    /**
     * Get the category name for storing requests of a specific group type
     * @param _groupTypeId - The group type ID (reserved for future use)
     * @param groupTypeName - The group type name
     * @returns Category name for requests (e.g., "requests-eGroup")
     */
    getRequestCategoryName(_groupTypeId: number, groupTypeName: string): string {
        // Sanitize group type name: remove spaces, special chars, convert to lowercase
        const sanitizedName = groupTypeName
            .trim()
            .replace(/[^a-zA-Z0-9-_]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');
        
        return `requests-${sanitizedName}`;
    }

    /**
     * Validate that a category name follows the expected format
     * @param categoryName - Category name to validate
     * @returns true if valid, false otherwise
     */
    isValidCategoryName(categoryName: string): boolean {
        // Must start with "templates-" or "requests-" followed by valid characters
        return /^(templates|requests)-[a-zA-Z0-9-_]+$/.test(categoryName);
    }

    /**
     * Extract group type name from category name
     * @param categoryName - Category name (e.g., "templates-eGroup")
     * @returns Group type name (e.g., "eGroup") or null if invalid
     */
    extractGroupTypeName(categoryName: string): string | null {
        const match = categoryName.match(/^(?:templates|requests)-(.+)$/);
        return match ? match[1] : null;
    }

    /**
     * Check if category is a template category
     * @param categoryName - Category name to check
     * @returns true if it's a template category
     */
    isTemplateCategory(categoryName: string): boolean {
        return categoryName.startsWith('templates-');
    }

    /**
     * Check if category is a request category
     * @param categoryName - Category name to check
     * @returns true if it's a request category
     */
    isRequestCategory(categoryName: string): boolean {
        return categoryName.startsWith('requests-');
    }
}

// Singleton instance
export const categoryManager = new CategoryManager();
