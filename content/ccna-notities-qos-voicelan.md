---
id: ccna-notitie-qos-voicelan
title: "QoS deel 1: Voice VLAN, PoE en Quality of Service-basis"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe IP-telefoons en een Voice VLAN werken, hoe Power over Ethernet stroom levert en welke QoS-kenmerken (bandwidth, delay, jitter, loss) en queuing-problemen er zijn.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [Voice VLAN, PoE, QoS, jitter, tail drop]
tags: [ccna, cursusnotities, qos, voice vlan, ip phone, poe, jitter, tail drop, red, wred, delay, loss]
wp: [B1-K2-W1]
related: [ccna-notitie-qos-quality-of-service, ccna-notitie-vlan-part1, ccna-notitie-vlan-part2, ccna-notitie-tcp-and-udp]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Spraak en data delen in moderne netwerken dezelfde infrastructuur. Dit artikel behandelt IP-telefoons met een Voice VLAN, stroomvoorziening via Ethernet (PoE) en de basis van Quality of Service (QoS).

## IP-telefoons en Voice LAN's

- Traditionele telefoons werken via het **PSTN** (public switched telephone network), ook wel **POTS** (Plain Old Telephone System) genoemd.
- IP-telefoons gebruiken **VoIP** (Voice over IP) om telefoongesprekken over een IP-netwerk, zoals het internet, mogelijk te maken.
- IP-telefoons worden net als andere eindhosts op een switch aangesloten.

### Interne switch in de telefoon

Een IP-telefoon heeft een interne **switch met 3 poorten**:

| Poort | Doel |
|---|---|
| Uplink | Naar de externe switch |
| Downlink | Naar de pc |
| Intern | Naar de telefoon zelf |

Hierdoor kunnen de pc en de IP-telefoon **één switchpoort delen**. Verkeer van de pc loopt via de IP-telefoon naar de switch.

### Voice VLAN

- Het wordt aangeraden spraakverkeer (van de telefoon) en datverkeer (van de pc) in **gescheiden VLAN's** te plaatsen.
- Dat gaat met een **Voice VLAN**.
- Verkeer van de pc is **untagged**, verkeer van de telefoon is getagd met een VLAN-ID.

Een voorbeeldconfiguratie op de switchpoort:

```cisco
SW1(config)# interface g0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# switchport voice vlan 20
```

Het datavlan (10) is untagged, het voice vlan (20) is getagd. Je controleert dit met `show interfaces g0/1 switchport`.

## Power over Ethernet (PoE)

- PoE laat **Power Sourcing Equipment (PSE)** stroom leveren aan **Powered Devices (PD)** via een Ethernet-kabel.
- Meestal is de PSE een switch en zijn de PD's IP-telefoons, IP-camera's, wireless access points, enzovoort.
- De PSE ontvangt AC-stroom van het stopcontact, zet die om in DC-stroom en levert die DC-stroom aan de PD's.

Te veel stroom kan apparaten beschadigen. PoE heeft daarom een proces om vast te stellen of een aangesloten apparaat stroom nodig heeft en hoeveel:

1. Bij het aansluiten op een PoE-poort stuurt de PSE (switch) **laagvermogensignalen** en bewaakt het antwoord.
2. Zo bepaalt de PSE hoeveel stroom de PD nodig heeft.
3. Heeft het apparaat stroom nodig, dan levert de PSE die zodat de PD kan opstarten.
4. De PSE blijft de PD bewaken en levert de benodigde hoeveelheid stroom (niet te veel).

### Power policing

*Power policing* voorkomt dat een PD te veel stroom opneemt.

- `power inline police` configureert power policing met de standaardinstellingen: de poort wordt uitgeschakeld en er wordt een Syslog-bericht verstuurd als een PD te veel stroom trekt.
  - Gelijk aan `power inline police action err-disable`.
  - De interface komt in de status **error-disabled**. Je zet hem weer aan met `shutdown` gevolgd door `no shutdown`.
- `power inline police action log` schakelt de interface **niet** uit als de PD te veel stroom trekt. De interface wordt wel herstart en er wordt een Syslog-bericht verstuurd.

```cisco
SW1(config-if)# power inline police
SW1(config-if)# power inline police action log
```

```cisco
SW1# show power inline police
```

## Introductie tot Quality of Service (QoS)

