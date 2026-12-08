---
id: windows-powershell-test-path-bestanden-zoeken-client
title: Bestanden en mappen controleren met Test-Path
category: windows
subcategory: PowerShell op de client
description: Controleer met Test-Path of bestanden, mappen, omgevingspaden of registersleutels bestaan op een Windows-client voordat een script of beheeractie start.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [test-path, powershell, bestanden controleren, map bestaat, path check, register controleren, client beheer, troubleshooting, scripting, windows 11]
wp: [B1-K1-W1, B1-K1-W3]
related: [powershell-basis, windows-powershell-get-childitem-grote-bestanden-vinden, cmd-basiscommandos-naslag, windows-powershell-export-csv-client-rapportage]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `Test-Path` controleer je op een Windows-client of een bestand, map, netwerkshare of registersleutel bestaat. Het commando geeft altijd een booleaanse waarde terug (`True` of `False`) en past niets aan op het systeem. Daardoor is `Test-Path` ideaal voor snelle diagnose aan de servicedesk en als veiligheidscontrole in uitrol- en beheerscripts.

## Werking en belangrijkste parameters

`Test-Path` werkt met alle PowerShell-providers, zoals het bestandssysteem (`C:\`), het Windows-register (`HKLM:\`, `HKCU:\`) en omgevingsvariabelen (`Env:\`). Met extra parameters voorkom je valse treffers, bijvoorbeeld wanneer een map dezelfde naam heeft als een verwacht bestand.

| Parameter | Functie | Praktijkvoorbeeld |
| --- | --- | --- |
| `-Path` | Pad naar bestand, map of sleutel (ondersteunt wildcards zoals `*`) | `-Path "C:\Temp\*.log"` |
| `-LiteralPath` | Exact pad zonder wildcard-verwerking (handig bij `[` of `]` in namen) | `-LiteralPath "C:\Data\[2026]\rapport.csv"` |
| `-PathType` | Beperkt de controle tot `Leaf` (bestand), `Container` (map) of `Any` | `-PathType Leaf` |
| `-IsValid` | Controleert alleen of de padsyntaxis geldig is, niet of het doel bestaat | `-IsValid` |
| `-NewerThan` | Geeft alleen `True` als het bestand nieuwer is dan een datum/tijd | `-NewerThan (Get-Date).AddDays(-7)` |
| `-OlderThan` | Geeft alleen `True` als het bestand ouder is dan een datum/tijd | `-OlderThan (Get-Date).AddDays(-30)` |

## Veelgebruikte commando's

Controleer eerst alleen-lezen of een logbestand, gebruikersmap of registersleutel aanwezig is:

```powershell safe
# Controleren of een specifiek bestand bestaat (niet per ongeluk een map)
Test-Path -Path "C:\ProgramData\Bedrijf\config.json" -PathType Leaf

# Controleren of een map in het huidige gebruikersprofiel bestaat
Test-Path -Path "$env:USERPROFILE\Documents\Rapporten" -PathType Container

# Controleren of een registersleutel voor een applicatie aanwezig is
Test-Path -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate"

# Controleren of er recente logbestanden van de laatste 24 uur aanwezig zijn
Test-Path -Path "C:\Windows\Logs\CBS\*.log" -NewerThan (Get-Date).AddHours(-24)
```

Wanneer je in een beheerscript een map wilt aanmaken als deze nog ontbreekt, combineer je `Test-Path` met `if (-not ...)`. Dit voorkomt foutmeldingen bij herhaald uitvoeren:

```powershell change
$doelMap = "C:\Beheer\ClientLogs"
if (-not (Test-Path -Path $doelMap -PathType Container)) {
    New-Item -Path $doelMap -ItemType Directory
}
```

## Voorbeeld

Hieronder zie je een typische controlesessie op een Windows 11-werkstation voordat een supportscript logbestanden wegschrijft:

```text output
PS C:\> Test-Path -Path "C:\ProgramData\Bedrijf\config.json" -PathType Leaf
True
PS C:\> Test-Path -Path "C:\Beheer\ClientLogs" -PathType Container
False
PS C:\> Test-Path -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate"
True
PS C:\> Test-Path -Path "C:\Data\Backup[01].zip" -IsValid
True
```

## Veelvoorkomende fouten

- **Vierkante haken in bestandsnamen geven onterecht `False`**: `-Path` ziet `[` en `]` als wildcard-tekens. Gebruik `-LiteralPath` bij bestandsnamen met blokhaken.
- **Geen verschil maken tussen bestand en map**: Zonder `-PathType Leaf` geeft `Test-Path` ook `True` als er een map met die naam bestaat. Specificeer altijd `Leaf` of `Container` in scripts.
- **Onvoldoende rechten op een map of share**: Als een standaardgebruiker geen leesrechten heeft op een beveiligde map of netwerkpad, retourneert `Test-Path` vaak `False` terwijl het object wel bestaat. Test zo nodig in een verhoogde PowerShell-sessie of controleer de NTFS-rechten.
- **Registerwaarden testen in plaats van sleutels**: `Test-Path` test alleen registersleutels, geen losse waarden binnen een sleutel. Gebruik voor waarden `Get-ItemProperty`.

## Controle achteraf

- Verifieer na het aanmaken van een ontbrekende map dat `Test-Path -Path "C:\Beheer\ClientLogs" -PathType Container` nu `True` oplevert.
- Controleer bij wildcards met `Get-ChildItem` welke concrete bestanden overeenkwamen met het geteste patroon.
- Test bij twijfel over een ongeldige padnotatie eerst met `-IsValid` of er typfouten of verboden tekens in het pad staan.
---
id: windows-powershell-get-childitem-grote-bestanden-vinden
title: Grote bestanden en schijfverbruikers vinden met Get-ChildItem
category: windows
subcategory: PowerShell op de client
description: Spoor grote bestanden en volle gebruikersmappen op een Windows-client op met Get-ChildItem, Where-Object en Sort-Object.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell]
tags: [get-childitem, grote bestanden, schijfruimte, disk space, where-object, sort-object, measure-object, troubleshooting, windows 11, gebruikersprofiel, client beheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [powershell-pipeline-objects-select-where, windows-powershell-test-path-bestanden-zoeken-client, windows-powershell-export-csv-client-rapportage, cmd-basiscommandos-naslag]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-client meldt dat de `C:`-schijf bijna vol is, kun je met `Get-ChildItem` zonder externe software snel achterhalen welke bestanden en gebruikersmappen de meeste ruimte innemen. Door de uitvoer via de PowerShell-pipeline te filteren en te sorteren vind je gericht grote ISO-bestanden, logbestanden, crashdumps of oude downloads.

## Stappenplan en parameters

Voor schijfanalyse combineer je `Get-ChildItem` met `Where-Object` (filteren op grootte), `Sort-Object` (sorteren van groot naar klein) en `Select-Object` (topresultaten en leesbare MB-weergave). Gebruik onderstaande parameters om de scan snel en overzichtelijk te houden:

| Parameter | Functie | Praktijkvoorbeeld |
| --- | --- | --- |
| `-Path` | Startmap van de zoekopdracht | `-Path "C:\Users"` |
| `-File` | Toont alleen bestanden en slaat mapobjecten over | `-File` |
| `-Recurse` | Zoekt ook in alle onderliggende submappen | `-Recurse` |
| `-Force` | Neemt verborgen bestanden en systeembestanden mee (zoals `AppData`) | `-Force` |
| `-Filter` | Filtert snel op bestandsnaam of extensie op providerniveau | `-Filter "*.log"` |
| `-ErrorAction` | Voorkomt rode foutmeldingen bij ontoegankelijke systeemmappen | `-ErrorAction SilentlyContinue` |

## Grote bestanden en mappen opsporen

Start altijd met alleen-lezen opdrachten om eerst inzicht te krijgen voordat je iets verwijdert:

```powershell safe
# 1. Bekijk eerst de vrije ruimte op schijf C:
Get-PSDrive -Name C

# 2. Vind de 15 grootste bestanden in C:\Users (grootte in MB)
Get-ChildItem -Path "C:\Users" -File -Recurse -Force -ErrorAction SilentlyContinue |
    Sort-Object -Property Length -Descending |
    Select-Object -First 15 FullName, @{Name='GrootteMB';Expression={[math]::Round($_.Length / 1MB, 2)}}, LastWriteTime

# 3. Zoek bestanden groter dan 500 MB in de map Downloads van de huidige gebruiker
Get-ChildItem -Path "$env:USERPROFILE\Downloads" -File -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.Length -gt 500MB } |
    Sort-Object Length -Descending |
    Format-Table Name, @{Name='MB';Expression={[math]::Round($_.Length / 1MB, 1)}}, LastWriteTime -AutoSize

