---
id: ccna-notitie-ethernet-lan-switching-part1
title: Ethernet LAN-switching deel 1 - frame, MAC-adres en MAC-adrestabel
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe een Ethernet-frame is opgebouwd, wat een MAC-adres is en hoe een switch zijn MAC-adrestabel opbouwt en frames doorstuurt of flooded.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [Ethernet frame, MAC-adres, MAC-adrestabel, FCS]
tags: [ccna, cursusnotities, Ethernet, frame, MAC address, MAC-adrestabel, flooding, FCS, switch, unicast]
wp: [B1-K2-W1]
related: [ccna-notitie-ethernet-lan-switching-part2, ccna-notitie-osi-model-tcpsuite, ccna-notitie-network-devices, ccna-notitie-switch-interfaces]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Een **LAN** is een netwerk binnen een relatief klein gebied. Routers verbinden aparte LAN's met elkaar. Binnen een LAN schakelen switches **Ethernet-frames**. Hier zie je hoe zo'n frame eruitziet en hoe een switch bepaalt waar een frame heen moet.

## Het Ethernet-frame

Een Ethernet-frame heeft deze opbouw:

```text
Ethernet Header --- PACKET --- Ethernet Trailer
```

De Ethernet-header bevat 5 velden:

| Veld | Lengte |
| --- | --- |
| Preamble | 7 bytes |
| SFD | 1 byte |
| Destination | 6 bytes |
| Source | 6 bytes |
| Type | 2 bytes |

### Preamble

- Lengte: 7 bytes (56 bits).
- Afwisselend 1'en en 0'en: `10101010` zeven keer.
- Laat apparaten hun ontvangerklok synchroniseren.

### SFD

- SFD staat voor Start Frame Delimiter.
- Lengte: 1 byte (8 bits), waarde `10101011`.
- Markeert het einde van de preamble en het begin van de rest van het frame.

### Destination en Source

- Dit zijn Layer 2-adressen.
- Ze geven aan welke apparaten het frame verzenden en ontvangen.
- **MAC** staat voor Media Access Control: een 6 bytes (48 bits) adres van het fysieke apparaat.

### Type/Length

- Een veld van 2 bytes (16 bits).
- Een waarde van **1500 of lager** geeft de **lengte** van het ingekapselde packet aan (in bytes).
- Een waarde van **1536 of hoger** geeft het **type** van het ingekapselde packet aan. De lengte wordt dan op andere wijze bepaald.
- IPv4 = 0x0800 (hexadecimaal) = 2048 decimaal.
- IPv6 = 0x86DD (hexadecimaal) = 34525 decimaal.
- Het gaat om het Layer 3-protocol in het ingekapselde packet. Dat is bijna altijd Internet Protocol (IP) versie 4 of 6.

### De Ethernet-trailer: FCS

- FCS staat voor Frame Check Sequence.
- Lengte: 4 bytes (32 bits).
- Detecteert beschadigde data door een **CRC**-algoritme (Cyclic Redundancy Check) over de ontvangen data te draaien.

### Totale grootte

Header en trailer samen (inclusief preamble en SFD) zijn 26 bytes.

## MAC-adres

- Een fysiek adres van 6 bytes (48 bits), toegewezen aan het apparaat tijdens de productie.
- Ook wel **Burned-In Address** (BIA) genoemd.
- Wereldwijd uniek.
- De eerste 3 bytes zijn de **OUI** (Organizationally Unique Identifier), toegewezen aan het bedrijf dat het apparaat maakt.
- De laatste 3 bytes zijn uniek voor het apparaat zelf.
- Geschreven als 12 hexadecimale tekens.

Voorbeeld:

```text
E8:BA:70 // 11:28:74
OUI      // Uniek apparaat-ID
```

### Hexadecimaal

Hexadecimaal gebruikt 16 tekens: de cijfers 0 tot en met 9 en de letters A tot en met F.

| Hex | A | B | C | D | E | F |
| --- | --- | --- | --- | --- | --- | --- |
| Decimaal | 10 | 11 | 12 | 13 | 14 | 15 |

Elk hex-teken staat voor 4 bits. Twaalf hex-tekens zijn dus 48 bits.

## Interfacenamen

Namen als F0/1, F0/2, F0/3 enzovoort: de **F** staat voor "Fast Ethernet", dus interfaces van 100 Mbps.

## MAC-adrestabel

Elke switch bewaart een **dynamisch geleerde MAC-adrestabel**. Die bouwt hij op met het **source MAC-adres** van de frames die hij ontvangt.

- Kent de switch het **destination MAC-adres** van een frame niet (**unknown unicast frame**), dan moet hij het frame **flooden**: het frame naar al zijn interfaces sturen, behalve de interface waarop hij het ontving.
- Staat het MAC-adres wel in de MAC-adrestabel (**known unicast frame**), dan stuurt de switch het frame gewoon door naar de juiste interface.

> [!INFO] Dynamische MAC-adressen worden na 5 minuten inactiviteit uit de MAC-adrestabel verwijderd.

## Onthoud

- Een Ethernet-frame heeft een header (Preamble 7, SFD 1, Destination 6, Source 6, Type 2 bytes), een packet en een trailer (FCS, 4 bytes).
- Type/Length: 1500 of lager is lengte, 1536 of hoger is type. IPv4 is 0x0800, IPv6 is 0x86DD.
- Een MAC-adres is 48 bits, wereldwijd uniek en bestaat uit OUI (eerste 3 bytes) en apparaat-ID (laatste 3 bytes).
- Een switch leert MAC-adressen via het source-adres. Unknown unicast wordt geflooded, known unicast wordt gericht doorgestuurd.
- Dynamische entries verlopen na 5 minuten inactiviteit.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 5: Ethernet LAN-switching (deel 1), uitleg](https://www.youtube.com/watch?v=u2n762WG0Vo)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
