---
id: windows-server-wsus-offline-export-import-omgeving
title: WSUS-updates exporteren en importeren voor een offline omgeving
category: windows-server
subcategory: Updatebeheer
description: Verplaats WSUS-metadata en updatebestanden veilig van een verbonden exportserver naar een afgeschermde offline WSUS-server.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, WSUS, PowerShell, CMD]
tags: [wsus, offline updates, air-gapped, wsusutil, export, import, updatebeheer, patch management, robocopy, windows server]
wp: [B1-K2-W2, P2-K2-W1]
related: [wsus-installeren-configureren, windows-server-backup-wbadmin, windows-server-event-log-size-retention-gpo, windows-server-defender-for-servers-onboarding-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In afgeschermde netwerken zonder internettoegang (air-gapped of OT-omgevingen) kan een WSUS-server niet rechtstreeks met Microsoft Update synchroniseren. Met de export- en importprocedure van WSUS verplaats je zowel de updatebestanden (`WsusContent`) als de databasemetadata via een fysieke of gecontroleerde tussendrager van een verbonden exportserver naar een interne importserver.

## Architectuur en voorwaarden

Beide WSUS-servers moeten exact dezelfde update-talen, producten, classificaties en instelling voor Express Installation Files gebruiken. Anders mislukt de import of weigeren clients de updates te installeren.

| Onderdeel | Locatie of tool | Functie bij offline synchronisatie |
| :--- | :--- | :--- |
| Updatebestanden | `D:\WSUS\WsusContent` | Bevat de binaire `.cab`-, `.msu`- en `.exe`-bestanden van goedgekeurde updates |
| Metadata-archief | `export.xml.gz` | Gecomprimeerde catalogus met updatetitels, relaties en goedkeuringsmetadata |
| Exportlogboek | `export.log` | Vastlegging van het verloop en eventuele fouten tijdens export of import |
| Beheerhulpprogramma | `wsusutil.exe` | CLI-tool in `C:\Program Files\Update Services\Tools` voor export en import |
| Doeldatabase | `SUSDB` (WID of SQL) | Ontvangt de geïmporteerde metadata op de offline WSUS-server |

## Stappenplan op de exportserver

Kopieer eerst alle gedownloade bestanden uit `WsusContent` naar een verwisselbare drager (bijvoorbeeld `E:\WSUS-Transfer`) en exporteer daarna de metadata met `wsusutil.exe`.

```cmd change admin
robocopy D:\WSUS\WsusContent E:\WSUS-Transfer\WsusContent /E /XO /R:2 /W:5 /LOG:E:\WSUS-Transfer\robocopy-export.log
cd /d "C:\Program Files\Update Services\Tools"
wsusutil.exe export E:\WSUS-Transfer\export.xml.gz E:\WSUS-Transfer\export.log
```

Scan de drager volgens het bedrijfsbeleid op malware voordat je deze aansluit op het afgeschermde netwerk.

## Stappenplan op de offline importserver

Kopieer op de offline WSUS-server eerst de bestanden terug naar de lokale `WsusContent`-map. Importeer pas daarna de metadata, zodat WSUS de bijbehorende bestanden direct kan verifiëren.

```cmd change admin
robocopy E:\WSUS-Transfer\WsusContent D:\WSUS\WsusContent /E /XO /R:2 /W:5 /LOG:C:\Temp\robocopy-import.log
cd /d "C:\Program Files\Update Services\Tools"
wsusutil.exe import E:\WSUS-Transfer\export.xml.gz C:\Temp\import.log
```

Na het importeren staan de updates in WSUS, maar zijn ze nog niet automatisch goedgekeurd voor computergroepen op de offline server. Controleer de status en keur updates gericht goed via de WSUS-console of PowerShell.

```powershell safe admin
$wsus = Get-WsusServer -Name localhost -PortNumber 8530
$wsus.GetStatus() | Select-Object ComputerTargetCount, UpdateCount, NeededByComputersCount
Get-WsusUpdate -Approval Unapproved -Status Needed | Select-Object -First 10
```

## Voorbeeld

```text output
C:\Program Files\Update Services\Tools>wsusutil.exe export E:\WSUS-Transfer\export.xml.gz E:\WSUS-Transfer\export.log
Exporting metadata to E:\WSUS-Transfer\export.xml.gz...
Export completed successfully.

C:\Program Files\Update Services\Tools>wsusutil.exe import E:\WSUS-Transfer\export.xml.gz C:\Temp\import.log
Importing metadata from E:\WSUS-Transfer\export.xml.gz...
Import completed successfully.

ComputerTargetCount UpdateCount NeededByComputersCount
------------------- ----------- ----------------------
                 42        1840                     19
```

## Veelvoorkomende fouten

- **Verschillende taalinstellingen**: Als op de exportserver meer of andere talen zijn geselecteerd dan op de importserver, breekt `wsusutil.exe import` af met een configuratiefout.
- **Metadata importeren zonder bestanden**: Wanneer `WsusContent` niet eerst is gekopieerd, blijven updates hangen op status `Downloading` terwijl de offline server geen internettoegang heeft.
- **NTFS-rechten verbroken na kopiëren**: De map `WsusContent` vereist lees- en schrijfrechten voor `NETWORK SERVICE` en `NT AUTHORITY\SYSTEM`; controleer dit met `icacls` als downloads door clients mislukken.
- **Onvoldoende schijfruimte**: `WsusContent` kan tientallen tot honderden gigabytes groot worden; voer periodiek de WSUS Server Cleanup Wizard uit op beide servers.

## Controle achteraf

Voer op de offline server een integriteitscontrole uit als bestanden ontbreken en controleer het Windows Server Update Services-logboek op fouten.

```powershell safe admin
Get-WinEvent -LogName Application -MaxEvents 15 |
    Where-Object { $_.ProviderName -like "*Windows Server Update Services*" } |
    Format-Table TimeCreated, Id, LevelDisplayName, Message -AutoSize
```

Controleer op een pilot-client met `UsoClient StartScan` of Windows Update-instellingen of goedgekeurde updates daadwerkelijk binnenkomen zonder foutcodes.

> [!VERIFIEER] Microsoft heeft WSUS officieel aangemerkt als verouderd (deprecated), maar de rol blijft beschikbaar in Windows Server 2022 en Windows Server 2025. Controleer het actuele ondersteuningsbeleid van Microsoft voordat je nieuwe WSUS-omgevingen inricht.
---
id: windows-server-adcs-backup-restore-ca-database
title: AD CS Certification Authority back-uppen en herstellen
category: windows-server
subcategory: Certificaten en PKI
description: Maak een volledige back-up van de AD CS-database, privésleutel en registerinstellingen en herstel een Certification Authority gecontroleerd na uitval.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, AD CS, PKI, PowerShell, Certutil]
tags: [adcs, pki, certification authority, backup, restore, certutil, Backup-CARoleService, Restore-CARoleService, private key, ca database]
wp: [B1-K2-W2, P2-K2-W1]
related: [adcs-enterprise-ca-concept-installatie, windows-server-backup-wbadmin, windows-server-event-log-size-retention-gpo, windows-server-defender-for-servers-onboarding-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Certification Authority (CA) vormt het vertrouwensanker van een interne PKI. Als de CA-server uitvalt zonder volledige back-up, kun je geen nieuwe certificaten onder dezelfde keten uitgeven en geen geldige Certificate Revocation Lists (CRL's) meer publiceren. Deze procedure beschrijft het veilig back-uppen en herstellen van een Enterprise of Standalone CA.

## Onderdelen van een volledige CA-back-up

Alleen de CA-database veiligstellen is onvoldoende. Voor een volledig herstel heb je alle vier onderstaande componenten nodig.

| Onderdeel | Inhoud | Back-upmethode |
| :--- | :--- | :--- |
| CA-database en logs | Uitgegeven, ingetrokken en mislukte certificaataanvragen (`CertDB`) | `Backup-CARoleService` of `certutil -backupDB` |
| CA-certificaat en privésleutel | `.p12`-bestand met wachtwoordbeveiliging (bij software-KSP) | `Backup-CARoleService` of `certutil -backupKey` |
| CA-registerconfiguratie | CDP/AIA-paden, auditinstellingen en CSP/KSP-verwijzingen | `reg export` van `CertSvc\Configuration` |
| Aanvullende bestanden | `CAPolicy.inf` en overzicht van gepubliceerde templates | Bestandskopie en `Get-CATemplate` |

## Stappenplan back-up maken

Maak een lege doelmap aan, maak de CA-back-up met een sterk wachtwoord voor de privésleutel en exporteer direct het register en de lijst met gepubliceerde sjablonen.

```powershell change admin
$BackupDir = "D:\CA-Backup\2026-12-06"
New-Item -Path $BackupDir -ItemType Directory -Force | Out-Null
$KeyPassword = Read-Host -Prompt "Voer sterk wachtwoord in voor de CA-privésleutel" -AsSecureString

Backup-CARoleService -Path $BackupDir -Password $KeyPassword
reg.exe export "HKLM\SYSTEM\CurrentControlSet\Services\CertSvc\Configuration" "$BackupDir\CA-Registry.reg" /y
Get-CATemplate | Out-File "$BackupDir\Published-Templates.txt"
```

Verplaats de back-upmap naar een versleutelde, externe back-uplocatie en bewaar het sleutelwachtwoord gescheiden in een wachtwoordkluis.

## Stappenplan CA herstellen na uitval

Zorg dat de nieuwe server exact dezelfde computernaam, hetzelfde domeinlidmaatschap en de AD CS-rol geïnstalleerd heeft. Stop de CA-service, herstel de sleutel en database, importeer het register en start de service opnieuw.

```powershell danger admin
$RestoreDir = "D:\CA-Backup\2026-12-06"
$KeyPassword = Read-Host -Prompt "Voer het back-upwachtwoord in" -AsSecureString

Stop-Service -Name CertSvc -Force
Restore-CARoleService -Path $RestoreDir -Password $KeyPassword -Force
reg.exe import "$RestoreDir\CA-Registry.reg"
Start-Service -Name CertSvc
```

Controleer na het starten of de gepubliceerde templates nog overeenkomen met `Published-Templates.txt` en publiceer direct een verse CRL.

```cmd change admin
certutil -crl
```

## Voorbeeld

```text output
PS C:\> Backup-CARoleService -Path D:\CA-Backup\2026-12-06 -Password $KeyPassword
PS C:\> Get-ChildItem D:\CA-Backup\2026-12-06

Name
----
DataBase
CA-Registry.reg
CORP-ROOT-CA.p12
Published-Templates.txt

C:\> certutil -ping
Connecting to CA01.corp.local\CORP-SUB-CA ...
Server "CORP-SUB-CA" ICertRequest2 interface is alive (15ms)
CertUtil: -ping command completed successfully.
```

## Veelvoorkomende fouten

- **CA-register vergeten**: Zonder `CertSvc\Configuration` verliest de CA aangepaste CDP- en AIA-URL's en geldigheidsperioden, waardoor nieuwe certificaten onjuiste intrekkingspaden krijgen.
- **Andere servernaam bij herstel**: Een Enterprise CA koppelt zijn configuratie aan de hostnaam in Active Directory; herstellen onder een andere naam veroorzaakt fouten bij certificaataanvragen en RPC-communicatie.
- **Verkeerd wachtwoord voor `.p12`**: Zonder het oorspronkelijke wachtwoord kan de privésleutel niet worden teruggezet; test back-ups daarom periodiek in een geïsoleerde labomgeving.
- **HSM-sleutels niet ondersteund door `.p12`-export**: Als de privésleutel in een Hardware Security Module staat, kan `Backup-CARoleService` de sleutel niet exporteren en is een aparte HSM-back-upprocedure vereist.

## Controle achteraf

Verifieer dat de service draait, de CA reageert op RPC-verzoeken en dat de database intact is.

```powershell safe admin
Get-Service -Name CertSvc
certutil -ping
certutil -view -restrict "Disposition=20" -out "RequestID,CommonName,NotAfter" | Select-Object -First 20
```

Controleer daarnaast in Event Viewer onder `Application` of `CertificationAuthority`-events zonder fouten zijn gelogd na de herstart.

> [!VERIFIEER] De exacte herstelvolgorde hangt af van het gebruikte sleuteltype (software-KSP versus HSM) en of de CA een Root CA of Enterprise Subordinate CA is. Controleer bij HSM-gebruik altijd de documentatie van de HSM-leverancier en Microsoft Learn voor Windows Server 2022/2025.
---
id: windows-server-hyperv-virtual-fibre-channel-concept
title: Hyper-V Virtual Fibre Channel: concept en architectuur
category: windows-server
subcategory: Beveiliging
description: Begrijp hoe Hyper-V Virtual Fibre Channel gast-VM's rechtstreeks en geïsoleerd toegang geeft tot SAN-opslag via virtuele HBA's en WWN-identiteiten.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Hyper-V, PowerShell, Storage]
tags: [hyper-v, virtual fibre channel, vfc, san, hba, wwn, npiv, mpio, storage isolation, guest clustering]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-server-backup-wbadmin, windows-server-event-log-size-retention-gpo, windows-server-adcs-backup-restore-ca-database, windows-server-defender-for-servers-onboarding-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Hyper-V Virtual Fibre Channel (vFC) krijgen virtuele machines rechtstreekse, hardware-geïsoleerde toegang tot opslag op een Fibre Channel SAN zonder dat de LUN eerst als hostschijf of pass-through disk aan de Hyper-V-host hoeft te worden gekoppeld. Dit wordt vooral ingezet voor Failover Clustering binnen gast-VM's (guest clustering) en zware database-workloads die directe SAN-toegang en strikte opslagisolatie vereisen.

## Architectuur en kernbegrippen

Virtual Fibre Channel gebruikt de industriestandaard **NPIV** (N_Port ID Virtualization). Hiermee kan één fysieke Fibre Channel Host Bus Adapter (HBA) in de Hyper-V-host meerdere virtuele WWN-identiteiten aanmelden op de SAN-switch. Elke VM krijgt zo eigen, unieke Worldwide Names en ziet alleen de LUN's die via SAN zoning en LUN masking specifiek aan die VM zijn toegewezen.

| Begrip | Rol binnen Virtual Fibre Channel |
| :--- | :--- |
| Fysieke FC-HBA | Netwerkkaart in de Hyper-V-host die NPIV en Windows Server-drivers ondersteunt |
| Virtual SAN | Logische koppeling in Hyper-V tussen een of meer fysieke HBA-poorten en VM's |
| Virtuele HBA | Virtuele Fibre Channel-adapter in de VM (maximaal 4 per VM) |
| WWNN en WWPN | Unieke 64-bits hardware-identiteiten (Node Name en Port Name) per virtuele adapter |
| WWN Set A en Set B | Twee sets WWN's per virtuele HBA zodat Live Migration de SAN-verbinding kan overnemen |
| SAN Zoning en LUN Masking | Toegangscontrole op switch- en storage-niveau die bepaalt welke VM welke LUN mag zien |
| MPIO | Multipath I/O in de gast-VM voor redundantie en load balancing over meerdere paden |

## Live Migration met Set A en Set B

Tijdens een Live Migration blijft de VM op de bronhost verbonden via **WWN Set A**, terwijl de doelhost de verbinding op het SAN alvast voorbereidt via **WWN Set B**. Zodra de geheugenoverdracht is afgerond, schakelt de VM over op Set B en meldt de bronhost Set A af. Daarom moeten **beide** WWN-sets op zowel de SAN-switch (zoning) als het opslagsysteem (LUN masking) worden toegestaan.

## Inspecteren en configureren met PowerShell

Controleer eerst op de Hyper-V-host welke fysieke Fibre Channel-poorten en Virtual SANs aanwezig zijn.

```powershell safe admin
Get-VMSan | Format-List Name, HostBusAdapters
Get-VM -Name "SQL-VM01" | Get-VMFibreChannelHba | Format-List SanName, WorldWideNodeNameSetA, WorldWidePortNameSetA, WorldWideNodeNameSetB, WorldWidePortNameSetB
```

Het aanmaken van een Virtual SAN en het toevoegen van twee redundante virtuele HBA's aan een VM (die eerst is uitgeschakeld) verloopt als volgt.

```powershell change admin
New-VMSan -Name "SAN-Fabric-A" -WorldWideNodeName "2000001b32012345" -WorldWidePortName "2100001b32012345"
Add-VMFibreChannelHba -VMName "SQL-VM01" -SanName "SAN-Fabric-A"
```

## Voorbeeld

```text output
Name            : SAN-Fabric-A
HostBusAdapters : {Microsoft.HyperV.PowerShell.VMHostBusAdapter}

SanName               : SAN-Fabric-A
WorldWideNodeNameSetA : C003FF0000FFFF00
WorldWidePortNameSetA : C003FF1234560001
WorldWideNodeNameSetB : C003FF0000FFFF00
WorldWidePortNameSetB : C003FF1234560002
```

## Veelvoorkomende fouten

- **NPIV niet geactiveerd**: Als NPIV uitstaat op de fysieke HBA-firmware of op de Fibre Channel-switchpoort, kunnen virtuele HBA's niet inloggen op de fabric.
- **Alleen Set A gezoneerd**: De VM werkt normaal op één host, maar verliest schijftoegang of faalt zodra Live Migration naar een andere cluster-node start.
- **MPIO vergeten in de gast-VM**: Bij twee virtuele HBA's over twee fabrics ziet Windows binnen de VM elke LUN dubbel zolang de MPIO-functie in het gast-OS niet is geconfigureerd.
- **Proberen te booten vanaf vFC**: Een Hyper-V-VM kan niet opstarten vanaf een Virtual Fibre Channel LUN; het besturingssysteem staat altijd op een VHDX-bestand.

## Controle achteraf

Controleer op de Hyper-V-host of de virtuele HBA's aan de juiste Virtual SANs hangen en verifieer binnen de gast-VM of de LUN's en MPIO-paden actief zijn.

```powershell safe admin
Get-VMFibreChannelHba -VMName "SQL-VM01" | Select-Object SanName, WorldWidePortNameSetA, WorldWidePortNameSetB
```

Controleer in de gast-VM met `Get-Disk` en `mpclaim -s -d` of elke SAN-LUN exact één keer met meerdere actieve paden wordt weergegeven.

> [!VERIFIEER] Ondersteuning voor Virtual Fibre Channel vereist FC-HBA's, drivers en SAN-switches die NPIV en Windows Server 2022/2025 officieel ondersteunen. Controleer hardwarecompatibiliteit altijd in de Windows Server Catalog en bij de storage-leverancier.
---
id: windows-server-event-log-size-retention-gpo
title: Windows Event Log grootte en retentie configureren via GPO
category: windows-server
subcategory: Monitoring
description: Stel maximale loggroottes, retentiebeleid en automatische archivering van Windows-gebeurtenislogboeken centraal in via Group Policy.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Group Policy, PowerShell, Wevtutil]
tags: [event log, gpo, group policy, retentie, log size, security log, auditing, wevtutil, monitoring, compliance]
wp: [B1-K2-W2, P2-K2-W1]
related: [event-viewer-get-winevent-wevtutil, windows-server-defender-for-servers-onboarding-concept, windows-server-backup-wbadmin, windows-server-wsus-offline-export-import-omgeving]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De standaard maximumgrootte van Windows-gebeurtenislogboeken (vaak 20 MB) is op productieservers en Domain Controllers veel te klein. Bij een beveiligingsincident of storing zijn relevante events dan al overschreven. Met Group Policy (GPO) leg je centraal consistente loggroottes en retentieregels vast voor alle servers in een Organizational Unit (OU).

