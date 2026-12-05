---
id: windows-server-storage-spaces-direct-s2d-concept
title: Storage Spaces Direct (S2D) concept en architectuur
category: windows-server
subcategory: Opslag en clustering
description: Uitleg over de werking, vereisten, veerkracht en basisconfiguratie van Storage Spaces Direct in Windows Server Failover Clustering.
kind: concept
platform: Windows Server 2022/2025 Datacenter
difficulty: gevorderd
tech: [Windows Server, Storage Spaces Direct, Failover Clustering, PowerShell, ReFS]
tags: [s2d, storage spaces direct, hyper-converged, hci, failover cluster, storage pool, csv, refs, smb direct, rdma, mirroring, parity]
wp: [P2-K1-W1, P2-K1-W2, B1-K1-W2]
related: [windows-server-hyperv-cluster-shared-volumes-csv-beheer, fileserver-agdlp-smbshare, dfs-namespaces-en-replicatie, windows-server-backup-wbadmin]
status: general
errorcodes: []
source: Microsoft Learn - Storage Spaces Direct overview | https://learn.microsoft.com/en-us/windows-server/storage/storage-spaces/storage-spaces-direct-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Storage Spaces Direct (S2D) bundelt lokale interne schijven van meerdere Windows Server-nodes tot een gedeelde, fouttolerante opslagpool zonder extern SAN. Je gebruikt dit concept bij hyper-converged (Hyper-V plus opslag op dezelfde nodes) of disaggregated clusters wanneer hoge beschikbaarheid en schaalbare opslag nodig zijn.

## Architectuur en veerkracht

S2D gebruikt de Software Storage Bus om NVMe-, SSD- en HDD-schijven over alle clusternodes via SMB 3.0 en bij voorkeur RDMA (SMB Direct) zichtbaar te maken. Snelle schijven fungeren automatisch als lees- en schrijfcache, terwijl capaciteitsschijven de data redundant opslaan op Cluster Shared Volumes (CSV) met ReFS.

| Aantal nodes | Aanbevolen veerkracht | Maximale uitval | Typisch gebruik |
| :--- | :--- | :--- | :--- |
| 2 nodes | Two-way mirror (plus cluster witness) | 1 node of 1 schijf | Klein filiaalcluster of lab |
| 3 nodes | Three-way mirror | 1 node of 2 schijven | Productiecluster met hoge IOPS |
| 4 of meer nodes | Three-way mirror of mirror-accelerated parity | 2 nodes of 2 schijven | Grotere Hyper-V- en bestandsclusters |

> [!VERIFIEER] Storage Spaces Direct vereist Windows Server Datacenter-licenties en ondersteunde hardware (geen hardware-RAID op de datadisks; gebruik HBA in pass-through-modus). Controleer de actuele minimale netwerk- en schijfvereisten voor jouw Windows Server-versie.

## Belangrijke voorbereiding en inschakelen

Voordat je S2D activeert, moeten alle nodes lid zijn van hetzelfde Active Directory-domein, over identieke schijfconfiguraties beschikken en geslaagd zijn voor de clustervalidatie inclusief opslagtests.

```powershell change admin
# Clustervalidatie uitvoeren op twee nodes voorafgaand aan S2D
Test-Cluster -Node SRV-HCI01, SRV-HCI02 -Include "Storage Spaces Direct", "Inventory", "Network", "System Configuration"

# Failover Cluster aanmaken zonder gedeelde SAN-opslag
New-Cluster -Name CLU-S2D01 -Node SRV-HCI01, SRV-HCI02 -StaticAddress 10.20.10.20 -NoStorage

# Storage Spaces Direct inschakelen en automatische pool plus cache bouwen
Enable-ClusterStorageSpacesDirect -CimSession CLU-S2D01

# Een fouttolerant ReFS-volume aanmaken als CSV
New-Volume -CimSession CLU-S2D01 -FriendlyName "VMData01" -FileSystem CSVFS_ReFS -StoragePoolFriendlyName "S2D*" -Size 1TB
```

## Voorbeeld

