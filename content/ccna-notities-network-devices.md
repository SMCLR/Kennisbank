---
id: ccna-notitie-network-devices
title: Netwerkapparaten - clients, servers, switches, routers en firewalls
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert wat een netwerk is, het verschil tussen client en server, en welke rol switches, routers en firewalls spelen in een netwerk.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [switch, router, firewall, client-server, LAN]
tags: [ccna, cursusnotities, netwerkapparaten, network devices, switch, router, firewall, client, server, LAN]
wp: [B1-K2-W1]
related: [ccna-notitie-interfaces-and-cables, ccna-notitie-osi-model-tcpsuite, ccna-notitie-ethernet-lan-switching-part1]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Dit is de eerste stap in de CCNA-stof. Je leert wat een computernetwerk is en welke apparaten je er in tegenkomt. De belangrijkste zijn de switch, de router en de firewall.

## Wat is een netwerk?

Een computernetwerk is een digitaal telecommunicatienetwerk waarmee **nodes** (apparaten) **resources** (bronnen) met elkaar kunnen delen.

### Client en server

- Een **client** is een apparaat dat een service gebruikt die door een server beschikbaar wordt gesteld.
- Een **server** is een apparaat dat functies of services levert aan clients.

> [!INFO] Hetzelfde apparaat kan in de ene situatie client zijn en in een andere situatie server. Een voorbeeld is een peer-to-peer-netwerk.

## Switches (Layer 2)

Een switch werkt op Layer 2 van het OSI-model.

- Een switch zorgt voor connectiviteit tussen hosts binnen hetzelfde **LAN** (Local Area Network).
- Een switch heeft veel netwerkinterfaces (poorten) waar end hosts op aansluiten.
- Een switch biedt **geen** connectiviteit tussen verschillende LAN's of via het internet.

## Routers (Layer 3)

Een router werkt op Layer 3.

- Een router heeft minder netwerkinterfaces dan een switch.
- Een router verbindt LAN's **met elkaar** (connectiviteit tussen LAN's).
- Een router stuurt data over het internet.

## Firewalls (Layer 3, 4 en 7)

Een firewall kan op Layer 3, 4 en 7 werken.

- Firewalls zijn gespecialiseerde hardware voor netwerkbeveiliging. Ze controleren het verkeer dat je netwerk binnenkomt en verlaat.
- Een firewall kan "binnen" of "buiten" het netwerk staan.
- Een firewall bewaakt en regelt het netwerkverkeer op basis van ingestelde regels.
- Een firewall heet een **Next-Generation Firewall** als hij modernere en geavanceerdere filtermogelijkheden heeft.
- **Host-based firewalls** zijn softwaretoepassingen die het verkeer van en naar één host (bijvoorbeeld een pc) filteren.

## Vergelijking

| Apparaat | OSI-laag | Taak |
| --- | --- | --- |
| Switch | Layer 2 | Hosts in hetzelfde LAN verbinden, veel poorten |
| Router | Layer 3 | LAN's onderling verbinden en data over het internet sturen, minder poorten |
| Firewall | Layer 3, 4 en 7 | Verkeer filteren op basis van regels |

## Onthoud

- Een netwerk laat nodes resources delen.
- Een client gebruikt een service, een server levert die service. Een apparaat kan beide rollen hebben.
- Switch (Layer 2) verbindt hosts binnen één LAN, met veel poorten.
- Router (Layer 3) verbindt LAN's en gaat het internet op, met minder poorten.
- Firewall controleert verkeer op basis van regels. Een Next-Generation Firewall filtert geavanceerder. Een host-based firewall draait als software op één host.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 1: Netwerkapparaten, uitleg](https://www.youtube.com/watch?v=H8W9oMNSuwo)
- [Dag 1: lab, introductie tot de lab-simulator](https://www.youtube.com/watch?v=a1Im6GYaSno)
- [Dag 1: Anki-flashcards bij dag 1](https://www.youtube.com/watch?v=6Atw8oMtVTA)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
