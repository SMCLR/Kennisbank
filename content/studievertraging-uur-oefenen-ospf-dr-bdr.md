---
id: studievertraging-oefenen-ospf-dr-bdr
title: 'Onderwerp 26 oefenen (OSPF DR/BDR & timers): buren, verkiezing en wanneer Full niet lukt in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal hoe OSPF buren vindt met Hello- en Dead-timers, hoe de DR/BDR-verkiezing werkt met ip ospf priority en waarom buren soms niet op Full komen.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: OSPFv2 (RFC 2328) op Cisco IOS
difficulty: gemiddeld
tech: [OSPF, DR, BDR, Hello-timer, Dead-timer, Cisco IOS, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, ospf, dr, bdr, drother, ip ospf priority, hello-interval, dead-interval, neighbor states, full, 2way, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-ospf-dr-bdr-verkiezing, cisco-ospf-hello-dead-timers, cisco-ospf-neighbor-states-uitleg, cisco-show-ip-ospf-neighbor-lezen]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een klas voor waar alle leerlingen samen een plattegrond bijhouden. Als iedereen steeds apart met elke andere leerling moet praten om een wijziging door te geven, wordt het chaos. Daarom kiest de klas één **klassenvertegenwoordiger** en één **reserve**. Voortaan geeft elke leerling zijn nieuws door aan die twee, en zij zorgen dat de hele klas weer bij is.

Op een Ethernet-switch met meerdere routers (een **multi-access**-netwerk) doet **OSPF** precies dat. De routers kiezen één **DR (Designated Router)** als klassenvertegenwoordiger en één **BDR (Backup Designated Router)** als reserve. De rest is **DROther**: die deelt zijn kaart alleen volledig met de DR en BDR, niet onderling.

Om te weten wie er nog is, roept elke router om de paar seconden *"Hallo!"* (**Hello-timer**, standaard 10 s). Blijft het te lang stil (**Dead-timer**, standaard 40 s), dan verklaart de router de buur als weg. Voordat buren routes uitwisselen, doorlopen ze korte kennismakingsstappen (**neighbor states**) tot er **Full** staat.

> [!INFO] Twee routers worden alleen OSPF-buren als hun **Hello-timer**, **Dead-timer**, **subnet** en **OSPF-area** gelijk zijn. Klopt één daarvan niet, dan negeren ze elkaar.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Hello-timer** | Hoe vaak een router "Hallo!" roept om buren te vinden (Ethernet standaard: **10 s**). |
| **Dead-timer** | Hoe lang een router wacht zonder "Hallo" voordat een buur weg is (Ethernet standaard: **40 s**). |
| **DR / BDR** | De klassenvertegenwoordiger (**DR**) en zijn reserve (**BDR**) op een multi-access-segment. |
| **DROther** | Een gewone router op het segment. Wordt `FULL` met DR en BDR, maar blijft `2WAY` met andere DROthers. |
| **`ip ospf priority`** | Stemgewicht voor de verkiezing (0–255, standaard **1**). Hoogste wint; bij gelijkspel wint de hoogste **Router-ID**. Met **0** doe je nooit mee. |
| **Niet-preemptive** | Een hogere prioriteit pakt de DR-rol **niet** direct af. Pas bij een nieuwe verkiezing verandert de DR. |
| **Neighbor states** | De 7 stappen naar een buurrelatie: `Down`, `Init`, `2-Way`, `ExStart`, `Exchange`, `Loading` en `Full` (kaarten zijn gelijk). |

> [!TIP] Zie je tussen twee gewone routers `2WAY/DROTHER` staan? Dat is op een switch met meerdere routers helemaal normaal en geen storing.

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw een multi-access-netwerk met drie Cisco 2911-routers (**R1**, **R2**, **R3**) en één Catalyst 2960-switch (**SW1**):

```text safe
      R1 (Gi0/0)
          |
R2 ---- [SW1] ---- R3
(Gi0/0)          (Gi0/0)
```

