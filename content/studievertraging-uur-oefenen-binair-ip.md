---
id: studievertraging-oefenen-binair-ip
title: Onderwerp 15 oefenen (Binair & IPv4): Octetten en bits omrekenen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Rekenen
description: Leer in simpele taal hoe binair rekenen met 8 lichtschakelaars werkt en hoe je IPv4-adressen en octetten omzet van en naar decimaal.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: IPv4 (RFC 791) en Cisco IOS 15
difficulty: beginner
tech: [IPv4, Binair, Octet, Subnetmasker, Cisco IOS, Packet Tracer]
tags: [studieplan, studievertraging, jip en janneke, oefenen, binair, ipv4, octet, bits, decimaal, rekenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-ipv4-adressering-subnetting-vlsm, subnetting-cidr, ip-bereiken-rfc1918-apipa-loopback]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je in een kamer staat met precies **8 lichtschakelaars** op een rij. Elke schakelaar staat **uit (`0`)** of **aan (`1`)**. Boven elke schakelaar hangt een bordje met een vast getal, van links naar rechts steeds de helft: **128 - 64 - 32 - 16 - 8 - 4 - 2 - 1**.

Wil je het getal `10` maken? Zet dan alleen **8** en **2** aan en laat de rest uit: `00001010`. Precies zo denkt elke computer, switch en router, want die kent alleen stroom aan (`1`) of uit (`0`). Dat heet het **binaire stelsel**.

Een **IPv4-adres** zoals `192.168.10.1` bestaat uit **vier groepjes** met punten ertussen. Elk groepje is zo'n rijtje van 8 lichtschakelaars (een **octet**), dus samen `4 × 8 = 32` bits. Omdat 32 enen en nullen slecht leesbaar zijn, tellen we per octet de waarde op en schrijven we gewone getallen op.

> [!INFO] Alle 8 schakelaars uit (`00000000`) is **0**. Alle 8 aan (`11111111`) is `128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255`. Een octet ligt dus altijd tussen `0` en `255`.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Bit** | Eén lichtschakelaar: `0` (uit) of `1` (aan). Het kleinste stukje data. |
| **Octet (Byte)** | Een rijtje van precies **8 bits** met waarden `128 - 64 - 32 - 16 - 8 - 4 - 2 - 1`. |
| **Binair stelsel** | Rekenen met alleen `0` en `1` (tweetallig). De taal van routers en switches. |
| **Decimaal stelsel** | Ons gewone tientallige systeem met `0` t/m `9`, zoals `192` of `25`. |
| **IPv4-adres** | Het netwerkadres van een apparaat: 4 octetten (32 bits) met punten ertussen. |
| **Subnetmasker** | Een rij van 32 bits (bijv. `255.255.255.0`) die de *straatnaam* (netwerk) en het *huisnummer* (host) scheidt. |

> [!TIP] Schrijf bij elke rekenopdracht eerst bovenaan je kladblaadje het rijtje `128 | 64 | 32 | 16 | 8 | 4 | 2 | 1`. Daarmee maak je bijna nooit meer een rekenfout!

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze kleine topologie: een **Cisco 1941-router (R1)**, een **Catalyst 2960-switch (SW1)** en twee pc's (**PC1** en **PC2**). Verbind `GigabitEthernet0/0` van **R1** met `GigabitEthernet0/1` van **SW1**, **PC1** met `FastEthernet0/1` en **PC2** met `FastEthernet0/2` (met straight-through kabels).

We gebruiken dit **IP-plan** voor netwerk `192.168.10.0` (masker `255.255.255.0`):

| Apparaat | Poort | Decimaal IPv4 | Binair IPv4 (4 octetten) |
|---|---|---|---|
| **R1** | `Gig0/0` | `192.168.10.1` | `11000000.10101000.00001010.00000001` |
| **PC1** | `Fa0` | `192.168.10.25` | `11000000.10101000.00001010.00011001` |
| **PC2** | `Fa0` | `192.168.10.130` | `11000000.10101000.00001010.10000010` |
| **Masker** | alle apparaten | `255.255.255.0` | `11111111.11111111.11111111.00000000` |

