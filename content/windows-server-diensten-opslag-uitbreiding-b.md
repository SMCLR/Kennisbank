---
id: windows-server-dfs-replication-staging-conflicten
title: DFS Replication staging-quota, backlog en conflicten beheren
category: windows-server
subcategory: opslag
description: Beheer en herstel DFS Replication staging-mappen, replicatiebacklogs en ConflictAndDeleted-bestanden op Windows Server fileservers.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [DFS-R, PowerShell, Windows Server, NTFS, WMI]
tags: [dfsr, dfs-replication, staging, conflictanddeleted, backlog, dfsrdiag, replicatie, fileserver, quota, windows-server]
wp: [P2-K1-W2, P2-K2-W1, B1-K3-W2]
related: [dfs-namespaces-en-replicatie, fileserver-agdlp-smbshare, windows-server-smb-multichannel-direct-tuning, windows-server-backup-wbadmin]
status: official
errorcodes: []
source: Microsoft Learn - DFS Replication Overview | https://learn.microsoft.com/en-us/windows-server/storage/dfs-replication/dfsr-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer bestanden tussen DFS Replication (DFS-R) leden vertraagd of niet meer synchroniseren, de verborgen map `DfsrPrivate\Staging` volloopt of gewijzigde bestanden onverwacht verdwijnen richting `ConflictAndDeleted`. Door het staging-quota juist te dimensioneren en backlogs gericht uit te lezen voorkom je vastgelopen replicatiewachtrijen op drukke fileservers.

## Architectuur van DfsrPrivate en quota-richtlijnen

Elke gerepliceerde map bevat onder de root een verborgen systeemmap `DfsrPrivate`. DFS-R gebruikt Remote Differential Compression (RDC) en plaatst gewijzigde bestandsblokken eerst in `Staging` voordat ze over het netwerk gaan. Bij gelijktijdige bewerkingen op twee servers wint standaard de laatst opgeslagen versie (*last-writer-wins*) en verhuist de verliezende versie naar `ConflictAndDeleted`.

| Onderdeel / Parameter | Standaardwaarde | Aanbevolen praktijkwaarde | Functie in replicatieproces |
| :--- | :--- | :--- | :--- |
| `StagingPathQuotaInMB` | 4096 MB (4 GB) | Som van de 32 grootste bestanden | Tijdelijke buffer voor inkomende en uitgaande RDC-bestanden |
| `ConflictAndDeletedQuotaInMB` | 4096 MB (4 GB) | 4096 MB tot 16384 MB | Bewaarplek voor overschreven of verwijderde conflictbestanden |
| Hoog watermerk (High Watermark) | 90% van quota | Automatisch beheerd door DFS-R | Start automatische opschoning van oudste staging-bestanden |
| Laag watermerk (Low Watermark) | 60% van quota | Automatisch beheerd door DFS-R | Einddoel waarnaar het opschoningsproces terugrekent |

> [!VERIFIEER] Voor Windows Server 2019/2022/2025 geldt de Microsoft-vuistregel om het staging-quota minstens zo groot te maken als de 32 grootste bestanden in de gerepliceerde map (voor oudere 2008 R2-omgevingen gold de top 9). Controleer of de DFSR PowerShell-module aanwezig is via de feature `RSAT-DFS-Mgmt-Con`.

### Grootste 32 bestanden berekenen en staging-quota aanpassen

Bereken eerst op de bronserver hoeveel schijfruimte de 32 grootste bestanden samen innemen voordat je het quota verhoogt:

```powershell safe
# Bereken de som van de 32 grootste bestanden in MB op SRV-FS01
$Pad = "D:\Data\Projecten"
$Top32Bytes = Get-ChildItem -Path $Pad -Recurse -File -ErrorAction SilentlyContinue |
    Sort-Object Length -Descending |
    Select-Object -First 32 |
    Measure-Object -Property Length -Sum

[math]::Ceiling($Top32Bytes.Sum / 1MB)
```

