---
id: windows-server-printserver-driver-isolation-gpo
title: Printserver met Driver Isolation en GPO-uitrol configureren
category: windows-server
subcategory: Printbeheer
description: Configureer een centrale Windows Server-printserver met Print Driver Isolation en veilige printeruitrol via Group Policy.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Print Services, Group Policy, PowerShell]
tags: [printserver, driver isolation, printspooler, gpo, point and print, type 4 driver, print management, printers uitrollen, printnightmare, spoolsv]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [gpo-beheer-powershell, fileserver-agdlp-smbshare, windows-server-event-subscriptions-wec-wef, windows-server-inplace-upgrade-vs-migratie]
status: practice
errorcodes: []
source: Microsoft Learn Print and Document Services | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/print-command-reference | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je printers centraal wilt aanbieden via een Windows Server-printserver zonder dat een instabiele printerdriver de hele Print Spooler (`spoolsv.exe`) laat crashen. Door **Print Driver Isolation** te combineren met **Group Policy Preferences** en aangescherpte Point and Print-beveiliging houd je de printomgeving stabiel en beheersbaar.

## Overzicht van isolatiemodi

Windows Server ondersteunt drie isolatiemodi voor printerdrivers (vooral relevant bij Type 3-drivers; Type 4-drivers draaien standaard geïsoleerd en zonder client-side driverinstallatie met beheerrechten).

| Modus | Proces | Stabiliteit | Wanneer gebruiken |
| :--- | :--- | :--- | :--- |
| `None` | In `spoolsv.exe` | Laag (crash treft alle wachtrijen) | Alleen voor zeer oude drivers die isolatie weigeren |
| `Shared` | Gedeeld `PrintIsolationHost.exe` | Hoog (spooler blijft actief) | Standaard voor geteste drivers van bekende fabrikanten |
| `Isolated` | Eigen `PrintIsolationHost.exe` | Maximaal (1 driver per proces) | Nieuwe, complexe of storingsgevoelige MFP-drivers |

> [!VERIFIEER] Sinds de Point and Print-beveiligingsupdates (PrintNightmare) vereist het installeren van Type 3-drivers standaard lokale beheerdersrechten op clients. Controleer voor jouw Windows-build of je Type 4-drivers kunt inzetten of drivers vooraf in de client-driverstore moet opnemen.

## Printserver en Driver Isolation configureren

Installeer eerst de rol `Print-Server` met beheertools, voeg een poort en printer toe en stel isolatie in. Gebruik bij voorkeur een aparte schijf of map voor de spoolfolder op drukke printservers.

```powershell change admin
# 1. Rol en beheertools installeren op SRV-PRINT01
Install-WindowsFeature -Name Print-Server -IncludeManagementTools

# 2. Standaard TCP/IP-poort en gedeelde printer aanmaken
Add-PrinterPort -Name "IP_10.20.30.50" -PrinterHostAddress "10.20.30.50"
Add-Printer -Name "PRN-Financien-01" `
  -DriverName "HP Universal Printing PCL 6" `
  -PortName "IP_10.20.30.50" `
  -Shared -ShareName "PRN-Financien-01" `
  -Location "Verdieping 2 - Financien" -Published

# 3. Driver Isolation instellen via PrintBRM/WMI of Print Management (2 = Isolated, 1 = Shared)
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Print\Environments\Windows x64\Drivers\Version-3\HP Universal Printing PCL 6" `
  -Name "DriverIsolation" -Value 2
