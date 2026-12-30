# Ripple

A personal web-intelligence platform. Users create Watches from natural-language interests, optionally attach websites, and receive evidence-backed updates when monitored sources change.

## MVP

- Supabase authentication and per-user data isolation.
- Custom Watches with optional category and optional websites.
- Gemini-powered intent parsing and source discovery using Google Search grounding.
- Public website/RSS monitoring with snapshots and deterministic change detection.
- Evidence-linked, relevance-scored update feed.
- Manual scans and daily scheduled scans through Vercel Cron.

## Stack

- Next.js App Router
- Supabase Auth, PostgreSQL, Storage and Realtime
- Gemini API (@google/genai)
- Vercel deployment and Cron

## Local setup

1. Copy `.env.example` to `.env.local` and fill in the required values.
2. Install dependencies with `npm install`.
3. Apply `supabase/migrations/0001_ripple_init.sql` to your Supabase project.
4. Run `npm run dev`.

See the setup guide below for environment variables and deployment instructions.

## Project status

Initial MVP scaffold. No sample users, websites, scan results or notifications are preloaded.