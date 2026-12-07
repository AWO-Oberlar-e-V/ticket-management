/**
 * Bus tours: a child gets child tickets only, an adult adult tickets only.
 * Other events allow any combination.
 */
type Person = { parentId?: string | null };
type Typed = { category?: string };

export const categoryOf = (person: Person) => (person.parentId ? "child" : "adult");

export const typesFor = <T extends Typed>(bus: boolean, person: Person | null | undefined, types: T[]): T[] =>
	bus && person ? types.filter((type) => type.category === categoryOf(person)) : types;

export const categoryRuleMessage = (person: Person) =>
	person.parentId
		? "Bei Busfahrten gibt es für Kinder nur Kindertickets"
		: "Bei Busfahrten gibt es für Erwachsene keine Kindertickets";
