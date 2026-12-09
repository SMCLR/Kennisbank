---
id: ontwerp-spine-leaf-datacenter-netwerk
title: Spine-Leaf datacenternetwerk ontwerpen versus klassieke 3-tier topologie
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijnen en keuzecriteria om een moderne Spine-Leaf datacenterfabric te dimensioneren en af te wegen tegen een klassieke 3-tier netwerktopologie.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, Datacenter]
tags: [spine-leaf, clos, datacenter, 3-tier, east-west, ecmp, evpn-vxlan, oversubscription, topologie]
wp: [P2-K1-W1, P2-K2-W1]
related: [netwerkontwerp-3-tier-collapsed-core, ontwerp-glasvezel-singlemode-multimode-keuze, ontwerp-hyperconverged-hci-vs-3-tier]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne datacenters en serverruimtes verschuift netwerkverkeer van traditioneel noord-zuidverkeer (client naar server) naar intensief oost-westverkeer tussen virtualisatiehosts, hyperconverged storage en microservices. Een Spine-Leaf topologie (Clos-architectuur) voorkomt de bandbreedtebeperkingen van Spanning Tree (STP) en garandeert voorspelbare latency met een vast aantal hops tussen elke twee servers.

## Ontwerpprincipes en afwegingen

Bij een klassieke 3-tier topologie (Core, Distribution, Access) worden redundante uplinks op laag 2 vaak geblokkeerd door Spanning Tree, waardoor de helft van de betaalde bandbreedte onbenut blijft. In een Spine-Leaf ontwerp is elke Leaf-switch met elke Spine-switch verbonden via laag-3 routering (meestal BGP of OSPF) met Equal-Cost Multi-Pathing (ECMP). Alle uplinks zijn actief, en capaciteit schaalt lineair door extra Leaf- of Spine-switches toe te voegen.

| Criterium | Klassieke 3-tier topologie | Spine-Leaf (Clos) topologie |
| --- | --- | --- |
| Verkeersprofiel | Primair noord-zuid (client-server) | Hoog oost-west (virtualisatie, HCI, containers) |
| Latency tussen racks | Variabel (afhankelijk van pad en STP-root) | Voorspelbaar en constant (altijd exact 2 hops) |
| Redundantie-mechanisme | STP, MLAG/vPC (gedeeltelijk geblokkeerde links) | Laag-3 ECMP (alle uplinks gelijktijdig actief) |
| Schaalbaarheid | Verticaal (grotere, duurdere core-chassis) | Horizontaal (extra Leaf- of Spine-switches toevoegen) |
| Beheercomplexiteit | Laag tot gemiddeld (bekende L2-concepten) | Hoger (L3-underlay, optioneel EVPN-VXLAN overlay) |
| Typische toepassing | Campusnetwerken, kleine MKB-serverruimtes | Middelgrote tot grote datacenters en HCI-clusters |

## Aanpak en sjabloon

Dimensioneer eerst het aantal benodigde serverpoorten en bereken de gewenste oversubscription-ratio (verhouding tussen downlink-capaciteit naar servers en uplink-capaciteit naar de Spines). Voor algemene virtualisatie is 3:1 gebruikelijk; voor opslagintensieve HCI- of AI-clusters hanteer je maximaal 1:1 tot 2:1. Houd er rekening mee dat het aantal poorten op een Spine-switch het maximale aantal Leaf-switches bepaalt, en het aantal uplinks op een Leaf-switch het maximale aantal Spine-switches begrenst.

```text safe
Ontwerpsjabloon Spine-Leaf fabric
1. Bepaal eisen per rack (Top-of-Rack Leaf):
   - Aantal serverpoorten per rack (bijv. 24x 10/25GbE, dual-homed op 2 Leaf-switches)
   - Gewenste oversubscription-ratio (standaard 3:1, storage/HCI <= 2:1)
2. Bereken benodigde uplink-bandbreedte per Leaf:
   - Uplink_capaciteit = (Aantal_serverpoorten x Poortsnelheid) / Oversubscription
   - Kies aantal Spines (minimaal 2 voor N+1 redundantie, vaak 2 of 4)
3. Definieer Underlay en Overlay:
   - Underlay: eBGP of OSPF met /31 point-to-point links en BFD voor snelle failover
   - Overlay: EVPN-VXLAN indien L2-stretch tussen racks vereist is (bijv. vMotion)
4. Positioneer Border Leafs:
   - Sluit firewalls, WAN-routers en externe internetkoppelingen uitsluitend aan op Border Leafs
   - Verbind nooit eindapparatuur rechtstreeks op Spine-switches
```

## Voorbeeld

Een regionaal ziekenhuis vervangt de verouderde core-switches in de primaire serverruimte (6 serverracks met elk 12 dual-homed hosts op 25GbE) door een Spine-Leaf fabric. De organisatie wil een maximale oversubscription van 3:1 en volledige redundantie bij uitval van een switch.

```text output
Ontwerpuitwerking Ziekenhuis-datacenter (6 racks):
- Downlink-behoefte per Leaf-switch: 12 servers x 25 GbE = 300 Gbps
  (elke server heeft 1 poort op Leaf-A en 1 poort op Leaf-B via MC-LAG/ESI)
- Totaal aantal Leaf-switches: 6 racks x 2 ToR Leafs = 12 Leaf-switches
- Extra Border Leafs: 2x Border Leaf voor firewalls, campus-core en WAN-routers
- Totaal aantal Leafs aangesloten op Spines: 14 Leaf-switches

Uplink- en Spine-dimensionering:
- Benodigde uplink per Leaf bij 3:1: 300 Gbps / 3 = 100 Gbps minimaal
- Gekozen Spines: 2x 32-poorts 100GbE Spine-switches (ruimte voor groei tot 32 Leafs)
- Uplinks per Leaf: 2x 100GbE (1 naar Spine-1, 1 naar Spine-2) = 200 Gbps
- Werkelijke oversubscription: 300 Gbps / 200 Gbps = 1,5:1 (ruim binnen 3:1 eis)
- Failover bij uitval Spine-1: resterende 100 Gbps geeft exact 3:1 zonder pakketverlies
```

## Veelvoorkomende fouten

- **Servers of firewalls direct op Spine-switches aansluiten**: dit doorbreekt de symmetrie van de Clos-fabric, veroorzaakt asymmetrische routering en maakt onderhoud aan Spines risicovol.
- **Leaf-switches onderling met elkaar verbinden (buiten MLAG/vPC-peerlink)**: directe verkeerspaden tussen verschillende Leaf-paren omzeilen het ECMP-ontwerp en introduceren onvoorspelbare routinglussen.
- **Te krappe Spine-poortdichtheid kiezen**: als je start met 16-poorts Spines en 12 Leafs, kun je bij groei naar 10 racks geen extra Leafs meer aansluiten zonder beide Spines te vervangen.
- **Underlay-routing overcompliceren zonder automatisering**: handmatig configureren van tientallen BGP-sessies en VXLAN-VNI's zonder sjablonen of Ansible leidt snel tot typefouten en inconsistente MTU-instellingen (vergeet jumbo frames van minimaal 9216 bytes voor VXLAN niet).

## Controle achteraf

- Controleer of de MTU op alle fysieke inter-switch links tussen Spine en Leaf op minimaal 9216 bytes staat wanneer VXLAN-encapsulatie wordt toegepast.
- Verifieer met een failover-test dat het uitschakelen van een Spine-switch binnen 1 seconde via BFD/ECMP wordt opgevangen zonder merkbare onderbreking van applicaties.
- Controleer de bekabelingsmatrix: elke Leaf moet exact evenveel links hebben naar elke Spine-switch, met duidelijke labelcodering op beide uiteinden.
---
id: ontwerp-hyperconverged-hci-vs-3-tier
title: Hyperconverged Infrastructure (HCI) versus klassieke 3-tier compute/storage ontwerpen
category: ontwerp
subcategory: Architectuur
description: Afwegingskader en capaciteitsmodel om te kiezen tussen Hyperconverged Infrastructure (HCI) en een klassieke 3-tier architectuur met los SAN en compute-hosts.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Virtualisatie, Storage]
tags: [hci, 3-tier, san, virtualisatie, storage, schaalbaarheid, licenties, tco, n-plus-1]
wp: [P2-K1-W1, B1-K2-W1]
related: [virtualisatiecluster-ontwerpen-n-plus-1, ontwerp-spine-leaf-datacenter-netwerk, rack-layout-ontwerp-serverruimte]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij de vernieuwing van een serveromgeving staat de architect vaak voor de keuze tussen een klassieke 3-tier infrastructuur (losse compute-servers, storage-netwerk en centraal SAN) en Hyperconverged Infrastructure (HCI), waarbij compute en software-defined storage in dezelfde nodes draaien. Een objectieve afweging voorkomt onnodige licentiekosten, scheve schaalverhoudingen en onverwachte prestatieknelpunten.

## Ontwerpprincipes en afwegingen

Klassieke 3-tier biedt volledige vrijheid om rekenkracht (CPU/RAM) en opslagcapaciteit (TB/IOPS) onafhankelijk van elkaar uit te breiden. HCI vereenvoudigt het beheer en verkleint de fysieke footprint in het rack, maar koppelt de schaling van compute en storage aan elkaar. Bovendien vraagt HCI om een robuust 10GbE of 25GbE east-west netwerk voor datareplicatie tussen de nodes en minimaal 3 tot 4 nodes voor veilige fouttolerantie (FTT=1).

