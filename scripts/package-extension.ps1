$ErrorActionPreference = "Stop"

$workspace = Split-Path -Parent $PSScriptRoot
$extension = Join-Path $workspace "extension"
$dist = Join-Path $workspace "dist"
$archive = Join-Path $dist "longform-guard-extension.zip"

powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot "validate-package.ps1")
if ($LASTEXITCODE -ne 0) {
    throw "Package validation failed."
}

New-Item -ItemType Directory -Path $dist -Force | Out-Null
Compress-Archive -Path (Join-Path $extension "*") -DestinationPath $archive -Force
Write-Output "Created $archive"
