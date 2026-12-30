# SisaBerapa : Design system

## Direction
A modern, approachable personal ledger for Indonesian users tracking money owed and money to collect. Financial clarity comes before decoration. The interface combines soft sage canvas, off-white surfaces, charcoal typography, pastel lime and mint highlights, and a precise currency hierarchy. The supplied visual references guide the palette and atmosphere; the ledger layout and product identity remain SisaBerapa's own.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1.

## Visual system
- Sage canvas (#eff3ed) and off-white surfaces (#fcfdf9) keep the workspace calm. Charcoal (#242d32) anchors primary actions and debt balances. Lime (#d9edaf) and mint (#bce4ce) highlight active navigation and receivables. Aqua marks upcoming due dates, while coral distinguishes overdue amounts. The dark theme uses charcoal and desaturated greens with bright pastel accents.
- Typography: system humanist sans-serif for readable Indonesian labels, with large tabular numerals for currency. The signature is the oversized, clearly aligned remaining balance, followed by compact ledger rows and honest status labels.
- Layout: a lightweight desktop navigation bar and direct mobile navigation for the three existing destinations. The dashboard foregrounds two actual outstanding balances, then upcoming and overdue items. No filler chart or fake activity feed.
- Spacing: compact data rows with generous gaps between functional groups; adaptive scale for phones, tablets, and desktop. Forms have visible labels and clear primary actions.
- Radius: 12px controls and 22px primary panels; flat list rows use separators rather than repeated raised cards. Use subtle elevation on functional cards, and separate dark promotional-free login introduction from the form.
- Motion: short hover/focus/active feedback only; honor reduced motion. No decorative animations.
- Assets: retain the SisaBerapa wordmark with a small accessible decorative S monogram. No stock illustrations, invented accounts or fake financial data. Navigation remains grounded in actual routes.

## Accessibility and behavior
Visible focus outlines, accessible labels, sufficiently large touch targets, clear loading/error/empty states, no horizontal page overflow, and equivalent light/dark layouts. Preserve Supabase authentication, database operations, filters, export, and calculations. Every control must perform its labelled action.

## Implementation standard
Review against the official Anti-Slop core, UI and mobile-layout rules before delivery. Validate the production build and tests; report any unverified interactive or visual checks honestly.
