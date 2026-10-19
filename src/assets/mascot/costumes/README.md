# Seal costumes

Transparent overlays on the seal's own viewBox (`30 -5 220 220`): draw the seal, then the costume on top, at the same
size. Each `<name>-thumb.svg` is the shop thumbnail (96 px, the neutral seal wearing it, on an `ice` tile).

| Costume | Sits on |
|---|---|
| `scarf` | neck |
| `bow-tie` | neck |
| `medal` | chest |
| `goggles` | eyes |
| `swim-cap` | top of the head (the ball still sits on it) |
| `sweatband` | forehead |

The head is in the same place in every state except `seal-rest`, where it is 12px lower: for `goggles`, `swim-cap`,
`sweatband`, `scarf` and `bow-tie` on the resting seal, wrap the costume in `transform="translate(0 12)"`. `medal`
needs no shift.
