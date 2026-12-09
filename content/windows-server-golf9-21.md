---
id: wsrv-netwerk-ipv6-dual-stack-server
title: IPv6 dual-stack configureren op Windows Server met PowerShell
category: windows-server
subcategory: Netwerk
description: Configureer IPv6 dual-stack naast IPv4 met NetTCPIP-cmdlets en voorkom netwerkstoringen door IPv6 correct te beheren in plaats van uit te schakelen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, NetTCPIP, IPv6, DNS]
tags: [ipv6, dual-stack, nettcpip, new-netipaddress, disabledcomponents, dns-client, netwerkbeheer, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-dhcp-ipv6-scope-stateful-stateless, wsrv-netwerk-static-routes-persistent, wsrv-netwerk-hosts-file-dns-client-cache]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server is volledig ontworpen en getest met IPv6 ingeschakeld als onderdeel van de standaard netwerkstack. Microsoft ondersteunt het volledig uitschakelen van IPv6 door het vinkje bij de netwerkadapter te verwijderen niet; onderdelen zoals Active Directory-replicatie, DirectAccess, Windows Failover Clustering en diverse interne RPC-koppelingen verwachten een werkende IPv6-stack inclusief loopback (`::1`).

Wanneer een omgeving IPv4 en IPv6 naast elkaar gebruikt (dual-stack), configureer je statische IPv6-adressen, default gateways en DNS-servers op servers bij voorkeur met de `NetTCPIP`-module in PowerShell. Heb je tijdelijk behoefte om IPv4 voorrang te geven boven IPv6 zonder de stack te breken, dan pas je de registerwaarde `DisabledComponents` aan naar `0x20` in plaats van de binding te verwijderen.

| Methode | Doel | Impact op Windows Server | Aanbevolen |
| --- | --- | --- | --- |
| `New-NetIPAddress -AddressFamily IPv6` | Statisch IPv6-adres en gateway instellen | Volledige dual-stack ondersteuning | Ja |
| `Set-DnsClientServerAddress` | IPv4- en IPv6-DNS-servers toewijzen | Consistente naamresolutie | Ja |
| `DisabledComponents = 0x20` | IPv4 verkiezen boven IPv6 | Veilig; IPv6 blijft actief voor systeemdiensten | Bij migraties |
| `ms_tcpip6` binding uitschakelen | IPv6 van NIC loskoppelen | Niet ondersteund; risico op vertragingen en fouten | Nee |

## Stappenplan

Controleer eerst de huidige netwerkadapters, de actieve IPv6-binding en de toegewezen IP-adressen en DNS-instellingen.

```powershell safe
Get-NetAdapter | Where-Object Status -eq "Up" | Select-Object Name, InterfaceIndex, Status
Get-NetAdapterBinding -Name "Ethernet0" -ComponentID "ms_tcpip6"
Get-NetIPAddress -InterfaceAlias "Ethernet0" | Format-Table InterfaceAlias, AddressFamily, IPAddress, PrefixLength, PrefixOrigin
```

Wijs daarna een statisch IPv6-adres (bijvoorbeeld uit een Unique Local Address-reeks `fd00::/8` of een gerouteerde prefix) en DNS-servers toe aan de serverinterface. Schakel indien gewenst router discovery uit op een statisch geconfigureerde server-NIC.

```powershell change admin
# Statisch IPv6-adres en standaardgateway toevoegen op Ethernet0
New-NetIPAddress -InterfaceAlias "Ethernet0" `
    -AddressFamily IPv6 `
    -IPAddress "fd10:20:30::15" `
    -PrefixLength 64 `
    -DefaultGateway "fd10:20:30::1"

# Router Discovery uitschakelen zodat geen extra SLAAC-adressen verschijnen
Set-NetIPInterface -InterfaceAlias "Ethernet0" -AddressFamily IPv6 -RouterDiscovery Disabled

# Zowel IPv4- als IPv6-DNS-servers configureren
Set-DnsClientServerAddress -InterfaceAlias "Ethernet0" `
    -ServerAddresses ("10.20.30.10", "10.20.30.11", "fd10:20:30::10", "fd10:20:30::11")
```

Wil je in een overgangsfase IPv4 voorkeur geven boven IPv6 zonder IPv6 uit te schakelen, stel dan `DisabledComponents` in op `0x20` (decimaal `32`). Een herstart is vereist om deze voorkeur actief te maken.

```powershell change admin
$regPath = "HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip6\Parameters"
New-ItemProperty -Path $regPath -Name "DisabledComponents" -PropertyType DWord -Value 0x20 -Force
```

## Voorbeeld

Onderstaande uitvoer toont de dual-stack configuratie op bestandsserver `SRV-FS01.contoso.local` na het toewijzen van een statisch IPv6-adres en DNS-servers.

```text output
PS C:\> Get-NetIPConfiguration -InterfaceAlias "Ethernet0"

InterfaceAlias       : Ethernet0
InterfaceIndex       : 6
InterfaceDescription : vmxnet3 Ethernet Adapter
NetProfile.Name      : contoso.local
IPv6Address          : fd10:20:30::15
IPv4Address          : 10.20.30.15
IPv6DefaultGateway   : fd10:20:30::1
IPv4DefaultGateway   : 10.20.30.1
DNSServer            : fd10:20:30::10
                       fd10:20:30::11
                       10.20.30.10
                       10.20.30.11
```

## Veelvoorkomende fouten

- **IPv6 volledig uitschakelen via `0xff` of NIC-eigenschappen:** Dit veroorzaakt opstartvertragingen, problemen met Windows Server Failover Clustering en mislukte Exchange- of AD-controles. Gebruik maximaal `0x20` om IPv4 voorkeur te geven.
- **Ongewenste SLAAC-adressen naast het statische adres:** Wanneer Router Advertisements (RA) op het VLAN actief zijn en `RouterDiscovery` op `Enabled` staat, krijgt de server extra tijdelijke adressen. Zet `RouterDiscovery` op `Disabled` voor statische servers.
- **Vergeten AAAA-records in interne DNS:** Als servers wel IPv6 krijgen maar DNS geen dynamische updates accepteert of geen reverse lookup zone (`ip6.arpa`) heeft, werken monitoring en Kerberos-controles via IPv6 niet betrouwbaar.
- **Firewallregels alleen voor IPv4-subnetten:** Beperkte firewallregels met uitsluitend `10.20.30.0/24` blokkeren verkeer via `fd10:20:30::/64`. Voeg altijd beide adresfamilies toe aan beheerregels.

## Controle achteraf

Verifieer de dual-stack adressen, de bereikbaarheid van de IPv6-gateway en de prefix-voorkeurstabel van Windows.

```powershell safe
Get-NetIPConfiguration -InterfaceAlias "Ethernet0"
Test-NetConnection -ComputerName "fd10:20:30::1" -InformationLevel Detailed
Get-NetPrefixPolicy | Sort-Object Precedence -Descending | Format-Table Prefix, Precedence, Label
```

Controleer dat `PingSucceeded` op `True` staat voor de IPv6-gateway en dat bij gebruik van `0x20` het IPv4-mapped prefix `::ffff:0:0/96` een hogere `Precedence` heeft dan `::/0`.
---
id: wsrv-netwerk-static-routes-persistent
title: Statische en persistente IP-routes beheren op Windows Server
category: windows-server
subcategory: Netwerk
description: Voeg statische en persistente IPv4- of IPv6-routes toe en controleer de routeringstabel met New-NetRoute en route.exe.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, NetTCPIP, Routing]
tags: [static route, new-netroute, get-netroute, route.exe, persistentstore, routing table, netwerk, gateway]
wp: [B1-K2-W1, P2-K1-W1]
related: [wsrv-netwerk-ipv6-dual-stack-server, wsrv-netwerk-hosts-file-dns-client-cache, wsrv-netwerk-nat-hyperv-internal-switch]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Servers met meerdere netwerkinterfaces — zoals een apart management-, back-up- of opslagnetwerk — mogen doorgaans maar één standaardgateway (`0.0.0.0/0`) hebben om asymmetrische routering te voorkomen. Om verkeer naar een specifiek achterliggend subnet toch via de tweede interface te sturen, configureer je een statische route.

In Windows Server beheer je routes modern en scriptbaar met de `NetTCPIP`-cmdlets (`Get-NetRoute`, `New-NetRoute`, `Remove-NetRoute`), terwijl het klassieke `route.exe` nog steeds handig is voor snelle inspectie vanaf CMD. Met `New-NetRoute` wordt een route standaard direct in zowel de `ActiveStore` als de `PersistentStore` opgeslagen, zodat deze na een herstart behouden blijft.

| Commando / Cmdlet | Scope | Persistent na herstart | Toepassing |
| --- | --- | --- | --- |
| `Get-NetRoute` | PowerShell (`NetTCPIP`) | Alleen lezen | Overzicht van actieve of opgeslagen routes |
| `New-NetRoute` | PowerShell (`NetTCPIP`) | Ja (standaard) | Nieuwe IPv4- of IPv6-route aanmaken |
| `Find-NetRoute` | PowerShell (`NetTCPIP`) | Alleen lezen | Bepalen welke route Windows kiest voor een doel-IP |
| `route -p add` | Command Prompt | Ja (met `-p`) | Klassieke persistente IPv4-route toevoegen |

## Stappenplan

Bekijk eerst de interface-indexen (`ifIndex`) en de huidige routeringstabel, zodat je zeker weet via welke NIC en next-hop het verkeer moet lopen.

```powershell safe
Get-NetIPInterface -AddressFamily IPv4 | Select-Object InterfaceIndex, InterfaceAlias, InterfaceMetric, ConnectionState
Get-NetRoute -AddressFamily IPv4 | Sort-Object DestinationPrefix | Format-Table ifIndex, DestinationPrefix, NextHop, RouteMetric, PolicyStore
```

Voeg vervolgens een persistente statische route toe voor het back-upnetwerk `10.50.0.0/16` via gateway `10.40.10.1` op interface `Backup-NIC`. Met `-RouteMetric` bepaal je de prioriteit wanneer meerdere routes naar hetzelfde doel bestaan.

```powershell change admin
$ifIndex = (Get-NetAdapter -Name "Backup-NIC").ifIndex

