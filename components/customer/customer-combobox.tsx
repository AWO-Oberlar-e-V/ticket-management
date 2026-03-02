"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type Customer = {
	id: string;
	firstName: string;
	lastName: string;
	phone: string;
	isMember: boolean;
};

interface CustomerComboboxProps {
	customers: Customer[];
	value?: string;
	onValueChange: (value: string) => void;
	placeholder?: string;
	disabled?: boolean;
}

export function CustomerCombobox({
	customers,
	value,
	onValueChange,
	placeholder = "Kunde auswählen...",
	disabled = false,
}: CustomerComboboxProps) {
	const [open, setOpen] = React.useState(false);

	const selectedCustomer = customers.find((customer) => customer.id === value);

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					variant="outline"
					role="combobox"
					aria-expanded={open}
					className="w-full justify-between"
					disabled={disabled}
				>
					<span className="truncate">
						{selectedCustomer ? (
							<span className="flex items-center gap-2">
								{selectedCustomer.firstName} {selectedCustomer.lastName} ({selectedCustomer.phone})
								{selectedCustomer.isMember && <Badge variant="secondary">Mitglied</Badge>}
							</span>
						) : (
							placeholder
						)}
					</span>
					<ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-[400px] p-0">
				<Command>
					<CommandInput placeholder="Kunde suchen..." />
					<CommandList>
						<CommandEmpty>Kein Kunde gefunden.</CommandEmpty>
						<CommandGroup>
							{customers.map((customer) => (
								<CommandItem
									key={customer.id}
									value={`${customer.firstName} ${customer.lastName} ${customer.phone}`}
									onSelect={() => {
										onValueChange(customer.id);
										setOpen(false);
									}}
								>
									<Check className={cn("mr-2 h-4 w-4", value === customer.id ? "opacity-100" : "opacity-0")} />
									<span className="flex items-center gap-2">
										{customer.firstName} {customer.lastName} ({customer.phone})
										{customer.isMember && <Badge variant="secondary">Mitglied</Badge>}
									</span>
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}