Onderstaand voorbeeld toont een snelle statuscontrole van de S2D-pool en virtuele schijven op cluster `CLU-S2D01` (`contoso.local`) met nodes `SRV-HCI01` en `SRV-HCI02`.

```powershell safe
Get-StoragePool -IsPrimordial $false | Select-Object FriendlyName, HealthStatus, OperationalStatus, Size, AllocatedSize
Get-VirtualDisk | Select-Object FriendlyName, ResiliencySettingName, HealthStatus, OperationalStatus
```

```text output
FriendlyName           HealthStatus OperationalStatus          Size AllocatedSize
------------           ------------ -----------------          ---- -------------
S2D on CLU-S2D01       Healthy      OK                8796093022208 2199023255552

FriendlyName ResiliencySettingName HealthStatus OperationalStatus
------------ --------------------- ------------ -----------------
VMData01     Mirror                Healthy      OK
```

## Veelvoorkomende fouten

- **Hardware-RAID ingeschakeld op de controller**: S2D vereist directe toegang tot fysieke schijven (JBOD/HBA). Schijven achter een RAID-volume worden geweigerd of geven onbetrouwbare statussen.
- **Geen cluster witness bij een 2-node cluster**: zonder File Share Witness of Cloud Witness gaat het hele cluster offline zodra een enkele node uitvalt.
- **Onvoldoende netwerkscheiding of geen Jumbo Frames/DCB waar vereist**: verzadigd opslagverkeer via dezelfde 1 Gbps-adapter veroorzaakt latency, time-outs en CSV-omleiding.
- **Ongelijke schijven of overgebleven partities**: niet-gewiste schijven worden niet opgenomen in de S2D-pool; maak ze eerst leeg met `Clear-Disk` en `Reset-PhysicalDisk`.

## Controle achteraf

Controleer de gezondheid van alle fysieke schijven, virtuele schijven en S2D-subcomponenten via de Storage Health Service.

```powershell safe
Get-StorageSubSystem -FriendlyName "Clustered*" | Get-StorageHealthReport
Get-PhysicalDisk | Where-Object { $_.CanPool -eq $false -and $_.Usage -ne "Auto-Select" } | Select-Object FriendlyName, OperationalStatus, HealthStatus
```
---
id: windows-server-bitlocker-netwerk-ontgrendeling-network-unlock
title: BitLocker Network Unlock configureren en beheren
category: windows-server
subcategory: Beveiliging en versleuteling
description: Stappenplan en werking van BitLocker Network Unlock om werkstations automatisch via het bedrijfsnetwerk te ontgrendelen bij het opstarten.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, BitLocker, WDS, Active Directory, Group Policy]
tags: [bitlocker, network unlock, netwerk ontgrendeling, tpm, pin, wds, dhcp, uefi, certificaat, gpo, encryptie, security]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W1]
related: [gpo-beheer-powershell, dhcp-scope-beheren, adcs-enterprise-ca-concept-installatie, windows-server-adcs-web-enrollment-ndces-risicos]
status: practice
errorcodes: []
source: Microsoft Learn - BitLocker Network Unlock | https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/network-unlock | unverified | niet live gecontroleerd (2026-12)
---

## Doel

BitLocker Network Unlock ontgrendelt werkstations met TPM+PIN-beveiliging automatisch wanneer ze bekabeld aan het bedrijfsnetwerk starten, bijvoorbeeld na nachtelijke updates. Zodra een laptop buiten het bedrijfsnetwerk opstart, valt het systeem veilig terug op de reguliere BitLocker-PIN.

## Werking en vereisten

Tijdens het UEFI-opstartproces vraagt de client via een DHCP-pakket met een speciale vendor-optie de ontgrendelsleutel op bij een server met de rol Windows Deployment Services (WDS) en de feature BitLocker Network Unlock. De sleutel wordt versleuteld verzonden met een 2048-bits RSA-certificaatpaar.

