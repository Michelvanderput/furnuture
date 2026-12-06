# furnuture

Inkoop- en verbouwingsplanner voor je nieuwe huis. Geef je woning een naam, plak de Funda-link en furnuture maakt de kamers aan; per kamer verzamel je wat je gaat kopen en wat er verbouwd moet worden, met prijzen, budget, offertes en planning.

Live: https://furnuture-nine.vercel.app

## Wat het doet

- **Woning uit Funda**: foto's, vraagprijs, m², slaapkamers, energielabel, bouwjaar en omschrijving. Een eerste indeling (woonkamer, keuken, het aantal slaapkamers, badkamer, tuin…) volgt uit de Funda-gegevens. Lukt ophalen niet: bookmarklet, paginabron plakken, of zonder Funda beginnen.
- **Standaardlijst per kamer**: per soort ruimte (woonkamer met eethoek, keuken, hoofdslaapkamer, slaapkamer, kinder-, baby- en logeerkamer, werkkamer, badkamer, toilet, hal, zolder, berging, wasruimte, tuin, balkon) wat je meestal nodig hebt, met must-haves, maat- en kooptips en richtprijzen in drie niveaus (budget, midden, luxe). Met één tik op je lijst, per kamer of de must-haves van het hele huis; ook een eerste schatting van het budget.
- **Zoeken bij winkels**: bij elk product zoeklinks naar winkels die dat verkopen (IKEA, Kwantum, Leen Bakker, JYSK, fonQ, Loods 5, Beter Bed, Coolblue, bol, Action, Marktplaats).
- **Lijst per kamer**: plak een link uit (bijna) elke webshop; titel, foto, prijs, maten en soort komen vanzelf. Meerdere links tegelijk, of plak een link ergens op de pagina. Ook "nog te vinden"-items met een richtprijs.
- **Bonnetjes en facturen**: bij een bestelde of binnengekomen aankoop (en bij een klus die bezig of klaar is) bewaar je een foto of PDF; een paperclip in de lijst laat zien dat er een bon is. Ze staan bij het product zelf, dus ze reizen mee met de woning (max. 6 per product, ± 650 kB per bestand).
- **Meerdere producten tegelijk**: op de kamerpagina en bij Winkelen zet je met "Selecteren" meerdere producten tegelijk op een andere status (bijv. besteld), betaal je ze uit een depot, verplaats je ze naar een andere kamer of verwijder je ze; alles is met één tik ongedaan te maken.
- **Status** per item: 💡 idee → 💚 gekozen → 📦 besteld → ✅ in huis. Aantal, must-have, notitie, maten.
- **Opties vergelijken**: zet alternatieven naast elkaar (prijsverschil, maten) en kies er één; alleen de gekozen versie telt mee.
- **Financieel overzicht** (homepage): wat is uitgegeven (besteld, bezig of klaar), wat is gekozen maar nog niet besteld, wat nog een idee is (telt niet mee) en het totaal dat je verwacht, in een balk en een tabel (inrichting, verbouwing, totaal per stap), afgezet tegen je budget; daaronder per bouwdepot en verduurzamingsdepot wat er is uitgegeven, gepland en over, en hoeveel eigen geld erin zit.
- **Overzicht**: een liniaal van sleuteldag tot verhuisdag (vandaag, klussen en leveringen op dezelfde schaal), wat nu te doen valt, en één blok met geld: alleen wat gekozen, besteld of in huis is telt mee voor het budget; ideeën staan apart.
- **Depots en eigen geld**: vul op het overzicht het bedrag van je bouwdepot en verduurzamingsdepot in. Bij elk product en elke klus kies je waar het van af gaat (eigen geld, bouwdepot of verduurzamingsdepot); je ziet direct wat er over is. Het overzicht toont per depot wat is uitgegeven, wat er nog gepland staat en wat er over is, en hoeveel eigen geld er in de woning zit. Producten tellen mee zodra ze gekozen zijn, klussen zodra ze op de lijst staan. Met online opslag eenmalig `supabase/migrations/20261201090000_funds.sql` uitvoeren (staat ook als `supabase/depots-toevoegen.txt`); zonder die stap werken de depots wel, maar alleen op dit apparaat.
- **Budget**: totaalbudget, slim verdeeld over de kamers, per kamer een voortgangsbalk (besteld / gekozen / geschat).
- **Winkelen**: per winkel (alles bij IKEA in één keer bestellen), per status, en cijfers per kamer en per soort. Prijzen checken (prijsdalingen worden getoond), delen als tekst (WhatsApp), Excel (CSV), printen.
- **Verbouwing**: klussen per kamer en voor het hele huis, voorstellen op basis van m², bouwjaar en energielabel, offertes (ook uit een foto), een automatische planning vanaf de sleuteldatum en een waarschuwing als iets na de verhuisdag klaar is.
- **Planning**: alles met een datum op één plek: sleutel en verhuisdag, klussen, leveringen en de laatste dag om te bestellen. Als agenda per week, als maandkalender of per kamer op een tijdlijn (met wanneer elke kamer klaar is), met filters, aandachtspunten (te laat, te vroeg, nu bestellen) en een lijst van wat nog geen datum heeft, direct in te vullen. Met online opslag als agenda-abonnement voor iPhone, Google of Outlook (`/api/houses/<id>/agenda.ics`, werkt zichzelf bij); anders als agendabestand.
- **Woningen op naam**: je opent je woning met een naam (bijv. het adres). Met een database (Supabase, zie hieronder) staat alles online en open je dezelfde woning op elk apparaat; zonder database blijft alles op het apparaat. Het apparaat houdt altijd een kopie bij (IndexedDB), dus de app opent direct en werkt offline; wijzigingen gaan binnen twee seconden naar de database, alleen de rijen die veranderden. Deellink: `/?woning=<naam>`.
- Back-up en terugzetten. Werkt als app op het beginscherm; op Android kun je een link naar de app delen.

