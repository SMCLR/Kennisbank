---
id: windows-server-fsrm-quota-file-screening
title: FSRM opslagquota en bestandsscreening inrichten op Windows Server
category: windows-server
subcategory: opslag
description: Configureer schijfquota, auto-apply sjablonen en file screening met File Server Resource Manager via PowerShell en GUI.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [FSRM, PowerShell, NTFS, SMB]
tags: [fsrm, quota, file-screening, bestandsscreening, opslagbeheer, hard-quota, soft-quota, ransomware-preventie, fileserver, powershell, windows-server]
wp: [P2-K1-W2, P2-K2-W1, B1-K2-W1]
related: [fileserver-agdlp-smbshare, dfs-namespaces-en-replicatie, windows-server-shadow-copies-vss-herstel, windows-server-backup-wbadmin]
status: official
errorcodes: []
source: File Server Resource Manager Overview | https://learn.microsoft.com/en-us/windows-server/storage/fsrm/fsrm-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je gebruikt File Server Resource Manager (FSRM) op een Windows-fileserver om te voorkomen dat individuele gebruikers of afdelingen een volledig volume volschrijven en om ongewenste bestandstypen (zoals `.exe`, `.mp4` of bekende ransomware-extensies) actief te blokkeren of te monitoren op gedeelde mappen.

## Kernconcepten en configuratie

FSRM werkt op mapniveau op NTFS- of ReFS-volumes (afhankelijk van Windows Server-editie) en maakt onderscheid tussen handmatige en automatisch toegepaste regels op submappen.

| Onderdeel | Type | Werking in de praktijk |
| :--- | :--- | :--- |
| Hard Quota | Opslaglimiet | Blokkeert schrijfacties zodra de limiet (bijv. 5 GB) is bereikt; gebruiker krijgt melding onvoldoende schijfruimte. |
| Soft Quota | Opslaglimiet | Staat overschrijding toe, maar triggert waarschuwingen via Event Log, e-mail of script op ingestelde drempelwaarden. |
| Auto Apply Quota | Sjabloontoepassing | Past een quotasjabloon automatisch toe op elke bestaande en nieuw aangemaakte submap (ideaal voor home-directories). |
| Active Screening | Bestandsfilter | Weigert direct het opslaan van verboden bestandsextensies uit gekoppelde bestandsgroepen (File Groups). |
| Passive Screening | Bestandsfilter | Laat het opslaan van bestanden toe, maar registreert een waarschuwing voor auditing en monitoring. |

> [!VERIFIEER] Controleer bij gebruik van ReFS-volumes of jouw specifieke Windows Server-versie (2022 vs. 2025) alle FSRM-functies ondersteunt; historisch vereiste FSRM voor bepaalde quota- en screeningfuncties een NTFS-geformatteerd volume.

Installeer eerst de serverrol `FS-Resource-Manager` inclusief beheeronderdelen:

```powershell change admin
Install-WindowsFeature -Name FS-Resource-Manager -IncludeManagementTools
```

Stel optioneel SMTP-instellingen in voor e-mailnotificaties en maak daarna een eigen quotasjabloon en auto-apply quota aan voor gebruikersmappen op `D:\Shares\Users`:

```powershell change admin
Set-FsrmSetting -SmtpServer "mail.contoso.local" -FromEmailAddress "fsrm@contoso.local"

$drempel85 = New-FsrmQuotaThreshold -Percentage 85 -Action (New-FsrmAction -Type Event -EventType Warning -Body "Gebruiker op [Quota Path] gebruikt [Quota Used Percent]% van limiet.")
$drempel100 = New-FsrmQuotaThreshold -Percentage 100 -Action (New-FsrmAction -Type Event -EventType Error -Body "Limiet bereikt op [Quota Path].")

New-FsrmQuotaTemplate -Name "HomeDir-5GB-Hard" -Size 5GB -Threshold $drempel85,$drempel100
New-FsrmAutoQuota -Path "D:\Shares\Users" -Template "HomeDir-5GB-Hard"
```

Richt vervolgens bestandsscreening in om uitvoerbare bestanden en scripts te blokkeren op afdelingsshares:

