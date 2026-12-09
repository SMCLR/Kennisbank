---
id: ipv4-header-velden-uitgelegd
title: De IPv4-header veld voor veld uitgelegd
category: netwerken
subcategory: IP en ICMP
description: Beschrijft elk veld van de IPv4-header, zoals TTL, Protocol, DSCP, de fragmentatievelden en de checksum, en wat je eraan hebt bij het lezen van een packet capture.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, IPv4, TCP/IP, Wireshark]
tags: [ipv4-header, ttl, protocolveld, dscp, ecn, dont-fragment, identification, checksum, packet-capture]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 791 | https://datatracker.ietf.org/doc/html/rfc791 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een IPv4-pakket in Wireshark kunnen lezen en begrijpen welke velden iets zeggen over routering, fragmentatie en prioriteit.

## De velden

| Veld | Grootte | Betekenis |
| --- | --- | --- |
| Version | 4 bits | Altijd 4 bij IPv4 |
| IHL | 4 bits | Lengte van de header in blokken van 4 bytes (minimaal 5 = 20 bytes) |
| DSCP / ECN | 8 bits | Prioriteit voor QoS (DSCP) en congestiemelding (ECN) |
| Total Length | 16 bits | Lengte van header plus data, maximaal 65.535 bytes |
| Identification | 16 bits | Nummer om fragmenten van hetzelfde pakket te herkennen |
| Flags | 3 bits | Onder andere DF (Don't Fragment) en MF (More Fragments) |
| Fragment Offset | 13 bits | Positie van een fragment in het oorspronkelijke pakket |
| TTL | 8 bits | Wordt per router met 1 verlaagd; bij 0 wordt het pakket weggegooid |
| Protocol | 8 bits | Inhoud: 1 = ICMP, 6 = TCP, 17 = UDP, 50 = ESP |
| Header Checksum | 16 bits | Controle op fouten in de header; elke router berekent hem opnieuw |
| Bron- en doeladres | 2 × 32 bits | Het IP-adres van afzender en ontvanger |
| Options | variabel | Zelden gebruikt |

## Wat je eraan hebt

- **TTL:** een begin-TTL van 64 (Linux) of 128 (Windows) minus het aantal hops verraadt vaak het besturingssysteem en de afstand.
- **DF-bit:** staat aan bij Path MTU Discovery. Een pakket met DF dat te groot is, levert een ICMP-melding "Fragmentation needed" op.
- **DSCP:** laat zien of spraakverkeer de juiste markering heeft (bijvoorbeeld EF = 46).

## Controle achteraf

- Open een capture in Wireshark, klap bij een pakket *Internet Protocol Version 4* uit en zoek elk veld uit de tabel op.
---
id: ipv6-header-extension-headers
title: De IPv6-header en extension headers: wat er anders is dan bij IPv4
category: netwerken
subcategory: IPv6
description: Legt de vaste IPv6-header van 40 bytes uit, het Next Header-veld, de belangrijkste extension headers en waarom routers bij IPv6 niet meer fragmenteren.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, IPv6, TCP/IP]
tags: [ipv6-header, next-header, hop-limit, flow-label, extension-header, fragment-header, traffic-class, ipv6, packet-capture]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 8200 | https://datatracker.ietf.org/doc/html/rfc8200 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe een IPv6-pakket is opgebouwd en welke verschillen met IPv4 gevolgen hebben voor firewalls en troubleshooting.

## De vaste header (40 bytes)

| Veld | Betekenis |
| --- | --- |
| Version | Altijd 6 |
| Traffic Class | Prioriteit (DSCP en ECN), vergelijkbaar met IPv4 |
| Flow Label | Markering voor pakketten van dezelfde stroom |
| Payload Length | Lengte van alles na de vaste header |
| Next Header | Wat er volgt: een extension header of het protocol (6 = TCP, 17 = UDP, 58 = ICMPv6) |
| Hop Limit | Zelfde functie als TTL bij IPv4 |
| Bron- en doeladres | 2 × 128 bits |

## Verschillen met IPv4

- **Geen header-checksum:** de controle zit al in laag 2 en laag 4, dus routers hoeven minder te rekenen.
- **Geen fragmentatie door routers:** alleen de afzender mag fragmenteren. Een router stuurt bij een te groot pakket een ICMPv6 *Packet Too Big*. Wie ICMPv6 blokkeert, breekt dus IPv6.
- **Vaste lengte:** extra opties zitten in aparte extension headers.

## Extension headers

Via Next Header vormen ze een keten:

- Hop-by-Hop Options (door elke router gelezen)
- Routing
- Fragment
- Destination Options
- Authentication Header (AH) en ESP (IPsec)

Veel firewalls en providers laten pakketten met ongebruikelijke extension headers vallen. Dat kan verklaren waarom bepaald IPv6-verkeer onderweg verdwijnt.

