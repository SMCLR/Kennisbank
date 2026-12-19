---
id: ccna-notitie-rapid-spanning-tree-protocol
title: Rapid Spanning Tree Protocol (RSTP) - snellere convergentie en nieuwe poortrollen
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe RSTP (802.1w) verschilt van klassieke STP, met andere poortkosten, discarding state, alternate en backup ports, snellere BPDU-verwerking en link types.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gevorderd
tech: [RSTP, 802.1w, Rapid PVST+, alternate port, link type]
tags: [ccna, cursusnotities, rstp, rapid spanning tree, 802.1w, rapid pvst+, alternate port, backup port, uplinkfast, backbonefast]
wp: [B1-K2-W1]
related: [ccna-notitie-spanning-tree-protocol-part1, ccna-notitie-spanning-tree-protocol-part2, ccna-notitie-portfast, ccna-notitie-etherchannel]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Klassieke STP (802.1D) is traag; een poort kan 30 seconden of langer nodig hebben om te gaan forwarden. Rapid Spanning Tree Protocol (RSTP, IEEE 802.1w) lost dat op met een handshake tussen switches. Dit deel behandelt de overeenkomsten en verschillen met STP.

## Vergelijking van STP-versies (standaard versus Cisco)

| Versie | Standaard | Cisco-variant |
|--------|-----------|---------------|
| STP | IEEE 802.1D | PVST+ (Per-VLAN Spanning Tree Plus) |
| RSTP | IEEE 802.1w | Rapid PVST+ |
| MSTP | IEEE 802.1s | MSTP (Cisco-implementatie) |

Voor de meeste toepassingen zijn we alleen geïnteresseerd in 802.1w. MSTP (802.1s) is nuttiger voor ZEER grote netwerken.

## Wat is Rapid Per-VLAN Spanning Tree Plus?

> RSTP is geen op tijd gebaseerd spanning tree-algoritme zoals 802.1D. RSTP biedt daardoor een verbetering ten opzichte van de 30 seconden of meer die 802.1D nodig heeft om een link naar forwarding te brengen. Het hart van het protocol is een nieuw bridge-naar-bridge handshake-mechanisme, waardoor poorten direct naar forwarding kunnen gaan.

## Overeenkomsten tussen STP en RSTP

- RSTP heeft hetzelfde doel als STP: specifieke poorten blokkeren om Layer 2 loops te voorkomen.
- RSTP kiest een root bridge met dezelfde regels als STP.
- RSTP kiest root ports met dezelfde regels als STP.
- RSTP kiest designated ports met dezelfde regels als STP.

## Verschillen tussen STP en RSTP

### Poortkosten

RSTP gebruikt andere (veel hogere) standaardkosten dan STP.

| Snelheid | STP cost | RSTP cost |
|----------|----------|-----------|
| 10 Mbps | 100 | 2.000.000 |
| 100 Mbps | 19 | 200.000 |
| 1 Gbps | 4 | 20.000 |
| 10 Gbps | 2 | 2.000 |
| 100 Gbps | | 200 |
| 1 Tbps | | 20 |

> [!TIP] Leer de poortkosten van STP en RSTP uit je hoofd.

### RSTP-poortstatussen

| STP-status | RSTP-status |
|------------|-------------|
| Disabled | Discarding |
| Blocking | Discarding |
| Listening | Discarding |
| Learning | Learning |
| Forwarding | Forwarding |

- Als een poort administratief is uitgeschakeld (commando `shutdown`), staat hij in de **discarding** state.
- Als een poort is ingeschakeld maar verkeer blokkeert om Layer 2 loops te voorkomen, staat hij ook in de **discarding** state.

## RSTP-rollen

- De **root port**-rol blijft ongewijzigd in RSTP.
  - De poort die het dichtst bij de root bridge ligt, wordt de root port van de switch.
  - De root bridge is de enige switch zonder root port.
- De **designated port**-rol blijft ongewijzigd in RSTP.
  - De poort op een segment (collision domain) die de beste BPDU stuurt, is de designated port van dat segment (maar één per segment).
- De **non-designated port**-rol is in RSTP gesplitst in twee aparte rollen:
  - de **alternate port**-rol
  - de **backup port**-rol

### RSTP - alternate port

- De alternate port is een discarding poort die een superieure BPDU van een andere switch ontvangt.
- Dit is hetzelfde als de blocking poorten in klassieke STP.
- Een alternate port (in de cursus met "A" aangeduid) fungeert als back-up voor de root port.
- Als de root port uitvalt, kan de switch zijn beste alternate port direct naar forwarding zetten.

> [!INFO] Deze directe overgang naar forwarding werkt als een klassieke optionele STP-functie die **UplinkFast** heet. Omdat het in RSTP is ingebouwd, hoef je UplinkFast niet te activeren bij RSTP/Rapid PVST+.

Nog een optionele STP-functie die in RSTP is ingebouwd is **BackboneFast**.

- BackboneFast laat een switch (in het voorbeeld SW3) de max age timers op zijn interface laten verlopen en de superieure BPDU's snel doorsturen naar SW2.
- Deze functionaliteit is in RSTP ingebouwd en hoeft dus niet te worden geconfigureerd.

#### UplinkFast en BackboneFast (samenvatting)

- **UplinkFast** en **BackboneFast** zijn twee optionele functies in klassieke STP. Ze moeten op de switch worden geconfigureerd (niet nodig te kennen voor de CCNA-certificering).
- Beide functies zijn in RSTP ingebouwd, dus je hoeft ze niet te configureren. Ze werken standaard.
- Je hoeft ze niet in detail te begrijpen. Ken hun namen en hun basisdoel: blocking/discarding poorten snel naar forwarding laten gaan.

