"use client";

import { cloneElement, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";

export function TicketDialog({
	children,
	title,
	trigger,
}: {
	children: React.ReactElement<{ onSuccessAction: (open: boolean) => void }>;
	title?: string;
	trigger?: React.ReactNode;
}) {
	const [open, setOpen] = useState(false);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				{trigger ?? <Button className="block ml-auto">{title}</Button>}
			</DialogTrigger>
			<DialogContent>
				{cloneElement(children, { onSuccessAction: setOpen })}
			</DialogContent>
		</Dialog>
	);
}