New-NetRoute -DestinationPrefix "10.50.0.0/16" `
    -InterfaceIndex $ifIndex `
    -NextHop "10.40.10.1" `
    -RouteMetric 15 `
    -PolicyStore PersistentStore

# Route ook direct in ActiveStore opnemen indien je alleen PersistentStore specificeerde
New-NetRoute -DestinationPrefix "10.50.0.0/16" `
    -InterfaceIndex $ifIndex `
    -NextHop "10.40.10.1" `
    -RouteMetric 15 `
    -PolicyStore ActiveStore -ErrorAction SilentlyContinue
```

Werk je in een omgeving waar `route.exe` in een batchscript of herstelconsole wordt gebruikt, dan bereik je hetzelfde resultaat met `-p`.

```cmd change admin
route -p add 10.50.0.0 mask 255.255.0.0 10.40.10.1 metric 15
```

Om een foutieve of verouderde route netjes te verwijderen uit zowel het geheugen als het register gebruik je `Remove-NetRoute`.

```powershell change admin
Remove-NetRoute -DestinationPrefix "10.50.0.0/16" -NextHop "10.40.10.1" -Confirm:$false
```

## Voorbeeld

Onderstaande voorbeelduitvoer op `SRV-BKP01.contoso.local` laat zien hoe `Find-NetRoute` bevestigt welk bron-IP en welke next-hop worden gekozen voor een back-upserver in het doelsubnet.

```text output
PS C:\> Find-NetRoute -RemoteIPAddress "10.50.12.20"

IPAddress         : 10.40.10.25
InterfaceIndex    : 9
InterfaceAlias    : Backup-NIC
AddressFamily     : IPv4
Type              : Unicast

ifIndex DestinationPrefix                              NextHop                                  RouteMetric ifMetric PolicyStore
------- -----------------                              -------                                  ----------- -------- -----------
9       10.50.0.0/16                                   10.40.10.1                               15          25       ActiveStore
```

## Veelvoorkomende fouten

- **Meerdere default gateways op één server:** Twee gateways voor `0.0.0.0/0` veroorzaken onvoorspelbare routering en verbroken TCP-sessies. Gebruik één default gateway en stuur overige netwerken via specifieke statische routes.
- **Onbereikbare NextHop op het gekozen subnet:** De opgegeven `NextHop` moet binnen hetzelfde L2-subnet liggen als het IP-adres van de gekozen `InterfaceIndex`, anders weigert Windows de route of gaat het verkeer verloren.
- **Alleen in `ActiveStore` toegevoegd:** Wanneer je zonder `-p` werkt in `route.exe` of expliciet `-PolicyStore ActiveStore` kiest, verdwijnt de route na de eerstvolgende herstart.
- **Asymmetrische retourroute op de router:** Als de doelserver niet weet dat het antwoord via `10.40.10.1` terug moet, blokkeert een stateful firewall het retourverkeer. Controleer altijd beide richtingen.

## Controle achteraf

Controleer of de route zowel actief als persistent aanwezig is en test de verbinding naar het doelnetwerk.

```powershell safe
Get-NetRoute -DestinationPrefix "10.50.0.0/16" -PolicyStore PersistentStore
Find-NetRoute -RemoteIPAddress "10.50.12.20"
Test-NetConnection -ComputerName "10.50.12.20" -TraceRoute
```

In de uitvoer van `Test-NetConnection -TraceRoute` moet de eerste hop exact overeenkomen met de ingestelde `NextHop` (`10.40.10.1`).
---
id: wsrv-netwerk-tcp-offload-rss-tuning
title: Receive Side Scaling (RSS), VMQ en TCP Offloading afstemmen op server-NIC's
category: windows-server
subcategory: Netwerk
description: Inspecteer en optimaliseer RSS, VMQ, Checksum Offload en LSO op fysieke netwerkadapters om CPU-knelpunten en netwerkvertragingen te verhelpen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, NetAdapter, Hyper-V, Netwerkprestaties]
tags: [rss, vmq, tcp offloading, lso, checksum offload, netadapter, performance tuning, hyper-v]
wp: [P2-K1-W1, P2-K2-W1]
related: [windows-server-nic-teaming-lbfo-set, windows-server-nic-teaming-set-switch, windows-server-smb-multichannel-direct-tuning, wsrv-netwerk-lldp-dcb-rdma-converged]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op 10GbE-, 25GbE- en snellere servernetwerkkaarten kan al het inkomende netwerkverkeer niet door één enkele CPU-core worden verwerkt zonder pakketverlies of hoge latency. Windows Server gebruikt daarom hardwareversnelling zoals Receive Side Scaling (RSS) voor hostverkeer, Virtual Machine Queue (VMQ) voor Hyper-V-VM's en TCP-offloading (Checksum Offload en Large Send Offload) om rekenwerk van de CPU naar de netwerkkaart te verplaatsen.

Onjuiste toewijzing van processorbereiken of verouderde NIC-drivers kunnen echter het omgekeerde effect hebben: core 0 raakt 100% belast of TCP-sessies haperen door foutieve LSO-implementaties. Met de `NetAdapter`-cmdlets controleer je de actuele hardware-instellingen en stem je RSS-processorbereiken af op de NUMA-topologie van de server.

| Functie | Cmdlet voor inspectie | Doel | Aandachtspunt |
| --- | --- | --- | --- |
| RSS | `Get-NetAdapterRss` | Verdeelt inkomend hostverkeer over meerdere CPU-cores | Voorkom overlap op core 0 bij drukke hosts |
| VMQ | `Get-NetAdapterVmq` | Wijst hardware-queues direct toe aan Hyper-V-VM's | Stem `BaseProcessorNumber` af per NIC in een team |
| Checksum Offload | `Get-NetAdapterChecksumOffload` | Laat NIC IPv4/TCP/UDP-checksums berekenen | Standaard aan laten op moderne drivers |
| LSO (v1/v2) | `Get-NetAdapterLso` | Laat NIC grote TCP-pakketten segmenteren | Alleen uitschakelen bij bewezen driverbug |

## Stappenplan

Inventariseer eerst de fysieke adapters en bekijk de huidige instellingen voor RSS, VMQ, Checksum Offload en LSO.

```powershell safe
Get-NetAdapter | Where-Object { $_.Status -eq "Up" -and $_.HardwareInterface -eq $true } |
    Select-Object Name, InterfaceDescription, LinkSpeed, DriverVersion