```powershell change admin
New-FsrmFileGroup -Name "Blokkeer-Executables-Ransomware" -IncludePattern @("*.exe", "*.bat", "*.cmd", "*.scr", "*.vbs", "*.lockbit")
$screenEvent = New-FsrmAction -Type Event -EventType Warning -Body "Gebruiker [Source Io Owner] probeerde [Source File Path] op te slaan."

New-FsrmFileScreenTemplate -Name "Strikte-Share-Screening" -IncludeGroup @("Blokkeer-Executables-Ransomware") -Active:$true -Notification $screenEvent
New-FsrmFileScreen -Path "D:\Shares\Afdelingen" -Template "Strikte-Share-Screening"
```

## Voorbeeld

Op fileserver `SRV-FS01.contoso.local` (`10.20.10.15`) controleer je de actieve auto-apply quota voor gebruikersmappen en de actieve file screen op de afdelingsshare:

```powershell safe
Get-FsrmQuota -Path "D:\Shares\Users\*" | Select-Object Path, Size, Usage, PeakUsage, SoftLimit | Format-Table -AutoSize
Get-FsrmFileScreen -Path "D:\Shares\Afdelingen" | Select-Object Path, Active, IncludeGroup
```

Bijbehorende uitvoer op `SRV-FS01`:

```text output
Path                     Size       Usage     PeakUsage SoftLimit
----                     ----       -----     --------- ---------
D:\Shares\Users\jansen   5368709120 4613734400 4718592000     False
D:\Shares\Users\devries  5368709120  859832320  943718400     False

Path                 Active IncludeGroup
----                 ------ ------------
D:\Shares\Afdelingen   True {Blokkeer-Executables-Ransomware}
```

## Veelvoorkomende fouten

- **Gewone quota in plaats van Auto Apply Quota gebruiken op hoofdmap:** als je `New-FsrmQuota` op `D:\Shares\Users` zet, delen alle gebruikers samen één pot van 5 GB in plaats van 5 GB per individuele submap.
- **Koppeling met sjabloon verbreken door lokale aanpassingen:** wijzigingen rechtstreeks op een losse map verbreken soms de sjabloonovererving; pas bij standaardbeleid altijd het template aan met `Set-FsrmQuotaTemplate -UpdateDerived`.
- **Te brede patronen in Active Screening:** het blokkeren van `*.tmp` of `~*` zorgt ervoor dat Microsoft Word en Excel geen tijdelijke werkbestanden meer kunnen opslaan in de share.
- **SMTP-notificaties zonder werkende relay testen:** e-mailacties falen stilzwijgend als de interne mailrelay `10.20.10.25` de fileserver blokkeert; controleer daarom altijd ook Windows Event Viewer.

## Controle achteraf

Verifieer dat de FSRM-services draaien, test met een standaardgebruiker of het wegschrijven van een hernoemd `.exe`-bestand wordt geweigerd met *Access Denied*, en controleer het logboek op Event ID `8215` (file screen melding) of `12325` (quotalimiet):

```powershell safe
Get-Service -Name SrmSvc, SrmReports
Get-WinEvent -LogName Application -MaxEvents 10 | Where-Object ProviderName -Match "SRMSVC" | Select-Object TimeCreated, Id, Message
```

---
id: windows-server-shadow-copies-vss-herstel
title: Volume Shadow Copies en VSS configureren voor zelfherstel op fileservers
category: windows-server
subcategory: opslag
description: Richt Volume Shadow Copy Service (VSS) in voor gedeelde volumes zodat gebruikers en beheerders eerdere bestandsversies snel kunnen herstellen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [VSS, vssadmin, NTFS, SMB, PowerShell]
tags: [shadow-copies, vss, vssadmin, vorige-versies, previous-versions, bestandsherstel, snapshot, fileserver, opslag, windows-server]
wp: [P2-K2-W1, P2-K2-W2, B1-K2-W1]
related: [windows-server-backup-wbadmin, fileserver-agdlp-smbshare, windows-server-fsrm-quota-file-screening, dfs-namespaces-en-replicatie]
status: official
errorcodes: []
source: Volume Shadow Copy Service (VSS) | https://learn.microsoft.com/en-us/windows-server/storage/file-server/volume-shadow-copy-service | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je configureert Shadow Copies of Shared Folders op basis van de Volume Shadow Copy Service (VSS) zodat eindgebruikers en beheerders per ongeluk overschreven of verwijderde bestanden binnen enkele seconden kunnen terugzetten via het tabblad *Vorige versies* (Previous Versions), zonder een volledige back-uprestore te starten.

## Architectuur en vssadmin-beheer

