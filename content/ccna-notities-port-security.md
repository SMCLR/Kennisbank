---
id: ccna-notitie-port-security
title: Port Security op Cisco switches
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe port security bepaalt welke MAC-adressen een switchpoort mogen gebruiken, met violation modes, aging, sticky MAC-adressen, err-disable recovery en de bijbehorende commando's.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [port security, violation mode, sticky MAC, err-disable]
tags: [ccna, cursusnotities, port security, switchport, MAC-adres, err-disabled, violation, sticky]
wp: [B1-K2-W2]
related: [ccna-notitie-security-fundamentals, ccna-notitie-dhcp-snooping, ccna-notitie-switch-interfaces, ccna-notitie-syslog]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

**Port security** is een beveiligingsfunctie van Cisco switches. Je bepaalt ermee welke bron-MAC-adressen een switchpoort mogen binnenkomen. Komt er een niet-geautoriseerd bron-MAC-adres binnen, dan onderneemt de switch actie. Standaard wordt de interface in de **err-disabled** status gezet.

## Hoe werkt het?

- Schakel je port security in met de standaardinstellingen, dan is er **één** MAC-adres toegestaan.
- Je kunt het toegestane MAC-adres handmatig configureren.
- Doe je dat niet, dan staat de switch het eerste bron-MAC-adres toe dat de interface binnenkomt.
- Je kunt het maximum aantal toegestane MAC-adressen wijzigen.
- Een combinatie van handmatig geconfigureerde en dynamisch geleerde adressen is mogelijk.

## Waarom port security?

- Beheerders bepalen hiermee welke apparaten toegang tot het netwerk krijgen.
- MAC address spoofing is echter eenvoudig: een apparaat kan zo worden ingesteld dat het frames met een ander bron-MAC-adres verstuurt.
- Daarom is het beperken van het **aantal** MAC-adressen per interface vaak nuttiger dan het handmatig opgeven van adressen per poort.
- Denk aan de **DHCP starvation attack**:
  - De aanvaller spoofde duizenden valse MAC-adressen.
  - De DHCP-server wees IP-adressen toe aan die valse MAC-adressen en putte zo de DHCP-pool uit.
  - Ook de MAC-adrestabel van de switch kan door zo'n aanval vol raken.
- Het beperken van het aantal MAC-adressen op een interface beschermt tegen dit soort aanvallen.

## Port security inschakelen

Port security werkt alleen op statische access- of trunkpoorten, niet op dynamische poorten. Zet de poort dus eerst in access-modus.

```cisco
SW1(config)# interface g0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport port-security
SW1(config-if)# switchport port-security maximum 1
SW1(config-if)# switchport port-security violation shutdown
SW1(config-if)# switchport port-security mac-address 0001.0001.0001
```

Controleer de instellingen met:

```cisco
SW1# show port-security
SW1# show port-security interface g0/1
```

## Interface opnieuw inschakelen

Na een violation in de modus shutdown staat de interface in err-disabled. Je kunt hem op twee manieren herstellen.

**Handmatig** door de interface uit en weer aan te zetten:

```cisco
SW1(config)# interface g0/1
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
```

**Automatisch met err-disable recovery**:

```cisco
SW1(config)# errdisable recovery cause psecure-violation
SW1(config)# errdisable recovery interval 300
```

```cisco
SW1# show errdisable recovery
```

De standaard recovery-interval is 300 seconden. Zolang de overtreder nog aanwezig is, valt de interface na herstel opnieuw in err-disabled.

## Violation modes

Drie violation modes bepalen wat de switch doet als een niet-toegestaan frame een interface met port security binnenkomt.

| Mode | Verkeer van onbekend MAC | Interface uitgeschakeld? | Syslog / SNMP | Violation-teller |
|---|---|---|---|---|
| **shutdown** (standaard) | Poort wordt effectief uitgeschakeld (err-disabled) | Ja | Ja, bij het uitschakelen | Wordt 1 bij het uitschakelen |
| **restrict** | Switch verwerpt het verkeer | Nee | Ja, bij elk niet-geautoriseerd MAC | Plus 1 per niet-geautoriseerd frame |
| **protect** | Switch verwerpt het verkeer | Nee | Nee | Wordt niet verhoogd |

