---
id: auto-ps-invoke-restmethod-paginatie-rate-limit
title: REST API paginatie en HTTP 429 Retry-After verwerken in PowerShell
category: automatisering
subcategory: PowerShell
description: Grote REST API-resultaatsets volledig ophalen via Link-headers of nextLink met nette afhandeling van HTTP 429 rate limits en Retry-After in PowerShell 7.
kind: script
platform: PowerShell 7
difficulty: gevorderd
tech: [PowerShell, REST API, HTTP, JSON]
tags: [PowerShell, Invoke-RestMethod, paginatie, Link-header, nextLink, HTTP-429, Retry-After, rate-limit, backoff, API]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-rest-json, powershell-restmethod-oauth-bearer-tokens, api-paginering-beheerintegraties, powershell-retry-met-backoff]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Invoke-RestMethod | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/invoke-restmethod | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheer-API's zoals Microsoft Graph, GitHub en ITSM-platformen beperken het aantal items per antwoord (bijvoorbeeld 100 records) en hanteren strikte verzoeklimieten. Als je alleen de eerste pagina ophaalt of bij een HTTP 429-fout direct afbreekt, mis je gegevens of faalt je nachtelijke synchronisatie. Met een herbruikbare functie in PowerShell 7 verwerk je zowel `Link`-headers (RFC 8288), `@odata.nextLink` als `Retry-After`-wachttijden automatisch en idempotent.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `-ResponseHeadersVariable` | Slaat HTTP-antwoordheaders op in een hashtable | Uitlezen van `Link`, `X-RateLimit-Remaining` en `Retry-After` |
| `-FollowRelLink` | Volgt automatisch `rel="next"` in `Link`-headers | Eenvoudige paginatie bij standaard RFC 8288-API's |
| `@odata.nextLink` | JSON-veld met URL naar de volgende pagina | Standaard bij Microsoft Graph en Azure REST API's |
| `HTTP 429` + `Retry-After` | Geeft aan dat de limiet bereikt is en hoelang je moet wachten | Voorkomt blokkade door exact het gevraagde aantal seconden te pauzeren |
| `[System.Collections.Generic.List[object]]` | Dynamische lijst zonder array-kopieeroverhead | Voorkomt trage `+=`-operaties bij duizenden records |
| `-MaximumRetryCount` | Ingebouwde retry-optie in PowerShell 7 | Handig voor simpele retrials, maar minder flexibel bij eigen backoff-logica |

## Stappenplan en voorbeeldscript

De onderstaande functie leest het bearer-token uit een omgevingsvariabele (`$env:API_TOKEN`), volgt zowel `Link`-headers (`rel="next"`) als `@odata.nextLink` en wacht netjes op `Retry-After` of exponentiële backoff wanneer een API HTTP 429 of 503 teruggeeft.

```powershell safe
function Invoke-PaginatedRestApi {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)]
        [string]$Uri,

        [Parameter(Mandatory)]
        [hashtable]$Headers,

        [int]$MaxRetries = 5,
        [int]$MaxPages = 200
    )

    $resultaten = [System.Collections.Generic.List[object]]::new()
    $huidigeUri = $Uri
    $pagina = 0

    while ($huidigeUri -and $pagina -lt $MaxPages) {
        $pagina++
        $poging = 0
        $geslaagd = $false
        $responseHeaders = @{}

        while (-not $geslaagd) {
            try {
                $poging++
                $response = Invoke-RestMethod -Uri $huidigeUri `
                    -Headers $Headers `
                    -Method Get `
                    -ResponseHeadersVariable responseHeaders `
                    -ErrorAction Stop
                $geslaagd = $true
            }
            catch {
                $statusCode = $null
                if ($_.Exception.Response) {
                    $statusCode = [int]$_.Exception.Response.StatusCode
                }

                if ($statusCode -in @(429, 503) -and $poging -le $MaxRetries) {
                    $retryHeader = $null
                    if ($_.Exception.Response.Headers.RetryAfter) {
                        $retryHeader = $_.Exception.Response.Headers.RetryAfter.Delta.TotalSeconds
                    }
                    $wachttijd = if ($retryHeader -and $retryHeader -gt 0) {
                        [math]::Ceiling($retryHeader)
                    } else {
                        [math]::Min(60, [math]::Pow(2, $poging))
                    }
                    Write-Warning "HTTP $statusCode op pagina $pagina (poging $poging/$MaxRetries). Wacht $wachttijd sec."
                    Start-Sleep -Seconds $wachttijd
                }
                else {
                    throw
                }
            }
        }

        if ($response.PSObject.Properties['value']) {
            foreach ($item in $response.value) { $resultaten.Add($item) }
        }
        elseif ($response -is [System.Collections.IEnumerable] -and -not ($response -is [string])) {
            foreach ($item in $response) { $resultaten.Add($item) }
        }
        else {
            $resultaten.Add($response)
        }

        $volgendeUri = $null
        if ($response.PSObject.Properties['@odata.nextLink']) {
            $volgendeUri = $response.'@odata.nextLink'
        }
        elseif ($responseHeaders.ContainsKey('Link')) {
            $linkTekst = ($responseHeaders['Link'] -join ', ')
            if ($linkTekst -match '<([^>]+)>;\s*rel="next"') {
                $volgendeUri = $Matches[1]
            }
        }
        $huidigeUri = $volgendeUri
    }

    return $resultaten
}

$headers = @{
    Authorization = "Bearer $($env:API_TOKEN)"
    Accept        = 'application/json'
}
$alleGebruikers = Invoke-PaginatedRestApi -Uri 'https://graph.microsoft.com/v1.0/users?$top=100' -Headers $headers
Write-Output "Totaal opgehaalde records: $($alleGebruikers.Count)"
```

## Voorbeeld

```text output
WARNING: HTTP 429 op pagina 4 (poging 1/5). Wacht 8 sec.
Totaal opgehaalde records: 542
```

## Veelvoorkomende fouten

- **Gebruik van `$arr += $item` in een paginatielus**: Bij duizenden objecten maakt PowerShell bij elke iteratie een nieuwe array aan, waardoor het script exponentieel vertraagt. Gebruik altijd `List[object]`.
- **Oneindige lus door foutieve `nextLink`**: Sommige oudere API's geven de huidige URL terug op de laatste pagina. Zonder `$MaxPages`-limiet blijft het script oneindig draaien.
- **Vergeten dat `Retry-After` een datum kan zijn**: Naast seconden mag `Retry-After` volgens RFC 9110 ook een HTTP-datum bevatten. Controleer bij foutafhandeling zowel `.Delta` als `.Date` van de header.
- **Token hardcoded in het script**: Sla het bearer-token nooit op in broncode; lees het uit `$env:API_TOKEN` of een kluis zoals `Microsoft.PowerShell.SecretManagement`.

## Controle achteraf

Test het script eerst met een kleine paginagrootte (bijvoorbeeld `$top=5` of `per_page=5`) en `-MaxPages 3` om te verifiëren dat paginatie correct doorschakelt en stopt zonder dubbele ID's.

```powershell safe
$testSet = Invoke-PaginatedRestApi -Uri 'https://graph.microsoft.com/v1.0/users?$top=5' -Headers $headers -MaxPages 3
$uniek = ($testSet | Select-Object -ExpandProperty id -Unique).Count
Write-Output "Opgehaald: $($testSet.Count) | Unieke ID's: $uniek"
```

