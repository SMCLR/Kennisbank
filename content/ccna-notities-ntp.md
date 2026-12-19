---
id: ccna-notitie-ntp
title: NTP - Network Time Protocol
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert waarom nauwkeurige tijd op netwerkapparaten belangrijk is, hoe je klok, tijdzone en zomertijd instelt en hoe NTP client, server, peer en authenticatie werken.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [NTP, stratum, clock, calendar, UDP 123]
tags: [ccna, cursusnotities, ntp, tijd, stratum, clock, calendar, timezone, ntp server, ntp authenticatie]
wp: [B1-K2-W1]
related: [ccna-notitie-syslog, ccna-notitie-cdp-and-lldp, ccna-notitie-dns, ccna-notitie-tcp-and-udp]
rights: Privileged EXEC en Global configuration (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Alle netwerkapparaten hebben een interne klok, maar die loopt na verloop van tijd uit de pas. NTP zorgt dat apparaten hun tijd automatisch synchroniseren, zodat logs betrouwbaar zijn en problemen goed te onderzoeken zijn.

## Waarom is tijd belangrijk voor netwerkapparaten?

- Alle apparaten hebben een interne klok (routers, switches, pc's enzovoort).
- In Cisco IOS bekijk je de tijd met `show clock`.

```cisco
R1# show clock
```

- Met `show clock detail` zie je ook de tijdbron (time source).

```cisco
R1# show clock detail
```

- De interne hardwareklok van een apparaat "drift" (loopt uit de pas) na verloop van tijd, dus het is niet de ideale tijdbron.
- Vanuit CCNA-perspectief is de belangrijkste reden voor nauwkeurige tijd: nauwkeurige logs voor het oplossen van problemen.
- **Syslog**, het protocol voor apparaatlogs, komt in een latere les aan bod.

```cisco
R1# show logging
```

> [!LET OP] In het voorbeeld uit de cursus heeft R3 een compleet andere tijdstempel dan R2. Dan kun je logs van die apparaten niet goed met elkaar vergelijken.

## Handmatige tijdconfiguratie

- Je kunt de tijd op het apparaat handmatig instellen met `clock set`.

```cisco
R1# clock set 14:30:00 19 December 2026
```

- De hardware calendar (ingebouwde klok) is standaard de tijdbron, maar de hardwareklok en de softwareklok zijn gescheiden en kunnen apart worden ingesteld.

### Hardwareklok (calendar) instellen

- Je kunt de hardwareklok handmatig instellen met `calendar set`.

```cisco
R1# calendar set 14:30:00 19 December 2026
```

- Meestal wil je de "clock" en de "calendar" synchroniseren.
  - `clock update-calendar` synchroniseert de calendar naar de tijd van de clock.
  - `clock read-calendar` synchroniseert de clock naar de tijd van de calendar.

```cisco
R1# clock update-calendar
R1# clock read-calendar
```

## Tijdzone instellen

Je stelt de tijdzone in met `clock timezone`.

```cisco
R1(config)# clock timezone name hours-offset [minutes-offset]
R1(config)# clock timezone JST 9
```

## Zomertijd (daylight saving time)

Een volledig commando:

```cisco
R1(config)# clock summer-time EDT recurring 2 Sunday March 02:00 1 Sunday November 02:00
```

Dit dekt het begin van de zomertijd (de 2e zondag van maart om 02:00) en het einde (de 1e zondag van november om 02:00).

## Overzicht van de klokcommando's

| Doel | Commando |
|---|---|
| Tijd tonen | `show clock [detail]` |
| Tijd instellen | `clock set hh:mm:ss dag maand jaar` |
| Hardwareklok instellen | `calendar set hh:mm:ss dag maand jaar` |
| Calendar synchroniseren naar clock | `clock update-calendar` |
| Clock synchroniseren naar calendar | `clock read-calendar` |
| Tijdzone instellen | `clock timezone naam uren` |
| Zomertijd instellen | `clock summer-time ...` |

## NTP-basis

- Tijd handmatig instellen op apparaten is niet schaalbaar.
- Handmatig ingestelde klokken "driften" en worden onnauwkeurig.
- NTP (Network Time Protocol) maakt automatische synchronisatie van tijd over een netwerk mogelijk.
- NTP-clients vragen de tijd op bij NTP-servers.
- Een apparaat kan tegelijk NTP-server en NTP-client zijn.
- NTP haalt een nauwkeurigheid van ongeveer 1 milliseconde als de NTP-server in hetzelfde LAN staat, of ongeveer 50 milliseconden bij een server over een WAN of het internet.
- Sommige NTP-servers zijn "beter" dan andere. De "afstand" van een NTP-server tot de oorspronkelijke **reference clock** heet **stratum**.

> [!INFO] NTP gebruikt UDP-poort 123 om te communiceren.

### Reference clock en stratum

- Een reference clock is meestal een zeer nauwkeurig tijdapparaat, zoals een atoomklok of GPS-klok.
- Reference clocks zijn **stratum 0** in de NTP-hiërarchie.
- NTP-servers die direct met reference clocks verbonden zijn, zijn **stratum 1**.
- Een server die van een stratum 1-server synchroniseert, is stratum 2, enzovoort. Hoe lager het stratum, hoe dichter bij de bron.
- Een NTP-client kan met meerdere NTP-servers synchroniseren.
- Apparaten die als gelijken met elkaar synchroniseren heten peers (symmetric mode).

## NTP-configuratie

Een client stel je in met het adres van de server:

```cisco
R1(config)# ntp server ip-address
R1(config)# ntp server 216.239.35.0
```

Met het sleutelwoord `prefer` maak je een server de voorkeursserver:

```cisco
R1(config)# ntp server 216.239.35.0 prefer
```

### Controleren

De geconfigureerde servers tonen:

```cisco
R1# show ntp associations
```

- `sys.peer` (het teken `*`) is de server waarmee de huidige router (R1) wordt gesynchroniseerd.
- `st` is het stratum.

De NTP-status tonen:

```cisco
R1# show ntp status
```

In het voorbeeld is R1 stratum 2, omdat hij synchroniseert met Google (stratum 1).

De klokdetails tonen:

```cisco
R1# show clock detail
```

### Hardwareklok bijwerken via NTP

Dit commando laat de router de hardwareklok (calendar) bijwerken met de via NTP geleerde tijd:

```cisco
R1(config)# ntp update-calendar
```

De hardwareklok houdt datum en tijd van het apparaat bij, ook als het opnieuw opstart of de stroom uitvalt. Bij het herstarten van het systeem wordt de hardwareklok gebruikt om de softwareklok te initialiseren.

## Een loopback-interface voor een NTP-server

Een loopback-interface op R1 gebruik je als NTP-bronadres:

```cisco
R1(config)# interface loopback0
R1(config-if)# ip address 1.1.1.1 255.255.255.255
R1(config-if)# exit
R1(config)# ntp source loopback0
```

Waarom een loopback-interface op R1 voor NTP? Als een van R1's fysieke interfaces uitvalt, is hij nog steeds bereikbaar via het routeringspad van R3.

R2 gebruikt de loopback-interface van R1 als NTP-server:

```cisco
R2(config)# ntp server 1.1.1.1
```

R3 gebruikt zowel R1 als R2 als NTP-bron:

```cisco
R3(config)# ntp server 1.1.1.1
R3(config)# ntp server 2.2.2.2
```

> [!INFO] Bij meerdere servers kiest de client de server met het laagste stratum (de beste bron). In dit voorbeeld heeft R1 de voorkeur boven R2, omdat het stratum van R1 lager (dichter bij de referentieklok) is.

## NTP server mode

Een Cisco-apparaat kan zelf als NTP-server optreden, ook zonder externe tijdbron. Je gebruikt dan `ntp master`:

```cisco
R1(config)# ntp master [stratum]
```

- Het apparaat gebruikt zijn eigen klok als bron.
- Standaard is het stratum 8 als je geen waarde opgeeft.
- Clients stellen daarna `ntp server` in naar het adres van deze router.

## NTP symmetric active mode

In symmetric active mode synchroniseren twee apparaten met elkaar en kan elk van de twee de ander als bron gebruiken.

```cisco
R2(config)# ntp peer peer-ip-address
```

Het peer-apparaat dat het laagste stratum heeft wordt de bron voor het andere apparaat.

## NTP-authenticatie

- NTP-authenticatie kan worden ingesteld, hoewel het optioneel is.
- Het laat NTP-clients zeker weten dat ze alleen met de bedoelde servers synchroniseren.

Configuratiestappen:

```cisco
R1(config)# ntp authenticate
R1(config)# ntp authentication-key key-number md5 key
R1(config)# ntp trusted-key key-number
R1(config)# ntp server ip-address key key-number
```

| Commando | Doel |
|---|---|
| `ntp authenticate` | NTP-authenticatie inschakelen |
| `ntp authentication-key key-number md5 key` | De NTP-authenticatiesleutel(s) aanmaken |
| `ntp trusted-key key-number` | De vertrouwde sleutel(s) opgeven |
| `ntp server ip-address key key-number` | Aangeven welke sleutel voor de server wordt gebruikt |

Voorbeeld met een fictieve sleutel:

```cisco
R1(config)# ntp authenticate
R1(config)# ntp authentication-key 1 md5 wachtwoord123
R1(config)# ntp trusted-key 1
R1(config)# ntp server 1.1.1.1 key 1
```

## NTP-commando's op een rij

| Doel | Commando |
|---|---|
| Server instellen | `ntp server ip-address [prefer]` |
| Peer instellen | `ntp peer ip-address` |
| Eigen klok als bron | `ntp master [stratum]` |
| Calendar bijwerken via NTP | `ntp update-calendar` |
| Bronadres kiezen | `ntp source interface` |
| Status tonen | `show ntp status` |
| Servers tonen | `show ntp associations` |

## Onthoud

- Nauwkeurige tijd is vooral nodig voor bruikbare logs.
- Handmatig: `clock set`, `calendar set`, `clock timezone`, `clock summer-time`.
- NTP synchroniseert automatisch over UDP-poort 123, met ongeveer 1 ms (LAN) of 50 ms (WAN) nauwkeurigheid.
- Reference clock = stratum 0, server aan reference clock = stratum 1. Lager stratum is beter.
- Client: `ntp server`. Peer: `ntp peer`. Eigen klok als bron: `ntp master`.
- `ntp update-calendar` schrijft de NTP-tijd naar de hardwareklok.
- Gebruik een loopback-interface als stabiel NTP-adres.
- Authenticatie (optioneel): `ntp authenticate`, `ntp authentication-key`, `ntp trusted-key`, `ntp server ... key`.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 37: NTP, uitleg](https://www.youtube.com/watch?v=qGJaJx7OfUo)
- [Dag 37: lab, NTP](https://www.youtube.com/watch?v=Miys7Ft9wWI)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
