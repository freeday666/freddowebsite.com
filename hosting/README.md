# FREDDO HOSTING — lokale host-agent

Deze eerste hostingmodule beheert lokale FiveM FXServer-instances en Node.js/Python-botprocessen vanaf één Windows-host.

## Windows-installatie
1. Installeer Node.js 20+.
2. Open PowerShell in de projectmap.
3. Voer uit: powershell -ExecutionPolicy Bypass -File .\hosting\install-windows.ps1
4. Kopieer desgevraagd de directe aanbevolen Windows server.7z-URL vanaf https://docs.fivem.net/docs/server-download/.
5. Start: node hosting/agent.js
6. Open http://127.0.0.1:3011 en voer de gegenereerde host-token in.

## FiveM FXServer
- Maak je eigen server license key via https://portal.cfx.re/.
- Gebruik de aanbevolen FiveM/RedM Legacy Windows artifacts van https://docs.fivem.net/docs/server-download/.
- Elke instance krijgt een eigen datafolder en server.cfg; FXServer wordt gestart met FXServer.exe +exec server.cfg.
- Gameverkeer gebruikt TCP én UDP op de gekozen poort, standaard 30120. Configureer Windows Firewall en router/NAT als spelers van buiten je LAN moeten verbinden.
- txAdmin kan aanvullend gebruikt worden. Deze module is een proces-/consolebeheerder, geen volledige vervanging van txAdmin.

## Veiligheid en grenzen
- Dit is een lokale single-host beheeragent voor eigen servers, geen publieke multi-tenant verhuurdienst.
- Laat HOST_AGENT_BIND=127.0.0.1 staan. Forward poort 3011 nooit naar internet.
- De token is een beheerdersgeheim en staat alleen in je lokale .env.
- Botcode kan willekeurige code uitvoeren onder het Windows-account van de agent. Start alleen vertrouwde code. Voor klantenhosting zijn geïsoleerde containers/VM's, quotas, firewallregels, aparte gebruikers en aanvullende authenticatie noodzakelijk.
- De hostcomputer moet aan blijven. GitHub Pages/EdgeOne kunnen geen FXServer-proces uitvoeren.
- Maak back-ups van hosting-data en serverbestanden.