Pas daarna het lidmaatschap aan voor alle betrokken servers in de replicatiegroep en controleer het XML-manifest van conflictbestanden:

```powershell change admin
# Verhoog het staging-quota naar 16 GB en ConflictAndDeleted naar 8 GB
Set-DfsrMembership -GroupName "RG-Projecten" `
    -FolderName "Projecten" `
    -ComputerName "SRV-FS01","SRV-FS02" `
    -StagingPathQuotaInMB 16384 `
    -ConflictAndDeletedQuotaInMB 8192 `
    -Force
```

```powershell safe
# Lees ConflictAndDeletedManifest.xml uit om verloren versies te identificeren
[xml]$Manifest = Get-Content -Path "D:\Data\Projecten\DfsrPrivate\ConflictAndDeletedManifest.xml"
$Manifest.ConflictAndDeletedManifest.Resource |
    Select-Object Path, ConflictTime, Type, NewName |
    Format-Table -AutoSize
```

## Voorbeeld

Op fileserver `SRV-FS01.contoso.local` klagen gebruikers in vestiging Utrecht dat CAD-tekeningen niet doorkomen op `SRV-FS02.contoso.local` (`10.20.10.12`). Je controleert de actuele wachtrij (backlog) in beide richtingen:

```powershell safe
# Controleer de replicatiebacklog van SRV-FS01 naar SRV-FS02
Get-DfsrBacklog -GroupName "RG-Projecten" `
    -FolderName "Projecten" `
    -SourceComputerName "SRV-FS01" `
    -DestinationComputerName "SRV-FS02" `
    -Verbose
