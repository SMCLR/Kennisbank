---
id: wsrv-smb-over-quic-configureren
title: SMB over QUIC configureren op Windows Server voor veilige externe bestandstoegang
category: windows-server
subcategory: Bestandsservers & SMB
description: Configureer SMB over QUIC met TLS 1.3-certificaten op Windows Server voor directe en versleutelde bestandstoegang over UDP-poort 443 zonder VPN.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, SMB, QUIC, TLS]
tags: [smb over quic, udp 443, tls 1.3, bestandsserver, externe toegang, certificaat, new-smbservercertificatemapping, smb3, vpn-loos]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-smb-encryptie-per-share-afdwingen, windows-server-smb-signing-diagnose, wsrv-smb-dialect-v1-uitschakelen, fileserver-agdlp-smbshare]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditioneel SMB-verkeer over TCP-poort 445 wordt door vrijwel alle internetproviders en bedrijfsfirewalls geblokkeerd vanwege beveiligingsrisico's. SMB over QUIC verpakt SMB 3.1.1-verkeer in een altijd met TLS 1.3 versleutelde QUIC-tunnel over UDP-poort 443. Daardoor krijgen mobiele gebruikers en thuiswerkers rechtstreeks en veilig toegang tot bestandsservers zonder eerst een VPN-verbinding op te bouwen.

Voor een werkende implementatie op Windows Server 2022 (Datacenter: Azure Edition) of Windows Server 2025 heb je een geldig servercertificaat nodig met een privésleutel, de Extended Key Usage voor Server Authentication (`1.3.6.1.5.5.7.3.1`) en de externe FQDN in het Subject Alternative Name (SAN)-veld. Clients op Windows 11 of Windows Server 2022/2025 moeten de certificerende instantie (CA) vertrouwen en via DNS de externe naam van de bestandsserver kunnen omzetten.

| Onderdeel | Vereiste voor SMB over QUIC | Controlecommando |
| --- | --- | --- |
| Transportprotocol | UDP-poort 443 inkomend op server en edge-firewall | `Get-NetFirewallRule -DisplayName "*QUIC*"` |
| Certificaat | TLS Server Auth EKU, SHA-256 of hoger, FQDN in SAN | `Get-ChildItem Cert:\LocalMachine\My` |
| SMB-serverconfiguratie | `EnableSMBQUIC` ingeschakeld (`True`) | `Get-SmbServerConfiguration` |
| Certificaatkoppeling | FQDN gekoppeld aan certificaat-thumbprint | `Get-SmbServerCertificateMapping` |

## Stappenplan

Controleer eerst of SMB over QUIC actief is op de server en zoek het juiste servercertificaat op in het lokale computerarchief (`LocalMachine\My`).

```powershell safe
Get-SmbServerConfiguration | Select-Object EnableSMBQUIC, EnableSMB2Protocol, EncryptData

Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.HasPrivateKey -eq $true } |
    Select-Object Subject, Thumbprint, NotAfter, @{Name='SAN';Expression={($_.Extensions | Where-Object {$_.Oid.FriendlyName -eq 'Subject Alternative Name'}).Format($false)}}
```

Schakel SMB over QUIC in op de bestandsserver, koppel het certificaat aan de publieke FQDN en zorg dat UDP-poort 443 inkomend is toegestaan in Windows Defender Firewall. Vervang `<CERT_THUMBPRINT>` door de werkelijke thumbprint uit de vorige stap.

```powershell change admin
# SMB over QUIC activeren op de bestandsserver
Set-SmbServerConfiguration -EnableSMBQUIC $true -Force

# Certificaat koppelen aan de externe FQDN van de bestandsserver
New-SmbServerCertificateMapping -Name "fs.contoso.com" `
    -Thumbprint "<CERT_THUMBPRINT>" `
    -StoreName My

# Inkomende firewallregel voor UDP 443 controleren of aanmaken
if (-not (Get-NetFirewallRule -DisplayName "SMB over QUIC (UDP-In)" -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName "SMB over QUIC (UDP-In)" `
        -Direction Inbound `
        -Protocol UDP `
        -LocalPort 443 `
        -Action Allow `
        -Profile Domain,Private,Public
}
```

Test de verbinding vanaf een Windows 11- of Windows Server-client door expliciet het QUIC-transport op te geven.

```powershell change admin
New-SmbMapping -LocalPath "Z:" `
    -RemotePath "\\fs.contoso.com\Projecten" `
    -TransportType QUIC
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont een geslaagde certificaatkoppeling en een actieve QUIC-sessie vanaf een externe client.

```text output
PS C:\> Get-SmbServerCertificateMapping

Name           Subject            Thumbprint                               DisplayName Type StoreName
----           -------            ----------                               ----------- ---- ---------
fs.contoso.com CN=fs.contoso.com  9F8E7D6C5B4A32109F8E7D6C5B4A32109F8E7D6C             QUIC My

PS C:\> Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, Encrypted, TransportName

ServerName     ShareName Dialect Encrypted TransportName
----------     --------- ------- --------- -------------
fs.contoso.com Projecten 3.1.1        True QUIC
```

## Veelvoorkomende fouten

- **Certificaat mist SAN-vermelding of juiste EKU:** Windows weigert de QUIC-handshake als de FQDN alleen in de Common Name (CN) staat of als `Server Authentication` ontbreekt. Vraag een nieuw certificaat aan met de volledige FQDN in de DNS-SAN.
- **UDP 443 geblokkeerd op randfirewall of ISP-router:** Veel beheerders openen alleen TCP 443 voor HTTPS. QUIC gebruikt exclusief UDP 443; open dit protocol expliciet op zowel de lokale firewall als de NAT/edge-firewall.
- **KDC Proxy ontbreekt voor externe Kerberos-authenticatie:** Zonder directe lijn naar een domeincontroller valt authenticatie terug op NTLM, wat voor externe toegang onwenselijk is. Richt een KDC Proxy Server in of gebruik Microsoft Entra Kerberos voor veilige authenticatie.
- **Client probeert eerst TCP 445 met vertraging:** Zonder `-TransportType QUIC` (of `/TRANSPORT:QUIC` bij `net use`) probeert Windows eerst TCP 445 tot de time-out verloopt. Gebruik de expliciete QUIC-parameter of configureer SMB-clientbeleid om direct QUIC te verkiezen.

## Controle achteraf

Verifieer op de server dat de certificaatkoppeling geldig is en dat SMB-sessies met versleuteling actief zijn.

```powershell safe
Get-SmbServerConfiguration | Select-Object EnableSMBQUIC, RejectUnencryptedAccess
Get-SmbServerCertificateMapping | Format-List Name, Subject, Thumbprint, StoreName, Type
Get-NetUDPEndpoint -LocalPort 443 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, OwningProcess
```

Controleer dat `EnableSMBQUIC` op `True` staat, dat de juiste `Name` en `StoreName` (`My`) worden vermeld en dat er een luisterend UDP-eindpunt op poort 443 actief is.
---
id: wsrv-smb-dialect-v1-uitschakelen
title: SMBv1 opsporen, auditen en veilig uitschakelen op Windows Server
category: windows-server
subcategory: Bestandsservers & SMB
description: Spoor verouderde SMBv1-clients op met auditlogging en schakel het onveilige SMBv1-protocol gecontroleerd uit op Windows Server.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, SMB, Beveiliging]
tags: [smbv1, smb1, uitschakelen, auditing, event id 3000, fs-smb1, ransomware, hardening, smbserverconfiguration]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-smb-signing-diagnose, windows-server-smb-encryptie-per-share-afdwingen, wsrv-smb-over-quic-configureren, fileserver-agdlp-smbshare]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het verouderde SMBv1-protocol kent ernstige beveiligingszwakheden en mist moderne beschermingsmechanismen zoals pre-authentication integrity en AES-versleuteling. Aanvallers en ransomware-campagnes misbruiken SMBv1 nog altijd om zich lateraal door netwerken te verplaatsen. Op moderne Windows Server-omgevingen hoort uitsluitend SMB 2 en SMB 3 actief te zijn.

Direct uitschakelen zonder vooronderzoek kan echter onverwachte storingen veroorzaken bij oude multifunctionele printers, industriële scanners of verouderde NAS-apparaten. Door eerst SMBv1-auditing te activeren op de bestandsserver breng je precies in kaart welke IP-adressen nog SMBv1 aanvragen voordat je het protocol definitief blokkeert en de Windows-functie `FS-SMB1` verwijdert.

