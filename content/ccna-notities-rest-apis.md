---
id: ccna-notitie-rest-apis
title: REST APIs, HTTP-verbs en statuscodes
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe REST APIs werken met CRUD-operaties, HTTP-verbs, requests en statuscodes, en wat de constraints van een RESTful architectuur zijn.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [REST API, HTTP, CRUD, JSON]
tags: [ccna, cursusnotities, rest, api, http, crud, statuscodes, stateless, devnet, restful]
wp: [B1-K2-W2]
related: [ccna-notitie-json-xml-yaml, ccna-notitie-software-defined-networking, ccna-notitie-introduction-to-network-automation, ccna-notitie-restapi-authentication]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

REST APIs zijn de standaardmanier waarop applicaties met een SDN-controller of andere diensten praten. In dit artikel zie je hoe een API-aanroep eruitziet, welke HTTP-verbs en statuscodes er bestaan en aan welke regels een RESTful API moet voldoen.

## API-herhaling

- Een **API** (Application Programming Interface) is een software-interface waarmee twee applicaties met elkaar kunnen communiceren.
- API's zijn niet alleen essentieel voor netwerkautomatisering, maar voor allerlei soorten applicaties.
- In een SDN-architectuur worden API's gebruikt voor de communicatie tussen apps en de SDN-controller (via de NBI) en tussen de SDN-controller en de netwerkapparaten (via de SBI).
- De NBI gebruikt meestal REST APIs.
- NETCONF en RESTCONF zijn populaire southbound API's.

## CRUD-operaties en HTTP-verbs

**CRUD** (Create, Read, Update, Delete) zijn de operaties die je met REST APIs uitvoert.

| Operatie | Doel | Voorbeeld |
|----------|------|-----------|
| Create | Nieuwe variabelen aanmaken en een beginwaarde geven | Maak variabele `ip_address` aan met waarde `10.1.1.1` |
| Read | De waarde van een variabele lezen | Lees de waarde van `ip_address` (`10.1.1.1`) |
| Update | De waarde van een variabele wijzigen | Wijzig `ip_address` van `10.1.1.1` naar `10.2.3.4` |
| Delete | Variabelen verwijderen | Verwijder variabele `ip_address` |

- HTTP gebruikt *verbs* (ook wel *methods* genoemd) die op deze CRUD-operaties aansluiten.
- REST APIs gebruiken meestal HTTP.

| CRUD | HTTP-verb |
|------|-----------|
| Create | POST |
| Read | GET |
| Update | PUT / PATCH |
| Delete | DELETE |

## HTTP request

Wanneer een HTTP-client een request naar een HTTP-server stuurt, bevat de HTTP-header onder andere:

- Een HTTP-verb (bijvoorbeeld GET).
- Een **URI** (Uniform Resource Identifier) die aangeeft tot welke resource de client toegang wil.

Een request kan extra headers bevatten die aanvullende informatie aan de server doorgeven. Een voorbeeld is de `Accept`-header, die de server vertelt welk(e) datatype(s) naar de client teruggestuurd mogen worden.

```text
Accept: application/json
Accept: application/xml
```

Lijsten met standaard HTTP-headers vind je in de MDN-documentatie en op Wikipedia (List of HTTP header fields).

Wanneer een REST-client een API-call (request) naar een REST-server doet, stuurt hij een HTTP request zoals hierboven.

> [!INFO] REST APIs hoeven geen HTTP te gebruiken voor de communicatie, maar HTTP is wel de meest gebruikte keuze.

## HTTP response

De response van de server bevat een **statuscode** die aangeeft of de request is geslaagd of mislukt, plus andere details. Het eerste cijfer geeft de klasse van de response aan.

| Klasse | Betekenis |
|--------|-----------|
| 1xx | Informational: request ontvangen, verwerking gaat door |
| 2xx | Successful: request succesvol ontvangen, begrepen en geaccepteerd |
| 3xx | Redirection: er is verdere actie nodig om de request af te ronden |
| 4xx | Client Error: request bevat een syntaxfout of kan niet worden uitgevoerd |
| 5xx | Server Error: de server kon een ogenschijnlijk geldige request niet uitvoeren |

Voorbeelden per klasse:

