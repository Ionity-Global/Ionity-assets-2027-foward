$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
$UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) IonityAssetsBot/1.0 (+https://www.ionity.co.za; ai@ionity.today)'
$OUT = 'I:\Ionity-assets-2027-foward\_work\subdomains'
$SUBS = @('www','ai','format','frontier','iam','index','key-scan','key-view','mcp','nft','notify','office','pdf','prep','sally','sally-app','scope','scraper','seo','sky','sso','survey','text','vm-za.sally')
$ASSET_EXT = '\.(css|js|mjs|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|eot|mp4|webm|mp3|wav|json|webmanifest|xml|pdf|txt|docx|wasm)$'

function Get-Url([string]$url, [int]$timeout = 25) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec $timeout -MaximumRedirection 5 -Headers @{ 'User-Agent' = $UA }
    return $r
  } catch { return $null }
}

function Get-Text([string]$url, [int]$timeout = 20) {
  $r = Get-Url $url $timeout
  if (-not $r) { return $null }
  if ($r.Content -is [byte[]]) { return [Text.Encoding]::UTF8.GetString($r.Content) }
  return [string]$r.Content
}

function Extract-Links([string]$text, [string]$baseUrl, [string]$hostName) {
  $set = New-Object System.Collections.Generic.HashSet[string]
  # direct attributes, url(...), onerror="...src='...'", srcset, poster, data-src
  $rx = '(?:href|src|content|poster|data-src|data-bg)\s*=\s*["'']([^"'']+)["'']|url\(\s*["'']?([^"'')]+)["'']?\s*\)|(?:srcset|imagesrcset)\s*=\s*["'']([^"'']+)["'']|src\s*=\s*\\?["'']([^"'']+)'
  foreach ($m in [regex]::Matches($text, $rx)) {
    $raw = ($m.Groups[1].Value + $m.Groups[2].Value + $m.Groups[3].Value + $m.Groups[4].Value).Trim().Replace('&amp;','&')
    if (-not $raw) { continue }
    # srcset: take first url of each comma-separated candidate
    foreach ($cand in ($raw -split ',')) {
      $c = ($cand.Trim() -split '\s+')[0]
      if (-not $c -or $c -match '^(data:|mailto:|tel:|javascript:|#)') { continue }
      try {
        $u = [Uri]::new([Uri]$baseUrl, $c)
        if ($u.Host -ne $hostName -and -not $u.Host.EndsWith('.ionity.co.za')) { continue }
        [void]$set.Add($u.AbsoluteUri)
      } catch {}
    }
  }
  return $set
}

function Safe-Rel([string]$pathAndQuery) {
  $p = [Uri]::UnescapeDataString($pathAndQuery.Split('?')[0]).TrimStart('/')
  if (-not $p -or $p.EndsWith('/')) { $p += 'index.html' }
  $p = $p -replace '[<>:"|?*\x00-\x1f]', '_'
  if ($p.Length -gt 180) { $p = $p.Substring(0,180) }
  return $p
}

New-Item -ItemType Directory -Force -Path $OUT | Out-Null
$report = @()

foreach ($sub in $SUBS) {
  $hostName = "$sub.ionity.co.za"
  $base = "https://$hostName/"
  $dir = Join-Path $OUT $sub
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $r = Get-Url $base 30
  if (-not $r -or $r.StatusCode -lt 200 -or [string]::IsNullOrEmpty($r.Content) -and $r.RawContentLength -eq 0) {
    $code = if ($r) { $r.StatusCode } else { 0 }
    $report += [pscustomobject]@{ host=$hostName; status=$code; saved=0; failed=0; note='no response' }
    Write-Output ("{0,-24} status={1} (no response)" -f $hostName, $code)
    continue
  }
  $html = if ($r.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($r.Content) } else { [string]$r.Content }
  [IO.File]::WriteAllText((Join-Path $dir 'index.html'), $html, [Text.UTF8Encoding]::new($false))
  $seen = @{ $base = 'index.html' }
  $queue = New-Object System.Collections.Generic.Queue[string]
  foreach ($l in (Extract-Links $html $base $hostName)) { $lp = ($l -split "[?#]")[0]; if ($lp -match $ASSET_EXT) { $queue.Enqueue($l) } }
  # same-host HTML sub-pages linked from the index: harvest their asset refs (one level, cap 40 pages)
  $subPages = @()
  foreach ($l in (Extract-Links $html $base $hostName)) {
    if ($l -match '\.html?(\?|$)') { $subPages += $l }
    elseif ($l -match "/$" -and $l -ne $base) { $subPages += ($l + 'index.html') }
  }
  $subPages = $subPages | Select-Object -Unique | Select-Object -First 40
  foreach ($sp in $subPages) {
    if ($seen.ContainsKey($sp)) { continue }
    $seen[$sp] = 'page'
    $spH = Get-Text $sp 15
    if ($spH) {
      foreach ($l in (Extract-Links $spH $sp $hostName)) { $lp = ($l -split "[?#]")[0]; if ($lp -match $ASSET_EXT -and -not $seen.ContainsKey($l)) { $queue.Enqueue($l) } }
    }
  }
  $fetched = 1; $failed = 0
  while ($queue.Count -gt 0) {
    $url = $queue.Dequeue()
    if ($seen.ContainsKey($url)) { continue }
    $u = [Uri]$url
    $rel = Safe-Rel ($u.AbsolutePath)
    if ($seen.ContainsKey("rel:$rel")) { continue }
    $seen[$url] = $rel; $seen["rel:$rel"] = 1
    $a = Get-Url $url 20
    if (-not $a -or $a.RawContentLength -eq 0) { $failed++; continue }
    $dest = Join-Path $dir ($rel -replace '/', '\')
    New-Item -ItemType Directory -Force -Path (Split-Path $dest -Parent) | Out-Null
    if ($a.RawContentStream -and $a.RawContentStream.Length -gt 0) {
      $fs = [IO.File]::Create($dest); $a.RawContentStream.Position = 0; $a.RawContentStream.CopyTo($fs); $fs.Close()
    } else {
      [IO.File]::WriteAllText($dest, [string]$a.Content, [Text.UTF8Encoding]::new($false))
    }
    $fetched++
    if ($u.AbsolutePath -match '\.css$') {
      $css = [IO.File]::ReadAllText($dest)
      foreach ($l in (Extract-Links $css $url $hostName)) { $lp = ($l -split "[?#]")[0]; if ($lp -match $ASSET_EXT -and -not $seen.ContainsKey($l)) { $queue.Enqueue($l) } }
    }
    if ($fetched -gt 600) { break }
  }
  $report += [pscustomobject]@{ host=$hostName; status=$r.StatusCode; saved=$fetched; failed=$failed }
  Write-Output ("{0,-24} ok={1} saved={2} failed={3}" -f $hostName, $r.StatusCode, $fetched, $failed)
}

$report | ConvertTo-Json -Depth 3 | Set-Content -Encoding UTF8 (Join-Path $OUT '_report.json')
Write-Output 'DONE'