## Database (Supabase, optioneel)

Tabellen: `houses` (één rij per woning, met Funda-gegevens, budget, stijl en verbouwingsdata), `photos`, `rooms`, `items`, `tasks` en `quotes`, allemaal per woning (`house_id`, wordt meeverwijderd). Zie `supabase/migrations/`.

- De browser praat nooit direct met de database: alles gaat via `/api/houses` op de server, met de service role key. Row level security staat aan zonder policies, dus de publieke (anon) sleutel kan niets lezen.
- Toegang is op naam: wie de naam van een woning kent, kan hem openen. Kies dus iets unieks (adres met huisnummer en plaats).
- Gelijktijdig werken: bij terugkomen in de app en elke minuut kijkt de app of een ander apparaat iets opsloeg; wijzigingen worden per rij samengevoegd.

**Instellen:**
1. Tabellen aanmaken: via de Supabase-GitHub-koppeling worden de migraties in `supabase/migrations` uitgevoerd zodra ze op de productiebranch staan. Of plak het SQL-bestand in Supabase → SQL Editor → Run.
2. Vercel → project → Settings → Environment Variables: `SUPABASE_URL` en `SUPABASE_SERVICE_ROLE_KEY` (de Supabase-integratie van Vercel zet deze zelf; `NEXT_PUBLIC_SUPABASE_URL` en `SUPABASE_SECRET_KEY` werken ook). Daarna Redeploy.
3. Open de app: bestaande gegevens op een apparaat worden bij de eerste naam aangeboden om over te nemen.

## Meldingen (iPhone, iPad, Android, computer)

Met online opslag kan de app meldingen sturen:

- **Vraag om mee te kijken**: bij een product of klus; je partner krijgt "Sanne vraagt of je naar Hoekbank MOLLY wilt kijken" met je bericht, en de melding opent dat product.
- **Updates van je partner**: iets besteld, gekozen of binnen, een klus begonnen of klaar, een offerte gekozen, de planning verschoven, een nieuwe sleutel- of verhuisdatum. Eén melding per opslag, nooit over je eigen wijzigingen.
- **Planning van de dag**, op de tijd die je per apparaat kiest (standaard 8:00, in je eigen tijdzone): wat je moet bestellen (een week, twee dagen en op de laatste dag), wat morgen bezorgd wordt, welke klus morgen begint, en de sleutel en verhuizing die eraan komen. Alleen op dagen dat er iets is, nooit twee keer.
- Het belletje in de app toont de laatste meldingen, ook op apparaten zonder meldingen. Komt er een melding binnen terwijl de app open is, dan zie je hem in de app (iOS toont dan geen banner); het app-icoon krijgt een badge tot je de app opent.
- Bij elke start herstelt de app een verloren abonnement (iOS raakt dat soms kwijt na een update) en stuurt naam, tijd en tijdzone opnieuw mee.

Op een iPhone/iPad werken meldingen alleen voor de app op het beginscherm (iOS 16.4+): Safari → Deel → Zet op beginscherm, open de app daar, ⚙︎ → Meldingen aanzetten → Testmelding (die komt na 5 seconden: ga naar je beginscherm).

