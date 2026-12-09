---
id: wsrv-beheer-windows-admin-center-gateway
title: Windows Admin Center in Gateway-modus installeren, certificaat koppelen en RBAC inrichten
category: windows-server
subcategory: Serverbeheer
description: Installeer Windows Admin Center in Gateway-modus op een beheerserver, koppel een vertrouwd TLS-certificaat en beperk toegang met RBAC.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Windows Admin Center, PKI, WinRM]
tags: [windows admin center, wac, gateway modus, tls certificaat, rbac, serverbeheer, winrm, msiexec, pki, management server]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-admin-center-concept, windows-server-core-sconfig, wsrv-beheer-server-core-app-compatibility-fod]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Admin Center (WAC) biedt een centrale, browsergebaseerde beheerinterface voor Windows Server-omgevingen zonder afhankelijkheid van lokale MMC-consoles of RDP-sessies. In Gateway-modus draait WAC als webservice op een centrale beheerserver (bijvoorbeeld `SRV-MGMT01.contoso.local`) en verbindt deze via WinRM over HTTPS of Kerberos met alle beheerde servers in het domein.

Een productiewaardige installatie vereist een geldig TLS-certificaat uit de interne PKI in plaats van het standaard zelfondertekende certificaat dat na 60 dagen verloopt. Daarnaast moet de toegang tot de gateway strak worden geregeld met Role-Based Access Control (RBAC), zodat alleen geautoriseerde beheergroepen verbinding mogen maken met het portaal en de onderliggende servers.

| MSI-parameter / Instelling | Waarde (voorbeeld) | Functie |
| --- | --- | --- |
| `SME_PORT` | `443` | TCP-poort waarop de WAC-gateway luistert |
| `SSL_CERTIFICATE_OPTION` | `installed` | Gebruikt een bestaand certificaat uit `Cert:\LocalMachine\My` |
| `SME_THUMBPRINT` | `<SHA1-thumbprint>` | Vingerafdruk van het gekoppelde interne PKI-certificaat |
| `RESTART_WINRM` | `1` | Herstart WinRM automatisch indien nodig tijdens installatie |
| `Gateway Administrators` | AD-groep of lokaal | Beheerders die gateway-instellingen en extensies mogen wijzigen |

## Stappenplan

Controleer eerst op de beheerserver of er een geldig TLS-certificaat met privésleutel aanwezig is in het machine-certificaatarchief en noteer de `Thumbprint`.

```powershell safe
Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date) } |
    Select-Object Subject, Thumbprint, NotAfter, FriendlyName
```

Installeer daarna Windows Admin Center stil in Gateway-modus met `msiexec.exe` en koppel direct het gewenste certificaat. Vervang `<THUMBPRINT>` door de eerder opgevraagde vingerafdruk.

```powershell change admin
$msiPad = "C:\Install\WindowsAdminCenter.msi"
$logPad = "C:\Temp\wac-install.log"
$thumbprint = "<THUMBPRINT>"

New-Item -Path "C:\Temp" -ItemType Directory -Force | Out-Null

$argumenten = @(
    "/i `"$msiPad`"",
    "/qn",
    "/L*v `"$logPad`"",
    "SME_PORT=443",
    "SSL_CERTIFICATE_OPTION=installed",
    "SME_THUMBPRINT=$thumbprint",
    "RESTART_WINRM=1"
)

Start-Process -FilePath "msiexec.exe" -ArgumentList $argumenten -Wait -NoNewWindow
```

Richt vervolgens de firewallregel in zodat alleen het beheernetwerk poort 443 mag bereiken en voeg de aangewezen Active Directory-beheergroep toe aan de lokale groep die gatewaytoegang beheert. In de WAC-webinterface stel je onder **Settings -> Access** de toegangsgroepen (`Gateway Users` en `Gateway Administrators`) en eventuele Active Directory-RBAC verder in.

```powershell change admin
New-NetFirewallRule -DisplayName "Windows Admin Center (HTTPS Beheer)" `
    -Direction Inbound -Protocol TCP -LocalPort 443 `
    -RemoteAddress "10.10.50.0/24" -Action Allow

# Controleer of de gateway-service actief is na installatie
Get-Service -Name "ServerManagementGateway"
```

Om Kerberos-delegatie (double-hop) vanaf de gateway naar doelservers veilig mogelijk te maken, configureer je Resource-Based Constrained Delegation (RBCD) op een doelserver vanaf een domeincontroller of met RSAT.

```powershell change admin
$gateway = Get-ADComputer -Identity "SRV-MGMT01"
Set-ADComputer -Identity "SRV-FS01" -PrincipalsAllowedToDelegateToAccount $gateway
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van het PKI-certificaat en de geslaagde controle van de gateway-service op `SRV-MGMT01.contoso.local`.

```text output
PS C:\> Get-ChildItem -Path Cert:\LocalMachine\My | Select-Object Subject, Thumbprint, NotAfter

Subject                                 Thumbprint                               NotAfter
-------                                 ----------                               --------
CN=wac.contoso.local                    9F4A2B1C8E7D6051A3B4C5D6E7F8091A2B3C4D5E 12-12-2027 14:00:00

PS C:\> Get-Service -Name "ServerManagementGateway"

Status   Name               DisplayName
------   ----               -----------
Running  ServerManagementG… Windows Admin Center

PS C:\> Test-NetConnection -ComputerName "wac.contoso.local" -Port 443

ComputerName     : wac.contoso.local
RemoteAddress    : 10.10.20.15
RemotePort       : 443
TcpTestSucceeded : True
```

## Veelvoorkomende fouten

- **Certificaat ontbreekt privésleutel of verkeerde SAN:** Als het certificaat geen Subject Alternative Name (SAN) bevat voor de DNS-naam waarmee beheerders verbinden (zoals `wac.contoso.local`), toont elke browser een certificaatwaarschuwing.
- **Poort 443 al in gebruik door IIS:** Installeer WAC bij voorkeur op een dedicated beheerserver zonder IIS. Draait IIS al op poort 443, kies dan een afwijkende poort zoals `SME_PORT=6516` of verwijder de conflicterende binding.
- **Kerberos-authenticatie faalt bij beheer van remote servers:** Zonder RBCD (`PrincipalsAllowedToDelegateToAccount`) of geldige SPN's op de doelservers vraagt WAC bij elke sessie opnieuw om referenties of geeft WinRM een toegang geweigerd-melding.
- **Te ruime RBAC-toegang op de gateway:** Standaard mogen alle lokale administrators de gateway beheren. Beperk toegang via specifieke AD-groepen en combineer WAC met Just Enough Administration (JEA) voor gedelegeerde taken.

## Controle achteraf

Verifieer dat de service draait, dat poort 443 luistert op de gateway en dat het juiste certificaat is gekoppeld aan de HTTP-listener.

```powershell safe
Get-Service -Name "ServerManagementGateway"
Get-NetTCPConnection -LocalPort 443 -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess
netsh http show sslcert ipport=0.0.0.0:443
```

Controleer in de uitvoer van `netsh http show sslcert` dat de getoonde `Certificate Hash` exact overeenkomt met de thumbprint van het interne PKI-certificaat en open `https://wac.contoso.local` in een browser om de RBAC-aanmelding te testen.
---
id: wsrv-beheer-server-core-app-compatibility-fod
title: Server Core App Compatibility Feature on Demand (FOD) installeren voor MMC-tools en Task Manager
category: windows-server
subcategory: Serverbeheer
description: Breid een Windows Server Core-installatie uit met klassieke MMC-beheertools, Task Manager en Event Viewer via de App Compatibility Feature on Demand.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Server Core, DISM, FOD]
tags: [server core, app compatibility, fod, feature on demand, add-windowscapability, mmc, task manager, event viewer, dism, beheer]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-core-sconfig, windows-server-features-on-demand-capabilities, wsrv-beheer-windows-admin-center-gateway]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server Core heeft een aanzienlijk kleiner aanvalsoppervlak en lagere patch- en geheugenbelasting dan Server with Desktop Experience. In de praktijk missen beheerders bij lokale troubleshooting echter soms vertrouwde hulpmiddelen zoals Task Manager (`taskmgr.exe`), Event Viewer (`eventvwr.msc`), Performance Monitor (`perfmon.exe`) of Device Manager (`devmgmt.msc`).

