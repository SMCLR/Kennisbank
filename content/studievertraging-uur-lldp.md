---
id: studievertraging-lldp
title: LLDP uitgelegd: hoe switches elkaar leren kennen (IEEE 802.1AB)
category: studievertraging-uur
subcategory: Ontdekking
description: Wat LLDP is, hoe het werkt op de draad (berichten, TLV's, timers), hoe je het op een Cisco-switch aanzet en controleert, en hoe het verschilt van CDP.
kind: concept
platform: Cisco IOS op Catalyst-switches; LLDP is standaard uitgeschakeld en moet worden aangezet
version: IEEE 802.1AB (LLDP), Cisco IOS-implementatie
difficulty: gemiddeld
tech: [LLDP, Cisco IOS, Layer 2, Catalyst]
tags: [lldp, lldpdu, tlv, 802.1ab, lldp run, lldp transmit, lldp receive, lldp timer, lldp holdtime, lldp reinit, show lldp neighbors, neighbour discovery, chassis id, port id, ttl, studievertraging]
wp: [B1-K2-W2]
related: [studievertraging-neighbour-discovery, cisco-topologie-ontdekken-met-cdp, cisco-ios-cdp-lldp-buren-beveiligen-uitschakelen, studievertraging-basisconfiguratie-switch]
rights: Aanzetten en uitzetten van LLDP vraagt configuratierechten; op een productienetwerk meld je dat aan het beheer
status: practice
errorcodes: []
source: IEEE 802.1AB-2016 (Link Layer Discovery Protocol) | https://standards.ieee.org/ | official | standaard; Cisco-implementatie en defaults per platform controleren
---

## Doel

Een switch weet van zichzelf welke poort in welke VLAN zit, maar niet wat er aan de andere kant van de kabel hangt. Stel je voor dat je op een grote switchkast staat met 48 kabels en je wilt weten welke kabel naar welke switch gaat. Zonder hulp moet je iedere kabel nalopen. Met LLDP stuurt elke switch een klein bericht uit over zichzelf, en de buur leest dat en onthoudt het.

LLDP (**Link Layer Discovery Protocol**) is de vendor-neutrale standaard daarvoor. Het zit op Layer 2: het berichtje blijft op de fysieke link en wordt niet doorgestuurd.

## Kernbegrippen

- **LDPDU (LLDP Data Unit)**: het bericht zelf, verstuurd in een Ethernet-frame.
- **TLV (Type-Length-Value)**: de bouwstenen van het bericht. Elke TLV heeft een type (wat is het), een lengte (hoe groot) en een waarde (de inhoud). Een LLDP-bericht is een reeks TLV's.
- **Multicast-adres**: LLDP wordt verstuurd naar `01:80:C2:00:00:0E`. Switches die LLDP niet kennen, sturen het niet door. Dat is de reden waarom LLDP alleen de directe buur ziet.
- **Chassis ID**: een identificatie van het apparaat (vaak het MAC-adres van de switch).
- **Port ID**: de identificatie van de poort (bijvoorbeeld `Gi0/1`).
- **TTL (Time To Live)**: hoe lang de buur de informatie onthoudt, in seconden. Dit heet de **holdtime**.
- **Verplichte TLV's**: Chassis ID, Port ID, TTL en End of LLDPDU. Zonder die vier is een bericht ongeldig.
- **Optionele TLV's**: systeemnaam, systeembeschrijving, capabilities (wat voor apparaat het is, zoals switch of router), en beheeradres (het IP-adres waarmee je het apparaat beheert). Ook de VLAN-ID en de poortbeschrijving zijn optioneel.

## Hoe het werkt, stap voor stap

1. Switch A is aangezet met LLDP en heeft een verbinding op Gi0/1.
2. Elke 30 seconden (standaard) stuurt A een LLDP-bericht uit op Gi0/1.
3. Het bericht bevat: naam van A, poort Gi0/1, beheer-IP, capabilities (switch), en een TTL van 120 seconden.
4. Switch B ontvangt het bericht, slaat de informatie op en telt af.
5. Als B 120 seconden lang niets nieuws ontvangt, verwijdert hij de buur uit zijn tabel.
6. Omgekeerd doet B hetzelfde naar A.

De timers staan in de standaard: 30 seconden tussen berichten, 120 seconden holdtime, en een herstartvertraging van 2 seconden bij opnieuw inschakelen. Dat laatste voorkomt dat een poort die snel op en neer gaat, elke keer een nieuw bericht verstuurt.

[!VERIFIEER] De standaardwaarden zijn volgens de standaard; de Cisco-implementatie kan per platform iets afwijken. Controleer met `show lldp` op het apparaat.

## Configuratie op een Cisco-switch

LLDP staat op veel Cisco-switches standaard **uit**. Je zet het eerst globaal aan, daarna per poort (indien nodig):

```cisco change
SW1(config)# lldp run
SW1(config)# lldp timer 30
SW1(config)# lldp holdtime 120
SW1(config)# lldp reinit 2
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# lldp transmit
SW1(config-if)# lldp receive
SW1(config-if)# exit
```

- `lldp run` zet LLDP aan voor het hele apparaat. Zonder dit commando doet de rest niets.
- `lldp timer` is het interval tussen berichten.
- `lldp holdtime` is de TTL die je naar de buur stuurt.
- `lldp reinit` is de herstartvertraging.
- `lldp transmit` en `lldp receive` zetten per poort het verzenden en ontvangen aan of uit. Standaard staan ze aan zodra `lldp run` aan staat.

Per poort uitschakelen (bijvoorbeeld op een poort naar een gebruikerspc):

```cisco change
SW1(config)# interface fastethernet0/10
SW1(config-if)# no lldp transmit
SW1(config-if)# no lldp receive
```

[!LET OP] LLDP en CDP zijn twee aparte protocollen. Het uitzetten van CDP heeft geen effect op LLDP en andersom. Dit is een veelgemaakte fout bij het beveiligen van poorten.

## Verificatie

```cisco safe
SW1# show lldp
SW1# show lldp neighbors
SW1# show lldp neighbors detail
SW1# show lldp traffic
SW1# show lldp interface gigabitethernet0/1
```

Voorbeeld van `show lldp neighbors` (`output`):

```text output
Capability codes:
    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device
    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other

Device ID           Local Intf     Hold-time  Capability      Port ID
SW2                 Gi0/1          120        B               Gi0/2
```

Lees zo de kolommen:

- **Device ID**: de naam van de buur (de systeemnaam TLV).
- **Local Intf**: jouw poort waarop je de buur ziet.
- **Hold-time**: hoe lang de informatie nog geldig is, in seconden. Dit loopt af.
- **Capability**: wat de buur is. `B` is bridge (switch), `R` is router.
- **Port ID**: de poort aan de andere kant.

Met `show lldp neighbors detail` zie je de volledige TLV's, zoals het beheer-IP van de buur en de systeembeschrijving (het IOS-type en -versie).

## LLDP en CDP: het verschil

| Eigenschap | LLDP | CDP |
|---|---|---|
| Standaard | Ja (IEEE) | Cisco-proprietary |
| Aan/uit op Cisco IOS | Standaard uit, met `lldp run` aan | Standaard aan, met `cdp run` |
| Werkt tussen merken | Ja | Alleen tussen Cisco-apparaten |
| Multicast-adres | 01:80:C2:00:00:0E | 01:00:0C:CC:CC:CC |
| Standaard interval | 30 seconden | 60 seconden |
| Standaard holdtime | 120 seconden | 180 seconden |
| Gebruik in de praktijk | Multi-vendor omgevingen, IP-telefoons (LLDP-MED) | Snel zien van Cisco-buren |

[!VERIFIEER] De standaardwaarden voor CDP en LLDP staan hier op de documentatie van het platform. Controleer ze met `show cdp` en `show lldp`.

## Veelgemaakte fouten

- **LLDP staat aan op de ene switch maar niet op de andere.** Dan zie je alleen een kant van de verbinding.
- **`lldp run` vergeten.** Per poort `lldp transmit` heeft zonder de globale instelling geen effect.
- **Verwachten dat LLDP door een switch heen gaat.** Dat gaat niet. Het is alleen voor de directe buur.
- **De buur verdwijnt na 120 seconden.** Dat is de holdtime. Als de buur niet meer stuurt, of de kabel is los, verdwijnt de regel.
- **Packet Tracer.** Packet Tracer ondersteunt niet alle LLDP-opdrachten. Gebruik CDP als je in de simulator de buren wilt zien en controleer in het platform wat er wel werkt.

[!VERIFIEER] De ondersteuning van LLDP in Packet Tracer per versie is niet gecontroleerd. Test eerst of `lldp run` in jouw versie werkt.

## Beveiliging

LLDP en CDP onthullen veel informatie: systeemnaam, IOS-versie, beheer-IP en poorten. Iemand die een laptop op een open poort aansluit, kan dat zien. Zet ze daarom **uit op poorten naar gebruikers en onbekende apparaten**, en laat ze alleen aan op trunks en op poorten naar apparaten die je bewust kent.

## Stap-voor-stap lab

1. Verbind twee switches met een kabel op Gi0/1 (of FastEthernet0/1 in Packet Tracer).
2. Zet op beide switches `lldp run` (en `cdp run` ter vergelijking).
3. Wacht ongeveer 30 seconden en voer `show lldp neighbors` uit op beide switches.
4. Zet op SW2 de LLDP-berichten uit met `no lldp transmit` op Gi0/1 en kijk na 120 seconden wat er gebeurt op SW1.
5. Zet het terug en vergelijk de output met `show cdp neighbors`.

## Samenhang met andere onderwerpen

- Het volledige overzicht van buurontdekking staat in [studievertraging-neighbour-discovery](studievertraging-neighbour-discovery).
- Beveiliging van CDP/LLDP staat in [cisco-ios-cdp-lldp-buren-beveiligen-uitschakelen](cisco-ios-cdp-lldp-buren-beveiligen-uitschakelen).
- De basisconfiguratie van de switch zelf staat in [studievertraging-basisconfiguratie-switch](studievertraging-basisconfiguratie-switch).

## Checklist

- [ ] Ik weet wat LLDP doet en waarom het alleen de directe buur ziet.
- [ ] Ik weet dat `lldp run` de globale aan/uit-schakelaar is.
- [ ] Ik kan `show lldp neighbors` lezen: device ID, poort, holdtime, capability, port ID.
- [ ] Ik weet dat LLDP en CDP los van elkaar staan.
- [ ] Ik zet LLDP/CDP uit op gebruikerspoorten.
