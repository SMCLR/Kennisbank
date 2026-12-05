---
id: storage-architectuur-ontwerp-iops-tiering
title: Storage-architectuur ontwerpen met IOPS-berekening en tiering
category: ontwerp
subcategory: opslagarchitectuur
description: Ontwerp een schaalbare opslagarchitectuur door workload-IOPS, RAID-write-penalty en storage-tiering vooraf door te rekenen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [SAN, NAS, NVMe, iSCSI, RAID]
tags: [storage-architectuur, iops, storage-tiering, raid-penalty, san, nas, nvme, throughput, latency, capaciteitsplanning, blokopslag]
wp: [P2-K1-W1, B1-K1-W1]
related: [capaciteitsplanning, high-availability-beschikbaarheid-sla-rekenen, backup-herstelprocedure, disaster-recovery-plan-bcp-sjabloon]
status: practice
errorcodes: []
source: SNIA Storage Networking Best Practices | https://www.snia.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een storage-architectuur ontwerp je voordat je servers, hypervisors of databases aanschaft of uitbreidt. Veel prestatieproblemen in virtuele omgevingen ontstaan niet door gebrek aan schijfruimte in terabytes, maar door te weinig IOPS (Input/Output Operations Per Second) of een te hoge latency tijdens piekuren. Met een gestructureerde IOPS-berekening en storage-tiering voorkom je onderdimensionering en onnodig dure all-flash investeringen voor koude archiefdata.

## Opslagprotocollen, RAID-impact en tiering

Bij het kiezen tussen blokopslag (SAN via iSCSI of Fibre Channel), bestandsopslag (NAS via SMB3 of NFS) en lokale hyperconverged opslag (vSAN, Storage Spaces Direct) bepalen het lees-/schrijfprofiel en de vereiste responstijd welke laag (tier) passend is. Bij schrijfacties veroorzaakt RAID extra schijfbewerkingen, de zogeheten *write penalty*:

`Functionele IOPS = Totale Host-IOPS * Read% + (Totale Host-IOPS * Write% * RAID-penalty)`

| Tier / Laag | Mediatype & RAID | Richtwaarde per disk | RAID-penalty | Typische workloads | Latency-doel |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 0 (Ultra/Hot)** | Enterprise NVMe (RAID 10) | 50.000 - 150.000 IOPS | Penalty = 2 | OLTP SQL-databases, VDI boot-storms | Onder 1 ms |
| **Tier 1 (Warm)** | Enterprise SAS/SATA SSD (RAID 5/6) | 15.000 - 40.000 IOPS | Penalty = 4 (R5) / 6 (R6) | Algemene productie-VM's, applicatieservers | 1 tot 5 ms |
| **Tier 2 (Cool)** | NLSAS / 10k SAS HDD (RAID 6) | 120 - 180 IOPS | Penalty = 6 | Bestandsservers, logopslag, testomgevingen | 10 tot 20 ms |
| **Tier 3 (Cold/Archive)** | Object Storage (S3) / Tape | Niet IOPS-gedreven | Erasure Coding | Back-up retentie, compliance-archieven | Seconden tot minuten |

Gebruik onderstaand ontwerpsjabloon om per workloadgroep de benodigde backend-IOPS en tier-indeling vast te leggen en door te rekenen met PowerShell:

```powershell safe
# Bereken vereiste ruwe backend-IOPS inclusief 25% groeimarge
$HostIops = 4000
$ReadRatio = 0.70
$WriteRatio = 0.30
$RaidPenalty = 4 # RAID 5 (gebruik 2 voor RAID 10, 6 voor RAID 6)

$RawIops = ($HostIops * $ReadRatio) + ($HostIops * $WriteRatio * $RaidPenalty)
$DesignIops = [math]::Ceiling($RawIops * 1.25)
Write-Output "Ruwe Backend-IOPS: $RawIops | Ontwerpdoel (+25% marge): $DesignIops IOPS"
```

> [!VERIFIEER] Moderne enterprise storage-arrays met log-structured filesystems (zoals NetApp WAFL, Pure Purity of ZFS) vangen schrijfacties eerst op in NVRAM, waardoor de klassieke RAID-penalty afwijkt van traditionele hardware-RAID controllers. Raadpleeg altijd de sizing-tool van de betreffende fabrikant.

