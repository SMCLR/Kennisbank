---
id: ccna-notitie-first-hop-redundancy-protocols
title: "First Hop Redundancy Protocols: HSRP, VRRP en GLBP"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: "Je leert waarom een FHRP de default gateway beschermt en hoe HSRP, VRRP en GLBP verschillen, inclusief virtuele MAC-adressen, multicastadressen en basisconfiguratie van HSRP."
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [FHRP, HSRP, VRRP, GLBP, virtual IP]
tags: [ccna, cursusnotities, fhrp, hsrp, vrrp, glbp, default gateway, redundantie, virtual ip, gratuitous arp, preempt]
wp: [B1-K2-W1]
related: [ccna-notitie-routing-fundamentals-part1, ccna-notitie-static-routing-part2, ccna-notitie-ethernet-lan-switching-part1, ccna-notitie-lan-architectures]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Wat gebeurt er met het verkeer als de ingestelde default gateway van de hosts uitvalt? In een netwerk met twee routers (R1 en R2, bijvoorbeeld met gateways .252 en .253) kunnen hosts niet automatisch overschakelen naar de werkende gateway op R2. Dit probleem lost een First Hop Redundancy Protocol (FHRP) op.

## Wat is een FHRP?

- Een FHRP is een computernetwerkprotocol.
- Het beschermt de default gateway van een subnet door twee of meer routers back-up te laten leveren voor dat adres.
- Valt de **active router** uit, dan neemt de back-uprouter het adres over (meestal binnen enkele seconden).

## Hoe werkt een FHRP?

- Twee (of meer) routers delen een **VIP** (Virtual IP-adres).
- Dit VIP wordt door hosts gebruikt als IP-adres van de default gateway.
- De routers communiceren met elkaar via "Hello"-berichten.
- Eén router wordt de **active router**, de andere(n) worden **standby**.
- Wil een host verkeer naar een adres buiten het netwerk sturen, dan stuurt hij een **ARP request** (broadcast flood) naar het VIP om het MAC-adres te achterhalen. Spanning Tree voorkomt een broadcast storm door die flood.
- De active router stuurt de **ARP reply** terug (zijn **virtuele MAC-adres**) naar de host.
- De host stuurt het verkeer naar buiten het netwerk met:
  - Source IP: het IP-adres van de host;
  - Destination IP: het externe IP-adres;
  - Source MAC: het MAC-adres van de host;
  - Destination MAC: het MAC-adres van het gateway-VIP.

### Wat gebeurt er bij een storing?

- Valt R1 uit, dan schakelt R2 van standby naar active nadat er geen "Hello"-berichten meer van R1 komen.
- De ARP-tabel van de host hoeft niet te veranderen: het MAC-adres van het VIP is al bekend en het verkeer gaat nu via R2 naar buiten.
- R2 moet wel de switches bijwerken met een **gratuitous ARP**:
  - een gratuitous ARP is een ARP reply die wordt verstuurd zonder dat erom is gevraagd (er is geen ARP request ontvangen);
  - een gratuitous ARP gebruikt **broadcast** (FFFF.FFFF.FFFF), een normale ARP reply is unicast.

### Wat als R1 weer online komt?

- R1 wordt een standby router.
- R2 blijft de active router.

> [!INFO] FHRP's zijn **non-preemptive**. De huidige active router geeft zijn rol niet automatisch op, ook niet als de vorige active router terugkomt. Je kunt deze instelling wijzigen, zodat R1 R2 kan "preempten" en automatisch zijn active rol terugneemt.

## HSRP (Hot Standby Router Protocol)

- **Cisco proprietary**.
- Er worden een active en een standby router gekozen.
- Twee versies:
  - versie 1;
  - versie 2: voegt IPv6-ondersteuning toe en vergroot het aantal *groups* dat je kunt configureren.
- Multicast IPv4-adressen:
  - **v1**: 224.0.0.2
  - **v2**: 224.0.0.102
- Virtuele MAC-adressen:
  - **v1**: 0000.0c07.acXX (XX = HSRP-groepsnummer)
  - **v2**: 0000.0c9f.fXXX (XXX = HSRP-groepsnummer)
- Bij meerdere subnets/VLAN's kun je per subnet/VLAN een andere active router instellen om te **load balancen**.

## VRRP (Virtual Router Redundancy Protocol)

