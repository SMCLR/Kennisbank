---
id: studievertraging-oefenen-acl-uitgebreid
title: Onderwerp 45 oefenen (Extended ACL): verkeer filteren op poort en protocol in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Beveiliging
description: Leer in simpele taal hoe uitgebreide ACL's (extended) filteren op protocol, bron, bestemming, poortnummers en established, en oefen dit in Packet Tracer.
kind: procedure
platform: Cisco IOS-routers en Packet Tracer
version: Cisco IOS 15.x / Packet Tracer
difficulty: gemiddeld
tech: [ACL, Extended ACL, TCP, ICMP, Cisco IOS, Packet Tracer]
tags: [acl, extended acl, access-list, established, poort, protocol, access-group, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-acl-extended-regels-en-volgorde, cisco-acl-ipv4-standaard-uitgebreid-named, cisco-acl-troubleshooting, cisco-acl-wildcard-masker-rekenen]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een uitsmijter voor bij een kantoorgebouw. Een simpele uitsmijter (een *standaard ACL*) kijkt alleen waar je vandaan komt. Een **uitgebreide ACL (Extended ACL)** is een veel slimmere uitsmijter: **hij vraagt ook naar de reden van je komst**.

Hij checkt vier dingen tegelijk: **wie** je bent (bron-IP), **waar** je heen wilt (bestemmings-IP), **hoe** je reist (het protocol, zoals `tcp`, `udp`, `icmp` of `ip`) en **wat** je komt doen (de poort, zoals `80` voor een website of `22` voor SSH). Zo zeg je precies: "Je mag wel de website bekijken, maar niet inloggen via SSH en niet pingen."

De router leest de regels van boven naar beneden en stopt bij de eerste match. Past geen enkele regel? Dan geldt onderaan altijd de onzichtbare slotregel (*implicit deny*): alles wat niet is toegestaan, blijft buiten.

> [!INFO] Plaats een uitgebreide ACL altijd **zo dicht mogelijk bij de bron**. Zo stop je verboden verkeer al bij de eerste routerpoort en belast je het netwerk niet onnodig.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Extended ACL** | Uitgebreide regellijst die filtert op protocol, bron, bestemming én poortnummer. |
| **Protocol (`tcp`, `udp`, `icmp`, `ip`)** | Soort verkeer: web en SSH zijn `tcp`, pingen is `icmp`, en `ip` is al het IPv4-verkeer samen. |
| **Bron en bestemming** | Verzender en ontvanger. `host` betekent één IP-adres, `any` betekent elk adres. |
| **Poort (`eq 80`, `eq 22`)** | Het deurnummer van een dienst. `eq` (*equals*) is "gelijk aan": `80` is HTTP (web), `22` is SSH. |
| **Wildcard-masker** | Omgekeerd subnetmasker: `0` = moet kloppen, `255` = maakt niet uit. Voor `/24` is dat `0.0.0.255`. |
| **`established`** | Laat alleen TCP-antwoorden door van een gesprek dat van binnenuit is gestart. |
| **`ip access-group in/out`** | Hangt de ACL aan een poort: `in` filtert binnenkomend verkeer, `out` filtert uitgaand verkeer. |
| **Implicit deny** | Onzichtbare slotregel `deny ip any any` onderaan elke ACL. |

> [!TIP] Wil je nog even oefenen met wildcard-maskers? Kijk bij [Wildcard-masker rekenen](cisco-acl-wildcard-masker-rekenen).

## Stap voor stap oefenen (3 kleine opdrachten)

Bouw in **Packet Tracer** deze topologie met een **Cisco 2911-router** (**R1**), twee **2960-switches** (**SW1**, **SW2**), twee pc's en één server:

- **Gebruikers-LAN (`192.168.10.0/24`)** via SW1 op **R1 `GigabitEthernet0/0`** (`192.168.10.1/24`):
  - **PC1**: `192.168.10.10/24`, gateway `192.168.10.1`.
  - **PC2** (beheerder): `192.168.10.20/24`, gateway `192.168.10.1`.