| Component | Vereiste | Functie in de keten |
| :--- | :--- | :--- |
| Client-pc | UEFI-firmware met DHCP-driver en TPM+PIN | Verstuurt versleutelde Network Key Protector bij opstarten |
| WDS-server | Windows Server met WDS-rol en Network Unlock-feature | Ontsleutelt het verzoek met de private key en antwoordt |
| Netwerk en DHCP | Bekabeld LAN met IP-helper/relay indien ander subnet | Transporteert UDP-verkeer (poort 67/68 en 4011) |
| Active Directory GPO | Publiek Network Unlock-certificaat en beleid ingeschakeld | Distribueert het publieke certificaat naar domeinclients |

> [!VERIFIEER] Controleer of het gebruikte netwerksegment broadcast- of IP-helperdoorgifte naar de WDS-server ondersteunt en of het BitLocker Network Unlock-certificaat de juiste EKU (`1.3.6.1.4.1.311.67.1.1`) bevat.

## Configuratie op server en via GPO

Installeer de benodigde serverfunctie op een speciale server (bijvoorbeeld `SRV-WDS01`), importeer het `.pfx`-certificaat in de certificaatopslag van de lokale computer onder `BitLocker Drive Encryption Network Unlock Certificates` en activeer de GPO voor clients.

```powershell change admin
# Feature BitLocker Network Unlock (en WDS indien nodig) installeren op SRV-WDS01
Install-WindowsFeature -Name WDS, BitLocker-NetworkUnlock -IncludeManagementTools

# Controleer of het Network Unlock-certificaat aanwezig is in de juiste store
Get-ChildItem -Path Cert:\LocalMachine\BitLockerNetworkUnlock | Select-Object Subject, Thumbprint, NotAfter

# Op een client met TPM+PIN direct een Network Key Protector toevoegen na GPO-update
gpupdate /force
manage-bde -protectors -enable C:
```

Stel in Group Policy Management (`Computer Configuration -> Policies -> Administrative Templates -> Windows Components -> BitLocker Drive Encryption -> Operating System Drives`) de volgende twee beleidsregels in:
- `Allow network unlock at startup`: **Enabled**.
- Importeer het publieke `.cer`-certificaat onder `Computer Configuration -> Policies -> Windows Settings -> Security Settings -> Public Key Policies -> BitLocker Drive Encryption Network Unlock Certificate`.

## Voorbeeld

Hieronder zie je de controle van de BitLocker-beschermers op werkstation `PC-ADM04.contoso.local` (subnet `10.20.10.0/24`) en de status van de WDS-service op `SRV-WDS01` (`10.20.10.15`).

```powershell safe
manage-bde -protectors -get C:
Get-Service -ComputerName SRV-WDS01 -Name WDSServer | Select-Object Name, Status, StartType
```

```text output
BitLocker Drive Encryption: Configuration Tool version 10.0.22621
Volume C: [Windows]
All Key Protectors

    TPM And PIN:
      ID: {4A12C9E1-8B34-4F20-9C11-7D8E12A45001}
      PCR Validation Profile: 7, 11

    Network Key:
      ID: {9F77B2D0-3C18-4D91-A2B4-5E6F89C10234}
      Certificate Thumbprint: 7A4E91C2B0D34F5E8912AB34CD56EF7890123456

Name      Status  StartType
----      ------  ---------
WDSServer Running Automatic
```

## Veelvoorkomende fouten

- **Geen UEFI of verouderde NIC-firmware**: Network Unlock werkt niet onder Legacy BIOS en vereist een UEFI-netwerkdriver die tijdens pre-boot actief is.
- **Geen IP-helper naar de WDS-server in andere VLAN's**: clients in een ander subnet dan `SRV-WDS01` ontvangen geen antwoord als de router het DHCP-verzoek niet doorstuurt.
- **802.1X-poortbeveiliging blokkeert pre-boot verkeer**: zonder MAB of een beperkt pre-boot VLAN kan het werkstation de WDS-server niet bereiken voordat Windows is gestart.
- **Alleen TPM zonder PIN geconfigureerd**: Network Unlock is bedoeld als aanvulling op TPM+PIN; bij alleen TPM ontgrendelt het systeem toch al automatisch.

## Controle achteraf