| Kenmerk | Klassieke 3-tier (Servers + SAN) | Hyperconverged Infrastructure (HCI) |
| --- | --- | --- |
| Schaalbaarheid | Onafhankelijk (alleen disks of alleen CPU toevoegen) | Gekoppeld per node (soms storage-only nodes mogelijk) |
| Beheercomplexiteit | Hoger (aparte hypervisor-, SAN- en switchbeheer) | Lager (centraal beheer vanuit een console) |
| Instapgrootte | Al rendabel vanaf 2 hosts + 1 dual-controller SAN | Minimaal 3 nodes (aanbevolen 4 voor onderhoud + FTT=1) |
| Netwerkeisen | Dedicated iSCSI/FC storage-netwerk | Hoogwaardig 10/25GbE netwerk met lage latency voor replicatie |
| Opslagefficientie | Hoog (RAID5/6 op array zonder extra netwerkoverhead) | Afhankelijk van FTT (RAID1 kost 50%, Erasure Coding vraagt 4+ nodes) |
| Typische bottleneck | SAN-controllers of storage-poorten | CPU-overhead door storage-VM en oost-west netwerkverkeer |

## Aanpak en sjabloon

Breng eerst de verhouding tussen groei in compute en groei in storage over een periode van 5 jaar in kaart. Organisaties met zeer grote bestandsarchieven of databases met weinig CPU-vraag betalen bij HCI vaak te veel voor ongebruikte hypervisor- en CPU-licenties. Bereken voor beide opties de volledige 5-jaars Total Cost of Ownership (TCO) inclusief hardware, softwarelicenties, rackruimte, stroom en beheeruren.

```text safe
Keuzematrix HCI versus 3-tier (ontwerpsjabloon)
1. Inventariseer werklast (huidig + 5 jaar groei):
   - Benodigde vCPU's en RAM (incl. N+1 failover-capaciteit)
   - Benodigde netto opslag (TB), IOPS en datagroei per jaar (%)
2. Bereken ruwe opslag bij HCI (voorbeeld 4 nodes, FTT=1):
   - Bij RAID1 (mirroring): Ruwe_TB = Netto_TB x 2 / 0,70 (30% slack space!)
   - Bij RAID5 (erasure coding, min. 4 nodes): Ruwe_TB = Netto_TB x 1,33 / 0,70
   - Vergeet CPU/RAM-overhead van de HCI storage-controller niet (ca. 10% - 15% per node)
3. Toets randvoorwaarden:
   - Is er 10/25GbE redundant switching aanwezig met lage latency?
   - Past de ratio CPU : RAM : TB gelijkmatig over de komende 5 jaar?
   - Is er gespecialiseerde SAN-kennis in het beheerteam aanwezig?
```

## Voorbeeld

Een Nederlandse onderwijsinstelling (mbo-college met 450 medewerkers) vervangt de verouderde virtualisatieomgeving. De behoefte inclusief 5 jaar groei is 1,5 TB RAM en 60 TB netto bruikbare opslag voor lesomgevingen, administratie en grote mediabestanden (waarvan 35 TB archiefdata met lage IOPS). Het beheerteam bestaat uit drie allround systeembeheerders zonder dedicated SAN-specialist.

```text output
Vergelijking scenario's (5-jaars ontwerp, N+1 redundantie):

Optie A: 4-node HCI-cluster (FTT=1, RAID5 erasure coding)
- Benodigde ruwe opslag: 60 TB x 1,33 / 0,70 (slack space) = 114 TB ruw (~29 TB/node)
- RAM incl. N+1 + 15% HCI-overhead: (1,5 TB / 3) x 1,15 = 575 GB -> 4x 768 GB RAM
- Voordeel: 4U rackruimte, een beheerinterface, snelle uitrol door allround team
- Nadeel: relatief dure NVMe-opslag en HCI-licenties voor 35 TB koud media-archief

Optie B: Hybride advies (4-node HCI voor 25 TB actieve VM's + aparte NAS voor 35 TB archief)
- HCI ruwe opslag: 25 TB x 1,33 / 0,70 = 48 TB ruw (12 TB NVMe per node)
- Archiefopslag: 1x dual-controller 2U NAS met 60 TB netto op voordelige SATA/SAS disks
- Resultaat: 28% lagere 5-jaars TCO dan alles-op-HCI en geen SAN-complexiteit voor het team
```

## Veelvoorkomende fouten

- **Slack space bij HCI vergeten**: een HCI-cluster mag doorgaans niet boven de 70 tot 75 procent gevuld raken; zonder vrije ruimte kan het cluster bij een nodedefect data niet herbouwen (self-healing).
- **Een 3-node HCI-cluster bouwen zonder rekening te houden met onderhoud**: als een node in onderhoud gaat en een tweede node valt uit, verlies je quorum en beschikbaarheid; voor productie is 4 nodes het veilige minimum.
- **HCI-licentiekosten per core of per TB onderschatten**: bij verandering van licentiemodellen kunnen softwarekosten over 5 jaar hoger uitvallen dan de onderliggende serverhardware.
- **Storage-verkeer over gedeelde 1GbE-links laten lopen**: HCI-replicatie verzadigt 1GbE onmiddellijk, wat leidt tot extreem hoge disk-latency en vastlopende VM's.

## Controle achteraf

- Controleer of alle gekozen componenten (HBA-controllers, SSD/NVMe-drives, netwerkkaarten en firmwareversies) exact voorkomen op de Hardware Compatibility List (HCL) van de HCI- of hypervisorleverancier.
- Verifieer de berekening voor N+1 failover: blijft er bij uitval van een volledige node voldoende RAM, CPU en vrije opslagruimte over voor een volledige data-rebuild?
- Leg in het ontwerp vast hoe back-ups worden gemaakt zonder dat het primaire HCI-cluster of SAN als enige opslaglocatie fungeert.
---
id: ontwerp-dual-homing-bgp-isp-ontwerp
title: Dual-homing met twee ISP's en BGP-routering ontwerpen voor hoge beschikbaarheid
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijnen voor dual-homed internetkoppelingen met twee onafhankelijke ISP's, eigen PI-adresruimte, ASN en eBGP-routering voor automatische failover.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, Continuiteit]
tags: [bgp, dual-homing, isp, asn, pi-space, failover, redundantie, routering, rpki]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-netwerk-redundantie-dual-isp-dual-firewall, ontwerp-multi-site-wan-redundantie, ontwerp-sd-wan-multi-locatie-architectuur]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties die eigen publieke diensten hosten (zoals VPN-gateways, webportalen of zorgkoppelingen) kunnen zich geen lange onderbreking veroorloven wanneer een internetprovider uitvalt. Met dual-homing via twee onafhankelijke ISP's en Border Gateway Protocol (BGP) blijven dezelfde publieke IP-adressen bereikbaar bij een lijn- of providerstoring, zonder handmatige DNS-aanpassingen.

## Ontwerpprincipes en afwegingen

Voor echte BGP dual-homing heb je eigen Provider Independent (PI) IP-adresruimte (minimaal een /24 in IPv4 en/of /48 in IPv6) en een eigen Autonomous System Number (ASN) via RIPE NCC nodig. Zonder BGP moet je bij uitval van ISP-1 terugvallen op NAT-omschakeling met andere publieke IP-adressen, waardoor bestaande VPN-tunnels en inkomende verbindingen verbreken. Kies daarnaast vooraf welk type BGP-routeringstabel je van de ISP's wilt ontvangen om het geheugen van je edge-routers correct te dimensioneren.

| BGP-tabeloptie | Aantal ontvangen routes | Router-RAM benodigd | Verkeerssturing (uitgaand) |
| --- | --- | --- | --- |
| Alleen Default Route (0.0.0.0/0) | 1 per ISP | Laag (ook kleine firewalls) | Simpel (active/standby via Local Preference) |
| Partial Table (Default + ISP-klanten) | 50.000 tot 200.000 | Gemiddeld (4 tot 8 GB RAM) | Beter pad naar directe ISP-peers |
| Full Internet Routing Table | > 950.000 (IPv4) + > 200.000 (IPv6) | Hoog (minimaal 16 GB RAM) | Optimaal kortste AS-pad per bestemming |

## Aanpak en sjabloon

Zorg eerst voor fysieke gescheidenheid: twee verschillende ISP's over dezelfde glasvezelgeul of hetzelfde wijkcentrale-knooppunt vormen alsnog een Single Point of Failure (SPOF). Voer daarna een BGP-ontwerp uit met twee aparte edge-routers (die onderling iBGP spreken) en configureer strikte route-filters zodat jouw organisatie nooit per ongeluk transit-router tussen de twee ISP's wordt.

```text safe
Ontwerpsjabloon Dual-Homed eBGP (Active/Standby of Active/Active)
1. Randvoorwaarden & RIPE-registratie:
   - Eigen ASN (bijv. AS64512 in lab/ontwerp) + PI-prefix (min. /24 IPv4, /48 IPv6)
   - Registreer Route Origin Authorizations (RPKI ROA) en IRR route-objects bij RIPE
2. Fysieke en logische topologie:
   - Router-1 <-> ISP-A (glasvezel via noordelijke straatentree)
   - Router-2 <-> ISP-B (glasvezel via zuidelijke straatentree, ander netwerkpad)
   - iBGP-sessie tussen Router-1 en Router-2 + VRRP/HSRP richting interne firewalls
3. Verkeerssturing (Policies):
   - Uitgaand voorkeurspad: gebruik BGP Local Preference (bijv. ISP-A = 200, ISP-B = 100)
   - Inkomend voorkeurspad: gebruik AS-Path Prepending of ISP-communities op ISP-B
   - Voorkom transit: adverteer UITSLUITEND eigen PI-prefixen met strikte prefix-lists
4. Snelle foutdetectie:
   - Activeer BFD (Bidirectional Forwarding Detection) op eBGP-sessies waar ISP dit ondersteunt
   - Verlaag standaard BGP hold-timers (bijv. 10/30 sec) indien BFD ontbreekt
```

## Voorbeeld

Een middelgrote gemeente met 650 werkplekken en eigen publieke burgerportalen op een on-premises DMZ ontwerpt een dual-homed BGP-aansluiting. ISP-A levert een 1 Gbps zakelijke glasvezel (primair) en ISP-B levert een 1 Gbps glasvezel via een gescheiden tracé (secundair). De gemeente beschikt over een eigen /24 IPv4-blok (`198.51.100.0/24` als voorbeeld) en een eigen ASN.

