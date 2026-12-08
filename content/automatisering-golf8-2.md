---
id: powershell-dsc-desired-state-configuration-concept
title: PowerShell DSC (Desired State Configuration) concept en werking
category: automatisering
subcategory: PowerShell
description: Uitleg over declaratief configuratiebeheer met PowerShell Desired State Configuration, de Local Configuration Manager en MOF-bestanden.
kind: concept
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gevorderd
tech: [PowerShell, Windows]
tags: [PowerShell, DSC, Desired State Configuration, LCM, MOF, declaratief beheer, idempotentie, configuratiebeheer, configuration drift, Windows Server]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-basis, powershell-modules-psgallery-profiel, powershell-scriptanalyzer-codekwaliteit, powershell-transcriptie-centrale-scriptlogs]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met PowerShell Desired State Configuration (DSC) beschrijf je de gewenste eindstatus van een Windows-server in plaats van elke losse beheeractie uit te schrijven. Hiermee voorkom je configuratieverloop (configuration drift) en houd je meerdere servers aantoonbaar gelijk.

## Declaratief beheer en kernonderdelen

Bij traditionele imperatieve scripts schrijf je stap voor stap wat er moet gebeuren. Als een server al deels is ingericht, kan een tweede run fouten veroorzaken. DSC werkt declaratief en idempotent: je legt vast wat de gewenste staat is (`Ensure = 'Present'`) en de engine controleert zelf of een wijziging nog nodig is.

| Onderdeel | Functie |
| --- | --- |
| Configuration-blok | PowerShell-syntax waarmee je resources en gewenste instellingen beschrijft |
| MOF-bestand | Gecompileerd Managed Object Format-bestand met de concrete configuratie per node |
| DSC Resource | Module die een onderdeel toetst en afdwingt, zoals `WindowsFeature`, `Service` of `File` |
| LCM | Local Configuration Manager op de doelserver die de configuratie toepast en bewaakt |
| Push-model | Beheerder duwt het MOF-bestand handmatig naar een of meer nodes via WinRM |
| Pull-model | Nodes halen zelf periodiek configuraties en modules op van een centrale pull-server |

De LCM kent drie belangrijke modi voor `ConfigurationMode`: `ApplyOnly` (eenmalig toepassen), `ApplyAndMonitor` (toepassen en afwijkingen alleen rapporteren) en `ApplyAndAutoCorrect` (afwijkingen automatisch herstellen). In Windows PowerShell 5.1 is de LCM standaard ingebouwd via `PSDesiredStateConfiguration` 1.1; in PowerShell 7 wordt DSC voornamelijk ingezet via `PSDesiredStateConfiguration` v2, Azure Machine Configuration of Microsoft DSC v3.

## Huidige LCM-instellingen bekijken

```powershell safe admin
Get-DscLocalConfigurationManager |
    Select-Object ConfigurationMode, RefreshMode, ConfigurationModeFrequencyMins, RebootNodeIfNeeded
```

## Configuratie schrijven, compileren en toepassen

Het onderstaande script definieert een basisconfiguratie voor een webserver, compileert deze naar een MOF-bestand en past de configuratie toe op de lokale server.

```powershell change admin
Configuration BasisWebServer {
    Import-DscResource -ModuleName PSDesiredStateConfiguration

    Node 'localhost' {
        WindowsFeature WebServerRole {
            Ensure = 'Present'
            Name   = 'Web-Server'
        }

        Service W3SvcRunning {
            Name        = 'W3SVC'
            StartupType = 'Automatic'
            State       = 'Running'
            DependsOn   = '[WindowsFeature]WebServerRole'
        }
    }
}

BasisWebServer -OutputPath 'C:\DSC\BasisWebServer'
Start-DscConfiguration -Path 'C:\DSC\BasisWebServer' -Wait -Verbose -Force
```

## Voorbeeld

