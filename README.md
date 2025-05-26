# AWO Ticket Management

## Techstack

- Next.js
- TailwindCSS
- PostgreSQL
- Prisma ORM
- Shadcn UI

## TODO

- [ ] Rollen/Berechtigungen
- [ ] Tickets erstellen
- [ ] Tickets bearbeiten
- [ ] Tickets löschen
- [ ] Tickets anzeigen

- Wie bekommt Kunde sein Ticket?
- Datenschutzerklärung

## Datenbank

### Verantaltung

- [ ] Veranstaltungsname
- [ ] Veranstaltungsort
- [ ] Veranstaltungszeit
- [ ] Ticket Kontigent
- [ ] Warteliste, wenn Kontigent erschöpft

### Ticket

- Datum Reservierung
- Datum Bezahlt
- Bar/TAN
- Verkäufer
- Preis

### Kunde

- Name
- Vorname
- Handynummer
- Telefonnummer
- Notfallkontakt
- Rollstuhl/Rollator
- Mitglied

### User

- Name
- Passwort


## Generate dbml schma for visualization
```bash
npx prisma generate
```
Copy content of /prisma/dbml/schema.dbml to:
https://dbdiagram.io