---
id: windows-netwerk-ping-pathping-tracert-client-vergelijking
title: Netwerkdiagnostiek op Windows-clients met ping, tracert en pathping
category: windows
subcategory: Netwerkdiagnostiek
description: Vergelijking en praktisch gebruik van ping, tracert en pathping voor het lokaliseren van verbindingsproblemen en pakketverlies op Windows-clients.
kind: reference
platform: Windows 10/11 & Windows Server 2022/2025
difficulty: beginner
tech: [Windows, ICMP, CMD, PowerShell]
tags: [ping, tracert, pathping, netwerkdiagnostiek, icmp, pakketverlies, latency, hop, troubleshooting, windows-client, netwerkbeheer]
wp: [B1-K2-W2, B1-K3-W1]
related: [ipconfig-ip-configuratie, cmd-basiscommandos-naslag, event-viewer-get-winevent-wevtutil, windows-powershell-get-service-dependentservices-herstart]
status: official
errorcodes: []
source: Microsoft Learn Windows Commands | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/pathping | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `ping`, `tracert` en `pathping` wanneer een Windows-client een server, gateway of internetdienst niet of traag kan bereiken. Met deze drie ingebouwde hulpprogramma's bepaal je stap voor stap of er basisbereikbaarheid is, via welke routers het verkeer loopt en op welke specifieke hop pakketverlies of vertraging ontstaat.

## Vergelijking van de drie hulpprogramma's

| Commando | Wat het meet | Gemiddelde duur | Beste inzetmoment |
| :--- | :--- | :--- | :--- |
| `ping` | Bereikbaarheid en round-trip tijd (RTT) naar het einddoel | Enkele seconden | Eerste snelle check van lokale stack, gateway, DNS en doelhost |
| `tracert` | Volledige route (alle tussenliggende hops) met drie RTT-metingen per hop | 10 tot 45 seconden | Zien waar verkeer stopt of onverwacht omgeleid wordt |
| `pathping` | Route per hop plus statistisch pakketverlies per link en per router | 2 tot 5 minuten | Aantonen van intermitterend pakketverlies op een specifieke hop |

> [!VERIFIEER] Firewalls en routers in bedrijfsnetwerken blokkeren ICMP Echo Request of ICMP Time Exceeded regelmatig. Een time-out (`*`) op een tussenliggende hop betekent daarom niet automatisch dat de verbinding daar stuk is; controleer altijd of de eindbestemming wel reageert en test zonodig met `Test-NetConnection -Port` op TCP-niveau.

## Belangrijkste commando's

Start altijd van dichtbij naar ver weg: eerst de eigen netwerkstack (`127.0.0.1`), daarna de default gateway, gevolgd door een interne server op IP en op hostnaam.

```cmd safe
ping -n 4 10.20.10.1
ping -n 4 SRV-01.contoso.local
ping -t -4 10.20.10.5
```

Met `-d` bij `tracert` en `-n` bij `pathping` sla je omgekeerde DNS-opzoekingen (PTR) over, waardoor de uitvoer aanzienlijk sneller verschijnt.

```cmd safe
tracert -d -h 15 10.20.10.5
pathping -n -q 25 -p 250 10.20.10.5
```

| Parameter | Commando | Betekenis |
| :--- | :--- | :--- |
| `-n 4` / `-t` | `ping` | Aantal echopakketten instellen of doorlopend pingen tot `Ctrl+C` |
| `-4` / `-6` | `ping`, `tracert`, `pathping` | IPv4 of IPv6 afdwingen |
| `-d` | `tracert` | Geen hostnamen opzoeken voor tussenliggende IP-adressen |
| `-n` | `pathping` | Geen hostnamen opzoeken (snellere route-opbouw) |
| `-q 25` | `pathping` | Aantal testpakketten per hop verlagen voor een snellere meting |

## Voorbeeld

