---
id: ccna-notitie-introduction-to-network-automation
title: Introduction to Network Automation (planes en SDN)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert waarom netwerkautomatisering nuttig is, wat de data plane, control plane en management plane doen en hoe SDN met southbound en northbound interfaces werkt.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [SDN, data plane, control plane, management plane, API]
tags: [ccna, cursusnotities, automatisering, automation, SDN, data plane, control plane, management plane, ASIC, TCAM, API]
wp: [B1-K2-W2]
related: [ccna-notitie-software-defined-networking, ccna-notitie-rest-apis, ccna-notitie-json-xml-yaml, ccna-notitie-ansible-puppet-chef]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Eerdere versies van de CCNA richtten zich op het traditionele model van netwerkbeheer. De huidige versie doet dat ook, maar van kandidaten wordt verwacht dat ze een basisbegrip hebben van onderwerpen rond netwerkautomatisering. In het traditionele model beheren engineers apparaten één voor één via de CLI, bijvoorbeeld met SSH.

## Nadelen van apparaten één voor één configureren

- Typefouten en andere kleine fouten komen vaak voor.
- Het is tijdrovend en erg inefficiënt in grote netwerken.
- Het is moeilijk te garanderen dat alle apparaten voldoen aan de standaardconfiguratie van de organisatie.

## Voordelen van netwerkautomatisering

- Menselijke fouten (typefouten enzovoort) nemen af.
- Netwerken worden veel beter schaalbaar en kunnen in een fractie van de tijd worden gerealiseerd:
  - Nieuwe uitrol.
  - Netwerkbrede wijzigingen.
  - Troubleshooting.
- Netwerkbrede policy compliance is te waarborgen:
  - Standaardconfiguraties.
  - Softwareversies.
- Door de hogere efficiëntie dalen de operationele kosten (OPEX) van het netwerk, omdat elke taak minder manuren kost.

Tools en methoden om taken in het netwerk te automatiseren:

```text
- SDN (Software-Defined Networking)
- Ansible
- Puppet
- Python-scripts
- enzovoort
```

## Logische "planes" van netwerkfuncties

**Wat doet een router?**

- Hij stuurt berichten door tussen netwerken door informatie in de Layer 3-header te bekijken.
- Hij gebruikt een routeringsprotocol zoals OSPF om route-informatie met andere routers te delen en een routeringstabel op te bouwen.
- Hij gebruikt ARP om een ARP-tabel op te bouwen die IP-adressen aan MAC-adressen koppelt.
- Hij gebruikt syslog om gebeurtenissen te loggen.
- En nog veel meer.

**Wat doet een switch?**

- Hij stuurt berichten door binnen een LAN door informatie in de Layer 2-header te bekijken.
- Hij gebruikt STP om te zorgen dat er geen Layer 2-loops in het netwerk zijn.
- Hij bouwt een MAC-adrestabel op door het bron-MAC-adres van frames te bekijken.
- Hij gebruikt syslog om gebeurtenissen te loggen.
- Hij laat een gebruiker er via SSH mee verbinden om hem te beheren.

De functies van netwerkapparaten kunnen logisch worden onderverdeeld in drie *planes*:

```text
- DATA PLANE
- CONTROL PLANE
- MANAGEMENT PLANE
```

### Hardwareverwerking: CPU versus ASIC

- De operaties van de management plane en de control plane worden meestal door de CPU afgehandeld.
- Voor de data plane is dat ongewenst, omdat CPU-verwerking relatief traag is.
- In plaats daarvan wordt een gespecialiseerde hardwarechip gebruikt: een **ASIC** (Application-Specific Integrated Circuit), een chip die voor één specifiek doel is gebouwd.
- Voorbeeld met een switch:
  - Bij ontvangst van een frame is de ASIC (niet de CPU) verantwoordelijk voor de switchinglogica.
  - De MAC-adrestabel staat in een soort geheugen dat **TCAM** (Ternary Content-Addressable Memory) heet. Een andere veelgebruikte naam voor de MAC-adrestabel is **CAM-tabel**.
  - De ASIC voert het bestemmings-MAC-adres van het frame in het TCAM in, dat de bijpassende vermelding uit de MAC-adrestabel teruggeeft.
  - Het frame wordt daarna via de juiste interface doorgestuurd.
