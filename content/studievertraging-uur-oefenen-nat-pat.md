---
id: studievertraging-oefenen-nat-pat
title: Onderwerp 32 oefenen (NAT & PAT): privé-adressen vertalen naar internet in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Diensten
description: Leer in simpele taal hoe NAT en PAT werken, wat statische NAT, dynamische NAT en PAT/overload doen, en hoe je dit instelt op een Cisco-router.
kind: procedure
platform: Cisco IOS op routers (2911/4321) en Packet Tracer
version: Cisco IOS 15 / IOS XE
difficulty: gemiddeld
tech: [NAT, PAT, IPv4, ACL, Cisco IOS, Packet Tracer]
tags: [nat, pat, overload, statische nat, dynamische nat, ip nat inside, ip nat outside, show ip nat translations, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-nat-ipv4-static-dynamic-pat, cisco-nat-pat-overload, cisco-nat-troubleshooting]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een groot kantoor voor met vijftig medewerkers. Iedereen heeft een intern toestelnummer: 101, 102, 103 enzovoort. Buiten het gebouw kent niemand die interne nummers. Het hele bedrijf heeft maar **één openbaar telefoonnummer**.

Bij de voordeur zit een **receptioniste**. Belt toestel 101 naar een klant? Dan belt zij uit via het openbare nummer en schrijft op haar kladblokje: *dit gesprek hoort bij 101*. Komt er antwoord terug? Dan kijkt ze op haar kladblokje en verbindt ze het gesprek door naar toestel 101.

**NAT (Network Address Translation)** werkt precies zo. Pc's binnen jouw netwerk hebben een **privé-IP-adres** (zoals `192.168.10.10`), maar dat werkt niet op internet. De router bij de voordeur is de receptioniste: hij vertaalt jouw privé-adres naar een **publiek IP-adres**.

Er zijn drie vormen:

- **Statische NAT:** één vaste 1-op-1 koppeling (bijvoorbeeld voor een eigen webserver).
- **Dynamische NAT:** een klein stapeltje (pool) publieke adressen waaruit pc's om de beurt een vrij adres lenen.
- **PAT (Port Address Translation / overload):** iedereen deelt **één** publiek IP-adres. De router houdt elk gesprek uit elkaar met een uniek **poortnummer**.

> [!INFO] De router moet altijd weten welke poort naar binnen gaat (**inside**, jouw LAN) en welke naar buiten gaat (**outside**, internet/ISP). Zonder die labels doet NAT niets.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **NAT** | Privé-IP-adressen vertalen naar publieke IP-adressen (en terug). |
| **Statische NAT** | Vaste 1-op-1 koppeling tussen één privé-IP en één publiek IP. |
| **Dynamische NAT** | Een pool publieke adressen waaruit pc's tijdelijk een vrij adres lenen. |
| **PAT (Overload)** | Alle pc's delen één publiek IP-adres; poortnummers houden de sessies uit elkaar. |
| **Inside Local** | Het echte privé-IP van jouw pc binnen je netwerk (bijv. `192.168.10.10`). |
| **Inside Global** | Het publieke IP waarmee jouw pc op internet verschijnt (bijv. `203.0.113.2`). |
| **Outside Global** | Het publieke IP van de server op internet die je bezoekt (bijv. `198.51.100.10`). |
| **`ip nat inside` / `outside`** | Stickers op de routerpoorten: binnenkant (LAN) en buitenkant (WAN). |
| **NAT-tabel** | Het kladblokje van de router, te zien met `show ip nat translations`. |

> [!TIP] Ezelsbruggetje: **Inside** = jouw eigen apparaat. **Local** = adres binnen jouw netwerk, **Global** = adres op internet.

## Stap voor stap oefenen (3 kleine opdrachten)

Bouw in **Packet Tracer** dit kleine lab:

- **PC1**, **PC2** en **WebServer** op switch **SW1** (2960), verbonden met **R1** (2911) op `GigabitEthernet0/0`.
- **R1** (`GigabitEthernet0/1`) verbonden met router **ISP** (`GigabitEthernet0/0`).
- **Internet-Server** (met HTTP aan) op **ISP** (`GigabitEthernet0/1`).

