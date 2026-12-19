---
id: ccna-notitie-software-defined-networking
title: Software Defined Networking (SDN), SD-Access en DNA Center
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe SDN het control plane centraliseert in een controller, hoe Cisco SD-Access met underlay, overlay en fabric werkt en wat DNA Center doet.
kind: concept
platform: Cisco DNA Center
version: CCNA 200-301
difficulty: gevorderd
tech: [SDN, SD-Access, DNA Center, VXLAN, LISP]
tags: [ccna, cursusnotities, sdn, sd-access, dna center, underlay, overlay, fabric, vxlan, lisp, intent-based networking]
wp: [B1-K2-W2]
related: [ccna-notitie-introduction-to-network-automation, ccna-notitie-rest-apis, ccna-notitie-ansible-puppet-chef, ccna-notitie-wan-architectures]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Bij Software Defined Networking beheer je een netwerk centraal vanuit een controller in plaats van apparaat voor apparaat. Dit artikel laat zien hoe Cisco dit doet met SD-Access en DNA Center, en hoe dat verschilt van traditioneel netwerkbeheer.

## SDN-herhaling

- **Software Defined Networking (SDN)** is een aanpak waarbij het control plane wordt gecentraliseerd in een applicatie die een *controller* heet.
- Traditionele control planes gebruiken een gedistribueerde architectuur.
- Een SDN-controller centraliseert control-plane-functies, zoals het berekenen van routes.
- De controller kan via API's programmatisch met de netwerkapparaten communiceren.
- De **SBI** (Southbound Interface) wordt gebruikt voor communicatie tussen de controller en het netwerkapparaat dat hij beheert.
- De **NBI** (Northbound Interface) laat ons met scripts en applicaties met de controller communiceren.

```text
Applicaties / scripts
        |
       NBI (bijv. REST API)
        |
   SDN-controller
        |
       SBI (bijv. NETCONF, RESTCONF)
        |
  Netwerkapparaten
```

## Cisco SD-Access

- **Cisco SD-Access** is de SDN-oplossing van Cisco voor het automatiseren van campus-LAN's.
    - **ACI** (Application Centric Infrastructure) is de SDN-oplossing voor datacenternetwerken.
    - **SD-WAN** is de SDN-oplossing voor WAN's.
- **Cisco DNA (Digital Network Architecture) Center** is de controller in het hart van SD-Access.

De drie begrippen:

| Begrip | Uitleg |
|--------|--------|
| Underlay | Het onderliggende fysieke netwerk van apparaten en verbindingen (bedraad en draadloos) dat IP-connectiviteit biedt, bijvoorbeeld met IS-IS. Denk aan multilayer switches en hun verbindingen. |
| Overlay | Het virtuele netwerk dat bovenop het fysieke underlay-netwerk wordt gebouwd. |
| Fabric | De combinatie van overlay en underlay: het fysieke en virtuele netwerk als geheel. |

## SD-Access underlay

- Het doel van de underlay is het ondersteunen van de VXLAN-tunnels van de overlay.
- Switches hebben in SD-Access drie rollen:
    - **Edge nodes** verbinden met end hosts.
    - **Border nodes** verbinden met apparaten buiten het SD-Access-domein, bijvoorbeeld WAN-routers.
    - **Control nodes** gebruiken **LISP** (Locator ID Separation Protocol) voor diverse control-plane-functies.

Twee manieren van uitrollen:

- **Brownfield deployment**: je voegt SD-Access toe aan het bestaande netwerk, als hardware en software dat ondersteunen (zoek op "Cisco SD-ACCESS compatibility matrix"). DNA Center configureert in dat geval de underlay niet.
- **Greenfield deployment**: een nieuw netwerk, waarbij DNA Center de optimale SD-Access-underlay configureert:
    - Alle switches zijn Layer 3 en gebruiken IS-IS als routingprotocol.
    - Alle verbindingen tussen switches zijn routed ports, dus STP is niet nodig.
    - Edge nodes (access switches) zijn de default gateway van de end hosts (*routed access layer*).

## SD-Access overlay

