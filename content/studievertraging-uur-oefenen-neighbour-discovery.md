---
id: studievertraging-oefenen-neighbour-discovery
title: Onderwerp 7 oefenen (Neighbour discovery): CDP en LLDP samen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Ontdekking
description: Leer in simpele taal hoe je met CDP en LLDP een heel netwerk in kaart brengt en stap voor stap oplost waarom een buur ontbreekt.
kind: procedure
platform: Cisco IOS op Catalyst-switches en routers (en Packet Tracer)
version: Cisco CDP en IEEE 802.1AB (LLDP)
difficulty: gemiddeld
tech: [CDP, LLDP, Cisco IOS, Layer 2, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, neighbour discovery, cdp, lldp, show cdp neighbors, troubleshooting, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-neighbour-discovery, studievertraging-oefenen-lldp, studievertraging-oefenen-beveiliging]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco CDP en IEEE 802.1AB | https://www.cisco.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor: je stapt een onbekende serverkast binnen vol kabels, zonder netwerktekening. Hoe kom je erachter welke switch aan welke router hangt, zonder aan elke kabel te trekken?

Met **neighbour discovery** loop je met een kladblokje het netwerk langs. Je stapt op de eerste switch af en vraagt: "Hé, wie zit er direct aan jouw poorten vast?" De switch pakt zijn eigen lijstje erbij en vertelt precies wie zijn directe buren zijn en in welke poort de kabel zit. Daarna log je in op die buur, stel je dezelfde vraag, en voor je het weet heb je een complete plattegrond op je kladblok getekend.

Switches en routers doen dit automatisch met kleine kennismakingsberichtjes over de kabel (op Layer 2). Die berichtjes gaan maar **één kabel ver**: je ziet dus altijd alleen je directe buren, nooit het apparaat daarachter.

> [!INFO] Cisco heeft hiervoor een eigen taal (**CDP**) en er is een internationale taal voor alle merken (**LLDP**). In dit oefenartikel leer je ze samen gebruiken en los je op waarom een buur soms spoorloos is.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat het betekent in gewone taal |
|---|---|
| **CDP vs LLDP** | **CDP** is van Cisco en staat op Cisco-apparaten standaard **aan** (werkt alleen tussen Cisco). **LLDP** is de open standaard voor alle merken, maar staat op Cisco standaard **uit**. |
| **Device ID** | De naam (hostname) van je buur, bijvoorbeeld `SW2` of `R1`. |
| **Local Intrfce** | De poort aan **jouw eigen kant** waar de kabel in zit (bijvoorbeeld `Gig 0/1`). |
| **Port ID** | De poort aan **de kant van de buur** waar de andere kant van diezelfde kabel in zit (bijvoorbeeld `Gig 0/2`). |
| **Capability (`S` / `R`)** | Wat voor soort apparaat de buur is: `S` = Switch, `R` = Router (je ziet soms ook `H` voor Host of `P` voor Phone). |
| **Holdtime** | De aftelklok in seconden. Bij CDP telt hij terug vanaf 180. Komt er geen nieuw berichtje binnen en raakt de klok op 0? Dan gooit de switch die buur uit de tabel. |

> [!TIP] Wil je eerst nog rustig oefenen met alleen LLDP? Kijk dan bij [Onderwerp 6: LLDP](studievertraging-oefenen-lldp).

## Stap voor stap oefenen (3 kleine opdrachten)

Open Packet Tracer en bouw een klein oefennetwerkje:

- Zet twee switches neer: **SW1** en **SW2**.
- Zet één router neer: **R1** (zet de routerpoort wel even `no shutdown` zodat het lampje groen wordt).
- Sluit **SW1 (Gig 0/1)** aan op **SW2 (Gig 0/2)**.
- Sluit **SW1 (Fas 0/24)** aan op **R1 (Gig 0/0/0)**.
- Geef alle drie hun eigen hostname (`SW1`, `SW2`, `R1`) zodat je ze meteen herkent.

### Oefening 1: De buurtabel lezen en op papier tekenen