De optionele component **Server Core App Compatibility Feature on Demand (FOD)** voegt deze klassieke beheertools en een minimale bestandsverkenner (`explorer.exe`) toe aan Server Core zonder de volledige grafische shell (Desktop Experience) te installeren. Dit maakt ook bepaalde oudere back-upagents of hardwarebeheer-hulpprogramma's compatibel die afhankelijk zijn van GUI-bibliotheken.

| Tool / Component | Beschikbaar op standaard Server Core | Beschikbaar met App Compatibility FOD |
| --- | --- | --- |
| `sconfig`, PowerShell, CMD | Ja | Ja |
| `mmc.exe`, `eventvwr.msc`, `diskmgmt.msc` | Nee | Ja |
| `taskmgr.exe`, `perfmon.exe`, `resmon.exe` | Nee | Ja |
| `explorer.exe` (bestandsbeheer) | Nee | Ja |
| Volledige Desktop Shell / Startmenu | Nee | Nee (alleen Desktop Experience) |

## Stappenplan

Controleer eerst op de Server Core-machine (bijvoorbeeld `SRV-CORE01.contoso.local`) de huidige status van de capability `ServerCore.AppCompatibility`.

```powershell safe
Get-WindowsCapability -Online -Name "ServerCore.AppCompatibility*" |
    Select-Object Name, State
```

Heeft de server internettoegang of toegang tot Windows Update, installeer de FOD dan rechtstreeks online met `Add-WindowsCapability`.

```powershell change admin
Add-WindowsCapability -Online -Name "ServerCore.AppCompatibility~~~~0.0.1.0"
```

In een afgeschermd datacenter zonder internettoegang koppel je de Windows Server Languages and Optional Features ISO (bijvoorbeeld op schijf `D:`) en gebruik je `-Source` samen met `-LimitAccess` zodat Windows Update niet wordt benaderd.

```powershell change admin
Add-WindowsCapability -Online `
    -Name "ServerCore.AppCompatibility~~~~0.0.1.0" `
    -Source "D:\LanguagesAndOptionalFeatures" `
    -LimitAccess
```

Herstart de server na afloop van de installatie om de nieuwe bibliotheken en MMC-snap-ins actief te maken.

```powershell danger admin
Restart-Computer -Force
```

## Voorbeeld

Onderstaande uitvoer toont de offline installatie vanaf een gekoppelde FOD-ISO en de statuscontrole op `SRV-CORE01.contoso.local`.

```text output
PS C:\> Get-WindowsCapability -Online -Name "ServerCore.AppCompatibility*" | Select-Object Name, State

Name                                   State
----                                   -----
ServerCore.AppCompatibility~~~~0.0.1.0 NotPresent

PS C:\> Add-WindowsCapability -Online -Name "ServerCore.AppCompatibility~~~~0.0.1.0" -Source "D:\LanguagesAndOptionalFeatures" -LimitAccess

Path          :
Online        : True
RestartNeeded : True

PS C:\> Get-WindowsCapability -Online -Name "ServerCore.AppCompatibility*" | Select-Object Name, State

Name                                   State
----                                   -----
ServerCore.AppCompatibility~~~~0.0.1.0 Installed
```

## Veelvoorkomende fouten

- **Foutcode `0x800f0954` bij WSUS-beheer:** Wanneer servers updates ophalen via een interne WSUS-server, blokkeert Windows het ophalen van optionele onderdelen vanaf Windows Update. Gebruik de lokale FOD-ISO met `-Source` en `-LimitAccess`, of schakel de GPO *Specify settings for optional component installation and component repair* in.
- **Verkeerde ISO-versie gebruikt:** De FOD-ISO moet exact overeenkomen met de Windows Server-build (bijvoorbeeld 2022 of 2025). Een ISO van een andere build geeft `0x800f081f` (bronbestanden niet gevonden).
- **Verwachten dat een volledig bureaublad verschijnt:** De FOD installeert bewust geen taakbalk of Startmenu. Je start tools zoals `taskmgr`, `perfmon` of `eventvwr.msc` rechtstreeks vanuit het PowerShell- of opdrachtpromptvenster.
- **Onvoldoende schijfruimte op `C:`:** De FOD vergt enkele honderden MB aan extra ruimte in `WinSxS`; controleer vooraf de vrije ruimte op het systeemvolume.

## Controle achteraf

Controleer na de herstart of de capability de status `Installed` heeft en of de bijbehorende uitvoerbare bestanden aanwezig zijn in `C:\Windows\System32`.

```powershell safe
Get-WindowsCapability -Online -Name "ServerCore.AppCompatibility*" |
    Select-Object Name, State

Test-Path "C:\Windows\System32\taskmgr.exe", "C:\Windows\System32\mmc.exe", "C:\Windows\System32\perfmon.exe"
```

Wanneer `State` gelijk is aan `Installed` en alle drie de `Test-Path`-controles `True` teruggeven, kun je de grafische beheertools direct vanuit de Server Core-sessie starten.
---
id: wsrv-beheer-pagefile-virtueel-geheugen
title: Windows Server wisselbestand (pagefile.sys) dimensioneren, verplaatsen en beheren met PowerShell
category: windows-server
subcategory: Onderhoud & Beheer
description: Dimensioneer en verplaats het Windows Server-wisselbestand (pagefile.sys) gecontroleerd via CIM-cmdlets zonder crashdumps te verliezen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, CIM, Geheugenbeheer]
tags: [pagefile, wisselbestand, virtueel geheugen, win32_pagefilesetting, cim, memory dump, prestaties, schijfruimte, powershell, serverbeheer]
wp: [B1-K2-W2, P2-K1-W2]
related: [server-prestaties-get-counter-perfmon, windows-server-diagnosepad-disk-vol, wsrv-beheer-schijfopruiming-winsxs-dism]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het wisselbestand (`pagefile.sys`) ondersteunt het virtuele geheugen van Windows Server door minder gebruikte geheugenpagina's naar schijf te schrijven en biedt opslagruimte voor kernel- of geheugendumps bij een systeemcrash (BSOD). Op servers met veel RAM kan een automatisch beheerd wisselbestand op `C:` onverwacht tientallen gigabytes innemen en de systeempartitie vullen.

In de meeste omgevingen werkt systeembeheerd geheugen prima, maar op servers met een kleine systeempartitie of strikte prestatie-eisen (zoals SQL- of applicatieservers) verplaats je `pagefile.sys` vaak naar een aparte snelle schijf (bijvoorbeeld `P:`) met een vaste begin- en maximumgrootte om fragmentatie te voorkomen. Let daarbij altijd op de crashdump-instellingen: voor een *Small memory dump* of *Kernel memory dump* moet ofwel een klein wisselbestand op `C:` blijven staan, ofwel moet `DedicatedDumpFile` correct zijn geconfigureerd.

| Configuratiekeuze | Aanbevolen gebruik | Aandachtspunt |
| --- | --- | --- |
| Automatisch beheerd op `C:` | Standaard servers met voldoende ruimte op `C:` | Kan groeien bij geheugendruk of grote RAM-omvang |
| Vaste grootte (`InitialSize` = `MaximumSize`) | Applicatie- en databaseservers | Voorkomt dynamische groei en schijffragmentatie |
| Verplaatst naar aparte schijf (`P:\pagefile.sys`) | Servers met beperkte `C:`-partitie | Bewaar eventueel 800 MB op `C:` voor kleine crashdumps |
| Wisselbestand volledig uitschakelen | Sterk afgeraden op productieservers | Geen crashdumps en verhoogd risico op Out-Of-Memory fouten |

## Stappenplan

Inspecteer eerst de huidige instellingen en het daadwerkelijke gebruik van het wisselbestand via CIM.

```powershell safe
Get-CimInstance -ClassName Win32_ComputerSystem | Select-Object Name, AutomaticManagedPagefile
Get-CimInstance -ClassName Win32_PageFileSetting | Select-Object Name, InitialSize, MaximumSize
Get-CimInstance -ClassName Win32_PageFileUsage | Select-Object Name, AllocatedBaseSize, CurrentUsage, PeakUsage
```

Schakel vervolgens automatisch beheer uit, maak een vast wisselbestand van 8 GB aan op schijf `P:` en verwijder (of verklein) het wisselbestand op `C:`. Controleer vooraf dat schijf `P:` is geformatteerd met NTFS en voldoende vrije ruimte heeft.

```powershell change admin
# 1. Schakel automatisch beheer uit
$cs = Get-CimInstance -ClassName Win32_ComputerSystem
Set-CimInstance -InputObject $cs -Property @{ AutomaticManagedPagefile = $false }

