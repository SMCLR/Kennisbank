---
id: studievertraging-foutzoeken-statische-routes
title: 'Fout zoeken bij Onderwerp 12: Statische routes: 5 kapotte netwerken repareren in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Fout zoeken
description: Oefen het opsporen en repareren van 5 veelvoorkomende fouten met statische routes en default routes in Cisco IOS, uitgelegd in gewone taal.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco IOS (syntaxis van ip route is stabiel)
difficulty: gemiddeld
tech: [Statische routes, Default route, Routingtabel, Troubleshooting, Cisco IOS, Router, Packet Tracer]
tags: [statische route, default route, routingtabel, troubleshooting, fout zoeken, show ip route, next-hop, terugroute, routing loop, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-statische-routes, cisco-troubleshooting-statische-en-default-routes, cisco-statische-routes-default-route]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Een voorbeeld overtypen is een goed begin, maar pas als iets stuk is leer je echt hoe een router denkt. Vergelijk het met autorijden: zolang alle borden goed hangen, rijd je op de automatische piloot. Pas als een wegwijzer ontbreekt of verkeerd wijst, moet je echt op de kaart kijken.

Bij statische routes gaat er vaak iets kleins mis: één cijfer verkeerd, een terugroute vergeten of een poort die uit staat. Herken je die fouten in `show`-uitvoer, dan ben je op de toets en op stage veel sneller klaar.

In alle 5 de situaties gebruiken we het netwerkje uit [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes):

```text output
PC1 (192.168.1.10/24) ---- [Gi0/0] R1 [Gi0/1] ==== [Gi0/1] R2 [Gi0/0] ---- PC2 (192.168.2.10/24)
```

| Apparaat | Interface | IP-adres | Masker | Default gateway |
|---|---|---|---|---|
| PC1 | FastEthernet0 | `192.168.1.10` | `255.255.255.0` | `192.168.1.1` |
| R1 | Gi0/0 (LAN 1) | `192.168.1.1` | `255.255.255.0` | niet nodig |
| R1 | Gi0/1 (naar R2) | `10.0.0.1` | `255.255.255.252` | niet nodig |
| R2 | Gi0/1 (naar R1) | `10.0.0.2` | `255.255.255.252` | niet nodig |
| R2 | Gi0/0 (LAN 2) | `192.168.2.1` | `255.255.255.0` | niet nodig |
| PC2 | FastEthernet0 | `192.168.2.10` | `255.255.255.0` | `192.168.2.1` |

> [!INFO] Je kunt deze situaties uit je hoofd oplossen, maar je leert er nóg meer van als je ze in Packet Tracer zelf stukmaakt en repareert.

## De vaste 4-stappen-aanpak

Ga niet op de gok commando's typen als een ping faalt. Gebruik altijd deze vier stappen:

1. **Eerst kijken:** lees feiten uit met `show`-commando's (zoals `show ip route` en `show ip interface brief`). Verander nog niets.
2. **Dan denken:** vergelijk de uitvoer met het IP-plan. Welke wegwijzer ontbreekt, wijst verkeerd of is weggevallen?
3. **Dan één ding veranderen:** repareer precies die ene fout. Niet vijf dingen tegelijk, anders weet je niet wat hielp.
4. **Dan opnieuw controleren:** check opnieuw met `show ip route` en test met `ping`.

> [!LET OP] In sommige oudere versies van Packet Tracer werkt de pipe `|` bij `show running-config | include ip route` beperkt. Zie je niets, typ dan `show running-config` en scroll met de spatiebalk naar de regels met `ip route`.

***

## 5 kapotte situaties om op te lossen

Lees bij elke situatie eerst het symptoom en bekijk de uitvoer. Probeer zelf de oorzaak én de oplossing te bedenken voordat je het antwoord leest.

### Situatie 1: De ping blijft stil (`Request timed out`)

**Symptoom:** Een gebruiker op PC1 (`192.168.1.10`) probeert PC2 (`192.168.2.10`) te pingen. Hij krijgt vier keer `Request timed out`. PC1 kan wél zijn eigen router R1 (`192.168.1.1`) pingen, en PC2 kan R2 (`192.168.2.1`) pingen.

