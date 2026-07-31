$ErrorActionPreference = "Stop"

$workspace = Split-Path -Parent $PSScriptRoot
$extension = Join-Path $workspace "extension"
$manifestPath = Join-Path $extension "manifest.json"
$manifest = Get-Content -LiteralPath $manifestPath -Encoding UTF8 -Raw | ConvertFrom-Json

function Assert-True {
    param(
        [bool]$Condition,
        [string]$Message
    )

    if (-not $Condition) {
        throw $Message
    }
}

function Assert-Resource {
    param([string]$RelativePath)

    $path = Join-Path $extension $RelativePath
    Assert-True (Test-Path -LiteralPath $path -PathType Leaf) "Missing manifest resource: $RelativePath"
}

Assert-True ($manifest.manifest_version -eq 3) "manifest_version must be 3."
Assert-True ($manifest.version -match '^\d+\.\d+\.\d+$') "version must use semantic x.y.z format."
Assert-True ($manifest.default_locale -eq "en") "default_locale must be en."
Assert-True ($manifest.permissions.Count -eq 1 -and $manifest.permissions[0] -eq "storage") "Only storage API permission is allowed in phase one."

$matches = @($manifest.content_scripts[0].matches)
Assert-True ($matches -contains "https://youtube.com/*") "youtube.com permission is required."
Assert-True ($matches -contains "https://*.youtube.com/*") "YouTube subdomain permission is required."
Assert-True ($matches -contains "https://youtu.be/*") "youtu.be permission is required."
Assert-True ($matches -notcontains "<all_urls>") "<all_urls> is forbidden."
Assert-True (($matches -join "`n") -notmatch "youtube-nocookie") "Third-party embedded YouTube players are out of scope."

Assert-Resource $manifest.action.default_popup
Assert-Resource $manifest.options_ui.page
foreach ($path in $manifest.icons.PSObject.Properties.Value) {
    Assert-Resource $path
}
foreach ($contentScript in $manifest.content_scripts) {
    foreach ($path in $contentScript.js) {
        Assert-Resource $path
    }
    foreach ($path in $contentScript.css) {
        Assert-Resource $path
    }
}
foreach ($resourceGroup in $manifest.web_accessible_resources) {
    foreach ($path in $resourceGroup.resources) {
        Assert-Resource $path
    }
}

Get-Content -LiteralPath (Join-Path $extension "_locales\en\messages.json") -Encoding UTF8 -Raw | ConvertFrom-Json | Out-Null
Get-Content -LiteralPath (Join-Path $extension "_locales\zh_TW\messages.json") -Encoding UTF8 -Raw | ConvertFrom-Json | Out-Null

Write-Output "Safari Web Extension package validation passed."
