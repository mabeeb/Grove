$ErrorActionPreference = 'Stop'
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$base = 'C:\Users\HP\AppData\Local\Temp\claude\033cd65aefce309b\aff1ebb6-3b9a-476e-a7ef-72982d119e68\scratchpad\export'
$root = Join-Path $base 'Workout App UI UX'
$list = Get-Content (Join-Path $base 'shots.txt') | ForEach-Object { $a = $_ -split '\|'; [pscustomobject]@{ n = $a[0]; w = $a[1]; h = $a[2] } }
$lanes = 6
$running = @{}
$i = 0
foreach ($s in $list) {
  while ($running.Count -ge $lanes) {
    foreach ($k in @($running.Keys)) { if ($running[$k].HasExited) { $running.Remove($k) } }
    Start-Sleep -Milliseconds 200
  }
  $lane = 0; while ($running.ContainsKey($lane)) { $lane++ }
  $prof = Join-Path $base "edge-profile-$lane"
  $out = Join-Path $root "images\$($s.n).png"
  $url = 'file:///' + ((Join-Path $root "screens\$($s.n).html") -replace '\\','/' -replace ' ','%20') + '?shot=1'
  $args = @('--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run','--no-default-browser-check',"--user-data-dir=`"$prof`"","--window-size=$($s.w),$($s.h)",'--virtual-time-budget=4000',"--screenshot=`"$out`"","`"$url`"")
  $running[$lane] = Start-Process -FilePath $edge -ArgumentList $args -PassThru -WindowStyle Hidden
  $i++
}
while ($running.Count -gt 0) { foreach ($k in @($running.Keys)) { if ($running[$k].HasExited) { $running.Remove($k) } }; Start-Sleep -Milliseconds 200 }
$missing = $list | Where-Object { -not (Test-Path (Join-Path $root "images\$($_.n).png")) }
"started $i, images $((Get-ChildItem (Join-Path $root 'images') -Filter *.png).Count), missing: $(($missing | ForEach-Object n) -join ', ')"