Restart-Service -Name Spooler
```

## Veilige GPO-uitrol naar werkstations

Rol printers uit via **Group Policy Preferences** (`User Configuration -> Preferences -> Control Panel Settings -> Printers -> Shared Printer`) met Item-Level Targeting op beveiligingsgroepen (bijvoorbeeld `GG-Printers-Financien`). Configureer daarnaast **Package Point and Print - Approved servers** onder `Computer Configuration -> Policies -> Administrative Templates -> Printers` zodat clients uitsluitend vertrouwde printservers zoals `srv-print01.contoso.local` accepteren.

```powershell safe
# Controleer bestaande GPO-koppelingen voor printeruitrol
Get-GPO -Name "GPO-User-Printers-Financien" | Select-Object DisplayName, GpoStatus, ModificationTime
Get-Printer -ComputerName "SRV-PRINT01" | Select-Object Name, ShareName, DriverName, PortName, Published
```

## Voorbeeld

Onderstaande uitvoer toont een gecontroleerde printserver op `SRV-PRINT01.contoso.local` waarbij de HP-driver volledig geïsoleerd draait in een eigen `PrintIsolationHost.exe`-proces.

```text output
Name              ShareName         DriverName                     PortName       Published
----              ---------         ----------                     --------       ---------
PRN-Financien-01  PRN-Financien-01  HP Universal Printing PCL 6    IP_10.20.30.50  True
PRN-Receptie-01   PRN-Receptie-01   Microsoft IPP Class Driver     IP_10.20.30.51  True

ProcessName            Id  WorkingSetMB
-----------            --  ------------
spoolsv              2412          28.4
PrintIsolationHost   4188          19.2
```

## Veelvoorkomende fouten

- **UAC-prompt bij eindgebruikers tijdens printerkoppeling**: oorzaak is een Type 3-driver die niet op het werkstation aanwezig is terwijl Point and Print beperkt is. Los dit op door Type 4-drivers te gebruiken of de Type 3-driver vooraf met `pnputil /add-driver` via Intune of SCCM te distribueren.
- **Spooler-service stopt herhaaldelijk na driverupdate**: de nieuwe driver staat op `None` in plaats van `Isolated`. Schakel isolatie in via Print Management (`Set Driver Isolation -> Isolated`) en leeg vastgelopen taken in `C:\Windows\System32\spool\PRINTERS`.
- **Printer verschijnt niet na inloggen**: de GPO gebruikt Item-Level Targeting op een groep waarin het lidmaatschap nog niet in het Kerberos-ticket zit, of `Run in logged-on user's security context` staat uit bij een gedeelde printer.
- **Verkeerde driver-architectuur**: 32-bits en 64-bits drivers door elkaar op een x64-omgeving veroorzaken onnodige ballast; publiceer alleen x64-drivers tenzij legacy clients aanwezig zijn.

## Controle achteraf

Controleer op de printserver dat de spooler stabiel draait en `PrintIsolationHost` actief is, en verifieer op een testwerkstation met `gpresult /r` of de printer-GPO is toegepast.

```powershell safe
Get-Service -Name Spooler
Get-Process -Name spoolsv, PrintIsolationHost -ErrorAction SilentlyContinue | Select-Object Name, Id
Get-WinEvent -LogName "Microsoft-Windows-PrintService/Operational" -MaxEvents 10 | Select-Object TimeCreated, Id, Message
```
---
id: windows-server-event-subscriptions-wec-wef
title: Centrale logging met Windows Event Forwarding en Event Collector
category: windows-server
subcategory: Logging en monitoring
description: Verzamel Windows-beveiligings- en systeemlogboeken centraal met Windows Event Forwarding (WEF) en een Windows Event Collector (WEC).
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Windows Event Forwarding, WinRM, Group Policy]
tags: [wec, wef, event forwarding, event collector, winrm, wecutil, event viewer, forwarded events, centrale logging, siem, gpo]
wp: [B1-K2-W2, P2-K1-W1, P2-K2-W1]
related: [gpo-beheer-powershell, ad-replicatie-repadmin-dcdiag, windows-server-printserver-driver-isolation-gpo, windows-server-failover-cluster-quorum-witness-keuze]
status: practice
errorcodes: []
source: Microsoft Learn Windows Event Collector | https://learn.microsoft.com/en-us/windows/win32/wec/windows-event-collector | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Windows Event Forwarding (WEF) en een Windows Event Collector (WEC) wanneer je logboeken van domeinservers en werkstations centraal wilt verzamelen zonder extra third-party agents te installeren. De gebeurtenissen landen in het logboek `Forwarded Events` op de collectorserver en kunnen daarvandaan worden geanalyseerd of doorgestuurd naar een SIEM.

## Collector-initiated versus Source-initiated

Bij Windows Event Subscriptions kies je tussen twee modellen. In Active Directory-omgevingen is **Source-initiated** bijna altijd de beste keuze vanwege schaalbaarheid.