- **LISP** levert het control plane van SD-Access.
    - Er wordt een lijst bijgehouden met koppelingen van **EID's** (endpoint identifiers) naar **RLOC's** (routing locators).
    - EID's identificeren end hosts die op edge switches zijn aangesloten.
    - RLOC's identificeren de edge switch via welke de end host bereikt kan worden.
    - Over LISP valt veel meer te vertellen, maar je ziet al hoe het verschilt van een traditioneel control plane.
- **Cisco TrustSec (CTS)** zorgt voor policy control (QoS, beveiligingsbeleid enzovoort).
- **VXLAN** levert het data plane van SD-Access.

| Onderdeel | Functie in SD-Access |
|-----------|----------------------|
| LISP | Control plane |
| VXLAN | Data plane |
| Cisco TrustSec | Policy plane (QoS, security policy) |

## Cisco DNA Center

DNA Center heeft twee hoofdrollen:

- De SDN-controller in SD-Access.
- Een netwerkbeheerder (network manager) in een traditioneel netwerk (zonder SD-Access).

Eigenschappen:

- DNA Center is een applicatie die op Cisco UCS-serverhardware wordt geïnstalleerd.
- Het heeft een REST API waarmee je met DNA Center kunt communiceren.
- De SBI ondersteunt protocollen als NETCONF en RESTCONF, naast traditionele protocollen als Telnet, SSH en SNMP.
- DNA Center maakt **Intent-Based Networking (IBN)** mogelijk. De engineer geeft aan wat het gewenste netwerkgedrag is (de intent) en DNA Center zorgt voor de details van de configuraties en policies op de apparaten.

Waarom intent?

- Traditioneel beveiligingsbeleid met ACL's kan erg omslachtig worden.
- ACL's kunnen duizenden regels bevatten.
- De bedoeling van regels raakt in de loop van de tijd vergeten, zeker als engineers vertrekken en nieuwe het overnemen.

Met DNA Center beschrijft de engineer de intent van het beleid, bijvoorbeeld:

- Groep A mag niet met groep B communiceren.
- Groep A mag bij server X, maar niet bij server Y.

DNA Center regelt de exacte implementatie van dat beleid.

> [!INFO] Cisco biedt een publieke DNA Center-sandbox (sandboxdnac.cisco.com) om mee te oefenen. De inloggegevens vind je op de DevNet-site.

## DNA Center versus traditioneel netwerkbeheer

| Aspect | Traditioneel beheer | DNA Center-gebaseerd beheer |
|--------|---------------------|------------------------------|
| Configuratie | Apparaten één voor één via SSH of console | Centraal beheerd en bewaakt via de DNA Center-GUI of andere applicaties via de REST API |
| Voor uitrol | Apparaten handmatig via console geconfigureerd | Nieuwe apparaten krijgen automatisch hun configuratie van DNA Center |
| Beleid | Configuraties en policies per apparaat | Configuraties en policies centraal beheerd |
| Intentie | De engineer configureert zelf elk detail | De beheerder geeft de gewenste netwerkgedrag aan, DNA Center zet dit om in configuraties |
| Software | Per apparaat bijwerken | Softwareversies centraal beheerd; DNA Center kan cloudservers op nieuwe versies controleren en de apparaten bijwerken |
| Nieuwe uitrol | Duurt lang door handwerk | Veel sneller |
| Fouten | Meer kans door handmatig werk | Minder kans op fouten |

## Onthoud

- SDN centraliseert het control plane in een controller; SBI praat naar de apparaten, NBI naar applicaties.
- SD-Access is voor campus-LAN's, ACI voor datacenters, SD-WAN voor WAN's.
- Underlay is het fysieke netwerk, overlay het virtuele netwerk, fabric is beide samen.
- Edge nodes verbinden hosts, border nodes verbinden naar buiten, control nodes gebruiken LISP.
- Greenfield: Layer 3-switches met IS-IS, routed ports (geen STP), edge nodes als default gateway.
- LISP is het control plane, VXLAN het data plane, TrustSec de policy.
- DNA Center is SDN-controller (SD-Access) en netwerkbeheerder, heeft een REST API en ondersteunt Intent-Based Networking.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 62: Software-Defined Networking, uitleg](https://www.youtube.com/watch?v=7HhWCeXDTpA)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