Violation mode instellen:

```cisco
SW1(config-if)# switchport port-security violation restrict
SW1(config-if)# switchport port-security violation protect
```

Bij **restrict** blijft de interface up/up en blijven toegestane apparaten werken, terwijl de violation-teller oploopt. Bij **protect** gebeurt hetzelfde, maar zonder logmeldingen en zonder teller.

## Secure MAC address aging

- Standaard verlopen secure MAC-adressen **niet** (aging time 0 minuten).
- Je stelt dit in met `switchport port-security aging time minuten`.
- Het standaard aging type is **absolute**:
  - **Absolute**: na het leren van het secure MAC-adres start de timer. Na afloop wordt het MAC-adres verwijderd, ook als de switch nog frames van dat adres ontvangt.
  - **Inactivity**: de timer start na het leren, maar wordt gereset telkens als een frame van dat bron-MAC-adres op de interface binnenkomt.
- Het aging type stel je in met `switchport port-security aging type {absolute | inactivity}`.
- Aging voor secure **static** MAC-adressen (ingesteld met `switchport port-security mac-address x.x.x`) staat standaard uit.

```cisco
SW1(config-if)# switchport port-security aging time 10
SW1(config-if)# switchport port-security aging type inactivity
SW1(config-if)# switchport port-security aging static
```

## Sticky secure MAC-adressen

Sticky learning schakel je in met:

```cisco
SW1(config-if)# switchport port-security mac-address sticky
```

- Dynamisch geleerde secure MAC-adressen worden dan toegevoegd aan de running configuration, in de vorm `switchport port-security mac-address sticky mac-adres`.
- Sticky secure MAC-adressen verlopen **nooit**.
- Sla de `running-config` op naar `startup-config` om ze echt permanent te maken. Anders blijven ze niet behouden bij een herstart van de switch.
- Bij het geven van het commando `switchport port-security mac-address sticky` worden alle huidige dynamisch geleerde secure MAC-adressen omgezet naar sticky secure MAC-adressen.
- Bij het commando `no switchport port-security mac-address sticky` worden alle huidige sticky secure MAC-adressen weer gewone dynamisch geleerde secure MAC-adressen.

## MAC-adrestabel

Secure MAC-adressen komen in de MAC-adrestabel te staan zoals elk ander MAC-adres.

- Sticky en static secure MAC-adressen hebben type **STATIC**.
- Dynamisch geleerde secure MAC-adressen hebben type **DYNAMIC**.
- Alle secure MAC-adressen bekijk je met:

```cisco
SW1# show mac address-table secure
```

## Commando-overzicht

| Commando | Functie |
|---|---|
| `switchport port-security` | Schakelt port security in op de interface |
| `switchport port-security maximum aantal` | Stelt het maximum aantal MAC-adressen in |
| `switchport port-security mac-address mac` | Configureert een statisch secure MAC-adres |
| `switchport port-security mac-address sticky` | Schakelt sticky learning in |
| `switchport port-security violation {shutdown, restrict, protect}` | Stelt de violation mode in |
| `switchport port-security aging time minuten` | Stelt de aging time in |
| `switchport port-security aging type {absolute, inactivity}` | Stelt het aging type in |
| `errdisable recovery cause psecure-violation` | Herstelt automatisch een poort na een violation |
| `show port-security interface interface` | Toont de port security-status van een interface |
| `show mac address-table secure` | Toont alle secure MAC-adressen |

## Onthoud

- Port security beperkt welke bron-MAC-adressen een poort mogen gebruiken en hoeveel.
- Standaard is één MAC-adres toegestaan en is de violation mode shutdown (err-disabled).
- Restrict en protect verwerpen verkeer zonder de poort uit te schakelen. Alleen restrict logt en telt.
- Aging staat standaard uit. Het standaard aging type is absolute.
- Sticky MAC-adressen verlopen nooit en komen in de running-config. Sla op om ze te behouden.
- Port security helpt tegen DHCP starvation en overlopen van de MAC-adrestabel.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 49: Port security, uitleg](https://www.youtube.com/watch?v=sHN3jOJIido)
- [Dag 49: lab, port security](https://www.youtube.com/watch?v=zZwhrxKeGj8)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