- **Open standaard**.
- Er worden een master en een backup router gekozen.
- Multicast IPv4-adres: 224.0.0.18.
- Virtueel MAC-adres: 0000.5e00.01XX (XX = VRRP-groepsnummer).
  - Voor groepsnummers boven 99 moet je het nummer omzetten naar hexadecimaal.
  - Voorbeeld: 200 = "c8" in hex, dus het MAC-adres wordt 0000.5e00.01c8.
- Bij meerdere subnets/VLAN's kun je per subnet/VLAN een andere master router instellen om te load balancen.

## GLBP (Gateway Load Balancing Protocol)

- **Cisco proprietary**.
- Verdeelt de belasting over meerdere routers binnen **één subnet**.
- Er wordt een **AVG** (Active Virtual Gateway) gekozen.
- De AVG wijst tot **vier AVF's** (Active Virtual Forwarders) toe (de AVG kan zelf ook een AVF zijn).
- Elke AVF is de default gateway voor een deel van de hosts in het subnet.
- Multicast IPv4-adres: 224.0.0.102.
- Virtueel MAC-adres: 0007.b400.XXYY (XX = GLBP-groepsnummer, YY = AVF-nummer).

## Vergelijking van de FHRP's

> [!LET OP] Onthoud dit overzicht en de verschillen tussen de FHRP's.

| Eigenschap | HSRP | VRRP | GLBP |
|------------|------|------|------|
| Standaard | Cisco proprietary | Open standaard | Cisco proprietary |
| Rollen | Active en standby | Master en backup | AVG en AVF's |
| Load balancing | Per subnet/VLAN | Per subnet/VLAN | Binnen één subnet |
| Multicast-adres | v1: 224.0.0.2, v2: 224.0.0.102 | 224.0.0.18 | 224.0.0.102 |
| Virtueel MAC | v1: 0000.0c07.acXX, v2: 0000.0c9f.fXXX | 0000.5e00.01XX | 0007.b400.XXYY |

## Basisconfiguratie van HSRP

Configuratie op R1 (interface G0/0 met IP-adres .252, VIP .254):

```cisco
R1(config)# interface g0/0
R1(config-if)# ip address 192.168.0.252 255.255.255.0
R1(config-if)# standby version 2
R1(config-if)# standby 1 ip 192.168.0.254
R1(config-if)# standby 1 priority 110
R1(config-if)# standby 1 preempt
R1(config-if)# no shutdown
```

> [!LET OP] Het groepsnummer moet bij alle routers van een bepaald subnet hetzelfde zijn.

Configuratie op R2 (IP-adres .253, dezelfde VIP):

```cisco
R2(config)# interface g0/0
R2(config-if)# ip address 192.168.0.253 255.255.255.0
R2(config-if)# standby version 2
R2(config-if)# standby 1 ip 192.168.0.254
R2(config-if)# no shutdown
```

> [!LET OP] HSRP-versies zijn niet met elkaar compatibel. Alle routers moeten dezelfde HSRP-versie gebruiken.

De status controleer je met `show standby`:

```cisco
R1# show standby
```

De uitvoer toont onder andere de interface, de groep, de versie, de state (Active of Standby), de virtuele IP en het virtuele MAC-adres, de hello- en hold-timers, de priority en of preempt aan staat.

## Onthoud

- Een FHRP beschermt de default gateway: twee of meer routers delen een VIP en virtueel MAC-adres. Hosts gebruiken het VIP als default gateway.
- Routers communiceren met "Hello"-berichten. Valt de active router uit, dan neemt de standby over en stuurt een gratuitous ARP (broadcast) naar de switches.
- FHRP's zijn standaard non-preemptive. Preempt moet je apart inschakelen.
- HSRP (Cisco, active/standby, 224.0.0.2 of 224.0.0.102), VRRP (open standaard, master/backup, 224.0.0.18), GLBP (Cisco, AVG/AVF's, 224.0.0.102, load balancing binnen één subnet).
- HSRP-versies zijn niet compatibel en het groepsnummer moet overal gelijk zijn.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 29: First Hop Redundancy Protocols, uitleg](https://www.youtube.com/watch?v=43WnpwQMolo)
- [Dag 29: lab, HSRP configureren](https://www.youtube.com/watch?v=uho5Z2nFhb8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