## Voorbeeld

Voor een nieuw Hyper-V cluster bij `contoso.local` draaien twee hoofdgroepen: databasecluster `SRV-SQL01` (4.000 host-IOPS bij 60% read / 40% write) en 25 algemene VM's op `SRV-HV01` t/m `SRV-HV03` (samen 3.500 host-IOPS bij 75% read / 25% write) plus een back-up repository `SRV-BKP01` op `10.20.10.50`. De berekende indeling in het technisch ontwerp ziet er als volgt uit:

```text output
Storage Ontwerpoverzicht - Omgeving: contoso.local (SAN-01: 10.20.10.40)
================================================================================
Pool-naam       Tier     RAID     Host-IOPS  R/W-profiel  Backend-IOPS (+25%)
--------------------------------------------------------------------------------
POOL-SQL-NVME   Tier 0   RAID 10  4.000      60% / 40%    7.000 IOPS  (4x NVMe)
POOL-VM-SSD     Tier 1   RAID 6   3.500      75% / 25%    9.844 IOPS  (6x SSD)
POOL-BKP-HDD    Tier 2   RAID 6   300        20% / 80%    1.875 IOPS  (14x NLSAS)
--------------------------------------------------------------------------------
Netwerktransport: Dual-path iSCSI 25 GbE (VLAN 40: 10.20.40.0/24, MPIO Round-Robin)
Maximale doorvoer piekback-up (SRV-BKP01 -> 10.20.10.50): 850 MB/s sequentieel
```

## Veelvoorkomende fouten

- **Alleen op terabytes dimensioneren:** Vier grote 16 TB HDD's bieden ruim voldoende opslagcapaciteit, maar leveren in RAID 6 hooguit enkele honderden schrijf-IOPS, waardoor tientallen VM's direct vastlopen.
- **Gemiddelden gebruiken in plaats van piekwaarden (95e percentiel):** Een daggemiddelde verbergt kortstondige pieken zoals nachtelijke back-ups, patchrondes of een VDI-inlogpiek om 08:30 uur.
- **Sequentiële en random I/O door elkaar halen:** Fabrikanten adverteren vaak met hoge `4K random read` of `128K sequential` cijfers, terwijl databases en hypervisors vooral gevoelig zijn voor `8K` of `16K` gemengde read/write-operaties.
- **Single point of failure in het opslagpad:** Een redundante dual-controller SAN aansluiten op één enkele netwerkswitch of zonder Multipath I/O (MPIO) maakt de opslag alsnog niet hoogbeschikbaar.

## Controle achteraf

Valideer een opgeleverd opslagvolume altijd vóór ingebruikname met een synthetische benchmark die het echte blokformaat en R/W-profiel nabootst (bijvoorbeeld `diskspd` op Windows Server of `fio` op Linux), nooit op een schijf met actieve productiedata:

```powershell safe
# Voer een veilige leestest van 30 seconden uit met 8K blokgrootte om baseline latency te meten
# Gebruik voor schrijftests uitsluitend een apart testbestand op een leeg acceptatievolume
Get-Counter -Counter "\PhysicalDisk(*)\Avg. Disk sec/Read", "\PhysicalDisk(*)\Disk Transfers/sec" -SampleInterval 2 -MaxSamples 5
```

