import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { getUpcomingEventsOverview } from "@/lib/actions/events";

export type UpcomingEvent = Awaited<
  ReturnType<typeof getUpcomingEventsOverview>
>[number];

const dateFormatter = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Ring radius for pathLength="100" (circumference 100). */
const RING_RADIUS = 15.9155;
/** A longer mark every this many seats. */
const MAJOR_TICK_EVERY = 10;
/** From this many seats on, only the longer marks are drawn. */
const MAX_TICKS = 120;

const COLORS = {
  sold: "#009ee0", // brand blue
  returned: "#fecd1b", // brand yellow: tickets in return
  free: "#e5e7eb", // gray-200
};

/**
 * Splits the capacity into sold, in return and free. The three parts always add
 * up to the total, so the ring is complete. Tickets in return are shown as the
 * part of the free capacity they will fill once the return is handled.
 */
function splitCapacity(event: UpcomingEvent) {
  const total = Math.max(event.maxTickets, 0);
  const sold = Math.min(event.soldTickets, total);
  const returned = Math.min(event.returnedTickets, total - sold);
  const free = total - sold - returned;
  return { total, sold, returned, free };
}

function Donut({ event }: { event: UpcomingEvent }) {
  const { total, sold, returned } = splitCapacity(event);
  const pct = (value: number) => (total > 0 ? (value / total) * 100 : 0);
  const radius = RING_RADIUS;

  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
        <g transform="rotate(-90 18 18)">
          <circle
            cx="18"
            cy="18"
            r={radius}
            fill="none"
            stroke={COLORS.free}
            strokeWidth="4"
            pathLength="100"
          />
          {sold > 0 && (
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke={COLORS.sold}
              strokeWidth="4"
              pathLength="100"
              strokeDasharray={`${pct(sold)} ${100 - pct(sold)}`}
              strokeDashoffset="0"
            />
          )}
          {returned > 0 && (
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke={COLORS.returned}
              strokeWidth="4"
              pathLength="100"
              strokeDasharray={`${pct(returned)} ${100 - pct(returned)}`}
              strokeDashoffset={`${-pct(sold)}`}
            />
          )}
        </g>
        {total > 0 && (
          <g aria-hidden="true">
            {Array.from({ length: total }, (_, i) => {
              const isMajor = (i + 1) % MAJOR_TICK_EVERY === 0;
              // Only the longer marks remain on very large events.
              if (!isMajor && total > MAX_TICKS) return null;
              // Seats go clockwise from the top, like the ring segments.
              const angle = (-90 + (i * 360) / total) * (Math.PI / 180);
              const reach = isMajor ? 2.6 : 1.1;
              const inner = RING_RADIUS - reach;
              const outer = RING_RADIUS + reach;
              return (
                <line
                  key={i}
                  x1={18 + inner * Math.cos(angle)}
                  y1={18 + inner * Math.sin(angle)}
                  x2={18 + outer * Math.cos(angle)}
                  y2={18 + outer * Math.sin(angle)}
                  stroke="#6b7280"
                  strokeOpacity={isMajor ? 0.6 : 0.4}
                  strokeWidth={isMajor ? 0.22 : 0.16}
                />
              );
            })}
          </g>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold leading-none">{sold}</span>
        <span className="text-xs text-muted-foreground">von {total}</span>
      </div>
    </div>
  );
}

function Legend({ event }: { event: UpcomingEvent }) {
  const { sold, returned, free } = splitCapacity(event);
  const rows = [
    { label: "Verkauft", value: sold, color: COLORS.sold },
    { label: "Rückgabe", value: returned, color: COLORS.returned },
    { label: "Frei", value: free, color: COLORS.free },
  ];
  return (
    <ul className="space-y-1 text-sm">
      {rows.map((row) => (
        <li key={row.label} className="flex items-center gap-2">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: row.color }}
          />
          <span className="text-muted-foreground">{row.label}</span>
          <span className="ml-auto font-medium tabular-nums">{row.value}</span>
        </li>
      ))}
    </ul>
  );
}

function EventTile({ event }: { event: UpcomingEvent }) {
  const date = new Date(event.date);
  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-white p-4 transition-shadow hover:border-brand-yellow hover:shadow-md hover:ring-2 hover:ring-brand-yellow">
      <Link
        href={`/veranstaltungen/${event.id}`}
        className="flex flex-col gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate font-semibold">{event.title}</p>
            {event.bus && <Badge variant="secondary">Busfahrt</Badge>}
          </div>
          <p className="truncate text-sm text-muted-foreground">
            {dateFormatter.format(date)}
            {event.time ? ` · ${event.time} Uhr` : ""}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Donut event={event} />
          <Legend event={event} />
        </div>
      </Link>
      <Button size="sm" asChild className="mt-auto">
        <Link href={`/veranstaltungen/${event.id}?verkauf=1`}>
          Ticket verkaufen
        </Link>
      </Button>
    </div>
  );
}

export function UpcomingEventsCard({ events }: { events: UpcomingEvent[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Kommende Veranstaltungen</CardTitle>
          <CardDescription>
            Verkaufsstand der geplanten Veranstaltungen
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/veranstaltungen">Alle anzeigen</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Keine kommenden Veranstaltungen
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => (
              <EventTile key={event.id} event={event} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
