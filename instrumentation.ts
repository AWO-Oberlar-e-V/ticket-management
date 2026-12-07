export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ensureInitialAdmin } = await import("@/lib/bootstrap-admin");
  try {
    await ensureInitialAdmin();
    const { backfillTicketNumbers } = await import("@/lib/ticket-numbers");
    await backfillTicketNumbers();
  } catch (error) {
    console.error("Initialer Admin konnte nicht angelegt werden:", error);
  }
}
