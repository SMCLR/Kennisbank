---
id: diagnosepad-hoge-cpu-switch
title: Diagnosepad: hoge CPU-belasting op een switch of router
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan om te achterhalen waarom de processor van een switch of router hoog belast is, met het onderscheid tussen processen en verkeer dat naar de processor wordt gestuurd, en de gebruikelijke oorzaken.
kind: troubleshooting
platform: Cisco IOS
difficulty: gevorderd
tech: [Netwerken, Switching, Routing, Cisco]
tags: [hoge-cpu, show-processes-cpu, punt-verkeer, broadcaststorm, snmp-polling, arp, control-plane, copp, diagnosepad]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Cisco-documentatie | https://www.cisco.com/c/en/us/support/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verklaren waarom een switch traag reageert, protocollen verliest of beheer niet meer lukt door een hoge processorbelasting.

## Achtergrond

Normaal stuurt een switch verkeer door in speciale hardware, zonder de processor. De processor handelt protocollen (STP, OSPF, SNMP, SSH) af en verkeer dat de hardware niet zelf kan verwerken. Een hoge CPU betekent dus: te veel van dat soort werk.

## Stap 1: wie gebruikt de CPU?

```text
show processes cpu sorted
show processes cpu history
```

In de eerste regel staat bijvoorbeeld `CPU utilization for five seconds: 85%/60%`. Het tweede getal is het deel dat door **interrupts** komt: verkeer dat naar de processor wordt gestuurd. Een hoog tweede getal wijst dus op verkeer, een laag tweede getal op een proces.

## Stap 2: veelvoorkomende oorzaken

| Oorzaak | Aanwijzing |
| --- | --- |
| Broadcaststorm of lus | Veel broadcasts, MAC-flapping in het log |
| Veel ARP-verkeer | Scans, apparaten die een niet-bestaand adres zoeken |
| Te frequente SNMP-polling | SNMP-proces hoog, veel monitoringsystemen |
| Verkeer naar de switch zelf | Pakketten met de switch als bestemming, of met IP-opties of TTL 1 |
| Routeringsinstabiliteit | Routeringsproces hoog, veel wijzigingen |
| Logging naar de console | Veel logberichten op een trage console |

## Stap 3: wat bereikt de processor?

