---
id: studievertraging-oefenen-native-vlan-dtp
title: Onderwerp 21 oefenen (Native VLAN en DTP): Trunks dichttimmeren zonder VLAN hopping in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Switching
description: Leer in simpele taal hoe DTP en het native VLAN werken, hoe je switchport nonegotiate instelt, een CDP native VLAN mismatch oplost en VLAN hopping voorkomt.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: IEEE 802.1Q en Cisco DTP (Catalyst 2960)
difficulty: gemiddeld
tech: [DTP, Native VLAN, 802.1Q, Trunk, CDP, Cisco IOS, Catalyst, Packet Tracer]
tags: [studievertraging, jip en janneke, oefenen, dtp, native vlan, switchport nonegotiate, native vlan mismatch, cdp, vlan hopping, trunk]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-access-trunking, cisco-vlans-8021q-en-dtp-matrix, cisco-native-vlan-mismatch-troubleshooting, cisco-switch-beveiliging-l2-aanvallen]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een druk kruispunt voor met aan beide kanten een verkeersregelaar. Alle pakketjes die over de hoofdweg (de **trunk**) rijden, hebben een gekleurd label met hun wijknummer (het VLAN). Alleen één soort pakketje heeft **geen label**: dat is het **native VLAN**.

De twee verkeersregelaars moeten daar dezelfde taal over spreken. Spreekt de ene Nederlands ("geen label = wijk 99") en de andere Engels ("geen label = wijk 1"), dan ontstaan er twee talen op een kruispunt. Pakketjes zonder label belanden in de verkeerde wijk! Dat heet een **native VLAN mismatch**. Gelukkig waarschuwt **CDP** je meteen met een melding op je scherm.

Cisco-switches praten standaard ook via **DTP (Dynamic Trunking Protocol)**. Daarmee overleggen ze zelf of een kabel een gewone toegangspoort (**access**) of een **trunk** wordt. Handig, maar onveilig: een aanvaller kan doen alsof hij een switch is, een trunk openen en in andere VLAN's gluren (**VLAN hopping**). Daarom zetten we DTP uit met `switchport nonegotiate` en kiezen we een eigen, leeg native VLAN.

> [!INFO] Standaard gebruikt een Cisco-trunk **VLAN 1** als native VLAN en staat **DTP** aan. Voor een veilig netwerk pas je beide aan.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **DTP** | Cisco-protocol waarmee twee switches zelf onderhandelen of een poort een trunk wordt. |
| **`dynamic auto` / `desirable`** | De automatische DTP-standen. `auto` wacht af; `desirable` vraagt actief om een trunk. Twee keer `auto` wordt géén trunk. |
| **`switchport nonegotiate`** | Zet DTP helemaal uit op een poort. De switch onderhandelt niet meer. |
| **Native VLAN** | Het ene VLAN op een 802.1Q-trunk waarvan pakketjes **zonder label (untagged)** over de kabel gaan (standaard VLAN 1). |
| **Native VLAN mismatch** | Beide kanten van een trunk hebben een ander native VLAN ingesteld, waardoor verkeer in het verkeerde VLAN lekt. |
| **CDP-melding** | Automatische waarschuwing (`%CDP-4-NATIVE_VLAN_MISMATCH`) met jouw native VLAN en dat van de buur-switch. |
| **VLAN hopping** | Vanuit je eigen VLAN ongewenst naar een ander VLAN springen, via DTP (switch spoofing) of via het native VLAN (double tagging). |

> [!TIP] Eerst nog even herhalen hoe access- en trunk-poorten werken? Kijk bij [Onderwerp 4: Access en Trunking](studievertraging-oefenen-access-trunking).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze opstelling:

- Twee Catalyst 2960-switches: **SW1** en **SW2**, verbonden via `GigabitEthernet0/1` <-> `GigabitEthernet0/1`.
- **PC1** op SW1 `FastEthernet0/1` en **PC2** op SW2 `FastEthernet0/1`.

