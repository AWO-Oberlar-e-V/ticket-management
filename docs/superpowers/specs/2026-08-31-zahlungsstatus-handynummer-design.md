# Zahlungsstatus, Zahlungsart und Handynummer

Datum: 2026-08-31

## Ziel

Drei Anpassungen an der Ticketverwaltung:

1. Das Kundenfeld heißt in der Oberfläche „Handynummer" statt „Telefon".
2. Tickets tragen einen Zahlungsstatus: `Reserviert` oder `Bezahlt`.
3. Bei bezahlten Tickets wird die Zahlungsart erfasst, damit bei einer Rückgabe klar ist, wie zurückgezahlt wird.

## Entscheidungen

| Frage | Entscheidung |
|---|---|
| Handynummer | Nur Beschriftungen ändern, DB-Spalte `phone` bleibt |
| Statusmodell | Eigenes Feld `paymentStatus`, unabhängig vom bestehenden `status` |
| Zahlungsarten | Bar, EC-/Kartenzahlung, PayPal |
| Erfassung | Beim Wechsel auf „Bezahlt", per Dialog |
| Bestandsdaten | Alle vorhandenen Tickets gelten als „Reserviert" |
| Rückgabe | Zahlungsart in Tabelle, Detail-Dialog und PDF sichtbar |
| Nachweis | `paidAt` und `paidBy` werden mitgeschrieben |

## Datenmodell

```prisma
enum payment_status {
  RESERVED
  PAID
}

enum payment_method {
  CASH
  CARD
  PAYPAL
}

model Ticket {
  paymentStatus payment_status  @default(RESERVED)
  paymentMethod payment_method?
  paidAt        DateTime?
  paidBy        String?
}

model RefundedTicket {
  paymentMethod payment_method?
}
```

`paymentMethod`, `paidAt` und `paidBy` sind nur gesetzt, solange `paymentStatus` auf `PAID` steht. Beim Zurücksetzen auf `RESERVED` werden alle drei geleert.

Bestandsdaten übernehmen durch den Default `RESERVED` automatisch den gewünschten Zustand. Ein `prisma/migrations`-Ordner existiert im Projekt nicht; die Schemaänderung wird mit `prisma db push` eingespielt.

Deutsche Beschriftungen der Enums liegen zentral in `lib/utils.ts` (`PAYMENT_STATUS_LABELS`, `PAYMENT_METHOD_LABELS`), damit Tabellen, Dialoge und PDF dieselben Texte verwenden.

## Verhalten

### Verkauf

`sellTicket` legt Tickets unverändert mit `status: "active"` an, zusätzlich mit `paymentStatus: RESERVED`. Kapazitätsprüfung, Busregel und Wartelistenlogik bleiben an `status === "active"` gebunden — ein reserviertes Ticket belegt weiterhin einen Platz.

### Bezahlen

Neue Server-Actions in `lib/actions/tickets.ts`:

- `markTicketAsPaid(ticketId, eventId, paymentMethod)`
- `markTicketsAsPaid(ticketIds, eventId, paymentMethod)`
- `markTicketAsUnpaid(ticketId, eventId)` — Korrekturweg, setzt auf `RESERVED` und leert Zahlungsart, `paidAt`, `paidBy`

`paidBy` wird wie `soldBy` serverseitig aus der angemeldeten Sitzung gelesen (`getCurrentUserName()`), nicht vom Client übernommen.

Validierung über `markAsPaidSchema` in `lib/schemas.ts`.

### Rückgabe

`completeTicketRefund` und `completeTicketRefunds` kopieren die `paymentMethod` des Originaltickets auf den erzeugten `RefundedTicket`-Datensatz. Das Ticket selbst wechselt zum Wartelisten-Kunden und wird dabei auf `paymentStatus: RESERVED` zurückgesetzt, `paymentMethod`, `paidAt` und `paidBy` werden geleert — der neue Kunde hat noch nicht bezahlt.

## Oberfläche

| Ort | Änderung |
|---|---|
| `components/event/mark-as-paid-dialog.tsx` | Neu: Auswahl der Zahlungsart, für ein oder mehrere Tickets |
| `components/event/sold-tickets-table.tsx` | Spalte „Zahlung"; Zeilenaktionen „Als bezahlt markieren" / „Als reserviert zurücksetzen"; Sammelaktion für die Mehrfachauswahl |
| `components/ticket/all-tickets-table.tsx` | Spalte „Zahlung" |
| `components/ticket/ticket-details-dialog.tsx` | Zahlungsstatus, Zahlungsart, „Bezahlt am … von …" |
| `app/(dashboard)/tickets/[id]/page.tsx` | Gleiche Angaben wie im Detail-Dialog |
| `app/(dashboard)/kunden/[id]/page.tsx` | Zahlungs-Badge in der Ticketliste |
| `components/event/refunded-tickets-table.tsx` | Spalte „Zahlungsart" |
| `components/event/refund-details-dialog.tsx` | Zeile „Zahlungsart" |

### Handynummer

| Ort | Änderung |
|---|---|
| `components/customer/create-customer-form.tsx` | Label und Platzhalter → „Handynummer" |
| `components/customer/quick-create-customer-form.tsx` | Label → „Handynummer" |
| `components/customer/customers-table.tsx` | Spaltenkopf → „Handynummer" |
| `app/(dashboard)/kunden/[id]/page.tsx` | Icon `Phone` → `Smartphone` |
| `lib/pdf/event-export.ts` | Spaltenkopf → „Handynummer" |

## PDF-Export

`lib/pdf/event-export.ts`:

- Der Abschnitt „Verkaufte Tickets" erhält eine Spalte „Zahlung" mit Status und, falls vorhanden, Zahlungsart.
- Neuer, in `export-pdf-dialog.tsx` auswählbarer Abschnitt „Rückerstattungen" mit Nummer, Kunde, Tickettyp, Betrag, Zahlungsart und Status. `ExportSections` wird um `refunds` erweitert, `getEventById` liefert die Rückerstattungen bereits mit.

## Nicht im Umfang

- Umbenennung der Datenbankspalte `phone`
- Teilzahlungen, Zahlungsbeträge oder Mahnwesen
- Automatische Fristen oder Verfall reservierter Tickets
