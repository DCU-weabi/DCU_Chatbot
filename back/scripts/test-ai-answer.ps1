$ErrorActionPreference = "Stop"

$answerUrl = "http://127.0.0.1:8000/answer"
$body = @{
  query = "수강신청 기간 알려줘"
  top_k = 5
} | ConvertTo-Json

Write-Host "Testing AI answer endpoint at $answerUrl ..."

try {
  $response = Invoke-WebRequest `
    -UseBasicParsing `
    -Uri $answerUrl `
    -Method POST `
    -ContentType "application/json" `
    -Body $body `
    -TimeoutSec 20

  Write-Host $response.Content
} catch {
  Write-Error $_.Exception.Message
  exit 1
}