```text output
BGP-ontwerp Gemeente-edge (2x Edge-router, Default Route + Local Pref):
- Topologie:
  Router-A <-> ISP-A (1 Gbps, eBGP + BFD, primair pad)
  Router-B <-> ISP-B (1 Gbps, eBGP + BFD, backup/actief pad)
  Router-A <-> Router-B (iBGP full-mesh over 10GbE + VRRP VIP naar DMZ-firewalls)

- Routeringsbeleid:
  1. Uitgaand verkeer:
     - Routes van ISP-A krijgen Local Preference 200
     - Routes van ISP-B krijgen Local Preference 100
  2. Inkomend verkeer:
     - Prefix 198.51.100.0/24 naar ISP-A: normaal geadverteerd
     - Prefix 198.51.100.0/24 naar ISP-B: 2x AS-path prepend (voorkeur via ISP-A)
  3. Beveiliging:
     - Prefix-list OUT staat alleen 198.51.100.0/24 toe (geen transit mogelijk)
     - RPKI ROA actief bij RIPE + BGP-sessies beveiligd met TCP-AO/MD5 + GTSM (TTL=1)
     - Max-prefix limiet op inkomende BGP-sessies ingesteld (voorkomt geheugenoverloop)
```

## Veelvoorkomende fouten

- **Per ongeluk BGP-transit aanbieden**: zonder strikte uitgaande prefix-filters kunnen routes van ISP-A aan ISP-B worden doorgegeven, waardoor vreemd internetverkeer door jouw bedrijfsrouters stroomt en de lijnen verzadigt.
- **Geen fysieke padscheiding (graaftracé) controleren**: twee verschillende ISP's huren in Nederland regelmatig glasvezel over dezelfde onderliggende infraleverancier en dezelfde straatinvoer; een enkele graafmachine legt dan beide lijnen plat.
- **Full BGP-tabel op ondergedimensioneerde firewalls inladen**: firewalls hebben vaak beperkte FIB/TCAM-capaciteit voor 1 miljoen routes en crashen zodra de internetroutingtabel verder groeit.
- **Asymmetrische routering vergeten bij stateful firewalls**: als uitgaand verkeer via Firewall-1 (ISP-A) vertrekt en inkomend antwoord via Firewall-2 (ISP-B) terugkomt zonder sessiesynchronisatie, blokkeert de firewall het verkeer.

## Controle achteraf

- Controleer via een publieke Looking Glass of RPKI-validator of de eigen IP-prefixen vanuit beide ISP's zichtbaar zijn en de status `RPKI Valid` hebben.
- Voer een gecontroleerde failover-test uit door de uplink naar ISP-A fysiek te verbreken en meet binnen hoeveel seconden inkomend en uitgaand verkeer volledig via ISP-B loopt.
- Verifieer de graaftracés (KLIC/tracétekeningen van beide carriers) om zeker te weten dat er geen gedeelde invoerbuis of gedeelde wijkcentrale bestaat.
---
id: ontwerp-glasvezel-singlemode-multimode-keuze
title: Glasvezelbekabeling ontwerpen: Single-Mode (OS2) versus Multi-Mode (OM3/OM4/OM5) en transceivers
category: ontwerp
subcategory: Infrastructuurontwerp
description: Keuzekader voor het ontwerpen van glasvezelverbindingen tussen serverracks, verdiepingen en gebouwen inclusief vezeltype, connectoren en optische transceivers.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Datacenter]
tags: [glasvezel, single-mode, multi-mode, os2, om4, sfp+, qsfp28, lc-connector, bekabeling]
wp: [P2-K1-W1, P2-K2-W1]
related: [structurele-bekabeling-dimensioneren-patchpanelen, ontwerp-spine-leaf-datacenter-netwerk, rack-layout-ontwerp-serverruimte]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Glasvezelbekabeling vormt de fysieke ruggengraat van elk bedrijfsnetwerk en datacenter. Een verkeerde keuze tussen Single-Mode (OS2) en Multi-Mode (OM3/OM4/OM5), of een mismatch in connectortypes en optische transceivers, leidt tot hoge vervangingskosten zodra netwerksnelheden doorgroeien naar 25GbE, 40GbE of 100GbE.

## Ontwerpprincipes en afwegingen

Multi-Mode vezel (MMF, kerndiameter 50 micrometer) gebruikt goedkopere LED- of VCSEL-transceivers (SR, 850 nm), maar kent strikte afstandslimieten naarmate de snelheid stijgt. Single-Mode vezel (SMF, kerndiameter 9 micrometer) gebruikt laser-transceivers (LR, 1310 nm) die iets duurder zijn in aanschaf, maar vrijwel onbeperkte bandbreedte en afstanden tot tientallen kilometers ondersteunen. Omdat de aanlegkosten van kabelgoten en laswerk veel hoger zijn dan de kabel zelf, is OS2 voor gebouw- en verdiepingskoppelingen vrijwel altijd de meest toekomstbestendige keuze.

| Vezeltype | Mantelkleur | Max. afstand 10GbE | Max. afstand 25GbE | Max. afstand 100GbE | Typische toepassing |
| --- | --- | --- | --- | --- | --- |
| OM3 (Multi-Mode) | Aqua | 300 m | 70 m | 70 m (SR4) | Bestaande korte patchverbindingen in datacenter |
| OM4 (Multi-Mode) | Aqua / Violet | 400 m | 100 m | 100 m (SR4) | Korte ToR-naar-Spine uplinks binnen een zaal |
| OM5 (Multi-Mode) | Limoengroen | 400 m | 100 m | 150 m (SWDM4) | Specifieke korte SWDM-toepassingen (zelden nodig) |
| OS2 (Single-Mode) | Geel | 10+ km (LR) | 10+ km (LR) | 10+ km (LR4/DR) | Campus-backbones, stijgleidingen, toekomstvast DC |

## Aanpak en sjabloon

Bepaal per traject eerst de fysieke lengte inclusief patchkabels en verticale stijgschachten, tel daar 20 procent marge bij op en kies het vezeltype op basis van de gewenste groeisnelheid over de komende 10 jaar. Let bij connectoren altijd op het slijptype: Ultra Physical Contact (UPC, blauw) en Angled Physical Contact (APC, groen, 8 graden schuin geslepen) mogen nooit rechtstreeks op elkaar worden aangesloten omdat dit de vezel beschadigt en extreme demping veroorzaakt.

```text safe
Ontwerpchecklist glasvezelbekabeling en transceivers
1. Kies vezeltype per domein:
   - Binnen een rack (< 5 m): Direct Attach Copper (DAC) of Active Optical Cable (AOC)
   - Binnen serverruimte (< 100 m): OM4 (laagste transceiverkosten) of OS2 (toekomstvast)
   - Tussen verdiepingen / gebouwen (> 100 m): altijd OS2 Single-Mode
2. Dimensioneer aantal vezels (altijd in paren, plus reserve):
   - Minimaal 12 vezels (6 duplex paren) per stijgleiding naar een patchkast
   - Gebruik 24 vezels voor kernkoppelingen of MPO/MTP-trunks bij 40/100GbE
3. Standaardiseer connectoren en polariteit:
   - Datacenter/LAN-patchpanelen: LC-Duplex UPC (blauw voor OS2, aqua/violet voor OM4)
   - Telecom/ISP-invoer (FTTH/zakelijk): vaak SC-APC of LC-APC (groen) -> check vooraf!
   - Leg polariteitstype vast (Type A, B of C bij MPO-bekabeling)
4. Controleer optisch vermogensbudget (Link Budget):
   - Totale demping = (lengte km x dB/km) + (aantal connectoren x 0,5 dB) + (lassen x 0,1 dB)
   - Eis: Totale demping < (Tx_min - Rx_sensitiviteit) van de gekozen transceiver
```

## Voorbeeld

Een middelgroot productiebedrijf met een hoofdgebouw en twee productiehallen (afstand 220 meter en 380 meter) vernieuwt de netwerkbackbone naar 10GbE met groeipad naar 25GbE/100GbE. Elke hal krijgt twee fysiek gescheiden invoerroutes naar de centrale serverruimte.

```text output
Glasvezelontwerp Productiecampus (Hoofdgebouw + 2 Hallen):
- Traject A (Hoofdgebouw <-> Hal 1, 220 m):
  Keuze: 2x 12-vezel OS2 (Single-Mode) gewapende buitenkabel via twee gescheiden routes
  Afweging: OM4 haalt 25GbE slechts tot 100 m -> te kort voor 220 m; OS2 is noodzakelijk
- Traject B (Hoofdgebouw <-> Hal 2, 380 m):
  Keuze: 2x 12-vezel OS2 (Single-Mode) via twee gescheiden routes
- Patchpanelen en connectoren:
  1U 19-inch lade met LC-Duplex UPC (blauw) adapters in alle kasten
- Transceivers:
  Initieel: 10GBASE-LR SFP+ (1310 nm, 10 km bereik) met DOM/DDM optische monitoring
  Groeipad: zonder nieuwe kabels opwaarderen naar 25GBASE-LR of 100GBASE-LR4
- Dempingscontrole Hal 2 (0,38 km, 4 connectoren, 2 lassen):
  0,38 x 0,4 dB + 4 x 0,5 dB + 2 x 0,1 dB = 2,35 dB (ruim binnen 8 dB budget van 10G-LR)
```

## Veelvoorkomende fouten