---
id: auto-ps-netwerk-ping-port-subnet-sweep
title: Parallelle host- en TCP-poortcontrole op een subnet in PowerShell 7
category: automatisering
subcategory: PowerShell
description: Een heel IPv4-subnet razendsnel en parallel scannen op bereikbaarheid en specifieke TCP-poorten met ForEach-Object -Parallel en TcpClient in PowerShell 7.
kind: script
platform: PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Netwerk, TCP/IP, .NET]
tags: [PowerShell, subnet, ping, TCP, poortscan, ForEach-Object-Parallel, TcpClient, netwerkcontrole, inventory, troubleshooting]
wp: [P2-K1-W2, B1-K2-W1]
related: [powershell-basis, auto-ps-cross-platform-paden-join-path, auto-ps-registry-bulk-audit-compliance]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell ForEach-Object | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/foreach-object | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een sequentiële scan van 254 IP-adressen met `Test-NetConnection` duurt al snel enkele minuten omdat elke onbereikbare host op een TCP-time-out wacht. In PowerShell 7 combineer je `ForEach-Object -Parallel` met `.NET System.Net.Sockets.TcpClient` en `System.Net.NetworkInformation.Ping` om binnen enkele seconden een compleet `/24`-subnet in kaart te brengen voor netwerkdocumentatie, firewallverificatie of storingsoplossing.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `ForEach-Object -Parallel` | Voert scriptblokken gelijktijdig uit in aparte runspaces | Verkort een `/24`-scan van minuten naar enkele seconden |
| `-ThrottleLimit` | Beperkt het aantal gelijktijdige threads | Voorkomt uitputting van sockets of IDS-meldingen (bijv. 32 of 64) |
| `[System.Net.NetworkInformation.Ping]` | Lichtgewicht ICMP-ping met instelbare time-out in ms | Sneller dan `Test-Connection` bij bulkscans |
| `TcpClient.ConnectAsync().Wait()` | Asynchrone TCP-verbinding met eigen time-out | Voorkomt standaard 21-seconden TCP-wachttijd |
| `$using:variabele` | Geeft variabelen uit de hoofdscope door aan parallelle threads | Noodzakelijk om poorten en time-outs door te geven |

## Stappenplan en voorbeeldscript

Gebruik onderstaand script uitsluitend op eigen netwerken waarvoor je beheerrechten hebt. Het script test elke host in een `/24`-subnet op ICMP-bereikbaarheid en een lijst met beheerpoorten (zoals SSH 22, RDP 3389, HTTPS 443 en WinRM 5985).

```powershell safe
param(
    [string]$SubnetPrefix = '10.20.30',
    [int]$StartHost = 1,
    [int]$EndHost = 254,
    [int[]]$Poorten = @(22, 443, 3389, 5985),
    [int]$TimeoutMs = 400,
    [int]$ThrottleLimit = 48
)

$adressen = $StartHost..$EndHost | ForEach-Object { "$SubnetPrefix.$_" }

$resultaten = $adressen | ForEach-Object -ThrottleLimit $ThrottleLimit -Parallel {
    $ip = $_
    $ping = [System.Net.NetworkInformation.Ping]::new()
    $icmpOk = $false
    $rtt = $null

    try {
        $reply = $ping.Send($ip, $using:TimeoutMs)
        if ($reply.Status -eq 'Success') {
            $icmpOk = $true
            $rtt = $reply.RoundtripTime
        }
    }
    catch {
        $icmpOk = $false
    }
    finally {
        $ping.Dispose()
    }

    $openPoorten = [System.Collections.Generic.List[int]]::new()
    foreach ($poort in $using:Poorten) {
        $client = [System.Net.Sockets.TcpClient]::new()
        try {
            $taak = $client.ConnectAsync($ip, $poort)
            if ($taak.Wait($using:TimeoutMs) -and $client.Connected) {
                $openPoorten.Add($poort)
            }
        }
        catch {
            # Poort gesloten of gefilterd
        }
        finally {
            $client.Dispose()
        }
    }

    if ($icmpOk -or $openPoorten.Count -gt 0) {
        [pscustomobject]@{
            IPAddress   = $ip
            ICMP        = $icmpOk
            LatencyMs   = $rtt
            OpenPoorten = ($openPoorten -join ', ')
        }
    }
}

$gesorteerd = $resultaten | Sort-Object { [version]$_.IPAddress }
$gesorteerd | Format-Table -AutoSize
$gesorteerd | Export-Csv -Path './subnet-scan.csv' -NoTypeInformation -Encoding utf8
```

## Voorbeeld

```text output
IPAddress   ICMP LatencyMs OpenPoorten
=========   ==== ========= ===========
10.20.30.1  True         1 22, 443
10.20.30.10 True         2 443, 3389, 5985
10.20.30.15 False          443
10.20.30.22 True         3 22
```

## Veelvoorkomende fouten

- **Hosts overslaan omdat ICMP geblokkeerd is**: Veel Windows-servers blokkeren standaard ping via de firewall. Test daarom altijd de TCP-poorten ook als `$icmpOk` gelijk is aan `$false`.
- **Vergeten `.Dispose()` aan te roepen**: Zonder `finally { $client.Dispose() }` blijven netwerksockets openstaan totdat de garbage collector draait, wat bij grote scans socket-uitputting veroorzaakt.
- **Te hoge `-ThrottleLimit`**: Waarden boven 100 kunnen op kleinere firewalls of IDS-systemen als poortscan-aanval worden geblokkeerd of lokale poorten uitputten. Houd 32 tot 64 aan.
- **Verkeerde sortering van IP-adressen**: Tekstsortering plaatst `10.20.30.100` vóór `10.20.30.2`. Casten naar `[version]` sorteert IPv4-adressen numeriek op elk octet.

## Controle achteraf

Controleer of het CSV-bestand is aangemaakt en vergelijk één gevonden host met een handmatige controle via `Test-Connection` of `Test-NetConnection`.

```powershell safe
Import-Csv './subnet-scan.csv' | Measure-Object | Select-Object -ExpandProperty Count
Test-NetConnection -ComputerName 10.20.30.10 -Port 5985 | Select-Object ComputerName, RemotePort, TcpTestSucceeded
```

---
id: auto-ps-wmi-event-log-csv-syslog-export
title: Windows-beveiligingslogs filteren en exporteren naar JSON, CSV of SIEM
category: automatisering
subcategory: PowerShell
description: Specifieke Windows Security-gebeurtenissen efficiënt filteren met Get-WinEvent -FilterHashtable en met watermerk exporteren naar JSON, CSV of een SIEM-endpoint.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows Event Log, SIEM, JSON]
tags: [PowerShell, Get-WinEvent, FilterHashtable, Security-log, SIEM, JSON, CSV, audit, watermerk, Windows]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-eventlog-rapport-script, powershell-cim-wmi-systeeminventaris, auto-ps-invoke-restmethod-paginatie-rate-limit]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het Windows Security-logboek bevat duizenden gebeurtenissen per uur. Voor compliance, incidentonderzoek of integratie met een SIEM wil je alleen relevante event-ID's (zoals mislukte aanmeldingen, accountvergrendelingen en groepswijzigingen) gestructureerd exporteren zonder bij elke run dezelfde meldingen dubbel te verzenden. Met `Get-WinEvent -FilterHashtable` en een watermerkbestand (laatste `RecordId`) realiseer je een snelle, incrementele export.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `Get-WinEvent -FilterHashtable` | Filtert direct op de bron in de Event Log-service | Vele malen sneller dan filteren achteraf met `Where-Object` |
| `Event ID 4625` | Mislukte aanmelding | Detecteren van brute-force-pogingen of verlopen serviceaccounts |
| `Event ID 4740` | Gebruikersaccount vergrendeld | Snel opsporen van account-lockouts |
| `Event ID 4728 / 4732` | Lid toegevoegd aan beveiligingsgroep | Audit van rechtenverhogingen |
| `RecordId` (watermerk) | Uniek oplopend volgnummer per logboek | Voorkomt dubbele verzending bij geplande uitvoering |
| `ToXml()` | Zet het event om naar gestructureerde XML | Betrouwbaar uitlezen van velden zoals `TargetUserName` en `IpAddress` |

## Stappenplan en voorbeeldscript

Het script leest het laatst verwerkte `RecordId` uit een JSON-statusbestand, haalt alleen nieuwere gebeurtenissen op, parseert de XML-velden naar schone objecten en schrijft zowel een CSV-archief als een NDJSON-bestand (één JSON-object per regel) dat direct door SIEM-agents of logforwarders kan worden ingelezen.

