---
id: studievertraging-foutzoeken-inter-vlan
title: "Fout zoeken bij Onderwerp 11: Inter-VLAN routing (router-on-a-stick): 5 kapotte netwerken repareren in Jip-en-Janneke taal"
category: studievertraging-uur
subcategory: Fout zoeken
description: Leer in makkelijke taal hoe je 5 veelgemaakte fouten bij inter-VLAN routing (router-on-a-stick) opspoort en repareert met een vaste 4-stappen-aanpak.
kind: procedure
platform: Cisco IOS op routers, Catalyst 2960-switches en Packet Tracer
version: Cisco IOS 15.x
difficulty: gemiddeld
tech: [Inter-VLAN, Router-on-a-stick, Subinterface, 802.1Q, VLAN, Trunk, Cisco IOS, Packet Tracer]
tags: [inter-vlan, router on a stick, subinterface, encapsulation dot1q, trunk, default gateway, troubleshooting, fout zoeken, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-inter-vlan, cisco-inter-vlan-routing-troubleshooting, cisco-inter-vlan-routing-vergelijking]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Een netwerk nabouwen uit een lijstje lukt vaak wel. Op je toets en op stage krijg je meestal een netwerk dat **niet werkt**, met de vraag: "Fix het maar."

Door kapotte netwerken te repareren snap je pas echt hoe **inter-VLAN routing** werkt. Je onthoudt alle onderdelen: de lokalen (VLAN's), de gang met briefjes met stempels (de trunk) en de conciërge met eigen deurtjes (de router met subinterfaces).

De **5 kapotte situaties** gebruiken allemaal het netwerk uit [Onderwerp 11: Inter-VLAN routing (router-on-a-stick)](studievertraging-oefenen-inter-vlan):

- **PC1** (`192.168.10.10/24`, gw `192.168.10.1`) op **SW1 `Fa0/1`** in **VLAN 10** (`DOCENTEN`).
- **PC2** (`192.168.20.10/24`, gw `192.168.20.1`) op **SW1 `Fa0/2`** in **VLAN 20** (`STUDENTEN`).
- **SW1 `Gi0/1`** via één trunk naar **R1 `Gi0/0`** (`Gi0/0.10` = `192.168.10.1`, `Gi0/0.20` = `192.168.20.1`).

> [!TIP] Probeer bij elke situatie eerst zelf de oorzaak te vinden. Kijk pas daarna bij het antwoord!

## De vaste 4-stappen-aanpak

Gok nooit zomaar commando's. Werk altijd rustig met deze 4 stappen:

1. **Eerst kijken:** check met `ping` wat werkt en bekijk de instellingen met `show`-commando's.
2. **Dan denken:** vergelijk de uitvoer met hoe het *hoort* te staan. Zo vind je de echte oorzaak.
3. **Dan één ding veranderen:** pas alleen die ene fout aan. Verander niet vijf dingen tegelijk.
4. **Dan opnieuw controleren:** herhaal je `show`-commando en test opnieuw met `ping`.

> [!INFO] Ping bij router-on-a-stick altijd eerst je eigen gateway (`192.168.10.1`), daarna pas de pc in het andere VLAN (`192.168.20.10`). Zo zie je meteen aan welke kant de fout zit.

## 5 kapotte netwerken om te repareren

### Situatie 1: Geen enkele pc bereikt de conciërge

**Symptoom:** PC1 krijgt `Request timed out.` naar zijn gateway `192.168.10.1`. PC2 krijgt hetzelfde naar `192.168.20.1`. Het lampje op R1 brandt rood.

**Kijken op R1:**

```cisco safe
R1# show ip interface brief
```

**Uitvoer:**

```text output
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     unassigned      YES unset  administratively down down
GigabitEthernet0/0.10  192.168.10.1    YES manual administratively down down
GigabitEthernet0/0.20  192.168.20.1    YES manual administratively down down
```

Kijk goed naar de kolom `Status`. Wat valt je op?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De fysieke poort `GigabitEthernet0/0` staat uit (`administratively down`). Zolang de hoofddeur dicht is, blijven de deurtjes eronder (`Gi0/0.10` en `Gi0/0.20`) ook dicht. Iemand vergat `no shutdown`.

**De fix op R1:**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# no shutdown
R1(config-if)# end
```

**Opnieuw controleren:** Typ `show ip interface brief` op R1. Alle drie de poorten staan nu `up/up`. Test met `ping` vanaf PC1 naar `192.168.20.10`.

***

### Situatie 2: De router staat aan, maar er komt niets binnen

**Symptoom:** Beide pc's bereiken hun eigen gateway niet. Op R1 staan `Gi0/0.10` en `Gi0/0.20` wel netjes op `up/up`.

**Kijken op SW1:**

```cisco safe
SW1# show interfaces trunk
SW1# show interfaces gigabitethernet0/1 switchport
```

**Uitvoer:**

```text output
SW1# show interfaces trunk

SW1# show interfaces gigabitethernet0/1 switchport
Name: Gi0/1
Switchport: Enabled
Administrative Mode: dynamic auto
Operational Mode: static access
Access Mode VLAN: 1 (default)
```

Zie je waarom `show interfaces trunk` helemaal leeg blijft?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Poort `Gi0/1` naar de router is geen **trunk**, maar een **access-poort** in VLAN 1 (`Operational Mode: static access`). Een router spreekt geen trunk af met DTP, dus `dynamic auto` blijft op access staan. Zonder trunk gaan er geen VLAN-stempels (802.1Q-tags) naar R1.

**De fix op SW1:**

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# end
```

**Opnieuw controleren:** Typ `show interfaces trunk` op SW1 (`Gi0/1` staat nu op `trunking`) en test met `ping 192.168.20.10` vanaf PC1.

***

### Situatie 3: Lokaal 10 werkt prima, maar lokaal 20 is onbereikbaar

**Symptoom:** PC1 pingt zijn gateway `192.168.10.1` prima, maar bereikt PC2 (`192.168.20.10`) niet. PC2 kan zelfs zijn eigen gateway `192.168.20.1` niet pingen. Op R1 staat alles `up/up`.

**Kijken op SW1 en R1:**

```cisco safe
SW1# show vlan brief
R1# show running-config interface gigabitethernet0/0.20
```

**Uitvoer:**

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/3, Fa0/4, Fa0/5, Fa0/6
10   DOCENTEN                         active    Fa0/1
20   STUDENTEN                        active    Fa0/2
```

```text output
interface GigabitEthernet0/0.20
 encapsulation dot1Q 200
 ip address 192.168.20.1 255.255.255.0
```

Vergelijk het VLAN-nummer op de switch met het nummer op de router. Waar zit het verschil?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Typfout op `Gi0/0.20`: er staat `encapsulation dot1Q 200` in plaats van `20`. Het getal na de punt (`.20`) is alleen een naam; de router kijkt naar het nummer achter `dot1Q`. De switch plakt stempel `20`, maar de conciërge wacht op stempel `200`.

**De fix op R1:**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0.20
R1(config-subif)# encapsulation dot1q 20
R1(config-subif)# end
```

> [!LET OP] In Packet Tracer overschrijft `encapsulation dot1q 20` meestal direct het oude nummer. Geeft jouw router toch een melding? Typ dan eerst `no encapsulation dot1q 200` en daarna `encapsulation dot1q 20`.

**Opnieuw controleren:** Check met `show running-config interface gigabitethernet0/0.20` of er `dot1Q 20` staat en ping vanaf PC2 naar `192.168.10.10`.

***

### Situatie 4: De slagboom op de trunk houdt VLAN 20 tegen

**Symptoom:** PC1 bereikt `192.168.10.1`, maar PC2 bereikt `192.168.20.1` niet. Op R1 kloppen alle subinterfaces (`dot1Q 10` en `20`) en alles staat `up/up`.

**Kijken op SW1:**

```cisco safe
SW1# show interfaces trunk
```

**Uitvoer:**

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      1

Port        Vlans allowed on trunk
Gi0/1       10

Port        Vlans allowed and active in management domain
Gi0/1       10
```

De trunk staat netjes op `trunking`, maar kijk eens goed naar de lijst met toegestane VLAN's!

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De trunk op `Gi0/1` laat alleen **VLAN 10** door (`Vlans allowed on trunk: 10`). Iemand vergat VLAN 20 toe te voegen. De slagboom op de gang houdt alle briefjes van VLAN 20 tegen.

**De fix op SW1:**

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport trunk allowed vlan add 20
SW1(config-if)# end
```

> [!LET OP] Vergeet het woordje **`add`** niet! Zonder `add` vervang je de hele lijst en gooi je VLAN 10 eruit.

**Opnieuw controleren:** Check met `show interfaces trunk` of `10,20` nu toegestaan zijn en ping vanaf PC2 naar `192.168.10.10`.

***

### Situatie 5: Router en trunk kloppen, maar PC2 zit in het verkeerde lokaal

**Symptoom:** PC1 pingt zijn eigen gateway `192.168.10.1` én de gateway van PC2 (`192.168.20.1`)! R1 routeert dus prima. Toch bereikt PC1 PC2 (`192.168.20.10`) niet, en PC2 bereikt `192.168.20.1` ook niet.

**Kijken op SW1:**

```cisco safe
SW1# show vlan brief
```

**Uitvoer:**

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/2, Fa0/3, Fa0/4, Fa0/5
10   DOCENTEN                         active    Fa0/1
20   STUDENTEN                        active
```

Kijk naar de kolom `Ports` achter VLAN 1 en VLAN 20. Waar zit PC2 (`Fa0/2`)?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Poort `Fa0/2` (PC2) zit nog in **VLAN 1 (`default`)** in plaats van **VLAN 20 (`STUDENTEN`)**. PC2 heeft het IP-adres van lokaal 20, maar zit nog in het verkeerde lokaal. Zijn briefjes krijgen geen stempel van VLAN 20.

**De fix op SW1:**

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/2
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 20
SW1(config-if)# end
```

**Opnieuw controleren:** Check met `show vlan brief` of `Fa0/2` nu bij `20 STUDENTEN` staat. Wacht in Packet Tracer tot het bolletje groen is (of klik **Fast Forward Time**) en ping naar `192.168.20.10`.

> [!TIP] Klopt alles op de switch en router, maar werkt `ping` nog niet? Check met `ipconfig` op de pc of de **Default Gateway** klopt (`192.168.10.1` op PC1 en `192.168.20.1` op PC2).

## Aftekenlijst

Vink af wat je nu zelfstandig kunt:

- [ ] Ik werk met de 4 stappen: kijken, denken, één ding veranderen, opnieuw controleren.
- [ ] Ik herken met `show ip interface brief` een uitgeschakelde fysieke routerpoort (`administratively down`).
- [ ] Ik check met `show interfaces trunk` of de trunk actief is en alle VLAN's toelaat.
- [ ] Ik vind met `show running-config interface` een verkeerde `encapsulation dot1q`-waarde.
- [ ] Ik controleer met `show vlan brief` of elke pc-poort in het juiste VLAN zit.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De uitleg en basisoefening nog eens bekijken: [Onderwerp 11: Inter-VLAN routing (router-on-a-stick)](studievertraging-oefenen-inter-vlan)
- Uitgebreid diagnosepad (ook voor Layer 3-switches met SVI's): [Cisco inter-VLAN routing troubleshooting](cisco-inter-vlan-routing-troubleshooting)