Een medewerker op `PC-014` meldt dat de bestandsserver `SRV-01.contoso.local` (`10.20.10.5`) regelmatig hapert. Een `pathping`-meting toont aan dat het pakketverlies ontstaat op de koppeling na de lokale gateway.

```text output
C:\Users\beheerder> pathping -n -q 20 10.20.10.5

Tracing route to 10.20.10.5 over a maximum of 30 hops

  0  10.20.40.14
  1  10.20.40.1
  2  10.20.254.2
  3  10.20.10.5

Computing statistics for 15 seconds...
            Source to Here   This Node/Link
Hop  RTT    Lost/Sent = Pct  Lost/Sent = Pct  Address
  0                                           10.20.40.14
                                0/  20 =  0%   |
  1    1ms     0/  20 =  0%     0/  20 =  0%  10.20.40.1
                                4/  20 = 20%   |
  2   18ms     4/  20 = 20%     0/  20 =  0%  10.20.254.2
                                0/  20 =  0%   |
  3   19ms     4/  20 = 20%     0/  20 =  0%  10.20.10.5

Trace complete.
```

De kolom `This Node/Link` laat zien dat `4/20 = 20%` verlies optreedt op de link (`|`) tussen hop 1 (`10.20.40.1`) en hop 2 (`10.20.254.2`), niet op `SRV-01` zelf.

## Veelvoorkomende fouten

- Alleen op hostnaam pingen en vergeten op IP-adres te testen, waardoor een DNS-storing onterecht als routingprobleem wordt behandeld.
- Een `* * * Request timed out` bij een tussenliggende router in `tracert` aanzien voor pakketverlies terwijl de router alleen ICMP-antwoorden onderdrukt.
- `pathping` met standaardwaarden starten over een lang pad van 15 hops, waardoor de meting onnodig meer dan zes minuten duurt zonder `-q` of `-n`.
- Vergeten dat Windows-clients soms voorkeur geven aan IPv6, terwijl de interne routering of firewall-regel alleen voor IPv4 is ingericht.

## Controle achteraf

Verifieer na herstel van de netwerklink met een nieuwe korte `pathping`- of PowerShell-test dat er 0% pakketverlies optreedt en dat ook de benodigde TCP-poort (bijvoorbeeld SMB `445`) bereikbaar is.

