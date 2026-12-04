$ErrorActionPreference = 'Stop'
# Use PowerShell 7, as verified by the live internet qualification job.
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'PowerShell 7 is required for Windows packaging.' }
Import-Module Microsoft.PowerShell.Utility -ErrorAction Stop
Import-Module Microsoft.PowerShell.Management -ErrorAction Stop
Get-Command Get-FileHash, Invoke-WebRequest -ErrorAction Stop | Out-Null
$ProgressPreference = 'SilentlyContinue'
$target = Join-Path $PSScriptRoot 'hosting'
New-Item -ItemType Directory -Force -Path $target | Out-Null
$exe = Join-Path $target 'cloudflared.exe'
$hash = '555b46c85582461d189cac30d14ad05480d612613801be9f110b8ce08c5b2113'
if (!(Test-Path -LiteralPath $exe) -or (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLowerInvariant() -ne $hash) {
  Invoke-WebRequest -Uri 'https://github.com/cloudflare/cloudflared/releases/download/2026.11.2/cloudflared-windows-amd64.exe' -OutFile "$exe.tmp"
  if ((Get-FileHash -LiteralPath "$exe.tmp" -Algorithm SHA256).Hash.ToLowerInvariant() -ne $hash) { Remove-Item "$exe.tmp" -Force; throw 'Cloudflared checksum mismatch' }
  Move-Item "$exe.tmp" $exe -Force
}
Copy-Item (Join-Path $PSScriptRoot 'CLOUDFLARED-LICENSE.txt') (Join-Path $target 'LICENSE.txt') -Force
& $exe --version
if ($LASTEXITCODE -ne 0) { throw 'Bundled tunnel failed to run' }
