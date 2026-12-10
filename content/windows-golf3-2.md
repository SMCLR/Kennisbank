---
id: windows-systeminfo-msinfo32-hardware-inventaris
title: Hardware- en systeeminventarisatie met systeminfo en msinfo32
category: windows
subcategory: Diagnostiek en inventarisatie
description: Verzamel snel OS-versie, patchniveau, BIOS-gegevens en hardware-inventarisatie op Windows-clients en servers met systeminfo en msinfo32.
kind: command
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: beginner
tech: [Windows, CMD, PowerShell, msinfo32, systeminfo]
tags: [systeminfo, msinfo32, hardware-inventaris, systeeminformatie, bios, hotfix, patches, inventarisatie, nfo, hardware, clientbeheer, diagnostiek]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W1]
related: [windows-dxdiag-grafische-audio-diagnose-client, windows-perfmon-processen-schijf-bottleneck-client, cmd-basiscommandos-naslag, ipconfig-ip-configuratie]
status: official
errorcodes: []
source: Microsoft Learn systeminfo en msinfo32 | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/systeminfo | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `systeminfo` en `msinfo32` wanneer je snel een betrouwbaar overzicht nodig hebt van een Windows-werkstation of server. Dit is essentieel bij incidentafhandeling, CMDB-registratie, garantiecontrole, driverproblemen en het controleren van geïnstalleerde Windows-updates (KB-hotfixes) of BIOS-versies.

## Overzicht van opties en schakelaars

| Commando of optie | Werking | Gebruikssituatie |
| :--- | :--- | :--- |
| `systeminfo` | Toont OS-build, uptime, geheugen, netwerkkaarten en hotfixes | Snelle tekstuele controle in terminal |
| `systeminfo /s <host>` | Vraagt systeeminformatie op van een remote systeem | Inventarisatie vanaf een beheerstation |
| `systeminfo /fo csv` | Exporteert uitvoer in CSV-formaat voor scripts of Excel | Bulkinventarisatie in documentatie |
| `msinfo32` | Opent de grafische Systeeminformatie-tool | Diepgaande hardware- en driveranalyse |
| `msinfo32 /nfo <pad>` | Slaat een volledig `.nfo`-rapport op (XML-formaat) | Ticketbijlage voor tweede- of derdelijnsbeheer |
| `msinfo32 /report <pad>` | Exporteert alle categorieën als plat tekstbestand | Doorzoekbaar logbestand zonder GUI |

## Praktische commando's

Lokale inventarisatie opvragen en direct filteren op OS-versie, opstarttijd en BIOS-versie:

```powershell safe
systeminfo | Select-String -Pattern "Host Name|OS Name|OS Version|System Boot Time|System Model|BIOS Version"
```

CSV-export maken en opslaan voor documentatie of een wijzigingsverzoek:

```powershell safe
systeminfo /fo csv > C:\Temp\inventaris-PC014.csv
```

Volledig `.nfo`-rapport of tekstueel rapport genereren met `msinfo32` vanuit de opdrachtregel:

```cmd safe
msinfo32 /nfo C:\Temp\PC-014-rapport.nfo
msinfo32 /report C:\Temp\PC-014-rapport.txt
```

