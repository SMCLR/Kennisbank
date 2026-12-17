---
id: studievertraging-oefenen-vlan
title: Onderwerp 3 oefenen (VLAN): aparte groepen maken in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Switching
description: Leer in simpele taal wat een VLAN is, hoe je VLAN's aanmaakt, poorten indeelt en controleert met show vlan brief.
kind: procedure
platform: Cisco IOS op Catalyst-switches (Layer 2) en Packet Tracer
version: IEEE 802.1Q VLAN-configuratie
difficulty: beginner
tech: [VLAN, Cisco IOS, Catalyst, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, vlan, switchport access vlan, show vlan brief, broadcast domein, studievertraging]
wp: [B1-K2-W1]
related: [studievertraging-studieplan, studievertraging-vlan, studievertraging-oefenen-basis, studievertraging-oefenen-access-trunking]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: IEEE 802.1Q en Cisco IOS VLAN-configuratie | https://www.cisco.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een groot schoolgebouw voor zonder binnenmuren. Alle docenten en studenten zitten in één enorme zaal. Als iemand iets roept, hoort iedereen het meteen. Dat wordt al snel druk, rumoerig en onveilig.

Met **VLAN's** zet je muren in dat gebouw. Je maakt aparte klaslokalen binnen één en dezelfde switch: bijvoorbeeld lokaal 10 voor Docenten en lokaal 20 voor Studenten. Computers in lokaal 10 kunnen makkelijk met elkaar praten, maar ze horen niets van lokaal 20 en kunnen daar niet zomaar naar binnen lopen.

Wil je toch verkeer tussen lokaal 10 en lokaal 20 laten lopen? Dan heb je een "deurwachter" nodig: een router. Zonder router blijven de groepen netjes van elkaar gescheiden.

> [!INFO] Eén fysieke switch kan zich dus gedragen als meerdere kleine, losse switches. Je hoeft geen extra kabels of extra switches te kopen.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Simpele uitleg |
| --- | --- |
| **VLAN** | Een virtuele groep op een switch (een apart "klaslokaal"). Computers in hetzelfde VLAN zien elkaar; andere VLAN's niet. |
| **VLAN-ID** | Het nummer van het klaslokaal, bijvoorbeeld `10` of `20`. Normale nummers lopen van `1` t/m `1005`. |
| **Broadcast-domein** | Het gebied waar een "oproep aan iedereen" aankomt. Elk VLAN is zijn eigen kleine broadcast-domein, zodat het netwerk rustig blijft. |
| **VLAN 1** | Het standaard-klaslokaal waar alle poorten vanaf de fabriek in zitten. Je kunt het niet verwijderen, maar voor echte gebruikers maak je liever eigen VLAN's aan. |
| **SVI (`interface vlan`)** | Een virtuele netwerkkaart in een VLAN waarop je de switch een IP-adres geeft. Zo kun je de switch op afstand beheren. |

## Stap voor stap oefenen (3 kleine opdrachten)

Open Cisco Packet Tracer en bouw eerst deze simpele opstelling:

1. Sleep één **2960-switch** (`SW1`) naar je werkveld.
2. Sleep **vier pc's** naar je werkveld: `PC1`, `PC2`, `PC3` en `PC4`.
3. Sluit ze met rechte netwerkkabels (Copper Straight-Through) aan:
   - `PC1` op `Fa0/1`
   - `PC2` op `Fa0/2`
   - `PC3` op `Fa0/3`
   - `PC4` op `Fa0/4`
4. Geef de pc's alvast een vast IP-adres (via Desktop → IP Configuration):
   - `PC1`: `192.168.10.1` met subnetmasker `255.255.255.0`
   - `PC2`: `192.168.10.2` met subnetmasker `255.255.255.0`
   - `PC3`: `192.168.20.1` met subnetmasker `255.255.255.0`
   - `PC4`: `192.168.20.2` met subnetmasker `255.255.255.0`

### Oefening 1: Twee VLAN's aanmaken en controleren

We gaan nu twee klaslokalen aanmaken op `SW1`: VLAN 10 voor Docenten en VLAN 20 voor Studenten. Klik op de switch, ga naar het tabblad **CLI** en ga naar de configuratiemodus (`enable` en `configure terminal`).

```cisco change
SW1(config)# vlan 10
SW1(config-vlan)# name Docenten
SW1(config-vlan)# exit
SW1(config)# vlan 20
SW1(config-vlan)# name Studenten
SW1(config-vlan)# exit
```

Ga daarna terug naar de privilege-modus met `end` en kijk of je twee nieuwe VLAN's in de lijst staan:

```cisco safe
SW1# show vlan brief
```

Je ziet nu zoiets op je scherm:

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/1, Fa0/2, Fa0/3, Fa0/4, ...
10   Docenten                         active
20   Studenten                        active
1002 fddi-default                     act/unsup
1003 token-ring-default               act/unsup
1004 fddinet-default                  act/unsup
1005 trnet-default                    act/unsup
```

Kijk goed naar de kolom `Ports`: VLAN 10 en VLAN 20 bestaan nu en zijn `active`, maar er hangen nog geen poorten aan. Alle poorten zitten nog in VLAN 1. Dat gaan we in oefening 2 veranderen!

> [!TIP] Geef een VLAN altijd een duidelijke naam met `name`. Over een maand weet niemand meer uit zijn hoofd wat VLAN 20 ook alweer was, maar `Studenten` snapt iedereen meteen.

### Oefening 2: Poorten in een VLAN zetten en pingen

Nu zetten we `Fa0/1` en `Fa0/2` in VLAN 10 (Docenten), en `Fa0/3` en `Fa0/4` in VLAN 20 (Studenten). Met `interface range` kun je lekker snel twee poorten tegelijk instellen.

```cisco change
SW1(config)# interface range fastethernet0/1 - 2
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 10
SW1(config-if-range)# no shutdown
SW1(config-if-range)# exit
SW1(config)# interface range fastethernet0/3 - 4
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 20
SW1(config-if-range)# no shutdown
SW1(config-if-range)# exit
```

Controleer meteen je werk met `show vlan brief`:

```cisco safe
SW1# show vlan brief
```

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/5, Fa0/6, ...
10   Docenten                         active    Fa0/1, Fa0/2
20   Studenten                        active    Fa0/3, Fa0/4
```

