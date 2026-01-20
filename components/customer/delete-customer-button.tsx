"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteCustomer } from "@/lib/actions/customers";
import { DeleteConfirmationDialog } from "../delete-confirmation-dialog";

interface DeleteCustomerButtonProps {
	customerId: string;
	customerName: string;
}

export function DeleteCustomerButton({ customerId, customerName }: DeleteCustomerButtonProps) {
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const router = useRouter();

	const handleDelete = async () => {
		const result = await deleteCustomer(customerId);

		if (result.success) {
			toast.success("Kunde erfolgreich gelöscht");
			router.push("/kunden");
		} else {
			toast.error(result.error || "Fehler beim Löschen des Kunden");
		}
	};

	return (
		<>
			<Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
				<Trash2 className="mr-2 h-4 w-4" />
				Kunde löschen
			</Button>
			<DeleteConfirmationDialog
				open={deleteDialogOpen}
				onOpenChange={setDeleteDialogOpen}
				onConfirm={handleDelete}
				itemName={customerName}
			/>
		</>
	);
}
