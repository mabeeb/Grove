$ErrorActionPreference = 'Stop'
$base = 'C:\Users\HP\AppData\Local\Temp\claude\033cd65aefce309b\aff1ebb6-3b9a-476e-a7ef-72982d119e68\scratchpad'
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$root = Join-Path $base 'export\Workout App UI UX'
$proj = 'C:\Users\HP\Downloads\Workout App\Workout App Project'
python -I "$base\tools-export\export.py"
& powershell -NoProfile -ExecutionPolicy Bypass -File "$base\tools-export\shots.ps1"
Copy-Item (Join-Path $base 'export\print.html') (Join-Path $root 'print.html') -Force
$pdf = Join-Path $root 'Workout App UI UX.pdf'
$url = 'file:///' + ((Join-Path $root 'print.html') -replace '\\','/' -replace ' ','%20')
Start-Process -FilePath $edge -ArgumentList @('--headless=new','--disable-gpu','--no-first-run',"--user-data-dir=`"$base\export\edge-profile-0`"",'--no-pdf-header-footer','--virtual-time-budget=20000',"--print-to-pdf=`"$pdf`"","`"$url`"") -Wait -WindowStyle Hidden
Remove-Item (Join-Path $root 'print.html')
$zip = Join-Path $proj 'Workout App UI UX (12 Nov 2026).zip'
if (Test-Path $zip) { Remove-Item $zip }
Compress-Archive -Path $root -DestinationPath $zip -CompressionLevel Optimal
Copy-Item $pdf (Join-Path $proj 'Workout App UI UX (12 Nov 2026).pdf') -Force
"zip $([math]::Round((Get-Item $zip).Length/1MB,1)) MB, pdf $([math]::Round((Get-Item $pdf).Length/1MB,1)) MB, images $((Get-ChildItem (Join-Path $root 'images') -Filter *.png).Count)"