| Kenmerk | Collector-initiated | Source-initiated (aanbevolen) |
| :--- | :--- | :--- |
| Wie start de verbinding | De WEC-server pollt elke client | Elke broncomputer meldt zich aan bij de WEC |
| Configuratie van bronnen | Handmatig computers toevoegen op WEC | Automatisch via GPO en AD-computergroep |
| Schaalbaarheid | Beperkt (tientallen servers) | Hoog (honderden tot duizenden endpoints) |
| Gebruikte poort | WinRM TCP `5985` (HTTP) of `5986` (HTTPS) | WinRM TCP `5985` (HTTP) of `5986` (HTTPS) |

> [!VERIFIEER] In standaard HTTP-WEF binnen een AD-domein wordt het verkeer versleuteld via Kerberos op poort `5985`. Voor niet-domeinclients of strenge netwerksegmentatie is HTTPS op poort `5986` met een servercertificaat vereist; controleer het interne beveiligingsbeleid.

## WEC-server voorbereiden en GPO configureren

Start de services op de collectorserver (`SRV-WEC01.contoso.local`), verhoog de maximale grootte van het `ForwardedEvents`-logboek en maak een Source-initiated subscription aan.

```powershell change admin
# 1. WinRM en Windows Event Collector service inschakelen op SRV-WEC01
winrm quickconfig -quiet
wecutil qc /q

# 2. Logboekgrootte voor ForwardedEvents vergroten naar 4 GB
wevtutil sl ForwardedEvents /ms:4294967296

# 3. Controleer dat de WEC-service automatisch start
Set-Service -Name Wecsvc -StartupType Automatic
Start-Service -Name Wecsvc
```

Configureer vervolgens een GPO gekoppeld aan de OU van je servers of werkstations met drie instellingen onder `Computer Configuration`:

1. **Configure target Subscription Manager** (`Policies -> Administrative Templates -> Windows Components -> Event Forwarding`): voeg de waarde toe `Server=http://srv-wec01.contoso.local:5985/wsman/SubscriptionManager/WEC,Refresh=60`.
2. **Allow remote server management through WinRM** (`Windows Components -> Windows Remote Management -> WinRM Service`) inschakelen met geschikte IP-filters.
3. Voeg het account `NT AUTHORITY\NETWORK SERVICE` toe aan de lokale groep **Event Log Readers** op de broncomputers (via GPO Restricted Groups of Group Policy Preferences) zodat het `Security`-logboek gelezen mag worden.

```powershell safe
# Alle subscriptions en runtime-status bekijken op de WEC-server
wecutil es
wecutil gr "Sub-Security-Logons"
```

## Voorbeeld

Hieronder zie je de runtime-status van een werkende Source-initiated subscription `Sub-Security-Logons` op `SRV-WEC01.contoso.local` met twee actieve bronservers.

```text output
Subscription: Sub-Security-Logons
        RunTimeStatus: Active
        LastError: 0
        EventSources:
                SRV-DC01.contoso.local
                        RunTimeStatus: Active
                        LastError: 0
                        LastHeartbeatTime: 2026-12-02T10:14:22.184
                SRV-FS01.contoso.local
                        RunTimeStatus: Active
                        LastError: 0
                        LastHeartbeatTime: 2026-12-02T10:14:19.041
```

## Veelvoorkomende fouten

- **Geen Security-events ontvangen terwijl System-events wel binnenkomen**: `NETWORK SERVICE` is vergeten in de lokale groep `Event Log Readers` op de broncomputers, of de server is na die groepswijziging niet herstart (of de WinRM-service niet herstart).
- **Foutcode `2150859027` (Access Denied) in Eventlog-ForwardingPlugin**: het computeraccount van de bronserver is geen lid van de AD-groep die in de subscription onder `Allowed Computer Groups` staat, of de URL bevat een typefout in de FQDN.
- **Collector raakt overbelast door te ruime filters**: het doorsturen van volledige `Security`-logboeken zonder XML-filter op specifieke Event ID's (zoals `4624`, `4625`, `4720`, `4740`, `7045`) vult de schijf razendsnel.
- **WinRM-firewallregel geblokkeerd**: TCP `5985` staat wel open op de bron, maar inkomend geblokkeerd op de WEC-server in het Domain-firewallprofiel.

