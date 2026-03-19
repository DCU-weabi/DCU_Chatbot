$ErrorActionPreference = "Stop"

$healthUrl = "http://127.0.0.1:8000/health"

Write-Host "Checking AI health at $healthUrl ..."

try {
  $response = Invoke-WebRequest -UseBasicParsing $healthUrl -TimeoutSec 5
  Write-Host $response.Content
} catch {
  Write-Error $_.Exception.Message
  exit 1
}
