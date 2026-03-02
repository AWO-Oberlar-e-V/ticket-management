"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { completeTicketRefund } from "@/lib/actions/tickets";

type WaitingListEntry = {
	id: string;
	customer: {
		id: string;
		firstName: string;
		lastName: string;
		phone: string;
		isMember: boolean;
	};
	waitingListTicketTypes: Array<{
		requestedTickets: number;
		ticketType: {
			id: string;
			name: string;
			price: number;
		};
	}>;
};

type Ticket = {
	id: string;
	customer: {
		firstName: string;
		lastName: string;
	};
};

interface CompleteRefundDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	ticket: Ticket;
	eventId: string;
	waitingList: WaitingListEntry[];
}

export function CompleteRefundDialog({ open, onOpenChange, ticket, eventId, waitingList }: CompleteRefundDialogProps) {
	const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
	const [isLoading, setIsLoading] = useState(false);

	const handleComplete = async () => {
		if (!selectedCustomerId) {
			toast.error("Bitte wählen Sie einen Kunden von der Warteliste aus");
			return;
		}

		setIsLoading(true);
		try {
			const result = await completeTicketRefund({
				ticketId: ticket.id,
				eventId,
				waitingListCustomerId: selectedCustomerId,
			});

			if (result.success) {
				toast.success("Rückerstattung erfolgreich abgeschlossen");
				setSelectedCustomerId("");
				onOpenChange(false);
			} else {
				toast.error(result.error || "Fehler beim Abschließen der Rückerstattung");
			}
		} catch (error) {
			console.error("Error completing refund:", error);
			toast.error("Ein unerwarteter Fehler ist aufgetreten");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>Rückerstattung abschließen</DialogTitle>
					<DialogDescription>
						Wählen Sie einen Kunden von der Warteliste aus, um das Ticket von {ticket.customer.firstName}{" "}
						{ticket.customer.lastName} zu übertragen.
					</DialogDescription>
				</DialogHeader>

				{waitingList.length === 0 ? (
					<div className="py-8 text-center text-muted-foreground">
						Keine Kunden auf der Warteliste. Sie können die Rückerstattung nicht abschließen.
					</div>
				) : (
					<>
						{selectedCustomerId && (() => {
							const selectedEntry = waitingList.find((e) => e.customer.id === selectedCustomerId);
							const totalRequested =
								selectedEntry?.waitingListTicketTypes.reduce((sum, wlt) => sum + wlt.requestedTickets, 0) || 0;
							const isPartial = selectedEntry && totalRequested > 1;
							return isPartial ? (
								<div className="text-xs text-amber-600 bg-amber-50 p-2 rounded-md border border-amber-200">
									ℹ️ Dieser Kunde möchte {totalRequested} Tickets. Er erhält 1 Ticket und bleibt mit{" "}
									{totalRequested - 1} Ticket(s) auf der Warteliste.
								</div>
							) : null;
						})()}
						<RadioGroup value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
							<div className="space-y-2 max-h-[400px] overflow-y-auto">
								{waitingList.map((entry, index) => {
									const isSelected = selectedCustomerId === entry.customer.id;
									const totalRequested = entry.waitingListTicketTypes.reduce((sum, wlt) => sum + wlt.requestedTickets, 0);
									const isPartial = totalRequested > 1;

									return (
										<Label
											key={entry.id}
											htmlFor={entry.id}
											className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-accent"
										>
											<RadioGroupItem value={entry.customer.id} id={entry.id} />
											<div className="flex-1">
												<div className="flex items-center gap-2">
													<span className="font-medium">
														#{index + 1} - {entry.customer.firstName} {entry.customer.lastName}
													</span>
													{entry.customer.isMember && <Badge variant="secondary">Mitglied</Badge>}
												</div>
												<p className="text-sm text-muted-foreground">{entry.customer.phone}</p>
												<div className="space-y-1">
													<div className="flex flex-col gap-1">
														{entry.waitingListTicketTypes.map((wlt) => (
															<p key={wlt.ticketType.id} className="text-sm text-muted-foreground">
																{wlt.ticketType.name}: {wlt.requestedTickets}x
															</p>
														))}
													</div>
													{isSelected && (
														<div className="flex items-center gap-2">
															<span className="text-sm text-muted-foreground">→</span>
															<p className={`text-sm font-medium ${isPartial ? "text-amber-600" : "text-green-600"}`}>
																Erhält: 1 Ticket{isPartial && " (Teilweise)"}
															</p>
														</div>
													)}
												</div>
											</div>
										</Label>
									);
								})}
							</div>
						</RadioGroup>
					</>
				)}

				<DialogFooter>
					<Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
						Abbrechen
					</Button>
					<Button type="button" onClick={handleComplete} disabled={isLoading || !selectedCustomerId || waitingList.length === 0}>
						{isLoading ? "Wird abgeschlossen..." : "Rückerstattung abschließen"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
