# AI 서버 SSH 접속 정보를 back/.env 에서 읽어 오는 공통 스크립트.
# 접속 정보(IP, 포트, 계정, 경로)는 저장소에 커밋하지 않고 .env 에만 둔다.

$envFile = Join-Path $PSScriptRoot "..\.env"

if (Test-Path $envFile) {
  Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq "" -or $line.StartsWith("#")) { return }

    $eq = $line.IndexOf("=")
    if ($eq -lt 1) { return }

    $key = $line.Substring(0, $eq).Trim()
    $value = $line.Substring($eq + 1).Trim().Trim('"').Trim("'")

    if ($key -like "AI_SSH_*" -and -not [Environment]::GetEnvironmentVariable($key)) {
      [Environment]::SetEnvironmentVariable($key, $value, "Process")
    }
  }
}

function Get-RequiredEnv([string]$name) {
  $value = [Environment]::GetEnvironmentVariable($name)
  if ([string]::IsNullOrWhiteSpace($value)) {
    throw "$name is missing. Set it in back/.env (see back/.env.example)."
  }
  return $value
}

$remoteHost = Get-RequiredEnv "AI_SSH_HOST"
$remotePort = Get-RequiredEnv "AI_SSH_PORT"
$remoteUser = Get-RequiredEnv "AI_SSH_USER"
