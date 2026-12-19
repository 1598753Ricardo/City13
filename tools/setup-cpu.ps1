# Optional Windows x64 dependency. Uses only this project's directory.
$ErrorActionPreference = 'Stop'
$root = Join-Path (Split-Path -Parent $PSScriptRoot) '.runtime'
New-Item -ItemType Directory -Path $root -Force | Out-Null
$filename = 'llama-b13526-bin-win-cpu-x64.zip'
$archive = Join-Path $root $filename
if (-not (Test-Path -LiteralPath $archive)) {
    Invoke-WebRequest -Uri "https://github.com/ggml-org/llama.cpp/releases/download/b13526/$filename" -OutFile $archive
}
$expected = '143ba3c139075cff930f65b2a8a042e4fdfbb1494df7d594e785d2d8a5477be2'
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $archive).Hash -ne $expected) {throw 'Unexpected checksum'}
$target = Join-Path $root 'cpu'
if (Test-Path -LiteralPath (Join-Path $target 'llama-completion.exe')) {
    Write-Output 'Runtime already present.'
} else {
    Expand-Archive -LiteralPath $archive -DestinationPath $target
    Write-Output 'CPU runtime ready. The Qwen3 4B model must already be installed separately.'
}
