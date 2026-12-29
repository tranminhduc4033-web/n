@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$root = (Get-Location).Path;" ^
  "$utf8 = [System.Text.UTF8Encoding]::new($false);" ^
  "$modes = @();" ^
  "if (Test-Path 'js\modes') { $modes = Get-ChildItem 'js\modes' -Directory | Where-Object { $_.Name -notlike '_*' } };" ^
  "Write-Host '=== CHON GOI CODE CAN XUAT CHO AI ===' -ForegroundColor Cyan;" ^
  "Write-Host '  [1] Core Engine (js\core + CORE_API.md)';" ^
  "Write-Host '  [2] UI & Menu (js\ui + CORE_API.md)';" ^
  "Write-Host '  [3] Content Plugins (js\content + registry.js + CORE_API.md)';" ^
  "Write-Host '  [4] Chi 1 nhom Content (weapons / armors / skills / gods)';" ^
  "$idx = 5;" ^
  "foreach ($m in $modes) { Write-Host ('  [' + $idx + '] Mode: ' + $m.Name + ' (js\modes\' + $m.Name + ' + CORE_API.md)'); $idx++ };" ^
  "Write-Host '  [0] Full Project (tat ca)';" ^
  "$pick = Read-Host 'Nhap so';" ^
  "$list = [System.Collections.Generic.List[string]]::new();" ^
  "$outName = 'bundle_export.txt';" ^
  "if (Test-Path 'CORE_API.md') { $list.Add((Resolve-Path 'CORE_API.md').Path) };" ^
  "if ($pick -eq '1') {" ^
  "  $outName = 'bundle_core.txt';" ^
  "  Get-ChildItem 'js\core' -Recurse -File | ForEach-Object { $list.Add($_.FullName) };" ^
  "} elseif ($pick -eq '2') {" ^
  "  $outName = 'bundle_ui.txt';" ^
  "  if (Test-Path 'js\core\mode_manager.js') { $list.Add((Resolve-Path 'js\core\mode_manager.js').Path) };" ^
  "  Get-ChildItem 'js\ui' -Recurse -File | ForEach-Object { $list.Add($_.FullName) };" ^
  "} elseif ($pick -eq '3') {" ^
  "  $outName = 'bundle_content.txt';" ^
  "  if (Test-Path 'js\registry.js') { $list.Add((Resolve-Path 'js\registry.js').Path) };" ^
  "  Get-ChildItem 'js\content' -Recurse -File | ForEach-Object { $list.Add($_.FullName) };" ^
  "} elseif ($pick -eq '4') {" ^
  "  $sub = Read-Host 'Nhap ten thu muc con (weapons / armors / skills / gods)';" ^
  "  $outName = 'bundle_content_' + $sub + '.txt';" ^
  "  if (Test-Path 'js\registry.js') { $list.Add((Resolve-Path 'js\registry.js').Path) };" ^
  "  if (Test-Path ('js\content\' + $sub)) { Get-ChildItem ('js\content\' + $sub) -Recurse -File | ForEach-Object { $list.Add($_.FullName) } };" ^
  "} elseif ($pick -eq '0') {" ^
  "  $outName = 'full_code.txt';" ^
  "  if (Test-Path 'index.html') { $list.Add((Resolve-Path 'index.html').Path) };" ^
  "  Get-ChildItem 'js' -Recurse -File | ForEach-Object { $list.Add($_.FullName) };" ^
  "} else {" ^
  "  $mi = [int]$pick - 5;" ^
  "  if ($mi -ge 0 -and $mi -lt $modes.Count) {" ^
  "    $mName = $modes[$mi].Name;" ^
  "    $outName = 'bundle_mode_' + $mName + '.txt';" ^
  "    if (Test-Path 'js\core\mode_manager.js') { $list.Add((Resolve-Path 'js\core\mode_manager.js').Path) };" ^
  "    if (Test-Path 'js\registry.js') { $list.Add((Resolve-Path 'js\registry.js').Path) };" ^
  "    Get-ChildItem $modes[$mi].FullName -Recurse -File | ForEach-Object { $list.Add($_.FullName) };" ^
  "  } else { Write-Host 'Lua chon khong hop le!' -ForegroundColor Red; exit 1 }" ^
  "};" ^
  "$sb = [System.Text.StringBuilder]::new();" ^
  "foreach ($f in ($list | Select-Object -Unique)) {" ^
  "  [void]$sb.AppendLine('===== FILE: ' + $f + ' =====');" ^
  "  [void]$sb.AppendLine([System.IO.File]::ReadAllText($f, $utf8));" ^
  "};" ^
  "$outPath = Join-Path $root $outName;" ^
  "[System.IO.File]::WriteAllText($outPath, $sb.ToString(), $utf8);" ^
  "Write-Host ('Xong! Da tao file: ' + $outName + ' (' + $list.Count + ' files)') -ForegroundColor Green;"
pause