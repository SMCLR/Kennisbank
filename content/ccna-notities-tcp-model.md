---
id: ccna-notitie-tcp-model
title: Hoe het TCP/IP-model echt werkt
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert wat protocollen en standaarden zijn, hoe het TCP/IP-model met vijf lagen werkt en hoe encapsulation, PDU's en laaginteractie samenhangen.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [TCP/IP, OSI, encapsulation, PDU]
tags: [ccna, cursusnotities, tcp/ip, osi model, encapsulation, decapsulation, pdu, frame, packet, segment, lagen]
wp: [B1-K2-W1]
related: [ccna-notitie-osi-model-tcpsuite, ccna-notitie-network-devices, ccna-notitie-life-of-a-packet, ccna-notitie-tcp-and-udp]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Netwerken doen veel verschillende dingen om data van de ene computer naar de andere te brengen. Het TCP/IP-model deelt die taken in lagen in. Dit artikel legt de lagen uit, laat zien hoe data wordt ingepakt en uitgepakt en hoe de lagen met elkaar samenwerken.

## Protocollen en standaarden

Een **protocol** is een set regels die bepaalt hoe data tussen apparaten over een netwerk moet worden uitgewisseld. Het zijn de "talen" waarmee computers communiceren.

Sinds de beginjaren van computernetwerken zijn er meerdere pogingen gedaan om de functies te definiëren die computers nodig hebben om met elkaar te communiceren.

- Vaak werden die ontwikkeld door één leverancier (bijvoorbeeld IBM) voor eigen producten.
- Met zo'n proprietary aanpak was communicatie tussen producten van verschillende leveranciers moeilijk.

Een **standaard** is een overeengekomen specificatie die beschrijft hoe een protocol of technologie moet werken.

- Met vendor-neutrale standaarden kunnen apparaten van alle soorten met elkaar communiceren.
    - Een Apple MacBook kan een website bezoeken die op een Linux-webserver draait.
    - Een Windows-pc kan een e-mail versturen die op een Android-smartphone gelezen kan worden.

## Een stukje geschiedenis

- De eerste netwerken die uitgroeiden tot het huidige internet ontstonden in de jaren 60.
- **ARPA** (Advanced Research Projects Agency) van het Amerikaanse ministerie van Defensie financierde **ARPANET**, dat in 1969 online kwam om mainframes op universiteiten en in laboratoria te verbinden. Het gebruikte oorspronkelijk het protocol NCP (Network Control Program).
- Vint Cerf en Bob Kahn (bij DARPA) begonnen in 1974 met de ontwikkeling van **TCP** (Transmission Control Program). Dat werd later gesplitst in twee protocollen die nog steeds worden gebruikt:
    - **Transmission Control Protocol (TCP)**
    - **Internet Protocol (IP)**
- Deze twee protocollen vormen de basis van de protocolsuite die we TCP/IP noemen.
- ARPANET schakelde op 1 januari 1983 volledig over op TCP/IP.

TCP/IP werd dominant boven de proprietary oplossingen van die tijd omdat het als set open standaarden was gepubliceerd waar elke leverancier iets aan kon toevoegen, en omdat het over veel verschillende soorten netwerken kon draaien.

## Wie bepaalt de standaarden?

De meeste netwerkstandaarden worden ontwikkeld door onafhankelijke standaardenorganisaties, niet door één leverancier, met deelname van engineers van veel bedrijven.

- **IEEE** (Institute of Electrical and Electronics Engineers) ontwikkelt veel technologieën voor local area networks:
    - Ethernet (802.3)
    - Wi-Fi (802.11)
- **IETF** (Internet Engineering Task Force) is een open community die protocollen voor het internet definieert, zoals TCP, IP, UDP, HTTP en DNS. De standaarden worden gepubliceerd in documenten die **RFC's** (Request for Comments) heten.

## Gelaagde modellen

Netwerken doen veel verschillende taken om data van de ene computer naar de andere te krijgen: fysiek signalen versturen, lokale aflevering op een LAN, verkeer tussen netwerken routeren, end-to-end-gesprekken, applicaties enzovoort.

Een model laat ons samenhangende taken in lagen groeperen.

- Elke laag heeft een specifieke rol.
- Elke laag gebruikt de diensten van de laag eronder en levert diensten aan de laag erboven.