Op veel platformen kun je het verkeer naar de CPU bekijken (de commando's verschillen per platform). Ook een SPAN-sessie van de uplink met Wireshark helpt: zoek naar ongebruikelijk veel broadcasts, ARP of verkeer naar het beheeradres.

## Maatregelen

- Oorzaak wegnemen (lus, scanner, polling-interval).
- **Control Plane Policing (CoPP):** beperkt hoeveel verkeer per soort naar de processor mag.
- Console-logging uitzetten (`no logging console`) en naar syslog loggen.

## Controle achteraf

- `show processes cpu history` toont na de maatregel een rustig verloop.
---
id: diagnosepad-dns-naamresolutie-traag
title: Diagnosepad: naamresolutie is traag
category: netwerken
subcategory: DNS
description: Een stappenplan wanneer webpagina's en verbindingen pas na een paar seconden beginnen, met metingen van DNS-responstijden, controles op onbereikbare DNS-servers, forwarders, IPv6 en zoeksuffixen.
kind: troubleshooting
platform: Windows, Linux
difficulty: gemiddeld
tech: [Netwerken, DNS, Troubleshooting]
tags: [dns-traag, responstijd, forwarders, time-out, zoeksuffix, ipv6, resolve-dnsname, dig, diagnosepad]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IETF RFC 1035 | https://datatracker.ietf.org/doc/html/rfc1035 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen of trage verbindingen door DNS komen, en waar in de DNS-keten de vertraging zit.

## Herkennen

- De eerste keer laden duurt lang, daarna is het snel (tot de cache verloopt).
- Met een IP-adres in plaats van een naam is het direct snel.

## Stap 1: responstijd meten

```powershell
Measure-Command { Resolve-DnsName www.example.nl -DnsOnly -Server 10.0.0.10 }
```

```bash
dig www.example.nl @10.0.0.10 | grep "Query time"
```

Meet een paar onbekende namen (niet uit de cache). Tientallen milliseconden is normaal; enkele seconden niet.

## Stap 2: welke server?

```powershell
Get-DnsClientServerAddress -AddressFamily IPv4
```

Is de **eerste** DNS-server onbereikbaar, dan wacht de client eerst op een time-out voordat hij de tweede probeert. Test elke server apart.

## Stap 3: forwarders

Is de interne DNS-server snel voor interne namen maar traag voor externe, controleer dan de forwarders:

```powershell
Get-DnsServerForwarder
```

Een niet meer bestaande forwarder geeft bij elke vraag een time-out.

## Stap 4: IPv6 en zoeksuffixen

- Een DNS-server via IPv6 die niet werkt, kan vertraging geven als die eerst wordt geprobeerd.
- Veel zoeksuffixen zorgen bij korte namen voor meerdere vragen achter elkaar.

## Controle achteraf

- Responstijden voor onbekende namen liggen weer onder de 100 ms, en alle ingestelde DNS-servers antwoorden.
---
id: diagnosepad-rdp-traag-via-vpn
title: Diagnosepad: Remote Desktop via VPN is traag of valt weg
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan voor trage of wegvallende RDP-sessies over een VPN, met controles op vertraging, MTU, UDP-transport, de belasting van de VPN-gateway en de thuisverbinding van de gebruiker.
kind: troubleshooting
platform: Windows
difficulty: gemiddeld
tech: [Netwerken, RDP, VPN, Troubleshooting]
tags: [rdp-traag, vpn, mtu, rdp-udp, latency, thuisverbinding, vpn-gateway, diagnosepad, verbinding-verbroken]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/troubleshoot/windows-server/remote/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bepalen waarom thuiswerkers een trage of steeds verbroken RDP-sessie hebben.

## Stap 1: afbakenen

- Eén gebruiker (thuisverbinding) of veel tegelijk (VPN-gateway of internetlijn op kantoor)?
- Altijd of op bepaalde tijden?

## Stap 2: verbindingskwaliteit

Vanaf de thuis-pc, met VPN actief:

```powershell
ping rds01.corp.example.nl -n 50
```

Let op de gemiddelde tijd en uitschieters. Boven ongeveer 100–150 ms wordt RDP merkbaar traag. Veel variatie wijst op een drukke thuisverbinding of wifi.

## Stap 3: MTU

VPN-tunnels verkleinen de ruimte per pakket. Als grote pakketten verloren gaan, hangen sessies of vallen ze weg. Test met:

```powershell
ping rds01.corp.example.nl -f -l 1300
ping rds01.corp.example.nl -f -l 1400
```

Lukt 1300 wel en 1400 niet, controleer dan de MTU- en MSS-instellingen van de VPN.

## Stap 4: transport

RDP gebruikt bij voorkeur UDP 3389 naast TCP. Wordt UDP geblokkeerd, dan werkt het via TCP, wat bij verlies trager is. Controleer de firewallregels in de tunnel. Het verbindingsinformatievenster van de RDP-client toont of UDP wordt gebruikt.

## Stap 5: aan de kantoorkant

- Belasting van de VPN-gateway (CPU, aantal sessies, licenties).
- Volle internetlijn op kantoor bij veel thuiswerkers.
- Belasting van de RDP-server zelf.

## Controle achteraf

- De gebruiker werkt een dag zonder verbroken sessies, en de gemeten vertraging is stabiel.
---
id: vaste-ip-adressen-provider-gebruik
title: Vaste publieke IP-adressen bij de provider: wanneer nodig en hoe in te richten
category: netwerken
subcategory: WAN en internet
description: Legt uit wanneer een organisatie vaste publieke IPv4-adressen nodig heeft, hoe een blok (bijvoorbeeld een /29) wordt geleverd en ingedeeld, en hoe je ze op een firewall gebruikt voor inkomende diensten en uitgaand verkeer.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, WAN, IPv4, NAT]
tags: [vast-ip, publiek-ip, ip-blok, slash-29, routed-subnet, nat, whitelisting, reverse-dns, provider]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: RIPE NCC | https://www.ripe.net/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bepalen of vaste adressen nodig zijn en ze goed indelen.

## Wanneer nodig

- Diensten die van buiten bereikbaar moeten zijn (VPN-gateway, mailserver, webserver).
- Partners of SaaS-diensten die alleen verkeer van bekende adressen toelaten (IP-whitelisting).
- Een mailserver die eigen reverse DNS (PTR-record) nodig heeft.

## Hoe ze worden geleverd

| Vorm | Uitleg |
| --- | --- |
| Eén vast adres | Het WAN-adres van de router is vast |
| Blok op de WAN-link | Bijvoorbeeld een /29 waarvan de provider één adres als gateway gebruikt |
| Gerouteerd blok | Een transferadres op de WAN-link, en een apart blok dat de provider naar jouw router routeert |

Bij een gerouteerd blok kun je alle adressen in het blok gebruiken; bij een blok op de link gaan het netwerkadres, het broadcastadres en het adres van de provider eraf. Een /29 heeft dan 5 bruikbare adressen.

## Indelen (voorbeeld /29)

| Adres | Gebruik |
| --- | --- |
| .1 | Gateway van de provider |
| .2 | Firewall, uitgaand verkeer (NAT) en VPN |
| .3 | Webserver (via NAT of in een DMZ) |
| .4 | Mailserver |
| .5–.6 | Reserve |

## Aandachtspunten

- Vraag de provider om reverse DNS voor adressen die mail versturen.
- Leg vast welke diensten van welk adres afhangen; bij een providerwissel veranderen ze.
- IPv6: zakelijke providers geven vaak een eigen vast prefix (bijvoorbeeld /48).

