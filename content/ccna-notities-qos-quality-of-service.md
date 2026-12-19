---
id: ccna-notitie-qos-quality-of-service
title: "QoS deel 2: classificatie, marking, queuing en policing"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe QoS verkeer classificeert en markeert met PCP en DSCP, wat trust boundaries zijn en hoe queuing (CBWFQ, LLQ), shaping en policing verkeer prioriteren.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gevorderd
tech: [QoS, DSCP, PCP, LLQ, CBWFQ]
tags: [ccna, cursusnotities, qos, dscp, pcp, cos, classificatie, marking, llq, cbwfq, policing, shaping, trust boundary]
wp: [B1-K2-W1]
related: [ccna-notitie-qos-voicelan, ccna-notitie-the-ipv4-header, ccna-notitie-vlan-part1, ccna-notitie-extended-access-control-lists]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Het doel van QoS is om bepaald netwerkverkeer bij congestie voorrang te geven boven ander verkeer. Dat vraagt om drie dingen: verkeer herkennen (classificatie), verkeer labelen (marking) en daarna anders behandelen (queuing, shaping, policing).

## Classificatie en marking

- **Classificatie** deelt netwerkverkeer (packets) in **verkeersklassen** (categorieën) in.
- Classificatie is fundamenteel voor QoS. Om voorrang te geven aan bepaald verkeer moet je eerst herkennen welk verkeer dat is.
- Er zijn veel classificatiemethoden:
  - **ACL**: verkeer dat de ACL toestaat, krijgt een bepaalde behandeling, ander verkeer niet.
  - **NBAR** (Network Based Application Recognition): voert **deep packet inspection** uit en kijkt voorbij Layer 3 en Layer 4 tot en met Layer 7 om specifiek verkeer te herkennen.
  - Specifieke **velden in de Layer 2- en Layer 3-headers** die voor dit doel bestaan.
- Het **PCP**-veld (Priority Code Point) van de 802.1Q-tag in de Ethernet-header kan hoge en lage prioriteit aangeven. Dit werkt **alleen** als er een dot1q-tag is.
- Het **DSCP**-veld (Differentiated Services Code Point) in de IP-header kan dat ook.

## PCP / CoS

- PCP wordt ook wel **CoS** (Class of Service) genoemd.
- Het gebruik is vastgelegd in **IEEE 802.1p**.
- Het veld is 3 bits groot, dus 8 mogelijke waarden (2^3 = 8).

| PCP-waarde | Betekenis |
|---|---|
| 0 | Best effort: geen garantie dat data wordt afgeleverd of aan een QoS-norm voldoet. Gewoon verkeer, geen hoge prioriteit |
| 3 | Call signaling (voor het opzetten van gesprekken) van IP-telefoons |
| 5 | Het eigenlijke spraakverkeer van IP-telefoons |

Omdat PCP in de dot1q-header zit, kun je het alleen gebruiken op:

- Trunk links
- Access links met een Voice VLAN

In het voorbeeldschema uit de bron heeft verkeer tussen R1 en R2, of tussen R2 en externe bestemmingen geen dot1q-tag. Op die links kan dus geen PCP-waarde worden gemarkeerd.

## De IP ToS-byte

De ToS-byte (Type of Service) in de IPv4-header bestaat uit:

```text
| DSCP (6 bits)            | ECN (2 bits) |
```

6 bits zijn voor DSCP en 2 bits voor ECN.

## IP Precedence (oud)

IP Precedence (IPP) gebruikte de eerste 3 bits van de ToS-byte. De standaardmarkeringen lijken op PCP:

| IPP | Gebruik |
|---|---|
| 6 en 7 | Gereserveerd voor network control traffic (bijvoorbeeld OSPF-berichten tussen routers) |
| 5 | Voice |
| 4 | Video |
| 3 | Voice signalling |
| 0 | Best effort |

Met 6 en 7 gereserveerd blijven er 6 bruikbare waarden over. Dat is voor veel netwerken genoeg, maar de QoS-eisen van sommige netwerken vragen meer flexibiliteit.