# 2. Verwijder het oude wisselbestand op C: (of pas de grootte aan naar 800 MB voor crashdumps)
Get-CimInstance -ClassName Win32_PageFileSetting -Filter "Name='C:\\pagefile.sys'" |
    Remove-CimInstance

# 3. Maak een nieuw vast wisselbestand van 8192 MB op P:
New-CimInstance -ClassName Win32_PageFileSetting -Property @{
    Name        = "P:\pagefile.sys"
    InitialSize = 8192
    MaximumSize = 8192
}
```

Controleer de crashdump-configuratie zodat je zeker weet hoe het systeem omgaat met een onverwachte stopfout en herstart daarna de server tijdens een onderhoudsvenster om de wijziging door te voeren.

```powershell safe
Get-CimInstance -ClassName Win32_OSRecoveryConfiguration |
    Select-Object DebugInfoType, DebugFilePath, AutoReboot
```

```powershell danger admin
Restart-Computer -Confirm
```

## Voorbeeld

Onderstaande uitvoer laat het resultaat zien na het instellen van een vast 8 GB-wisselbestand op `P:` op server `SRV-APP01.contoso.local`.

```text output
PS C:\> Get-CimInstance -ClassName Win32_PageFileSetting | Select-Object Name, InitialSize, MaximumSize

Name            InitialSize MaximumSize
----            ----------- -----------
P:\pagefile.sys        8192        8192

PS C:\> Get-CimInstance -ClassName Win32_PageFileUsage | Select-Object Name, AllocatedBaseSize, CurrentUsage, PeakUsage

Name            AllocatedBaseSize CurrentUsage PeakUsage
----            ----------------- ------------ ---------
P:\pagefile.sys              8192          412       680
```

## Veelvoorkomende fouten

- **Wijziging pas actief na herstart:** `Win32_PageFileSetting` toont direct de nieuwe configuratie, maar `Win32_PageFileUsage` blijft het oude bestand op `C:` gebruiken totdat de server is herstart.
- **Geen crashdumps na verplaatsen van `C:`:** Zonder wisselbestand op het opstartvolume (`C:`) kan Windows standaard geen kernel- of minidump wegschrijven bij een BSOD. Laat desgewenst een klein wisselbestand van 800 MB tot 1024 MB op `C:` staan.
- **Vergeten `AutomaticManagedPagefile` op `$false` te zetten:** Zolang automatisch beheer actief is, mislukt `New-CimInstance` of `Set-CimInstance` op `Win32_PageFileSetting` met een foutmelding of wordt de instelling genegeerd.
- **Wisselbestand op een trage of tijdelijke schijf plaatsen:** Plaats `pagefile.sys` nooit op een trage archiefschijf of een netwerkvolume; gebruik lokaal snelle SSD/NVMe-opslag.

## Controle achteraf

Verifieer na de herstart dat het nieuwe wisselbestand actief in gebruik is en dat er geen restbestand `C:\pagefile.sys` meer aanwezig is.

```powershell safe
Get-CimInstance -ClassName Win32_PageFileUsage |
    Select-Object Name, AllocatedBaseSize, CurrentUsage, PeakUsage

Get-ChildItem -Path "C:\pagefile.sys", "P:\pagefile.sys" -Force -ErrorAction SilentlyContinue |
    Select-Object FullName, Length, LastWriteTime
```

Controleer dat `P:\pagefile.sys` in `Win32_PageFileUsage` verschijnt met `AllocatedBaseSize` gelijk aan `8192` en dat het bestand op `P:` daadwerkelijk ongeveer 8 GB inneemt.
---
id: wsrv-beheer-power-plan-high-performance
title: Windows Server energiebeheer (Power Plan) op High Performance zetten en CPU-throttling controleren
category: windows-server
subcategory: Onderhoud & Beheer
description: Configureer het Windows Server-energiebeheerschema op High Performance met powercfg en controleer of CPU-throttling prestaties beperkt.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, powercfg, Performance]
tags: [power plan, high performance, powercfg, cpu throttling, energiebeheer, prestaties, processor frequency, perfmon, serverbeheer]
wp: [B1-K2-W2, P2-K1-W2]
related: [server-prestaties-get-counter-perfmon, wsrv-beheer-pagefile-virtueel-geheugen, wsrv-beheer-snmp-service-wmi-monitoring]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server wordt standaard geïnstalleerd met het energiebeheerschema **Balanced**. Dit schema verlaagt de kloksnelheid van de processor wanneer de belasting laag is om energie te besparen. Op hypervisors (Hyper-V), databaseservers en latency-gevoelige applicatieservers kan dit echter leiden tot merkbare vertragingen door CPU-throttling en verhoogde wachttijden bij plotselinge piekbelasting.

Door het energiebeheerschema om te schakelen naar **High performance** blijft de processor beschikbaar op maximale nominale kloksnelheid en worden agressieve C-states en P-states vanuit het besturingssysteem beperkt. Controleer daarnaast altijd de BIOS/UEFI-instellingen van de fysieke server (zoals *OS Control* versus *Maximum Performance*), omdat hardware-energiebeheer de Windows-instelling kan overrulen.

| Energiebeheerschema | Standaard GUID | Kenmerk |
| --- | --- | --- |
| Balanced (standaard) | `381b4222-f694-41f0-9685-ff5bb260df2e` | Past CPU-frequentie dynamisch aan; kans op latency-pieken |
| High performance | `8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c` | Minimale processorstatus 100%; aanbevolen voor productieservers |
| Power saver | `a1841308-3541-4fab-bc81-f71556f20b4a` | Verlaagt kloksnelheid sterk; ongeschikt voor servers |

## Stappenplan

Controleer eerst welke energiebeheerschema's beschikbaar zijn en welk schema momenteel actief is.

```cmd safe
powercfg /list
powercfg /getactivescheme
```

Activeer daarna het schema **High performance** met de bijbehorende standaard-GUID. Deze wijziging is direct actief en vereist geen herstart.

```cmd change admin
powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c
```

Controleer vervolgens de gedetailleerde processorinstellingen van het actieve schema (zoals *Minimum processor state* en *Maximum processor state*) en meet de werkelijke processorfrequentie via PowerShell.

```powershell safe
powercfg /query SCHEME_CURRENT SUB_PROCESSOR

Get-CimInstance -ClassName Win32_Processor |
    Select-Object Name, NumberOfCores, CurrentClockSpeed, MaxClockSpeed
```

Meet ten slotte gedurende enkele seconden het percentage processorprestatie met `Get-Counter` om eventuele throttling direct zichtbaar te maken.

```powershell safe
Get-Counter -Counter @(
    "\Processor Information(_Total)\% Processor Performance",
    "\Processor Information(_Total)\Processor Frequency"
) -SampleInterval 2 -MaxSamples 3
```

## Voorbeeld

Onderstaande uitvoer toont het omschakelen naar *High performance* en de prestatiecontrole op server `SRV-HV01.contoso.local`.

```text output
C:\> powercfg /list

Existing Power Schemes (* Active)
-----------------------------------
Power Scheme GUID: 381b4222-f694-41f0-9685-ff5bb260df2e  (Balanced) *
Power Scheme GUID: 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c  (High performance)
Power Scheme GUID: a1841308-3541-4fab-bc81-f71556f20b4a  (Power saver)

C:\> powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c

C:\> powercfg /getactivescheme
Power Scheme GUID: 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c  (High performance)

PS C:\> Get-CimInstance -ClassName Win32_Processor | Select-Object Name, CurrentClockSpeed, MaxClockSpeed

