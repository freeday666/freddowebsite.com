# FREDDONL ULTIMATE + FREDDO HOSTING

Nederlandstalig Discord-communitydashboard met Node.js backend, Discord-bot en lokale hostingagent voor FiveM FXServer en botprocessen.

## Dashboard en Discord
- Registratie met wachtwoordhashing en verplichte e-mailverificatie via SMTP.
- Discord OAuth2-login (identify + email).
- Sessies in SQLite, rate limiting en beveiligingsheaders.
- Product-/voorraadbeheer, activiteitenlog en bestandsuploads.
- Discord.js-bot met /ping, /clear en /verifieer plus welkomstbericht.
- Alternatieve Python-bot met /ping en /verifieer.

## FREDDO HOSTING
- Lokale Windows-hostagent voor FiveM FXServer, Node.js-bots en Python-bots.
- Instances aanmaken, starten, stoppen en herstarten.
- Processtatus, console-output en servercommando's.
- Tekstbestanden in instance-mappen bekijken en opslaan.
- Eigen server.cfg, gamepoort en Cfx.re license key per FiveM-instance.
- Installatiehandleiding en PowerShell-installer: hosting/install-windows.ps1.

## Installatie
1. Installeer Node.js 20+.
2. Voer `npm install` uit.
3. Kopieer `.env.example` naar `.env`; configureer SESSION_SECRET, Discord en SMTP indien je het webdashboard gebruikt.
4. Start het webdashboard met `npm start` (http://localhost:3000).
5. Voor lokale hosting: voer PowerShell als gewone gebruiker uit met `powershell -ExecutionPolicy Bypass -File .\hosting\install-windows.ps1`.
6. Start de hostagent met `npm run host` en open http://127.0.0.1:3011.
7. Bewaar de gegenereerde HOST_AGENT_TOKEN veilig.

## FiveM setup
- Maak je eigen server key via https://portal.cfx.re/.
- Download de aanbevolen FiveM/RedM Legacy server artifacts uitsluitend via https://docs.fivem.net/docs/server-download/.
- De installer kan de directe Windows server.7z download-URL vanaf runtime.fivem.net ophalen en met 7-Zip uitpakken.
- Maak daarna in het lokale FREDDO HOSTING-paneel een FiveM-instance aan.
- Voor externe spelers moeten de gekozen gamepoort via TCP én UDP in Windows Firewall en router/NAT worden doorgelaten. De standaardpoort is 30120.
- Raadpleeg de officiële handleiding: https://docs.fivem.net/docs/server-manual/setting-up-a-server-vanilla/.

## Belangrijke hostinggrenzen
Deze release is een lokale single-host beheeragent voor eigen servers, geen publieke multi-tenant verhuurdienst. Botcode draait onder het Windows-account van de agent en kan dus dezelfde rechten gebruiken. Start alleen vertrouwde code. Voor echte klantenhosting zijn container/VM-isolatie, aparte gebruikers, resource-quota, netwerkisolatie, facturatie en aanvullende authenticatie nodig.

Laat HOST_AGENT_BIND op 127.0.0.1 staan en forward poort 3011 nooit naar internet. De website kan statisch worden gehost, maar de FXServer en botprocessen moeten draaien op een eigen Windows/Linux-host die aan blijft. GitHub Pages of EdgeOne voeren geen FXServer-processen uit.

## Veiligheid
- Zet nooit echte tokens, wachtwoorden of SMTP-gegevens in GitHub.
- `.env` en hosting-data staan in `.gitignore`.
- Roteer oude credentials die ooit in een publieke `.env` hebben gestaan.
- Beperk Discord-botpermissies en maak back-ups van databases en serverbestanden.


## FREDDO klant-botplatform (eerste versie)
- Accountgebonden gratis proefperiode van 24 uur, gestart bij de eerste bot.
- Discord-bot-token wordt AES-256-GCM versleuteld opgeslagen op de backend.
- Prefixcommando's: `!daily` (10 credits per 24 uur), `!balance`, `!ticketpanel` en `!website`.
- Discord OAuth-login koppelt het Discord-account aan het websiteaccount (zelfde e-mailadres).
- Claimcodes kunnen door het eerste/admin-account worden aangemaakt en door klanten op `/freddo-hosting.html` worden ingewisseld.
- Creditshop: 7 extra trialdagen (120 credits) of een extra bot-slot (300 credits).
- Zet `BOT_TOKEN_ENCRYPTION_KEY` in de backend-`.env` op minimaal 32 willekeurige tekens. Verander deze sleutel niet nadat klanttokens zijn opgeslagen, tenzij je eerst tokens opnieuw laat invoeren.
- Schakel **Message Content Intent** in via Discord Developer Portal voor prefixcommando's. De bot heeft kanaalbeheerrechten nodig om tickets aan te maken.
- Dit is een eerste single-process versie: klant-bots draaien binnen dezelfde Node.js-service en zijn nog niet geïsoleerd in containers. Gebruik dit niet als onbeperkte publieke hosting voor onbekende gebruikers zonder aanvullende sandboxing, limieten en abuse-bescherming.

Voor de klantenportal start je `npm start` in een terminal en open je `http://localhost:3000/freddo-hosting.html`. De FXServer-agent blijft een afzonderlijk proces via `npm run host`.