```powershell change
param(
    [string]$ExportMap = 'C:\Beheer\LogExport',
    [string]$StateBestand = 'C:\Beheer\LogExport\security-watermark.json',
    [int[]]$EventIds = @(4625, 4740, 4728, 4732)
)

New-Item -Path $ExportMap -ItemType Directory -Force | Out-Null

$laatsteRecordId = 0
$startTijd = (Get-Date).AddHours(-24)

if (Test-Path $StateBestand) {
    $state = Get-Content -Path $StateBestand -Raw | ConvertFrom-Json
    $laatsteRecordId = [int64]$state.LastRecordId
    $startTijd = [datetime]$state.LastTimestamp
}

$filter = @{
    LogName   = 'Security'
    Id        = $EventIds
    StartTime = $startTijd.AddMinutes(-1)
}

try {
    $events = Get-WinEvent -FilterHashtable $filter -ErrorAction Stop |
        Where-Object { $_.RecordId -gt $laatsteRecordId } |
        Sort-Object RecordId
}
catch [System.Exception] {
    if ($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*') {
        Write-Output 'Geen nieuwe relevante beveiligingsgebeurtenissen gevonden.'
        return
    }
    throw
}

if (-not $events) {
    Write-Output 'Geen nieuwe gebeurtenissen na laatste watermerk.'
    return
}

$geparseerd = foreach ($ev in $events) {
    $xml = [xml]$ev.ToXml()
    $data = @{}
    foreach ($node in $xml.Event.EventData.Data) {
        if ($node.Name) { $data[$node.Name] = $node.'#text' }
    }

    [pscustomobject]@{
        Timestamp      = $ev.TimeCreated.ToUniversalTime().ToString('o')
        Computer       = $ev.MachineName
        EventId        = $ev.Id
        RecordId       = $ev.RecordId
        TargetUserName = $data['TargetUserName']
        SubjectUser    = $data['SubjectUserName']
        SourceIp       = $data['IpAddress']
        Status         = $data['Status']
    }
}

$stempel = Get-Date -Format 'yyyyMMdd-HHmmss'
$csvPad = Join-Path $ExportMap "security-$stempel.csv"
$ndjsonPad = Join-Path $ExportMap "security-$stempel.ndjson"

$geparseerd | Export-Csv -Path $csvPad -NoTypeInformation -Encoding utf8
$geparseerd | ForEach-Object { $_ | ConvertTo-Json -Compress } |
    Set-Content -Path $ndjsonPad -Encoding utf8

$nieuwWatermerk = [pscustomobject]@{
    LastRecordId  = ($events[-1]).RecordId
    LastTimestamp = ($events[-1]).TimeCreated.ToString('o')
}
$nieuwWatermerk | ConvertTo-Json | Set-Content -Path $StateBestand -Encoding utf8

Write-Output "Geëxporteerd: $($geparseerd.Count) gebeurtenissen naar $ndjsonPad"
```

## Voorbeeld

```text output
Geëxporteerd: 14 gebeurtenissen naar C:\Beheer\LogExport\security-20261209-143005.ndjson
```

## Veelvoorkomende fouten

- **Geen beheerrechten op het Security-logboek**: Het uitlezen van `Security` vereist Administrator-rechten of lidmaatschap van de groep `Event Log Readers`. Zonder deze rechten geeft `Get-WinEvent` een `UnauthorizedAccessException`.
- **`NoMatchingEventsFound` als fout afhandelen**: Wanneer er in het tijdsvenster geen gebeurtenissen zijn, gooit `Get-WinEvent` een niet-fatale fout die met `-ErrorAction Stop` een uitzondering wordt. Vang deze specifiek af zodat geplande taken niet onterecht rood worden.
- **Taalafhankelijk parsen van `$ev.Message`**: De tekst van `Message` verschilt per Windows-taalversie en versie-update. Gebruik altijd `$ev.ToXml()` en de `EventData.Data`-velden voor betrouwbare veldnamen.
- **Lokale tijdzone in SIEM-export**: Zonder `.ToUniversalTime().ToString('o')` ontstaan tijdsverschillen bij zomertijd of servers in verschillende tijdzones.

## Controle achteraf

Inspecteer de eerste twee regels van het gegenereerde NDJSON-bestand en controleer of het watermerkbestand is bijgewerkt. Een tweede directe uitvoering moet 0 dubbele gebeurtenissen opleveren.

```powershell safe
Get-Content -Path (Get-ChildItem 'C:\Beheer\LogExport\*.ndjson' | Sort-Object LastWriteTime -Descending | Select-Object -First 1) -TotalCount 2
Get-Content -Path 'C:\Beheer\LogExport\security-watermark.json'
```

---
id: auto-ps-registry-bulk-audit-compliance
title: Registerinstellingen op servers controleren tegen een compliance-baseline
category: automatisering
subcategory: PowerShell
description: Beveiligingsinstellingen zoals TLS 1.2, SMB-signing en UAC op meerdere Windows-servers parallel controleren via WinRM en vergelijken met een JSON-baseline.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows Registry, WinRM, Compliance]
tags: [PowerShell, Invoke-Command, register, baseline, compliance, TLS, SMB, UAC, audit, Windows-Server]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-cim-wmi-systeeminventaris, auto-ps-netwerk-ping-port-subnet-sweep, powershell-basis]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Invoke-Command | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/invoke-command | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beveiligingsrichtlijnen zoals CIS Benchmarks vereisen dat op elke Windows-server instellingen als SMB-signing, UAC en het uitschakelen van verouderde TLS-versies consistent zijn geconfigureerd. Handmatig controleren via `regedit` is onhaalbaar bij tientallen servers. Met `Invoke-Command` en een declaratieve baseline controleer je binnen enkele seconden alle servers tegelijk en genereer je een overzichtelijk afwijkingenrapport.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `Invoke-Command -ComputerName` | Voert een scriptblok parallel uit via WinRM | Standaard tot 32 servers tegelijk (`-ThrottleLimit`) |
| `Get-ItemPropertyValue` | Leest één specifieke registerwaarde direct uit | Schoner dan objecten filteren met `Get-ItemProperty` |
| Baseline-array / JSON | Definieert gewenste paden, waarden en verwachte data | Scheidt configuratienormen van scriptlogica |
| `-ErrorAction SilentlyContinue` | Voorkomt afbreken wanneer een registersleutel nog niet bestaat | Registreert ontbrekende sleutel netjes als `NonCompliant` |
| `Export-Csv` | Slaat auditresultaten op voor bewijsvoering | Direct inzetbaar voor audits of herstelscripts |

## Stappenplan en voorbeeldscript

Het script definieert een baseline voor UAC (`EnableLUA`), SMBv1 (`SMB1`), SMB-signing (`RequireSecuritySignature`) en TLS 1.2 Server (`Enabled`). Via `Invoke-Command` wordt elke regel op alle doelservers geëvalueerd zonder wijzigingen aan te brengen.

```powershell safe
param(
    [string[]]$Servers = @('SRV-APP01', 'SRV-APP02', 'SRV-FILE01'),
    [string]$RapportPad = 'C:\Beheer\Audit\registry-compliance.csv'
)

$baseline = @(
    @{
        Naam      = 'UAC ingeschakeld'
        Pad       = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System'
        Sleutel   = 'EnableLUA'
        Verwacht  = 1
    }
    @{
        Naam      = 'SMBv1 uitgeschakeld'
        Pad       = 'HKLM:\SYSTEM\CurrentControlSet\Services\LanmanServer\Parameters'
        Sleutel   = 'SMB1'
        Verwacht  = 0
    }
    @{
        Naam      = 'SMB Server Signing verplicht'
        Pad       = 'HKLM:\SYSTEM\CurrentControlSet\Services\LanmanServer\Parameters'
        Sleutel   = 'RequireSecuritySignature'
        Verwacht  = 1
    }
    @{
        Naam      = 'TLS 1.2 Server ingeschakeld'
        Pad       = 'HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\TLS 1.2\Server'
        Sleutel   = 'Enabled'
        Verwacht  = 1
    }
)

$auditResultaat = Invoke-Command -ComputerName $Servers -ThrottleLimit 20 -ScriptBlock {
    param($regels)

    foreach ($regel in $regels) {
        $actueel = $null
        $bestaat = Test-Path -Path $regel.Pad
        if ($bestaat) {
            try {
                $actueel = Get-ItemPropertyValue -Path $regel.Pad -Name $regel.Sleutel -ErrorAction Stop
            }
            catch {
                $actueel = '<Niet ingesteld>'
            }
        }
        else {
            $actueel = '<Pad ontbreekt>'
        }

        $compliant = ($actueel -eq $regel.Verwacht)
        [pscustomobject]@{
            Server    = $env:COMPUTERNAME
            Controle  = $regel.Naam
            Pad       = $regel.Pad
            Sleutel   = $regel.Sleutel
            Verwacht  = $regel.Verwacht
            Actueel   = $actueel
            Status    = if ($compliant) { 'Compliant' } else { 'NonCompliant' }
        }
    }
} -ArgumentList (,$baseline) -ErrorAction Continue

New-Item -Path (Split-Path $RapportPad) -ItemType Directory -Force | Out-Null
$auditResultaat | Select-Object Server, Controle, Verwacht, Actueel, Status |
    Export-Csv -Path $RapportPad -NoTypeInformation -Encoding utf8

$afwijkingen = $auditResultaat | Where-Object { $_.Status -eq 'NonCompliant' }
$afwijkingen | Format-Table Server, Controle, Verwacht, Actueel, Status -AutoSize
Write-Output "Totaal controles: $($auditResultaat.Count) | Afwijkingen: $($afwijkingen.Count)"
```