## GPO-pad en aanbevolen instellingen

De instellingen bevinden zich in Group Policy Management Editor onder `Computer Configuration\Policies\Administrative Templates\Windows Components\Event Log Service\` met submappen voor `Application`, `Security`, `Setup` en `System`.

| GPO-instelling | Aanbevolen waarde (servers) | Effect |
| :--- | :--- | :--- |
| `Specify the maximum log file size (KB)` | `Security`: 1048576 KB (1 GB) of hoger; `System`/`Application`: 262144 KB (256 MB) | Voorkomt vroegtijdig overschrijven van audit- en systeemevents |
| `Control Event Log behavior when the log file reaches its maximum size` | `Disabled` (overschrijven op basis van FIFO) of `Enabled` i.c.m. automatische back-up | Bepaalt of oude events worden overschreven of behouden |
| `Back up log automatically when full` | Alleen `Enabled` als `Control Event Log behavior...` op `Enabled` staat | Archiveert een vol logboek naar `Archive-*.evtx` en opent een leeg logboek |
| `Specify the location of the log file` | Alleen aanpassen bij aparte logpartitie (bijv. `D:\Logs\Security.evtx`) | Voorkomt dat de systeempartitie (`C:`) volloopt |

Gebruik op drukke servers bij voorkeur een ruime maximale loggrootte met FIFO-overschrijving in combinatie met centrale logverzameling (Windows Event Forwarding of een SIEM). Als je automatisch archiveren inschakelt, moet je een geplande taak of script inrichten dat oude `Archive-*.evtx`-bestanden opruimt of verplaatst.

## Stappenplan GPO aanmaken en toepassen

Maak een nieuwe GPO aan en koppel deze aan de juiste server-OU (bijvoorbeeld `OU=Servers,DC=corp,DC=local`).

```powershell change admin
Import-Module GroupPolicy
New-GPO -Name "SEC-Server-EventLog-Retention" -Comment "Standaard loggrootte en retentie voor servers"
New-GPLink -Name "SEC-Server-EventLog-Retention" -Target "OU=Servers,DC=corp,DC=local" -LinkEnabled Yes
```

Open daarna `gpmc.msc`, bewerk `SEC-Server-EventLog-Retention` en stel onder `Event Log Service` per logboek (`Security`, `System`, `Application`) de gewenste maximale grootte in kilobytes (veelvouden van 64 KB) en het retentiegedrag in. Forceer op een testserver de GPO-verversing en controleer het resultaat.

```cmd change admin
gpupdate /force
```

```cmd safe admin
wevtutil gl Security
```

## Voorbeeld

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
  maxSize: 1073741824
```