> [!LET OP] Packet Tracer accepteert geen binaire adressen in de CLI of GUI. Reken altijd eerst om naar decimaal op papier en vul daarna de decimale getallen in.

### Oefening 1: Van binair naar decimaal rekenen en R1 instellen

Stel je krijgt van je docent het binaire adres voor router **R1**: `11000000.10101000.00001010.00000001`. Hoe maak je daar gewone getallen van? Je telt per octet alleen de bordjes op waar een **`1`** (schakelaar aan) onder staat:

- Octet 1 (`11000000`): `128 + 64 = 192`
- Octet 2 (`10101000`): `128 + 32 + 8 = 168`
- Octet 3 (`00001010`): `8 + 2 = 10`
- Octet 4 (`00000001`): `1`

Samen is dat dus **`192.168.10.1`**. Nu zetten we dat adres op poort `GigabitEthernet0/0` van **R1**.

**Stap 1: Stel het IP-adres en subnetmasker in op R1**

```cisco change
R1> enable
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Controleer of het adres actief is op de poort**

```cisco safe
R1# show ip interface brief
```

Je ziet nu dat `GigabitEthernet0/0` het juiste decimale adres heeft en op `up / up` staat:

```text output
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.10.1    YES manual up                    up
GigabitEthernet0/1     unassigned      YES unset  administratively down down
Vlan1                  unassigned      YES unset  administratively down down
```

***

### Oefening 2: Van decimaal naar binair rekenen voor PC1 en PC2

Andersom rekenen werkt met een aftrek-truc: begin links bij **128** en vraag *"Past dit bordje?"* Zo ja: schrijf **`1`** en trek het getal eraf. Zo nee: schrijf **`0`** en ga door naar rechts.

Voor **PC1** (`25`): `128`, `64`, `32` passen niet (`000`), `16` past (`1`, rest `9`), `8` past (`1`, rest `1`), `4` en `2` passen niet (`00`), `1` past (`1`) -> **`00011001`**.
Voor **PC2** (`130`): alleen `128` en `2` passen -> **`10000010`**.

**Stap 1: Vul de adressen in op PC1 en PC2**

Open **PC1** -> **Desktop** -> **IP Configuration** -> **Static**: IPv4 `192.168.10.25`, Subnet Mask `255.255.255.0`, Default Gateway `192.168.10.1`. Doe hetzelfde op **PC2** met IPv4 `192.168.10.130` en dezelfde mask en gateway.

**Stap 2: Test vanaf R1 of beide pc's bereikbaar zijn**

```cisco safe
R1# ping 192.168.10.25
R1# ping 192.168.10.130
```

Bij een werkende verbinding zie je uitroeptekens (`!!!!!` of `.!!!!` bij de allereerste ping):

```text output
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 192.168.10.25, timeout is 2 seconds:
.!!!!
Success rate is 80 percent (4/5), round-trip min/avg/max = 0/0/1 ms
```

***

### Oefening 3: Het subnetmasker binair lezen en controleren op R1

Waarom kunnen **R1**, **PC1** en **PC2** met elkaar praten? Kijk naar `255.255.255.0` in bits: `11111111.11111111.11111111.00000000`.

De **enen (`1`)** zijn de *straatnaam* (netwerk: `192.168.10`) en de **nullen (`0`)** het *huisnummer* (host: het laatste octet). Omdat de eerste drie octetten gelijk zijn, wonen ze in dezelfde straat.

**Stap 1: Bekijk hoe R1 dit netwerk in zijn routetabel ziet**

```cisco safe
R1# show ip route
```

Kijk onderaan naar de regels met **`C`** (Connected) en **`L`** (Local):

```text output
      192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.10.0/24 is directly connected, GigabitEthernet0/0
