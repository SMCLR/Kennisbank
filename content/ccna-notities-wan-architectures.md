---
id: ccna-notitie-wan-architectures
title: WAN-architecturen - leased lines, MPLS, internetverbindingen en VPN's
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe WAN's locaties verbinden via leased lines, MPLS VPN's en internet, met DSL en kabel, site-to-site IPSec, GRE over IPSec, DMVPN en remote-access VPN's met TLS.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [WAN, MPLS, IPSec, GRE, DMVPN]
tags: [ccna, cursusnotities, WAN, leased line, MPLS VPN, IPSec, GRE, DMVPN, remote-access VPN, TLS]
wp: [B1-K2-W1]
related: [ccna-notitie-lan-architectures, ccna-notitie-ospf-part1, ccna-notitie-security-fundamentals, ccna-notitie-static-routing-part2]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Een **WAN** (Wide Area Network) is een netwerk dat een groot geografisch gebied overspant. WAN's verbinden geografisch gescheiden LAN's met elkaar. In deze notitie leer je de belangrijkste WAN-technologieën: leased lines, MPLS VPN's, internetverbindingen (DSL en kabel) en VPN's over het internet (IPSec, GRE, DMVPN en TLS).

## Inleiding

- Het internet kan als WAN worden gezien, maar de term "WAN" verwijst meestal naar de private verbindingen van een bedrijf die kantoren, datacenters en andere locaties verbinden.
- Over publieke of gedeelde netwerken zoals het internet kunnen **VPN's** (Virtual Private Networks) private WAN-verbindingen maken.
- Er zijn in de loop der jaren veel WAN-technologieën geweest. Afhankelijk van de locatie zijn sommige beschikbaar en andere niet.
- Technologieën die in het ene land "legacy" (verouderd) zijn, kunnen elders nog gebruikt worden.

## WAN-varianten in een oogopslag

| Variant | Omschrijving |
|---|---|
| WAN over dedicated connection (leased line) | Vaak in een **hub-and-spoke** topologie: de hoofdlocatie is de hub, de filialen zijn spokes. |
| WAN via Ethernet (glasvezel) | Een Ethernet-verbinding over glasvezel van een serviceprovider. |
| WAN over shared infrastructure (internet VPN) | Locaties verbinden via het internet, beveiligd met een VPN. |

## Leased lines

- Een **leased line** is een dedicated fysieke verbinding, meestal tussen twee locaties.
- Leased lines gebruiken seriële verbindingen (PPP- of HDLC-encapsulation).
- Er zijn verschillende standaarden met verschillende snelheden, en per land zijn er andere standaarden beschikbaar.
- Door de **hogere kosten**, de **langere installatietijd** en de **lagere snelheid** van leased lines worden Ethernet-WAN-technologieën steeds populairder.

## MPLS VPN's

- **MPLS** staat voor Multiprotocol Label Switching.
- Net als het internet zijn MPLS-netwerken van serviceproviders gedeelde infrastructuur: veel klanten gebruiken dezelfde infrastructuur voor hun WAN-verbindingen.
- De "label switching" in de naam maakt het mogelijk VPN's over de MPLS-infrastructuur te maken met behulp van **labels**.

Belangrijke termen:

| Term | Betekenis |
|---|---|
| **CE router** | Customer Edge router |
| **PE router** | Provider Edge router |
| **P router** | Provider core router |

- Als PE-routers frames van CE-routers ontvangen, voegen ze een **label** toe aan het frame.
- Die labels worden gebruikt voor forwarding-beslissingen binnen het netwerk van de serviceprovider, **niet** het bestemmings-IP-adres.
- CE-routers gebruiken **geen** MPLS. Alleen de PE- en P-routers doen dat.

### Layer 3 MPLS VPN

- Bij een Layer 3 MPLS VPN vormen de CE- en PE-routers een peering, bijvoorbeeld met OSPF, om routeringsinformatie uit te wisselen.
- Voorbeeld:
  - De CE van kantoor A peert met één PE.
  - De CE van kantoor B peert met de andere PE.
  - De CE van kantoor A leert via deze OSPF-peering de routes van kantoor B.
  - De CE van kantoor B leert op dezelfde manier de routes van kantoor A.

### Layer 2 MPLS VPN

- Bij een Layer 2 MPLS VPN vormen de CE- en PE-routers **geen** peering.
- Het netwerk van de serviceprovider is volledig **transparant** voor de CE-routers.
- Het lijkt alsof de twee CE-routers rechtstreeks met elkaar verbonden zijn. Hun WAN-interfaces zitten in **hetzelfde subnet**.
- Wordt een routeringsprotocol gebruikt, dan peeren de twee CE-routers rechtstreeks met elkaar.

Veel verschillende technologieën kunnen worden gebruikt om te verbinden met het MPLS-netwerk van een serviceprovider voor WAN-dienst.

## Internetconnectiviteit