# 4. Bereken de totale grootte van alle bestanden in een specifieke map
Get-ChildItem -Path "$env:LOCALAPPDATA\Temp" -File -Recurse -ErrorAction SilentlyContinue |
    Measure-Object -Property Length -Sum |
    Select-Object Count, @{Name='TotaalMB';Expression={[math]::Round($_.Sum / 1MB, 2)}}
```

Wil je na overleg met de gebruiker oude tijdelijke bestanden opruimen, test de actie dan altijd eerst met `-WhatIf` zodat je ziet wat er zou gebeuren:

```powershell change
# Simulatie van het verwijderen van .tmp-bestanden ouder dan 14 dagen in gebruikers-Temp
Get-ChildItem -Path "$env:LOCALAPPDATA\Temp" -File -Filter "*.tmp" -ErrorAction SilentlyContinue |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-14) } |
    Remove-Item -WhatIf
```

## Voorbeeld

Uitvoer van een topselectie op een Windows 11-laptop met weinig vrije schijfruimte:

```text output
FullName                                                   GrootteMB LastWriteTime
--------                                                   --------- -------------
C:\Users\jansen\Downloads\Win11_24H2_Dutch_x64.iso           5642.18 14-11-2026 10:22:09
C:\Users\jansen\AppData\Local\CrashDumps\app.exe.1184.dmp    1845.50 02-12-2026 15:41:33
C:\Users\jansen\Videos\ScreenRecording_Demo.mp4               912.40 28-11-2026 09:05:17
C:\Users\jansen\Downloads\SQLServer_Install.zip               688.12 19-10-2026 13:18:44
```

## Veelvoorkomende fouten

- **Hele `C:\`-schijf scannen zonder gericht pad**: Recursief zoeken vanaf `C:\` duurt lang en raakt duizenden systeemmappen met toegangsweigeringen. Begin bij `C:\Users`, `C:\Temp` of `C:\Windows\Logs`.
- **Verborgen mappen missen**: Zonder `-Force` wordt `AppData` of een verborgen cachemap overgeslagen, terwijl daar vaak grote Teams-, browser- of crashdumpbestanden staan.
- **Sorteren op geformatteerde tekst**: Gebruik `Sort-Object Length -Descending` altijd vóórdat je waarden omrekent of met `Format-Table` opmaakt, anders sorteert PowerShell alfabetisch in plaats van numeriek.
- **Bestanden zonder controle verwijderen**: Gebruik nooit direct `Remove-Item -Force` op gebruikersdata. Controleer eerst eigenaar, datum en doel met de gebruiker en test met `-WhatIf`.

## Controle achteraf

- Vergelijk `Get-PSDrive -Name C` voor en na het opruimen om te bevestigen dat de gewenste schijfruimte is vrijgekomen.
- Exporteer de lijst eventueel naar CSV als bewijslast voor het incidentticket voordat bestanden worden verplaatst of verwijderd.
- Controleer bij terugkerende grote log- of dumpbestanden de onderliggende oorzaak in Logboeken (Event Viewer) zodat de schijf niet opnieuw volloopt.
---
id: windows-powershell-get-netipconfiguration-client-netwerk
title: Clientnetwerk analyseren met Get-NetIPConfiguration
category: windows
subcategory: PowerShell op de client
description: Bekijk IP-adressen, standaardgateway, DNS-servers en adapterstatus op een Windows-client met Get-NetIPConfiguration.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [get-netipconfiguration, netwerk, ip-adres, gateway, dns, netwerkadapter, troubleshooting, ipconfig alternatief, dhcp, windows 11, client netwerk]
wp: [B1-K1-W1, B1-K1-W3]
related: [ipconfig-ip-configuratie, powershell-basis, powershell-pipeline-objects-select-where, windows-powershell-export-csv-client-rapportage]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`Get-NetIPConfiguration` is het moderne PowerShell-alternatief voor `ipconfig` en `ipconfig /all`. Je vraagt er in één opdracht de belangrijkste netwerkgegevens van een Windows-client mee op: interfacenaam, IPv4- en IPv6-adres, standaardgateway, DNS-servers en netwerkprofiel. Omdat het commando gestructureerde PowerShell-objecten teruggeeft, kun je de resultaten direct filteren of doorgeven aan andere cmdlets.

## Belangrijkste parameters

Met een paar parameters bepaal je of je een kort overzicht wilt of juist uitgebreide gegevens zoals MAC-adres, DHCP-status en losgekoppelde adapters.

| Parameter | Functie | Praktijkvoorbeeld |
| --- | --- | --- |
| `-InterfaceAlias` | Filtert op de naam van één of meer netwerkadapters | `-InterfaceAlias "Wi-Fi"` |
| `-InterfaceIndex` | Filtert op het numerieke interface-ID | `-InterfaceIndex 12` |
| `-Detailed` | Toont extra gegevens zoals computernaam, DHCP-status, MAC-adres en DNS-suffix | `-Detailed` |
| `-All` | Toont ook losgekoppelde of niet-geconfigureerde adapters | `-All` |
| `-AllCompartments` | Neemt netwerkcompartimenten mee (relevant bij VPN of containers) | `-AllCompartments` |

## Netwerkconfiguratie uitlezen

Alle onderstaande opdrachten zijn volledig alleen-lezen en veilig uit te voeren tijdens een storing:

```powershell safe
# 1. Standaardoverzicht van alle actieve netwerkinterfaces
Get-NetIPConfiguration