Verbind `GigabitEthernet0/0` van elke router met een rechte kabel naar SW1 (`Fa0/1`, `Fa0/2`, `Fa0/3`). Op SW1 hoef je niets in te stellen. Alle routers zitten in `10.0.12.0/24` en **OSPF area 0**:

| Router | Interface | IP-adres | Masker | Router-ID |
|---|---|---|---|---|
| R1 | GigabitEthernet0/0 | `10.0.12.1` | `255.255.255.0` | `1.1.1.1` |
| R2 | GigabitEthernet0/0 | `10.0.12.2` | `255.255.255.0` | `2.2.2.2` |
| R3 | GigabitEthernet0/0 | `10.0.12.3` | `255.255.255.0` | `3.3.3.3` |

### Oefening 1: Drie routers op één switch en de eerste DR/BDR-verkiezing

We stellen eerst alle drie de routers in met standaard prioriteit `1`. Bij gelijke prioriteit wint de hoogste Router-ID.

**Stap 1: Configureer R1**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 10.0.12.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 10.0.12.0 0.0.0.255 area 0
R1(config-router)# end
```

**Stap 2: Configureer R2 en R3**

Herhaal dit op **R2** (met `hostname R2`, `10.0.12.2` en `router-id 2.2.2.2`) en op **R3** (met `hostname R3`, `10.0.12.3` en `router-id 3.3.3.3`). Klik in Packet Tracer eventueel twee keer op **Fast Forward Time** om de verkiezing te versnellen.

**Stap 3: Bekijk op R1 wie er heeft gewonnen**

```cisco safe
R1# show ip ospf neighbor
```

```text output
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/BDR        00:00:34    10.0.12.2       GigabitEthernet0/0
3.3.3.3           1   FULL/DR         00:00:38    10.0.12.3       GigabitEthernet0/0
```

R3 (`3.3.3.3`) is **DR** en R2 (`2.2.2.2`) is **BDR**. R1 is **DROTHER** en heeft met beiden de status **FULL**. De `Dead Time` telt af vanaf 40 s en springt elke 10 s weer omhoog.

> [!LET OP] Was R1 al klaar voordat R2 en R3 aanstonden? Dan is R1 misschien alvast DR geworden, omdat OSPF niet-preemptive is. In Oefening 2 sturen we de verkiezing zelf.

***

### Oefening 2: Zelf de DR aanwijzen met `ip ospf priority`

We maken **R1** de vaste klassenvertegenwoordiger (`priority 200`) en zorgen dat **R3** nooit DR of BDR wordt (`priority 0`).

**Stap 1: Pas de prioriteit aan op R1 en R3**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip ospf priority 200
R1(config-if)# end
```

```cisco change
R3# configure terminal
R3(config)# interface gigabitethernet0/0
R3(config-if)# ip ospf priority 0
R3(config-if)# end
```

Check `show ip ospf neighbor`: de prioriteit verandert, maar de DR-rol nog **niet**.

**Stap 2: Forceer een nieuwe verkiezing**

Voer dit commando uit op **R3**, **R2** en **R1** (bevestig telkens met `yes`) en klik daarna op **Fast Forward Time**:

```cisco change
R3# clear ip ospf process
Reset ALL OSPF processes? [no]: yes
```

**Stap 3: Controleer op R2**

```cisco safe
R2# show ip ospf neighbor
```

```text output
Neighbor ID     Pri   State           Dead Time   Address         Interface
1.1.1.1         200   FULL/DR         00:00:36    10.0.12.1       GigabitEthernet0/0
3.3.3.3           0   FULL/DROTHER    00:00:32    10.0.12.3       GigabitEthernet0/0
```

R1 (`Pri 200`) is nu **DR**, R2 (`Pri 1`) is **BDR** en R3 (`Pri 0`) blijft altijd **DROTHER**.

***

### Oefening 3: Hello/Dead-timers en het mini-fout-experiment