## Veelvoorkomende fouten

- **MB invullen in plaats van KB**: De GPO verwacht kilobytes (`1048576` voor 1 GB). Wie `1024` invult, krijgt een logboek van slechts 1 MB.
- **Retentie aan zonder auto-backup**: Als `Control Event Log behavior...` op `Enabled` staat zonder `Back up log automatically when full`, stopt het logboek met vastleggen zodra het vol is (en bij `CrashOnAuditFail` kan de server zelfs stoppen).
- **Volle schijf door archiefbestanden**: Automatische archivering blijft nieuwe `Archive-*.evtx`-bestanden aanmaken tot de schijf vol is als er geen opschoonbeleid bestaat.
- **GPO overschreven of niet toegepast**: Controleer met `gpresult /h` of een andere GPO met hogere prioriteit de Event Log-instellingen overschrijft.

## Controle achteraf

Verifieer via PowerShell op meerdere servers in de doel-OU of de nieuwe `MaximumSizeInBytes` en `LogMode` actief zijn.

```powershell safe admin
Get-WinEvent -ListLog Security, System, Application |
    Select-Object LogName, LogMode, @{Name="MaxSizeMB";Expression={[math]::Round($_.MaximumSizeInBytes / 1MB, 0)}}, FileSize |
    Format-Table -AutoSize
```