# 2. Uitgebreide weergave vergelijkbaar met ipconfig /all
Get-NetIPConfiguration -Detailed

# 3. Alleen de Wi-Fi- of Ethernet-adapter bekijken
Get-NetIPConfiguration -InterfaceAlias "Wi-Fi", "Ethernet*"

# 4. Compacte tabel met alleen adapters die een IPv4-adres hebben
Get-NetIPConfiguration |
    Where-Object { $_.IPv4Address } |
    Select-Object InterfaceAlias,
        @{Name='IPv4';Expression={$_.IPv4Address.IPAddress}},
        @{Name='Gateway';Expression={$_.IPv4DefaultGateway.NextHop}},
        @{Name='DNS';Expression={($_.DNSServer.ServerAddresses) -join ', '}} |
    Format-Table -AutoSize
```

Wil je naast het IP-overzicht direct controleren of een adapter via DHCP een adres heeft gekregen en fysiek verbonden is, combineer dan de controle met `Get-NetAdapter`:

```powershell safe
Get-NetAdapter | Select-Object Name, Status, LinkSpeed, MacAddress
```

## Voorbeeld

Typische uitvoer van `Get-NetIPConfiguration` op een Windows 11-werkstation in een bedrijfsnetwerk:

```text output
InterfaceAlias       : Ethernet
InterfaceIndex       : 8
InterfaceDescription : Intel(R) Ethernet Connection (16) I219-LM
NetProfile.Name      : bedrijf.local
IPv4Address          : 10.20.4.118
IPv6DefaultGateway   :
IPv4DefaultGateway   : 10.20.4.1
DNSServer            : 10.20.1.10
                       10.20.1.11
