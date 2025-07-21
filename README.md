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


## Get started

1. Clone repo:
    ```bash
    git clone https://github.com/AWO-Oberlar-e-V/ticket-management.git
    ```
2. Install node_modules:
    ```bash
    npm install
    ```
3. Update prisma schema:
    ```bash
    npx prisma generate
    ```
4. Create .env file from .env-example:
    ```bash
    cp .env-example .env
    ```
    Add your credentials for PostgreSQL Database and Clerk:
    ```
    # Database
    DB_HOST=
    DB_USER=
    DB_PASSWORD=
    DB_NAME=
    DB_PORT=5432
    DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}

    # Clerk
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
    CLERK_SECRET_KEY=
    ```


## Access to the PostgreSQL Database
Start prisma studio server:
```bash
npx prisma studio
```


