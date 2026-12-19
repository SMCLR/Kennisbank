---
id: ccna-notitie-restapi-authentication
title: REST API-authenticatie
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Leer de vier authenticatiemethoden voor REST API's (Basic, Bearer, API key en OAuth 2.0), hoe ze werken en wat hun voor- en nadelen zijn.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [REST API, Basic Authentication, Bearer token, API key, OAuth 2.0]
tags: [ccna, cursusnotities, rest-api, authenticatie, authentication, oauth, bearer, api-key, base64]
wp: [B1-K2-W2]
related: [ccna-notitie-rest-apis, ccna-notitie-introduction-to-network-automation, ccna-notitie-json-xml-yaml, ccna-notitie-software-defined-networking]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

**Authenticatie** is het proces waarmee de identiteit van een gebruiker of systeem wordt gecontroleerd, zodat alleen legitieme partijen bij resources komen. Bij een API is de resource de applicatie en haar data.

Zonder authenticatie kunnen onbevoegden API-requests sturen, mogelijk gevoelige data inzien of de applicatie wijzigen. Een betrouwbare authenticatiemethode is dus essentieel om applicaties en data te beschermen.

Veel API's houden ook het gebruik bij voor analyse en facturatie, bijvoorbeeld door klanten te laten betalen naar gelang hoeveel ze de API gebruiken.

## Soorten REST API-authenticatie

REST API's gebruiken verschillende vormen van authenticatie om de identiteit van de client te controleren. Deze heten ook **methoden** of **schema's** (schemes). Er zijn **vier typen**:

| Type | Kern |
|---|---|
| **Basic Authentication** | Stuurt in elk request een gebruikersnaam en wachtwoord mee, gecodeerd in Base64. |
| **Bearer Authentication** | Gebruikt een token (bearer token) als HTTP-header in elk request om de identiteit van de client te controleren. |
| **API Key Authentication** | Vereist een unieke sleutel, meestal als HTTP-header, om API-requests te authenticeren. |
| **OAuth 2.0** | Een veilig framework dat toegang verleent met access tokens, veel gebruikt voor gedelegeerde toegang en authenticatie door derden. |

## Basic Authentication

Basic Authentication zet in de HTTP-headers van elk API-request een gebruikersnaam en wachtwoord.

Deze gegevens worden **gecodeerd** (encoded) in Base64, maar **niet versleuteld** (encrypted):

- Base64 is een coderingsschema, simpelweg een manier om data weer te geven.
- In tegenstelling tot encryptie is het niet veilig en eenvoudig terug te zetten.
- Gebruik daarom altijd HTTPS (TLS).

De gebruikersnaam en het wachtwoord worden verstuurd in de vorm `gebruikersnaam:wachtwoord`, gecodeerd in Base64. Bijvoorbeeld: `jeremy:ccna` wordt verstuurd als `amVyZW15OmNjbmE=`.

```text
Authorization: Basic amVyZW15OmNjbmE=
```

Je kunt Base64 coderen en decoderen op bijvoorbeeld base64decode.org, of lokaal:

```bash
echo -n 'jeremy:ccna' | base64
echo 'amVyZW15OmNjbmE=' | base64 -d
```

**Voordelen**

- Eenvoudig en makkelijk te implementeren.

**Nadelen**

- Omdat de gegevens in elk request worden meegestuurd, kunnen aanvallers ze stelen als de verbinding niet goed is beveiligd.
- Zelfs met HTTPS is vertrouwen op alleen een gebruikersnaam/wachtwoord-combinatie niet bijzonder veilig.

## Bearer Authentication

Bearer Authentication (een vorm van token-gebaseerde authenticatie) gebruikt een token in plaats van een gebruikersnaam en wachtwoord.

- De client haalt eerst een token op door te authenticeren bij een autorisatieserver. Dat kan met Basic Authentication of een andere methode.
- Bij elke API-call stuurt de client het token mee in de HTTP Authorization-header.

```text
Authorization: Bearer <TOKEN>
```

De term **bearer** betekent dat iedereen die het token bezit het kan gebruiken.

- Steelt een aanvaller het token, dan kan hij API-calls doen alsof hij de legitieme gebruiker is.
- Om dit te beperken **verlopen tokens** na een ingestelde tijd.

**Voordelen**

- Veiliger dan Basic Authentication (niet bij elke API-call dezelfde gebruikersnaam/wachtwoord versturen).
- Tokens verlopen, dus een gestolen token is maar tijdelijk geldig.

**Nadelen**

- Als een token wordt gestolen, kan de aanvaller de API gebruiken tot het verloopt.
- Tokens moeten periodiek worden vernieuwd, wat extra complexiteit geeft.
- Mag alleen met HTTPS worden gebruikt.

## API Key Authentication