Herstart een testwerkstation op het bekabelde bedrijfsnetwerk en controleer of het zonder PIN-invoer doorstart naar het Windows-aanmeldscherm. Verifieer daarna op de WDS-server de eventlog voor succesvolle ontgrendelingen.

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-Deployment-Services-Diagnostics/Operational" -MaxEvents 10 | Select-Object TimeCreated, Id, Message
```
---
id: windows-server-hyperv-cluster-shared-volumes-csv-beheer
title: Hyper-V Cluster Shared Volumes (CSV) beheren
category: windows-server
subcategory: Virtualisatie en clustering
description: Praktisch beheer van Cluster Shared Volumes in een Hyper-V Failover Cluster, inclusief eigenaarschap, onderhoudsmodus en cache-instellingen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Hyper-V, Failover Clustering, CSV, PowerShell]
tags: [hyper-v, csv, cluster shared volumes, failover cluster, clusterstorage, redirected access, coordinator node, csv cache, refs, virtualisatie]
wp: [P2-K1-W2, P2-K2-W1, B1-K2-W1]
related: [windows-server-storage-spaces-direct-s2d-concept, windows-server-backup-wbadmin, fileserver-agdlp-smbshare, dfs-namespaces-en-replicatie]
status: practice
errorcodes: []
source: Microsoft Learn - Use Cluster Shared Volumes in a failover cluster | https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-cluster-csvs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Cluster Shared Volumes (CSV) kunnen alle nodes in een Hyper-V Failover Cluster gelijktijdig lezen en schrijven op hetzelfde NTFS- of ReFS-volume onder `C:\ClusterStorage`. Je gebruikt dit voor snelle Live Migration van virtuele machines zonder dat opslag-LUN's steeds hoeven te wisselen van eigenaar.

## Werking en toegangsmodi

Elk CSV heeft een **Coordinator Node** die metadata-operaties afhandelt, terwijl alle nodes in de normale modus direct naar de opslag schrijven. Bij storingen, back-ups of schijfcontroles schakelt een volume tijdelijk naar een andere toegangsmodus.

| Toegangsmodus | Betekenis | Gevolg voor prestaties |
| :--- | :--- | :--- |
| Direct I/O | Nodes lezen en schrijven rechtstreeks op het volume | Optimaal (normale productie-operatie) |
| File System Redirected | I/O loopt via SMB naar de Coordinator Node | Verhoogd netwerkverkeer, hogere latency |
| Block Redirected | Blokverkeer wordt omgeleid (standaard bij ReFS/S2D voor bepaalde acties) | Beheersbaar bij 10+ Gbps-netwerk, let op netwerkbelasting |

> [!VERIFIEER] De standaardgrootte en ondersteuning van de CSV Block Cache verschillen per Windows Server-versie en bestandssysteem (NTFS versus ReFS). Controleer de aanbevolen maximale RAM-toewijzing voordat je de cache verhoogt.

## Veelgebruikte beheertaken in PowerShell

Verdeel het eigenaarschap van CSV's gelijkmatig over de clusternodes, configureer de CSV-leescache voor VDI- of leesintensieve VM's en zet een volume gecontroleerd in onderhoudsmodus bij schijfonderhoud.

```powershell change admin
# Bestaande clusterschijf toevoegen als Cluster Shared Volume
Add-ClusterSharedVolume -Name "Cluster Disk 2"

# Eigenaarschap (Coordinator Node) verplaatsen naar een andere node voor spreiding
Move-ClusterSharedVolume -Name "Cluster Virtual Disk (VMData01)" -Node SRV-HV02

# CSV Block Cache instellen op 1024 MB per node (alleen bij voldoende vrij RAM)
(Get-Cluster).BlockCacheSize = 1024

