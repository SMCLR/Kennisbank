---
id: studievertraging-oefenen-arp-mac-tabel
title: "Onderwerp 20 oefenen (ARP & MAC-tabel): Hoe een switch leert in Jip-en-Janneke taal"
category: studievertraging-uur
subcategory: Switching
description: Leer in simpele taal hoe een switch MAC-adressen leert, wat ARP doet en hoe flooding verandert in gericht unicast-verkeer.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS (Catalyst 2960 in Packet Tracer)
difficulty: beginner
tech: [Switching, MAC-adrestabel, ARP, Ethernet, Cisco IOS, Packet Tracer]
tags: [mac-adres, mac-adrestabel, arp, flooding, unicast, switching, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-mac-adrestabel, cisco-arp-tabel-show-ip-arp, studievertraging-oefenen-switching]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een nieuwe postbode voor in een flatgebouw met 24 deuren. Op dag één staat er geen naam op de deuren en is zijn notitieboekje leeg. Zodra meneer De Vries deur 1 opendoet om een brief te versturen, schrijft de postbode snel op: *Meneer De Vries woont achter deur 1*.

De brief is voor mevrouw Jansen, maar de postbode kent haar deur nog niet. Daarom klopt hij op **alle andere deuren** en roept waar ze woont. Bij een switch heet dat **flooding**. Zodra mevrouw Jansen deur 2 opendoet om te antwoorden, noteert de postbode: *Mevrouw Jansen woont achter deur 2*. Vanaf nu brengt hij elke brief voor haar rechtstreeks naar deur 2. Dat heet **unicast**, en het notitieboekje van de switch is de **MAC-adrestabel**.

Waar past **ARP** in dit verhaal? Pc's kennen elkaar vaak aan een IP-adres (zoals `192.168.1.12`), maar een switch kijkt alleen naar het **MAC-adres** (de naam op de netwerkkaart). Met **ARP** roept een pc één keer door de gang: *"Wie heeft `192.168.1.12`? Geef je MAC-adres!"* Het antwoord slaat de pc op in zijn **ARP-tabel**.

> [!INFO] Een switch leert altijd van het **afzender-MAC-adres** dat op een poort binnenkomt. Daarna kijkt hij naar het **bestemmings-MAC-adres** om te kiezen tussen flooding of unicast.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **MAC-adres** | Het vaste serienummer van een netwerkkaart (bijv. `0001.42AA.1111`), de "naam" van het apparaat. |
| **MAC-adrestabel** | Het notitieboekje van de switch: welk MAC-adres hoort achter welke switchpoort? |
| **ARP** | De vraag die een pc stelt om bij een IP-adres het bijbehorende MAC-adres te vinden. |
| **ARP-tabel** | Het adresboekje van een pc, router of switch-beheerinterface (IP-adres gekoppeld aan MAC-adres). |
| **Flooding** | Een frame uit alle poorten sturen behalve de inkomende poort, omdat het doel-MAC nog onbekend is. |
| **Unicast** | Een frame gericht naar één specifieke poort sturen, omdat het doel-MAC al in de tabel staat. |
| **Aging time** | De vergeettijd van een switch (standaard 300 seconden / 5 minuten zonder verkeer). |

> [!TIP] Wil je eerst nog even de basis van een switch opfrissen? Kijk dan bij [Switching oefenen](studievertraging-oefenen-switching).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer**, plaats één Catalyst **2960**-switch (**SW1**) en drie pc's (**PC1**, **PC2**, **PC3**). Verbind ze met rechte koperkabels volgens dit IP-plan:

| Apparaat | Poort op SW1 | IP-adres | Subnetmasker |
|---|---|---|---|
| **PC1** | `FastEthernet0/1` | `192.168.1.11` | `255.255.255.0` |
| **PC2** | `FastEthernet0/2` | `192.168.1.12` | `255.255.255.0` |
| **PC3** | `FastEthernet0/3` | `192.168.1.13` | `255.255.255.0` |
| **SW1 (VLAN 1)** | SVI `Vlan1` (beheer) | `192.168.1.254` | `255.255.255.0` |

Stel de IP-adressen van de pc's in via **Desktop > IP Configuration** (een gateway is niet nodig) en klik op **Fast Forward Time** tot alle lampjes groen zijn.

### Oefening 1: Kijken hoe SW1 leert (flooding naar unicast)

**Stap 1: Bekijk de lege MAC-tabel op SW1**

```cisco safe
Switch> enable
Switch# show mac address-table
```

De tabel bevat nog geen `DYNAMIC`-regels voor `Fa0/1`, `Fa0/2` of `Fa0/3`.

**Stap 2: Ping vanaf PC1 naar PC2**

Open op **PC1** via **Desktop > Command Prompt** en typ:

```cmd safe
ping 192.168.1.12
```

> [!TIP] Zet Packet Tracer rechtsonder eens op **Simulation** voordat je pingt. Je ziet het eerste ARP-pakket vanaf SW1 naar zowel PC2 **als** PC3 gaan (flooding). Het antwoord en de ping-pakketten lopen daarna alleen tussen PC1 en PC2 (unicast).

**Stap 3: Controleer de MAC-tabel opnieuw**

```cisco safe
Switch# show mac address-table
```

```text output
          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       ----        -----
   1    0001.42aa.1111    DYNAMIC     Fa0/1
   1    0002.16bb.2222    DYNAMIC     Fa0/2
```

**PC3 (`Fa0/3`) mist nog!** PC3 kreeg de ARP-broadcast wel binnen, maar antwoordde niet. SW1 kent PC3 pas zodra PC3 zelf een frame verstuurt.