Wacht tot de lampjes op de switch groen zijn (in Packet Tracer kun je op de Fast Forward-knop klikken) en doe nu twee ping-tests vanaf `PC1` (Desktop → Command Prompt):

1. Ping van `PC1` naar `PC2` (`ping 192.168.10.2`): dit **werkt**! Ze zitten allebei in VLAN 10 (hetzelfde klaslokaal).
2. Ping van `PC1` naar `PC3` (`ping 192.168.20.1`): dit **werkt niet** (`Request timed out`). Ze zitten in verschillende VLAN's en er is geen router tussen.
3. Ping voor de zekerheid ook van `PC3` naar `PC4` (`ping 192.168.20.2`): dit **werkt**! Zij zitten samen in VLAN 20.

### Oefening 3: Het "verkeerde klaslokaal"-experiment

Wat gebeurt er als twee pc's wél bij elkaar passende IP-adressen hebben, maar één pc per ongeluk in het verkeerde VLAN zit? Laten we dat testen!

We verplaatsen `PC2` (op poort `Fa0/2`) stiekem naar VLAN 20:

```cisco change
SW1(config)# interface fastethernet0/2
SW1(config-if)# switchport access vlan 20
SW1(config-if)# exit
```

Doe nu vanaf `PC1` opnieuw een ping naar `PC2` (`ping 192.168.10.2`).

Wat zie je? De ping **stopt meteen** en geeft een time-out! Ook al hebben `PC1` en `PC2` nog steeds keurig `192.168.10.1` en `192.168.10.2`, de switch laat geen verkeer door tussen VLAN 10 en VLAN 20. Ze zitten nu in verschillende klaslokalen.

Zet `Fa0/2` daarna weer netjes terug in VLAN 10 en check of de ping weer werkt:

```cisco change
SW1(config)# interface fastethernet0/2
SW1(config-if)# switchport access vlan 10
SW1(config-if)# exit
```

Controleer als laatste nog een keer met `show vlan id 10` of zowel `Fa0/1` als `Fa0/2` weer in VLAN 10 staan:

```cisco safe
SW1# show vlan id 10
```

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst zelf te beantwoorden voordat je naar de tabel kijkt.

1. In welk VLAN zitten alle poorten van een nieuwe switch standaard?
2. Waarom kan een pc in VLAN 10 niet zomaar pingen naar een pc in VLAN 20 op dezelfde switch?
3. Met welk commando bekijk je snel welke poorten in welk VLAN zitten?
4. Wat gebeurt er met de poorten in VLAN 20 als je `no vlan 20` uitvoert?

| Vraag | Antwoord |
| --- | --- |
| 1 | Standaard zitten alle poorten in **VLAN 1** (`default`). |
| 2 | Omdat elk VLAN een gescheiden netwerk (apart klaslokaal) is. Voor verkeer tussen twee VLAN's heb je een router nodig. |
| 3 | Met `show vlan brief`. |
| 4 | Alle poorten die in VLAN 20 zaten worden **inactive** en verliezen direct hun netwerkverbinding. |

## Wat doe je als het niet werkt?

1. **Poort zit nog in VLAN 1 (verkeerd klaslokaal).** Je dacht dat de pc in VLAN 10 zat, maar je hebt de poort nog niet verplaatst of het verkeerde poortnummer gekozen. Typ `show vlan brief` en controleer of het juiste poortnummer achter het juiste VLAN staat.
2. **Vergeten om `switchport mode access` in te typen.** Zonder dit commando kan een poort zelf gaan proberen om een trunk te worden. Zet bij pc's en printers altijd eerst `switchport mode access` en daarna `switchport access vlan <nummer>`.
3. **Een VLAN verwijderd terwijl er nog poorten in zaten.** Als je `no vlan 20` typt, verhuizen de poorten niet automatisch terug naar VLAN 1. Ze worden `inactive` en doen niets meer. Controleer altijd eerst met `show vlan id 20` of een VLAN leeg is voordat je het weggooit.

> [!LET OP] Vergeet aan het einde van je lab niet om op te slaan met `copy running-config startup-config` als je je werk later opnieuw wilt openen.

## Aftekenlijst (klaar voor Onderwerp 4?)

- [ ] Ik kan in mijn eigen woorden uitleggen wat een VLAN en een broadcast-domein zijn.
- [ ] Ik kan twee VLAN's aanmaken en een duidelijke naam geven (`vlan` + `name`).
- [ ] Ik kan meerdere poorten tegelijk aan een VLAN koppelen met `interface range`, `switchport mode access` en `switchport access vlan`.
- [ ] Ik kan met `show vlan brief` controleren welke poorten in welk VLAN zitten.
- [ ] Ik heb zelf gezien dat pingen binnen één VLAN werkt, en tussen twee verschillende VLAN's niet.

Goed bezig! Hier kun je verder klikken:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang en extra commando's: [VLAN's (uitgebreid)](studievertraging-vlan)
- Door naar het volgende onderwerp: [Onderwerp 4: Access & Trunk](studievertraging-oefenen-access-trunking)