| Apparaat | Poort | VLAN | IP-adres | Subnetmasker |
|---|---|---|---|---|
| **PC1** | SW1 `Fa0/1` | VLAN 10 (`WERKPLEK`) | `192.168.10.11` | `255.255.255.0` |
| **PC2** | SW2 `Fa0/1` | VLAN 10 (`WERKPLEK`) | `192.168.10.12` | `255.255.255.0` |
| **Trunk** | SW1 `Gi0/1` <-> SW2 `Gi0/1` | Native VLAN 99 (`NATIVE-LEEG`) | n.v.t. | n.v.t. |

Stel eerst de IP-adressen in op PC1 en PC2.

### Oefening 1: DTP bekijken en de trunk vastzetten met `switchport nonegotiate`

**Stap 1: Kijk wat DTP standaard doet op SW1**

```cisco safe
SW1> enable
SW1# show interfaces gigabitethernet0/1 switchport
```

Je ziet `Administrative Mode: dynamic auto` en `Negotiation of Trunking: On`. Omdat SW2 ook op `dynamic auto` staat, wordt de kabel vanzelf nog géén trunk.

**Stap 2: Maak de VLAN's, zet PC1 in VLAN 10 en zet DTP uit op de trunk (SW1)**

```cisco change
SW1# configure terminal
SW1(config)# vlan 10
SW1(config-vlan)# name WERKPLEK
SW1(config-vlan)# vlan 99
SW1(config-vlan)# name NATIVE-LEEG
SW1(config-vlan)# exit
SW1(config)# interface fastethernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# exit
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport nonegotiate
SW1(config-if)# end
```

Herhaal precies deze stappen op **SW2** (zodat PC2 ook in VLAN 10 zit en `Gi0/1` op SW2 ook een vaste trunk zonder DTP is).

**Stap 3: Controleer op SW1 of DTP uitstaat**

```cisco safe
SW1# show interfaces gigabitethernet0/1 switchport
```

```text output
Name: Gig0/1
Administrative Mode: trunk
Operational Mode: trunk
Negotiation of Trunking: Off
Trunking Native Mode VLAN: 1 (default)
```

`Negotiation of Trunking: Off` betekent dat DTP uitstaat. Test op PC1 of `ping 192.168.10.12` werkt.

***

### Oefening 2: Native VLAN verplaatsen naar VLAN 99

VLAN 1 laten staan als native VLAN is onveilig. We zetten beide kanten van de trunk over op ons lege **VLAN 99**.

**Stap 1: Pas het native VLAN aan op SW1 én SW2**

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,99
SW1(config-if)# end
```

Voer exact dezelfde commando's direct daarna uit op **SW2** (`interface gigabitethernet0/1`).

**Stap 2: Controleer met `show interfaces trunk`**

```cisco safe
SW1# show interfaces trunk
```

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gig0/1      on           802.1q         trunking      99

Port        Vlans allowed on trunk
Gig0/1      10,99
```

`Mode: on` en `Native vlan: 99` kloppen op beide switches. De ping van PC1 naar PC2 blijft gewoon werken.

***

### Oefening 3: VLAN hopping stoppen en vrije poorten dichtzetten

Zo voorkom je de twee vormen van **VLAN hopping**:

- **Switch spoofing:** Een aanvaller doet via DTP alsof hij een switch is en krijgt een trunk. Oplossing: zet trunks vast met `switchport nonegotiate` en gebruikerspoorten op `switchport mode access`.
- **Double tagging:** Een aanvaller in het native VLAN plakt twee labels op een pakket. De eerste switch haalt het buitenste label weg en stuurt het pakket door naar een ander VLAN. Oplossing: zet **nooit** pc's in het native VLAN (VLAN 99 blijft leeg).

**Stap 1: Parkeer ongebruikte poorten op SW1 en schakel ze uit**

```cisco change
SW1# configure terminal
SW1(config)# vlan 999
SW1(config-vlan)# name PARKEER
SW1(config-vlan)# exit
SW1(config)# interface range fastethernet0/2 - 24
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 999
SW1(config-if-range)# shutdown
SW1(config-if-range)# end
```

