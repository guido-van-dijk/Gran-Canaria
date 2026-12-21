# S3 Teamkompas

Een webapp die teams begeleidt bij het werken met Sociocratie 3.0: spanningen en drivers, het consentbesluit in negen stappen, evaluaties, domeinen, rollen, rolreview en voorstel vormen.

Met deze server delen collega's dezelfde gegevens. Wat de een invult, ziet de ander direct.

## Starten met Docker

```bash
docker compose up -d --build
```

Open daarna http://localhost:8080, of http://<naam-of-ip-van-de-server>:8080 voor collega's in hetzelfde netwerk.

## Accounts en rollen

Iedereen logt in met een eigen account (e-mailadres en wachtwoord). Elk account heeft één rol:

| Rol | Wat mag het |
|---|---|
| **Beheerder** | Alles. Ook de organisatie-instellingen, accounts, back-ups, terugzetten en alles wissen. Ziet het tandwiel (Beheer) rechtsboven. |
| **Lid** | Alles lezen en meewerken: spanningen, overleggen, besluiten, rollen en domeinen. Geen Beheer. |
| **Lezer** | Alles lezen, niets wijzigen. De app toont "Je kunt alleen lezen". |

De server controleert de rechten bij elk verzoek; de knoppen in de app volgen dat alleen.

### Eerste keer

1. Open de app. Zolang er nog geen accounts zijn, vraagt de app om het account van de eerste beheerder.
2. Ga als beheerder naar **Beheer, Gebruikers** en voeg collega's toe met een rol.
3. De app toont een **eenmalig wachtwoord**. Geef dat liefst mondeling door. Bij het eerste inloggen kiest de collega zelf een wachtwoord.

Liever vooraf instellen? Zet `ADMIN_EMAIL` en `ADMIN_PASSWORD` (minstens 10 tekens) in `.env`. De server maakt dan bij de start een beheerder, maar alleen als er nog geen accounts zijn. Haal het wachtwoord daarna weer uit `.env`.

### Wachtwoord kwijt

- Een beheerder maakt onder **Beheer, Gebruikers** een nieuw eenmalig wachtwoord. De persoon wordt dan overal uitgelogd.
- Is de enige beheerder het wachtwoord kwijt? Dan op de server:

  ```bash
  docker compose exec teamkompas node server.js --reset-password naam@voorbeeld.nl
  # zonder Docker: node server.js --reset-password naam@voorbeeld.nl
  ```

  Je krijgt een eenmalig wachtwoord te zien. Het account staat daarna weer aan.

### Beveiliging

- Wachtwoorden worden met scrypt opgeslagen, nooit leesbaar. Een sessie blijft 14 dagen geldig en wordt verlengd zolang je de app gebruikt.
- Na 5 mislukte inlogpogingen op een account wacht je een kwartier.
- Inloggen, mislukte pogingen, wijzigingen aan accounts, terugzetten en wissen komen in `audit.log` in de gegevensmap (zonder wachtwoorden).
- Draai je de app via internet, zet hem dan achter een reverse proxy met HTTPS (Caddy, Traefik of nginx) en zet `COOKIE_SECURE=1` en `TRUST_PROXY=1`.

### Instellingen

Zet de instellingen in een bestand `.env` naast `docker-compose.yml`. Begin met een kopie van het voorbeeld: `cp .env.example .env`.

Sleutels en wachtwoorden horen alleen in `.env` op de server. Dat bestand staat in `.gitignore` en `.dockerignore`, dus het komt nooit in git of in het Docker-image. `npm test` controleert ook dat er geen `.env`-bestand en geen sleutel in git staat. Staat er toch ooit een sleutel op GitHub, maak dan direct een nieuwe aan en zet de oude uit.


```env
ADMIN_EMAIL=
ADMIN_PASSWORD=
AZURE_OPENAI_ENDPOINT=https://<resource>.openai.azure.com
AZURE_OPENAI_API_KEY=
AZURE_OPENAI_DEPLOYMENT=
```

| Instelling | Wat het doet |
|---|---|
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Optioneel: maakt bij de start de eerste beheerder, als er nog geen accounts zijn. |
| `COOKIE_SECURE` | `1`: de inlogcookie gaat alleen over HTTPS. Zet dit als de app via HTTPS bereikbaar is. |
| `TRUST_PROXY` | `1`: de server vertrouwt `X-Forwarded-For` en `X-Forwarded-Proto` van je reverse proxy (voor het IP-adres bij inlogpogingen en de HTTPS-cookie). Alleen aanzetten achter een proxy. |
| `LANDING` | `1`: de landingspagina (map `site/`) staat op `/` en de app op `/app/`. Zonder deze instelling staat de app op `/`, zoals voorheen. De app is altijd ook via `/app/` bereikbaar. |
| `CONTACT_WEBHOOK` | Optioneel. Een `https://`-adres (bijvoorbeeld een webhook van Power Automate of n8n) dat elk nieuw contactbericht als JSON ontvangt, zodat je er een e-mail van kunt maken. De server verstuurt zelf geen e-mail. |
| `AUDIT_DAYS` | Hoeveel dagen het logboek (`DATA_DIR/audit.log`, met inlogpogingen en beheeracties) regels bewaart. Standaard `365`. De server ruimt oudere regels op bij de start en daarna elke dag. |
| `APP_PASSWORD` | Vervallen. Vervangen door accounts; de server negeert het en meldt dat bij de start. |
| `AZURE_OPENAI_ENDPOINT` | Adres van je eigen Azure-resource. Vul de drie Azure-instellingen samen in; bij een of twee blijft de coach uit. |
| `AZURE_OPENAI_API_KEY` | Sleutel van die resource. Zet hem alleen in `.env`, nooit in git. |
| `AZURE_OPENAI_DEPLOYMENT` | Naam van de modelimplementatie in Azure. Kies in Azure het type Data Zone Standard voor verwerking binnen de EU-gegevensgrens. |
| `ANTHROPIC_API_KEY` | Alternatief: coach rechtstreeks via Anthropic. Geldt alleen als Azure leeg is. |
| `AI_MODEL` | Het Claude-model bij gebruik van Anthropic (standaard `claude-sonnet-5-5`). |