## Controle achteraf

- Bekijk een IPv6-pakket in Wireshark en volg het veld Next Header tot aan TCP of UDP.
---
id: subnetten-uit-het-hoofd-magic-number
title: Snel subnetten uit het hoofd met de blokgrootte-methode (magic number)
category: netwerken
subcategory: Adressering
description: Een snelle rekenmethode om bij een IPv4-adres en prefix het netwerkadres, het broadcastadres en de bruikbare hosts te vinden zonder binair te rekenen, met uitgewerkte voorbeelden.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, IPv4, Subnetting]
tags: [subnetting, magic-number, blokgrootte, netwerkadres, broadcastadres, prefix, subnetmasker, uit-het-hoofd, cidr]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: IETF RFC 4632 | https://datatracker.ietf.org/doc/html/rfc4632 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een storing of bij het inrichten van een netwerk snel bepalen in welk subnet een adres valt.

## De methode

1. Zoek het **interessante octet**: het octet waar het masker geen 255 en geen 0 is.
2. Bereken de **blokgrootte**: 256 min de waarde van het masker in dat octet.
3. Tel in stappen van de blokgrootte vanaf 0. Het netwerkadres is de laatste stap die niet groter is dan het adres.
4. Broadcast = volgende stap min 1. Hosts zitten daartussen.

## Maskerwaarden om te onthouden

| Prefix in het octet | /25 | /26 | /27 | /28 | /29 | /30 |
| --- | --- | --- | --- | --- | --- | --- |
| Maskerwaarde | 128 | 192 | 224 | 240 | 248 | 252 |
| Blokgrootte | 128 | 64 | 32 | 16 | 8 | 4 |

## Voorbeeld 1: 192.168.10.77/26

- Masker 255.255.255.192, blokgrootte 256 − 192 = 64.
- Stappen: 0, 64, 128, 192. Het adres 77 ligt tussen 64 en 128.
- Netwerk **192.168.10.64**, broadcast **192.168.10.127**, hosts .65 tot en met .126 (62 hosts).

## Voorbeeld 2: 172.16.45.10/20

- /20 betekent: masker 255.255.240.0. Het interessante octet is het derde, blokgrootte 256 − 240 = 16.
- Stappen in het derde octet: 0, 16, 32, 48. 45 ligt tussen 32 en 48.
- Netwerk **172.16.32.0**, broadcast **172.16.47.255**, hosts 172.16.32.1 tot en met 172.16.47.254.

## Controle achteraf

- Controleer je antwoord met een rekentool of met `ipcalc 172.16.45.10/20` op Linux.
---
id: ipv4-31-32-prefix-point-to-point-hostroute
title: /31- en /32-prefixen: point-to-point-verbindingen en hostroutes
category: netwerken
subcategory: Adressering
description: Legt uit waarom een /31 op een point-to-point-link twee bruikbare adressen geeft, waarvoor een /32 dient (loopbacks, hostroutes, firewallobjecten) en welke apparaten dat ondersteunen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, IPv4, Routing]
tags: [slash-31, slash-32, point-to-point, rfc3021, hostroute, loopback, adresbesparing, routerlink, ipv4]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC 3021 | https://datatracker.ietf.org/doc/html/rfc3021 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wanneer een /31 of /32 een goede keuze is en waarom een /30 niet altijd nodig is.

## /30 versus /31

Een verbinding tussen twee routers heeft maar twee adressen nodig. Een /30 heeft er vier: netwerk, twee hosts en broadcast. De helft gaat dus verloren.

Een **/31** heeft maar twee adressen. Volgens RFC 3021 gebruik je die op een point-to-point-link allebei als hostadres; er is geen netwerk- of broadcastadres.

```text
Router A: 10.255.0.0/31
Router B: 10.255.0.1/31
```

Moderne routers, firewalls en Linux ondersteunen dit. Controleer het bij oudere apparatuur en sommige firewalls voordat je het standaard maakt.

## /32

Een **/32** is precies één adres. Je gebruikt het voor:

- **Loopback-interfaces** van routers (als router-ID of beheeradres).
- **Hostroutes:** een route naar één specifieke host, bijvoorbeeld via een andere gateway.
- **Firewallobjecten:** een regel voor één server.

```text
ip route 203.0.113.50 255.255.255.255 10.0.0.2
```

## Valkuil

Een /31 op een gewone LAN-interface met meer dan twee apparaten werkt niet. Gebruik hem alleen op echte point-to-point-links.

## Controle achteraf