| Fase | Actie | Gebruikte cmdlet of tool | Impact op productie |
| --- | --- | --- | --- |
| 1. Inventariseren | Huidige SMBv1-status en functie controleren | `Get-SmbServerConfiguration`, `Get-WindowsFeature` | Geen (read-only) |
| 2. Auditen | SMBv1-toegang loggen in Event Viewer (ID 3000) | `Set-SmbServerConfiguration -AuditSmb1Access $true` | Geen verstoring, minimale logbelasting |
| 3. Blokkeren | SMBv1-serverprotocol uitschakelen | `Set-SmbServerConfiguration -EnableSMB1Protocol $false` | Legacy SMBv1-clients verliezen toegang |
| 4. Opschonen | SMBv1-binaries volledig verwijderen | `Uninstall-WindowsFeature -Name FS-SMB1` | Vereist herstart van de server |

## Stappenplan

Controleer eerst of SMBv1 op de server actief is en of de Windows-functie `FS-SMB1` is geïnstalleerd.

```powershell safe
Get-SmbServerConfiguration | Select-Object EnableSMB1Protocol, EnableSMB2Protocol, AuditSmb1Access
Get-WindowsFeature -Name FS-SMB1 | Select-Object Name, InstallState
```

Schakel SMBv1-auditing in zodat elke binnenkomende SMBv1-verbinding wordt vastgelegd in het logboek `Microsoft-Windows-SMBServer/Audit` met Event ID 3000. Laat deze auditing minimaal enkele werkdagen (of een volledige maandcyclus bij periodieke jobs) draaien.

```powershell change admin
Set-SmbServerConfiguration -AuditSmb1Access $true -Force
```

Analyseer na de meetperiode welke clients nog via SMBv1 verbinding hebben gemaakt.

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-SMBServer/Audit" -FilterXPath "*[System[EventID=3000]]" -MaxEvents 50 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Zodra alle verouderde apparaten zijn gemigreerd naar SMBv2/v3 of geïsoleerd, schakel je het SMBv1-serverprotocol uit en verwijder je de serverfunctie `FS-SMB1` (plan hiervoor een herstart in een onderhoudsvenster).

```powershell danger admin
# SMBv1-protocol uitschakelen op de SMB-server
Set-SmbServerConfiguration -EnableSMB1Protocol $false -AuditSmb1Access $false -Force

# Optioneel: SMBv1-feature volledig verwijderen (vereist herstart)
Uninstall-WindowsFeature -Name FS-SMB1
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont een gelogde SMBv1-client in het auditlogboek en de verificatie na het uitschakelen van SMBv1.

```text output
PS C:\> Get-WinEvent -LogName "Microsoft-Windows-SMBServer/Audit" -FilterXPath "*[System[EventID=3000]]" -MaxEvents 2 | Format-List TimeCreated, Message

TimeCreated : 8-12-2026 09:14:22
Message     : SMB1 access
              Client Address: 10.10.25.44
              Guidance:
              This event indicates that a client attempted to access the server using SMB1.

PS C:\> Get-SmbServerConfiguration | Select-Object EnableSMB1Protocol, EnableSMB2Protocol, AuditSmb1Access

EnableSMB1Protocol EnableSMB2Protocol AuditSmb1Access
------------------ ------------------ ---------------
             False               True           False
```

## Veelvoorkomende fouten

- **Scan-to-folder op printers stopt met werken:** Oudere MFPs ondersteunen standaard alleen SMBv1. Werk eerst de printerfirmware bij om SMBv2/v3 te activeren of schakel over naar SMTP/SFTP voordat je SMBv1 blokkeert.
- **Alleen de server uitschakelen en de SMBv1-client vergeten:** Met `Set-SmbServerConfiguration` schakel je alleen inkomend SMBv1 uit. Verwijder `FS-SMB1` volledig zodat ook de uitgaande SMBv1-clientdriver (`mrxsmb10`) verdwijnt.
- **Geen herstart na `Uninstall-WindowsFeature`:** De bestanden en drivers van `FS-SMB1` worden pas definitief verwijderd na een herstart; controleer altijd `RestartNeeded` in de uitvoer.
- **Te korte auditperiode:** Sommige back-up- of boekhoudkoppelingen draaien alleen aan het einde van de week of maand. Auditeer lang genoeg om incidentele taken niet te missen.

## Controle achteraf

Controleer na de herstart of SMBv1 volledig is uitgeschakeld en dat actieve SMB-sessies uitsluitend dialect 3.x of 2.x gebruiken.

```powershell safe
Get-SmbServerConfiguration | Select-Object EnableSMB1Protocol, EnableSMB2Protocol
Get-WindowsFeature -Name FS-SMB1 | Select-Object Name, InstallState
Get-SmbSession | Group-Object Dialect | Select-Object Name, Count
```

Controleer dat `EnableSMB1Protocol` op `False` staat, `InstallState` op `Available` (of `Removed`) en dat in de sessietabel alleen dialecten `2.x` of `3.x` voorkomen.
---
id: wsrv-smb-continuous-availability-ca
title: SMB Continuous Availability (CA) op een Scale-Out File Server (SOFS) inrichten
category: windows-server
subcategory: Bestandsservers & SMB
description: Richt een Scale-Out File Server met SMB Continuous Availability in zodat Hyper-V- en SQL-workloads transparante failover zonder sessieonderbreking behouden.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, SMB, Failover Clustering, SOFS]
tags: [sofs, scale-out file server, continuous availability, smb ca, failover cluster, csv, smb witness, hyper-v, high availability]
wp: [B1-K2-W1, P2-K2-W1]
related: [windows-server-smb-multichannel-direct-tuning, windows-server-smb-encryptie-per-share-afdwingen, wsrv-mpio-multipath-io-iscsi, wsrv-refs-versus-ntfs-keuze]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard bestandsserver-failover in een Windows Failover Cluster verbreekt bij een nodewissel kortstondig openstaande bestandshandles. Voor applicatieservers zoals Hyper-V (VHDX-bestanden over SMB) en Microsoft SQL Server (databases over SMB) leidt zo'n onderbreking direct tot vastlopende VM's of corrupte transacties. SMB Continuous Availability (CA) op een Scale-Out File Server (SOFS) lost dit op met persistente handles en de SMB Witness Service.

Een SOFS werkt actief-actief bovenop Cluster Shared Volumes (CSV). Alle clusternodes bieden dezelfde shares aan via één geclusterde netwerknaam. Valt een node uit of start je onderhoud, dan verplaatst de SMB Witness Service de SMB-client binnen enkele seconden transparant naar een andere gezonde node zonder I/O-fouten richting de applicatie.

| Eigenschap | General-Use File Server | Scale-Out File Server (SOFS) |
| --- | --- | --- |
| Clusterarchitectuur | Actief-passief | Actief-actief op alle nodes |
| Onderliggende opslag | Geclusterde schijf (NTFS/ReFS) | Cluster Shared Volume (CSV) |
| SMB Continuous Availability | Ondersteund (met korte onderbreking bij disk-move) | Volledig geoptimaliseerd met SMB Witness |
| Aanbevolen workload | Gebruikersdata, afdelingsshares, kleine bestanden | Hyper-V VM-opslag, SQL Server, VDI-profielen |

## Stappenplan

Controleer eerst de status van het Failover Cluster, de beschikbare Cluster Shared Volumes en of de SOFS-rol al bestaat.

```powershell safe
Import-Module FailoverClusters
Get-ClusterNode | Select-Object Name, State
Get-ClusterSharedVolume | Select-Object Name, State, @{Name='Path';Expression={$_.SharedVolumeInfo.FriendlyVolumeName}}
Get-ClusterGroup | Where-Object { $_.GroupType -eq "ScaleOutFileServer" }
```

Maak de Scale-Out File Server-rol aan in het cluster (indien nog niet aanwezig), maak een doelmap op de CSV en richt een Continuously Available SMB-share in. Gebruik bij Hyper-V-opslag computeraccounts (zoals `CONTOSO\SRV-HV01$`) voor zowel share- als NTFS-rechten.

```powershell change admin
# SOFS-rol toevoegen aan het bestaande Failover Cluster
Add-ClusterScaleOutFileServerRole -Name "SOFS-APP01"

# Doelmap aanmaken op het Cluster Shared Volume
$sharePad = "C:\ClusterStorage\Volume1\HyperV-VMs"
New-Item -Path $sharePad -ItemType Directory -Force | Out-Null

# Continuously Available SMB-share aanmaken met versleuteling
New-SmbShare -Name "HyperV-VMs" `
    -Path $sharePad `
    -ScopeName "SOFS-APP01" `
    -FullAccess "CONTOSO\Domain Admins", "CONTOSO\SRV-HV01$", "CONTOSO\SRV-HV02$" `
    -ContinuouslyAvailable $true `
    -EncryptData $true `
    -CachingMode None
```

Pas indien nodig de NTFS-machtigingen op de CSV-map aan zodat de Hyper-V-hosts overeenkomstige rechten hebben, en test daarna vanaf een client of de verbinding als `ContinuouslyAvailable` wordt opgebouwd.

```powershell safe
Get-SmbShare -ScopeName "SOFS-APP01" -Name "HyperV-VMs" |
    Select-Object Name, ScopeName, Path, ContinuouslyAvailable, EncryptData, CachingMode