Gebruik dit **IP-plan**:

| Apparaat | Interface | IP-adres / masker | Default gateway |
|---|---|---|---|
| **PC1** | FastEthernet0 | `192.168.10.10 /24` | `192.168.10.1` |
| **PC2** | FastEthernet0 | `192.168.10.11 /24` | `192.168.10.1` |
| **WebServer** | FastEthernet0 | `192.168.10.20 /24` | `192.168.10.1` |
| **R1** | Gi0/0 (LAN) / Gi0/1 (WAN) | `192.168.10.1 /24` en `203.0.113.2 /30` | — |
| **ISP** | Gi0/0 / Gi0/1 | `203.0.113.1 /30` en `198.51.100.1 /24` | — |
| **Internet-Server** | FastEthernet0 | `198.51.100.10 /24` | `198.51.100.1` |

Zet op **R1** een default route (`ip route 0.0.0.0 0.0.0.0 203.0.113.1`) en op **ISP** een terugroute voor de extra publieke NAT-adressen (`ip route 209.165.200.224 255.255.255.224 203.0.113.2`). De ISP heeft geen route naar `192.168.10.0/24`.

### Oefening 1: Inside/Outside en Statische NAT voor WebServer

We koppelen **WebServer** (`192.168.10.20`) vast aan publiek adres `209.165.200.225`.

**Stap 1: Stel inside/outside en statische NAT in op R1**

```cisco change
R1> enable
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip nat inside
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip nat outside
R1(config-if)# exit
R1(config)# ip nat inside source static 192.168.10.20 209.165.200.225
R1(config)# end
```

**Stap 2: Test en controleer**

Voer op de **Internet-Server** `ping 209.165.200.225` uit en kijk op R1:

```cisco safe
R1# show ip nat translations
```

```text output
Pro  Inside global      Inside local       Outside local      Outside global
icmp 209.165.200.225:1  192.168.10.20:1    198.51.100.10:1    198.51.100.10:1
---  209.165.200.225    192.168.10.20      ---                ---
```

De regel met `---` blijft altijd staan, want statische NAT is een vaste koppeling.

***

### Oefening 2: Dynamische NAT met een pool

Nu lenen **PC1** en **PC2** tijdelijk een adres uit een pool van 3 publieke adressen (`209.165.200.226` t/m `209.165.200.228`).

**Stap 1: Maak ACL, pool en NAT-regel op R1**

```cisco change
R1# configure terminal
R1(config)# access-list 1 permit 192.168.10.0 0.0.0.255
R1(config)# ip nat pool PUB-POOL 209.165.200.226 209.165.200.228 netmask 255.255.255.224
R1(config)# ip nat inside source list 1 pool PUB-POOL
R1(config)# end
```

**Stap 2: Test vanaf PC1 en PC2 en bekijk de vertalingen**

Ping vanaf **PC1** en **PC2** naar `198.51.100.10` en controleer op R1:

```cisco safe
R1# show ip nat translations
R1# show ip nat statistics
```

PC1 en PC2 krijgen elk een eigen publiek adres (`.226` en `.227`). Zijn alle 3 adressen bezet? Dan moet een vierde apparaat wachten.

***

### Oefening 3: PAT (NAT Overload) via één publiek IP-adres

Met **PAT** delen alle pc's het publieke IP van poort `GigabitEthernet0/1` (`203.0.113.2`). Het toverwoord is `overload`.

**Stap 1: Vervang dynamische NAT door PAT op R1**

```cisco change
R1# clear ip nat translation *
R1# configure terminal
R1(config)# no ip nat inside source list 1 pool PUB-POOL
R1(config)# ip nat inside source list 1 interface gigabitethernet0/1 overload
R1(config)# end
```

**Stap 2: Test vanaf PC1 en PC2 en bekijk de poortnummers**

Open op **PC1** en **PC2** de webbrowser naar `http://198.51.100.10` en kijk op R1:

```cisco safe
R1# show ip nat translations
```

