---
id: cisco-basis-routerconfiguratie-dualstack
title: Cisco-router basisconfiguratie (IPv4, IPv6, Loopback en Default Gateway)
category: cisco
subcategory: Basis
description: Volledige initiële configuratie van een Cisco IOS-router: basisinstellingen, dual-stack interfaces voor IPv4 en IPv6, loopback-interfaces, het default gateway-concept op hosts en switches en verificatiecommando's.
kind: procedure
platform: Cisco IOS 15.x / IOS-XE
difficulty: beginner
tech: [Cisco IOS, Routing, IPv4, IPv6]
tags: [cisco, router, basisconfiguratie, dual-stack, interface, default gateway, show ip interface brief, show ip route, loopback]
wp: [B1-K2-W1]
related: [cisco-ipv4-adressering-subnetting-vlsm, cisco-ipv6-adressering-slaac-subnetting, pt-basisconfiguratie-router-en-switch, cisco-basis-switch-en-interface-diagnose]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Introduction to Networks | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Een Cisco-router verbindt verschillende netwerken (Layer 3). Standaard zijn alle routerinterfaces uitgeschakeld (`administratively down`). In dit artikel richt je een router volledig vanaf nul in voor zowel IPv4 als IPv6, inclusief beveiliging, documentatie en verificatie.

## Stap 1: Initiële basisconfiguratie

Stel altijd naam, wachtwoorden, banner en console-instellingen in voordat je interfaces opent:

```cisco change
enable
configure terminal
hostname R1
no ip domain-lookup
enable secret ClassSecret2026!
service password-encryption

banner motd #
WAARSCHUWING: Alleen geautoriseerde toegang op R1.
#

line console 0
 password CiscoCon2026!
 login
 logging synchronous
 exec-timeout 10 0
exit

line vty 0 4
 password CiscoVty2026!
 login
 transport input ssh
exit
```

## Stap 2: Routerinterfaces configureren (Dual-Stack IPv4 + IPv6)

Elke fysieke routerinterface moet in een **eigen, niet-overlappend subnet** zitten en expliciet geactiveerd worden met `no shutdown`:

```cisco change
configure terminal
ipv6 unicast-routing

interface GigabitEthernet0/0/0
 description LAN-Afdeling-A-192.168.10.0/24
 ip address 192.168.10.1 255.255.255.0
 ipv6 address 2001:db8:acad:10::1/64
 ipv6 address fe80::1 link-local
 no shutdown
exit

interface GigabitEthernet0/0/1
 description WAN-Uplink-R2
 ip address 10.0.12.1 255.255.255.252
 ipv6 address 2001:db8:acad:12::1/64
 ipv6 address fe80::1 link-local
 no shutdown
exit

interface Loopback0
 description Router-Beheer-Loopback
 ip address 1.1.1.1 255.255.255.255
exit
end
copy running-config startup-config
```

> [!INFO] Een **Loopback-interface** is een virtuele software-interface die altijd `up/up` blijft zolang de router aanstaat. Deze is ideaal om routing en bereikbaarheid te testen zonder een fysieke PC aan te sluiten.

## Stap 3: Het Default Gateway-concept

- **Op een eindhost (PC/Server):** het IP-adres van de **lokale routerinterface** in hetzelfde subnet (bijv. `192.168.10.1`). Zonder default gateway kan een host alleen apparaten binnen zijn eigen LAN bereiken.
- **Op een Layer 2-switch:** de switch heeft geen gateway nodig voor gewoon switchverkeer tussen PC's, maar **wél** (`ip default-gateway 192.168.10.1`) zodat een beheerder vanaf een *ander* netwerk via SSH op de SVI van de switch kan inloggen.

## Stap 4: Verificatiecommando's

| Commando | Wat controleer je? |
|---|---|
| `show ip interface brief` | Snel overzicht van alle IPv4-adressen + Status (`up`) en Protocol (`up`) |
| `show ipv6 interface brief` | Overzicht van alle IPv6 GUA- en Link-Local-adressen + status |
| `show ip route` | Direct verbonden netwerken (`C`) en lokale interface-IP's (`L` met `/32`) |
| `show interfaces GigabitEthernet0/0/0` | Snelheid, duplex, MAC-adres, MTU en fouttellers |
| `show ip interface GigabitEthernet0/0/0` | Laag 3-instellingen, ACL's en broadcast-adres |

```cisco safe
show ip interface brief
show ipv6 interface brief
show ip route
```

## Veelgemaakte fouten