# CSV in onderhoudsmodus zetten voor chkdsk of opslagonderhoud (veroorzaakt Redirected Access)
Suspend-ClusterResource -Name "Cluster Virtual Disk (VMData01)" -RedirectedAccess
# Na afronding onderhoudsmodus opheffen
Resume-ClusterResource -Name "Cluster Virtual Disk (VMData01)"
```

## Voorbeeld

Hieronder zie je een inspectie van de CSV-status, het pad onder `C:\ClusterStorage` en de actuele toegangsmodus op Hyper-V-cluster `CLU-HV01.contoso.local` (`10.20.10.30`).

```powershell safe
Get-ClusterSharedVolume | Select-Object Name, State, OwnerNode
Get-ClusterSharedVolumeState | Select-Object VolumeFriendlyName, Node, StateInfo, FileSystemRedirectedIOReason
```

```text output
Name                             State  OwnerNode
----                             -----  ---------
Cluster Virtual Disk (VMData01)  Online SRV-HV01
Cluster Virtual Disk (VMData02)  Online SRV-HV02

VolumeFriendlyName Node     StateInfo FileSystemRedirectedIOReason
------------------ ----     --------- ----------------------------
VMData01           SRV-HV01 Direct    NotRedirected
VMData01           SRV-HV02 Direct    NotRedirected
VMData02           SRV-HV01 Direct    NotRedirected
VMData02           SRV-HV02 Direct    NotRedirected
```

## Veelvoorkomende fouten

- **CSV blijft hangen in Redirected Access**: vaak veroorzaakt door een vastgelopen back-up-snapshot, een geblokkeerd opslagpad (MPIO) of een actief antivirusfilter op `C:\ClusterStorage`.
- **Geen uitsluitingen in antivirussoftware**: real-time scannen van `.vhdx`-bestanden en `C:\ClusterStorage` leidt tot vergrendelingen en VM-pauzes.
- **Alle CSV's op dezelfde Coordinator Node**: onevenwichtige spreiding overbelast een enkele node bij metadata-intensieve taken en netwerkverkeer.
- **Standaard volumevolgorde verkeerd inschatten**: vertrouw niet alleen op `Volume1` of `Volume2`, maar hernoem de mappen onder `C:\ClusterStorage` logisch (bijvoorbeeld `VMData01`) zodat scripts niet naar het verkeerde volume schrijven.

## Controle achteraf

Verifieer dat alle CSV's `Online` zijn, dat geen enkele node onbedoeld in `FileSystemRedirected` staat en dat er voldoende vrije schijfruimte beschikbaar blijft (minimaal 15-20 procent vrij).

```powershell safe
Get-ClusterSharedVolume | Get-ClusterSharedVolumeState | Format-Table VolumeFriendlyName, Node, StateInfo -AutoSize
Get-Volume | Where-Object { $_.FileSystemLabel -like "VMData*" } | Select-Object FileSystemLabel, FileSystemType, SizeRemaining, Size
```
---
id: windows-server-adcs-web-enrollment-ndces-risicos
title: AD CS Web Enrollment en NDES beveiligingsrisico's
category: windows-server
subcategory: Certificaten en PKI
description: Overzicht van de beveiligingsrisico's bij AD CS Web Enrollment en NDES, waaronder NTLM-relay (ESC8), en concrete maatregelen voor hardening.
kind: reference
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, AD CS, IIS, PKI, NDES]
tags: [adcs, ad cs, web enrollment, ndes, scep, esc8, ntlm relay, epa, extended protection, pki, hardening, certificaat]
wp: [B1-K2-W2, P2-K2-W1, P2-K2-W2]
related: [adcs-enterprise-ca-concept-installatie, gpo-beheer-powershell, windows-server-bitlocker-netwerk-ontgrendeling-network-unlock, intune-apparaatbeheer-concept]
status: general
errorcodes: []
source: Microsoft Learn - Mitigating NTLM Relay Attacks on Active Directory Certificate Services | https://support.microsoft.com/en-us/topic/kb5005413-mitigating-ntlm-relay-attacks-on-active-directory-certificate-services-ad-cs-3612b773-4043-4aa9-b23d-b87910cd3429 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Active Directory Certificate Services (AD CS) Web Enrollment (`/certsrv`) en de Network Device Enrollment Service (NDES/SCEP) bieden HTTP/HTTPS-eindpunten voor certificaataanvragen. Zonder strenge hardening vormen deze IIS-eindpunten een bekend aanvalsoppervlak (onder meer **ESC8**) waarmee een aanvaller via NTLM-relay een Domain Controller-certificaat kan bemachtigen en het hele domein kan overnemen.

## Overzicht van risico's en maatregelen

Zowel Web Enrollment als NDES accepteren standaard NTLM-authenticatie via IIS. Als HTTP zonder HTTPS en zonder Extended Protection for Authentication (EPA) actief blijft, kan een aanvaller afgedwongen machine-authenticatie (bijvoorbeeld via PetitPotam) doorsturen naar de CA-server.

| Rolservice | Primair risico | Aanbevolen hardening |
| :--- | :--- | :--- |
| Certification Authority Web Enrollment (`/certsrv`) | NTLM-relay naar HTTP/HTTPS-eindpunt (ESC8) en misbruik van zwakke templates | Verwijderen indien ongebruikt; anders HTTPS verplichten, EPA op `Required` en NTLM uitschakelen |
| Certificate Enrollment Web Service (CES) | Zelfde NTLM-relay-risico bij standaard IIS-configuratie | Alleen HTTPS, Kerberos of clientcertificaten en EPA verplichten |
| NDES (`/certsrv/mscep_admin`) | NTLM-relay op beheerpagina en statische SCEP-challenge zonder tijdslimiet | NDES op aparte server draaien, `mscep_admin` afschermen, HTTPS + EPA en MDM-connector (zoals Intune) gebruiken |

> [!VERIFIEER] Controleer voordat je NTLM op IIS uitschakelt of oudere netwerkapparaten of beheerscripts afhankelijk zijn van `/certsrv` of `mscep_admin`. Raadpleeg Microsoft KB5005413 voor de exacte IIS-instellingen per Windows Server-versie.

## Inspectie en hardening via PowerShell

Controleer eerst op de CA-server (`SRV-CA01`) welke webrolservices geinstalleerd zijn en hoe SSL en Extended Protection in IIS staan ingesteld.

```powershell safe
# Geinstalleerde AD CS-rolservices opvragen
Get-WindowsFeature -Name ADCS* | Where-Object Installed | Select-Object Name, DisplayName

