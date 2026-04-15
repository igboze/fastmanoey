param(
  [string]$BaseUrl = "http://localhost:3000",
  [string]$Recipient = "",
  [string]$BankId = "",
  [string]$AccountNumber = "",
  [string]$Mint = "",
  [double]$Amount = 0,
  [string]$Currency = "NGN",
  [string]$Chain = "SOLANA"
)

$ErrorActionPreference = "Stop"

function Invoke-Api {
  param(
    [Parameter(Mandatory = $true)][string]$Path,
    [Parameter(Mandatory = $true)][hashtable]$Body
  )

  return Invoke-RestMethod `
    -Method Post `
    -Uri "$BaseUrl$Path" `
    -ContentType "application/json" `
    -Body ($Body | ConvertTo-Json -Depth 10)
}

Write-Host "=== PAJ Off-ramp Smoke Test ===" -ForegroundColor Cyan
Write-Host "Base URL: $BaseUrl"

if ([string]::IsNullOrWhiteSpace($Recipient)) {
  $Recipient = Read-Host "Enter recipient (email or phone)"
}

if ([string]::IsNullOrWhiteSpace($Recipient)) {
  throw "Recipient is required."
}

Write-Host ""
Write-Host "1) Initiating session..."
$initiate = Invoke-Api -Path "/api/paj/session/initiate" -Body @{
  recipient = $Recipient
}
Write-Host "OTP sent."

$Otp = Read-Host "Enter OTP received"
if ([string]::IsNullOrWhiteSpace($Otp)) {
  throw "OTP is required."
}

Write-Host ""
Write-Host "2) Verifying session..."
$verify = Invoke-Api -Path "/api/paj/session/verify" -Body @{
  recipient = $Recipient
  otp = $Otp
}

$sessionToken = $verify.token
if ([string]::IsNullOrWhiteSpace($sessionToken)) {
  throw "Session token was not returned."
}
Write-Host "Session verified."

Write-Host ""
Write-Host "3) Fetching banks..."
$banksResponse = Invoke-Api -Path "/api/paj/offramp/banks" -Body @{
  sessionToken = $sessionToken
}
$banks = @($banksResponse.banks)

if ($banks.Count -eq 0) {
  throw "No banks returned from API."
}

if ([string]::IsNullOrWhiteSpace($BankId)) {
  Write-Host "Available banks (first 10):"
  $banks | Select-Object -First 10 | ForEach-Object {
    Write-Host " - $($_.id) : $($_.name)"
  }
  $BankId = Read-Host "Enter bank id"
}

if ([string]::IsNullOrWhiteSpace($AccountNumber)) {
  $AccountNumber = Read-Host "Enter account number"
}

if ([string]::IsNullOrWhiteSpace($Mint)) {
  $Mint = Read-Host "Enter token mint address"
}

if ($Amount -le 0) {
  $amountInput = Read-Host "Enter trade amount (number)"
  [double]::TryParse($amountInput, [ref]$Amount) | Out-Null
}

if ($Amount -le 0) {
  throw "A valid Amount is required."
}

Write-Host ""
Write-Host "4) Resolving bank account..."
$resolved = Invoke-Api -Path "/api/paj/offramp/resolve-account" -Body @{
  sessionToken = $sessionToken
  bankId = $BankId
  accountNumber = $AccountNumber
}

Write-Host "Resolved account: $($resolved.accountName)"
Write-Host "Resolved bank: $($resolved.bank.name)"

Write-Host ""
Write-Host "5) Creating off-ramp order (1% fee applied server-side)..."
$orderResponse = Invoke-Api -Path "/api/paj/offramp/order" -Body @{
  sessionToken = $sessionToken
  bankId = $BankId
  accountNumber = $AccountNumber
  currency = $Currency
  amount = $Amount
  mint = $Mint
  chain = $Chain
  description = "smoke-test"
}

Write-Host ""
Write-Host "=== Smoke Test Result ===" -ForegroundColor Green
$orderResponse | ConvertTo-Json -Depth 10