```powershell safe
Test-NetConnection -ComputerName SRV-01.contoso.local -Port 445 -InformationLevel Detailed
```
---
id: windows-powershell-get-service-dependentservices-herstart
title: Windows-services en afhankelijke services beheren en herstarten met PowerShell
category: windows
subcategory: PowerShell & Services
description: Controleren van service-afhankelijkheden met Get-Service en veilig herstarten van Windows-services inclusief DependentServices met Restart-Service.
kind: procedure
platform: Windows 10/11 & Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, PowerShell, Windows Services]
tags: [get-service, restart-service, dependentservices, requiredservices, windows-services, powershell, herstarten, afhankelijkheden, dienstbeheer, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [services-processen-beheren, windows-powershell-get-process-cpu-geheugen-top, event-viewer-get-winevent-wevtutil, windows-powershell-get-scheduledtask-beheer-client]
status: official
errorcodes: []
source: Microsoft Learn PowerShell Management | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-service | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Get-Service` en `Restart-Service` wanneer een achtergronddienst op een Windows-client of -server vastloopt of een configuratiewijziging moet inlezen. Door vooraf zowel de vereiste als de afhankelijke services in kaart te brengen voorkom je dat onderliggende diensten ongemerkt gestopt blijven na een herstart.

## Overzicht van service-eigenschappen en cmdlets

| Onderdeel | Functie | Richting van afhankelijkheid |
| :--- | :--- | :--- |
| `Get-Service -RequiredServices` | Toont services die deze service zelf nodig heeft om te starten | Onderliggend (moet eerst draaien) |
| `Get-Service -DependentServices` | Toont services die stoppen zodra deze service wordt gestopt | Bovenliggend (stopt mee) |
| `Restart-Service -Force` | Herstart een service ook als er afhankelijke services actief zijn | Stopt en herstart afhankelijkheden |
| `Start-Service` / `Stop-Service` | Start of stopt een of meer services gericht | Handmatige volgorde mogelijk |

> [!VERIFIEER] In PowerShell 7 op Windows werkt `Get-Service` lokaal, maar de parameter `-ComputerName` is daar verwijderd; gebruik op externe hosts `Invoke-Command -ComputerName SRV-01 -ScriptBlock { ... }` in plaats van `-ComputerName`. Voor het herstarten van services is altijd een verhoogde sessie (Als administrator uitvoeren) vereist.

## Stappenplan in PowerShell

Controleer eerst de huidige status, het opstarttype en alle afhankelijke services van de doelservice (bijvoorbeeld `LanmanWorkstation` of `Spooler`).

```powershell safe
Get-Service -Name LanmanWorkstation | Format-Table Name, Status, StartType -AutoSize
Get-Service -Name LanmanWorkstation -RequiredServices
Get-Service -Name LanmanWorkstation -DependentServices
```

Leg vast welke afhankelijke services op dat moment de status `Running` hebben, zodat je na de herstart gericht kunt controleren of ze weer draaien.

```powershell safe
$actieveAfhankelijken = Get-Service -Name LanmanWorkstation -DependentServices |
    Where-Object { $_.Status -eq 'Running' }
$actieveAfhankelijken | Select-Object Name, DisplayName, Status
```

Voer de herstart uit met `-Force` en `-PassThru` in een administrator-sessie en start eventuele gestopte afhankelijke services expliciet opnieuw als deze niet automatisch hervatten.

```powershell change admin
Restart-Service -Name LanmanWorkstation -Force -PassThru
$actieveAfhankelijken | Where-Object { (Get-Service $_.Name).Status -ne 'Running' } | Start-Service -PassThru
```

## Voorbeeld

Op werkstation `PC-014` in `contoso.local` werkt de netwerkschijf-koppeling naar `SRV-01` niet meer. De beheerder controleert eerst de afhankelijkheden van `LanmanWorkstation` en voert een gecontroleerde herstart uit.

```text output
PS C:\Windows\System32> Get-Service -Name LanmanWorkstation -DependentServices

Status   Name               DisplayName
------   ----               -----------
Running  Browser            Computer Browser
Running  Netlogon           Netlogon
Stopped  SessionEnv         Remote Desktop Configuration

PS C:\Windows\System32> Restart-Service -Name LanmanWorkstation -Force -PassThru

Status   Name               DisplayName
------   ----               -----------
Running  LanmanWorkstation  Workstation

PS C:\Windows\System32> Get-Service -Name Netlogon, Browser | Format-Table Name, Status, StartType -AutoSize

Name     Status  StartType
----     ------  ---------
Browser  Running Manual
Netlogon Running Automatic
```

## Veelvoorkomende fouten

- `Restart-Service` zonder `-Force` uitvoeren op een service met actieve `DependentServices`, waardoor PowerShell stopt met de melding dat de service niet kan worden gestopt vanwege afhankelijke services.
- PowerShell starten zonder administratorrechten, wat resulteert in `Cannot open ... service on computer '.'` (`PermissionDenied`).
- Een service herstarten met `-Force` zonder achteraf te controleren of afhankelijke services met opstarttype `Manual` of `Automatic` ook weer zijn opgestart.
- De weergavenaam (`DisplayName`) verwarren met de korte servicenaam (`Name`), terwijl niet elke parameter beide zonder expliciete selectie accepteert.

## Controle achteraf

Controleer dat de hoofdservice en alle eerder actieve afhankelijke services weer op `Running` staan en inspecteer recente gebeurtenissen van de Service Control Manager in het systeemlogboek.

```powershell safe
Get-Service -Name LanmanWorkstation -DependentServices | Format-Table Name, Status, StartType -AutoSize
Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Service Control Manager'; StartTime = (Get-Date).AddMinutes(-10) } -MaxEvents 10 |
    Format-Table TimeCreated, Id, Message -Wrap
```
---
id: windows-powershell-get-process-cpu-geheugen-top
title: Top CPU- en geheugenverbruikers analyseren met Get-Process in PowerShell
category: windows
subcategory: PowerShell & Prestatiebeheer
description: Opsporen van processen met hoog CPU- of werkgeheugenverbruik op een Windows-client of server met Get-Process, Sort-Object en Select-Object.
kind: command
platform: Windows 10/11 & Windows Server 2022/2025
difficulty: beginner
tech: [Windows, PowerShell, Performance Monitoring]
tags: [get-process, cpu, geheugen, working-set, prestatiebeheer, powershell, sort-object, stop-process, monitoring, troubleshooting, windows-client]
wp: [B1-K2-W2, B1-K3-W1]
related: [services-processen-beheren, windows-powershell-get-service-dependentservices-herstart, event-viewer-get-winevent-wevtutil, windows-powershell-get-scheduledtask-beheer-client]
status: official
errorcodes: []
source: Microsoft Learn PowerShell Management | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-process | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Get-Process` wanneer een Windows-werkstation of -server traag reageert, ventilatoren constant draaien of applicaties vastlopen. Via de PowerShell-pipeline maak je in seconden een gesorteerde top-10 van processen op basis van CPU-tijd of werkgeheugen, ook wanneer Taakbeheer nauwelijks nog opent of je op afstand werkt.

## Belangrijkste eigenschappen van Get-Process

| Eigenschap | Alias | Betekenis | Let op bij interpretatie |
| :--- | :--- | :--- | :--- |
| `CPU` | — | Totale verwerkte processortijd in seconden sinds start van het proces | Cumulatief, geen direct percentage |
| `WorkingSet64` | `WS` | Fysiek werkgeheugen (RAM) in bytes dat het proces nu gebruikt | Delen door `1MB` voor leesbare MB-waarden |
| `PrivateMemorySize64` | `PM` | Privégeheugen in bytes dat niet gedeeld wordt met andere processen | Nuttig bij vermoeden van een geheugenlek |
| `Id` | `PID` | Unieke proces-ID van de lopende instantie | Gebruik bij meerdere gelijknamige processen |
| `Handles` | — | Aantal open systeemhandles van het proces | Sterk oplopende aantallen duiden op een handle-lek |

> [!VERIFIEER] De eigenschap `CPU` in `Get-Process` toont de opgetelde processortijd sinds de start van het proces, niet het actuele CPU-percentage. Voor live CPU-percentage per proces gebruik je `Get-Counter '\Process(*)\% Processor Time'`. Voor `-IncludeUserName` is een verhoogde PowerShell-sessie (Administrator) vereist.

## Commando's voor snelle top-analyses

Toon de tien grootste geheugenverbruikers overzichtelijk omgerekend naar megabytes.

```powershell safe
Get-Process |
    Sort-Object -Property WorkingSet64 -Descending |
    Select-Object -First 10 Name, Id,
        @{ Name = 'RAM_MB'; Expression = { [math]::Round($_.WorkingSet64 / 1MB, 1) } },
        @{ Name = 'CPU_s'; Expression = { [math]::Round($_.CPU, 1) } } |
    Format-Table -AutoSize
```

Toon de tien processen met de hoogste cumulatieve CPU-tijd en bekijk bij een verdacht proces het volledige uitvoerbare pad en de eigenaar.

```powershell safe admin
Get-Process |
    Sort-Object -Property CPU -Descending |
    Select-Object -First 10 Name, Id, CPU, Handles |
    Format-Table -AutoSize

Get-Process -Id 4812 -IncludeUserName | Select-Object Name, Id, UserName, Path, StartTime
```

Beëindig een aantoonbaar vastgelopen gebruikersproces alleen op basis van de exacte `Id` (`PID`) en test eventueel eerst met `-WhatIf`.

```powershell change
Stop-Process -Id 4812 -WhatIf
Stop-Process -Id 4812 -Force
```

## Voorbeeld

Op werkstation `PC-014` meldt een gebruiker dat Excel en de browser nauwelijks reageren. De beheerder vraagt de top-5 geheugenverbruikers op via PowerShell.

```text output
PS C:\Users\beheerder> Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 5 Name, Id, @{N='RAM_MB';E={[math]::Round($_.WorkingSet64/1MB,1)}}, @{N='CPU_s';E={[math]::Round($_.CPU,1)}} | Format-Table -AutoSize

Name           Id RAM_MB  CPU_s
----           -- ------  -----
msedge       4812 2480.6  412.4
Teams        6120 1124.2  188.9
EXCEL        2904  642.8   95.1
MsMpEng      3116  389.5  520.3
explorer     5044  198.4   64.7
```

Het proces `msedge` met PID `4812` gebruikt ruim 2,4 GB RAM en kan gericht gecontroleerd of beëindigd worden zonder andere browserinstanties blind te stoppen.

## Veelvoorkomende fouten

- `CPU` aanzien voor het actuele CPU-percentage, waardoor een langlopend systeemproces zoals `MsMpEng` onterecht als huidige piekbelaster wordt aangewezen.
- `Stop-Process -Name svchost` gebruiken in plaats van een specifieke `-Id`, waardoor meerdere kritieke Windows-services tegelijk worden afgebroken.
- Zonder administratorrechten proberen het `Path` of `UserName` van systeemprocessen uit te lezen, waardoor deze velden leeg blijven of een toegangsfout geven.
- Een proces direct beëindigen zonder eerst het bijbehorende pad of de gekoppelde service te controleren, waardoor een service zichzelf direct herstart of onopgeslagen werk verloren gaat.

## Controle achteraf

Controleer na het sluiten van het problematische proces of het proces daadwerkelijk weg is en of het beschikbare werkgeheugen op het systeem weer is genormaliseerd.

```powershell safe
Get-Process -Id 4812 -ErrorAction SilentlyContinue
Get-CimInstance -ClassName Win32_OperatingSystem |
    Select-Object CSName,
        @{ Name = 'Totaal_GB'; Expression = { [math]::Round($_.TotalVisibleMemorySize / 1MB, 1) } },
        @{ Name = 'Vrij_GB'; Expression = { [math]::Round($_.FreePhysicalMemory / 1MB, 1) } }
```
---
id: windows-powershell-get-scheduledtask-beheer-client
title: Geplande taken inspecteren en beheren op Windows-clients met Get-ScheduledTask
category: windows
subcategory: PowerShell & Automatisering
description: Opvragen, starten, uitschakelen en controleren van uitvoeringsresultaten van Windows-geplande taken met de ScheduledTasks-module in PowerShell.
kind: procedure
platform: Windows 10/11 & Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, PowerShell, Task Scheduler]
tags: [get-scheduledtask, get-scheduledtaskinfo, task-scheduler, geplande-taken, powershell, automatisering, disable-scheduledtask, start-scheduledtask, windows-client, beheer]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [windows-powershell-get-service-dependentservices-herstart, windows-powershell-get-process-cpu-geheugen-top, event-viewer-get-winevent-wevtutil, windows-powershell-get-localgroupmember-audit-client]
status: official
errorcodes: []
source: Microsoft Learn ScheduledTasks Module | https://learn.microsoft.com/en-us/powershell/module/scheduledtasks/get-scheduledtask | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik de `ScheduledTasks`-module in PowerShell om geplande taken op Windows-werkstations snel te inventariseren, handmatig te testen of tijdelijk uit te schakelen. Dit is onmisbaar bij het oplossen van mislukte onderhoudsscripts, terugkerende pop-ups of onverwachte achtergrondbelasting op clients.

