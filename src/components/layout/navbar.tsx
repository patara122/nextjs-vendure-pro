import Image from "next/image";
import { NavigationLink } from '@/components/shared/navigation-link';
import { NavbarCollections } from '@/components/layout/navbar/navbar-collections';
import { NavbarCart } from '@/components/layout/navbar/navbar-cart';
import { NavbarUser } from '@/components/layout/navbar/navbar-user';
import { ThemeSwitcher } from '@/components/layout/navbar/theme-switcher';
import { LanguagePicker } from '@/components/layout/navbar/language-picker';
import { CurrencyPickerWrapper } from '@/components/layout/navbar/currency-picker-wrapper';
import { MobileNavWrapper } from '@/components/layout/navbar/mobile-nav-wrapper';
import { Suspense } from "react";
import { SearchInput } from '@/components/layout/search-input';
import { NavbarUserSkeleton } from '@/components/shared/skeletons/navbar-user-skeleton';
import { SearchInputSkeleton } from '@/components/shared/skeletons/search-input-skeleton';

export function Navbar() {
    return (
        <header className="fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-md bg-background/80">
            <div className="container mx-auto px-4">
                <div className="flex items-center justify-between h-16 gap-4 lg:grid lg:grid-cols-[minmax(max-content,1fr)_minmax(16rem,32rem)_minmax(max-content,1fr)] xl:grid-cols-[minmax(max-content,1fr)_minmax(20rem,40rem)_minmax(max-content,1fr)] lg:gap-6">
                    <div className="flex items-center gap-8">
                        <Suspense>
                            <MobileNavWrapper />
                        </Suspense>
                        <NavigationLink href="/" className="text-xl font-bold">
                            <Image src="/hhh.svg" alt="Vendure" width={40} height={27} className="h-6 w-auto dark:invert" />
                        </NavigationLink>
                        <nav className="hidden md:flex items-center gap-6">
                            <Suspense>
                                <NavbarCollections />
                            </Suspense>
                        </nav>
                    </div>
                    <div className="hidden lg:flex w-full justify-center">
                        <Suspense fallback={<SearchInputSkeleton />}>
                            <SearchInput />
                        </Suspense>
                    </div>
                    <div className="flex items-center gap-4 lg:justify-self-end">
                        <Suspense>
                            <LanguagePicker />
                        </Suspense>
                        <Suspense>
                            <CurrencyPickerWrapper />
                        </Suspense>
                        <Suspense>
                            <ThemeSwitcher />
                        </Suspense>
                        {/* <Suspense>
                            <NavbarCart/>
                        </Suspense>
                        <Suspense fallback={<NavbarUserSkeleton />}>
                            <NavbarUser/>
                        </Suspense> */}
                    </div>
                </div>
            </div>
            {/* Mobile search bar */}
            <div className="flex items-center h-14 lg:hidden border-t bg-background/95">
                <div className="container mx-auto px-4">
                    <Suspense fallback={<SearchInputSkeleton />}>
                        <SearchInput />
                    </Suspense>
                </div>
            </div>
        </header>
    );
}
