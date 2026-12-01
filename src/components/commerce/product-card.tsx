import Image from 'next/image';
import { FragmentOf, readFragment } from '@/graphql';
import { ProductCardFragment } from '@/lib/vendure/fragments';
import { Price } from '@/components/commerce/price';
import { Suspense } from "react";
import { Link } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface ProductCardProps {
    product: FragmentOf<typeof ProductCardFragment>;
    compact?: boolean;
}

export function ProductCard({ product: productProp, compact = false }: ProductCardProps) {
    const t = useTranslations('Product');
    const product = readFragment(ProductCardFragment, productProp);

    return (
        <Link
            href={`/product/${product.slug}`}
            className="group block bg-card rounded-xl overflow-hidden border border-border hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
        >
            <div className="aspect-square relative bg-muted overflow-hidden">
                {product.productAsset ? (
                    <Image
                        src={product.productAsset.preview}
                        alt={product.productName}
                        fill
                        className="object-cover group-hover:scale-105 group-hover:opacity-90 transition-all duration-500"
                        sizes={
                            compact
                                ? '(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 18vw'
                                : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                        }
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        {t('noImage')}
                    </div>
                )}
            </div>
            <div className={cn(compact ? 'p-3 space-y-1.5' : 'p-4 space-y-2')}>
                <h3
                    className={cn(
                        'font-medium leading-snug group-hover:text-primary transition-colors',
                        compact ? 'text-sm line-clamp-2' : 'line-clamp-3'
                    )}
                >
                    {product.productName}
                </h3>
                <Suspense fallback={<div className={cn(compact ? 'h-6 w-24' : 'h-8 w-36', 'rounded bg-muted')}></div>}>
                    <p className={cn('font-bold tracking-tight', compact ? 'text-base' : 'text-lg')}>
                        {product.priceWithTax.__typename === 'PriceRange' ? (
                            product.priceWithTax.min !== product.priceWithTax.max ? (
                                <>
                                    <span className="text-xs font-normal text-muted-foreground mr-1">{t('from')}</span>
                                    <Price value={product.priceWithTax.min} currencyCode={product.currencyCode} />
                                </>
                            ) : (
                                <Price value={product.priceWithTax.min} currencyCode={product.currencyCode} />
                            )
                        ) : product.priceWithTax.__typename === 'SinglePrice' ? (
                            <Price value={product.priceWithTax.value} currencyCode={product.currencyCode} />
                        ) : null}
                    </p>
                </Suspense>
            </div>
        </Link>
    );
}
