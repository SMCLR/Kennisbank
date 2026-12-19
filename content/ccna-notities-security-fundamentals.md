---
id: ccna-notitie-security-fundamentals
title: Security Fundamentals - CIA-triade, aanvallen, MFA en AAA
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert de basis van netwerkbeveiliging: de CIA-triade, veelvoorkomende aanvallen, wachtwoorden en MFA, digitale certificaten en het AAA-framework met RADIUS en TACACS+.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [CIA-triade, AAA, RADIUS, TACACS+, MFA]
tags: [ccna, cursusnotities, security, beveiliging, CIA triad, DoS, phishing, MFA, AAA, RADIUS]
wp: [B1-K2-W1]
related: [ccna-notitie-port-security, ccna-notitie-dhcp-snooping, ccna-notitie-dynamic-arp-inspection, ccna-notitie-tcp-and-udp]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Beveiliging draait om het beschermen van systemen en informatie van een organisatie. In deze notitie leer je de kernbegrippen (CIA-triade, vulnerability, exploit, threat, mitigation), de meest voorkomende aanvallen, en de middelen om gebruikers te controleren (wachtwoorden, MFA, certificaten en AAA).

## Waarom security?

Wat is het doel van beveiliging in een bedrijf? De principes van de **CIA-triade** vormen het fundament.

| Onderdeel | Betekenis |
|---|---|
| **Confidentiality** (vertrouwelijkheid) | Alleen geautoriseerde gebruikers mogen bij data. Sommige data is openbaar (iedereen mag erbij), andere data is geheim en alleen voor specifieke personen. |
| **Integrity** (integriteit) | Data mag niet door onbevoegden worden aangepast. Data moet correct en authentiek zijn. |
| **Availability** (beschikbaarheid) | Het netwerk en de systemen moeten werken en bereikbaar zijn voor geautoriseerde gebruikers. |

Aanvallers kunnen de confidentiality, integrity en availability van de systemen en informatie van een bedrijf bedreigen.

## Vulnerability, exploit, threat en mitigation

- **Vulnerability** (kwetsbaarheid): elke mogelijke zwakte die de CIA van een systeem of informatie in gevaar kan brengen. Een potentiële zwakte is op zichzelf nog geen probleem.
- **Exploit**: iets dat gebruikt kan worden om een vulnerability uit te buiten. Ook iets dat *mogelijk* als exploit kan dienen is op zichzelf nog geen probleem.
- **Threat** (dreiging): de kans dat een vulnerability daadwerkelijk wordt uitgebuit. Een hacker die een kwetsbaarheid in jouw systeem uitbuit, is een threat.
- **Mitigation technique**: iets dat beschermt tegen threats. Je past dit toe overal waar een vulnerability uitgebuit kan worden:
  - clientapparaten
  - servers, switches, routers, firewalls
  - enzovoort

> [!INFO] Geen enkel systeem is perfect beveiligd.

## Veelvoorkomende aanvallen

- DoS (Denial of Service) aanvallen
- Spoofing aanvallen
- Reflection / amplification aanvallen
- Man-in-the-middle aanvallen
- Reconnaissance aanvallen
- Malware
- Social engineering aanvallen
- Wachtwoordaanvallen

## DoS (Denial of Service)

DoS-aanvallen bedreigen de **availability** van een systeem. Een veelvoorkomend voorbeeld is de **TCP SYN flood**.

De TCP three-way handshake is: SYN, SYN-ACK, ACK. Bij een SYN flood gaat het zo:

1. De aanvaller stuurt een enorme hoeveelheid TCP SYN-berichten naar het doelwit.
2. Het doelwit antwoordt op elke SYN met een SYN-ACK.
3. De aanvaller stuurt nooit de laatste ACK van de handshake.
4. De onvolledige verbindingen vullen de TCP-verbindingstabel van het doelwit.
5. De aanvaller blijft SYN-berichten sturen.
6. Het doelwit kan geen legitieme TCP-verbindingen meer opzetten.

```text
Aanvaller --SYN-----> Doelwit
Aanvaller <-SYN-ACK-- Doelwit
(laatste ACK blijft uit; de verbinding blijft half open)
```

Bij een **DDoS** (Distributed Denial of Service) infecteert de aanvaller veel computers met malware en gebruikt die om samen een DoS-aanval uit te voeren. Zo'n groep geïnfecteerde computers heet een **botnet**.

## Spoofing

Een adres **spoofen** betekent een vals bronadres (IP of MAC) gebruiken. Veel aanvallen maken gebruik van spoofing; het is dus niet één soort aanval.

Een voorbeeld is een **DHCP exhaustion** (ook wel starvation) aanval:

- De aanvaller overspoelt de DHCP-server met DHCP Discover-berichten met gespoofte MAC-adressen.
- De DHCP-pool van de doelserver raakt vol.
- Andere apparaten krijgen geen IP-adres meer: een Denial-of-Service.