**Stap 1 (mini-fout-experiment): Verander timers op ALLEEN R1**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip ospf hello-interval 5
R1(config-if)# ip ospf dead-interval 20
R1(config-if)# end
```

Wacht 40 seconden (of klik op **Fast Forward Time**) en kijk op R1 met `show ip ospf neighbor`. De lijst is **leeg**! R1 roept elke 5 s met Dead 20, terwijl R2 en R3 nog op 10/40 staan. Ze gooien elkaars Hello's weg en komen niet meer op **FULL**.

**Stap 2: Herstel de fout op R2 en R3**

Zet dezelfde timers op **R2** én op **R3**:

```cisco change
R2# configure terminal
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip ospf hello-interval 5
R2(config-if)# ip ospf dead-interval 20
R2(config-if)# end
```

Doe precies hetzelfde op **R3**.

**Stap 3: Controleer timers en buren op R1**

```cisco safe
R1# show ip ospf interface gigabitethernet0/0
R1# show ip ospf neighbor
```

```text output
  Timer intervals configured, Hello 5, Dead 20, Wait 20, Retransmit 5
```

De buren staan weer op `FULL` en de `Dead Time` blijft nu onder de 20 seconden.

> [!LET OP] In Packet Tracer flitsen tussenstatussen zoals `Init`, `ExStart` en `Exchange` vaak zo snel voorbij dat je bijna direct `FULL` ziet.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst uit je hoofd te beantwoorden.

1. Wat zijn op Ethernet de standaardwaarden van de OSPF **Hello-timer** en **Dead-timer**?
2. Je zet op R1 `ip ospf priority 255` terwijl R3 al DR is. Waarom blijft R3 toch DR?
3. Tussen twee routers op een switch zie je `2WAY/DROTHER`. Is dat een fout?
4. Waarom verdwijnen alle buren op R1 als je alleen op R1 `ip ospf hello-interval 5` instelt?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Hello is standaard **10 seconden** en Dead is **40 seconden**. |
| **Vraag 2** | De verkiezing is **niet-preemptive**. Pas na `clear ip ospf process` (of uitval van de DR) wordt opnieuw gekozen. |
| **Vraag 3** | **Nee, dat is normaal.** Twee DROthers worden alleen `FULL` met de DR en BDR, niet met elkaar. |
| **Vraag 4** | Door een **timer-mismatch**: Hello- en Dead-timers moeten aan beide kanten gelijk zijn. |

## Wat doe je als het niet werkt?

Komen je buren niet op **FULL**? Loop deze top 3 fouten langs:

1. **Timers maar aan één kant aangepast.** Controleer met `show ip ospf interface gigabitethernet0/0` op alle routers of `Hello` en `Dead` gelijk zijn.
2. **Prioriteit gewijzigd zonder nieuwe verkiezing (of iedereen op `0`).** Gebruik `clear ip ospf process` om opnieuw te kiezen. Zet nooit *alle* routers op `priority 0`, anders komt er geen DR en blijft alles op `2WAY` hangen.
3. **Verkeerde area, subnetmasker of `passive-interface`.** Check met `show ip ospf interface` of iedereen in dezelfde area en hetzelfde subnet zit en geen `passive-interface` op de poort heeft staan.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen waarom OSPF op een switch een **DR** en **BDR** kiest (klassenvertegenwoordiger).
- [ ] Ik ken de standaard **Hello-timer** (10 s) en **Dead-timer** (40 s) en weet dat ze gelijk moeten zijn.
- [ ] Ik ken de **neighbor states** en weet dat `2WAY/DROTHER` tussen gewone routers normaal is.
- [ ] Ik heb in Packet Tracer de DR gestuurd met `ip ospf priority` en `clear ip ospf process`.
- [ ] Ik heb het mini-fout-experiment gedaan en de timer-mismatch zelf hersteld.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Verdieping over de verkiezing: [OSPF DR en BDR](cisco-ospf-dr-bdr-verkiezing)
- Meer over timers en buurstatussen: [OSPF hello- en dead-timers](cisco-ospf-hello-dead-timers) en [OSPF-buurstatussen uitgelegd](cisco-ospf-neighbor-states-uitleg)