**Wat je typt om te kijken:**

```cisco safe
R1# show ip route static
R2# show ip route
```

**Uitvoer op R1:**

```text output
S    192.168.2.0/24 [1/0] via 10.0.0.2
```

**Uitvoer op R2:**

```text output
Gateway of last resort is not set

     10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C       10.0.0.0/30 is directly connected, GigabitEthernet0/1
L       10.0.0.2/32 is directly connected, GigabitEthernet0/1
     192.168.2.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.2.0/24 is directly connected, GigabitEthernet0/0
L       192.168.2.1/32 is directly connected, GigabitEthernet0/0
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De **terugroute** op R2 ontbreekt. R1 heeft wel een wegwijzer (`S`) naar `192.168.2.0/24`, dus de ping komt bij PC2 aan. Maar als PC2 antwoordt naar `192.168.1.10`, kent R2 dat netwerk niet en gooit het antwoord weg.

**Oplossing op R2:**

```cisco change
R2# configure terminal
R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.0.1
R2(config)# end
```

Check daarna op R2 met `show ip route static` en ping opnieuw vanaf PC1.

***

### Situatie 2: De route is wel getypt, maar staat niet in de routingtabel

**Symptoom:** PC1 pingt `192.168.2.10` en krijgt meteen `Reply from 192.168.1.1: Destination host unreachable`. De leerling zegt: *"Ik heb de statische route op R1 echt ingetikt, maar R1 doet er niets mee!"*

**Wat je typt om te kijken:**

```cisco safe
R1# show running-config | include ip route
R1# show ip route
```

**Uitvoer van `show running-config | include ip route` op R1:**

```text output
ip route 192.168.2.0 255.255.255.0 10.0.0.9
```

**Uitvoer van `show ip route` op R1:**

```text output
Gateway of last resort is not set

     10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C       10.0.0.0/30 is directly connected, GigabitEthernet0/1
L       10.0.0.1/32 is directly connected, GigabitEthernet0/1
     192.168.1.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.1.0/24 is directly connected, GigabitEthernet0/0
L       192.168.1.1/32 is directly connected, GigabitEthernet0/0
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Een **typefout in de next-hop**. Er staat `10.0.0.9`, terwijl het netwerk tussen R1 en R2 `10.0.0.0/30` is (alleen `10.0.0.1` en `10.0.0.2`). R1 kan `10.0.0.9` niet bereiken en zet een onbereikbare route niet in zijn routingtabel.

**Oplossing op R1 (eerst de foute regel weg, dan de goede erin):**

```cisco change
R1# configure terminal
R1(config)# no ip route 192.168.2.0 255.255.255.0 10.0.0.9
R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.0.2
R1(config)# end
```

> [!TIP] Haal een foute route altijd eerst weg met `no ip route ...`, anders blijft er rommel in je configuratie hangen.

***

### Situatie 3: De route is ineens verdwenen zonder dat iemand routes aanpaste

**Symptoom:** Gisteren werkte alles nog. Vandaag krijgt PC1 bij een ping naar `192.168.2.10` weer `Destination host unreachable` vanaf `192.168.1.1`. In `show running-config` staat de route `ip route 192.168.2.0 255.255.255.0 10.0.0.2` nog gewoon goed.

**Wat je typt om te kijken:**

```cisco safe
R1# show ip route static
R1# show ip interface brief
```

**Uitvoer op R1:**

```text output
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.1.1     YES manual up                    up
GigabitEthernet0/1     10.0.0.1        YES manual administratively down down
Vlan1                  unassigned      YES unset  administratively down down
```

(Bij `show ip route static` verschijnt helemaal niets.)

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De uitgaande poort `GigabitEthernet0/1` op R1 staat **uit** (`administratively down`). De deur naar de snelweg zit op slot. Omdat R1 niet bij `10.0.0.2` kan komen, haalt hij de statische route vanzelf weg.

