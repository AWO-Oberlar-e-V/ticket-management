# Dev-Umgebung – https://dev.ticket.it-awo.de

Der Dev-Stack ist ein **produktionsnaher Staging-Build** (gleiches Dockerfile,
`next build` + standalone-Server). Er läuft auf demselben Host wie Prod und
nutzt dessen Postgres- und Caddy-Container mit – nur mit eigener Datenbank,
eigenem Container und eigener Domain.

| | Prod | Dev |
|---|---|---|
| Compose | `docker-compose.yml` | `docker-compose.dev.yml` |
| Projekt | `ticket-management` | `ticket-management-dev` |
| Container | `ticket-management-app` | `ticket-management-app-dev` |
| Domain | `ticket.it-awo.de` | `dev.ticket.it-awo.de` |
| Env | `.env` | `.env.dev` |
| Datenbank | `${DATABASE_NAME}` | `${DEV_DATABASE_NAME}` (Default `dev_ticket`) |
| Postgres | Service `db` | derselbe Service `db` |
| Caddy | Service `caddy` | derselbe Service `caddy` |

Beide Stacks hängen im Docker-Netzwerk `ticket-network`. Der Prod-Stack legt es
an, der Dev-Stack bindet es als `external` ein.

## Einmalige Einrichtung

**1. DNS**

A-Record `dev.ticket.it-awo.de` auf die Server-IP zeigen lassen. Caddy holt das
Let's-Encrypt-Zertifikat danach automatisch.

**2. Dev-Datenbank anlegen**

Bei einer **bestehenden** Installation läuft das initdb-Skript nicht mehr
(Postgres-Volume ist bereits initialisiert), also einmalig manuell:

```bash
docker compose exec db psql -U "$DATABASE_USER" -d postgres \
  -c 'CREATE DATABASE dev_ticket;'
```

Bei einer **frischen** Installation erledigt das
`docker/postgres/initdb/10-create-dev-database.sh` automatisch.

**3. `.env.dev` anlegen**

```bash
cp .env.dev.example .env.dev
$EDITOR .env.dev
```

`BETTER_AUTH_SECRET` eintragen (erzeugen mit `openssl rand -base64 32`), dazu
`INITIAL_ADMIN_USERNAME` und `INITIAL_ADMIN_PASSWORD` für den ersten Admin.
`DATABASE_USER` / `DATABASE_PASSWORD` müssen mit `.env` übereinstimmen, weil
derselbe Postgres-Server genutzt wird.

**4. Prod-Stack neu starten** (übernimmt den expliziten Netzwerknamen und die
neue Caddy-Konfiguration):

```bash
docker compose up -d
```

## Dev-Stack starten / deployen

> Immer mit `--env-file .env.dev` – ohne das Flag interpoliert Compose die
> Build-Args aus `.env` (= Prod-Keys).

```bash
git checkout dev && git pull
docker compose -f docker-compose.dev.yml --env-file .env.dev up -d --build
```

Schema einspielen:

```bash
docker compose -f docker-compose.dev.yml --env-file .env.dev \
  exec app-dev npx prisma db push
```

Das Repo hat noch keine Migrationsdateien, deshalb `db push`. Vorher immer ein
Backup der Dev-Datenbank ziehen, `db push` kann Spalten ändern.

Logs / Stoppen:

```bash
docker compose -f docker-compose.dev.yml --env-file .env.dev logs -f app-dev
docker compose -f docker-compose.dev.yml --env-file .env.dev down
```

## Erster Admin

Beim Start legt die App automatisch einen Admin an, solange es noch keinen
gibt und `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_PASSWORD` gesetzt sind. Das
Passwort ist beim ersten Anmelden zu ändern.

Danach beide Zeilen aus `.env.dev` entfernen und den Container neu starten.

Weitere Benutzer legt ein Admin unter **Benutzer** in der Seitenleiste an.

## Caddy-Konfiguration ändern

Beide Domains stehen im gemeinsamen `Caddyfile` und teilen sich das Snippet
`(ticket-app)`. Nach Änderungen reicht ein Reload ohne Neustart:

```bash
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

Vorher prüfen:

```bash
docker compose exec caddy caddy validate --config /etc/caddy/Caddyfile
```

## Hinweise

- `dev.ticket.it-awo.de` liefert `X-Robots-Tag: noindex, nofollow`.
- `NEXT_PUBLIC_*`-Variablen werden zur **Build**-Zeit eingebacken. Nach einer
  Änderung ist ein `--build` nötig, ein Container-Restart genügt nicht.
- Der Dev-Container hört intern auf Port 3000, veröffentlicht aber keinen
  Host-Port – Zugriff ausschließlich über Caddy.
