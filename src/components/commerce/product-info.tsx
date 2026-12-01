'use client';

import { useState, useMemo, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePathname, useRouter } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { ShoppingCart, CheckCircle2, FileText, Video } from 'lucide-react';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { addToCart } from '@/app/[locale]/product/[slug]/actions';
import { toast } from 'sonner';
import { Price } from '@/components/commerce/price';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

interface ProductInfoProps {
    product: {
        id: string;
        name: string;
        description: string;
        customFields?: {
            Datasheet?: Array<{
                filename: string | null;
                url: string | null;
            }> | null;
            ProductVideo?: Array<{
                filename: string | null;
                url: string | null;
            }> | null;
        } | null;
        variants: Array<{
            id: string;
            name: string;
            sku: string;
            customFields?: {
                SupplierSKU?: string | null;
                Barcode?: string | null;
            } | null;
            priceWithTax: number;
            stockLevel: string;
            options: Array<{
                id: string;
                code: string;
                name: string;
                groupId: string;
                group: {
                    id: string;
                    code: string;
                    name: string;
                };
            }>;
        }>;
        optionGroups: Array<{
            id: string;
            code: string;
            name: string;
            options: Array<{
                id: string;
                code: string;
                name: string;
            }>;
        }>;
    };
    searchParams: { [key: string]: string | string[] | undefined };
    currencyCode: string;
}