**Instellen:**
1. Tabellen: `supabase/migrations/…_notifications.sql` en `…_push_schedule.sql`.
2. Vercel → Environment Variables: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (maak ze met `npx web-push generate-vapid-keys`), `VAPID_SUBJECT` (`mailto:jij@voorbeeld.nl`) en `CRON_SECRET` (lange willekeurige tekst). Redeploy.
3. Klok: `vercel.json` laat Vercel de cron één keer per dag draaien (gratis plan, rond 09:00 in de zomer, 08:00 in de winter); een gemiste herinnering wordt die dag tot 22:00 nog verstuurd. Voor meldingen precies op je eigen tijd: maak een gratis job op [cron-job.org](https://cron-job.org) die elke 5 minuten `https://<jouw-app>.vercel.app/api/cron/daily?key=<CRON_SECRET>` aanroept.
4. Controleren: `/api/cron/daily?key=<CRON_SECRET>&status=1` (laatste run, per apparaat de lokale tijd en wanneer het laatst verstuurd is) en `&test=1` (testmelding naar alle apparaten, met het antwoord van Apple/Google).

Veiligheid: de server stuurt alleen naar de echte pushdiensten (Apple, Google, Mozilla, Microsoft), maximaal 20 apparaten per woning, maximaal 30 "kijk even"-vragen per uur.

## Premium (Stripe) en echte authenticatie

Meldingen en de agenda-koppeling (ICS) zijn Premium-functies: een eenmalige betaling per woning, server-side afgedwongen (`premium` op de woning, niet alleen een UI-vlaggetje — zie `lib/db/supabase.ts`). Vóór de betaling wordt het e-mailadres echt geverifieerd met een 6-cijferige code via Supabase Auth (`lib/auth.server.ts`), niet alleen aangenomen: dat e-mailadres staat na betaling vast op de woning, voor facturatie en support.

**Wat al werkt (code, deze PR):**
- `/premium`: prijzenpagina, e-mailcode-verificatie, start van de Stripe Checkout.
- `/api/auth/request` + `/api/houses/<id>/checkout`: vraagt/verifieert de code, start de betaling.
- `/api/stripe/webhook`: zet de woning op Premium na een gelukte betaling.
- `/api/houses/<id>/push`, `/notify` en `/agenda.ics`: weigeren (402) zonder Premium.
- `/privacy`, `/terms`: concepttekst (duidelijk gemarkeerd, nog niet juridisch gecontroleerd).
- `/status`: eenvoudige statuspagina (database, meldingen, betalen, laatste cron-run).

**Wat jij zelf moet doen (kan niet vanuit deze sessie):**
1. Migratie `supabase/migrations/20261012090000_premium.sql` uitvoeren (gaat vanzelf via de GitHub-koppeling, of plak 'm in Supabase → SQL Editor).
2. Een Stripe-account aanmaken (KYC) en in Vercel zetten: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (van een webhook-endpoint naar `https://<jouw-app>/api/stripe/webhook` voor het event `checkout.session.completed`), optioneel `PREMIUM_PRICE_EUR` (default 49) of `PREMIUM_PRICE_ID` (een vooraf aangemaakte Stripe Price), en `NEXT_PUBLIC_SITE_URL` (je live URL, voor de redirect na betalen).
3. In Supabase → Authentication: e-mail-OTP aan laten staan (standaard aan); voor meer dan een paar testmails per uur een eigen SMTP-provider instellen (Supabase's ingebouwde mailer is beperkt qua volume).
4. Een jurist (of sjabloon van bijv. ICTRecht/KvK) laten kijken naar `/privacy` en `/terms` voordat je ze als definitief publiceert, zeker vanwege de Funda-kwestie (zie hieronder) en persoonsgegevens.
5. Supabase → Database → Backups: point-in-time recovery aanzetten (vanaf hun Pro-tier) en één keer een restore testen.
6. Optioneel, voor foutmonitoring: een Sentry-project aanmaken, dan `SENTRY_DSN` (server) en `NEXT_PUBLIC_SENTRY_DSN` (browser) in Vercel zetten — zonder deze blijft Sentry stil uitgeschakeld, de app werkt gewoon door. Voor source maps (leesbare stacktraces) ook `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`.
7. Optioneel, voor analytics: een Plausible-site aanmaken en `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` zetten (bijv. `furnuture.nl`) — cookievrij, dus geen cookiebanner nodig.
8. Een zakelijk e-mailadres/domein voor support en facturatie (nu nog als placeholder in `/privacy`).

Zie ook het audit-/launchplan-document voor de volledige context en volgorde-advies.

## Ontwikkelen

```
npm install
npm run dev
npm test
```

Next.js (App Router). API-routes: `/api/funda` (Funda-app-API en website), `/api/product` (webshoppagina's: JSON-LD, meta, maten), `/api/image` (afbeeldingsproxy), `/api/houses` (woningen in de database).

Lokaal met een database: zet `SUPABASE_URL` en `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (bijv. van `supabase start`).

Let op: de voorwaarden van Funda staan geautomatiseerd ophalen niet toe. Voor persoonlijk gebruik is de bookmarklet de netste route.
