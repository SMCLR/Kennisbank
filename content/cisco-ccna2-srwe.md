---
id: cisco-basis-switch-en-interface-diagnose
title: Cisco-switch bootproces, poortinstellingen en interface-fouttellers diagnosticeren
category: cisco
subcategory: Basis
description: Alles over de opstartvolgorde van een Cisco Catalyst-switch, crash recovery, duplex/snelheid en auto-MDIX, SVI-beheer en het interpreteren van fouttellers in show interfaces (runts, giants, CRC, collisions).
kind: reference
platform: Cisco IOS 15.x / Catalyst 2960 / 3560 / 3650
difficulty: beginner
tech: [Cisco IOS, Catalyst, Switching, Ethernet]
tags: [cisco, switch, bootproces, post, boot-variabele, duplex, speed, mdix, show interfaces, crc, runts, giants, collisions]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-basis-routerconfiguratie-dualstack, cisco-vlans-8021q-en-dtp-matrix, pt-basisconfiguratie-router-en-switch]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Switch-opstartvolgorde (Boot Sequence)

Wanneer een Cisco Catalyst-switch stroom krijgt, doorloopt deze vijf vaste stappen:
1. **POST (Power-On Self-Test):** test CPU, DRAM en flash-geheugen.
2. **Bootloader laden:** kleine software uit ROM die de CPU en het flash-bestandssysteem initialiseert.
3. **IOS-image zoeken:** de bootloader leest de omgevingsvariabele `BOOT` (of kiest het eerste geldige `.bin`-bestand in flash).
4. **IOS laden en starten:** het besturingssysteem wordt uitgepakt in RAM.
5. **Startup-config laden:** `config.text` (startup-config) wordt toegepast; bestaat die niet, dan start de lege configuratie.

### Handmatig een IOS-image vastleggen

```cisco change
configure terminal
boot system flash:/c2960-lanbasek9-mz.150-2.SE4.bin
end
```

## Snelheid, Duplex en Auto-MDIX

Standaard staan switchpoorten op `speed auto` en `duplex auto`. Zet je één kant hard op `duplex full` terwijl de andere kant op `auto` blijft, dan valt de auto-kant terug op **half-duplex** — dat veroorzaakt een **duplex mismatch** met extreme traagheid en fouttellers!

```cisco change
configure terminal
interface GigabitEthernet0/1
 speed 1000
 duplex full
 mdix auto
 no shutdown
exit
```

## Interface-fouttellers in `show interfaces` lezen

```cisco safe
show interfaces GigabitEthernet0/1
```

| Foutteller | Betekenis | Typische oorzaak |
|---|---|---|
| **Runts** | Frames kleiner dan 64 bytes | Collisions of duplex mismatch |
| **Giants** | Frames groter dan 1518 bytes (zonder Jumbo Frames) | Defecte NIC of verkeerde MTU |
| **CRC-fouten** | Frame-checksum klopt niet | Beschadigde kabel, EMI-storing, slechte connector of duplex mismatch |
| **Collisions / Late collisions** | Botsingen op de lijn (late = na de eerste 64 bytes) | Half-duplex, te lange kabel (>100 m) of duplex mismatch |
| **Input / Output errors** | Totaal aantal ontvangen/verzonden defecte frames | Optelsom van CRC, runts, giants en buffer-overflows |

---
id: cisco-vlans-8021q-en-dtp-matrix
title: VLAN's, 802.1Q-tagging en DTP-onderhandeling op Cisco-switches
category: cisco
subcategory: VLAN
description: Complete naslag over VLAN-typen (Data, Native, Management, Voice, Black Hole), de 4-byte 802.1Q-tag, de volledige DTP-combinatiematrix en best practices voor access- en trunkpoorten.
kind: reference
platform: Cisco IOS 15.x / Catalyst 2960 / 3560 / 3650
difficulty: gemiddeld
tech: [Cisco IOS, VLAN, 802.1Q, DTP]
tags: [vlan, 802.1q, dot1q, native vlan, voice vlan, dtp, dynamic auto, dynamic desirable, nonegotiate, trunk, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-vtp-vlan-trunking-protocol, cisco-inter-vlan-routing-vergelijking, pt-vlans-en-accesspoorten, pt-trunking-8021q-en-native-vlan]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Typen VLAN's in een bedrijfsnetwerk

| Type VLAN | Functie | Best practice |
|---|---|---|
| **Default VLAN (VLAN 1)** | Alle poorten horen hier standaard bij; draagt standaard CDP/STP/PAgP | Gebruik VLAN 1 **niet** voor gebruikersdata of beheer |
| **Data VLAN** | Normaal gebruikers- en serververkeer | Splits per afdeling/beveiligingszone (bijv. VLAN 10, 20, 30) |
| **Native VLAN** | Ongemarkeerd (untagged) verkeer op een 802.1Q-trunk | Wijzig weg van VLAN 1 (bijv. VLAN 99) en houd aan beide zijden gelijk |
| **Management VLAN** | SVI voor SSH/SNMP/Syslog-beheer van switches | Aparte SVI (bijv. VLAN 99) afgeschermd met ACL |
| **Voice VLAN** | Gescheiden VLAN voor IP-telefonie met QoS-prioriteit | Combineer op dezelfde poort met `switchport voice vlan <id>` |
| **Black Hole / Parking VLAN** | Doodlopend VLAN zonder routing voor ongebruikte poorten | Zet alle vrije poorten in bijv. VLAN 999 + `shutdown` |

