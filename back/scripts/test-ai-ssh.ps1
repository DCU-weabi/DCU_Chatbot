$ErrorActionPreference = "Stop"

$remoteHost = "AI_SSH_HOST"
$remotePort = AI_SSH_PORT
$remoteUser = "AI_SSH_USER"

Write-Host "Testing plain SSH login to the AI host..."
Write-Host "If prompted, enter the SSH password from the AI server owner."

ssh `
  -vv `
  -o ServerAliveInterval=30 `
  -o ServerAliveCountMax=3 `
  -o StrictHostKeyChecking=no `
  -p $remotePort `
  "${remoteUser}@${remoteHost}"