Alleen specifieke categorieën exporteren met `msinfo32` (bijvoorbeeld probleemapparaten en opstartprogramma's) om een compact rapport te maken:

```cmd safe
msinfo32 /categories +ComponentsProblemDevices+SWEnvStartupPrograms /report C:\Temp\PC-014-problemen.txt
```

> [!VERIFIEER] De exacte veldnamen in `systeminfo` (zoals `Host Name` versus `Hostnaam`) zijn afhankelijk van de weergavetaal van Windows. Pas filterpatronen aan op een Nederlandstalige Windows-installatie.

## Voorbeeld

Hieronder zie je een ingekorte voorbeelduitvoer van `systeminfo` op een Windows 11-client in het domein `contoso.local`:

```text output
Host Name:                 PC-014
OS Name:                   Microsoft Windows 11 Pro
OS Version:                10.0.26100 N/A Build 26100
OS Manufacturer:           Microsoft Corporation
System Manufacturer:       Dell Inc.
System Model:              Latitude 5540
System Type:               x64-based PC
BIOS Version:              Dell Inc. 1.14.0, 12-08-2026
System Boot Time:          02-12-2026, 08:12:44
Total Physical Memory:     16.082 MB
Available Physical Memory: 9.410 MB
Domain:                    contoso.local
Logon Server:              \\DC-01
Hotfix(s):                 4 Hotfix(s) Installed.
                           [01]: KB5046617
                           [02]: KB5045934
Network Card(s):           1 NIC(s) Installed.
                           [01]: Intel(R) Ethernet Connection (16) I219-LM
                                 IP address(es)
                                 [01]: 10.20.10.54
```

## Veelvoorkomende fouten

- **Lege doelmap bij `/nfo` of `/report`:** `msinfo32` maakt geen ontbrekende bovenliggende mappen aan; maak `C:\Temp` eerst aan voordat je het commando uitvoert.
- **Taalafhankelijk filteren in scripts:** Filteren op Engelse tekst zoals `OS Version` geeft geen resultaat op een Nederlandse Windows-client; gebruik in scripts liever `Get-ComputerInfo` of CIM-klassen.
- **Toegang geweigerd op een remote host (`/s`):** Remote uitlezen vereist beheerdersrechten en bereikbare WMI/RPC-poorten in de Windows Firewall op het doelsysteem.
- **Vergeten dat `msinfo32` asynchroon start:** Vanuit PowerShell keert de prompt soms direct terug terwijl het `.nfo`-bestand nog wordt opgebouwd; wacht tot het proces `msinfo32.exe` is beëindigd.

## Controle achteraf

Controleer na het exporteren of de bestanden daadwerkelijk zijn gevuld en niet 0 bytes groot zijn:

```powershell safe
Get-Item C:\Temp\PC-014-rapport.nfo, C:\Temp\PC-014-rapport.txt | Select-Object Name, Length, LastWriteTime
```
---
id: windows-dxdiag-grafische-audio-diagnose-client
title: Grafische en audioproblemen analyseren met dxdiag
category: windows
subcategory: Diagnostiek en inventarisatie
description: Diagnoseer beeldscherm-, GPU-driver- en geluidsproblemen op Windows-werkstations met DirectX Diagnostic Tool (dxdiag).
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, DirectX, dxdiag, GPU, Audio]
tags: [dxdiag, directx, gpu, videokaart, audio, geluid, driver, whql, beeldscherm, clientbeheer, troubleshooting, grafisch]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [windows-systeminfo-msinfo32-hardware-inventaris, windows-perfmon-processen-schijf-bottleneck-client, wsrv-troubleshoot-sfc-dism-component-store, event-viewer-get-winevent-wevtutil]
status: official
errorcodes: []
source: Microsoft Support DirectX Diagnostic Tool | https://support.microsoft.com/en-us/windows/open-and-run-dxdiag-exe-dad7792c-2ad5-f6cd-5a37-bf92228dfd85 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `dxdiag` (DirectX Diagnostic Tool) bij klachten over flikkerende schermen, ontbrekende hardwareversnelling, lage grafische prestaties, wegvallend geluid of crashende video- en vergaderapplicaties. De tool toont direct de actieve GPU- en audiodrivers, driverdatums, WHQL-handtekeningen en eventuele foutmeldingen per onderdeel.

## Belangrijkste tabbladen en parameters

| Onderdeel of schakelaar | Inhoud / functie | Waar let je op als beheerder |
| :--- | :--- | :--- |
| Tabblad `Systeem` | BIOS, processor, geheugen en DirectX-versie | Controleer of DirectX 12 actief is en voldoende RAM vrij is |
| Tabblad `Beeldscherm` | GPU-chip, VRAM, WDDM-versie en driverdatum | Herken `Microsoft Basic Display Adapter` (ontbrekende driver) |
| Tabblad `Geluid` | Actieve audiodevices, standaardapparaat en audiodriver | Controleer driverversie en foutmeldingen onder `Opmerkingen` |
| Tabblad `Invoer` | Aangesloten USB- en HID-invoerapparaten | Spoor conflicterende randapparatuur op |
| `dxdiag /t <pad>` | Exporteert diagnose stil naar een plat `.txt`-bestand | Ideaal voor remote support via ticket of helpdesk |
| `dxdiag /x <pad>` | Exporteert diagnose naar een gestructureerd `.xml`-bestand | Geschikt voor geautomatiseerde verwerking |
| `dxdiag /whql:off` | Slaat online WHQL-certificaatcontrole over | Voorkomt vertraging in afgesloten bedrijfsnetwerken |