export function ProductInfo({ product, searchParams, currencyCode }: ProductInfoProps) {
    const t = useTranslations('Product');
    const pathname = usePathname();
    const router = useRouter();
    const currentSearchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();
    const [isAdded, setIsAdded] = useState(false);

    const sortedOptionGroups = useMemo(() => {
        return product.optionGroups.map((group) => ({
            ...group,
            options: [...group.options].sort((a, b) =>
                a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
            ),
        }));
    }, [product.optionGroups]);

    // Initialize selected options from URL
    const buildOptionsFromVariantId = (variantId: string | null | undefined) => {
        if (!variantId) return null;
        const matchedVariant = product.variants.find((v) => v.id === variantId);
        if (!matchedVariant) return null;
        const mapped: Record<string, string> = {};
        matchedVariant.options.forEach((opt) => {
            mapped[opt.groupId] = opt.id;
        });
        return mapped;
    };

    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
        const initialOptions: Record<string, string> = {};

        // Load from URL search params
        sortedOptionGroups.forEach((group) => {
            const paramValue = searchParams[group.code];
            if (typeof paramValue === 'string') {
                // Find the option by code
                const option = group.options.find((opt) => opt.code === paramValue);
                if (option) {
                    initialOptions[group.id] = option.id;
                }
            }
        });

        if (
            Object.keys(initialOptions).length === 0 &&
            typeof searchParams.variant === 'string'
        ) {
            const fromVariant = buildOptionsFromVariantId(searchParams.variant);
            if (fromVariant) {
                return fromVariant;
            }
        }

        if (Object.keys(initialOptions).length === 0 && product.variants.length === 1) {
            const fromSingleVariant = buildOptionsFromVariantId(product.variants[0].id);
            if (fromSingleVariant) {
                return fromSingleVariant;
            }
        }

        return initialOptions;
    });

    const urlVariantParam = currentSearchParams.get('variant');
    const [prevVariantParam, setPrevVariantParam] = useState<string | null>(
        typeof searchParams.variant === 'string' ? searchParams.variant : null
    );

    if (urlVariantParam !== prevVariantParam) {
        setPrevVariantParam(urlVariantParam);
        if (urlVariantParam) {
            const fromVariant = buildOptionsFromVariantId(urlVariantParam);
            if (fromVariant) {
                setSelectedOptions(fromVariant);
            }
        }
    }

    // Find the matching variant based on selected options
    const selectedVariant = useMemo(() => {
        if (product.variants.length === 1) {
            return product.variants[0];
        }

        // If not all option groups have a selection, return null
        if (Object.keys(selectedOptions).length !== sortedOptionGroups.length) {
            return null;
        }

        // Find variant that matches all selected options
        return product.variants.find((variant) => {
            const variantOptionIds = variant.options.map((opt) => opt.id);
            const selectedOptionIds = Object.values(selectedOptions);
            return selectedOptionIds.every((optId) => variantOptionIds.includes(optId));
        });
    }, [selectedOptions, product.variants, sortedOptionGroups]);

    const handleOptionChange = (groupId: string, optionId: string) => {
        setSelectedOptions((prev) => ({
            ...prev,
            [groupId]: optionId,
        }));

        // Find the option group and option to get their codes
        const group = sortedOptionGroups.find((g) => g.id === groupId);
        const option = group?.options.find((opt) => opt.id === optionId);

        if (group && option) {
            // Update URL with option code
            const params = new URLSearchParams(currentSearchParams);
            params.delete('variant');
            params.set(group.code, option.code);
            router.push(`${pathname}?${params.toString()}`, { scroll: false });
        }
    };

    const handleAddToCart = async () => {
        if (!selectedVariant) return;

        startTransition(async () => {
            const result = await addToCart(selectedVariant.id, 1);

            if (result.success) {
                setIsAdded(true);
                toast.success(t('addedToCartMessage'), {
                    description: t('addedToCartDescription', { name: product.name }),
                });

                // Reset the added state after 2 seconds
                setTimeout(() => setIsAdded(false), 2000);
            } else {
                toast.error(t('errorTitle'), {
                    description: result.error || t('errorAddToCart'),
                });
            }
        });
    };

    const isInStock = selectedVariant && selectedVariant.stockLevel !== 'OUT_OF_STOCK';
    const canAddToCart = selectedVariant && isInStock;

    return (
        <div className="space-y-6">
            {/* Product Title & Price */}
            <div className="space-y-2">
                {/* SKU & Custom Metadata */}
                {selectedVariant && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span>{t('sku', { sku: selectedVariant.sku })}</span>
                        {selectedVariant.customFields?.SupplierSKU && (
                            <>
                                <span aria-hidden="true" className="text-border">|</span>
                                <span>{t('supplierCode', { code: selectedVariant.customFields.SupplierSKU })}</span>
                            </>
                        )}
                        {selectedVariant.customFields?.Barcode && (
                            <>
                                <span aria-hidden="true" className="text-border">|</span>
                                <span>{t('barcode', { barcode: selectedVariant.customFields.Barcode })}</span>
                            </>
                        )}
                    </div>
                )}
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{product.name}</h1>
                {selectedVariant && (
                    <p className="text-2xl md:text-3xl text-muted-foreground font-semibold mt-3">
                        <Price value={selectedVariant.priceWithTax} currencyCode={currencyCode} />
                    </p>
                )}
            </div>

            {/* <Separator /> */}


            {/* Option Groups */}
            {sortedOptionGroups.length > 0 && (
                <div className="space-y-5">
                    {sortedOptionGroups.map((group) => (
                        <div key={group.id} className="space-y-3">
                            <Label className="text-base font-semibold">
                                {group.name}
                            </Label>
                            <RadioGroup
                                value={selectedOptions[group.id] || ''}
                                onValueChange={(value) => handleOptionChange(group.id, value)}
                            >
                                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 p-1">
                                    {group.options.map((option) => {
                                        const isSelected = selectedOptions[group.id] === option.id;
                                        return (
                                            <div key={option.id}>
                                                <RadioGroupItem
                                                    value={option.id}
                                                    id={option.id}
                                                    className="peer sr-only"
                                                />
                                                <Label
                                                    htmlFor={option.id}
                                                    className={cn(
                                                        'flex items-center justify-center rounded-lg border px-4 py-3 text-sm font-medium cursor-pointer transition-all',
                                                        isSelected
                                                            ? 'border-muted-foreground/40 bg-accent/50 text-foreground ring-2 ring-muted-foreground/25'
                                                            : 'border-muted bg-popover hover:bg-accent hover:text-accent-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring/50'
                                                    )}
                                                >
                                                    {option.name}
                                                </Label>
                                            </div>
                                        );
                                    })}
                                </div>
                            </RadioGroup>
                        </div>
                    ))}
                </div>
            )}

            {/* <Separator /> */}

            {/* Product Description */}
            <div
                className="product-description text-base leading-relaxed text-foreground space-y-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1"
                dangerouslySetInnerHTML={{ __html: product.description }}
            />

            {/* Stock Status */}
            {/* {selectedVariant && (
                <div className="text-sm">
                    {isInStock ? (
                        <span className="inline-flex items-center gap-1.5 text-green-600 font-medium">
                            <span className="h-2 w-2 rounded-full bg-green-600" />
                            {t('inStock')}
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 text-destructive font-medium">
                            <span className="h-2 w-2 rounded-full bg-destructive" />
                            {t('outOfStock')}
                        </span>
                    )}
                </div>
            )} */}

            {/* Add to Cart Button */}
            {/* <div className="pt-2 space-y-3">
                <Button
                    size="lg"
                    className="w-full h-12 text-base font-semibold rounded-lg"
                    disabled={!canAddToCart || isPending}
                    onClick={handleAddToCart}
                >
                    {isAdded ? (
                        <>
                            <CheckCircle2 className="mr-2 h-5 w-5"/>
                            {t('addedToCart')}
                        </>
                    ) : (
                        <>
                            <ShoppingCart className="mr-2 h-5 w-5"/>
                            {isPending
                                ? t('adding')
                                : !selectedVariant && sortedOptionGroups.length > 0
                                    ? t('selectOptions')
                                    : !isInStock
                                        ? t('outOfStock')
                                        : t('addToCart')}
                        </>
                    )}
                </Button>
            </div> */}

            {/* Custom fields: Datasheet & ProductVideo */}
            {((product.customFields?.Datasheet && product.customFields.Datasheet.length > 0) ||
                (product.customFields?.ProductVideo && product.customFields.ProductVideo.length > 0)) && (
                    <div className="space-y-3 pt-4 border-t border-border">
                        {product.customFields?.Datasheet?.map((sheet, index) => (
                            sheet && sheet.url && sheet.filename && (
                                <a
                                    key={`datasheet-${index}`}
                                    href={`/api/view-pdf?url=${encodeURIComponent(sheet.url)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center gap-3 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground shadow-sm transition-all duration-200 hover:bg-accent/5 hover:border-primary/30 hover:text-primary cursor-pointer"
                                >
                                    <FileText className="h-5 w-5 text-black dark:text-white shrink-0" />
                                    <span className="truncate">{sheet.filename}</span>
                                </a>
                            )
                        ))}

                        {product.customFields?.ProductVideo?.map((video, index) => {
                            if (!video || !video.url || !video.filename) return null;
                            const isEmbedHtml = video.url.trim().startsWith('<');
                            return (
                                <Dialog key={`video-${index}`}>
                                    <DialogTrigger
                                        className="flex items-center justify-center gap-3 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground shadow-sm transition-all duration-200 hover:bg-accent/5 hover:border-primary/30 hover:text-primary cursor-pointer"
                                    >
                                        <Video className="h-5 w-5 text-black dark:text-white shrink-0" />
                                        <span className="truncate">{video.filename}</span>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-3xl p-0 overflow-hidden bg-black border-none gap-0">
                                        <div className="aspect-video w-full flex items-center justify-center">
                                            {isEmbedHtml ? (
                                                <div
                                                    className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:aspect-video [&_iframe]:border-none"
                                                    dangerouslySetInnerHTML={{ __html: video.url }}
                                                />
                                            ) : (
                                                <iframe
                                                    src={video.url}
                                                    title={video.filename}
                                                    className="w-full h-full border-none"
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                    allowFullScreen
                                                />
                                            )}
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            );
                        })}
                    </div>
                )}
        </div>
    );
}
