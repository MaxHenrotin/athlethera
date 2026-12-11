# floe-landing

One-page marketing site for **Floe** (AIPM Group 12, EPFL CS-500). Plain static site: `index.html`, `styles.css`,
`main.js`, no framework and no build step. Separate from the app repo on purpose.

## Run locally

```bash
python3 -m http.server 5180
```

Then open http://localhost:5180. (The local server does not serve `404.html` for missing pages; Vercel does.)

## Deploy on Vercel

```bash
npx vercel          # first time: links the folder to a Vercel project, gives a preview URL
npx vercel --prod   # production
```

Or push this folder to its own GitHub repo and import it in Vercel (framework preset: "Other", no build command,
output directory: the root). `vercel.json` turns on clean URLs and caches `/assets`.

**Analytics**: the page loads Vercel Web Analytics (`/_vercel/insights/script.js`). Turn it on in the Vercel project
(Analytics tab), otherwise the script 404s harmlessly. Page views work on every plan; the custom events
(`pilot_signup`, `survey_click`, `survey_click_after_signup`, `prototype_click`, `prototype_click_hero`, `prototype_click_how`, `github_click`, `drive_click`) need a plan with custom events.

## The sign-up form (the fake-door test)

The form in section 10 is native HTML. `role` (`patient` / `physio`) and `source=landing` are sent as hidden fields.
The hero buttons and "Join the physio pilot" link to `#join-patient` / `#join-physio`, which preselect the role.

Set the backend in `index.html`, attribute `data-endpoint` on `<form id="join-form">`:

- **Formspree** (simplest): create a form, paste `https://formspree.io/f/<id>` as `data-endpoint`. Responses arrive by
  email and in a dashboard, exportable to CSV.
- Any endpoint that accepts a `multipart/form-data` POST and answers 2xx works (a Google Apps Script web app writing
  to a Google Sheet, for example).

While `data-endpoint` is empty the form runs in **demo mode**: it shows the success state with a note that nothing was
sent. Don't share the page for the test before setting it.

Fields sent: `role`, `source`, `name`, `email`, then for patients `recovering_from`, `frequency`, for physios
`practice`, `exercises_given`, `fair_price`.

## The motivation survey

The group's Google Form ("What motivates you?") is linked, not embedded: a card at the end of "What we've learned" and
a second invitation in the success state after sign-up. Both open in a new tab.

## Assets

`assets/` holds copies of the Floe design system exports (from the app repo's `src/assets`): wordmarks, ball mark, app
icon, the six seal files and a few icons. Don't recolour or redraw them. The header wordmark and the success seal are
inlined into `index.html` (so the ball can hop and bounce): after replacing one of those two files, run

```bash
node scripts/inline-svgs.mjs
```

### Regenerate the images

`og.png` (1200 x 630) and `apple-touch-icon.png` (180 x 180) are rendered from `scripts/og.html` with headless Chrome:

```bash
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --screenshot="$PWD/og.png" "file://$PWD/scripts/og.html"
"$CHROME" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=180,180 --screenshot="$PWD/apple-touch-icon.png" "file://$PWD/scripts/og.html#icon"
```

## Sources used on the page

Taken from the group's opening slides (`AI PM Group 12/Opening slides`, backup slide) and the assignments:

- 65%: Yalew ES, Melese AZ, Guadie YG, Gashaw M (2022). Adherence to home-based exercise program and its predictors
  among patients treated in physiotherapy outpatient department. *Patient Preference and Adherence*, 16, 561–572.
  https://doi.org/10.2147/PPA.S346680
- Re-injury: Hupperets MDW, Verhagen EALM, van Mechelen W (2009). Effect of unsupervised home based proprioceptive
  training on recurrences of ankle sprain: randomised controlled trial. *BMJ*, 339, b2684.
- Costs: Wieser S et al. (2018). How much does the treatment of each major disease cost? A decomposition of Swiss
  National Health Accounts. *European Journal of Health Economics*, 19(8), 1149–1161.
- Barriers: Essery R et al. (2017), *Disability and Rehabilitation*, 39(6), 519–534; Bachmann C, Oesch P, Bachmann S
  (2018), *Physikalische Medizin, Rehabilitationsmedizin, Kurortmedizin*, 28(1), 20–31.
- Léon's quotes: Assignment 6 interviews and slides.
- Survey, panel test and next test: the final poster (V3) and the Assignment 7 presentation in the group Drive.
- Noémie's quote ("later, later, later"): Assignment 7 interviews.

## Still to do (search `TODO` and `TO CONFIRM` in `index.html`)

1. Sign-up form: `data-endpoint` (see above).
2. Noémie and Léon: confirm they are fine with their first names on a public page (both were used in the class
   opening already).
3. Prototype URL (currently https://athlethera.vercel.app, in the header, the mobile menu and the footer).
4. Canonical and Open Graph URLs point to `https://floe-landing-pi.vercel.app/`: update them if the site gets its own domain.
5. Team photos (optional; initials for now).
