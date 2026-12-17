---
id: studievertraging-oefenen-ontdekking
title: Stap 4 oefenen (Ontdekking): CDP en LLDP in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Ontdekking
description: Leer in simpele taal hoe switches met CDP en LLDP ontdekken welk apparaat aan welke kabel hangt, wat het verschil is en hoe je de buurtabel leest.
kind: procedure
platform: Cisco IOS op Catalyst-switches en routers (en Packet Tracer)
version: Cisco CDP en IEEE 802.1AB (LLDP)
difficulty: gemiddeld
tech: [CDP, LLDP, Cisco IOS, Layer 2, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, ontdekking, neighbour discovery, cdp, lldp, show cdp neighbors, show lldp neighbors, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-lldp, studievertraging-neighbour-discovery, studievertraging-oefenen-switching, studievertraging-oefenen-beveiliging]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: IEEE 802.1AB (LLDP) en Cisco CDP | https://www.cisco.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je in een donkere meterkast staat met tientallen netwerkkabels. Je weet niet meer welke kabel naar welke switch of router loopt. In plaats van elke kabel met je handen te volgen, roep je gewoon door de kabel: "Hé, wie zit er aan de andere kant?" En de switch aan de overkant roept terug: "Ik ben SW2 en ik zit vast op poort Gi0/2!"

Dat is precies wat **neighbour discovery** (buurontdekking) doet. Switches en routers sturen kleine voorstelberichtjes naar hun directe buren. Ze gebruiken daarvoor twee verschillende talen:

- **CDP** is de eigen taal van Cisco. Alleen Cisco-apparaten verstaan die taal. Het grote voordeel: op Cisco-switches staat CDP standaard al aan.
- **LLDP** is de internationale taal die bijna alle merken spreken (Cisco, HP, Aruba, Juniper en meer). Op een Cisco-switch staat LLDP standaard uit, dus je moet het eerst zelf aanzetten.

> [!INFO] Zowel CDP als LLDP werkt alleen met de **directe buur** aan de andere kant van de kabel. Ze kijken nooit "door een andere switch heen" naar apparaten verderop.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat het betekent in gewone taal |
|---|---|
| **Neighbour discovery** | Automatisch ontdekken welk apparaat direct aan de andere kant van jouw kabel hangt. |
| **CDP** | *Cisco Discovery Protocol*. De voorsteltaal van Cisco zelf. Staat standaard aan op Cisco-apparaten. |
| **LLDP** | *Link Layer Discovery Protocol*. De open standaard (IEEE 802.1AB) die apparaten van verschillende merken met elkaar laat praten. Staat op Cisco standaard uit. |
| **Local Intrfce** | De poort op **jouw eigen** switch waar de kabel in zit (bijvoorbeeld `Gig 0/1`). |
| **Port ID** | De poort op de **buur-switch** waar de andere kant van die kabel in zit (bijvoorbeeld `Gig 0/2`). |
| **Holdtime / TTL** | Een aftelklok in seconden. Hoort een switch zolang niets meer van de buur, dan gooit hij de buur uit zijn lijst. Bij CDP telt hij af vanaf 180 seconden, bij LLDP vanaf 120 seconden. |

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Cisco Packet Tracer** en zet twee switches (`SW1` en `SW2`) en eventueel één router (`R1`) neer. Verbind `SW1` (poort `Gi0/1`) met `SW2` (poort `Gi0/2`). Geef de apparaten een duidelijke hostname, dan herken je ze direct in de lijst.

### Oefening 1: Buren bekijken met CDP

Omdat CDP op Cisco-switches standaard aan staat, hoef je nog niets in te stellen. Je kunt meteen kijken wie jouw buren zijn.

1. Open de CLI van `SW1` en ga naar privileged EXEC-modus (`enable`).
2. Vraag de korte buurlijst en daarna de uitgebreide lijst op:

```cisco safe
SW1# show cdp neighbors
SW1# show cdp neighbors detail
```

3. Je krijgt bij `show cdp neighbors` ongeveer deze uitvoer te zien:

```text output
Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone,
                  D - Remote, C - CVTA, M - Two-port Mac Relay

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SW2              Gig 0/1           156        S I         WS-C2960  Gig 0/2
R1               Fas 0/24          137        R S I       ISR4331   Gig 0/0/0
```

4. Lees regel voor regel wat er staat:
   - **Device ID (`SW2`)**: de naam van de buur.
   - **Local Intrfce (`Gig 0/1`)**: dit is **jouw** poort op `SW1`.
   - **Holdtme (`156`)**: nog 156 seconden geldig. Elke 60 seconden komt er een nieuw bericht en springt de teller weer omhoog naar 180.
   - **Capability (`S I`)**: `S` betekent Switch. Bij `R1` zie je een `R` van Router.
   - **Port ID (`Gig 0/2`)**: dit is de poort aan de kant van **SW2**.
5. Kijk nu in de uitvoer van `show cdp neighbors detail`. Zie je dat je hier ook het IP-adres en de IOS-versie van de buur kunt lezen?

> [!TIP] Haal **Local Intrfce** en **Port ID** niet door elkaar. Onthoud: *Local* = bij mij thuis (jouw eigen switch), *Port ID* = aan de overkant (de buur).

### Oefening 2: LLDP aanzetten en controleren

In een echt bedrijfsnetwerk hangen vaak niet alleen Cisco-switches, maar ook apparaten van andere merken. Dan heb je LLDP nodig. Omdat LLDP op Cisco standaard **uit** staat (terwijl CDP standaard **aan** staat), zet je het eerst zelf aan op **beide** switches.

1. Zet LLDP aan op `SW1` en daarna precies zo op `SW2`:

```cisco change
SW1# configure terminal
SW1(config)# lldp run
SW1(config)# end
```

2. Wacht ongeveer 30 seconden (dat is het standaard interval van LLDP) en bekijk daarna op `SW1` de LLDP-buren:

```cisco safe
SW1# show lldp
SW1# show lldp neighbors
SW1# show lldp neighbors detail
```

3. Je ziet dan een tabel die erg lijkt op CDP:

```text output
Capability codes:
    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device
    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other

Device ID           Local Intf     Hold-time  Capability      Port ID
SW2                 Gi0/1          120        B               Gi0/2
```

4. Let op het kleine verschil in letters: bij LLDP heet een switch een **B** (*Bridge*) in plaats van een **S**.

> [!LET OP] Niet elke versie van Packet Tracer ondersteunt alle LLDP-commando's even goed. Geeft jouw switch een foutmelding op `lldp run`? Geen paniek: op een echte Cisco-switch werkt het precies zo, en in Packet Tracer kun je altijd oefenen met CDP.

### Oefening 3: Het "waar is mijn buur?"-experiment

Wat gebeurt er als je CDP uitzet op een poort, of als de kabel losgaat? Laten we het testen!

1. Zet op `SW1` CDP uit op de poort richting `SW2` (bijvoorbeeld `Gi0/1`):

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# no cdp enable
SW1(config-if)# end
```

2. Voer nu direct `show cdp neighbors` uit op `SW1` (en kijk ook even op `SW2`).
   - Op `SW1` zie je `SW2` niet meer via die poort.
   - Op `SW2` zie je de **Holdtme** langzaam aftellen naar 0. Zodra hij op 0 staat, verdwijnt `SW1` uit de lijst van `SW2` omdat er geen nieuwe voorstelberichtjes meer binnenkomen.
   - Trek je de kabel los? Dan gaat de poort direct `down` en verdwijnt de buur meteen.
3. Zet CDP op de poort tussen `SW1` en `SW2` weer netjes aan zodat je lab weer compleet is:

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# cdp enable
SW1(config-if)# end
```