## Voorbeeld

```text output
Server     Controle                     Verwacht Actueel          Status
======     ========                     ======== =======          ======
SRV-APP02  SMB Server Signing verplicht        1 0                NonCompliant
SRV-FILE01 TLS 1.2 Server ingeschakeld         1 <Pad ontbreekt>  NonCompliant

Totaal controles: 12 | Afwijkingen: 2
```

## Veelvoorkomende fouten

- **Array-unrolling bij `-ArgumentList`**: Geef je `-ArgumentList $baseline` mee zonder voorafgaande komma `(,$baseline)`, dan pakt PowerShell alleen het eerste element als eerste parameter op. De komma zorgt ervoor dat de hele array als één parameter wordt doorgegeven.
- **WinRM niet bereikbaar of geblokkeerd**: Als WinRM op een doelserver niet draait, mislukt `Invoke-Command` voor die host. Gebruik `-ErrorVariable winrmFouten` om onbereikbare servers apart te loggen.
- **Standaardwaarden van Windows verkeerd interpreteren**: Bij sommige instellingen (zoals `SMB1` op Windows Server 2022) ontbreekt de sleutel wanneer de feature helemaal niet is geïnstalleerd. Combineer registercontroles waar nodig met `Get-WindowsFeature`.
- **Verkeerde 32-bits vs. 64-bits registerweergave**: Draai het script altijd in een 64-bits PowerShell-sessie om omleiding naar `WOW6432Node` te voorkomen.

## Controle achteraf

Controleer het gegenereerde CSV-rapport op volledigheid (aantal servers keer aantal regels) en verifieer een gevonden afwijking handmatig op de betreffende server.

```powershell safe
Import-Csv 'C:\Beheer\Audit\registry-compliance.csv' | Group-Object Status | Select-Object Name, Count
```

---
id: auto-ps-windows-service-health-auto-restart
title: Geautomatiseerde Windows-servicebewaking met herstartlimiet en escalatie
category: automatisering
subcategory: PowerShell
description: Kritieke Windows-services bewaken, automatisch herstarten tot een maximum aantal pogingen binnen een tijdvenster en bij aanhoudende uitval escaleren via webhook.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows Services, Webhook, Monitoring]
tags: [PowerShell, Get-Service, Restart-Service, watchdog, herstartlimiet, escalatie, webhook, monitoring, automatisering, Windows]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-service-controle, powershell-retry-met-backoff, auto-ps-invoke-restmethod-paginatie-rate-limit]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Get-Service | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-service | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gecrashte applicatieservice direct herstarten voorkomt vaak gebruikersklachten, maar blind oneindig herstarten maskeert onderliggende problemen zoals een volle schijf of corrupte configuratie. Met een bewakingsscript dat herstartpogingen per uur bijhoudt, herstel je incidentele storingen automatisch en escaleer je direct via een Teams-, Slack- of monitoring-webhook zodra de herstartlimiet is bereikt.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `Get-Service` | Leest status en starttype van lokale services | Controleren of `StartType` gelijk is aan `Automatic` |
| `Start-Service` | Start een gestopte service met foutafhandeling | Uitvoeren binnen `try/catch` met verificatie achteraf |
| Statusbestand (JSON) | Bewaart tijdstempels van recente herstarts | Voorkomt eindeloze herstartlussen (flapping) |
| `$MaxHerstartsPerUur` | Bovengrens voor automatische herstarts | Dwingt menselijke interventie af bij structurele uitval |
| `Invoke-RestMethod` (webhook) | Stuurt gestructureerde JSON-melding naar beheerteam | Snelle escalatie met servernaam, servicenaam en foutmelding |

## Stappenplan en voorbeeldscript

Plan dit script elke 5 minuten via Windows Task Scheduler onder een account met rechten om services te starten. Sla de webhook-URL op in een omgevingsvariabele (`$env:ALERT_WEBHOOK_URL`) zodat er geen gevoelige URL's in het script staan.

```powershell change
param(
    [string[]]$ServiceNamen = @('Spooler', 'W3SVC'),
    [int]$MaxHerstartsPerUur = 3,
    [string]$StatusBestand = 'C:\Beheer\State\service-watchdog.json',
    [string]$WebhookUrl = $env:ALERT_WEBHOOK_URL
)

function Send-AlertWebhook {
    param([string]$Titel, [string]$Bericht, [string]$Url)
    if ([string]::IsNullOrWhiteSpace($Url)) {
        Write-Warning "Geen webhook geconfigureerd. Melding: $Titel - $Bericht"
        return
    }
    $payload = @{
        title  = $Titel
        text   = $Bericht
        host   = $env:COMPUTERNAME
        time   = (Get-Date).ToUniversalTime().ToString('o')
    } | ConvertTo-Json -Compress
    Invoke-RestMethod -Uri $Url -Method Post -ContentType 'application/json' -Body $payload | Out-Null
}

New-Item -Path (Split-Path $StatusBestand) -ItemType Directory -Force | Out-Null
$historie = @{}
if (Test-Path $StatusBestand) {
    $geladen = Get-Content -Path $StatusBestand -Raw | ConvertFrom-Json -AsHashtable
    if ($geladen) { $historie = $geladen }
}

$nu = Get-Date
$grens = $nu.AddHours(-1)

foreach ($naam in $ServiceNamen) {
    $svc = Get-Service -Name $naam -ErrorAction SilentlyContinue
    if (-not $svc) {
        Write-Warning "Service '$naam' niet gevonden op $env:COMPUTERNAME."
        continue
    }

    if ($svc.StartType -eq 'Disabled' -or $svc.Status -eq 'Running') {
        continue
    }

    $recentePogingen = @()
    if ($historie.ContainsKey($naam)) {
        $recentePogingen = @($historie[$naam] | Where-Object { ([datetime]$_) -gt $grens })
    }

    if ($recentePogingen.Count -ge $MaxHerstartsPerUur) {
        $msg = "Service '$naam' op $env:COMPUTERNAME is gestopt en heeft de limiet van $MaxHerstartsPerUur herstarts per uur bereikt. Handmatige actie vereist."
        Write-Error $msg
        Send-AlertWebhook -Titel "ESCALATIE: $naam gestopt" -Bericht $msg -Url $WebhookUrl
        continue
    }

    try {
        Start-Service -Name $naam -ErrorAction Stop
        $svc.WaitForStatus('Running', [timespan]::FromSeconds(20))
        $recentePogingen += $nu.ToString('o')
        $historie[$naam] = $recentePogingen
        $msg = "Service '$naam' automatisch herstart op $env:COMPUTERNAME (poging $($recentePogingen.Count)/$MaxHerstartsPerUur in het laatste uur)."
        Write-Output $msg
        Send-AlertWebhook -Titel "Hersteld: $naam" -Bericht $msg -Url $WebhookUrl
    }
    catch {
        $recentePogingen += $nu.ToString('o')
        $historie[$naam] = $recentePogingen
        $msg = "Herstart van '$naam' op $env:COMPUTERNAME mislukt: $($_.Exception.Message)"
        Write-Error $msg
        Send-AlertWebhook -Titel "FOUT: herstart $naam mislukt" -Bericht $msg -Url $WebhookUrl
    }
}

$historie | ConvertTo-Json -Depth 4 | Set-Content -Path $StatusBestand -Encoding utf8
```

