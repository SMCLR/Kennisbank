---
id: studievertraging-oefenen-lldp
title: Onderwerp 6 oefenen (LLDP): open buren-ontdekking in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Ontdekking
description: Leer in simpele taal wat LLDP (IEEE 802.1AB) is, hoe je het aanzet op een Cisco-switch en waarom het handig is bij meerdere merken.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: IEEE 802.1AB (LLDP)
difficulty: gemiddeld
tech: [LLDP, Cisco IOS, Layer 2, Catalyst, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, lldp, lldp run, show lldp neighbors, 802.1ab, tlv, studievertraging]
wp: [B1-K2-W1]
related: [studievertraging-studieplan, studievertraging-lldp, studievertraging-oefenen-vtp, studievertraging-oefenen-neighbour-discovery]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: IEEE 802.1AB (LLDP) | https://standards.ieee.org/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je in een grote netwerkkast staat met tientallen netwerkkabels. Je ziet een kabel uit poort `Gi0/1` van switch `SW1` lopen, maar je hebt geen idee waar de andere kant van die kabel in zit. Met de hand alle kabels volgen kost veel tijd en je vergist je snel.

**LLDP** (Link Layer Discovery Protocol) lost dat op. Je kunt het zien als een digitaal visitekaartje. Elk apparaat stuurt om de zoveel seconden een visitekaartje over de kabel naar de directe buur. Op dat kaartje staan bijvoorbeeld zijn naam, zijn poortnummer en wat voor apparaat hij is.

Het mooie van LLDP is dat het een **open standaard** is (IEEE 802.1AB). Dat betekent dat het een internationale taal is die bijna alle merken snappen: Cisco, HP, Aruba, Juniper en ook IP-telefoons. Daardoor werkt het ook prima in netwerken met verschillende merken door elkaar.

> [!INFO] LLDP werkt op Layer 2. Het visitekaartje gaat alleen naar de directe buur aan de andere kant van de kabel en wordt niet doorgestuurd naar apparaten daarachter.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Simpele uitleg |
|---|---|
| **LLDP** | De open standaard (IEEE 802.1AB) waarmee netwerkapparaten van alle merken hun directe buren leren kennen. |
| **LLDPDU** | Het pakketje zelf (het hele visitekaartje) dat via een Ethernet-frame over de kabel wordt gestuurd. |
| **TLV** | Type-Length-Value: de losse regeltjes op het visitekaartje. Elke regel vertelt één stukje info, zoals de naam, het poortnummer of het beheer-IP. |
| **Timer** | Hoe vaak een apparaat een nieuw visitekaartje stuurt. Standaard is dat elke **30 seconden**. |
| **Holdtime / TTL** | Hoe lang de buur het visitekaartje bewaart (Time To Live). Standaard is dat **120 seconden**. Komt er daarna niets nieuws binnen, dan vergeet hij de buur. |
| **`lldp transmit` / `lldp receive`** | De schakelaars per poort: `transmit` betekent visitekaartjes versturen, `receive` betekent visitekaartjes ontvangen. |