Name                                      CurrentClockSpeed MaxClockSpeed
----                                      ----------------- -------------
Intel(R) Xeon(R) Gold 6338 CPU @ 2.00GHz               2000          2000
```

## Veelvoorkomende fouten

- **BIOS/UEFI overschrijft Windows-energiebeheer:** Op fysieke servers (zoals Dell PowerEdge of HPE ProLiant) kan het profiel in iDRAC/iLO op *Power Saving* staan. Windows toont dan *High performance*, maar `% Processor Performance` blijft onder de 100%. Zet het hardwareprofiel op *OS Control* of *Maximum Performance*.
- **Group Policy zet het schema terug:** Een domein-GPO onder *Computer Configuration -> Administrative Templates -> System -> Power Management* kan handmatige `powercfg`-wijzigingen bij de volgende policy-refresh overschrijven. Beheer de instelling bij voorkeur centraal per server-OU via GPO.
- **Verwarring bij virtuele machines:** Op een VM bepaalt de fysieke hypervisor de echte CPU-kloksnelheid. Het instellen van *High performance* is vooral kritiek op fysieke hosts (Hyper-V/ESXi) en minder effectief als alleen in een guest-VM aangepast.
- **Geen aandacht voor koeling en stroomverbruik:** Op oudere fysieke hardware verhoogt *High performance* het stroomverbruik en de warmteontwikkeling licht; controleer ventilatorsnelheden en temperaturen in het out-of-band beheer.

## Controle achteraf

Bevestig het actieve schema en controleer dat zowel de minimale als maximale processorstatus op 100% (`0x00000064`) staat.

```powershell safe
powercfg /getactivescheme
powercfg /query SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMIN
powercfg /query SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMAX
```

In de uitvoer moet `Current AC Power Setting Index: 0x00000064` (100%) staan voor zowel `PROCTHROTTLEMIN` als `PROCTHROTTLEMAX`, en `CurrentClockSpeed` moet overeenkomen met of hoger zijn dan `MaxClockSpeed` (bij Turbo Boost).
---
id: wsrv-beheer-auditpol-beveiligingslogging
title: Geavanceerd auditbeleid op Windows Server controleren, exporteren en toepassen met auditpol.exe
category: windows-server
subcategory: Monitoring & Logging
description: Inspecteer, configureer en exporteer geavanceerd Windows-auditbeleid per subcategorie met auditpol.exe voor betrouwbare beveiligingslogging.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, auditpol, Beveiliging, Event Log]
tags: [auditpol, auditbeleid, security log, beveiligingslogging, siem, event id 4625, subcategorie, compliance, hardening, windows server]
wp: [P2-K1-W1, P2-K2-W2]
related: [windows-server-event-subscriptions-wec-wef, windows-server-event-log-size-retention-gpo, wsrv-beheer-wevtutil-eventlogs-exporteren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder goed ingericht auditbeleid registreert het Windows Security-logboek slechts een beperkt deel van de kritieke gebeurtenissen, waardoor inbraakpogingen, accountwijzigingen of verdachte processtarts onopgemerkt blijven. Sinds Windows Server 2008 R2 werkt Windows met **Advanced Audit Policy Configuration**, waarbij je per specifieke subcategorie (zoals *Logon*, *Account Lockout* of *Process Creation*) aangeeft of geslaagde (`Success`) en/of mislukte (`Failure`) acties worden gelogd.

Met `auditpol.exe` controleer je exact welk auditbeleid daadwerkelijk op de server actief is, ongeacht of dit lokaal of via een domein-GPO is uitgerold. Daarnaast kun je een goedgekeurde baseline exporteren naar een CSV-bestand en dit op een andere server of tijdens incident response direct terugzetten.

| `auditpol`-commando | Functie | Invloed op systeem |
| --- | --- | --- |
| `auditpol /get /category:*` | Toont alle hoofdcategorieën en subcategorieën met status | Read-only |
| `auditpol /set /subcategory:"..."` | Schakelt `Success` en/of `Failure` in of uit | Wijzigt lokaal auditbeleid |
| `auditpol /backup /file:<pad>` | Exporteert huidige auditconfiguratie naar CSV | Read-only (schrijft bestand) |
| `auditpol /restore /file:<pad>` | Past auditconfiguratie vanuit CSV-baseline toe | Wijzigt lokaal auditbeleid |

## Stappenplan

Bekijk eerst het volledige actieve auditbeleid en controleer of de registerinstelling `SCENoApplyLegacyAuditPolicy` is ingeschakeld (waarde `1`), zodat verouderde basiscategorieën het geavanceerde auditbeleid niet overschrijven.

```powershell safe
auditpol /get /category:*
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "SCENoApplyLegacyAuditPolicy" -ErrorAction SilentlyContinue
```

Maak altijd eerst een back-up van de huidige configuratie voordat je subcategorieën aanpast.

```powershell change admin
New-Item -Path "C:\Backups\Audit" -ItemType Directory -Force | Out-Null
auditpol /backup /file:"C:\Backups\Audit\audit-vooraf.csv"
```

Schakel vervolgens essentiële subcategorieën in voor aanmeldingen, accountvergrendelingen en procescreatie (Event ID 4624, 4625, 4740 en 4688).

```cmd change admin
auditpol /set /subcategory:"Logon" /success:enable /failure:enable
auditpol /set /subcategory:"Account Lockout" /success:enable /failure:enable
auditpol /set /subcategory:"Process Creation" /success:enable
auditpol /set /subcategory:"Audit Policy Change" /success:enable /failure:enable
```

Wil je een gestandaardiseerde baseline op meerdere standalone servers uitrollen, exporteer dan het eindresultaat en pas het elders toe met `/restore`.

```cmd change admin
auditpol /backup /file:"C:\Backups\Audit\audit-baseline.csv"
auditpol /restore /file:"C:\Backups\Audit\audit-baseline.csv"
```

## Voorbeeld

Onderstaande uitvoer toont de gerichte controle van de categorie *Logon/Logoff* op server `SRV-DC01.contoso.local` na het inschakelen van de subcategorieën.

```text output
C:\> auditpol /get /category:"Logon/Logoff"

System audit policy
Category/Subcategory                      Setting
Logon/Logoff
  Logon                                   Success and Failure
  Logoff                                  Success
  Account Lockout                         Success and Failure
  IPsec Main Mode                         No Auditing
  Special Logon                           Success
  Other Logon/Logoff Events               Success and Failure
  Network Policy Server                   No Auditing
  User / Device Claims                    No Auditing
  Group Membership                        Success
```

## Veelvoorkomende fouten

- **Taalafhankelijke subcategorienamen:** Op een niet-Engelstalige Windows-installatie kunnen namen van subcategorieën afwijken. Gebruik bij scripts bij voorkeur de vaste GUID van een subcategorie (op te vragen via `auditpol /list /subcategory:* /v`).
- **Domein-GPO overschrijft lokale `auditpol`-wijzigingen:** In een Active Directory-domein herstelt de Group Policy-engine het auditbeleid zodra er een *Advanced Audit Policy*-GPO actief is. Gebruik `auditpol` in een domein voor inspectie en testen, en borg definitieve keuzes via GPO.
- **Overmatige logging zonder loggrootte aan te passen:** Het inschakelen van luidruchtige subcategorieën (zoals *Filtering Platform Packet Drop* of *Handle Manipulation*) zonder het Security-logboek te vergroten zorgt ervoor dat oude gebeurtenissen binnen minuten worden overschreven.
- **Mixen van legacy en advanced auditbeleid:** Als `SCENoApplyLegacyAuditPolicy` niet op `1` staat, kunnen oude GPO-instellingen onder *Audit Policy* het geavanceerde beleid volledig ongedaan maken.

## Controle achteraf

Controleer de aangepaste subcategorieën en verifieer dat nieuwe gebeurtenissen daadwerkelijk in het Security-logboek verschijnen.

```powershell safe
auditpol /get /subcategory:"Logon","Account Lockout","Process Creation","Audit Policy Change"

Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4624, 4625, 4688 } -MaxEvents 5 |
    Select-Object TimeCreated, Id, Message