## Opbouw van de 802.1Q VLAN-tag (4 bytes)

Tussen het Source MAC-adres en het Type/Length-veld voegt 802.1Q 4 bytes toe:
- **TPID (16 bits):** altijd `0x8100` (herkenning als 802.1Q-frame).
- **PCP / PRI (3 bits):** Class of Service (CoS 0–7) voor Layer 2 QoS.
- **DEI (1 bit):** Drop Eligible Indicator (mag gedropt worden bij congestie).
- **VID (12 bits):** het VLAN-nummer (`1` t/m `4094`; normaal bereik `1–1005`, uitgebreid bereik `1006–4094`).

## DTP-combinatiematrix (Dynamic Trunking Protocol)

| Poort A \ Poort B | `dynamic auto` | `dynamic desirable` | `trunk` | `access` |
|---|---|---|---|---|
| **`dynamic auto`** | Access | **Trunk** | **Trunk** | Access |
| **`dynamic desirable`** | **Trunk** | **Trunk** | **Trunk** | Access |
| **`trunk`** | **Trunk** | **Trunk** | **Trunk** | **Beperkt / Fout!** |
| **`access`** | Access | Access | **Beperkt / Fout!** | Access |

> [!TIP] Zet DTP altijd uit op zowel accesspoorten als trunks met `switchport mode access` of `switchport mode trunk` + `switchport nonegotiate`. Statische configuratie is voorspelbaarder én veiliger tegen VLAN-hopping.

---
id: cisco-vtp-vlan-trunking-protocol
title: Cisco VTP (VLAN Trunking Protocol): werking, modi, configuratie en revisienummer-risico's
category: cisco
subcategory: VLAN
description: Uitgebreide handleiding voor Cisco VTP: versies 1, 2 en 3, alle vier de VTP-modi (Server, Client, Transparent, Off), VTP-advertenties, het gevaar van het Configuration Revision Number, VTP Pruning, configuratie en veilig resetten.
kind: procedure
platform: Cisco IOS 15.x / Catalyst 2960 / 3560 / 3650
difficulty: gemiddeld
tech: [Cisco IOS, VTP, VLAN, Switching]
tags: [vtp, vlan trunking protocol, vtp server, vtp client, vtp transparent, vtp off, revision number, vtp pruning, vtp versie 3, vlan.dat, cisco]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-vlans-8021q-en-dtp-matrix, pt-vlans-en-accesspoorten, pt-trunking-8021q-en-native-vlan]
status: official
errorcodes: []
source: Cisco – Understanding VLAN Trunk Protocol (VTP) | https://www.cisco.com/c/en/us/support/docs/lan-switching/vtp/10558-21.html | official | 2026-12-08
---

## Wat is VTP en waarom bestaat het?

**VTP (VLAN Trunking Protocol)** is een Cisco-eigen Layer 2-protocol dat VLAN-wijzigingen (aanmaken, hernoemen, verwijderen) automatisch over **802.1Q-trunks** verspreidt naar alle andere switches binnen hetzelfde **VTP-domein**. In een netwerk met 30 switches hoef je een nieuw VLAN dan maar op één switch aan te maken in plaats van 30 keer met de hand.

## De vier VTP-modi vergeleken

| VTP-modus | VLAN's aanmaken/wijzigen/verwijderen? | Synchroniseert eigen VLAN-tabel via VTP? | Stuurt VTP-advertenties door over trunks? | Slaat VLAN's op in |
|---|---|---|---|---|
| **Server** (standaard) | **Ja** (en verspreidt ze) | **Ja** (overschrijft bij hoger revisienummer!) | **Ja** | `flash:vlan.dat` |
| **Client** | Nee | **Ja** | **Ja** | Alleen RAM (leert opnieuw bij reboot) |
| **Transparent** | **Ja** (alleen lokaal) | **Nee** | **Ja** (alleen in VTP v2/v3) | `running-config` + `vlan.dat` |
| **Off** (VTP v3 / nieuwere IOS) | **Ja** (alleen lokaal) | **Nee** | **Nee** | `running-config` + `vlan.dat` |

## VTP-versies: v1, v2 en v3

- **VTP v1 & v2:** ondersteunen alleen normale VLAN's (`1–1005`), geen primaire-serverbescherming; **elke** VTP Server of zelfs een VTP Client met een hoger revisienummer kan alle VLAN's in het domein overschrijven!
- **VTP v3 (aanbevolen in echte productie als je VTP gebruikt):**
  - Introduceert de rol **Primary Server** (slechts één switch tegelijk mag wijzigingen pushen → voorkomt de beruchte revisienummer-ramp!).
  - Ondersteunt Extended VLAN's (`1006–4094`), Private VLAN's en MST-synchronisatie.
  - Ondersteunt verborgen wachtwoorden (`vtp password ... hidden`) en de modus `vtp mode off`.

## Het grootste gevaar van VTP: het Configuration Revision Number

