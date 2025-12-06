import { churchtoolsClient } from '@churchtools/churchtools-client';

export interface SearchResult {
    id: number;
    name: string;
    domainType: 'person' | 'group';
    icon?: string;
    imageUrl?: string;
}

async function search(query: string, domainType: 'person' | 'group'): Promise<SearchResult[]> {
    if (!query || query.length < 2) return [];

    try {
        const url = `/search?query=${encodeURIComponent(query)}&domain_types[]=${encodeURIComponent(domainType)}`;
        const response: any = await churchtoolsClient.get(url);

        const data = response?.data?.data || response?.data || response || [];
        if (!Array.isArray(data)) return [];

        return data
            .filter((item: any) => item && (item.id != null || item.domainIdentifier != null))
            .map((item: any) => {
                const idRaw = item.id ?? item.domainIdentifier;
                const name = item.title || item.name || item.label || `${item.firstName || ''} ${item.lastName || ''}`.trim();
                const icon = item.icon || item.avatar || item.imageUrl;
                const imageUrl = item.imageUrl || item.avatar;
                return {
                    id: Number(idRaw),
                    name,
                    domainType,
                    icon,
                    imageUrl,
                } as SearchResult;
            });
    } catch (error) {
        console.error(`Error searching ${domainType}s:`, error);
        return [];
    }
}

export const SearchService = {
    searchPersons(query: string): Promise<SearchResult[]> {
        return search(query, 'person');
    },
    searchGroups(query: string): Promise<SearchResult[]> {
        return search(query, 'group');
    },
};