- `no shutdown` vergeten → interface blijft `administratively down / down`.
- Twee interfaces in hetzelfde subnet configureren → IOS weigert met `% 192.168.10.0 overlaps with GigabitEthernet0/0/0`.
- `copy running-config startup-config` vergeten → na een herstart is de router weer leeg.

---
id: cisco-ipv4-adressering-subnetting-vlsm
title: IPv4-adressering, subnetting en VLSM stap voor stap
category: cisco
subcategory: Basis
description: Volledige handleiding voor IPv4-adressering in Cisco-netwerken: binair omrekenen, netwerk- en hostdeel, AND-ing, privé vs. publiek (RFC 1918), speciale bereiken, en stap-voor-stap subnetting en VLSM met snelle rekentabellen.
kind: reference
platform: Cisco IOS / Algemeen netwerken
difficulty: beginner
tech: [IPv4, Subnetting, VLSM, Cisco IOS]
tags: [ipv4, subnetting, vlsm, cidr, subnetmasker, rfc 1918, binair, and-ing, broadcast, netwerkadres, cisco]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-basis-routerconfiguratie-dualstack, cisco-ipv6-adressering-slaac-subnetting, cisco-icmp-ndp-ping-traceroute, cisco-statische-routing-ipv4-ipv6]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Introduction to Networks | https://www.netacad.com/ | official | 2026-12-08
---

## Opbouw van een IPv4-adres

Een IPv4-adres is **32 bits** lang, opgedeeld in 4 octetten van 8 bits (0–255). Het **subnetmasker** (of de CIDR-prefixlengte zoals `/24`) bepaalt waar het **netwerkdeel** (alle `1`-bits) eindigt en het **hostdeel** (alle `0`-bits) begint.

### Binaire bitwaarden (één octet)

| Bitpositie | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
|---|---|---|---|---|---|---|---|---|
| Macht van 2 | `2^7` | `2^6` | `2^5` | `2^4` | `2^3` | `2^2` | `2^1` | `2^0` |

Voorbeeld: `192` = `128 + 64` = `11000000`.

### Logische AND-ing

Een host bepaalt het **netwerkadres** door een bitgewijze **AND** uit te voeren tussen het IP-adres en het subnetmasker (`1 AND 1 = 1`, alle andere combinaties = `0`).

## Privé, publiek en speciale IPv4-bereiken

| Type | Bereik | Doel |
|---|---|---|
| **RFC 1918 Privé (Klasse A)** | `10.0.0.0/8` (`10.0.0.0 – 10.255.255.255`) | Grote interne netwerken |
| **RFC 1918 Privé (Klasse B)** | `172.16.0.0/12` (`172.16.0.0 – 172.31.255.255`) | Middelgrote interne netwerken |
| **RFC 1918 Privé (Klasse C)** | `192.168.0.0/16` (`192.168.0.0 – 192.168.255.255`) | Kleine/thuisnetwerken |
| **Loopback** | `127.0.0.0/8` (meestal `127.0.0.1`) | Eigen TCP/IP-stack testen |
| **Link-Local / APIPA** | `169.254.0.0/16` | Noodadres als DHCP faalt |
| **Documentatie (RFC 5737)** | `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` | Labs en handleidingen |
| **Multicast** | `224.0.0.0/4` (`224.0.0.0 – 239.255.255.255`) | OSPF (`224.0.0.5/6`), HSRP, streaming |

## De snelle Subnetting-rekentabel (`/24` t/m `/30`)

Het **magische getal (block size)** = `256 - laatste niet-nul octet van het subnetmasker`. Aantal bruikbare hosts = `2^h - 2` (min 1 netwerkadres en 1 broadcastadres).

| CIDR | Subnetmasker | Block size | Totaal IP's | Bruikbare hosts |
|---|---|---|---|---|
| `/24` | `255.255.255.0` | `256` | 256 | 254 |
| `/25` | `255.255.255.128` | `128` | 128 | 126 |
| `/26` | `255.255.255.192` | `64` | 64 | 62 |
| `/27` | `255.255.255.224` | `32` | 32 | 30 |
| `/28` | `255.255.255.240` | `16` | 16 | 14 |
| `/29` | `255.255.255.248` | `8` | 8 | 6 |
| `/30` | `255.255.255.252` | `4` | 4 | 2 (WAN point-to-point!) |

## VLSM (Variable Length Subnet Masking) stap voor stap

**Gouden regel van VLSM:** begin altijd met het **grootste** subnet en werk naar het kleinste toe! Zo voorkom je overlap.