Controleer ook met `gpresult /r /scope:computer` of de GPO daadwerkelijk is toegepast zonder WMI-filter- of rechtenproblemen.

> [!VERIFIEER] Exacte bewaartermijnen en minimale loggroottes hangen af van je organisatiebeleid, SIEM-retentie en wet- en regelgeving (zoals AVG, ISO 27001 of NIS2). Stem de waarden voor Domain Controllers en applicatieservers af met de security officer.
---
id: windows-server-defender-for-servers-onboarding-concept
title: Microsoft Defender for Servers onboarding: concept en architectuur
category: windows-server
subcategory: Beveiliging
description: Begrijp hoe Windows Server wordt gekoppeld aan Microsoft Defender for Cloud en Defender for Endpoint via Azure Arc, extensies en EDR-sensoren.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Microsoft Defender, Azure Arc, PowerShell]
tags: [defender for servers, defender for endpoint, edr, azure arc, defender for cloud, onboarding, mde, security, plan 1, plan 2]
wp: [B1-K2-W1, P2-K2-W1]
related: [windows-server-event-log-size-retention-gpo, windows-server-wsus-offline-export-import-omgeving, windows-server-adcs-backup-restore-ca-database, event-viewer-get-winevent-wevtutil]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard Windows Server beschikt over Microsoft Defender Antivirus voor lokale malwarebescherming, maar daarmee is een server nog niet zichtbaar in een centraal Security Operations Center (SOC). Met **Microsoft Defender for Servers** (onderdeel van Microsoft Defender for Cloud) koppel je Azure-VM's en on-premises Windows Servers aan **Microsoft Defender for Endpoint (MDE)** voor Endpoint Detection and Response (EDR), kwetsbaarheidsbeheer en centrale waarschuwingen.

