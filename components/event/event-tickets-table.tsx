"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type EventTicket = {
	id: string;
	quantity: number;
	totalPrice: number;
	status: string;
	purchaseDate: Date;
	customer: {
		id: string;
		firstName: string;
		lastName: string;
		email: string;
	};
	ticketType: {
		id: string;
		name: string;
		price: number;
	};
};

export default function EventTicketsTable({ tickets }: { tickets: EventTicket[] }) {
	if (tickets.length === 0) {
		return <p className="text-muted-foreground text-sm py-4">Noch keine Tickets verkauft.</p>;
	}

	const getStatusBadge = (status: string) => {
		switch (status) {
			case "active":
				return <Badge variant="default">Aktiv</Badge>;
			case "cancelled":
				return <Badge variant="destructive">Storniert</Badge>;
			case "refunded":
				return <Badge variant="secondary">Erstattet</Badge>;
			default:
				return <Badge variant="outline">{status}</Badge>;
		}
	};

	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead>Kunde</TableHead>
					<TableHead>Tickettyp</TableHead>
					<TableHead className="text-center">Anzahl</TableHead>
					<TableHead className="text-right">Preis</TableHead>
					<TableHead>Status</TableHead>
					<TableHead>Kaufdatum</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{tickets.map((ticket) => (
					<TableRow key={ticket.id}>
						<TableCell>
							<Link href={`/kunden/${ticket.customer.id}`} className="font-medium hover:underline">
								{ticket.customer.firstName} {ticket.customer.lastName}
							</Link>
							<div className="text-muted-foreground text-xs">{ticket.customer.email}</div>
						</TableCell>
						<TableCell>{ticket.ticketType.name}</TableCell>
						<TableCell className="text-center">{ticket.quantity}</TableCell>
						<TableCell className="text-right">{ticket.totalPrice.valueOf()} €</TableCell>
						<TableCell>{getStatusBadge(ticket.status)}</TableCell>
						<TableCell>{new Date(ticket.purchaseDate).toLocaleDateString("de-DE")}</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}