| Code | Betekenis |
|------|-----------|
| 102 Processing | De server heeft de request ontvangen en verwerkt hem, maar de response is nog niet beschikbaar |
| 200 OK | De request is geslaagd |
| 201 Created | De request is geslaagd en er is een nieuwe resource aangemaakt |
| 301 Moved Permanently | De gevraagde resource is verplaatst; de server geeft de nieuwe locatie aan |
| 401 Unauthorized | De client moet zich authenticeren om een antwoord te krijgen (403 Forbidden betekent dat de toegang is geweigerd) |
| 404 Not Found | De gevraagde resource is niet gevonden |
| 500 Internal Server Error | De server kreeg iets onverwachts waar hij niet mee om kan gaan |

## REST

- REST staat voor **Representational State Transfer**.
- REST APIs heten ook REST-based APIs of RESTful APIs.
- REST is geen specifieke API. Het beschrijft een set regels over hoe de API zou moeten werken.
- Voor communicatie over een netwerk zijn netwerkprotocollen nodig. Voor REST APIs is HTTP(S) de meest gebruikte keuze.

De zes constraints van een RESTful architectuur:

- Stateless
- Layered system
- Uniform Interface
- Client-Server
- Cacheable of non-cacheable
- Code-on-Demand (optioneel)

### Client-Server

- REST APIs gebruiken een client-server-architectuur.
- De client gebruikt API-calls (HTTP requests) om bij de resources op de server te komen.
- Door de scheiding tussen client en server kunnen beide onafhankelijk van elkaar veranderen en doorontwikkeld worden.
- Wanneer de client- of serverapplicatie verandert, mag de interface ertussen niet breken.

### Stateless

- REST API-uitwisselingen zijn **stateless**.
- Elke API-uitwisseling is een losse gebeurtenis, onafhankelijk van alle eerdere uitwisselingen tussen client en server.
- De server bewaart geen informatie over eerdere requests van de client om te bepalen hoe hij op nieuwe requests moet reageren.
- Als authenticatie nodig is, moet de client zich bij elke request opnieuw authenticeren.
- TCP is een voorbeeld van een stateful protocol; UDP is een voorbeeld van een stateless protocol.

> [!INFO] REST APIs gebruiken HTTP, en HTTP gebruikt TCP (stateful) als Layer 4-protocol. HTTP en REST APIs zelf zijn echter niet stateful. De functies van elke laag staan los van elkaar.

### Cacheable of non-cacheable

- REST APIs moeten caching van data ondersteunen.
- *Caching* is het opslaan van data voor later gebruik. Je computer kan bijvoorbeeld veel onderdelen van een webpagina cachen, zodat niet bij elk bezoek de hele pagina opnieuw hoeft te worden opgehaald. Dat verbetert de prestaties voor de client en verlaagt de belasting van de server.
- Niet alle resources hoeven cacheable te zijn, maar cacheable resources MOETEN als cacheable worden aangemerkt.

## REST API-calls met Cisco DevNet

- **Cisco DevNet** is het developer-programma van Cisco voor ontwikkelaars en IT-professionals die applicaties en integraties willen bouwen met Cisco-producten, -platformen en -API's.
- DevNet biedt veel gratis materiaal, zoals cursussen, tutorials, labs, sandboxes en documentatie om automatisering te leren.
- Er is ook een DevNet-certificeringstraject voor wie zich op automatisering wil richten.
- In de cursus wordt de Cisco DNA Center Sandbox gebruikt om met Postman een REST API-call te versturen.
    - DNA Center is een van de SDN-controllers van Cisco.
    - Postman is een platform om API's te bouwen en te gebruiken.

Om te beginnen:

- Maak een account aan op developer.cisco.com.
- Maak een account aan op postman.com en download de desktop-app.

## Onthoud

- CRUD (Create, Read, Update, Delete) sluit aan op HTTP-verbs (POST, GET, PUT/PATCH, DELETE).
- Een request bevat een verb en een URI, plus optionele headers zoals `Accept`.
- Een response heeft een statuscode; het eerste cijfer geeft de klasse (1xx t/m 5xx).
- REST is een set regels, geen specifieke API; HTTP(S) is de gebruikelijke keuze.
- De constraints zijn Client-Server, Stateless, Cacheable, Layered system, Uniform Interface en optioneel Code-on-Demand.
- Stateless betekent dat de server niets onthoudt over eerdere requests; de client authenticeert bij elke request.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 61: REST API's, uitleg](https://www.youtube.com/watch?v=Luei0p-2h10)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
