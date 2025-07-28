# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build for production
- `npm run lint` - Run ESLint
- `npx prisma generate` - Generate Prisma client and DBML schema

## Architecture Overview

This is an AWO ticket management system built with Next.js App Router for event ticketing.

### Core Data Models
- **Event**: Events with title, place, date/time, managed via `/events` pages
- **TicketType**: Different ticket categories per event with pricing
- **Customer**: Customer info including mobility aid requirements and membership status
- **Ticket**: Links customers to ticket types with status tracking (available/reserved/sold/returned)
- **WaitlistEntry**: Queue system when ticket quota is exhausted

### Key Directories
- `actions/` - Server actions for database operations (customer.ts, events.ts, ticket.ts)
- `app/(app)/` - Main application pages with sidebar layout
- `app/(auth)/` - Authentication pages with Clerk
- `components/forms/` - Form components for creating/editing entities
- `components/events/` - Event-specific components including sortable ticket types
- `schemas/` - Zod validation schemas
- `prisma/` - Database schema and generated client

### Tech Stack
- Next.js 15 with App Router and Turbopack
- Prisma ORM with PostgreSQL
- Clerk for authentication
- Shadcn/ui with Radix components
- TailwindCSS
- React Hook Form with Zod validation
- @dnd-kit for drag-and-drop functionality

### Database Visualization
Generate DBML schema with `npx prisma generate`, then copy `/prisma/dbml/schema.dbml` content to https://dbdiagram.io for visualization.

### Current Development State
The codebase is actively being developed with ticket creation and basic display functionality implemented. Recent work includes ticket types management and form components.