**Casus:** Verdeel `192.168.10.0/24` over:
- Afdeling A: **100 hosts** → kies `/25` (126 hosts, block 128) → `192.168.10.0/25` (hosts `.1 – .126`, broadcast `.127`)
- Afdeling B: **50 hosts** → kies `/26` (62 hosts, block 64) → `192.168.10.128/26` (hosts `.129 – .190`, broadcast `.191`)
- Afdeling C: **20 hosts** → kies `/27` (30 hosts, block 32) → `192.168.10.192/27` (hosts `.193 – .222`, broadcast `.223`)
- WAN-link R1–R2: **2 hosts** → kies `/30` (2 hosts, block 4) → `192.168.10.224/30` (hosts `.225 – .226`, broadcast `.227`)

Resterend vrij voor toekomstige groei: `192.168.10.228 – 192.168.10.255`.

---
id: cisco-ipv6-adressering-slaac-subnetting
title: IPv6-adressering, verkorten, SLAAC, DHCPv6 en subnetting
category: cisco
subcategory: IPv6
description: Volledige uitleg van IPv6 voor Cisco-netwerken: 128-bits notatie, verkortingsregels, GUA, Link-Local, ULA, Multicast, SLAAC vs. DHCPv6 (A/O/M-vlaggen), EUI-64 en IPv6-subnetting op nibbles.
kind: reference
platform: Cisco IOS / Algemeen netwerken
difficulty: beginner
tech: [IPv6, SLAAC, DHCPv6, Cisco IOS]
tags: [ipv6, verkorten, gua, link-local, fe80, ula, multicast, slaac, dhcpv6, eui-64, subnetting, cisco]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-ipv4-adressering-subnetting-vlsm, cisco-icmp-ndp-ping-traceroute, pt-ipv6-adressering-slaac-en-routing]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Introduction to Networks | https://www.netacad.com/ | official | 2026-12-08
---

## Opbouw en verkortingsregels

Een IPv6-adres is **128 bits** lang, geschreven als **8 hextetten** van 4 hexadecimale tekens (16 bits per hextet), gescheiden door dubbele punten (`:`).

### De twee verkortingsregels
1. **Voorloopnullen weglaten** binnen elk hextet: `0db8` → `db8`, `0000` → `0`. (Nooit nullen aan het einde weglaten: `0100` wordt `100`, niet `1`!)
2. **Dubbele dubbele punt (`::`)** vervangt **één** aaneengesloten reeks hextetten van alleen nullen (kies de langste reeks; bij gelijke lengte de meest linkse). Mag **maximaal één keer** per adres voorkomen!

Voorbeeld:
- Volledig: `2001:0db8:0000:0000:0000:0000:0000:0001`
- Verkort: `2001:db8::1`

## IPv6-adrestypen

IPv6 kent **geen broadcast** meer — alleen **Unicast**, **Multicast** en **Anycast**.

| Type | Prefix | Bereik & functie |
|---|---|---|
| **GUA (Global Unicast)** | `2000::/3` (`2xxx` of `3xxx`) | Publiek routeerbaar op internet (48-bit Global Routing Prefix + 16-bit Subnet ID + 64-bit Interface ID) |
| **LLA (Link-Local)** | `fe80::/10` | **Verplicht** op elke IPv6-interface; niet routeerbaar buiten het eigen linksegment. Gebruikt als default gateway en voor routing-next-hops! |
| **ULA (Unique Local)** | `fc00::/7` (`fd00::/8`) | Privé-adressen voor intern gebruik (vergelijkbaar met RFC 1918) |
| **Loopback** | `::1/128` | Eigen stack testen |
| **Unspecified** | `::/128` | Gebruikt als bronadres tijdens DAD (Duplicate Address Detection) |
| **All-Nodes Multicast** | `ff02::1` | Alle IPv6-apparaten op de link |
| **All-Routers Multicast** | `ff02::2` | Alle IPv6-routers op de link (doel van Router Solicitation) |
| **Solicited-Node Multicast** | `ff02::1:ffxx:xxxx` | Vervangt ARP-broadcast; laatste 24 bits van het unicast-adres |

## Dynamische GUA-toewijzing (RA-vlaggen)

Een router stuurt **Router Advertisements (RA)** met drie vlaggen (`A`, `O`, `M`):

