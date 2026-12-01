import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/vendure/api';
import {
    GetProductVariantOptionsQuery,
    SearchSuggestionsQuery,
} from '@/lib/vendure/queries';
import { getActiveCurrencyCode } from '@/lib/currency-server';
import { routing, type Locale } from '@/i18n/routing';

function extractFallbackOptionLabel(productName: string, variantName: string): string[] {
    if (!variantName || variantName === productName) {
        return [];
    }
    if (variantName.startsWith(productName)) {
        const stripped = variantName.slice(productName.length).trim();
        return stripped ? [stripped] : [];
    }
    return [];
}

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const rawTerm = searchParams.get('q')?.trim() ?? '';
    const rawLocale = searchParams.get('locale') ?? routing.defaultLocale;

    const locale: Locale = routing.locales.includes(rawLocale as Locale)
        ? (rawLocale as Locale)
        : routing.defaultLocale;

    if (!rawTerm) {
        return NextResponse.json({ items: [], totalItems: 0 });
    }

    try {
        const currencyCode = await getActiveCurrencyCode();
        const result = await query(
            SearchSuggestionsQuery,
            {
                input: {
                    term: rawTerm,
                    take: 5,
                    skip: 0,
                    groupByProduct: false,
                },
            },
            {
                languageCode: locale,
                currencyCode,
            }
        );

        const rawItems = result.data.search.items.slice(0, 5);
        const totalItems = result.data.search.totalItems;

        const variantOptionsMap = new Map<string, string[]>();
        const uniqueProductIds = Array.from(new Set(rawItems.map((item) => item.productId)));

        if (uniqueProductIds.length > 0) {
            try {
                const optionsResult = await query(
                    GetProductVariantOptionsQuery,
                    { ids: uniqueProductIds },
                    { languageCode: locale }
                );

                for (const product of optionsResult.data.products.items) {
                    for (const variant of product.variants) {
                        variantOptionsMap.set(
                            variant.id,
                            variant.options.map((opt) => opt.name)
                        );
                    }
                }
            } catch (optionsError) {
                console.error('Error fetching variant option names:', optionsError);
            }
        }

        const items = rawItems.map((item) => ({
            ...item,
            optionNames: variantOptionsMap.has(item.productVariantId)
                ? variantOptionsMap.get(item.productVariantId)!
                : extractFallbackOptionLabel(item.productName, item.productVariantName),
        }));

        return NextResponse.json({ items, totalItems });
    } catch (error) {
        console.error('Error fetching search suggestions:', error);
        return NextResponse.json({ items: [], totalItems: 0 }, { status: 500 });
    }
}