### RSTP - backup port

- De backup port is een discarding poort die een superieure BPDU ontvangt van een andere interface op **dezelfde switch**.
- Dit gebeurt alleen als twee interfaces zijn verbonden met hetzelfde collision domain (via een hub).
- Hubs worden niet gebruikt in moderne netwerken, dus je komt waarschijnlijk geen backup port tegen.
- Hij fungeert als back-up voor een designated port.

> [!TIP] De interface met de LAAGSTE Port ID wordt als designated port gekozen en de andere wordt de backup port.

Oefenvragen uit de cursus: welke switch wordt de root bridge, en wat zijn de rollen van de overige poorten? (Zie de oefening onderaan.)

> [!INFO] Rapid STP is compatibel met klassieke STP. De interface(s) op de RSTP-switch die zijn verbonden met een klassieke STP-switch werken in klassieke STP-modus (timers, blocking, listening, learning, forwarding, enzovoort).

## Rapid STP BPDU

Vergelijking van de klassieke STP-BPDU en de Rapid STP-BPDU:

| Veld | Klassieke STP-BPDU | Rapid STP-BPDU |
|------|--------------------|----------------|
| Protocol Version Identifier | Spanning Tree (0) | Rapid Spanning Tree (2) |
| BPDU Type | Configuration (0x00) | Rapid/Configuration (0x02) |
| BPDU flags | 0x00 | 0x3c |

- In klassieke STP genereerde alleen de root bridge BPDU's en stuurden andere switches de ontvangen BPDU's alleen door.
- In Rapid STP genereren ALLE switches hun eigen BPDU's en sturen ze die uit hun designated ports.

### Rapid Spanning Tree Protocol - timing

- ALLE switches die Rapid STP draaien sturen hun eigen BPDU's elke "hello" time (2 seconden).
- Switches laten de BPDU-informatie veel sneller "verouderen":
  - In klassieke STP wacht een switch 10 hello-intervallen (20 seconden).
  - In Rapid STP beschouwt een switch een neighbour als verloren als hij 3 BPDU's mist (6 seconden). Hij "flusht" dan ALLE MAC-adressen die op die interface zijn geleerd.

## RSTP link types

RSTP maakt onderscheid tussen drie "link types": **edge**, **point-to-point** en **shared**. In `show spanning-tree` zie je dit als:

```text
<E> = EDGE
<P> = POINT-TO-POINT
<S> = SHARED
```

### Edge ports

- Verbonden met end hosts.
- Omdat er GEEN risico is op een loop, kunnen ze direct naar forwarding zonder het onderhandelingsproces.
- Ze werken als een klassieke STP-poort met PortFast ingeschakeld.

```cisco
SW1(config-if)# spanning-tree portfast
```

### Point-to-point ports

- Verbinden rechtstreeks met een andere switch.
- Ze werken in full-duplex.
- Je hoeft de interface niet als point-to-point te configureren (wordt automatisch gedetecteerd).

```cisco
SW1(config-if)# spanning-tree link-type point-to-point
```

### Shared ports

- Verbinden via een hub met een andere switch (of switches).
- Ze werken in half-duplex.
- Je hoeft de interface niet als shared te configureren (wordt automatisch gedetecteerd).

```cisco
SW1(config-if)# spanning-tree link-type shared
```

## Oefening

Topologie met vier switches (SW1 tot en met SW4), end hosts en hubs.

**SW1**

- Root bridge
- G0/0 - G0/3 = designated

**SW2**

- G0/0 = root port
- G0/1 = designated port
- G0/2 = backup port
- G0/3 = designated port

**SW3**

- G0/0 = designated port
- G0/1 = alternate port
- G0/2 = root port
- G0/3 = designated port

**SW4**

- G0/0 = root
- G0/1 = alternate port
- G0/2 = designated port

**Link types**

| Verbinding | Link type |
|------------|-----------|
| SW1 G0/0 - SW2 G0/0 | Point-to-point |
| SW3 G0/0 - SW4 G0/0 | Point-to-point |
| SW1 G0/1 en G0/2 - SW3 G0/1 en G0/2 | Point-to-point |
| Verbindingen naar alle end hosts | Edge |
| SW4 naar de hub | Shared |
| SW2 naar de hub | Shared |

## Onthoud

- RSTP (802.1w) heeft hetzelfde doel en dezelfde verkiezingsregels als STP, maar convergeert veel sneller via een handshake.
- RSTP gebruikt andere poortkosten (bijvoorbeeld 1 Gbps = 20.000, 10 Gbps = 2.000).
- RSTP heeft maar drie statussen: discarding, learning en forwarding. Uitgeschakelde en blokkerende poorten zijn discarding.
- Non-designated is gesplitst in alternate (back-up voor de root port) en backup (back-up voor een designated port, alleen via een hub).
- UplinkFast en BackboneFast zijn in RSTP ingebouwd.
- In RSTP sturen alle switches hun eigen BPDU's, elke 2 seconden; na 3 gemiste BPDU's (6 seconden) is een neighbour verloren.
- Link types: edge (end hosts, PortFast), point-to-point (full-duplex tussen switches) en shared (half-duplex via een hub).
- RSTP is compatibel met klassieke STP; op de verbinding gebruikt de RSTP-switch dan klassieke STP.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 22: Rapid Spanning Tree Protocol, uitleg](https://www.youtube.com/watch?v=EpazNsLlPps)
- [Dag 22: lab, Rapid STP](https://www.youtube.com/watch?v=YG7r4XHy2JU)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
