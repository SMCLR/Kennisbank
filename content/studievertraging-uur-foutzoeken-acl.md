---
id: studievertraging-foutzoeken-acl
title: "Fout zoeken bij Onderwerp 8: ACL: 5 kapotte netwerken repareren in Jip-en-Janneke taal"
category: studievertraging-uur
subcategory: Fout zoeken
description: Repareer 5 kapotte Cisco ACL-netwerken met een vaste 4-stappen-aanpak. Leer in Jip-en-Janneke taal waarom verkeer blokkeert of juist doorlekt.
kind: procedure
platform: Cisco IOS op routers en L3-switches (Packet Tracer)
version: IPv4 ACL's, Cisco IOS 15.x
difficulty: gemiddeld
tech: [ACL, Cisco IOS, Troubleshooting, Wildcard mask, Packet Tracer]
tags: [acl, fout zoeken, troubleshooting, implicit deny, wildcard mask, access-group, volgorde, in, out, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-beveiliging, cisco-acl-troubleshooting, cisco-acl-extended-regels-en-volgorde]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Van een **kapotte** ACL leer je twee keer zo veel als van een ACL die meteen werkt. Net als bij een fiets: zolang hij rijdt, kijk je nooit naar de ketting. Pas als hij stilstaat, snap je echt hoe alles samenwerkt.

Een ACL is een **uitsmijter bij de deur met een gastenlijst**. Eén klein foutje op die lijst — of de uitsmijter bij de verkeerde deur — en een heel netwerk ligt plat of vreemden lopen zomaar naar binnen. Door 5 kapotte situaties zelf op te lossen, herken je die fouten op je toets binnen tien seconden.

Alle 5 situaties spelen op router **R1** (router-on-a-stick):
- **VLAN 10** (`192.168.10.0/24`) op `GigabitEthernet0/0.10`: PC1 (`192.168.10.10`) en PC3 (`192.168.10.11`).
- **VLAN 20** (`192.168.20.0/24`) op `GigabitEthernet0/0.20`: PC2 (`192.168.20.10`) en webserver (`192.168.20.100`).
- **VLAN 30** (`192.168.30.0/24`, gasten) op `GigabitEthernet0/0.30`: gast-pc `192.168.30.15`.

> [!INFO] Basis van ACL's eerst nog even opfrissen? Kijk dan bij [Onderwerp 8: ACL](studievertraging-oefenen-beveiliging).

## De vaste 4-stappen-aanpak

Typ nooit zomaar commando's op de gok. Volg altijd deze vier stappen:

1. **Eerst kijken:** lees de klacht en bekijk met `show`-commando's wat er echt op de router staat.
2. **Dan denken:** volg het pakketje. Waar gaat het de router in (`in`), waar eruit (`out`), en welke regel raakt het eerst?
3. **Dan één ding veranderen:** pas precies die ene fout aan, niet drie dingen tegelijk.
4. **Dan opnieuw controleren:** test vanaf de pc (ping of browser) en kijk of de tellers bij `show access-lists` kloppen.

> [!TIP] De getallen tussen haakjes zoals `(4 match(es))` zijn de turven van de uitsmijter: zo zie je direct welke regel het pakket tegenhoudt of doorlaat.

***

## Situatie 1: Helemaal niemand kan meer naar VLAN 20

**Symptoom:** Alleen PC3 (`192.168.10.11`) mocht niet naar VLAN 20. Na het maken van standaard ACL `10` kan echter helemaal niemand uit VLAN 10 meer bij VLAN 20, ook PC1 (`192.168.10.10`) niet.

**Kijken met show-commando's:**

```cisco safe
R1# show access-lists
R1# show ip interface gigabitethernet0/0.20
```

