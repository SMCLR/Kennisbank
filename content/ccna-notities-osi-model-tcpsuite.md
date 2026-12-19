---
id: ccna-notitie-osi-model-tcpsuite
title: OSI-model en TCP/IP-suite
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert de 7 lagen van het OSI-model, hoe encapsulation en de-encapsulation werken, welke PDU's erbij horen en hoe het TCP/IP-model zich hiertoe verhoudt.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [OSI-model, TCP/IP, encapsulation, PDU]
tags: [ccna, cursusnotities, OSI model, TCP/IP, encapsulation, de-encapsulation, PDU, segment, packet, frame]
wp: [B1-K2-W1]
related: [ccna-notitie-network-devices, ccna-notitie-tcp-model, ccna-notitie-ethernet-lan-switching-part1, ccna-notitie-tcp-and-udp]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Netwerkmodellen geven structuur aan netwerkprotocollen en standaarden. Protocollen zijn logische regels die bepalen hoe netwerkapparaten en software moeten werken. Hier leer je het OSI-model en de TCP/IP-suite.

## Het OSI-model

- OSI staat voor Open Systems Interconnection.
- Het is een conceptueel model dat de functies in een netwerk indeelt en standaardiseert.
- Het is gemaakt door de International Organization for Standardization (ISO).
- De functies zijn verdeeld over 7 lagen. Die lagen werken samen om het netwerk te laten functioneren.

Drie begrippen horen hierbij:

- **Encapsulation**: data beweegt van de bovenste laag naar beneden.
- **De-encapsulation**: data beweegt van de onderste laag naar boven.
- **Same-layer interaction**: interactie tussen dezelfde lagen op verschillende hosts.

> [!TIP] Een ezelsbruggetje helpt om de namen en de volgorde van de lagen te onthouden. Bedenk er zelf een met de beginletters A-P-S-T-N-D-P (van laag 7 naar 1).

### De zeven lagen

```text
7  Application
6  Presentation
5  Session
4  Transport
3  Network
2  Data Link
1  Physical
```

### Layer 7 - Application

- Dichtst bij de eindgebruiker.
- Werkt samen met softwaretoepassingen.
- HTTP en HTTPS zijn Layer 7-protocollen.

Functies van Layer 7:

- Communicatiepartners identificeren.
- Communicatie synchroniseren.

### Layer 6 - Presentation

- Vertaalt data naar het juiste formaat (tussen applicatie- en netwerkformaat) om over het netwerk te versturen.

### Layer 5 - Session

- Regelt de dialogen (sessies) tussen communicerende hosts.
- Zet verbindingen op, beheert ze en beëindigt ze, tussen de lokale en de externe applicatie.

> [!INFO] Netwerkengineers werken meestal niet met de bovenste 3 lagen. Applicatieontwikkelaars werken wel met de bovenste lagen om hun applicaties over netwerken te laten verbinden.

### Layer 4 - Transport

- Segmenteert data en zet het weer in elkaar voor communicatie tussen end hosts.
- Breekt grote hoeveelheden data op in kleinere segmenten. Die zijn makkelijker te versturen en geven minder problemen als er fouten optreden.
- Zorgt voor **host-to-host** (end-to-end) communicatie.

Komt data van Layer 7 tot 5 binnen, dan krijgt het in de Transport-laag een Layer 4-header:

```text
<< DATA + L4 Header >>
```

Dit heet een **SEGMENT**.

### Layer 3 - Network

- Zorgt voor connectiviteit tussen end hosts op verschillende netwerken (buiten het LAN).
- Zorgt voor logische adressering (IP-adressen).
- Kiest het pad tussen bron en bestemming (path selection).
- **Routers** werken op Layer 3.

Komen data en Layer 4-header in de Network-laag aan, dan krijgen ze een Layer 3-header:

```text
<< DATA + L4 Header + L3 Header >>
```

Dit heet een **PACKET**.

### Layer 2 - Data Link

- Zorgt voor **node-to-node**-connectiviteit en data-overdracht (bijvoorbeeld pc naar switch, switch naar router, router naar router).
- Bepaalt hoe data wordt opgemaakt voor verzending over het fysieke medium (bijvoorbeeld koperen UTP-kabels).
- Detecteert en corrigeert (mogelijk) fouten van Layer 1.
- Gebruikt Layer 2-adressering, los van Layer 3-adressering.
- **Switches** werken op Layer 2.

