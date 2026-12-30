# SisaBerapa : Design system

## Direction
A modern, approachable personal ledger for Indonesian users tracking money owed and money to collect. Financial clarity comes before decoration. The interface combines warm paper-like surfaces, deep forest-green ink and a precise typographic hierarchy inspired by a well-organized ledger, without copying an existing product.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1.

## Visual system
- Warm cream canvas and off-white surfaces create a readable everyday workspace. Dark forest green identifies the product and primary actions. A restrained rust warning color distinguishes overdue amounts; green is reserved for positive financial states. A dark theme provides comfortable viewing at night.
- Typography: system humanist sans-serif for readable Indonesian labels, with large tabular numerals for currency. The signature is the oversized, clearly aligned remaining balance, followed by compact ledger rows and honest status labels.
- Layout: a lightweight desktop navigation bar and direct mobile navigation for the three existing destinations. The dashboard foregrounds two actual outstanding balances, then upcoming and overdue items. No filler chart or fake activity feed.
- Spacing: compact data rows with generous gaps between functional groups; adaptive scale for phones, tablets, and desktop. Forms have visible labels and clear primary actions.
- Radius: 12px controls and 18px primary panels; flat list rows use separators rather than repeated raised cards. Use shadow only when elevation improves legibility.
- Motion: short hover/focus/active feedback only; honor reduced motion. No decorative animations.
- Assets: use the existing application name as text, with no invented logo, avatars, stock illustrations or fake financial data. Navigation remains grounded in actual routes.

## Accessibility and behavior
Visible focus outlines, accessible labels, sufficiently large touch targets, clear loading/error/empty states, no horizontal page overflow, and equivalent light/dark layouts. Preserve Supabase authentication, database operations, filters, export, and calculations. Every control must perform its labelled action.

## Implementation standard
Review against the official Anti-Slop core, UI and mobile-layout rules before delivery. Validate the production build and tests; report any unverified interactive or visual checks honestly.