```

## Veelvoorkomende fouten

- **APIPA-adres over het hoofd zien**: Staat bij `IPv4Address` een adres in de reeks `169.254.x.x` en ontbreekt `IPv4DefaultGateway`, dan krijgt de client geen antwoord van de DHCP-server.
- **Verkeerde adapter bekijken**: Op laptops met dockingstation, Wi-Fi en VPN zijn vaak meerdere interfaces actief. Gebruik `-InterfaceAlias` of controleer `NetProfile.Name` om zeker te zijn dat je de juiste verbinding inspecteert.
- **Losse tekst verwachten bij `DNSServer`**: De eigenschap `DNSServer` bevat geneste objecten voor IPv4 en IPv6. Gebruik `$_.DNSServer.ServerAddresses` en `-join ', '` als je de adressen leesbaar in een tabel of CSV wilt tonen.
- **Verborgen of uitgeschakelde adapters missen**: Zonder `-All` toont `Get-NetIPConfiguration` geen losgekoppelde interfaces. Gebruik `-All` of `Get-NetAdapter` om te zien of een kabel loszit of een adapter is uitgeschakeld.

## Controle achteraf

- Controleer of `IPv4Address` in het verwachte subnet valt en of `IPv4DefaultGateway` ingevuld is.
- Test de bereikbaarheid van de standaardgateway met `Test-Connection -ComputerName 10.20.4.1 -Count 2`.
- Test daarna naamresolutie met `Resolve-DnsName` tegen de getoonde DNS-server om te bevestigen dat zowel IP-connectiviteit als DNS werkt.
---
id: windows-powershell-get-computerinfo-systeemanalyse
title: Systeemanalyse uitvoeren met Get-ComputerInfo
category: windows
subcategory: PowerShell op de client
description: Verzamel besturingssysteem-, BIOS-, geheugen- en hardwaregegevens van een Windows-client met Get-ComputerInfo voor diagnose en inventarisatie.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [get-computerinfo, systeeminformatie, hardware inventarisatie, os versie, bios, ram, uptime, troubleshooting, systeminfo alternatief, windows 11, client beheer]
wp: [B1-K1-W1, B1-K1-W3, P2-K1-W2]
related: [systeeminformatie-drivers, powershell-basis, powershell-pipeline-objects-select-where, windows-powershell-export-csv-client-rapportage]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `Get-ComputerInfo` haal je op een Windows 10/11-client een uitgebreid overzicht op van het besturingssysteem, hardware, BIOS/UEFI, geheugen, domeinstatus en opstarttijd. Het commando vervangt in veel beheersituaties het oudere `systeminfo`, omdat je met PowerShell direct specifieke eigenschappen kunt opvragen en verwerken zonder tekst uit elkaar te hoeven knippen.

## Werking en parameters

Zonder parameters verzamelt `Get-ComputerInfo` meer dan honderd eigenschappen, wat enkele seconden kan duren. Door de parameter `-Property` met een naam of wildcard te gebruiken, vraag je alleen de benodigde categorieën op en blijft de uitvoer compact.

| Parameter of patroon | Functie | Praktijkvoorbeeld |
| --- | --- | --- |
| `-Property` | Selecteert één of meer specifieke eigenschappen (ondersteunt wildcards) | `-Property "OsName", "OsVersion"` |
| `Os*` | Besturingssysteem, buildnummer, taal, installatiedatum en uptime | `-Property "Os*"` |
| `Cs*` | Computersysteem: fabrikant, model, domein, RAM en gebruikersnaam | `-Property "Cs*"` |
| `Bios*` | BIOS/UEFI-versie, serienummer en releasedatum | `-Property "Bios*"` |
| `Windows*` | Windows-editie, buildlab en productdetails | `-Property "Windows*"` |
| `HyperV*` | Ondersteuning voor virtualisatie en Hyper-V-vereisten | `-Property "HyperV*"` |

## Gerichte systeeminformatie opvragen

Alle opdrachten hieronder zijn alleen-lezen en geven direct bruikbare gegevens voor een incidentticket of werkplekcontrole:

```powershell safe
# 1. Compact supportoverzicht van systeem, OS, hardware en uptime
Get-ComputerInfo -Property CsName, CsManufacturer, CsModel, OsName, WindowsVersion, OsBuildNumber, OsUptime