```

Uitvoer bij een verstopte staging-map met grote bestanden in de wachtrij:

```text output
VERBOSE: The replicated folder has a backlog of files. Count: 14
FileName                       FullPathName                                      UpdateTime
--------                       ------------                                      ----------
Ontwerp_HalB_Rev4.rvt          D:\Data\Projecten\Bouw\Ontwerp_HalB_Rev4.rvt      01-12-2026 14:12:09
Terrein_Scan_2026.las          D:\Data\Projecten\GIS\Terrein_Scan_2026.las       01-12-2026 14:18:44
Constructie_Berekening.xlsx    D:\Data\Projecten\Bouw\Constructie_Berekening.xlsx 01-12-2026 14:25:31
```

## Veelvoorkomende fouten

- **Handmatig bestanden verwijderen uit `DfsrPrivate\Staging`:** Dit veroorzaakt inconsistenties in de lokale DFS-R Jet-database. Gebruik bij nood uitsluitend de WMI-methode `CleanupConflictDirectory` of herstart de `DFSR`-service na een quotaverhoging.
- **Staging-quota kleiner dan één enkel groot bestand:** Als een VHDX-, ISO- of CAD-bestand groter is dan het volledige staging-quota, blijft DFS-R eindeloos op 90% opschonen (Event ID `4202` en `4204`) en stagneert de volledige map.
- **Geopende bestanden met exclusieve file locks:** PST-archieven, lokale SQLite-databases of niet-afgesloten Office-bestanden worden door DFS-R overgeslagen totdat het bestandshandle wordt vrijgegeven.
- **Antivirus-scans op `DfsrPrivate` en `System Volume Information\DFSR`:** Real-time scanning op de database (`dfsr.db`) en staging-map veroorzaakt sharing violations en trage replicatie.

## Controle achteraf

Controleer na het verruimen van het quota of eventuele Event ID `4202`-meldingen stoppen en de backlog terugloopt naar nul:

```powershell safe
# Verifieer dat er geen achterstand meer is en controleer recente DFSR-waarschuwingen
dfsrdiag backlog /rgname:"RG-Projecten" /rfname:"Projecten" /sendingmember:SRV-FS01 /receivingmember:SRV-FS02
Get-WinEvent -LogName "DFS Replication" -MaxEvents 15 |
    Where-Object { $_.Id -in 4202,4204,4206,4208,5004 } |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```
---
id: windows-server-smb-multichannel-direct-tuning
title: SMB Multichannel en SMB Direct (RDMA) verifiëren en tunen
category: windows-server
subcategory: opslag
description: Controleer en optimaliseer SMB Multichannel, RSS en SMB Direct (RDMA) voor hoge doorvoer en fouttolerantie op Windows Server opslagnetwerken.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [SMB3, RDMA, PowerShell, Windows Server, NetAdapter]
tags: [smb-multichannel, smb-direct, rdma, rss, roce, iwarp, netadapter, fileserver, hyper-v, throughput, opslagnetwerk]
wp: [P2-K1-W2, P2-K2-W2, B1-K3-W1]
related: [fileserver-agdlp-smbshare, windows-server-dfs-replication-staging-conflicten, dfs-namespaces-en-replicatie, windows-server-backup-wbadmin]
status: official
errorcodes: []
source: Microsoft Learn - Manage SMB Multichannel | https://learn.microsoft.com/en-us/windows-server/storage/file-server/manage-smb-multichannel | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om maximale netwerkdoorvoer, lage CPU-belasting en automatische pad-failover te realiseren tussen Windows Server fileservers (zoals Scale-Out File Servers, Hyper-V hosts of Storage Spaces Direct). SMB Multichannel bundelt meerdere gelijktijdige TCP-stromen over één of meerdere NIC's, terwijl SMB Direct via RDMA geheugenoverdracht rechtstreeks buiten de reguliere TCP/IP-stack om afhandelt.

## Vereisten en netwerkeigenschappen voor SMB 3.x

SMB Multichannel staat standaard ingeschakeld vanaf Windows Server 2012, maar activeert pas echt meervoudige sessies als de netwerkadapters identiek presteren of Receive Side Scaling (RSS) ondersteunen.

| Technologie | Minimale vereiste | CPU-impact | Typisch gebruiksscenario |
| :--- | :--- | :--- | :--- |
| SMB Multichannel (op 1 NIC) | 1x RSS-capable NIC (10 GbE+) | Gemiddeld (verdeeld over cores) | Enkele high-speed adapter zonder aparte storage-NIC's |
| SMB Multichannel (meerdere NIC's) | 2+ NIC's van gelijke snelheid/type | Gemiddeld + link-failover | Redundante opslagpaden over gescheiden switches/subnetten |
| SMB Direct (iWARP) | RDMA-NIC met iWARP-ondersteuning | Zeer laag (kernel bypass) | Storage Spaces Direct / Hyper-V over standaard gerouteerd TCP |
| SMB Direct (RoCEv2) | RDMA-NIC + PFC/ETS op switch | Zeer laag (kernel bypass) | Lossless datacenter-netwerken met DCB-geconfigureerde switches |

> [!VERIFIEER] Voor RoCEv2 (RDMA over Converged Ethernet) moeten Data Center Bridging (DCB), Priority Flow Control (PFC) en identieke VLAN/CoS-tags zowel op de fysieke switchpoorten als in Windows Server exact overeenkomen. Zonder lossless switchconfiguratie valt RoCEv2 stil of schakelt SMB terug op regulier TCP.

### Adapter-capabilities en SMB-configuratie controleren en tunen

Controleer op zowel client (bijv. Hyper-V node) als fileserver of Multichannel, RSS en RDMA actief zijn:

```powershell safe
# Controleer SMB client- en serverconfiguratie plus SMB-geschikte adapters
Get-SmbClientConfiguration | Select-Object EnableMultiChannel, ConnectionCountPerRssNetworkInterface
Get-SmbServerConfiguration | Select-Object EnableMultiChannel, EnableSMB2Protocol
Get-SmbClientNetworkInterface | Select-Object InterfaceIndex, FriendlyName, LinkSpeed, RssCapable, RdmaCapable
```

Schakel waar nodig RSS en RDMA in op de toegewezen opslagadapters en beperk SMB-verkeer optioneel tot specifieke opslagsubnetten via een Multichannel Constraint:

```powershell change admin
# Activeer RSS en RDMA op opslagadapters Storage-NIC1 en Storage-NIC2
Enable-NetAdapterRss -Name "Storage-NIC1","Storage-NIC2"
Enable-NetAdapterRdma -Name "Storage-NIC1","Storage-NIC2"