## Controle achteraf

Verifieer op een broncomputer het logboek `Microsoft-Windows-Eventlog-ForwardingPlugin/Operational` op Event ID `104` (succesvolle subscription) en controleer op `SRV-WEC01` of er daadwerkelijk events binnenkomen.

```powershell safe
Get-WinEvent -LogName ForwardedEvents -MaxEvents 10 | Select-Object TimeCreated, MachineName, Id, LevelDisplayName
```
---
id: windows-server-data-deduplication-jobs-scrubbing
title: Data Deduplication met jobs, garbage collection en scrubbing beheren
category: windows-server
subcategory: Opslagbeheer
description: Verminder opslagverbruik op Windows Server-volumes met Data Deduplication en beheer Optimization, Garbage Collection en Scrubbing jobs.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Data Deduplication, NTFS, ReFS, PowerShell]
tags: [data deduplication, dedup, optimization, garbage collection, scrubbing, opslagbesparing, fileserver, ntfs, refs, powershell]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [fileserver-agdlp-smbshare, dfs-namespaces-en-replicatie, windows-server-backup-wbadmin, windows-server-failover-cluster-quorum-witness-keuze]
status: practice
errorcodes: []
source: Microsoft Learn Data Deduplication Overview | https://learn.microsoft.com/en-us/windows-server/storage/data-deduplication/overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Data Deduplication op Windows Server wanneer je schijfruimte wilt besparen op volumes met veel dubbele datablokken, zoals fileservers (`Default`), VDI-omgevingen (`HyperV`) of back-updoelen (`Backup`). Data Deduplication splitst bestanden op in variabele blokken (chunks), bewaart elk uniek blok eenmalig in de Chunk Store en vervangt dubbele delen door verwijzingen (reparse points).

## De vier Deduplication-jobs

Data Deduplication werkt met achtergrondtaken die je via PowerShell kunt plannen en handmatig starten.

| Job-type | Functie | Standaard planning | Impact op I/O en CPU |
| :--- | :--- | :--- | :--- |
| `Optimization` | Splitst bestanden in chunks en dedupliceert data | Achtergrond (elk uur) + Priority 's nachts | Gemiddeld tot hoog |
| `GarbageCollection` | Verwijdert chunks waar geen enkel bestand meer naar verwijst | Wekelijks (zaterdag) | Gemiddeld |
| `Scrubbing` | Controleert integriteit van chunks en herstelt corrupte data waar mogelijk | Wekelijks (zaterdag) | Hoog (leest Chunk Store) |
| `Unoptimization` | Draait deduplicatie volledig terug voor een volume | Handmatig | Zeer hoog (vereist vrije ruimte) |

> [!VERIFIEER] Data Deduplication wordt ondersteund op NTFS- en ReFS-datavolumes (niet op het systeem- of opstartvolume `C:`). Controleer per Windows Server-versie de maximale volumegrootte en aanbevolen RAM-vereisten (richtlijn: circa 1 GB RAM per TB logische data).

## Inschakelen en uitsluitingen instellen

Installeer de rolservice `FS-Data-Deduplication`, schakel deduplicatie in op het datavolume (bijvoorbeeld `D:`) en sluit mappen of bestandsextensies uit die vaak veranderen of al gecomprimeerd zijn.

```powershell change admin
# 1. Rolservice installeren op SRV-FS01
Install-WindowsFeature -Name FS-Data-Deduplication

# 2. Deduplicatie inschakelen voor een algemene fileserver op volume D:
Enable-DedupVolume -Volume "D:" -UsageType Default

# 3. Alleen bestanden ouder dan 3 dagen optimaliseren en specifieke mappen/extensies uitsluiten
Set-DedupVolume -Volume "D:" `
  -MinimumFileAgeDays 3 `
  -ExcludeFolder @("D:\Databases", "D:\Temp") `
  -ExcludeFileType @("vhdx", "zip", "mp4")