VSS maakt point-in-time snapshots op blokniveau door enkel gewijzigde datablokken bij te houden (copy-on-write) in een gereserveerd opslaggebied (Shadow Storage). Let op: VSS is **geen vervanging voor een echte back-up**, omdat schijfdefecten of ransomware met lokale adminrechten ook snapshots kunnen vernietigen.

| Component / Parameter | Aanbevolen praktijk | Toelichting |
| :--- | :--- | :--- |
| Bronvolume | Datavolume (bijv. `D:`) | Schakel Shadow Copies voor shares alleen in op datavolumes, niet op `C:`. |
| Opslagvolume (`On=`) | Apart snel volume (bijv. `E:`) | Voorkomt I/O-congestie op drukke fileservers en verkleint kans op spontaan verwijderde snapshots. |
| MaxSize | 10% tot 20% van bronvolume | Bij vol raken verwijdert VSS automatisch de oudste shadow copies (FIFO). |
| Maximum aantal snapshots | Maximaal 64 per volume | Harde limiet van VSS voor gedeelde mappen; plan bijv. 2 snapshots per werkdag (07:00 en 12:00). |

> [!VERIFIEER] Windows Server ondersteunt maximaal 64 shadow copies per volume voor client-toegankelijke *Previous Versions*. Controleer bij wijziging van het opslagvolume (`On=`) eerst of er geen bestaande snapshots op het huidige volume staan, omdat het verplaatsen niet mogelijk is zolang oude snapshots aanwezig zijn.

Wijs eerst het opslaggebied (`ShadowStorage`) toe voor volume `D:` op een toegewijd snapshotvolume `E:` met een limiet van 50 GB en maak direct een eerste snapshot aan:

```powershell change admin
vssadmin add shadowstorage /for=D: /on=E: /maxsize=50GB
vssadmin create shadow /for=D:
```

Wil je de maximale opslagruimte later verruimen zonder dataverlies, gebruik dan `resize`:

```powershell change admin
vssadmin resize shadowstorage /for=D: /on=E: /maxsize=100GB
```

Plan automatische snapshots op werkdagen om 07:00 en 12:00 uur via een geplande taak (zodat de VSS-clienttoegang correct werkt met parameter `ClientAccessible`):

```powershell change admin
$actie = New-ScheduledTaskAction -Execute "wmic.exe" -Argument "shadowcopy call create Volume='D:\'"
$triggerOchtend = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday -At 07:00
$triggerMiddag = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday -At 12:00

Register-ScheduledTask -TaskName "VSS-Snapshot-VolumeD" -Action $actie -Trigger $triggerOchtend,$triggerMiddag -User "SYSTEM" -RunLevel Highest
```

> [!VERIFIEER] In nieuwere builds van Windows Server 2025 wordt `wmic.exe` uitgefaseerd; gebruik daar bij voorkeur de ingebouwde GUI (*Schijfeigenschappen -> Shadow Copies*) of `Invoke-CimMethod -ClassName Win32_ShadowCopy -MethodName Create -Arguments @{Volume='D:\'; Context='ClientAccessible'}`.

## Voorbeeld

Op fileserver `SRV-FS01.contoso.local` (`10.20.10.15`) controleert de beheerder het schaduwopslagverbruik en de beschikbare herstelpunten van `D:`:

```powershell safe
vssadmin list shadowstorage /for=D:
vssadmin list shadows /for=D:
```

Uitvoer op de server:

```text output
vssadmin 1.1 - Volume Shadow Copy Service administrative command-line tool
(C) Copyright 2001-2022 Microsoft Corp.

Shadow Copy Storage association
   For volume: (D:)\\?\Volume{8a12b3f0-4411-4c9a-9f12-00155d0a1401}\
   Shadow Copy Storage volume: (E:)\\?\Volume{9c44e1a2-7721-4b10-8e11-00155d0a1402}\
   Used Shadow Copy Storage space: 4.18 GB (1%)
   Allocated Shadow Copy Storage space: 5.00 GB (1%)
   Maximum Shadow Copy Storage space: 50.0 GB (25%)

Contents of shadow copy set ID: {31f0a2b1-8122-4a51-b910-44a8e9102211}
   Contained 1 shadow copies at creation time: 01-12-2026 12:00:04
      Shadow Copy ID: {72d9c114-5231-4f88-a119-88b1c2004455}
         Original Volume: (D:)\\?\Volume{8a12b3f0-4411-4c9a-9f12-00155d0a1401}\
         Shadow Copy Volume: \\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy14
         Attributes: Persistent, No auto release, No writers, Differential
```