# 2. BIOS-gegevens en serienummer voor garantie- of CMDB-controle
Get-ComputerInfo -Property BiosManufacturer, BiosSMBIOSBIOSVersion, BiosSeralNumber, BiosReleaseDate

# 3. Domeinstatus, aangemelde gebruiker en totaal fysiek geheugen in GB
Get-ComputerInfo -Property CsName, CsDomain, CsPartOfDomain, CsUserName, CsTotalPhysicalMemory |
    Select-Object CsName, CsDomain, CsPartOfDomain, CsUserName,
        @{Name='RamGB';Expression={[math]::Round($_.CsTotalPhysicalMemory / 1GB, 2)}}

# 4. Controleren wanneer Windows voor het laatst is opgestart en geïnstalleerd
Get-ComputerInfo -Property OsLastBootUpTime, OsInstallDate, OsUptime

# 5. Controleren of de client aan Hyper-V- en virtualisatievereisten voldoet
Get-ComputerInfo -Property HyperV*
```

Let op de spelling van `BiosSeralNumber` in Windows PowerShell: Microsoft heeft deze eigenschap met een spelfout (`Seral` in plaats van `Serial`) opgenomen. Gebruik bij twijfel over een eigenschapsnaam eerst `Get-ComputerInfo -Property "*Serial*"` of `-Property "Bios*"`.

## Voorbeeld

Uitvoer van het compacte supportoverzicht op een Windows 11 Pro-client:

```text output
CsName         : WS-ADM-014
CsManufacturer : Dell Inc.
CsModel        : Latitude 5440
OsName         : Microsoft Windows 11 Pro
WindowsVersion : 2009
OsBuildNumber  : 26100
OsUptime       : 4.06:18:42.5140219
```

Bij een uitgebreide controle kun je dezelfde selectie direct doorsturen naar `Export-Csv` zodat je de clientgegevens zonder overtypen aan een ticket of inventarisatielijst toevoegt.

## Veelvoorkomende fouten

- **`Get-ComputerInfo` zonder filter draaien tijdens haast**: Zonder `-Property` duurt het ophalen merkbaar langer en scrolt het scherm vol met ruim 150 regels. Filter altijd op relevante eigenschappen of groepen (`Os*`, `Cs*`, `Bios*`).
- **Verwarring over `WindowsVersion` 2009**: Op Windows 10/11 toont `WindowsVersion` vaak `2009` terwijl de echte versie 23H2 of 24H2 is. Kijk voor de precieze versie altijd naar `OsBuildNumber` of `WindowsDisplayVersion` in het register.
- **Typfout bij `BiosSeralNumber`**: Wie `BiosSerialNumber` intypt krijgt een leeg resultaat. Controleer eigenschapsnamen met `Get-ComputerInfo -Property "Bios*"` of `Get-CimInstance -ClassName Win32_BIOS`.
- **Geheugen in bytes verkeerd aflezen**: `CsTotalPhysicalMemory` staat in bytes. Reken de waarde om met `/ 1GB` en `[math]::Round(..., 2)` voor rapportages.

## Controle achteraf

- Controleer `OsUptime` bij vage prestatiemeldingen of mislukte updates; een hoge uptime wijst erop dat Fast Startup een volledige herstart heeft overgeslagen.
- Vergelijk `CsName`, `CsModel` en `BiosSeralNumber` met de gegevens in je servicedesk- of inventarisatiesysteem.
- Gebruik bij behoefte aan gegevens van een externe client `Get-CimInstance`, omdat `Get-ComputerInfo` standaard alleen lokaal werkt.
---
id: windows-powershell-export-csv-client-rapportage
title: Clientgegevens rapporteren met Export-Csv
category: windows
subcategory: PowerShell op de client
description: Exporteer PowerShell-uitvoer van een Windows-client naar een schoon CSV-bestand voor inventarisatie, tickets of analyse in Excel.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell]
tags: [export-csv, csv rapportage, inventarisatie, excel, delimiter, encoding, utf8, select-object, import-csv, powershell pipeline, client beheer]
wp: [B1-K1-W1, B1-K1-W3, P2-K1-W2]
related: [powershell-pipeline-objects-select-where, windows-powershell-get-computerinfo-systeemanalyse, windows-powershell-get-childitem-grote-bestanden-vinden, windows-powershell-get-netipconfiguration-client-netwerk]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `Export-Csv` sla je gestructureerde PowerShell-objecten van een Windows-client op in een komma- of puntkommagescheiden bestand (`.csv`). Dat is handig wanneer je hardwaregegevens, grote bestanden of netwerkinstellingen wilt bijvoegen aan een ticket, wilt aanleveren voor een CMDB-import of overzichtelijk wilt filteren in Microsoft Excel.

## Belangrijkste parameters

In Nederlandstalige Windows- en Excel-omgevingen is de keuze voor scheidingsteken en tekencodering belangrijk om vervormde kolommen en vreemde leestekens te voorkomen.

| Parameter | Functie | Praktijkvoorbeeld |
| --- | --- | --- |
| `-Path` | Doelpad en bestandsnaam van het CSV-bestand | `-Path "C:\Temp\client-info.csv"` |
| `-NoTypeInformation` | Laat de technische `#TYPE`-kopregel weg (nodig in PowerShell 5.1) | `-NoTypeInformation` |
| `-Delimiter` | Kiest het scheidingsteken (gebruik `";"` voor Nederlandse Excel) | `-Delimiter ";"` |
| `-Encoding` | Stelt de tekencodering in (`UTF8` behoudt accenten zoals `ë` en `é`) | `-Encoding UTF8` |
| `-Append` | Voegt nieuwe rijen onderaan een bestaand CSV-bestand toe | `-Append` |
| `-UseCulture` | Gebruikt automatisch het lijstscheidingsteken van Windows zelf | `-UseCulture` |