```

Controleer dat elke ingestelde subcategorie de gewenste waarde (`Success and Failure` of `Success`) toont en dat recente Security-events met de verwachte Event ID's worden geregistreerd.
---
id: wsrv-beheer-wevtutil-eventlogs-exporteren
title: Windows Event Logs exporteren, archiveren en opschonen met wevtutil
category: windows-server
subcategory: Monitoring & Logging
description: Exporteer, archiveer inclusief taalmetadata en beheer Windows Event Logs betrouwbaar vanaf de opdrachtregel met wevtutil.exe.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, wevtutil, Event Log]
tags: [wevtutil, event log, evtx, archiveren, exporteren, opschonen, security log, logging, troubleshooting, windows server]
wp: [B1-K2-W2, P2-K2-W2]
related: [windows-server-event-log-size-retention-gpo, windows-server-event-subscriptions-wec-wef, wsrv-beheer-auditpol-beveiligingslogging]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij incidentonderzoek, audits of wanneer een logboek dreigt vol te lopen, moeten Windows Event Logs veilig worden geëxporteerd en gearchiveerd. Het standaard CLI-hulpprogramma `wevtutil.exe` werkt rechtstreeks met de Windows Event Log-service en kan zowel klassieke logboeken (`System`, `Application`, `Security`) als moderne *Applications and Services Logs* beheren.

Een belangrijk detail bij het exporteren van `.evtx`-bestanden is het toevoegen van taalmetadata via `wevtutil al` (*archive-log*). Zonder deze stap kunnen beschrijvingsteksten van gebeurtenissen ontbreken wanneer je het geëxporteerde logbestand later op een andere beheermachine opent waar de oorspronkelijke applicatie of Windows-versie niet is geïnstalleerd.

| `wevtutil`-subcommando | Volledige naam | Functie |
| --- | --- | --- |
| `gli <log>` | `get-log-info` | Toont bestandsgrootte, aantal records en laatste schrijftijd |
| `gl <log>` | `get-log` | Toont configuratie zoals maximale grootte en retentie |
| `epl <log> <pad>` | `export-log` | Exporteert logboek (eventueel met XPath-filter) naar `.evtx` |
| `al <pad>` | `archive-log` | Maakt map `LocaleMetaData` aan zodat meldingen elders leesbaar blijven |
| `cl <log> /bu:<pad>` | `clear-log` | Maakt eerst een back-up en leegt daarna het logboek |
| `sl <log> /ms:<bytes>` | `set-log` | Past configuratie aan, zoals maximale loggrootte in bytes |

## Stappenplan

Controleer eerst de huidige status, bestandsgrootte en het aantal records van het doel-logboek (bijvoorbeeld `Security` of `System`).

```cmd safe
wevtutil gli Security
wevtutil gl Security
```

Exporteer het volledige logboek naar een archiefmap en voeg direct de taalmetadata toe met `wevtutil al`. Gebruik optioneel `/q:` om alleen specifieke Event ID's te exporteren (zoals mislukte aanmeldingen, Event ID 4625).

```powershell change admin
$archiefMap = "C:\Backups\EventLogs\2026-12-09"
New-Item -Path $archiefMap -ItemType Directory -Force | Out-Null

$evtxPad = Join-Path $archiefMap "SRV-DC01-Security.evtx"
wevtutil epl Security $evtxPad /ow:true
wevtutil al $evtxPad /l:en-US

# Optioneel: alleen mislukte aanmeldingen (Event ID 4625) exporteren
$filterPad = Join-Path $archiefMap "SRV-DC01-FailedLogons.evtx"
wevtutil epl Security $filterPad /q:"*[System[(EventID=4625)]]" /ow:true
```

Wil je de maximale grootte van het Security-logboek verhogen naar 256 MB (268435456 bytes), pas dit dan aan met `wevtutil sl`. Als een logboek echt moet worden geleegd, doe dit altijd met de parameter `/bu:` zodat er gegarandeerd een back-up wordt gemaakt.

```cmd change admin
wevtutil sl Security /ms:268435456
```

```cmd danger admin
wevtutil cl Application /bu:"C:\Backups\EventLogs\2026-12-09\Application-before-clear.evtx"
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van logboekinformatie en het exporteren en archiveren van het Security-logboek op `SRV-DC01.contoso.local`.

```text output
C:\> wevtutil gli Security
creationTime: 2025-03-14T08:12:44.102Z
lastAccessTime: 2026-12-09T15:40:12.441Z
lastWriteTime: 2026-12-09T15:40:12.441Z
fileSize: 134283264
attributes: 2080
numberOfLogRecords: 184920
oldestRecordNumber: 412055

C:\> wevtutil epl Security C:\Backups\EventLogs\2026-12-09\SRV-DC01-Security.evtx /ow:true

C:\> wevtutil al C:\Backups\EventLogs\2026-12-09\SRV-DC01-Security.evtx /l:en-US
```

## Veelvoorkomende fouten

- **Lege beschrijvingen op een andere machine:** Zonder `wevtutil al` ontbreekt de submap `LocaleMetaData` naast het `.evtx`-bestand. Kopieer altijd zowel het `.evtx`-bestand als de bijbehorende `LocaleMetaData`-map naar het onderzoeksstation.
- **Onbedoeld wissen van auditsporen:** Het legen van het `Security`-logboek genereert zelf Event ID 1102 (*The audit log was cleared*) en kan strijdig zijn met compliance-regels. Leeg het Security-logboek nooit zonder goedkeuring en voorafgaande archivering.
- **Doelbestand bestaat al:** Zonder `/ow:true` (overwrite) faalt `wevtutil epl` zodra er al een bestand met dezelfde naam in de doelmap staat.
- **Verkeerde kanaalnaam bij Applications and Services Logs:** De zichtbare naam in Event Viewer wijkt vaak af van de technische naam. Vraag de exacte kanaalnaam op met `wevtutil el | findstr /i "RDS"`.

## Controle achteraf

Controleer of het geëxporteerde `.evtx`-bestand en de `LocaleMetaData`-map aanwezig zijn en lees de laatste gebeurtenissen rechtstreeks uit het geëxporteerde bestand ter verificatie.

```powershell safe
Get-ChildItem -Path "C:\Backups\EventLogs\2026-12-09" -Recurse |
    Select-Object FullName, Length

Get-WinEvent -Path "C:\Backups\EventLogs\2026-12-09\SRV-DC01-Security.evtx" -MaxEvents 3 |
    Select-Object TimeCreated, Id, LevelDisplayName
```

Als `Get-WinEvent -Path` de meest recente gebeurtenissen foutloos toont en de bestandsgrootte realistisch is, is de export bruikbaar voor archivering of analyse.
---
id: wsrv-beheer-snmp-service-wmi-monitoring
title: Windows Server monitoren: SNMP-service (legacy) versus CIM/WMI en Windows Exporter (Prometheus)
category: windows-server
subcategory: Monitoring & Logging
description: Vergelijk legacy SNMP op Windows Server met moderne monitoring via CIM/WMI en Prometheus windows_exporter en controleer de status veilig met PowerShell.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, CIM, WMI, SNMP, Prometheus]
tags: [monitoring, snmp, wmi, cim, windows exporter, prometheus, winrm, prestaties, beveiliging, metrics]
wp: [P2-K1-W2, P2-K2-W2]
related: [server-prestaties-get-counter-perfmon, wsrv-beheer-power-plan-high-performance, wsrv-beheer-auditpol-beveiligingslogging]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor proactief serverbeheer is continue monitoring van CPU, geheugen, schijfruimte, services en netwerkverkeer onmisbaar. Historisch gezien werd op Windows Server vaak de ingebouwde **SNMP-service** gebruikt, maar Microsoft heeft deze functie al jaren geleden als verouderd (*deprecated*) gemarkeerd: de Windows SNMP-service ondersteunt uitsluitend SNMPv1 en SNMPv2c met ongecodeerde community strings en geen SNMPv3 met versleuteling.

Moderne monitoringomgevingen kiezen daarom voor **CIM/WMI over WinRM** (voor agentloze monitoring en PowerShell-beheer) of een lichtgewicht agent zoals **Prometheus `windows_exporter`** die gestructureerde metrics aanbiedt via een afgeschermd HTTP/HTTPS-eindpunt. Begrijpen wanneer welke methode past voorkomt onnodige beveiligingsrisico's en prestatieproblemen.

| Methode | Protocol & Poort | Beveiliging | Aanbevolen gebruik |
| --- | --- | --- | --- |
| Windows SNMP-service (legacy) | UDP 161 / 162 | Zwak (SNMPv1/v2c, plaintext community) | Alleen tijdelijk bij oude monitoringtools die niets anders ondersteunen |
| CIM / WMI via WinRM | TCP 5985 (HTTP+Kerberos) / 5986 (HTTPS) | Sterk (Kerberos/TLS en AD-rechten) | Windows-beheer, SCOM, PRTG, PowerShell-rapportages |
| Prometheus `windows_exporter` | TCP 9182 (HTTP/TLS) | Sterk met firewall + TLS/Basic Auth | Moderne observability-stacks (Prometheus, Grafana) |