- Moderne routers gebruiken een vergelijkbare hardware-data plane: een ASIC voor de forwarding-logica en tabellen in TCAM.

> [!INFO] Samenvatting: als een apparaat control- of managementverkeer ontvangt dat voor zichzelf bestemd is, verwerkt de CPU dat. Als het dataverkeer ontvangt dat door het apparaat moet worden doorgestuurd, verwerkt de ASIC dat voor maximale snelheid.

## Data plane

- Alle taken om gebruikersdata van de ene interface naar de andere door te sturen horen bij de data plane.
- Een router ontvangt een bericht, zoekt de meest specifieke passende route in de routeringstabel en stuurt het via de juiste interface naar de next hop.
  - Hij verwijdert ook de oorspronkelijke Layer 2-header (de-encapsulation) en verpakt het opnieuw met een nieuwe header voor het MAC-adres van de next hop.
- Een switch ontvangt een bericht, kijkt naar het bestemmings-MAC-adres en stuurt het via de juiste interface door (of flooded het).
  - Hieronder vallen ook functies zoals het toevoegen en verwijderen van 802.1Q VLAN-tags.
- NAT (het wijzigen van bron- en bestemmingsadressen vóór het doorsturen) hoort bij de data plane.
- Beslissen om berichten door te sturen of te laten vallen door ACL's, port security enzovoort hoort bij de data plane.
- De data plane heet ook de **forwarding plane**.

## Control plane

Waarop baseert de data plane van een apparaat zijn forwardingbeslissingen?

- Routeringstabel.
- MAC-adrestabel.
- ARP-tabel.
- STP.
- Enzovoort.

Functies die deze tabellen opbouwen (en andere functies die de data plane beïnvloeden) horen bij de control plane.

- De control plane *stuurt* wat de data plane doet, bijvoorbeeld door de routeringstabel van de router op te bouwen.
- De control plane doet *overhead*-werk:
  - OSPF stuurt zelf geen gebruikerspakketten door, maar vertelt de data plane hoe pakketten moeten worden doorgestuurd.
  - STP is niet direct betrokken bij het doorsturen van frames, maar vertelt de data plane welke interfaces wel en niet gebruikt mogen worden.
  - ARP-berichten zijn geen gebruikersdata, maar bouwen een ARP-tabel op die wordt gebruikt bij het doorsturen van data.

## Management plane

- Net als de control plane doet de management plane overhead-werk, maar hij beïnvloedt het doorsturen van berichten in de data plane niet direct.
- De management plane bestaat uit protocollen waarmee apparaten worden beheerd:

| Protocol | Functie |
|---|---|
| SSH / Telnet | Verbinden met de CLI van een apparaat om het te configureren en te beheren |
| Syslog | Gebeurtenissen op het apparaat loggen |
| SNMP | De werking van het apparaat monitoren |
| NTP | Nauwkeurige tijd op het apparaat bijhouden |

## Software-Defined Networking (SDN)

- SDN is een aanpak waarbij de control plane wordt gecentraliseerd in een applicatie die een *controller* heet.
- SDN heet ook Software-Defined Architecture (SDA) of controller-based networking.
- Traditionele control planes gebruiken een gedistribueerde architectuur. Elke router in het netwerk draait bijvoorbeeld OSPF, de routers delen routeringsinformatie en berekenen elk hun voorkeursroutes naar elke bestemming.
- Een SDN-controller centraliseert control plane-functies zoals het berekenen van routes.
  - Dit is slechts een voorbeeld. Hoeveel van de control plane wordt gecentraliseerd verschilt sterk.
- De controller kan programmatisch met de netwerkapparaten communiceren via **API's** (Application Programming Interface).