Controleer in de uitvoer of `Avg. Disk sec/Read` onder `0.005` (5 ms voor SSD) of `0.001` (1 ms voor NVMe) blijft tijdens belasting.
---
id: wifi-ontwerp-site-survey-dekking-capaciteit
title: Wi-Fi netwerkontwerp met site survey, dekking en capaciteit
category: ontwerp
subcategory: draadloze-netwerken
description: Stel een zakelijk Wi-Fi ontwerp op met aandacht voor RF-dekking, kanaalplanning, clientcapaciteit en roaming-eisen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Wi-Fi 6, Wi-Fi 6E, 802.1X, Ekahau, VLAN]
tags: [wifi-ontwerp, site-survey, rssi, snr, kanaalplanning, capaciteitsplanning, roaming, 5ghz, 6ghz, access-point, draadloos-netwerk]
wp: [P2-K1-W1, B1-K1-W1, B1-K1-W2]
related: [capaciteitsplanning, vlan-subnetplan-vlsm, netwerkontwerp-3-tier-collapsed-core, requirements-verzamelen]
status: practice
errorcodes: []
source: Cisco Enterprise Wireless Design Guide | https://www.cisco.com/c/en/us/solutions/design-zone/mobility-design-guides.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een zakelijk draadloos netwerk ontwerp je niet op basis van "zoveel mogelijk vierkante meters per access point", maar op basis van wanddemping, signaal-ruisverhouding (SNR) en het aantal gelijktijdige apparaten per ruimte. Gebruik deze procedure bij nieuwbouw, renovatie of vervanging van access points om via een predictieve en fysieke site survey zowel blinde vlekken als kanaalinterferentie (Co-Channel Interference) te voorkomen.

## Ontwerpeisen, RF-drempelwaarden en fasering

Zakelijke ontwerpen richten zich primair op de `5 GHz`- en `6 GHz`-band; de `2.4 GHz`-band beschikt over slechts drie niet-overlappende kanalen (`1`, `6` en `11`) en dient alleen als terugval voor legacy- of IoT-apparatuur.

| Parameter | Standaard kantoor / Data | Spraak / Teams / Roaming | Toelichting |
| :--- | :--- | :--- | :--- |
| **Minimale RSSI (Primair)** | `-67 dBm` of sterker | `-65 dBm` of sterker | `-65 dBm` is sterker dan `-72 dBm` |
| **Secundaire RSSI (Overlap)** | `-72 dBm` op celrand | `-67 dBm` van 2e AP | Nodig voor naadloze roaming tussen AP's |
| **Minimale SNR** | `20 dB` | `25 dB` | Verschil tussen signaalsterkte en ruisvloer |
| **Kanaalbreedte (5 GHz)** | `20 MHz` of `40 MHz` | `20 MHz` (hoge dichtheid) | `80 MHz` veroorzaakt te snel kanaaloverlap |
| **Airtime / Clients per radio** | Max. 35 - 50 actieve clients | Max. 25 - 30 actieve clients | Bij hogere dichtheid extra AP's met lager zendvermogen |
| **Demping bouwmaterialen** | Gipswand: `3 dB`, Glas: `4 dB` | Beton / Brandmuur: `12 - 18 dB` | Altijd fysiek nameten met AP-on-a-stick |

Doorloop bij het opstellen van het Wi-Fi ontwerp de volgende stappen:

1. **Verzamel bouwtekeningen en aantallen:** Vraag schaaltekeningen (CAD/PDF), plafondhoogtes, wandmaterialen en piekaantallen gebruikers per ruimte (bijvoorbeeld kantoorvloer versus vergaderzaal voor 60 personen) op.
2. **Maak een Predictive Site Survey:** Modelleer muren, ramen en liftschachten in survey-software (zoals Ekahau of Hamina) en plaats virtuele AP's op realistische montageplekken.
3. **Voer een AP-on-a-Stick meting (Pre-deployment) uit:** Plaats een test-AP op een statief op kritieke locaties om de werkelijke demping van beton, HR++-glas en stellingen te verifiëren.
4. **Werk het kanaal-, zendvermogen- en VLAN-plan uit:** Koppel zakelijke SSID's via `WPA3-Enterprise` (`802.1X` met RADIUS) aan het gebruikers-VLAN en scheid gast- en IoT-verkeer strikt op aparte VLAN's.

Leg het radio- en SSID-profiel gestructureerd vast als configuratiesjabloon voor de WLAN-controller:

```yaml change
# Sjabloon WLAN- en RF-profiel (kantooromgeving hoge dichtheid)
rf_profile:
  name: RF-KANTOOR-HD
  band_24ghz:
    state: disabled_on_50_percent_aps
    channels: [1, 6, 11]
    tx_power_dbm: 9
    min_data_rate_mbps: 12
  band_5ghz:
    channel_width_mhz: 20
    tx_power_dbm_range: [11, 15]
    min_data_rate_mbps: 24
ssids:
  - name: Contoso-Corp
    security: wpa3-enterprise-8021x
    radius_server: 10.20.10.12
    vlan_id: 20
    roaming: [802.11k, 802.11v, 802.11r]
  - name: Contoso-Guest
    security: wpa3-sae
    vlan_id: 90
    client_isolation: true
```

