# S3 Teamkompas

Een webapp die teams begeleidt bij het werken met Sociocratie 3.0: spanningen en drivers, het consentbesluit in negen stappen, evaluaties, domeinen, rollen, rolreview en voorstel vormen.

Met deze server delen collega's dezelfde gegevens. Wat de een invult, ziet de ander direct.

## Starten met Docker

```bash
docker compose up -d --build
```

Open daarna http://localhost:8080, of http://<naam-of-ip-van-de-server>:8080 voor collega's in hetzelfde netwerk.

### Instellingen

Zet de instellingen in een bestand `.env` naast `docker-compose.yml`:

```env
APP_PASSWORD=een-goed-wachtwoord
AZURE_OPENAI_ENDPOINT=https://<resource>.openai.azure.com
AZURE_OPENAI_API_KEY=
AZURE_OPENAI_DEPLOYMENT=
```

| Instelling | Wat het doet |
|---|---|
| `APP_PASSWORD` | Schermt de app af met één gedeeld wachtwoord. De browser vraagt erom, en de gebruikersnaam mag je vrij kiezen. Zet dit altijd als de server buiten een vertrouwd netwerk bereikbaar is. |
| `AZURE_OPENAI_ENDPOINT` | Adres van je eigen Azure-resource. Vul de drie Azure-instellingen samen in; bij een of twee blijft de coach uit. |
| `AZURE_OPENAI_API_KEY` | Sleutel van die resource. Zet hem alleen in `.env`, nooit in git. |
| `AZURE_OPENAI_DEPLOYMENT` | Naam van de modelimplementatie in Azure. Kies in Azure het type Data Zone Standard voor verwerking binnen de EU-gegevensgrens. |
| `ANTHROPIC_API_KEY` | Alternatief: coach rechtstreeks via Anthropic. Geldt alleen als Azure leeg is. |
| `AI_MODEL` | Het Claude-model bij gebruik van Anthropic (standaard `claude-sonnet-5-5`). |

Zonder AI-instellingen werkt alles behalve de coach.

## Zonder Docker

Je hebt Node.js 18 of nieuwer nodig, maar geen andere pakketten:

```bash
node server.js            # http://localhost:8080
PORT=3000 APP_PASSWORD=geheim node server.js
```

De gegevens komen dan in de map `data/`.

## Gegevens en back-up

- **Opslag:** alles staat in één bestand, `teamkompas.json`. In Docker staat het in het volume `teamkompas-data`, zonder Docker in de map `data/`.
- **Back-up van de hele server:** download http://localhost:8080/api/backup, of kopieer het bestand.
- **Back-up in de app:** onder **Verslag** download je een back-up en zet je er een terug.
- **Docker-volume kopiëren:**

  ```bash
  docker compose cp teamkompas:/data/teamkompas.json ./backup.json
  ```

## Uitleg, demo en video

- **Uitleg:** de tab Uitleg legt Sociocratie 3.0 en de app uit. Boven elk onderdeel staat een korte uitleg.
- **Demo:** open http://localhost:8080/?demo voor een verzonnen organisatie. Er wordt niets bewaard. De AI-coach werkt daar wel echt, als die is ingesteld.
- **Video:** `public/video/instructie.mp4`, ook te openen vanuit de tab Uitleg.
- **Soort organisatie:** kies onder Organisatie tussen algemeen, onderwijs, zorg en overheid. De voorbeelden, kringsoorten, rollen en de AI-coach passen zich aan. Andere woorden toevoegen kan in `public/taal.js`.

## Goed om te weten

- **Gelijktijdig bewerken:** de app bewaart per item. Bewerken twee mensen tegelijk hetzelfde item, dan geldt de laatste wijziging.
- **Wachtwoord, geen accounts:** iedereen met het wachtwoord kan alles zien en wijzigen. Er zijn geen accounts per persoon.
- **Bereikbaar via internet:** zet de app dan achter een reverse proxy met HTTPS, zoals Caddy, Traefik of nginx. Zonder HTTPS gaat het wachtwoord onversleuteld over het netwerk.
- **Privacy:** de app kan namen en situaties van collega's bevatten. Zet hem op een server van je eigen organisatie en maak afspraken over bewaren, volgens de AVG.
- **Zonder server:** open je `public/index.html` zonder de server, dan werkt de app alleen in die ene browser. Downloads en back-ups werken dan wel.

## Bronnen en licentie

De app is gebaseerd op *Sociocracy 3.0 – A Practical Guide* van Bernhard Bockelbrink, James Priest en Liliana David (sociocracy30.org), gepubliceerd onder CC BY-SA 4.0. De Nederlandse teksten in de app zijn eigen bewerkingen en vallen onder dezelfde licentie. In de app staat dit ook onder **Bronnen en licentie**.
