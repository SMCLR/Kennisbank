---
id: ccna-notitie-loopguard
title: Loop Guard (STP Toolkit)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Leer hoe Loop Guard layer 2 loops voorkomt bij unidirectionele links, hoe je het per poort of standaard inschakelt en waarom het niet samengaat met Root Guard.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [Loop Guard, Unidirectionele link, BPDU, STP]
tags: [ccna, cursusnotities, loopguard, loop-guard, stp, spanning-tree, unidirectional-link, bpdu, loop-inconsistent]
wp: [B1-K2-W1]
related: [ccna-notitie-rootguard, ccna-notitie-bpduguard-bpdu-filter, ccna-notitie-spanning-tree-protocol-part1, ccna-notitie-spanning-tree-protocol-part2]
rights: Privileged EXEC (enable) en globale configuratiemodus
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Loop Guard beschermt het netwerk tegen loops. Als een poort onverwacht geen BPDU's meer ontvangt, blokkeert Loop Guard de poort, zodat die niet ten onrechte in de Forwarding-state terechtkomt.

## Unidirectionele links

Een **unidirectionele link** is een netwerkverbinding waarover data maar in één richting stroomt. Bijvoorbeeld: SW1 kan frames naar SW2 sturen, maar SW2 kan geen frames naar SW1 sturen.

Unidirectionele links worden meestal veroorzaakt door Layer 1 (fysieke) problemen:

- Beschadigde kabels
- Defecte connectors of transceivers (bijvoorbeeld SFP-modules)

Ze komen vaker voor bij glasvezelkabels dan bij koper-UTP:

- Een glasvezelverbinding gebruikt doorgaans twee aparte vezels. Is één vezel beschadigd, dan kan de datastroom in één richting wegvallen terwijl de andere richting gewoon werkt.
- Glasvezel is gevoeliger voor fysieke schade dan koper-UTP.

Een glasvezelinterface is alleen **Up/Up** als beide vezels zijn aangesloten en werken. Is er een fysiek probleem met een van de vezels, dan *horen* de apparaten dat te detecteren en hun interfaces uit te schakelen. Detecteren ze het probleem niet, dan ontstaat een unidirectionele link.

```text
SW1 ----------------> SW2     (werkt)
SW1 <------X--------- SW2     (vezel defect, interface blijft toch Up/Up)
```

## Loop Guard: het probleem

BPDU's ontstaan bij de Root Bridge en worden doorgestuurd via Designated poorten.

In het voorbeeld is SW3 G0/1 een **Non-Designated** (blokkerende) poort, omdat hij superior BPDU's van SW2 ontvangt (SW2 heeft dus een betere Root Cost of Bridge ID).

```text
        SW1 (Root)
        /       \
      SW2 ------ SW3
            ^
            SW3 G0/1 is Non-Designated (blocking)
```

Wat gebeurt er als de SW2-SW3-link unidirectioneel wordt en de BPDU's van SW2 SW3 niet meer bereiken?

- SW3 G0/1 wordt een **Designated** poort en begint BPDU's te versturen.
- De BPDU's van SW3 zijn inferieur aan die van SW2, dus SW2 negeert ze gewoon.
- SW2 G0/1 en SW3 G0/1 staan dan allebei in de Forwarding-state.
- Gevolg: een **SW1-SW3-SW2 loop**!

## Loop Guard: de oplossing

Als de Max Age-timer van een Loop Guard-poort tot 0 aftelt, wordt de poort niet Designated en gaat hij niet naar Forwarding. In plaats daarvan komt hij in de state **Broken** (Loop Inconsistent). Net als bij de Broken-state door een Root Guard-overtreding blokkeert dit de poort.

> [!INFO] In beide gevallen blijft de poort **Up/Up**, maar STP blokkeert hem.

Begint de gebroken poort weer BPDU's te ontvangen, dan wordt hij automatisch weer ingeschakeld.

Loop Guard schakel je op twee manieren in:

| Methode | Commando | Opmerking |
|---|---|---|
| Per poort | `spanning-tree guard loop` (interface-modus) | Alleen op die poort |
| Default | `spanning-tree loopguard default` (globale modus) | Geldt voor **alle poorten**. Gebruik `spanning-tree guard none` op een specifieke poort om het uit te schakelen. |

```cisco
SW3(config)# interface g0/1
SW3(config-if)# spanning-tree guard loop

SW3(config)# spanning-tree loopguard default

SW3(config)# interface g0/2
SW3(config-if)# spanning-tree guard none
```

> [!TIP] Schakel Loop Guard in op Root Ports en Non-Designated poorten (poorten die BPDU's horen te ontvangen).

## Loop Guard: CLI-demonstratie

Controleer de configuratie met `show spanning-tree`, `show spanning-tree summary` en `show spanning-tree interface`.

```cisco
SW3# show spanning-tree summary
SW3# show spanning-tree interface g0/1 detail
SW3# show spanning-tree inconsistentports
```

Werkwijze in de demonstratie:

1. Schakel Loop Guard in met de methode "per poort" (`spanning-tree guard loop`) en met de methode "default" (`spanning-tree loopguard default`). Beide tonen Loop Guard als actief.
2. Stel dat de link SW2-SW3 unidirectioneel wordt. SW3 G0/1 ontvangt geen BPDU's meer en gaat naar **Broken (Loop Inconsistent)** in plaats van Designated te worden en een loop te veroorzaken.
3. Iemand repareert de kabel en de verbinding komt terug. SW3 G0/1 ontvangt weer BPDU's.
4. Loop Guard schakelt de poort weer in en SW3 G0/1 keert terug naar Non-Designated / Blocking.

## Loop Guard en Root Guard

Loop Guard en Root Guard sluiten elkaar uit (mutually exclusive). Ze kunnen niet tegelijk op dezelfde poort aan staan.

- **Root Guard** moet voorkomen dat **Designated poorten** **Root Ports** worden.
- **Loop Guard** moet voorkomen dat **Non-Designated of Root Ports** **Designated poorten** worden.

Gedrag bij conflicterende configuratie:

- Is Loop Guard op een poort ingesteld (`spanning-tree guard loop`) en configureer je daarna Root Guard (`spanning-tree guard root`), dan wordt Loop Guard op die poort uitgeschakeld, en omgekeerd.
- Is Loop Guard standaard ingeschakeld (`spanning-tree loopguard default`) en configureer je daarna Root Guard op een poort, dan wordt Loop Guard op die poort uitgeschakeld.
- De meest **specifieke** configuratie (interface in plaats van globaal) wint.

## Onthoud

- Loop Guard blokkeert een poort die onverwacht stopt met het ontvangen van BPDU's. Oorzaken zijn bijvoorbeeld een softwarebug waardoor een switch geen BPDU's meer verstuurt, of een hardwareprobleem dat een unidirectionele link veroorzaakt.
- Een unidirectionele link (data in maar één richting) wordt meestal veroorzaakt door Layer 1 problemen op glasvezel. Als de apparaten dit niet detecteren en hun interfaces niet uitschakelen, ontstaat de unidirectionele link.
- Een Root of Non-Designated poort die geen BPDU's meer ontvangt, wordt Designated en kan een Layer 2 loop veroorzaken.
- Een Loop Guard-poort die geen BPDU's meer ontvangt, gaat naar **Broken (Loop Inconsistent)**. Ontvangt hij weer BPDU's, dan herstelt hij automatisch.
- Inschakelen per poort met `spanning-tree guard loop` of voor alle poorten met `spanning-tree loopguard default`. Uitschakelen op een specifieke poort met `spanning-tree guard none`.
- Loop Guard en Root Guard sluiten elkaar uit: de meest specifiek ingestelde functie schakelt de andere op die poort uit.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 21: Loop Guard (STP Toolkit), uitleg](https://www.youtube.com/watch?v=uJ5_Klha0ig)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