# 4. Optioneel: directe Optimization en wekelijkse GarbageCollection met Full-optie uitvoeren
Start-DedupJob -Volume "D:" -Type Optimization -Memory 50
Start-DedupJob -Volume "D:" -Type GarbageCollection -Full
Start-DedupJob -Volume "D:" -Type Scrubbing
```

Gebruik `-Full` bij `GarbageCollection` wanneer je direct grote hoeveelheden vrijgekomen ruimte wilt terugwinnen nadat veel bestanden zijn verwijderd.

## Voorbeeld

Met `Get-DedupStatus` en `Get-DedupJob` zie je de gerealiseerde besparing en de voortgang van actieve jobs op `SRV-FS01.contoso.local`.

```text output
FreeSpace    SavedSpace   OptimizedFiles     InPolicyFiles      Volume
---------    ----------   --------------     -------------      ------
412.64 GB    685.20 GB    184920             185104             D:

Type               ScheduleType       StartTime              Progress   State                  Volume
----               ------------       ---------              --------   -----                  ------
Optimization       Manual             10:05                  100 %      Completed              D:
GarbageCollection  Scheduled          02:45                  100 %      Completed              D:
Scrubbing          Scheduled          03:45                  100 %      Completed              D:
```

## Veelvoorkomende fouten

- **Vrije schijfruimte komt niet terug na het verwijderen van grote bestanden**: verwijderde chunks worden pas echt vrijgegeven nadat `GarbageCollection` heeft gedraaid. Draai handmatig `Start-DedupJob -Volume "D:" -Type GarbageCollection -Full`.
- **Volume loopt vol tijdens piekuren**: als `MinimumFileAgeDays` op `0` staat of de Optimization-job niet kan bijbenen, groeit het volume tijdelijk sneller dan verwacht. Houd altijd minimaal 15 tot 20 procent buffer op het volume aan.
- **Deduplicatie toepassen op actieve databases of SYSVOL**: bestanden met constante willekeurige schrijfacties (SQL `.mdf`, Exchange, Hyper-V-VM's zonder `HyperV`-profiel) lijden onder prestatieverlies en risico op vergrendelingen.
- **Back-upsoftware ondersteunt geen reparse points**: als een back-uptool deduplicatie niet begrijpt, herstelt deze bestanden volledig geëxpandeerd waardoor de doelopslag volloopt. Test daarom altijd een restore.

## Controle achteraf

Controleer de status, geplande taken en het Scrubbing-rapport in Event Viewer (`Microsoft-Windows-Deduplication/Scrubbing`) om zeker te weten dat er geen corrupte chunks zijn gedetecteerd.

```powershell safe
Get-DedupVolume -Volume "D:" | Format-List Volume, Enabled, UsageType, MinimumFileAgeDays, ExcludeFolder
Get-DedupStatus -Volume "D:"
Get-DedupSchedule | Select-Object Name, Type, Enabled, Start, Days
```
---
id: windows-server-failover-cluster-quorum-witness-keuze
title: Failover Cluster quorum en juiste witness-type kiezen
category: windows-server
subcategory: High Availability
description: Begrijp hoe quorum, Dynamic Quorum en Dynamic Witness werken in een Windows Server Failover Cluster en kies het juiste witness-type.
kind: reference
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Failover Clustering, Cloud Witness, PowerShell]
tags: [failover cluster, quorum, witness, cloud witness, file share witness, disk witness, split brain, dynamic quorum, high availability, wsfc]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [windows-server-data-deduplication-jobs-scrubbing, dfs-namespaces-en-replicatie, azure-basisbegrippen-resourcegroepen-vm, windows-server-inplace-upgrade-vs-migratie]
status: general
errorcodes: []
source: Microsoft Learn Failover Cluster Quorum | https://learn.microsoft.com/en-us/windows-server/failover-clustering/manage-cluster-quorum | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie wanneer je een Windows Server Failover Cluster (WSFC) ontwerpt of aanpast en een betrouwbare quorumconfiguratie wilt kiezen. Het quorummechanisme voorkomt een **split-brain**-situatie waarbij twee afgescheiden clusterhelften tegelijk op dezelfde opslag of diensten gaan schrijven.

## Hoe quorum en Dynamic Witness werken

Een cluster blijft alleen online als een strikte meerderheid (meer dan 50 procent) van alle stemgerechtigde leden elkaar kan bereiken. Bij een **even aantal nodes** (zoals 2 of 4) is een extra stem nodig: de **witness**.

Sinds Windows Server 2012 R2 staan **Dynamic Quorum** en **Dynamic Witness** standaard aan:

- **Dynamic Quorum** verlaagt het totaal aantal benodigde stemmen zodra een node gecontroleerd of uitgevallen uit het cluster verdwijnt, zodat het cluster zelfs tot de laatste node kan overleven bij opeenvolgende uitvallen.
- **Dynamic Witness** geeft de witness automatisch een stem (`1`) bij een even aantal actieve nodes en zet die stem tijdelijk op `0` bij een oneven aantal actieve nodes. Daardoor kun je **altijd** een witness configureren, ook bij 3- of 5-node clusters.

## Vergelijking van witness-types

| Witness-type | Vereisten | Geschikt voor | Belangrijk aandachtspunt |
| :--- | :--- | :--- | :--- |
| **Cloud Witness** | Azure Storage Account (Blob) + HTTPS `443` uitgaand | 2+ nodes, multi-site / stretch clusters, moderne on-prem | Zeer lage kosten, geen extra server nodig; vereist betrouwbare internetverbinding |
| **File Share Witness** | SMB-share op onafhankelijke server of NAS (niet in het cluster) | On-prem zonder internettoegang of zonder gedeeld SAN | Geef het Cluster Name Object (`CNO$`) lees- en schrijfrechten op de share; nooit hosten op een DC als het anders kan |
| **Disk Witness** | Kleine gedeelde LUN (min. 512 MB, aanbevolen 1 GB, NTFS) op SAN | Klassieke single-site SAN-clusters | Vormt een single point of failure als het hele SAN uitvalt |
| **USB / Router Share** | SMB2-share op netwerkapparaat (bijv. edge/branch) | Kleine 2-node ROBO-clusters | Alleen gebruiken bij ontbreken van Cloud of aparte fileserver |

> [!VERIFIEER] Voor Cloud Witness is een Azure Storage Account van het type `StorageV2` (Standard, LRS) voldoende en kost doorgaans slechts enkele centen per maand. Controleer of proxy-instellingen of firewallregels HTTPS-verkeer naar `*.blob.core.windows.net` toestaan.

## Quorum en witness configureren via PowerShell

Hieronder staan de meest gebruikte opdrachten om de huidige quorumconfiguratie te bekijken en een Cloud Witness of File Share Witness in te stellen.

```powershell safe
# Huidige quorumconfiguratie, node-stemmen en Dynamic Witness-status bekijken
Get-ClusterQuorum -Cluster "CLU-APP01"
Get-ClusterNode -Cluster "CLU-APP01" | Select-Object Name, State, NodeWeight, DynamicWeight
(Get-Cluster -Name "CLU-APP01").WitnessDynamicWeight
```

```powershell change admin
# Optie A: Cloud Witness instellen (aanbevolen bij internettoegang)
Set-ClusterQuorum -Cluster "CLU-APP01" `
  -CloudWitness -AccountName "stcontosowitness01" `
  -AccessKey "VERVANG_DOOR_AZURE_STORAGE_KEY"

