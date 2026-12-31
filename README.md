# SOJOT

Silk scarf store with an admin. Plain HTML, CSS and JS, Supabase for data and photos, two Vercel functions for orders and Paystack.

## Run it locally

    npx vercel dev

With `config.js` empty, the shop runs read-only from `catalogue.json`. The page itself is `store.html`; `api/page.js` serves it with the right title, text and structured data for each address.

## Go live

1. Create a Supabase project. In SQL Editor run `supabase/schema.sql`, then `supabase/seed.sql`, then `supabase/subscribers.sql`.
2. In Supabase > Authentication, turn off public sign-ups and add the owner as a user. Then in SQL Editor, with her email:

       insert into public.admins (user_id) select id from auth.users where email = 'her@email.com';

3. Put the project URL and anon key in `config.js`.
4. Import the repo on Vercel (framework preset: Other). Add the variables from `.env.example`. Set `SITE_URL` to the final domain.
5. For payments, add `PAYSTACK_SECRET_KEY`, set `paystack: true` in `config.js`, and set the Paystack webhook to `https://YOUR-DOMAIN/api/paystack-webhook`.
6. Sign in from "Staff sign in" in the footer, then open Manage store.

## Before launch

Replace the placeholder label names, scarf names, prices, stock, fabric and delivery text in Manage store.

## SEO

Every scarf has its own page at `/scarf/ID` and every label at `/label/ID`, built from live data, plus `/sitemap.xml`, `/robots.txt` and two guides in `guides/`. After launch, add the domain in Google Search Console and submit `sitemap.xml`. See `SEO.md` for the keyword map.

## Photo credits

`img/portrait.jpg` by Mahdi Chaghari on Unsplash. `img/painting.jpg` from Europeana on Unsplash. Scarf pictures are renders of the prints in this project.