### Southbound interface (SBI)

- De SBI wordt gebruikt voor communicatie tussen de controller en de netwerkapparaten die hij bestuurt.
- Hij bestaat meestal uit een communicatieprotocol en een API.
- API's faciliteren de uitwisseling van gegevens tussen programma's.
  - Data wordt uitgewisseld tussen de controller en de netwerkapparaten.
  - Met een API op de netwerkapparaten kan de controller informatie van de apparaten opvragen, hun data plane-tabellen beheren enzovoort.
- Voorbeelden van SBI's:
  - OpenFlow
  - Cisco OpFlex
  - Cisco OnePK (Open Network Environment Platform Kit)
  - NETCONF

### Northbound interface (NBI)

Via de SBI communiceert de controller met de beheerde apparaten en verzamelt hij informatie over:

- De apparaten in het netwerk.
- De topologie (hoe de apparaten met elkaar zijn verbonden).
- De beschikbare interfaces op elk apparaat.
- Hun configuraties.

Met de NBI kun je:

- Met de controller communiceren.
- Bij de data komen die hij over het netwerk verzamelt.
- Het netwerk programmeren.
- Via de SBI wijzigingen in het netwerk doorvoeren.

Verdere punten:

- Een **REST API** (Representational State Transfer) wordt op de controller gebruikt als interface waarmee applicaties met hem communiceren.
- **OSGi** (Java Open Services Gateway Initiative) is een op Java gebaseerde NBI-API.
- Data wordt verstuurd in een gestructureerd (*geserialiseerd*) formaat zoals JSON of XML. Dat maakt het makkelijker voor programma's om de data te gebruiken.

## Automatisering in traditionele netwerken versus SDN

Ook in traditionele netwerkarchitecturen kun je taken automatiseren:

- Je kunt scripts schrijven (bijvoorbeeld in Python) om commando's naar veel apparaten tegelijk te sturen.
- Python met goed gebruik van reguliere expressies kan de uitvoer van `show`-commando's doorzoeken om informatie over netwerkapparaten te verzamelen.

De robuuste, gecentraliseerde data die SDN-controllers verzamelen, maakt deze functies echter veel makkelijker:

- De controller verzamelt informatie over alle apparaten in het netwerk.
- Northbound API's geven applicaties toegang tot informatie in een formaat dat programma's makkelijk begrijpen (bijvoorbeeld JSON en XML).
- De gecentraliseerde data maakt netwerkbrede analyse mogelijk.
- SDN-tools bieden de voordelen van automatisering zonder scripts of apps van derden. Je hebt geen expertise in automatisering nodig om SDN-tools te gebruiken.
- API's laten applicaties van derden wel met de controller communiceren, wat zeer krachtig kan zijn.

> [!INFO] SDN en automatisering zijn niet hetzelfde, maar de SDN-architectuur maakt het automatiseren van allerlei taken in het netwerk via de SDN-controller en API's een stuk eenvoudiger.

## Onthoud

- Automatisering vermindert fouten, versnelt uitrol en zorgt voor naleving van standaardconfiguraties en softwareversies. Dat verlaagt de OPEX.
- Drie planes: data plane (doorsturen van gebruikersdata, ook forwarding plane genoemd), control plane (bouwt de tabellen op die de data plane gebruikt, zoals OSPF, STP en ARP) en management plane (SSH, Telnet, syslog, SNMP, NTP).
- De data plane draait op een ASIC met tabellen in TCAM. Control- en managementverkeer naar het apparaat zelf verwerkt de CPU.
- SDN centraliseert de control plane in een controller.
- SBI: controller naar apparaten (OpenFlow, OpFlex, OnePK, NETCONF). NBI: applicaties naar controller (REST API, OSGi) met data in JSON of XML.
- Automatisering kan ook in traditionele netwerken met scripts, maar SDN maakt het eenvoudiger.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 59: Inleiding tot netwerkautomatisering, uitleg](https://www.youtube.com/watch?v=4tsBgMCPVuc)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