API Key Authentication gebruikt een **statische sleutel** die de API-provider uitgeeft.

- De client gebruikt deze sleutel in elke API-call voor authenticatie.
- In tegenstelling tot bearer tokens is de API key statisch en blijft hij geldig tot hij wordt ingetrokken.

Een API key kan worden verstuurd in:

- De HTTP Authorization-header (aanbevolen).
- De URL, bijvoorbeeld door `?api_key=<KEY>` aan het eind van de URL te zetten. **Niet aanbevolen!** URL's worden vaak gelogd door webservers, proxies, browsers enzovoort.
- Een cookie (soms gebruikt voor browsergebaseerde API's).

**Voordelen**

- Makkelijker te implementeren dan Bearer Authentication (geen tokens vernieuwen).
- Goed om API-gebruik bij te houden. Veel gebruikt door cloudservices en API's van derden.

**Nadelen**

- Bij diefstal geeft de sleutel volledige toegang tot hij wordt ingetrokken.
- API keys moeten handmatig worden vervangen (rotated) om veilig te blijven, terwijl tokens automatisch verlopen.

## OAuth 2.0

OAuth 2.0 is een veilig authenticatieframework dat veel wordt gebruikt in moderne webapplicaties. Het biedt **access delegation**: applicaties van derden krijgen beperkte toegang tot resources namens de eigenaar van de resource. De inloggegevens van de resource-eigenaar hoeven daarbij niet met de derde partij te worden gedeeld.

Voorbeelden van OAuth 2.0:

- **Inloggen met Google**: veel websites en apps bieden aan in te loggen met je Google-account.
- **Apps koppelen aan sociale media**: apps kunnen worden gekoppeld aan accounts op platforms als Instagram, Facebook of LinkedIn.
- **Agenda-integratie**: een tool van een derde partij krijgt toegang tot je Google Agenda om beschikbaarheid te controleren en afspraken in te plannen.

### Het OAuth 2.0-proces in zes stappen

Betrokken partijen: Resource Owner, Client App, Auth Server en Resource Server.

1. De **Client App** vraagt de resource-eigenaar (jij) om autorisatie voor toegang tot de resource (je Google Agenda-gegevens).
2. De **Resource Owner** verleent autorisatie door in te loggen op zijn account (bijvoorbeeld Google-account) en toestemming te geven.
3. De **Client App** wisselt de autorisatiegrant in voor een access token bij de Auth Server.
4. De **Auth Server** geeft een access token aan de client-app.
5. De **Client App** stuurt het access token naar de resource server (bijvoorbeeld de Google-server met de agendadata) om de resource op te vragen.
6. De **Resource Server** valideert het access token en levert de gevraagde resource (agendadata) aan de client-app.

```text
Resource Owner <--(1,2) autorisatie--> Client App
Client App ----(3) grant----------> Auth Server
Client App <---(4) access token---- Auth Server
Client App ----(5) token + request-> Resource Server
Client App <---(6) resource--------- Resource Server
```

Het **access token** uit stap 4 werkt net als het token bij bearer authentication:

- Het geeft toegang tot de specifieke resource binnen de juiste toegangsscope (bijvoorbeeld alleen-lezen toegang).
- Access tokens verlopen na korte tijd. OAuth 2.0 gebruikt **refresh tokens** (uitgegeven door de Auth Server) om nieuwe access tokens op te halen zonder dat de gebruiker telkens opnieuw hoeft in te loggen.

> [!INFO] Het OAuth 2.0-framework is beschreven in RFC 6749.

## Onthoud

- REST API-authenticatie zorgt dat alleen bevoegde gebruikers of systemen bij een API komen. Zonder authenticatie kunnen onbevoegden data inzien of wijzigen.
- **Vier typen** (methoden/schema's):
  1. **Basic Authentication**: gebruikersnaam en wachtwoord in Base64 (gecodeerd, niet versleuteld). HTTPS (TLS) is nodig, omdat de gegevens met elk request worden meegestuurd.
  2. **Bearer Authentication**: een bearer token van een Auth server in plaats van gebruikersnaam en wachtwoord. Tokens verlopen snel, maar kunnen worden gestolen als ze niet beschermd zijn.
  3. **API Key Authentication**: een statische sleutel van de API-provider. Goed voor het bijhouden van gebruik en makkelijk te implementeren, maar minder veilig omdat gestolen sleutels geldig blijven tot ze worden ingetrokken.
  4. **OAuth 2.0**: access delegation met beperkte toegang voor apps van derden. Access tokens verlopen en worden vernieuwd met een refresh token. Vier partijen: Resource Owner, Client App, Auth Server en Resource Server.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 61: REST API-authenticatie, uitleg](https://www.youtube.com/watch?v=bmqr_xpt6sc)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