## Overzicht van ScheduledTasks-cmdlets

| Cmdlet | Functie | Administrator nodig |
| :--- | :--- | :--- |
| `Get-ScheduledTask` | Lijst met taken, pad (`TaskPath`) en status (`Ready`, `Running`, `Disabled`) | Voor systeemtaken wel |
| `Get-ScheduledTaskInfo` | Laatste uitvoertijd, volgende uitvoertijd en `LastTaskResult` | Voor systeemtaken wel |
| `Start-ScheduledTask` | Start een taak direct buiten het ingestelde schema om | Ja |
| `Disable-ScheduledTask` | Schakelt een taak uit zonder deze te verwijderen | Ja |
| `Enable-ScheduledTask` | Activeert een eerder uitgeschakelde taak opnieuw | Ja |

> [!VERIFIEER] Een `LastTaskResult` van `0` betekent succesvol afgerond, terwijl `267009` (`0x41301`) aangeeft dat de taak momenteel nog draait en `267011` (`0x41303`) dat de taak nog nooit is uitgevoerd. Exacte returncodes van externe scripts hangen af van het aangeroepen programma of script.

## Inspecteren en beheren via PowerShell

Filter eigen beheertaken op taakpad of naam en bekijk direct wat de taak uitvoert (`Actions`) en onder welk account (`Principal`).