4. **Wanneer zet je CDP en LLDP juist UIT?** Op poorten waar een gebruikers-PC, een onbekend apparaat of een verbinding naar internet aan hangt. Via CDP en LLDP lekt een switch namelijk gevoelige informatie, zoals zijn naam, beheer-IP en IOS-versie. Op een gebruikerspoort (zoals `Fa0/10`) zet je beide protocollen apart uit:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/10
SW1(config-if)# no cdp enable
SW1(config-if)# no lldp transmit
SW1(config-if)# no lldp receive
SW1(config-if)# end
```

> [!LET OP] CDP en LLDP zijn twee losse protocollen. Als je alleen `no cdp enable` typt, blijft LLDP gewoon doorpraten (als `lldp run` aan staat). Zet ze dus allebei uit op gebruikerspoorten.

## Kleine testvragen (check of je het snapt)

Probeer eerst zelf het antwoord te bedenken voordat je in de tabel kijkt.

1. Je hebt een Cisco-switch verbonden met een switch van een ander merk (bijvoorbeeld HP). Welk protocol gebruik je: CDP of LLDP?
2. In `show cdp neighbors` staat bij `Local Intrfce` de waarde `Gig 0/1` en bij `Port ID` de waarde `Gig 0/2`. Welke poort zit er op jouw eigen switch?
3. Je typt `lldp transmit` op een poort, maar je ziet geen enkele LLDP-buur. Welk belangrijk globaal commando ben je waarschijnlijk vergeten?
4. Waarom is het slim om CDP en LLDP uit te zetten op poorten waar gewone PC's op aangesloten zijn?

| Vraag | Antwoord |
|---|---|
| 1 | **LLDP**, want CDP werkt alleen tussen Cisco-apparaten en LLDP werkt tussen alle merken. |
| 2 | **`Gig 0/1`**. `Local Intrfce` is altijd jouw eigen poort; `Port ID` is de poort van de buur. |
| 3 | **`lldp run`** in global configuration mode. Zonder dat commando blijft LLDP op de hele switch uit staan. |
| 4 | Omdat CDP en LLDP informatie lekken (zoals apparaatnaam, IOS-versie en beheer-IP) die een aanvaller kan misbruiken. |

## Wat doe je als het niet werkt?

Zie je geen buur in je lijst staan? Loop rustig deze top 3 fouten na:

1. **Vergeten om `lldp run` aan te zetten (op beide switches).** CDP staat standaard aan, maar LLDP staat standaard uit. Controleer met `show lldp` op **beide** switches of LLDP echt draait.
2. **De poort is `down`.** Als de kabel los zit of de poort uit staat (`shutdown`), kunnen switches elkaar niet horen. Controleer altijd eerst met `show interfaces status` of de poort `connected` (`up/up`) is.
3. **Verwachten dat een gewone PC zichtbaar is in `show cdp neighbors`.** Een normale Windows- of Linux-PC spreekt geen CDP. Je ziet in de buurtabel dus alleen netwerkapparaten zoals Cisco-switches, routers en IP-telefoons — geen gewone gebruikers-PC's.

## Aftekenlijst (klaar voor Stap 5?)

- [ ] Ik kan in eigen woorden uitleggen wat het verschil is tussen CDP (alleen Cisco, standaard aan) en LLDP (alle merken, standaard uit).
- [ ] Ik kan met `show cdp neighbors` en `show cdp neighbors detail` de buurtabel lezen en weet het verschil tussen `Local Intrfce` en `Port ID`.
- [ ] Ik weet hoe ik LLDP aanzet met `lldp run` en controleer met `show lldp neighbors`.
- [ ] Ik begrijp wat de Holdtime / TTL doet als een buur stopt met zenden.
- [ ] Ik weet waarom en hoe ik CDP en LLDP uitzet op poorten richting gebruikers-PC's.

Wil je de theorie nog even rustig nalezen of door naar de volgende stap?

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer verdieping over buurontdekking: [Neighbour discovery](studievertraging-neighbour-discovery)
- Meer verdieping over LLDP: [LLDP](studievertraging-lldp)
- Klaar met Stap 4? Ga door naar [Stap 5 oefenen: Beveiliging](studievertraging-oefenen-beveiliging)