- **Multi-Mode en Single-Mode door elkaar patchen**: een gele OS2-patchkabel op een aqua OM4-paneel zorgt door het verschil in kerndiameter (9 um vs 50 um) voor onbetrouwbare links of volledig signaalverlies.
- **APC (groen) en UPC (blauw) connectoren koppelen**: de schuine hoek van APC botst op het vlakke oppervlak van UPC, wat directe mechanische schade aan de glasvezelkernen veroorzaakt.
- **Long-Range (ER/ZR) transceivers gebruiken op korte afstanden zonder attenuator**: te veel zendvermogen over een korte patchkabel verblindt of beschadigt de ontvanger (overload).
- **Vergeten van vendor-coding bij transceivers**: veel switchfabrikanten blokkeren niet-gecodeerde third-party SFP+/QSFP28-modules tenzij je expliciet compatibel gecodeerde transceivers bestelt of ondersteunde configuratie gebruikt.

## Controle achteraf

- Eis bij oplevering van de bekabelingsinstallateur voor elke gelaste vezel een OTDR- of Tier-1 dempingsmeetrapport (fluke-certificering).
- Controleer via CLI (`show interfaces transceiver detail` of vergelijkbaar) of de gemeten Tx- en Rx-lichtniveaus (in dBm) binnen het normale werkgebied van de transceivers liggen.
- Verifieer dat alle patchkabels en panelen eenduidig zijn gelabeld met bronkast, doelrack en vezelnummer, en dat ongebruikte poorten zijn voorzien van stofkapjes.
---
id: ontwerp-poe-switch-vermogensbudget-berekenen
title: PoE/PoE+/PoE++ switch-vermogensbudget berekenen voor access points, camera's en VoIP
category: ontwerp
subcategory: Infrastructuurontwerp
description: Rekenmethode en ontwerpchecklist om het totale PoE-vermogensbudget, kabelverlies en voedingsredundantie van access-switches nauwkeurig te dimensioneren.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Netwerkontwerp]
tags: [poe, poe+, poe++, ieee-802.3at, ieee-802.3bt, switch, vermogensbudget, access-points, voip]
wp: [P2-K1-W1, P2-K2-W1]
related: [structurele-bekabeling-dimensioneren-patchpanelen, ontwerp-serverroom-ups-noodstroom-capaciteit-berekenen, rack-layout-ontwerp-serverruimte]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Power over Ethernet (PoE) voedt Wi-Fi access points, IP-camera's, VoIP-telefoons en gebouwsensoren direct via de netwerkkabel. Wanneer het totale PoE-vermogensbudget van een switch te krap is berekend, vallen apparaten willekeurig uit tijdens piekbelasting (zoals het inschakelen van infrarood-LED's bij camera's of bij een gelijktijdige herstart na een stroomstoring).

## Ontwerpprincipes en afwegingen

Bij PoE maak je onderscheid tussen het vermogen dat de switch levert (PSE, Power Sourcing Equipment) en het maximale vermogen dat bij het eindapparaat aankomt (PD, Powered Device). Over een 100 meter lange UTP-kabel gaat een deel van het vermogen verloren als warmte. Daarnaast schakelen moderne switches vaak met LLDP-MED dynamisch op het werkelijke verbruik, maar bij een herstart reserveren veel apparaten eerst hun volledige PoE-klasse.

| Standaard | Populaire naam | Max. vermogen op switchpoort (PSE) | Max. vermogen bij apparaat (PD) | Minimale bekabeling | Typische apparatuur |
| --- | --- | --- | --- | --- | --- |
| IEEE 802.3af | PoE (Type 1) | 15,4 W | 12,95 W | Cat5e | Basis VoIP-telefoon, eenvoudige sensor |
| IEEE 802.3at | PoE+ (Type 2) | 30,0 W | 25,5 W | Cat5e / Cat6 | Wi-Fi 6/6E AP, standaard dome-camera |
| IEEE 802.3bt | PoE++ (Type 3) | 60,0 W | 51,0 W | Cat6 / Cat6A | Wi-Fi 7 AP, PTZ-camera met verwarming |
| IEEE 802.3bt | PoE++ (Type 4) | 90,0 W | 71,3 W | Cat6A | Thin client, videobar, PoE-verlichting |

## Aanpak en sjabloon

Inventariseer alle PoE-apparaten per patchkast en noteer per apparaat de PoE-standaard en het piekverbruik (niet alleen het gemiddelde verbruik). Tel een groeimarge van minimaal 20 procent op en vergeet niet om de extra warmteproductie en het totale Watt-verbruik mee te nemen in het UPS-ontwerp van de patchkast.

```text safe
Rekenmodel PoE-vermogensbudget per patchkast
1. Inventariseer aantallen per apparaattype (gebruik PSE-waarde of piekverbruik):
   - P_AP     = Aantal Access Points x P_piek_AP (bijv. 25,5 W of 30 W op PSE)
   - P_Cam    = Aantal IP-camera's x P_piek_Cam (incl. IR-verlichting / verwarming!)
   - P_VoIP   = Aantal VoIP-toestellen x P_piek_VoIP (bijv. 7 W tot 15,4 W)
   - P_Overig = Aantal toegangscontrole/IoT-apparaten x P_piek
2. Bereken totaal benodigd PoE-budget:
   - P_subtotaal = P_AP + P_Cam + P_VoIP + P_Overig
   - P_ontwerp   = P_subtotaal x 1,20 (20% groeimarge)
3. Controleer switch-voeding en redundantie:
   - Eis: Beschikbaar PoE-budget switch >= P_ontwerp
   - Bij dubbele voeding (1+1 redundant): bereken PoE-budget bij uitval van 1 voeding!
   - Stel PoE-prioriteiten in: Critical (AP/toegang), High (camera), Low (VoIP/IoT)
```

## Voorbeeld

Een kantoorverdieping van een zorginstelling wordt aangesloten op een 48-poorts access-switch in de etagepatchkast. Op deze verdieping komen 10 Wi-Fi 6E access points (PoE+, piek 24 W op switchpoort), 8 binnencamera's met nachtzicht (PoE, piek 12 W), 16 VoIP-telefoons (piek 7 W) en 4 kaartlezers voor toegangscontrole (piek 10 W).

```text output
PoE-budgetberekening Etagepatchkast Zorginstelling:
- 10x Wi-Fi 6E Access Point : 10 x 24 W = 240 W
-  8x IP-camera (incl. IR)  :  8 x 12 W =  96 W
- 16x VoIP-telefoon         : 16 x  7 W = 112 W
-  4x Toegangscontrole      :  4 x 10 W =  40 W
Subtotaal piekbelasting     : 488 W

Dimensionering met 20% groeimarge:
- Ontwerpbudget PoE         : 488 W x 1,20 = 586 W

Switchkeuze en UPS-impact:
- Een standaard 48-poorts switch met 370 W PoE-budget is ONVOLDOENDE (tekort van 216 W)
- Keuze: 48-poorts PoE+/PoE++ switch met 740 W PoE-budget (en tweede redundante voeding)
- Bezetting bij normaal piekbedrijf: 488 W / 740 W = 66% (veilige marge voor groei)
- UPS-belasting in patchkast: 488 W (PoE) + 95 W (eigen verbruik switch) = 583 W
- Prioriteit: Toegangscontrole en AP's op 'Critical', camera's 'High', VoIP 'Low'
```

## Veelvoorkomende fouten

- **Uitgaan van een 370 W PoE-switch voor een volle 48-poorts kast**: 370 W gedeeld door 48 poorten is gemiddeld slechts 7,7 W per poort; bij moderne Wi-Fi 6E/7 access points zit het budget al na 12 tot 15 apparaten vol.
- **Vergeten dat PoE++ (60-90 W) kabelbundels opwarmt**: dikke bundels Cat5e-kabels met hoge stroomsterkte kunnen oververhit raken en signaalverlies geven; gebruik bij PoE++ altijd Cat6A en beperk de bundelgrootte volgens ISO/IEC-richtlijnen.
- **Alleen het gemiddelde verbruik tellen en niet de opstart- of nachtpiek**: camera's trekken overdag vaak 5 W, maar zodra het donker wordt en de infrarood-LED's en verwarming aanspringen verdubbelt het verbruik en vallen poorten uit.
- **PoE-budget niet meerekenen in de patchkast-UPS**: een 48-poorts switch met 600 W PoE-belasting trekt ruim 700 W uit het stopcontact, waardoor een te kleine 1000 VA patchkast-UPS binnen enkele minuten leeg is.

## Controle achteraf

