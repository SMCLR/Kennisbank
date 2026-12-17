---
id: studievertraging-oefenen-ipv6-slaac
title: Onderwerp 43 oefenen (IPv6 SLAAC & EUI-64): Zelf IPv6-adressen maken in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: IPv6
description: Leer in simpele taal hoe een pc of router met SLAAC, Router Advertisements en EUI-64 zelf een uniek IPv6-adres maakt zonder DHCP-server.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: IPv6 (SLAAC en EUI-64)
difficulty: gemiddeld
tech: [IPv6, SLAAC, EUI-64, NDP, Router Advertisement, Cisco IOS, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, ipv6, slaac, eui-64, autoconfig, router advertisement, link-local, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-ipv6-adressering-slaac-subnetting, netwerk-ipv6-ula-vs-gua-link-local-adressering, ipv6-router-advertisement-nd-diagnose]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je verhuist naar een nieuwe straat. Aan het begin staat een bord met de straatnaam, maar niemand deelt huisnummers uit. In plaats daarvan mag iedereen **zijn eigen huisnummer uit zijn naam afleiden** en achter de straatnaam plakken. Zo krijgt iedereen vanzelf een uniek adres, zonder gemeente-ambtenaar die een lijst bijhoudt.

Precies zo werkt **SLAAC (Stateless Address Autoconfiguration)** bij IPv6. De router roept steeds om wat de "straatnaam" is: het eerste deel van het adres (de `/64`-**prefix**). Dat bericht heet een **Router Advertisement (RA)**. Zodra een pc of router dat hoort, plakt hij er zelf een uniek tweede deel achter (de **Interface ID**). Dat kan hij uit zijn eigen MAC-adres (zijn "naam") berekenen met **EUI-64**, of hij kiest een willekeurig getal. Je hebt dus **geen DHCP-server** nodig.

> [!INFO] Een pc gebruikt bij SLAAC meteen het Link-Local adres (`FE80::...`) van de router uit de RA als **Default Gateway**.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **SLAAC** | De manier waarop een apparaat zelf een IPv6-adres samenstelt via de router, zonder DHCP-server. |
| **Prefix (`/64`)** | De "straatnaam": de eerste 64 bits van het IPv6-adres die elk apparaat op het LAN deelt. |
| **Interface ID** | Het "huisnummer": de laatste 64 bits, uniek per netwerkkaart. |
| **Router Advertisement (RA)** | Het omroepbericht van een IPv6-router met de `/64`-prefix en zijn eigen Link-Local gateway-adres. |
| **Router Solicitation (RS)** | De vraag van een opstartende pc: *"Is hier een IPv6-router? Stuur even de straatnaam!"* |
| **EUI-64** | Rekenregel die van een 48-bits MAC-adres een 64-bits Interface ID maakt met `FFFE` in het midden en het 7e bit omgeklapt. |
| **`ipv6 unicast-routing`** | De hoofdschakelaar op een Cisco-router. Zonder dit commando stuurt de router geen RA's. |

> [!TIP] Meer lezen over IPv6-notatie en subnetting? Kijk bij [IPv6-adressering, SLAAC en subnetting](cisco-ipv6-adressering-slaac-subnetting).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze topologie met rechte kabels: **R1** (`2911` of `4321`, `G0/0`) naar **SW1** (`2960`, `Fa0/1`), **PC1** (`Fa0`) naar **SW1** (`Fa0/2`) en **R2** (`2911` of `4321`, `G0/0`) naar **SW1** (`Fa0/3`).