Protocollen leven (meestal) op één laag.

- Voorbeelden: IP, TCP, HTTP.
- Samen vormen ze een **stack** van protocollen die als team werken (de **network stack**).

Het model is een beschrijving, geen wet. Verschillende boeken en cursussen gebruiken iets verschillende modellen (4 lagen, 5 lagen enzovoort).

## Een brief versturen (analogie)

Je schrijft een brief aan je vriend Bob en stopt die in een envelop met het adres van Bob's huis. Je brengt de envelop met de auto naar postkantoor A. Postkantoor A legt de envelop op een vrachtwagen naar postkantoor B. Postkantoor B legt hem op een nieuwe vrachtwagen naar Bob's huis. De brief, gericht aan Bob, wordt door Bob gelezen.

Het model dat hieruit volgt:

| Laag in de analogie | Uitleg |
|---------------------|--------|
| Content-laag | De tekst van de brief, wat je eigenlijk wilt zeggen |
| Ontvanger-laag | "Voor Bob" of "Voor Bob's vrouw": de bedoelde ontvanger binnen het huis |
| Adres-laag | Het adres van het huis waar de ontvanger woont |
| Lokale-bezorging-laag | Bezorging naar de volgende stop op het pad met auto's en vrachtwagens: postkantoor A, postkantoor B, Bob's huis |
| Infrastructuur-laag | De wegen waarover de auto's en vrachtwagens rijden |

### Scheiding van lagen

Elke laag heeft zijn eigen taak. De lagen werken samen om het bericht af te leveren, maar elke laag richt zich op zijn eigen werk.

- Wat er binnen één laag gebeurt, verandert de taak van de andere lagen niet.
- Als je de inhoud van de brief verandert, veranderen de bezorgstappen niet.
- Als je de bezorgroute verandert, heeft dat geen invloed op de brief zelf.

## Het TCP/IP-model

De analogie vertaald naar echte netwerkprocessen:

| Laag | Naam | Analogie |
|------|------|----------|
| 5 | Application | Inhoud van de brief |
| 4 | Transport | Ontvanger binnen het huis |
| 3 | Internet | Adres van het huis |
| 2 | Local Network (Data Link) | Bezorging per stop (hop) |
| 1 | Physical | De wegen |

### Laag 1: Physical

De **Physical layer** (Layer 1) verstuurt en ontvangt bits als elektrische, optische of radiosignalen over het medium.

- Definieert zaken als kabels, connectoren, signaalniveaus en linksnelheden.
- Voorbeelden: koper-UTP-kabels, glasvezel, Wi-Fi-radio's en antennes.
- De fysieke kant van data versturen is erg complex; netwerkengineers hoeven de details op laag niveau meestal niet te kennen.

### Laag 2: Local Network

De **Local Network layer** (Layer 2) zorgt voor **hop-to-hop**-aflevering van berichten binnen een lokaal netwerk.

- Een *hop* is één stap op het pad tussen twee apparaten: van de ene router of host naar de volgende router of host.
- Switches tellen niet mee: een switch breidt alleen het lokale netwerk uit, zodat meerdere apparaten kunnen verbinden.
- Gebruikt **MAC-adressen** (Media Access Control) om interfaces te identificeren:
    - PC1 stuurt het bericht naar het MAC-adres van de G1-interface (NIC) van R1.
    - R1 stuurt het bericht naar het MAC-adres van de G1-interface (NIC) van R2.
    - R2 stuurt het bericht naar het MAC-adres van de interface (NIC) van SRV1.
- Protocollen op deze laag: Ethernet (IEEE 802.3) en Wi-Fi (IEEE 802.11).

### Laag 3: Internet

De **Internet layer** (Layer 3) zorgt voor end-to-end-aflevering tussen hosts over meerdere netwerken heen. Internet is hier "internetwork" (tussen netwerken).

- Gebruikt **IP-adressen** om hosts in het netwerk te identificeren. Als PC1 een bericht naar SRV1 stuurt, adresseert hij het aan het IP-adres van SRV1.
- Routers werken hoofdzakelijk op deze laag en gebruiken het bestemmings-IP-adres van het bericht om het naar de uiteindelijke bestemmingshost door te sturen.
- Protocollen op deze laag: IP (IPv4, IPv6) en ICMP (Internet Control Message Protocol).