Get-NetAdapterRss | Select-Object Name, Enabled, NumberOfReceiveQueues, BaseProcessorNumber, MaxProcessorNumber, Profile
Get-NetAdapterVmq | Select-Object Name, Enabled, BaseProcessorNumber, MaxProcessors, NumberOfReceiveQueues
Get-NetAdapterLso | Select-Object Name, V1IPv4Enabled, IPv4Enabled, IPv6Enabled
```

Stel bij een server met twee 10GbE-NIC's (`NIC-Data1` en `NIC-Data2`) op een systeem met voldoende cores een niet-overlappend RSS-processorbereik in en houd core 0 vrij voor algemene systeemtaken. Let op: bij wijzigingen aan RSS of offload-instellingen reset de NIC-driver kort de link (enkele seconden netwerkonderbreking).

```powershell change admin
# RSS inschakelen en niet-overlappende cores toewijzen per fysieke NIC
Set-NetAdapterRss -Name "NIC-Data1" -Enabled $true -BaseProcessorNumber 2 -MaxProcessorNumber 8 -NumberOfReceiveQueues 4 -Profile ClosestStatic
Set-NetAdapterRss -Name "NIC-Data2" -Enabled $true -BaseProcessorNumber 10 -MaxProcessorNumber 16 -NumberOfReceiveQueues 4 -Profile ClosestStatic
```

Wanneer je tijdens troubleshooting aantoonbaar TCP-retransmissies of haperende bulktransfers door een defecte NIC-driver vaststelt, kun je LSO tijdelijk uitschakelen voor isolatietests. Update daarna altijd eerst de NIC-driver en firmware voordat je het definitief laat uitstaan.

```powershell change admin
Disable-NetAdapterLso -Name "NIC-Data1" -IPv4 -IPv6
```

## Voorbeeld

Onderstaande uitvoer van `SRV-HV01.contoso.local` toont twee 25GbE-adapters met gescheiden RSS-processorbereiken en actieve queues.

```text output
PS C:\> Get-NetAdapterRss | Select-Object Name, Enabled, NumberOfReceiveQueues, BaseProcessorNumber, MaxProcessorNumber, Profile

Name      Enabled NumberOfReceiveQueues BaseProcessorNumber MaxProcessorNumber Profile
----      ------- --------------------- ------------------- ------------------ -------
NIC-Data1    True                     4                   2                  8 ClosestStatic
NIC-Data2    True                     4                  10                 16 ClosestStatic
```

## Veelvoorkomende fouten

- **RSS- en VMQ-cores op core 0 laten beginnen:** Core 0 verwerkt veel Windows-interrupts en systeemtaken; bij hoge netwerkbelasting ontstaat een bottleneck. Start bij voorkeur op core 2 (of op een even nummer bij Hyper-Threading).
- **Offloading blind uitschakelen als "best practice":** Op moderne 10GbE/25GbE-kaarten verhoogt het onnodig uitschakelen van Checksum Offload en LSO het CPU-gebruik drastisch. Schakel dit alleen uit om een driverprobleem aan te tonen.
- **Vergeten dat wijzigingen een korte link-flap veroorzaken:** Het aanpassen van RSS, VMQ of LSO herinitialiseert de adapter. Voer dit altijd uit in een onderhoudsvenster of op een redundant teamlid.
- **Onjuiste NUMA-koppeling bij dual-socket servers:** Als een NIC fysiek op PCIe-slot van NUMA-node 1 zit maar RSS-cores op NUMA-node 0 gebruikt, neemt de geheugenlatency toe. Controleer `NumaNode` in `Get-NetAdapterHardwareInfo`.

## Controle achteraf

Controleer de actieve RSS-verdeling, globale offload-instellingen en eventuele pakketfouten na de wijziging.

```powershell safe
Get-NetAdapterHardwareInfo | Select-Object Name, NumaNode, PciBus, PciDevice
Get-NetOffloadGlobalSetting | Select-Object ReceiveSideScaling, ReceiveSegmentCoalescing, NetworkDirect
Get-NetAdapterStatistics -Name "NIC-Data1", "NIC-Data2" | Select-Object Name, ReceivedUnicastPackets, ReceivedDiscardedPackets, OutboundDiscardedPackets
```

Verifieer dat `ReceivedDiscardedPackets` niet meer oploopt onder belasting en dat de RSS-queues zijn toegewezen binnen de NUMA-node van de betreffende netwerkkaart.
---
id: wsrv-netwerk-hosts-file-dns-client-cache
title: DNS-clientcache, interface-metriek en het hosts-bestand beheren
category: windows-server
subcategory: Netwerk
description: Diagnoseer naamresolutieproblemen op Windows Server door de DNS-clientcache, interface-metrieken en het lokale hosts-bestand te inspecteren en corrigeren.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, DNS, NetTCPIP]
tags: [dns cache, hosts bestand, clear-dnsclientcache, resolve-dnsname, interface metric, naamresolutie, troubleshooting, ipconfig]
wp: [B1-K2-W2, P2-K2-W1]
related: [wsrv-netwerk-ipv6-dual-stack-server, wsrv-netwerk-static-routes-persistent, wsrv-netwerk-proxy-winhttp-netsh]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een server na een IP-wijziging of migratie nog steeds verbinding maakt met een oud IP-adres, ligt de oorzaak vaak lokaal op de server zelf. Windows Server raadpleegt bij naamresolutie namelijk eerst de lokale DNS-clientcache (waarin ook het `hosts`-bestand wordt geladen) en pas daarna de geconfigureerde DNS-servers op volgorde van de laagste interface-metriek.

Een vergeten statische regel in `C:\Windows\System32\drivers\etc\hosts` of een verkeerde interface-metriek bij een multi-homed server kan subtiele storingen veroorzaken die in Active Directory DNS niet zichtbaar zijn. Met PowerShell controleer je snel de volledige resolutieketen zonder handmatig door menu's te klikken.

| Onderdeel | Inspectie-cmdlet | Beheeractie | Rol in naamresolutie |
| --- | --- | --- | --- |
| Lokale DNS-cache | `Get-DnsClientCache` | `Clear-DnsClientCache` | Slaat recente positieve en negatieve antwoorden op |
| `hosts`-bestand | `Get-Content ...\etc\hosts` | Handmatig of via script aanpassen | Overschrijft DNS-antwoorden lokaal |
| DNS-servers per NIC | `Get-DnsClientServerAddress` | `Set-DnsClientServerAddress` | Bepaalt welke DNS-servers worden bevraagd |
| Interface-metriek | `Get-NetIPInterface` | `Set-NetIPInterface -InterfaceMetric` | Bepaalt welke NIC voorrang krijgt bij DNS-queries |

## Stappenplan

Controleer eerst de lokale DNS-cache, eventuele actieve regels in het `hosts`-bestand en de DNS-servers per netwerkinterface.

```powershell safe
# Alle niet-commentaarregels in het hosts-bestand tonen
Get-Content -Path "$env:SystemRoot\System32\drivers\etc\hosts" |
    Where-Object { $_ -and ($_ -notmatch "^\s*#") }

# Specifieke entry opzoeken in de lokale DNS-clientcache
Get-DnsClientCache -Name "*contoso.local*" | Format-Table Entry, Type, Data, TimeToLive

# DNS-servers en interface-metriek per NIC tonen
Get-NetIPInterface -AddressFamily IPv4 | Sort-Object InterfaceMetric |
    Format-Table InterfaceIndex, InterfaceAlias, InterfaceMetric, AutomaticMetric
Get-DnsClientServerAddress -AddressFamily IPv4 | Format-Table InterfaceAlias, ServerAddresses
```

Leeg de DNS-clientcache wanneer verouderde of negatieve cache-entries aanwezig zijn. Wil je een specifieke NIC (zoals het productienetwerk `Ethernet0`) voorrang geven bij DNS-verzoeken boven een beheer- of back-up-NIC, verlaag dan de interface-metriek.

```powershell change admin
# DNS-clientcache legen
Clear-DnsClientCache

