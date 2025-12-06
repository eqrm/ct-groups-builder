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

            return fields
                .filter((field: any) => field?.fieldCategory?.internCode === 'f_group')
                .map((field: any) => ({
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
                    options: Array.isArray(field.options)
                        ? field.options.map((opt: any) => ({
                              id: opt.id,
                              name: opt.name,
                              sortKey: opt.sortKey,
                              color: opt.color,
                              description: opt.description,
                              shorty: opt.shorty ?? opt.shortName ?? null,
                          }))
                        : undefined,
                })) as GroupDbField[];
        } catch (error) {
            console.error('Error fetching group dbfields:', error);
            return [];
        }
    }
}
