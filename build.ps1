#requires -Version 7.0
# Build the production binaries. This script never starts AirDesk or AirGuard.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
if (!$IsWindows -or ![Environment]::Is64BitOperatingSystem) { throw 'Windows x64 required' }
Push-Location -LiteralPath $PSScriptRoot
try {
    $csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
    function Invoke-AirCompiler {
        & $csc /nologo /optimize+ /platform:x64 /codepage:65001 @args
        if ($LASTEXITCODE) { throw 'C# compilation failed' }
    }
    & ./tools/Get-Dependency.ps1 -Name WebView2
    New-Item -ItemType Directory -Path out,dist -Force | Out-Null
    $libs = '.cache\wv\lib\net462'
    $loader = '.cache\wv\runtimes\win-x64\native\WebView2Loader.dll'
    $core = "$libs\Microsoft.Web.WebView2.Core.dll"
    $forms = "$libs\Microsoft.Web.WebView2.WinForms.dll"
    foreach ($file in @($core, $forms, $loader)) {
        $sig = Get-AuthenticodeSignature -LiteralPath $file
        if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,') {
            throw "Invalid Microsoft signature on $file"
        }
        Copy-Item -LiteralPath $file -Destination dist -Force
    }
    Copy-Item -LiteralPath .cache\wv\LICENSE.txt,.cache\wv\NOTICE.txt -Destination dist -Force
    Copy-Item -LiteralPath LICENSE -Destination dist\LICENSE-AirDesk.txt -Force

    Invoke-AirCompiler /r:System.Drawing.dll /out:out\ico.exe tools\icon.cs
    & .\out\ico.exe out\air.ico out
    if ($LASTEXITCODE) { throw 'Icon generation failed' }
    Copy-Item -LiteralPath out\air.ico -Destination dist\AirDesk-1.3.ico -Force

    $ui = Join-Path $PSScriptRoot 'src/ui'
    $mark = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'out/mark-96.png')))
    $html = Get-Content -LiteralPath "$ui/desk.html" -Raw -Encoding utf8
    $style = Get-Content -LiteralPath "$ui/skin.css" -Raw -Encoding utf8
    $scripts = foreach ($js in 'art.js','ui.js','plots.js') {
        Get-Content -LiteralPath "$ui/$js" -Raw -Encoding utf8
    }
    $html = $html.Replace('/*SKIN*/',$style).Replace('/*SCRIPT*/',($scripts -join [Environment]::NewLine)).Replace('/*MARK*/',$mark)
    [IO.File]::WriteAllText((Join-Path $PSScriptRoot 'out/index.html'),$html)

    # Always compile the guard from these sources before embedding its hash in the GUI.
    Invoke-AirCompiler /target:winexe /win32icon:out\air.ico /r:System.Management.dll /out:dist\AirGuard.exe src\Lenovo.cs src\Policy.cs src\Guard.cs
    (Get-FileHash dist\AirGuard.exe -Algorithm SHA256).Hash | Set-Content out\worker.sha -Encoding ascii
    $desktop = @(
        '/target:winexe', '/win32manifest:src\app.manifest', '/win32icon:out\air.ico',
        '/resource:out\air.ico,desk.ico', '/resource:out\worker.sha,worker.sha',
        '/resource:out\index.html,desk.html', '/r:System.Drawing.dll',
        '/r:System.Windows.Forms.dll', '/r:System.Core.dll', "/r:$core", "/r:$forms",
        '/out:dist\AirDesk.exe', 'src\Desk.cs'
    )
    Invoke-AirCompiler @desktop
    Write-Host 'Build complete. Keep the contents of dist together.'
} finally {
    Pop-Location
}