> [!TIP] Een geldig LLDP-visitekaartje heeft altijd vier verplichte regeltjes (TLV's): Chassis ID (wie ben ik), Port ID (welke poort), TTL (hoe lang geldig) en een eindmarkering. De rest, zoals systeemnaam en beheer-IP, is optioneel.

## Stap voor stap oefenen (3 kleine opdrachten)

Maak in Packet Tracer (of op echte switches) een simpele opstelling: twee switches (**SW1** en **SW2**) die met één kabel aan elkaar zitten op poort `Gi0/1` (SW1) en `Gi0/2` (SW2). Sluit ook een PC aan op `Fa0/10` van SW1 voor opdracht 3.

> [!LET OP] Op Cisco-switches staat LLDP standaard **uit**. En let op in Packet Tracer: niet elke switch of Packet Tracer-versie ondersteunt alle LLDP-commando's. Test dus eerst even of `lldp run` wordt geaccepteerd.

### Oefening 1: LLDP aanzetten op SW1 en SW2

Zonder de hoofdschakelaar `lldp run` doet LLDP helemaal niets. Je zet LLDP daarom eerst globaal aan op beide switches.

1. Zet LLDP aan op **SW1**:

```cisco change
SW1(config)# lldp run
```

2. Zet LLDP ook aan op **SW2**:

```cisco change
SW2(config)# lldp run
```

3. Controleer op **SW1** of LLDP nu echt draait en welke timers actief zijn:

```cisco safe
SW1# show lldp
```

Je ziet nu dat LLDP actief is (`Status: ACTIVE`) en dat de standaard timers meestal op **30 seconden** (versturen) en **120 seconden** (holdtime) staan.

### Oefening 2: Buren bekijken en poorten aflezen

Wacht ongeveer 30 seconden zodat beide switches hun eerste visitekaartje naar elkaar hebben gestuurd. Daarna kijk je in de burentabel van **SW1**.

1. Vraag het korte overzicht van de buren op:

```cisco safe
SW1# show lldp neighbors
```

Je krijgt dan een tabel die er ongeveer zo uitziet:

```text output
Capability codes:
    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device
    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other

Device ID           Local Intf     Hold-time  Capability      Port ID
SW2                 Gi0/1          120        B               Gi0/2
```

Lees die ene regel rustig van links naar rechts:
- **Device ID (`SW2`)**: de naam van de buur.
- **Local Intf (`Gi0/1`)**: jouw eigen poort op SW1.
- **Hold-time (`120`)**: hoeveel seconden deze info nog geldig is (telt af).
- **Capability (`B`)**: een Bridge, oftewel een switch (`R` staat voor router).
- **Port ID (`Gi0/2`)**: de poort op SW2 waar de andere kant van de kabel in zit.

2. Wil je alle regeltjes (TLV's) van het visitekaartje zien, zoals het beheer-IP en de IOS-versie? Gebruik dan het detailcommando:

```cisco safe
SW1# show lldp neighbors detail
```

> [!TIP] Met één blik op `Local Intf` en `Port ID` kun je direct een netwerktekening maken: `SW1 (Gi0/1) <---> (Gi0/2) SW2`.

### Oefening 3: LLDP uitzetten op één gebruikerspoort

Op een poort waar een gewone PC of laptop hangt, wil je liever **geen** LLDP aan hebben. Een visitekaartje bevat namelijk handige info voor een aanvaller, zoals de naam van je switch, het type en de softwareversie.

1. Ga op **SW1** naar de gebruikerspoort `Fa0/10` en zet zowel het versturen als het ontvangen uit:

```cisco change
SW1(config)# interface fastethernet0/10
SW1(config-if)# no lldp transmit
SW1(config-if)# no lldp receive
SW1(config-if)# exit
```

2. Controleer of LLDP op die specifieke poort echt uit staat:

```cisco safe
SW1# show lldp interface fastethernet0/10
```

Je ziet nu dat zowel `Tx` (versturen) als `Rx` (ontvangen) op uit (`disabled`) staan, terwijl LLDP op poort `Gi0/1` richting SW2 gewoon blijft werken.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst uit je hoofd te beantwoorden en check daarna de antwoorden in de tabel.

1. Waarom is LLDP handiger dan CDP als je een Cisco-switch verbindt met een HP- of Aruba-switch?
2. Wat gebeurt er als je op een Cisco-switch alleen `lldp transmit` op een poort typt, maar `lldp run` vergeet?
3. Hoe lang onthoudt een switch standaard een LLDP-buur als de kabel losgaat (holdtime)?
4. Waarom zet je LLDP uit op poorten waar gewone PC's op zitten?

| Vraag | Antwoord |
|---|---|
| 1 | LLDP is een open IEEE-standaard (802.1AB) die alle merken snappen; CDP werkt alleen tussen Cisco-apparaten. |
| 2 | Niets. `lldp run` is de globale hoofdschakelaar; zonder dat commando blijft LLDP uit staan. |
| 3 | Standaard 120 seconden (de holdtime / TTL). Daarna verdwijnt de buur uit de tabel. |
| 4 | Voor de veiligheid: zo kan een gebruiker of aanvaller op die poort geen switch-naam, IOS-versie of beheer-IP meelezen. |

## Wat doe je als het niet werkt?

Zie je een lege tabel bij `show lldp neighbors`? Loop dan deze top 3 beginnersfouten na:

1. **`lldp run` vergeten aan één kant.** LLDP staat op Cisco-switches standaard uit. Als je het wel op SW1 aanzet maar vergeet op SW2, dan stuurt SW2 geen visitekaartje terug en ziet SW1 geen buur. Check beide switches met `show lldp`.
2. **De poort staat down (of de kabel zit fout).** Een poort die `administratively down` of `down` is, kan geen visitekaartjes sturen of ontvangen. Controleer of de link echt up is en wacht na het aanzetten even 30 seconden.
3. **Verwarring met CDP.** LLDP en CDP zijn twee totaal aparte protocollen. Dat `show cdp neighbors` wel een buur laat zien, betekent niet dat LLDP aan staat. En andersom: als je CDP uitzet op een gebruikerspoort, blijft LLDP gewoon doorsturen totdat je ook `no lldp transmit` en `no lldp receive` instelt.

> [!LET OP] Verwacht niet dat je met LLDP door een andere switch heen kunt kijken. Je ziet altijd alleen de directe buur aan de andere kant van de kabel.

## Aftekenlijst (klaar voor Onderwerp 7?)

Vink af wat je zelfstandig kunt uitleggen en uitvoeren:

- [ ] Ik kan in eigen woorden uitleggen wat LLDP is en waarom het werkt tussen verschillende merken.
- [ ] Ik weet wat de timers (30 sec versturen, 120 sec holdtime) en TLV's ongeveer betekenen.
- [ ] Ik kan LLDP aanzetten met `lldp run` en controleren met `show lldp`.
- [ ] Ik kan uit `show lldp neighbors` aflezen welke switch en welke poort aan de andere kant hangen.
- [ ] Ik kan LLDP uitzetten op een gebruikerspoort met `no lldp transmit` en `no lldp receive`.

Wil je verder lezen of door naar het volgende onderwerp?

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De uitgebreide uitleg en details: [LLDP (uitgebreid)](studievertraging-lldp)
- Door naar het volgende onderwerp: [Onderwerp 7: Neighbour discovery](studievertraging-oefenen-neighbour-discovery)