Elke wijziging in de VLAN-database verhoogt het **Configuration Revision Number** met `+1`. Switches vergelijken dit getal in VTP Summary Advertisements — de switch met het **hoogste revisienummer wint altijd** (ook als het een VTP Client is!).

> [!GEVAAR] Sluit je een oude lab-switch (met VTP-domein `BEDRIJF`, modus `client` of `server`, **revisie 42** en maar 2 lege VLAN's) aan op een productienetwerk met domein `BEDRIJF` en **revisie 15** met 50 productie-VLAN's? Dan **wist** die ene switch binnen seconden alle 50 VLAN's op elke VTP Server en Client in het hele gebouw!

### Zo reset je het VTP-revisienummer veilig naar `0` vóór aansluiten

1. Wijzig de modus tijdelijk naar `transparent` (of wijzig de domeinnaam naar een nepnaam en terug):

```cisco change
configure terminal
vtp mode transparent
vtp domain RESET-TEMP
vtp domain BEDRIJF
vtp mode client
exit
```

2. Controleer met `show vtp status` dat **`Configuration Revision : 0`** is voordat je de trunkkabel inprikt!

## VTP configureren (Server + Client + Pruning)

### Op de centrale VTP Server (`SW-CORE`)

```cisco change
configure terminal
vtp version 2
vtp domain BEDRIJF
vtp password VtpGeheim2026!
vtp mode server
vtp pruning

vlan 10
 name DIRECTIE
vlan 20
 name PERSONEEL
vlan 30
 name SERVERS
exit
end
copy running-config startup-config
```

### Op de access-switches (`SW-ACC1`, `SW-ACC2`)

```cisco change
configure terminal
vtp version 2
vtp domain BEDRIJF
vtp password VtpGeheim2026!
vtp mode client
end
copy running-config startup-config
```

*(Zorg ervoor dat tussen `SW-CORE` en `SW-ACC1` een actieve **802.1Q-trunk** draait — VTP reist uitsluitend over trunks!)*

## VTP Pruning

Met `vtp pruning` op de VTP Server stuurt een switch geen onnodig broadcast-/multicastverkeer voor bijv. VLAN 30 over een trunk naar een access-switch die helemaal geen poorten in VLAN 30 heeft.

## Verificatie en best practice

```cisco safe
show vtp status
show vtp password
show vtp counters
show vlan brief
```

> [!TIP] In moderne netwerken zonder VTP v3 zetten veel beheerders elke switch bewust op **`vtp mode transparent`** (of `vtp mode off`), zodat een fout op één switch nooit het hele netwerk kan meesleuren.

---
id: cisco-inter-vlan-routing-vergelijking
title: Inter-VLAN Routing: Legacy, Router-on-a-Stick en Layer 3-switch vergeleken
category: cisco
subcategory: Inter-VLAN
description: Volledige vergelijking van de drie methoden voor Inter-VLAN routing op Cisco-apparatuur, met ontwerpkeuzes, configuratievoorbeelden en troubleshooting-checklist.
kind: reference
platform: Cisco IOS 15.x / Catalyst 3560 / 3650 / ISR
difficulty: gemiddeld
tech: [Cisco IOS, Inter-VLAN, ROAS, SVI, Layer 3 Switch]
tags: [inter-vlan, router on a stick, roas, svi, layer 3 switch, ip routing, no switchport, vlan routing, cisco]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-vlans-8021q-en-dtp-matrix, pt-inter-vlan-router-on-a-stick, pt-layer3-switch-svi-routing, pt-storing-vlan-trunk-en-intervlan]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## De drie methoden vergeleken

