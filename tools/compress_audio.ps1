# 音频压缩脚本: 将音乐压缩后输出到 assets/resources/audio/, 用于控制微信小游戏主包体积
# 用法示例:
#   .\compress_audio.ps1 -Source "C:\music\bgm_title.mp3"
#   .\compress_audio.ps1 -Source "C:\music\xxx.mp3" -Bitrate 48k -TrimSeconds 60
param(
    [Parameter(Mandatory = $true)][string]$Source,
    [string]$Name = "bgm_title.mp3",
    [string]$Bitrate = "64k",
    [int]$SampleRate = 44100,
    [int]$TrimSeconds = 0,
    # 默认输出主包 resources/audio; 章节音频传 bundles/chapterXX/audio
    [string]$OutDir = "resources\audio"
)

$ErrorActionPreference = "Stop"

# TRAE 自带的 ffmpeg 是精简版(无 libmp3lame), 优先用 winget 安装的完整版
function Resolve-Tool([string]$exe) {
    $candidates = @(
        "C:\Users\kyoxi\AppData\Local\Microsoft\WinGet\Links\$exe"
    )
    $path = (Get-Command $exe -ErrorAction SilentlyContinue).Source
    if ($path) { $candidates += $path }
    foreach ($c in $candidates) {
        if ($c -and (Test-Path $c)) { return $c }
    }
    throw "找不到可用的 $exe, 请先安装完整版 ffmpeg (winget install ffmpeg)"
}

$ffmpeg = Resolve-Tool "ffmpeg.exe"
$ffprobe = Resolve-Tool "ffprobe.exe"

if (-not (Test-Path $Source)) { throw "输入文件不存在: $Source" }

$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path (Join-Path $root "assets") $OutDir
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$out = Join-Path $outDir $Name

$srcDuration = & $ffprobe -v error -show_entries format=duration -of csv=p=0 $Source
$srcSize = (Get-Item $Source).Length / 1MB
Write-Host ("源文件: {0:N2} MB, 时长 {1:N1} 秒" -f $srcSize, [double]$srcDuration)

$trimArg = @()
if ($TrimSeconds -gt 0) { $trimArg = @("-t", "$TrimSeconds") }

# 单声道 + 指定码率: BGM 在手机外放场景下立体声收益极低, 省一半体积
& $ffmpeg -y -hide_banner -loglevel error -i $Source -vn -ac 1 -ar $SampleRate -c:a libmp3lame -b:a $Bitrate @trimArg $out
if ($LASTEXITCODE -ne 0) { throw "ffmpeg 压缩失败" }

$outSize = (Get-Item $out).Length / 1MB
Write-Host ("输出: {0}  {1:N2} MB (码率 {2}, 单声道)" -f $out, $outSize, $Bitrate) -ForegroundColor Green