# Productie-NIC expliciet een lagere (hogere prioriteit) metriek geven
Set-NetIPInterface -InterfaceAlias "Ethernet0" -AddressFamily IPv4 -InterfaceMetric 10
Set-NetIPInterface -InterfaceAlias "Backup-NIC" -AddressFamily IPv4 -InterfaceMetric 50
```

Voer alleen in uitzonderingsgevallen (zoals tijdelijke migratietests) een regel toe aan het `hosts`-bestand en documenteer deze direct zodat hij na de migratie wordt verwijderd.

```powershell change admin
Add-Content -Path "$env:SystemRoot\System32\drivers\etc\hosts" -Value "`r`n10.20.30.45`tapp-migratie.contoso.local # Tijdelijk voor migratie"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP01.contoso.local` laat zien hoe `Resolve-DnsName` het verschil aantoont tussen resolutie uit de lokale cache/hosts (`-CacheOnly`) en een directe query op de DNS-server (`-DnsOnly`).

```text output
PS C:\> Resolve-DnsName -Name "app-migratie.contoso.local" -CacheOnly

Name                                           Type   TTL   Section    IPAddress
----                                           ----   ---   -------    ---------
app-migratie.contoso.local                     A      86400 Answer     10.20.30.45

PS C:\> Resolve-DnsName -Name "app-migratie.contoso.local" -DnsOnly -Server "10.20.30.10"

Name                                           Type   TTL   Section    IPAddress
----                                           ----   ---   -------    ---------
app-migratie.contoso.local                     A      1200  Answer     10.20.30.22
```

## Veelvoorkomende fouten

- **Vergeten regel in `hosts` blijft maanden actief:** Omdat Windows het `hosts`-bestand automatisch in de DNS-clientcache laadt, blijft een oude override actief zelfs na `Clear-DnsClientCache`. Verwijder tijdelijke entries altijd na afronding.
- **DNS-server ingesteld op back-up- of opslag-NIC:** Als een tweede NIC zonder route naar de domeincontrollers toch een DNS-server of lagere metriek heeft, ontstaan time-outs bij aanmelding en GPO-verwerking. Laat DNS leeg op geïsoleerde opslag-NIC's.
- **Negatieve caching over het hoofd gezien:** Wanneer een DNS-record tijdelijk niet bestond, slaat Windows dit negatieve antwoord op in de cache. Met `Clear-DnsClientCache` forceer je direct een nieuwe query.
- **Verkeerde extensie bij opslaan van `hosts`:** Bij handmatig bewerken in Kladblok wordt het bestand soms opgeslagen als `hosts.txt`. Controleer met `Get-ChildItem "$env:SystemRoot\System32\drivers\etc"` dat het bestand geen extensie heeft.

## Controle achteraf

Test zowel de standaard naamresolutie als een directe DNS-query en bevestig dat de cache het verwachte IP-adres bevat.

```powershell safe
Resolve-DnsName -Name "srv-dc01.contoso.local" -Type A
Get-DnsClientCache -Name "srv-dc01.contoso.local" | Format-Table Entry, Data, TimeToLive
```

Controleer dat `Resolve-DnsName` het juiste IP-adres teruggeeft zonder onverwachte verschillen tussen `-CacheOnly` en `-DnsOnly`.
---
id: wsrv-netwerk-ipsec-connection-security-rules
title: Connection Security Rules (IPsec) voor server-naar-server encryptie configureren
category: windows-server
subcategory: Beveiliging
description: Beveilig en versleutel netwerkverkeer tussen Windows Servers met IPsec Connection Security Rules via de NetSecurity PowerShell-module.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, NetSecurity, IPsec, Windows Defender Firewall]
tags: [ipsec, connection security rules, new-netipsecrule, kerberos, encryptie, firewall, server-naar-server, beveiliging]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-firewall-rolregels-beheernetwerk, wsrv-netwerk-smb-port-445-alternatieve-poort, wsrv-netwerk-portproxy-netsh-forwarding]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke legacy-applicatie of interne serverdienst ondersteunt standaard TLS 1.3 of applicatie-encryptie. Met Windows Defender Firewall Connection Security Rules (IPsec) dwing je op netwerklaag wederzijdse authenticatie en versleuteling af tussen twee of meer Windows Servers, zonder de applicatie zelf te hoeven aanpassen.

In een Active Directory-domein is Kerberos V5 (machine-authenticatie) de meest schaalbare authenticatiemethode, omdat je geen gedeelde wachtwoorden hoeft te beheren. Met PowerShell bouw je eerst een Phase 1-authenticatieset en een Quick Mode-encryptieset, en koppel je die aan een IPsec-regel die op beide communicerende servers (of via GPO) wordt uitgerold.

| Component | PowerShell-cmdlet | Functie |
| --- | --- | --- |
| Phase 1 Auth Proposal | `New-NetIPsecAuthProposal` | Kiest authenticatiemethode (bijv. Kerberos of certificaat) |
| Phase 1 Auth Set | `New-NetIPsecPhase1AuthSet` | Groepeert een of meer authenticatievoorstellen |
| Quick Mode Crypto Set | `New-NetIPsecQuickModeCryptoSet` | Definieert ESP-encryptie (bijv. AES-GCM-256) |
| Connection Security Rule | `New-NetIPsecRule` | Past IPsec toe op specifieke IP-adressen, poorten en profielen |

## Stappenplan

Controleer eerst of er al Connection Security Rules actief zijn en of de firewalldienst draait op het domeinprofiel.

```powershell safe
Get-Service -Name "mpssvc", "IKEEXT" | Select-Object Name, Status, StartType
Get-NetIPsecRule | Select-Object Name, DisplayName, Enabled, InboundSecurity, OutboundSecurity
```

Maak daarna op beide servers (`SRV-APP01` met `10.20.30.21` en `SRV-SQL01` met `10.20.30.22`) de authenticatie- en encryptiesets aan en koppel deze aan een regel die alleen verkeer op TCP-poort 1433 verplicht versleutelt. Test bij een eerste uitrol altijd eerst met `Request` in plaats van `Require` voordat je strikt afdwingt.

```powershell change admin
# 1. Machine-authenticatie via Kerberos definieren
$authProposal = New-NetIPsecAuthProposal -Machine -Kerberos
New-NetIPsecPhase1AuthSet -Name "Auth-AD-Kerberos" `
    -DisplayName "AD Machine Kerberos" `
    -Proposal $authProposal

# 2. Quick Mode encryptie met ESP AES-GCM-256 definieren
$qmProposal = New-NetIPsecQuickModeCryptoProposal -Encapsulation ESP -Encryption AESGCM256 -ESPHash AESGCM256
New-NetIPsecQuickModeCryptoSet -Name "QM-ESP-AESGCM256" `
    -DisplayName "ESP AES-GCM 256-bit" `
    -Proposal $qmProposal

# 3. IPsec-regel aanmaken (op SRV-APP01 richting SRV-SQL01; op SRV-SQL01 adressen omdraaien)
New-NetIPsecRule -Name "IPsec-APP-naar-SQL" `
    -DisplayName "Versleutel SQL-verkeer tussen APP01 en SQL01" `
    -InboundSecurity Require `
    -OutboundSecurity Require `
    -LocalAddress "10.20.30.21" `
    -RemoteAddress "10.20.30.22" `
    -Protocol TCP `
    -RemotePort 1433 `
    -Phase1AuthSet "Auth-AD-Kerberos" `
    -QuickModeCryptoSet "QM-ESP-AESGCM256" `
    -Profile Domain
```

Zorg daarnaast dat de firewallregel op de ontvangende server verkeer alleen toestaat wanneer IPsec-beveiliging actief is (`-Authentication Required`).

```powershell change admin
New-NetFirewallRule -Name "Allow-SQL-IPsec-Only" `
    -DisplayName "SQL TCP 1433 alleen via IPsec" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalPort 1433 `
    -Action Allow `
    -Authentication Required `
    -Encryption Required `
    -Profile Domain
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP01.contoso.local` toont een actief opgebouwde Main Mode- en Quick Mode Security Association na het testen van poort 1433 naar `SRV-SQL01`.

```text output
PS C:\> Get-NetIPsecMainModeSA | Select-Object LocalEndpoint, RemoteEndpoint, CipherAlgorithm, HashAlgorithm

LocalEndpoint RemoteEndpoint CipherAlgorithm HashAlgorithm
------------- -------------- --------------- -------------
10.20.30.21   10.20.30.22    AES256          SHA256

PS C:\> Get-NetIPsecQuickModeSA | Select-Object LocalEndpoint, RemoteEndpoint, FirstTransformType, FirstIntegrityAlgorithm

LocalEndpoint RemoteEndpoint FirstTransformType FirstIntegrityAlgorithm
------------- -------------- ------------------ -----------------------
10.20.30.21   10.20.30.22    ESPAuthAndCipher   AESGCM256
```