# Huidige SSL- en Windows Authentication-instellingen van /certsrv controleren
Import-Module WebAdministration
Get-WebConfigurationProperty -Filter "system.webServer/security/access" -PSPath "IIS:\Sites\Default Web Site\CertSrv" -Name sslFlags
Get-WebConfigurationProperty -Filter "system.webServer/security/authentication/windowsAuthentication/extendedProtection" -PSPath "IIS:\Sites\Default Web Site\CertSrv" -Name tokenChecking
```

Schakel HTTPS en EPA verplicht in als Web Enrollment noodzakelijk blijft, of verwijder de rolservice volledig wanneer apparaten alleen via Autoenrollment of Intune certificaten aanvragen.

```powershell change admin
# HTTPS en Extended Protection (EPA) afdwingen op /certsrv
Set-WebConfigurationProperty -Filter "system.webServer/security/access" -PSPath "IIS:\Sites\Default Web Site\CertSrv" -Name sslFlags -Value "Ssl,Ssl128"
Set-WebConfigurationProperty -Filter "system.webServer/security/authentication/windowsAuthentication/extendedProtection" -PSPath "IIS:\Sites\Default Web Site\CertSrv" -Name tokenChecking -Value "Require"

# Ongebruikte Web Enrollment-rolservice veilig verwijderen
Uninstall-WindowsFeature -Name ADCS-Web-Enrollment
```

## Voorbeeld

Onderstaand voorbeeld toont een audit op `SRV-CA01.contoso.local` (`10.20.10.5`) nadat HTTPS en EPA op `/certsrv` zijn afgedwongen.

```text output
Name                 DisplayName
----                 -----------
ADCS-Cert-Authority  Certification Authority
ADCS-Web-Enrollment  Certification Authority Web Enrollment