Een eindgebruiker op werkstation `CL-WIN11-04` opent Verkenner naar `\\SRV-FS01.contoso.local\Afdelingen\Financien`, klikt met rechts op het beschadigde Excel-bestand, kiest **Eigenschappen -> Vorige versies** en kopieert de versie van `12:00` veilig terug.

## Veelvoorkomende fouten

- **Defragmentatie of grote bestandsverplaatsingen op het bronvolume:** het verplaatsen van honderden gigabytes veroorzaakt enorme blokwijzigingen, waardoor `MaxSize` volloopt en VSS stilzwijgend alle oudere snapshots weggooit.
- **Shadow Copies verwarren met back-up:** een defecte RAID-set of `vssadmin delete shadows /all` door ransomware wist direct alle vorige versies; houd altijd een losstaande back-up via `wbadmin` of back-upserver aan.
- **Verkeerde VSS Context bij scripts:** snapshots zonder context `ClientAccessible` verschijnen wel in `vssadmin list shadows`, maar zijn onzichtbaar onder het tabblad *Vorige versies* bij SMB-clients.
- **Te hoge snapshotfrequentie (bijv. elk kwartier):** de limiet van 64 snapshots is dan binnen anderhalve dag bereikt, waardoor je herstelvenster terugvalt naar minder dan 16 uur.

## Controle achteraf

Controleer of alle VSS-writers foutloos op status `Stable` staan en test vanaf een clientwerkstation via SMB of het tabblad *Vorige versies* daadwerkelijk herstelpunten toont:

```powershell safe
vssadmin list writers
Get-CimInstance -ClassName Win32_ShadowCopy | Select-Object ID, VolumeName, InstallDate, ClientAccessible
```

---
id: windows-server-iscsi-target-initiator
title: iSCSI Target en Initiator inrichten voor gedeelde blokopslag op Windows Server
category: windows-server
subcategory: opslag
description: Configureer een Windows Server iSCSI Target met virtuele schijven en koppel deze veilig via MPIO of dedicated opslagnetwerk op een iSCSI Initiator.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [iSCSI, Storage, PowerShell, Networking]
tags: [iscsi, iscsi-target, iscsi-initiator, iqn, lun, san, blokopslag, vhdx, chap, mpio, opslagnetwerk, windows-server]
wp: [P2-K1-W2, P2-K1-W1, P2-K2-W1]
related: [windows-server-nic-teaming-set-switch, windows-server-shadow-copies-vss-herstel, windows-server-backup-wbadmin, fileserver-agdlp-smbshare]
status: official
errorcodes: []
source: iSCSI Target Server Overview | https://learn.microsoft.com/en-us/windows-server/storage/iscsi/iscsi-target-server | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt iSCSI in wanneer een server (bijvoorbeeld een Hyper-V-host, failovercluster of databaseserver) blokopslag over een TCP/IP-netwerk nodig heeft en deze schijven als lokale schijven in Schijfbeheer moet aanspreken. Met de rol `FS-iSCSITarget-Server` fungeert een Windows Server als opslagdoel (SAN-alternatief voor lab, MKB of testclusters).

## iSCSI-onderdelen en netwerkeisen

iSCSI verpakt SCSI-opslagcommando's in TCP-pakketten over poort `3260`. Scheid iSCSI-opslagverkeer altijd fysiek of met een apart niet-gerouteerd VLAN van regulier LAN-verkeer.