## Veelvoorkomende fouten

- **Regel maar op één server geconfigureerd met `Require`:** Als de tegenpartij geen overeenkomende IPsec-regel heeft, worden alle pakketten geweigerd. Rol regels gelijktijdig uit via GPO of begin met `Request` in plaats van `Require`.
- **UDP 500, UDP 4500 of IP-protocol 50 (ESP) geblokkeerd door tussenliggende firewall:** Tussen subnetten moet de netwerkfirewall IKE/NAT-T en ESP doorlaten, anders blijft de onderhandeling hangen.
- **Kerberos-tijdsverschil groter dan 5 minuten:** Bij Kerberos-authenticatie mislukt Phase 1 direct als de systeemklok van een van beide servers afwijkt. Controleer `w32tm /query /status`.
- **Verkeer naar domeincontrollers per ongeluk afgedwongen:** Sluit domeincontrollers uit bij brede IPsec-regels, anders kan de server geen Kerberos-ticket ophalen om de IPsec-sessie op te bouwen (kip-en-eiprobleem).

## Controle achteraf

Genereer een testverbinding en controleer of zowel de Main Mode SA als de Quick Mode SA actief worden opgebouwd.

```powershell safe
Test-NetConnection -ComputerName "10.20.30.22" -Port 1433
Get-NetIPsecMainModeSA | Format-Table LocalEndpoint, RemoteEndpoint, CipherAlgorithm, KeyModule
Get-NetIPsecQuickModeSA | Format-Table LocalEndpoint, RemoteEndpoint, FirstTransformType, FirstIntegrityAlgorithm
```

In de uitvoer moeten beide endpoints verschijnen met `ESPAuthAndCipher` en `AESGCM256`. Zie je geen SA's, controleer dan het Security-eventlog op Event ID 4653 of 5451.
---
id: wsrv-netwerk-smb-port-445-alternatieve-poort
title: SMB over alternatieve TCP-poorten in Windows Server 2025 configureren
category: windows-server
subcategory: Bestandsservers
description: Configureer en test alternatieve TCP-poorten voor SMB-shares in Windows Server 2025 wanneer standaardpoort 445 door netwerkbeleid is geblokkeerd.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, SMB, NetSecurity]
tags: [smb, alternatieve poort, tcp 445, windows server 2025, new-smbserveralternativeport, new-smbmapping, firewall, bestandsserver]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-firewall-rolregels-beheernetwerk, windows-server-smb-multichannel-direct-tuning, wsrv-netwerk-ipsec-connection-security-rules]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditioneel gebruikt SMB uitsluitend TCP-poort 445, die door veel internetproviders, VPN-gateways en gesegmenteerde firewalls standaard wordt geblokkeerd. Windows Server 2025 (in combinatie met Windows 11 24H2 of Windows Server 2025 als client) introduceert ondersteuning voor SMB over alternatieve TCP-, QUIC- en RDMA-poorten.

Met `New-SmbServerAlternativePort` laat je de SMB-server luisteren op een zelfgekozen poort, zoals TCP 5445, zonder dat je een losse portproxy hoeft te bouwen. Op deze manier blijven SMB-signing, SMB-encryptie en Kerberos-authenticatie volledig intact over de alternatieve poort.

| Cmdlet / Commando | Uitvoeren op | Functie |
| --- | --- | --- |
| `New-SmbServerAlternativePort` | SMB-server (WS 2025) | Voegt extra luisterpoort toe aan SMB-server |
| `Get-SmbServerAlternativePort` | SMB-server (WS 2025) | Toont geconfigureerde alternatieve SMB-poorten |
| `New-SmbMapping -TcpPort` | Client (Win11 24H2 / WS 2025) | Koppelt een netwerkshare via de alternatieve TCP-poort |
| `Get-SmbConnection` | Client | Controleert actieve SMB-sessie en dialect |

## Stappenplan

Controleer op de Windows Server 2025-bestandsserver eerst de huidige SMB-configuratie en of er al alternatieve poorten zijn ingesteld.

```powershell safe
Get-SmbServerConfiguration | Select-Object EnableSMB2Protocol, EncryptData, RequireSecuritySignature
Get-SmbServerAlternativePort
```

Voeg daarna TCP-poort `5445` toe als alternatieve SMB-poort voor de standaard SMB-instantie en open deze poort gericht in Windows Defender Firewall voor het toegestane cliëntsubnet.

```powershell change admin
# Alternatieve SMB-poort 5445 configureren op de bestandsserver
New-SmbServerAlternativePort -TransportType Tcp -Port 5445 -EnableInstances Default

# Inkomende firewallregel aanmaken voor het toegestane subnet
New-NetFirewallRule -Name "Allow-SMB-AltPort-5445" `
    -DisplayName "SMB Alternatieve TCP-poort 5445" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalPort 5445 `
    -RemoteAddress "10.20.40.0/24" `
    -Action Allow `
    -Profile Domain
```

Test de verbinding vanaf een Windows Server 2025- of Windows 11 24H2-client met `New-SmbMapping` en de parameter `-TcpPort`. Gebruik optioneel SMB-encryptie op de share voor extra beveiliging.

```powershell change admin
New-SmbMapping -LocalPath "Z:" -RemotePath "\\SRV-FS01.contoso.local\Projecten" -TcpPort 5445
```

## Voorbeeld

Onderstaande uitvoer toont het aanmaken van de alternatieve poort op `SRV-FS01.contoso.local` en de verificatie van de luisterende poort.

```text output
PS C:\> Get-SmbServerAlternativePort

TransportType Port Instances
------------- ---- ---------
Tcp           5445 {Default}

PS C:\> Get-NetTCPConnection -LocalPort 5445 -State Listen | Select-Object LocalAddress, LocalPort, State, OwningProcess

LocalAddress LocalPort  State OwningProcess
------------ ---------  ----- -------------
::                5445 Listen             4
0.0.0.0           5445 Listen             4
```

## Veelvoorkomende fouten

- **Testen vanaf een oudere client (Windows Server 2022 of Windows 10):** Oudere Windows-versies ondersteunen de parameter `-TcpPort` in `New-SmbMapping` en `/TCPPORT:` in `net use` niet. Zowel server als client moeten Windows Server 2025 of Windows 11 24H2 draaien.
- **Alleen poort 5445 op de server geopend maar niet op de netwerkfirewall:** Tussen VLAN's of over een VPN-tunnel moet TCP 5445 expliciet worden toegestaan.
- **Verwachten dat Windows Verkenner automatisch poort 5445 kiest:** Zonder expliciete mapping met `-TcpPort` (of een client-mappingbeleid) probeert Verkenner standaard poort 445.
- **Geen SMB-encryptie ingeschakeld over niet-vertrouwde netwerken:** Een andere poort biedt geen beveiliging tegen meeluisteren. Schakel altijd `EncryptData` in op de share of server.

## Controle achteraf

Controleer op de server of poort 5445 actief luistert en verifieer op de client de actieve SMB-verbinding en versleuteling.

```powershell safe
# Op de bestandsserver
Get-SmbServerAlternativePort
Get-NetTCPConnection -LocalPort 5445 -State Listen

# Op de client
Test-NetConnection -ComputerName "SRV-FS01.contoso.local" -Port 5445
Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, Encrypted
```

Bevestig dat `TcpTestSucceeded` op `True` staat en dat `Get-SmbConnection` een actief SMB 3.1.1-dialect toont.
---
id: wsrv-netwerk-lldp-dcb-rdma-converged
title: Data Center Bridging (DCB), PFC en ETS configureren voor RDMA-opslagnetwerken
category: windows-server
subcategory: Netwerk
description: Configureer Data Center Bridging, Priority Flow Control en Enhanced Transmission Selection voor stabiele RoCE/RDMA- en SMB Direct-opslagnetwerken.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, DCB, RDMA, SMB Direct]
tags: [dcb, pfc, ets, rdma, roce, smb direct, netqos, converged network]
wp: [P2-K1-W1, P2-K1-W2]
related: [windows-server-smb-direct-rdma-concept, windows-server-smb-multichannel-direct-tuning, windows-server-hyper-v-set-qos-netwerk, wsrv-netwerk-tcp-offload-rss-tuning]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

