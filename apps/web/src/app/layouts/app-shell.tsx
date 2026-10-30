import { DatabaseIcon, HouseIcon } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';

import { DisclaimerBanner } from '@/components/common/disclaimer-banner';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';

const APP_NAME = 'Fórmula Mágica B3';

function AppSidebar() {
  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                {/* NavLink marca o item com aria-current="page" na rota ativa. */}
                <NavLink to="/" end className="aria-[current=page]:font-semibold">
                  <HouseIcon aria-hidden="true" />
                  <span>Início</span>
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <NavLink to="/dados" className="aria-[current=page]:font-semibold">
                  <DatabaseIcon aria-hidden="true" />
                  <span>Dados</span>
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export function AppShell() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="flex h-16 items-center gap-2 border-b border-border px-4">
          <SidebarTrigger aria-label="Abrir menu" />
          <span className="text-nav-link font-semibold">{APP_NAME}</span>
        </header>
        <DisclaimerBanner />
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}