## Stappenplan

Controleer eerst op een server of de verouderde SNMP-service aanwezig is en of WinRM en een eventuele `windows_exporter`-service actief draaien.

```powershell safe
Get-WindowsFeature -Name "SNMP-Service" -ErrorAction SilentlyContinue |
    Select-Object Name, InstallState

Get-Service -Name "SNMP", "WinRM", "windows_exporter" -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType
```

Test vervolgens agentloze monitoring op afstand via CIM over WinRM. `New-CimSession` gebruikt standaard WS-Man (WinRM) met Kerberos-authenticatie in een Active Directory-domein.

```powershell safe
$sessie = New-CimSession -ComputerName "SRV-FS01.contoso.local"

Get-CimInstance -CimSession $sessie -ClassName Win32_OperatingSystem |
    Select-Object CSName, FreePhysicalMemory, TotalVisibleMemorySize, LastBootUpTime

Get-CimInstance -CimSession $sessie -ClassName Win32_LogicalDisk -Filter "DriveType=3" |
    Select-Object DeviceID,
        @{Name='GrootteGB';Expression={[math]::Round($_.Size/1GB,1)}},
        @{Name='VrijGB';Expression={[math]::Round($_.FreeSpace/1GB,1)}}

Remove-CimSession -CimSession $sessie
```

Wanneer `windows_exporter` op een server is geïnstalleerd, beperk je de inkomende poort 9182 via Windows Firewall strikt tot het IP-adres van de Prometheus-server en verifieer je lokaal het `/metrics`-eindpunt.

```powershell change admin
New-NetFirewallRule -DisplayName "Prometheus Windows Exporter (Monitoring Server)" `
    -Direction Inbound -Protocol TCP -LocalPort 9182 `
    -RemoteAddress "10.10.60.20" -Action Allow
```

```powershell safe
(Invoke-WebRequest -Uri "http://localhost:9182/metrics" -UseBasicParsing).Content -split "`n" |
    Select-String -Pattern "^windows_os_info|^windows_logical_disk_free_bytes" |
    Select-Object -First 5
```

## Voorbeeld

Onderstaande uitvoer toont de controle van monitoringservices en een CIM-meting op `SRV-FS01.contoso.local`.

```text output
PS C:\> Get-Service -Name "SNMP", "WinRM", "windows_exporter" -ErrorAction SilentlyContinue

Status   Name               DisplayName
------   ----               -----------
Running  WinRM              Windows Remote Management (WS-Management)
Running  windows_exporter   windows_exporter

PS C:\> Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DriveType=3" | Select-Object DeviceID, Size, FreeSpace

DeviceID         Size    FreeSpace
--------         ----    ---------
C:       107374182400  48215900160
D:       536870912000 214748364800
```

## Veelvoorkomende fouten

- **SNMP openzetten zonder bron-IP-beperking:** Als legacy SNMP toch tijdelijk nodig is, laat de community string nooit op `public` staan en beperk in zowel de SNMP-service-eigenschappen als de Windows Firewall welke monitoring-IP's mogen pollen.
- **Verouderde `Get-WmiObject` gebruiken in plaats van `Get-CimInstance`:** `Get-WmiObject` gebruikt DCOM/RPC over dynamische hoge poorten, wat vaak botst met firewalls. `Get-CimInstance` gebruikt WinRM over één voorspelbare poort (5985/5986).
- **Poort 9182 open laten voor het hele netwerk:** Het `/metrics`-eindpunt van `windows_exporter` onthult details over services, schijven en OS-versie. Scherm dit altijd af tot het IP-adres van de monitoringserver en gebruik bij voorkeur TLS.
- **Te hoge poll-frequentie via WMI/CIM:** Elke 5 seconden zware WMI-queries draaien op tientallen servers veroorzaakt hoge CPU-belasting bij `WmiPrvSE.exe`. Houd voor standaard systeembewaking een interval van 30 tot 60 seconden aan.

## Controle achteraf

Verifieer dat de legacy SNMP-service niet onnodig actief is en dat de monitoring-firewallregel uitsluitend het beoogde bron-IP toestaat.

```powershell safe
Get-Service -Name "SNMP" -ErrorAction SilentlyContinue
Get-NetFirewallRule -DisplayName "Prometheus Windows Exporter*" -ErrorAction SilentlyContinue |
    Get-NetFirewallAddressFilter |
    Select-Object RemoteAddress
```

Controleer dat `SNMP` afwezig of gestopt is (tenzij expliciet vereist) en dat `RemoteAddress` exact overeenkomt met het IP-adres van de centrale monitoringserver.
---
id: wsrv-beheer-ntp-extern-stratum-pdc
title: PDC Emulator koppelen aan betrouwbare externe NTP-bronnen en tijdafwijking (drift) monitoren
category: windows-server
subcategory: Tijd & Synchronisatie
description: Configureer de Active Directory PDC Emulator voor synchronisatie met betrouwbare externe NTP-servers en monitor tijdafwijking in het domein.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, w32tm, Active Directory, NTP]
tags: [ntp, w32tm, pdc emulator, stratum, tijdsynchronisatie, drift, kerberos, active directory, pool.ntp.org, windows server]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-time-w32tm-ntp-domein, wsrv-beheer-auditpol-beveiligingslogging, wsrv-beheer-remote-server-shutdown-herstart]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nauwkeurige tijdsynchronisatie is fundamenteel voor Active Directory: Kerberos-authenticatie weigert standaard tickets zodra het tijdsverschil tussen client en domeincontroller groter is dan 5 minuten, en ook AD-replicatie, certificaten en gecorreleerde SIEM-logging zijn afhankelijk van exacte tijdstempels. In een AD-domein fungeert de **PDC Emulator** in het forest-rootdomein als gezaghebbende tijdbron (*authoritative time server*) voor alle overige domeincontrollers en domeinleden.

Wanneer de PDC Emulator niet expliciet aan betrouwbare externe NTP-servers is gekoppeld, valt deze terug op de lokale CMOS-klok of op de hypervisor-klok, wat op termijn tot aanzienlijke tijdafwijking (*drift*) leidt. Met `w32tm` koppel je de PDC Emulator aan meerdere betrouwbare NTP-bronnen (zoals de Nederlandse NTP-pool) en bewaak je het stratum-niveau en de offset.

| `w32tm`-parameter / vlag | Betekenis | Gebruik op PDC Emulator |
| --- | --- | --- |
| `0x8` (Client mode) | Synchroniseert in standaard NTP-clientmodus | Aanbevolen voor publieke NTP-pools zoals `nl.pool.ntp.org` |
| `0x9` (`0x1` + `0x8`) | Clientmodus met `SpecialPollInterval` | Handig voor een vast poll-interval (bijv. elke 900 seconden) |
| `/syncfromflags:manual` | Gebruikt uitsluitend de opgegeven externe peerlist | Verplicht op de PDC Emulator |
| `/reliable:YES` | Markeert de DC als betrouwbare tijdbron voor het domein | Verplicht op de PDC Emulator |

## Stappenplan

Controleer eerst welke domeincontroller de rol van PDC Emulator bezit en bekijk de huidige tijdbron en het stratum op die server.

```powershell safe
Get-ADDomain | Select-Object DNSRoot, PDCEmulator
w32tm /query /status
w32tm /query /configuration
```

Voer op de PDC Emulator (bijvoorbeeld `SRV-DC01.contoso.local`) de configuratie uit om met meerdere externe NTP-bronnen te synchroniseren. Zorg ervoor dat de bedrijfsfirewall uitgaand **UDP-verkeer op poort 123** vanaf de PDC Emulator toestaat.

```cmd change admin
w32tm /config /manualpeerlist:"0.nl.pool.ntp.org,0x8 1.nl.pool.ntp.org,0x8 2.nl.pool.ntp.org,0x8" /syncfromflags:manual /reliable:YES /update
```

Herstart de Windows Time-service en forceer direct een nieuwe synchronisatie.

```powershell change admin
Restart-Service -Name w32time
w32tm /resync /rediscover
```

Meet vervolgens de tijdafwijking (*offset*) ten opzichte van een externe NTP-bron met `/stripchart` en controleer alle domeincontrollers met `/monitor`.

```cmd safe
w32tm /stripchart /computer:0.nl.pool.ntp.org /samples:4 /dataonly
w32tm /monitor /domain:contoso.local
```

## Voorbeeld

Onderstaande uitvoer toont de status en de offset-meting op PDC Emulator `SRV-DC01.contoso.local` na het instellen van de externe NTP-bronnen.

```text output
C:\> w32tm /query /status
Leap Indicator: 0(no warning)
Stratum: 3 (secondary reference - syncd by (S)NTP)
Precision: -23 (119.209ns per tick)
Root Delay: 0.0184210s
Root Dispersion: 0.0312054s
ReferenceId: 0xC14F980A (source IP: 193.79.152.10)
Last Successful Sync Time: 9-12-2026 16:05:12
Source: 0.nl.pool.ntp.org,0x8
Poll Interval: 10 (1024s)

