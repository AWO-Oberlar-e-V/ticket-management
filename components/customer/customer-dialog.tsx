"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { CustomerForm } from "./create-customer-form";
import type { Customer } from "@/lib/generated/prisma";

export function CustomerDialog({
	icon,
	title,
	customer,
}: {
	icon?: React.ReactElement;
	title: string;
	customer?: Customer;
}) {
	const [open, setOpen] = useState(false);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button>
					{icon}
					{title}
				</Button>
			</DialogTrigger>
			<CustomerForm customer={customer} onSuccessAction={setOpen} />
		</Dialog>
	);
}
