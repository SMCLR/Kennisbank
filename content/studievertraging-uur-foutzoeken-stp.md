---
id: studievertraging-foutzoeken-stp
title: 'Fout zoeken bij Onderwerp 9: STP: 5 kapotte netwerken repareren in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Fout zoeken
description: Repareer 5 kapotte STP-netwerken in simpele taal met een vaste 4-stappen-aanpak, echte show-commando's, voorbeelduitvoer en directe Cisco IOS-fixes.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS 15.x (PVST+ en Rapid-PVST+)
difficulty: gemiddeld
tech: [STP, RSTP, PVST+, Rapid-PVST+, PortFast, BPDU Guard, Cisco IOS, Catalyst, Packet Tracer]
tags: [stp, rstp, spanning tree, fout zoeken, troubleshooting, root bridge, portfast, bpdu guard, err-disabled, rapid-pvst, path cost, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-stp, cisco-stp-rstp-concepten-en-verkiezing, cisco-stp-troubleshooting-topology-changes, cisco-stp-portfast-bpduguard]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Een werkend netwerk nabouwen is een goed begin, maar pas als iets stuk is merk je of je **STP (Spanning Tree Protocol)** echt snapt. Het is net als bij een fiets: je begrijpt de ketting pas goed als hij er een keer afloopt.

Bij STP zie je aan de buitenkant vaak vage klachten: het netwerk is traag, een poort blijft dood, of een laptop wacht heel lang op internet. Met een paar `show`-commando's kijk je onder de motorkap van de switch en zie je direct wat er mis is.

> [!INFO] Eerst de basis van STP opfrissen? Kijk dan bij [Onderwerp 9: STP](studievertraging-oefenen-stp).

## De vaste 4-stappen-aanpak

Tik nooit zomaar commando's in als iets kapot is. Gebruik altijd deze 4 stappen:

1. **Eerst kijken:** lees de klacht en typ `show`-commando's. Je verandert nog niets.
2. **Dan denken:** vergelijk wat je ziet met hoe het hoort te zijn. Wie moet de baas (root bridge) zijn? Welke poort moet open of dicht staan?
3. **Dan één ding veranderen:** pas precies die ene fout aan. Verander niet drie dingen tegelijk.
4. **Dan opnieuw controleren:** draai het `show`-commando opnieuw en check of de klacht weg is.

> [!TIP] In Packet Tracer kun je na een STP-wijziging op **Fast Forward Time** klikken om niet op de oranje lampjes te hoeven wachten.

## 5 kapotte netwerken om te repareren

We gebruiken steeds drie Catalyst 2960-switches (**SW1**, **SW2**, **SW3**) in een driehoek met gigabit-kabels (`Gi0/1` en `Gi0/2`). **SW1** hoort de baas (root bridge) te zijn en pc's zitten op `FastEthernet`-poorten. Lees eerst de klacht en de uitvoer voordat je spiekend naar het antwoord kijkt!

### Situatie 1: De verkeerde switch is ineens de baas

**Symptoom:** Bestanden openen gaat ineens traag. Al het verkeer loopt om via de oude switch **SW3**, terwijl **SW1** met `root primary` als baas was ingesteld.

**Wat je typt op SW1:**

```cisco safe
SW1# show spanning-tree vlan 1
```

**Voorbeelduitvoer:**

```text output
VLAN0001
  Spanning tree enabled protocol rstp
  Root ID    Priority    4097
             Address     0003.9988.CCCC
             Cost        4
             Port        26(GigabitEthernet0/2)

  Bridge ID  Priority    24577  (priority 24576 sys-id-ext 1)
             Address     0001.4321.AAAA

Interface        Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- --------
Gi0/1            Desg FWD 4         128.25   P2p
Gi0/2            Root FWD 4         128.26   P2p
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Op SW3 is met de hand priority `4096` ingesteld (plus VLAN 1 is dat `4097`). SW1 heeft door `root primary` priority `24576` (`24577`). Bij STP wint het **laagste getal**, dus SW3 heeft de rol van root bridge afgepakt.

**Fix (op SW3):**

```cisco change
SW3# configure terminal
SW3(config)# no spanning-tree vlan 1 priority
SW3(config)# end
```

SW3 valt terug op de standaard `32768`. Controleer met `show spanning-tree vlan 1` op SW1 of er weer `This bridge is the root` staat.

***

### Situatie 2: De pc-poort blijft helemaal dood

**Symptoom:** Een student prikte een klein switchje in `FastEthernet0/5` van **SW3**. Meteen viel het internet weg. Ook nadat het switchje is weggehaald en alleen zijn laptop erin zit, blijft het lampje uit.

**Wat je typt op SW3:**

```cisco safe
SW3# show interfaces status
SW3# show running-config interface fastethernet0/5
```

**Voorbeelduitvoer:**

```text output
Port   Name   Status       Vlan  Duplex  Speed Type
Fa0/1         connected    1     a-full  a-100 10/100BaseTX
Fa0/5         err-disabled 1     auto    auto  10/100BaseTX
```

```text output
interface FastEthernet0/5
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable
```

> [!LET OP] Op een echte switch toont `show interfaces status err-disabled` direct de reden (`bpduguard`). In sommige Packet Tracer-versies werkt die extra filter niet; gebruik daar `show interfaces status`.

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Op `Fa0/5` staat **BPDU Guard** aan (de portier op een pc-poort). Het aangesloten switchje stuurde een STP-briefje (BPDU), waarna de portier de poort op slot zette (`err-disabled`). De kabel loshalen herstelt de poort niet vanzelf.

**Fix (op SW3, nadat het switchje weg is):**

```cisco change
SW3# configure terminal
SW3(config)# interface fastethernet0/5
SW3(config-if)# shutdown
SW3(config-if)# no shutdown
SW3(config-if)# end
```

Controleer met `show interfaces status` of `Fa0/5` weer op `connected` staat.

***

### Situatie 3: Laptop krijgt pas na 30 seconden een IP-adres

**Symptoom:** Zodra een docent zijn laptop inprikt op `FastEthernet0/2` van **SW2**, duurt het 30 seconden voordat hij internet krijgt. Soms geeft Windows eerst een DHCP-foutmelding.

**Wat je typt op SW2:**

```cisco safe
SW2# show spanning-tree interface fastethernet0/2
SW2# show running-config interface fastethernet0/2
```

**Voorbeelduitvoer (net na het inprikken):**

```text output
Vlan             Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- --------
VLAN0001         Desg LRN 19        128.2    P2p
```

```text output
interface FastEthernet0/2
 switchport mode access
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** **PortFast** ontbreekt op `Fa0/2`. De switch denkt dat er misschien een andere switch aanhangt en wacht eerst 15 seconden (`LIS`) plus 15 seconden (`LRN`) voordat verkeer door mag (`FWD`). In die 30 seconden mist de laptop het DHCP-antwoord.