***

### Oefening 2: De ARP-tabel bekijken op pc (`arp -a`) en switch (`show ip arp`)

**Stap 1: Bekijk de ARP-tabel op PC1**

```cmd safe
arp -a
```

```text output
  Internet Address      Physical Address      Type
  192.168.1.12          0002.16bb.2222        dynamic
```

PC1 weet nu welk MAC-adres bij `192.168.1.12` hoort en hoeft bij de volgende ping geen ARP-vraag meer te sturen.

**Stap 2: Geef SW1 een beheer-IP en ping ernaar vanaf PC1**

```cisco change
Switch# configure terminal
Switch(config)# hostname SW1
SW1(config)# interface vlan 1
SW1(config-if)# ip address 192.168.1.254 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# end
```

Ping vanaf **PC1** naar `192.168.1.254` en bekijk daarna de ARP-tabel op **SW1**:

```cisco safe
SW1# show ip arp
```

```text output
Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  192.168.1.11             0  0001.42aa.1111  ARPA   Vlan1
Internet  192.168.1.254            -  000a.f3cc.9999  ARPA   Vlan1
```

> [!LET OP] In Packet Tracer op een 2960-switch toont `show ip arp` alleen adressen waar de switch zelf IP-verkeer mee heeft gehad. Voor verkeer tussen PC1 en PC2 gebruikt de switch alleen zijn MAC-adrestabel.

***

### Oefening 3: Kabel verplaatsen en de tabel leegmaken

**Stap 1:** Verplaats de kabel van **PC2** van `Fa0/2` naar `Fa0/4` en klik op **Fast Forward Time**.

**Stap 2:** Ping vanaf **PC2** naar `192.168.1.11` en kijk op **SW1**:

```cisco safe
SW1# show mac address-table dynamic
```

Het MAC-adres van PC2 staat nu netjes op `Fa0/4`; de oude regel op `Fa0/2` is direct weg.

**Stap 3: Wis alle dynamische MAC-regels handmatig**

```cisco change
SW1# clear mac address-table dynamic
```

Controleer met `show mac address-table`: het notitieboekje is weer leeg en vult zich bij de volgende ping vanzelf opnieuw.

## Mini-fout-experiment: verkeerd subnet op PC3

Test bewust wat er gebeurt als een IP-adres niet klopt:

1. Zet het IP-adres van **PC3** tijdelijk op `192.168.2.13` (`255.255.255.0`).
2. Ping vanaf **PC1** naar `192.168.2.13`. De ping faalt (`Request timed out`).
3. Controleer `arp -a` op **PC1** en `show mac address-table` op **SW1**.

Je ziet `192.168.2.13` **niet** in de ARP-tabel en PC3 **niet** in de MAC-tabel. PC1 ziet dat `192.168.2.13` in een ander subnet valt en stuurt er geen directe ARP-vraag voor uit. Zet PC3 weer terug op `192.168.1.13` en ping opnieuw: nu vullen beide tabellen zich meteen.

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd:

1. Gebruikt een switch het **afzender-MAC** of het **bestemmings-MAC** om te leren achter welke poort een pc zit?
2. Wat doet een switch als het bestemmings-MAC nog niet in zijn tabel staat?
3. Wat is het verschil tussen `arp -a` en `show mac address-table`?
4. Blijft een geleerd MAC-adres voor altijd in de tabel staan als een pc uitstaat?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Het **afzender-MAC-adres** (source MAC) van elk binnenkomend frame. |
| **Vraag 2** | **Flooding**: hij stuurt het frame uit alle andere poorten in hetzelfde VLAN. |
| **Vraag 3** | `arp -a` koppelt **IP aan MAC**; `show mac address-table` koppelt **MAC aan switchpoort**. |
| **Vraag 4** | **Nee.** Na de standaard aging time van **300 seconden** (5 minuten) zonder verkeer verdwijnt de regel. |

## Wat doe je als het niet werkt?

Zie je niets verschijnen in `show mac address-table` of `arp -a`? Check deze top 3 fouten:

1. **Er is nog geen verkeer verstuurd (of 5 minuten voorbij).** Een switch leert pas als een pc echt iets verstuurt. Stuur eerst een `ping`.
2. **De poort is nog oranje of staat uit.** Klik in Packet Tracer op **Fast Forward Time** en check met `show interfaces status` of de poort `connected` is.
3. **Typefout in IP-adres of subnetmasker.** Controleer op elke pc met `ipconfig` of alles echt in `192.168.1.0/24` zit.

> [!TIP] Wil je op een pc de ARP-tabel leegmaken om ARP opnieuw te testen? Gebruik in de Command Prompt `arp -d` en ping daarna opnieuw.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan met de postbode-vergelijking uitleggen hoe een switch MAC-adressen leert.
- [ ] Ik ken het verschil tussen **flooding** en **unicast**.
- [ ] Ik kan de MAC-tabel bekijken (`show mac address-table`) en legen (`clear mac address-table dynamic`).
- [ ] Ik ken het verschil tussen de ARP-tabel (`arp -a` / `show ip arp`) en de MAC-adrestabel.
- [ ] Ik heb in het mini-fout-experiment gezien waarom een verkeerd subnet geen ARP- of MAC-regel oplevert.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Uitgebreide uitleg over de MAC-tabel: [MAC-adrestabel op Cisco-switches](cisco-mac-adrestabel)
- Uitgebreide uitleg over ARP op Cisco IOS: [ARP-tabel bekijken met show ip arp](cisco-arp-tabel-show-ip-arp)
- Terug naar de basis: [Switching oefenen](studievertraging-oefenen-switching)