```

## Voorbeeld

Onderstaande uitvoer toont de geconfigureerde CA-share op de SOFS en een geregistreerde SMB Witness-client op clusternode `SRV-FS01.contoso.local`.

```text output
PS C:\> Get-SmbShare -ScopeName "SOFS-APP01" | Select-Object Name, ScopeName, ContinuouslyAvailable, EncryptData

Name       ScopeName  ContinuouslyAvailable EncryptData
----       ---------  --------------------- -----------
HyperV-VMs SOFS-APP01                  True        True

PS C:\> Get-SmbWitnessClient | Select-Object ClientName, WitnessNodeName, FileServerNodeName, State

ClientName   WitnessNodeName FileServerNodeName State
----------   --------------- ------------------ -----
SRV-HV01     SRV-FS02        SRV-FS01           RequestedNotifications
```

## Veelvoorkomende fouten

- **SOFS gebruiken voor standaard gebruikersshares (Information Worker):** Door het actief-actief CSV-ontwerp veroorzaken veel kleine metadata-operaties (zoals openen/sluiten van duizenden Office-bestanden) extra CSV-coördinatie en lagere prestaties. Gebruik voor gebruikersshares een General-Use File Server.
- **`-ScopeName` vergeten bij `New-SmbShare`:** Zonder expliciete `-ScopeName` van de SOFS-rol wordt een lokale share op één node aangemaakt in plaats van een geclusterde CA-share.
- **Ontbrekende computeraccount-rechten bij Hyper-V:** Hyper-V-hosts benaderen VHDX-bestanden onder hun machineaccount (`DOMAIN\HOST$`). Als alleen beheerdersaccounts rechten hebben, mislukt het aanmaken of starten van VM's met `Access Denied`.
- **SMB Witness-verkeer geblokkeerd door firewall:** De SMB Witness Service gebruikt RPC over het clusternetwerk. Zorg dat de ingebouwde firewallregels voor `File and Printer Sharing` en `SMB Witness` actief zijn op alle clusternodes.

## Controle achteraf

Controleer op de clusternodes de status van de SOFS-rol, de CA-share-instellingen en eventuele SMB Witness-registraties.

```powershell safe
Get-ClusterResource | Where-Object { $_.ResourceType -eq "Scale Out File Server" } | Select-Object Name, State, OwnerNode
Get-SmbShare -ScopeName "SOFS-APP01" | Select-Object Name, Path, ContinuouslyAvailable, EncryptData
Get-SmbWitnessClient | Select-Object ClientName, FileServerNodeName, WitnessNodeName, State
```

Verifieer dat de SOFS-resource `Online` is, `ContinuouslyAvailable` op `True` staat en dat verbonden Hyper-V- of SQL-clients op een andere `WitnessNodeName` dan `FileServerNodeName` zijn geregistreerd.
---
id: wsrv-refs-versus-ntfs-keuze
title: ReFS versus NTFS op Windows Server: block cloning, integrity streams en toepassingsgebieden
category: windows-server
subcategory: Opslag & Bestandssystemen
description: Vergelijk ReFS en NTFS op Windows Server en configureer ReFS-functies zoals block cloning en integrity streams voor de juiste serverworkloads.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, ReFS, NTFS, Opslag]
tags: [refs, ntfs, block cloning, integrity streams, bestandssysteem, hyper-v, backup, fsutil, format-volume]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-storage-spaces-dedup, wsrv-storage-spaces-tiering-ssd-hdd, wsrv-smb-continuous-availability-ca, wsrv-ntfs-long-paths-en-icacls-herstel]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het inrichten van opslagvolumes op Windows Server kies je tussen het bewezen NTFS-bestandssysteem en het moderne Resilient File System (ReFS). Beide hebben duidelijke sterke en zwakke punten. ReFS is ontworpen voor hoge schaalbaarheid, snelle metadata-operaties zoals block cloning (ideaal voor Hyper-V-checkpoints en synthetische back-ups) en automatische detectie en herstel van stille datacorruptie (bit rot) via integrity streams.

NTFS blijft echter verplicht voor het Windows-opstartvolume (`C:`) en onmisbaar voor klassieke bestandsservers die afhankelijk zijn van NTFS-specifieke functies zoals EFS-encryptie, schijfquota per gebruiker of korte 8.3-bestandsnamen. Een weloverwogen keuze per volume voorkomt prestatieproblemen en migraties achteraf.

| Kenmerk | NTFS | ReFS |
| --- | --- | --- |
| Windows-opstartvolume (`C:`) | Ondersteund (verplicht) | Niet ondersteund |
| Block cloning (snelle VHDX/back-up merge) | Niet ondersteund | Ondersteund (sterke versnelling) |
| Integrity streams (checksums op data) | Niet ondersteund | Ondersteund (automatisch herstel bij Mirror/Parity) |
| Maximale volumegrootte | Tot 8 PB (afhankelijk van clustergrootte) | Tot 35 PB |
| Data Deduplication | Ondersteund | Ondersteund (vanaf Windows Server 2019/2022) |
| EFS, schijfquota, object-ID's | Ondersteund | Niet ondersteund |
| Aanbevolen gebruik | OS-schijf, algemene fileservers, FSRM-quota | Hyper-V-opslag, back-uprepositories, grote data-archieven |

## Stappenplan

Inspecteer eerst de bestaande volumes, hun bestandssysteem en de ingestelde clustergrootte (`AllocationUnitSize`).

```powershell safe
Get-Volume | Where-Object { $_.DriveLetter } |
    Select-Object DriveLetter, FileSystemLabel, FileSystem, AllocationUnitSize,
        @{Name='SizeGB';Expression={[math]::Round($_.Size / 1GB, 1)}},
        @{Name='FreeGB';Expression={[math]::Round($_.SizeRemaining / 1GB, 1)}}
```

Formatteer een nieuwe lege datapartitie als ReFS met een 64 KB clustergrootte (aanbevolen voor Hyper-V en back-uprepositories). Pas de schijfletter aan naar een lege datapartitie — dit commando wist alle gegevens op het doelvolume.

```powershell danger admin
# Voorbeeld op een lege datapartitie E: (wist alle data op E:)
Format-Volume -DriveLetter "E" `
    -FileSystem ReFS `
    -AllocationUnitSize 65536 `
    -NewFileSystemLabel "Backup-ReFS" `
    -SetIntegrityStreams $false `
    -Confirm:$false
```

Schakel integrity streams gericht in op mappen met statische archiefdata (voor actieve VHDX-bestanden laat je integrity streams op bestandniveau meestal uit vanwege copy-on-write-fragmentatie, terwijl metadata op ReFS altijd standaard checksummed blijft).

```powershell change admin
New-Item -Path "E:\Archief" -ItemType Directory -Force | Out-Null

# Integrity streams inschakelen en afdwingen voor archiefmap
Set-FileIntegrity -FileName "E:\Archief" -Enable $true -Enforce $true

# Status controleren
Get-FileIntegrity -FileName "E:\Archief"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont de ReFS-eigenschappen via `fsutil` en de geactiveerde integrity streams op de archiefmap.

```text output
PS C:\> fsutil fsinfo refsinfo E:
REFS Volume Serial Number :       0x4c1a9f221a9f0c81
REFS Version   :                  3.7
Number Sectors :                  0x0000000010000000
Total Clusters :                  0x0000000000200000
Free Clusters  :                  0x00000000001fa410
Bytes Per Sector  :               512
Bytes Per Physical Sector :       4096
Bytes Per Cluster :               65536
Checksum Type:                    CHECKSUM_TYPE_CRC64

PS C:\> Get-FileIntegrity -FileName "E:\Archief"