- **Server-LAN (`192.168.20.0/24`)** via SW2 op **R1 `GigabitEthernet0/1`** (`192.168.20.1/24`):
  - **SRV1**: `192.168.20.10/24`, gateway `192.168.20.1` (HTTP staat standaard aan).

Geef R1 beide IP-adressen (`no shutdown`) en test eerst vanaf PC1 of `ping 192.168.20.10` werkt.

> [!LET OP] De standaard Server-PT in Packet Tracer heeft wel HTTP (poort `80`), maar geen echte SSH-server (poort `22`). Je kunt `eq 22` toch testen door vanaf PC1 en PC2 `ssh -l admin 192.168.20.10` te typen en op R1 de teller in `show access-lists` te bekijken, of door SSH aan te zetten op een extra switch/router op `192.168.20.2`.

### Oefening 1: Benoemde uitgebreide ACL maken en koppelen

We stellen drie regels in voor het gebruikers-LAN: iedereen mag naar de website op **SRV1** (TCP `80`), alleen **PC2** mag via **SSH** (TCP `22`) naar het servernetwerk, en pingen naar **SRV1** blokkeren we.

**Stap 1: Maak de ACL aan op R1**

```cisco change
R1> enable
R1# configure terminal
R1(config)# ip access-list extended LAN-NAAR-SERVERS
R1(config-ext-nacl)# permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq 80
R1(config-ext-nacl)# permit tcp host 192.168.10.20 192.168.20.0 0.0.0.255 eq 22
R1(config-ext-nacl)# deny icmp 192.168.10.0 0.0.0.255 host 192.168.20.10
R1(config-ext-nacl)# exit
```

**Stap 2: Koppel de ACL dicht bij de bron (`GigabitEthernet0/0`, richting `in`)**

```cisco change
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip access-group LAN-NAAR-SERVERS in
R1(config-if)# end
```

**Stap 3: Testen en tellers bekijken**

Open op **PC1** in de Web Browser `http://192.168.20.10` (werkt) en typ in de Command Prompt `ping 192.168.20.10` (mislukt). Bekijk daarna op **R1** de tellers:

```cisco safe
R1# show access-lists
```

```text output
Extended IP access list LAN-NAAR-SERVERS
    10 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq www (4 match(es))
    20 permit tcp host 192.168.10.20 192.168.20.0 0.0.0.255 eq 22
    30 deny icmp 192.168.10.0 0.0.0.255 host 192.168.20.10 (4 match(es))
```

> [!INFO] Cisco IOS vertaalt `eq 80` in de uitvoer automatisch naar `eq www`. Dat is precies hetzelfde.

***

### Oefening 2: Alleen terugverkeer toestaan met `established`

Nu zorgen we ervoor dat servers niet zelf verbindingen kunnen starten naar het gebruikers-LAN, maar wél mogen antwoorden op webverzoeken vanaf PC1 en PC2.

**Stap 1: Maak de ACL met `established` en koppel hem op `GigabitEthernet0/1` (`in`)**

```cisco change
R1# configure terminal
R1(config)# ip access-list extended SERVERS-NAAR-LAN
R1(config-ext-nacl)# permit tcp 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255 established
R1(config-ext-nacl)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip access-group SERVERS-NAAR-LAN in
R1(config-if)# end
```

**Stap 2: Test beide richtingen en controleer de interface**

- Open op **PC1** opnieuw `http://192.168.20.10`: werkt nog steeds, omdat SRV1 alleen antwoordpakketten (`ACK`) terugstuurt.
- Typ op **SRV1** `ping 192.168.10.10`: wordt tegengehouden.

```cisco safe
R1# show access-lists
R1# show ip interface gigabitethernet0/1
```

Bij `show ip interface gigabitethernet0/1` zie je: `Inbound access list is SERVERS-NAAR-LAN`.

