"use client";

import { cloneElement, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";

export function CustomerDialog({
	children,
	icon,
	title,
}: {
	children: React.ReactElement<{ onSuccessAction: (open: boolean) => void }>;
	icon?: React.ReactElement;
	title: string;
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
			{cloneElement(children, { onSuccessAction: setOpen })}
		</Dialog>
	);
}
