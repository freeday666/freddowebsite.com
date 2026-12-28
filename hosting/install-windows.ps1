$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root
Write-Host "FREDDO HOSTING - Windows installer" -ForegroundColor Cyan
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "Node.js 20+ ontbreekt. Installeer LTS vanaf https://nodejs.org/" }
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env" }
$envText = Get-Content ".env" -Raw
function Set-EnvValue([string]$key,[string]$value) {
  $script:envText = [regex]::Replace($script:envText,"(?m)^$key=.*$","$key=$value")
  if ($script:envText -notmatch "(?m)^$key=") { $script:envText += "`r`n$key=$value" }
}
$bytes = New-Object byte[] 48
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
$token = [Convert]::ToBase64String($bytes).Replace('+','-').Replace('/','_').TrimEnd('=')
Set-EnvValue "HOST_AGENT_TOKEN" $token
if ($envText -notmatch '(?m)^SESSION_SECRET=(?!vervang-door).{32,}$') {
  $secretBytes = New-Object byte[] 48
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($secretBytes)
  $rng.Dispose()
  $sessionSecret = [Convert]::ToBase64String($secretBytes).Replace('+','-').Replace('/','_').TrimEnd('=')
  Set-EnvValue "SESSION_SECRET" $sessionSecret
}
if ($envText -notmatch '(?m)^BOT_TOKEN_ENCRYPTION_KEY=(?!vervang-door).{32,}$') {
  $botKeyBytes = New-Object byte[] 48
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($botKeyBytes)
  $rng.Dispose()
  $botEncryptionKey = [Convert]::ToBase64String($botKeyBytes).Replace('+','-').Replace('/','_').TrimEnd('=')
  Set-EnvValue "BOT_TOKEN_ENCRYPTION_KEY" $botEncryptionKey
}
Set-EnvValue "HOST_AGENT_PORT" "3011"
Set-EnvValue "HOST_AGENT_BIND" "127.0.0.1"
Set-EnvValue "HOST_ROOT" "./hosting-data/instances"
$fxDir = Join-Path $PSScriptRoot "fxserver"
New-Item -ItemType Directory -Force -Path $fxDir | Out-Null
if (-not (Test-Path (Join-Path $fxDir "FXServer.exe"))) {
  Write-Host "Officiele Cfx.re artifacts: https://docs.fivem.net/docs/server-download/" -ForegroundColor Yellow
  $url = Read-Host "Plak directe aanbevolen Windows server.7z download-URL (Enter = later)"
  if ($url) {
    if ($url -notmatch '^https://runtime\.fivem\.net/') { throw "Gebruik uitsluitend de officiele runtime.fivem.net URL." }
    $archive = Join-Path $env:TEMP "freddo-fxserver.7z"
    Invoke-WebRequest -Uri $url -OutFile $archive
    $seven = (Get-Command 7z.exe -ErrorAction SilentlyContinue).Source
    if (-not $seven) { $seven = "${env:ProgramFiles}\7-Zip\7z.exe" }
    if (-not (Test-Path $seven) -and (Get-Command winget -ErrorAction SilentlyContinue)) { winget install --id 7zip.7zip --exact --silent --accept-package-agreements --accept-source-agreements; $seven="${env:ProgramFiles}\7-Zip\7z.exe" }
    if (-not (Test-Path $seven)) { throw "Installeer 7-Zip en voer deze installer opnieuw uit." }
    & $seven x $archive "-o$fxDir" -y | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Uitpakken van FXServer artifact is mislukt." }
    Remove-Item $archive -Force
  }
}
if (Test-Path (Join-Path $fxDir "FXServer.exe")) { Set-EnvValue "FXSERVER_EXECUTABLE" "./hosting/fxserver/FXServer.exe" }
Set-Content ".env" $envText -Encoding UTF8
New-Item -ItemType Directory -Force -Path "hosting-data/instances" | Out-Null
npm install
Write-Host "`nFREDDO HOSTING is voorbereid!" -ForegroundColor Green
Write-Host "Host token: $token" -ForegroundColor Yellow
Write-Host "Bewaar deze token veilig; deel hem nooit."
Write-Host "SESSION_SECRET en BOT_TOKEN_ENCRYPTION_KEY zijn veilig gegenereerd in .env."
Write-Host "Start het website/API-backend in een apart CMD-venster met: npm start"
Write-Host "Open de botportal: http://localhost:3000/freddo-hosting.html"
Write-Host "Start de FiveM host-agent in een tweede CMD-venster met: npm run host"
Write-Host "Open: http://127.0.0.1:3011"
Write-Host "FiveM gebruikt TCP en UDP op de gamepoort (standaard 30120)."
