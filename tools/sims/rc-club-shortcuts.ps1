# Marks the RC Club sims on a club sim PC (2026-12-07): copies the red-bordered RC Club icons to
# C:\ProgramData\BrophyRC\icons, then gives the PicaSim and RC Simulation 2.0 desktop shortcuts those icons
# and an "RC Club - " name, so they stand apart from the FPV Club sims. Safe to run again.
$ErrorActionPreference = 'Continue'
$here  = Split-Path -Parent $MyInvocation.MyCommand.Path
$dest  = Join-Path $env:ProgramData 'BrophyRC\icons'
New-Item -ItemType Directory -Force $dest | Out-Null
Copy-Item (Join-Path $here 'RC-Club-*.ico') $dest -Force
$icons = @{ 'picasim' = (Join-Path $dest 'RC-Club-PicaSim.ico'); 'rc simulation' = (Join-Path $dest 'RC-Club-RC-Simulation.ico') }
$sh = New-Object -ComObject WScript.Shell
$log = @()
foreach ($desk in @([Environment]::GetFolderPath('Desktop'), (Join-Path $env:PUBLIC 'Desktop'))) {
  foreach ($f in Get-ChildItem $desk -File -EA 0 | Where-Object { $_.Extension -in '.lnk', '.url' }) {
    $key = $icons.Keys | Where-Object { $f.BaseName.ToLower().Contains($_) } | Select-Object -First 1
    if (-not $key) { continue }
    $ico = $icons[$key]
    if ($f.Extension -eq '.lnk') {
      $l = $sh.CreateShortcut($f.FullName); $l.IconLocation = "$ico,0"; $l.Save()
    } else {
      $t = Get-Content $f.FullName
      $t = ($t | Where-Object { $_ -notmatch '^IconFile=' -and $_ -notmatch '^IconIndex=' }) + "IconFile=$ico" + 'IconIndex=0'
      Set-Content $f.FullName $t -Encoding ASCII
    }
    $name = $f.Name
    if (-not $name.StartsWith('RC Club - ')) { $name = 'RC Club - ' + $name; Rename-Item $f.FullName $name -Force }
    $log += "marked: $desk\$name"
  }
}
if (-not $log) { $log = @('no PicaSim or RC Simulation shortcut found on the desktops') }
Start-Process ie4uinit.exe -ArgumentList '-show' -EA 0
$log | Out-File (Join-Path $here 'rc-club-shortcuts.log') -Encoding utf8
$log