- Er zijn ontelbaar veel manieren om een bedrijf met het internet te verbinden.
- Private WAN-technologieën zoals leased lines en MPLS VPN's kunnen worden gebruikt om te verbinden met de internetinfrastructuur van een serviceprovider.
- Ook technologieën die consumenten thuis gebruiken, zoals **CATV** (kabel) en **DSL**, kunnen door bedrijven worden gebruikt.
- Tegenwoordig groeit glasvezel-Ethernet in populariteit voor zowel zakelijk als consumententoegang, vanwege de hoge snelheden over lange afstanden.

### Digital Subscriber Line (DSL)

- DSL biedt internettoegang over telefoonlijnen en kan dezelfde telefoonlijn delen die al in de meeste huizen ligt.
- Een **DSL-modem** (modulator/demodulator) zet data om naar een formaat dat over telefoonlijnen kan.
- De modem kan een apart apparaat zijn of in een "home router" zijn ingebouwd.

### Kabelinternet

- Kabelinternet levert internettoegang via dezelfde CATV-lijnen (kabeltelevisie) die voor tv-diensten worden gebruikt.
- Net als bij DSL is een **kabelmodem** nodig om data om te zetten naar een formaat dat over de CATV-kabels kan.
- Net als een DSL-modem kan dit een apart apparaat zijn of in de home router zijn ingebouwd.

### Redundante internetverbindingen

Bedrijven kunnen meerdere internetverbindingen gebruiken (bijvoorbeeld bij verschillende providers) zodat de verbinding blijft werken als één verbinding uitvalt.

## Internet VPN's

- Private WAN-diensten zoals leased lines en MPLS bieden beveiliging, omdat het verkeer van elke klant gescheiden is door dedicated fysieke verbindingen (leased line) of door MPLS-labels.
- Gebruik je het internet als WAN om locaties te verbinden, dan is er standaard **geen ingebouwde beveiliging**.
- Voor veilige communicatie over het internet gebruik je VPN's. Twee soorten:
  - **Site-to-site VPN's** met IPSec
  - **Remote-access VPN's** met TLS

### Site-to-site VPN (IPSec)

- Een site-to-site VPN is een VPN tussen twee apparaten en verbindt twee locaties via het internet.
- Een VPN-**tunnel** ontstaat door het originele IP-pakket te **encapsuleren** met een VPN-header en een nieuwe IP-header.
- Bij IPSec wordt het originele pakket **versleuteld** voordat het met de nieuwe header wordt ge-encapsuleerd.

Samenvatting van het proces:

1. Het verzendende apparaat combineert het originele pakket en de **session key** (encryptiesleutel) en voert ze door een encryptieformule.
2. Het verzendende apparaat encapsuleert het versleutelde pakket met een VPN-header en een nieuwe IP-header.
3. Het verzendende apparaat stuurt het nieuwe pakket naar het apparaat aan de andere kant van de tunnel.
4. Het ontvangende apparaat ontsleutelt de data om het originele pakket te krijgen en stuurt dat door naar de bestemming.

```text
Origineel pakket:  [IP-header][Data]
Na encryptie en encapsulatie:
[Nieuwe IP-header][VPN-header][ Versleuteld: IP-header + Data ]
```

- In een site-to-site VPN wordt een tunnel alleen gevormd tussen twee tunnel endpoints (bijvoorbeeld de twee routers die met het internet verbonden zijn).
- Alle andere apparaten in elke locatie hoeven zelf geen VPN te maken. Ze sturen onversleutelde data naar de router van hun locatie, die het versleutelt en door de tunnel stuurt zoals hierboven beschreven.

### Beperkingen van standaard IPSec

1. IPSec ondersteunt geen **broadcast**- of **multicast**-verkeer, alleen **unicast**.
   - Routeringsprotocollen zoals OSPF kunnen daardoor niet over de tunnels werken, omdat ze multicast gebruiken.
   - Dit is op te lossen met "GRE over IPSec".
2. Een **full mesh** van tunnels tussen veel locaties configureren is arbeidsintensief. Dit is op te lossen met DMVPN.

### GRE over IPSec

- **GRE** (Generic Routing Encapsulation) maakt tunnels zoals IPSec, maar versleutelt het originele pakket niet en is dus **niet veilig**.
- Het voordeel is dat GRE veel verschillende Layer 3-protocollen en ook broadcast- en multicast-berichten kan encapsuleren.
- Voor de flexibiliteit van GRE met de beveiliging van IPSec gebruik je "GRE over IPSec".
- Het originele pakket wordt ge-encapsuleerd met een GRE-header en een nieuwe IP-header. Daarna wordt het GRE-pakket **versleuteld** en ge-encapsuleerd in een IPSec VPN-header en een nieuwe IP-header.

```text
Origineel pakket: [IP][Data]
GRE:              [IP][GRE][IP][Data]
GRE over IPSec:   [IP][IPSec VPN-header][ Versleuteld: IP + GRE + IP + Data ]
```

### DMVPN