Komt het Layer 3-packet aan, dan worden een Layer 2-trailer en -header toegevoegd:

```text
<< L2 Trailer + DATA + L4 Header + L3 Header + L2 Header >>
```

Dit heet een **FRAME**.

Alle stappen tot aan de verzending heten **encapsulation**. Wanneer het frame bij de ontvanger aankomt, doorloopt het het omgekeerde proces: **de-encapsulation**. De lagen worden eraf gehaald terwijl het frame van Layer 1 naar Layer 7 gaat.

### Layer 1 - Physical

- Beschrijft de fysieke eigenschappen van het medium waarover data tussen apparaten gaat, zoals spanningsniveaus, maximale afstanden, fysieke connectoren en kabelspecificaties.
- Digitale bits worden omgezet in elektrische signalen (bekabeld) of radiosignalen (draadloos).
- Alles over netwerkapparaten, interfaces en kabels hoort bij de Physical-laag.

## PDU's in het OSI-model

Een **PDU** (Protocol Data Unit) is elke stap van het proces, met zijn eigen naam.

| OSI-laag | PDU-naam | Toegevoegde protocoldata |
| --- | --- | --- |
| 7 tot 5 | DATA | Data |
| 4 | SEGMENT | Layer 4-header toegevoegd |
| 3 | PACKET | Layer 3-header toegevoegd |
| 2 | FRAME | Layer 2-trailer en -header toegevoegd |
| 1 | BIT | Verzending van 0'en en 1'en |

```text
<< L2 Trailer + DATA + L4 Header + L3 Header + L2 Header >>
```

## De TCP/IP-suite

- Een conceptueel model en een set communicatieprotocollen die op het internet en andere netwerken worden gebruikt.
- De naam komt van TCP en IP, twee fundamentele protocollen in de suite.
- Ontwikkeld door het Amerikaanse ministerie van Defensie via DARPA (Defense Advanced Research Projects Agency).
- Lijkt qua structuur op het OSI-model, maar heeft minder lagen.
- Dit is het model dat in moderne netwerken echt wordt gebruikt.

De lagen van de TCP/IP-suite naast die van het OSI-model:

| TCP/IP-laag | OSI-lagen |
| --- | --- |
| Application | 7, 6 en 5 (Application, Presentation, Session) |
| Transport | 4 (Transport) |
| Internet | 3 (Network) |
| Network Access | 2 en 1 (Data Link, Physical) |

> [!INFO] Het OSI-model beïnvloedt nog steeds hoe netwerkengineers over netwerken denken en praten.

## Laaginteracties

### Adjacent-layer interactions

Interactie tussen verschillende lagen van het OSI-model op dezelfde host.

Voorbeeld: Layer 5 tot 7 sturen data naar Layer 4, die een Layer 4-header toevoegt (er ontstaat een SEGMENT).

### Same-layer interactions

Interactie tussen dezelfde laag op verschillende hosts. Met dit idee kun je de andere lagen negeren en je richten op de interactie tussen één laag op verschillende apparaten.

Voorbeeld: de Application-laag van de webserver van YouTube en die van de browser op je pc.

## Onthoud

- OSI heeft 7 lagen (Application, Presentation, Session, Transport, Network, Data Link, Physical). TCP/IP heeft minder lagen en wordt in de praktijk gebruikt.
- Encapsulation gaat van boven naar beneden, de-encapsulation van onder naar boven.
- PDU's: Data, Segment (L4), Packet (L3), Frame (L2), Bit (L1).
- Routers werken op Layer 3, switches op Layer 2.
- Adjacent-layer is binnen één host, same-layer is tussen twee hosts.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

In de cursus-afspeellijst staat voor het OSI-model alleen de lab-video. Daarom staan hier ook twee losse Nederlandstalige uitlegvideo's.

- [Dag 3: lab, OSI-model](https://www.youtube.com/watch?v=7nmYoL0t2tU)
- [Volledige uitleg van het OSI-model in het Nederlands (36 min, kanaal I Teach IT)](https://www.youtube.com/watch?v=QnfpKZjvMwY)
- [De OSI-lagen kort uitgelegd in het Nederlands (5 min, kanaal RobWijers)](https://www.youtube.com/watch?v=Gg9ZuF7Sl4o)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
