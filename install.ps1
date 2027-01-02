#Requires -Version 5.1
<#
.SYNOPSIS
  One-line installer for Nooncut on Windows x64 (downloads directly from GitHub Releases with SHA-256 verification).
.EXAMPLE
  irm https://raw.githubusercontent.com/aemwhozz/lume-video/main/install.ps1 | iex
.EXAMPLE
  & ([scriptblock]::Create((irm https://raw.githubusercontent.com/aemwhozz/lume-video/main/install.ps1))) -Lite
#>
param(
  [switch]$Lite,
  [switch]$Update
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Node.js 22.19+ is required. Install it from https://nodejs.org/en/download and rerun this installer.'
}

$nodeOk = (node -e "const [maj,min]=process.versions.node.split('.').map(n=>parseInt(n,10));process.stdout.write(maj>22||(maj===22&&min>=19)?'1':'0')").Trim()
if ($nodeOk -ne '1') {
  $nodeVer = (node -p "process.versions.node").Trim()
  throw "Node.js 22.19+ is required (found $nodeVer). Update Node.js and rerun."
}

$releaseApi = 'https://api.github.com/repos/aemwhozz/lume-video/releases/latest'
$headers = @{ 'User-Agent' = 'Nooncut-Installer' }
$release = Invoke-RestMethod -Uri $releaseApi -Headers $headers -UseBasicParsing
$asset = foreach ($name in 'nooncut.zip', 'lume-video.zip') { $release.assets | Where-Object { $_.name -eq $name } }
$asset = $asset | Select-Object -First 1
if (-not $asset -or -not $asset.browser_download_url) {
  throw 'Could not locate nooncut.zip in the latest GitHub Release.'
}

$tmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ("nooncut-install-" + [System.Guid]::NewGuid().ToString('N'))
$zipPath = Join-Path $tmpDir 'nooncut.zip'
$extractDir = Join-Path $tmpDir 'pkg'

try {
  New-Item -ItemType Directory -Path $tmpDir -Force | Out-Null
  Write-Host "Downloading Nooncut $($release.tag_name) from GitHub Releases..."
  Invoke-WebRequest -Uri $asset.browser_download_url -Headers $headers -OutFile $zipPath -UseBasicParsing

  if ($asset.digest -and $asset.digest -match '^sha256:([a-f0-9]{64})$') {
    $expected = $Matches[1].ToLowerInvariant()
    $actual = (Get-FileHash -Path $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -ne $expected) {
      throw "SHA-256 verification failed for nooncut.zip (expected $expected, got $actual)."
    }
    Write-Host "SHA-256 verified."
  } else {
    throw 'Latest GitHub Release asset is missing a verified SHA-256 digest.'
  }

  Write-Host "Extracting package..."
  Expand-Archive -Path $zipPath -DestinationPath $extractDir -Force

  $folder = [System.IO.Path]::GetFileNameWithoutExtension($asset.name)
  $installer = Join-Path $extractDir "$folder\scripts\engine\install.mjs"
  if (-not (Test-Path -LiteralPath $installer -PathType Leaf)) {
    throw "Expected installer not found at $installer."
  }

  $argsList = @($installer)
  if ($Lite) { $argsList += '--lite' }
  if ($Update) { $argsList += '--update' }

  Write-Host "Running Nooncut setup..."
  & node @argsList
  if ($LASTEXITCODE -ne 0) {
    throw "Nooncut setup failed with exit code $LASTEXITCODE."
  }
  Write-Host ""
  Write-Host "Nooncut installed successfully. Reopen your terminal and run: nooncut start --open"
}
finally {
  if (Test-Path $tmpDir) {
    Remove-Item -Path $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
  }
}