```text output
VERBOSE: Perform operation 'Invoke CimMethod' with following parameters, ''methodName' = SendConfigurationApply...'
VERBOSE: [SRV-WEB01]: LCM:  [ Start  Set      ]
VERBOSE: [SRV-WEB01]: LCM:  [ Start  Resource ]  [[WindowsFeature]WebServerRole]
VERBOSE: [SRV-WEB01]: LCM:  [ End    Test     ]  [[WindowsFeature]WebServerRole]  in 1.4200 seconds.
VERBOSE: [SRV-WEB01]: LCM:  [ End    Set      ]  [[Service]W3SvcRunning]  in 0.3100 seconds.
VERBOSE: Operation 'Invoke CimMethod' complete.
```

## Veelvoorkomende fouten

- **WinRM niet ingeschakeld**: DSC gebruikt CIM over WinRM, ook voor `localhost`. Draai eerst `Enable-PSRemoting -Force` met administratorrechten.
- **Ontbrekende DSC-module op de doelnode**: Een resource uit een externe module werkt pas als dezelfde moduleversie ook op de doelserver is geïnstalleerd.
- **Verkeerde PowerShell-versie**: `Start-DscConfiguration` en de klassieke LCM werken native in Windows PowerShell 5.1; gebruik geen PowerShell 7-sessie voor 5.1-LCM-push zonder compatibiliteitslaag.
- **Wachtwoorden in platte tekst in MOF**: Sla nooit onversleutelde credentials op; gebruik certificaten (`PSDscAllowPlainTextPassword` uitlaten) voor versleuteling.

## Controle achteraf

```powershell safe admin
Test-DscConfiguration -Detailed | Select-Object InDesiredState, ResourcesInDesiredState, ResourcesNotInDesiredState
Get-DscConfigurationStatus | Select-Object Status, StartDate, Type, Mode
```

---
id: powershell-scriptanalyzer-codekwaliteit
title: PowerShell PSScriptAnalyzer voor codekwaliteit en linting
category: automatisering
subcategory: PowerShell
description: Statische code-analyse en opmaakcontrole op PowerShell-scripts uitvoeren met PSScriptAnalyzer en eigen regelsets.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows]
tags: [PowerShell, PSScriptAnalyzer, linting, codekwaliteit, static analysis, Invoke-ScriptAnalyzer, Invoke-Formatter, best practices, CI CD, scriptbeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-basis, powershell-modules-psgallery-profiel, powershell-transcriptie-centrale-scriptlogs, powershell-dsc-desired-state-configuration-concept]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `PSScriptAnalyzer` controleer je PowerShell-scripts automatisch op fouten, onveilige patronen en afwijkingen van best practices voordat ze in productie draaien. Zo voorkom je slordige aliassen, wachtwoorden in platte tekst en onleesbare beheerscripts.

## Ernstniveaus en belangrijke regels

`PSScriptAnalyzer` analyseert scripts statisch zonder ze uit te voeren. De bevindingen worden ingedeeld in drie ernstniveaus (`Error`, `Warning`, `Information`).

| Regelnaam | Ernst | Wat de regel controleert |
| --- | --- | --- |
| `PSAvoidUsingPlainTextForPassword` | Warning | Voorkomt parameters met wachtwoordnaam als gewone `[string]` |
| `PSAvoidUsingCmdletAliases` | Warning | Signaleert korte aliassen zoals `gci`, `%` of `?` in scripts |
| `PSUseApprovedVerbs` | Warning | Controleert of functienamen goedgekeurde PowerShell-werkwoorden gebruiken |
| `PSAvoidUsingWriteHost` | Warning | Waarschuwt tegen `Write-Host` waar pipeline-uitvoer of `Write-Verbose` beter is |
| `PSUseDeclaredVarsMoreThanAssignments` | Warning | Spoor ongebruikte variabelen en typfouten in variabelenamen op |

## Installeren en scripts controleren

Installeer de module eenmalig voor de huidige gebruiker en voer daarna een recursieve controle uit op je scriptmap.

```powershell change
Install-Module -Name PSScriptAnalyzer -Scope CurrentUser -Force
```

```powershell safe
Invoke-ScriptAnalyzer -Path 'C:\Scripts' -Recurse -Severity Error, Warning |
    Select-Object ScriptName, Line, Severity, RuleName, Message |
    Format-Table -AutoSize
```