## Clientrapportage aanmaken

Selecteer altijd eerst met `Select-Object` precies de kolommen die je wilt opnemen en exporteer pas daarna met `Export-Csv`. Gebruik nooit `Format-Table` vóór `Export-Csv`.

```powershell change
# 1. Systeemrapportage van de client exporteren voor Nederlandse Excel
Get-ComputerInfo -Property CsName, CsManufacturer, CsModel, OsName, OsBuildNumber, OsUptime |
    Export-Csv -Path "C:\Temp\systeemrapport.csv" -Delimiter ";" -Encoding UTF8 -NoTypeInformation

# 2. Top 20 grootste bestanden in het gebruikersprofiel rapporteren
Get-ChildItem -Path "$env:USERPROFILE" -File -Recurse -ErrorAction SilentlyContinue |
    Sort-Object Length -Descending |
    Select-Object -First 20 FullName,
        @{Name='GrootteMB';Expression={[math]::Round($_.Length / 1MB, 2)}},
        LastWriteTime |
    Export-Csv -Path "C:\Temp\grote-bestanden.csv" -Delimiter ";" -Encoding UTF8 -NoTypeInformation

# 3. Netwerkoverzicht exporteren zonder lijstfouten (arrays samenvoegen met -join)
Get-NetIPConfiguration |
    Where-Object { $_.IPv4Address } |
    Select-Object InterfaceAlias,
        @{Name='IPv4';Expression={$_.IPv4Address.IPAddress -join ', '}},
        @{Name='Gateway';Expression={$_.IPv4DefaultGateway.NextHop -join ', '}},
        @{Name='DNS';Expression={$_.DNSServer.ServerAddresses -join ', '}} |
    Export-Csv -Path "C:\Temp\netwerkrapport.csv" -Delimiter ";" -Encoding UTF8 -NoTypeInformation
```