**Oplossing op R1:**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/1
R1(config-if)# no shutdown
R1(config-if)# end
```

Zodra `GigabitEthernet0/1` weer `up / up` is, zet R1 de statische route automatisch terug in `show ip route`.

***

### Situatie 4: Het pakketje pingpongt eindeloos tussen R1 en R2

**Symptoom:** Iemand op PC1 test een onbekend adres (`ping 8.8.8.8`) en daarna `tracert 8.8.8.8`. In plaats van één duidelijke foutmelding zie je het pakketje tientallen keren heen en weer stuiteren tussen `10.0.0.2` en `10.0.0.1` tot het uiteindelijk stopt.

**Wat je typt om te kijken:**

```cisco safe
R1# show ip route static
R2# show ip route static
```

**Uitvoer op R1:**

```text output
S*   0.0.0.0/0 [1/0] via 10.0.0.2
```

**Uitvoer op R2:**

```text output
S*   0.0.0.0/0 [1/0] via 10.0.0.1
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Een **routing loop** (oneindige lus). Zowel R1 als R2 heeft een default route (`S* 0.0.0.0/0`) die naar de ander wijst. R1 stuurt `8.8.8.8` naar R2, en R2 stuurt het direct weer terug, totdat de TTL-teller op 0 staat.

**Oplossing op R2 (vervang de default route naar R1 door een gerichte route naar LAN 1):**

```cisco change
R2# configure terminal
R2(config)# no ip route 0.0.0.0 0.0.0.0 10.0.0.1
R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.0.1
R2(config)# end
```

Nu stuurt R2 alleen `192.168.1.0/24` terug naar R1 en gooit hij onbekende adressen netjes weg.

***

### Situatie 5: Er staat wel een `S` in de routingtabel, maar pingen lukt toch niet

**Symptoom:** PC1 pingt `192.168.2.10` en krijgt `Reply from 192.168.1.1: Destination host unreachable`. De leerling kijkt op R1, ziet een `S` in `show ip route` staan en snapt er niets meer van. Op R2 staat de terugroute naar `192.168.1.0/24` wel goed.

**Wat je typt om te kijken:**

```cisco safe
R1# show ip route static
```

**Uitvoer op R1:**

```text output
S    192.168.20.0/24 [1/0] via 10.0.0.2
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Een **typefout in het doelnetwerk**. Het bord op R1 wijst naar `192.168.20.0/24` in plaats van `192.168.2.0/24`. Omdat `10.0.0.2` wel bereikbaar is, verschijnt de `S` gewoon in `show ip route`, maar hij past niet op `192.168.2.10`.

**Oplossing op R1:**

```cisco change
R1# configure terminal
R1(config)# no ip route 192.168.20.0 255.255.255.0 10.0.0.2
R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.0.2
R1(config)# end
```

Check met `show ip route static` of er nu `192.168.2.0/24` staat en ping opnieuw vanaf PC1.

***

## Aftekenlijst

Kun je deze vijf punten zelf uitvoeren zonder te spieken? Dan kun je de meest voorkomende fouten bij statische routes zelfstandig oplossen!

- [ ] Ik werk altijd volgens de 4 stappen: eerst kijken, dan denken, dan één ding veranderen, dan opnieuw controleren.
- [ ] Ik herken een ontbrekende terugroute wanneer een ping `Request timed out` geeft en controleer de routingtabel van **beide** routers.
- [ ] Ik weet waarom een statische route verdwijnt uit `show ip route` als de next-hop niet klopt of de uitgaande interface op `administratively down` staat.
- [ ] Ik herken een routing loop tussen twee default routes en kan die oplossen met een specifieke `ip route`.
- [ ] Ik controleer bij een `S`-route altijd precies of het doelnetwerk en masker overeenkomen met het IP-plan, en ik verwijder foute regels met `no ip route ...`.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De basis van dit onderwerp nog eens rustig herhalen: [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes)
- Extra verdieping voor gevorderden (zoals floating static en CDP): [Troubleshooting van statische en default routes](cisco-troubleshooting-statische-en-default-routes)