C:\> w32tm /stripchart /computer:0.nl.pool.ntp.org /samples:3 /dataonly
Tracking 0.nl.pool.ntp.org [193.79.152.10:123].
Collecting 3 samples.
The current time is 9-12-2026 16:06:01.
16:06:01, +00.0021450s
16:06:03, +00.0019820s
16:06:05, +00.0020110s
```

## Veelvoorkomende fouten

- **Hyper-V Time Synchronization conflicteert met NTP:** Op een gevirtualiseerde PDC Emulator kan de Hyper-V Integration Service *Time Synchronization* de systeemklok terugzetten naar de hosttijd. Schakel tijdsynchronisatie via de hypervisor voor de PDC Emulator uit (of configureer de host op dezelfde betrouwbare NTP-bron).
- **Uitgaand UDP 123 geblokkeerd door firewall:** Wanneer `w32tm /stripchart` herhaaldelijk `error: 0x800705B4` (timeout) meldt, blokkeert de perimeterfirewall uitgaand UDP-verkeer naar poort 123.
- **Vergeten PDC-rolverplaatsing op te vangen:** Als de FSMO-rol *PDC Emulator* later naar een andere domeincontroller wordt verplaatst, moet de oude PDC terug naar `/syncfromflags:domhier /reliable:NO` en de nieuwe PDC naar de externe NTP-configuratie. Met een WMI-gefilterde GPO voor de PDC Emulator automatiseer je dit.
- **Stratum blijft op `Local CMOS Clock`:** Dit wijst erop dat geen enkele opgegeven peer bereikbaar is of dat DNS-resolutie voor `nl.pool.ntp.org` op de DC faalt.

## Controle achteraf

Controleer dat `Source` verwijst naar een van de ingestelde externe NTP-servers, dat `Stratum` een geldige waarde heeft (doorgaans 2, 3 of 4) en dat er geen recente fouten van `Time-Service` in het System-logboek staan.

```powershell safe
w32tm /query /source
w32tm /query /status

Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-Time-Service' } -MaxEvents 5 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Een gezonde configuratie toont een externe NTP-peer als `Source`, een offset van enkele milliseconden in `/stripchart` en geen waarschuwingen of fouten (zoals Event ID 47 of 129) in het System-logboek.
---
id: wsrv-beheer-schijfopruiming-winsxs-dism
title: Schijfruimte op de systeempartitie (C:) veilig vrijmaken met DISM /StartComponentCleanup
category: windows-server
subcategory: Onderhoud & Beheer
description: Analyseer de grootte van de Windows Component Store (WinSxS) en ruim verouderde updatebestanden veilig op met DISM.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, DISM, WinSxS]
tags: [dism, winsxs, startcomponentcleanup, resetbase, schijfruimte, schijfopruiming, systeempartitie, component store, onderhoud, windows server]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-diagnosepad-disk-vol, windows-server-patchprocedure-checklist, wsrv-beheer-pagefile-virtueel-geheugen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na maanden van cumulatieve Windows-updates groeit de map `C:\Windows\WinSxS` (de Windows Component Store) vaak uit tot meer dan 10 GB. Beheerders mogen bestanden in `WinSxS` nooit handmatig verwijderen, omdat veel bestanden hard links naar `System32` zijn en handmatig wissen de server onherstelbaar kan beschadigen.

Het ondersteunde hulpmiddel om ruimte terug te winnen is `dism.exe`. Met `/AnalyzeComponentStore` zie je exact hoeveel schijfruimte daadwerkelijk terug te winnen is, zonder vertekend beeld door hard links. Vervolgens ruim je met `/StartComponentCleanup` verouderde versies van bijgewerkte componenten veilig op.

| DISM-parameter | Effect | Kan bestaande updates daarna nog verwijderen? |
| --- | --- | --- |
| `/AnalyzeComponentStore` | Rapporteert werkelijke grootte en terug te winnen ruimte | N.v.t. (read-only) |
| `/StartComponentCleanup` | Verwijdert verouderde componentversies ouder dan 30 dagen | Ja (recente updates blijven verwijderbaar) |
| `/StartComponentCleanup /ResetBase` | Verwijdert alle vervangen componentversies direct | Nee (geïnstalleerde updates worden permanent) |

## Stappenplan

Controleer eerst de beschikbare schijfruimte op `C:` en analyseer de Component Store met DISM.

```powershell safe
Get-Volume -DriveLetter C |
    Select-Object DriveLetter,
        @{Name='GrootteGB';Expression={[math]::Round($_.Size/1GB,2)}},
        @{Name='VrijGB';Expression={[math]::Round($_.SizeRemaining/1GB,2)}}

dism.exe /Online /Cleanup-Image /AnalyzeComponentStore
```

Als het rapport aangeeft dat `Component Store Cleanup Recommended : Yes` is, start dan de standaard opschoning. Deze stap is veilig op productieservers en kan online worden uitgevoerd zonder directe herstart.

```cmd change admin
dism.exe /Online /Cleanup-Image /StartComponentCleanup
```

Wanneer de schijfruimte kritiek blijft en alle geïnstalleerde updates bewezen stabiel draaien, kun je aanvullend `/ResetBase` gebruiken om alle vervangen updateversies definitief te verwijderen. Voer deze stap alleen uit als je zeker weet dat je geen recente update meer hoeft terug te draaien.

```cmd danger admin
dism.exe /Online /Cleanup-Image /StartComponentCleanup /ResetBase
```

Controleer tot slot of de ingebouwde geplande onderhoudstaak voor automatische opschoning ingeschakeld staat.

```powershell safe
Get-ScheduledTask -TaskPath "\Microsoft\Windows\Servicing\" -TaskName "StartComponentCleanup" |
    Select-Object TaskName, State
```

## Voorbeeld

Onderstaande uitvoer toont de analyse en opschoning van de Component Store op server `SRV-FS01.contoso.local`.

```text output
C:\> dism.exe /Online /Cleanup-Image /AnalyzeComponentStore

Deployment Image Servicing and Management tool
Version: 10.0.20348.2760

Image Version: 10.0.20348.2760

[==========================100.0%==========================]

Component Store (WinSxS) information:

Windows Explorer Reported Size of Component Store : 12.84 GB

Actual Size of Component Store : 12.11 GB

    Shared with Windows : 6.42 GB
    Backups and Disabled Features : 5.45 GB
    Cache and Temporary Data : 244.18 MB

Date of Last Cleanup : 2026-08-19 03:14:22

Number of Reclaimable Packages : 6
Component Store Cleanup Recommended : Yes

The operation completed successfully.

C:\> dism.exe /Online /Cleanup-Image /StartComponentCleanup
[==========================100.0%==========================]
The operation completed successfully.
```

## Veelvoorkomende fouten

- **Bestanden handmatig verwijderen uit `C:\Windows\WinSxS`:** Dit breekt Windows Update, SFC en toekomstige rolinstallaties. Gebruik uitsluitend `dism.exe` voor het opschonen van `WinSxS`.
- **Verkeerde interpretatie van de mapgrootte in Verkenner:** Windows Verkenner en `Get-ChildItem` tellen hard links dubbel mee. Alleen `Actual Size of Component Store` uit `/AnalyzeComponentStore` geeft het echte schijfgebruik weer.
- **Uitvoeren met openstaande herstart (pending reboot):** Als er nog Windows-updates wachten op een herstart, kan `/StartComponentCleanup` foutmelding `0x800f0806` geven of minder ruimte vrijmaken. Herstart de server eerst en voer DISM daarna opnieuw uit.
- **Te vroeg `/ResetBase` gebruiken direct na Patch Tuesday:** Na `/ResetBase` kun je een zojuist geïnstalleerde cumulatieve update niet meer via `wusa /uninstall` verwijderen. Wacht minimaal enkele dagen na een patchronde voordat je `/ResetBase` inzet.