## Voorbeeld

```text output
Service 'Spooler' automatisch herstart op SRV-APP01 (poging 1/3 in het laatste uur).
```

## Veelvoorkomende fouten

- **Uitgeschakelde services toch herstarten**: Tijdens onderhoud zet een beheerder een service vaak op `Disabled`. Controleer altijd `$svc.StartType -eq 'Disabled'` zodat het script gepland onderhoud niet verstoort.
- **`ConvertFrom-Json -AsHashtable` in Windows PowerShell 5.1**: De parameter `-AsHashtable` bestaat alleen in PowerShell 7+. Gebruik in 5.1 een `[pscustomobject]` of zet de properties handmatig over naar een hashtable.
- **Geen time-out bij starten**: Een hangende service kan `Start-Service` laten blokkeren. Gebruik `$svc.WaitForStatus('Running', [timespan]::FromSeconds(20))` om voorspelbaar door te gaan.
- **Webhook-uitval laat het hele script crashen**: Plaats bij kritieke productieomgevingen een extra `try/catch` rond `Invoke-RestMethod` en schrijf fouten weg naar het Windows Event Log.

## Controle achteraf

Test het script eerst met een niet-kritieke testservice en controleer of het statusbestand de herstarttijdstempel netjes opslaat.

```powershell safe
Get-Service -Name Spooler | Select-Object Name, Status, StartType
Get-Content -Path 'C:\Beheer\State\service-watchdog.json'
```

---
id: auto-ps-certificate-pfx-import-export-script
title: PFX-certificaten veilig en geautomatiseerd importeren in LocalMachine
category: automatisering
subcategory: PowerShell
description: TLS-certificaten in PFX-formaat idempotent en zonder leesbaar wachtwoord in scripts importeren in de Windows LocalMachine-certificaatstore met PowerShell.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, PKI, TLS, Windows]
tags: [PowerShell, PKI, PFX, Import-PfxCertificate, Cert-drive, LocalMachine, thumbprint, TLS, beveiliging, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-basis, auto-ps-registry-bulk-audit-compliance, auto-ps-windows-service-health-auto-restart]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Import-PfxCertificate | https://learn.microsoft.com/en-us/powershell/module/pki/import-pfxcertificate | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het handmatig importeren van vernieuwde TLS-certificaten op meerdere web- en applicatieservers is tijdrovend en foutgevoelig: een vergeten tussenliggend certificaat of een verkeerde store (`CurrentUser` in plaats van `LocalMachine`) leidt direct tot TLS-fouten. Met de `PKI`-module van PowerShell importeer je PFX-bestanden idempotent in `Cert:\LocalMachine\My`, controleer je de geldigheid en kun je optioneel de oude binding direct bijwerken.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `Import-PfxCertificate` | Importeert een `.pfx`-bestand met privésleutel | Standaard cmdlet uit de ingebouwde Windows-module `PKI` |
| `Cert:\LocalMachine\My` | Persoonlijke certificaatstore van de computer | Vereist voor IIS, WinRM HTTPS en Windows-services |
| `SecureString` | Versleutelde opslag van het PFX-wachtwoord in geheugen | Voorkomt wachtwoorden in platte tekst in logs of scripts |
| `-Exportable` | Maakt de privésleutel later exporteerbaar | Alleen meegeven als het echt nodig is; standaard weglaten voor betere beveiliging |
| `Get-PfxData` | Leest metadata en thumbprint vóór import | Controleert idempotent of het certificaat al aanwezig is |

## Stappenplan en voorbeeldscript

Het onderstaande script leest het PFX-wachtwoord uit een omgevingsvariabele (`$env:PFX_PASSWORD`, bijvoorbeeld aangeleverd door een CI/CD-pipeline of SecretManagement), zet dit om naar een `SecureString`, controleert via `Get-PfxData` of de thumbprint al in `Cert:\LocalMachine\My` staat en importeert alleen wanneer het certificaat nog ontbreekt.

```powershell change
param(
    [Parameter(Mandatory)]
    [ValidateScript({ Test-Path $_ })]
    [string]$PfxPad,

    [string]$CertStore = 'Cert:\LocalMachine\My',
    [switch]$MaakExporteerbaar
)

if ([string]::IsNullOrWhiteSpace($env:PFX_PASSWORD)) {
    throw 'Omgevingsvariabele PFX_PASSWORD is niet ingesteld.'
}

$wachtwoord = ConvertTo-SecureString -String $env:PFX_PASSWORD -AsPlainText -Force

$pfxInfo = Get-PfxData -FilePath $PfxPad -Password $wachtwoord -ErrorAction Stop
$nieuwCert = $pfxInfo.EndEntityCertificates[0]
$thumbprint = $nieuwCert.Thumbprint

if ($nieuwCert.NotAfter -le (Get-Date)) {
    throw "Certificaat $thumbprint is al verlopen op $($nieuwCert.NotAfter)."
}

$bestaand = Get-ChildItem -Path $CertStore | Where-Object { $_.Thumbprint -eq $thumbprint }
if ($bestaand) {
    Write-Output "Certificaat '$($nieuwCert.Subject)' ($thumbprint) is al aanwezig in $CertStore."
    return
}

$importParams = @{
    FilePath          = $PfxPad
    CertStoreLocation = $CertStore
    Password          = $wachtwoord
    ErrorAction       = 'Stop'
}
if ($MaakExporteerbaar) {
    $importParams['Exportable'] = $true
}

$geimporteerd = Import-PfxCertificate @importParams
Write-Output "Geïmporteerd: $($geimporteerd.Subject) | Thumbprint: $($geimporteerd.Thumbprint) | Geldig tot: $($geimporteerd.NotAfter.ToString('yyyy-MM-dd'))"
```

## Voorbeeld

```text output
Geïmporteerd: CN=portal.bedrijf.nl | Thumbprint: 9A4F2C81E0B73D5512C8E4B6F0A91D2E3C4B5A6F | Geldig tot: 2027-12-09
```

## Veelvoorkomende fouten

- **Import in `CurrentUser` in plaats van `LocalMachine`**: Services zoals IIS en WinRM draaien onder systeemaccounts en kunnen certificaten in `Cert:\CurrentUser\My` niet zien. Gebruik altijd `Cert:\LocalMachine\My` met Administrator-rechten.
- **Onjuiste sleutelrechten voor applicatiepools**: Na import heeft alleen `SYSTEM` en `Administrators` toegang tot de privésleutel. Draait een service onder een eigen gMSA of serviceaccount, ken dan leesrechten toe op het sleutelbestand met `icacls` of `.NET RSA`-ACL's.
- **PFX-bestand achterlaten op schijf**: Een `.pfx` bevat de privésleutel. Verwijder tijdelijke PFX-bestanden na succesvolle import uit deploy-mappen.
- **Oude binding niet bijgewerkt**: Het importeren van een certificaat vervangt niet automatisch de IIS- of WinRM-binding; koppel de nieuwe thumbprint in een vervolgstap en herlaad de service.

## Controle achteraf

Verifieer dat het certificaat in de juiste store staat, dat `HasPrivateKey` op `True` staat en dat de keten geldig is.

```powershell safe
Get-ChildItem -Path 'Cert:\LocalMachine\My' |
    Where-Object { $_.Subject -like '*portal.bedrijf.nl*' } |
    Select-Object Subject, Thumbprint, HasPrivateKey, NotAfter
```