## Eigen regelset en automatische opmaak

Voor een beheerteam leg je afspraken vast in een `PSScriptAnalyzerSettings.psd1`-bestand. Daarmee dwing je dezelfde stijl af in VS Code en in geautomatiseerde controles.

```powershell change
@'
@{
    Severity     = @('Error', 'Warning')
    ExcludeRules = @('PSAvoidUsingWriteHost')
    Rules        = @{
        PSPlaceOpenBrace = @{
            Enable             = $true
            OnSameLine         = $true
            NewLineAfter       = $true
            IgnoreOneLineBlock = $true
        }
        PSUseConsistentIndentation = @{
            Enable          = $true
            IndentationSize = 4
        }
    }
}
'@ | Set-Content -Path 'C:\Scripts\PSScriptAnalyzerSettings.psd1' -Encoding UTF8
```

```powershell safe
$resultaten = Invoke-ScriptAnalyzer -Path 'C:\Scripts' -Recurse -Settings 'C:\Scripts\PSScriptAnalyzerSettings.psd1'
if ($resultaten) {
    $resultaten | Format-Table ScriptName, Line, RuleName, Message -AutoSize
    exit 1
}
```

Met `Invoke-Formatter` kun je de inspringing en accolades van een script automatisch laten opschonen op basis van dezelfde instellingen.

```powershell safe
$bron = Get-Content -Path 'C:\Scripts\Backup-Server.ps1' -Raw
Invoke-Formatter -ScriptDefinition $bron -Settings 'C:\Scripts\PSScriptAnalyzerSettings.psd1'
```

## Voorbeeld

```text output
ScriptName        Line Severity RuleName                         Message
----------        ---- -------- --------                         -------
Backup-Server.ps1   12 Warning  PSAvoidUsingCmdletAliases        'gci' is an alias of 'Get-ChildItem'.
Backup-Server.ps1   19 Warning  PSAvoidUsingPlainTextForPassword Parameter '$Password' should use SecureString.
```

## Veelvoorkomende fouten

- **Regels blind onderdrukken**: Gebruik `[Diagnostics.CodeAnalysis.SuppressMessageAttribute()]` alleen per specifieke functie met duidelijke reden, niet projectbreed voor beveiligingsregels.
- **Onvolledige settings-map**: Als je `-Settings` een ongeldig pad meegeeft, mislukt de analyse met een foutmelding over het ontbreken van het `.psd1`-bestand.
- **Oude moduleversie**: Een verouderde `PSScriptAnalyzer` kent nieuwere PowerShell 7-syntax niet goed en kan onterechte parsefouten geven. Werk de module bij met `Update-Module`.

## Controle achteraf

```powershell safe
Get-Module -ListAvailable PSScriptAnalyzer | Select-Object Name, Version
Invoke-ScriptAnalyzer -Path 'C:\Scripts' -Recurse -Severity Error
```

---
id: powershell-restmethod-oauth-bearer-tokens
title: PowerShell Invoke-RestMethod met OAuth 2.0 Bearer-tokens
category: automatisering
subcategory: PowerShell
description: Veilig OAuth 2.0 Bearer-tokens ophalen, meesturen, vernieuwen en fouten zoals rate-limiting afhandelen met Invoke-RestMethod.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gevorderd
tech: [PowerShell, Windows]
tags: [PowerShell, Invoke-RestMethod, OAuth 2.0, Bearer token, REST API, Microsoft Graph, Entra ID, client credentials, paginering, rate limiting]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-rest-json, powershell-secrets-credentials, powershell-logging-transcript-functies, powershell-transcriptie-centrale-scriptlogs]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel moderne cloud- en beheer-API's vereisen authenticatie via OAuth 2.0 met een kortlevend Bearer-token. In deze procedure haal je een toegangstoken op via de Client Credentials-flow, stuur je het veilig mee met `Invoke-RestMethod` en vang je paginering en verloop netjes op.

## Overzicht OAuth 2.0 Client Credentials-flow