```powershell safe admin
Get-ScheduledTask -TaskPath '\Contoso\*' | Format-Table TaskName, State, TaskPath -AutoSize

$taak = Get-ScheduledTask -TaskName 'Client-LogCleanup' -TaskPath '\Contoso\'
$taak.Actions | Select-Object Execute, Arguments, WorkingDirectory
$taak.Principal | Select-Object UserId, LogonType, RunLevel
```

Controleer de laatste uitvoering en de resultaatcode met `Get-ScheduledTaskInfo`.

```powershell safe admin
Get-ScheduledTask -TaskPath '\Contoso\' | ForEach-Object {
    $info = Get-ScheduledTaskInfo -InputObject $_
    [PSCustomObject]@{
        TaskName       = $_.TaskName
        State          = $_.State
        LastRunTime    = $info.LastRunTime
        NextRunTime    = $info.NextRunTime
        LastTaskResult = $info.LastTaskResult
    }
} | Format-Table -AutoSize
```

Start een taak handmatig voor een test of schakel een problematische taak tijdelijk uit.

```powershell change admin
Start-ScheduledTask -TaskName 'Client-LogCleanup' -TaskPath '\Contoso\'
Disable-ScheduledTask -TaskName 'Client-LegacySync' -TaskPath '\Contoso\'
```