FileName   Enabled Enforced
--------   ------- --------
E:\Archief    True     True
```

## Veelvoorkomende fouten

- **4 KB clustergrootte gebruiken voor back-uprepositories op ReFS:** Back-upsoftware zoals Veeam gebruikt Fast Clone (block cloning) het meest efficiënt bij een 64 KB clustergrootte. Een 4 KB-indeling verhoogt het geheugengebruik en verlaagt de prestaties bij grote bestanden.
- **Integrity streams inschakelen op enkelvoudige schijven zonder redundantie:** Zonder Storage Spaces Mirror/Parity kan ReFS corruptie wel detecteren, maar niet automatisch repareren; het bestand wordt dan ontoegankelijk om corrupte data te blokkeren.
- **ReFS kiezen terwijl FSRM-quota of EFS vereist zijn:** Op ReFS werken klassieke NTFS-schijfquota en EFS niet. Controleer vooraf alle applicatie- en bestandsserververeisten voordat je formatteert.
- **ReFS-volume verplaatsen naar oudere Windows-versie:** Een nieuwer ReFS-versienummer (bijvoorbeeld van Windows Server 2025) kan niet altijd worden gekoppeld aan een oudere Windows Server-versie. Houd rekening met versiecompatibiliteit bij SAN-migraties.

## Controle achteraf

Controleer de bestandssysteemversie, clustergrootte en integriteitsinstellingen van het ReFS-volume met read-only commando's.

```powershell safe
Get-Volume -DriveLetter "E" | Select-Object DriveLetter, FileSystem, AllocationUnitSize, HealthStatus
Get-FileIntegrity -FileName "E:\Archief"
fsutil fsinfo refsinfo E:
```

Controleer dat `FileSystem` op `ReFS` staat, `AllocationUnitSize` overeenkomt met `65536` (64 KB), `HealthStatus` op `Healthy` staat en `Enabled` op `True` voor mappen waar integrity streams gewenst zijn.
---
id: wsrv-storage-spaces-tiering-ssd-hdd
title: Storage Spaces met SSD/HDD Storage Tiers en write-back cache configureren
category: windows-server
subcategory: Opslag & Bestandssystemen
description: Combineer snelle SSD's en grote HDD's in een Windows Storage Spaces-pool met automatische Storage Tiers en write-back cache.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Storage Spaces, Opslag]
tags: [storage spaces, storage tiers, ssd, hdd, write-back cache, new-storagepool, new-virtualdisk, optimize-volume, pinning]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-storage-spaces-dedup, wsrv-refs-versus-ntfs-keuze, wsrv-mpio-multipath-io-iscsi, windows-server-shadow-copies-vss-herstel]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Storage Tiers in Windows Storage Spaces combineer je de hoge IOPS van SSD's met de lage kosten per terabyte van traditionele HDD's binnen één logisch volume. Windows analyseert voortdurend welke datablokken het vaakst worden benaderd ("hot data") en verplaatst die automatisch naar de SSD-laag, terwijl minder gebruikte gegevens ("cold data") naar de HDD-laag schuiven.

Daarnaast vangt een write-back cache op de SSD-laag plotselinge pieken in willekeurige schrijfacties op, zodat applicaties en gebruikers geen vertraging merken tijdens piekbelasting. Je kunt bovendien specifieke kritieke bestanden (zoals een VHDX-opstartschijf) vastpinnen op de SSD-laag met `Set-FileStorageTier`.

| Component | Functie in Storage Spaces | Minimale aanbeveling (Mirror) |
| --- | --- | --- |
| SSD-tier | Hoge IOPS voor hot data en write-back cache | Minimaal 2 identieke SSD's (2-way Mirror) |
| HDD-tier | Grote capaciteit voor cold data | Minimaal 2 identieke HDD's (2-way Mirror) |
| Write-Back Cache | Vangt willekeurige schrijfpieken op in SSD-laag | 1 GB tot 10 GB (afhankelijk van workload) |
| Geplande taak `Storage Tiers Optimization` | Verplaatst dagelijks hot/cold blokken tussen tiers | Standaard actief om 01:00 uur |

## Stappenplan

Controleer eerst welke fysieke schijven beschikbaar zijn voor een pool en of het `MediaType` correct als `SSD` of `HDD` wordt herkend.

```powershell safe
Get-PhysicalDisk -CanPool $true |
    Select-Object FriendlyName, SerialNumber, MediaType, BusType, OperationalStatus,
        @{Name='SizeGB';Expression={[math]::Round($_.Size / 1GB, 1)}}
```

Staat een schijf op `Unspecified`, stel het mediatype dan eerst handmatig in voordat je de pool aanmaakt. Maak daarna de Storage Pool, de SSD- en HDD-tiers en de getierde Virtual Disk aan met een write-back cache van 4 GB.

```powershell change admin
# Alleen nodig als een schijf MediaType 'Unspecified' heeft:
# Set-PhysicalDisk -FriendlyName "PhysicalDisk2" -MediaType SSD

$subsystem = (Get-StorageSubSystem -FriendlyName "Windows Storage*").FriendlyName
$schijven  = Get-PhysicalDisk -CanPool $true | Where-Object { $_.MediaType -in @("SSD", "HDD") }

# 1. Storage Pool aanmaken
New-StoragePool -FriendlyName "Pool-Tiered01" `
    -StorageSubSystemFriendlyName $subsystem `
    -PhysicalDisks $schijven

# 2. Storage Tiers definiëren
$ssdTier = New-StorageTier -StoragePoolFriendlyName "Pool-Tiered01" -FriendlyName "SSD_Tier" -MediaType SSD
$hddTier = New-StorageTier -StoragePoolFriendlyName "Pool-Tiered01" -FriendlyName "HDD_Tier" -MediaType HDD

# 3. Getierde Virtual Disk aanmaken met Mirror en 4 GB write-back cache
New-VirtualDisk -StoragePoolFriendlyName "Pool-Tiered01" `
    -FriendlyName "VD-Data01" `
    -StorageTiers @($ssdTier, $hddTier) `
    -StorageTierSizes @(200GB, 1800GB) `
    -ResiliencySettingName Mirror `
    -WriteCacheSize 4GB
```

Initialiseer de nieuwe virtuele schijf, maak een partitie en formatteer het volume (bijvoorbeeld als `F:`). Pin optioneel een kritiek bestand vast op de SSD-laag en start direct een optimalisatie.

```powershell change admin
Get-VirtualDisk -FriendlyName "VD-Data01" |
    Get-Disk |
    Initialize-Disk -PartitionStyle GPT -PassThru |
    New-Partition -DriveLetter "F" -UseMaximumSize |
    Format-Volume -FileSystem NTFS -NewFileSystemLabel "TieredData" -Confirm:$false

# Optioneel: kritiek bestand vastpinnen op de SSD-tier
# Set-FileStorageTier -FilePath "F:\VMs\DC01.vhdx" -DesiredStorageTierFriendlyName "VD-Data01-SSD_Tier"
# Optimize-Volume -DriveLetter "F" -TierOptimize -Verbose
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont de aangemaakte virtuele schijf met write-back cache en de bijbehorende SSD- en HDD-tiers.

```text output
PS C:\> Get-VirtualDisk -FriendlyName "VD-Data01" | Select-Object FriendlyName, ResiliencySettingName, HealthStatus, Size, WriteCacheSize

FriendlyName ResiliencySettingName HealthStatus          Size WriteCacheSize
------------ --------------------- ------------          ---- --------------
VD-Data01    Mirror                Healthy      2147483648000     4294967296

PS C:\> Get-StorageTier | Where-Object { $_.FriendlyName -like "VD-Data01*" } | Select-Object FriendlyName, MediaType, Size