Voor niet-interactieve beheerscripts gebruik je een app-registratie met een `client_id` en `client_secret` (of certificaat). Je wisselt deze eenmalig in bij het token-endpoint voor een `access_token`.

| Parameter | Waarde / betekenis |
| --- | --- |
| `grant_type` | `client_credentials` voor app-naar-API-authenticatie zonder ingelogde gebruiker |
| `client_id` | Applicatie-ID van de geregistreerde API-client |
| `client_secret` | Geheim dat je veilig ophaalt uit een kluis zoals `Microsoft.PowerShell.SecretManagement` |
| `scope` | Gevraagde machtigingen, bijvoorbeeld `https://graph.microsoft.com/.default` |
| `Authorization`-header | HTTP-header met waarde `Bearer <access_token>` bij elke API-aanroep |
| `expires_in` | Geldigheidsduur van het token in seconden (meestal 3600) |

## Token ophalen en API-aanroep uitvoeren

Zet clientgeheimen nooit hard in je script. Haal het geheim op uit de secrets-kluis of een beveiligde omgevingsvariabele en noteer direct de vervaltijd van het token.

```powershell safe
$tenantId     = $env:API_TENANT_ID
$clientId     = $env:API_CLIENT_ID
$clientSecret = Get-Secret -Name 'GraphApiClientSecret' -AsPlainText

$tokenBody = @{
    grant_type    = 'client_credentials'
    client_id     = $clientId
    client_secret = $clientSecret
    scope         = 'https://graph.microsoft.com/.default'
}

$tokenResponse = Invoke-RestMethod -Method Post `
    -Uri "https://login.microsoftonline.com/$tenantId/oauth2/v2.0/token" `
    -ContentType 'application/x-www-form-urlencoded' `
    -Body $tokenBody

$tokenVervaltOp = (Get-Date).AddSeconds($tokenResponse.expires_in - 120)
$headers = @{
    Authorization = "Bearer $($tokenResponse.access_token)"
    Accept        = 'application/json'
}
```

In PowerShell 7 kun je ook `-Authentication Bearer -Token $secureToken` gebruiken. Voor compatibiliteit met Windows PowerShell 5.1 werkt een `Authorization`-header in beide versies.

## Paginering en rate-limiting afhandelen

Grote API-resultaten worden opgedeeld in pagina's (zoals `@odata.nextLink`). Bij HTTP 429 (Too Many Requests) lees je de `Retry-After`-header uit voordat je het opnieuw probeert.

```powershell safe
$url = 'https://graph.microsoft.com/v1.0/users?$select=displayName,userPrincipalName&$top=100'
$alleGebruikers = [System.Collections.Generic.List[object]]::new()

