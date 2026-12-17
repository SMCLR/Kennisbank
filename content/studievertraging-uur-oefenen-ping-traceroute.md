---
id: studievertraging-oefenen-ping-traceroute
title: 'Onderwerp 19 oefenen (Ping & Traceroute): fouten opsporen met !, . en U in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Lab
description: Leer in simpele taal hoe je met ping en tracert/traceroute stap voor stap fouten in een netwerk lokaliseert en wat !, . en U op een Cisco-router betekenen.
kind: procedure
platform: Cisco IOS routers, pc's en Packet Tracer
version: Cisco IOS (ping, traceroute) en Windows/Packet Tracer pc (ping, tracert)
difficulty: beginner
tech: [ICMP, Ping, Traceroute, Cisco IOS, Packet Tracer]
tags: [studievertraging, jip en janneke, oefenen, ping, traceroute, tracert, icmp, troubleshooting, router, lab]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-ping-traceroute-uitvoer-lezen, cisco-diagnose-ping-werkt-niet, cisco-icmp-ndp-ping-traceroute, studievertraging-oefenen-statische-routes]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je een pakketje bezorgt in een groot gebouw met meerdere gangen. Als het pakketje niet aankomt, weet je nog niet *waar* het misging. Was de voordeur op slot, een tussendeur dicht, of bestond het huisnummer niet?

Met **ping** bel je direct aan bij de einddeur en roep je: "Ben je daar?" Krijg je antwoord, dan werkt de route heen en terug. Blijft het stil, dan weet je alleen dat er *ergens* onderweg iets stuk is.

Met **traceroute** (op Windows en een Packet Tracer-pc heet dit `tracert`) doe je een **kloppende deur-voor-deur zoektocht**. Je klopt eerst op deur 1 (je eigen router), dan op deur 2 (de volgende router), tot je bij het eindadres bent. Elke deur roept zijn adres terug. Blijft het stil na deur 2, dan zit de fout direct achter deur 2!

Op een Cisco-router geeft `ping` korte tekens op één regel: `!`, `.` of `U`. Zo zie je binnen twee seconden of het pakket aankwam, of het stil bleef, of dat een router onderweg riep: "Ik ken die weg niet."

> [!INFO] Zowel `ping` als `traceroute` gebruiken **ICMP** (korte testberichtjes). Op Windows/Packet Tracer-pc typ je `tracert`, op een Cisco-router typ je `traceroute`.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Ping** | Een kort klopje op de deur van een IP-adres om te checken of het bereikbaar is. |
| **ICMP** | De postkaartjes-taal waarmee apparaten testberichtjes en foutmeldingen sturen. |
| **`!` (uitroepteken)** | Gelukt! De router kreeg antwoord terug op één ping-pakketje. |
| **`.` (punt)** | Stilte (time-out). Na twee seconden wachten kwam er niets terug. |
| **`U` (Unreachable)** | Een router onderweg riep terug: "Bestemming onbereikbaar, ik ken deze weg niet." |
| **`tracert` / `traceroute`** | De deur-voor-deur zoektocht die elke tussenstap (router) op de route toont. |
| **Hop** | Eén stap van router naar router op weg naar het doel. |
| **TTL (Time To Live)** | Stappenteller op een pakketje. Bij elke router gaat er 1 af; op 0 meldt die router zich. |
| **Default gateway** | De eerste deur uit je eigen netwerk: het IP-adres van jouw eigen router. |

