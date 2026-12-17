---
id: studievertraging-oefenen-ipv6-basis
title: Onderwerp 42 oefenen (IPv6-basis): IPv6-adressen lezen en instellen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: IPv6
description: Leer in simpele taal hoe IPv6-adressen werken, hoe je ze afkort met ::, wat global unicast en link-local (fe80) zijn en hoe je een Cisco-router instelt.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: IPv6 op Cisco IOS 15 en Packet Tracer
difficulty: beginner
tech: [IPv6, Cisco IOS, Packet Tracer, Global Unicast, Link-Local]
tags: [studievertraging, jip en janneke, oefenen, ipv6, global unicast, link-local, fe80, prefix, ipv6 unicast-routing, show ipv6 interface brief]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-ipv6-basis-unicast-routing-adressen, cisco-ipv6-adressering-slaac-subnetting, netwerk-ipv6-ula-vs-gua-link-local-adressering]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat Nederland groeit en er steeds meer nieuwe wijken en huizen bijkomen. Op een gegeven moment zijn alle oude postcodes en huisnummers op. Precies dat gebeurde met **IPv4**: er kwamen zoveel telefoons, laptops en slimme apparaten bij dat de adressen opraakten.

**IPv6** is een nieuw postcodesysteem met ruimte voor veel meer huizen. Zóveel huizen dat elk apparaat op aarde een eigen adres kan krijgen. In plaats van vier getallen met puntjes (zoals `192.168.1.1`) heeft een IPv6-adres **8 blokken van 4 tekens**, met dubbele punten (`:`) ertussen. Die tekens zijn cijfers `0` tot `9` en letters `a` tot `f`.

Een volledig adres is lang, zoals `2001:0db8:acad:0001:0000:0000:0000:0001`. Gelukkig mag je het inkorten: voorloopnullen in een blok laat je weg (`0db8` wordt `db8`) en één rij nul-blokken vervang je door `::`. Dan blijft `2001:db8:acad:1::1` over.

> [!INFO] Een IPv6-apparaat heeft meestal **twee** adressen op één netwerkkaart: een **Global Unicast-adres** (je echte huisadres voor andere netwerken) en een **Link-Local-adres** met `fe80` (alleen voor directe buren op dezelfde kabel of switch).

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Global Unicast** | Het echte huisadres van een apparaat. Begint meestal met `2` of `3` (in lessen vaak `2001:db8:...`). Hiermee praat je via routers met andere netwerken. |
| **Link-Local (`fe80::`)** | Het lokale buur-adres. Begint altijd met `fe80`. Werkt alleen op dezelfde kabel of switch; een router stuurt dit nooit door naar een ander netwerk. |
| **`::`-afkorting** | Verkort één aaneengesloten rij nul-blokken. Je mag `::` maar **één keer** per adres gebruiken, anders weet niemand hoeveel blokken ontbreken. |
| **Voorloopnullen** | Nullen aan het begin van een blok (`0001` wordt `1`, `0db8` wordt `db8`). Nullen aan het einde (`1000`) mag je nooit weglaten. |
| **`/64` (prefixlengte)** | De grens tussen "straat" en "huisnummer": de eerste 4 blokken (64 bits) zijn het netwerk, de laatste 4 blokken het apparaat. Standaard voor LAN's. |
| **`ipv6 unicast-routing`** | De hoofdschakelaar voor IPv6 op een Cisco-router. Zonder dit commando stuurt de router geen IPv6-verkeer door tussen netwerken. |

> [!TIP] `2001:db8:...` is speciaal gereserveerd voor lesmateriaal en voorbeelden, zodat je nooit per ongeluk een echt internetadres gebruikt.

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze topologie: één Cisco-router **R1** (2911), twee switches **SW1** en **SW2** (2960) en twee pc's **PC1** en **PC2**. Verbind met gewone netwerkkabels: **R1** `G0/0` — **SW1** `Fa0/1`, **SW1** `Fa0/2` — **PC1**, **R1** `G0/1` — **SW2** `Fa0/1` en **SW2** `Fa0/2` — **PC2**.

Ons **IP-plan** met twee `/64`-netwerken:

| Apparaat | Interface | Global Unicast-adres | Link-Local | Gateway |
|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `2001:db8:acad:1::1/64` | `fe80::1` | n.v.t. |
| **R1** | `GigabitEthernet0/1` | `2001:db8:acad:2::1/64` | `fe80::1` | n.v.t. |
| **PC1** | `FastEthernet0` | `2001:db8:acad:1::10/64` | automatisch | `fe80::1` |
| **PC2** | `FastEthernet0` | `2001:db8:acad:2::10/64` | automatisch | `fe80::1` |

> [!LET OP] Gebruik je in Packet Tracer een **4321** of **4331** router in plaats van een **2911**? Dan heten de poorten `GigabitEthernet0/0/0` en `GigabitEthernet0/0/1`. Pas de poortnamen dan aan.

### Oefening 1: Global Unicast instellen en de `::`-afkorting zien

We zetten eerst de twee Global Unicast-adressen op **R1**.

**Stap 1: Geef beide poorten op R1 een Global Unicast-adres**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ipv6 address 2001:0db8:acad:0001:0000:0000:0000:0001/64
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ipv6 address 2001:db8:acad:2::1/64
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Controleer met `show ipv6 interface brief`**

```cisco safe
R1# show ipv6 interface brief
```

Je ziet een overzicht zoals hieronder (het lange `FE80::...`-adres is op elke router iets anders):

```text output
GigabitEthernet0/0     [up/up]
    FE80::201:64FF:FE2A:1B01
    2001:DB8:ACAD:1::1
GigabitEthernet0/1     [up/up]
    FE80::201:64FF:FE2A:1B02
    2001:DB8:ACAD:2::1
```

Kijk naar `GigabitEthernet0/0`: je typte het lange adres, maar Cisco IOS kort het zelf in naar `2001:DB8:ACAD:1::1` én maakt vanzelf een `FE80::...` Link-Local-adres aan.

***

### Oefening 2: Een makkelijke Link-Local (`fe80::1`) en routing aanzetten

Dat lange automatische `FE80`-adres is lastig te onthouden als gateway. Daarom geven we R1 een kort eigen Link-Local-adres: `fe80::1`. Omdat een Link-Local-adres alleen op één kabel geldt, mag je `fe80::1` op **beide** poorten gebruiken.

**Stap 1: Stel `fe80::1` in en zet `ipv6 unicast-routing` aan**

```cisco change
R1# configure terminal
R1(config)# ipv6 unicast-routing
R1(config)# interface gigabitethernet0/0
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# end
```

**Stap 2: Controleer opnieuw met `show ipv6 interface brief`**

```cisco safe
R1# show ipv6 interface brief
```

```text output
GigabitEthernet0/0     [up/up]
    FE80::1
    2001:DB8:ACAD:1::1
GigabitEthernet0/1     [up/up]
    FE80::1
    2001:DB8:ACAD:2::1
```

***

### Oefening 3: PC1 en PC2 instellen en testen met ping

**Stap 1: Stel PC1 en PC2 in**

Open op **PC1** het tabblad **Desktop**, klik op **IP Configuration**, kies onder **IPv6 Configuration** voor **Static** en vul in: IPv6 Address `2001:db8:acad:1::10`, prefix `64`, IPv6 Gateway `fe80::1`. Doe hetzelfde op **PC2** met `2001:db8:acad:2::10`, prefix `64` en IPv6 Gateway `fe80::1`.

**Stap 2: Ping vanaf PC1 naar R1 en PC2**

Open op **PC1** de **Command Prompt** en test:

```text safe
ping 2001:db8:acad:1::1
ping 2001:db8:acad:2::10
```

Bij een geslaagde ping naar PC2 zie je:

```text output
Pinging 2001:db8:acad:2::10 with 32 bytes of data:

Reply from 2001:DB8:ACAD:2::10: bytes=32 time<1ms TTL=127
Reply from 2001:DB8:ACAD:2::10: bytes=32 time<1ms TTL=127
Reply from 2001:DB8:ACAD:2::10: bytes=32 time<1ms TTL=127
Reply from 2001:DB8:ACAD:2::10: bytes=32 time<1ms TTL=127
```