### Laag 4: Transport

De **Transport layer** (Layer 4) zorgt voor end-to-end-communicatie tussen applicatieprocessen. Dit heet ook "process-to-process" of "service-to-service".

- Gebruikt **poortnummers** om de processen op elke host te identificeren. Wanneer de webclient op PC1 een request naar de webserver op SRV1 wil sturen, adresseert hij het bericht aan poort 80.
- Draait hoofdzakelijk op de communicerende hosts (PC1 en SRV1); routers werken normaal gesproken op basis van IP (Layer 3) en niet op basis van Transport-laaginformatie.
- Protocollen op deze laag:
    - **UDP** (User Datagram Protocol): eenvoudig en efficiënt.
    - **TCP** (Transmission Control Protocol): robuuster, met meer functies dan alleen basisadressering.

### Laag 5: Application

De **Application layer** (Layer 5) is waar netwerkcommunicatie en applicaties elkaar ontmoeten. Deze laag wordt meestal **Layer 7** genoemd (zie het stukje over het OSI-model hieronder).

- Definieert hoe applicatieprocessen data opmaken, versturen en interpreteren.
- Protocollen op deze laag definiëren berichtformaten en regels voor specifieke taken:
    - Webpagina's bekijken (HTTP/HTTPS)
    - Bestanden overdragen (FTP, TFTP)
    - E-mail versturen en ontvangen (SMTP, POP3, IMAP)
- Netwerkapparaten zoals routers en switches geven niets om details van de Application layer. Ze verplaatsen alleen berichten door het netwerk; alleen de communicerende hosts interpreteren de data.

## Encapsulation en decapsulation

### Encapsulation

De Application layer bereidt de data voor die over het netwerk moet worden verstuurd. Terwijl het bericht door de stack naar beneden gaat, **encapsuleert** elke laag de data met een **header** met de informatie die voor die laag nodig is, zoals bron- en bestemmingsadressen (poortnummers, IP-adressen, MAC-adressen).

- Layer 2 voegt ook een **trailer** toe, die het ontvangende apparaat gebruikt om transmissiefouten te controleren.
- De Physical layer verstuurt de bits als signalen over het fysieke medium.
- De L2-header wordt als eerste verstuurd en de L2-trailer als laatste.

```text
Application data
  + L4-header          -> segment (TCP) / datagram (UDP)
  + L3-header          -> packet
  + L2-header + trailer -> frame
  -> Layer 1: bits als signalen
```

### Decapsulation

- Het ontvangende apparaat ontvangt het bericht als een stroom bits op Layer 1.
- Het apparaat bekijkt de informatie in de L2-header en -trailer en verwijdert ze (**decapsulation**).
- Dit gaat omhoog door de stack: Layer 3 verwijdert de L3-header, Layer 4 verwijdert de L4-header en daarna wordt de data aan de Application layer afgeleverd.
- De applicatie verwerkt de data en genereert zo nodig een antwoord, dat weer door de stack naar beneden gaat.

## Protocol Data Units (PDU's)

In elke fase van het encapsulation- en decapsulation-proces heeft het bericht een naam:

| Combinatie | Naam | PDU |
|------------|------|-----|
| Data + L4-header | **Segment** (TCP) of **datagram** (UDP) | L4PDU |
| Segment of datagram + L3-header | **Packet** | L3PDU |
| Packet + L2-header en -trailer | **Frame** (dit gaat daadwerkelijk over de lijn) | L2PDU |

- TCP maakt segmenten, UDP maakt datagrammen.
- De inhoud van elke PDU (alles wat door de header/trailer van die laag wordt ingekapseld) heet de **payload**:
    - De payload van een segment of datagram is de applicatiedata.
    - De payload van een packet is een segment of datagram.
    - De payload van een frame is een packet.

## Adjacent-layer interaction

Elke laag levert een dienst aan de laag erboven en wordt bediend door de laag eronder (**adjacent-layer interaction**).

