$ErrorActionPreference = "Stop"

$remoteHost = "AI_SSH_HOST"
$remotePort = AI_SSH_PORT
$remoteUser = "AI_SSH_USER"
$remoteWorkDir = "AI_SSH_WORKDIR/final_train"
$remoteRunScript = "AI_SSH_WORKDIR/final_train/run_weabi_api_v2.sh"

Write-Host "Starting the v2 AI API on the remote server..."
Write-Host "Remote workdir: $remoteWorkDir"
Write-Host "Remote script:  $remoteRunScript"
Write-Host ""
Write-Host "Keep this session open while the API is running."
Write-Host "If prompted, enter the SSH password from the AI server owner."

ssh `
  -t `
  -o ServerAliveInterval=30 `
  -o ServerAliveCountMax=3 `
  -o StrictHostKeyChecking=no `
  -p $remotePort `
  "${remoteUser}@${remoteHost}" `
  "cd $remoteWorkDir && bash $remoteRunScript"
