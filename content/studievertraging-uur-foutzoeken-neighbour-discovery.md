---
id: studievertraging-foutzoeken-neighbour-discovery
title: Fout zoeken bij Onderwerp 7: Neighbour discovery (CDP en LLDP): 5 kapotte netwerken repareren in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Fout zoeken
description: Repareer 5 kapotte netwerken waarin buren ontbreken bij CDP en LLDP, met een vaste 4-stappen-aanpak in simpele Jip-en-Janneke taal.
kind: procedure
platform: Cisco IOS op Catalyst-switches en routers (en Packet Tracer)
version: Cisco CDP en IEEE 802.1AB (LLDP)
difficulty: gemiddeld
tech: [CDP, LLDP, Cisco IOS, Layer 2, Packet Tracer]
tags: [neighbour discovery, cdp, lldp, fout zoeken, troubleshooting, show cdp neighbors, show lldp neighbors, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-neighbour-discovery, cisco-cdp-lldp, cisco-topologie-ontdekken-met-cdp]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Een netwerk bouwen vanaf nul met een stappenplan is een fijn begin. Maar in het echt — en op je toets — krijg je bijna altijd een bestaand netwerk waar **iets stuk** is. Een poort staat uit, iemand heeft een fout commando ingetikt of twee switches spreken niet dezelfde taal.

Door kapotte situaties te repareren leer je pas echt hoe **CDP** (de Cisco-taal om buren te herkennen) en **LLDP** (de internationale taal voor alle merken) werken. Je moet zelf `show`-uitvoer lezen en bedenken *waarom* een buur ontbreekt. Net als bij een fietsenmaker: je snapt een fiets pas echt als je zelf een lekke band of losse ketting hebt opgespoord.

> [!INFO] Bij **neighbour discovery** sturen switches en routers kleine kennismakingsberichtjes over de kabel (op Layer 2). Zo weten ze wie hun directe buur is en in welke poort de kabel zit. Hieronder repareer je 5 kapotte situaties.

## De vaste 4-stappen-aanpak

Ga bij een storing nooit in het wilde weg commando's intikken. Volg altijd deze 4 stappen:

1. **Eerst kijken:** Verzamel bewijs met `show`-commando's. Verander nog niets. Check eerst de kabel en poort (`up/up`), daarna pas CDP of LLDP.
2. **Dan denken:** Lees de uitvoer rustig regel voor regel. Wat werkt wél, en wat mist? Bedenk één oorzaak voordat je iets wijzigt.
3. **Dan één ding veranderen:** Pas alleen die ene instelling aan. Verander nooit vijf dingen tegelijk, anders weet je niet wat de oplossing was.
4. **Dan opnieuw controleren:** Typ opnieuw je `show`-commando's om te bewijzen dat de buur terug is.

> [!TIP] Schrijf bij elke situatie eerst zelf de oorzaak en oplossing op een kladblaadje. Kijk pas daarna bij het antwoord!

***

## Situatie 1: De switch lijkt helemaal blind

**Symptoom:** Op switch **SW1** zitten drie groene kabels naar andere Cisco-apparaten. Je wilt de buurtabel bekijken, maar in plaats van een lijst krijg je een foutmelding.

**Kijken met `show`-commando's:**

```cisco safe
SW1# show cdp neighbors
SW1# show cdp
```

**Voorbeelduitvoer:**

```text output
SW1# show cdp neighbors
% CDP is not enabled

SW1# show cdp
% CDP is not enabled
```

Denk eerst zelf na: waarom geeft **SW1** geen lege tabel, maar `% CDP is not enabled`? Welk commando zet dit weer aan?

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Iemand heeft **CDP** op de hele switch globaal uitgezet met `no cdp run`. Dat is als een walkietalkie waarvan de hoofdschakelaar op *uit* staat: je hoort niemand en niemand hoort jou.

**Fix:** Zet CDP globaal weer aan en controleer na een paar seconden opnieuw (CDP stuurt standaard elke 60 seconden een berichtje).

```cisco change
SW1# configure terminal
SW1(config)# cdp run
SW1(config)# end
```