FriendlyName       MediaType          Size
------------       ---------          ----
VD-Data01-SSD_Tier SSD        214748364800
VD-Data01-HDD_Tier HDD       1932735283200
```

## Veelvoorkomende fouten

- **Schijven herkend als `MediaType = Unspecified`:** Sommige RAID-controllers in HBA-modus geven het mediatype niet door. Storage Tiers werken pas wanneer je de schijven expliciet als `SSD` of `HDD` markeert met `Set-PhysicalDisk`.
- **Te weinig vrije ruimte op SSD-tier voor write-back cache:** Als je de volledige capaciteit van de SSD-schijven toewijst aan `-StorageTierSizes`, mislukt het aanmaken van de write-back cache. Reserveer altijd extra ruimte op de SSD-laag.
- **Hardware-RAID combineren met Storage Spaces:** Storage Spaces verwacht rechtstreekse toegang tot fysieke schijven via een JBOD/HBA-controller. Virtuele schijven achter een hardware-RAID-controller veroorzaken cachingconflicten en onbetrouwbare foutdetectie.
- **Vergeten dat tier-verplaatsing niet realtime is:** Datablokken verhuizen pas tijdens de geplande taak `Storage Tiers Optimization` (of handmatig via `Optimize-Volume -TierOptimize`), niet direct op het moment van schrijven.

## Controle achteraf

Controleer de gezondheid van de Storage Pool, de virtuele schijf, de tiers en de geplande optimalisatietaak.

```powershell safe
Get-StoragePool -FriendlyName "Pool-Tiered01" | Select-Object FriendlyName, HealthStatus, OperationalStatus, Size, AllocatedSize
Get-VirtualDisk -FriendlyName "VD-Data01" | Select-Object FriendlyName, HealthStatus, OperationalStatus, WriteCacheSize
Get-ScheduledTask -TaskName "Storage Tiers Optimization" | Select-Object TaskName, State
```

Controleer dat zowel de pool als de virtuele schijf `HealthStatus : Healthy` en `OperationalStatus : OK` rapporteren en dat `Storage Tiers Optimization` op `Ready` staat.
---
id: wsrv-mpio-multipath-io-iscsi
title: Multipath I/O (MPIO) inschakelen en load-balancing-beleid instellen voor iSCSI-opslag
category: windows-server
subcategory: Opslag & Bestandssystemen
description: Installeer Multipath I/O op Windows Server, claim iSCSI-schijven automatisch en configureer Round Robin load-balancing voor redundante SAN-paden.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, MPIO, iSCSI, SAN]
tags: [mpio, multipath io, iscsi, round robin, load balancing, mpclaim, san, failover, opslag]
wp: [B1-K2-W1, P2-K2-W1]
related: [windows-server-iscsi-target-initiator, wsrv-smb-continuous-availability-ca, wsrv-storage-spaces-tiering-ssd-hdd, wsrv-refs-versus-ntfs-keuze]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows Server via meerdere netwerkinterfaces verbinding maakt met een iSCSI SAN, verschijnt elke LUN zonder Multipath I/O (MPIO) als meerdere identieke schijven in Schijfbeheer. Dat leidt tot conflicten en biedt geen automatische failover. Met MPIO en de Microsoft Device Specific Module (MSDSM) bundelt Windows alle fysieke paden tot één enkele logische schijf met automatische pad-failover en bandbreedteverdeling.

Door het juiste load-balancing-beleid te kiezen — meestal Round Robin (`RR`) voor actief-actief SAN-arrays — verdeelt de server I/O-verzoeken gelijkmatig over beide iSCSI-subnetten. Valt een switch, netwerkkaart of SAN-controller uit, dan schakelt MPIO zonder merkbare onderbreking over op het overgebleven pad.

| MPIO-beleid | Code (`Set-MSDSMGlobalDefaultLoadBalancePolicy`) | Werking | Geschikt voor |
| --- | --- | --- | --- |
| Fail Over Only | `FOO` | Eén actief pad, overige paden stand-by | Actief-passief SAN of eenvoudige failover |
| Round Robin | `RR` | Verdeelt I/O gelijkmatig over alle actieve paden | Actief-actief iSCSI SAN (meest gekozen) |
| Round Robin with Subset | `RRWS` | Round Robin over actieve paden, stand-by als back-up | ALUA-arrays met geoptimaliseerde paden |
| Least Queue Depth | `LQD` | Kiest pad met minste openstaande I/O-verzoeken | Wisselende belasting over ongelijke paden |

## Stappenplan

Controleer eerst of de Windows-functie `Multipath-IO` is geïnstalleerd en welke iSCSI-sessies momenteel actief zijn.

```powershell safe
Get-WindowsFeature -Name Multipath-IO | Select-Object Name, InstallState
Get-IscsiSession | Select-Object TargetNodeAddress, InitiatorPortalAddress, TargetPortalAddress, IsConnected, IsMultipathEnabled
```

Installeer MPIO, schakel automatische claim voor iSCSI-schijven in en stel het standaard load-balancing-beleid in op Round Robin (`RR`). Na het inschakelen van de iSCSI-claim is een herstart vereist voordat bestaande schijven onder MPIO vallen.

```powershell change admin
# MPIO-functie installeren
Install-WindowsFeature -Name Multipath-IO

# Automatisch claimen van iSCSI-apparaten inschakelen
Enable-MSDSMAutomaticClaim -BusType iSCSI

# Standaard load-balancing-beleid instellen op Round Robin
Set-MSDSMGlobalDefaultLoadBalancePolicy -Policy RR
```

Herstart de server in een onderhoudsvenster en verbind daarna het iSCSI-doel via beide gescheiden iSCSI-netwerkinterfaces met `-IsMultipathEnabled $true`. Vervang de IQN en IP-adressen door die van jouw omgeving.

```powershell change admin
$targetIqn = "iqn.1991-05.com.microsoft:san01-lun01-target"

# Pad 1 via iSCSI-subnet A
Connect-IscsiTarget -NodeAddress $targetIqn `
    -InitiatorPortalAddress "10.20.1.11" `
    -TargetPortalAddress "10.20.1.50" `
    -IsMultipathEnabled $true `
    -IsPersistent $true

# Pad 2 via iSCSI-subnet B
Connect-IscsiTarget -NodeAddress $targetIqn `
    -InitiatorPortalAddress "10.20.2.11" `
    -TargetPortalAddress "10.20.2.50" `
    -IsMultipathEnabled $true `
    -IsPersistent $true
```

## Voorbeeld

Onderstaande uitvoer op `SRV-HV01.contoso.local` toont via `mpclaim` een MPIO-schijf met twee actieve paden en het ingestelde Round Robin-beleid.

```text output
PS C:\> mpclaim -s -d

For more information about a particular disk, use 'mpclaim -s -d #' where # is the MPIO disk number.

MPIO Disk    System Disk  LB Policy    DSM Name
-------------------------------------------------------------------------------
MPIO Disk0   Disk 2       RR           Microsoft DSM

PS C:\> mpclaim -s -d 0

MPIO Disk0: 02 Paths, Round Robin, Implicit Only
        SN: 60003FF44DC75ADC873041A900000001
        Supported Load Balance Policies: FOO RR RRWS LQD WP LB

    Path 0000000077030000  Optimized  Active/Optimized   Weight: 0
    Path 0000000077030001  Optimized  Active/Optimized   Weight: 0
```

## Veelvoorkomende fouten

- **Beide iSCSI-paden in hetzelfde subnet zonder MPIO-scheiding:** Als beide netwerkkaarten in hetzelfde IP-subnet zitten, kiest de Windows-routingtabel vaak één interface voor uitgaand verkeer. Gebruik twee aparte VLAN's/subnetten zonder default gateway op de iSCSI-NIC's.
- **MPIO niet geactiveerd vóór het verbinden van de tweede sessie:** Zonder MPIO ziet Windows dezelfde LUN tweemaal, wat kan leiden tot een offline schijf met handtekeningconflict. Installeer en herstart altijd eerst met MPIO voordat je extra paden koppelt.
- **Verkeerde keuze tussen NIC Teaming en MPIO:** Microsoft ondersteunt geen NIC Teaming (LBFO/SET) voor iSCSI-verkeer; gebruik in plaats daarvan altijd MPIO met losse, onafhankelijke netwerkinterfaces.
- **Vergeten `-IsPersistent $true` in te stellen:** Zonder persistente sessie komen de iSCSI-paden na een serverherstart niet automatisch terug.

## Controle achteraf

Controleer de MPIO-instellingen, het load-balancing-beleid en het aantal actieve paden per schijf.

```powershell safe
Get-MSDSMAutomaticClaimSettings
Get-MSDSMGlobalDefaultLoadBalancePolicy
mpclaim -s -d
Get-IscsiSession | Select-Object TargetNodeAddress, InitiatorPortalAddress, TargetPortalAddress, IsConnected, IsPersistent
```

Controleer dat `iSCSI` op `True` staat bij de claim-instellingen, het beleid op `RR` staat en dat `mpclaim -s -d` elke SAN-LUN exact één keer weergeeft met het verwachte aantal actieve paden.
---
id: wsrv-work-folders-fileserver-sync
title: Work Folders op Windows Server inrichten voor veilige bestandssynchronisatie
category: windows-server
subcategory: Bestandsservers & SMB
description: Installeer en configureer Work Folders met HTTPS en afgedwongen apparaatbeveiliging op Windows Server voor gecontroleerde bestandssynchronisatie naar werkstations.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Work Folders, HTTPS, Bestandsservers]
tags: [work folders, sync share, fs-syncshareservice, bestandssynchronisatie, https, encryptie, netsh sslcert, new-syncshare]
wp: [B1-K2-W1, P2-K1-W2]
related: [fileserver-agdlp-smbshare, windows-server-fsrm-quota-file-screening, wsrv-smb-over-quic-configureren, windows-server-shadow-copies-vss-herstel]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Work Folders is een ingebouwde Windows Server-rol waarmee gebruikers hun werkbestanden op Windows-apparaten automatisch en veilig synchroniseren met een centrale on-premises bestandsserver over HTTPS (TCP-poort 443). Organisaties die bedrijfsdata strikt in eigen beheer willen houden — bijvoorbeeld om compliance-redenen — krijgen zo een alternatief voor publieke clouddiensten zonder complexe VPN-configuraties.

Omdat Work Folders op een gewone NTFS-map op de bestandsserver draait, blijft het volledig compatibel met bestaande beheerfuncties zoals FSRM-quota, File Screening, Volume Shadow Copies (VSS) en centrale back-ups. Daarnaast kun je op de Sync Share beleid afdwingen zoals lokale versleuteling van gesynchroniseerde bestanden en automatische schermvergrendeling op clientapparaten.

| Onderdeel | Functie | Configuratiemethode |
| --- | --- | --- |
| Rol `FS-SyncShareService` | Biedt de Work Folders-synchronisatieservice | `Install-WindowsFeature` |
| Sync Share | Bepaalt opslagpad, doelgroep en clientbeveiliging | `New-SyncShare` |
| HTTPS-certificaatbinding | Versleutelt synchronisatieverkeer op poort 443 | `netsh http add sslcert` |
| DNS-record `workfolders.<domein>` | Automatische serverdetectie op clients | DNS A/CNAME-record |

## Stappenplan

Controleer eerst of de rol `FS-SyncShareService` al aanwezig is en controleer het SSL-certificaat in `Cert:\LocalMachine\My` voor de FQDN (bijvoorbeeld `workfolders.contoso.com`).

```powershell safe
Get-WindowsFeature -Name FS-SyncShareService | Select-Object Name, InstallState
Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.HasPrivateKey -eq $true } |
    Select-Object Subject, Thumbprint, NotAfter