## Reflection en amplification

- Bij een **reflection**-aanval stuurt de aanvaller verkeer naar een *reflector* (bijvoorbeeld een DNS-server) en spooft hij het bronadres van het pakket met het IP-adres van het doelwit.
- De reflector stuurt het antwoord naar het IP-adres van het doelwit.
- Is de hoeveelheid verkeer naar het doelwit groot genoeg, dan leidt dit tot een Denial-of-Service.
- Een reflection-aanval wordt een **amplification**-aanval als de aanvaller zelf weinig verkeer stuurt, maar daarmee een grote hoeveelheid verkeer van de reflector naar het doelwit veroorzaakt.

## Man-in-the-middle

Bij een man-in-the-middle-aanval plaatst de aanvaller zich tussen bron en bestemming, om mee te luisteren of verkeer aan te passen voordat het de bestemming bereikt.

Een bekend voorbeeld is **ARP spoofing** (ook **ARP poisoning**):

1. Een host stuurt een ARP Request om het MAC-adres van een ander apparaat te vragen.
2. Het doelwit van het verzoek stuurt een ARP Reply met zijn MAC-adres.
3. De aanvaller wacht en stuurt na het legitieme antwoord nog een ARP Reply.

Gevolg, met PC1 en SRV1 als voorbeeld:

- In de ARP-tabel van PC1 staat bij 10.0.0.1 het MAC-adres van de aanvaller.
- Verkeer van PC1 naar SRV1 gaat dus naar de aanvaller.
- De aanvaller kan de berichten inzien en doorsturen naar SRV1, en ze ook aanpassen voordat hij ze doorstuurt.
- Hiermee komen de confidentiality en integrity van de communicatie tussen PC1 en SRV1 in gevaar.

## Reconnaissance

Reconnaissance-aanvallen zijn zelf geen aanvallen. Ze verzamelen informatie over een doelwit die later voor een echte aanval kan dienen. Vaak is die informatie openbaar.

- `nslookup` om het IP-adres van een site te achterhalen.
- Een **WHOIS**-query om e-mailadressen, telefoonnummers, fysieke adressen enzovoort te vinden (bijvoorbeeld via lookup.icann.org).

## Malware

**Malware** (malicious software) is een verzamelnaam voor schadelijke programma's die een computer kunnen infecteren.

| Type | Kenmerken |
|---|---|
| **Virus** | Infecteert andere software (een "hostprogramma"). Verspreidt zich doordat gebruikers die software delen. Beschadigt of wijzigt meestal bestanden op de doelcomputer. |
| **Worm** | Heeft geen hostprogramma nodig. Is zelfstandige malware en verspreidt zich zelf, zonder tussenkomst van de gebruiker. De verspreiding kan het netwerk verstoppen, en de "payload" van een worm kan extra schade aan doelapparaten veroorzaken. |
| **Trojan horse** | Schadelijke software vermomd als legitieme software. Verspreidt zich via gebruikersinteractie, zoals het openen van een e-mailbijlage of het downloaden van een bestand van internet. |

Deze malwaretypen kunnen verschillende vulnerabilities uitbuiten om elk onderdeel van de CIA van een doelapparaat te bedreigen. Er bestaan veel meer soorten malware.

## Social engineering

Social engineering richt zich op het meest kwetsbare onderdeel van elk systeem: **mensen**. Het gaat om psychologische manipulatie, zodat het doelwit vertrouwelijke informatie prijsgeeft of een handeling uitvoert.

- **Phishing**: frauduleuze e-mails die lijken te komen van een legitiem bedrijf (Amazon, bank, creditcardmaatschappij) met links naar een nep-website die echt lijkt. Gebruikers moeten inloggen en geven zo hun inloggegevens aan de aanvaller.
  - **Spear phishing**: gerichtere phishing, bijvoorbeeld op medewerkers van één bedrijf.
  - **Whaling**: phishing gericht op hooggeplaatste personen, zoals een bedrijfsdirecteur.
- **Vishing** (voice phishing): phishing via de telefoon.
- **Smishing** (SMS phishing): phishing via sms-berichten.
- **Watering hole**: sites die het doelwit vaak bezoekt worden gecompromitteerd. Een kwaadaardige link op een vertrouwde website wordt sneller aangeklikt.
- **Tailgating**: een beveiligde ruimte binnenkomen door achter een geautoriseerd persoon aan te lopen. Het doelwit houdt vaak beleefd de deur open, in de veronderstelling dat de aanvaller ook toegang heeft.

## Wachtwoordaanvallen

