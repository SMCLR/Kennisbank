---
id: ccna-notitie-wireless-security
title: Wireless Security (authenticatie, encryptie, WPA, WPA2 en WPA3)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe draadloze netwerken worden beveiligd met authenticatie, encryptie en integriteit, van WEP en EAP-methoden tot TKIP, CCMP, GCMP en de WPA-certificeringen.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [WPA2, WPA3, EAP, 802.1X, AES]
tags: [ccna, cursusnotities, wireless security, WPA, WPA2, WPA3, EAP, 802.1X, WEP, TKIP, CCMP, GCMP]
wp: [B1-K2-W2]
related: [ccna-notitie-wireless-fundamentals, ccna-notitie-wireless-architectures, ccna-notitie-wireless-configuration, ccna-notitie-security-fundamentals]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Beveiliging is in alle netwerken belangrijk, maar in draadloze netwerken extra, omdat radiosignalen niet in een kabel blijven. Elk apparaat binnen bereik kan het verkeer ontvangen.

- In bekabelde netwerken wordt verkeer vaak alleen versleuteld over een onbetrouwbaar netwerk zoals het internet.
- In draadloze netwerken is het zeer belangrijk om verkeer tussen draadloze clients en de AP te versleutelen.

We behandelen drie hoofdconcepten: authenticatie, encryptie en integriteit.

## Authenticatie

- Alle clients moeten worden geauthenticeerd voordat ze met een AP kunnen associëren.
- In een bedrijfsomgeving mogen alleen vertrouwde gebruikers en apparaten toegang tot het netwerk krijgen.
  - Voor gasten kan een aparte SSID zonder toegang tot het bedrijfsnetwerk worden aangeboden.
- Idealiter authenticeren clients ook de AP, om verbinding met een kwaadaardige AP te voorkomen.
- Er zijn meerdere manieren om te authenticeren: wachtwoord, gebruikersnaam/wachtwoord of certificaten.

## Encryptie

- Verkeer tussen clients en AP's moet worden versleuteld, zodat alleen de AP en de client het kunnen lezen.
- Er zijn veel protocollen waarmee je verkeer kunt versleutelen.
- Alle apparaten op het WLAN gebruiken hetzelfde protocol, maar elke client gebruikt een unieke encryptie- en decryptiesleutel, zodat andere apparaten zijn verkeer niet kunnen lezen.
- Een **group key** wordt door de AP gebruikt om verkeer te versleutelen dat naar al zijn clients moet. Alle clients van de AP bewaren die sleutel om het verkeer te ontsleutelen.

## Integriteit

- Integriteit (zie "Security Fundamentals") zorgt dat een bericht niet door een derde wordt gewijzigd.
- Het bericht dat de bronhost verstuurt moet gelijk zijn aan het bericht dat de bestemmingshost ontvangt.
- Een **MIC** (Message Integrity Check) wordt aan het bericht toegevoegd om de integriteit te beschermen.

## Authenticatiemethoden

De oorspronkelijke 802.11-standaard had twee opties voor authenticatie.

**Open authentication**

- De client stuurt een authenticatieverzoek en de AP accepteert dat zonder meer.
- Dit is duidelijk geen veilige authenticatiemethode.
- Nadat de client is geauthenticeerd en geassocieerd, kan men de gebruiker via andere methoden laten authenticeren voordat toegang tot het netwerk wordt verleend (bijvoorbeeld de Wi-Fi bij Starbucks).

**WEP (Wired Equivalent Privacy)**

- WEP biedt zowel authenticatie als encryptie van draadloos verkeer.
- Voor encryptie gebruikt WEP het **RC4**-algoritme.
- WEP is een "shared-key"-protocol: zender en ontvanger moeten dezelfde sleutel hebben.
- WEP-sleutels zijn 40 bits of 104 bits lang.
- Deze sleutels worden gecombineerd met een 24-bits **IV** (Initialization Vector), wat een totale lengte van 64 bits of 128 bits geeft.
- WEP-encryptie is niet veilig en kan eenvoudig worden gekraakt.
- WEP als authenticatie werkt zo: de client stuurt een authenticatieverzoek, de AP stuurt een challenge (leesbare tekst), de client versleutelt die met de WEP-sleutel en stuurt hem terug, en de AP controleert het antwoord met dezelfde sleutel.

