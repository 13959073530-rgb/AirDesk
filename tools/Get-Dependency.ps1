#requires -Version 7.0
param(
    [Parameter(Mandatory)]
    [ValidateSet('WebView2', 'Playwright')]
    [string]$Name
)
$ErrorActionPreference = 'Stop'
$cache = Join-Path (Split-Path -Parent $PSScriptRoot) '.cache'
New-Item -ItemType Directory -Path $cache -Force | Out-Null
if ($Name -eq 'WebView2') {
    $url = 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/microsoft.web.webview2.1.0.4402.50.nupkg'
    $path = Join-Path $cache 'webview2-1.0.4402.50.zip'
    $sha = 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'
} else {
    $url = 'https://registry.npmjs.org/playwright-core/-/playwright-core-1.56.1.tgz'
    $path = Join-Path $cache 'playwright-core-1.56.1.tgz'
    $sha = 'FA648E5442796D4160C68DCFC3914ED5224F147852264993E6376E29F0228238'
}
if (!(Test-Path -LiteralPath $path -PathType Leaf)) {
    Write-Host "Downloading $Name"
    Invoke-WebRequest -Uri $url -OutFile $path -TimeoutSec 120
}
if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $sha) {
    throw "SHA-256 mismatch for $path. Check the package source and replace the cache file before retrying."
}
if ($Name -eq 'WebView2') {
    Expand-Archive -LiteralPath $path -DestinationPath (Join-Path $cache 'wv') -Force
} else {
    & tar.exe -xzf $path -C $cache
    if ($LASTEXITCODE) { throw 'Cannot extract playwright-core' }
}
