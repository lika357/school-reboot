param([switch]$Live)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$old = @{}
$names = @('GIGACHAT_ENABLED','GIGACHAT_AUTH_KEY','GIGACHAT_SCOPE','GIGACHAT_MODEL','NODE_EXTRA_CA_CERTS','NODE_TLS_REJECT_UNAUTHORIZED')
foreach ($name in $names) { $old[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
Push-Location $root
try {
    & node build.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
    $env:GIGACHAT_ENABLED = 'false'
    Remove-Item Env:GIGACHAT_AUTH_KEY -ErrorAction SilentlyContinue
    if ($Live) {
        $cert = Join-Path $root 'tools\giga-relay\russian_trusted_root_ca.crt'
        if (-not (Test-Path -LiteralPath $cert -PathType Leaf)) { throw 'Trusted CA certificate not found.' }
        $secure = Read-Host 'Enter the authorized GigaChat Authorization Key (hidden, Enter to use offline)' -AsSecureString
        try {
            $key = [System.Net.NetworkCredential]::new('', $secure).Password.Trim()
            if ($key) {
                $env:GIGACHAT_AUTH_KEY = $key
                $env:GIGACHAT_SCOPE = 'GIGACHAT_API_PERS'
                $env:GIGACHAT_MODEL = 'GigaChat-2-Max'
                $env:NODE_EXTRA_CA_CERTS = $cert
                $env:NODE_TLS_REJECT_UNAUTHORIZED = '1'
                $env:GIGACHAT_ENABLED = 'true'
            }
        } finally { $secure.Dispose(); Remove-Variable key -ErrorAction SilentlyContinue }
    }
    & node tools/preview.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Preview stopped with an error.' }
} finally {
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $old[$name], 'Process') }
    Pop-Location
}