| Begrip | Rol in keten | Voorbeeldwaarde |
| :--- | :--- | :--- |
| iSCSI Target Server | Biedt virtuele schijven (`.vhdx` LUN's) aan op poort TCP `3260`. | `SRV-SAN01` (`10.20.99.10`) |
| iSCSI Initiator | De clientserver die verbinding maakt en de LUN als lokale disk mount. | `SRV-HV01` (`10.20.99.21`) |
| IQN (iSCSI Qualified Name) | Unieke naam van target of initiator voor toegangsfiltering. | `iqn.1991-05.com.microsoft:srv-hv01.contoso.local` |
| Virtual Disk (LUN) | Het `.vhdx`-bestand op de Target dat als blokapparaat wordt gepresenteerd. | `E:\iSCSIDisks\Quorum-LUN01.vhdx` |
| CHAP / IP-isolatie | Toegangsbeveiliging bovenop IQN-filtering op een gescheiden storage-subnet. | Subnet `10.20.99.0/24` + wederzijdse CHAP |

> [!VERIFIEER] Gebruik voor iSCSI nooit NIC Teaming (LBFO/SET) op dezelfde team-interface voor load balancing; gebruik voor redundante opslagpaden altijd Multipath I/O (`Multipath-IO` / MPIO) over twee afzonderlijke netwerkkaarten en subnetten.

### Stap 1: iSCSI Target Server inrichten (`SRV-SAN01`)

Installeer de iSCSI Target-rol, maak een vaste virtuele schijf en wijs deze toe aan de IQN of het storage-IP van de initiator:

```powershell change admin
Install-WindowsFeature -Name FS-iSCSITarget-Server -IncludeManagementTools

New-IscsiVirtualDisk -Path "E:\iSCSIDisks\Data-LUN01.vhdx" -SizeBytes 100GB -Description "Productiedata LUN01"
New-IscsiServerTarget -TargetName "Target-HVCluster" -InitiatorIds @("IPAddress:10.20.99.21", "IPAddress:10.20.99.22")
Add-IscsiVirtualDiskTargetMapping -TargetName "Target-HVCluster" -Path "E:\iSCSIDisks\Data-LUN01.vhdx"
```

### Stap 2: iSCSI Initiator verbinden (`SRV-HV01`)

Start op de ontvangende server de service `MSiSCSI`, zet deze op automatisch starten (cruciaal na herstart!) en koppel het target met `IsPersistent`:

```powershell change admin
Set-Service -Name MSiSCSI -StartupType Automatic
Start-Service -Name MSiSCSI

New-IscsiTargetPortal -TargetPortalAddress "10.20.99.10" -InitiatorPortalAddress "10.20.99.21"
Get-IscsiTarget | Connect-IscsiTarget -IsPersistent $true -InitiatorPortalAddress "10.20.99.21" -TargetPortalAddress "10.20.99.10"
```

Initialiseer en formatteer daarna de nieuw verschenen schijf op de initiator:

```powershell change admin
Get-Disk | Where-Object { $_.BusType -eq "iSCSI" -and $_.PartitionStyle -eq "RAW" } |
    Initialize-Disk -PartitionStyle GPT -PassThru |
    New-Partition -AssignDriveLetter -UseMaximumSize |
    Format-Volume -FileSystem NTFS -NewFileSystemLabel "iSCSI-Data01" -Confirm:$false
```

## Voorbeeld

Op initiator `SRV-HV01.contoso.local` (`10.20.99.21`) controleer je de actieve sessie naar opslagserver `SRV-SAN01` (`10.20.99.10`) en de gekoppelde schijf:

```powershell safe
Get-IscsiSession | Select-Object SessionIdentifier, TargetNodeAddress, InitiatorPortalAddress, IsConnected, IsPersistent
Get-Disk | Where-Object BusType -eq "iSCSI" | Select-Object Number, FriendlyName, OperationalStatus, Size, PartitionStyle
```

Uitvoer op `SRV-HV01`:

```text output
SessionIdentifier : ffff9a0c4128b010-4000013700000001
TargetNodeAddress : iqn.1991-05.com.microsoft:srv-san01-target-hvcluster-target
InitiatorPortalAddress : 10.20.99.21
IsConnected       : True
IsPersistent      : True

Number FriendlyName          OperationalStatus         Size PartitionStyle
------ ------------          -----------------         ---- --------------
     2 MSFT Virtual HD       Online            107374182400 GPT
```

## Veelvoorkomende fouten

- **`-IsPersistent $true` of automatische servicestart vergeten:** na een reboot van `SRV-HV01` komt de iSCSI-schijf niet terug online, waardoor VM's of services die van het volume afhangen direct falen.
- **Eenzelfde NTFS-volume tegelijkertijd mounten op twee niet-geclusterde servers:** zonder Failover Clustering (Cluster Shared Volumes) veroorzaakt gelijktijdige schrijftoegang vanaf twee initiators onmiddellijke bestandssysteemcorruptie.
- **iSCSI over het gewone kantoor-LAN routeren:** pakketverlies of hoge latentie leidt tot SCSI-timeouts (Event ID `129` of `39`) en bevroren applicaties.
- **Windows Firewall blokkeert TCP `3260`:** wanneer het storage-interfaceprofiel op *Public* blijft staan zonder specifieke inbound regel op de Target Server, mislukt `New-IscsiTargetPortal`.
- **Initiator ziet het target niet:** De IQN of het IP-adres in `-InitiatorIds` klopt niet. Je kunt ook op IQN filteren (`-InitiatorIds "IQN:iqn.1991-05.com.microsoft:srv-hv01.contoso.local"`); de IQN vind je op de initiator.
- **Virtuele schijf op het systeemvolume van de target:** Een groeiende `.vhdx` kan `C:` volschrijven; plaats LUN's op een apart datavolume.

## Controle achteraf

Verifieer op zowel Target als Initiator dat de sessie zowel `IsConnected` als `IsPersistent` is, en test een gecontroleerde herstart van de initiator buiten kantooruren om zeker te weten dat de schijf automatisch terugkeert:

```powershell safe
Get-IscsiConnection
Get-IscsiServerTarget -ComputerName "SRV-SAN01.contoso.local" | Select-Object TargetName, Status, LunMappings
```

---
id: windows-server-nic-teaming-set-switch
title: NIC Teaming en Switch Embedded Teaming (SET) configureren in Windows Server
category: windows-server
subcategory: netwerk
description: Bundel fysieke netwerkadapters voor fouttolerantie en bandbreedteverdeling met Switch Embedded Teaming (SET) of klassiek LBFO NIC Teaming.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Hyper-V, Networking, PowerShell, SET, LBFO]
tags: [nic-teaming, switch-embedded-teaming, set, lbfo, lacp, switch-independent, hyper-v, vswitch, failover, netwerk, windows-server]
wp: [P2-K1-W2, P2-K1-W1, P2-K2-W2]
related: [windows-server-iscsi-target-initiator, dns-server-zones-records, dhcp-scope-beheren, fileserver-agdlp-smbshare]
status: official
errorcodes: []
source: Switch Embedded Teaming (SET) | https://learn.microsoft.com/en-us/windows-server/networking/technologies/nic-teaming/create-a-new-nic-team-on-a-host-computer-or-vm | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je bundelt twee of meer fysieke netwerkadapters (NIC's) in een server om een *single point of failure* bij kabel-, poort- of switchuitval weg te nemen en uitgaand/inkomend netwerkverkeer over meerdere fysieke paden te verdelen. Op moderne Windows Server-omgevingen (met name met Hyper-V) is Switch Embedded Teaming (SET) de standaardmethode.

