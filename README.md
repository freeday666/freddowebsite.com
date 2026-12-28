# FREDDONL ULTIMATE PANEL

Nederlandstalig webpanel met Node.js/Express backend, SQLite-opslag, Discord OAuth, Discord-botbeheer en een creditsysteem.

## Starten
1. Installeer Node.js 20 of hoger.
2. Kopieer `.env.example` naar `.env`.
3. Vul minimaal `SESSION_SECRET` en `BOT_TOKEN_ENCRYPTION_KEY` in (beide minimaal 32 tekens).
4. Configureer SMTP voor e-mailregistratie en Discord OAuth voor Discord-login.
5. Voer `npm install` en daarna `npm start` uit.
6. Open http://localhost:3000.

## Panelonderdelen
- Accountregistratie, e-mailverificatie en login.
- Discord OAuth2-koppeling.
- Bot toevoegen, starten, stoppen en verwijderen.
- Versleutelde bot-tokenopslag (AES-256-GCM).
- Credits wallet, transactielog en claimcodes.
- Shop: 7 hostingdagen (120 credits), 30 hostingdagen (450 credits), extra bot-slot (300 credits).
- `!daily` geeft 10 credits per 24 uur wanneer een Discord-account is gekoppeld.

## Lokale FiveM-hostagent
De aparte lokale hostagent blijft beschikbaar via `npm run host`. Gebruik `npm run host:install:windows` voor de Windows-installatie. Laat de agent uitsluitend op localhost luisteren; stel poort 3011 niet bloot aan internet.

## Configuratie en veiligheid
- Echte geheimen horen uitsluitend in `.env`; commit dit bestand nooit.
- Zet `BOT_TOKEN_ENCRYPTION_KEY` niet opnieuw nadat bot-tokens zijn opgeslagen, anders kunnen bestaande tokens niet meer worden ontsleuteld.
- Deze eerste bot-hostingversie draait bots in hetzelfde Node-proces en is niet geschikt als onbeperkte publieke multi-tenant hosting zonder containerisolatie, quota en netwerkbeperkingen.
- GitHub Pages/EdgeOne kunnen de statische HTML hosten, maar niet deze Node.js backend of Discord-bots draaien.