> [!VERIFIEER] In de `5 GHz`-band vereisen DFS-kanalen (`52` t/m `144`) radardetectie; bij radardetectie wisselt een AP direct van kanaal, wat korte onderbrekingen bij spraakverkeer kan geven. Controleer ook of client-apparatuur al `6 GHz` (Wi-Fi 6E/7) ondersteunt voordat je capaciteit uitsluitend op die band begroot.

## Voorbeeld

Voor de tweede verdieping van `contoso.local` (open kantoor met twee grote vergaderruimtes en een archiefruimte met metalen kasten) is na de AP-on-a-Stick meting het volgende plaatsings- en capaciteitsadvies opgesteld voor switch `SW-ACC-02` (`10.20.10.22`):

```text output
Wi-Fi Site Survey Samenvatting - Locatie: HQ Verdieping 2 (contoso.local)
================================================================================
AP-Naam       Ruimte            5GHz Kanaal  Tx-Power  Gemeten Rand-RSSI  Max Clients
--------------------------------------------------------------------------------
AP-HQ2-01     Open Vloer Noord  36 (20 MHz)  14 dBm    -63 dBm (SNR 29dB) 35
AP-HQ2-02     Open Vloer Zuid   44 (20 MHz)  14 dBm    -64 dBm (SNR 28dB) 35
AP-HQ2-03     Boardroom A       48 (20 MHz)  11 dBm    -59 dBm (SNR 33dB) 45
AP-HQ2-04     Archief / Gang    40 (20 MHz)  15 dBm    -66 dBm (SNR 26dB) 15
--------------------------------------------------------------------------------
Switchpoorten: SW-ACC-02 Gi1/0/1 t/m Gi1/0/4 (PoE+ 802.3at, Trunk Native VLAN 10)
Opmerking: HR++ tussenwand bij Boardroom A dempt 11 dB -> eigen AP met laag vermogen.
```

## Veelvoorkomende fouten

- **AP's op maximaal zendvermogen instellen:** Een AP dat op `20+ dBm` uitzendt wordt wel gehoord door een laptop of telefoon, maar de zwakkere clientradio (`12 - 14 dBm`) kan niet terugzenden (*asymmetrische link*), wat leidt tot *sticky clients*.
- **Access points op de gang hangen in plaats van in de ruimtes:** Gangmontage dwingt het signaal door brandwerende muren en gecoate ramen terwijl de hoogste gebruikersdichtheid juist in de kamers en vergaderzalen zit.
- **Te veel SSID's uitzenden:** Elk actief SSID verstuurt periodiek management-beacons op lage datasnelheid; meer dan 3 à 4 SSID's verbruikt kostbare airtime voordat er één byte gebruikersdata is verzonden.
- **PoE-budget en bekabeling vergeten:** Moderne Wi-Fi 6E en Wi-Fi 7 access points vragen vaak `802.3bt` (PoE++) en `2.5G/5GBASE-T` (`Cat6A`) switchpoorten.

## Controle achteraf

Voer na montage en ingebruikname altijd een **Post-Deployment Validation Survey** uit door fysiek met meetapparatuur de vloer na te lopen, en controleer op een Windows-client de actuele radiowaarden tijdens een looproute langs de AP's:

```powershell safe
# Controleer op een Windows-werkstation de actuele band, het kanaal en het signaalpercentage
netsh wlan show interfaces
```