## Keuze tussen SET en klassiek LBFO

Vanaf Windows Server 2022 mogen virtuele Hyper-V-switches niet meer standaard bovenop een klassiek LBFO-team worden aangemaakt; Microsoft vervangt dit door Switch Embedded Teaming (SET), waarbij de teaming-logica rechtstreeks in de Hyper-V Virtual Switch zit.

| Kenmerk | Switch Embedded Teaming (SET) | Klassiek NIC Teaming (LBFO) |
| :--- | :--- | :--- |
| Aanbevolen gebruik | Hyper-V-hosts, Storage Spaces Direct, moderne servers | Fysieke servers zonder Hyper-V (bijv. standalone fileserver met LACP-eis) |
| Switchconfiguratie | Altijd *Switch Independent* (geen LACP nodig/mogelijk) | Ondersteunt *Switch Independent*, *Static* en *LACP (802.3ad)* |
| Adaptervereiste | Identieke netwerkadapters (zelfde merk, model, driver en snelheid) | Mag verschillende adapters mengen (hoewel identiek wordt aangeraden) |
| RDMA / SMB Direct | Volledig ondersteund over geteamde NIC's | Niet ondersteund voor RDMA |
| Load Balancing | `Dynamic` (standaard en aanbevolen) of `HyperVPort` | `Dynamic`, `AddressHash` of `HyperVPort` |

> [!VERIFIEER] Op Windows Server 2022 en 2025 blokkeert `New-VMSwitch` standaard het koppelen aan een LBFO-team; gebruik daarom voor Hyper-V altijd `New-VMSwitch -EnableEmbeddedTeaming $true` (SET) met identieke fysieke NIC's en gelijke firmware/drivers.

### Optie A: Switch Embedded Teaming (SET) inrichten (aanbevolen voor Hyper-V)

