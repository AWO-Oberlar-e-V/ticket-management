"use client";

import { Calendar, Home, Ticket, Users } from "lucide-react";
import type * as React from "react";
import { NavMain } from "@/components/nav-main";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenuButton, SidebarRail } from "@/components/ui/sidebar";
import { Logo } from "./logo";

const data = {
	navMain: [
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
	],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<SidebarMenuButton>
					<Logo />
					AWO Oberlar
				</SidebarMenuButton>
			</SidebarHeader>
			<SidebarContent>
				<NavMain items={data.navMain} />
			</SidebarContent>
			<SidebarRail />
		</Sidebar>
	);
}