RDMA over Converged Ethernet (RoCEv2) levert extreem lage latency en hoge doorvoersnelheid voor SMB Direct en Storage Spaces Direct (S2D), maar is zeer gevoelig voor pakketverlies. Data Center Bridging (DCB) voorkomt dit pakketverlies op Ethernet-niveau door twee mechanismen te combineren: Priority Flow Control (PFC) voor lossless pauzeren per verkeersklasse, en Enhanced Transmission Selection (ETS) voor gegarandeerde bandbreedtereservering.

De DCB-instellingen op elke Windows Server-node moeten exact overeenkomen met de configuratie op de fysieke Top-of-Rack-switches. In de praktijk schakel je DCBX `Willing` op Windows-hosts vaak uit (`$false`) zodat de host altijd zijn eigen, gecontroleerde PowerShell-configuratie afdwingt in plaats van onverwachte switch-wijzigingen over te nemen.

| DCB-onderdeel | Cmdlet | Voorbeeldwaarde | Doel |
| --- | --- | --- | --- |
| Windows-feature | `Install-WindowsFeature Data-Center-Bridging` | Geïnstalleerd | Voegt DCB- en NetQos-ondersteuning toe |
| QoS-beleid | `New-NetQosPolicy` | SMB Direct (poort 445) -> Prioriteit 3 | Labelt opslagverkeer met 802.1p-prioriteit |
| PFC | `Enable-NetQosFlowControl` | Prioriteit 3 | Maakt prioriteit 3 lossless op Ethernet |
| ETS | `New-NetQosTrafficClass` | 50% bandbreedte voor SMB | Reserveert minimale doorvoer bij congestie |

## Stappenplan

Installeer eerst de functie `Data-Center-Bridging` en controleer welke netwerkadapters RDMA ondersteunen.

```powershell safe
Get-WindowsFeature -Name "Data-Center-Bridging"
Get-NetAdapterRdma | Select-Object Name, Enabled, MaxQueuePairCount, OperationalState
```

Installeer de feature (indien nog niet aanwezig) en configureer vervolgens de QoS-policies, PFC op prioriteit 3, ETS-bandbreedtereservering en adapter-QoS voor de opslag-NIC's `NIC-Storage1` en `NIC-Storage2`.

```powershell change admin
Install-WindowsFeature -Name "Data-Center-Bridging"

# 1. QoS-beleid voor SMB Direct (prioriteit 3) en cluster-heartbeats (prioriteit 7)
New-NetQosPolicy -Name "SMB-Direct" -NetDirectPortMatchCondition 445 -PriorityValue8021Action 3
New-NetQosPolicy -Name "Cluster-Heartbeat" -Cluster -PriorityValue8021Action 7
New-NetQosPolicy -Name "Default-Traffic" -Default -PriorityValue8021Action 0

# 2. PFC alleen inschakelen op prioriteit 3 (overige prioriteiten uit)
Disable-NetQosFlowControl -Priority 0,1,2,4,5,6,7
Enable-NetQosFlowControl -Priority 3

# 3. ETS-verkeersklassen en bandbreedtereservering instellen
New-NetQosTrafficClass -Name "SMB" -Priority 3 -BandwidthPercentage 50 -Algorithm ETS
New-NetQosTrafficClass -Name "Cluster" -Priority 7 -BandwidthPercentage 2 -Algorithm ETS

# 4. DCBX Willing uitschakelen zodat lokale hostconfiguratie leidend blijft
Set-NetQosDcbxSetting -Willing $false

# 5. Adapter-QoS en RDMA inschakelen op de opslag-NIC's
Enable-NetAdapterQos -Name "NIC-Storage1", "NIC-Storage2"
Enable-NetAdapterRdma -Name "NIC-Storage1", "NIC-Storage2"
```

## Voorbeeld

Onderstaande uitvoer op cluster-node `SRV-S2D01.contoso.local` bevestigt dat de lokale DCB-configuratie operationeel is op de opslagadapter en dat SMB Direct RDMA-capaciteit herkent.

```text output
PS C:\> Get-NetAdapterQos -Name "NIC-Storage1"

Name           : NIC-Storage1
Enabled        : True
Capabilities   : Hardware Current
                 MacSecBypass : NotSupported
                 DcbxSupport  : IEEE
                 NumTCs(Max/ETS/PFC) : 8/8/8
OperationalTrafficClasses :
                 TC TSA Bandwidth Priorities
                 -- --- --------- ----------
                  0 ETS 48%       0-2,4-6
                  1 ETS 50%       3
                  2 ETS 2%        7
OperationalFlowControl : Priority 3 Enabled
```

## Veelvoorkomende fouten

- **Mismatch tussen host en fysieke switch:** Als de switch PFC op prioriteit 4 gebruikt terwijl Windows prioriteit 3 instelt, treden direct pakketverlies en terugval van RDMA naar standaard TCP op. Stem prioriteit, VLAN-tagging en MTU altijd af met de netwerkbeheerder.
- **Geen 802.1Q VLAN-tag op het opslagverkeer:** De 802.1p-prioriteitsbits zitten in de VLAN-header. Op een untagged access-poort zonder VLAN-tag wordt prioriteit 3 vaak genegeerd door de switch.
- **PFC op alle prioriteiten inschakelen:** PFC mag uitsluitend aanstaan op de RDMA-prioriteit (meestal 3). PFC op prioriteit 0 kan pauzestormen veroorzaken die het hele netwerk stilleggen.
- **Verkeerde RDMA-modus op de NIC (iWARP vs. RoCEv2):** Sommige adapters ondersteunen zowel iWARP als RoCEv2; controleer via `Get-NetAdapterAdvancedProperty` dat alle nodes dezelfde modus gebruiken.

## Controle achteraf

Controleer de operationele QoS-status, de actieve RDMA-interfaces binnen SMB en of RDMA-sessies daadwerkelijk verkeer verwerken.

```powershell safe
Get-NetAdapterQos -Name "NIC-Storage1", "NIC-Storage2"
Get-NetQosPolicy | Select-Object Name, PriorityValue8021Action, NetDirectPortMatchCondition
Get-SmbServerNetworkInterface | Select-Object InterfaceIndex, IpAddress, RdmaCapable, RssCapable, LinkSpeed
```

Controleer dat `RdmaCapable` op `True` staat voor de opslag-IP-adressen en dat `OperationalFlowControl` exact `Priority 3 Enabled` toont.
---
id: wsrv-netwerk-nat-hyperv-internal-switch
title: Hyper-V NAT-netwerk (New-NetNat) inrichten voor geïsoleerde test-VM's
category: windows-server
subcategory: Virtualisatie
description: Bouw een geïsoleerd Hyper-V Internal Switch-netwerk met WinNAT zodat test-VM's uitgaande internettoegang hebben zonder het productienetwerk te belasten.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Hyper-V, NetNat, NetTCPIP]
tags: [hyper-v, new-netnat, nat switch, internal switch, testlab, virtualisatie, port forwarding, winnat]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-hyper-v-set-qos-netwerk, wsrv-netwerk-static-routes-persistent, wsrv-netwerk-portproxy-netsh-forwarding]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor testlabs, patchvalidatie of geïsoleerde ontwikkel-VM's wil je virtuele machines vaak loskoppelen van het bedrijfs-VLAN, zodat eigen DHCP-servers of domeincontrollers geen conflicten veroorzaken op het productienetwerk. Tegelijkertijd hebben die VM's vaak uitgaande internettoegang nodig voor Windows Update of PowerShell-modules.

Met een Hyper-V `Internal` virtual switch in combinatie met Windows NAT (`New-NetNat`) fungeert de Hyper-V-host zelf als NAT-router voor het interne labsubnet. De VM's krijgen een privé-IP-adres (bijvoorbeeld in `192.168.100.0/24`) met het host-IP als gateway, en via statische NAT-mappings kun je indien nodig één specifieke poort van buitenaf doorzetten.

| Stap | PowerShell-cmdlet | Functie |
| --- | --- | --- |
| 1. Switch aanmaken | `New-VMSwitch -SwitchType Internal` | Maakt geïsoleerde virtuele switch tussen host en VM's |
| 2. Gateway-IP instellen | `New-NetIPAddress` | Geeft de host-vNIC het gateway-IP van het labsubnet |
| 3. NAT activeren | `New-NetNat` | Schakelt uitgaande NAT in voor het gekozen subnet |
| 4. Poort doorzetten (optioneel) | `Add-NetNatStaticMapping` | Maakt één specifieke VM-dienst bereikbaar via host-IP |