# Optie B: File Share Witness instellen op onafhankelijke server SRV-MGMT01
Set-ClusterQuorum -Cluster "CLU-APP01" `
  -FileShareWitness "\\SRV-MGMT01.contoso.local\FSW-CLU-APP01$"
```

## Voorbeeld

In onderstaand voorbeeld draait het 2-node cluster `CLU-APP01.contoso.local` met `SRV-NODE01` en `SRV-NODE02` en een actieve Cloud Witness (`WitnessDynamicWeight = 1`).

```text output
Cluster    QuorumResource  QuorumType
-------    --------------  ----------
CLU-APP01  Cloud Witness   NodeAndCloudMajority

Name        State  NodeWeight  DynamicWeight
----        -----  ----------  -------------
SRV-NODE01  Up              1              1
SRV-NODE02  Up              1              1

WitnessDynamicWeight : 1
```

## Veelvoorkomende fouten

- **File Share Witness plaatsen op een node binnen hetzelfde cluster**: zodra die node uitvalt verdwijnen twee stemmen tegelijk en gaat het hele cluster offline. De witness moet altijd volledig onafhankelijk zijn.
- **Geen rechten voor het CNO op de File Share Witness**: het computeraccount `CLU-APP01$` heeft zowel Share-rechten (`Change`) als NTFS-rechten (`Modify`) nodig op de doelmap; anders blijft de witness-resource in status `Failed`.
- **Vergeten van een witness bij een 2-node cluster**: zonder witness kan een 2-node cluster bij een netwerkbreuk geen meerderheid bereiken (1 van 2 = 50 procent), waardoor een geplande of ongeplande uitval van één node direct leidt tot volledige downtime.
- **Witness op een derde locatie vergeten bij een multi-site cluster**: staat de File Share Witness in datacenter A, dan overleeft datacenter B een uitval van datacenter A niet. Gebruik in dat geval Cloud Witness of een onafhankelijke derde locatie.

