import { Link, usePage } from '@inertiajs/react';
import { ClipboardCheck, LayoutGrid } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as reviewsIndex } from '@/routes/reviews';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Accueil',
        href: dashboard(),
        icon: LayoutGrid,
    },
];

const reviewerNavItem: NavItem = {
    title: 'Mes évaluations',
    href: reviewsIndex(),
    icon: ClipboardCheck,
};

export function AppSidebar() {
    const { auth } = usePage<{ auth: { isReviewer?: boolean } }>().props;
    const items = auth.isReviewer
        ? [...mainNavItems, reviewerNavItem]
        : mainNavItems;

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={items} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