while ($url) {
    if ((Get-Date) -ge $tokenVervaltOp) {
        throw 'Access-token is bijna verlopen; vraag eerst een nieuw token aan.'
    }
    try {
        $pagina = Invoke-RestMethod -Method Get -Uri $url -Headers $headers -ErrorAction Stop
        foreach ($item in $pagina.value) { $alleGebruikers.Add($item) }
        $url = $pagina.'@odata.nextLink'
    }
    catch {
        $statusCode = [int]$_.Exception.Response.StatusCode
        if ($statusCode -eq 429) {
            $wachttijd = [int]($_.Exception.Response.Headers['Retry-After'] | Select-Object -First 1)
            Start-Sleep -Seconds ([Math]::Max($wachttijd, 5))
        }
        else { throw }
    }
}
```

## Voorbeeld

```text output
Opgehaalde gebruikers: 342
Token geldig tot     : 2026-12-06 21:38:12
Laatste status       : 200 OK (4 pagina's verwerkt)
```

## Veelvoorkomende fouten

- **HTTP 401 Unauthorized**: Het token is verlopen, verkeerd geplakt of de prefix `Bearer ` met spatie ontbreekt in de `Authorization`-header.
- **HTTP 403 Forbidden**: Authenticatie is gelukt, maar de app-registratie mist de vereiste Application-permissie of admin consent.
- **Token in logs wegschrijven**: Log nooit `$headers` of `$tokenResponse` volledig naar transcripties of tekstbestanden; een geldig Bearer-token geeft direct toegang tot de API.
- **Verkeerde Content-Type**: Het token-endpoint verwacht `application/x-www-form-urlencoded`, niet `application/json`.

## Controle achteraf

```powershell safe
[PSCustomObject]@{
    AantalRecords  = $alleGebruikers.Count
    TokenVervaltOp = $tokenVervaltOp
    NogGeldig      = ((Get-Date) -lt $tokenVervaltOp)
}
```

---
id: powershell-sqlite-csv-grote-datasets-verwerken
title: Grote CSV-datasets verwerken met PowerShell en SQLite
category: automatisering
subcategory: PowerShell
description: Prestatiegericht verwerken, indexeren en aggregeren van grote CSV-bestanden in PowerShell met streaming, List-collecties en SQLite.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gevorderd
tech: [PowerShell, Windows]
tags: [PowerShell, CSV, SQLite, PSSQLite, grote datasets, performance, StreamReader, Generic List, bulk insert, data-analyse]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-basis, powershell-modules-psgallery-profiel, powershell-restmethod-oauth-bearer-tokens, powershell-transcriptie-centrale-scriptlogs]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard PowerShell-patronen zoals `$data = Import-Csv` en arrays uitbreiden met `+=` worden bij honderdduizenden regels extreem traag en slurpen werkgeheugen op. Met streaming, `.NET`-lijsten en een lokale SQLite-database verwerk en filter je grote CSV-exports snel en reproduceerbaar.

## Vergelijking van verwerkingsmethoden

| Aanpak | Geheugengebruik | Snelheid bij 500.000 rijen | Beste toepassing |
| --- | --- | --- | --- |
| `$a += $rij` in lus | Hoog | Zeer traag (kwadratisch) | Vermijden bij grote datasets |
| `Import-Csv` in pipeline | Laag | Gemiddeld | Eenvoudige eenmalige filtering |
| `StreamReader` + `List[object]` | Laag tot gemiddeld | Hoog | Snel parsen van grote log-CSV's |
| SQLite via `PSSQLite` | Laag | Zeer hoog (met index) | Herhaalde joins, groeperingen en rapportages |

## Voorbereiden van de SQLite-database

Installeer de communitymodule `PSSQLite` (`Install-Module -Name PSSQLite -Scope CurrentUser -Force`) en maak een lokale database met tabel en index op de zoekkolom.

```powershell change
$dbPad = 'C:\Data\audit-analyse.sqlite'
$createSql = @'
CREATE TABLE IF NOT EXISTS LoginEvents (
    EventTime TEXT NOT NULL, UserName TEXT NOT NULL, Device TEXT NOT NULL, Status TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS IX_LoginEvents_UserStatus ON LoginEvents (UserName, Status);
'@
Invoke-SqliteQuery -DataSource $dbPad -Query $createSql
```

## Grote CSV in batches inlezen en bevragen

Door de CSV met `StreamReader` regel voor regel te lezen en per batch van 5.000 rijen met `Invoke-SQLiteBulkCopy` weg te schrijven, blijft het RAM-gebruik stabiel en gaat het laden veel sneller dan losse `INSERT`-statements.

```powershell change
$csvPad = 'C:\Data\logins-500k.csv'
$dbPad  = 'C:\Data\audit-analyse.sqlite'
$batch  = [System.Collections.Generic.List[object]]::new(5000)
$reader = [System.IO.StreamReader]::new($csvPad, [System.Text.Encoding]::UTF8)
try {
    $null = $reader.ReadLine() # Kopregel overslaan
    while ($null -ne ($lijn = $reader.ReadLine())) {
        $v = $lijn.Split(';')
        if ($v.Count -lt 4) { continue }
        $batch.Add([PSCustomObject]@{ EventTime = $v[0]; UserName = $v[1]; Device = $v[2]; Status = $v[3] })
        if ($batch.Count -ge 5000) {
            Invoke-SQLiteBulkCopy -DataTable ($batch | Out-DataTable) -DataSource $dbPad -Table 'LoginEvents' -Force
            $batch.Clear()
        }
    }
    if ($batch.Count -gt 0) {
        Invoke-SQLiteBulkCopy -DataTable ($batch | Out-DataTable) -DataSource $dbPad -Table 'LoginEvents' -Force
    }
}
finally { $reader.Dispose() }
```

Daarna voer je snelle aggregaties uit met SQL en exporteer je alleen het eindrapport naar CSV.

```powershell safe
$rapportSql = @'
SELECT UserName, COUNT(*) AS MislukteLogins
FROM LoginEvents
WHERE Status = 'Failed'
GROUP BY UserName
HAVING COUNT(*) >= 10
ORDER BY MislukteLogins DESC;
'@
Invoke-SqliteQuery -DataSource 'C:\Data\audit-analyse.sqlite' -Query $rapportSql |
    Export-Csv -Path 'C:\Data\mislukte-logins-rapport.csv' -Delimiter ';' -NoTypeInformation -Encoding UTF8
```

## Voorbeeld

```text output
UserName         MislukteLogins
--------         --------------
j.de.vries                   47
svc-backup                   29
m.bakker                     14
```

## Veelvoorkomende fouten

- **Aanhalingstekens met scheidingstekens in velden**: Simpele `.Split(';')` werkt alleen bij schone CSV-export zonder puntkomma's binnen waarden; gebruik bij complexe CSV's `Microsoft.VisualBasic.FileIO.TextFieldParser` of `Import-Csv` in streaming-batches.
- **Vergeten van `Dispose()`**: Zonder `try/finally` blijft het CSV-bestand vergrendeld als het script halverwege afbreekt.
- **Geen transactie bij losse `INSERT`-queries**: Zonder transactie of bulkcopy schrijft SQLite per rij naar schijf, waardoor 100.000 rijen minuten duren in plaats van seconden.

## Controle achteraf

```powershell safe
Invoke-SqliteQuery -DataSource 'C:\Data\audit-analyse.sqlite' -Query 'SELECT COUNT(*) AS TotaalRijen FROM LoginEvents;'
Get-Item 'C:\Data\mislukte-logins-rapport.csv' | Select-Object Name, Length, LastWriteTime
```

---
id: powershell-transcriptie-centrale-scriptlogs
title: PowerShell-transcriptie en centrale scriptlogs inrichten
category: automatisering
subcategory: PowerShell
description: Systeemwijde PowerShell-transcriptie, Script Block Logging en een centrale logstructuur met retentie inrichten voor audit en troubleshooting.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows]
tags: [PowerShell, transcriptie, Start-Transcript, Script Block Logging, Event ID 4104, centrale logging, GPO, auditing, retentie, troubleshooting]
wp: [P2-K1-W2, B1-K2-W2, P2-K2-W1]
related: [powershell-logging-transcript-functies, powershell-basis, powershell-scriptanalyzer-codekwaliteit, powershell-secrets-credentials]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer geplande taken of beheerscripts op servers draaien, wil je achteraf exact zien wat er is uitgevoerd, door welk account en met welke uitvoer of foutmeldingen. Met PowerShell-transcriptie, Script Block Logging en centrale opslag bouw je een betrouwbare audittrail op.

## Vergelijking van PowerShell-logmechanismen

| Mechanisme | Opslaglocatie | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| `Start-Transcript` in script | Zelf gekozen lokaal of UNC-pad | Volledige console-invoer en uitvoer per run | Werkt alleen als het script dit zelf aanroept |
| GPO/Register-transcriptie | Lokale map of centrale share | Geldt automatisch voor alle sessies | Kan gevoelige uitvoer bevatten; NTFS-rechten zijn cruciaal |
| Script Block Logging | Event Log (`Event ID 4104`) | Legt uitgevoerde codeblokken vast, ook geobfusceerd | Genereert veel events; vergroot loggrootte |
| Gestructureerde JSON-log | Centrale logmap of SIEM | Makkelijk doorzoekbaar op status en duur | Vereist eigen logfunctie in je scripts |

## Systeemwijde transcriptie en Script Block Logging inschakelen

In een domein configureer je dit via Group Policy onder `Computer Configuration\Administrative Templates\Windows Components\Windows PowerShell`. Op een losse server of voor een test stel je dezelfde beleidssleutels in via het register.

```powershell change admin
$transcriptKey = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\Transcription'
$scriptBlockKey = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging'

New-Item -Path $transcriptKey -Force | Out-Null
Set-ItemProperty -Path $transcriptKey -Name 'EnableTranscripting' -Type DWord -Value 1
Set-ItemProperty -Path $transcriptKey -Name 'EnableInvocationHeader' -Type DWord -Value 1
Set-ItemProperty -Path $transcriptKey -Name 'OutputDirectory' -Type String -Value '\\FILESRV01\PSLogs$'

New-Item -Path $scriptBlockKey -Force | Out-Null
Set-ItemProperty -Path $scriptBlockKey -Name 'EnableScriptBlockLogging' -Type DWord -Value 1
```

Stel op de centrale share `\\FILESRV01\PSLogs$` de NTFS-machtigingen zo in dat `Domain Computers` en beheerders wel nieuwe mappen en logbestanden mogen aanmaken (`Create Files / Write Data`, `Create Folders / Append Data`), maar niet elkaars bestaande transcripties kunnen lezen of verwijderen. Alleen een beveiligings- of auditgroep krijgt leesrechten op alle submappen.

## Gestructureerde logfunctie met automatische opschoning

Naast volledige transcripties is een compacte JSON-regellog (JSONL) per scriptrun handig voor snelle foutrapportage en monitoring.

```powershell change
function Write-ScriptLog {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)]
        [ValidateSet('INFO', 'WARN', 'ERROR')]
        [string]$Level,
        [Parameter(Mandatory)]
        [string]$Message,
        [string]$LogPath = 'C:\ProgramData\BeheerLogs\script-events.jsonl'
    )

    $map = Split-Path -Path $LogPath -Parent
    if (-not (Test-Path $map)) { New-Item -Path $map -ItemType Directory -Force | Out-Null }

    $entry = [PSCustomObject]@{
        Timestamp = (Get-Date).ToString('o')
        Host      = $env:COMPUTERNAME
        User      = "$env:USERDOMAIN\$env:USERNAME"
        Level     = $Level
        Message   = $Message
    }
    $entry | ConvertTo-Json -Compress | Add-Content -Path $LogPath -Encoding UTF8
}