Verifieer dat de verbinding op `5 GHz` of `6 GHz` blijft, zonder pakketverlies roamt tussen BSSID's en overal aan de minimale RSSI-eis van `-67 dBm` voldoet.
---
id: hybrid-cloud-netwerkontwerp-vpn-expressroute
title: Hybrid cloud netwerkontwerp met Site-to-Site VPN en ExpressRoute
category: ontwerp
subcategory: cloudarchitectuur
description: Kies en ontwerp een betrouwbare netwerkverbinding tussen on-premises datacenters en publieke cloud via IPsec VPN of private interconnect.
kind: concept
platform: Microsoft Azure / On-Premises
difficulty: gevorderd
tech: [IPsec VPN, BGP, Azure ExpressRoute, Hub-and-Spoke, Firewall]
tags: [hybrid-cloud, site-to-site-vpn, expressroute, direct-connect, bgp, ipsec, hub-and-spoke, netwerkontwerp, cidr, redundantie]
wp: [P2-K1-W1, B1-K1-W1, P2-K1-W2]
related: [ip-adresplan-sjabloon, vlan-subnetplan-vlsm, high-availability-beschikbaarheid-sla-rekenen, zero-trust-architectuur-ontwerp-principes]
status: practice
errorcodes: []
source: Microsoft Azure Architecture Center Hybrid Networking | https://learn.microsoft.com/en-us/azure/architecture/reference-architectures/hybrid-networking/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een organisatie workloads verdeelt over een eigen serverruimte en een publieke cloud (zoals Microsoft Azure of AWS), vormt het hybride verbindingsontwerp de ruggengraat voor authenticatie, databaseverkeer en back-upreplicatie. Gebruik dit ontwerpconcept om af te wegen tussen een versleutelde Site-to-Site IPsec VPN over internet, een dedicated private verbinding (zoals Azure ExpressRoute of AWS Direct Connect) of een combinatie van beide voor automatische failover.

## Verbindingsopties, BGP-routering en Hub-and-Spoke

In een schaalbaar hybride ontwerp landen verbindingen vanuit on-premises niet los op elke afzonderlijke cloud-omgeving, maar centraal in een **Hub Virtual Network (VNet)**. Vanuit die Hub lopen VNet-peerings via een centrale firewall naar geïsoleerde **Spoke VNets** (bijvoorbeeld productie, acceptatie en management). Dynamische routering met **BGP** (Border Gateway Protocol) verdient de voorkeur boven statische routes, omdat failover tussen twee tunnels of tussen ExpressRoute en VPN dan automatisch plaatsvindt.

| Kenmerk | Site-to-Site IPsec VPN | Private Interconnect (ExpressRoute / Direct Connect) | Gecombineerd (ER + VPN Failover) |
| :--- | :--- | :--- | :--- |
| **Transportmedium** | Publiek internet (versleuteld met IKEv2/IPsec) | Privaat glasvezelcircuit via provider / colocatie | Primair privaat circuit, secundair internet |
| **Latency & Jitter** | Variabel (afhankelijk van ISP-routering) | Laag en voorspelbaar (vaak onder 5 - 10 ms) | Voorspelbaar tijdens normaal bedrijf |
| **Bandbreedte** | Meestal 100 Mbps tot circa 1.25 Gbps per tunnel | 50 Mbps tot 100 Gbps gegarandeerd | Volledige ER-snelheid, terugval op VPN |
| **Standaard encryptie** | Ja (IPsec ESP, bijv. AES-256-GCM) | Niet standaard op L3 (vereist MACsec of IPsec-over-ER) | Afhankelijk van gekozen encryptielaag |
| **Doorlooptijd & Kosten** | Binnen uren op te zetten, lage maandkosten | Weken levertijd via carrier, hogere vaste kosten | Hoogste beschikbaarheid en hoogste kosten |

Controleer bij de ontwerpfase dat on-premises subnetten en cloud-CIDR-blokken nergens overlappen, en leg de BGP- en IPsec-parameters eenduidig vast (zoals hieronder in een Azure CLI / infrastructuursjabloon voor een redundante active-active VPN Gateway):

```bash change admin
# Voorbeeldopzet: aanmaken van een zone-redundante Hub VPN Gateway met eigen BGP ASN
az network vnet create \
  --resource-group rg-network-hub-prd \
  --name vnet-hub-weu-01 \
  --address-prefixes 10.100.0.0/16 \
  --subnet-name GatewaySubnet \
  --subnet-prefixes 10.100.255.0/27

az network vnet-gateway create \
  --resource-group rg-network-hub-prd \
  --name vgw-hub-weu-01 \
  --vnet vnet-hub-weu-01 \
  --public-ip-addresses pip-vgw-01 pip-vgw-02 \
  --gateway-type Vpn \
  --vpn-type RouteBased \
  --sku VpnGw2AZ \
  --asn 65515 \
  --custom-bgp-ip-addresses 169.254.21.1 169.254.21.5
```

