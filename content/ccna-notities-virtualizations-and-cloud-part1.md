---
id: ccna-notitie-virtualizations-and-cloud-part1
title: Virtualisatie en Cloud deel 1
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe virtualisatie met type 1 en type 2 hypervisors werkt, wat virtuele netwerken zijn, en de cloud volgens NIST met vijf kenmerken, drie servicemodellen en vier deploymentmodellen.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [hypervisor, VM, cloud, SaaS, PaaS, IaaS]
tags: [ccna, cursusnotities, virtualisatie, hypervisor, VM, cloud computing, NIST, SaaS, PaaS, IaaS]
wp: [B1-K2-W1]
related: [ccna-notitie-virtualization-containers, ccna-notitie-virtualization-vrf-part3, ccna-notitie-wan-architectures, ccna-notitie-lan-architectures]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Virtualisatie laat meerdere besturingssystemen op één fysieke server draaien. De cloud bouwt hierop voort door IT-diensten op aanvraag als "service" aan te bieden. In deze notitie leer je beide onderwerpen en de begrippen die erbij horen.

## Virtuele servers

- Cisco staat vooral bekend om netwerkapparaten (routers, switches, firewalls), maar levert ook hardware-servers, zoals **UCS** (Unified Computing System).
- De grootste leveranciers van hardware-servers zijn onder andere Dell, EMC, HPE en IBM.

## Servers vóór virtualisatie

- Vóór virtualisatie was er een één-op-één relatie tussen een fysieke server en een besturingssysteem (OS).
- In dat OS draaiden applicaties die diensten leverden (webserver, e-mailserver enzovoort).
- Eén fysieke server voor de webserver, één voor de e-mailserver, één voor de databaseserver, enzovoort.
- Dit is om meerdere redenen inefficiënt:
  - Elke fysieke server is duur en neemt ruimte, stroom enzovoort in beslag.
  - De bronnen van elke fysieke server (CPU, RAM, opslag, NIC) worden meestal onderbenut.

## Virtualisatie met een type 1 hypervisor

- Virtualisatie doorbreekt de één-op-één relatie tussen hardware en OS, zodat meerdere besturingssystemen op één fysieke server draaien.
- Elke instantie heet een **VM** (Virtual Machine).
- Een **hypervisor** beheert en verdeelt de hardwarebronnen (CPU, RAM enzovoort) over elke VM.
- Een andere naam voor een hypervisor is **VMM** (Virtual Machine Monitor).
- De hypervisor die direct op de hardware draait heet een **type 1 hypervisor**.
  - Voorbeelden: VMware ESXi, Microsoft Hyper-V.
- Type 1 hypervisors heten ook *bare-metal hypervisors*, omdat ze direct op de hardware ("metal") draaien. Een andere term is *native hypervisor*.
- Dit is het type hypervisor in datacenteromgevingen.

```text
Type 1:  [VM][VM][VM]
         [Hypervisor]
         [Hardware]
```

## Virtualisatie met een type 2 hypervisor

- Een **type 2 hypervisor** draait als programma op een OS, zoals een gewoon computerprogramma.
  - Voorbeelden: VMware Workstation, Oracle VirtualBox.
- Het OS dat direct op de hardware draait heet het **host OS**.
- Het OS in een VM heet een **guest OS**.
- Een andere naam voor een type 2 hypervisor is *hosted hypervisor*.
- Type 2 hypervisors worden zelden in datacenters gebruikt, maar zijn gebruikelijk op persoonlijke apparaten (bijvoorbeeld als een Mac- of Linux-gebruiker een app nodig heeft die alleen op Windows draait, of andersom).

```text
Type 2:  [VM][VM][VM]
         [Hypervisor-programma]
         [Host OS]
         [Hardware]
```

## Waarom virtualisatie?