---
id: auto-ps-storage-volume-groei-waarschuwing
title: Schijfruimte en trendgroei op Windows-servers bewaken met PowerShell
category: automatisering
subcategory: PowerShell
description: Vrije schijfruimte op vaste volumes meten met Get-CimInstance, historische groei per dag berekenen en tijdig waarschuwen bij drempeloverschrijding.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, CIM, Windows Storage, Monitoring]
tags: [PowerShell, Get-CimInstance, Win32_LogicalDisk, schijfruimte, capaciteit, trendanalyse, drempelwaarde, monitoring, CSV, Windows]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-cim-wmi-systeeminventaris, auto-ps-windows-service-health-auto-restart, powershell-basis]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Get-CimInstance | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/get-ciminstance | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een statische melding bij "minder dan 10% vrije ruimte" komt op een 4 TB-dataschijf te vroeg (400 GB vrij) en op een snel vollopende logschijf te laat. Door naast het vrije percentage ook de dagelijkse groei uit een historisch CSV-bestand te berekenen, schat je hoeveel dagen er nog resteren tot een volume volloopt en kun je proactief ingrijpen vóórdat databases of applicaties vastlopen.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `Get-CimInstance Win32_LogicalDisk` | Haalt schijfgrootte en vrije ruimte op (lokaal of remote) | Filteren op `DriveType = 3` voor vaste lokale schijven |
| Waarschuwingsdrempel (`WarningPct`) | Eerste meldingsniveau (bijv. 20% vrij) | Tijdige signalering voor opschonen of uitbreiden |
| Kritieke drempel (`CriticalPct`) | Urgent meldingsniveau (bijv. 10% vrij) | Directe actie vereist |
| Trendbestand (`disk-history.csv`) | Slaat dagelijkse metingen op met tijdstempel | Berekent gemiddelde groei in GB per dag |
| `DagenResterend` | Schatting van resterende looptijd bij huidige groei | Signaleert snel groeiende volumes ruim op tijd |

## Stappenplan en voorbeeldscript

Het script meet alle vaste volumes op een lijst met servers, schrijft de huidige meting bij in een historiebestand en berekent op basis van de oudste meting binnen de laatste 7 dagen de gemiddelde groei per dag en het geschatte aantal resterende dagen.

```powershell change
param(
    [string[]]$Servers = @($env:COMPUTERNAME),
    [double]$WarningPct = 20,
    [double]$CriticalPct = 10,
    [int]$MinDagenWaarschuwing = 14,
    [string]$HistoriePad = 'C:\Beheer\Capacity\disk-history.csv'
)

New-Item -Path (Split-Path $HistoriePad) -ItemType Directory -Force | Out-Null
$nu = Get-Date

$historie = @()
if (Test-Path $HistoriePad) {
    $historie = Import-Csv -Path $HistoriePad
}

$nieuweMetingen = foreach ($server in $Servers) {
    $schijven = Get-CimInstance -ComputerName $server -ClassName Win32_LogicalDisk -Filter 'DriveType = 3' -ErrorAction Continue
    foreach ($disk in $schijven) {
        $grootteGB = [math]::Round($disk.Size / 1GB, 2)
        $vrijGB = [math]::Round($disk.FreeSpace / 1GB, 2)
        $gebruiktGB = [math]::Round(($disk.Size - $disk.FreeSpace) / 1GB, 2)
        $vrijPct = if ($disk.Size -gt 0) { [math]::Round(($disk.FreeSpace / $disk.Size) * 100, 1) } else { 0 }

        $eerdere = $historie |
            Where-Object {
                $_.Server -eq $server -and
                $_.Drive -eq $disk.DeviceID -and
                ([datetime]$_.Timestamp) -ge $nu.AddDays(-7)
            } |
            Sort-Object { [datetime]$_.Timestamp } |
            Select-Object -First 1

        $groeiPerDagGB = 0.0
        $dagenResterend = $null
        if ($eerdere) {
            $verstrekenDagen = ($nu - [datetime]$eerdere.Timestamp).TotalDays
            if ($verstrekenDagen -ge 0.5) {
                $groeiPerDagGB = [math]::Round(($gebruiktGB - [double]$eerdere.UsedGB) / $verstrekenDagen, 2)
                if ($groeiPerDagGB -gt 0.05) {
                    $dagenResterend = [math]::Floor($vrijGB / $groeiPerDagGB)
                }
            }
        }

        $status = 'OK'
        if ($vrijPct -le $CriticalPct -or ($null -ne $dagenResterend -and $dagenResterend -le 5)) {
            $status = 'CRITICAL'
        }
        elseif ($vrijPct -le $WarningPct -or ($null -ne $dagenResterend -and $dagenResterend -le $MinDagenWaarschuwing)) {
            $status = 'WARNING'
        }

        [pscustomobject]@{
            Timestamp      = $nu.ToString('o')
            Server         = $server
            Drive          = $disk.DeviceID
            SizeGB         = $grootteGB
            UsedGB         = $gebruiktGB
            FreeGB         = $vrijGB
            FreePct        = $vrijPct
            GroeiPerDagGB  = $groeiPerDagGB
            DagenResterend = if ($null -ne $dagenResterend) { $dagenResterend } else { '-' }
            Status         = $status
        }
    }
}

$nieuweMetingen | Export-Csv -Path $HistoriePad -NoTypeInformation -Append -Encoding utf8
$nieuweMetingen | Format-Table Server, Drive, SizeGB, FreeGB, FreePct, GroeiPerDagGB, DagenResterend, Status -AutoSize
```

## Voorbeeld

```text output
Server    Drive SizeGB FreeGB FreePct GroeiPerDagGB DagenResterend Status
======    ===== ====== ====== ======= ============= ============== ======
SRV-DB01  C:    100.00  42.30    42.3          0.12            352 OK
SRV-DB01  D:    500.00  88.50    17.7          7.40             11 WARNING
SRV-DB01  L:    200.00  16.20     8.1          4.10              3 CRITICAL
```

## Veelvoorkomende fouten

- **Mountpoints zonder schijfletter missen**: `Win32_LogicalDisk` toont alleen volumes met een stationsletter. Gebruik `Win32_Volume` wanneer SQL-servers of opslagclusters schijven koppelen aan mappen zonder letter.
- **CSV-historie oneindig laten groeien**: Zonder opschoning wordt het historiebestand na maanden groot en traag. Bewaar bijvoorbeeld alleen de laatste 30 dagen door periodiek te filteren en opnieuw weg te schrijven.
- **Groei berekenen over een te kort interval**: Als twee metingen slechts 5 minuten uit elkaar liggen, veroorzaakt een tijdelijke back-up een extreme extrapolatie. Eis daarom minimaal 0,5 tot 1 dag verschil (`$verstrekenDagen -ge 0.5`).
- **Verouderde `Get-WmiObject` gebruiken**: `Get-WmiObject` bestaat niet in PowerShell 7 en gebruikt DCOM. Gebruik altijd `Get-CimInstance` via WS-Man.

## Controle achteraf

Controleer of de nieuwe meting is toegevoegd aan het historiebestand en filter direct op afwijkende statussen.

```powershell safe
Import-Csv 'C:\Beheer\Capacity\disk-history.csv' | Select-Object -Last 5 | Format-Table Server, Drive, FreePct, Status -AutoSize
```

---
id: auto-ps-powershell-universal-web-dashboards
title: Beheerscripts veilig aanbieden via PowerShell Universal met RBAC en auditlog
category: automatisering
subcategory: PowerShell
description: Interne PowerShell-beheertaken gecontroleerd beschikbaar maken voor servicedesk en beheerders met invoervalidatie, rollen en auditlogging in PowerShell Universal.
kind: concept
platform: PowerShell 7
difficulty: gevorderd
tech: [PowerShell, PowerShell Universal, RBAC, Web UI]
tags: [PowerShell, PowerShell-Universal, self-service, RBAC, auditlog, invoervalidatie, dashboard, automatisering, servicedesk, beveiliging]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-basis, auto-ps-windows-service-health-auto-restart, auto-ps-wmi-event-log-csv-syslog-export]
status: practice
errorcodes: []
source: Ironman Software PowerShell Universal Docs | https://docs.powershelluniversal.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel terugkerende verzoeken bij de servicedesk — zoals het herstarten van een specifieke applicatiepool, het ontgrendelen van een AD-account of het opvragen van een rapport — vereisen verhoogde rechten die je niet aan elke medewerker rechtstreeks op een server wilt geven. Met PowerShell Universal (PSU) bied je deze scripts aan via een centrale webinterface of REST-endpoint met strikte invoervalidatie, rolgebaseerde toegang (RBAC) en volledige auditlogging.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| Scripts (`Automation > Scripts`) | Versiebeheerde PowerShell-scripts met parameterformulieren | Automatisch gegenereerde invoervelden op basis van `param()` |
| Roles & Authentication (RBAC) | Koppelt AD/Entra ID-groepen aan PSU-rollen | Servicedesk mag alleen goedgekeurde scripts uitvoeren |
| Environments | Kiest PowerShell-versie en uitvoeringsaccount (`Run As`) | Scheidt privileged serviceaccount van ingelogde gebruiker |
| `ValidateSet` / `ValidatePattern` | Beperkt toegestane parameterwaarden | Voorkomt command-injection en typefouten in de web-UI |
| Job History & Audit Log | Registreert wie wanneer met welke parameters iets uitvoerde | Volledige traceerbaarheid voor security en compliance |