```cisco safe
SW1# show cdp neighbors
```

***

## Situatie 2: Router R1 is weg, maar SW2 staat er wel

**Symptoom:** Aan **SW1** hangen switch **SW2** (`Gig 0/1`) en router **R1** (`Fas 0/24`). Het lampje bij `Fas 0/24` is groen en je kunt **R1** pingen. Toch staat **R1** niet in `show cdp neighbors`, terwijl **SW2** er wel staat.

**Kijken met `show`-commando's:**

```cisco safe
SW1# show interfaces fastethernet0/24 status
SW1# show cdp neighbors
SW1# show running-config interface fastethernet0/24
```

**Voorbeelduitvoer:**

```text output
Port      Name       Status     Vlan Duplex Speed Type
Fa0/24    Uplink-R1  connected  1    a-full a-100 10/100BaseTX

Device ID  Local Intrfce  Holdtme  Capability  Platform  Port ID
SW2        Gig 0/1        162      S I         WS-C2960  Gig 0/2

interface FastEthernet0/24
 description Uplink-R1
 no cdp enable
!
```

Denk eerst zelf na: de poort is `connected` en CDP staat globaal aan (want `SW2` is zichtbaar). Welke regel is de boosdoener?

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Op poort `FastEthernet0/24` staat `no cdp enable`. CDP staat globaal aan, maar op deze ene poort is het deurtje dichtgezet. Dat hoort op gebruikerspoorten voor de veiligheid, maar iemand deed het per ongeluk op de uplink naar **R1**.

**Fix:** Zet CDP weer aan op poort `FastEthernet0/24` en controleer opnieuw.

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/24
SW1(config-if)# cdp enable
SW1(config-if)# end
```

```cisco safe
SW1# show cdp neighbors
```

***

## Situatie 3: De nieuwe router R2 verschijnt niet

**Symptoom:** Je hebt een nieuwe Cisco-router **R2** (`Gig 0/0/0`) met een kabel aangesloten op **SW1** (`Gig 0/2`). Op beide apparaten staat CDP aan, maar **R2** verschijnt maar niet in de buurtabel.

**Kijken met `show`-commando's:**

```cisco safe
SW1# show interfaces gigabitethernet0/2 status
```

```cisco safe
R2# show ip interface brief
```

**Voorbeelduitvoer:**

```text output
Port   Name       Status      Vlan Duplex Speed Type
Gi0/2  Uplink-R2  notconnect  1    auto   auto  10/100/1000BaseTX

Interface             IP-Address    OK? Method Status                Protocol
GigabitEthernet0/0/0  192.168.10.1  YES manual administratively down down
```

Denk eerst zelf na: ligt dit probleem bij CDP, of zit de fout een laag lager?

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De fysieke verbinding staat uit! Op een Cisco-router staan poorten standaard op `shutdown` (`administratively down`). Omdat de deur op **R2** dicht zit, ziet **SW1** `notconnect`. Over een dode kabel komen nooit CDP-berichtjes binnen.

**Fix:** Zet de routerpoort op **R2** aan met `no shutdown` en controleer daarna op **SW1**.

```cisco change
R2# configure terminal
R2(config)# interface gigabitethernet0/0/0
R2(config-if)# no shutdown
R2(config-if)# end
```

```cisco safe
SW1# show cdp neighbors
```

***

## Situatie 4: Een switch van een ander merk blijft onzichtbaar

**Symptoom:** Je sluit een niet-Cisco switch (**SW-HP1**, bijvoorbeeld HP/Aruba) aan op **SW1** (`Gig 0/2`). De link is `connected`, maar **SW-HP1** staat niet bij `show cdp neighbors` en bij LLDP krijg je een foutmelding.

**Kijken met `show`-commando's:**

```cisco safe
SW1# show interfaces gigabitethernet0/2 status
SW1# show cdp neighbors
SW1# show lldp neighbors
```

**Voorbeelduitvoer:**

```text output
Port   Name       Status     Vlan Duplex Speed Type
Gi0/2  Uplink-HP  connected  1    a-full a-1000 10/100/1000BaseTX

