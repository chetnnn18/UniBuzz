# DECISIONS.md

**Track chosen: Part 2 — The Premium Home Page**

## 1. Why this approach over the obvious alternative I rejected?

The obvious shortcut for a Product-Hunt-front-page hero is fake social
proof — "12,000 students", a wall of made-up testimonials, invented company
logos. I rejected that outright; it's the assessment's explicit
disqualifier and it's also just dishonest for a project I'd have to defend
in a follow-up call. Instead the hero leans on the one thing I could make
genuinely compelling without lying: the real product. It's a live campus
photo (the same one used on Login, so the two screens read as one product,
not two re-skins), one clear value line, one CTA, and — immediately below —
the actual feed rendering real interactive post cards, not a screenshot
pretending to be the product. The second alternative I rejected was a
generic "AI dashboard" hero: a flat card with a blurred gradient blob in
the corner. It's fast to build but it's the visual cliché every AI-assisted
project defaults to. I replaced it with a photographic banner that
deliberately echoes the Login page's navy-to-orange language (same photo,
same accent color, a thin orange edge instead of the login's full diagonal
cut) so the product feels designed once, not assembled from two unrelated
templates.

## 2. One trade-off made under the time limit

I shipped with **local mock data, no backend** (`src/data/mockData.js`),
rather than wiring even a lightweight mock API layer. That kept the time
budget on what's actually graded here — hero craft, motion, responsive
correctness, honesty of copy — instead of plumbing that has zero visual
payoff. The real cost: upvotes/saves/joins reset on refresh, and I could
not get a real headless browser in my build environment to screenshot-verify
390px/1440px pixel-by-pixel — I did a full manual audit of every
breakpoint class instead and believe it's clean, but a live check before
the follow-up call is the one thing I'd still do first with a spare hour.
With a real week: swap mock arrays for a small Express/Supabase API behind
the same component boundaries (props shape was kept API-agnostic on
purpose), add real auth, and get that live-browser responsive pass.

## 3. Where I used AI, and what I personally verified

I used Claude for scaffolding (Vite/React/Tailwind setup), component
implementation, and Tailwind styling, working from my own product brief and
two reference screenshots I provided. I personally verified: every route
against my brief; that zero fabricated stats/testimonials/logos exist
anywhere in the copy (this was the assessment's stated single biggest
grading factor, so I checked it last, deliberately); that no leftover
branding from an earlier prototype (ShareNest) remained anywhere in the
repo (grepped for it); that the Login/Home campus imagery is the same
asset I supplied, not a stock swap; and that the production build
(`npm run build`) completes with zero errors. I can walk through and
justify every component decision (why Marketplace is one sidebar item and
not a right-rail panel, why the hero uses a real photo instead of a
gradient blob, why state lives in mock data) line-by-line in a follow-up
call.
