---
id: ccna-notitie-virtualization-containers
title: Virtualisatie met containers en vergelijking met virtual machines
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert wat containers zijn, hoe een container engine en orchestrator werken en hoe containers zich verhouden tot virtual machines op snelheid, ruimte en isolatie.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [containers, Docker, Kubernetes, hypervisor, virtual machine]
tags: [ccna, cursusnotities, containers, Docker, Kubernetes, virtual machine, hypervisor, virtualisatie, orchestrator]
wp: [B1-K2-W1]
related: [ccna-notitie-virtualizations-and-cloud-part1, ccna-notitie-virtualization-vrf-part3, ccna-notitie-software-defined-networking]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Eerst herhalen we kort hoe virtual machines (VM's) en hypervisors werken. Daarna kijken we naar containers, een lichtere manier om applicaties te isoleren, en vergelijken we containers met VM's.

## Herhaling: virtual machines en hypervisors

- Met **virtual machines (VM's)** draaien meerdere besturingssystemen (OS's) op één fysieke server.
- Een **hypervisor** beheert de hardwarebronnen en verdeelt ze over de VM's.
  - **Type 1 hypervisor** (ook native of bare-metal): draait direct op de hardware.
  - **Type 2 hypervisor** (ook hosted): draait bovenop een host-OS, bijvoorbeeld Windows.
- Type 1 hypervisors worden veel gebruikt in datacenters.
- Type 2 hypervisors worden vooral op persoonlijke apparaten gebruikt, bijvoorbeeld een virtueel netwerklab op je pc met Cisco Modeling Labs (CML).

Meer kenmerken van VM's:

- Het OS in elke VM kan hetzelfde of verschillend zijn (Windows, Linux, macOS enzovoort).
- *Bins / Libs* zijn de softwarebibliotheken en services die de applicaties in een VM nodig hebben.
- Een VM laat zijn app(s) draaien in een geïsoleerde omgeving, gescheiden van de apps in andere VM's.
- VM's zijn eenvoudig te maken, te verwijderen en te verplaatsen. Je kunt een VM makkelijk opslaan en verplaatsen tussen fysieke servers.

## Containers

- Een **container** is een softwarepakket met een applicatie en alle afhankelijkheden (de *Bins/Libs* in het schema) die nodig zijn om die applicatie te laten draaien.
  - Er kunnen meerdere apps in één container draaien, maar zo worden containers meestal niet gebruikt.
- Containers draaien op een **container engine**, bijvoorbeeld Docker Engine.
  - De container engine draait op een host-OS (meestal Linux).
- Containers zijn lichtgewicht (klein) en bevatten alleen de afhankelijkheden die de specifieke app nodig heeft.

```text
Container-opbouw (van onder naar boven)

Hardware
  Host OS (meestal Linux)
    Container engine (bijv. Docker Engine)
      Container 1: App + Bins/Libs
      Container 2: App + Bins/Libs
      Container 3: App + Bins/Libs
```

### Container orchestrator

- Een **container orchestrator** is een softwareplatform dat het uitrollen (deployment), beheren en schalen van containers automatiseert.
  - **Kubernetes** (oorspronkelijk ontworpen door Google) is de populairste container orchestrator.
  - **Docker Swarm** is de orchestratietool van Docker.
- Bij kleine aantallen kun je handmatig werken. Grootschalige systemen (bijvoorbeeld met microservices) kunnen echter duizenden containers nodig hebben.

## Virtual machines versus containers

| Eigenschap | Virtual machines | Containers |
|---|---|---|
| Opstarttijd | Kan minuten duren, want elke VM start een eigen OS | Milliseconden |
| Schijfruimte | Meer (gigabytes) | Heel weinig (megabytes) |
| CPU/RAM | Meer, want elke VM draait een eigen OS | Minder, want het OS wordt gedeeld |
| Portabiliteit | Verplaatsbaar tussen fysieke systemen met dezelfde hypervisor | Nog beter verplaatsbaar: kleiner, sneller opgestart, en Docker-containers draaien op bijna elke containerservice |
| Isolatie | Sterker, want elke VM draait een eigen OS | Zwakker, want alle containers delen hetzelfde OS |

> [!LET OP] Omdat containers hetzelfde OS delen, raken alle containers op dat OS getroffen als het OS crasht.

## Onthoud

- Een VM bevat een volledig eigen OS. Een container deelt het OS van de host en bevat alleen de app plus afhankelijkheden.
- Containers draaien op een container engine (zoals Docker Engine), meestal op Linux.
- Een container orchestrator (Kubernetes, Docker Swarm) automatiseert deployment, beheer en schaling.
- Containers starten in milliseconden en nemen megabytes in beslag. VM's hebben minuten en gigabytes nodig.
- VM's zijn sterker geïsoleerd. Containers zijn lichter en beter portable.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 54: Containers (deel 2), uitleg](https://www.youtube.com/watch?v=K731pAS22Aw)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
