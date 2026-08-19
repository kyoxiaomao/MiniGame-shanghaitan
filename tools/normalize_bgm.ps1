param(
    # 音频文件搜索位置(相对本脚本)
    [string[]]$Include = @(),
    # 目标响度 LUFS
    [double]$TargetI = -16,
    # 真峰值上限 dBTP(mp3 重编码有过冲, 需比最终断言留出余量)
    [double]$TargetTp = -3.0,
    # 响度范围目标
    [double]$TargetLra = 11,
    # 是否跳过备份(已有当日备份时)
    [switch]$SkipBackup
)

$ffmpeg = "C:\Users\kyoxi\AppData\Local\Microsoft\WinGet\Links\ffmpeg.exe"
if (-not (Test-Path $ffmpeg)) { $ffmpeg = (Get-Command ffmpeg -ErrorAction SilentlyContinue).Source }
if (-not $ffmpeg) { Write-Error "找不到 ffmpeg"; exit 1 }

$root = Split-Path -Parent $PSScriptRoot
$targets = @(Get-Item (Join-Path $root "assets\resources\audio\bgm_title.mp3"))
$targets += Get-ChildItem (Join-Path $root "assets\bundles\chapter01\audio") -Filter "*.mp3" | Sort-Object Name
if ($Include.Count -gt 0) { $targets = $targets | Where-Object { $Include -contains $_.Name } }
Write-Host ("待处理 {0} 首, 目标 {1} LUFS / TP {2}" -f $targets.Count, $TargetI, $TargetTp)

if (-not $SkipBackup) {
    $backup = Join-Path $PSScriptRoot ("bgm_backup_{0}" -f (Get-Date -Format "yyyyMMdd"))
    if (Test-Path $backup) {
        Write-Warning "备份目录已存在: $backup (如确认无需再备份, 加 -SkipBackup 重新运行)"
        exit 1
    }
    New-Item -ItemType Directory -Path $backup | Out-Null
    foreach ($f in $targets) { Copy-Item $f.FullName (Join-Path $backup $f.Name) }
    Write-Host "已备份到 $backup"
}

function Measure-Loudness([string]$file) {
    $out = & $ffmpeg -hide_banner -nostats -i $file -af "loudnorm=I=$TargetI`:TP=$TargetTp`:LRA=$TargetLra`:print_format=json" -f null - 2>&1 | Out-String
    $i  = [regex]::Match($out, '"input_i" :\s*"([-0-9.]+)"').Groups[1].Value
    $tp = [regex]::Match($out, '"input_tp" :\s*"([-0-9.]+)"').Groups[1].Value
    $lra = [regex]::Match($out, '"input_lra" :\s*"([-0-9.]+)"').Groups[1].Value
    $thr = [regex]::Match($out, '"input_thresh" :\s*"([-0-9.]+)"').Groups[1].Value
    $off = [regex]::Match($out, '"target_offset" :\s*"([-0-9.]+)"').Groups[1].Value
    if (-not $i -or -not $thr) { throw "loudnorm 测量失败: $file" }
    [pscustomobject]@{ I = $i; TP = $tp; LRA = $lra; Thresh = $thr; Offset = $off }
}

$before = @()
$failed = @()

foreach ($f in $targets) {
    $name = $f.Name
    $m = Measure-Loudness $f.FullName
    $before += [pscustomobject]@{ Name = $name; LUFS = [double]$m.I; TP = [double]$m.TP }
    Write-Host ("[measure] {0,-22} {1,8} LUFS" -f $name, $m.I)

    $tmp = Join-Path $env:TEMP ("norm_" + $name)
    $af = "loudnorm=I=$TargetI`:TP=$TargetTp`:LRA=$TargetLra`:measured_I=$($m.I):measured_TP=$($m.TP):measured_LRA=$($m.LRA):measured_thresh=$($m.Thresh):offset=$($m.Offset):linear=true"
    & $ffmpeg -y -hide_banner -loglevel error -i $f.FullName -af $af -ac 1 -ar 44100 -c:a libmp3lame -b:a 64k $tmp
    if ($LASTEXITCODE -ne 0) { Write-Warning "[FAILED] $name 转码失败, 跳过"; $failed += $name; continue }
    Move-Item $tmp $f.FullName -Force
}

Write-Host "`n===== 复扫验证(断言 |LUFS+16|<=1.0 且 TP<=-1.0) ====="
$bad = @()
$after = @()
foreach ($f in $targets) {
    if ($failed -contains $f.Name) { continue }
    $m = Measure-Loudness $f.FullName
    $lufs = [double]$m.I; $tp = [double]$m.TP
    $after += [pscustomobject]@{ Name = $f.Name; LUFS = $lufs; TP = $tp }
    $ok = ([math]::Abs($lufs - $TargetI) -le 1.0) -and ($tp -le -1.0)
    Write-Host ("{0} {1,-22} {2,8} LUFS  TP {3,7}" -f ($(if ($ok) {'OK  '} else {'FAIL'})), $f.Name, $lufs, $tp)
    if (-not $ok) { $bad += $f.Name }
}

if ($failed.Count -gt 0 -or $bad.Count -gt 0) {
    Write-Host "`n失败: $($failed + $bad | Select-Object -Unique)  可从备份目录还原后单独重试"
    exit 1
}
Write-Host "`n全部通过"