## Stappenplan en voorbeeldscript

1. **Beperk de parameters in het script**: PowerShell Universal vertaalt `[ValidateSet()]` automatisch naar een dropdown-menu in de webinterface, zodat een gebruiker nooit willekeurige server- of servicenamen kan invullen.
2. **Log de aanroeper expliciet**: PSU stelt de variabele `$UAJob` en `$User` beschikbaar (of via de job-auditlog), zodat je ook in je eigen SIEM-logboek ziet welke servicedeskmedewerker de actie startte.
3. **Koppel een rol**: Wijs in PSU alleen de rol `Servicedesk` uitvoeringsrechten toe op dit script en draai het script onder een beperkt `Run As`-serviceaccount.

```powershell change
<#
.SYNOPSIS
    Herstart een goedgekeurde applicatieservice op een vaste set applicatieservers.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateSet('SRV-APP01', 'SRV-APP02')]
    [string]$ServerNaam,

    [Parameter(Mandatory)]
    [ValidateSet('W3SVC', 'Spooler')]
    [string]$ServiceNaam,

    [Parameter(Mandatory)]
    [ValidatePattern('^INC[0-9]{6}$')]
    [string]$TicketNummer
)

$uitvoerder = if ($User) { $User } else { $env:USERNAME }
$tijdstip = (Get-Date).ToUniversalTime().ToString('o')

Write-Output "[$tijdstip] Aanvraag door $uitvoerder voor ticket $TicketNummer : herstart $ServiceNaam op $ServerNaam"

try {
    Invoke-Command -ComputerName $ServerNaam -ScriptBlock {
        param($svc)
        Restart-Service -Name $svc -ErrorAction Stop
        Get-Service -Name $svc | Select-Object Name, Status
    } -ArgumentList $ServiceNaam -ErrorAction Stop

    $auditRegel = [pscustomobject]@{
        Timestamp = $tijdstip
        User      = $uitvoerder
        Ticket    = $TicketNummer
        Server    = $ServerNaam
        Service   = $ServiceNaam
        Result    = 'Success'
    }
    $auditRegel | ConvertTo-Json -Compress |
        Add-Content -Path 'C:\Beheer\PSU-Audit\service-restarts.ndjson' -Encoding utf8
}
catch {
    Write-Error "Herstart mislukt voor $ServiceNaam op $ServerNaam : $($_.Exception.Message)"
    throw
}
```

## Voorbeeld

```text output
[2026-12-09T15:12:04.219Z] Aanvraag door j.janssen@bedrijf.nl voor ticket INC042819 : herstart W3SVC op SRV-APP01

Name  Status
====  ======
W3SVC Running
```

## Veelvoorkomende fouten

- **Vrije tekstvelden gebruiken voor server- of commandonamen**: Zonder `ValidateSet` of strikte `ValidatePattern` kan een foutieve invoer een kritieke domeincontroller raken of onbedoelde commando's uitvoeren.
- **Script draaien onder Domain Admin**: Gebruik voor `Run As` altijd een minimaal bevoegd serviceaccount (least privilege) dat alleen rechten heeft op de betreffende doelsystemen en services.
- **Geen Git-koppeling op de PSU-repository**: Bewerk scripts niet uitsluitend live in de web-UI zonder versiebeheer. Koppel PSU aan een Git-repository met pull-request reviews.
- **Geen TLS op de PSU-webinterface**: Configureer altijd HTTPS met een geldig intern certificaat voordat je authenticatie en beheeracties openstelt.

## Controle achteraf

Test het script eerst met een ongeldig ticketnummer (bijv. `TEST123`) om te bevestigen dat de validatie de uitvoering weigert, en controleer daarna de auditregel na een geldige testrun.

```powershell safe
Get-Content -Path 'C:\Beheer\PSU-Audit\service-restarts.ndjson' -Tail 3
```

---
id: auto-ps-regex-switch-file-loganalyse
title: Grote IIS- en applicatielogs razendsnel filteren met switch -Regex -File
category: automatisering
subcategory: PowerShell
description: Gigabytes aan IIS- en applicatielogbestanden met minimaal geheugengebruik en hoge snelheid doorzoeken en samenvatten met PowerShell switch -Regex -File.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Regex, IIS, Loganalyse]
tags: [PowerShell, switch, Regex, File, IIS, loganalyse, performance, streaming, HTTP-500, troubleshooting]
wp: [P2-K1-W2, B1-K2-W1]
related: [regex-powershell-bash-praktijk, powershell-eventlog-rapport-script, powershell-basis]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell about_Switch | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_switch | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een IIS-webserver of applicatie plotseling HTTP 500-fouten of trage reactietijden geeft, zijn logbestanden vaak honderden megabytes tot enkele gigabytes groot. `Get-Content` laadt bij standaardgebruik elke regel als een apart object met metadata in de pipeline, wat traag is en veel geheugen kost. Met `switch -Regex -File` streamt PowerShell het bestand regel voor regel met een fractie van het RAM-gebruik en vele malen hogere verwerkingssnelheid.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `switch -Regex -File <pad>` | Streamt regels rechtstreeks van schijf en matcht regex-patronen | Hoogste snelheid in pure PowerShell zonder externe tools |
| `$Matches` | Automatische hashtable met regex-groepen van de huidige match | Direct extraheren van URL, statuscode en responstijd |
| `continue` in `switch` | Stopt verdere patroonchecks voor de huidige regel | Versnelt verwerking wanneer regels maar op één patroon passen |
| `[System.Collections.Generic.Dictionary]` | Snelle teller per endpoint of statuscode | Efficiënte aggregatie zonder tussentijdse objecten |
| `-CaseSensitive` | Maakt reguliere expressies hoofdlettergevoelig | Extra snelheidswinst bij exacte patronen zoals `POST` of `ERROR` |

## Stappenplan en voorbeeldscript

Het onderstaande script analyseert een W3C IIS-logbestand (`u_ex*.log`), slaat commentaarregels (`#...`) over, verzamelt alle HTTP 5xx-fouten en trage verzoeken (boven 2000 ms) en vat de top-endpoints samen.

```powershell safe
param(
    [Parameter(Mandatory)]
    [ValidateScript({ Test-Path $_ })]
    [string]$LogBestand,

    [int]$TraagDrempelMs = 2000
)

$totaalRegels = 0
$fouten5xx = 0
$trageVerzoeken = 0
$endpointFouten = @{}

$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()

switch -Regex -File $LogBestand {
    '^#' {
        # W3C-headerregel overslaan
        continue
    }
    '^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}\s+\S+\s+(?<method>GET|POST|PUT|DELETE)\s+(?<uri>\S+)\s+\S+\s+\d+\s+\S+\s+\S+\s+\S+\s+\S+\s+(?<status>\d{3})\s+\d+\s+\d+\s+(?<time>\d+)$' {
        $totaalRegels++
        $status = [int]$Matches['status']
        $duurMs = [int]$Matches['time']
        $uri = $Matches['uri']

        if ($status -ge 500) {
            $fouten5xx++
            if (-not $endpointFouten.ContainsKey($uri)) {
                $endpointFouten[$uri] = 0
            }
            $endpointFouten[$uri]++
        }

        if ($duurMs -ge $TraagDrempelMs) {
            $trageVerzoeken++
        }
        continue
    }
}

$stopwatch.Stop()

Write-Output "Bestand: $LogBestand"
Write-Output "Verwerkte regels: $totaalRegels in $($stopwatch.Elapsed.TotalSeconds.ToString('N2')) sec"
Write-Output "HTTP 5xx fouten : $fouten5xx"
Write-Output "Trage requests (>=$TraagDrempelMs ms): $trageVerzoeken"
Write-Output ''
Write-Output 'Top 5 endpoints met 5xx-fouten:'

$endpointFouten.GetEnumerator() |
    Sort-Object Value -Descending |
    Select-Object -First 5 |
    ForEach-Object {
        [pscustomobject]@{
            Endpoint = $_.Key
            Aantal   = $_.Value
        }
    } | Format-Table -AutoSize
```