| Methode | A-vlag | O-vlag | M-vlag | Werking |
|---|---|---|---|---|
| **SLAAC (alleen)** | `1` | `0` | `0` | Host maakt eigen IPv6-adres uit RA-prefix + Interface ID (random of EUI-64); geen DNS |
| **SLAAC + Stateless DHCPv6** | `1` | `1` | `0` | Host maakt IPv6 via SLAAC, maar haalt DNS/domeinnaam op bij DHCPv6-server |
| **Stateful DHCPv6** | `0` | `0` | `1` | Host krijgt zowel IPv6-adres als DNS van DHCPv6-server (gateway blijft de LLA uit de RA) |

## IPv6-subnetting (op de 16-bit Subnet ID)

Van de ISP krijg je meestal een `/48`-prefix, bijvoorbeeld `2001:db8:acad::/48`. Het 4e hextet (16 bits) is jouw **Subnet ID**, goed voor **65.536 `/64`-subnetten**:
- Subnet 1 (VLAN 10): `2001:db8:acad:0010::/64` (`2001:db8:acad:10::/64`)
- Subnet 2 (VLAN 20): `2001:db8:acad:0020::/64` (`2001:db8:acad:20::/64`)
- Subnet 3 (WAN): `2001:db8:acad:0012::/64`

## Configuratie op Cisco IOS

```cisco change
configure terminal
ipv6 unicast-routing
interface GigabitEthernet0/0/0
 ipv6 address 2001:db8:acad:10::1/64
 ipv6 address fe80::1 link-local
 no shutdown
exit
```

---
id: cisco-icmp-ndp-ping-traceroute
title: ICMPv4, ICMPv6 Neighbor Discovery (NDP), Ping en Traceroute
category: cisco
subcategory: Concepten
description: Diepgaande uitleg van ICMPv4 en ICMPv6: fout- en controleberichten, ICMPv6 Neighbor Discovery (RS, RA, NS, NA, DAD), de werking van ping, extended ping en traceroute (TTL).
kind: concept
platform: Cisco IOS / Windows / Linux
difficulty: beginner
tech: [ICMP, ICMPv6, NDP, Ping, Traceroute]
tags: [icmp, icmpv6, neighbor discovery, ndp, rs, ra, ns, na, dad, ping, traceroute, ttl, cisco]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-ipv4-adressering-subnetting-vlsm, cisco-ipv6-adressering-slaac-subnetting, pt-storing-geen-ping-en-arp, cisco-netwerk-troubleshooting-methoden]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Introduction to Networks | https://www.netacad.com/ | official | 2026-12-08
---

## Doel van ICMP

**ICMP (Internet Control Message Protocol)** levert feedback over problemen bij het bezorgen van IP-pakketten en biedt essentiële testtools (`ping` en `traceroute`).

## Belangrijkste ICMPv4- en ICMPv6-berichten

| Bericht | Betekenis |
|---|---|
| **Echo Request / Echo Reply** | Gebruikt door `ping` om bereikbaarheid en round-trip time (RTT) te testen |
| **Destination Unreachable** | Router kan pakket niet bezorgen. IPv4-codes: `0` Net unreachable, `1` Host unreachable, `2` Protocol unreachable, `3` Port unreachable |
| **Time Exceeded** | De **TTL** (IPv4) of **Hop Limit** (IPv6) heeft `0` bereikt → router dropt het pakket en meldt dit terug (basis van `traceroute`!) |

## ICMPv6 Neighbor Discovery Protocol (NDP)

In IPv6 vervangt ICMPv6 NDP het oude ARP én regelt het SLAAC met **vier berichtsoorten**:

1. **Router Solicitation (RS)** — Host → `ff02::2` (All-Routers): *"Is er een IPv6-router op deze link?"*
2. **Router Advertisement (RA)** — Router → `ff02::1` (All-Nodes, elke 200 sec of op RS): geeft prefix, prefixlengte, gateway (LLA) en A/O/M-vlaggen door.
3. **Neighbor Solicitation (NS)** — Host → Solicited-Node Multicast:
   - **Adresresolutie (zoals ARP):** *"Wie heeft IPv6 `2001:db8:acad:10::5`, wat is jouw MAC-adres?"*
   - **DAD (Duplicate Address Detection):** controleert of het eigen nieuwe IPv6-adres nog niet in gebruik is (bronadres `::`).
4. **Neighbor Advertisement (NA)** — Antwoord op NS met het eigen MAC-adres.

Controleer de IPv6-buurtentabel op Cisco IOS:

```cisco safe
show ipv6 neighbors
```

## Hoe `traceroute` / `tracert` werkt