- Controleer na oplevering op de switch het actuele toegewezen en gemeten PoE-verbruik (`show power inline` of vergelijkbaar) tijdens piekbelasting of in het donker (IR-camera's actief).
- Verifieer dat LLDP-MED op de switchpoorten is ingeschakeld zodat eindapparatuur hun exacte vermogensvraag kunnen onderhandelen.
- Test bij switches met dubbele voeding wat er gebeurt als een voeding wordt losgekoppeld: blijven alle kritieke PoE-poorten (toegangscontrole en access points) zonder onderbreking online?
---
id: ontwerp-patchkast-luchtstroom-hot-cold-aisle
title: Warme en koude gangen (Hot/Cold Aisle Containment) en blindplaten in serverruimtes ontwerpen
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijnen voor luchtstroombeheer in serverruimtes met Hot/Cold Aisle Containment, blindplaten, geperforeerde deuren en ASHRAE-temperatuurgrenzen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Datacenter]
tags: [hot-aisle, cold-aisle, containment, luchtstroom, koeling, blindplaten, pue, ashrae, serverruimte]
wp: [P2-K1-W1, P2-K2-W1]
related: [koeling-serverruimte-basis, rack-layout-ontwerp-serverruimte, datacenter-serverruimte-fysieke-eisen-ontwerp, ontwerp-omgevingsmonitoring-temperatuur-lekdetectie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel serverruimtes wordt onnodig veel energie verspild doordat koude toevoerlucht en warme uitblaaslucht van servers zich direct vermengen. Door racks volgens het Hot/Cold Aisle-principe op te stellen, koude of warme gangen fysiek af te sluiten (containment) en alle ongebruikte rackunits af te dichten met blindplaten, voorkom je hotspots en verlaag je het koelenergieverbruik aanzienlijk.

## Ontwerpprincipes en afwegingen

Servers zuigen standaard koele lucht aan via de voorzijde en blazen warme lucht uit aan de achterzijde (front-to-back). Wanneer je twee rijen racks met de voorzijden naar elkaar toe zet ontstaat een koude gang (Cold Aisle); de achterzijden vormen een warme gang (Hot Aisle). Met fysieke afscherming (deuren en dakpanelen) voorkom je recirculatie van warme lucht over of rondom de racks.

| Ontwerpvariant | Werkingsprincipe | Voordelen | Aandachtspunten |
| --- | --- | --- | --- |
| Open Hot/Cold Aisle | Racks in rijen zonder deuren/dak | Lage investering, eenvoudig uit te breiden | Vermenging van lucht boven en naast racks blijft mogelijk |
| Cold Aisle Containment (CAC) | Koude gang volledig afgesloten | Eenvoudig achteraf te plaatsen in bestaande ruimtes | Rest van serverruimte wordt warm (vaak 30-35 °C) |
| Hot Aisle Containment (HAC) | Warme gang volledig afgesloten naar koeler | Rest van de zaal blijft comfortabel koel, hoogste rendement | Vereist verlaagd retourplenum of directe afvoerkanalen |
| In-Row koeling + Containment | Koelunits direct tussen de racks geplaatst | Geschikt voor hoge vermogensdichtheid (> 10 kW/rack) | Hogere aanschafkosten en leidingwerk tussen de racks |

## Aanpak en sjabloon

Richt de temperatuur in de koude gang in volgens de ASHRAE TC 9.9 aanbevolen bandbreedte (18 tot 27 graden Celsius inlaattemperatuur bij de servervoorzijde). Gebruik altijd geperforeerde voor- en achterdeuren met minimaal 75 tot 80 procent vrije luchtdoorlaat en dicht elke lege rackunit (U) en kabeldoorvoer direct af.

```text safe
Ontwerpchecklist luchtstroom en Hot/Cold Aisle
1. Opstelling van racks en apparatuur:
   - Plaats alle racks met voorzijde naar de koude gang en achterzijde naar de warme gang
   - Controleer luchtstroomrichting van switches! (kies front-to-back of gebruik zij-luchtgeleiders)
   - Minimale gangbreedte: koude gang >= 120 cm (2 vloertegels), warme gang >= 100-120 cm
2. Afdichting tegen recirculatie (verplicht op elk rack):
   - Plaats blindplaten (blanking panels) op ALLE lege U-posities aan de voorzijde
   - Gebruik borstelstrips (brush grommets) bij alle vloer- en dakdoorvoeren voor kabels
   - Plaats zijpanelen tussen eindracks en dicht de ruimte onder de rackvoeten (plint) af
3. Luchtverdeling en koeling:
   - Gebruik geperforeerde deuren (>= 80% open oppervlak); GEEN dichte glasdeuren voor servers
   - Voorkom kabelbomen direct achter server-uitblaasventilatoren (gebruik verticale kabelgoten)
   - Richt temperatuurregeling in op basis van inlaattemperatuur in de koude gang (18 - 27 °C)
```

## Voorbeeld

Een middelgroot Nederlands softwarebedrijf (SaaS-aanbieder) heeft een eigen serverruimte met 8 racks (totaal 36 kW IT-belasting) in twee rijen van 4 racks. Zonder containment moest de CRAC-koeler op 17 graden worden ingesteld om hotspots van 31 graden bovenin de racks te voorkomen. De organisatie voert een retrofit uit naar Cold Aisle Containment (CAC).

```text output
Optimalisatie Serverruimte (2 rijen x 4 racks, 36 kW IT-load):
- Voor optimalisatie (open ruimte, dichte glasdeuren op 2 netwerkracks, geen blindplaten):
  - Setpoint koeling: 17 °C (koeler draait continu op 90% vermogen)
  - Hoogste gemeten inlaat bovenin rack 4: 30,8 °C (recirculatie warme lucht)
  - PUE (Power Usage Effectiveness): 1,85

- Maatregelen uitgevoerd:
  1. Dichte glasdeuren vervangen door 80% geperforeerde deuren
  2. 114 lege rackunits afgedicht met klikbare kunststof blindplaten + vloerborstels
  3. Koude gang afgesloten met schuifdeuren en lichtdoorlatende dakpanelen (CAC)
  4. Top-of-Rack switches met back-to-front luchtstroom achterin gemonteerd (inlaat koud)

- Resultaat na inregeling:
  - Setpoint koeling verhoogd van 17 °C naar 22 °C (binnen ASHRAE 18-27 °C)
  - Hoogste gemeten inlaattemperatuur: 23,4 °C (geen hotspots meer)
  - Koelenergieverbruik gedaald met 26%, PUE verbeterd naar 1,52
```

## Veelvoorkomende fouten

- **Dichte glazen voordeuren gebruiken voor serverracks**: glas blokkeert de luchtstroom volledig, waardoor servers hun eigen uitgeblazen warme lucht opnieuw aanzuigen en oververhit raken.
- **Lege rackunits open laten zonder blindplaten**: door zelfs een paar open U-posities stroomt warme uitblaaslucht rechtstreeks terug naar de koude voorzijde (short-circuiting), wat het nut van containment tenietdoet.
- **Netwerkswitches met verkeerde luchtstroomrichting monteren**: veel campus-switches blazen van achter naar voor of van links naar rechts; als deze voorin een serverrack hangen, zuigen ze hete lucht uit de warme gang aan.
- **Koude gang afsluiten zonder rekening te houden met branddetectie en blussing**: dakpanelen mogen sprinklers of gasblussing niet blokkeren; gebruik door de brandweer/installateur goedgekeurde smeltpanelen of automatisch openende dakelementen gekoppeld aan de brandmeldcentrale.

## Controle achteraf

- Controleer met een infrarood-thermometer of rookpen of er geen warme lucht via kieren, lege U's of vloergaten de koude gang in lekt.
- Meet de inlaattemperatuur op drie hoogtes (onder, midden, boven) aan de voorzijde van elk rack en controleer of alle metingen binnen 18 tot 27 graden Celsius blijven.
- Verifieer met de gebouwbeheerder of brandveiligheidsadviseur dat de containment-dakpanelen voldoen aan de eisen van de aanwezige brandmeld- en blusinstallatie.
---
id: ontwerp-omgevingsmonitoring-temperatuur-lekdetectie
title: Omgevingsmonitoring voor serverruimtes ontwerpen (temperatuur, luchtvochtigheid, lekdetectie, deursensoren)
category: ontwerp
subcategory: Continuiteit
description: Ontwerprichtlijnen voor fysieke omgevingsmonitoring in serverruimtes met sensorplaatsing, drempelwaarden, onafhankelijke alarmering en koppeling met beheer.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Continuiteit, Datacenter]
tags: [omgevingsmonitoring, temperatuur, luchtvochtigheid, lekdetectie, deursensor, snmp, sms-alarm, serverruimte]
wp: [P2-K1-W1, P2-K2-W1]
related: [datacenter-serverruimte-fysieke-eisen-ontwerp, ontwerp-patchkast-luchtstroom-hot-cold-aisle, ontwerp-serverroom-ups-noodstroom-capaciteit-berekenen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Uitval van airconditioning, een lekkende koelleiding of ongeautoriseerde toegang tot de serverruimte leidt vaak pas tot zichtbare IT-storingen wanneer hardware al thermisch beschadigd of uitgeschakeld is. Een onafhankelijk ontworpen omgevingsmonitoringssysteem waarschuwt beheerders vroegtijdig via meerdere kanalen zodat ingrijpen mogelijk is voordat de beschikbaarheid in gevaar komt.

## Ontwerpprincipes en afwegingen

Een betrouwbaar monitoringsontwerp kijkt verder dan alleen een temperatuursensor aan de muur. Meet op de plekken waar risico's daadwerkelijk ontstaan: aan de koude inlaatzijde van de racks, onder de koelunit en onder de verhoogde vloer. Daarnaast moet het monitoringssysteem zelfstandig kunnen alarmeren (bijvoorbeeld via een eigen 4G/LTE-modem en UPS-voeding), omdat een lokale mailserver of internetverbinding tijdens een incident mogelijk al niet meer werkt.

| Sensortype | Beste plaatsing | Waarschuwing (Warning) | Kritiek (Critical) | Risico dat wordt afgedekt |
| --- | --- | --- | --- | --- |
| Temperatuur (inlaat) | Voorzijde rack, boven en midden | > 26 °C (of < 16 °C) | > 29 °C (of < 12 °C) | Uitval koeling, hotspots, thermische shutdown |
| Relatieve luchtvochtigheid | Midden van de koude gang | < 35% of > 65% RV | < 25% of > 75% RV | Statische elektriciteit (ESD) of condensatie |
| Water-/lekdetectie (lint) | Onder airco, langs leidingen, lage punten | Detectie vocht op lint | Aanhoudend vochtalarm | Condensafvoer verstopt, lekkende koelleiding |
| Deurcontact (magnetisch) | Toegangsdeur ruimte + kritieke racks | Deur > 5 min open | Deur open buiten werktijd | Onbevoegde toegang, openstaande deur (warmte) |
| Rook- / stroomdetectie | Plafond + potentiaalvrij contact UPS | Uitval netspanning | Rook of UPS-accu < 30% | Brandbegin, stroomstoring voor uitval netwerk |

## Aanpak en sjabloon

Kies een centrale netwerk-monitoringappliance (met ondersteuning voor SNMPv3, Syslog, e-mail en ingebouwde 4G/LTE SMS-module) en sluit deze aan op een eigen beheer-VLAN en op de UPS. Voorkom alarmmoeheid door duidelijke escalatieregels en hysterese in te stellen: een sensor die rond 26,0 graden schommelt mag niet elke minuut een nieuw alarm sturen.

```text safe
Ontwerpsjabloon Omgevingsmonitoring Serverruimte
1. Hardware en onafhankelijkheid:
   - Monitoring-appliance op beheer-VLAN met vaste IP + eigen 4G/LTE SIM-kaart (SMS/call)
   - Voeding via UPS (bij voorkeur dubbele voeding of PoE via UPS-gevoede management-switch)
2. Sensorplan (voorbeeld ruimte met 4 racks en 2 airco-units):
   - Temperatuur/RV: 1x per 2 racks (voorzijde bovenin koude gang) + 1x ruimte-algemeen
   - Lekdetectiekabel: rondom beide airco-units en onder de verhoogde vloer langs waterleidingen
   - Deurcontacten: 1x hoofddeur serverruimte, optioneel op voor-/achterdeur van kernrack
   - Droge contacten (I/O): koppeling met airco-storingsmelding en noodstroom/UPS-contact
3. Alarmering en escalatie:
   - Warning (bijv. Temp > 26 °C gedurende 5 min): e-mail + ticket in monitoring (PRTG/Zabbix)
   - Critical (bijv. Temp > 29 °C, Lekdetectie, Netspanning weg): directe SMS naar piketdienst
   - Stel hysterese in (bijv. herstelmelding pas bij Temp < 24,5 °C) en dagelijkse heartbeat-test
```

## Voorbeeld

Een regionale zorginstelling beheert een centrale serverruimte met 5 racks en een split-unit airconditioning op de begane grond. Eerder leidde een verstopte condensafvoer van de airco in het weekend ongemerkt tot water onder de patchkast. De organisatie ontwerpt nu een volwaardige omgevingsmonitoring.

```text output
Sensor- en alarmeringsontwerp Zorginstelling (5 racks):
- Centrale unit: 1U Environmental Monitoring Appliance (SNMPv3 + 4G/LTE SMS-module)
- Geplaatste sensoren:
  * 3x Temperatuur + RV-sensor (rack 1, rack 3, rack 5 op 1,8 m hoogte aan de voorzijde)
  * 1x 10 meter lekdetectielint (gelegd in een lus onder beide airco-units en condenspomp)
  * 1x Magnetisch deurcontact op de brandwerende serverruimtedeur
  * 2x Droog contact: storingsuitgang airco + uitval netspanning (via UPS-relais)

- Drempelwaarden & acties:
  * Temp > 26 °C (5 min)  -> Warning: Zabbix-alert + e-mail servicedesk
  * Temp > 29 °C (2 min)  -> Critical: SMS via 4G naar pikettelefoon + automatische escalatie
  * Lekdetectie actief    -> Critical: directe SMS via 4G naar piket + facilitaire dienst
  * Deur open > 10 min    -> Warning: melding beheer (voorkomt open laten staan na onderhoud)
  * Dagelijkse heartbeat  -> Elke ochtend 08:00 test-trap naar Zabbix + maandelijkse SMS-test
```

## Veelvoorkomende fouten

- **Sensoren alleen in de warme uitblaaslucht of vlak onder de airco hangen**: onder de airco meet je te optimistisch (altijd koud), terwijl je achter de servers voortdurend valse alarmen krijgt; meet altijd aan de koude inlaatzijde van de racks.
- **Alarmering alleen via interne e-mail laten lopen**: als de serverruimte oververhit raakt of de stroom uitvalt, ligt de interne mailrelay of internetverbinding er vaak ook uit, waardoor het alarm nooit aankomt.
- **Geen periodieke test of verlopen prepaid SIM-kaart**: een 4G-alarmmodem waarvan de SIM-kaart na 12 maanden inactiviteit door de telecomprovider is gedeactiveerd, faalt precies tijdens een echte calamiteit.
- **Monitoring-appliance zonder beveiliging op het kantoornetwerk hangen**: gebruik altijd een gescheiden management-VLAN, schakel verouderd SNMPv1/v2c uit ten gunste van SNMPv3 en gebruik HTTPS met sterke wachtwoorden.

## Controle achteraf

- Test elke sensor fysiek bij oplevering: houd een natte doek op de lekdetectiekabel, open de deur en verwarm een temperatuursensor kort (bijv. met de hand of testdrempel) om te controleren of de SMS- en Zabbix/PRTG-meldingen echt aankomen.
- Verifieer dat de monitoring-appliance en de 4G-antenne voldoende mobiel bereik hebben (plaats bij een betonnen kelderruimte een externe antenne buiten de serverruimte).
- Plan een kwartaalcontrole in het beheerproces voor het testen van de 4G-SMS-functionaliteit en het nakijken van de juiste piketnummers.
---
id: ontwerp-noodstroom-aggregaat-ats-koppeling
title: Noodstroomaggregaat (NSA), Automatic Transfer Switch (ATS) en UPS-samenwerking ontwerpen
category: ontwerp
subcategory: Continuiteit
description: Architectuurrichtlijnen voor de samenwerking tussen netspanning, UPS, Automatic Transfer Switch (ATS) en noodstroomaggregaat (NSA) voor langdurige bedrijfscontinuiteit.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Continuiteit, Datacenter]
tags: [noodstroom, aggregaat, nsa, ats, ups, continuiteit, stroomvoorziening, diesel, omschakeling]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-serverroom-ups-noodstroom-capaciteit-berekenen, datacenter-serverruimte-fysieke-eisen-ontwerp, ontwerp-omgevingsmonitoring-temperatuur-lekdetectie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een UPS overbrugt doorgaans slechts 10 tot 30 minuten stroomuitval. Voor organisaties met strenge beschikbaarheidseisen (zoals ziekenhuizen, gemeenten of 24/7 logistieke centra) is een noodstroomaggregaat (NSA) met een Automatic Transfer Switch (ATS) nodig om langdurige netstoringen van uren of dagen zonder onderbreking op te vangen.