## Stappenplan

Controleer eerst welke Hyper-V switches en NAT-netwerken al bestaan. Houd er rekening mee dat Windows Server standaard slechts één `NetNat`-instantie tegelijk ondersteunt.

```powershell safe
Get-VMSwitch | Select-Object Name, SwitchType, NetAdapterInterfaceDescription
Get-NetNat
```

Maak daarna de interne switch `NAT-LabSwitch` aan, wijs gateway-IP `192.168.100.1/24` toe aan de nieuw verschenen virtuele hostadapter en activeer WinNAT op dat subnet.

```powershell change admin
# 1. Interne Hyper-V switch aanmaken
New-VMSwitch -Name "NAT-LabSwitch" -SwitchType Internal

# 2. Interface-index van de nieuwe vEthernet-adapter ophalen en gateway-IP instellen
$natAdapter = Get-NetAdapter -Name "vEthernet (NAT-LabSwitch)"
New-NetIPAddress -IPAddress "192.168.100.1" -PrefixLength 24 -InterfaceIndex $natAdapter.ifIndex

# 3. NAT-netwerk aanmaken voor het interne subnet
New-NetNat -Name "LabNAT" -InternalIPInterfaceAddressPrefix "192.168.100.0/24"
```

Wil je vanaf het beheernetwerk via RDP op poort `3390` van de Hyper-V-host direct naar test-VM `192.168.100.10` (poort `3389`) verbinden, voeg dan een statische mapping en firewallregel toe.

```powershell change admin
Add-NetNatStaticMapping -NatName "LabNAT" `
    -Protocol TCP `
    -ExternalIPAddress "0.0.0.0/24" `
    -ExternalPort 3390 `
    -InternalIPAddress "192.168.100.10" `
    -InternalPort 3389

New-NetFirewallRule -Name "Allow-LabNAT-RDP-3390" `
    -DisplayName "Hyper-V LabNAT RDP naar VM01" `
    -Direction Inbound -Protocol TCP -LocalPort 3390 -Action Allow -Profile Domain
```

## Voorbeeld

Onderstaande uitvoer op `SRV-HV02.contoso.local` toont de ingerichte NAT-instantie en de statische mapping naar de test-VM.

```text output
PS C:\> Get-NetNat

Name                             : LabNAT
ExternalIPInterfaceAddressPrefix :
InternalIPInterfaceAddressPrefix : 192.168.100.0/24
IcmpQueryTimeout                 : 30
TcpEstablishedConnectionTimeout  : 1800
TcpTransientConnectionTimeout    : 120
TcpFilteringBehavior             : AddressDependentFiltering
UdpFilteringBehavior             : AddressDependentFiltering
Active                           : True

PS C:\> Get-NetNatStaticMapping | Format-Table NatName, Protocol, ExternalPort, InternalIPAddress, InternalPort

NatName Protocol ExternalPort InternalIPAddress InternalPort
------- -------- ------------ ----------------- ------------
LabNAT  TCP              3390 192.168.100.10            3389
```

## Veelvoorkomende fouten

- **Tweede `New-NetNat` aanmaken op dezelfde host:** Windows ondersteunt één actieve WinNAT-instantie per host. Gebruik voor meerdere labsubnetten één overkoepelende prefix (bijvoorbeeld `192.168.100.0/22`) of verwijder eerst de oude NAT met `Remove-NetNat`.
- **Geen DHCP aanwezig in het NAT-subnet:** WinNAT biedt zelf geen DHCP-server. Configureer de test-VM's met een statisch IP (`192.168.100.10/24`, gateway `192.168.100.1`, DNS `10.20.30.10` of `1.1.1.1`) of draai een DHCP-rol in een lab-VM.
- **Conflict met Hyper-V Default Switch of ICS:** Internet Connection Sharing (ICS) en bepaalde externe virtualisatie-apps conflicteren met WinNAT. Schakel ICS uit voordat je `New-NetNat` gebruikt.
- **Vergeten de VM-netwerkadapter aan `NAT-LabSwitch` te koppelen:** Zorg dat de VM's op de nieuwe interne switch zijn aangesloten met `Connect-VMNetworkAdapter -VMName "VM-Test01" -SwitchName "NAT-LabSwitch"`.

## Controle achteraf

Controleer de status van de NAT-instantie en bekijk actieve NAT-sessies zodra een test-VM uitgaand verkeer verstuurt.

```powershell safe
Get-NetNat | Select-Object Name, InternalIPInterfaceAddressPrefix, Active
Get-NetIPAddress -InterfaceAlias "vEthernet (NAT-LabSwitch)" | Select-Object IPAddress, PrefixLength
Get-NetNatSession | Select-Object -First 10 InternalSourceAddress, ExternalDestinationAddress, ExternalDestinationPort, Protocol
```

Controleer dat `Active` op `True` staat en dat uitgaande sessies vanuit `192.168.100.x` zichtbaar worden in `Get-NetNatSession`.
---
id: wsrv-netwerk-proxy-winhttp-netsh
title: Systeembrede WinHTTP-proxy configureren met netsh voor serverdiensten
category: windows-server
subcategory: Netwerk
description: Configureer en reset de systeembrede WinHTTP-proxy op Windows Server zodat Windows Update, Azure Arc en achtergronddiensten via een bedrijfsproxy werken.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, CMD, PowerShell, WinHTTP, Proxy]
tags: [winhttp, netsh, proxy, windows update, azure arc, bypass-list, serverdiensten, netwerk]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-server-arc-hybride-beheer-concept, wsrv-netwerk-hosts-file-dns-client-cache, windows-server-firewall-rolregels-beheernetwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een server in een gesegmenteerd netwerk zonder directe internetuitgang is uitgaand HTTP/HTTPS-verkeer vaak alleen toegestaan via een centrale proxyserver. Proxy-instellingen die je in Edge of Internetopties (WinINET) instelt, gelden echter uitsluitend voor het ingelogde gebruikersprofiel en worden genegeerd door systeemdiensten zoals Windows Update, Defender-handtekeningen, CRL-controles en PowerShell-achtergrondtaken.

Deze systeemdiensten gebruiken WinHTTP. Met `netsh winhttp` configureer je één systeembrede proxy met een bypass-lijst voor interne domeinen en lokale adressen. Gebruik je daarnaast Azure Arc of moderne .NET-agents, controleer dan ook of de omgevingsvariabelen of agent-specifieke proxy-instellingen zijn meegenomen.

| Commando | Scope | Effect |
| --- | --- | --- |
| `netsh winhttp show proxy` | Systeembreed (WinHTTP) | Toont huidige proxyserver en bypass-lijst |
| `netsh winhttp set proxy` | Systeembreed (WinHTTP) | Stelt proxyadres en uitzonderingen expliciet in |
| `netsh winhttp import proxy source=ie` | Systeembreed (WinHTTP) | Kopieert huidige gebruikers-IE/WinINET-proxy naar WinHTTP |
| `netsh winhttp reset proxy` | Systeembreed (WinHTTP) | Herstelt naar directe toegang zonder proxy |

## Stappenplan

Bekijk eerst de huidige WinHTTP-proxyconfiguratie en test of de beoogde proxyserver bereikbaar is op de opgegeven poort.

```cmd safe
netsh winhttp show proxy
```

```powershell safe
Test-NetConnection -ComputerName "proxy.contoso.local" -Port 8080
```

Stel daarna de WinHTTP-proxy in met een duidelijke bypass-lijst voor interne domeinen, interne IP-reeksen, de cloud-metadata-endpoint (`169.254.169.254`) en lokale adressen (`<local>`).

```cmd change admin
netsh winhttp set proxy proxy-server="http=proxy.contoso.local:8080;https=proxy.contoso.local:8080" bypass-list="*.contoso.local;10.*;169.254.169.254;<local>"
```

Wil je bij een netwerkwijziging of foutopsporing tijdelijk terug naar directe internettoegang zonder proxy, gebruik dan `reset proxy`.

```cmd change admin
netsh winhttp reset proxy
```

Gebruik je ook de Azure Connected Machine Agent (Azure Arc) op deze server, stel de proxy dan aanvullend in via `azcmagent` zodat de agent niet alleen afhankelijk is van WinHTTP.

```cmd change admin
azcmagent config set proxy.url "http://proxy.contoso.local:8080"
azcmagent config set proxy.bypass "169.254.169.254,*.contoso.local"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP02.contoso.local` toont een correct ingestelde systeembrede WinHTTP-proxy met bypass-lijst.

```text output
C:\> netsh winhttp show proxy