L        192.168.10.1/32 is directly connected, GigabitEthernet0/0
```

Zie je `/24` staan? Dat betekent niets anders dan: *"de eerste **24 schakelaars** van het subnetmasker staan op `1`"* (`8 + 8 + 8 = 24`).

**Stap 2: Bekijk ook welke apparaten R1 al heeft leren kennen**

```cisco safe
R1# show arp
```

In de ARP-tabel zie je `192.168.10.1`, `192.168.10.25` en `192.168.10.130` naast elkaar staan, allemaal op `GigabitEthernet0/0`.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even op een kladblaadje te maken voordat je naar de antwoorden kijkt.

1. Wat is de decimale waarde van het binaire octet `01000001`?
2. Zet het decimale getal `45` om naar een binair octet van 8 bits.
3. Waarom kan `192.168.300.5` nooit een geldig IPv4-adres zijn?
4. Hoeveel bits staan er op `1` in het subnetmasker `255.255.255.0`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **`65`**. Alleen de schakelaars `64` en `1` staan aan (`64 + 1 = 65`). |
| **Vraag 2** | **`00101101`**. Dat is `32 + 8 + 4 + 1 = 45`. |
| **Vraag 3** | Eén octet bestaat uit 8 bits en kan maximaal **`255`** zijn (`11111111`). Het getal `300` past niet in 8 bits. |
| **Vraag 4** | **`24` bits** (`8 + 8 + 8 = 24`). Daarom schrijven we dit masker ook kort als `/24`. |

## Wat doe je als het niet werkt?

Klopt je berekening niet of weigert Packet Tracer jouw IP-adres? Check deze top 3 fouten:

1. **Geen 8 bits per octet opgeschreven.** Voorloopnullen weglaten (`1010` i.p.v. `00001010`) zorgt voor verwarring. Vul links altijd aan tot 8 cijfers.
2. **De bordjes door elkaar gehaald.** De rij halveert altijd van links naar rechts (`128, 64, 32, 16, 8, 4, 2, 1`). Vergeet de `1` rechts niet.
3. **Routerpoort nog uit (`administratively down`).** Faalt `ping` naar PC1? Check `show ip interface brief` op R1 en zet de poort aan met `no shutdown`.

### Mini-fout-experiment: probeer octet 256 en het .0-adres op R1

Maak op **R1** bewust twee fouten zodat je ziet hoe Cisco IOS je direct waarschuwt.

**Stap 1: Probeer een getal boven 255 in te tikken**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.256 255.255.255.0
```

Cisco IOS weigert dit direct omdat `256` niet in 8 bits past:

```text output
R1(config-if)# ip address 192.168.10.256 255.255.255.0
                           ^
% Invalid input detected at '^' marker.
```

**Stap 2: Probeer het netwerkadres (alle host-bits op `0`) in te stellen**

```cisco change
R1(config-if)# ip address 192.168.10.0 255.255.255.0
```

Ook `.0` met `/24` weigert de router, want dat is de straatnaam zelf en geen huisnummer:

```text output
Bad mask /24 for address 192.168.10.0
```

Typ `end` om terug te gaan: het werkende adres `192.168.10.1` is gewoon blijven staan.

## Aftekenlijst (klaar voor het volgende onderwerp?)

Kun je alle vakjes afvinken? Dan snap je binair rekenen en IPv4-octetten!

- [ ] Ik ken de 8 lichtschakelaars uit mijn hoofd: `128 - 64 - 32 - 16 - 8 - 4 - 2 - 1`.
- [ ] Ik weet waarom een octet altijd tussen `0` en `255` ligt.
- [ ] Ik kan een binair octet omzetten naar decimaal en andersom.
- [ ] Ik heb in Packet Tracer R1, PC1 en PC2 ingesteld en gecontroleerd met `ping` en `show ip route`.
- [ ] Ik weet wat `/24` betekent en waarom `.0` en `256` geweigerd worden.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over IPv4 en subnetten: [IPv4-adressering, subnetting en VLSM](cisco-ipv4-adressering-subnetting-vlsm)
- Direct door met CIDR en subnetmaskers: [Subnetting en CIDR](subnetting-cidr)