```

Installeer de Work Folders-rol, maak de hoofdmap aan en configureer een nieuwe Sync Share met verplichte versleuteling en automatische schermvergrendeling voor de beveiligingsgroep `CONTOSO\WorkFolders-Users`.

```powershell change admin
# Work Folders-rol installeren
Install-WindowsFeature -Name FS-SyncShareService -IncludeManagementTools

# Opslagmap aanmaken op NTFS-datavolume
New-Item -Path "E:\WorkFolders" -ItemType Directory -Force | Out-Null

# Sync Share aanmaken met beveiligingsbeleid
New-SyncShare -Name "WorkFolders-Data" `
    -Path "E:\WorkFolders" `
    -User "CONTOSO\WorkFolders-Users" `
    -RequireEncryption $true `
    -RequirePasswordAutoLock $true
```

Koppel het TLS-certificaat aan poort 443 met de vaste Work Folders-applicatie-GUID. Vervang `<CERT_THUMBPRINT>` door de thumbprint zonder spaties van jouw servercertificaat.

```cmd admin
netsh http add sslcert ipport=0.0.0.0:443 certhash=<CERT_THUMBPRINT> appid={CE66697B-3AA0-49D1-BDBD-A25C8359FD5D}
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont de actieve Sync Share-configuratie en de SSL-binding op poort 443.

```text output
PS C:\> Get-SyncShare | Select-Object Name, Path, Enabled, RequireEncryption, RequirePasswordAutoLock

Name             Path           Enabled RequireEncryption RequirePasswordAutoLock
----             ----           ------- ----------------- -----------------------
WorkFolders-Data E:\WorkFolders    True              True                    True

PS C:\> Get-SyncServerSetting | Select-Object MinimumChangeDetectionMins, EnableSsl

MinimumChangeDetectionMins EnableSsl
-------------------------- ---------
                        10      True
```

## Veelvoorkomende fouten

- **Poort 443-conflict met IIS op dezelfde server:** Work Folders gebruikt `HTTP.SYS` op poort 443. Als IIS op dezelfde server al een HTTPS-binding op `0.0.0.0:443` heeft, mislukt `netsh http add sslcert`. Gebruik een aparte bestandsserver of bind IIS en Work Folders op verschillende IP-adressen.
- **Ontbrekend DNS-record `workfolders.<domein>`:** Wanneer gebruikers hun e-mailadres opgeven in de Work Folders-client, zoekt Windows automatisch naar `https://workfolders.<domein>`. Maak dit DNS-record aan en neem de naam op in het SAN-veld van het certificaat.
- **Te grote bestandsgroottes of geen quota ingesteld:** Zonder FSRM-quota kunnen gebruikers grote mediabestanden synchroniseren en het datavolume vullen. Koppel direct een FSRM-quotasjabloon op `E:\WorkFolders`.
- **Rechten op de hoofdmap handmatig verbroken:** `New-SyncShare` stelt specifieke NTFS-rechten in zodat gebruikers alleen hun eigen submap kunnen openen. Overschrijf de rechten op `E:\WorkFolders` achteraf niet zomaar met `Everyone: Full Control`.

## Controle achteraf

Verifieer de Sync Share, de HTTPS-certificaatbinding en de synchronisatiestatus van verbonden gebruikers.

```powershell safe
Get-SyncShare | Format-List Name, Path, Enabled, User, RequireEncryption, RequirePasswordAutoLock
netsh http show sslcert ipport=0.0.0.0:443
Get-SyncUserStatus -SyncShare "WorkFolders-Data" -ErrorAction SilentlyContinue
```

Controleer dat `Enabled` op `True` staat, dat de juiste `Certificate Hash` aan `0.0.0.0:443` is gekoppeld en dat testgebruikers na koppeling zonder fouten in `Get-SyncUserStatus` verschijnen.
---
id: wsrv-dfsn-target-priority-referral
title: DFS Namespaces Target Priority, Referral Cache en Site-Costing afstemmen
category: windows-server
subcategory: Bestandsservers & SMB
description: Stem DFS Namespaces af met Target Priority, Site-Costing en Referral Cache TTL zodat clients altijd de dichtstbijzijnde en snelste bestandsserver benaderen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, DFS Namespaces, Active Directory Sites]
tags: [dfsn, dfs namespaces, target priority, referral cache, site costing, target failback, dfsutil, set-dfsnfoldertarget, active directory sites]
wp: [B1-K2-W1, P2-K2-W1]
related: [dfs-namespaces-en-replicatie, fileserver-agdlp-smbshare, windows-server-smb-multichannel-direct-tuning, wsrv-smb-continuous-availability-ca]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een omgeving met meerdere vestigingen en DFS-replicatie kunnen gebruikers ongemerkt bestanden openen vanaf een bestandsserver op een andere locatie als de DFS-verwijzingen (referrals) niet goed zijn afgestemd. Dat zorgt voor trage laadtijden over WAN-verbindingen en onnodige belasting op de verkeerde server.

Met DFS Namespaces (DFSN) stuur je dit gedrag nauwkeurig via drie instellingen: Site-Costing (kiest op basis van Active Directory Site Link-kosten de goedkoopste locatie), Target Priority (geeft specifieke servers voorrang als primair of uitwijkdoel) en de Referral Cache Time-To-Live (TTL), die bepaalt hoe lang een client een ontvangen serverlijst onthoudt voordat deze wordt ververst.

| Instelling | Waarde / Optie | Effect op clientverkeer |
| --- | --- | --- |
| `EnableSiteCosting` | `$true` | Sorteert doelen buiten de eigen AD-site op laagste AD Site Link-kost |
| `EnableTargetFailback` | `$true` | Laat client automatisch terugkeren naar lokale server na herstel |
| `ReferralPriorityClass` | `GlobalHigh`, `SiteCostHigh`, `SiteCostNormal`, `SiteCostLow`, `GlobalLow` | Dwingt vaste voorkeur of uitwijkrol af, ongeacht of binnen site-kosten |
| `TimeToLiveSec` | Standaard `300` (root) / `1800` (folder) | Bepaalt geldigheidsduur van de referral in de clientcache |

## Stappenplan

Controleer eerst de huidige instellingen van de DFS-root en de geconfigureerde folder targets inclusief hun prioriteit.

```powershell safe
Get-DfsnRoot -Path "\\contoso.local\Data" |
    Select-Object Path, Type, State, TimeToLiveSec, EnableSiteCosting, EnableInsiteReferrals, EnableTargetFailback

Get-DfsnFolderTarget -Path "\\contoso.local\Data\Projecten" |
    Select-Object Path, TargetPath, State, ReferralPriorityClass, ReferralPriorityRank
```

Schakel Site-Costing en Target Failback in op de DFS-namespace en stel de juiste Target Priority in op de folder targets: `SRV-FS01` als primaire server (`GlobalHigh`) en `SRV-FS02` als uitwijkserver (`GlobalLow`), of gebruik `SiteCostNormal` als elke vestiging lokaal moet werken.

```powershell change admin
# Site-Costing en automatische failback activeren op de namespace-root
Set-DfsnRoot -Path "\\contoso.local\Data" `
    -EnableSiteCosting $true `
    -EnableTargetFailback $true `
    -TimeToLiveSec 300

# Primair doel met hoogste prioriteit (bijv. centrale hub)
Set-DfsnFolderTarget -Path "\\contoso.local\Data\Projecten" `
    -TargetPath "\\SRV-FS01.contoso.local\Projecten" `
    -ReferralPriorityClass GlobalHigh `
    -ReferralPriorityRank 0

# Uitwijkdoel alleen inzetten bij uitval van primair doel
Set-DfsnFolderTarget -Path "\\contoso.local\Data\Projecten" `
    -TargetPath "\\SRV-FS02.contoso.local\Projecten" `
    -ReferralPriorityClass GlobalLow `
    -ReferralPriorityRank 0

