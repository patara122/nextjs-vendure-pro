'use client';

import { useState, useEffect, useRef, useTransition } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Link, useRouter } from '@/i18n/navigation';
import { ArrowRight, Loader2, Package, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Price } from '@/components/commerce/price';
import { cn } from '@/lib/utils';
import { useLocale, useTranslations } from 'next-intl';

interface SearchSuggestionItem {
    productId: string;
    productName: string;
    productVariantId: string;
    productVariantName: string;
    optionNames?: string[];
    sku: string;
    slug: string;
    productAsset: { id: string; preview: string } | null;
    productVariantAsset: { id: string; preview: string } | null;
    priceWithTax:
        | { __typename: 'PriceRange'; min: number; max: number }
        | { __typename: 'SinglePrice'; value: number };
    currencyCode: string;
}

interface SearchSuggestionsResponse {
    items: SearchSuggestionItem[];
    totalItems: number;
}

export function SearchInput() {
    const tNav = useTranslations('Navigation');
    const tSearch = useTranslations('Search');
    const tProduct = useTranslations('Product');
    const locale = useLocale();
    const router = useRouter();
    const searchParams = useSearchParams();
    const urlQuery = searchParams.get('q') || '';

    const [isPending, startTransition] = useTransition();
    const [searchValue, setSearchValue] = useState(urlQuery);
    const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [results, setResults] = useState<{
        items: SearchSuggestionItem[];
        totalItems: number;
        fetchedKey: string;
    }>({
        items: [],
        totalItems: 0,
        fetchedKey: '',
    });

    const containerRef = useRef<HTMLDivElement>(null);

    if (urlQuery !== prevUrlQuery) {
        setPrevUrlQuery(urlQuery);
        setSearchValue(urlQuery);
        setIsOpen(false);
    }

    const trimmedQuery = searchValue.trim();
    const currentKey = trimmedQuery ? `${locale}:${trimmedQuery}` : '';

    useEffect(() => {
        const handlePointerDown = (event: MouseEvent | TouchEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('touchstart', handlePointerDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('touchstart', handlePointerDown);
        };
    }, []);

    useEffect(() => {
        if (!isOpen || !trimmedQuery) {
            return;
        }

        if (results.fetchedKey === currentKey) {
            setIsLoading(false);
            return;
        }

        const controller = new AbortController();
        setIsLoading(true);

        const timeoutId = setTimeout(async () => {
            try {
                const params = new URLSearchParams({
                    q: trimmedQuery,
                    locale,
                });
                const response = await fetch(`/api/search?${params.toString()}`, {
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error('Failed to fetch search suggestions');
                }

                const data: SearchSuggestionsResponse = await response.json();
                if (!controller.signal.aborted) {
                    setResults({
                        items: (data.items || []).slice(0, 5),
                        totalItems: data.totalItems ?? 0,
                        fetchedKey: currentKey,
                    });
                    setIsLoading(false);
                }
            } catch (error) {
                if ((error as Error).name !== 'AbortError') {
                    setResults({
                        items: [],
                        totalItems: 0,
                        fetchedKey: currentKey,
                    });
                    setIsLoading(false);
                }
            }
        }, 300);

        return () => {
            clearTimeout(timeoutId);
            controller.abort();
        };
    }, [isOpen, trimmedQuery, locale, currentKey, results.fetchedKey]);

    const getVariantHref = (item: SearchSuggestionItem) =>
        `/product/${item.slug}?variant=${encodeURIComponent(item.productVariantId)}`;

    const showAllHref = `/search?q=${encodeURIComponent(trimmedQuery)}`;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!trimmedQuery) return;

        setIsOpen(false);
        startTransition(() => {
            router.push(showAllHref);
        });
    };

    const displayedItems = results.fetchedKey === currentKey ? results.items : [];
    const totalSelectable = displayedItems.length > 0 ? displayedItems.length + 1 : 0;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            setIsOpen(false);
            setActiveIndex(-1);
            return;
        }

        if (!isOpen || totalSelectable === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((prev) => (prev + 1) % totalSelectable);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((prev) => (prev <= 0 ? totalSelectable - 1 : prev - 1));
        } else if (e.key === 'Enter' && activeIndex >= 0) {
            e.preventDefault();
            setIsOpen(false);
            const targetHref =
                activeIndex < displayedItems.length
                    ? getVariantHref(displayedItems[activeIndex])
                    : showAllHref;
            startTransition(() => {
                router.push(targetHref);
            });
        }
    };

    const showDropdown = isOpen && trimmedQuery.length > 0;
    const isFetchingCurrent = isLoading || results.fetchedKey !== currentKey;

    return (
        <div ref={containerRef} className="relative w-full">
            <form onSubmit={handleSubmit} className="relative w-full">
                <Search className="absolute left-3 lg:left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 lg:h-5 lg:w-5 text-muted-foreground pointer-events-none" />
                <Input
                    type="search"
                    placeholder={tNav('searchProducts')}
                    className="pl-9 lg:pl-11 lg:h-11 lg:text-base lg:rounded-lg w-full bg-transparent"
                    value={searchValue}
                    onFocus={() => {
                        if (searchValue.trim().length > 0) {
                            setIsOpen(true);
                        }
                    }}
                    onChange={(e) => {
                        const val = e.target.value;
                        setSearchValue(val);
                        setActiveIndex(-1);
                        if (val.trim().length > 0) {
                            setIsOpen(true);
                        } else {
                            setIsOpen(false);
                        }
                    }}
                    onKeyDown={handleKeyDown}
                    disabled={isPending}
                    aria-expanded={showDropdown}
                    aria-autocomplete="list"
                    autoComplete="off"
                />
            </form>

            {showDropdown && (
                <div className="absolute left-0 right-0 max-w-[calc(100vw-2rem)] top-full mt-1.5 z-50 rounded-xl border border-border bg-popover text-popover-foreground shadow-xl overflow-hidden">
                    {isFetchingCurrent && displayedItems.length === 0 ? (
                        <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>{tSearch('searching')}</span>
                        </div>
                    ) : displayedItems.length === 0 ? (
                        <div className="px-4 py-6 text-center text-sm text-muted-foreground">
                            {tSearch('noResults')}
                        </div>
                    ) : (
                        <div>
                            <ul className="divide-y divide-border/60">
                                {displayedItems.map((item, index) => {
                                    const thumbnailUrl =
                                        item.productVariantAsset?.preview ||
                                        item.productAsset?.preview;
                                    const optionLabel =
                                        item.optionNames && item.optionNames.length > 0
                                            ? item.optionNames.join(' / ')
                                            : '';

                                    return (
                                        <li key={item.productVariantId}>
                                            <Link
                                                href={getVariantHref(item)}
                                                onClick={() => {
                                                    setIsOpen(false);
                                                    setActiveIndex(-1);
                                                }}
                                                onMouseEnter={() => setActiveIndex(index)}
                                                className={cn(
                                                    'flex items-center gap-3 px-3.5 py-2.5 hover:bg-accent transition-colors',
                                                    activeIndex === index && 'bg-accent'
                                                )}
                                            >
                                                <div className="relative h-12 w-12 shrink-0 rounded-md border border-border bg-muted overflow-hidden flex items-center justify-center">
                                                    {thumbnailUrl ? (
                                                        <Image
                                                            src={thumbnailUrl}
                                                            alt={
                                                                item.productVariantName ||
                                                                item.productName
                                                            }
                                                            fill
                                                            sizes="48px"
                                                            className="object-cover"
                                                        />
                                                    ) : (
                                                        <Package className="h-5 w-5 text-muted-foreground" />
                                                    )}
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm font-medium text-foreground truncate">
                                                        {item.productName}
                                                    </p>
                                                    {optionLabel && (
                                                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                                                            {optionLabel}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="shrink-0 text-right text-sm font-semibold text-foreground">
                                                    {item.priceWithTax.__typename ===
                                                    'SinglePrice' ? (
                                                        <Price
                                                            value={item.priceWithTax.value}
                                                            currencyCode={item.currencyCode}
                                                        />
                                                    ) : item.priceWithTax.__typename ===
                                                      'PriceRange' ? (
                                                        item.priceWithTax.min !==
                                                        item.priceWithTax.max ? (
                                                            <>
                                                                <span className="text-[11px] font-normal text-muted-foreground mr-1">
                                                                    {tProduct('from')}
                                                                </span>
                                                                <Price
                                                                    value={item.priceWithTax.min}
                                                                    currencyCode={item.currencyCode}
                                                                />
                                                            </>
                                                        ) : (
                                                            <Price
                                                                value={item.priceWithTax.min}
                                                                currencyCode={item.currencyCode}
                                                            />
                                                        )
                                                    ) : null}
                                                </div>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>

                            <Link
                                href={showAllHref}
                                onClick={() => {
                                    setIsOpen(false);
                                    setActiveIndex(-1);
                                }}
                                onMouseEnter={() => setActiveIndex(displayedItems.length)}
                                className={cn(
                                    'flex items-center justify-center gap-1.5 w-full border-t border-border px-4 py-2.5 text-sm font-medium text-primary bg-muted/40 hover:bg-accent transition-colors',
                                    activeIndex === displayedItems.length && 'bg-accent'
                                )}
                            >
                                <span>
                                    {results.totalItems > 0
                                        ? tSearch('showAllCount', { count: results.totalItems })
                                        : tSearch('showAll')}
                                </span>
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
