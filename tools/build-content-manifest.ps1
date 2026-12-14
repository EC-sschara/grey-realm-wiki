# Generate wiki-site/assets/content-manifest.json for incremental app updates.
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$site = Join-Path $root 'wiki-site'
$index = Join-Path $site 'index.html'
$out = Join-Path $site 'assets\content-manifest.json'

if (-not (Test-Path $index)) {
  throw "缺少站点文件：$index"
}

$html = [System.IO.File]::ReadAllText($index, [System.Text.Encoding]::UTF8)
$versionMatch = [regex]::Match($html, "version:\s*'([^']+)'")
$contentVersion = if ($versionMatch.Success) { $versionMatch.Groups[1].Value } else { 'unknown' }

$files = New-Object System.Collections.Generic.List[object]

function Add-ContentFile {
  param([string]$RelativePath, [string]$FullPath)
  $item = Get-Item -LiteralPath $FullPath
  if (-not $item.PSIsContainer) {
    $hash = (Get-FileHash -LiteralPath $FullPath -Algorithm SHA256).Hash.ToLowerInvariant()
    $files.Add([pscustomobject]@{
      path   = $RelativePath.Replace('\', '/')
      size   = [long]$item.Length
      sha256 = $hash
    }) | Out-Null
  }
}

Add-ContentFile 'index.html' $index

$assets = Join-Path $site 'assets'
if (Test-Path $assets) {
  Get-ChildItem -LiteralPath $assets -Recurse -File | ForEach-Object {
    $rel = $_.FullName.Substring($site.Length + 1)
    $rel = $rel.Replace('\', '/')
    if ($rel -eq 'assets/app-version.json' -or $rel -eq 'assets/content-manifest.json') {
      return
    }
    Add-ContentFile $rel $_.FullName
  }
}

$data = [ordered]@{
  contentVersion = $contentVersion
  baseUrl        = 'https://EC-sschara.github.io/grey-realm-wiki/'
  files          = $files
}

$json = $data | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText($out, $json + "`n", [System.Text.UTF8Encoding]::new($false))
$total = ($files | Measure-Object -Property size -Sum).Sum
Write-Host ("content manifest: {0} files, {1:N1} MB, {2}" -f $files.Count, ($total / 1MB), $contentVersion)