- De meeste systemen gebruiken een combinatie van gebruikersnaam en wachtwoord om gebruikers te authenticeren.
- De gebruikersnaam is vaak eenvoudig te raden (bijvoorbeeld het e-mailadres), dus de sterkte en geheimhouding van het wachtwoord moeten de beveiliging leveren.
- Aanvallers kunnen wachtwoorden op meerdere manieren achterhalen:
  - Raden.
  - **Dictionary attack**: een programma loopt een "woordenboek" of lijst met veelgebruikte woorden en wachtwoorden af.
  - **Brute force attack**: een programma probeert elke mogelijke combinatie van letters, cijfers en speciale tekens.

Een sterk wachtwoord heeft:

- minimaal 8 tekens (liever meer)
- een mix van hoofdletters en kleine letters
- een mix van letters en cijfers
- één of meer speciale tekens (# @ ! ? enzovoort)
- regelmatige wijziging

## Multi-factor authentication (MFA)

MFA betekent dat je meer dan alleen een gebruikersnaam en wachtwoord geeft om je identiteit te bewijzen. Meestal gaat het om twee van de volgende factoren (= two-factor authentication):

| Factor | Voorbeelden |
|---|---|
| Something you **know** | Gebruikersnaam/wachtwoord, pincode |
| Something you **have** | Een melding op je telefoon bevestigen, een badge die wordt gescand |
| Something you **are** | Biometrie: gezichtsscan, handpalmscan, vingerafdruk, netvliesscan |

Meerdere factoren verhogen de beveiliging sterk. Ook als de aanvaller het wachtwoord (something you know) kent, kan hij niet inloggen op het account van het doelwit.

## Digitale certificaten

- Digitale certificaten zijn een andere vorm van authenticatie en bewijzen de identiteit van de houder van het certificaat.
- Ze worden bij websites gebruikt om te controleren dat de website die je bezoekt legitiem is.
- Een entiteit die een certificaat wil, stuurt een **CSR** (Certificate Signing Request) naar een **CA** (Certificate Authority), die het certificaat genereert en ondertekent.

## AAA: gebruikers beheersen en bewaken

**AAA** (triple-A) staat voor **Authentication, Authorization en Accounting**. Het is een framework om gebruikers van een computersysteem (bijvoorbeeld een netwerk) te controleren en te monitoren.

| Onderdeel | Wat is het? | Voorbeeld |
|---|---|---|
| **Authentication** | Het verifiëren van de identiteit van een gebruiker | Inloggen |
| **Authorization** | Het toekennen van passende toegang en rechten | Toegang tot sommige bestanden of diensten geven en tot andere niet |
| **Accounting** | Het vastleggen van de activiteiten van de gebruiker | Loggen wanneer een gebruiker een bestand wijzigt |

Bedrijven gebruiken meestal een **AAA-server** voor AAA-diensten. **ISE** (Identity Services Engine) is de AAA-server van Cisco.

AAA-servers ondersteunen meestal twee AAA-protocollen:

| Protocol | Type | Transport |
|---|---|---|
| **RADIUS** | Open standaard | UDP-poorten 1812 en 1813 |
| **TACACS+** | Cisco-proprietary | TCP-poort 49 |

> [!TIP] Voor de CCNA-certificering moet je het verschil tussen authentication, authorization en accounting kennen.

## Onderdelen van een security-programma

- **User awareness programs**: maken medewerkers bewust van mogelijke beveiligingsdreigingen en risico's.
- **User training programs**: zijn formeler dan awareness programs.
- **Physical access control**: beschermt apparatuur en data tegen aanvallers door alleen geautoriseerde gebruikers toe te laten in beschermde ruimten, zoals netwerkkasten (network closets) of datacenter-vloeren.

## Onthoud

- De CIA-triade is Confidentiality, Integrity en Availability.
- Vulnerability is een zwakte, exploit buit die uit, threat is de kans dat dit gebeurt, mitigation beschermt ertegen.
- DoS bedreigt availability (bijvoorbeeld TCP SYN flood). DDoS gebruikt een botnet.
- Spoofing is het gebruik van een vals IP- of MAC-adres. Reflection wordt amplification als klein verkeer groot antwoordverkeer uitlokt.
- ARP spoofing is een man-in-the-middle-aanval die confidentiality en integrity raakt.
- Virus heeft een host nodig, worm niet, trojan is vermomd als legitieme software.
- Social engineering richt zich op mensen: phishing, spear phishing, whaling, vishing, smishing, watering hole, tailgating.
- MFA combineert factoren: something you know, have en are.
- AAA is Authentication, Authorization en Accounting. RADIUS gebruikt UDP 1812 en 1813, TACACS+ gebruikt TCP 49.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 48: Security fundamentals, uitleg](https://www.youtube.com/watch?v=VvFuieyTTSw)
- [Dag 48: lab, Kali Linux-demo](https://www.youtube.com/watch?v=EBs47-0ZD-A)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