## Controle achteraf

- Elk vast adres staat in de documentatie met zijn gebruik, en uitgaand verkeer verschijnt bij een externe controle op het verwachte adres.
---
id: isp-sla-lezen-zakelijke-verbinding
title: De SLA van een zakelijke internetverbinding lezen en beoordelen
category: netwerken
subcategory: WAN en internet
description: Legt uit welke onderdelen een SLA van een provider bevat (beschikbaarheid, hersteltijd, reactietijd, servicevenster, compensatie), hoe je ze vergelijkt met wat de organisatie nodig heeft en welke kleine letters belangrijk zijn.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, WAN, Servicemanagement]
tags: [sla, provider, hersteltijd, beschikbaarheid, reactietijd, servicevenster, compensatie, contract, zakelijke-verbinding]
wp: [B1-K2-W2, P2-K1-W1, B1-K3-W2]
status: general
source: ITIL | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij de keuze of controle van een verbinding begrijpen wat de provider werkelijk belooft.

## Onderdelen van een SLA

| Onderdeel | Vraag |
| --- | --- |
| Beschikbaarheid | Hoeveel procent per maand of jaar? Welke onderdelen vallen eronder (tot de ONT, de router, het hele netwerk)? |
| Reactietijd | Binnen hoeveel tijd begint de provider na een melding? |
| Hersteltijd | Binnen hoeveel tijd moet de verbinding weer werken? |
| Servicevenster | Alleen kantooruren of 24×7? |
| Gepland onderhoud | Telt dat mee voor beschikbaarheid? Hoe ver vooraf wordt het gemeld? |
| Compensatie | Wat krijg je bij het niet halen van de SLA (vaak een korting op het abonnement)? |
| Melden | Hoe en waar meld je een storing, en vanaf wanneer telt de tijd? |

## Kleine letters

- Hersteltijden gelden soms alleen voor storingen in het netwerk van de provider, niet voor graafschade.
- Beschikbaarheid wordt vaak per maand berekend over alle klanten of alleen over de kern.
- De compensatie is meestal veel kleiner dan de schade voor de organisatie. Een SLA vervangt dus geen redundantie.

## Vergelijken met de behoefte

Bepaal eerst hoe lang de organisatie zonder internet kan. Is dat minder dan de hersteltijd in de SLA, dan is een tweede verbinding nodig.

## Controle achteraf

- Leg per verbinding de SLA-gegevens en het meldnummer vast, en vergelijk na een storing de werkelijke hersteltijd met de belofte.
---
id: satellietinternet-lage-baan-zakelijk
title: Satellietinternet in een lage baan als zakelijke of back-upverbinding
category: netwerken
subcategory: WAN en internet
description: Legt uit hoe satellietinternet met satellieten in een lage baan werkt, welke vertraging en snelheden je kunt verwachten, en wat het betekent voor CGNAT, vaste adressen, VPN's en plaatsing van de schotel.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, WAN, Satelliet]
tags: [satellietinternet, leo, lage-baan, back-upverbinding, cgnat, latency, schotel, afgelegen-locatie, wan]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: ITU | https://www.itu.int/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Inschatten of satellietinternet geschikt is als hoofd- of back-upverbinding.

## Werking

Traditionele satellieten hangen op ongeveer 36.000 km hoogte (geostationair). Dat geeft een vertraging van meer dan 500 ms heen en terug. Nieuwe systemen gebruiken veel satellieten in een **lage baan** (enkele honderden kilometers). De vertraging is daardoor vergelijkbaar met mobiel internet: enkele tientallen milliseconden.

## Kenmerken

| Kenmerk | Typisch |
| --- | --- |
| Downloadsnelheid | Tientallen tot honderden Mbit/s |
| Upload | Lager dan download |
| Vertraging | Enkele tientallen ms, met variatie |
| Adres | Vaak CGNAT; publiek IPv6; vaste IPv4-adressen soms tegen meerprijs |
| Weersgevoeligheid | Zware regen of sneeuw op de schotel kan de verbinding verslechteren |

## Toepassingen

- Locaties zonder vaste verbinding (bouwplaatsen, buitengebied, evenementen).
- Back-up via een ander medium dan de vaste lijn, bijvoorbeeld naast glasvezel.

## Aandachtspunten

- **Plaatsing:** de schotel heeft een vrij zicht op een groot deel van de hemel nodig.
- **Inkomend verkeer:** door CGNAT werkt een eigen VPN-server of port forwarding vaak niet. Gebruik een VPN die vanuit de locatie wordt opgezet.
- **Kort wegvallen:** bij wisselen van satelliet kunnen korte onderbrekingen optreden.

## Controle achteraf

- Meet een week lang vertraging en verlies (bijvoorbeeld met Smokeping) voordat de verbinding voor kritieke toepassingen wordt gebruikt.
