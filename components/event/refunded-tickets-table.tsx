"use client";

import {
	type ColumnDef,
	type ColumnFiltersState,
	flexRender,
	getCoreRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	type SortingState,
	useReactTable,
	type VisibilityState,
} from "@tanstack/react-table";
import { ArrowUpDown, CheckCircle2, ChevronDown, Clock, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { updateRefundStatus, updateRefundStatuses } from "@/lib/actions/tickets";

type RefundedTicket = {
	id: string;
	totalPrice: number;
	status: string;
	refundDate: Date;
	originalPurchaseDate: Date;
	completedAt: Date | null;
	customer: {
		id: string;
		firstName: string;
		lastName: string;
		phone: string;
		isMember: boolean;
	};
	ticketType: {
		id: string;
		name: string;
		price: number;
	};
};

type RefundedTicketWithNumber = RefundedTicket & {
	refundNumber: number;
};

function ActionsCell({ refundedTicket, eventId }: { refundedTicket: RefundedTicketWithNumber; eventId: string }) {
	const [isUpdating, setIsUpdating] = React.useState(false);

	const handleStatusChange = async (newStatus: "pending" | "completed") => {
		setIsUpdating(true);
		const result = await updateRefundStatus(refundedTicket.id, eventId, newStatus);

		if (result.success) {
			toast.success(
				newStatus === "completed" ? "Rückerstattung abgeschlossen" : "Rückerstattung als ausstehend markiert",
			);
		} else {
			toast.error(result.error || "Fehler beim Aktualisieren des Status");
		}
		setIsUpdating(false);
	};

	const handleCopyPhone = () => {
		navigator.clipboard.writeText(refundedTicket.customer.phone);
		toast.success("Telefonnummer kopiert");
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="ghost" className="h-8 w-8 p-0">
					<span className="sr-only">Menü öffnen</span>
					<MoreHorizontal className="h-4 w-4" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuLabel>Aktionen</DropdownMenuLabel>
				<DropdownMenuItem onClick={handleCopyPhone}>Telefonnummer kopieren</DropdownMenuItem>
				<DropdownMenuSeparator />
				{refundedTicket.status === "pending" ? (
					<DropdownMenuItem onClick={() => handleStatusChange("completed")} disabled={isUpdating}>
						<CheckCircle2 className="mr-2 h-4 w-4" />
						Rückerstattung abschließen
					</DropdownMenuItem>
				) : (
					<DropdownMenuItem onClick={() => handleStatusChange("pending")} disabled={isUpdating}>
						<Clock className="mr-2 h-4 w-4" />
						Als ausstehend markieren
					</DropdownMenuItem>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const createColumns = (eventId: string): ColumnDef<RefundedTicketWithNumber>[] => [
	{
		id: "select",
		header: ({ table }) => (
			<Checkbox
				checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
				onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
				aria-label="Alle auswählen"
			/>
		),
		cell: ({ row }) => (
			<Checkbox
				checked={row.getIsSelected()}
				onCheckedChange={(value) => row.toggleSelected(!!value)}
				aria-label="Zeile auswählen"
			/>
		),
		enableSorting: false,
		enableHiding: false,
	},
	{
		accessorKey: "refundNumber",
		header: "Nr.",
		cell: ({ row }) => {
			return <div className="font-mono font-semibold">#{row.original.refundNumber}</div>;
		},
		enableSorting: true,
		enableHiding: false,
	},
	{
		accessorKey: "customer",
		header: ({ column }) => {
			return (
				<Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
					Kunde
					<ArrowUpDown className="ml-2 h-4 w-4" />
				</Button>
			);
		},
		cell: ({ row }) => {
			const customer = row.original.customer;
			return (
				<Link href={`/kunden/${customer.id}`} className="font-medium hover:underline">
					{customer.firstName} {customer.lastName}
				</Link>
			);
		},
		sortingFn: (rowA, rowB) => {
			const nameA = `${rowA.original.customer.lastName} ${rowA.original.customer.firstName}`;
			const nameB = `${rowB.original.customer.lastName} ${rowB.original.customer.firstName}`;
			return nameA.localeCompare(nameB);
		},
		filterFn: (row, _columnId, filterValue: string) => {
			const customer = row.original.customer;
			const fullName = `${customer.firstName} ${customer.lastName}`.toLowerCase();
			return fullName.includes(filterValue.toLowerCase());
		},
	},
	{
		accessorKey: "ticketType",
		header: "Tickettyp",
		cell: ({ row }) => <div>{row.original.ticketType.name}</div>,
	},
	{
		accessorKey: "totalPrice",
		header: "Betrag",
		cell: ({ row }) => {
			const price = row.getValue("totalPrice") as number;
			return <div>{price.toFixed(2)}€</div>;
		},
	},
	{
		accessorKey: "originalPurchaseDate",
		header: ({ column }) => {
			return (
				<Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
					Urspr. Kaufdatum
					<ArrowUpDown className="ml-2 h-4 w-4" />
				</Button>
			);
		},
		cell: ({ row }) => {
			const date = new Date(row.getValue("originalPurchaseDate"));
			return (
				<div>
					{date.toLocaleDateString("de-DE", {
						day: "2-digit",
						month: "2-digit",
						year: "numeric",
					})}
				</div>
			);
		},
	},
	{
		accessorKey: "refundDate",
		header: ({ column }) => {
			return (
				<Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
					Rückgabedatum
					<ArrowUpDown className="ml-2 h-4 w-4" />
				</Button>
			);
		},
		cell: ({ row }) => {
			const date = new Date(row.getValue("refundDate"));
			return (
				<div>
					{date.toLocaleDateString("de-DE", {
						day: "2-digit",
						month: "2-digit",
						year: "numeric",
					})}
				</div>
			);
		},
	},
	{
		accessorKey: "status",
		header: "Status",
		cell: ({ row }) => {
			const status = row.getValue("status") as string;
			const variant = status === "completed" ? "default" : "secondary";
			const label = status === "completed" ? "Abgeschlossen" : "Ausstehend";
			return <Badge variant={variant}>{label}</Badge>;
		},
	},
	{
		id: "actions",
		enableHiding: false,
		cell: ({ row }) => <ActionsCell refundedTicket={row.original} eventId={eventId} />,
	},
];

export function RefundedTicketsTable({
	refundedTickets,
	eventId,
}: {
	refundedTickets: RefundedTicket[];
	eventId: string;
}) {
	const [sorting, setSorting] = React.useState<SortingState>([]);
	const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
	const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
	const [rowSelection, setRowSelection] = React.useState({});

	// Sort refunded tickets by refund date to assign numbers
	const refundedTicketsWithNumbers = React.useMemo(() => {
		return [...refundedTickets]
			.sort((a, b) => {
				const dateDiff = new Date(a.refundDate).getTime() - new Date(b.refundDate).getTime();
				if (dateDiff !== 0) return dateDiff;
				return a.id.localeCompare(b.id);
			})
			.map((ticket, index) => ({
				...ticket,
				refundNumber: index + 1,
			}));
	}, [refundedTickets]);

	const table = useReactTable({
		data: refundedTicketsWithNumbers,
		columns: createColumns(eventId),
		onSortingChange: setSorting,
		onColumnFiltersChange: setColumnFilters,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		onColumnVisibilityChange: setColumnVisibility,
		onRowSelectionChange: setRowSelection,
		state: {
			sorting,
			columnFilters,
			columnVisibility,
			rowSelection,
		},
	});

	const selectedRows = table.getFilteredSelectedRowModel().rows;
	const selectedRefunds = selectedRows.map((row) => row.original);
	const pendingSelectedRefunds = selectedRefunds.filter((r) => r.status === "pending");
	const completedSelectedRefunds = selectedRefunds.filter((r) => r.status === "completed");

	const handleBatchComplete = async () => {
		const refundIds = pendingSelectedRefunds.map((r) => r.id);
		const result = await updateRefundStatuses(refundIds, eventId, "completed");

		if (result.success) {
			toast.success(`${refundIds.length} Rückerstattung(en) abgeschlossen`);
			table.resetRowSelection();
		} else {
			toast.error(result.error || "Fehler beim Aktualisieren der Status");
		}
	};

	const handleBatchPending = async () => {
		const refundIds = completedSelectedRefunds.map((r) => r.id);
		const result = await updateRefundStatuses(refundIds, eventId, "pending");

		if (result.success) {
			toast.success(`${refundIds.length} Rückerstattung(en) als ausstehend markiert`);
			table.resetRowSelection();
		} else {
			toast.error(result.error || "Fehler beim Aktualisieren der Status");
		}
	};

	return (
		<div className="w-full">
			<div className="flex items-center gap-2 py-4">
				<Input
					placeholder="Nach Kunde suchen..."
					value={(table.getColumn("customer")?.getFilterValue() as string) ?? ""}
					onChange={(event) => table.getColumn("customer")?.setFilterValue(event.target.value)}
					className="max-w-sm"
				/>
				{pendingSelectedRefunds.length > 0 && (
					<Button variant="outline" size="sm" onClick={handleBatchComplete}>
						<CheckCircle2 className="mr-2 h-4 w-4" />
						{pendingSelectedRefunds.length} Rückerstattung(en) abschließen
					</Button>
				)}
				{completedSelectedRefunds.length > 0 && (
					<Button variant="outline" size="sm" onClick={handleBatchPending}>
						<Clock className="mr-2 h-4 w-4" />
						{completedSelectedRefunds.length} als ausstehend markieren
					</Button>
				)}
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="outline" className="ml-auto">
							Spalten <ChevronDown className="ml-2 h-4 w-4" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						{table
							.getAllColumns()
							.filter((column) => column.getCanHide())
							.map((column) => {
								return (
									<DropdownMenuCheckboxItem
										key={column.id}
										className="capitalize"
										checked={column.getIsVisible()}
										onCheckedChange={(value) => column.toggleVisibility(!!value)}
									>
										{column.id}
									</DropdownMenuCheckboxItem>
								);
							})}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>

			<div className="overflow-hidden rounded-md border">
				<Table>
					<TableHeader>
						{table.getHeaderGroups().map((headerGroup) => (
							<TableRow key={headerGroup.id}>
								{headerGroup.headers.map((header) => {
									return (
										<TableHead key={header.id}>
											{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
										</TableHead>
									);
								})}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{table.getRowModel().rows?.length ? (
							table.getRowModel().rows.map((row) => (
								<TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
									{row.getVisibleCells().map((cell) => (
										<TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
									))}
								</TableRow>
							))
						) : (
							<TableRow>
								<TableCell colSpan={createColumns(eventId).length} className="h-24 text-center">
									Keine Rückerstattungen vorhanden
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>
			<div className="flex items-center justify-end space-x-2 py-4">
				<div className="text-muted-foreground flex-1 text-sm">
					{table.getFilteredSelectedRowModel().rows.length} von {table.getFilteredRowModel().rows.length} Zeile(n)
					ausgewählt.
				</div>
				<div className="space-x-2">
					<Button
						variant="outline"
						size="sm"
						onClick={() => table.previousPage()}
						disabled={!table.getCanPreviousPage()}
					>
						Zurück
					</Button>
					<Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
						Weiter
					</Button>
				</div>
			</div>
		</div>
	);
}
