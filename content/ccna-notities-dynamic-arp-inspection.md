---
id: ccna-notitie-dynamic-arp-inspection
title: Dynamic ARP Inspection (DAI)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe Dynamic ARP Inspection ARP-berichten op untrusted poorten controleert tegen de DHCP snooping binding table, en hoe je DAI, rate-limiting en extra checks configureert.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [DAI, ARP, DHCP snooping binding table, gratuitous ARP]
tags: [ccna, cursusnotities, DAI, ARP poisoning, gratuitous ARP, ARP inspection, trusted, untrusted]
wp: [B1-K2-W2]
related: [ccna-notitie-dhcp-snooping, ccna-notitie-port-security, ccna-notitie-security-fundamentals, ccna-notitie-ethernet-lan-switching-part1]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

**Dynamic ARP Inspection (DAI)** is een beveiligingsfunctie van switches die ARP-berichten filtert die op **untrusted** poorten binnenkomen. Het beschermt tegen ARP poisoning. Eerst een korte herhaling van ARP.

## ARP herhaald

- ARP wordt gebruikt om het MAC-adres van een ander apparaat te leren als je het IP-adres kent. Een pc gebruikt bijvoorbeeld ARP om het MAC-adres van zijn default gateway te leren, zodat hij met externe netwerken kan communiceren.
- Normaal is het een uitwisseling van twee berichten: **ARP Request** en **ARP Reply**.

### Gratuitous ARP

- Een **gratuitous ARP** (GARP) is een ARP Reply die wordt verstuurd zonder dat er een ARP Request was.
- Het wordt naar het **broadcast** MAC-adres gestuurd.
- Andere apparaten leren zo het MAC-adres van de afzender zonder zelf ARP Requests te hoeven sturen.
- Sommige apparaten sturen automatisch een GARP als een interface wordt ingeschakeld, het IP-adres verandert, het MAC-adres verandert enzovoort.

## DAI in het kort

- DAI filtert alleen **ARP-berichten** op untrusted poorten. Niet-ARP-berichten worden niet beïnvloed.
- Standaard zijn alle poorten **untrusted**.
- Poorten naar andere netwerkapparaten (switches, routers) configureer je meestal als **trusted**. Interfaces naar eindhosts blijven **untrusted**.

## ARP poisoning (man-in-the-middle)

- Net als bij DHCP poisoning manipuleert de aanvaller de ARP-tabellen van doelwitten, zodat verkeer naar de aanvaller wordt gestuurd.
- De aanvaller kan hiervoor gratuitous ARP-berichten sturen met het IP-adres van een ander apparaat.
- Andere apparaten in het netwerk ontvangen de GARP en updaten hun ARP-tabel. Ze sturen verkeer daardoor naar de aanvaller in plaats van naar de legitieme bestemming.

## Werking van DAI

- DAI inspecteert de velden **sender MAC** en **sender IP** van ARP-berichten die op untrusted poorten binnenkomen en controleert of er een overeenkomende vermelding in de **DHCP snooping binding table** staat.
  - Is er een match, dan wordt het ARP-bericht doorgestuurd.
  - Is er geen match, dan wordt het ARP-bericht verworpen.
- DAI inspecteert geen berichten op trusted poorten. Die worden normaal doorgestuurd.
- Je kunt handmatig **ARP ACL's** configureren die IP-adressen aan MAC-adressen koppelen waartegen DAI controleert. Dit is nuttig voor hosts die geen DHCP gebruiken.
- DAI kan ook diepere, optionele controles uitvoeren.
- Net als DHCP snooping ondersteunt DAI **rate-limiting**, om te voorkomen dat aanvallers de switch overspoelen met ARP-berichten.
  - DHCP snooping en DAI vragen allebei werk van de CPU van de switch.
  - Ook als de berichten van de aanvaller worden geblokkeerd, kunnen ze de CPU van de switch overbelasten.