Path         : IIS:\Sites\Default Web Site\CertSrv
sslFlags     : Ssl, Ssl128
tokenChecking: Require
Providers    : {Negotiate:Kerberos}
```

## Veelvoorkomende fouten

- **HTTP-binding (poort 80) open laten staan**: zelfs met een HTTPS-certificaat blijft een onversleutelde poort 80-binding kwetsbaar voor NTLM-relay.
- **NDES rechtstreeks op een Enterprise Root CA installeren**: dit vergroot het aanvalsoppervlak van de CA; draai NDES altijd op een aparte member server.
- **Alleen IIS aanpassen en kwetsbare templates laten staan**: controleer naast ESC8 ook of geen enkel certificaattemplate Domain Controllers of gebruikers toestaat zelf een Subject Alternative Name (ESC1) op te geven.
- **Vergeten IIS te herstarten of oude bindings te testen**: na het wijzigen van `extendedProtection` en providers moet IIS opnieuw worden geladen (`iisreset` buiten kantooruren) en vanaf een client worden getest.

## Controle achteraf

Controleer vanaf een beheerwerkstation dat HTTP (`http://srv-ca01.contoso.local/certsrv`) wordt geweigerd (403.4) en dat alleen HTTPS met Kerberos en EPA wordt geaccepteerd.

```powershell safe
Get-WebBinding -Name "Default Web Site" | Select-Object protocol, bindingInformation
Get-WebConfigurationProperty -Filter "system.webServer/security/authentication/windowsAuthentication/providers/add" -PSPath "IIS:\Sites\Default Web Site\CertSrv" -Name value
```
---
id: windows-server-entra-cloud-sync-vs-connect-sync
title: Microsoft Entra Cloud Sync versus Entra Connect Sync
category: windows-server
subcategory: Hybride identiteit
description: Vergelijking tussen Microsoft Entra Cloud Sync en Entra Connect Sync om de juiste synchronisatiemethode te kiezen tussen on-premises AD en Entra ID.
kind: reference
platform: Windows Server 2022/2025 en Microsoft Entra ID
difficulty: gemiddeld
tech: [Windows Server, Active Directory, Microsoft Entra ID, Entra Cloud Sync, Entra Connect Sync]
tags: [entra id, entra cloud sync, entra connect sync, azure ad connect, hybride identiteit, provisioning agent, phs, pta, ad fs, synchronisatie]
wp: [P2-K1-W1, B1-K1-W2, B1-K2-W1]
related: [entra-id-gebruikers-groepen-graph, ad-ds-forest-installeren, ad-gebruikers-groepen-powershell, intune-apparaatbeheer-concept]
status: general
errorcodes: []
source: Microsoft Learn - What is Microsoft Entra Cloud Sync | https://learn.microsoft.com/en-us/entra/identity/hybrid/cloud-sync/what-is-cloud-sync | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je een on-premises Active Directory koppelt aan Microsoft Entra ID, kies je tussen **Entra Cloud Sync** (lichtgewicht provisioning agent, beheerd vanuit de cloud) en **Entra Connect Sync** (volledige lokale synchronisatieserver). Dit referentieartikel helpt je de juiste architectuurkeuze te maken en de actuele status te controleren.

## Belangrijkste verschillen

Entra Cloud Sync verplaatst de synchronisatielogica en configuratie naar Microsoft Entra ID, waardoor lokaal alleen een of meer lichtgewicht agents nodig zijn voor hoge beschikbaarheid. Entra Connect Sync blijft noodzakelijk voor specifieke hybride scenario's zoals Hybrid Entra Join op schaal, Exchange hybride terugschrijven of Pass-through Authentication (PTA).

| Kenmerk | Microsoft Entra Cloud Sync | Microsoft Entra Connect Sync |
| :--- | :--- | :--- |
| Beheerlocatie | Volledig in Microsoft Entra admin center | Lokaal op Windows Server (Synchronization Rules Editor) |
| Lokale footprint | Lichtgewicht Provisioning Agent (geen SQL-database) | Zwaardere server met LocalDB of SQL Server |
| Hoge beschikbaarheid | Meerdere actieve agents direct naast elkaar | Actieve server plus handmatige Staging Server |
| Meerdere niet-verbonden forests | Ondersteund zonder onderlinge netwerkroute | Vereist netwerkverbinding vanaf een centrale server |
| Synchronisatie-interval | Circa elke 2 minuten | Standaard elke 30 minuten |
| Hybrid Entra Join en Exchange Hybrid | Beperkt of niet voor alle scenario's ondersteund | Volledig ondersteund |
| Authenticatiemethoden | Password Hash Sync (PHS) en federatie | PHS, Pass-through Authentication (PTA) en federatie |