## Voorbeeld

Op werkstation `PC-014` in `contoso.local` blijkt de nachtelijke opschoontaak foutmeldingen te geven. De beheerder controleert de status en resultaatcodes van alle taken in de map `\Contoso\`.

```text output
PS C:\Windows\System32> Get-ScheduledTask -TaskPath '\Contoso\' | ForEach-Object { $i = Get-ScheduledTaskInfo $_; [PSCustomObject]@{ TaskName=$_.TaskName; State=$_.State; LastRun=$i.LastRunTime; Result=$i.LastTaskResult } } | Format-Table -AutoSize

TaskName          State    LastRun             Result
--------          -----    -------             ------
Client-LogCleanup Ready    02-12-2026 02:00:01      0
Client-LegacySync Ready    02-12-2026 03:00:00      1
Client-Inventory  Disabled 28-11-2026 08:15:00 267014
```

`Client-LegacySync` gaf resultaatcode `1` (algemene scriptfout) en wordt na onderzoek met `Disable-ScheduledTask` buiten gebruik gesteld tot het script is hersteld.

## Veelvoorkomende fouten

- De trailing backslash in `-TaskPath '\Contoso\'` vergeten, waardoor `Get-ScheduledTask` geen resultaten teruggeeft of een ongeldig pad meldt.
- Een taak testen zonder rekening te houden met het `Principal`-account (`SYSTEM` versus ingelogde gebruiker), waardoor een script handmatig wel werkt maar gepland geen toegang heeft tot een netwerkshare.
- Een defecte taak direct verwijderen met `Unregister-ScheduledTask` in plaats van eerst `Disable-ScheduledTask` te gebruiken, waardoor de configuratie voor analyse verloren gaat.
- Vergeten de geschiedenis van Task Scheduler (`Microsoft-Windows-TaskScheduler/Operational`) in te schakelen of uit te lezen bij terugkerende foutcodes.

