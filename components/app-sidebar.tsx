"use client";

import { useClerk } from "@clerk/nextjs";
import { Calendar, Home, LogOut, Ticket, Users } from "lucide-react";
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
	const { signOut } = useClerk();

	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<SidebarMenuButton>
					<Logo />
					Awo Oberlar
				</SidebarMenuButton>
			</SidebarHeader>
			<SidebarContent>
				<NavMain items={data.navMain} />
			</SidebarContent>
			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton tooltip="Abmelden" onClick={() => signOut({ redirectUrl: "/sign-in" })}>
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