## Stappenplan voor diagnose

Start `dxdiag` stil vanaf een client om een rapport te genereren zonder pop-up voor WHQL-controle:

```cmd safe
dxdiag /whql:off /t C:\Temp\dxdiag-PC014.txt
```

Zoek in het gegenereerde tekstbestand direct naar de videokaart, het driverversienummer, het stuurprogrammamodel (WDDM) en de sectie `Diagnostics`:

```powershell safe
Select-String -Path C:\Temp\dxdiag-PC014.txt -Pattern "Card name:|Driver Version:|Driver Date/Size:|Driver Model:|Description:|Notes:|Problem signature"
```

Controleer aanvullend in PowerShell of alle beeldscherm- en audioapparaten zonder foutcode in Apparaatbeheer staan:

```powershell safe
Get-PnpDevice -Class Display, Media | Select-Object Status, Class, FriendlyName, InstanceId | Format-Table -AutoSize
```

> [!VERIFIEER] De exacte tabbladnamen en veldkoppen in de tekstexport (zoals `Card name:` of `Opmerkingen`) kunnen verschillen tussen Engelstalige en Nederlandstalige Windows-versies en tussen Windows 10 en Windows 11.

## Voorbeeld

Uitsnede van een tekstexport uit `dxdiag /t C:\Temp\dxdiag-PC014.txt` op werkstation `PC-014` waarbij een verouderde grafische driver zichtbaar wordt:

```text output
------------------
System Information
------------------
      Machine name: PC-014
  Operating System: Windows 11 Enterprise 64-bit (10.0, Build 26100)
          BIOS: 1.14.0 (type: UEFI)
     Processor: 13th Gen Intel(R) Core(TM) i5-1345U (12 CPUs), ~1.6GHz
        Memory: 16384MB RAM
DirectX Version: DirectX 12

---------------
Display Devices
---------------
           Card name: Intel(R) Iris(R) Xe Graphics
        Manufacturer: Intel Corporation
    Dedicated Memory: 128 MB
       Shared Memory: 8041 MB
      Driver Version: 31.0.101.4255
        Driver Model: WDDM 3.1
               Notes: No problems found.

-------------
Sound Devices
-------------
         Description: Realtek(R) Audio
      Driver Version: 6.0.9597.1
               Notes: No problems found.
```

## Veelvoorkomende fouten

- **Uitvoeren via een RDP-sessie:** Tijdens een Remote Desktop-verbinding toont `dxdiag` vaak de `Microsoft Remote Display Adapter` in plaats van de fysieke videokaart; voer het rapport lokaal of via een console-sessie uit.
- **Te vroeg het uitvoerbestand lezen:** `dxdiag /t` schrijft op de achtergrond en heeft vaak 5 tot 15 seconden nodig; lees het bestand pas nadat `dxdiag.exe` is afgesloten.
- **`Microsoft Basic Display Adapter` negeren:** Als deze adapter bij `Card name` staat, ontbreekt de leveranciersdriver volledig en werkt hardwareversnelling niet.
- **WHQL-prompt blokkeert scripting:** Zonder `/whql:off` kan op een nieuwe sessie een dialoogvenster verschijnen dat op gebruikersinvoer wacht.

## Controle achteraf

Verifieer na het updaten of opnieuw installeren van de GPU- of audiodriver dat `dxdiag` een nieuwe driverversie rapporteert en onder `Notes` geen fouten meer meldt:

```powershell safe
Start-Process -FilePath "dxdiag.exe" -ArgumentList "/whql:off /t C:\Temp\dxdiag-controle.txt" -Wait
Select-String -Path C:\Temp\dxdiag-controle.txt -Pattern "Card name:|Driver Version:|Notes:"
```
---
id: windows-eventvwr-aangepaste-weergave-filter-xml
title: Aangepaste weergaven en XML-filters bouwen in Event Viewer
category: windows
subcategory: Logboeken en auditing
description: Maak herbruikbare aangepaste weergaven en gerichte XPath XML-filters in Windows Logboeken (eventvwr.msc) om sneller incidenten te vinden.
kind: procedure
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, Event Viewer, XPath, XML, PowerShell]
tags: [eventvwr, event viewer, logboeken, custom view, aangepaste weergave, xml filter, xpath, event id, security log, auditing, troubleshooting, get-winevent]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [windows-wevtutil-logboeken-exporteren-archiveren, event-viewer-get-winevent-wevtutil, services-processen-beheren, windows-opstartproblemen-bcdedit-winre]
status: official
errorcodes: []
source: Microsoft Learn Consuming Events en XPath queries | https://learn.microsoft.com/en-us/windows/win32/wes/consuming-events | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard bevatten de Windows-logboeken `Application`, `System` en `Security` duizenden meldingen per dag. Met een aangepaste weergave (`Custom View`) en een XML-filter op basis van XPath filter je razendsnel op specifieke Event ID's, tijdvakken, ernstniveaus of zelfs een specifieke gebruikersnaam of IP-adres binnen `EventData`.

## Overzicht van XPath-velden voor Event Viewer

| XML-element of filter | Betekenis | Voorbeeldwaarde |
| :--- | :--- | :--- |
| `Level` | Ernstniveau (1=Kritiek, 2=Fout, 3=Waarschuwing, 4=Info) | `(Level=1 or Level=2)` |
| `EventID` | Specifiek gebeurtenisnummer | `(EventID=4625 or EventID=4740)` |
| `TimeCreated[@SystemTime]` | Tijdfilter via `timediff` in milliseconden | `timediff(@SystemTime) <= 86400000` |
| `Provider[@Name]` | Specifieke bron of service | `Provider[@Name='Service Control Manager']` |
| `EventData/Data[@Name]` | Filter op veld in de details van een event | `Data[@Name='TargetUserName']='j.jansen'` |
| `Suppress` | Sluit ruis of bekende onschuldige events uit | Uitsluiten van specifieke Event ID's |

## Stappenplan in Event Viewer

1. Open Logboeken met `eventvwr.msc` (als administrator wanneer je ook het `Security`-logboek wilt opnemen).
2. Klik rechts op `Aangepaste weergaven` (`Custom Views`) en kies `Aangepaste weergave maken`.
3. Selecteer het tabblad `XML` en vink `Query handmatig bewerken` aan.
4. Plak de XPath-query, klik op `OK` en geef de weergave een herkenbare naam, zoals `Aanmeldfouten 24u`.

Onderstaande XML-query toont mislukte aanmeldingen (`4625`) en accountvergrendelingen (`4740`) van de afgelopen 24 uur voor een specifieke gebruiker, terwijl bekende systeemruis optioneel onderdrukt kan worden:

```xml safe
<QueryList>
  <Query Id="0" Path="Security">
    <Select Path="Security">
      *[System[(EventID=4625 or EventID=4740) and TimeCreated[timediff(@SystemTime) &lt;= 86400000]]]
      and
      *[EventData[Data[@Name='TargetUserName']='j.jansen']]
    </Select>
  </Query>
</QueryList>
```

Je kunt exact dezelfde XML-query hergebruiken in PowerShell met `Get-WinEvent -FilterXml` voor snelle controle of rapportage op een server:

```powershell safe admin
$xmlQuery = @"
<QueryList>
  <Query Id="0" Path="System">
    <Select Path="System">
      *[System[(Level=1 or Level=2) and TimeCreated[timediff(@SystemTime) &lt;= 86400000]]]
    </Select>
    <Suppress Path="System">
      *[System[(EventID=10016)]]
    </Suppress>
  </Query>
</QueryList>
"@
Get-WinEvent -FilterXml $xmlQuery | Select-Object TimeCreated, Id, ProviderName, Message -First 10
```

> [!VERIFIEER] Windows Event Log ondersteunt een beperkte subset van XPath 1.0 (zoals geen `contains()` of geavanceerde functies). Gebruik altijd `&lt;` en `&gt;` in plaats van losse vergelijkingstekens binnen XML-query's.

## Voorbeeld

Resultaat van bovenstaande PowerShell-query op server `SRV-01.contoso.local` (`10.20.10.5`) waarbij kritieke en foutmeldingen uit `System` worden getoond zonder DCOM-ruis (`10016`):