# Retentie: verwijder transcripties ouder dan 90 dagen
Get-ChildItem -Path 'C:\ProgramData\BeheerLogs' -Filter '*.txt' -Recurse |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-90) } |
    Remove-Item -Force
```

## Voorbeeld

```text output
**********************
Windows PowerShell transcript start
Start time: 20261206204110
Username: CONTOSO\svc-automation
Machine: SRV-MGMT01 (Microsoft Windows NT 10.0.20348.0)
**********************
Command start time: 20261206204111
PS> C:\Scripts\Sync-Users.ps1
{"Timestamp":"2026-12-06T20:41:12.4150210+01:00","Host":"SRV-MGMT01","User":"CONTOSO\\svc-automation","Level":"INFO","Message":"Synchronisatie voltooid: 128 accounts gecontroleerd."}
```

## Veelvoorkomende fouten

- **Share onbereikbaar tijdens uitvoering**: Als de centrale UNC-share offline is, kan transcriptie naar het netwerk mislukken; richt een lokale buffer of monitoring op de fileserver in.
- **Schijf loopt vol door transcripties**: Zonder retentiebeleid groeien transcriptiemappen onbeperkt. Plan een wekelijkse opschoontaak voor bestanden ouder dan 30 tot 90 dagen.
- **Gevoelige gegevens in logregels**: Schrijf nooit wachtwoorden, tokens of API-keys weg via `Write-Output` of `Write-ScriptLog`; ze belanden direct in de transcriptie.

## Controle achteraf

```powershell safe admin
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\Transcription' |
    Select-Object EnableTranscripting, EnableInvocationHeader, OutputDirectory

Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-PowerShell/Operational'
    Id      = 4104
} -MaxEvents 5 | Select-Object TimeCreated, Id, Message
```
