"use client";

import { Calendar, Home, LogOut, Ticket, UserCog, Users } from "lucide-react";
import type * as React from "react";
import { NavMain } from "@/components/nav-main";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
import { Logo } from "./logo";

const baseItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: Home,
  },
  {
    title: "Kunden",
    url: "/kunden",
    icon: Users,
  },
  {
    title: "Veranstaltungen",
    url: "/veranstaltungen",
    icon: Calendar,
  },
  {
    title: "Tickets",
    url: "/tickets",
    icon: Ticket,
  },
];

const adminItems = [
  {
    title: "Benutzer",
    url: "/benutzer",
    icon: UserCog,
  },
];

export function AppSidebar({
  isAdmin = false,
  ...props
}: React.ComponentProps<typeof Sidebar> & { isAdmin?: boolean }) {
  const items = isAdmin ? [...baseItems, ...adminItems] : baseItems;

  const signOut = async () => {
    await authClient.signOut();
    window.location.assign("/sign-in");
  };

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenuButton>
          <Logo />
          Awo Oberlar
        </SidebarMenuButton>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={items} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Abmelden" onClick={signOut}>
              <LogOut />
              Abmelden
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
