# FREDDONL ULTIMATE

Nederlandstalig Discord-community dashboard met Node.js backend en Discord-bot.

## Inbegrepen
- Responsieve webinterface en accountdashboard.
- Registratie met wachtwoordhashing en verplichte e-mailverificatie via SMTP.
- Discord OAuth2-login (identify + email).
- Sessies in SQLite, rate limiting en beveiligingsheaders.
- Product-/voorraadbeheer met SQLite-opslag.
- Activiteitenlog en beveiligde bestandsupload (maximaal 10 MB).
- Discord.js-bot met /ping, /clear en /verifieer plus welkomstbericht.
- Alternatieve Python-bot met /ping en /verifieer.

## Lokaal starten
1. Installeer Node.js 20 of hoger.
2. Voer `npm install` uit.
3. Kopieer `.env.example` naar `.env` en vul de waarden in.
4. Stel een unieke `SESSION_SECRET` van minimaal 32 tekens in.
5. Configureer SMTP voordat je registratie gebruikt.
6. Start het dashboard met `npm start` en open http://localhost:3000.
7. Start in een tweede terminal de bot met `npm run bot`.

## Discord instellen
Maak een applicatie en bot in de Discord Developer Portal. Zet de bot in je server met de benodigde intents en permissies. Vul `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, `DISCORD_VERIFIED_ROLE_ID` en optioneel `DISCORD_WELCOME_CHANNEL_ID` in. Voor OAuth2 voeg je exact de waarde van `DISCORD_REDIRECT_URI` toe aan de Redirects van je Discord-app.

## Deploy
De website kan als statische bestanden gepubliceerd worden, maar de volledige functionaliteit vereist de Node.js-server. Host `server.js` en `bot.js` op een Node-host die continu processen ondersteunt. Configureer daar alle variabelen uit `.env.example`. De Discord-bot draait niet op GitHub Pages of een statische Netlify-site.

## Veiligheid
- Zet nooit echte tokens, wachtwoorden of SMTP-gegevens in GitHub.
- `.env` staat in `.gitignore`; gebruik uitsluitend server-side environment variables.
- Wijzig de standaard secrets en beperk Discord-botpermissies tot wat nodig is.
- De eerste geverifieerde registratie krijgt de adminrol. Registreer daarom op een privé/vertrouwde installatie voordat je de site openbaar maakt.
- Uploadbestanden worden buiten de publieke webroot bewaard.
- Maak back-ups van de SQLite-database en uploads.

## Bekende grenzen van deze eerste release
Discord OAuth maakt een FREDDONL-account aan of logt in op basis van het Discord-e-mailadres; automatische Discord-roltoekenning gebeurt via het botcommando /verifieer. De uploadmodule is een eenvoudige beveiligde uploadinbox, geen volledige remote serverbestandsbrowser. Voor meerdere beheerders, tickets, uitgebreide moderatie, GitHub-commits vanuit het dashboard en realtime consolebeheer zijn aanvullende backendmodules nodig.