## Controle achteraf

Voer een clustervalidatietest uit op de quorum- en netwerkonderdelen en controleer het FailoverClustering-eventlog op foutmeldingen rondom de witness.

```powershell safe
Get-ClusterResource -Cluster "CLU-APP01" | Where-Object { $_.ResourceType -like "*Witness*" } | Select-Object Name, State, OwnerNode
Get-WinEvent -ComputerName "SRV-NODE01" -LogName "Microsoft-Windows-FailoverClustering/Operational" -MaxEvents 10 | Select-Object TimeCreated, Id, Message
```
---
id: windows-server-inplace-upgrade-vs-migratie
title: Windows Server in-place upgrade versus schone migratie kiezen
category: windows-server
subcategory: Levenscyclusbeheer
description: Vergelijk een in-place upgrade met een schone migratie van Windows Server en kies de juiste aanpak per serverrol met een veilig stappenplan.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Storage Migration Service, Active Directory, PowerShell]
tags: [in-place upgrade, migratie, windows server upgrade, storage migration service, end of life, rollback, domain controller, levenscyclusbeheer, servermigratie]
wp: [B1-K1-W1, B1-K3-W1, P2-K1-W1]
related: [windows-server-backup-wbadmin, ad-fsmo-rollen-netdom-ntdsutil, windows-server-failover-cluster-quorum-witness-keuze, wsus-installeren-configureren]
status: general
errorcodes: []
source: Microsoft Learn Windows Server Upgrade Overview | https://learn.microsoft.com/en-us/windows-server/get-started/upgrade-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze keuzehulp wanneer een Windows Server het einde van zijn ondersteuning (End of Life) nadert of wanneer je wilt overstappen naar Windows Server 2022 of 2025. Een bewuste keuze tussen een **in-place upgrade** en een **schone migratie** voorkomt dataverlies, lange uitvaltijd en moeilijk herstelbare OS-problemen.

## In-place upgrade versus schone migratie

Bij een **in-place upgrade** installeer je de nieuwe Windows Server-versie over het bestaande besturingssysteem heen met behoud van instellingen, rollen en applicaties. Bij een **schone migratie** bouw je een nieuwe server op en verplaats je data, shares, IP-adressen of rollen gecontroleerd naar de nieuwe machine.

| Criterium | In-place upgrade | Schone migratie |
| :--- | :--- | :--- |
| Complexiteit en doorlooptijd | Snel voor losse applicatieservers | Meer voorbereiding, maar voorspelbaar |
| Rollback bij problemen | Lastig (alleen via vooraf gemaakte back-up of VM-snapshot) | Eenvoudig (oude server blijft intact als terugvaloptie) |
| Opschoning van oude rommel | Neemt oude drivers, registerresten en schijfpartities mee | Volledig schone OS-installatie zonder historische ballast |
| Downtime voor gebruikers | Tijdens gehele setup (vaak 45 tot 120 minuten) | Minimaliseerbaar met cutover of Storage Migration Service |
| Aanbevolen voor | Eenvoudige applicatieservers of losse VM's met vendor-support | Domain Controllers, PKI/AD CS, fileservers, printservers, clusters |