## Architectuur en componenten

Op Windows Server 2022 en 2025 is de moderne, geïntegreerde MDE-sensor (`Sense`) standaard in het besturingssysteem aanwezig, maar inactief totdat de server wordt ge-onboard. Voor on-premises servers vormt **Azure Arc** de standaardbrug naar Microsoft Defender for Cloud.

| Component | Functie op de server of in de cloud |
| :--- | :--- |
| Microsoft Defender Antivirus (`WinDefend`) | Lokale antivirus- en gedragsbescherming (actieve of passieve modus) |
| MDE EDR-sensor (`Sense`) | Verzamelt telemetrie van processen, netwerk en register en stuurt deze naar het Defender-portaal |
| Azure Arc-agent (`himds` / `azcmagent`) | Registreert een on-premises server als hybride resource in Azure en beheert extensies |
| `MDE.Windows`-extensie | Automatische Azure-extensie die de MDE-onboarding uitvoert wanneer auto-provisioning aanstaat |
| Defender for Servers Plan 1 vs. Plan 2 | Plan 1 biedt MDE-integratie en basisbeveiliging; Plan 2 voegt o.a. Just-in-Time VM-toegang, File Integrity Monitoring en uitgebreid kwetsbaarheidsbeheer toe |

## Onboarding-routes in de praktijk

