/**
 * Service for fetching group dbfields (including custom user-defined fields)
 */

import { churchtoolsClient } from '@churchtools/churchtools-client';
import type { GroupDbField, GroupDbFieldOption } from '../models/types';

export class GroupFieldsService {
    /**
     * Field types that support options (need to fetch from /dbfields/{id}/options endpoint)
     */
    private static FIELD_TYPES_WITH_OPTIONS = new Set([
        'select',
        'multiselect',
        'radioselect',
    ]);

    static async getGroupFields(): Promise<GroupDbField[]> {
        try {
            // Step 1: Fetch all dbfields
            const response: any = await churchtoolsClient.get('/dbfields');
            const raw = response?.data?.data ?? response?.data ?? response;
            const fields = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];

            console.log(`Fetched ${fields.length} total dbfields from API`);

            // Step 2: Filter for group fields
            const groupFields = fields.filter((field: any) => field?.fieldCategory?.internCode === 'f_group');
            console.log(`Found ${groupFields.length} group fields`);

            // Step 3: Map fields and fetch options for fields that need them
            const mappedFields = await Promise.all(
                groupFields.map(async (field: any) => {
                    const internCode = field.fieldType?.internCode;
                    let options: GroupDbFieldOption[] | undefined = undefined;

                    // Fetch options for select/multiselect/radioselect fields
                    if (internCode && this.FIELD_TYPES_WITH_OPTIONS.has(internCode)) {
                        try {
                            const optionsResponse: any = await churchtoolsClient.get(`/dbfields/${field.id}/options`);
                            const optionsRaw = optionsResponse?.data?.data ?? optionsResponse?.data ?? optionsResponse;
                            const optionsArray = Array.isArray(optionsRaw) ? optionsRaw : [];

                            if (optionsArray.length > 0) {
                                options = optionsArray.map((opt: any) => ({
                                    id: opt.id,
                                    name: opt.name ?? String(opt.id),
                                    sortKey: opt.sortKey ?? 0,
                                    color: opt.color,
                                    description: opt.description,
                                    shorty: opt.shorty ?? null,
                                }));
                                console.log(`Field ${field.key} (${internCode}): loaded ${options.length} options`);
                            } else {
                                console.warn(`Field ${field.key} (${internCode}): no options returned`);
                            }
                        } catch (error) {
                            console.error(`Failed to fetch options for field ${field.key} (ID: ${field.id}):`, error);
                        }
                    }

                    return {
                        id: field.id,
                        key: field.key,
                        name: field.name,
                        fieldType: {
                            id: field.fieldType?.id,
                            internCode: field.fieldType?.internCode,
                            name: field.fieldType?.name,
                        },
                        length: field.length,
                        isNullable: field.nullable ?? field.isNullable,
                        isNotConfigurable: field.isNotConfigurable ?? field.notConfigurable,
                        hideInFrontend: field.hideInFrontend,
                        createdByChurch: field.createdByChurch,
                        options,
                    };
                })
            );

            return mappedFields as GroupDbField[];
        } catch (error) {
            console.error('Error fetching group dbfields:', error);
            return [];
        }
    }
}