```text output
TimeCreated          Id ProviderName            Message
-----------          -- ------------            -------
02-12-2026 09:41:12 7031 Service Control Manager The Print Spooler service terminated unexpectedly.
02-12-2026 09:14:03 7000 Service Control Manager The ContosoAgent service failed to start due to logon failure.
02-12-2026 08:52:47   55 ntfs                    A corruption was discovered in the file system structure on volume D:.
```

## Veelvoorkomende fouten

- **Niet-geëscapete `<` of `>` tekens in XML:** Een losse `<=` veroorzaakt direct een syntaxisfout in Event Viewer; schrijf altijd `&lt;=`.
- **Verkeerde hoofdletters in `Data[@Name=...]`:** XPath-veldnamen zoals `TargetUserName` of `IpAddress` zijn hoofdlettergevoelig; controleer de exacte naam eerst op het tabblad `Details` -> `XML-weergave` van een voorbeeldevent.
- **Onvoldoende rechten op het Security-log:** Zonder verhoogde rechten (`Run as administrator`) geeft een aangepaste weergave op `Security` een foutmelding of blijft leeg.
- **Te brede query over alle logboeken tegelijk:** Het selecteren van tientallen kanalen maakt de weergave traag; beperk de query tot de 1 tot 3 relevante logboeken.

## Controle achteraf

Exporteer je werkende aangepaste weergave via rechtsklik -> `Aangepaste weergave exporteren` naar een `.xml`-bestand zodat collega-beheerders deze kunnen importeren, en test de filter direct via PowerShell:

```powershell safe admin
Get-WinEvent -FilterXml ([xml](Get-Content C:\Temp\aanmeldfouten-24u.xml)) -MaxEvents 5 | Format-Table TimeCreated, Id, LevelDisplayName -AutoSize
```
---
id: windows-perfmon-processen-schijf-bottleneck-client
title: Bottlenecks in CPU, geheugen en schijf opsporen met perfmon
category: windows
subcategory: Prestaties en monitoring
description: Meet en analyseer systeemvertragingen op Windows-werkstations en servers met Performance Monitor (perfmon), tellers en Data Collector Sets.
kind: troubleshooting
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, perfmon, PowerShell, Get-Counter, logman]
tags: [perfmon, performance monitor, bottleneck, prestaties, cpu, geheugen, schijf, disk queue, get-counter, logman, data collector set, clientbeheer]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [windows-systeminfo-msinfo32-hardware-inventaris, windows-dxdiag-grafische-audio-diagnose-client, services-processen-beheren, windows-diskpart-schijfbeheer]
status: official
errorcodes: []
source: Microsoft Learn Performance Monitor en logman | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/logman | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer gebruikers klagen dat een pc of server "traag" is, geeft Taakbeheer slechts een momentopname. Met Performance Monitor (`perfmon.exe`), `Get-Counter` en `logman` meet je objectief over langere tijd of de bottleneck bij de processor, het RAM-geheugen of de opslag (I/O-latentie) ligt.

## Kern-counters en drempelwaarden

| Performance Counter | Wat meet het | Richtlijn voor mogelijke bottleneck |
| :--- | :--- | :--- |
| `\Processor(_Total)\% Processor Time` | Totale CPU-belasting | Langdurig boven 85% |
| `\System\Processor Queue Length` | Threads in de wachtrij voor CPU | Structureel hoger dan 2 per logische core |
| `\Memory\Available MBytes` | Direct beschikbaar fysiek geheugen | Lager dan 10% van totaal RAM of < 500 MB |
| `\Memory\Pages/sec` | Aantal harde page faults per seconde | Langdurig hoog (bijv. > 50) bij trage respons |
| `\PhysicalDisk(_Total)\Avg. Disk sec/Read` | Gemiddelde leeslatentie van schijf | Structureel boven `0.020` s (20 ms) op SSD |
| `\PhysicalDisk(_Total)\Current Disk Queue Length` | Aantal wachtende schijfbewerkingen | Langdurig > 2 per fysieke schijf |

## Meten met PowerShell en logman

Snelle live-meting uitvoeren van 5 metingen met een interval van 2 seconden via `Get-Counter`:

```powershell safe
$counters = @(
  "\Processor(_Total)\% Processor Time",
  "\Memory\Available MBytes",
  "\PhysicalDisk(_Total)\Avg. Disk sec/Read",
  "\PhysicalDisk(_Total)\Current Disk Queue Length"
)
Get-Counter -Counter $counters -SampleInterval 2 -MaxSamples 5
```