Controleer met `show vlan brief` op SW1 dat `Fa0/2` t/m `Fa0/24` in VLAN 999 staan.

> [!LET OP] In Packet Tracer kun je met een gewone pc geen echte double-tagging-aanval uitvoeren. De verdediging (DTP uit, eigen leeg native VLAN en ongebruikte poorten op `shutdown`) kun je wel volledig oefenen en testen.

## Mini-fout-experiment: Maak zelf een native VLAN mismatch

Zet op **SW2** expres een ander native VLAN (`88`) terwijl SW1 op `99` blijft staan:

```cisco change
SW2# configure terminal
SW2(config)# vlan 88
SW2(config-vlan)# name FOUT-TEST
SW2(config-vlan)# exit
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# switchport trunk native vlan 88
SW2(config-if)# end
```

Wacht 10 tot 60 seconden (of klik op **Fast Forward Time** in Packet Tracer). Op de console van SW1 verschijnt de CDP-melding:

```text output
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet0/1 (99), with SW2 GigabitEthernet0/1 (88).
```

Het eerste getal (`99`) is jouw eigen native VLAN, het tweede (`88`) is dat van buurman SW2. Herstel SW2 daarna weer met `switchport trunk native vlan 99` op `Gi0/1` en check met `show interfaces trunk`.

## Kleine testvragen (check of je het snapt)

1. Wat gebeurt er als beide kanten van een kabel op `dynamic auto` staan?
2. Wat doet het commando `switchport nonegotiate`?
3. Je ziet op SW1: `Native VLAN mismatch discovered on GigabitEthernet0/1 (99), with SW2 GigabitEthernet0/1 (1)`. Welke switch staat nog op de standaardinstelling?
4. Waarom zet je liever geen pc's in het native VLAN van een trunk?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Er ontstaat **geen trunk**. Beide switches wachten op elkaar. |
| **Vraag 2** | Het zet **DTP uit**, zodat de poort niet meer onderhandelt over trunks. |
| **Vraag 3** | **SW2**, want VLAN 1 is het standaard native VLAN op Cisco-switches. |
| **Vraag 4** | Om **VLAN hopping** (double tagging) en het lekken van ongetagd verkeer te voorkomen. |

## Wat doe je als het niet werkt?

1. **Native VLAN maar aan één kant gewijzigd.** De CDP-melding blijft terugkomen tot beide switches hetzelfde getal tonen bij `show interfaces trunk`.
2. **`switchport nonegotiate` wordt geweigerd.** De poort staat dan nog op `dynamic auto` of `dynamic desirable`. Stel eerst `switchport mode trunk` of `switchport mode access` in.
3. **VLAN vergeten toe te staan of aan te maken.** Controleer bij `switchport trunk allowed vlan` dat zowel VLAN 10 als VLAN 99 erin staan en check met `show vlan brief`.

> [!TIP] Zie je de CDP-melding niet meteen in Packet Tracer? Klik een paar keer op **Fast Forward Time** onderin het scherm.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen wat het native VLAN is en waarom een mismatch fout gaat.
- [ ] Ik weet wat DTP doet en hoe ik een trunk vastzet met `switchport nonegotiate`.
- [ ] Ik heb in Packet Tracer VLAN 99 als native VLAN ingesteld en gecontroleerd met `show interfaces trunk`.
- [ ] Ik kan VLAN hopping (switch spoofing en double tagging) in gewone taal uitleggen.
- [ ] Ik heb een native VLAN mismatch opgewekt, de CDP-melding gelezen en de fout hersteld.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Alle DTP-combinaties in één schema: [VLAN's, 802.1Q en DTP-matrix](cisco-vlans-8021q-en-dtp-matrix)
- Meer over mismatches oplossen: [Cisco native VLAN mismatch oplossen](cisco-native-vlan-mismatch-troubleshooting)
- Meer over Layer 2-beveiliging: [Switch-beveiliging en L2-aanvallen](cisco-switch-beveiliging-l2-aanvallen)
