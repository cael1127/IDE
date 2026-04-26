param(
  [object]$BuildFirst = $true
)

$ErrorActionPreference = "Stop"

$shouldBuild = $true
if ($BuildFirst -is [System.Management.Automation.SwitchParameter]) {
  $shouldBuild = [bool]$BuildFirst
} elseif ($BuildFirst -is [bool]) {
  $shouldBuild = $BuildFirst
} elseif ($BuildFirst -is [string]) {
  $normalized = $BuildFirst.Trim().TrimStart('$').ToLowerInvariant()
  $shouldBuild = $normalized -notmatch "^(false|0)$"
}

$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

if ($shouldBuild) {
  Write-Host "Building Tauri release..."
  npm run tauri:build | Out-Host
}

$sourceExe = Join-Path $Root "src-tauri\target\release\polyglot_ide.exe"
$sourceNsis = Join-Path $Root "src-tauri\target\release\bundle\nsis\Polyglot IDE_0.1.0_x64-setup.exe"
$sourceMsi = Join-Path $Root "src-tauri\target\release\bundle\msi\Polyglot IDE_0.1.0_x64_en-US.msi"
$releaseDir = Join-Path $Root "release"

if (!(Test-Path $sourceExe)) {
  throw "Release exe not found at $sourceExe"
}

New-Item -ItemType Directory -Path $releaseDir -Force | Out-Null

$portableExe = Join-Path $releaseDir "PolyglotIDE-portable.exe"
$portableBat = Join-Path $releaseDir "Run-PolyglotIDE.bat"

Copy-Item $sourceExe $portableExe -Force

@"
@echo off
set SCRIPT_DIR=%~dp0
start "" "%SCRIPT_DIR%PolyglotIDE-portable.exe"
"@ | Set-Content -Path $portableBat -Encoding ascii

if (Test-Path $sourceNsis) {
  Copy-Item $sourceNsis (Join-Path $releaseDir "PolyglotIDE-setup.exe") -Force
}

if (Test-Path $sourceMsi) {
  Copy-Item $sourceMsi (Join-Path $releaseDir "PolyglotIDE-installer.msi") -Force
}

Write-Host ""
Write-Host "Release artifacts:"
Get-ChildItem $releaseDir | ForEach-Object { Write-Host " - $($_.Name)" }