Device ID  Local Intrfce  Holdtme  Capability  Platform  Port ID
SW2        Gig 0/1        148      S I         WS-C2960  Gig 0/2

% LLDP is not enabled
```

Denk eerst zelf na: waarom helpt CDP hier niet, en wat moet je op **SW1** aanzetten?

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** **CDP** werkt alleen tussen Cisco-apparaten. Andere merken spreken de open standaard **LLDP** (IEEE 802.1AB). Op Cisco-switches staat LLDP standaard **uit** (`% LLDP is not enabled`). Ze spreken dus nog niet dezelfde taal.

**Fix:** Schakel LLDP globaal in met `lldp run` en bekijk daarna de LLDP-buurtabel.

```cisco change
SW1# configure terminal
SW1(config)# lldp run
SW1(config)# end
```

```cisco safe
SW1# show lldp neighbors
```

> [!LET OP] In Cisco Packet Tracer is LLDP beperkt ondersteund (niet elk model ondersteunt alle LLDP-commando's). Op echte Cisco Catalyst-switches werkt `lldp run`, net als `lldp transmit` en `lldp receive` in Situatie 5, precies zoals hier staat.

***

## Situatie 5: LLDP staat aan, maar de buur blijft weg

**Symptoom:** Op **SW1** staat LLDP globaal aan (`lldp run`) en poort `Gig 0/2` naar switch **SW-OTHER** is `connected`. Toch blijft `show lldp neighbors` helemaal leeg.

**Kijken met `show`-commando's:**

```cisco safe
SW1# show lldp
SW1# show lldp interface gigabitethernet0/2
SW1# show running-config interface gigabitethernet0/2
```

**Voorbeelduitvoer:**

```text output
Global LLDP Information:
    Status: ACTIVE
    LLDP advertisements are sent every 30 seconds
    LLDP hold time advertised is 120 seconds

GigabitEthernet0/2:
    Tx: disabled
    Rx: disabled

interface GigabitEthernet0/2
 description Uplink-SW-OTHER
 no lldp transmit
 no lldp receive
!
```

Denk eerst zelf na: LLDP is `ACTIVE`, dus waarom verstuurt en ontvangt poort `Gig 0/2` toch niets?

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Bij LLDP kun je per poort apart regelen of de switch mag zenden (`transmit` / `Tx`) en ontvangen (`receive` / `Rx`). Op `Gig 0/2` staan beide uit (`no lldp transmit` en `no lldp receive`). De switch houdt op die poort zijn mond én oren dicht.

**Fix:** Zet zenden en ontvangen weer aan op poort `Gig 0/2` en controleer opnieuw.

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/2
SW1(config-if)# lldp transmit
SW1(config-if)# lldp receive
SW1(config-if)# end
```

```cisco safe
SW1# show lldp interface gigabitethernet0/2
SW1# show lldp neighbors
```

***

## Aftekenlijst

Kun je alle punten hieronder afvinken? Dan ben je een echte speurneus voor CDP en LLDP!

- [ ] Ik gebruik altijd de vaste 4 stappen: kijken, denken, één ding veranderen, opnieuw controleren.
- [ ] Ik herken `% CDP is not enabled` en los het op met `cdp run`.
- [ ] Ik zie in `show running-config interface ...` of `no cdp enable` op één poort staat.
- [ ] Ik check bij een missende buur altijd eerst of de kabel en poort wel `up/up` zijn.
- [ ] Ik weet dat niet-Cisco switches **LLDP** gebruiken en dat ik dit aanzet met `lldp run`.
- [ ] Ik ken het verschil tussen `lldp run` (globaal) en `lldp transmit` / `lldp receive` (per poort).

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Basis en tekenen nog eens oefenen: [Onderwerp 7: Neighbour discovery (CDP en LLDP)](studievertraging-oefenen-neighbour-discovery)
- Alle commando's en beveiligingstips: [Cisco CDP en LLDP: buurapparaten ontdekken en beveiligen](cisco-cdp-lldp)
