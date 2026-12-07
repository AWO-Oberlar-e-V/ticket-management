"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { isInactive } from "@/lib/age";
import { cn } from "@/lib/utils";

type Customer = {
	id: string;
	firstName: string;
	lastName: string;
	phone: string;
	isMember: boolean;
	parentId?: string | null;
	birthDate?: Date | string | null;
	parent?: { firstName: string; lastName: string } | null;
};

/** Children are told apart by birth date and their adult. */
function describe(customer: Customer) {
	const name = `${customer.firstName} ${customer.lastName}`;
	if (!customer.parentId) return `${name} (${customer.phone})`;
	const born = customer.birthDate ? `, geb. ${new Date(customer.birthDate).toLocaleDateString("de-DE", { timeZone: "UTC" })}` : "";
	const adult = customer.parent ? `, zu ${customer.parent.firstName} ${customer.parent.lastName}` : "";
	return `${name} (Kind${born}${adult})`;
}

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
					className="w-full min-w-0 justify-between"
					disabled={disabled}
				>
					{selectedCustomer ? (
						<span className="flex min-w-0 items-center gap-2">
							<span className="truncate" title={describe(selectedCustomer)}>
								{describe(selectedCustomer)}
							</span>
							{selectedCustomer.isMember && <Badge variant="secondary">Mitglied</Badge>}
						</span>
					) : (
						<span className="truncate">{placeholder}</span>
					)}
					<ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
				<Command>
					<CommandInput placeholder="Kunde suchen..." />
					<CommandList>
						<CommandEmpty>Kein Kunde gefunden.</CommandEmpty>
						<CommandGroup>
							{customers
								.filter((customer) => !isInactive(customer))
								.map((customer) => (
								<CommandItem
									key={customer.id}
									value={`${describe(customer)} ${customer.phone} ${customer.id}`}
									onSelect={() => {
										onValueChange(customer.id);
										setOpen(false);
									}}
								>
									<Check className={cn("mr-2 h-4 w-4", value === customer.id ? "opacity-100" : "opacity-0")} />
									<span className="flex min-w-0 flex-wrap items-center gap-2">
										{describe(customer)}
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
