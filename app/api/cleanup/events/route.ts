import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import prisma from "@/prisma/client";

export async function POST(request: Request) {
	// Verify the request is authorized (use a secret token)
	const authHeader = request.headers.get("authorization");
	if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const sixMonthsAgo = new Date();
		sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

		const result = await prisma.event.deleteMany({
			where: {
				date: {
					lt: sixMonthsAgo,
				},
			},
		});

		revalidatePath("/veranstaltungen");

		return NextResponse.json({
			success: true,
			deletedCount: result.count,
			cutoffDate: sixMonthsAgo.toISOString(),
		});
	} catch (error) {
		console.error("Error deleting old events:", error);
		return NextResponse.json({ error: "Failed to delete old events" }, { status: 500 });
	}
}