Zonder AI-instellingen werkt alles behalve de coach. Onder **Beheer, Coach** zie je of de coach aan staat en via welke dienst; sleutels toont de app nooit. Lezers kunnen de coach niet gebruiken.

## Zonder Docker

Je hebt Node.js 18 of nieuwer nodig, maar geen andere pakketten:

```bash
node server.js            # http://localhost:8080
PORT=3000 node server.js
npm test                  # tests voor accounts, rechten en beveiliging
```

De gegevens komen dan in de map `data/`.

## Gegevens en back-up

- **Opslag:** de gegevensmap (in Docker het volume `teamkompas-data`, zonder Docker de map `data/`) bevat:
  - `teamkompas.json`: alle gegevens van de app;
  - `users.json`: de accounts (met versleutelde wachtwoorden);
  - `sessions.json`: wie is ingelogd (alleen een hash van elke sessie);
  - `audit.log`: wie wanneer inlogde en wat er aan accounts veranderde.
- **Back-up in de app:** onder **Beheer, Gegevens** download je een back-up en zet je er een terug (alleen beheerders). Deze back-up bevat de app-gegevens, **niet** de accounts.
- **Volledige back-up van de server, met accounts:** kopieer de hele gegevensmap, bijvoorbeeld:

  ```bash
  docker compose cp teamkompas:/data ./teamkompas-backup
  ```
- **Alles wissen** kan onder **Beheer, Gegevens**, na het typen van de naam van de organisatie. De server bewaart vooraf een kopie (`teamkompas-voor-wissen-….json`) in de gegevensmap. De accounts blijven bestaan.

## Uitleg, demo en video

- **Uitleg:** de tab Uitleg legt Sociocratie 3.0 en de app uit. Boven elk onderdeel staat een korte uitleg.
- **Demo:** open http://localhost:8080/?demo voor een verzonnen organisatie, zonder inloggen. Er wordt niets bewaard of naar de server gestuurd. De AI-coach werkt daar alleen als je in hetzelfde venster al bent ingelogd als lid of beheerder.
- **Video:** `public/video/instructie.mp4`, ook te openen vanuit de tab Uitleg.
- **Soort organisatie:** de beheerder kiest onder **Beheer, Organisatie** tussen algemeen, onderwijs, zorg en overheid. De voorbeelden, kringsoorten, rollen en de AI-coach passen zich aan. Andere woorden toevoegen kan in `public/taal.js`.

## Goed om te weten

- **Gelijktijdig bewerken:** de app bewaart per item. Bewerken twee mensen tegelijk hetzelfde item, dan geldt de laatste wijziging.
- **Menu:** vijf tabs (Overzicht, Backlog, Vergadering, Besluiten, Organisatie). Rechts staan Uitleg, Vergaderweergave, Beheer (alleen beheerders) en je account.
- **Lezen is voor iedereen met een account gelijk:** rollen bepalen wie mag wijzigen, niet wie wat mag zien. Elke ingelogde persoon ziet alle kringen.
- **Bereikbaar via internet:** zet de app dan achter een reverse proxy met HTTPS, zoals Caddy, Traefik of nginx, met `COOKIE_SECURE=1` en `TRUST_PROXY=1`. Zonder HTTPS gaan wachtwoorden onversleuteld over het netwerk.
- **Op claude.ai:** als artifact werkt de app zonder accounts; daar regelt het platform wie toegang heeft. Beheer toont dan de onderdelen die daar zin hebben.
- **Privacy:** de app kan namen en situaties van collega's bevatten. Zet hem op een server van je eigen organisatie en maak afspraken over bewaren, volgens de AVG.
- **Zonder server:** open je `public/index.html` zonder de server, dan werkt de app alleen in die ene browser. Downloads en back-ups werken dan wel.

## Bronnen en licentie

De app is gebaseerd op *Sociocracy 3.0 – A Practical Guide* van Bernhard Bockelbrink, James Priest en Liliana David (sociocracy30.org), gepubliceerd onder CC BY-SA 4.0. De Nederlandse teksten in de app zijn eigen bewerkingen en vallen onder dezelfde licentie. In de app staat dit ook onder **Bronnen en licentie**.

## Landingspagina

De map `site/` bevat een landingspagina voor de app, bedoeld voor een eigen domein zoals `teamkompas.l-e-x.nl`. Zet `LANDING=1` in `.env`; dan staat de pagina op `/`, de app op `/app/` en de demo op `/app/?demo`. De pagina gebruikt de video's uit `public/video/` en laadt niets van andere sites.

Lokaal bekijken: `LANDING=1 node server.js` en open http://localhost:8080.

Op telefoons en tablets klapt het menu uit via de menuknop rechtsboven.

### Contactformulier

Onderaan de landingspagina staat een contactformulier (onderwerp, naam, e-mail, organisatie en vraag). De server bewaart elk bericht in `DATA_DIR/berichten.json`. Beheerders lezen de berichten in de app onder Beheer, Berichten, waar ze een bericht als gelezen markeren, per e-mail beantwoorden of verwijderen. Leden en lezers zien de berichten niet.

Tegen misbruik: een verborgen lokveld voor spambots, maximaal 5 berichten per afzender per uur en 40 per uur in totaal. Wil je een melding per e-mail, zet dan `CONTACT_WEBHOOK` in `.env`.