### EAP (Extensible Authentication Protocol)

- EAP is een authenticatieframework.
- Het definieert een standaardset authenticatiefuncties die de verschillende *EAP-methoden* gebruiken.
- We bekijken vier EAP-methoden: LEAP, EAP-FAST, PEAP en EAP-TLS.
- EAP is geïntegreerd met **802.1X**, dat *port-based network access control* biedt. 802.1X beperkt de netwerktoegang van clients op een LAN of WLAN totdat ze zijn geauthenticeerd.

802.1X kent drie hoofdrollen:

| Rol | Beschrijving |
|---|---|
| Supplicant | Het apparaat dat met het netwerk wil verbinden |
| Authenticator | Het apparaat dat toegang tot het netwerk verleent |
| Authentication Server (AS) | Het apparaat dat de inloggegevens van de client ontvangt en toegang toestaat of weigert |

### EAP-methoden vergeleken

| Methode | Kenmerken |
|---|---|
| LEAP (Lightweight EAP) | Door Cisco ontwikkeld als verbetering op WEP. Clients authenticeren met gebruikersnaam en wachtwoord. Daarnaast is er *mutual authentication*: client en server sturen elkaar een challenge phrase. Dynamische WEP-sleutels, dus de WEP-sleutels wisselen vaak. Net als WEP kwetsbaar en niet meer te gebruiken |
| EAP-FAST (EAP Flexible Authentication via Secure Tunneling) | Ook door Cisco ontwikkeld. Drie fasen: (1) een PAC (Protected Access Credential) wordt gegenereerd en van server naar client gestuurd, (2) tussen client en authentication server wordt een veilige TLS-tunnel opgebouwd, (3) binnen de versleutelde TLS-tunnel communiceren client en server verder om de client te authenticeren en autoriseren |
| PEAP (Protected EAP) | Net als EAP-FAST wordt een veilige TLS-tunnel opgebouwd tussen client en server. In plaats van een PAC heeft de server een digitaal certificaat. De client gebruikt dat certificaat om de server te authenticeren. Het certificaat wordt ook gebruikt om de TLS-tunnel op te zetten. Omdat alleen de server een certificaat heeft, moet de client binnen de tunnel nog worden geauthenticeerd, bijvoorbeeld met MS-CHAP (Microsoft Challenge-Handshake Authentication Protocol) |
| EAP-TLS (EAP Transport Layer Security) | PEAP vereist alleen een certificaat op de AS. EAP-TLS vereist een certificaat op de AS en op elke client. Dit is de veiligste draadloze authenticatiemethode, maar moeilijker te implementeren dan PEAP omdat elk clientapparaat een certificaat nodig heeft. Omdat client en server elkaar met certificaten authenticeren, hoeft de client niet binnen de TLS-tunnel te worden geauthenticeerd. De TLS-tunnel wordt nog wel gebruikt om informatie over encryptiesleutels uit te wisselen |

## Encryptie- en integriteitsmethoden

### TKIP (Temporal Key Integrity Protocol)

- WEP bleek kwetsbaar, maar de draadloze hardware van toen was gebouwd voor WEP.
- Er was een tijdelijke oplossing nodig totdat een nieuwe standaard en nieuwe hardware beschikbaar waren.
- TKIP voegt verschillende beveiligingsfuncties toe:
  - Een MIC (Message Integrity Check) beschermt de integriteit van berichten.
  - Een *key mixing*-algoritme maakt voor elk frame een unieke WEP-sleutel.
  - De initialization vector wordt verdubbeld van 24 naar 48 bits, wat brute-force-aanvallen veel moeilijker maakt.
  - De MIC bevat het MAC-adres van de afzender om de zender van het frame te identificeren.
  - Een tijdstempel (timestamp) in de MIC voorkomt replay-aanvallen. Bij een replay-aanval wordt een al verzonden frame opnieuw verstuurd.
  - Een TKIP-volgnummer (sequence number) houdt de frames per bron-MAC-adres bij. Dat beschermt ook tegen replay-aanvallen.

> [!INFO] Je hoeft al deze TKIP-functies niet uit het hoofd te leren. TKIP wordt gebruikt in WPA versie 1.

### CCMP (Counter / CBC-MAC Protocol)

