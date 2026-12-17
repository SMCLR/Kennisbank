---
id: studievertraging-oefenen-inter-vlan
title: Onderwerp 11 oefenen (Inter-VLAN routing): VLAN's laten praten met router-on-a-stick in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal waarom VLAN's niet met elkaar kunnen praten zonder router en hoe je dat oplost met router-on-a-stick, subinterfaces en een trunk naar de switch.
kind: procedure
platform: Cisco IOS op routers, Catalyst 2960-switches en Packet Tracer
version: Cisco IOS 15.x
difficulty: gemiddeld
tech: [Inter-VLAN, Router-on-a-stick, Subinterface, 802.1Q, VLAN, Trunk, Cisco IOS, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, inter-vlan, router on a stick, roas, subinterface, encapsulation dot1q, default gateway, trunk, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-vlan, studievertraging-oefenen-access-trunking, cisco-inter-vlan-routing-vergelijking]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je school twee klaslokalen heeft: **lokaal 10** (Docenten) en **lokaal 20** (Studenten). De deuren zijn dicht. Een leerling uit lokaal 10 kan dus niet zomaar een briefje aan een leerling in lokaal 20 geven. Zo werken **VLAN's** ook: ze zijn gescheiden lokalen. Een pc in VLAN 10 kan een pc in VLAN 20 niet bereiken, ook al hangen ze aan dezelfde switch.

Wat heb je nodig? Een **conciërge**. Dat is de **router**. Hij staat in de gang en neemt het briefje aan uit lokaal 10. Dan loopt hij ermee naar lokaal 20. Elk lokaal heeft een eigen deurtje naar de gang. Zo'n deurtje heet een **subinterface**. Er is maar één gang (één kabel tussen router en switch). Dat noemen we **router-on-a-stick**: de router hangt als een "stokje" aan één trunk-kabel.

Elke pc kent het deurtje van zijn eigen lokaal. Dat adres is zijn **default gateway**. Wil een pc iets sturen naar een ander lokaal? Dan geeft hij het briefje altijd eerst aan de conciërge.

> [!INFO] Router-on-a-stick gebruikt **één** fysieke kabel (een trunk) met daarin **meerdere** VLAN's. De router maakt per VLAN een eigen logisch deurtje (subinterface). Meer over de andere methodes lees je in [Inter-VLAN routing vergelijking](cisco-inter-vlan-routing-vergelijking).

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Inter-VLAN routing** | Verkeer sturen van het ene VLAN naar het andere VLAN. Dat kan alleen met een router (of een Layer 3-switch). |
| **Router-on-a-stick** | Eén router met één kabel naar de switch. Over die kabel gaan alle VLAN's. |
| **Subinterface** | Een logisch deurtje op de routerpoort. Je maakt er één per VLAN, bijvoorbeeld `GigabitEthernet0/0.10` voor VLAN 10. |
| **`encapsulation dot1q 10`** | Zegt tegen het deurtje: "Jij pakt alleen briefjes met stempel VLAN 10." Het nummer moet kloppen met het VLAN. |
| **Default gateway** | Het adres van de conciërge in jouw lokaal. Dat is het IP-adres van de subinterface. |
| **Trunk** | Eén kabel waar de briefjes van meerdere VLAN's samen overheen gaan, elk met een VLAN-stempel. |

> [!TIP] Twijfel je nog over VLAN's of trunks? Kijk dan eerst terug bij [Onderwerp 4: Access en Trunking](studievertraging-oefenen-access-trunking).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet neer: één router (**R1**, bijvoorbeeld een 2911), één switch **Catalyst 2960** (**SW1**) en twee pc's (**PC1** en **PC2**). Verbind ze met rechte kabels (copper straight-through) zo:

```text
PC1 ---- Fa0/1 [SW1] Gi0/1 ======trunk====== Gi0/0 [R1]
PC2 ---- Fa0/2 [SW1]
```

Dit is het IP-plan. Het sluit aan op het labsjabloon voor router-on-a-stick.

| Apparaat | Poort | VLAN | IP-adres | Masker | Default gateway |
|---|---|---|---|---|---|
| R1 | Gi0/0.10 | 10 | 192.168.10.1 | 255.255.255.0 | niet nodig |
| R1 | Gi0/0.20 | 20 | 192.168.20.1 | 255.255.255.0 | niet nodig |
| PC1 | FastEthernet0 (NIC) | 10 | 192.168.10.10 | 255.255.255.0 | 192.168.10.1 |
| PC2 | FastEthernet0 (NIC) | 20 | 192.168.20.10 | 255.255.255.0 | 192.168.20.1 |

Stel de IP-gegevens van PC1 en PC2 in via **Desktop**, dan **IP Configuration**, en kies **Static**. Vul adres, masker en gateway uit de tabel in.