| Voordeel | Uitleg |
|---|---|
| **Partitioning** | Meerdere besturingssystemen op één fysieke machine. Systeembronnen worden verdeeld over de virtuele machines. |
| **Isolation** | Fault- en security-isolatie op hardwareniveau. Prestaties blijven behouden dankzij geavanceerde resourcecontroles. |
| **Encapsulation** | De volledige status van een virtuele machine wordt in bestanden opgeslagen. VM's verplaats en kopieer je net zo makkelijk als bestanden. |
| **Hardware independence** | Elke virtuele machine kan op elke fysieke server worden uitgerold of ernaartoe worden verplaatst. |

## Virtuele netwerken

- VM's zijn met elkaar en met het externe netwerk verbonden via een **virtuele switch (vSwitch)** die op de hypervisor draait.
- Net als een fysieke switch kunnen de interfaces van de vSwitch werken als **access**- of **trunk**-poorten en VLAN's gebruiken om VM's op Layer 2 te scheiden.
- Interfaces op de vSwitch verbinden met de fysieke NIC('s) van de server om met het externe netwerk te communiceren.

## Introductie cloud computing

Traditionele IT-infrastructuur was een combinatie van het volgende:

- **On-premises**
  - Alle servers, netwerkapparaten en andere infrastructuur staan op bedrijfsterrein.
  - Alle apparatuur wordt gekocht en is eigendom van het bedrijf dat het gebruikt.
  - Het bedrijf is verantwoordelijk voor ruimte, stroom en koeling.
- **Co-location**
  - Datacenters verhuren ruimte aan klanten om hun infrastructuur (servers, netwerkapparaten) te plaatsen.
  - Het datacenter levert ruimte, elektriciteit en koeling.
  - De servers, netwerkapparaten enzovoort blijven de verantwoordelijkheid van de klant, hoewel ze niet op het terrein van de klant staan.

**Clouddiensten** zijn een alternatief dat enorm populair is en blijft groeien. De meeste mensen associëren "cloud" met publieke cloudproviders zoals AWS. Dat is het meest voorkomende gebruik, maar niet het enige.

## Clouddiensten volgens NIST

Het Amerikaanse **NIST** (National Institute of Standards and Technology) definieerde cloud computing in **SP 800-145** (Special Publication). Daarin staan:

- vijf essentiële kenmerken
- drie servicemodellen
- vier deploymentmodellen

### De vijf essentiële kenmerken

| Kenmerk | Uitleg |
|---|---|
| **On-demand self-service** | De klant kan de dienst vrij gebruiken (of stoppen), via een webportaal, zonder rechtstreeks contact met de serviceprovider. |
| **Broad network access** | De dienst is beschikbaar via standaard netwerkverbindingen (internet of private WAN) en toegankelijk met veel soorten apparaten. |
| **Resource pooling** | De provider biedt een pool van bronnen. Vraagt een klant een dienst aan (bijvoorbeeld een nieuwe VM), dan worden de bronnen uit de gedeelde pool toegewezen. |
| **Rapid elasticity** | Klanten kunnen hun dienst in de cloud snel uitbreiden (nieuwe VM's, meer opslag) uit een pool die oneindig lijkt, en net zo snel weer inkrimpen. |
| **Measured service** | De provider meet het gebruik van de klant, en de klant kan dat zelf ook meten. Er wordt op gebruik gefactureerd (bijvoorbeeld X dollar per gigabyte opslag per dag). |

### De drie servicemodellen

In cloud computing wordt alles als "service" aangeboden. In plaats van dat de gebruiker een fysieke server koopt, in een rack monteert, de hypervisor installeert, de VM aanmaakt enzovoort, biedt de serviceprovider dit alles als dienst aan. Er zijn veel diensten van het type "... as a service" (-aaS).

| Model | Betekenis | Voorbeelden |
|---|---|---|
| **SaaS** | Software as a Service | Microsoft Office 365 |
| **PaaS** | Platform as a Service | AWS Lambda, Google App Engine |
| **IaaS** | Infrastructure as a Service | Amazon EC2, Google Compute Engine |

### De vier deploymentmodellen

De meeste mensen denken bij "cloud" aan publieke cloudproviders zoals AWS, Azure en GCP. De publieke cloud is het meest voorkomende model, maar niet het enige.

**Private cloud**

- Wordt meestal alleen door grote bedrijven gebruikt.
- Hoewel de cloud privé is, kan hij eigendom zijn van een derde partij. AWS levert bijvoorbeeld private clouddiensten aan het Amerikaanse ministerie van Defensie (DoD).
- Een private cloud kan on-premises of off-premises zijn. Veel mensen denken dat "cloud" en "on-prem" twee verschillende dingen zijn, maar dat is niet altijd zo.
- Dezelfde soorten diensten als in publieke clouds (SaaS, PaaS, IaaS), maar de infrastructuur is gereserveerd voor één organisatie.

**Community cloud**

- Het minst voorkomende cloudmodel.
- Lijkt op private cloud, maar de infrastructuur is gereserveerd voor een specifieke groep of organisaties.

**Public cloud**

- Het meest voorkomende cloudmodel.
- Bekende publieke cloudproviders:
  - AWS
  - Microsoft Azure
  - GCP (Google Cloud Platform)
  - OCI (Oracle Cloud Infrastructure)
  - IBM Cloud
  - Alibaba Cloud

**Hybrid cloud**

- In feite elke combinatie van de voorgaande drie deploymentmodellen.
- Voorbeeld: een private cloud die bij behoefte kan uitbreiden (offloaden) naar een publieke cloud.

## Voordelen van cloud computing

| Voordeel | Uitleg |
|---|---|
| **Cost** | De **CapEx** (Capital Expense) voor het kopen van hardware en software, het opzetten van datacenters enzovoort wordt verlaagd of verdwijnt. |
| **Global scale** | Clouddiensten kunnen snel wereldwijd schalen en vanaf een geografische locatie dicht bij de klant worden aangeboden. |
| **Speed / agility** | Diensten worden op aanvraag geleverd en grote hoeveelheden bronnen zijn binnen enkele minuten beschikbaar. |
| **Productivity** | Veel tijdrovende taken vervallen, zoals het aanschaffen van fysieke servers, het racken, bekabelen, installeren en updaten van apparatuur. |
| **Reliability** | Back-ups in de cloud zijn eenvoudig. Data kan op meerdere locaties op verschillende geografische plekken worden gespiegeld voor disaster recovery. |

## Verbinding met publieke clouds

Bedrijven kunnen verbinden met een publieke cloud via het internet (meestal met een VPN) of via een private WAN-verbinding (zoals een leased line of MPLS) naar de cloudprovider.

## Onthoud

- Vóór virtualisatie draaide één OS op één fysieke server, wat inefficiënt was.
- Type 1 hypervisor (bare-metal, bijvoorbeeld ESXi, Hyper-V) draait direct op hardware en wordt in datacenters gebruikt.
- Type 2 hypervisor (hosted, bijvoorbeeld VirtualBox, VMware Workstation) draait als programma op een host OS.
- Voordelen van virtualisatie: partitioning, isolation, encapsulation en hardware independence.
- VM's verbinden via een vSwitch met access- en trunkpoorten en VLAN's.
- NIST SP 800-145 kent vijf kenmerken, drie servicemodellen (SaaS, PaaS, IaaS) en vier deploymentmodellen (private, community, public, hybrid).
- Voordelen van cloud: kosten (CapEx), wereldwijde schaal, snelheid, productiviteit en betrouwbaarheid.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 54: Virtualisatie en cloud (deel 1), uitleg](https://www.youtube.com/watch?v=_S3greGajJA)
- [Dag 54: lab, Oracle VirtualBox](https://www.youtube.com/watch?v=swqADfQk2jM)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
