<#
  Packages dialogflow/agent/ into an importable Dialogflow ES agent archive.

  Two details Dialogflow is strict about:

    1. agent.json must sit at the ROOT of the zip, not inside a folder.
    2. Entry paths must use FORWARD slashes. Windows PowerShell 5.1's
       Compress-Archive writes "intents\x.json" with a backslash, which violates
       the ZIP spec (APPNOTE 4.4.17.1) and makes Java-based importers such as
       Dialogflow's read the whole thing as one oddly-named file instead of a
       folder. So we build the archive with System.IO.Compression and set the
       entry names ourselves.

  NOTE: keep this file ASCII-only. Windows PowerShell 5.1 reads .ps1 files as
  ANSI, so smart quotes / em dashes break parsing.

  Usage (from the dialogflow/ folder):
      .\build-agent-zip.ps1
  Output:
      dialogflow\weather-bot-agent.zip   <-- the file you email + import
#>

$ErrorActionPreference = "Stop"

$here   = Split-Path -Parent $MyInvocation.MyCommand.Path
$agent  = Join-Path $here "agent"
$outZip = Join-Path $here "weather-bot-agent.zip"

if (-not (Test-Path (Join-Path $agent "agent.json"))) {
    throw "agent/agent.json not found. Run this script from the dialogflow/ folder."
}

# Fail early on malformed JSON: a broken file makes Dialogflow reject the import
# with an unhelpful message, so validate before packaging.
$jsonFiles = Get-ChildItem -Path $agent -Recurse -Filter *.json
foreach ($f in $jsonFiles) {
    try {
        Get-Content $f.FullName -Raw -Encoding UTF8 | ConvertFrom-Json | Out-Null
    } catch {
        throw "Invalid JSON: $($f.FullName) => $($_.Exception.Message)"
    }
}
Write-Output "Validated $($jsonFiles.Count) JSON files."

# Warn if the webhook URL is still the placeholder. Not fatal: the URL can also
# be set in the Dialogflow console under Fulfillment after importing.
$agentJson = Get-Content (Join-Path $agent "agent.json") -Raw -Encoding UTF8 | ConvertFrom-Json
if ($agentJson.webhook.url -like "*REPLACE-WITH-YOUR-NGROK*") {
    Write-Warning "webhook.url is still the placeholder. Either edit agent/agent.json first, or set it in the Dialogflow console under Fulfillment after importing."
}

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

if (Test-Path $outZip) { Remove-Item $outZip -Force }

$agentRoot = (Resolve-Path $agent).Path.TrimEnd('\')
$zip = [System.IO.Compression.ZipFile]::Open($outZip, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($f in (Get-ChildItem -Path $agent -Recurse -File | Sort-Object FullName)) {
        # Path relative to agent/, with forward slashes.
        $entryName = $f.FullName.Substring($agentRoot.Length + 1).Replace('\', '/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zip, $f.FullName, $entryName,
            [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
        Write-Output "  + $entryName"
    }
} finally {
    $zip.Dispose()
}

$size = [math]::Round((Get-Item $outZip).Length / 1KB, 1)
Write-Output "Created $outZip ($size KB)"
Write-Output "Import it at: Dialogflow ES console -> Settings (gear) -> Export and Import -> RESTORE FROM ZIP"
