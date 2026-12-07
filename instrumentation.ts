export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ensureInitialAdmin, ensureItAdmin } = await import("@/lib/bootstrap-admin");
  try {
    await ensureInitialAdmin();
    await ensureItAdmin();
    const { backfillTicketNumbers } = await import("@/lib/ticket-numbers");
    await backfillTicketNumbers();
  } catch (error) {
    console.error("Initialer Admin konnte nicht angelegt werden:", error);
  }
}
