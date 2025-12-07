/**
 * Service for fetching group dbfields (including custom user-defined fields)
 */

import { churchtoolsClient } from '@churchtools/churchtools-client';
import type { GroupDbField } from '../models/types';

export class GroupFieldsService {
    static async getGroupFields(): Promise<GroupDbField[]> {
        try {
            const response: any = await churchtoolsClient.get('/dbfields', {
                params: {
                    'include[]': 'options',
                },
            });
            const raw = response?.data?.data ?? response?.data ?? response;
            const fields = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];

            console.log('Raw dbfields response:', fields);

            return fields
                .filter((field: any) => field?.fieldCategory?.internCode === 'f_group')
                .map((field: any) => {
                    // Options might be in field.options or field.fieldType?.options
                    const optionsData = field.options ?? field.fieldType?.options ?? [];
                    const parsedOptions = Array.isArray(optionsData)
                        ? optionsData.map((opt: any) => ({
                              id: opt.id,
                              name: opt.name ?? opt.nameTranslated ?? opt.value ?? String(opt.id),
                              sortKey: opt.sortKey ?? 0,
                              color: opt.color,
                              description: opt.description,
                              shorty: opt.shorty ?? opt.shortName ?? null,
                          }))
                        : undefined;

                    if (parsedOptions && parsedOptions.length > 0) {
                        console.log(`Field ${field.key} has ${parsedOptions.length} options:`, parsedOptions);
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
                        isNullable: field.nullable ?? field.isNullable,
                        isNotConfigurable: field.isNotConfigurable ?? field.notConfigurable,
                        hideInFrontend: field.hideInFrontend,
                        createdByChurch: field.createdByChurch,
                        options: parsedOptions,
                    };
                }) as GroupDbField[];
        } catch (error) {
            console.error('Error fetching group dbfields:', error);
            return [];
        }
    }
}
