param(
    [Parameter(Mandatory=$true)][string]$Destination,
    [string]$SiteRoot,
    [string]$SourceArchive
)
$ErrorActionPreference = 'Stop'
if (!$SiteRoot) {
    $siteRepo = Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')
    $SiteRoot = if (Test-Path -LiteralPath (Join-Path $siteRepo 'dist/index.html')) { Join-Path $siteRepo 'dist' } else { $siteRepo.Path }
}
$SiteRoot = (Resolve-Path -LiteralPath $SiteRoot).Path
if (!(Test-Path -LiteralPath (Join-Path $SiteRoot 'index.html'))) { throw 'SiteRoot must contain the site index.html.' }
$exePath = [IO.Path]::GetFullPath($Destination)
$folder = Split-Path -Parent $exePath
[void](New-Item -ItemType Directory -Path $folder -Force)
$archive = Join-Path $folder ('mirror-embedded-' + [Guid]::NewGuid().ToString('N') + '.zip')
$framework = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319'
if (!(Test-Path -LiteralPath (Join-Path $framework 'csc.exe'))) { $framework = Join-Path $env:WINDIR 'Microsoft.NET/Framework/v4.0.30319' }
$assets = @(Get-ChildItem -LiteralPath $SiteRoot | Where-Object Name -NotIn @('tools','.git','.openai'))
try {
    if ($SourceArchive) {
        $resolvedArchive = (Resolve-Path -LiteralPath $SourceArchive).Path
        $resource = "/resource:$resolvedArchive,Mirror.Source"
    } else {
        Compress-Archive -LiteralPath @($assets.FullName) -DestinationPath $archive -CompressionLevel Fastest
        $resource = "/resource:$archive,Mirror.Site"
    }
    & (Join-Path $framework 'csc.exe') '/nologo' '/codepage:65001' '/optimize+' '/target:exe' '/platform:anycpu' '/reference:System.IO.Compression.dll' $resource "/out:$exePath" (Join-Path $PSScriptRoot 'MirrorLauncher.cs')
    if ($LASTEXITCODE) { throw "csc exited with status $LASTEXITCODE." }
    Get-Item -LiteralPath $exePath
} finally {
    if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive }
}