| Methode | Werking | Schaalbaarheid | Snelheid | Toepassing |
|---|---|---|---|---|
| **Legacy Inter-VLAN** | 1 fysieke routerpoort + 1 fysieke switch-accesspoort per VLAN | Zeer slecht (poorten snel op) | Laag | Verouderd, niet meer gebruikt |
| **Router-on-a-Stick (ROAS)** | 1 trunkkabel naar router met logische subinterfaces (`G0/0.10`, `G0/0.20`) | Redelijk (tot ~20–50 VLAN's) | Beperkt door 1 gedeelde uplink (hairpinning) | Kleine/middelgrote kantoren, labs |
| **Layer 3-switch (SVI's)** | Routing in hardware (ASIC/CEF) via virtuele `interface VlanX` | Uitstekend (honderden VLAN's) | **Wirespeed** (multi-Gbps) | Bedrijfsnetwerken (core/distribution) |

## Korte samenvatting configuratie Layer 3-switch

```cisco change
configure terminal
ip routing
vlan 10
 name PERSONEEL
vlan 20
 name SERVERS
exit
interface Vlan10
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
interface Vlan20
 ip address 192.168.20.1 255.255.255.0
 no shutdown
exit
interface GigabitEthernet1/0/24
 no switchport
 ip address 10.0.0.2 255.255.255.252
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 10.0.0.1
end
```

## Essentiële controlecommando's

```cisco safe
show ip route
show ip interface brief
show interfaces trunk
```

Een SVI blijft `down/down` zolang: (1) het VLAN niet bestaat in `show vlan brief`, (2) de SVI op `shutdown` staat, of (3) er geen enkele actieve access- of trunkpoort in dat VLAN in forwarding-state staat.

---
id: cisco-stp-rstp-concepten-en-verkiezing
title: Spanning Tree Protocol (STP & RSTP): verkiezingsregels, padkosten, staten en timers
category: cisco
subcategory: STP
description: Volledige uitleg van STP (802.1D / PVST+) en RSTP (802.1w / Rapid-PVST+): hoe broadcast storms ontstaan, de 4 stappen van de STP-verkiezing (BID, Root Cost, Sender BID, Port ID), poortrollen, staten en PortFast/BPDU Guard.
kind: concept
platform: Cisco IOS 15.x / Catalyst
difficulty: gemiddeld
tech: [Cisco IOS, STP, RSTP, PVST+, Switching]
tags: [stp, rstp, spanning tree, rapid-pvst, root bridge, bridge id, root port, designated port, alternate port, portfast, bpdu guard, cisco]
wp: [B1-K2-W1, B1-K2-W2]
related: [pt-stp-en-rstp-configuratie, cisco-etherchannel-lacp-pagp-loadbalancing, cisco-switch-beveiliging-l2-aanvallen]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Waarom STP onmisbaar is

Ethernet-frames hebben geen TTL-veld (zoals IP wel heeft). Een fysieke lus tussen switches veroorzaakt binnen milliseconden:
1. **Broadcast storm:** ARP- en broadcastframes blijven eindeloos rondrazen tot 100% CPU/bandbreedte vol zit.
2. **MAC-tabel instabiliteit:** hetzelfde MAC-adres flipt continu tussen twee switchpoorten.
3. **Dubbele unicast-frames** bij eindhosts.

## De 4 stappen van de STP-verkiezing (laagste wint altijd!)

1. **Kies 1 Root Bridge** — de switch met de **laagste Bridge ID (BID)**:
   - `BID = Priority (standaard 32768, veelvoud van 4096) + Extended System ID (VLAN-nummer) + MAC-adres`.
   - Bij gelijke priority wint het **laagste MAC-adres**.
2. **Kies 1 Root Port (RP) op elke niet-Root switch** — het beste pad naar de Root Bridge, beslist in deze exacte volgorde:
   - Laagste totale **Root Path Cost** (10 Mbps = 100, 100 Mbps = 19, 1 Gbps = 4, 10 Gbps = 2).
   - Laagste **Sender BID** van de buur-switch.
   - Laagste **Sender Port ID** (bijv. `Fa0/1` wint van `Fa0/2` als twee kabels naar dezelfde switch gaan).
3. **Kies 1 Designated Port (DP) op elk netwerksegment** — alle poorten op de Root Bridge zijn automatisch DP; op overige segmenten wint de switch met de laagste Root Path Cost (tie-breaker: laagste BID).
4. **Alle overige poorten worden Alternate / Blocked** — deze sturen geen dataverkeer door (wel BPDU's ontvangen).

## Klassiek STP (802.1D) versus RSTP (802.1w / Rapid-PVST+)

| Eigenschap | STP (802.1D / PVST+) | RSTP (802.1w / Rapid-PVST+) |
|---|---|---|
| **Convergentietijd** | 30–50 seconden (20s Max Age + 15s Listening + 15s Learning) | **1–2 seconden** (Proposal/Agreement handshake) |
| **Poortstaten** | Disabled, Blocking, Listening, Learning, Forwarding | **Discarding, Learning, Forwarding** |
| **Backup-rollen** | Non-designated (Blocking) | **Alternate** (backup voor RP) en **Backup** (backup voor DP op gedeeld segment) |
| **Edge-poorten** | PortFast (Cisco-uitbreiding) | Standaard ingebouwd (PortFast) |

```cisco change
configure terminal
spanning-tree mode rapid-pvst
spanning-tree vlan 10,20 root primary
exit
```

---
id: cisco-etherchannel-lacp-pagp-loadbalancing
title: EtherChannel (LACP & PAgP): bundelingsregels, modi, load balancing en diagnose
category: cisco
subcategory: EtherChannel
description: Volledige uitleg van Cisco EtherChannel: voorwaarden voor poortbundeling, PAgP vs. LACP modi-matrix, Layer 2 en Layer 3 Port-channels, load-balancing methoden en show-verificatie.
kind: procedure
platform: Cisco IOS 15.x / Catalyst 2960 / 3560 / 3650
difficulty: gemiddeld
tech: [Cisco IOS, EtherChannel, LACP, PAgP]
tags: [etherchannel, lacp, pagp, port-channel, load-balance, link aggregation, 802.3ad, show etherchannel summary, cisco]
wp: [B1-K2-W1, B1-K2-W2]
related: [pt-etherchannel-lacp-pagp, cisco-stp-rstp-concepten-en-verkiezing, cisco-vlans-8021q-en-dtp-matrix]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Verplichte voorwaarden voor een werkende EtherChannel

Alle fysieke poorten in dezelfde `channel-group` (max. 8 actieve poorten bij LACP/PAgP; LACP ondersteunt 8 extra standby-poorten) moeten identiek zijn op:
- **Snelheid en duplex** (geen mix van 100 Mbps en 1 Gbps).
- **Switchport-modus** (allemaal access of allemaal trunk).
- **VLAN-configuratie** (zelfde access-VLAN, of bij trunk: zelfde Native VLAN én exact dezelfde `allowed vlan`-lijst).
- **Protocol** (nooit LACP en PAgP op dezelfde bundel mengen).

## Load Balancing instellen

Standaard balanceert een switch op bron-MAC (`src-mac`). Als al het verkeer via één router-MAC binnenkomt, gebruikt de switch anders maar één kabel! Kies daarom bij voorkeur `src-dst-ip`:

```cisco change
configure terminal
port-channel load-balance src-dst-ip
exit
```

## Verificatie en foutopsporing

```cisco safe
show etherchannel summary
show etherchannel port-channel
show etherchannel load-balance
show interfaces port-channel 1
```

| Vlag in `show etherchannel summary` | Betekenis |
|---|---|
| `SU` / `RU` | Layer 2 (`S`) of Layer 3 (`R`) en **Up (`U`)** — goed! |
| `SD` / `RD` | Down — controleer kabels, `no shutdown` en protocol-modi |
| `(P)` | Poort actief gebundeld in de Port-channel |
| `(I)` | Stand-alone — misconfiguratie (bijv. verkeerde `allowed vlan` of modus aan de andere kant) |
| `(s)` | Suspended — mismatch gedetecteerd door LACP/PAgP |

---
id: cisco-dhcpv4-dora-server-relay-client
title: DHCPv4 op Cisco IOS: DORA-proces, IOS-server, DHCP Relay en DHCP-client
category: cisco
subcategory: DHCP
description: Complete werking en configuratie van DHCPv4 op Cisco-routers: het 4-stappen DORA-proces, lease-vernieuwing (T1/T2), IOS DHCP-server, ip helper-address (inclusief standaard doorgestuurde UDP-poorten) en router als DHCP-client.
kind: procedure
platform: Cisco IOS 15.x / IOS-XE
difficulty: gemiddeld
tech: [Cisco IOS, DHCPv4, UDP]
tags: [dhcp, dhcpv4, dora, discover, offer, request, ack, ip dhcp pool, ip helper-address, dhcp relay, ip address dhcp, cisco]
wp: [B1-K2-W1, B1-K2-W2]
related: [pt-dhcp-server-en-relay, pt-storing-dhcp-en-apipa, cisco-switch-beveiliging-l2-aanvallen]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Het DORA-proces (UDP poort 67/68)

1. **DHCPDISCOVER (Broadcast):** client (bron `0.0.0.0`, doel `255.255.255.255`, UDP 68 → 67) zoekt een DHCP-server.
2. **DHCPOFFER (Unicast/Broadcast):** server biedt een vrij IP-adres, subnetmasker, gateway, DNS en leasetijd aan.
3. **DHCPREQUEST (Broadcast):** client bevestigt welk aanbod hij kiest (broadcast zodat andere DHCP-servers hun aanbod vrijgeven).
4. **DHCPACK (Unicast/Broadcast):** server legt de lease definitief vast.
- **Lease-vernieuwing:** op **50% (T1)** stuurt de client een unicast `DHCPREQUEST` naar dezelfde server; bij geen antwoord op **87,5% (T2)** een broadcast naar elke beschikbare server.

## Cisco IOS als DHCPv4-server

```cisco change
configure terminal
ip dhcp excluded-address 192.168.10.1 192.168.10.20
ip dhcp pool LAN-10
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 192.168.30.10
 domain-name bedrijf.local
 lease 7
exit
```

## DHCP Relay (`ip helper-address`)

Routers sturen standaard geen broadcasts door. Met `ip helper-address <server-ip>` op de client-gateway zet de router de broadcast om in een **unicast** (met `giaddr` = IP van de ontvangende gateway-interface, zodat de DHCP-server weet uit welke pool hij een adres moet kiezen!).

Standaard stuurt `ip helper-address` **8 UDP-broadcastdiensten** door: TFTP (69), DNS (53), Time (37), NetBIOS Name/Datagram (137/138), BOOTP/DHCP Server & Client (67/68) en TACACS (49).

```cisco change
configure terminal
interface GigabitEthernet0/0/0.10
 ip helper-address 192.168.30.10
exit
```

## Cisco-router als DHCP-client (bijv. ISP-uplink)

```cisco change
configure terminal
interface GigabitEthernet0/0/1
 ip address dhcp
 no shutdown
exit
```

## Verificatie

```cisco safe
show ip dhcp binding
show ip dhcp pool
show ip dhcp server statistics
```

---
id: cisco-switch-beveiliging-l2-aanvallen
title: Switch-beveiliging: Layer 2-aanvallen en mitigatie (Port Security, DHCP Snooping, DAI, BPDU Guard)
category: cisco
subcategory: Layer 2 beveiliging
description: Overzicht van alle Layer 2-netwerkaanvallen (MAC flooding, VLAN hopping, DHCP spoofing, ARP spoofing, STP-manipulatie) en de complete Cisco IOS-mitigatieconfiguratie.
kind: procedure
platform: Cisco IOS 15.x / Catalyst 2960 / 3560 / 3650
difficulty: gemiddeld
tech: [Cisco IOS, Port Security, DHCP Snooping, DAI, BPDU Guard]
tags: [layer 2 security, mac flooding, vlan hopping, dhcp snooping, dai, dynamic arp inspection, port security, bpdu guard, root guard, cisco]
wp: [B1-K2-W1, P2-K2-W1, P2-K2-W2]
related: [pt-port-security-en-l2-beveiliging, cisco-vlans-8021q-en-dtp-matrix, cisco-stp-rstp-concepten-en-verkiezing, cisco-netwerkbeveiliging-basis-hardening]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Overzicht van Layer 2-aanvallen en tegenmaatregelen

| Aanval | Hoe werkt het? | Cisco IOS-mitigatie |
|---|---|---|
| **MAC Address Table Flooding** | Aanvaller vult CAM-tabel met duizenden nep-MAC's → switch gaat zich als hub gedragen (flooding) | **Port Security** (`maximum`, `sticky`, `violation`) |
| **VLAN Hopping (Switch Spoofing / Double Tagging)** | Aanvaller onderhandelt een trunk via DTP of stuurt dubbel getagde frames via Native VLAN | `switchport mode access`, `switchport nonegotiate`, Native VLAN wijzigen + niet op accesspoorten gebruiken |
| **DHCP Starvation & Spoofing** | Aanvaller trekt pool leeg of start malafide DHCP-server (eigen laptop als gateway = MitM) | **DHCP Snooping** (`trust` alleen op uplinks + `limit rate`) |
| **ARP Spoofing / Poisoning** | Aanvaller stuurt valse Gratuitous ARP-replies om verkeer via zijn laptop om te leiden | **DAI (Dynamic ARP Inspection)** gebaseerd op DHCP Snooping binding table |
| **STP Manipulation** | Aanvaller stuurt BPDU's met priority 0 om Root Bridge te worden | **BPDU Guard** op accesspoorten en **Root Guard** op uplinks naar lagere switches |

## Complete Layer 2-beveiligingsconfiguratie

```cisco change
configure terminal
! 1. DHCP Snooping & Dynamic ARP Inspection (DAI)
ip dhcp snooping
ip dhcp snooping vlan 10,20
ip arp inspection vlan 10,20

! 2. Uplink-trunk vertrouwen voor DHCP en ARP
interface GigabitEthernet0/1
 switchport mode trunk
 switchport trunk native vlan 99
 switchport nonegotiate
 ip dhcp snooping trust
 ip arp inspection trust
exit

! 3. Client-accesspoorten maximaal afschermen
interface range FastEthernet0/1 - 20
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security aging time 10
 switchport port-security violation restrict
 ip dhcp snooping limit rate 10
 spanning-tree portfast
 spanning-tree bpduguard enable
exit

! 4. Ongebruikte poorten afsluiten in Parking VLAN
interface range FastEthernet0/21 - 24
 switchport mode access
 switchport access vlan 999
 shutdown
exit
end
copy running-config startup-config
```

## Verificatie

```cisco safe
show port-security
show ip dhcp snooping
show ip arp inspection
```

---
id: cisco-wlan-wlc-capwap-en-beveiliging
title: Draadloze netwerken (WLAN): WLC, CAPWAP, FlexConnect, WPA2/WPA3 en 802.1X
category: cisco
subcategory: Wireless
description: Complete uitleg van enterprise Cisco WLAN-architectuur: Autonomous vs. Lightweight AP's, CAPWAP-tunnels (UDP 5246/5247), FlexConnect, WPA2-PSK/Enterprise en WPA3, WLC-configuratiestappen en WLAN-troubleshooting.
kind: reference
platform: Cisco WLC 2504 / 3504 / Catalyst 9800 / Packet Tracer
difficulty: gemiddeld
tech: [Cisco WLC, CAPWAP, Wi-Fi, WPA2, WPA3, 802.1X, RADIUS]
tags: [wlan, wireless, wlc, capwap, lightweight ap, flexconnect, wpa2, wpa3, 802.1x, radius, ssid, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-wireless-wlc-en-home-router, cisco-vlans-8021q-en-dtp-matrix, cisco-netwerkbeveiliging-concepten-cryptografie]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Autonomous AP versus Controller-based (WLC + Lightweight AP)

- **Autonomous AP:** zelfstandig beheerd per apparaat (geschikt voor 1–3 AP's in kleine kantoren).
- **Lightweight AP (LAP) + Wireless LAN Controller (WLC):** split-MAC architectuur waarbij alle AP's centraal hun configuratie, kanalen, zendvermogen en SSID's krijgen vanaf de WLC via **CAPWAP-tunnels**:
  - **UDP 5246:** CAPWAP Control (altijd versleuteld met DTLS).
  - **UDP 5247:** CAPWAP Data (optioneel versleuteld met DTLS).
- **FlexConnect:** modus voor nevenvestigingen waarbij een LAP lokaal verkeer kan blijven switchen als de WAN-verbinding naar de centrale WLC wegvalt.

## Draadloze beveiligingsstandaarden

| Standaard | Authenticatie | Versleuteling | Gebruik |
|---|---|---|---|
| **WPA2-Personal (PSK)** | Gedeeld wachtwoord (Pre-Shared Key) | AES-CCMP | Thuis, SOHO, gastennetwerk |
| **WPA2-Enterprise** | Individuele gebruiker via **802.1X / EAP + RADIUS** | AES-CCMP | Bedrijfsnetwerken |
| **WPA3-Personal** | **SAE** (Simultaneous Authentication of Equals — voorkomt offline dictionary attacks) | AES-CCMP / GCMP | Moderne veilige standaard |
| **WPA3-Enterprise** | 802.1X / EAP + RADIUS + Protected Management Frames (PMF verplicht) | 192-bit suite optioneel | Hoogbeveiligde omgevingen |

## WLC-configuratiestappen voor een Enterprise SSID

1. **VLAN-interface op de WLC aanmaken** (*Controller > Interfaces > New*): geef naam, VLAN ID, IP/masker, gateway, DHCP-server en koppel aan de juiste fysieke WLC-poort (trunk naar switch).
2. **RADIUS-server toevoegen** (bij WPA2-Enterprise onder *Security > AAA > RADIUS > Authentication*): IP, gedeeld geheim en poort `1812`.
3. **WLAN aanmaken** (*WLANs > Create New*): vul Profile Name en SSID in, koppel de nieuwe VLAN-interface, zet **Status: Enabled**.
4. **Beveiliging instellen** (*Security > Layer 2*): kies `WPA+WPA2` → `WPA2 Policy` → `AES` → `PSK` (of `802.1X` + RADIUS-server selecteren onder *AAA Servers*).
5. **FlexConnect** (indien nodig onder *Advanced*): schakel *FlexConnect Local Switching* in.

---
id: cisco-routing-concepten-cef-ad-lpm
title: Routing-concepten: pakketforwarding, CEF, Longest Prefix Match en Administrative Distance
category: cisco
subcategory: Routing
description: Hoe een Cisco-router beslist waar elk pakket heen gaat: L2-herencapsulatie, CEF (FIB & Adjacency Table), Longest Prefix Match, de volledige Administrative Distance-tabel, metrics en ECMP load balancing.
kind: concept
platform: Cisco IOS 15.x / IOS-XE
difficulty: gemiddeld
tech: [Cisco IOS, Routing, CEF, Administrative Distance]
tags: [routing, cef, fib, adjacency table, longest prefix match, administrative distance, metric, ecmp, load balancing, show ip route, cisco]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-statische-routing-ipv4-ipv6, cisco-troubleshooting-statische-en-default-routes, cisco-single-area-ospfv2-configuratie]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Hoe een router een pakket doorstuurt

1. Router ontvangt het Ethernet-frame, stript de **Layer 2-header** en inspecteert het **doel-IP** (Layer 3).
2. Router verlaagt **TTL** met 1 (bij `0` → droppen + ICMP Time Exceeded).
3. Router zoekt de beste route in de routingtabel via **Longest Prefix Match**.
4. Router bouwt een **nieuwe Layer 2-header** (bron-MAC = eigen uitgaande interface, doel-MAC = next-hop router of eindhost via ARP) en verstuurt het frame. Het bron- en doel-IP veranderen **niet** (tenzij NAT actief is).

## Forwarding-mechanismen: Process, Fast en CEF

- **Process Switching (traagst):** CPU kijkt voor elk pakket opnieuw in de routingtabel.
- **Fast Switching:** eerste pakket via CPU, daarna in fast-switching cache.
- **CEF (Cisco Express Forwarding — standaard en snelst):** bouwt vooraf twee hardware/geheugentabellen:
  - **FIB (Forwarding Information Base):** geoptimaliseerde kopie van de routingtabel (`show ip cef`).
  - **Adjacency Table:** vooraf klaargezette Layer 2-headers/MAC-adressen (`show adjacency`).

## Longest Prefix Match (LPM)

Als een doel-IP (bijv. `172.16.0.10`) met meerdere routes matcht, wint **altijd de meest specifieke route** (langste prefixlengte), **ongeacht Administrative Distance of metric**!
- `172.16.0.0/16` (16 bits match)
- `172.16.0.0/24` (24 bits match)
- **`172.16.0.0/26`** (26 bits match → **WINT!**)

## Administrative Distance (AD) — betrouwbaarheid van routebronnen

Alleen wanneer twee verschillende routingbronnen **exact dezelfde prefix en prefixlengte** aanbieden, wint de bron met de **laagste AD**:

| Routebron | Standaard AD | Code in `show ip route` |
|---|---|---|
| Connected | `0` | `C` / `L` |
| Static | `1` | `S` |
| eBGP | `20` | `B` |
| Internal EIGRP | `90` | `D` |
| OSPF | `110` | `O` |
| IS-IS | `115` | `i` |
| RIP | `120` | `R` |
| External EIGRP | `170` | `D EX` |
| iBGP | `200` | `B` |

Binnen **hetzelfde** routingprotocol beslist de **metric** (bijv. OSPF Cost of EIGRP composite metric). Zijn de metrics voor twee paden exact gelijk, dan gebruikt de router **ECMP (Equal-Cost Multi-Path)** load balancing over beide paden (standaard tot 4 paden).

---
id: cisco-statische-routing-ipv4-ipv6
title: Statische routing voor IPv4 en IPv6: standaard, default, summary, host en floating static
category: cisco
subcategory: Routing
description: Complete configuratiegids voor alle typen statische IPv4- en IPv6-routes op Cisco IOS: next-hop vs. exit-interface vs. fully specified, default routes, floating static backup, host routes en route summarization.
kind: procedure
platform: Cisco IOS 15.x / IOS-XE
difficulty: gemiddeld
tech: [Cisco IOS, Static Routing, IPv4, IPv6]
tags: [static route, ip route, ipv6 route, default route, floating static, summary route, host route, fully specified, cisco]
wp: [B1-K2-W1]
related: [cisco-routing-concepten-cef-ad-lpm, cisco-troubleshooting-statische-en-default-routes, pt-statische-en-default-routing]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Alle typen statische routes in IPv4 en IPv6

```cisco change
configure terminal
! 1. Standaard statische route (next-hop IP)
ip route 192.168.20.0 255.255.255.0 10.0.12.2
ipv6 route 2001:db8:acad:20::/64 2001:db8:acad:12::2

! 2. Fully specified route (verplicht bij IPv6 Link-Local next-hop!)
ip route 192.168.20.0 255.255.255.0 GigabitEthernet0/0/1 10.0.12.2
ipv6 route 2001:db8:acad:20::/64 GigabitEthernet0/0/1 fe80::2

! 3. Default route (Gateway of Last Resort)
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ipv6 route ::/0 2001:db8:feed::1

! 4. Floating static backup-route (AD = 5 > standaard AD 1)
ip route 0.0.0.0 0.0.0.0 198.51.100.1 5
ipv6 route ::/0 2001:db8:cafe::1 5

! 5. Host route (één specifiek eindpunt: /32 of /128)
ip route 192.168.30.10 255.255.255.255 10.0.12.2
ipv6 route 2001:db8:acad:30::10/128 2001:db8:acad:12::2
exit
```

## Route Summarization (meerdere subnetten samenvoegen)

Samenvatten verkleint de routingtabel. Voorbeeld: `172.20.0.0/24`, `172.20.1.0/24`, `172.20.2.0/24` en `172.20.3.0/24` delen de eerste **22 bits** (`000000` in het 3e octet):
- Samengevatte route: `ip route 172.20.0.0 255.255.252.0 10.0.12.2` (1 regel in plaats van 4!).

## Verificatie

```cisco safe
show ip route static
show ipv6 route static
show running-config | include ip route
```

---
id: cisco-troubleshooting-statische-en-default-routes
title: Troubleshooting van statische en default routes op Cisco-routers
category: cisco
subcategory: Troubleshooting
description: Systematisch fouten in statische en default routes opsporen en oplossen: verkeerde next-hop, ontbrekende return-routes, routing loops, foutieve AD bij floating static en diagnose met traceroute en CDP.
kind: troubleshooting
platform: Cisco IOS 15.x / IOS-XE
difficulty: gemiddeld
tech: [Cisco IOS, Static Routing, Troubleshooting, CDP]
tags: [troubleshooting, static route, default route, routing loop, return route, next-hop, cdp, traceroute, show ip route, cisco]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-statische-routing-ipv4-ipv6, cisco-routing-concepten-cef-ad-lpm, cisco-netwerk-troubleshooting-methoden]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## De 5 meest voorkomende fouten bij statische routing

| Fout | Symptoom | Diagnose | Oplossing |
|---|---|---|---|
| **1. Ontbrekende return-route** | Ping geeft 4× timeout; pakket komt wél aan bij doel, maar antwoord valt weg | `show ip route` op de **doelrouter** | Voeg op de retourrouter een `ip route` toe terug naar het bronnetwerk |
| **2. Verkeerd next-hop IP** | Route staat wel in `running-config`, maar ontbreekt in `show ip route` (of verkeerde hop in `traceroute`) | `show cdp neighbors detail` + `show ip interface brief` | Verwijder oude route met `no ip route ...` en voer juiste next-hop in |
| **3. Routing loop tussen twee default routes** | `traceroute` pingpongt eindeloos tussen `R1` en `R2` tot TTL = 0 | `show ip route` op beide routers | Laat twee routers nooit blindelings elkaars default route naar elkaar laten wijzen |
| **4. Uitgaande interface is `down`** | Statische route verdwijnt automatisch uit `show ip route` | `show ip interface brief` | Herstel fysieke link / `no shutdown` |
| **5. Verkeerde AD op floating static** | Backup-route overschrijft de primaire route (of springt niet in boven OSPF AD 110) | `show ip route` (kijk naar `[AD/metric]`) | Kies AD hoger dan de primaire bron (bijv. `5` boven static `1`, of `115` boven OSPF `110`) |

## Snelle diagnose-workflow

```cisco safe
ping 192.168.20.10 source 192.168.10.1
traceroute 192.168.20.10
show ip route
show ip interface brief
show cdp neighbors detail
```

Met `show cdp neighbors detail` zie je direct het echte IP-adres en de poortnaam van elke aangrenzende Cisco-router — ideaal om typefouten in next-hop adressen meteen te ontmaskeren!