## Controle achteraf

Herhaal de volumecontrole en de DISM-analyse om te bevestigen dat de terug te winnen ruimte is vrijgekomen en dat `Component Store Cleanup Recommended` nu op `No` staat.

```powershell safe
Get-Volume -DriveLetter C |
    Select-Object DriveLetter,
        @{Name='VrijGB';Expression={[math]::Round($_.SizeRemaining/1GB,2)}}

dism.exe /Online /Cleanup-Image /AnalyzeComponentStore
```

Controleer in het rapport dat `Number of Reclaimable Packages` is gedaald naar `0` en dat `VrijGB` op volume `C:` merkbaar is toegenomen.
---
id: wsrv-beheer-remote-server-shutdown-herstart
title: Geplande en gecontroleerde herstart van Windows Servers met Shutdown Event Tracker en PowerShell
category: windows-server
subcategory: Onderhoud & Beheer
description: Voer geplande herstarts van Windows Servers op afstand gecontroleerd uit met redenregistratie in Shutdown Event Tracker en verificatie achteraf.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, shutdown.exe, Event Log]
tags: [herstart, shutdown, restart-computer, shutdown event tracker, event id 1074, onderhoudsvenster, remote beheer, uptime, powershell, windows server]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-server-patchprocedure-checklist, wsrv-beheer-wevtutil-eventlogs-exporteren, wsrv-beheer-ntp-extern-stratum-pdc]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het onvoorbereid herstarten van een productieserver kan leiden tot afgebroken gebruikerssessies, corrupte transacties en onduidelijkheid in de auditlogboeken over waarom een server offline ging. Met `shutdown.exe` en de PowerShell-cmdlet `Restart-Computer` plan je een gecontroleerde herstart op afstand, waarschuw je ingelogde beheerders vooraf en registreer je een gestandaardiseerde redencode in de **Shutdown Event Tracker** (Event ID 1074 in het System-logboek).

Waar `shutdown.exe` uitblinkt in het meegeven van een wachttijd (`/t`), een waarschuwingsbericht (`/c`), een gestructureerde redencode (`/d p:2:18`) en de mogelijkheid om een lopende countdown te annuleren (`/a`), biedt `Restart-Computer` in PowerShell de kracht om automatisch te wachten totdat WinRM/PowerShell op een of meerdere servers weer beschikbaar is.

| Commando / Parameter | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `shutdown.exe /r /m \\SRV /t 300 /d p:2:18` | Geplande herstart over 5 minuten met reden *OS: Security fix (Planned)* | Onderhoudsvenster met waarschuwingstijd en auditreden |
| `shutdown.exe /a /m \\SRV` | Annuleert een geplande herstart tijdens de afteltijd | Noodstop als een applicatie nog niet mag stoppen |
| `Restart-Computer -Wait -For PowerShell` | Herstart en wacht tot PowerShell op afstand weer reageert | Geautomatiseerde patch- of onderhoudsscripts |
| Event ID `1074` / `6005` / `6008` | Registratie van reden, normale start en onverwachte shutdown | Audit en controle achteraf in het System-logboek |

## Stappenplan

Controleer vooraf op de doelserver of er nog actieve gebruikerssessies draaien en wat de huidige opstarttijd is.

```powershell safe
Invoke-Command -ComputerName "SRV-APP01.contoso.local" -ScriptBlock {
    quser 2>$null
    Get-CimInstance -ClassName Win32_OperatingSystem | Select-Object CSName, LastBootUpTime
}
```

Plan een gecontroleerde herstart over 300 seconden (5 minuten) met een duidelijke melding en Shutdown Event Tracker-code `p:2:18` (*Planned - Operating System: Security fix*).

```cmd danger admin
shutdown.exe /r /m \\SRV-APP01.contoso.local /t 300 /c "Gepland onderhoud: beveiligingsupdates (CHG-2026-412). Herstart over 5 minuten." /d p:2:18
```

Moet de geplande herstart tijdens de wachttijd toch worden afgebroken, annuleer deze dan direct met `/a`.

```cmd change admin
shutdown.exe /a /m \\SRV-APP01.contoso.local
```

Voor directe, gescripte herstarts tijdens een vrijgegeven onderhoudsvenster gebruik je `Restart-Computer` met `-Wait -For PowerShell`, zodat je script pas verdergaat zodra de server weer volledig beheerbaar is.

```powershell danger admin
Restart-Computer -ComputerName "SRV-APP01.contoso.local" `
    -Wait -For PowerShell `
    -Timeout 600 -Delay 5 -Force
```

## Voorbeeld

Onderstaande uitvoer toont de controle van de geregistreerde herstartreden (Event ID 1074) en de nieuwe `LastBootUpTime` op `SRV-APP01.contoso.local`.

```text output
PS C:\> Get-CimInstance -ComputerName "SRV-APP01.contoso.local" -ClassName Win32_OperatingSystem | Select-Object CSName, LastBootUpTime

CSName    LastBootUpTime
------    --------------
SRV-APP01 9-12-2026 16:22:48

PS C:\> Get-WinEvent -ComputerName "SRV-APP01.contoso.local" -FilterHashtable @{ LogName = 'System'; Id = 1074 } -MaxEvents 1 | Format-List TimeCreated, Id, Message

TimeCreated : 9-12-2026 16:21:14
Id          : 1074
Message     : The process C:\Windows\system32\shutdown.exe (SRV-MGMT01) has initiated the restart of computer SRV-APP01 on behalf of user CONTOSO\adm-beheer for the following reason: Operating System: Security fix (Planned)
              Reason Code: 0x80020012
              Shutdown Type: restart
              Comment: Gepland onderhoud: beveiligingsupdates (CHG-2026-412). Herstart over 5 minuten.
```

## Veelvoorkomende fouten

- **`Access is denied (5)` bij `shutdown.exe /m`:** De uitvoerende gebruiker heeft lokale administratorrechten nodig op de doelserver en de firewallregel voor *Windows Management Instrumentation / Remote Shutdown* moet actief zijn.
- **`-Wait -For PowerShell` geeft timeout:** Controleer of WinRM op de doelserver op `Automatic` staat en of de timeout (bijvoorbeeld `600` seconden) ruim genoeg is voor fysieke servers met lange POST-tijd of grote cumulatieve updates.
- **Geen herstartreden vastgelegd:** `Restart-Computer` zonder `shutdown.exe` registreert wel Event ID 1074, maar met de generieke reden *No title for this reason could be found*. Gebruik `shutdown.exe /d` wanneer een wijzigingsnummer en officiële redencode verplicht zijn.
- **Kritieke services niet gecontroleerd na herstart:** Een server die weer reageert op ping of PowerShell kan nog steeds een gestopte applicatie- of databaseservice hebben. Controleer altijd alle `Automatic`-services na de herstart.

## Controle achteraf

Verifieer na de herstart de nieuwe `LastBootUpTime`, controleer of Event ID 1074 netjes is vastgelegd en spoor automatisch startende services op die niet draaien.

```powershell safe
Invoke-Command -ComputerName "SRV-APP01.contoso.local" -ScriptBlock {
    Get-CimInstance -ClassName Win32_OperatingSystem | Select-Object CSName, LastBootUpTime

    Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 1074, 6008 } -MaxEvents 3 |
        Select-Object TimeCreated, Id, LevelDisplayName

    Get-CimInstance -ClassName Win32_Service |
        Where-Object { $_.StartMode -eq 'Auto' -and $_.State -ne 'Running' -and -not $_.DelayedAutoStart } |
        Select-Object Name, DisplayName, State
}
```

Controleer dat `LastBootUpTime` het tijdstip van de zojuist uitgevoerde herstart toont, dat er geen Event ID `6008` (*unexpected shutdown*) is bijgekomen en dat de lijst met gestopte automatische services leeg is.