## Controle achteraf

Verifieer na het aanpassen of handmatig starten van een taak dat `State` klopt en `LastTaskResult` op `0` staat.

```powershell safe admin
Get-ScheduledTask -TaskName 'Client-LogCleanup' -TaskPath '\Contoso\' | Select-Object TaskName, State
Get-ScheduledTaskInfo -TaskName 'Client-LogCleanup' -TaskPath '\Contoso\' | Select-Object LastRunTime, NextRunTime, LastTaskResult
```
---
id: windows-powershell-get-localgroupmember-audit-client
title: Lokale groepsleden en beheerrechten auditen met Get-LocalGroupMember
category: windows
subcategory: PowerShell & Beveiliging
description: Controleren en opschonen van leden van lokale Windows-groepen zoals Administrators met de LocalAccounts-module voor beveiligingsaudits op werkstations.
kind: procedure
platform: Windows 10/11 & Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, PowerShell, LocalAccounts, Beveiliging]
tags: [get-localgroupmember, administrators, lokale-groepen, audit, least-privilege, powershell, localaccounts, beveiliging, werkstation, toegangsbeheer]
wp: [B1-K2-W1, B1-K3-W2, P2-K1-W2]
related: [ntfs-rechten-icacls, gpupdate-gpresult, event-viewer-get-winevent-wevtutil, windows-powershell-get-scheduledtask-beheer-client]
status: official
errorcodes: []
source: Microsoft Learn LocalAccounts Module | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.localaccounts/get-localgroupmember | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Get-LocalGroupMember` om te controleren welke lokale accounts, domeinaccounts en domeingroepen lid zijn van gevoelige lokale groepen op een Windows-client of lidserver. Met deze periodieke audit dwing je het principe van *least privilege* af en spoor je onbevoegde lokale beheerders vroegtijdig op.

## Belangrijke lokale groepen en cmdlets

| Groep of cmdlet | Doel bij beveiligingsaudit | Verwacht lidmaatschap op standaardclient |
| :--- | :--- | :--- |
| `Administrators` | Volledige beheerrechten op het systeem | Alleen ingebouwde Administrator, `Domain Admins` en aangewezen werkstationbeheergroep |
| `Remote Desktop Users` | Toegang via RDP zonder beheerrechten | Leeg op standaardwerkstations tenzij expliciet goedgekeurd |
| `Backup Operators` | Bestanden lezen en herstellen voorbij NTFS-rechten | Standaard leeg op eindgebruikers-clients |
| `Get-LocalGroupMember` | Lijst van directe leden opvragen (inclusief `ObjectClass` en `PrincipalSource`) | Alleen-lezen inspectie |
| `Remove-LocalGroupMember` | Onbevoegd account of groep verwijderen uit een lokale groep | Vereist administratorrechten |

> [!VERIFIEER] Op Nederlandstalige Windows-installaties kunnen ingebouwde groepsnamen afwijken (al heet `Administrators` meestal gelijk, terwijl `Users` bijvoorbeeld `Gebruikers` heet). Gebruik bij twijfel de vaste SID `S-1-5-32-544` om taalonafhankelijk de lokale beheerdersgroep op te vragen. De `Microsoft.PowerShell.LocalAccounts`-module is niet beschikbaar op Domain Controllers.

## Audit- en opschooncommando's

Vraag de leden van `Administrators` op en toon herkomst (`PrincipalSource`: `Local`, `ActiveDirectory` of `AzureAD`) en type (`User` of `Group`).

```powershell safe
Get-LocalGroupMember -Group 'Administrators' |
    Format-Table Name, ObjectClass, PrincipalSource, SID -AutoSize