## DSCP (huidig)

- **RFC 2474** (1998) definieert het DSCP-veld. Andere "DiffServ"-RFC's werken het gebruik uit.
- Met de overstap van IPP naar DSCP moesten nieuwe standaardmarkeringen worden vastgesteld. Algemeen afgesproken markeringen voor verschillende verkeerssoorten maken:
  - QoS-ontwerp en -implementatie eenvoudiger;
  - QoS beter werkend tussen ISP's en bedrijven;
  - enzovoort.

Standaardmarkeringen die je moet kennen:

| Markering | Betekenis |
|---|---|
| DF (Default Forwarding) | Best effort verkeer |
| EF (Expedited Forwarding) | Verkeer met lage loss, latency en jitter (meestal spraak) |
| AF (Assured Forwarding) | Een set van 12 standaardwaarden |
| CS (Class Selector) | Een set van 8 standaardwaarden, voor achterwaartse compatibiliteit met IPP |

### DF en EF

- **DF**: voor best effort verkeer. De DSCP-waarde is **0**.
- **EF**: voor verkeer dat lage loss, latency en jitter vereist. De DSCP-waarde is **46**.

### Assured Forwarding (AF)

- Definieert **vier verkeersklassen**.
- Alle packets in een klasse hebben dezelfde prioriteit.
- Binnen elke klasse zijn er **drie niveaus van drop precedence**. Hogere drop precedence betekent dat het packet bij congestie eerder wordt weggegooid.

De naamgeving is `AFxy`, waarbij `x` de klasse is (1 tot en met 4) en `y` de drop precedence (1 tot en met 3).

```text
        Drop precedence 1   Drop precedence 2   Drop precedence 3
Klasse 1     AF11                AF12                AF13
Klasse 2     AF21                AF22                AF23
Klasse 3     AF31                AF32                AF33
Klasse 4     AF41                AF42                AF43
```

- **AF41** krijgt de beste behandeling (hoogste prioriteit, laagste drop).
- **AF13** krijgt de slechtste behandeling (laagste prioriteit, hoogste drop).

### Class Selector (CS)

- Definieert **acht DSCP-waarden** voor achterwaartse compatibiliteit met IPP.
- De drie bits die voor DSCP zijn toegevoegd worden op 0 gezet, en de oorspronkelijke IPP-bits vormen de 8 waarden (CS0 tot en met CS7).

### RFC 4594

RFC 4594 is ontwikkeld met hulp van Cisco om al deze waarden samen te brengen en het gebruik ervan te standaardiseren. Enkele belangrijke aanbevelingen:

| Verkeerssoort | Markering |
|---|---|
| Voice traffic | EF |
| Interactive video | AF4x |
| Streaming video | AF3x |
| High priority data | AF2x |
| Best effort | DF |

## Trust boundaries

- De **trust boundary** van een netwerk bepaalt waar apparaten de QoS-markeringen van ontvangen berichten wel of niet vertrouwen.
- Markeringen **vertrouwd**: het apparaat stuurt het bericht door zonder de markeringen te wijzigen.
- Markeringen **niet vertrouwd**: het apparaat wijzigt de markeringen volgens het ingestelde beleid.
- Is er een IP-telefoon op een switchpoort aangesloten, dan wordt aangeraden de trust boundary naar de IP-telefoon te verplaatsen. Dit stel je in op de switchpoort waar de telefoon op zit.
- Als een gebruiker het verkeer van zijn pc met hoge prioriteit markeert, wordt die markering gewijzigd (niet vertrouwd).

## Queuing en congestiebeheer

- Ontvangt een netwerkapparaat verkeer sneller dan het via de juiste interface kan doorsturen, dan worden packets in de queue van die interface geplaatst.
- Is de queue vol, dan worden packets die niet passen weggegooid (**tail drop**).
- **RED** en **WRED** gooien packets al eerder weg om tail drop te voorkomen.
- Een essentieel onderdeel van QoS is het gebruik van **meerdere queues**. Hier speelt classificatie een rol: het apparaat kan verkeer matchen op basis van factoren zoals DSCP-markeringen in de IP-header en het in de juiste queue plaatsen.
- Een apparaat kan maar één frame tegelijk via een interface versturen. Daarom bepaalt een **scheduler** uit welke queue het volgende verkeer wordt doorgestuurd.
- **Prioritering** laat de scheduler bepaalde queues voorrang geven.