## Voorbeeld

```text output
Bestand: C:\inetpub\logs\LogFiles\W3SVC1\u_ex261209.log
Verwerkte regels: 418920 in 2.84 sec
HTTP 5xx fouten : 37
Trage requests (>=2000 ms): 142

Top 5 endpoints met 5xx-fouten:
Endpoint                 Aantal
========                 ======
/api/v2/orders/checkout      24
/api/v2/auth/token            9
/reports/export               4
```

## Veelvoorkomende fouten

- **Kolomvolgorde in IIS-logs verschilt per server**: Controleer altijd de `#Fields:`-regel bovenaan het IIS-logbestand. Als extra velden zoals `cs(Referer)` of `sc-bytes` aan- of uitgezet zijn, moet de regex hierop aansluiten.
- **Vergeten `continue` bij meerdere `switch`-takken**: Zonder `continue` test PowerShell elke regel tegen alle volgende patronen in het `switch`-blok, wat onnodig CPU-tijd kost.
- **`Get-Content` gebruiken op multi-GB bestanden**: `Get-Content` zonder `-ReadCount` kan bij een 2 GB-bestand meerdere gigabytes RAM verbruiken. Gebruik `switch -File` of `[System.IO.File]::ReadLines()`.
- **Relatief pad meegeven aan `-File`**: Net als bij .NET-methoden is het bij geplande scripts veiliger het pad eerst met `(Resolve-Path $LogBestand).Path` om te zetten naar een absoluut pad.

## Controle achteraf

Controleer de uitkomst van het script door met `Select-String` een steekproef te nemen van één van de gevonden fout-endpoints.

```powershell safe
Select-String -Path 'C:\inetpub\logs\LogFiles\W3SVC1\u_ex261209.log' -Pattern '/api/v2/orders/checkout' |
    Select-Object -First 3 LineNumber, Line
```

---
id: auto-ps-cross-platform-paden-join-path
title: Cross-platform PowerShell-scripts schrijven voor Windows en Linux
category: automatisering
subcategory: PowerShell
description: PowerShell 7-scripts betrouwbaar laten draaien op zowel Windows als Linux met Join-Path, $IsWindows, $IsLinux, padscheiders en correcte regelafsluiting.
kind: reference
platform: PowerShell 7
difficulty: beginner
tech: [PowerShell, Linux, Windows, Cross-platform]
tags: [PowerShell, cross-platform, Join-Path, IsWindows, IsLinux, PathSeparator, UTF-8, LF, CRLF, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-basis, auto-ps-netwerk-ping-port-subnet-sweep, auto-ps-invoke-restmethod-paginatie-rate-limit]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Automatic Variables | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne hybride omgevingen en CI/CD-pipelines draaien PowerShell 7-scripts zowel op Windows-beheerstations als op Linux-runners (zoals GitHub Actions of Azure DevOps). Hardcoded paden met `C:\`, backslashes (`\`), hoofdletter-ongevoelige bestandsnamen en Windows-specifieke cmdlets zorgen ervoor dat een script op Linux direct breekt. Door enkele vaste cross-platform patronen toe te passen draait één codebase foutloos op beide besturingssystemen.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `Join-Path` | Bouwt paden op met de juiste scheidingsteken per OS | Vervangt `"$map\$bestand"` door `Join-Path $map $bestand` |
| `$IsWindows` / `$IsLinux` / `$IsMacOS` | Ingebouwde booleans in PowerShell 7 | OS-specifieke logica (bijv. pad naar temp- of configmap) |
| `[System.IO.Path]::GetTempPath()` | Geeft de tijdelijke map van het huidige OS terug | Werkt op Windows (`%TEMP%`) én Linux (`/tmp/`) |
| `[System.Environment]::NewLine` | Platformspecifieke regeleinde (`CRLF` of `LF`) | Voorkomt opmaakproblemen bij gegenereerde tekstbestanden |
| `-Encoding utf8NoBOM` | Schrijft UTF-8 zonder Byte Order Mark | Voorkomt problemen met Linux-tools zoals `bash`, `jq` en `grep` |
| `Get-Command` | Controleert of een externe binary beschikbaar is | Veilig controleren of `ssh`, `curl` of `git` aanwezig is |

## Stappenplan en voorbeeldscript

Onderstaand voorbeeldsjabloon kiest automatisch de juiste configuratiemap per besturingssysteem, bouwt bestandspaden op met `Join-Path`, gebruikt uitsluitend cross-platform .NET- en PowerShell-cmdlets en schrijft uitvoer als UTF-8 zonder BOM.

```powershell safe
#Requires -Version 7.0
[CmdletBinding()]
param(
    [string]$AppNaam = 'beheer-tool'
)

$configBasis = if ($IsWindows) {
    $env:ProgramData
}
elseif ($IsLinux) {
    '/etc'
}
elseif ($IsMacOS) {
    '/Library/Application Support'
}
else {
    [System.IO.Path]::GetTempPath()
}

$configMap = Join-Path -Path $configBasis -ChildPath $AppNaam
$logBestand = Join-Path -Path ([System.IO.Path]::GetTempPath()) -ChildPath "$AppNaam.log"

$osInfo = [pscustomobject]@{
    Platform     = if ($IsWindows) { 'Windows' } elseif ($IsLinux) { 'Linux' } else { 'Other' }
    PSVersion    = $PSVersionTable.PSVersion.ToString()
    ConfigMap    = $configMap
    LogBestand   = $logBestand
    PathSep      = [System.IO.Path]::DirectorySeparatorChar
    GitAanwezig  = [bool](Get-Command -Name 'git' -ErrorAction SilentlyContinue)
}

$osInfo | Format-List

# Voorbeeld van veilig wegschrijven zonder BOM
$regel = "$(Get-Date -Format 'o') | Gestart op $($osInfo.Platform)"
Add-Content -Path $logBestand -Value $regel -Encoding utf8NoBOM
```

## Voorbeeld

```text output
Platform    : Linux
PSVersion   : 7.4.6
ConfigMap   : /etc/beheer-tool
LogBestand  : /tmp/beheer-tool.log
PathSep     : /
GitAanwezig : True
```

## Veelvoorkomende fouten

- **Hoofdlettergevoeligheid op Linux-bestandssystemen**: Op Windows zijn `Config.json` en `config.json` identiek, maar op Linux (`ext4`) zijn het twee verschillende bestanden. Hanteer één consistente kleine-letters-conventie voor bestandsnamen.
- **Aliassen die botsen met Linux-commando's**: In PowerShell 7 op Linux zijn aliassen zoals `ls`, `curl`, `cat` en `rm` bewust verwijderd zodat de native Linux-commando's blijven werken. Gebruik in scripts altijd volledige cmdletnamen (`Get-ChildItem`, `Invoke-RestMethod`, `Remove-Item`).
- **Windows-only modules aanroepen zonder OS-check**: Cmdlets als `Get-WinEvent`, `Get-CimInstance` en `Get-Service` werken niet of beperkt op Linux. Controleer eerst `if ($IsWindows)` of gebruik platformonafhankelijke alternatieven.
- **UTF-8 met BOM wegschrijven**: Windows PowerShell 5.1 gebruikt standaard UTF-8 met BOM, waardoor Linux-scripts (bijv. een gegenereerd shellscript met `#!/usr/bin/env bash`) falen. Gebruik in PowerShell 7 altijd `-Encoding utf8NoBOM`.

## Controle achteraf

Voer het script uit op je lokale machine en controleer het aangemaakte logbestand en de gebruikte padscheiders.

```powershell safe
$logPad = Join-Path -Path ([System.IO.Path]::GetTempPath()) -ChildPath 'beheer-tool.log'
Get-Content -Path $logPad -Tail 3
```