1. De bron stuurt een eerste probe met **`TTL = 1`**.
2. Router 1 verlaagt TTL naar `0`, dropt het pakket en stuurt **ICMP Time Exceeded** terug → bron kent nu Hop 1 en RTT.
3. De bron stuurt de volgende probe met **`TTL = 2`** → Hop 2 antwoordt, enzovoort tot het einddoel bereikt is.
- Windows `tracert` gebruikt **ICMP Echo Requests**; Cisco IOS en Linux `traceroute` gebruiken standaard **UDP-poorten > 33434** (einddoel antwoordt met ICMP Port Unreachable).

## Extended Ping op Cisco IOS

Om vanaf een specifieke bron-interface (bijv. LAN-gateway i.p.v. WAN-interface) te pingen — onmisbaar bij NAT- en ACL-tests:

```cisco safe
ping 198.51.100.10 source GigabitEthernet0/0/0 repeat 5
```

---
id: cisco-netwerkbeveiliging-basis-hardening
title: Netwerkbeveiliging basis en Cisco IOS apparaat-hardening
category: cisco
subcategory: Beveiliging
description: Basisprincipes van netwerkbeveiliging (CIA-triad, aanvalstypen, defense-in-depth, AAA) en een volledige Cisco IOS hardening-checklist met brute-force bescherming, SSHv2 en uitschakelen van onnodige diensten.
kind: procedure
platform: Cisco IOS 15.x / IOS-XE
difficulty: beginner
tech: [Cisco IOS, Network Security, Hardening, SSH]
tags: [security, hardening, cia, dos, ddos, mitm, login block-for, ssh, backup, defense in depth, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-basis-routerconfiguratie-dualstack, pt-ssh-en-beheertoegang, cisco-switch-beveiliging-l2-aanvallen, cisco-netwerkbeveiliging-concepten-cryptografie]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Introduction to Networks | https://www.netacad.com/ | official | 2026-12-08
---

## Dreigingen en aanvalscategorieën

Netwerkbeveiliging beschermt de **CIA-triad**: **Confidentiality** (vertrouwelijkheid), **Integrity** (integriteit) en **Availability** (beschikbaarheid).

| Aanvalstype | Voorbeelden | Doel van de aanvaller |
|---|---|---|
| **Reconnaissance** | Ping sweeps, poortscans (Nmap), DNS/WHOIS-queries | Netwerk en open poorten in kaart brengen |
| **Access attacks** | Wachtwoord raden/brute-force, trust exploitation, Man-in-the-Middle (MitM) | Ongeautoriseerde toegang of data afluisteren |
| **DoS / DDoS** | SYN flood, UDP flood, botnet-aanval | Diensten onbereikbaar maken voor legitieme gebruikers |
| **Social Engineering** | Phishing, pretexting, tailgating | Mensen misleiden om gegevens of toegang te geven |

## Defense-in-Depth (gelaagde beveiliging)

Vertrouw nooit op één maatregel. Combineer:
1. Fysieke beveiliging (afgesloten serverkast).
2. Perimeter-beveiliging (Firewall, IPS/IDS, VPN).
3. Netwerksegmentatie (VLAN's, ACL's, DMZ).
4. Authenticatie & autorisatie (**AAA**: Authentication, Authorization, Accounting via RADIUS/TACACS+).
5. **Device Hardening** op elke router en switch.

## Volledige Cisco IOS Hardening-checklist

```cisco change
configure terminal
! 1. Sterke wachtwoorden afdwingen en versleutelen
security passwords min-length 10
enable algorithm-type scrypt secret StrongEnable2026!
service password-encryption

! 2. Brute-force bescherming: blokkeer login 120s na 3 fouten binnen 60s
login block-for 120 attempts 3 within 60
login delay 2
login on-failure log
login on-success log

! 3. Alleen SSHv2 op VTY-lijnen, Telnet uit
ip domain-name bedrijf.local
username netadmin privilege 15 algorithm-type scrypt secret StrongAdmin2026!
crypto key generate rsa general-keys modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3

line vty 0 4
 login local
 transport input ssh
 exec-timeout 5 0
exit

! 4. Onnodige diensten uitschakelen
no ip http server
no ip http secure-server
no cdp run
no ip domain-lookup

! 5. Ongebruikte interfaces uitzetten
interface GigabitEthernet0/0/2
 shutdown
exit
end
copy running-config startup-config
```

*(Op oudere IOS/Packet Tracer-images gebruik je `secret` in plaats van `algorithm-type scrypt secret`.)*

## Backups maken (TFTP / USB / tekstbestand)

Maak altijd een backup vóór grote wijzigingen:

```cisco safe
show running-config
copy running-config tftp:
```
