import { churchtoolsClient } from '@churchtools/churchtools-client';
import type { GroupTypeRole } from '../models/types';

/**
 * Service to load group type roles dynamically
 */
export class RolesService {
    static async getRoles(groupTypeId?: number): Promise<GroupTypeRole[]> {
        try {
            const response: any = await churchtoolsClient.get('/group/roles');
            const data = response?.data || response;
            const roles = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
            const mapped: GroupTypeRole[] = roles.map((r: any) => ({
                id: r.id,
                groupTypeId: r.groupTypeId,
                name: r.nameTranslated || r.name,
                shorty: r.shorty,
                type: r.type,
                sortKey: r.sortKey,
                isDefault: r.isDefault,
            }));
            if (groupTypeId) {
                return mapped.filter((r) => r.groupTypeId === groupTypeId);
            }
            return mapped;
        } catch (error) {
            console.error('Error fetching roles:', error);
            return [];
        }
    }
}