## Ontwerpprincipes en afwegingen

De UPS en het noodstroomaggregaat vullen elkaar aan: de UPS vangt de eerste 15 tot 60 seconden na netuitval naadloos op (0 ms bij Online Double-Conversion), terwijl de ATS de uitval detecteert, het aggregaat start en de belasting overschakelt zodra het aggregaat stabiele spanning en frequentie levert. Belangrijk ontwerpcriterium is dat het aggregaat niet alleen de IT-belasting moet kunnen dragen, maar ook de koeling (airco/koelmachine) en het bijladen van de UPS-accu's.

| Component | Primaire functie | Typische reactietijd | Ontwerpeis / aandachtspunt |
| --- | --- | --- | --- |
| Netvoeding (Utility) | Reguliere voeding gebouw en IT | Continu | Voeding voor zowel IT-UPS als koeling |
| Online UPS | Naadloze overbrugging en spanningszuivering | 0 ms | Min. 15 min runtime bij vollading (voor NSA-start + fallback) |
| ATS (Automatic Transfer Switch) | Detectie uitval, startsignaal NSA, omschakeling | 10 tot 30 seconden | Voorkom teruglevering aan openbaar net (mechanische interlock) |
| Noodstroomaggregaat (NSA) | Langdurige opwekking (diesel of HVO100) | 15 tot 45 sec op toeren | Overdimensioneer 1,3x tot 1,5x t.o.v. UPS + airco aanloopstroom |
| Rack-ATS (optioneel) | Dubbele voeding voor single-PSU apparatuur | < 10 ms | Alleen gebruiken voor apparaten met 1 voeding op A/B-pad |

## Aanpak en sjabloon

Dimensioneer het noodstroomaggregaat altijd samen met een elektrotechnisch installateur (NEN 1010 / NEN 3140). Let specifiek op de compatibiliteit tussen UPS en aggregaat: oudere UPS-systemen veroorzaken harmonische vervorming en hoge inschakelstromen tijdens het opladen van accu's, waardoor een te krap aggregaat kan afslaan of frequentieschommelingen geeft.

```text safe
Ontwerpsjabloon NSA + ATS + UPS keten
1. Bepaal welke verbruikers op het noodstroomnet komen:
   - P_IT       : Totale UPS-capaciteit (incl. laadvermogen accu's, vaak +15% tot +20%)
   - P_Koeling  : Volledig vermogen serverruimte-airco's + aanloopstroom compressoren!
   - P_Support  : Noodverlichting, toegangscontrole, brandmeldcentrale, omgevingsmonitoring
2. Dimensioneer het aggregaat (vuistregel kVA):
   - S_NSA (kVA) >= (P_IT_incl_laden + P_Koeling + P_Support) / 0,8 x 1,3 (veiligheidsfactor)
   - Brandstoftank: bereken voorraad voor minimaal 24 tot 72 uur bij 75% belasting
     + leveringscontract (SLA) voor bijtanken bij langdurige landelijke storing
3. Stel omschakelsequentie en vertragingen in:
   - T = 0 s   : Netuitval -> UPS neemt direct over op accu (0 ms)
   - T = 5 s   : ATS bevestigt blijvende netuitval (voorkomt start bij korte spanningsdip)
   - T = 10 s  : Startsignaal naar NSA (motorvoorverwarming houdt blok op temperatuur)
   - T = 25 s  : NSA op stabiele 50 Hz / 400 V -> ATS schakelt over naar NSA
   - T = 35 s  : Koelinstallatie schakelt gefaseerd in (voorkomt gelijktijdige aanlooppiek)
   - Terugschakelen: pas na 10 tot 15 min stabiele terugkeer van netspanning + nakoelen NSA
```

## Voorbeeld

Een regionaal distributiecentrum met 24/7 geautomatiseerde magazijnsturing heeft een serverruimte met 18 kW IT-belasting (gevoed via twee 25 kVA Online UPS-systemen in 2N) en een koelinstallatie van 22 kW elektrisch piekvermogen (inclusief aanlooppiek). De eis is minimaal 48 uur autonome werking bij een regionale stroomstoring.