### Oefening 1: De switch klaarmaken (VLAN's en trunk)

De switch moet weten welke pc in welk lokaal zit. Ook moet de kabel naar de router een trunk zijn. Anders komen de VLAN-stempels nooit bij de conciërge aan.

**Stap 1: Maak de VLAN's en zet de pc-poorten in het juiste VLAN**

```cisco change
Switch> enable
Switch# configure terminal
Switch(config)# hostname SW1
SW1(config)# vlan 10
SW1(config-vlan)# name DOCENTEN
SW1(config-vlan)# vlan 20
SW1(config-vlan)# name STUDENTEN
SW1(config-vlan)# exit
SW1(config)# interface fastethernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# exit
SW1(config)# interface fastethernet0/2
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 20
SW1(config-if)# exit
```

**Stap 2: Maak de poort naar de router een trunk**

```cisco change
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# no shutdown
SW1(config-if)# end
```

**Stap 3: Controleer de VLAN's en de trunk**

```cisco safe
SW1# show vlan brief
SW1# show interfaces trunk
```

Bij `show vlan brief` hoort `Fa0/1` bij VLAN 10 en `Fa0/2` bij VLAN 20. Bij `show interfaces trunk` zie je `Gi0/1` met status `trunking`. Je ziet iets zoals dit (voorbeeld):

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      1

Port        Vlans allowed on trunk
Gi0/1       1-1005

Port        Vlans allowed and active in management domain
Gi0/1       1,10,20
```

> [!INFO] Een Catalyst 2960 kent alleen 802.1Q. Daarom hoef je op deze switch geen `switchport trunk encapsulation dot1q` te typen. Bij andere modellen kan dat wel nodig zijn.

***

### Oefening 2: De conciërge aan het werk zetten (subinterfaces)

Eerst een snelle test **zonder** werkende router. Geef PC1 de opdracht om PC2 te pingen. Dat doe je in Packet Tracer via **Desktop** en dan **Command Prompt**.

```text safe
C:\> ping 192.168.20.10
```

Je krijgt geen antwoord (`Request timed out.`). De lokalen zijn nog gescheiden en de conciërge staat er nog niet. Nu bouwen we hem.

**Stap 1: Zet de fysieke routerpoort aan**

Je zet **eerst** de fysieke poort aan. Zonder `no shutdown` blijven alle subinterfaces eronder uit.

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# no shutdown
R1(config-if)# exit
```

**Stap 2: Maak per VLAN een subinterface (een eigen deurtje)**

```cisco change
R1(config)# interface gigabitethernet0/0.10
R1(config-subif)# encapsulation dot1q 10
R1(config-subif)# ip address 192.168.10.1 255.255.255.0
R1(config-subif)# exit
R1(config)# interface gigabitethernet0/0.20
R1(config-subif)# encapsulation dot1q 20
R1(config-subif)# ip address 192.168.20.1 255.255.255.0
R1(config-subif)# end
```

Het getal na de punt (`.10`) is alleen een naam, maar het is handig als het gelijk is aan het VLAN-nummer. Het getal achter `dot1q` is het echte VLAN-nummer. Dat moet kloppen!

**Stap 3: Controleer de router**

```cisco safe
R1# show ip interface brief
R1# show ip route
```

Je ziet iets zoals dit (voorbeeld, ingekort):

```text output
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     unassigned      YES unset  up                    up
GigabitEthernet0/0.10  192.168.10.1    YES manual up                    up
GigabitEthernet0/0.20  192.168.20.1    YES manual up                    up
```

```text output
Gateway of last resort is not set

     192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.10.0/24 is directly connected, GigabitEthernet0/0.10
L       192.168.10.1/32 is directly connected, GigabitEthernet0/0.10
     192.168.20.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.20.0/24 is directly connected, GigabitEthernet0/0.20
L       192.168.20.1/32 is directly connected, GigabitEthernet0/0.20
```

Beide subinterfaces staan op `up/up`. In de routingtabel staan twee `C`-regels (Connected): de router kent nu beide lokalen.

**Stap 4: Ping van PC1 naar de conciërge en daarna naar PC2**

```text safe
C:\> ping 192.168.10.1
C:\> ping 192.168.20.10
```

Het eerste pingetje kan een time-out geven omdat het apparaat nog het adres van de buren moet opzoeken (ARP). De volgende pingetjes horen te slagen:

```text output
Reply from 192.168.20.10: bytes=32 time<1ms TTL=127
```

Zie je `TTL=127`? Dat komt doordat het briefje langs de router (de conciërge) is gegaan. Dat is het bewijs dat het inter-VLAN routing is!

***

### Oefening 3: Mini-fout-experiment (maak het expres kapot)