**DMVPN** (Dynamic Multipoint VPN) is een door Cisco ontwikkelde oplossing waarmee routers dynamisch een full mesh van IPSec-tunnels maken, zonder elke tunnel handmatig te configureren.

1. Configureer IPSec-tunnels naar een **hub**-locatie.
2. De hub-router geeft elke router informatie over hoe een IPSec-tunnel met de andere routers kan worden gevormd.

DMVPN combineert de configuratie-eenvoud van hub-and-spoke (elke spoke-router heeft maar één geconfigureerde tunnel nodig) met de efficiëntie van directe spoke-naar-spoke-communicatie (spoke-routers communiceren rechtstreeks, zonder verkeer via de hub).

## Remote-access VPN's

- Site-to-site VPN's maken een point-to-point verbinding tussen twee locaties via het internet. **Remote-access VPN's** laten eindapparaten (pc's, mobiele telefoons) veilig bij interne bedrijfsmiddelen via het internet.
- Remote-access VPN's gebruiken meestal **TLS** (Transport Layer Security).
  - TLS beveiligt ook HTTPS (HTTP Secure).
  - TLS heette vroeger **SSL** (Secure Sockets Layer), ontwikkeld door Netscape, maar werd hernoemd naar TLS toen het door de IETF werd gestandaardiseerd.
- VPN-clientsoftware (bijvoorbeeld Cisco AnyConnect) staat op de eindapparaten (bijvoorbeeld bedrijfslaptops van thuiswerkers).
- Die eindapparaten vormen veilige tunnels naar een router of firewall van het bedrijf die als **TLS-server** werkt.
- Zo hebben gebruikers veilig toegang tot bronnen op het interne bedrijfsnetwerk zonder er direct mee verbonden te zijn.

### Site-to-site versus remote-access VPN

| Kenmerk | Site-to-site | Remote-access |
|---|---|---|
| Protocol | Meestal IPSec | Meestal TLS |
| Bedient | Veel apparaten binnen de verbonden locaties | Het ene eindapparaat waarop de VPN-clientsoftware staat |
| Gebruik | Meestal permanente verbinding tussen twee locaties via het internet | Toegang op aanvraag voor eindapparaten die veilig bij bedrijfsmiddelen willen terwijl ze op een onveilig netwerk zitten |

## Labcommando's voor een tunnel

De tunnelinterface maken (R1):

```cisco
R1(config)# interface tunnel 0
R1(config-if)# tunnel source g0/0
R1(config-if)# tunnel destination 203.0.113.2
R1(config-if)# ip address 10.0.0.1 255.255.255.252
```

- `interface tunnel nummer` schakelt over naar de tunnelinterface.
- `tunnel source interface` is de uitgaande interface voor de tunnel.
- `tunnel destination ip-adres` is het IP-adres van het andere tunneleinde.
- `ip address tunnel-ip netmask` stelt het IP-adres van de lokale tunnelinterface in.

Configureer een default route naar het netwerk van de serviceprovider:

```cisco
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

Hierna komt de tunnelinterface administratively up en up/up.

Daarna stel je de tunnelrouters in als OSPF-buren, zodat ze routes kunnen delen:

```cisco
R1(config)# router ospf 1
R1(config-router)# network 10.0.0.1 0.0.0.0 area 0
R1(config-router)# network 192.168.1.1 0.0.0.0 area 0
R1(config-router)# passive-interface g0/1
```

- `router ospf proces-id` gaat naar de OSPF-routerconfiguratiemodus.
- `network tunnel-ip wildcard area nummer`: omdat de tunnel één host is, gebruik je wildcardmasker 0.0.0.0.
- `network router-gateway-ip wildcard area nummer`: ook de router-gateway is één host, dus wildcardmasker 0.0.0.0.
- `passive-interface interface` voorkomt dat OSPF-berichten via de LAN-interface worden verstuurd.

> [!INFO] De IP-adressen in dit voorbeeld zijn fictief en dienen alleen ter illustratie.

## Onthoud

- Een WAN verbindt geografisch gescheiden LAN's. Een leased line is een dedicated seriële verbinding, duur en traag in vergelijking met Ethernet-WAN.
- MPLS VPN gebruikt labels in het providernetwerk. CE peert met PE bij Layer 3, en bij Layer 2 is de provider transparant.
- DSL gebruikt telefoonlijnen en kabelinternet gebruikt CATV-lijnen, allebei met een modem.
- Het internet is standaard onveilig, daarom gebruik je VPN's.
- IPSec (site-to-site) ondersteunt alleen unicast. GRE over IPSec lost multicast (routeringsprotocollen) op, DMVPN lost het full-mesh probleem op.
- Remote-access VPN gebruikt TLS met clientsoftware zoals AnyConnect.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 53: WAN-architecturen, uitleg](https://www.youtube.com/watch?v=BW3fQgdf4-w)
- [Dag 53: lab, GRE-tunnels](https://www.youtube.com/watch?v=_MMuU5viinM)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