### Weighted Round-Robin

Een veelgebruikte schedulingmethode is **weighted round-robin**:

- **Round-robin**: packets worden om de beurt uit elke queue gehaald.
- **Weighted**: uit queues met hoge prioriteit wordt telkens meer data gehaald als de scheduler die queue bereikt.

### CBWFQ (Class Based Weighted Fair Queuing)

- Een populaire schedulingmethode.
- Gebruikt een weighted round-robin-scheduler en garandeert elke queue bij congestie een bepaald **percentage van de bandbreedte** van de interface.

> [!LET OP] Round-robin scheduling is niet ideaal voor spraak en video. Ook met een gegarandeerd minimum aan bandbreedte kan round-robin delay en jitter veroorzaken, omdat zelfs queues met hoge prioriteit op hun beurt moeten wachten.

### LLQ (Low Latency Queuing)

- Wijst één (of meer) queues aan als **strict priority queues**.
- Als er verkeer in zo'n queue staat, pakt de scheduler **altijd** het volgende packet uit die queue totdat hij leeg is.
- Dit is zeer effectief om delay en jitter van spraak en video te verminderen.
- Nadeel: andere queues kunnen "verhongeren" (starvation) als er altijd verkeer in de strict priority queue staat.
  - **Policing** kan de hoeveelheid verkeer in de strict priority queue beperken, zodat die niet alle bandbreedte van de link opeist.

## Shaping en policing

Traffic shaping en policing beheersen allebei de **snelheid** van verkeer.

| Methode | Gedrag |
|---|---|
| Shaping | Buffert verkeer in een queue als de verkeerssnelheid boven de ingestelde snelheid komt |
| Policing | **Dropt** verkeer als de snelheid boven de ingestelde snelheid komt. Kan het verkeer ook **opnieuw markeren** in plaats van droppen |

Bij policing:

- "Burst"-verkeer boven de ingestelde snelheid wordt korte tijd toegestaan.
- Dat past bij dataverkeer, dat meestal "bursty" is (geen constante stroom).
- De toegestane hoeveelheid burst is instelbaar.

In beide gevallen kan classificatie worden gebruikt om voor verschillende verkeerssoorten verschillende snelheden in te stellen.

> [!INFO] Waarom zou je de snelheid van verzonden of ontvangen verkeer willen beperken? Bijvoorbeeld omdat een provider je maar een bepaalde snelheid levert (of berekent), of om te voorkomen dat een soort verkeer alle bandbreedte opeist.

## Onthoud

- Classificatie herkent verkeer (ACL, NBAR, PCP, DSCP); marking labelt het.
- PCP (CoS, 3 bits, 802.1p) werkt alleen met een dot1q-tag; 0 is best effort, 3 call signaling, 5 spraak.
- DSCP zit in de ToS-byte (6 bits DSCP + 2 bits ECN).
- DF = 0, EF = 46, AF = 4 klassen x 3 drop precedences (AF41 beste, AF13 slechtste), CS = 8 waarden voor IPP-compatibiliteit.
- RFC 4594: voice EF, interactive video AF4x, streaming video AF3x, high priority data AF2x, best effort DF.
- Trust boundary: verplaats die naar de IP-telefoon; niet-vertrouwde markeringen worden herschreven.
- CBWFQ garandeert een percentage bandbreedte; LLQ gebruikt een strict priority queue voor spraak en video.
- Shaping buffert, policing dropt (of markeert opnieuw).

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 47: QoS (deel 2), uitleg](https://www.youtube.com/watch?v=4vurfhVjcMM)
- [Dag 47: lab, QoS](https://www.youtube.com/watch?v=63tD4t8189k)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