Je kiest de onboarding-methode op basis van de beheerarchitectuur van je organisatie:

- **Azure Arc met Defender for Cloud (aanbevolen voor hybride beheer)**: Installeer de Azure Arc Connected Machine Agent op de Windows Server. Zodra Defender for Servers en de MDE-extensie op abonnementsniveau zijn ingeschakeld, rolt Azure automatisch de `MDE.Windows`-extensie uit.
- **Directe MDE-onboarding via GPO of script**: Download het onboarding-pakket uit de Microsoft Defender Portal en pas het toe via Group Policy, Microsoft Configuration Manager of een lokaal script wanneer Azure Arc niet wordt gebruikt.

## Status controleren op een Windows Server

Controleer op de server of de benodigde services draaien en of de Defender-engine en Azure Arc-koppeling gezond zijn.

```powershell safe admin
Get-Service -Name WinDefend, Sense, himds -ErrorAction SilentlyContinue | Format-Table Name, Status, StartType -AutoSize
Get-MpComputerStatus | Select-Object AMRunningMode, AntivirusEnabled, RealTimeProtectionEnabled, AntivirusSignatureLastUpdated
```

Wanneer Azure Arc wordt gebruikt, controleer je de verbindingsstatus met `azcmagent`.

```cmd safe
azcmagent show
```