# Folder-referral TTL verlagen naar 300 seconden voor snellere failover-verversing
Set-DfsnFolder -Path "\\contoso.local\Data\Projecten" -TimeToLiveSec 300
```

Leeg op een testclient of server met DFS Management Tools de lokale referral-cache om het nieuwe gedrag direct te testen zonder de TTL af te wachten.

```cmd admin
dfsutil cache referral flush
```

## Voorbeeld

Onderstaande uitvoer toont de bijgewerkte folder targets op `SRV-FS01.contoso.local` en de actieve referral-cache via `dfsutil`.

```text output
PS C:\> Get-DfsnFolderTarget -Path "\\contoso.local\Data\Projecten" | Select-Object TargetPath, State, ReferralPriorityClass, ReferralPriorityRank

TargetPath                          State  ReferralPriorityClass ReferralPriorityRank
----------                          -----  --------------------- --------------------
\\SRV-FS01.contoso.local\Projecten  Online GlobalHigh                               0
\\SRV-FS02.contoso.local\Projecten  Online GlobalLow                                0

PS C:\> dfsutil cache referral
3 entries...
Entry: \contoso.local\Data\Projecten
ShortEntry: \contoso.local\Data\Projecten
Expires in 284 seconds
UseCount: 1 Type:0x1 ( DFS )
   0:[\SRV-FS01.contoso.local\Projecten] AccessStatus: 0 ( ACTIVE )
   1:[\SRV-FS02.contoso.local\Projecten] AccessStatus: 0
```

## Veelvoorkomende fouten

- **Ontbrekende subnetten in Active Directory Sites and Services:** Als een client-subnet niet aan een AD-site is gekoppeld, kan DFSN geen lokale site bepalen en stuurt de client willekeurig naar een server over de WAN. Controleer altijd alle subnet-koppelingen in AD Sites and Services.
- **`GlobalHigh` gebruiken terwijl lokale vestigingen hun eigen server moeten gebruiken:** `GlobalHigh` overschrijft site-kosten volledig, waardoor ook nevenvestigingen naar de centrale server worden gestuurd. Gebruik in multi-site omgevingen `SiteCostNormal` met `EnableSiteCosting $true`.
- **Te lage TTL instellen op grote omgevingen:** Een TTL van enkele seconden dwingt clients om continu nieuwe referrals op te vragen bij de namespace-servers en domeincontrollers. Houd doorgaans minimaal 300 seconden aan.
- **Target Failback vergeten in te schakelen:** Zonder `EnableTargetFailback` blijven clients na een herstel van de primaire server op de uitwijkserver werken totdat de referral verloopt of het werkstation herstart.

## Controle achteraf

Controleer de root-instellingen, target-prioriteiten en test vanaf een client naar welke server de actieve referral wijst.

```powershell safe
Get-DfsnRoot -Path "\\contoso.local\Data" |
    Select-Object Path, EnableSiteCosting, EnableTargetFailback, TimeToLiveSec
Get-DfsnFolderTarget -Path "\\contoso.local\Data\Projecten" |
    Select-Object TargetPath, State, ReferralPriorityClass, ReferralPriorityRank
dfsutil cache referral
```

Controleer dat `EnableSiteCosting` en `EnableTargetFailback` op `True` staan en dat bij `dfsutil cache referral` het gewenste voorkeursdoel als `ACTIVE` op positie `0` staat.
---
id: wsrv-ntfs-long-paths-en-icacls-herstel
title: NTFS Long Paths inschakelen en beschadigde ACL's herstellen met icacls /save en /restore
category: windows-server
subcategory: Bestandsservers & SMB
description: Activeer ondersteuning voor paden langer dan 260 tekens op Windows Server en maak of herstel NTFS-machtigingen veilig met icacls /save en /restore.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, NTFS, icacls]
tags: [ntfs, long paths, max_path, 260 tekens, icacls, acl backup, acl herstellen, rechten, bestandsserver]
wp: [B1-K2-W2, P2-K2-W2]
related: [fileserver-agdlp-smbshare, windows-server-shadow-copies-vss-herstel, wsrv-refs-versus-ntfs-keuze, wsrv-fileserver-classification-rm-labels]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op drukbezochte bestandsservers groeien geneste projectmappen vaak voorbij de klassieke Windows Win32-limiet van 260 tekens (`MAX_PATH`). Hoewel het NTFS-bestandssysteem zelf paden tot ongeveer 32.767 tekens ondersteunt, lopen standaard tools, scripts en gebruikers vast met fouten zoals `The specified path, file name, or both are too long`. Door Win32 Long Paths in te schakelen en bij CLI-tools de extended-length prefix `\\?\` te gebruiken, voorkom en herstel je toegangsproblemen.

Daarnaast is een foutieve wijziging in NTFS-machtigingen (ACL's) een van de meest voorkomende oorzaken van incidenten op bestandsservers. Met `icacls /save` maak je vóór elke grote rechtenwijziging een compacte tekstback-up van de volledige rechtenstructuur, die je met `icacls /restore` exact terugzet — zelfs bij diep geneste mappenstructuren.

| Actie | Commando of registerwaarde | Belangrijk aandachtspunt |
| --- | --- | --- |
| Long Paths inschakelen | `HKLM:\...\FileSystem\LongPathsEnabled = 1` | Applicatie moet longPathAware-manifest ondersteunen |
| Lange paden forceren in CLI | Prefix `\\?\E:\Map\...` | Werkt direct met `icacls` en `robocopy` |
| ACL-back-up maken | `icacls "<pad>" /save "<bestand>" /t /c` | Slaat relatieve paden en SDDL-strings op |
| ACL's terugzetten | `icacls "<bovenliggende map>" /restore "<bestand>" /c` | Doelpad moet de parent-map zijn van het opgeslagen pad |

## Stappenplan

Controleer eerst de huidige status van `LongPathsEnabled` in het register en spoor eventueel mappen op die de grens van 260 tekens overschrijden.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name LongPathsEnabled |
    Select-Object LongPathsEnabled

# Optioneel: bestanden met een pad langer dan 240 tekens opsporen
Get-ChildItem -LiteralPath "\\?\E:\Data\Afdelingen" -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName.Length -gt 244 } |
    Select-Object FullName, @{Name='Length';Expression={$_.FullName.Length}} |
    Select-Object -First 20
```

Schakel Win32 Long Paths in via PowerShell (of centraal via GPO onder *Computer Configuration > Administrative Templates > System > Filesystem > Enable Win32 long paths*).

```powershell change admin
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" `
    -Name "LongPathsEnabled" `
    -Value 1 `
    -Type DWord
```

Maak vóór een migratie of rechtenwijziging altijd een ACL-back-up met `icacls /save`. De schakeloptie `/t` verwerkt alle submappen en `/c` gaat door bij individuele fouten. Gebruik voor herstel `icacls /restore` op de bovenliggende map (`E:\Data`).

```cmd admin
mkdir C:\Backups\ACL

REM 1. Volledige ACL-structuur van E:\Data\Afdelingen opslaan
icacls "\\?\E:\Data\Afdelingen" /save "C:\Backups\ACL\afdelingen-acl.txt" /t /c

REM 2. Opgeslagen ACL's terugzetten (LET OP: geef de bovenliggende map E:\Data op!)
icacls "\\?\E:\Data" /restore "C:\Backups\ACL\afdelingen-acl.txt" /c
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont het maken van een ACL-back-up, het verifiëren op beschadigde ACL's en het foutloos herstellen ervan.

```text output
C:\> icacls "\\?\E:\Data\Afdelingen" /save "C:\Backups\ACL\afdelingen-acl.txt" /t /c
processed file: \\?\E:\Data\Afdelingen
processed file: \\?\E:\Data\Afdelingen\Financien
processed file: \\?\E:\Data\Afdelingen\Projecten\2026
Successfully processed 1428 files; Failed processing 0 files

C:\> icacls "\\?\E:\Data" /restore "C:\Backups\ACL\afdelingen-acl.txt" /c
processed file: \\?\E:\Data\Afdelingen
processed file: \\?\E:\Data\Afdelingen\Financien
Successfully processed 1428 files; Failed processing 0 files
```

## Veelvoorkomende fouten

- **Verkeerde doelmap bij `icacls /restore`:** Het tekstbestand van `/save` begint met de mapnaam zelf (bijvoorbeeld `Afdelingen`). Als je `/restore` uitvoert op `E:\Data\Afdelingen` in plaats van `E:\Data`, zoekt `icacls` naar `E:\Data\Afdelingen\Afdelingen` en faalt het herstel.
- **Verwachten dat Windows Verkenner direct lange paden ondersteunt:** Zelfs met `LongPathsEnabled = 1` behouden sommige legacy-onderdelen zoals klassieke Windows Verkenner beperkingen op 260 tekens. Verkort structureel te diepe mapnamen of map een tussenliggende map als aparte share.
- **`Access Denied` tijdens `/restore` door ontbrekend eigenaarschap:** Als een gebruiker of script de beheerdersgroep uit een map heeft verwijderd, kan `icacls` de ACL niet overschrijven. Neem eerst eigenaarschap over met `takeown /f "<pad>" /r /a /d Y` en herstel daarna de ACL's.
- **Back-upbestand openen en opslaan in Kladblok met verkeerde codering:** `icacls /save` slaat Unicode (UTF-16)-bestanden op. Handmatig bewerken met een andere codering maakt het bestand onbruikbaar voor `/restore`.