Gelukt! PC1 in netwerk `1` bereikt via R1 netjes PC2 in netwerk `2`.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst uit je hoofd te beantwoorden.

1. Hoe schrijf je `2001:0db8:0000:0000:0000:0000:0000:0050` zo kort mogelijk?
2. Waarom is `2001:db8::1::5` ongeldig?
3. Mag `fe80::1` op een router op zowel `G0/0` als `G0/1` staan?
4. Alles staat `[up/up]` en de adressen kloppen, maar PC1 kan PC2 niet pingen. Welk commando ontbreekt meestal op de router?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | `2001:db8::50`. Voorloopnullen vallen weg en de vijf nul-blokken worden één `::`. |
| **Vraag 2** | `::` mag maar **één keer** in een adres staan, anders weet een router niet hoeveel blokken ontbreken. |
| **Vraag 3** | **Ja.** Link-Local geldt alleen op zijn eigen link en wordt niet doorgestuurd. |
| **Vraag 4** | `ipv6 unicast-routing`. Zonder dit commando routeert een Cisco-router geen IPv6. |

## Wat doe je als het niet werkt?

Lukt de ping van PC1 naar PC2 niet? Loop deze top 3 beginnersfouten langs:

1. **`ipv6 unicast-routing` vergeten op R1.** Dit is de meest gemaakte fout bij IPv6 op Cisco. Controleer met `show running-config` of `ipv6 unicast-routing` bovenaan staat.
2. **Typefout in het adres of verkeerde prefix.** Een enkele `:` in plaats van `::` of `/64` vergeten zorgt dat verkeer niet aankomt. Controleer met `show ipv6 interface brief` of de adressen kloppen en de poorten op `[up/up]` staan.
3. **Verkeerde of lege gateway op PC1 of PC2.** Zonder gateway stuurt PC1 geen pakketten voor netwerk `2` naar de router. Check of **IPv6 Gateway** op `fe80::1` staat.

### Mini-fout-experiment: zet `ipv6 unicast-routing` eens uit

Zet de hoofdschakelaar op **R1** even uit om zelf te zien wat er gebeurt:

```cisco change
R1# configure terminal
R1(config)# no ipv6 unicast-routing
R1(config)# end
```

Ping nu vanaf **PC1** naar `2001:db8:acad:1::1` (eigen routerpoort) en naar `2001:db8:acad:2::10` (PC2). De ping naar PC2 mislukt nu met `Request timed out`, omdat R1 geen IPv6 meer doorstuurt. Zet de schakelaar daarna meteen weer aan en ping opnieuw:

```cisco change
R1# configure terminal
R1(config)# ipv6 unicast-routing
R1(config)# end
```

De ping naar `2001:db8:acad:2::10` werkt direct weer.

## Aftekenlijst (klaar voor het volgende onderwerp?)

Kun je alle vakjes hieronder afvinken? Dan heb je de basis van IPv6 onder de knie!

- [ ] Ik kan uitleggen waarom IPv6 bestaat en hoe een adres met 8 blokken eruitziet.
- [ ] Ik kan een lang IPv6-adres verkorten met voorloopnullen en `::` (en weet dat `::` maar één keer mag).
- [ ] Ik ken het verschil tussen **Global Unicast** (`2001:db8:...`) en **Link-Local** (`fe80::...`) en snap wat `/64` betekent.
- [ ] Ik heb op een Cisco-router in Packet Tracer `ipv6 unicast-routing`, `ipv6 address .../64` en `ipv6 address fe80::1 link-local` ingesteld.
- [ ] Ik kan met `show ipv6 interface brief` controleren of alle IPv6-adressen en interfaces op `[up/up]` staan.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over IPv6 op Cisco-routers: [IPv6-basis en unicast-routing](cisco-ipv6-basis-unicast-routing-adressen)
- Verder lezen over SLAAC en subnetten met IPv6: [IPv6-adressering, SLAAC en subnetting](cisco-ipv6-adressering-slaac-subnetting)
- Verschil tussen GUA, ULA en Link-Local bekijken: [IPv6 ULA vs GUA en Link-Local](netwerk-ipv6-ula-vs-gua-link-local-adressering)
