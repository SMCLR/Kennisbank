---
id: ccna-notitie-portfast
title: PortFast (STP Toolkit)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe PortFast switchpoorten naar end hosts direct in de STP Forwarding-state brengt, hoe je het configureert en waarom het niet op switch-naar-switch-links hoort.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [PortFast, STP, Forwarding, Access port]
tags: [ccna, cursusnotities, portfast, stp, spanning tree, forwarding, listening, learning, access port, trunk]
wp: [B1-K2-W1]
related: [ccna-notitie-spanning-tree-protocol-part1, ccna-notitie-spanning-tree-protocol-part2, ccna-notitie-rapid-spanning-tree-protocol, ccna-notitie-bpduguard-bpdu-filter]
rights: Privileged EXEC (enable), global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Als je een computer op een switchpoort aansluit, moet je normaal 30 seconden wachten voordat de poort verkeer doorlaat. PortFast is een onderdeel van de STP Toolkit dat dit wachten voor poorten naar end hosts overslaat.

> [!INFO] PortFast laat switchpoorten die met end hosts verbonden zijn direct in de STP Forwarding-state komen, waarbij Listening en Learning worden overgeslagen.

## Het probleem

Wanneer een end host op een switchpoort wordt aangesloten, wordt de poort **Up/Up**, maar kan nog geen data versturen of ontvangen.

De poort is een **Designated port**, maar heeft 30 seconden nodig voordat hij de **Forwarding**-state bereikt:

- 15 seconden in **Listening**
- 15 seconden in **Learning**

```text
Host aangesloten -> Up/Up -> Listening (15 s) -> Learning (15 s) -> Forwarding
```

Dit geeft een slechte gebruikerservaring:

- De gebruiker weet waarschijnlijk niet eens dat STP bestaat.
- Hij merkt alleen dat "het internet niet werkt" gedurende 30 seconden nadat hij zijn computer aansluit.
- Die wachttijd is onnodig, omdat er tussen een switch en een pc geen risico op een Layer 2-loop bestaat.

## PortFast configureren

Wanneer PortFast op een poort is geconfigureerd, komt de poort direct in de Forwarding-state zodra er een apparaat wordt aangesloten. De Listening- en Learning-states worden overgeslagen en de poort kan meteen data versturen en ontvangen.

Er zijn twee manieren om PortFast te configureren.

### 1. Interface config mode

Dit schakelt PortFast alleen op die ene interface in.

```cisco
SW1(config)# interface g0/1
SW1(config-if)# spanning-tree portfast
```

### 2. Global config mode

Dit schakelt PortFast in op **alle Access-poorten**.

```cisco
SW1(config)# spanning-tree portfast default
```

> [!INFO] Verbindingen tussen switches zijn bijna altijd Trunk-links. Verbindingen naar end hosts zijn bijna altijd Access-links.

## PortFast op Trunk-poorten

De standaard PortFast-commando's schakelen PortFast alleen in op Access-poorten.

```cisco
SW1(config-if)# spanning-tree portfast
SW1(config)# spanning-tree portfast default
```

In sommige gevallen wil je PortFast op een Trunk-poort inschakelen:

- Een poort die verbonden is met een virtualisatieserver met virtuele machines (VM's) in verschillende VLAN's.
- Een poort die verbonden is met een router via router-on-a-stick (ROAS).

Dit kan alleen per poort in interface config mode:

```cisco
SW1(config-if)# spanning-tree portfast trunk
```

## PortFast Edge

Op moderne Cisco-switches voegt het apparaat automatisch het sleutelwoord `edge` toe aan de configuratie als je de commando's uit dit artikel gebruikt.

| Ingevoerd commando | Verschijnt in de running-config als |
|--------------------|--------------------------------------|
| `spanning-tree portfast` | `spanning-tree portfast edge` |
| `spanning-tree portfast trunk` | `spanning-tree portfast edge trunk` |
| `spanning-tree portfast default` | `spanning-tree portfast edge default` |

> [!TIP] Je kunt beide varianten van de commando's gebruiken; het eindresultaat is hetzelfde, want `edge` wordt altijd in de configuratie gezet. `spanning-tree portfast disable` gebruikt het sleutelwoord `edge` niet.

## Samenvatting van de syntaxis

Interface config mode (alleen die interface, alleen actief in Access mode):

```cisco
SW1(config-if)# spanning-tree portfast [edge]
```

Global config mode (alle Access-poorten):

```cisco
SW1(config)# spanning-tree portfast [edge] default
```

PortFast uitschakelen op een specifieke poort (bijvoorbeeld nadat je het globaal hebt ingeschakeld):

```cisco
SW1(config-if)# spanning-tree portfast disable
```

PortFast op een Trunk-poort:

```cisco
SW1(config-if)# spanning-tree portfast [edge] trunk
```

> [!LET OP] Configureer PortFast niet op poorten die met een andere switch verbonden zijn. Dat kan tijdelijke Layer 2-loops veroorzaken.

## Onthoud

- Zonder PortFast duurt het 30 seconden (15 s Listening plus 15 s Learning) voordat een poort naar een host verkeer doorlaat.
- PortFast brengt de poort direct in de Forwarding-state.
- Per interface: `spanning-tree portfast`; globaal voor alle Access-poorten: `spanning-tree portfast default`.
- Op Trunk-poorten (bijvoorbeeld naar een virtualisatieserver of ROAS-router) alleen per poort: `spanning-tree portfast trunk`.
- Moderne switches tonen `edge` in de running-config; `spanning-tree portfast disable` schakelt PortFast uit op een poort.
- Gebruik PortFast niet tussen switches, vanwege het risico op loops.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 21: PortFast (STP Toolkit), uitleg](https://www.youtube.com/watch?v=zqzppl4LOwk)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
