"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import QuickCreateCustomerForm from "./quick-create-customer-form";

interface QuickCreateCustomerDialogProps {
	onCustomerCreated: (customerId: string) => void;
}

export function QuickCreateCustomerDialog({ onCustomerCreated }: QuickCreateCustomerDialogProps) {
	const [open, setOpen] = useState(false);

	const handleSuccess = (customerId: string) => {
		setOpen(false);
		onCustomerCreated(customerId);
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button type="button" variant="outline" size="sm">
					<Plus className="h-4 w-4 mr-1" />
					Neuer Kunde
				</Button>
			</DialogTrigger>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>Neuen Kunden erstellen</DialogTitle>
				</DialogHeader>
				<QuickCreateCustomerForm onSuccess={handleSuccess} onCancel={() => setOpen(false)} />
			</DialogContent>
		</Dialog>
	);
}