> [!VERIFIEER] De ondersteunde bandbreedte, Availability Zone-ondersteuning (`AZ`-SKU's) en het maximaal aantal BGP-routes verschillen sterk per gateway-SKU bij Azure, AWS en Google Cloud. Controleer altijd de actuele gateway-limieten en verplichte subnetgrootte (zoals minimaal `/27` voor `GatewaySubnet` in Azure).

## Voorbeeld

Voor `contoso.local` wordt het on-premises datacenter in Utrecht (`10.20.0.0/16` achter firewallcluster `FW-HQ-01` met ASN `65020`) gekoppeld aan een Azure Hub-and-Spoke omgeving in West Europe (`10.100.0.0/16` en spoke `10.101.0.0/16`). Primair loopt het verkeer via ExpressRoute (500 Mbps) en als back-up via een IKEv2 Site-to-Site VPN:

```text output
Hybride Routeringstabel & Verbindingsontwerp - contoso.local <-> Azure Hub
================================================================================
Pad               Type              BGP Peer (Cloud)  AS-Path        Voorkeur
--------------------------------------------------------------------------------
Pad 1 (Primair)   ExpressRoute      192.168.250.2     65515 12076    Weight 200
Pad 2 (Failover)  S2S IPsec IKEv2   169.254.21.1      65515 65515    AS-Prepend 2x
--------------------------------------------------------------------------------
Adresruimte On-Premises (Utrecht): 10.20.0.0/16   (o.a. SRV-DC01 op 10.20.10.10)
Adresruimte Azure Hub VNet:        10.100.0.0/16  (Azure Firewall: 10.100.1.4)
Adresruimte Azure Spoke Prod:      10.101.0.0/16  (SRV-APP01 op 10.101.10.5)
DNS-forwarding: Voorwaardelijke doorsturing voor contoso.local <-> privatelink
```

## Veelvoorkomende fouten

- **Overlappende RFC1918 IP-reeksen:** Als zowel kantoor als het cloud-VNet `10.0.0.0/16` of `192.168.1.0/24` gebruikt, kan verkeer niet rechtstreeks gerouteerd worden en is complexe dubbelzijdige NAT nodig.
- **Asymmetrische routering tussen primair en back-up pad:** Als on-premises verkeer via ExpressRoute naar de cloud stuurt maar de cloud het retourverkeer via de S2S VPN terugstuurt, blokkeert de stateful firewall de sessie. Gebruik BGP `AS-Path Prepending` en `Local Preference` symmetrisch.
- **Aannemen dat ExpressRoute standaard versleuteld is:** Een private MPLS/interconnect gaat buiten het publieke internet om, maar de payload is niet automatisch end-to-end versleuteld; bij strenge compliance is aanvullend IPsec over ExpressRoute of TLS 1.3 vereist.
- **Hybride DNS-resolutie vergeten:** Zonder DNS Private Resolver of conditional forwarders naar `SRV-DC01` werken Private Endpoints en Active Directory-lidmaatschap vanuit de cloud niet.

## Controle achteraf

Controleer na het opbouwen van de verbinding zowel de IKE/IPsec- of circuitstatus als de geleerde BGP-routes om zeker te weten dat beide richtingen hetzelfde primaire pad kiezen:

```bash safe
# Toon actieve BGP-peers en geleerde routes op de Azure Virtual Network Gateway
az network vnet-gateway list-bgp-peer-status --resource-group rg-network-hub-prd --name vgw-hub-weu-01 -o table
az network vnet-gateway list-learned-routes --resource-group rg-network-hub-prd --name vgw-hub-weu-01 -o table
```

Test aansluitend een geplande failover buiten kantooruren door het primaire BGP-pad kort te onderbreken en met een continue verbindingstest te verifiëren dat verkeer binnen enkele tientallen seconden overschakelt naar het secundaire pad.
---
id: zero-trust-architectuur-ontwerp-principes
title: Zero Trust architectuur ontwerpen volgens kernprincipes
category: ontwerp
subcategory: beveiligingsarchitectuur
description: Vertaal de drie Zero Trust kernprincipes naar een concreet IT-ontwerp voor identiteit, apparaten, microsegmentatie en databescherming.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Zero Trust, MFA, Conditional Access, Microsegmentatie, PKI]
tags: [zero-trust, beveiligingsarchitectuur, least-privilege, assume-breach, microsegmentatie, conditional-access, mfa, iam, nist-800-207, netwerkbeveiliging]
wp: [P2-K1-W1, P2-K1-W2, B1-K2-W2]
related: [technische-risicoanalyse, avg-gdpr-privacy-voor-it-beheer, hybrid-cloud-netwerkontwerp-vpn-expressroute, monitoring-alerting-ontwerp]
status: official
errorcodes: []
source: NIST SP 800-207 Zero Trust Architecture | https://csrc.nist.gov/pubs/sp/800/207/final | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het klassieke "kasteel-en-slotgracht"-model gaat ervan uit dat elk systeem binnen het kantoornetwerk of achter de VPN automatisch betrouwbaar is. Zodra een aanvaller via phishing of een kwetsbare laptop binnenkomt, ligt laterale beweging (*lateral movement*) naar servers zoals domeincontrollers en back-upsystemen volledig open. Een **Zero Trust Architecture (ZTA)** vervangt impliciet netwerkvertrouwen door continue verificatie per sessie op basis van identiteit, apparaatstatus en context.

