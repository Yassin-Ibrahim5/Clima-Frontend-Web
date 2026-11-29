"use client";

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
} from "@/components/ui/sidebar";
import {cn} from "@/lib/utils"
import {NavItem} from "@/types/NavItem";
import Link from "next/link";
import Image from "next/image";
import {ACCOUNT_NAV, MAIN_NAV} from "@/lib/climate-data";
import {usePathname} from "next/navigation";
import { History as HistoryIcon, Moon, ShieldCheck, Sun } from "lucide-react";
import { useCurrentUser } from "@/hooks/use-current-user";
import {useLocale} from "@/components/shared-components/locale-provider";
import type {Locale} from "@/lib/i18n/messages";
import {useTheme} from "@/components/shared-components/theme-provider";

// override shadcn's default menu-button to match our design
const navButtonClass = cn(
    "h-auto min-h-14 w-15 flex-col justify-center gap-1 rounded-lg px-2 py-1.5 text-center text-[11px] font-bold leading-[15px] text-[#E5E7EB]",
    "hover:bg-[#22A06B] hover:text-white active:bg-[#0E432D] active:text-white transition-all",
    "data-[active=true]:bg-[#0E432D] data-[active=true]:font-bold data-[active=true]:text-white data-active:bg-[#0E432D] data-active:font-bold data-active:text-white",
    "focus-visible:ring-2 focus-visible:ring-white",
);

interface NavTabProps {
    item: NavItem;
    active?: boolean;
}

function NavTab({item, active = false}: NavTabProps) {
    const Icon = item.icon;
    const {t} = useLocale();
    return (
        <SidebarMenuItem className="shrink-0 text-center">
            <SidebarMenuButton isActive={active} className={`${navButtonClass}`}>
                <Link href={item.href} aria-current={active ? "page" : undefined}
                      className="flex items-center flex-col gap-1">
                    <Icon aria-hidden="true" strokeWidth={1.5}/>
                    <span className="w-full whitespace-normal text-center leading-tight break-words">{t(item.label)}</span>
                </Link>
            </SidebarMenuButton>
        </SidebarMenuItem>
    )
}

function PreferenceControls({className}: {className?: string}) {
    const {locale, setLocale, t} = useLocale();
    const {theme, toggleTheme} = useTheme();
    const ThemeIcon = theme === "dark" ? Sun : Moon;

    return (
        <div className={cn("flex shrink-0 items-center gap-1", className)}>
            <label className="sr-only" htmlFor="app-language">{t("Language")}</label>
            <select
                id="app-language"
                aria-label={t("Language")}
                value={locale}
                onChange={(event) => setLocale(event.target.value as Locale)}
                className="h-9 w-14 cursor-pointer rounded-lg border border-white/35 bg-white/10 px-1 text-center text-xs font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
                <option className="text-gray-900" value="en">EN</option>
                <option className="text-gray-900" value="ar">عربي</option>
                <option className="text-gray-900" value="fr">FR</option>
            </select>
            <button
                type="button"
                aria-label={t(theme === "dark" ? "Switch to light mode" : "Switch to dark mode")}
                title={t(theme === "dark" ? "Switch to light mode" : "Switch to dark mode")}
                aria-pressed={theme === "dark"}
                onClick={toggleTheme}
                className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/35 bg-white/10 text-white outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white"
            >
                <ThemeIcon aria-hidden="true" className="size-4" />
            </button>
        </div>
    );
}

export function AppSidebar() {
    const pathname = usePathname();
    const { data: user } = useCurrentUser();
    const {t} = useLocale();
    if (pathname === "/login") {
        return <div className="login-preferences fixed right-4 top-4 z-50 rounded-xl bg-[#13583B] p-1.5 shadow-lg"><PreferenceControls /></div>;
    }

    return (
        <Sidebar
            collapsible="none"
            aria-label={t("Primary navigation")}
            className={cn(
                "fixed inset-x-0 my-6 mx-3 bottom-0 z-30 h-auto w-auto flex-row items-center justify-between gap-2 bg-[#13583B] px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 text-white shadow-[0_-4px_16px_rgba(0,0,0,0.15)]",
                "lg:inset-y-4 lg:left-4 lg:right-auto lg:w-auto lg:flex-col lg:rounded-[15px] lg:py-6 lg:shadow-none"
            )}>
            <SidebarHeader className="hidden shrink-0 p-0 lg:flex lg:items-center">
                <Link href={"/"}>
                    <Image
                        src="/images/Clima 1.png"
                        alt="Clima Logo"
                        loading="eager"
                        width={56}
                        height={56}
                        className="size-14"
                    />
                </Link>
            </SidebarHeader>
            <SidebarSeparator className="mx-0 hidden shrink-0 bg-white data-[orientation=horizontal]:w-11 lg:block"/>

            <SidebarContent
                className="min-h-0 min-w-0 flex-1 flex-row gap-1 overflow-x-auto p-0 lg:flex-1 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">
                <SidebarMenu className="flex-row gap-1 lg:flex-col">
                    {MAIN_NAV.filter((item) => item.href !== "/upload" || user?.can_upload).map((item) => (
                        <NavTab
                            key={item.label}
                            item={item}
                            active={
                                pathname === item.href ||
                                (item.href === "/upload" &&
                                    (pathname === "/risk-upload" || pathname === "/netcdf-upload"))
                            }
                        />
                    ))}
                </SidebarMenu>
            </SidebarContent>

            <SidebarSeparator className="mx-0 hidden shrink-0 bg-white data-[orientation=horizontal]:w-11 lg:block"/>
            <SidebarFooter className="shrink-0 flex-row gap-1 border-1 border-white/30 p-0 pl-2 lg:flex-col lg:border-0 lg:p-0">
                <SidebarMenu className="flex-row gap-1 lg:flex-col">
                    {(user?.role === "admin" || user?.role === "super_admin") && (
                        <NavTab
                            item={{label: "History", href: "/upload-history", icon: HistoryIcon}}
                            active={pathname === "/upload-history"}
                        />
                    )}
                    {user?.can_manage_users && (
                        <NavTab
                            item={{label: "Users", href: "/admin-users", icon: ShieldCheck}}
                            active={pathname === "/admin-users"}
                        />
                    )}
                    {ACCOUNT_NAV.filter((item) => item.href !== "/logout" || !!user).map((item) => (
                        <NavTab key={item.label} item={item} active={pathname === item.href}/>
                    ))}
                </SidebarMenu>
                <PreferenceControls className="lg:mt-1 lg:flex-col" />
            </SidebarFooter>
        </Sidebar>
    )
}
