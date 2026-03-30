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
import { ArrowUpDown, ChevronDown, MoreHorizontal, RotateCcw, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { CompleteBatchRefundDialog } from "@/components/event/complete-batch-refund-dialog";
import { CompleteRefundDialog } from "@/components/event/complete-refund-dialog";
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
import { markTicketForReturn, markTicketsForReturn } from "@/lib/actions/tickets";

type Ticket = {
	id: string;
	quantity: number;
	totalPrice: number;
	status: string;
	purchaseDate: Date;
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

type TicketWithNumber = Ticket & {
	ticketNumber: number;
};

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

function ActionsCell({
	ticket,
	eventId,
	waitingList,
}: {
	ticket: TicketWithNumber;
	eventId: string;
	waitingList: WaitingListEntry[];
}) {
	const [refundDialogOpen, setRefundDialogOpen] = React.useState(false);
	const [isMarking, setIsMarking] = React.useState(false);

	const handleMarkForReturn = async () => {
		setIsMarking(true);
		const result = await markTicketForReturn(ticket.id, eventId);

		if (result.success) {
			toast.success("Ticket als Rückgabe markiert");
		} else {
			toast.error(result.error || "Fehler beim Markieren des Tickets");
		}
		setIsMarking(false);
	};

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="ghost" className="h-8 w-8 p-0">
						<span className="sr-only">Menü öffnen</span>
						<MoreHorizontal className="h-4 w-4" />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuLabel>Aktionen</DropdownMenuLabel>
					<DropdownMenuItem onClick={() => navigator.clipboard.writeText(ticket.id)}>ID kopieren</DropdownMenuItem>
					<DropdownMenuSeparator />
					{ticket.status === "active" && (
						<DropdownMenuItem onClick={handleMarkForReturn} disabled={isMarking}>
							<RotateCcw className="mr-2 h-4 w-4" />
							Rückgabe markieren
						</DropdownMenuItem>
					)}
					{ticket.status === "rückgabe" && (
						<DropdownMenuItem onClick={() => setRefundDialogOpen(true)}>
							<CheckCircle2 className="mr-2 h-4 w-4" />
							Rückerstattung abschließen
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>

			{ticket.status === "rückgabe" && (
				<CompleteRefundDialog
					open={refundDialogOpen}
					onOpenChange={setRefundDialogOpen}
					ticket={ticket}
					eventId={eventId}
					waitingList={waitingList}
				/>
			)}
		</>
	);
}

const createColumns = (eventId: string, waitingList: WaitingListEntry[], isBusTour: boolean): ColumnDef<TicketWithNumber>[] => [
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
		accessorKey: "ticketNumber",
		header: "Ticket Nr.",
		cell: ({ row }) => {
			return <div className="font-mono font-semibold">#{row.original.ticketNumber}</div>;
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
		header: "Gesamtpreis",
		cell: ({ row }) => {
			const price = row.getValue("totalPrice") as number;
			return <div>{price.toFixed(2)}€</div>;
		},
	},
	{
		accessorKey: "purchaseDate",
		header: ({ column }) => {
			return (
				<Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
					Kaufdatum
					<ArrowUpDown className="ml-2 h-4 w-4" />
				</Button>
			);
		},
		cell: ({ row }) => {
			const date = new Date(row.getValue("purchaseDate"));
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
			const variant = status === "active" ? "default" : status === "rückgabe" ? "secondary" : "destructive";
			const label = status === "active" ? "Aktiv" : status === "rückgabe" ? "Rückgabe" : status;
			return <Badge variant={variant}>{label}</Badge>;
		},
	},
	{
		id: "actions",
		enableHiding: false,
		cell: ({ row }) => <ActionsCell ticket={row.original} eventId={eventId} waitingList={waitingList} />,
	},
];

export function SoldTicketsTable({
	tickets,
	eventId,
	waitingList,
	isBusTour,
}: {
	tickets: Ticket[];
	eventId: string;
	waitingList: WaitingListEntry[];
	isBusTour: boolean;
}) {
	const [sorting, setSorting] = React.useState<SortingState>([]);
	const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
	const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
	const [rowSelection, setRowSelection] = React.useState({});
	const [batchRefundDialogOpen, setBatchRefundDialogOpen] = React.useState(false);

	// Sort tickets by purchase date to assign ticket numbers
	// Secondary sort by ID ensures stable ordering for tickets with same purchaseDate (batch purchases)
	const ticketsWithNumbers = React.useMemo(() => {
		return [...tickets]
			.sort((a, b) => {
				const dateDiff = new Date(a.purchaseDate).getTime() - new Date(b.purchaseDate).getTime();
				if (dateDiff !== 0) return dateDiff;
				// Secondary sort by ID for tickets with same purchaseDate
				return a.id.localeCompare(b.id);
			})
			.map((ticket, index) => ({
				...ticket,
				ticketNumber: index + 1,
			}));
	}, [tickets]);

	const table = useReactTable({
		data: ticketsWithNumbers,
		columns: createColumns(eventId, waitingList, isBusTour),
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
	const selectedTickets = selectedRows.map((row) => row.original);
	const activeSelectedTickets = selectedTickets.filter((t) => t.status === "active");
	const returnSelectedTickets = selectedTickets.filter((t) => t.status === "rückgabe");

	const handleBatchMarkForReturn = async () => {
		const ticketIds = activeSelectedTickets.map((t) => t.id);
		const result = await markTicketsForReturn(ticketIds, eventId);

		if (result.success) {
			toast.success(`${ticketIds.length} Ticket(s) als Rückgabe markiert`);
			table.resetRowSelection();
		} else {
			toast.error(result.error || "Fehler beim Markieren der Tickets");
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
				{activeSelectedTickets.length > 0 && (
					<Button variant="outline" size="sm" onClick={handleBatchMarkForReturn}>
						<RotateCcw className="mr-2 h-4 w-4" />
						{activeSelectedTickets.length} Rückgabe markieren
					</Button>
				)}
				{returnSelectedTickets.length > 0 && (
					<Button variant="outline" size="sm" onClick={() => setBatchRefundDialogOpen(true)}>
						<CheckCircle2 className="mr-2 h-4 w-4" />
						{returnSelectedTickets.length} Rückerstattung abschließen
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

			<CompleteBatchRefundDialog
				open={batchRefundDialogOpen}
				onOpenChange={setBatchRefundDialogOpen}
				tickets={returnSelectedTickets}
				eventId={eventId}
				waitingList={waitingList}
				onSuccess={() => table.resetRowSelection()}
			/>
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
								<TableCell colSpan={createColumns(eventId, waitingList, isBusTour).length} className="h-24 text-center">
									Noch keine Tickets verkauft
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
					<Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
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
