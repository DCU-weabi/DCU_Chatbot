$ErrorActionPreference = "Stop"

$answerUrl = "http://127.0.0.1:8000/answer"
$body = @{
  query = "test"
  top_k = 8
  answer_language = "auto"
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
