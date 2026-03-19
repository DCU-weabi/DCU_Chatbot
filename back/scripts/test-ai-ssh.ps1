$ErrorActionPreference = "Stop"

$remoteHost = "203.250.33.83"
$remotePort = 32022
$remoteUser = "dohee0728"

Write-Host "Testing plain SSH login to the AI host..."
Write-Host "If prompted, enter the SSH password from the AI server owner."

ssh `
  -vv `
  -o ServerAliveInterval=30 `
  -o ServerAliveCountMax=3 `
  -o StrictHostKeyChecking=no `
  -p $remotePort `
  "${remoteUser}@${remoteHost}"