## Voorbeeld

```text output
Name      Status  StartType
----      ------  ---------
himds     Running Automatic
Sense     Running Automatic
WinDefend Running Automatic

AMRunningMode                 : Normal
AntivirusEnabled              : True
RealTimeProtectionEnabled     : True
AntivirusSignatureLastUpdated : 6-12-2026 07:15:22

Agent Status     : Connected
Resource Name    : APP-SRV01
Subscription ID  : 00000000-0000-0000-0000-000000000000
```

## Veelvoorkomende fouten

- **Uitgaand verkeer geblokkeerd of geïnspecteerd**: De `Sense`- en `himds`-agents vereisen uitgaand HTTPS-verkeer (TCP 443) naar Microsoft-endpoints zonder TLS-inspectie of certificaatvervanging door een proxy.
- **Antivirus en EDR door elkaar halen**: Dat `WinDefend` draait betekent niet dat de server ge-onboard is; pas als de `Sense`-service op `Running` staat en het apparaat actief in de Defender Portal verschijnt, is EDR actief.
- **Conflict met antivirus van derden**: Als een ander AV-product actief blijft, moet Microsoft Defender Antivirus in Passive Mode draaien zodat EDR-telemetrie wel werkt zonder scanconflicten.
- **Dubbele of conflicterende onboarding**: Combineer geen losse GPO-onboarding met handmatige scripts uit een andere tenant; een server kan maar aan één MDE-tenant tegelijk zijn gekoppeld.

## Controle achteraf

Controleer in het Windows-register of de onboardingstatus op `1` staat en verifieer daarna in het Microsoft Defender Portal of de server de status `Active` en `Onboarded` toont.

```powershell safe admin
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows Advanced Threat Protection\Status" |
    Select-Object OnboardingState, OrgId
```

Controleer na onboarding de eerste beveiligingsaanbevelingen in Defender for Cloud en test indien gewenst de detectieketen uitsluitend met het officiële Microsoft EDR-detectietestscript op een testserver.

> [!VERIFIEER] Licentie-inhoud, tarieven, beschikbare functies tussen Defender for Servers Plan 1 en Plan 2 en de actuele lijst met vereiste uitgaande URL's kunnen veranderen. Controleer altijd de actuele Microsoft Defender for Cloud- en MDE-documentatie op Microsoft Learn.