Controleer eerst de exacte namen en snelheden van de fysieke adapters en maak daarna een SET-enabled virtuele switch met een host-managementadapter op VLAN `10`:

```powershell change admin
Get-NetAdapter | Where-Object Status -eq "Up" | Select-Object Name, InterfaceDescription, LinkSpeed

New-VMSwitch -Name "vSwitch-SET-Prod" -NetAdapterName "NIC1","NIC2" -EnableEmbeddedTeaming $true -AllowManagementOS $false
Add-VMNetworkAdapter -ManagementOS -Name "Host-MGMT" -SwitchName "vSwitch-SET-Prod"
Set-VMNetworkAdapterVlan -ManagementOS -VMNetworkAdapterName "Host-MGMT" -Access -VlanId 10

New-NetIPAddress -InterfaceAlias "vEthernet (Host-MGMT)" -IPAddress "10.20.10.5" -PrefixLength 24 -DefaultGateway "10.20.10.1"
Set-DnsClientServerAddress -InterfaceAlias "vEthernet (Host-MGMT)" -ServerAddresses @("10.20.10.2", "10.20.10.3")
```

### Optie B: Klassiek LBFO-team op een standalone server (zonder Hyper-V)

Gebruik op een standalone server zonder Hyper-V-rol bijvoorbeeld `SwitchIndependent` met `Dynamic` load balancing (werkt zelfs als `NIC1` en `NIC2` op twee losse switches zijn aangesloten):

```powershell change admin
New-NetLbfoTeam -Name "Team-LAN" -TeamMembers "NIC1","NIC2" -TeamingMode SwitchIndependent -LoadBalancingAlgorithm Dynamic -Confirm:$false
```

## Voorbeeld

Op Hyper-V-host `SRV-HV01.contoso.local` (`10.20.10.5`) controleer je de status van het SET-team, het loadbalancing-algoritme en de actieve fysieke teamleden:

```powershell safe
Get-VMSwitchTeam -Name "vSwitch-SET-Prod" | Select-Object Name, TeamingMode, LoadBalancingAlgorithm, NetAdapterInterfaceDescription
Get-NetAdapter -Name "NIC1","NIC2","vEthernet (Host-MGMT)" | Select-Object Name, Status, LinkSpeed, MacAddress
```

Uitvoer op `SRV-HV01`:

```text output
Name             : vSwitch-SET-Prod
TeamingMode      : SwitchIndependent
LoadBalancingAlgorithm : Dynamic
NetAdapterInterfaceDescription : {Intel(R) Ethernet Controller X710 #1, Intel(R) Ethernet Controller X710 #2}

Name                  Status LinkSpeed MacAddress
----                  ------ --------- ----------
NIC1                  Up     10 Gbps   3C-FD-FE-A1-20-10
NIC2                  Up     10 Gbps   3C-FD-FE-A1-20-11
vEthernet (Host-MGMT) Up     10 Gbps   3C-FD-FE-A1-20-10
```

## Veelvoorkomende fouten

- **LACP op de fysieke switch aanzetten terwijl de server op SET of Switch Independent staat:** pakketten worden dan gedropt of een poort gaat in `suspended/err-disabled` op de switch; zet switchpoorten voor SET op gewone trunk- of accesspoorten zonder port-channel/LACP.
- **Verschillende merken of snelheden mengen in een SET-team:** het mengen van een `1 Gbps` onboard NIC met een `10 Gbps` insteekkaart in SET wordt niet ondersteund en leidt tot instabiele failover of foutmeldingen.
- **iSCSI-verkeer door een LBFO/SET-team sturen:** gebruik voor iSCSI-redundantie geen NIC Teaming maar MPIO met losse netwerkadapters.
- **Beide teamkabels in dezelfde enkele access-switch prikken:** je bent dan alleen beschermd tegen kabel- of NIC-defecten, niet tegen switchuitval of firmware-updates op de switch.

## Controle achteraf

Voer een echte failovertest uit tijdens een onderhoudsvenster door doorlopend te pingen vanaf een beheerstation terwijl je één fysieke poort uitschakelt of loskoppelt (maximaal 1 verloren ping bij schakelen):

```powershell safe
Get-VMSwitch -Name "vSwitch-SET-Prod" | Format-List Name, SwitchType, EmbeddedTeamingEnabled, NetAdapterInterfaceDescriptions
Test-NetConnection -ComputerName "10.20.10.1" -InformationLevel Detailed
```