> [!TIP] Wil je nog even opfrissen hoe je statische routes tussen twee routers instelt? Kijk dan eerst bij [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet vier apparaten op een rij: **PC1 — R1 — R2 — PC2** (twee Cisco 2911-routers en twee pc's). Verbind ze met netwerkkabels volgens dit IP-plan:

| Apparaat | Poort | IP-adres | Masker | Gateway |
|---|---|---|---|---|
| **PC1** | FastEthernet0 | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |
| **R1** | `G0/0` (naar PC1) | `192.168.10.1` | `255.255.255.0` | — |
| **R1** | `G0/1` (naar R2) | `10.0.12.1` | `255.255.255.252` | — |
| **R2** | `G0/0` (naar R1) | `10.0.12.2` | `255.255.255.252` | — |
| **R2** | `G0/1` (naar PC2) | `192.168.20.1` | `255.255.255.0` | — |
| **PC2** | FastEthernet0 | `192.168.20.10` | `255.255.255.0` | `192.168.20.1` |

### Oefening 1: Netwerk opbouwen en pingen vanaf pc en router

Vul eerst de IP-adressen in op **PC1** en **PC2** (*Desktop -> IP Configuration*). Stel daarna **R1** en **R2** in via de CLI.

**Stap 1: Configureer R1**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# interface gigabitethernet0/1
R1(config-if)# ip address 10.0.12.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# ip route 192.168.20.0 255.255.255.0 10.0.12.2
R1(config)# end
```

**Stap 2: Configureer R2**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 10.0.12.2 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# interface gigabitethernet0/1
R2(config-if)# ip address 192.168.20.1 255.255.255.0
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# ip route 192.168.10.0 255.255.255.0 10.0.12.1
R2(config)# end
```

**Stap 3: Test met `ping` vanaf PC1 en R1**

Open op **PC1** de *Command Prompt*:

```cmd safe
ping 192.168.20.10
```

Ping daarna op **R1**:

```cisco safe
R1# ping 192.168.20.10
```

De eerste keer zie je op R1 vaak dit:

```text output
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 192.168.20.10, timeout is 2 seconds:
.!!!!
Success rate is 80 percent (4/5), round-trip min/avg/max = 0/0/1 ms
```

Schrik niet van die eerste `.`! Het netwerk moest bij het eerste pakketje nog via **ARP** het MAC-adres van `192.168.20.10` opzoeken. Ping nog een keer en je ziet `!!!!!` (5/5).

***

### Oefening 2: De deur-voor-deur zoektocht met `tracert` en `traceroute`

Nu kijken we hoe een gezonde deur-voor-deur zoektocht eruitziet.

**Stap 1: Draai `tracert` op PC1**

```cmd safe
tracert 192.168.20.10
```

Voorbeelduitvoer:

```text output
Tracing route to 192.168.20.10 over a maximum of 30 hops:

  1   0 ms      0 ms      0 ms      192.168.10.1
  2   1 ms      0 ms      0 ms      10.0.12.2
  3   1 ms      0 ms      0 ms      192.168.20.10

Trace complete.
```

PC1 klopte eerst bij **R1** (`192.168.10.1`), daarna bij **R2** (`10.0.12.2`) en als derde bij **PC2** (`192.168.20.10`).

**Stap 2: Draai `traceroute` op R1**

```cisco safe
R1# traceroute 192.168.20.10
```

Voorbeelduitvoer:

```text output
Type escape sequence to abort.
Tracing the route to 192.168.20.10

  1   10.0.12.2        1 msec    0 msec    0 msec
  2   192.168.20.10    1 msec    1 msec    0 msec
```

> [!LET OP] In Packet Tracer is `traceroute` simpeler dan op echte Cisco-routers: extra opties en afbreken met `Ctrl+Shift+6` werken soms beperkt.

***

### Oefening 3: Mini-fout-experiment — zelf `U` en `.` zien en opsporen

Nu maken we bewust één fout, zodat je ziet hoe een router met `U` en `.` verraadt wat er stuk is.

**Stap 1: Zet op R2 de poort naar PC2 uit**

```cisco change
R2# configure terminal
R2(config)# interface gigabitethernet0/1
R2(config-if)# shutdown
R2(config-if)# end
```

**Stap 2: Ping vanaf R1 naar PC2**

```cisco safe
R1# ping 192.168.20.10
```

Voorbeelduitvoer:

```text output
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 192.168.20.10, timeout is 2 seconds:
UUUUU
Success rate is 0 percent (0/5)
```

R1 stuurde het pakket door naar R2, maar R2 zag dat zijn deur naar `192.168.20.0` dicht stond (`shutdown`). Daarom riep R2 meteen terug: **Destination Unreachable (`U`)**.

**Stap 3: Lokaliseer de fout met `tracert` vanaf PC1**

```cmd safe
tracert 192.168.20.10
```

Hop 1 (`192.168.10.1`) en hop 2 (`10.0.12.2`) antwoorden nog, daarna stopt het met `Destination host unreachable` of sterretjes (`*`). Je weet dus direct dat je op **R2** moet kijken!

**Stap 4: Repareer de fout en test opnieuw**

```cisco change
R2# configure terminal
R2(config)# interface gigabitethernet0/1
R2(config-if)# no shutdown
R2(config-if)# end
```

```cisco safe
R1# ping 192.168.20.10
```

Je ziet nu weer `!!!!!`. Wil je ook `.....` zien? Verwijder tijdelijk de statische route terug op R2, ping vanaf PC1, en zet de route daarna terug.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst uit je hoofd te beantwoorden.

1. Je pingt vanaf router R1 naar een pc en ziet `.!!!!`. Is het netwerk stuk?
2. Wat is het verschil tussen `.....` en `UUUUU` op een Cisco-router?
3. Bij `tracert` vanaf PC1 antwoordt hop 1 (`192.168.10.1`), maar hop 2 geeft `* * *`. Waar zoek je eerst?
4. Welk commando gebruik je voor traceroute op een Windows-pc, en welk op een Cisco-router?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **Nee.** De eerste `.` komt meestal door ARP (MAC-adres opzoeken). De vier `!` bewijzen dat de verbinding werkt. |
| **Vraag 2** | `.....` betekent stilte (time-out). `UUUUU` betekent dat een router onderweg actief meldt dat het doel onbereikbaar is. |
| **Vraag 3** | Achter **R1** richting **R2**. R1 zelf (hop 1) reageert nog, dus het probleem zit op de lijn naar R2 of op R2 zelf. |
| **Vraag 4** | Op een Windows/Packet Tracer-pc gebruik je `tracert`. Op een Cisco-router gebruik je `traceroute`. |

## Wat doe je als het niet werkt?

Krijg je `.....` of `Request timed out` terwijl alles goed lijkt? Loop deze top 3 fouten langs:

1. **Poort vergeten aan te zetten (`no shutdown`).** Routerpoorten staan standaard uit. Check op R1 en R2 met `show ip interface brief` of `Status` en `Protocol` op `up` staan.
2. **De terugweg ontbreekt.** Een ping moet heen én terug. Mist R2 de route terug naar `192.168.10.0`, dan blijft het antwoord hangen en zie je puntjes (`.`). Check beide routers met `show ip route`.
3. **Verkeerde default gateway op PC1 of PC2.** Zonder juiste gateway vindt een pc de deur uit zijn netwerk niet. Controleer `192.168.10.1` op PC1 en `192.168.20.1` op PC2.

> [!TIP] Werk altijd van dichtbij naar ver weg: ping eerst je eigen gateway (`192.168.10.1`), dan de andere router (`10.0.12.2`) en pas daarna PC2 (`192.168.20.10`).

## Aftekenlijst (klaar voor het volgende onderwerp?)

Kun je alle vakjes hieronder afvinken? Dan kun je doelgericht fouten opsporen met ping en traceroute!

- [ ] Ik kan het verschil uitleggen tussen `ping` en `tracert`/`traceroute`.
- [ ] Ik weet wat `!`, `.` en `U` betekenen en waarom `.!!!!` bij de eerste ping normaal is.
- [ ] Ik heb met `tracert` en `traceroute` elke hop gevolgd in Packet Tracer.
- [ ] Ik heb het mini-fout-experiment gedaan en zelf `UUUUU` gezien bij een uitgezette poort.
- [ ] Ik kan met `show ip interface brief` en `show ip route` vinden waar een ping vastloopt.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Alle ping- en traceroute-symbolen nalezen: [Cisco ping en traceroute: uitvoer en symbolen lezen](cisco-ping-traceroute-uitvoer-lezen)
- Verder verdiepen in foutzoeken: [Diagnose: ping werkt niet](cisco-diagnose-ping-werkt-niet)
