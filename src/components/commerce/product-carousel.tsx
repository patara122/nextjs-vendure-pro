'use client';

import {ProductCard} from "@/components/commerce/product-card";
import {Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious,} from "@/components/ui/carousel";
import {FragmentOf} from "@/graphql";
import {ProductCardFragment} from "@/lib/vendure/fragments";
import {useId} from "react";
import {cn} from "@/lib/utils";

interface ProductCarouselClientProps {
    title: string;
    products: Array<FragmentOf<typeof ProductCardFragment>>;
    compact?: boolean;
}

export function ProductCarousel({title, products, compact = false}: ProductCarouselClientProps) {
    const id = useId();

    return (
        <section className={cn(compact ? "py-8 md:py-12" : "py-12 md:py-16")}>
            <div className="container mx-auto px-4">
                <h2 className={cn("font-bold", compact ? "text-xl md:text-2xl mb-5" : "text-3xl md:text-4xl mb-8")}>
                    {title}
                </h2>
                <Carousel
                    opts={{
                        align: "start",
                        loop: true,
                    }}
                    className="w-full"
                >
                    <CarouselContent className={cn(compact ? "-ml-2 md:-ml-3" : "-ml-2 md:-ml-4")}>
                        {products.map((product, i) => (
                            <CarouselItem
                                key={id + i}
                                className={cn(
                                    compact
                                        ? "pl-2 md:pl-3 basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 2xl:basis-1/6"
                                        : "pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/3 xl:basis-1/4"
                                )}
                            >
                                <ProductCard product={product} compact={compact}/>
                            </CarouselItem>
                        ))}
                    </CarouselContent>
                    <CarouselPrevious className="hidden md:flex"/>
                    <CarouselNext className="hidden md:flex"/>
                </Carousel>
            </div>
        </section>
    );
}