```

Gebruik de vaste SID als je een script maakt dat op zowel Engelstalige als Nederlandstalige Windows-clients moet werken.

```powershell safe
$adminGroep = Get-LocalGroup -SID 'S-1-5-32-544'
Get-LocalGroupMember -Group $adminGroep.Name |
    Select-Object Name, ObjectClass, PrincipalSource |
    Export-Csv -Path 'C:\Temp\audit-local-admins.csv' -NoTypeInformation -Encoding UTF8
```

Verwijder een tijdelijk of onbevoegd toegevoegd gebruikersaccount uit de lokale beheerdersgroep in een verhoogde sessie.

```powershell change admin
Remove-LocalGroupMember -Group 'Administrators' -Member 'CONTOSO\j.devries' -WhatIf
Remove-LocalGroupMember -Group 'Administrators' -Member 'CONTOSO\j.devries'
```

## Voorbeeld

Tijdens een maandelijkse werkstation-audit op `PC-014` in `contoso.local` controleert de systeembeheerder de lokale `Administrators`-groep en ontdekt een achtergebleven gebruikersaccount.

```text output
PS C:\Windows\System32> Get-LocalGroupMember -Group 'Administrators' | Format-Table Name, ObjectClass, PrincipalSource -AutoSize

Name                           ObjectClass PrincipalSource
----                           ----------- ---------------
PC-014\Administrator           User        Local
CONTOSO\Domain Admins          Group       ActiveDirectory
CONTOSO\GRP-Workstation-Admins Group       ActiveDirectory
CONTOSO\j.devries              User        ActiveDirectory

PS C:\Windows\System32> Remove-LocalGroupMember -Group 'Administrators' -Member 'CONTOSO\j.devries'
```

Na het verwijderen behoudt alleen het aangewezen beheer via `CONTOSO\GRP-Workstation-Admins` lokale beheerrechten op `PC-014`.

## Veelvoorkomende fouten

- `Get-LocalGroupMember` falend zien met `Failed to compare two elements in the array` wanneer er een verwijderde (onopgeloste) SID uit Active Directory of Microsoft Entra ID in de groep staat; gebruik dan als fallback `net localgroup Administrators` om de ruwe SID zichtbaar te maken.
- Alleen directe groepsleden controleren en vergeten dat een domeingroep zoals `GRP-Workstation-Admins` zelf geneste gebruikers kan bevatten.
- Een account handmatig uit `Administrators` verwijderen zonder te controleren of een Group Policy Preference of Restricted Groups-beleid het account bij de volgende `gpupdate` weer terugzet.
- Vergeten dat een verwijderde gebruiker pas echt zonder beheerrechten werkt na opnieuw aanmelden, omdat het huidige toegangstoken de oude groepslidmaatschappen vasthoudt.

## Controle achteraf

Vraag het groepslidmaatschap opnieuw op en controleer in het Security-logboek event ID `4733` (lid verwijderd uit beveiligde lokale groep) om de wijziging aantoonbaar vast te leggen.

```powershell safe admin
Get-LocalGroupMember -Group 'Administrators' | Format-Table Name, ObjectClass, PrincipalSource -AutoSize
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4733; StartTime = (Get-Date).AddMinutes(-15) } -MaxEvents 5 |
    Format-Table TimeCreated, Id, Message -Wrap
```