- Layer 4 levert een dienst aan Layer 5 door data bij de juiste applicatie af te leveren met behulp van poortnummers.
- Layer 3 levert een dienst aan Layer 4 door segmenten/datagrammen bij de juiste bestemmingshost af te leveren met IP-adressen.
- Layer 2 levert een dienst aan Layer 3 door packets bij de volgende hop af te leveren met MAC-adressen.
- Layer 1 levert een dienst aan Layer 2 door frames als elektrische, optische of radiosignalen te versturen en te ontvangen.

## Same-layer interaction

Elke laag communiceert met dezelfde laag op andere apparaten (**same-layer interaction**).

- De Application layer op de ene host stuurt data naar de Application layer op de andere host.
- Een segment/datagram is geadresseerd aan het **Layer 4-poortnummer** van de juiste applicatie op de bestemmingshost.
- Een packet is geadresseerd aan het **Layer 3-IP-adres** van de bestemmingshost.
- Een frame is geadresseerd aan het **Layer 2-MAC-adres** van de volgende hop.
- Signalen die uit een fysieke poort worden verstuurd, worden ontvangen door een **fysieke poort** op het verbonden apparaat.

## Scheiding van lagen

- Elke laag heeft zijn eigen taak en levert een specifieke dienst aan de lagen erboven. De lagen zijn modulair.
- Zolang elke laag zijn "contract" met de andere lagen nakomt, kun je protocollen op verschillende lagen verbeteren of vervangen zonder alles opnieuw te ontwerpen.
- Die flexibiliteit is een van de grootste voordelen van een gelaagd model.

## Het OSI-model

- De ontwikkeling van TCP/IP begon in de jaren 70 (ARPANET-werk, vroege TCP/IP-specificaties).
- In de late jaren 70 en de jaren 80 ontwierp de **International Organization for Standardization (ISO)** een **Open Systems Interconnection (OSI)**-model met 7 lagen en een bijbehorende protocolsuite.
    - Het doel was internationale, vendor-neutrale netwerkstandaarden te maken die bestaande proprietary stacks konden verenigen en mogelijk TCP/IP konden vervangen.
- Overheden, waaronder de VS, promootten OSI als de voorkeurs-stack voor nieuwe uitrol.
- De OSI-protocollen kwamen laat en bleken complex, en bereikten nooit dezelfde verspreiding als TCP/IP. TCP/IP "won" in de praktijk, al worden enkele OSI-technologieën nog steeds gebruikt.
- Tegenwoordig gebruiken bijna alle echte netwerken TCP/IP, maar het 7-lagen OSI-model leeft voort als referentie- en lesmodel en als gangbare manier om over "lagen" te praten.
- De meeste bronnen gebruiken een 5-lagenmodel zoals hier behandeld, maar met de namen uit het OSI-model. Daarom wordt de TCP/IP Application layer vaak **Layer 7** genoemd.

> [!INFO] Er bestaan nog andere versies van het model (bijvoorbeeld met 4 lagen). Die zijn niet nodig voor de toets.

## Herhaling TCP/IP-model

Zorg dat je het volgende begrijpt:

- Het TCP/IP-lagenmodel (en de namen uit het gangbare 5-lagenmodel) en hun functie.
- De encapsulation- en decapsulation-processen.
- PDU's: op welke laag ze horen en wat ze doen.
- Adjacent-layer interaction en same-layer interaction.

## Onthoud

- Een protocol is een set regels, een standaard is een afgesproken specificatie; vendor-neutrale standaarden laten alle apparaten samenwerken.
- IEEE definieert Ethernet (802.3) en Wi-Fi (802.11); IETF definieert TCP, IP, UDP, HTTP en DNS via RFC's.
- Lagen: 1 Physical, 2 Local Network (MAC-adressen, hop-to-hop), 3 Internet (IP-adressen, end-to-end), 4 Transport (poortnummers, TCP/UDP), 5 Application (vaak Layer 7).
- Encapsulation voegt headers toe (L2 ook een trailer); decapsulation verwijdert ze.
- PDU's: segment/datagram (L4), packet (L3), frame (L2).
- Adjacent-layer interaction gaat tussen aangrenzende lagen op één apparaat; same-layer interaction tussen dezelfde lagen op verschillende apparaten.
- Het OSI-model (7 lagen) is een referentiemodel; in de praktijk draait alles op TCP/IP.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 3: Hoe het TCP/IP-model echt werkt, uitleg](https://www.youtube.com/watch?v=yM-XNq9ADlI)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