***

### Oefening 3 (mini-fout-experiment): Verkeerde volgorde testen en herstellen

We maken expres de bekendste ACL-fout: een brede `deny` boven een specifieke `permit` zetten.

**Stap 1: Voeg regel 5 bovenaan toe in `LAN-NAAR-SERVERS`**

```cisco change
R1# configure terminal
R1(config)# ip access-list extended LAN-NAAR-SERVERS
R1(config-ext-nacl)# 5 deny tcp 192.168.10.0 0.0.0.255 host 192.168.20.10
R1(config-ext-nacl)# end
```

> [!LET OP] Handmatige regelnummers (`5 deny ...`) werken op een Cisco 2911 of 4321 in Packet Tracer. Oudere modellen (zoals de 1841) ondersteunen dit soms niet.

**Stap 2: Test de website en zie waarom het misgaat**

Open `http://192.168.20.10` op **PC1**: de pagina laadt niet meer! Controleer op **R1**:

```cisco safe
R1# show access-lists LAN-NAAR-SERVERS
```

Regel `5` vangt nu al het TCP-verkeer naar SRV1 weg voordat regel `10` (`eq www`) aan de beurt komt.

**Stap 3: Herstel met `no 5`**

```cisco change
R1# configure terminal
R1(config)# ip access-list extended LAN-NAAR-SERVERS
R1(config-ext-nacl)# no 5
R1(config-ext-nacl)# end
```

Test `http://192.168.20.10` opnieuw op PC1: de website werkt meteen weer.

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Plaats je een uitgebreide ACL dicht bij de bron of dicht bij de bestemming?
2. Wat betekent `eq 22` bij protocol `tcp`?
3. Waarom werkt `http://192.168.20.10` vanaf PC1 nog wel als `SERVERS-NAAR-LAN` alleen `established` toestaat?
4. Je hangt een ACL met alleen één `deny`-regel aan `G0/0 in`. Wat gebeurt er met websites en pingen?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **Dicht bij de bron**, zodat verboden verkeer meteen bij de eerste routerpoort stopt. |
| **Vraag 2** | Bestemmingspoort **22**, dat is **SSH** (veilig beheer). |
| **Vraag 3** | PC1 start het gesprek; SRV1 stuurt alleen antwoordpakketten (`ACK`) terug en die laat `established` door. |
| **Vraag 4** | **Alles wordt geblokkeerd** door de onzichtbare `implicit deny` onderaan. |

## Wat doe je als het niet werkt?

Loop deze top 3 beginnersfouten langs:

1. **Verkeerde richting (`in` vs `out`).** Bekijk het verkeer altijd vanuit de router: komt het de poort *in* of gaat het er *uit*? Controleer dit met `show ip interface gigabitethernet0/0`.
2. **Verkeerde regelvolgorde.** Zet specifieke regels (`host`, `eq 80`) altijd **boven** brede regels. Kijk met `show access-lists` welke regel matches pakt.
3. **De `implicit deny` vergeten.** Zonder minstens één `permit`-regel in je ACL blokkeert de onzichtbare slotregel al het verkeer.

> [!TIP] Met `clear access-list counters` zet je de tellers op `0`, zodat je bij een nieuwe test direct ziet welke regel geraakt wordt.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen wat een uitgebreide ACL extra controleert (protocol, bestemming en poort).
- [ ] Ik weet waarom een uitgebreide ACL dicht bij de bron hoort en wat `in` en `out` doen.
- [ ] Ik heb met `ip access-list extended` regels met `eq 80`, `eq 22` en `established` gemaakt en gekoppeld.
- [ ] Ik kan `show access-lists` lezen en een verkeerde regel weghalen met `no <nummer>`.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer verdieping over regels en volgorde: [Uitgebreide ACL's: regels en volgorde](cisco-acl-extended-regels-en-volgorde)
- Hulp bij foutzoeken: [ACL troubleshooting](cisco-acl-troubleshooting)