| Apparaat | Poort | IPv6-adres (`2001:DB8:ACAD:10::/64`) | Methode |
|---|---|---|---|
| **R1** | `G0/0` | `2001:DB8:ACAD:10::1/64` en `FE80::1` | Handmatig (verstuurt RA's) |
| **PC1** | `Fa0` | `2001:DB8:ACAD:10:<zelf>/64` | **SLAAC** (Auto Config) |
| **R2** | `G0/0` | `2001:DB8:ACAD:10:<EUI-64>/64` | Eerst **`eui-64`**, daarna **`autoconfig`** |

### Oefening 1: R1 instellen en PC1 via SLAAC een adres laten maken

**Stap 1: Zet IPv6-routing aan op R1 en stel `GigabitEthernet0/0` in**

```cisco change
R1> enable
R1# configure terminal
R1(config)# ipv6 unicast-routing
R1(config)# interface gigabitethernet0/0
R1(config-if)# ipv6 address 2001:DB8:ACAD:10::1/64
R1(config-if)# ipv6 address FE80::1 link-local
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Controleer op R1 of IPv6 en RA's actief zijn**

```cisco safe
R1# show ipv6 interface brief
R1# show ipv6 interface gigabitethernet0/0
```

Bij `show ipv6 interface gigabitethernet0/0` zie je dat R1 lid is van `FF02::2` (alle IPv6-routers) en RA's verstuurt:

```text output
GigabitEthernet0/0 is up, line protocol is up
  IPv6 is enabled, link-local address is FE80::1
  Global unicast address(es):
    2001:DB8:ACAD:10::1, subnet is 2001:DB8:ACAD:10::/64
  Joined group address(es):
    FF02::1
    FF02::2
    FF02::1:FF00:1
  ND router advertisements are sent every 200 seconds
```

**Stap 3: Laat PC1 via SLAAC een adres kiezen**

Ga op **PC1** naar **Desktop** -> **IP Configuration** en zet **IPv6 Configuration** op **Auto Config**. PC1 stuurt nu een **RS**, krijgt de **RA** van R1 terug, bouwt zijn eigen adres in `2001:DB8:ACAD:10::/64`, vult `FE80::1` in als Default Gateway en controleert via **DAD** of het adres nog vrij is. Test dit in **Command Prompt** op PC1:

```text safe
ping 2001:DB8:ACAD:10::1
```

***

### Oefening 2: Zelf een EUI-64-adres laten berekenen op R2

Hoe werkt **EUI-64**? Stel dat een MAC-adres `0001.42a1.1b01` is: knip het in twee helften (`0001:42` en `a1:1b01`), stop `FFFE` in het midden (`0001:42FF:FEA1:1B01`) en klap het **7e bit** van het eerste byte om (`00` wordt `02`). Zonder voorloopnul wordt de Interface ID `201:42FF:FEA1:1B01`.

**Stap 1: Bekijk het MAC-adres van R2 en stel `eui-64` in**

```cisco safe
R2> enable
R2# show interface gigabitethernet0/0
```

Schrijf het adres achter `bia` op en stel daarna op R2 de prefix met `eui-64` in:

```cisco change
R2# configure terminal
R2(config)# interface gigabitethernet0/0
R2(config-if)# ipv6 address 2001:DB8:ACAD:10::/64 eui-64
R2(config-if)# no shutdown
R2(config-if)# end
```

**Stap 2: Controleer het resultaat en herken `FF:FE`**

```cisco safe
R2# show ipv6 interface brief
R2# ping 2001:DB8:ACAD:10::1
```

Je ziet nu uitvoer zoals hieronder (de laatste vier blokken komen uit het MAC-adres van jouw R2):

```text output
GigabitEthernet0/0         [up/up]
    FE80::201:42FF:FEA1:1B01
    2001:DB8:ACAD:10:201:42FF:FEA1:1B01
```

***

### Oefening 3: Een router laten luisteren naar RA's (`ipv6 address autoconfig`)

Met `ipv6 address autoconfig` hoef je zelfs de prefix niet meer op R2 in te typen: R2 luistert dan net als PC1 naar de RA's van R1.

**Stap 1: Vervang het EUI-64-adres op R2 door `autoconfig`**

```cisco change
R2# configure terminal
R2(config)# interface gigabitethernet0/0
R2(config-if)# no ipv6 address 2001:DB8:ACAD:10::/64 eui-64
R2(config-if)# ipv6 address autoconfig
R2(config-if)# end
```

> [!LET OP] Op echte Cisco IOS-routers kun je `ipv6 address autoconfig default` gebruiken zodat ook meteen een default route (`::/0`) wordt aangemaakt. Niet elke Packet Tracer-versie accepteert `default`; gebruik dan gewoon `ipv6 address autoconfig`.

**Stap 2: Controleer op R2**

```cisco safe
R2# show ipv6 interface brief
R2# show ipv6 neighbors
```

R2 heeft nu automatisch weer een adres in `2001:DB8:ACAD:10::/64` gekregen en ziet `FE80::1` van R1 in zijn buurentabel. Test daarna nog een keer met `ping 2001:DB8:ACAD:10::1`.

***

### Mini-fout-experiment: Wat als je `ipv6 unicast-routing` vergeet?

Zet op R1 tijdelijk `no ipv6 unicast-routing` aan:

```cisco change
R1# configure terminal
R1(config)# no ipv6 unicast-routing
R1(config)# end
```

Klik op **PC1** bij **IPv6 Configuration** even op **Static** en terug op **Auto Config**. Je ziet dat PC1 geen `2001:DB8:ACAD:10:...`-adres meer krijgt, alleen zijn `FE80::`-adres blijft over. R1 stuurt zonder `ipv6 unicast-routing` geen RA's meer uit. Herstel het daarna weer op R1 met `ipv6 unicast-routing` en klik op PC1 opnieuw op **Static** -> **Auto Config**: het volledige adres is direct terug.

## Kleine testvragen (check of je het snapt)

1. Welk bericht stuurt een router rond om pc's de `/64`-prefix en gateway te vertellen?
2. Wat plakt EUI-64 precies in het midden van een 48-bits MAC-adres?
3. R1 heeft een `/64`-adres en `no shutdown`, maar PC1 krijgt via **Auto Config** geen Global Unicast-adres. Welk commando ontbreekt bijna zeker op R1?
4. Wat is het verschil tussen `ipv6 address ... eui-64` en `ipv6 address autoconfig`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Een **Router Advertisement (RA)** (waar een pc met een RS zelf om kan vragen). |
| **Vraag 2** | **`FFFE`** (16 bits), en het 7e bit van het eerste byte wordt omgeklapt. |
| **Vraag 3** | **`ipv6 unicast-routing`** in global configuration mode. |
| **Vraag 4** | Bij `eui-64` typ je de prefix zelf in; bij `autoconfig` haalt de router ook de prefix uit een RA van een andere router. |

## Wat doe je als het niet werkt?

1. **`ipv6 unicast-routing` vergeten op R1.** Check met `show ipv6 interface g0/0` of `FF02::2` bij *Joined group address(es)* staat.
2. **Geen `/64`-prefix gebruikt.** SLAAC werkt alleen bij een `/64`-prefix, niet bij `/48` of `/128`.
3. **Poort staat uit.** Controleer met `show ipv6 interface brief` of de poorten op R1 en R2 echt `[up/up]` zijn (`no shutdown`).

> [!TIP] Krijgt PC1 in Packet Tracer na een aanpassing op R1 niet direct een adres? Klik even op **Static** en meteen weer op **Auto Config** om een nieuwe Router Solicitation te sturen.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen hoe SLAAC werkt met RS, RA, prefix en Interface ID.
- [ ] Ik weet waarom `ipv6 unicast-routing` verplicht is op een Cisco-router.
- [ ] Ik kan met `FFFE` en het 7e bit uitleggen hoe EUI-64 een Interface ID maakt.
- [ ] Ik heb in Packet Tracer PC1 (**Auto Config**) en R2 (`eui-64` en `autoconfig`) getest met `ping`.
- [ ] Ik heb het mini-fout-experiment met `no ipv6 unicast-routing` uitgevoerd.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer achtergrond: [IPv6-adressering, SLAAC en subnetting](cisco-ipv6-adressering-slaac-subnetting)
- Adrestypen vergelijken: [IPv6 ULA vs GUA en Link-Local](netwerk-ipv6-ula-vs-gua-link-local-adressering)
- RA-problemen opsporen: [IPv6 Router Advertisement en ND diagnose](ipv6-router-advertisement-nd-diagnose)
