---
id: ccna-notitie-rootguard
title: Root Guard (STP Toolkit)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Leer hoe Root Guard voorkomt dat switches buiten je beheer de Root Bridge overnemen, hoe de Root Inconsistent-state werkt en hoe een poort zich herstelt.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [Root Guard, Root Bridge, Superior BPDU, STP]
tags: [ccna, cursusnotities, rootguard, root-guard, stp, spanning-tree, bpdu, root-bridge, root-inconsistent]
wp: [B1-K2-W1]
related: [ccna-notitie-bpduguard-bpdu-filter, ccna-notitie-loopguard, ccna-notitie-spanning-tree-protocol-part1, ccna-notitie-spanning-tree-protocol-part2]
rights: Privileged EXEC (enable) en globale configuratiemodus
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Root Guard voorkomt dat een poort een Root Port wordt. Als de poort een superior BPDU ontvangt, wordt hij uitgeschakeld. Zo dwing je af dat de huidige Root Bridge de Root Bridge blijft.

## Plaatsing van de Root Bridge

In het voorbeeld is SW1 de Root Bridge en lopen de verkeersstromen van het rode en blauwe VLAN optimaal. STP voorkomt loops door een Root Bridge te kiezen en ervoor te zorgen dat elke andere switch maar **één geldig pad** naar de Root Bridge heeft.

Je kiest de Root Bridge niet willekeurig. Overweeg:

- Optimale verkeersstroom
  - minimale latency
  - minimale congestie
- Stabiliteit en betrouwbaarheid

Wat gebeurt er als SW3 de Root Bridge wordt? Verkeer uit het rode subnet moet dan eerst via SW3, daarna via SW1, voordat het de gateway-router bereikt. Dit is niet ontworpen voor een optimale verkeersstroom. Het kan congestie veroorzaken op de SW3-SW1-link doordat beide VLAN's hun frames over die verbinding sturen.

## Root Guard: het probleem

Binnen je eigen LAN beheer je de Root Bridge eenvoudig door de priority op 0 te zetten. Soms koppel je je LAN echter aan switches buiten je directe controle, bijvoorbeeld:

- Een Service Provider die **Metro Ethernet** aanbiedt aan klanten. Dit wordt vaak gebruikt om locaties binnen een MAN (Metropolitan Area Network) te verbinden.

Ook als je de priority van je Root Bridge op 0 zet, kan een andere switch met een lager MAC-adres die rol overnemen.

```text
Service Provider:   SW1 (Root)
                    /   \
                  SW2   SW3
                    \   /
Klant:               SW6  (priority 0 en laagste MAC-adres)
```

Zonder beveiliging accepteren SW1, SW2 en SW3 SW6 als Root Bridge. Dat beïnvloedt de STP-topologie van de service provider: frames van SW3 naar SW1 moeten een omweg maken via het LAN van de klant.

Root Guard beschermt je STP-topologie door te voorkomen dat je switches **superior BPDU's** accepteren van switches buiten je beheer.

- **Superior BPDU** = een BPDU die in het STP-algoritme beter is (bijvoorbeeld omdat hij een betere Root Bridge ID claimt).

## Root Guard: de oplossing

Wil je dat de Root Bridge in jouw LAN blijft, configureer dan Root Guard op de poorten die naar switches buiten je beheer verbinden (in het voorbeeld SW2 G0/2 en SW3 G0/2).

```cisco
SW2(config)# interface g0/2
SW2(config-if)# spanning-tree guard root
```

- Er is **geen** commando om Root Guard standaard vanuit de globale configuratiemodus in te schakelen.

Ontvangt een Root Guard-poort een superior BPDU, dan gaat hij in de state **Broken** (Root Inconsistent), waardoor hij feitelijk is uitgeschakeld:

- De poort kan geen dataframes doorsturen en gooit ontvangen frames weg.
- SW1, SW2 en SW3 accepteren SW6 niet als Root Bridge.

### Herstel

Om een door Root Guard uitgeschakelde poort weer te laten werken, moet je het probleem oplossen dat de poort uitschakelde:

- De poort moet stoppen met het ontvangen van superior BPDU's.
- Vraag de klant de priority-waarde van zijn switch te verhogen.

Zodra de superior BPDU's die SW2 G0/2 en SW3 G0/2 ontvingen verlopen (aging out), worden de poorten automatisch weer ingeschakeld.

- De Max Age van een BPDU is standaard 20 seconden.

## Root Guard: CLI-demonstratie

De switch SW6 van de klant heeft de laagste priority en het laagste MAC-adres en blijft superior BPDU's sturen. Omdat de switches van de service provider Root Guard gebruiken, worden de G0/2-poorten van SW2 en SW3 Broken (Root Inconsistent).

Dit controleer je met:

```cisco
SW2# show spanning-tree
SW2# show spanning-tree inconsistentports
```

Typische weergave van de poortstatus in de uitvoer:

```text
Interface        Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- --------------------------------
Gi0/2            Desg BKN*4         128.2    P2p *ROOT_Inc
```

Door de klant te vragen de priority van zijn Root Bridge (SW6) te verhogen, los je het onderliggende probleem op. De melding Broken (Root Inconsistent) verdwijnt. Zodra de netwerktopologie opnieuw convergeert, is SW1 weer de Root Bridge en gaan de G0/2-poorten van SW2 en SW3 terug naar de Forwarding-state.

> [!LET OP] Configureer Root Guard niet altijd op elke poort die met een ander netwerk verbindt. De klant-switches die met de service provider verbinden, moeten bijvoorbeeld geen Root Guard gebruiken. De poorten zouden dan worden uitgeschakeld, waardoor die links geblokkeerd zijn en de verbinding met de service provider nutteloos wordt.

## Onthoud

- Kies de Root Bridge op basis van optimale verkeersstroom (minimale latency en congestie) en stabiliteit.
- Binnen je eigen LAN stuur je de Root Bridge met priority 0. Bij switches buiten je beheer (bijvoorbeeld service provider en klant) is dat niet genoeg.
- Root Guard weigert **superior BPDU's** van switches buiten je beheer.
- Inschakelen per poort met `spanning-tree guard root`. Er is geen default-commando in de globale configuratiemodus.
- Ontvangt de poort een superior BPDU, dan wordt hij **Broken (BKN) / Root Inconsistent (ROOT_Inc)**.
- Stopt de poort met het ontvangen van superior BPDU's, dan herstelt hij automatisch.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 21: Root Guard (STP Toolkit), uitleg](https://www.youtube.com/watch?v=2XE_PgkvSic)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