```text output
Dimensionering Noodstroomketen Distributiecentrum:
- Benodigd vermogen op noodstroomverdeelkast:
  * IT-UPS (incl. 15% acculaden en verliezen) : 18 kW x 1,15 = 20,7 kW
  * Serverruimte-koeling (2x N+1 airco)      : 22,0 kW (met soft-start op compressoren)
  * Noodverlichting, toegang, monitoring     :  2,3 kW
  * Totaal werkelijk vermogen                : 45,0 kW

- Aggregaatkeuze (NSA):
  * Omgerekend naar kVA (PF 0,8)             : 45,0 / 0,8 = 56,25 kVA
  * Met 30% marge voor harmonischen/piek     : 56,25 x 1,3 = 73,1 kVA
  * Gekozen installatie                      : 80 kVA dieselaggregaat (HVO100 geschikt)
  * Brandstoftank (verbruik ca. 14 L/uur)    : 1000 liter tank -> ~71 uur autonomie (> 48 u)

- Samenwerking met UPS:
  * UPS-runtime bij 18 kW: 20 minuten (ruim voldoende voor 25 sec NSA-start)
  * Als NSA na 3 minuten niet opkomt: automatische melding + start gecontroleerde shutdown
```

## Veelvoorkomende fouten

- **De serverruimte-koeling vergeten op het noodstroomnet aan te sluiten**: de servers blijven dankzij het aggregaat draaien, maar binnen 15 minuten loopt de temperatuur in de serverruimte op tot boven de 40 graden en schakelt alles alsnog uit.
- **UPS-frequentietolerantie te strak instellen**: een aggregaat varieert bij belastingwisselingen licht in frequentie (bijv. 48,5 tot 51,5 Hz); als de UPS-ingangstolerantie te smal staat, weigert de UPS de aggregaatstroom te accepteren en trekt hij alsnog zijn accu's leeg.
- **Aggregaat nooit onder belasting (load bank of live) testen**: maandelijks 10 minuten onbelast laten draaien is onvoldoende en veroorzaakt zelfs vervuiling van de dieselmotor (wet stacking); test periodiek onder echte belasting.
- **Geen startaccu-bewaking of motorvoorverwarming inrichten**: de meest voorkomende oorzaak van een falend noodstroomaggregaat is een lege 12V/24V startaccu of een koude motor die niet direct aanslaat.

## Controle achteraf

- Voer bij oplevering een volledige Black Building Test (netspanning uitschakelen onder representatieve belasting) uit om de volledige keten van UPS, ATS, aggregaat en herstart van de koeling te verifiëren.
- Controleer of de UPS tijdens aggregaatbedrijf stabiel synchroniseert en niet terugvalt op accubedrijf wanneer een airco-compressor inschakelt.
- Borg in het onderhoudscontract een jaarlijkse belastingtest, controle van brandstofkwaliteit (voorkomen van bacteriegroei in diesel) en permanente monitoring van de startaccu via het gebouwbeheersysteem.
---
id: ontwerp-ip-v6-adresplan-organisatie
title: IPv6-adresplan ontwerpen voor een organisatie (/48, /56, /64 toewijzing en dual-stack)
category: ontwerp
subcategory: Infrastructuurontwerp
description: Praktisch stappenplan en adresseringssjabloon voor het opzetten van een schaalbaar IPv6-adresplan met nibble-boundaries, /48-/56-/64 toewijzing en dual-stack migratie.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp]
tags: [ipv6, adresplan, dual-stack, subnetting, nibble-boundary, slaac, dhcpv6, prefix, ripe]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-ip-adresplan-supernetting-groeiruimte, ontwerp-dual-homing-bgp-isp-ontwerp, ontwerp-sd-wan-multi-locatie-architectuur]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door het opraken van IPv4-adressen en de verplichting binnen onder meer de Nederlandse overheid (Pas-toe-of-leg-uit lijst van Forum Standaardisatie) wordt IPv6 steeds vaker een harde ontwerpeis. Een doordacht IPv6-adresplan voorkomt dat organisaties IPv4-gewoontes (zoals zuinig subnetten of NAT) onterecht kopiëren naar IPv6 en zorgt voor leesbare, aggregeerbare routeringstabellen.

## Ontwerpprincipes en afwegingen

In tegenstelling tot IPv4 draait een IPv6-adresplan niet om het besparen van adressen, maar om structuur, leesbaarheid en route-aggregatie. De gouden regel is om subnetten altijd op zogenaamde nibble-boundaries (veelvouden van 4 bits, dus een heel hexadecimaal teken: `/48`, `/52`, `/56`, `/60`, `/64`) af te bakenen. Elk eindgebruikers- of server-VLAN krijgt standaard altijd een `/64`, omdat protocollen zoals SLAAC (Stateless Address Autoconfiguration) dit vereisen.

| Prefixlengte | Aantal /64-subnetten | Standaard toepassing in organisatieontwerp |
| --- | --- | --- |
| `/48` | 65.536 | Volledige organisatie (PI-blok via RIPE) of grote hoofdlocatie |
| `/52` | 4.096 | Regio of groot datacenter (1 hex-teken gereserveerd binnen /48) |
| `/56` | 256 | Middelgrote tot kleine vestiging (standaard toewijzing per locatie) |
| `/60` | 16 | Kleine satellietlocatie of thuiswerkkantoor |
| `/64` | 1 (18 triljoen hosts) | Elk normaal LAN, Wi-Fi, server- of management-VLAN |
| `/127` (uit `/64`) | Point-to-point | Router-naar-router transits (RFC 6164, reserveer toch een /64 per link) |

## Aanpak en sjabloon

Kies bij voorkeur voor een Dual-Stack strategie waarbij IPv4 en IPv6 naast elkaar op dezelfde VLAN's draaien, en gebruik publieke Global Unicast Addresses (GUA) zonder NAT66. Reserveer de eerste 4 tot 8 bits achter je `/48`-prefix voor de locatiecode en de volgende 8 bits voor het VLAN-type of VLAN-ID, zodat een beheerder aan het IPv6-adres direct ziet in welke vestiging en welk segment een apparaat staat.

```text safe
Sjabloon IPv6-adresplan op nibble-boundaries (voorbeeld PI-blok 2001:db8:cafe::/48)
Structuur: 2001:db8:cafe : LL VV :: /64
           |--- /48 ---|   |  |
                           |  +-- VV (8 bits, 2 hex): VLAN-functie / segment (00 - ff)
                           +----- LL (8 bits, 2 hex): Locatiecode (00 - ff, elk een /56!)

Locatietoewijzing (/56 per vestiging, max 256 vestigingen):
- 2001:db8:cafe:0000::/56 -> Centrale infra, loopback-adressen & P2P-links
- 2001:db8:cafe:0100::/56 -> Hoofdkantoor / Datacenter 1
- 2001:db8:cafe:0200::/56 -> Vestiging 2 (bijv. filiaal Rotterdam)
- 2001:db8:cafe:0300::/56 -> Vestiging 3 (bijv. filiaal Zwolle)

Vaste VLAN-codering (VV) binnen elke /56 locatie:
- :xx01::/64 -> Management VLAN (switches, firewalls, iLO/iDRAC)
- :xx10::/64 -> Servers productie
- :xx20::/64 -> Werkplekken bekabeld (SLAAC + RDNSS of Stateful DHCPv6)
- :xx30::/64 -> Wi-Fi zakelijk
- :xx40::/64 -> Gastnetwerk (geisoleerd naar internet)
- :xx50::/64 -> VoIP / IoT
```

## Voorbeeld

Een Nederlandse onderwijsstichting met een bestuurskantoor en 4 scholen ontvangt via de leverancier een eigen `/48` IPv6-prefix (`2001:db8:1a00::/48` als documentatievoorbeeld) en rolt Dual-Stack uit. Voor eenvoudige herkenbaarheid wordt het tweede hex-blok per locatie gekoppeld aan de bestaande VLAN-nummers (decimaal geschreven in hex-notatie, zoals VLAN 10 -> `:10::/64`).

```text output
Uitgewerkt IPv6-adresplan Onderwijsstichting (2001:db8:1a00::/48):
- Centrale infrastructuur (Locatie 00):
  * 2001:db8:1a00:0000::/64 -> Router loopbacks (/128 per router)
  * 2001:db8:1a00:0001::/64 -> P2P-links WAN/Core (/127 toegewezen uit eigen /64)

- Hoofdlocatie & Datacenter (Locatie 01 -> 2001:db8:1a00:0100::/56):
  * 2001:db8:1a00:0101::/64 -> VLAN 101 Management (statisch)
  * 2001:db8:1a00:0110::/64 -> VLAN 110 Servers (statisch + AAAA-records in DNS)
  * 2001:db8:1a00:0120::/64 -> VLAN 120 Medewerkers (SLAAC + DHCPv6 voor DNS/logging)

- Schoollocatie Zuid (Locatie 02 -> 2001:db8:1a00:0200::/56):
  * 2001:db8:1a00:0201::/64 -> VLAN 201 Management
  * 2001:db8:1a00:0230::/64 -> VLAN 230 Wi-Fi Studenten (SLAAC, Android ondersteunt geen DHCPv6!)
  * 2001:db8:1a00:0240::/64 -> VLAN 240 Gasten

Beveiligingsregel firewall:
- Stateful IPv6-firewall blokkeert standaard ALLE inkomend verkeer (behalve noodzakelijke ICMPv6)
- Alleen specifieke DMZ-servers krijgen inkomende poorten (TCP 443) op hun GUA-adres
```

## Veelvoorkomende fouten