**Fix (op SW2):**

```cisco change
SW2# configure terminal
SW2(config)# interface fastethernet0/2
SW2(config-if)# spanning-tree portfast
SW2(config-if)# spanning-tree bpduguard enable
SW2(config-if)# end
```

Zet **BPDU Guard** er altijd bij als bescherming. Controleer met `show spanning-tree interface fastethernet0/2`: er staat nu `Edge` en de poort springt direct op `FWD`.

***

### Situatie 4: Reservekabel duurt bijna een minuut

**Symptoom:** Je trekt de kabel tussen **SW1** en **SW2** los om de reserve-route via **SW3** te testen. In plaats van 1 tot 2 seconden blijft de ping ruim 30 seconden stil.

**Wat je typt op SW1 en SW2:**

```cisco safe
SW1# show spanning-tree vlan 1
SW2# show spanning-tree vlan 1
```

**Voorbeelduitvoer (bovenste regels):**

```text output
SW1:
VLAN0001
  Spanning tree enabled protocol rstp
  Root ID    Priority    24577
             This bridge is the root

SW2:
VLAN0001
  Spanning tree enabled protocol ieee
  Root ID    Priority    24577
             Cost        4
             Port        25(GigabitEthernet0/1)
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** **SW1** gebruikt het snelle `rstp` (**Rapid-PVST+**), maar **SW2** staat nog op `ieee` (het oude, trage **PVST+**). Spreekt één switch de oude taal, dan valt het omschakelen terug op 30 tot 50 seconden.

**Fix (op SW2, en check ook SW3):**

```cisco change
SW2# configure terminal
SW2(config)# spanning-tree mode rapid-pvst
SW2(config)# end
```

Controleer op alle switches met `show spanning-tree vlan 1` of overal `Spanning tree enabled protocol rstp` staat.

***

### Situatie 5: Verkeer neemt de omweg terwijl de directe kabel vrij is

**Symptoom:** **SW2** heeft een directe gigabit-kabel naar baas **SW1** (`Gi0/1`) en een omweg via **SW3** (`Gi0/2`). Toch stuurt SW2 al het verkeer via de omweg en staat de directe kabel op slot!

**Wat je typt op SW2:**

```cisco safe
SW2# show spanning-tree vlan 1
SW2# show running-config interface gigabitethernet0/1
```

**Voorbeelduitvoer:**

```text output
VLAN0001
  Spanning tree enabled protocol rstp
  Root ID    Priority    24577
             Cost        8
             Port        26(GigabitEthernet0/2)

Interface        Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- --------
Gi0/1            Altn BLK 100       128.25   P2p
Gi0/2            Root FWD 4         128.26   P2p
```

```text output
interface GigabitEthernet0/1
 switchport mode trunk
 spanning-tree vlan 1 cost 100
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Een gigabit-kabel heeft normaal padkost `4`, maar iemand zette met de hand `cost 100` op `Gi0/1`. STP kiest altijd de **goedkoopste** route naar de root. De omweg via SW3 kost `4 + 4 = 8`, en dat is goedkoper dan `100`. Daarom blokkeert STP de directe kabel.

**Fix (op SW2):**

```cisco change
SW2# configure terminal
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# no spanning-tree vlan 1 cost
SW2(config-if)# end
```

De kost springt terug naar `4`. Controleer met `show spanning-tree vlan 1` op SW2: `Gi0/1` wordt direct weer `Root FWD`.

## Aftekenlijst

Kun je alle vijf situaties herkennen én oplossen zonder te spieken? Vink ze dan af:

- [ ] Ik gebruik de 4-stappen-aanpak: eerst kijken, dan denken, dan één ding veranderen, dan opnieuw controleren.
- [ ] Ik herken in `show spanning-tree vlan 1` wanneer een andere switch de root bridge heeft afgepakt via een lagere priority.
- [ ] Ik weet hoe ik een `err-disabled`-poort door BPDU Guard veilig herstel met `shutdown` en `no shutdown`.
- [ ] Ik weet waarom een pc-poort zonder PortFast 30 seconden wacht en waarom ik PortFast altijd samen met BPDU Guard aanzet.
- [ ] Ik zie het verschil tussen `ieee` (traag) en `rstp` (snel) en ik weet hoe een te hoge `cost` het verkeer via een omweg stuurt.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De basis van dit onderwerp nog een keer oefenen: [Onderwerp 9: STP](studievertraging-oefenen-stp)
- Meer diepgang over STP-storingen en topology changes: [STP troubleshooting (uitgebreid)](cisco-stp-troubleshooting-topology-changes)