Controleer na het aanmaken altijd direct de inhoud van het CSV-bestand vanuit PowerShell:

```powershell safe
# Ruwe eerste vijf regels bekijken
Get-Content -Path "C:\Temp\netwerkrapport.csv" -TotalCount 5

# Bestand opnieuw inlezen als objecten om kolommen te verifiëren
Import-Csv -Path "C:\Temp\netwerkrapport.csv" -Delimiter ";" | Format-Table -AutoSize
```

## Voorbeeld

Ruwe inhoud van `C:\Temp\netwerkrapport.csv` na het uitvoeren van het derde voorbeeld:

```text output
"InterfaceAlias";"IPv4";"Gateway";"DNS"
"Ethernet";"10.20.4.118";"10.20.4.1";"10.20.1.10, 10.20.1.11"
"Wi-Fi";"10.20.8.42";"10.20.8.1";"10.20.1.10, 10.20.1.11"
```

## Veelvoorkomende fouten

- **`Format-Table` voor `Export-Csv` plaatsen**: `Format-Table` zet data om in opmaakobjecten. Het CSV-bestand bevat dan kolommen zoals `ClassId2e4f51ef` in plaats van je gegevens. Gebruik altijd `Select-Object`.
- **`System.String[]` in kolommen**: Als een eigenschap meerdere waarden bevat (zoals DNS-servers), schrijft `Export-Csv` de typenaam in plaats van de tekst. Los dit op met een berekende eigenschap en `-join ', '`.
- **Alles op één kolom in Excel**: Nederlandse Excel verwacht standaard `;` als scheidingsteken. Zonder `-Delimiter ";"` of `-UseCulture` zet Excel alle velden in kolom A.
- **Doelmap bestaat niet**: `Export-Csv` maakt geen ontbrekende mappen aan en geeft een foutmelding. Controleer de doelmap vooraf met `Test-Path`.

## Controle achteraf

- Verifieer met `Test-Path -Path "C:\Temp\netwerkrapport.csv" -PathType Leaf` dat het bestand is aangemaakt.
- Lees het bestand terug met `Import-Csv` met hetzelfde scheidingsteken en controleer of alle kolomkoppen en waarden kloppen.
- Open het CSV-bestand kort in Excel of Kladblok om te controleren of er geen `System.Object[]`-waarden of foutieve scheidingstekens in staan voordat je het verstuurt.