> [!VERIFIEER] Microsoft ondersteunt in-place upgrades doorgaans tot maximaal twee versies vooruit (bijvoorbeeld Windows Server 2016 naar 2022, of 2019/2022 naar 2025) en uitsluitend binnen dezelfde taal, architectuur en editie-lijn (Standard naar Standard/Datacenter). Controleer altijd de actuele upgrade-matrix en applicatie-ondersteuning van de leverancier.

## Aanbevolen aanpak per serverrol

- **Active Directory Domain Controllers**: kies bijna altijd voor een **schone migratie** (nieuwe DC toevoegen, replicatie testen, FSMO-rollen verplaatsen, oude DC degraderen). Dit minimaliseert het risico op AD-databasecorruptie.
- **Fileservers**: gebruik bij voorkeur **Storage Migration Service (SMS)** via Windows Admin Center of een schone server met `robocopy` en DFS-Namespaces zodat NTFS-rechten en shares behouden blijven.
- **Failover Clusters**: gebruik **Cluster OS Rolling Upgrade** (node voor node evacueren, schoon installeren en opnieuw toevoegen) zodat diensten online blijven.
- **Applicatieservers**: controleer eerst bij de softwareleverancier of een in-place upgrade wordt ondersteund; zo niet, migreer de database en applicatie naar een nieuwe VM.

## Voorbereidende inventarisatie met PowerShell

Verzamel vooraf altijd de OS-versie, geïnstalleerde rollen, netwerkconfiguratie en licentiestatus van de bronserver (`SRV-APP01.contoso.local`) voordat je kiest voor upgrade of migratie.

```powershell safe
# Inventarisatie van bronserver SRV-APP01 voorafgaand aan upgrade of migratie
Get-ComputerInfo | Select-Object CsName, OsName, OsVersion, WindowsEditionId, OsLanguage
Get-WindowsFeature | Where-Object { $_.Installed } | Select-Object Name, DisplayName
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notlike "*Loopback*" } | Select-Object InterfaceAlias, IPAddress, PrefixLength
```

## Voorbeeld

Onderstaande inventarisatie-uitvoer van `SRV-APP01.contoso.local` laat zien dat het een Windows Server 2019 Standard-machine is met alleen een webserverrol, waardoor zowel een snelle in-place upgrade naar 2025 als een korte migratie mogelijk is.

```text output
CsName    : SRV-APP01
OsName    : Microsoft Windows Server 2019 Standard
OsVersion : 10.0.17763
OsLanguage: en-US

Name            DisplayName
----            -----------
Web-Server      Web Server (IIS)
NET-Framework-45-Core .NET Framework 4.7 Features

InterfaceAlias IPAddress   PrefixLength
-------------- ---------   ------------
Ethernet0      10.20.10.25           24
```

## Veelvoorkomende fouten

- **Geen gevalideerde back-up vooraf**: vertrouwen op een Hyper-V/VMware-snapshot alleen is riskant, zeker bij Domain Controllers (USN-rollback). Maak altijd een volledige applicatieconsistente back-up en test het herstelplan.
- **Taal- of evaluatieversie-mismatch**: proberen te upgraden met een ISO in een andere OS-taal of een Evaluation-ISO naar een gelicentieerde installatie zorgt ervoor dat de optie om bestanden en apps te behouden grijs blijft.
- **Verouderde antivirus- of back-upagents laten staan**: kerneldrivers van endpoint-beveiliging veroorzaken tijdens een in-place upgrade regelmatig een BSOD en automatische rollback. Verwijder of update deze vooraf.
- **Onvoldoende vrije ruimte op `C:`**: voor een in-place upgrade is doorgaans minimaal 32 GB vrije ruimte nodig voor installatiebestanden en `Windows.old`.

## Controle achteraf

Controleer na een upgrade of migratie de OS-build, activatiestatus, draaiende services en eventlogs (`System` en `Application`) en ruim na een succesvolle acceptatieperiode de map `Windows.old` op.

```powershell safe
Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion" | Select-Object ProductName, CurrentBuild, DisplayVersion
Get-Service | Where-Object { $_.StartType -eq "Automatic" -and $_.Status -ne "Running" } | Select-Object Name, DisplayName, Status
```