## De drie kernprincipes en zes architectuurpijlers

Volgens standaarden zoals **NIST SP 800-207** en het Microsoft Zero Trust-model rust elk ontwerp op drie leidende principes:

1. **Verifieer expliciet (Verify explicitly):** Authenticeer en autoriseer altijd op basis van alle beschikbare signalen: gebruikersidentiteit, locatie, apparaatsgezondheid (patchniveau, EDR-status) en risicoscore.
2. **Hanteer minimale rechten (Least privilege access):** Geef *Just-In-Time* (JIT) en *Just-Enough-Administration* (JEA) toegang tot alleen de specifieke applicatie, niet tot een heel subnet.
3. **Ga uit van een inbreuk (Assume breach):** Beperk de *blast radius* met microsegmentatie, end-to-end encryptie en centrale SIEM-logging zodat een gecompromitteerd endpoint zich niet zijwaarts kan verspreiden.

| Architectuurpijler | Klassiek perimetermodel | Zero Trust doelontwerp | Concrete maatregel |
| :--- | :--- | :--- | :--- |
| **Identiteit (IAM)** | Wachtwoord + eenmalig inloggen op LAN | Phishing-resistente MFA + risicobeleid | FIDO2 / Passkeys, Conditional Access, PIM |
| **Endpoints / Devices** | Elk apparaat met de juiste Wi-Fi/VPN-sleutel | Alleen beheerde en gezonde apparaten | MDM-compliance (BitLocker, EDR actief, OS up-to-date) |
| **Netwerk** | Vlakke VLAN's en brede full-tunnel VPN | Microsegmentatie en ZTNA-toegangsproxy | Host-firewalls, Oost-West firewallregels per poort |
| **Applicaties** | Direct bereikbaar op intern IP-adres | Publicatie via reverse proxy / identity-aware proxy | Moderne authenticatie (OIDC / SAML), sessiecontrole |
| **Data** | Beveiligd zolang het op de fileserver staat | Classificatie en encryptie reizen met het bestand mee | Sensitivity labels, DLP, encryptie at-rest en in-transit |
| **Zichtbaarheid & SIEM** | Alleen perimeter-firewall logs | Correlatie van IAM-, endpoint- en netwerktelemetrie | Geautomatiseerde blokkade bij verdachte tokens of gedrag |

Hieronder staat een beleidsontwerp (uitgedrukt als gestructureerd toegangsbeleid en host-microsegmentatie) waarin zowel identiteits- als netwerkisolatie voor beheertoegang is vastgelegd:

```yaml change
# Ontwerpsjabloon: Zero Trust Policy Decision (Beheertoegang Productieservers)
policy_name: ZT-ADMIN-TIER0-ACCESS
subjects:
  role: Tier0-Server-Admins
  pim_activation_required: true
  max_session_duration_minutes: 120
conditions:
  authentication_strength: phishing_resistant_mfa # FIDO2 / Windows Hello for Business
  device_compliance: required                     # PAW (Privileged Access Workstation)
  edr_risk_level: low
network_microsegmentation:
  source: 10.20.99.0/28                           # Alleen Admin PAW-subnet
  destination: 10.20.10.10                        # SRV-DC01 (contoso.local)
  allowed_ports: [TCP/5986]                       # Alleen WinRM over HTTPS, geen brede SMB/RDP
  default_east_west_action: deny_and_log
```

> [!VERIFIEER] Functies zoals *Conditional Access*, *Privileged Identity Management (PIM)* en op apparaatrisico gebaseerde sessieblokkades vereisen vaak hogere enterprise-licenties (zoals Microsoft Entra ID P1/P2 of aanvullende ZTNA/EDR-modules). Toets licentiekosten altijd vroeg in het ontwerp.

## Voorbeeld

Bij `contoso.local` wordt de traditionele thuiswerk-VPN (waarmee elke ingelogde medewerker voorheen het volledige server-VLAN `10.20.10.0/24` kon pingen en benaderen) uitgefaseerd en vervangen door een Zero Trust-toegangsmatrix:

```text output
Zero Trust Toegangsbeoordeling (Policy Engine Log) - Omgeving: contoso.local
================================================================================
Tijdstip   Identiteit             Apparaat         Doelbron                 Besluit
--------------------------------------------------------------------------------
09:12:04   j.jansen@contoso.local LAP-042 (Valid)  https://erp.contoso.nl   ALLOW (TLS+MFA)
09:14:19   j.jansen@contoso.local LAP-042 (Valid)  SRV-SQL01 (10.20.10.15)  DENY  (Oost-West)
09:18:51   j.jansen@contoso.local PRIV-PC (Unmanaged) https://erp.contoso.nl DENY  (Non-Compliant)
09:25:03   adm_peters@contoso.loc PAW-002 (Valid)  SRV-DC01 (10.20.10.10)   ALLOW (JIT 2u actief)
================================================================================
Resultaat: Gecompromitteerd werkstation LAP-042 kan uitsluitend via HTTPS met de
ERP-frontend praten en heeft geen directe netwerkroute naar SRV-SQL01 of SRV-BKP01.
```

## Veelvoorkomende fouten

- **Zero Trust behandelen als één los product:** Geen enkele firewall of ZTNA-tool levert op zichzelf Zero Trust; het is een architectuurkeuze waarin IAM, endpointbeheer, netwerksegmentatie en logging samenwerken.
- **Uitzonderingen voor "tijdelijke" service-accounts of directeuren:** Eén enkel admin-account zonder MFA of een gedeeld service-account met Domain Admin-rechten ondermijnt het volledige ontwerp.
- **Blokkades direct aanzetten zonder report-only fase:** Het ongetest activeren van strikte Conditional Access-regels of Oost-West host-firewalls sluit legitieme koppelingen of beheerders zelf buiten (*lockout*). Maak altijd minstens één gecontroleerd *break-glass* noodaccount met hardware-token in een kluis.
- **Back-upservers binnen hetzelfde vertrouwensdomein hangen:** Als `SRV-BKP01` lid is van hetzelfde Active Directory-domein als de productieservers, kan een aanvaller bij domeincompromittering ook direct alle back-ups wissen.

## Controle achteraf

Valideer een Zero Trust-ontwerp door zowel het identiteitsbeleid (in *Report-only* / *What-If* modus) als de daadwerkelijke Oost-West netwerkisolatie vanaf een regulier gebruikerswerkstation te testen:

```powershell safe
# Voer vanaf een standaard gebruikerswerkstation uit: directe serverpoorten naar backend-servers MOETEN falen
Test-NetConnection -ComputerName 10.20.10.15 -Port 1433 -InformationLevel Quiet
Test-NetConnection -ComputerName 10.20.10.50 -Port 445 -InformationLevel Quiet
```

Beide commando's horen `False` terug te geven én een geblokkeerde verbindingspoging zichtbaar te maken in de centrale SIEM-logging.
