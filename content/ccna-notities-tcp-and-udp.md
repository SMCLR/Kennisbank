---
id: ccna-notitie-tcp-and-udp
title: "TCP en UDP: Layer 4-protocollen vergeleken"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: "Je leert wat Layer 4 doet, hoe TCP betrouwbare verbindingen maakt met sequencing en flow control, hoe UDP werkt en welke poortnummers je moet kennen."
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [TCP, UDP, poortnummers, three-way handshake, segment]
tags: [ccna, cursusnotities, tcp, udp, layer 4, transport, poortnummers, ports, three-way handshake, sequencing, flow control, window size]
wp: [B1-K2-W1]
related: [ccna-notitie-osi-model-tcpsuite, ccna-notitie-tcp-model, ccna-notitie-the-ipv4-header, ccna-notitie-dns]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

TCP en UDP zijn de twee belangrijkste protocollen van Layer 4 (de transportlaag). In deze notitie zie je wat Layer 4 doet, hoe TCP en UDP verschillen en welke poortnummers je moet kennen.

## Basis van Layer 4

- Layer 4 zorgt voor **transparante** gegevensoverdracht tussen eindhosts (host-to-host communicatie).
- Layer 4 levert (of levert juist niet) verschillende diensten aan applicaties:
  - betrouwbare gegevensoverdracht;
  - foutherstel (error recovery);
  - sequencing van gegevens;
  - flow control.
- Layer 4 zorgt voor **Layer 4-adressering** (**poortnummers**). Dit gaat niet over de fysieke interfaces of poorten op netwerkapparaten. Poortnummers:
  - identificeren het protocol van de applicatielaag;
  - zorgen voor **session multiplexing**.

## Wat is een session?

Een **session** is een uitwisseling van gegevens tussen twee of meer communicerende apparaten. Een host kan met dezelfde server meerdere sessies tegelijk hebben (bijvoorbeeld meerdere webpagina's), onderscheiden door de poortnummers.

IANA (Internet Assigned Numbers Authority) heeft de volgende bereiken vastgesteld:

| Soort poort | Bereik |
|-------------|--------|
| **Well-known** poortnummers | 0 - 1023 |
| **Registered** poortnummers | 1024 - 49151 |
| **Ephemeral** / private / dynamic poortnummers | 49152 - 65535 |

Een server gebruikt voor zijn dienst een vaste (well-known of registered) poort als **destination port**. De client kiest een willekeurig ephemeral poortnummer als **source port**.

## TCP (Transmission Control Protocol)

TCP is een **connection-oriented** protocol. Voordat er gegevens naar de bestemmingshost worden gestuurd, communiceren de twee hosts om een **verbinding** op te zetten. Pas als de verbinding bestaat, begint de gegevensuitwisseling.

### Verbinding opzetten en beëindigen

- Een verbinding opzetten gaat met een **three-way handshake**:

```text
Client                                  Server
  |  ---- SYN ------------------------>  |
  |  <--- SYN, ACK --------------------  |
  |  ---- ACK ------------------------>  |
```

- Een verbinding beëindigen (termination) gaat met FIN- en ACK-berichten:

```text
Client                                  Server
  |  ---- FIN ------------------------>  |
  |  <--- ACK ------------------------   |
  |  <--- FIN ------------------------   |
  |  ---- ACK ------------------------>  |
```

### Betrouwbaarheid

TCP zorgt voor **betrouwbare** communicatie:

- De bestemmingshost moet elk ontvangen TCP-**segment** (de Layer 4 PDU) bevestigen.
- Wordt een segment niet bevestigd, dan wordt het opnieuw verstuurd.

### Sequencing

TCP zorgt voor **sequencing**. **Sequence numbers** in de TCP-header laten de bestemmingshost de segmenten in de juiste volgorde zetten, ook als ze in de verkeerde volgorde aankomen.

### Flow control

TCP zorgt voor **flow control**. De bestemmingshost kan de bronhost vragen om de snelheid waarmee gegevens worden verstuurd te verhogen of te verlagen (via de **window size**).

## UDP (User Datagram Protocol)

- UDP is **geen** connection-oriented protocol. De verzendende host zet geen verbinding op met de bestemmingshost voordat gegevens worden gestuurd. De gegevens worden gewoon verzonden.
- UDP biedt **geen betrouwbare** communicatie:
  - er worden geen bevestigingen (acknowledgements) gestuurd voor ontvangen segmenten;
  - gaat een segment verloren, dan heeft UDP geen mechanisme om het opnieuw te versturen;
  - segmenten worden "best-effort" verzonden.
- UDP biedt **geen sequencing**:
  - er is geen sequence number-veld in de UDP-header;
  - komen segmenten in de verkeerde volgorde aan, dan kan UDP ze niet terugzetten.
- UDP biedt **geen flow control**: er is geen mechanisme zoals de window size van TCP om de gegevensstroom te regelen.
- UDP biedt **wel** foutcontrole, via een **checksum**.

## TCP en UDP vergeleken

De headers verschillen in het aantal velden: de TCP-header heeft veel meer velden dan de UDP-header, die maar vier velden heeft (source port, destination port, length en checksum).

| Eigenschap | TCP | UDP |
|------------|-----|-----|
| Connection-oriented | Ja | Nee |
| Betrouwbaar (acknowledgements en hersturen) | Ja | Nee |
| Sequencing | Ja | Nee |
| Flow control | Ja | Nee |
| Foutcontrole (checksum) | Ja | Ja |
| Overhead | Meer | Minder |

- TCP biedt meer functies dan UDP, maar met extra overhead als prijs.
- Voor applicaties die betrouwbare communicatie nodig hebben (bijvoorbeeld een bestand downloaden) heeft TCP de voorkeur.
- Voor applicaties zoals realtime spraak en video heeft UDP de voorkeur.
- Sommige applicaties gebruiken UDP, maar zorgen voor betrouwbaarheid enzovoort binnen de applicatie zelf.
- Sommige applicaties gebruiken zowel TCP als UDP, afhankelijk van de situatie.

## Belangrijke poortnummers

| Protocol | Poort | Transport |
|----------|-------|-----------|
| FTP data | 20 | TCP |
| FTP control | 21 | TCP |
| SSH | 22 | TCP |
| Telnet | 23 | TCP |
| SMTP | 25 | TCP |
| DNS | 53 | TCP en UDP |
| DHCP | 67 (server), 68 (client) | UDP |
| TFTP | 69 | UDP |
| HTTP | 80 | TCP |
| POP3 | 110 | TCP |
| NTP | 123 | UDP |
| SNMP | 161 (agent), 162 (trap) | UDP |
| LDAP | 389 | TCP |
| HTTPS | 443 | TCP |
| Syslog | 514 | UDP |

## Onthoud

- Layer 4 regelt host-to-host communicatie en gebruikt poortnummers om applicaties te identificeren en sessies te multiplexen.
- Poortbereiken: well-known 0-1023, registered 1024-49151, ephemeral 49152-65535.
- TCP: connection-oriented (three-way handshake), betrouwbaar (ACK en hersturen), sequencing, flow control, meer overhead.
- UDP: geen verbinding, geen betrouwbaarheid, geen sequencing, geen flow control, wel checksum, weinig overhead.
- TCP voor betrouwbaar (bestanden downloaden), UDP voor realtime (spraak, video).
- Leer de belangrijkste poortnummers uit je hoofd.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 30: TCP en UDP, uitleg](https://www.youtube.com/watch?v=LIEACBqlntY)
- [Dag 30: lab, Wireshark-demo (TCP/UDP)](https://www.youtube.com/watch?v=pJKFahkqMU8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
