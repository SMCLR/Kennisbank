---
id: ccna-notitie-snmp
title: "SNMP (Simple Network Management Protocol) en SNMPv2c-configuratie"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe SNMP netwerkapparaten beheert en bewaakt, wat managed devices, NMS, MIB en OID's zijn, welke versies en berichttypen er zijn en hoe je SNMPv2c instelt.
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [SNMP, NMS, MIB, OID, SNMPv2c]
tags: [ccna, cursusnotities, snmp, nms, mib, oid, trap, inform, community string, netwerkbeheer, monitoring]
wp: [B1-K2-W1]
related: [ccna-notitie-syslog, ccna-notitie-ssh, ccna-notitie-ntp, ccna-notitie-cdp-and-lldp]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

SNMP (Simple Network Management Protocol) is een industriestandaard framework en protocol, voor het eerst uitgebracht in 1988. Je gebruikt het om apparaten in een netwerk op afstand te beheren en te bewaken.

Laat de term "Simple" je niet misleiden. Met SNMP kun je de **status** van apparaten uitlezen, maar ook **configuratiewijzigingen** doorvoeren.

De oorspronkelijke SNMPv1 is vastgelegd in drie RFC's (die hoef je niet te onthouden):

```text
RFC 1065 - Structure and identification of management information for TCP/IP based internets
RFC 1066 - Management information base for network management of TCP/IP based internets
RFC 1067 - A simple network management protocol
```

## Twee soorten apparaten

| Rol | Uitleg | Voorbeelden |
|---|---|---|
| Managed device | Het apparaat dat met SNMP wordt beheerd | Routers, switches, firewalls |
| NMS (Network Management Station) | Het apparaat of de apparaten die de managed devices beheren. Dit is de SNMP-"server" | Beheersoftware op een server |

## SNMP-componenten

In de bron staan hier schema's met de onderdelen van SNMP. Samengevat:

- De **NMS** draait SNMP-manager-software. Deze ontvangt meldingen van managed devices, wijzigt instellingen en controleert de status.
- Op elk **managed device** draait een **SNMP agent**. Die houdt de variabelen van het apparaat bij en beantwoordt verzoeken van de NMS.
- Variabelen zoals interfacestatus, temperatuur, verkeersbelasting en hostname worden opgeslagen in de **MIB** (Management Information Base).
- Elke variabele wordt geïdentificeerd met een **OID** (Object ID).

### OID's

SNMP Object ID's zijn **hiërarchisch** georganiseerd, als een boom. Elk onderdeel van het pad is een getal, bijvoorbeeld in de vorm `1.3.6.1.2.1...`. Zo kan elke variabele in de MIB uniek worden aangewezen.

## SNMP-versies

Er zijn veel versies voorgesteld, maar slechts drie hebben brede acceptatie gekregen.

| Versie | Kenmerken |
|---|---|
| SNMPv1 | De originele versie |
| SNMPv2c | Laat de NMS grote hoeveelheden informatie in één verzoek ophalen, dus efficiënter. De "c" verwijst naar de **community strings** die als wachtwoord dienen. Ze zaten in v1, verdwenen in v2 en kwamen terug in v2c |
| SNMPv3 | Veel veiliger, met sterke encryptie en authenticatie |

> [!TIP] Gebruik waar mogelijk SNMPv3.

## SNMP-berichten

De berichten worden in drie groepen verdeeld.

1. **SNMP Read**: de NMS stuurt een `Get`-bericht (of `GetNext` / `GetBulk`) naar de agent om een variabele uit te lezen. De agent antwoordt met een `Response`.
2. **SNMP Write**: de NMS stuurt een `Set`-bericht om de waarde van een variabele op het managed device te wijzigen. De agent bevestigt met een `Response`.
3. **SNMP Notification**: de agent stuurt zelf een bericht naar de NMS als er iets gebeurt. Dit is een `Trap` (zonder bevestiging) of een `Inform` (met bevestiging).

### UDP-poorten

| Onderdeel | Luistert op |
|---|---|
| SNMP agent | UDP-poort 161 |
| SNMP manager | UDP-poort 162 |

> [!INFO] Verzoeken (Get/Set) gaan naar poort 161 op het managed device. Notifications (Trap/Inform) gaan naar poort 162 op de NMS.

## SNMPv2c-configuratie (basis)

De bron toont hier de basisconfiguratie als afbeelding. Een typische configuratie ziet er zo uit (voorbeeldwaarden):

```cisco
R1(config)# snmp-server community Jeremy1 ro
R1(config)# snmp-server host 192.168.1.100 version 2c Jeremy1
R1(config)# snmp-server enable traps
```

- `snmp-server community Jeremy1 ro` stelt de community string in met alleen-lezen rechten.
- `snmp-server host ... version 2c ...` geeft aan waar notifications naartoe gaan.
- `snmp-server enable traps` zet het versturen van traps aan.

### Wat gebeurt er als de G0/1-interface van R1 uitvalt?

R1 stuurt een trap naar de SNMP manager. In het voorbeeld uit de bron zie je in het bericht:

- Het is een **UDP**-bericht met bestemmingspoort **162** (de SNMP manager).
- `version` staat op **v2c**.
- De community is "Jeremy1" (alleen lezen, dus geen Set-berichten).
- `snmpV2-trap` geeft aan dat het een trap betreft, verstuurd omdat interface G0/1 down ging.
- `variable-bindings` bevat de OID die het probleem identificeert.

## Onthoud

- SNMP helpt apparaten over het netwerk te beheren.
- Managed devices (routers, switches, firewalls) worden beheerd door een NMS, de SNMP-"server".
- De NMS ontvangt notifications, wijzigt instellingen en controleert de status van managed devices.
- Variabelen (interfacestatus, temperatuur, verkeersbelasting, hostname) staan in de MIB en worden aangeduid met OID's.
- Belangrijkste versies: SNMPv1, SNMPv2c, SNMPv3 (de veiligste).
- Berichten:

```text
Get / GetNext / GetBulk
Set
Trap
Inform
Response
```

- Agent luistert op UDP 161, manager op UDP 162.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 40: SNMP, uitleg](https://www.youtube.com/watch?v=HXu0Ifj0oWU)
- [Dag 40: lab, SNMP](https://www.youtube.com/watch?v=v8WxIytUdS4)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
