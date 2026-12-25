# Interface design

Two design kits governed the interface during the build. Neither is vendored in
this repository: the first was consulted for its rules, the second supplied the
doctrine, tokens, and objective gates.

| Source | Role |
|---|---|
| UI/UX Pro Max (nextlevelbuilder) | Searchable design database and numbered rules |
| UX/UI agent kit | Doctrine, DTCG tokens, objective gates |

Precedence: where the two disagree on a specific rule, UI/UX Pro Max wins.

## Resolved disagreements

| Topic | Agent kit | UI/UX Pro Max | Taken |
|---|---|---|---|
| Minimum target size | 24x24 (WCAG 2.5.8 floor) | 44x44 | 44x44 |
| Transition duration | 100 to 300ms scale | 150 to 300ms | 150 to 300ms, `base` 200ms |
| Accent count | One accent, neutrals carry the weight | Primary, secondary, accent roles | One accent for actions. Extra hues are allowed only in data-viz and feedback |
| Focus indicator | 3:1 against adjacent colours | 2px perimeter at 3:1 | 2px ring, token `interactive.focus-ring` |
| Native select | Never | Not addressed | Never, per the stricter rule |

Both kits agree on: no emoji as icons, no raw hex in components, semantic colour
tokens, 4.5:1 body text, visible keyboard focus, reduced-motion support, and
mobile-first layout.

## Palette

`tokens.json` is the source of truth. `theme.css` is generated from it and is
never edited by hand.

The product is a private tool for one person, not a marketing site. The mood is
precise and alive: numbers are the content, so the surface stays quiet and one
vibrant accent carries attention.

Charts take their hues from `data-viz` in `tokens.json`.

UI/UX Pro Max recommends a trust-blue and profit-green palette for a personal
finance tracker. That palette is not vibrant, and vibrancy was an explicit
requirement, so it was not adopted. Its surrounding rules were adopted instead.

Charts never use action colours. Series must also differ by shape or direct
label, because hue alone fails for colour-blind readers.

## Brand

The logo is the lowercase g of Bricolage Grotesque on a lime tile.
`web/public/brand/` holds every file and `web/design/BRAND.md` holds the rules.
The interface does not invent a second palette: the accent in the tokens is the
tile, and the type in the tokens is the face the mark is cut from.

Lime is a surface, never text: ink on lime is 12.25:1, lime on the light page is
1.44:1. The header uses a 24px tile, a 12px gap, and the wordmark at 18px
weight 600. The favicon, app icon and web manifest all come from the same tile.

## Tokens beyond colour

Cards use a border; a shadow marks something that floats. The default control is 44px, the project floor. The token groups are in `tokens.json`.

## Checks

Those checks need the private design kit and no longer run in CI. Render gates
ran in CI during development and were dropped with the kit.
