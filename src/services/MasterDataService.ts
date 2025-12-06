/**
 * Service for fetching master data (campuses, agegroups, persons)
 */

import { churchtoolsClient } from '@churchtools/churchtools-client';
import type { Campus, AgeGroup, Person, GroupCategory, GroupType } from '../models/types';

export class MasterDataService {
    /**
     * Fetch all campuses from ChurchTools
     */
    static async getCampuses(): Promise<Campus[]> {
        try {
            const response: any = await churchtoolsClient.get('/campuses');
            console.log('Raw campuses response:', response);
            // ChurchTools API returns data directly in the response.data property
            // but the response itself might be the data array
            const data = response.data || response;
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error('Error fetching campuses:', error);
            throw new Error('Failed to load campuses. Please try again.');
        }
    }

    /**
     * Fetch all age groups (communities) from ChurchTools
     */
    static async getAgeGroups(): Promise<AgeGroup[]> {
        try {
            const response: any = await churchtoolsClient.get('/group/agegroups');
            console.log('Raw agegroups response:', response);
            // ChurchTools API returns data directly in the response.data property
            // but the response itself might be the data array
            const data = response.data || response;
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error('Error fetching age groups:', error);
            throw new Error('Failed to load communities. Please try again.');
        }
    }

    /** Fetch group categories (for dynamic fallback) */
    static async getGroupCategories(): Promise<GroupCategory[]> {
        try {
            const response: any = await churchtoolsClient.get('/group/groupcategories');
            const data = response.data || response;
            return Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
        } catch (error) {
            console.error('Error fetching group categories:', error);
            return [];
        }
    }

    /** Fetch group types (for dynamic fallback) */
    static async getGroupTypes(): Promise<GroupType[]> {
        try {
            const response: any = await churchtoolsClient.get('/group/grouptypes');
            const data = response.data || response;
            return Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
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
     * Get a specific person by ID
     * @param personId Person ID
     */
    static async getPerson(personId: number): Promise<Person> {
        try {
            const response = await churchtoolsClient.get<{ data: Person }>(`/persons/${personId}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching person:', error);
            throw new Error('Failed to load person details. Please try again.');
        }
    }
}
