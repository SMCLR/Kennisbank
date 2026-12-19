---
id: ccna-notitie-wireless-architectures
title: Wireless Architectures (autonomous, lightweight en cloud-based AP's, WLC)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert het 802.11-frameformaat, het associatieproces en de drie AP-architecturen (autonomous, lightweight met WLC en cloud-based), inclusief CAPWAP en de WLC-implementaties.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [802.11, CAPWAP, WLC, lightweight AP, Meraki]
tags: [ccna, cursusnotities, wireless, WLC, CAPWAP, lightweight AP, autonomous AP, split-MAC, Meraki, FlexConnect]
wp: [B1-K2-W2]
related: [ccna-notitie-wireless-fundamentals, ccna-notitie-wireless-security, ccna-notitie-wireless-configuration, ccna-notitie-vlan-part1]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Hier leer je hoe een 802.11-frame is opgebouwd, hoe een station zich aan een AP koppelt en hoe draadloze netwerken worden opgebouwd met autonomous AP's, lightweight AP's met een Wireless LAN Controller (WLC) of cloud-based AP's.

## 802.11-frameformaat

- 802.11-frames hebben een ander formaat dan 802.3 Ethernet-frames.
- Voor de CCNA hoef je dit niet zo gedetailleerd te kennen als de Ethernet- en IP-headers.
- Afhankelijk van de 802.11-versie en het berichttype zijn sommige velden niet aanwezig. Niet alle berichten gebruiken bijvoorbeeld alle vier de adresvelden.

| Veld | Functie |
|---|---|
| Frame Control | Informatie zoals berichttype en subtype. Geeft aan of het frame een management-frame is |
| Duration / ID | Afhankelijk van het berichttype: de tijd (in microseconden) dat het kanaal voor het frame is gereserveerd, of de identifier van de associatie (de verbinding) |
| Addresses | Tot vier adressen. Welke aanwezig zijn en in welke volgorde hangt af van het berichttype |
| Sequence Control | Voor het weer samenvoegen van fragmenten en het verwijderen van dubbele frames |
| QoS Control | Voor het prioriteren van bepaald verkeer met QoS |
| HT (High Throughput) Control | Toegevoegd in 802.11n om high-throughput-operaties mogelijk te maken |
| FCS (Frame Check Sequence) | Zoals bij Ethernet, voor foutcontrole |

De vier adressen:

- **Destination Address (DA)**: de uiteindelijke ontvanger van het frame.
- **Source Address (SA)**: de oorspronkelijke zender van het frame.
- **Receiver Address (RA)**: de directe ontvanger van het frame.
- **Transmitter Address (TA)**: de directe zender van het frame.

> [!INFO] 802.11n heet ook "High Throughput" (HT) Wi-Fi en 802.11ac heet "Very High Throughput" (VHT) Wi-Fi.

## 802.11-associatieproces

- Access points overbruggen verkeer tussen draadloze stations en andere apparaten.
- Om verkeer via de AP te kunnen sturen moet een station met de AP zijn geassocieerd.
- Er zijn drie 802.11-verbindingstoestanden:
  - Not authenticated, not associated
  - Authenticated, not associated
  - Authenticated and associated
- Het station moet **authenticated en associated** zijn om verkeer via de AP te sturen.

## 802.11-berichttypen

Er zijn drie berichttypen: management, control en data.

| Type | Doel | Voorbeelden |
|---|---|---|
| Management | Beheer van de BSS | Beacon, probe request / probe response, authentication, association request / association response |
| Control | Toegang tot het medium (radiofrequentie) beheren en helpen bij het afleveren van management- en data-frames | RTS (Request to Send), CTS (Clear to Send), ACK |
| Data | Het versturen van de eigenlijke datapakketten | Gebruikersdata |

## Autonomous AP's

- Autonomous AP's zijn op zichzelf staande systemen die niet afhankelijk zijn van een WLC.
- Ze worden per stuk geconfigureerd:
  - Via een consolekabel (CLI).
  - Via Telnet (CLI).
  - Via een HTTP/HTTPS-webverbinding (GUI).
  - Er moet een IP-adres voor remote management worden ingesteld.
  - De RF-parameters (zendvermogen, kanaal enzovoort) moeten handmatig worden ingesteld.
  - Beveiligingsbeleid wordt per AP afgehandeld.
  - QoS-regels enzovoort worden per AP ingesteld.
- Er is **geen centrale monitoring of centraal beheer** van AP's.
- Autonomous AP's verbinden met het bekabelde netwerk via een **trunk**.
- Dataverkeer van draadloze clients heeft een zeer direct pad naar het bekabelde netwerk of naar andere draadloze clients op dezelfde AP.
- Elk VLAN moet zich over het hele netwerk uitstrekken. Dat is slechte praktijk:
  - Grote broadcast domains.
  - Spanning Tree zet links uit.
  - VLAN's toevoegen of verwijderen kost veel handwerk.
- Autonomous AP's zijn bruikbaar in kleine netwerken, maar niet in middelgrote tot grote netwerken. Grote netwerken kunnen duizenden AP's hebben.
- Autonomous AP's kunnen ook de eerder behandelde modi gebruiken: repeater, outdoor bridge en workgroup bridge.

## Lightweight AP's en de WLC

- De functies van een AP kunnen worden verdeeld tussen de AP en een **Wireless LAN Controller (WLC)**. Dit heet **split-MAC-architectuur**.

**Lightweight AP's** handelen de "real-time" operaties af:

- Zenden en ontvangen van RF-verkeer.
- Versleutelen en ontsleutelen van verkeer.
- Beacons en probes uitsturen.
- Pakketprioritering.
- Enzovoort.

**WLC-functies** (niet tijdgevoelig):

- RF-management.
- Beveiligings- en QoS-management.
- Client-authenticatie.
- Client-associatie en roaming-management.
- Resourcetoewijzing.
- Enzovoort.

Verdere punten:

- De WLC configureert de lightweight AP's centraal.
- De WLC kan in hetzelfde subnet/VLAN staan als de AP's die hij beheert, of in een ander subnet/VLAN.
- De WLC en de lightweight AP's authenticeren elkaar met digitale certificaten (X.509) die op elk apparaat staan. Zo kunnen alleen geautoriseerde AP's het netwerk joinen.

### CAPWAP

De WLC en lightweight AP's communiceren met **CAPWAP** (Control and Provisioning of Wireless Access Points). Dit is gebaseerd op het oudere protocol **LWAPP** (Lightweight Access Point Protocol).

Tussen elke AP en de WLC worden twee tunnels opgebouwd:

| Tunnel | UDP-poort | Functie | Versleuteling |
|---|---|---|---|
| Control tunnel | 5246 | AP's configureren en operaties beheren | Standaard versleuteld |
| Data tunnel | 5247 | Al het verkeer van draadloze clients gaat via deze tunnel naar de WLC | Standaard niet versleuteld, maar met DTLS (Datagram Transport Layer Security) in te stellen |

> [!LET OP] Verkeer van draadloze clients gaat niet rechtstreeks naar het bekabelde netwerk, maar via de data tunnel eerst naar de WLC.

Omdat al het clientverkeer met CAPWAP naar de WLC wordt getunneld, verbinden AP's met **access ports** van de switch, niet met trunk-poorten.

### Voordelen van split-MAC (niet uit het hoofd leren voor de CCNA)

- **Schaalbaarheid**: met één of meer WLC's is het eenvoudiger een netwerk met duizenden AP's te bouwen en te ondersteunen.
- **Dynamic channel assignment**: de WLC kiest automatisch het kanaal van elke AP.
- **Optimalisatie van zendvermogen**: de WLC stelt automatisch het juiste zendvermogen per AP in.
- **Self-healing dekking**: als een AP uitvalt, kan de WLC het zendvermogen van nabije AP's verhogen om dekkingsgaten te voorkomen.
- **Naadloze roaming**: clients kunnen zonder merkbare vertraging tussen AP's roamen.
- **Client load balancing**: als een client binnen bereik van twee AP's is, kan de WLC de client aan de minst gebruikte AP koppelen.
- **Security- en QoS-management**: centraal beheer zorgt voor consistent beleid in het hele netwerk.

### Modi van lightweight AP's

| Modus | Beschrijving |
|---|---|
| Local | Standaardmodus. De AP biedt een BSS (of meer BSS'en) aan waarmee clients kunnen associëren |
| FlexConnect | Biedt net als local één of meer BSS'en aan, maar kan verkeer lokaal switchen tussen het bekabelde netwerk (trunk) en het draadloze netwerk (access) als de tunnels naar de WLC uitvallen |
| Sniffer | Biedt geen BSS aan clients. Legt 802.11-frames vast en stuurt ze naar een apparaat met software zoals Wireshark |
| Monitor | Biedt geen BSS aan clients. Ontvangt 802.11-frames om rogue devices te detecteren. Bij een rogue client kan de AP de-authentication-berichten sturen om het apparaat los te koppelen |
| Rogue Detector | Gebruikt de radio niet. Luistert alleen naar verkeer op het bekabelde netwerk en krijgt van de WLC een lijst met verdachte rogue clients en MAC-adressen van AP's. Door ARP-berichten op het bekabelde netwerk te vergelijken met die informatie kan hij rogue devices detecteren |
| SE-Connect (Spectrum Expert Connect) | Biedt geen BSS aan clients. Voert RF-spectrumanalyse uit op alle kanalen en kan informatie naar software zoals Cisco Spectrum Expert op een pc sturen |
| Bridge / Mesh | Net als de outdoor bridge-modus van autonomous AP's: een toegewijde bridge tussen locaties (bijvoorbeeld over lange afstanden). Tussen de AP's kan een mesh worden gemaakt |
| Flex Plus Bridge | Voegt FlexConnect-functionaliteit toe aan bridge/mesh. Laat AP's verkeer lokaal doorsturen als de verbinding met de WLC wegvalt |

## Cloud-based AP's

- De cloud-based AP-architectuur zit tussen autonomous AP en split-MAC in: autonomous AP's die centraal in de cloud worden beheerd.
- **Cisco Meraki** is een populaire cloud-based Wi-Fi-oplossing.
- Het Meraki-dashboard dient om AP's te configureren, het netwerk te monitoren, prestatierapporten te maken enzovoort. Meraki vertelt elke AP ook welk kanaal en welk zendvermogen te gebruiken.
- Dataverkeer gaat echter niet naar de cloud. Het gaat rechtstreeks naar het bekabelde netwerk, zoals bij autonomous AP's. Alleen management- en controlverkeer gaat naar de cloud.

## WLC-implementaties

Bij split-MAC zijn er vier hoofdmodi voor de WLC.

| Implementatie | Beschrijving | Capaciteit (ongeveer) | Meer nodig? |
|---|---|---|---|
| Unified | De WLC is een hardware-appliance op een centrale plek in het netwerk | 6000 AP's | Extra WLC's toevoegen |
| Cloud-based | De WLC is een VM op een server, meestal in een private cloud in een datacenter. Dit is niet hetzelfde als de cloud-based AP-architectuur | 3000 AP's | Meer WLC-VM's uitrollen |
| Embedded | De WLC zit ingebouwd in een switch | 200 AP's | Meer switches met embedded WLC's toevoegen |
| Cisco Mobility Express | De WLC zit ingebouwd in een AP | 100 AP's | Meer AP's met embedded Mobility Express-WLC's toevoegen |

## Onthoud

- 802.11-frames kunnen tot vier adressen bevatten (DA, SA, RA, TA) en eindigen met een FCS.
- Een station moet authenticated en associated zijn om verkeer via de AP te sturen.
- Berichttypen: management, control en data.
- Autonomous AP's: individueel beheer, trunk-verbinding, niet schaalbaar.
- Lightweight AP's met WLC: split-MAC, CAPWAP met control tunnel (UDP 5246, versleuteld) en data tunnel (UDP 5247, standaard niet versleuteld), AP's op access ports.
- FlexConnect laat een AP lokaal switchen als de WLC onbereikbaar is.
- Cloud-based AP's (Meraki): beheer in de cloud, data rechtstreeks naar het bekabelde netwerk.
- WLC-capaciteit: unified circa 6000, cloud-based circa 3000, embedded circa 200 en Mobility Express circa 100 AP's.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 56: Draadloze architecturen, uitleg](https://www.youtube.com/watch?v=uX1h0F6wpBY)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