```text output
Standard IP access list 10
    10 deny host 192.168.10.11 (4 match(es))

GigabitEthernet0/0.20 is up, line protocol is up
  Internet address is 192.168.20.1/24
  Outgoing access list is 10
  Inbound  access list is not set
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Onderaan elke ACL staat de onzichtbare **impliciete deny any**. Omdat er geen `permit`-regel in ACL 10 staat, past PC1 niet bij regel 10, zakt door naar de bodem en wordt door de onzichtbare regel tegengehouden.

**Fix:** Voeg `permit any` onderaan ACL 10 toe.

```cisco change
R1# configure terminal
R1(config)# access-list 10 permit any
R1(config)# end
```

Test daarna vanaf PC1 (ping lukt) en PC3 (ping mislukt).

***

## Situatie 2: De uitsmijter staat niet bij de deur

**Symptoom:** Je maakte uitgebreide ACL `VLAN10-IN` om Telnet (poort 23) vanuit VLAN 10 naar server `192.168.20.100` te blokkeren. Toch kan PC1 nog steeds gewoon Telnetten naar de server.

**Kijken met show-commando's:**

```cisco safe
R1# show access-lists
R1# show ip interface gigabitethernet0/0.10
```

```text output
Extended IP access list VLAN10-IN
    10 deny tcp 192.168.10.0 0.0.0.255 host 192.168.20.100 eq telnet
    20 permit ip any any

GigabitEthernet0/0.10 is up, line protocol is up
  Internet address is 192.168.10.1/24
  Outgoing access list is not set
  Inbound  access list is not set
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De gastenlijst is wel gemaakt, maar **niet aan de interface gekoppeld**. Bij `show ip interface` staat `Inbound access list is not set`. De uitsmijter heeft de lijst nog niet in handen.

**Fix:** Koppel `VLAN10-IN` inkomend (`in`) aan `GigabitEthernet0/0.10` (dicht bij de bron).

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0.10
R1(config-subif)# ip access-group VLAN10-IN in
R1(config-subif)# end
```

> [!LET OP] Namen van ACL's zijn hoofdlettergevoelig. Typ je `vlan10-in` in plaats van `VLAN10-IN`, dan koppelt Cisco een lege lijst en blokkeert er niets.

***

## Situatie 3: De website werkt niet, ondanks een permit-regel

**Symptoom:** VLAN 10 mag alleen de website op `192.168.20.100` (poort 80 / `www`) openen; al het andere naar VLAN 20 moet dicht. Toch krijgen leerlingen op PC1 een foutmelding in de browser.

**Kijken met show-commando's:**

```cisco safe
R1# show access-lists
R1# show ip interface gigabitethernet0/0.10
```

```text output
Extended IP access list VLAN10-IN
    10 deny ip 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 (12 match(es))
    20 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.100 eq www
    30 permit ip any any (5 match(es))

GigabitEthernet0/0.10 is up, line protocol is up
  Internet address is 192.168.10.1/24
  Outgoing access list is not set
  Inbound  access list is VLAN10-IN
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Een ACL wordt **van boven naar beneden** gelezen en de eerste match wint. Regel 10 blokkeert alle verkeer naar heel VLAN 20 (`192.168.20.0/24`), dus ook naar server `.100`. De router komt nooit bij regel 20 (0 matches).

**Fix:** Verwijder regel 20 en zet de `permit`-regel voor `www` erboven op regel 5.

```cisco change
R1# configure terminal
R1(config)# ip access-list extended VLAN10-IN
R1(config-ext-nacl)# no 20
R1(config-ext-nacl)# 5 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.100 eq www
R1(config-ext-nacl)# end
```

> [!LET OP] In oudere Packet Tracer-versies werkt een eigen regelnummer zoals `5` niet altijd. Lukt dat niet? Verwijder dan eerst de lijst (`no ip access-list extended VLAN10-IN`) en typ de regels opnieuw in de juiste volgorde.

***

## Situatie 4: PC3 glipt langs de standaard ACL heen

**Symptoom:** PC3 (`192.168.10.11`) mag niet naar VLAN 20. Standaard ACL `10` staat op `GigabitEthernet0/0.20` met een `deny` en een `permit any`. Toch kan PC3 gewoon pingen naar PC2 (`192.168.20.10`).