- **Subnetten kleiner dan `/64` gebruiken voor gebruikers-VLAN's**: hierdoor werken SLAAC, Neighbor Discovery en diverse mobiele besturingssystemen (zoals Android) niet meer.
- **Alleen Stateful DHCPv6 inzetten op Wi-Fi zonder SLAAC**: Android-toestellen ondersteunen geen DHCPv6 voor adresverkrijging en blijven daardoor zonder IPv6-verbinding achter; combineer voor cliënten altijd SLAAC met RDNSS.
- **Alle ICMPv6-verkeer blokkeren op de firewall**: in IPv6 is ICMPv6 essentieel voor Path MTU Discovery (Packet Too Big) en Neighbor Discovery; het blind blokkeren ervan breekt HTTPS-verbindingen en routing.
- **Unique Local Addresses (ULA, `fc00::/7`) combineren met NAT66 in plaats van publieke GUA's**: dit introduceert onnodige complexiteit en leidt vaak tot voorkeursproblemen bij browsers (Happy Eyeballs kiest dan alsnog IPv4 boven ULA).

## Controle achteraf

- Controleer of het volledige IPv6-adresplan is vastgelegd in een IPAM-systeem (zoals NetBox of phpIPAM) inclusief reserveblokken voor toekomstige vestigingen.
- Verifieer de IPv6-firewallregels met een externe poortscan: interne clients mogen uitgaand verbinden, maar mogen vanuit internet niet rechtstreeks bereikbaar zijn.
- Test zowel bekabelde Windows/macOS-werkplekken als Android/iOS-toestellen op Wi-Fi op werkende dual-stack connectiviteit, juiste DNS-resolutie (AAAA-records) en werkende Path MTU Discovery.
---
id: ontwerp-sd-wan-multi-locatie-architectuur
title: SD-WAN architectuur ontwerpen voor meerdere vestigingen met internet-breakout en failover
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpkader voor een multi-locatie SD-WAN architectuur met actieve dual-uplinks, lokale internet-breakout voor SaaS, applicatie-sturing en centrale beveiliging.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, Cloud]
tags: [sd-wan, wan, multi-site, internet-breakout, failover, saas, overlay, mpls, sase]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-multi-site-wan-redundantie, ontwerp-dual-homing-bgp-isp-ontwerp, ontwerp-netwerk-redundantie-dual-isp-dual-firewall]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele hub-and-spoke MPLS-netwerken sturen al het internet- en cloudverkeer van nevenvestigingen eerst terug naar het hoofdkantoor (backhauling), wat zorgt voor hoge lijnkosten en onnodige vertraging bij Microsoft 365, Teams en andere SaaS-applicaties. Met een SD-WAN architectuur combineer je meerdere betaalbare internet- of 5G-verbindingen per vestiging met automatische kwaliteitsgestuurde failover en veilige lokale internet-breakout.

## Ontwerpprincipes en afwegingen

SD-WAN scheidt de onderliggende verbindingen (Underlay: glasvezel, coax, 5G of bestaand MPLS) van de versleutelde tunnels en het verkeersbeleid (Overlay). Een centrale orchestrator duwt configuraties en beveiligingsregels naar alle vestigingen (Zero-Touch Provisioning). Op basis van continue metingen van latency, jitter en packet loss stuurt de SD-WAN appliance kritiek verkeer (zoals VoIP of EPD-applicaties) automatisch over het best presterende pad.

| Criterium | Klassiek MPLS Hub-and-Spoke | SD-WAN (Active/Active + Local Breakout) |
| --- | --- | --- |
| Bandbreedtekosten | Hoog per Mbps (dedicated carrier-netwerk) | Laag (combinatie zakelijke glasvezel + coax/5G) |
| SaaS-prestaties (M365/Teams) | Matig (extra latency door backhauling via HQ) | Hoog (directe lokale breakout op elke vestiging) |
| Failover-trigger | Alleen bij volledige lijnuitval (link down) | Ook bij kwaliteitsverlies (brownout: jitter/loss) |
| Beheer van vestigingen | Handmatig per router (CLI/VPN-tunnels) | Centraal via orchestrator en sjablonen (ZTP) |
| Beveiligingsmodel | Centrale firewall op hoofdkantoor | Geïntegreerde NGFW op vestiging of cloud-SSE/SASE |

## Aanpak en sjabloon

Classificeer per vestigingstype eerst de kritikaliteit (bijvoorbeeld Groot kantoor, Kleine vestiging, Thuiswerk/Pop-up) en koppel daar een gestandaardiseerd hardware- en uplinkprofiel aan. Zorg dat lokale internet-breakout nooit ten koste gaat van security: stuur vertrouwd SaaS-verkeer (zoals Microsoft 365 via officiële IP-feeds) direct uit via een lokale NGFW, en leid algemeen webverkeer via een cloud security gateway (SSE/SWG) of gecontroleerde firewall-inspectie.

```text safe
Ontwerpsjabloon Multi-locatie SD-WAN
1. Vestigingsprofielen en Underlay (per profiel minimaal 2 onafhankelijke providers):
   - Profiel A (Hoofdkantoor / DC): 2x SD-WAN Hub (HA-paar) + 2x zakelijke glasvezel
   - Profiel B (Grote vestiging > 50 mw): 2x SD-WAN Edge (HA) + Glasvezel + Coax/2e glasvezel
   - Profiel C (Kleine vestiging < 50 mw): 1x SD-WAN Edge + Glasvezel + 5G zakelijke failover
2. Overlay-topologie en segmentatie:
   - Hub-and-Spoke voor intern dataverkeer naar DC; Full-Mesh alleen waar vestigingen direct bellen
   - Handhaaf end-to-end VRF-segmentatie (Kantoor, Gast, IoT/Beveiliging) over de SD-WAN overlay
3. SLA-profielen en Application-Aware Routing:
   - Real-time (Teams/VoIP): max. latency 100 ms, jitter 20 ms, loss 0,5% -> direct naar beste lijn
   - Bedrijfskritiek (ERP/EPD): max. latency 150 ms, loss 1% -> voorkeur glasvezel, failover 5G
   - Bulk / Gasten (updates, YouTube): best-effort -> secundaire coax/internetlijn met bandbreedtelimiet
4. Lokale Internet-Breakout (DIA) & Security:
   - Vertrouwde SaaS (M365/Azure): directe breakout via lokale NGFW (zonder dubbele SSL-decryptie)
   - Overig internetverkeer: inspectie via lokale NGFW (IPS/URL-filtering) of cloud-SSE tunnel
```

## Voorbeeld

Een landelijke accountancyorganisatie met een hoofdkantoor (220 medewerkers), een extern datacenter en 9 regionale vestigingen (20 tot 60 medewerkers) vervangt een kostbaar MPLS-netwerk door SD-WAN. Het doel is stabiele Microsoft Teams-vergaderingen, 99,9 procent bereikbaarheid per vestiging en centrale beveiliging.

```text output
SD-WAN Architectuur Accountancyorganisatie (HQ + DC + 9 Vestigingen):
- Hubs (Datacenter + Hoofdkantoor):
  * 2x SD-WAN Hub in Active/Passive HA per locatie op dual-ISP glasvezel (1 Gbps + 1 Gbps)
  * Vormt redundante ankerpunten voor toegang tot on-premises ERP- en dossierapplicaties

- Regionale vestigingen (9 locaties):
  * Underlay: 500 Mbps zakelijke glasvezel (ISP-A) + 250 Mbps zakelijke coax of 5G (ISP-B)
  * Overlay: 2 permanente IPsec-tunnels per lijn (naar DC-Hub en HQ-Hub) met BFD-meting
  * Failover: bij > 1% packet loss of > 30 ms jitter op ISP-A schuift Teams binnen 1 sec naar ISP-B

- Verkeersbeleid (Policies):
  1. Microsoft 365 & Teams: lokale internet-breakout op de vestiging (40% minder belasting op HQ)
  2. ERP & Active Directory: via versleutelde SD-WAN overlay naar DC-Hub (failover via HQ)
  3. Gast-Wi-Fi: eigen VRF, direct naar internet via lokale breakout, volledig gescheiden van LAN
  4. Uitrol: apparaten worden voorgeconfigureerd verzonden en installeren zich via Zero-Touch (ZTP)
```

## Veelvoorkomende fouten

- **Twee internetlijnen afnemen bij providers die over hetzelfde fysieke netwerk leveren**: als beide verbindingen via dezelfde straatkast of dezelfde wholesale-leverancier lopen, valt de failover bij een wijkstoring gelijktijdig weg; combineer daarom bij voorkeur glasvezel met coax of 5G.
- **Lokale internet-breakout activeren zonder gelijkwaardige beveiliging**: als je op nevenvestigingen direct het internet op gaat zonder NGFW-inspectie of SSE-koppeling, vergroot je het aanvalsoppervlak per vestiging drastisch.
- **Te agressieve SLA-drempels instellen (route flapping)**: wanneer failover-drempels te krap staan zonder hold-down timer, verspringen verbindingen continu heen en weer tussen lijn A en lijn B, wat juist haperingen in VoIP-gesprekken veroorzaakt.
- **Bandbreedtebeheer (QoS) en datalimieten op 4G/5G-backuplijnen vergeten**: zodra een vestiging overschakelt op 5G en Windows Updates of OneDrive-synchronisaties ongehinderd blijven lopen, is de databundel binnen enkele uren leeg en raakt de lijn verzadigd.

## Controle achteraf

- Simuleer op een pilotvestiging zowel een harde lijnuitval (kabel los) als een kwaliteitsstoring (brownout via packet-loss injectie) en controleer of een lopend Teams-gesprek zonder onderbreking doorloopt.
- Controleer of de VRF-segmentatie end-to-end sluitend is: een apparaat in het Gast- of IoT-VLAN op een vestiging mag geen enkel pakket kunnen sturen naar het bedrijfsnetwerk of andere vestigingen.
- Verifieer dat 4G/5G-failoverbeleid automatisch niet-kritiek bulkverkeer (updates, streaming, gasten) knijpt of blokkeert zolang de primaire glasvezellijn down is.