Een achtergrondmeting (Data Collector Set) aanmaken en starten met `logman` die 5 minuten lang elke 5 seconden naar een CSV-bestand schrijft:

```cmd change admin
logman create counter ClientDiagnose -c "\Processor(_Total)\% Processor Time" "\Memory\Available MBytes" "\PhysicalDisk(_Total)\Avg. Disk sec/Read" "\PhysicalDisk(_Total)\Current Disk Queue Length" -si 00:00:05 -f csv -o C:\Temp\perf-PC014.csv
logman start ClientDiagnose
```

Top 5 processen met hoogste CPU-tijd en geheugengebruik direct naast de counters controleren:

```powershell safe
Get-Process | Sort-Object CPU -Descending | Select-Object -First 5 Name, Id, CPU, @{Name="WS_MB";Expression={[math]::Round($_.WorkingSet64/1MB,1)}}
```

> [!VERIFIEER] Counter-namen in `Get-Counter` en `logman` zijn op Nederlandstalige Windows-installaties soms gelokaliseerd (bijvoorbeeld `\Geheugen\Beschikbare MB`). Controleer beschikbare setnamen eerst met `Get-Counter -ListSet *`.

## Voorbeeld

Uitvoer van `Get-Counter` op client `PC-014` (`10.20.10.54`) tijdens een opstartpiek met een duidelijke schijfbottleneck (hoge leeslatentie en wachtrij):

```text output
Timestamp                 CounterSamples
---------                 --------------
02-12-2026 10:05:10       \\PC-014\processor(_total)\% processor time :
                          38,42

                          \\PC-014\memory\available mbytes :
                          4210

                          \\PC-014\physicaldisk(_total)\avg. disk sec/read :
                          0,0842

                          \\PC-014\physicaldisk(_total)\current disk queue length :
                          6
```

De leeslatentie van `0,0842` seconden (84 ms) en een wachtrij van `6` wijzen op zware schijfbelasting, bijvoorbeeld door een antivirusscan, Windows Update of een defecte SSD.

## Veelvoorkomende fouten

- **Een Data Collector Set vergeten te stoppen:** Een lopende `logman`-taak blijft logbestanden schrijven tot de schijf volloopt; stop en verwijder tijdelijke sets altijd na onderzoek.
- **Alleen naar CPU-percentage kijken:** Een lage CPU-belasting met trage applicaties wordt heel vaak veroorzaakt door hoge schijflatentie (`Avg. Disk sec/Read`) of geheugendruk.
- **Te kort meetinterval kiezen:** Meten per 1 seconde gedurende uren genereert grote logbestanden en extra overhead; gebruik 5 tot 15 seconden voor langere metingen.
- **Verkeerde taal in counterpad:** Scriptfouten met `The specified object was not found` ontstaan vaak doordat Engelse counternamen worden gebruikt op een Nederlandstalige Windows-client.

## Controle achteraf

Stop de tijdelijke collector na afloop, controleer de status en verifieer dat het logbestand beschikbaar is voor analyse in `perfmon.exe`:

```cmd change admin
logman stop ClientDiagnose
logman query ClientDiagnose
```
---
id: windows-wevtutil-logboeken-exporteren-archiveren
title: Windows-logboeken exporteren en archiveren met wevtutil
category: windows
subcategory: Logboeken en auditing
description: Beheer, exporteer, archiveer en configureer Windows Event Logs veilig via de opdrachtregel met wevtutil.
kind: command
platform: Windows 10/11 en Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, wevtutil, Event Log, PowerShell, CMD]
tags: [wevtutil, event log, evtx, logboeken, exporteren, archiveren, auditing, backup, security log, logging, serverbeheer, retentie]
wp: [B1-K1-W3, B1-K2-W2, P2-K2-W1]
related: [windows-eventvwr-aangepaste-weergave-filter-xml, event-viewer-get-winevent-wevtutil, ntfs-rechten-icacls, services-processen-beheren]
status: official
errorcodes: []
source: Microsoft Learn wevtutil | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/wevtutil | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `wevtutil` om Windows-gebeurtenislogboeken (`.evtx`) geautomatiseerd te exporteren, te archiveren met taalresources, maximale bestandsgroottes in te stellen of na archivering gecontroleerd op te schonen. Dit is onmisbaar voor incidentresponse, bewijslast bij beveiligingsincidenten en periodieke serverarchivering.