- CCMP is ontwikkeld na TKIP en is veiliger. Het wordt gebruikt in WPA2.
- Voor CCMP moet de hardware van het apparaat het ondersteunen. Oude hardware die alleen WEP/TKIP kan, kan CCMP niet gebruiken.
- CCMP bestaat uit twee algoritmen voor encryptie en MIC:
  - **AES (Advanced Encryption Standard) counter mode-encryptie**
    - AES is het veiligste encryptieprotocol dat nu beschikbaar is en wordt wereldwijd veel gebruikt.
    - AES heeft meerdere werkingsmodi. CCMP gebruikt "counter mode".
  - **CBC-MAC** (Cipher Block Chaining Message Authentication Code)
    - Wordt gebruikt als MIC om de integriteit van berichten te waarborgen.

### GCMP (Galois / Counter Mode Protocol)

- GCMP is veiliger en efficiënter dan CCMP. De hogere efficiëntie geeft een hogere datadoorvoer dan CCMP.
- Het wordt gebruikt in WPA3.
- GCMP bestaat uit twee algoritmen:
  - AES counter mode-encryptie.
  - **GMAC** (Galois Message Authentication Code), gebruikt als MIC om de integriteit van berichten te waarborgen.

## Wi-Fi Protected Access (WPA)

- De Wi-Fi Alliance heeft drie WPA-certificeringen voor draadloze apparaten ontwikkeld: WPA, WPA2 en WPA3.
- Om WPA-gecertificeerd te zijn moet apparatuur worden getest in geautoriseerde testlabs.
- Alle drie ondersteunen twee authenticatiemodi:

| Modus | Beschrijving |
|---|---|
| Personal mode | Een pre-shared key (PSK) wordt gebruikt voor authenticatie. Als je op een wifi-netwerk thuis het wachtwoord invoert en wordt geauthenticeerd, is dat personal mode. Gebruikelijk in kleine netwerken. De PSK zelf wordt niet over de lucht verstuurd. Een **four-way handshake** wordt gebruikt voor authenticatie en de PSK dient om encryptiesleutels te genereren |
| Enterprise mode | 802.1X wordt gebruikt met een authentication server (RADIUS-server). Er is geen specifieke EAP-methode voorgeschreven, dus alle worden ondersteund (PEAP, EAP-TLS enzovoort) |

### Vergelijking van WPA, WPA2 en WPA3

| Certificering | Uitgebracht | Encryptie / MIC | Authenticatie |
|---|---|---|---|
| WPA | Na het kwetsbaar blijken van WEP | TKIP (gebaseerd op WEP) | 802.1X (enterprise) of PSK (personal) |
| WPA2 | 2004 | CCMP | 802.1X (enterprise) of PSK (personal) |
| WPA3 | 2018 | GCMP | 802.1X (enterprise) of PSK (personal) |

WPA3 biedt daarnaast extra beveiligingsfuncties:

- **PMF** (Protected Management Frames): beschermt 802.11-management-frames tegen afluisteren en vervalsen.
- **SAE** (Simultaneous Authentication of Equals): beschermt de four-way handshake bij personal-mode-authenticatie.
- **Forward secrecy**: voorkomt dat data kan worden ontsleuteld nadat die over de lucht is verzonden. Een aanvaller kan dus geen draadloze frames opvangen en die later proberen te ontsleutelen.

## Onthoud

- Draadloze beveiliging rust op drie pijlers: authenticatie, encryptie en integriteit (MIC).
- Open authentication is niet veilig. WEP (RC4, 40/104-bit sleutel plus 24-bit IV) is eenvoudig te kraken. LEAP is ook kwetsbaar.
- EAP is een framework dat met 802.1X werkt (supplicant, authenticator, authentication server).
- Veiligste EAP-methode: EAP-TLS, met certificaten op server en elke client. PEAP vereist alleen een servercertificaat.
- TKIP (WPA), CCMP met AES counter mode en CBC-MAC (WPA2), GCMP met AES counter mode en GMAC (WPA3).
- Personal mode gebruikt een PSK en four-way handshake. Enterprise mode gebruikt 802.1X met een RADIUS-server.
- WPA3 voegt PMF, SAE en forward secrecy toe.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 57: Wireless security, uitleg](https://www.youtube.com/watch?v=wHXKo9So5y8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