```text output
Pro  Inside global      Inside local       Outside local      Outside global
tcp  203.0.113.2:1025   192.168.10.10:1025 198.51.100.10:80   198.51.100.10:80
tcp  203.0.113.2:1026   192.168.10.11:1025 198.51.100.10:80   198.51.100.10:80
---  209.165.200.225    192.168.10.20      ---                ---
```

Beide pc's gebruiken `203.0.113.2`, maar met een ander poortnummer (`:1025` en `:1026`). Zo stuurt de receptioniste elk antwoord naar de juiste pc terug.

> [!LET OP] Test NAT in Packet Tracer altijd vanaf een pc achter de router, niet met `ping` vanaf R1 zelf. Verkeer vanaf R1 zelf gaat niet door `ip nat inside` en wordt niet vertaald.

## Kleine testvragen (check of je het snapt)

1. Welk woordje aan het einde van het Cisco-commando maakt van NAT een **PAT**-configuratie?
2. PC1 heeft `192.168.10.10` en gaat naar buiten als `203.0.113.2`. Welk adres is **Inside Local** en welk is **Inside Global**?
3. Een interne webserver moet altijd van buitenaf bereikbaar zijn op één vast publiek IP. Welke NAT-vorm kies je?
4. Je NAT-regel en ACL kloppen, maar `show ip nat translations` blijft leeg. Wat ben je waarschijnlijk vergeten?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **`overload`** (bijv. `ip nat inside source list 1 interface gigabitethernet0/1 overload`). |
| **Vraag 2** | `192.168.10.10` is **Inside Local**; `203.0.113.2` is **Inside Global**. |
| **Vraag 3** | **Statische NAT** (vaste 1-op-1 vertaling). |
| **Vraag 4** | **`ip nat inside`** en **`ip nat outside`** instellen op de juiste routerpoorten. |

## Wat doe je als het niet werkt?

Loop deze top 3 beginnersfouten langs als internet niet werkt of de NAT-tabel leeg blijft:

1. **`ip nat inside` / `outside` vergeten of omgedraaid.** Check met `show ip nat statistics` welke poorten als inside en outside staan ingesteld.
2. **Verkeerd wildcard-masker in de ACL.** Voor `/24` gebruik je `0.0.0.255`, niet `255.255.255.0`. Check met `show access-lists` of de teller oploopt.
3. **Geen routing heen of terug.** NAT vervangt geen routing: R1 heeft een default route nodig (`show ip route`) en de ISP moet het publieke IP terug kunnen sturen.

### Mini-fout-experiment: wat gebeurt er zonder `ip nat outside`?

**Stap 1: Haal `ip nat outside` weg en wis de tabel**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/1
R1(config-if)# no ip nat outside
R1(config-if)# end
R1# clear ip nat translation *
```

**Stap 2: Ping vanaf PC1 naar `198.51.100.10` en kijk op R1**

```cisco safe
R1# show ip nat translations
```

De ping mislukt (`Request timed out`) en er komt geen PAT-regel bij. De pakketjes vertrekken met privé-adres `192.168.10.10`, maar de ISP weet niet waar dat adres woont.

**Stap 3: Zet `ip nat outside` weer terug**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip nat outside
R1(config-if)# end
```

Ping opnieuw vanaf PC1: meteen weer antwoord!

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan met de receptioniste-vergelijking uitleggen hoe NAT en PAT werken.
- [ ] Ik ken het verschil tussen **statische NAT**, **dynamische NAT** en **PAT (overload)**.
- [ ] Ik weet waar `ip nat inside` en `ip nat outside` horen.
- [ ] Ik heb alle 3 de NAT-oefeningen in Packet Tracer werkend gekregen.
- [ ] Ik kan `show ip nat translations` lezen (Inside Local, Inside Global en poorten).
- [ ] Ik heb het mini-fout-experiment gedaan en ken de top 3 NAT-fouten.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang en commando's: [NAT voor IPv4: statisch, dynamisch en PAT](cisco-nat-ipv4-static-dynamic-pat)
- Storingen oplossen: [NAT troubleshooting](cisco-nat-troubleshooting)