Pak pen en papier (echt doen, dan blijft het het beste hangen!). Vraag nu op **SW1** de buren op:

```cisco safe
SW1# show cdp neighbors
SW1# show cdp neighbors detail
```

Je krijgt bij `show cdp neighbors` ongeveer deze uitvoer te zien:

```text output
Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone,
                  D - Remote, C - CVTA, M - Two-port Mac Relay

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SW2              Gig 0/1           156        S I         WS-C2960  Gig 0/2
R1               Fas 0/24          137        R S I       ISR4331   Gig 0/0/0
```

Teken nu op je blaadje drie blokjes (`SW1`, `SW2`, `R1`) en trek de lijnen precies zoals de tabel zegt:

1. Kijk op regel 1: `SW1` ziet `SW2` via zijn eigen poort `Gig 0/1` (**Local Intrfce**), en bij `SW2` zit de kabel in `Gig 0/2` (**Port ID**). Teken die lijn met beide poortnamen erbij!
2. Kijk op regel 2: `SW1` ziet `R1` via zijn eigen poort `Fas 0/24`, en bij `R1` zit de kabel in `Gig 0/0/0`. Teken ook die lijn.
3. Kijk daarna in `show cdp neighbors detail` (of specifiek voor één poort met `show cdp neighbors gigabitethernet0/1 detail`): daar zie je extra geheimen zoals het IP-adres en de IOS-versie van de buur. Schrijf die ook op je tekening als ze er staan.

> [!LET OP] Gebruik je in een echt netwerk ook andere merken dan Cisco? Dan kijk je op precies dezelfde manier met `show lldp neighbors` en `show lldp neighbors detail` (let op: in Packet Tracer werkt CDP altijd goed, LLDP is daar beperkt).

### Oefening 2: Een ontbrekende buur opsporen

Stel dat je op **SW1** kijkt en je mist een buur die er wél had moeten zijn. Ga niet gokken, maar loop deze vaste volgorde af — van fysiek (de kabel) naar logisch (het protocol):

1. **Is de kabel en poort wel `up/up`?** Controleer eerst of de link überhaupt werkt:

```cisco safe
SW1# show interfaces gigabitethernet0/1 status
```

Zie je `notconnect` of `disabled`? Dan is de link `down` en komt er nooit een buur tevoorschijn. Los eerst de kabel of poort op!

2. **Staat CDP of LLDP wel aan op beide apparaten?** Eén kant aan is niet genoeg: beide kanten moeten dezelfde taal spreken. Check dit op **beide** apparaten:

```cisco safe
SW1# show cdp
SW1# show lldp
```

3. **Staat het protocol niet per ongeluk uit op die ene poort?** Kijk naar de configuratie van de poort:

```cisco safe
SW1# show running-config interface gigabitethernet0/1
```

Zie je daar `no cdp enable` staan? Dan heb je de dader gevonden!

4. **Is de buur wel een switch of router?** Een gewone laptop of PC stuurt geen CDP. Verwacht dus nooit een gewone PC in je buurtabel. En hangt er een niet-Cisco switch aan de andere kant? Dan ziet CDP hem niet en heb je LLDP nodig.

### Oefening 3: Het "kabels speuren"-experiment

Nu ga je zelf zien wat er gebeurt als je CDP op één poort uitzet (dat doen beheerders in het echt vaak op gebruikerspoorten voor de veiligheid).

Zet op **SW1** CDP uit op de poort richting **R1** (`Fas 0/24`):

```cisco change
SW1(config)# interface fastethernet0/24
SW1(config-if)# no cdp enable
SW1(config-if)# exit
```

Controleer nu op **SW1** wat er gebeurt met de buurtabel:

```cisco safe
SW1# show cdp neighbors
```

Zie je `R1` verdwijnen (of zie je de `Holdtme` aftellen tot hij verdwijnt)? Mooi! Je hebt nu zelf bewezen dat CDP aan **beide kanten** aan moet staan.

Zet CDP daarna weer netjes aan op die poort en kijk of `R1` weer terugkomt:

```cisco change
SW1(config)# interface fastethernet0/24
SW1(config-if)# cdp enable
SW1(config-if)# exit
```

```cisco safe
SW1# show cdp neighbors
```

> [!TIP] Wil je CDP ooit voor een hele switch in één keer aan- of uitzetten? Dat doe je in global configuration mode met `cdp run` (aan) of `no cdp run` (uit).

## Kleine testvragen (check of je het snapt)

Test jezelf even voordat je de antwoorden bekijkt:

1. Je typt `show cdp neighbors` op **SW1**. Onder `Local Intrfce` staat `Gig 0/1` en onder `Port ID` staat `Gig 0/2`. Welke poort is van **SW1**?
2. Je sluit een switch van een ander merk (geen Cisco) aan op een Cisco-switch. Waarom zie je hem niet in `show cdp neighbors`?
3. Je ziet op **SW1** bij `R1` de `Holdtme` aftellen: 150... 120... 80... Wat betekent dat?
4. Welke stap controleer je altijd **als allereerste** wanneer een verwachte buur ontbreekt?

| Vraag | Antwoord |
|---|---|
| **1** | `Gig 0/1` is van SW1 (`Local Intrfce` = jouw eigen poort; `Port ID` = de poort van de buur). |
| **2** | CDP werkt alleen tussen Cisco-apparaten. Voor andere merken heb je **LLDP** nodig (en dat moet op beide kanten aan staan). |
| **3** | De buur stuurt geen nieuwe CDP-berichtjes meer binnen; als de Holdtime op 0 komt, verdwijnt `R1` uit de tabel. |
| **4** | Eerst de fysieke link: is de poort wel `up/up` (bijvoorbeeld met `show interfaces status`)? |

## Wat doe je als het niet werkt?

Dit zijn de 3 fouten die beginners het vaakst maken:

1. **`Local Intrfce` en `Port ID` door elkaar halen.** Onthoud dit ezelsbruggetje: *Local* = *Lokaal* = de switch waar je nu op ingelogd bent. *Port ID* staat helemaal rechts, ver weg — net als de poort van je buur.
2. **Vergeten dat CDP/LLDP maar 1 hop ver kijkt.** Zit `SW3` achter `SW2`? Dan ziet `SW1` alleen `SW2`, nooit `SW3`. Je moet dus altijd "doorklikken" naar `SW2` om het volgende stuk van je tekening te ontdekken.
3. **Een PC verwachten in de buurtabel.** Een gewone PC of laptop praat geen CDP. Zie je een PC niet in `show cdp neighbors`, dan is er dus niks stuk — dat hoort zo!

> [!LET OP] Vergeet in een echt bedrijfsnetwerk niet om CDP/LLDP uit te zetten op poorten waar normale gebruikers of onbekende apparaten op inprikken. Anders geef je een aanvaller gratis informatie over je IOS-versie en IP-adres!

## Aftekenlijst (klaar voor Onderwerp 8?)

- [ ] Ik kan in eigen woorden uitleggen wat het verschil is tussen CDP en LLDP.
- [ ] Ik kan uit `show cdp neighbors` aflezen welke poort bij mij hoort (`Local Intrfce`) en welke bij de buur (`Port ID`).
- [ ] Ik weet dat ik met `show cdp neighbors detail` extra info zie, zoals het IP-adres en de IOS-versie van de buur.
- [ ] Ik weet welke volgorde ik afloop als een buur ontbreekt (eerst fysieke link `up/up`, dan protocol op beide kanten, dan poortconfiguratie).
- [ ] Ik heb getest dat `no cdp enable` op één poort de buur laat verdwijnen en `cdp enable` hem weer terughaalt.

**Verder lezen of volgende stap:**

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De uitgebreide uitleg: [Neighbour discovery (uitgebreid)](studievertraging-neighbour-discovery)
- Klaar? Op naar het volgende onderwerp: [Onderwerp 8: ACL's](studievertraging-oefenen-beveiliging)
