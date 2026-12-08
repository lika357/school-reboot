param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$node = Get-Command node -CommandType Application -ErrorAction Stop
$major = & $node.Source -p "process.versions.node.split('.')[0]"
if ($LASTEXITCODE -ne 0 -or [int]$major -lt 24) { throw 'Node.js 24+ is required.' }
if (-not $CheckOnly) {
    $tunnel = Get-Command cloudflared -CommandType Application -ErrorAction SilentlyContinue
    if (-not $tunnel) { throw 'Cloudflared not found. Run: winget install --id Cloudflare.cloudflared -e ; then open PowerShell again.' }
}
$cert = Join-Path $PSScriptRoot 'russian_trusted_root_ca.crt'
$port = 4199
$relay = $null
$oldKey = $env:GIGACHAT_AUTH_KEY
$oldCert = $env:NODE_EXTRA_CA_CERTS
$oldScope = $env:GIGACHAT_SCOPE
$oldModel = $env:GIGACHAT_MODEL
$oldPort = $env:SCHOOL_RELAY_PORT
$oldVerify = $env:NODE_TLS_REJECT_UNAUTHORIZED
$log = Join-Path $env:TEMP ('school-giga-' + [guid]::NewGuid().ToString('N'))
try {
    if (-not $env:GIGACHAT_AUTH_KEY) {
        $secure = Read-Host 'Enter the same GigaChat Authorization Key as in the Site secrets (hidden)' -AsSecureString
        $env:GIGACHAT_AUTH_KEY = [System.Net.NetworkCredential]::new('', $secure).Password.Trim()
        $secure.Dispose()
    }
    if (-not $env:GIGACHAT_AUTH_KEY) { throw 'Authorization Key is empty.' }
    $env:NODE_EXTRA_CA_CERTS = $cert
    $env:NODE_TLS_REJECT_UNAUTHORIZED = '1'
    $env:GIGACHAT_SCOPE = 'GIGACHAT_API_PERS'
    $env:GIGACHAT_MODEL = 'GigaChat-2-Max'
    $env:SCHOOL_RELAY_PORT = [string]$port
    Push-Location $PSScriptRoot
    try {
        if ($CheckOnly) {
            & $node.Source server.mjs --check
            if ($LASTEXITCODE -ne 0) { throw 'Live GigaChat check failed.' }
            return
        }
        if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { throw 'Port 4199 is already in use. Close the previous gateway first.' }
        $relay = Start-Process -FilePath $node.Source -ArgumentList @('server.mjs') -WorkingDirectory $PSScriptRoot -NoNewWindow -PassThru -RedirectStandardOutput ($log+'.out') -RedirectStandardError ($log+'.err')
        $env:GIGACHAT_AUTH_KEY = $oldKey
        Write-Host 'Checking the real GigaChat authorization, model and generated task...' -ForegroundColor Cyan
        $ready = $false
        $deadline = (Get-Date).AddSeconds(100)
        while ((Get-Date) -lt $deadline) {
            $relay.Refresh()
            if ($relay.HasExited) { break }
            if ((Test-Path ($log+'.out')) -and (Select-String -LiteralPath ($log+'.out') -SimpleMatch 'RELAY_READY' -Quiet)) { $ready = $true; break }
            Start-Sleep -Milliseconds 500
        }
        if (Test-Path ($log+'.out')) { Get-Content -LiteralPath ($log+'.out') }
        if (-not $ready) { if (Test-Path ($log+'.err')) { Get-Content -LiteralPath ($log+'.err') }; throw 'Real GigaChat check did not pass. No tunnel was opened.' }
        Write-Host 'GigaChat verified. Starting HTTPS tunnel. Copy ONLY the https://...trycloudflare.com URL to the chat. Keep this window open.' -ForegroundColor Green
        & $tunnel.Source tunnel --url "http://127.0.0.1:$port"
        if ($LASTEXITCODE -ne 0) { throw 'Cloudflared tunnel stopped or failed.' }
    } finally { Pop-Location }
} finally {
    if ($relay) { $relay.Refresh(); if (-not $relay.HasExited) { Stop-Process -Id $relay.Id -ErrorAction SilentlyContinue } }
    $env:GIGACHAT_AUTH_KEY = $oldKey
    $env:NODE_EXTRA_CA_CERTS = $oldCert
    $env:GIGACHAT_SCOPE = $oldScope
    $env:GIGACHAT_MODEL = $oldModel
    $env:SCHOOL_RELAY_PORT = $oldPort
    $env:NODE_TLS_REJECT_UNAUTHORIZED = $oldVerify
    Remove-Item -LiteralPath ($log+'.out'),($log+'.err') -ErrorAction SilentlyContinue
}