Zo leer je het foutpatroon herkennen. We zetten in lokaal 20 een verkeerd nummer op het deurtje.

**Stap 1: Zet op R1 het verkeerde VLAN-nummer in de encapsulation**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0.20
R1(config-subif)# encapsulation dot1q 30
R1(config-subif)# end
```

**Stap 2: Kijk wat er gebeurt**

```cisco safe
R1# show ip interface brief
```

Op PC2 geef je nu een ping naar de gateway (`ping 192.168.20.1`). Die faalt. De subinterface staat op `up/up`, dus je ziet op de router **geen** foutmelding. Het deurtje luistert alleen naar briefjes met stempel 30, maar PC2 zit in VLAN 20. Zo'n fout is dus lastig te zien als je niet weet waar je moet kijken.

**Stap 3: Herstel het en test opnieuw**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0.20
R1(config-subif)# encapsulation dot1q 20
R1(config-subif)# end
```

Ping nu opnieuw van PC2 naar `192.168.20.1`. Het werkt weer.

> [!LET OP] Op een subinterface die `up/up` is, kan de VLAN-id nog steeds fout staan. Vergelijk bij problemen altijd `encapsulation dot1q` met het VLAN-nummer in `show vlan brief`.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even uit je hoofd te beantwoorden.

1. Waarom kan PC1 in VLAN 10 PC2 in VLAN 20 niet pingen als er alleen een switch is?
2. Welk IP-adres vul je in als **default gateway** op PC2 in dit lab?
3. Je ziet op R1 dat `GigabitEthernet0/0.10` en `GigabitEthernet0/0.20` allebei `down` zijn. Welk commando ben je waarschijnlijk vergeten?
4. Waarom moet de switchpoort naar de router een **trunk** zijn en geen access-poort?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Een VLAN is een apart netwerk. Zonder router (laag 3) is er niemand die het verkeer van het ene netwerk naar het andere brengt. |
| **Vraag 2** | `192.168.20.1`. Dat is het IP-adres van subinterface `Gi0/0.20` op R1. |
| **Vraag 3** | `no shutdown` op de **fysieke** interface `gigabitethernet0/0`. De subinterfaces volgen die poort. |
| **Vraag 4** | Over één kabel moeten briefjes van meerdere VLAN's gaan, elk met een VLAN-stempel. Dat kan alleen over een trunk. |

## Wat doe je als het niet werkt?

Lukt het pingen tussen VLAN 10 en VLAN 20 niet? Loop dan deze top 3 beginnersfouten langs:

1. **`no shutdown` vergeten op de fysieke interface.** Zie je subinterfaces op `down`? Typ dan `interface gigabitethernet0/0` en `no shutdown`. Controleer met `show ip interface brief`.
2. **Verkeerde VLAN-id in `encapsulation dot1q`.** Het nummer moet precies gelijk zijn aan het VLAN van de pc's in dat lokaal. Vergelijk met `show vlan brief` en zie Oefening 3.
3. **De switchpoort naar de router is geen trunk.** Controleer met `show interfaces trunk` of `Gi0/1` op `trunking` staat en of VLAN 10 en 20 in de lijst staan.

> [!TIP] Werkt het nog steeds niet? Check dan de pc's. Een verkeerde default gateway (bijvoorbeeld `192.168.10.1` op PC2) of een verkeerd masker laat het briefje bij de verkeerde conciërge terechtkomen. Kijk ook of elke pc in de goede access-poort/VLAN zit.

## Aftekenlijst (klaar voor Onderwerp 12?)

Kun je alle vakjes hieronder met een gerust hart afvinken? Dan snap je router-on-a-stick en ben je klaar voor het volgende onderwerp!

- [ ] Ik kan in mijn eigen woorden uitleggen waarom VLAN's zonder router niet met elkaar kunnen praten.
- [ ] Ik heb de switchpoort naar de router als trunk ingesteld en gecontroleerd met `show interfaces trunk`.
- [ ] Ik heb op R1 subinterfaces gemaakt met `encapsulation dot1q` en een `ip address` als default gateway per VLAN.
- [ ] Ik weet waarom `no shutdown` op de fysieke interface nodig is.
- [ ] Ik heb PC1 en PC2 in Packet Tracer succesvol laten pingen en gecontroleerd met `show ip interface brief` en `show ip route`.
- [ ] Ik heb het fout-experiment gedaan en weet hoe ik een verkeerde VLAN-id vind.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Alle methodes naast elkaar: [Inter-VLAN routing vergelijking](cisco-inter-vlan-routing-vergelijking)
- Vorige oefenonderwerp: [Onderwerp 10: EtherChannel](studievertraging-oefenen-etherchannel)
- Door naar het volgende oefenonderwerp: [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes)