Current WinHTTP proxy settings:

    Proxy Server(s) :  http=proxy.contoso.local:8080;https=proxy.contoso.local:8080
    Bypass List     :  *.contoso.local;10.*;169.254.169.254;<local>
```

## Veelvoorkomende fouten

- **Proxy vereist gebruikersauthenticatie (NTLM/Kerberos):** Systeemdiensten draaien onder `LocalSystem` of `NetworkService` en kunnen geen interactieve gebruikersgegevens opgeven. Sta op de proxyserver ongeauthenticeerd verkeer toe voor server-IP's naar Microsoft-update- en CRL-eindpunten.
- **Vergeten `<local>` en interne domeinen in de bypass-lijst:** Zonder `*.contoso.local` en `<local>` worden interne webservices, WinRM of WSUS-verzoeken onnodig via de proxy gestuurd, wat tot verbroken verbindingen leidt.
- **Alleen 64-bits of 32-bits context gecontroleerd:** Op Windows Server slaat `netsh winhttp` instellingen voor 64-bits apps op; oudere 32-bits diensten lezen soms de WOW64-sleutel (`%SystemRoot%\SysWOW64\netsh.exe winhttp show proxy`).
- **SSL-inspectie op de proxy breekt Windows Update of Azure Arc:** TLS-interceptie zonder vertrouwd rootcertificaat (of op endpoints met certificate pinning) veroorzaakt foutcode `0x80072F8F`. Sluit Microsoft- en Azure-endpoints uit van SSL-decryptie.

## Controle achteraf

Verifieer de actieve WinHTTP-instellingen en test een HTTPS-verzoek via de ingestelde proxy.

```cmd safe
netsh winhttp show proxy
%SystemRoot%\SysWOW64\netsh.exe winhttp show proxy
```

```powershell safe
Invoke-WebRequest -Uri "https://www.microsoft.com" -UseBasicParsing -Method Head | Select-Object StatusCode, StatusDescription
```

Controleer dat beide `netsh`-overzichten dezelfde proxy tonen en dat `StatusCode` `200` teruggeeft zonder certificaat- of verbindingsfouten.
---
id: wsrv-netwerk-portproxy-netsh-forwarding
title: TCP-poortforwarding op Windows Server beheren met netsh interface portproxy
category: windows-server
subcategory: Netwerk
description: Stuur inkomend TCP-verkeer door naar een andere poort of server met netsh interface portproxy en beheer de vereiste firewall- en IP Helper-instellingen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, CMD, PowerShell, Netsh, NetSecurity]
tags: [portproxy, netsh, port forwarding, tcp forwarding, iphlpsvc, firewall, netwerkbeheer, v4tov4]
wp: [B1-K2-W1, P2-K2-W1]
related: [windows-server-firewall-rolregels-beheernetwerk, wsrv-netwerk-nat-hyperv-internal-switch, wsrv-netwerk-ipsec-connection-security-rules]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een servermigratie, applicatie-overgang of in een jump-hostscenario kan het nodig zijn om inkomend TCP-verkeer op een Windows Server tijdelijk door te sturen naar een andere poort of een achterliggende server. Met de ingebouwde tool `netsh interface portproxy` richt je zonder extra software een persistente TCP-doorstuurregel in voor IPv4-naar-IPv4 (`v4tov4`), IPv4-naar-IPv6 (`v4tov6`), IPv6-naar-IPv4 (`v6tov4`) of IPv6-naar-IPv6 (`v6tov6`).

De portproxy-functie wordt uitgevoerd door de Windows-dienst `IP Helper` (`iphlpsvc`) en blijft na een herstart actief in het register. Omdat elke ongeautoriseerde of vergeten doorstuurregel een beveiligingsrisico vormt, moet je portproxy-regels altijd combineren met strikte firewallregels en na afloop van een migratie direct weer opruimen.

| Subcommando | Richting / Functie | Ondersteund protocol | Persistent |
| --- | --- | --- | --- |
| `add v4tov4` | IPv4-luisteradres naar IPv4-doel | Alleen TCP | Ja |
| `add v6tov4` | IPv6-luisteradres naar IPv4-doel | Alleen TCP | Ja |
| `show all` | Toont alle geconfigureerde doorstuurregels | TCP | N.v.t. |
| `delete v4tov4` | Verwijdert één specifieke doorstuurregel | TCP | Ja |
| `reset` | Verwijdert alle portproxy-regels in één keer | TCP | Ja |

## Stappenplan

Controleer eerst of de dienst `iphlpsvc` (IP Helper) draait en of er al portproxy-regels aanwezig zijn.

```powershell safe
Get-Service -Name "iphlpsvc" | Select-Object Name, Status, StartType
```

```cmd safe
netsh interface portproxy show all
```

Voeg daarna een doorstuurregel toe die verkeer op `10.20.1.15:8443` doorstuurt naar interne applicatieserver `10.20.50.25:443`. Open vervolgens exact die luisterpoort in Windows Defender Firewall voor het toegestane bronnetwerk.

```cmd change admin
netsh interface portproxy add v4tov4 listenaddress=10.20.1.15 listenport=8443 connectaddress=10.20.50.25 connectport=443
```

```powershell change admin
New-NetFirewallRule -Name "Allow-PortProxy-8443" `
    -DisplayName "PortProxy TCP 8443 naar APP-backend" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalAddress "10.20.1.15" `
    -LocalPort 8443 `
    -RemoteAddress "10.20.10.0/24" `
    -Action Allow `
    -Profile Domain
```

Verwijder de doorstuurregel en de bijbehorende firewallregel zodra de tijdelijke migratie of test is afgerond.

```cmd change admin
netsh interface portproxy delete v4tov4 listenaddress=10.20.1.15 listenport=8443
```

```powershell change admin
Remove-NetFirewallRule -Name "Allow-PortProxy-8443"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-GW01.contoso.local` laat een actieve `v4tov4`-regel zien en bevestigt dat het proces van `iphlpsvc` op TCP-poort 8443 luistert.

```text output
C:\> netsh interface portproxy show all

Listen on ipv4:             Connect to ipv4:

Address         Port        Address         Port
--------------- ----------  --------------- ----------
10.20.1.15      8443        10.20.50.25     443

PS C:\> Get-NetTCPConnection -LocalPort 8443 -State Listen | Select-Object LocalAddress, LocalPort, State, OwningProcess

LocalAddress LocalPort  State OwningProcess
------------ ---------  ----- -------------
10.20.1.15        8443 Listen          1428
```

## Veelvoorkomende fouten

- **IP Helper-dienst (`iphlpsvc`) staat uitgeschakeld:** Zonder actieve `iphlpsvc` wordt de regel wel opgeslagen, maar luistert de server niet op de opgegeven poort. Zet de dienst op `Automatic` en start deze.
- **Proberen om UDP-verkeer door te sturen:** `netsh interface portproxy` ondersteunt uitsluitend TCP, geen UDP (zoals DNS, SNMP of Syslog). Gebruik voor UDP een echte router, loadbalancer of WinNAT.
- **Poort al bezet door een andere dienst:** Als IIS of een andere service al op `10.20.1.15:8443` luistert, kan `iphlpsvc` de poort niet binden. Controleer vooraf met `Get-NetTCPConnection -LocalPort 8443`.
- **Vergeten portproxy-regels na een migratie:** Oude regels blijven na herstarts actief en kunnen ongemerkt toegang bieden tot interne subnetten. Neem `netsh interface portproxy show all` op in periodieke beveiligingscontroles.

## Controle achteraf

Controleer de actieve portproxy-tabel, de luisterende TCP-socket en test de verbinding naar de luisterpoort.

```cmd safe
netsh interface portproxy show all
```

```powershell safe
Get-NetTCPConnection -LocalPort 8443 -State Listen | Select-Object LocalAddress, LocalPort, State, OwningProcess
Test-NetConnection -ComputerName "10.20.1.15" -Port 8443
```

Controleer dat `TcpTestSucceeded` op `True` staat en dat na het opruimen van de regel `netsh interface portproxy show all` geen onverwachte vermeldingen meer toont.