## Veelgebruikte subcommando's van wevtutil

| Subcommando | Afkorting | Functie |
| :--- | :--- | :--- |
| `wevtutil enum-logs` | `el` | Toont alle beschikbare logboekkanalen op het systeem |
| `wevtutil get-log <log>` | `gl` | Toont configuratie zoals maximale grootte, pad en retentie |
| `wevtutil set-log <log>` | `sl` | Wijzigt instellingen zoals maximale grootte (`/ms`) of retentie |
| `wevtutil export-log <log> <pad>` | `epl` | Exporteert een logboek (optioneel met XPath-filter `/q`) naar `.evtx` |
| `wevtutil archive-log <pad>` | `al` | Voegt `LocaleMetaData` toe zodat het archief leesbaar blijft op andere hosts |
| `wevtutil clear-log <log>` | `cl` | Maakt een logboek leeg, optioneel met directe back-up (`/bu`) |

## Praktische commando's

Huidige instellingen van het `Security`-logboek opvragen en een volledige export met archiefmetadata maken:

```cmd safe admin
wevtutil gl Security
```

```cmd change admin
wevtutil epl Security C:\Archief\SRV-01-Security-20261202.evtx /ow:true
wevtutil al C:\Archief\SRV-01-Security-20261202.evtx /l:en-US
```

Alleen fouten en kritieke meldingen uit het `System`-logboek exporteren met een XPath-query (`/q`):

```cmd change admin
wevtutil epl System C:\Archief\SRV-01-System-Errors.evtx /q:"*[System[(Level=1 or Level=2)]]" /ow:true
```

Maximale loggrootte van `Security` verhogen naar 256 MB (`268435456` bytes) en een logboek veilig leegmaken met verplichte back-up:

```cmd change admin
wevtutil sl Security /ms:268435456
wevtutil cl Application /bu:C:\Archief\SRV-01-Application-Backup.evtx
```

> [!VERIFIEER] Bij het wissen van het `Security`-logboek registreert Windows automatisch Event ID `1102` (auditlog gewist). Stem opschonen en retentie altijd af op het geldende logging- en compliancebeleid of GPO-instellingen.

## Voorbeeld

Uitvoer van `wevtutil gl Security` op server `SRV-01.contoso.local` (`10.20.10.5`) na het aanpassen van de maximale bestandsgrootte:

```text output
name: Security
enabled: true
type: Admin
owningPublisher:
isolation: Custom
channelAccess: O:BAG:SYD:(A;;0xf0005;;;SY)(A;;0x5;;;BA)(A;;0x1;;;S-1-5-32-573)
logging:
  logFileName: %SystemRoot%\System32\Winevt\Logs\Security.evtx
  retention: false
  autoBackup: false
  maxSize: 268435456
publishing:
  fileMax: 1
```

## Veelvoorkomende fouten

- **`archive-log` (`al`) vergeten na export:** Als je een `.evtx`-bestand op een andere server of beheerstation opent zonder `LocaleMetaData`, kunnen eventbeschrijvingen ontbreken voor specifieke applicaties.
- **Verkeerde eenheid bij `/ms:`:** De parameter `/ms` verwacht bytes, geen megabytes; een te kleine waarde kan ervoor zorgen dat oude events direct worden overschreven.
- **Overschrijven blokkeert zonder `/ow:true`:** Als het doelbestand al bestaat, faalt `wevtutil epl` met een foutmelding tenzij je `/ow:true` meegeeft of een unieke datumstempel gebruikt.
- **GPO overschrijft lokale `set-log`-wijziging:** In een Active Directory-domein kunnen Group Policies de maximale grootte en retentie van logboeken bij de volgende verversing weer terugzetten.

## Controle achteraf

Controleer of het geëxporteerde `.evtx`-bestand daadwerkelijk leesbare events bevat en of de map `LocaleMetaData` naast het archief is aangemaakt:

```powershell safe admin
Get-WinEvent -Path C:\Archief\SRV-01-Security-20261202.evtx -MaxEvents 5 | Select-Object TimeCreated, Id, ProviderName
Get-ChildItem C:\Archief\LocaleMetaData
```
