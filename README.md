# Travel Agency Website Demo

A bilingual website for a travel agency, in Arabic and English, with a control panel for the staff. It runs on Cloudflare Workers.

This is a demo copy of a real client project. The agency, contact details, logo and pictures are made up.

## What visitors can do

- Browse packages, flight offers and visas
- Send a booking request
- Pay online or ask about installments
- Read every page in Arabic or English

## What the staff can do

- Add packages, flights, visas and offers from the control panel
- Translate Arabic text into English with one button
- Follow each booking, from a new request to payment
- See monthly income and export it to a spreadsheet

## Built with

Cloudflare Workers, D1 (database), KV (pictures) and plain JavaScript, with no framework. Card payments use the Thawani gateway in test mode. Built with AI-assisted coding.

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
cp .dev.vars.example .dev.vars
npx wrangler d1 migrations apply travel-db --local -c wrangler.test.jsonc
npx wrangler d1 execute travel-db --local -c wrangler.test.jsonc --file demo/seed.sql
npx wrangler dev -c wrangler.test.jsonc
```

Open http://localhost:8787. The control panel is at `/admin`, and its test password is in `.dev.vars`.

Online payment, email and translation need your own keys and a Cloudflare account, so they are off in this setup.

## Folders

| Path | What is inside |
|---|---|
| `src/` | Pages, booking, payments and the admin API |
| `public/admin/` | The control panel |
| `migrations/` | Database tables |
| `demo/seed.sql` | Made-up packages, flights and visas |
| `docs/admin-guide-ar.md` | Control panel guide in Arabic |