- Vroeger gebruikten spraak- en dataverkeer volledig gescheiden netwerken: spraak het PSTN, data het IP-netwerk (enterprise WAN, internet, enzovoort).
- QoS was niet nodig omdat de verkeerssoorten niet om bandbreedte concurreerden.
- Moderne netwerken zijn meestal **converged networks**: IP-telefoons, videoverkeer en gewoon verkeer delen hetzelfde IP-netwerk.
- Dat levert kostenbesparing op en geavanceerdere functies voor spraak en video (bijvoorbeeld samenwerkingssoftware zoals Cisco WebEx en MS Teams).
- Maar de verkeerssoorten moeten nu **concurreren om bandbreedte**.
- **QoS** is een verzameling hulpmiddelen waarmee netwerkapparaten verschillende packets verschillend behandelen.

## QoS-kenmerken

| Kenmerk | Uitleg |
|---|---|
| Bandwidth | Totale capaciteit van de link, gemeten in bits per seconde. Met QoS kun je een deel van de bandbreedte reserveren voor bepaald verkeer |
| Delay | One-way delay is de tijd van bron naar bestemming. Two-way delay is de tijd van bron naar bestemming en terug |
| Jitter | De variatie in one-way delay tussen packets van dezelfde applicatie. IP-telefoons hebben een *jitter buffer* om een vaste vertraging aan audiopackets te geven |
| Loss | Het percentage verstuurde packets dat de bestemming niet bereikt. Oorzaken zijn onder meer defecte kabels, of volle packet queues waardoor het apparaat packets weggooit |

Aanbevolen waarden voor acceptabele interactieve audio:

| Kenmerk | Norm |
|---|---|
| One-way delay | 150 ms of minder |
| Jitter | 30 ms of minder |
| Loss | 1% of minder |

Worden deze normen niet gehaald, dan kan de kwaliteit van het telefoongesprek merkbaar afnemen.

## QoS-queuing

- Ontvangt een netwerkapparaat berichten sneller dan het ze via de juiste interface kan doorsturen, dan komen de berichten in een **queue**.
- Standaard worden berichten in de queue **FIFO** (first in, first out) verstuurd: in de volgorde van ontvangst.
- Is de queue vol, dan worden nieuwe packets weggegooid. Dit heet **tail drop**.

### Tail drop en TCP global synchronization

Tail drop is schadelijk omdat het tot **TCP global synchronization** kan leiden:

1. Als de queue vol raakt en tail drop optreedt, vertragen **alle** TCP-hosts die verkeer sturen hun verzendsnelheid.
2. Daarna verhogen ze allemaal tegelijk hun snelheid.
3. Dat leidt snel tot meer congestie en weggegooide packets, en het proces herhaalt zich in golven.

### RED en WRED

- Een oplossing is **RED** (Random Early Detection).
- Als de hoeveelheid verkeer in de queue een bepaalde drempel bereikt, begint het apparaat **willekeurig** packets van enkele TCP-stromen weg te gooien.
- Die TCP-stromen verlagen hun snelheid, maar je voorkomt TCP global synchronization, waarbij alle stromen tegelijk afremmen en weer versnellen.
- In standaard RED wordt alle verkeer **gelijk** behandeld.
- **WRED** (Weighted Random Early Detection) is een verbeterde versie waarmee je kunt bepalen welke packets worden weggegooid, afhankelijk van de verkeersklasse.

> [!INFO] Verkeersklassen en de werking van QoS komen aan bod in het volgende artikel (QoS deel 2).

## Onthoud

- IP-telefoons hebben een interne 3-poorts switch; pc en telefoon delen één switchpoort.
- Een Voice VLAN scheidt spraak (getagd) van data (untagged).
- PoE: PSE levert DC-stroom aan PD's; power policing voorkomt overbelasting (`err-disable` of `log`).
- QoS beheert bandwidth, delay, jitter en loss.
- Normen voor audio: delay maximaal 150 ms, jitter maximaal 30 ms, loss maximaal 1%.
- FIFO-queues leiden tot tail drop en TCP global synchronization; RED en WRED voorkomen dat.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 46: QoS (deel 1), uitleg](https://www.youtube.com/watch?v=H6FKJMiiL6E)
- [Dag 46: lab, Voice VLAN](https://www.youtube.com/watch?v=kGX76QNIjsE)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
