/** From the 18th birthday on, a child entry is inactive. */
export const isGrownUp = (birthDate: Date | string) => {
	const born = new Date(birthDate);
	const eighteenth = Date.UTC(born.getUTCFullYear() + 18, born.getUTCMonth(), born.getUTCDate());
	// "Today" in Germany, also when the server runs on UTC.
	const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
	return Date.parse(today) >= eighteenth;
};

export const isInactive = (customer: { parentId?: string | null; birthDate?: Date | string | null }) =>
	Boolean(customer.parentId && customer.birthDate && isGrownUp(customer.birthDate));
