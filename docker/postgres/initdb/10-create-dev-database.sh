#!/bin/bash
# Legt beim Erstinitialisieren des Postgres-Volumes zusätzlich die Dev-Datenbank an.
# Läuft NUR, wenn das Volume "pgdata" leer ist. Bei einer bereits bestehenden
# Installation muss die Datenbank einmalig manuell angelegt werden:
#
#   docker compose exec db psql -U "$POSTGRES_USER" -d postgres \
#     -c 'CREATE DATABASE dev_ticket;'
set -euo pipefail

DEV_DB="${DEV_DATABASE_NAME:-dev_ticket}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<-SQL
	CREATE DATABASE "${DEV_DB}";
SQL

echo "initdb: Dev-Datenbank '${DEV_DB}' angelegt."
