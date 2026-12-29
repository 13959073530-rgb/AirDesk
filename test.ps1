#requires -Version 7.0
[CmdletBinding()]
param([switch]$UI)
$ErrorActionPreference = 'Stop'
if (!$IsWindows -or ![Environment]::Is64BitOperatingSystem) { throw 'Windows x64 required' }
Push-Location -LiteralPath $PSScriptRoot
try {
    New-Item -ItemType Directory -Path out -Force | Out-Null
    $csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
    # The policy test uses the sample record only. It does not instantiate Lenovo.
    & $csc /nologo /codepage:65001 /platform:x64 /r:System.Management.dll /out:out\Tests.exe src\Lenovo.cs src\Policy.cs tests\Tests.cs
    if ($LASTEXITCODE) { throw 'Cannot compile policy tests' }
    & .\out\Tests.exe
    if ($LASTEXITCODE) { throw 'Policy test failure' }

    # No hardware driver is linked into this binary. FakeCheck supplies a test double.
    & $csc /nologo /codepage:65001 /platform:x64 /main:FakeCheck /out:out\FakeCheck.exe tests\FakeCheck.cs src\Policy.cs src\Guard.cs
    if ($LASTEXITCODE) { throw 'Cannot compile guard tests' }
    & .\out\FakeCheck.exe
    if ($LASTEXITCODE) { throw 'Guard test failure' }

    if ($UI) {
        if (!(Test-Path out/index.html)) { throw 'Run ./build.ps1 before ./test.ps1 -UI' }
        & ./tools/Get-Dependency.ps1 -Name Playwright
        foreach ($script in 'browser.cjs','motion.cjs') {
            & node "tests/$script"
            if ($LASTEXITCODE) { throw "Browser test failed in $script" }
        }
    }
} finally {
    Pop-Location
}
