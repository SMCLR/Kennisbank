---
id: ccna-notitie-lan-architectures
title: LAN-architecturen - 2-tier, 3-tier, spine-leaf en SOHO
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert de basis van netwerkontwerp, namelijk star, full mesh en partial mesh, het 2-tier en 3-tier campusontwerp, spine-leaf voor datacenters en het SOHO-netwerk.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [2-tier, 3-tier, spine-leaf, SOHO]
tags: [ccna, cursusnotities, LAN architectuur, access layer, distribution layer, core layer, spine-leaf, SOHO]
wp: [B1-K2-W1]
related: [ccna-notitie-wan-architectures, ccna-notitie-spanning-tree-protocol-part1, ccna-notitie-etherchannel, ccna-notitie-qos-quality-of-service]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Je kent nu verschillende netwerktechnologieën: routing, switching, STP, EtherChannel, OSPF, FHRP's en switch security. Nu kijken we naar eenvoudig netwerkontwerp (network design).

- Er zijn standaard "best practices" voor netwerkontwerp, maar weinig universele "juiste antwoorden". Het antwoord op de meeste algemene vragen over netwerkontwerp is: "it depends".
- Aan het begin van je loopbaan ontwerp je meestal zelf geen netwerken.
- Om de netwerken te begrijpen die je configureert en troubleshoot, is kennis van de basis van netwerkontwerp toch belangrijk.

## Veelgebruikte termen

| Term | Betekenis |
|---|---|
| **Star** | Meerdere apparaten verbinden met één centraal apparaat. Getekend vormt dat een ster, vandaar "star topology". |
| **Full mesh** | Elk apparaat is verbonden met elk ander apparaat. |
| **Partial mesh** | Sommige apparaten zijn met elkaar verbonden, maar niet alle. |

## 2-tier en 3-tier LAN-architectuur

Het **two-tier LAN-ontwerp** heeft twee hiërarchische lagen:

- **Access layer**
- **Distribution layer**

Dit heet ook een **collapsed core**-ontwerp, omdat de laag ontbreekt die in het three-tier ontwerp wel voorkomt: de **core layer**.

### Access layer

- De laag waar eindhosts op aansluiten (pc's, printers, camera's enzovoort).
- Access-switches hebben meestal veel poorten voor eindhosts.
- **QoS marking** gebeurt hier meestal.
- Beveiligingsfuncties zoals port security en DAI worden hier meestal toegepast.
- Switchpoorten kunnen **PoE** (Power over Ethernet) hebben voor draadloze AP's, IP-telefoons enzovoort.

### Distribution layer

- Aggregeert de verbindingen van de access-switches.
- Is meestal de grens tussen **Layer 2** en **Layer 3**.
- Verbindt met diensten zoals internet, WAN enzovoort.
- Wordt soms de **aggregation layer** genoemd.

```text
          [Distribution]   [Distribution]
              |  \             /  |
              |   \___________/   |
              |   /           \   |
          [Access] [Access] [Access] [Access]
            hosts   hosts    hosts    hosts
```

## Three-tier campus LAN-ontwerp

- In grote netwerken met veel distribution-switches (bijvoorbeeld in aparte gebouwen) groeit het aantal benodigde verbindingen tussen de distribution-switches snel.
- Om grote LAN's te kunnen schalen voeg je een **core layer** toe.
- Cisco raadt aan een core layer toe te voegen als er meer dan **drie** distribution-lagen (distribution-switches) op één locatie zijn.

Het **three-tier LAN-ontwerp** heeft drie lagen: access, distribution en core.

**Core layer:**

- Verbindt de distribution-lagen met elkaar in grote LAN's.
- De focus ligt op **snelheid** ("fast transport").
- CPU-intensieve bewerkingen, zoals security en QoS marking/classification, moet je op deze laag vermijden.
- Alle verbindingen zijn **Layer 3**. Geen spanning-tree!
- Moet de connectiviteit in het hele LAN in stand houden, ook als apparaten uitvallen.

```text
            [Core]----[Core]
           /  |  \   /  |  \
  [Distr.] [Distr.] [Distr.] [Distr.]
     |  \   / |       |  \   / |
  [Access] [Access] [Access] [Access]
```

## Spine-leaf architectuur (datacenter)

- Cisco ACI (Application Centric Infrastructure) gebruikt deze architectuur.
- **Datacenters** zijn speciale ruimten of gebouwen voor het opslaan van computersystemen, zoals servers en netwerkapparaten.
- Traditionele datacenters gebruikten een three-tier architectuur (access, distribution, core), zoals hierboven beschreven.
- Dat werkte goed toen het meeste verkeer in het datacenter **north-south** was (van en naar buiten het datacenter).
- Door de komst van virtuele servers worden applicaties vaak gedistribueerd uitgerold (over meerdere fysieke servers), waardoor het **east-west** verkeer (tussen servers onderling) toeneemt.
- De traditionele three-tier architectuur gaf bottlenecks in de bandbreedte en variatie in de latency tussen servers, afhankelijk van het pad dat het verkeer neemt.
- Als oplossing is de **spine-leaf architectuur** (ook **Clos-architectuur**) populair geworden in datacenters.

### Regels voor spine-leaf

- Elke **leaf**-switch is verbonden met elke **spine**-switch.
- Elke spine-switch is verbonden met elke leaf-switch.
- Leaf-switches maken **geen** verbinding met andere leaf-switches.
- Spine-switches maken **geen** verbinding met andere spine-switches.
- Eindhosts (servers enzovoort) sluiten **alleen** aan op leaf-switches.

```text
      [Spine1]   [Spine2]   [Spine3]
       / | \      / | \      / | \
      /  |  \____/__|__\____/  |  \
  [Leaf1]  [Leaf2]  [Leaf3]  [Leaf4]
   server   server   server   server
```

- Het pad van het verkeer wordt willekeurig gekozen om de belasting over de spine-switches te verdelen.
- Elke server staat op hetzelfde aantal "hops" van elke andere server (behalve servers op dezelfde leaf). Dat geeft **consistente latency** voor east-west verkeer.

## SOHO (Small Office / Home Office)

- **SOHO** is het kantoor van een klein bedrijf, of een klein thuiskantoor met weinig apparaten.
- Het hoeft geen echt "kantoor" thuis te zijn: heeft je huis een netwerk met internetverbinding, dan geldt het als SOHO-netwerk.
- SOHO-netwerken hebben geen complexe eisen, dus alle netwerkfuncties worden meestal door **één apparaat** geleverd, vaak "home router" of "wireless router" genoemd.
- Dat ene apparaat kan dienen als:
  - router
  - switch
  - firewall
  - wireless access point
  - modem

## Onthoud

- Star is één centraal apparaat, full mesh is alles met alles, partial mesh is een deel.
- Two-tier (collapsed core) heeft access en distribution. Three-tier voegt een core toe.
- Access layer is voor eindhosts, QoS marking, security en PoE. Distribution aggregeert en is de L2/L3-grens.
- Core is snel, volledig Layer 3, zonder spanning-tree en zonder CPU-intensieve functies. Cisco adviseert een core bij meer dan drie distribution-lagen op één locatie.
- Spine-leaf (Clos) is voor datacenters met veel east-west verkeer: alle leaf's met alle spine's, hosts alleen op leaf's.
- SOHO gebruikt vaak één apparaat voor router, switch, firewall, AP en modem.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 52: LAN-architecturen, uitleg](https://www.youtube.com/watch?v=PvyEcLhmNBk)
- [Dag 52: lab, STP en FHRP-synchronisatie](https://www.youtube.com/watch?v=BgIEhyoETgU)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