# Beperk SMB Multichannel van deze host naar SRV-SOFS01 tot specifieke adapters
New-SmbMultichannelConstraint -ServerName "SRV-SOFS01.contoso.local" `
    -InterfaceAlias "Storage-NIC1","Storage-NIC2"
```

## Voorbeeld

Hyper-V host `SRV-HV01.contoso.local` (`10.20.30.11` en `10.20.31.11`) verbindt met fileserver `SRV-SOFS01.contoso.local` (`10.20.30.20` en `10.20.31.20`) via twee 25 GbE RDMA-adapters. Je verifieert de actieve multichannel-paden tijdens een lopende VM-opslagverbinding:

```powershell safe
# Bekijk actieve SMB Multichannel-verbindingen en RDMA-status naar de fileserver
Get-SmbMultichannelConnection -ServerName "SRV-SOFS01.contoso.local" |
    Select-Object ServerName, ClientInterfaceFriendlyName, ClientIpAddress, ServerIpAddress, LinkSpeed, ClientRdmaCapable, ServerRdmaCapable, Selected
```

Uitvoer bij correct werkende dual-subnet SMB Direct-verbindingen:

```text output
ServerName               : SRV-SOFS01.contoso.local
ClientInterfaceFriendlyName : Storage-NIC1
ClientIpAddress          : 10.20.30.11
ServerIpAddress          : 10.20.30.20
LinkSpeed                : 25 Gbps
ClientRdmaCapable        : True
ServerRdmaCapable        : True
Selected                 : True

ServerName               : SRV-SOFS01.contoso.local
ClientInterfaceFriendlyName : Storage-NIC2
ClientIpAddress          : 10.20.31.11
ServerIpAddress          : 10.20.31.20
LinkSpeed                : 25 Gbps
ClientRdmaCapable        : True
ServerRdmaCapable        : True
Selected                 : True
```

## Veelvoorkomende fouten

- **Mix van ongelijke lijnsnelheden (bijv. 1 GbE beheer-NIC + 10 GbE storage-NIC):** SMB Multichannel kiest standaard uitsluitend de snelste beschikbare adapters; de 1 GbE-kaart doet niet actief mee zolang de 10 GbE-link up is, maar kan bij verkeerde DNS-registratie wel initieel gekozen worden als beheer-IP's niet gescheiden zijn.
- **Klassieke NIC Teaming (LBFO) combineren met RDMA:** LBFO-teams verbergen RDMA-mogelijkheden van fysieke netwerkkaarten. Gebruik losse subnetten per opslag-NIC of Switch Embedded Teaming (SET) in een Hyper-V vSwitch.
- **RSS uitgeschakeld in driver-eigenschappen:** Op één snelle 10/25 GbE NIC opent SMB zonder RSS slechts één enkele TCP-sessie op CPU core 0, waardoor één core op 100% vastloopt.
- **Firewall blokkeert TCP 445 op het secundaire opslagsubnet:** Als een opslag-VLAN als *Public* netwerkprofiel staat zonder regel voor `File and Printer Sharing (SMB-In)`, blijft `Selected` op `False`.

## Controle achteraf

Controleer via prestatiemeters of daadwerkelijk RDMA-bytes over SMB Direct lopen en geen verbindingen geblokkeerd raken:

```powershell safe
# Controleer alle actieve SMB-sessies en lees SMB Direct RDMA-throughput uit
Get-SmbMultichannelConnection -IncludeNotSelected | Format-Table ServerName, ClientIpAddress, ServerIpAddress, Selected, Failed
Get-Counter -Counter "\SMB Direct Connection(*)\Bytes RDMA Read/sec","\SMB Direct Connection(*)\Bytes RDMA Written/sec" -ErrorAction SilentlyContinue
```
---
id: windows-server-dhcp-superscope-policies-auditlogs
title: DHCP Superscopes, Policy-Based Assignment en auditlogs inrichten
category: windows-server
subcategory: netwerkdiensten
description: Vergroot uitgeputte IPv4-subnetten met DHCP Superscopes, wijs gericht IP-opties toe met DHCP Policies en analyseer DHCP-auditlogs.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [DHCP, PowerShell, IPv4, Windows Server]
tags: [dhcp, superscope, dhcp-policy, vendor-class, option-60, mac-prefix, auditlog, ip-uitputting, multinet, windows-server]
wp: [P2-K1-W1, P2-K2-W1, B1-K3-W1]
related: [dhcp-scope-beheren, dns-server-zones-records, windows-server-dns-dnssec-response-rate-limiting, ad-ds-forest-installeren]
status: official
errorcodes: []
source: Microsoft Learn - DHCP Policy-based Assignment | https://learn.microsoft.com/en-us/windows-server/networking/technologies/dhcp/dhcp-subnet-options | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze inrichting wanneer een bestaand IPv4-VLAN uit zijn vrije leases groeit zonder dat je direct alle vaste IP-adressen wilt hernummeren (Superscope), of wanneer specifieke apparaten zoals VoIP-toestellen en PXE-clients binnen dezelfde scope een eigen IP-reeks of afwijkende DHCP-opties moeten krijgen (Policy-Based Assignment). Daarnaast gebruik je DHCP-auditlogging om IP-uitputting, rogue-apparaten of geweigerde leases te onderzoeken.

## Afwegingen en DHCP-auditlog codes

Een **Superscope** groepeert meerdere logische IPv4-scopes op één fysiek broadcastdomein (*multinetting*). De router of L3-switch op dat VLAN moet hiervoor op dezelfde interface een secundair IP-adres (gateway) hebben en als DHCP Relay (`ip helper-address`) optreden. Met **DHCP Policies** evalueert de server inkomende `DHCPDISCOVER`-pakketten op kenmerken zoals Vendor Class (Option 60), User Class, MAC-adresprefix (OUI) of Relay Agent Info (Option 82).

| Audit Event ID | Betekenis in `DhcpSrvLog-<Dag>.log` | Praktische oorzaak / actie |
| :--- | :--- | :--- |
| `10` | Nieuwe IP-lease toegewezen | Normale uitgifte aan nieuwe client op het subnet |
| `11` | Bestaande IP-lease vernieuwd | Client heeft op 50% (T1) of 87,5% (T2) verlengd |
| `13` | IP-adres al in gebruik gedetecteerd (`BAD_ADDRESS`) | Statisch conflict op netwerk; schakel Conflict Detection (1-2 pings) in |
| `14` | Lease geweigerd wegens volle scope | Pool 100% uitgeput; overweeg kortere leasetijd, nieuw VLAN of Superscope |
| `15` | Lease geweigerd (`NACK`) | Client vraagt adres uit verkeerd subnet of voldoet niet aan policy/filter |

> [!VERIFIEER] Een Superscope deelt géén broadcastisolatie: beide subnetten draaien op hetzelfde L2-VLAN. In moderne netwerken verdient een apart VLAN met eigen routerinterface de voorkeur boven een Superscope, tenzij hernummering van legacy-apparatuur tijdelijk onmogelijk is.

### Superscope, MAC/Vendor-policy en auditlogging configureren

Voeg twee scopes samen onder één Superscope, maak een policy voor VoIP-telefoons en controleer de auditlog-instellingen:

```powershell change admin
# Maak een secundaire scope aan en koppel beide scopes aan Superscope 'SS-Kantoor-Vlan20'
Add-DhcpServerv4Scope -Name "Kantoor-Uitbreiding" -StartRange 10.20.21.50 -EndRange 10.20.21.240 -SubnetMask 255.255.255.0 -State Active
Set-DhcpServerv4OptionValue -ScopeId 10.20.21.0 -Router 10.20.21.1 -DnsServer 10.20.10.5 -DnsDomain "contoso.local"
Add-DhcpServerv4Superscope -SuperscopeName "SS-Kantoor-Vlan20" -ScopeId 10.20.20.0,10.20.21.0

# Maak een DHCP Policy op scope 10.20.20.0 voor VoIP-toestellen op basis van OUI MAC-prefix 00-15-65*
Add-DhcpServerv4Policy -Name "Pol-VoIP-Toestellen" -ScopeId 10.20.20.0 `
    -Condition OR -MacAddress "EQ,001565*" -ProcessingOrder 1
Add-DhcpServerv4PolicyIPRange -Name "Pol-VoIP-Toestellen" -ScopeId 10.20.20.0 `
    -StartRange 10.20.20.200 -EndRange 10.20.20.240

# Verifieer en activeer DHCP auditlogging met schijfruimtebewaking
Set-DhcpServerAuditLog -Enable $true -Path "C:\Windows\System32\dhcp" -MaxMBFileSize 70 -DiskCheckInterval 50
```

## Voorbeeld

Op `SRV-DHCP01.contoso.local` (`10.20.10.5`) klaagt de servicedesk dat printers in VLAN 20 geen IP-adres meer krijgen. Je doorzoekt het dagelijkse tekstlogboek van dinsdag (`DhcpSrvLog-Tue.log`) op foutcodes `13`, `14` en `15`:

```powershell safe
# Lees de huidige auditlog-configuratie en filter op foutmeldingen (ID 13, 14, 15)
Get-DhcpServerAuditLog
Select-String -Path "C:\Windows\System32\dhcp\DhcpSrvLog-Tue.log" -Pattern "^(13|14|15)," |
    Select-Object -Last 5 | ForEach-Object { $_.Line }
```

Uitvoer uit het CSV-gebaseerde DHCP-auditlog:

```text output
13,12/01/26,09:14:22,Conflict,10.20.20.88,BAD_ADDRESS,,,0,6,,,,,,,,,0
14,12/01/26,10:41:05,Scope Full,10.20.20.0,,,,0,6,,,,,,,,,0
15,12/01/26,10:42:19,NACK,10.20.99.45,DESKTOP-88A1.contoso.local,00155D20140A,,0,6,,,,,,,,,0
```

## Veelvoorkomende fouten

- **Ontbrekend secundair gateway-adres op de router/L3-switch:** Zonder `ip address 10.20.21.1 255.255.255.0 secondary` op de VLAN-interface krijgen clients uit de tweede scope wel een IP-lease, maar hebben ze geen werkende default gateway.
- **Policy IP-range valt buiten de hoofdscope of botst met een Exclusion:** De IP-reeks voor `Add-DhcpServerv4PolicyIPRange` moet binnen de `StartRange` en `EndRange` van de scope liggen en mag niet als Exclusion zijn uitgesloten.
- **Verkeerde wildcard-notatie bij MAC-condities:** Gebruik in PowerShell zes hexadecimale tekens zonder koppeltekens met een asterisk (`001565*`), anders matcht de policy nooit.
- **DHCP Failover vergeten te synchroniseren na policy-wijzigingen:** Policies worden bij Hot Standby / Load Balance failover niet altijd automatisch gerepliceerd; voer daarna `Invoke-DhcpServerv4FailoverReplication` uit.

## Controle achteraf

Controleer de bezettingsgraad van de Superscope-leden, de actieve policy-evaluatie en synchroniseer een eventuele failover-relatie:

```powershell safe
# Controleer Superscope-statistieken en geconfigureerde policies
Get-DhcpServerv4SuperscopeStatistics -SuperscopeName "SS-Kantoor-Vlan20"
Get-DhcpServerv4Policy -ScopeId 10.20.20.0 | Select-Object Name, Enabled, ProcessingOrder, Condition
```
---
id: windows-server-dns-dnssec-response-rate-limiting
title: DNSSEC zone-signing en Response Rate Limiting (RRL) configureren
category: windows-server
subcategory: netwerkdiensten
description: Beveilig Windows Server DNS-zones tegen cache poisoning met DNSSEC-handtekeningen en beperk DNS-amplificatie met Response Rate Limiting (RRL).
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [DNS, DNSSEC, PowerShell, Active Directory, Windows Server]
tags: [dns, dnssec, rrl, response-rate-limiting, ksk, zsk, trust-anchor, cache-poisoning, ddos, amplificatie, windows-server]
wp: [P2-K1-W1, P2-K2-W2, B1-K3-W2]
related: [dns-server-zones-records, ad-ds-forest-installeren, windows-server-dhcp-superscope-policies-auditlogs, gpo-beheer-powershell]
status: official
errorcodes: []
source: Microsoft Learn - DNSSEC in Windows Server | https://learn.microsoft.com/en-us/windows-server/networking/dns/deploy/dnssec-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om autoritatieve DNS-zones cryptografisch te ondertekenen met DNSSEC zodat resolvers vervalste DNS-antwoorden (*spoofing / cache poisoning*) kunnen herkennen, en om met Response Rate Limiting (RRL) te voorkomen dat je DNS-server misbruikt wordt bij gereflecteerde DNS-amplificatie-aanvallen of overbelast raakt door herhaalde identieke queries.

## Kerncomponenten van DNSSEC en RRL

DNSSEC versleutelt het DNS-verkeer niet, maar voegt digitale handtekeningen (`RRSIG`), publieke sleutels (`DNSKEY`) en bewijs van niet-bestaan (`NSEC3`) toe aan antwoorden. **Response Rate Limiting (RRL)** telt per client-subnet hoe vaak exact hetzelfde antwoord per seconde wordt opgevraagd en laat boven de drempelwaarde pakketten vallen of dwingt met het `TC=1` (Truncated) bit een echte TCP-handshake af om gespoofte bron-IP's te weren.

| Onderdeel / Parameter | Aanbevolen waarde | Functie |
| :--- | :--- | :--- |
| Key Signing Key (KSK) | ECDSAP256SHA256 (of RSA 2048), rollover ~365d | Ondertekent de `DNSKEY`-set en vormt het Trust Anchor (`DS`) |
| Zone Signing Key (ZSK) | ECDSAP256SHA256 (of RSA 2048), rollover ~30-90d | Ondertekent de individuele DNS-records (`A`, `MX`, `TXT`) |
| `NSEC3` | Opt-Out uit voor interne zones | Voorkomt eenvoudige *zone walking* van alle hostnamen |
| RRL `ResponsesPerSec` | `5` (standaard) tot `10` | Maximaal aantal identieke antwoorden per seconde per `/24`-bron |
| RRL `TruncateRate` / `LeakRate` | `TruncateRate 2`, `LeakRate 3` | Stuurt afwisselend `TC=1` (forceer TCP) of laat beperkt verkeer door |

> [!VERIFIEER] Activeer RRL altijd eerst in `LogOnly`-modus voordat je overschakelt naar `Enable`. Interne mailservers, webproxies of NAT-gateways die honderden legitieme queries vanaf één enkel IP-adres versturen, moeten vooraf op een RRL Exceptionlist worden gezet.

### Zone ondertekenen met DNSSEC en RRL veilig activeren

Onderteken een Active Directory-geïntegreerde zone met standaard KSK/ZSK-parameters, distribueer het Trust Anchor naar AD-leden en test eerst RRL in logmodus:

```powershell change admin
# Onderteken contoso.local met DNSSEC (inclusief automatische KSK en ZSK met NSEC3)
Invoke-DnsServerZoneSign -ZoneName "contoso.local" -SignWithDefault -DistributeTrustAnchor DnsKey -Force

# Voeg interne mailgateway toe aan RRL-uitzonderingen voordat RRL actief gaat filteren
Add-DnsServerResponseRateLimitingExceptionlist -Name "Excl-MailGateway" -Fqdn "EQ,*.contoso.local" -ClientSubnet "EQ,10.20.10.25/32"

# Zet RRL eerst in LogOnly om vals-positieven te meten, schakel daarna over naar Enable
Set-DnsServerResponseRateLimiting -ResponsesPerSec 8 -ErrorsPerSec 5 -WindowInSec 5 -TruncateRate 2 -LeakRate 3 -Mode LogOnly -Force
```

Na controle van het DNS-eventlog zet je RRL actief met `-Mode Enable` en dwing je op clients via een Name Resolution Policy Table (NRPT) GPO DNSSEC-validatie af voor `contoso.local`.

## Voorbeeld

Op domain controller `SRV-DC01.contoso.local` (`10.20.10.5`) controleer je of de zone `contoso.local` geldig is ondertekend, of het Trust Anchor actief is en wat de huidige RRL-configuratie is:

```powershell safe
# Controleer DNSSEC-status, TrustPoints en RRL-instellingen op SRV-DC01
Get-DnsServerZone -Name "contoso.local" | Select-Object ZoneName, IsSigned, ZoneType
Get-DnsServerTrustAnchor -Name "contoso.local"
Get-DnsServerResponseRateLimiting
```

Uitvoer op de autoritatieve DNS-server na configuratie:

```text output
ZoneName      IsSigned ZoneType
--------      -------- --------
contoso.local     True Primary

TrustAnchorName                TrustAnchorType TrustAnchorState
---------------                --------------- ----------------
contoso.local                  DnsKey          Valid

ResponsesPerSec           : 8
ErrorsPerSec              : 5
WindowInSec               : 5
IPv4PrefixLength          : 24
IPv6PrefixLength          : 56
LeakRate                  : 3
TruncateRate              : 2
MaximumResponsesPerWindow : 40
Mode                      : LogOnly
```

## Veelvoorkomende fouten

- **Tijdsafwijking (clock skew) tussen servers en clients:** DNSSEC-handtekeningen (`RRSIG`) hebben strikte `Inception`- en `Expiration`-tijdstempels. Bij een NTP-afwijking krijgen clients direct `SERVFAIL` bij naamomzetting.
- **Firewall blokkeert EDNS0 (UDP > 512 bytes) of DNS over TCP 53:** DNSSEC-antwoorden zijn aanzienlijk groter (vaak 1200–4096 bytes) en RRL dwingt met `TC=1` overschakeling naar TCP poort 53 af. Als een firewall TCP 53 blokkeert, vallen legitieme queries weg.
- **Trust Anchor wél op de server gemaakt, maar geen NRPT GPO uitgerold:** Windows-clients controleren het `AD` (Authenticated Data) bit pas actief voor een interne naamruimte zodra een GPO onder *Name Resolution Policy* `Enable DNSSEC in this rule` aanzet.
- **Handmatige KSK-rollover zonder DS-record update bij de bovenliggende zone:** Bij publieke domeinen verbreekt de hele keten als het oude `DS`-record bij de registrar niet tijdig wordt bijgewerkt.

## Controle achteraf

Voer een query uit met de `-DnsSecOk`-switch om te verifiëren dat de server een `RRSIG`-record meestuurt en controleer het operationele RRL-logboek:

```powershell safe
# Vraag het A-record inclusief DNSSEC-handtekening (RRSIG) op bij SRV-DC01
Resolve-DnsName -Name "SRV-DC01.contoso.local" -Type A -Server 10.20.10.5 -DnsSecOk
Get-WinEvent -LogName "Microsoft-Windows-DNSServer/Analytical" -MaxEvents 10 -ErrorAction SilentlyContinue
```