> [!VERIFIEER] Microsoft breidt de functies van Entra Cloud Sync regelmatig uit (zoals groeps- en apparaatondersteuning). Controleer voorafgaand aan een ontwerp altijd de actuele feature-vergelijkingstabel op Microsoft Learn.

## Status controleren op de on-premises server

Afhankelijk van de gekozen tool controleer je op de synchronisatieserver (bijvoorbeeld `SRV-SYNC01`) de draaiende services en de synchronisatieplanning.

```powershell safe
# Controleren of Entra Cloud Sync Provisioning Agent draait
Get-Service -Name AADConnectProvisioningAgent, AADConnectProvisioningAgentUpdater | Select-Object Name, Status, StartType

# Controleren van Entra Connect Sync-status en schema (alleen op Connect Sync-server)
Import-Module ADSync
Get-ADSyncScheduler | Select-Object SyncCycleEnabled, CurrentlyEffectiveSyncCycleInterval, NextSyncCycleStartTimeInUTC, StagingModeEnabled
```

Moet je bij Entra Connect Sync na een OU-wijziging direct een delta-synchronisatie starten, gebruik dan onderstaand commando. Bij Entra Cloud Sync start je dit vanuit het Entra admin center (`Provision on demand`).

```powershell change admin
# Handmatige delta-synchronisatie starten op een Entra Connect Sync-server
Start-ADSyncSyncCycle -PolicyType Delta
```

## Voorbeeld

Onderstaand voorbeeld toont een controle op `SRV-SYNC01.contoso.local` (`10.20.10.12`) waar Entra Cloud Sync actief is, gevolgd door een uitvoer van een Entra Connect Sync-server `SRV-SYNC02`.

```text output
# Output op SRV-SYNC01 (Entra Cloud Sync)
Name                                Status  StartType
----                                ------  ---------
AADConnectProvisioningAgent         Running Automatic
AADConnectProvisioningAgentUpdater  Running Automatic

# Output op SRV-SYNC02 (Entra Connect Sync)
SyncCycleEnabled                    : True
CurrentlyEffectiveSyncCycleInterval : 00:30:00
NextSyncCycleStartTimeInUTC         : 2026-12-02 11:30:00
StagingModeEnabled                  : False
```

## Veelvoorkomende fouten

- **Dezelfde OU synchroniseren met zowel Cloud Sync als Connect Sync**: dubbele scope veroorzaakt conflicten en synchronisatiefouten in Entra ID; scheid scopes altijd strikt per OU of domein.
- **Vergeten een tweede Provisioning Agent te installeren**: een enkele Cloud Sync-agent is een single point of failure; installeer altijd minimaal twee agents op verschillende member servers.
- **Kiezen voor Cloud Sync zonder Exchange Hybrid of Hybrid Join te toetsen**: controleer vooraf of lokale Exchange-attributen of Windows-apparaatregistraties vereist zijn.
- **Uitgaande HTTPS-proxy of TLS-inspectie blokkeert de agent**: beide synchronisatietools vereisen directe uitgaande toegang via TCP 443 naar de Microsoft Entra-eindpunten zonder SSL-inspectie.

## Controle achteraf

Controleer in het Microsoft Entra admin center onder `Entra Connect` of de agentstatus op `Active` staat en of testgebruikers zonder fouten zijn gesynchroniseerd. Verifieer op Windows Server daarnaast de recente gebeurtenissen in het toepassingslogboek.

```powershell safe
Get-WinEvent -LogName Application -MaxEvents 15 | Where-Object { $_.ProviderName -match "ADSync|AzureADConnect|Provisioning" } | Select-Object TimeCreated, LevelDisplayName, ProviderName, Id
```
