# SpamuraAI Temporary Mail

Een zelfstandige Node.js-startversie met:
- website voor tijdelijke e-mailadressen;
- JSON-bestandsopslag (geen SQL-database nodig);
- realtime inbox-updates via Server-Sent Events;
- afgeschermde inboxen met toegangstokens;
- inbound webhook endpoint voor echte e-mailberichten;
- vaste startinbox `cbq93@spamuraai.com` die je eenmalig kunt claimen.

## 1. Benodigdheden

Installeer Node.js 20 of hoger: https://nodejs.org/

## 2. Installeren op Windows

1. Pak de projectmap uit.
2. Open de map `spamuraai` in Verkenner.
3. Kopieer `.env.example` naar `.env`.
4. Vul in `.env` twee lange, unieke geheimen in:
   - `WEBHOOK_SECRET`
   - `INITIAL_INBOX_KEY`
5. Open een terminal in de projectmap en voer uit:

```powershell
npm install
npm start
```

6. Open http://localhost:3000

## 3. De startinbox openen

Vul op de website de waarde van `INITIAL_INBOX_KEY` uit `.env` in. Hiermee claim je eenmalig `cbq93@spamuraai.com`. Het toegangstoken wordt in de huidige browsersessie bewaard. Wis de browsersessie niet voordat je het token veilig hebt opgeslagen; de startinbox kan niet opnieuw worden geclaimd.

Voor nieuwe adressen klik je op **Nieuw adres**. Deze adressen zijn standaard 24 uur geldig.

## 4. Echte e-mails ontvangen

De app kan e-mails aannemen via:

`POST https://JOUW-PUBLIEKE-DOMEIN/webhooks/inbound-email`

Vereiste header:

`x-spamuraai-webhook-secret: DEZELFDE_WAARDE_ALS_WEBHOOK_SECRET`

Verwachte JSON-velden:

```json
{
  "to": "cbq93@spamuraai.com",
  "from": "afzender@example.com",
  "subject": "Testbericht",
  "text": "Dit is een echte testmail."
}
```

De webhook is een generieke adapter. Bij een provider met een andere payload moet je de veldnamen in `parseInbound()` in `server.js` aanpassen aan de documentatie van die provider.

**Belangrijk:** alleen de app starten is niet genoeg om echte e-mails te ontvangen. Je moet:
1. een inbound e-mailprovider kiezen die inkomende mail en webhooks ondersteunt;
2. bij die provider `spamuraai.com` toevoegen en verifiëren;
3. de door die provider opgegeven MX-records invoeren bij de DNS-beheerder van je domein;
4. de webhook op het publieke HTTPS-adres instellen;
5. dezelfde geheime webhookwaarde configureren;
6. een echte testmail sturen en controleren of deze in de inbox verschijnt.

Zolang je geen toegang hebt tot de DNS-instellingen van `spamuraai.com`, kun je deze DNS-stap nog niet uitvoeren. Vraag de domeineigenaar of beheerder om toegang of om de records voor je toe te voegen.

## 5. Veiligheid en productie

- Gebruik HTTPS voor publiek gebruik.
- Gebruik sterke, unieke secrets.
- Beperk toegang tot de `.env`- en `data`-map.
- Maak back-ups van `data/store.json`.
- Configureer rate limiting, monitoring, retentie en malware-scanning voordat je dit publiek aanbiedt.
- De huidige versie slaat berichttekst op in JSON. Het is een functionele starter, geen volledig geharde publieke e-maildienst.
- HTML-e-mail wordt in deze starter niet als actieve HTML weergegeven; de backend bewaart een tekstweergave.
- Bij een restart blijven inboxen en berichten in `data/store.json` bewaard.

## 6. API-overzicht

- `GET /api/health` — backendstatus
- `POST /api/inboxes` — nieuw tijdelijk adres
- `POST /api/inboxes/claim-initial` — claim de startinbox
- `GET /api/inbox` — berichtenlijst (Bearer-token)
- `GET /api/messages/:id` — bericht openen (Bearer-token)
- `DELETE /api/messages/:id` — bericht verwijderen (Bearer-token)
- `GET /api/events?token=...` — realtime events
- `POST /webhooks/inbound-email` — inbound e-mail webhook

## Base44

Deze bestanden zijn een zelfstandige Node.js-app en worden niet automatisch naar Base44 geüpload. Base44 heeft een eigen projectstructuur en backendmogelijkheden; je kunt de README en bronbestanden gebruiken als implementatiebasis, maar de Node-server draait niet automatisch binnen Base44.