**Kijken met show-commando's:**

```cisco safe
R1# show access-lists
R1# show ip interface gigabitethernet0/0.20
```

```text output
Standard IP access list 10
    10 deny host 192.168.10.11
    20 permit any (18 match(es))

GigabitEthernet0/0.20 is up, line protocol is up
  Internet address is 192.168.20.1/24
  Outgoing access list is not set
  Inbound  access list is 10
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** `in` en `out` staan omgedraaid! Een pakket van PC3 komt binnen op `.10` en gaat de router **uit** via `.20`. Op `.20 in` komen alleen antwoordpakketten uit VLAN 20 binnen (`192.168.20.x`). Die matchen nooit met `192.168.10.11` en gaan via `permit any` door.

**Fix:** Haal ACL 10 weg van `in` en zet hem op `out` op `GigabitEthernet0/0.20`.

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0.20
R1(config-subif)# no ip access-group 10 in
R1(config-subif)# ip access-group 10 out
R1(config-subif)# end
```

***

## Situatie 5: Het gastnetwerk kan toch bij de server

**Symptoom:** Gasten in VLAN 30 (`192.168.30.0/24`) mogen niet naar VLAN 20 (`192.168.20.0/24`). ACL `GAST-IN` staat netjes op `GigabitEthernet0/0.30 in`, maar gast-pc `192.168.30.15` kan nog steeds bij server `192.168.20.100`.

**Kijken met show-commando's:**

```cisco safe
R1# show access-lists
R1# show ip interface gigabitethernet0/0.30
```

```text output
Extended IP access list GAST-IN
    10 deny ip 0.0.0.0 255.255.255.0 0.0.0.0 255.255.255.0
    20 permit ip any any (24 match(es))

GigabitEthernet0/0.30 is up, line protocol is up
  Internet address is 192.168.30.1/24
  Outgoing access list is not set
  Inbound  access list is GAST-IN
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Er is een **subnetmasker** (`255.255.255.0`) getypt in plaats van een **wildcardmasker** (`0.0.0.255`). In een wildcard betekent `255` *"maakt niet uit"* en `0` *"moet kloppen"*. Cisco veegt de eerste drie getallen weg naar `0.0.0.0` en controleert alleen of het adres op `.0` eindigt. Gast-pc `.15` eindigt niet op `.0`, dus die glipt via regel 20 door!

**Fix:** Vervang regel 10 met het juiste wildcardmasker (`0.0.0.255`).

```cisco change
R1# configure terminal
R1(config)# ip access-list extended GAST-IN
R1(config-ext-nacl)# no 10
R1(config-ext-nacl)# 10 deny ip 192.168.30.0 0.0.0.255 192.168.20.0 0.0.0.255
R1(config-ext-nacl)# end
```

> [!TIP] Wil je na een fix de oude tellers op nul zetten om schoon te testen? Typ dan `clear access-list counters` op `R1#`.

***

## Aftekenlijst

Kun je deze 5 dingen zelf zonder spieken? Dan beheers je ACL-foutzoeken!

- [ ] Ik werk altijd via de 4 stappen: kijken, denken, één ding veranderen, opnieuw controleren.
- [ ] Ik herken wanneer de onzichtbare **impliciete deny any** al het verkeer blokkeert.
- [ ] Ik controleer met `show ip interface` of een ACL gekoppeld is en of `in` en `out` kloppen.
- [ ] Ik zie in `show access-lists` wanneer een te brede regel een specifiekere regel eronder blokkeert.
- [ ] Ik herken een verkeerd subnetmasker (`255.255.255.0`) en reken het om naar het juiste wildcardmasker (`0.0.0.255`).

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De basis van ACL's herhalen: [Onderwerp 8: ACL](studievertraging-oefenen-beveiliging)
- Uitgebreid diagnosepad: [Cisco ACL troubleshooten](cisco-acl-troubleshooting)
