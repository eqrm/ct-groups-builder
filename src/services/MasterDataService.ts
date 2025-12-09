/**
 * Service for fetching master data (campuses, agegroups, persons)
 * 
 * Caches data for session to reduce API calls, since master data rarely changes.
 */

import { churchtoolsClient } from '@churchtools/churchtools-client';
import type { Campus, AgeGroup, Person, GroupCategory, GroupType } from '../models/types';

// In-memory cache for master data
const cache: {
    campuses?: Campus[];
    ageGroups?: AgeGroup[];
    groupCategories?: GroupCategory[];
    groupTypes?: GroupType[];
    persons: Map<number, Person>;
    lastFetch: Map<string, number>;
} = {
    persons: new Map(),
    lastFetch: new Map(),
};

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function isCacheValid(key: string): boolean {
    const lastFetch = cache.lastFetch.get(key);
    return lastFetch !== undefined && Date.now() - lastFetch < CACHE_TTL;
}

export class MasterDataService {
    /**
     * Fetch all campuses from ChurchTools
     */
    static async getCampuses(): Promise<Campus[]> {
        if (cache.campuses && isCacheValid('campuses')) {
            return cache.campuses;
        }

        try {
            const response: any = await churchtoolsClient.get('/campuses');
            console.log('Raw campuses response:', response);
            // ChurchTools API returns data directly in the response.data property
            // but the response itself might be the data array
            const data = response.data || response;
            cache.campuses = Array.isArray(data) ? data : [];
            cache.lastFetch.set('campuses', Date.now());
            return cache.campuses;
        } catch (error) {
            console.error('Error fetching campuses:', error);
            throw new Error('Failed to load campuses. Please try again.');
        }
    }

    /**
     * Fetch all age groups (communities) from ChurchTools
     */
    static async getAgeGroups(): Promise<AgeGroup[]> {
        if (cache.ageGroups && isCacheValid('ageGroups')) {
            return cache.ageGroups;
        }

        try {
            const response: any = await churchtoolsClient.get('/group/agegroups');
            console.log('Raw agegroups response:', response);
            // ChurchTools API returns data directly in the response.data property
            // but the response itself might be the data array
            const data = response.data || response;
            cache.ageGroups = Array.isArray(data) ? data : [];
            cache.lastFetch.set('ageGroups', Date.now());
            return cache.ageGroups;
        } catch (error) {
            console.error('Error fetching age groups:', error);
            throw new Error('Failed to load communities. Please try again.');
        }
    }

    /** Fetch group categories (for dynamic fallback) */
    static async getGroupCategories(): Promise<GroupCategory[]> {
        if (cache.groupCategories && isCacheValid('groupCategories')) {
            return cache.groupCategories;
        }

        try {
            const response: any = await churchtoolsClient.get('/group/groupcategories');
            const data = response.data || response;
            const result = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
            cache.groupCategories = result;
            cache.lastFetch.set('groupCategories', Date.now());
            return result;
        } catch (error) {
            console.error('Error fetching group categories:', error);
            return [];
        }
    }

    /** Fetch group types (for dynamic fallback) */
    static async getGroupTypes(): Promise<GroupType[]> {
        if (cache.groupTypes && isCacheValid('groupTypes')) {
            return cache.groupTypes;
        }

        try {
            const response: any = await churchtoolsClient.get('/group/grouptypes');
            const data = response.data || response;
            const result = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
            cache.groupTypes = result;
            cache.lastFetch.set('groupTypes', Date.now());
            return result;
        } catch (error) {
            console.error('Error fetching group types:', error);
            return [];
        }
    }

    /**
     * Search for persons by name
     * @param query Search query string
     */
    static async searchPersons(query: string): Promise<Person[]> {
        if (!query || query.length < 2) {
            return [];
        }

        try {
            const response = await churchtoolsClient.get<{ data: Person[] }>('/persons', {
                params: {
                    query,
                    limit: 20,
                },
            });
            return response.data || [];
        } catch (error) {
            console.error('Error searching persons:', error);
            throw new Error('Failed to search persons. Please try again.');
        }
    }

    /**
     * Get a specific person by ID (with caching)
     * @param personId Person ID
     */
    static async getPerson(personId: number): Promise<Person> {
        // Check cache first
        if (cache.persons.has(personId)) {
            return cache.persons.get(personId)!;
        }

        try {
            const response = await churchtoolsClient.get<{ data: Person }>(`/persons/${personId}`);
            cache.persons.set(personId, response.data);
            return response.data;
        } catch (error) {
            console.error('Error fetching person:', error);
            throw new Error('Failed to load person details. Please try again.');
        }
    }

    /**
     * Clear all cached data (useful for testing or forced refresh)
     */
    static clearCache(): void {
        cache.campuses = undefined;
        cache.ageGroups = undefined;
        cache.groupCategories = undefined;
        cache.groupTypes = undefined;
        cache.persons.clear();
        cache.lastFetch.clear();
    }
}
