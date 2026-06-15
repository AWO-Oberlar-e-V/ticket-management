"use client";

import { Bell, CalendarFold, Hash, Ticket as TicketIcon, User, UserCheck } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";

const WL_STATUS_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
	waiting: { label: "Wartend", variant: "secondary" },
	notified: { label: "Benachrichtigt", variant: "default" },
};

export type WaitingListDetailsData = {
	position: number;
	status: string;
	createdAt: Date;
	notifiedAt: Date | null;
	createdBy: string | null;
	customer: { id: string; firstName: string; lastName: string; isMember: boolean };
	waitingListTicketTypes: Array<{
		id: string;
		requestedTickets: number;
		ticketType: { name: string; price: number };
	}>;
};

export function WaitingListDetailsDialog({
	entry,
	open,
	onOpenChange,
}: {
	entry: WaitingListDetailsData;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const status = WL_STATUS_BADGE[entry.status] ?? { label: entry.status, variant: "outline" as const };
	const totalRequested = entry.waitingListTicketTypes.reduce((sum, wlt) => sum + wlt.requestedTickets, 0);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<span>Wartelisten-Eintrag #{entry.position}</span>
						<Badge variant={status.variant}>{status.label}</Badge>
					</DialogTitle>
				</DialogHeader>

				<div className="space-y-2">
					<p className="flex items-center gap-2">
						<User className="size-4" />
						<Link href={`/kunden/${entry.customer.id}`} className="font-medium hover:underline">
							{entry.customer.firstName} {entry.customer.lastName}
						</Link>
						{entry.customer.isMember && <Badge variant="secondary">Mitglied</Badge>}
					</p>
					<p className="flex items-center gap-2">
						<Hash className="size-4" />
						{totalRequested} {totalRequested === 1 ? "Ticket" : "Tickets"} gewünscht
					</p>
					<div className="space-y-1">
						{entry.waitingListTicketTypes.map((wlt) => (
							<p key={wlt.id} className="flex items-center gap-2">
								<TicketIcon className="size-4" />
								<span className="font-medium">{wlt.ticketType.name}</span>
								<span className="text-muted-foreground">
									({wlt.requestedTickets}x à {Number(wlt.ticketType.price).toFixed(2)}€)
								</span>
							</p>
						))}
					</div>
					<p className="flex items-center gap-2">
						<CalendarFold className="size-4" />
						Hinzugefügt am {formatDate(entry.createdAt)} Uhr
					</p>
					{entry.createdBy && (
						<p className="flex items-center gap-2">
							<UserCheck className="size-4" />
							Hinzugefügt von {entry.createdBy}
						</p>
					)}
					{entry.notifiedAt && (
						<p className="flex items-center gap-2">
							<Bell className="size-4" />
							Benachrichtigt am {formatDate(entry.notifiedAt)} Uhr
						</p>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