- Ping na het instellen van een /31 het andere adres en controleer de buurrelatie van het routeringsprotocol.
---
id: ipam-ip-adresbeheer-phpipam-netbox
title: IP-adresbeheer (IPAM): waarom een spreadsheet niet genoeg is en hoe je begint
category: netwerken
subcategory: Netwerkontwerp
description: Legt uit wat IP Address Management is, welke gegevens je vastlegt per subnet en adres, hoe tools als phpIPAM en NetBox helpen en hoe je een bestaand netwerk inventariseert.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, IPAM, Documentatie, DHCP, DNS]
tags: [ipam, ip-adresbeheer, phpipam, netbox, subnetten, documentatie, inventarisatie, dhcp-reservering, adresconflict]
wp: [B1-K2-W2, P2-K1-W1, P2-K2-W1]
status: general
source: NetBox-documentatie | https://netboxlabs.com/docs/netbox/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat adressen dubbel worden uitgegeven en dat niemand weet welk subnet waarvoor is, door IP-adressen centraal te beheren.

## Wat je vastlegt

| Niveau | Gegevens |
| --- | --- |
| Adresblok | Bijvoorbeeld 10.0.0.0/16 voor de hele organisatie |
| Subnet | Prefix, VLAN-ID, locatie, doel, gateway, DHCP-bereik |
| Adres | Apparaatnaam, MAC-adres, eigenaar, status (in gebruik, gereserveerd, vrij) |

## Waarom geen spreadsheet

- Meerdere beheerders werken met verschillende versies.
- Er is geen controle op overlappende subnetten.
- Het blad weet niet welke adressen echt in gebruik zijn.

## Tools

- **phpIPAM:** gericht op subnetten en adressen, kan het netwerk scannen om gebruik te controleren.
- **NetBox:** breder: ook racks, apparaten, kabels en VLAN's. Wordt vaak gebruikt als *bron van waarheid* voor automatisering.
- **Windows Server IPAM:** koppelt met Windows DHCP en DNS.

## Een bestaand netwerk inventariseren

1. Verzamel subnetten uit de routers en firewalls (routeringstabellen en interfaces).
2. Exporteer DHCP-scopes en reserveringen.
3. Scan elk subnet (met toestemming) met een ping sweep en vergelijk met de DHCP-gegevens.
4. Leg vaste adressen vast met eigenaar.

## Controle achteraf

- Elk subnet in de routers komt voor in de IPAM-tool, met een doel en een VLAN.
- Een nieuw vast adres wordt eerst in de IPAM-tool gereserveerd en pas daarna ingesteld.
---
id: ipv6-dad-duplicate-address-detection
title: IPv6 Duplicate Address Detection (DAD): werking en storingen herkennen
category: netwerken
subcategory: IPv6
description: Legt uit hoe een IPv6-apparaat met Duplicate Address Detection controleert of een adres vrij is, hoe een dubbel adres zich toont op Windows en Linux en wat je dan doet.
kind: troubleshooting
platform: Windows, Linux
difficulty: gevorderd
tech: [Netwerken, IPv6, Neighbor Discovery]
tags: [dad, duplicate-address-detection, ipv6, neighbor-solicitation, tentative, dadfailed, duplicate, ndp, adresconflict]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 4862 | https://datatracker.ietf.org/doc/html/rfc4862 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een IPv6-adres soms niet bruikbaar wordt en hoe je een dubbel adres opspoort.

## Werking

Voordat een apparaat een nieuw IPv6-adres gebruikt, is het adres **tentative** (voorlopig). Het apparaat stuurt een Neighbor Solicitation voor dat adres, vanaf het bronadres `::`, naar het solicited-node multicastadres. Antwoordt iemand met een Neighbor Advertisement, dan is het adres al in gebruik en wordt het niet geactiveerd.

## Herkennen

Windows:

```powershell
Get-NetIPAddress -AddressFamily IPv6 | Format-Table IPAddress, AddressState, PrefixOrigin
```

Een adres met `AddressState` **Duplicate** is geweigerd.

Linux:

```bash
ip -6 addr show
```

Je ziet dan `dadfailed tentative` achter het adres.

## Oorzaken

- Twee apparaten hebben hetzelfde vaste IPv6-adres gekregen.
- Een gekloonde virtuele machine gebruikt een stabiel adres dat afhangt van gegevens die bij het klonen zijn meegekopieerd.
- Een switch of hypervisor stuurt multicast terug naar de afzender (een lus of verkeerde instelling); het apparaat ziet dan zijn eigen pakket als antwoord.

## Oplossing

1. Zoek met `ip -6 neigh` of in de switch welk MAC-adres het adres claimt.
2. Wijzig het vaste adres, of genereer op de kloon een nieuwe machine-identiteit.
3. Bij een lus: onderzoek de switch- of hypervisorconfiguratie.

## Controle achteraf

- Het adres staat daarna als `Preferred` (Windows) of zonder `tentative` (Linux).