## Controle achteraf

Controleer dat `LongPathsEnabled` op `1` staat en verifieer de integriteit van de NTFS-ACL's op de doelmap met `icacls /verify`.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name LongPathsEnabled |
    Select-Object LongPathsEnabled
icacls "\\?\E:\Data\Afdelingen" /verify /t /c
```

Controleer dat `LongPathsEnabled` de waarde `1` toont en dat `icacls /verify` eindigt met `Failed processing 0 files`, zonder meldingen over niet-canoniek gesorteerde of beschadigde ACL's.
---
id: wsrv-fileserver-classification-rm-labels
title: FSRM File Classification Infrastructure (FCI) en automatische bestandsvervalregels inrichten
category: windows-server
subcategory: Bestandsservers & SMB
description: Richt File Classification Infrastructure in met FSRM om gevoelige bestanden automatisch te labelen en verouderde data via bestandsvervalregels op te schonen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, FSRM, Compliance]
tags: [fsrm, fci, file classification, bestandsverval, file management job, compliance, retentie, content classifier, bestandsserver]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-fsrm-quota-file-screening, fileserver-agdlp-smbshare, wsrv-ntfs-long-paths-en-icacls-herstel, wsrv-work-folders-fileserver-sync]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ongecontroleerde datagroei op bestandsservers leidt niet alleen tot hogere opslagkosten, maar ook tot nalevingsrisico's wanneer gevoelige documenten (zoals persoonsgegevens of IBAN-nummers) ongemerkt jarenlang op gedeelde schijven blijven staan. Met de File Classification Infrastructure (FCI) binnen File Server Resource Manager (FSRM) scan je bestanden automatisch op inhoud of locatie en voorzie je ze van classificatie-eigenschappen.

Op basis van die classificatielabels en de wijzigingsdatum van bestanden kun je vervolgens File Management Jobs (FMJ) inrichten. Zo verplaats je bijvoorbeeld interne projectbestanden die langer dan 365 dagen niet zijn gewijzigd automatisch naar een afgeschermde vervalmap (`Expiration Folder`), zodat beheerders ze gecontroleerd kunnen archiveren of verwijderen.

| FSRM-onderdeel | PowerShell-cmdlet | Doel |
| --- | --- | --- |
| Classification Property | `New-FsrmClassificationPropertyDefinition` | Definieert het label (bijv. `Vertrouwelijkheid` met vaste waarden) |
| Classification Rule | `New-FsrmClassificationRule` | Kent automatisch een waarde toe via Content Classifier of Folder Classifier |
| File Management Condition | `New-FsrmFMJCondition` | Filtert bestanden op classificatielabel of eigenschap |
| File Management Job | `New-FsrmFileManagementJob` | Voert periodiek een vervalactie (verplaatsen) of eigen taak uit |

## Stappenplan

Controleer eerst of File Server Resource Manager (`FS-Resource-Manager`) is geïnstalleerd en welke classificatieregels al bestaan.

```powershell safe
Get-WindowsFeature -Name FS-Resource-Manager | Select-Object Name, InstallState
Get-FsrmClassificationPropertyDefinition -ErrorAction SilentlyContinue | Select-Object Name, Type
Get-FsrmClassificationRule -ErrorAction SilentlyContinue | Select-Object Name, Property, PropertyValue, Enabled
```

Installeer indien nodig FSRM, maak de classificatie-eigenschap `Vertrouwelijkheid` aan en koppel een Content Classifier-regel die Nederlandse IBAN-patronen herkent. Start daarna direct een classificatierun.

```powershell change admin
# FSRM installeren indien nog niet aanwezig
Install-WindowsFeature -Name FS-Resource-Manager -IncludeManagementTools

# Classificatie-eigenschap met geordende waarden aanmaken
$waarden = @(
    (New-FsrmClassificationPropertyValue -Name "Openbaar"),
    (New-FsrmClassificationPropertyValue -Name "Intern"),
    (New-FsrmClassificationPropertyValue -Name "Vertrouwelijk")
)

New-FsrmClassificationPropertyDefinition -Name "Vertrouwelijkheid" `
    -Type OrderedList `
    -PossibleValue $waarden `
    -Description "Bepaalt het vertrouwelijkheidsniveau van documenten"

# Regel aanmaken die bestanden met een NL-IBAN als Vertrouwelijk markeert
New-FsrmClassificationRule -Name "Classificeer-IBAN-Vertrouwelijk" `
    -Property "Vertrouwelijkheid" `
    -PropertyValue "Vertrouwelijk" `
    -Namespace @("E:\Data\Financien") `
    -ClassificationMechanism "Content Classifier" `
    -ContentRegularExpression "NL[0-9]{2}[A-Z]{4}[0-9]{10}" `
    -ReevaluateProperty Overwrite

# Eenmalige classificatie direct starten
Start-FsrmClassification -RunDuration 0
```

Richt vervolgens een wekelijkse File Management Job in die bestanden met het label `Intern` uit `E:\Data\Projecten` na 365 dagen zonder wijziging verplaatst naar `E:\VerlopenBestanden`.

```powershell change admin
New-Item -Path "E:\VerlopenBestanden" -ItemType Directory -Force | Out-Null

$conditie = New-FsrmFMJCondition -Property "Vertrouwelijkheid" -Condition Equal -Value "Intern"
$actie    = New-FsrmFMJAction -Type Expiration -ExpirationFolder "E:\VerlopenBestanden"
$schema   = New-FsrmScheduledTask -Time (Get-Date "02:00") -Weekly @([System.DayOfWeek]::Sunday)

New-FsrmFileManagementJob -Name "Verval-Oude-Interne-Bestanden" `
    -Namespace @("E:\Data\Projecten") `
    -Action $actie `
    -Condition @($conditie) `
    -DaysSinceFileLastModified 365 `
    -Schedule $schema
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont de actieve classificatieregel, de status van de classificatierun en de ingerichte vervaltaak.

```text output
PS C:\> Get-FsrmClassificationRule | Select-Object Name, Property, PropertyValue, Enabled

Name                            Property          PropertyValue Enabled
----                            --------          ------------- -------
Classificeer-IBAN-Vertrouwelijk Vertrouwelijkheid Vertrouwelijk    True

PS C:\> Get-FsrmFileManagementJob | Select-Object Name, Namespace, DaysSinceFileLastModified, Enabled

Name                           Namespace           DaysSinceFileLastModified Enabled
----                           ---------           ------------------------- -------
Verval-Oude-Interne-Bestanden  {E:\Data\Projecten}                       365    True
```

## Veelvoorkomende fouten

- **Geen IFilter geïnstalleerd voor PDF-bestanden:** De ingebouwde Content Classifier leest Office- en tekstbestanden standaard uit, maar heeft voor PDF's een geschikte 64-bits PDF IFilter nodig om tekstinhoud te kunnen doorzoeken.
- **Zware reguliere expressies tijdens kantooruren draaien:** Content-classificatie op terabytes aan bestanden veroorzaakt veel schijf-I/O en CPU-belasting. Plan zowel automatische classificatie als File Management Jobs altijd buiten werktijd in.
- **Vervalmap op hetzelfde quotabeperkte pad plaatsen:** Zet de `ExpirationFolder` (`E:\VerlopenBestanden`) buiten de gescande `Namespace`, anders blijft de taak verplaatste bestanden opnieuw verwerken of loopt tegen een gebruikersquotum aan.
- **Gebruikers niet informeren vóór automatische verplaatsing:** Configureer meldingen (`New-FsrmFMJNotification`) of test eerst met een rapportagetaak zodat afdelingen niet onverwacht bestanden kwijtraken.

## Controle achteraf

Controleer de status van de laatste classificatierun, de gedefinieerde regels en de geconfigureerde File Management Jobs.

```powershell safe
Get-FsrmClassification | Select-Object LastReportPath, Status, LastError
Get-FsrmClassificationRule | Select-Object Name, Namespace, Property, PropertyValue, Enabled
Get-FsrmFileManagementJob | Select-Object Name, Namespace, Enabled, LastRunStatus
```

Controleer dat `Status` bij `Get-FsrmClassification` op `Succeeded` staat (zonder `LastError`), dat de classificatieregels en vervaltaak op `Enabled : True` staan en inspecteer het gegenereerde rapport onder `LastReportPath`.