> [!INFO] DAI heeft de DHCP snooping binding table nodig. Configureer dus eerst DHCP snooping.

## Configuratie

```cisco
SW1(config)# ip arp inspection vlan 1
SW1(config)# interface g0/1
SW1(config-if)# ip arp inspection trust
```

Interfaces bekijken:

```cisco
SW1# show ip arp inspection interfaces
```

```text
Interface        Trust State     Rate (pps)    Burst Interval
---------------  -----------     ----------    --------------
Gi0/0            Trusted               None               N/A
Gi0/1            Untrusted               15                 1
```

> [!INFO] De getoonde uitvoer is een voorbeeld van de opmaak. Het standaard rate-limit op untrusted poorten is 15 pakketten per seconde.

### DAI rate-limiting

```cisco
SW1(config)# interface g0/1
SW1(config-if)# ip arp inspection limit rate 10
```

Net als bij DHCP snooping gaat de interface bij overschrijding in err-disabled. Herstel kan handmatig of met `errdisable recovery cause arp-inspection`.

### Optionele extra checks

DAI kan met één commando extra controles uitvoeren:

```cisco
SW1(config)# ip arp inspection validate src-mac dst-mac ip
```

| Check | Wat wordt gecontroleerd? |
|---|---|
| `src-mac` | Het bron-MAC-adres in de Ethernet-header moet overeenkomen met het sender MAC-adres in het ARP-bericht (alleen ARP Requests en Replies) |
| `dst-mac` | Het doel-MAC-adres in de Ethernet-header moet overeenkomen met het target MAC-adres in het ARP-bericht (alleen ARP Replies) |
| `ip` | Controleert op ongeldige of onverwachte IP-adressen, zoals 0.0.0.0, 255.255.255.255 en multicast-adressen |

### ARP ACL's (buiten de scope van de CCNA)

Voor een host met een vast IP-adres, zoals SRV1, maak je een ARP ACL en pas je die toe op het VLAN. Na toepassing op SW2 kan SRV1 een ARP Request naar R1 sturen.

```cisco
SW2(config)# arp access-list ARP-ACL-SRV1
SW2(config-arp-nacl)# permit ip host 192.168.1.10 mac host 0001.0001.0001
SW2(config-arp-nacl)# exit
SW2(config)# ip arp inspection filter ARP-ACL-SRV1 vlan 1
```

Een overzicht van de DAI-configuratie en statistieken krijg je met:

```cisco
SW1# show ip arp inspection
```

## Commando-overzicht

| Commando | Functie |
|---|---|
| `ip arp inspection vlan vlan-id` | Schakelt DAI in voor een VLAN |
| `ip arp inspection trust` | Maakt een interface trusted |
| `ip arp inspection limit rate aantal` | Stelt de rate-limit in |
| `ip arp inspection validate {src-mac, dst-mac, ip}` | Optionele extra checks |
| `arp access-list naam` | Maakt een ARP ACL |
| `ip arp inspection filter acl vlan vlan-id` | Past een ARP ACL toe |
| `show ip arp inspection interfaces` | Toont trust-status en rate-limits |
| `show ip arp inspection` | Toont samenvatting en statistieken |

## Onthoud

- DAI filtert alleen ARP op untrusted poorten. Standaard is elke poort untrusted.
- Controle gebeurt tegen de DHCP snooping binding table (sender MAC en sender IP). Match is doorsturen, geen match is verwerpen.
- Poorten naar switches en routers zijn trusted, poorten naar eindhosts blijven untrusted.
- ARP ACL's zijn voor hosts zonder DHCP.
- Rate-limiting beschermt de CPU van de switch.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 51: Dynamic ARP Inspection, uitleg](https://www.youtube.com/watch?v=HwbTKaIvL6s)
- [Dag 51: lab, Dynamic ARP Inspection](https://www.youtube.com/watch?v=oLF2mbmYMAk)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
