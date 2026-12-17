---
id: studievertraging-oefenen-layer3-switch-svi
title: Onderwerp 22 oefenen (Layer-3 switch): SVI, ip routing en routed ports in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal hoe een Layer-3 switch zelf tussen VLAN's routeert met SVI's en ip routing, en hoe je met no switchport een routed port maakt in Packet Tracer.
kind: procedure
platform: Cisco IOS op Catalyst 3560/3650 en Packet Tracer
version: Layer-3 switching (SVI, ip routing, no switchport)
difficulty: gemiddeld
tech: [Layer-3 switch, SVI, VLAN, Routing, Cisco IOS, Catalyst, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, studievertraging, layer-3 switch, svi, ip routing, routed port, no switchport, catalyst 3560, catalyst 3650]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-inter-vlan, cisco-layer3-switch-ip-routing-svi, cisco-routed-poort-no-switchport-l3, cisco-inter-vlan-routing-vergelijking]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Bij *router-on-a-stick* moet elk briefje van klas 10 (Docenten) naar klas 20 (Studenten) eerst via één trunk-kabel naar een losse router en via diezelfde kabel weer terug. Bij druk netwerkverkeer ontstaat er snel file op die ene kabel.

Een **Layer-3 switch** (zoals de Cisco Catalyst 3560 of 3650) lost dat op. Zie het als **een slimme conciërge die in de switch zelf zit**. Hij kent alle klaslokalen (VLAN's) en brengt briefjes direct van lokaal 10 naar lokaal 20, zonder dat het verkeer eerst de switch uit hoeft. Dat werkt razendsnel.

Daarvoor gebruik je drie dingen:

1. **`ip routing`**: het knopje om de conciërge wakker te maken (standaard staat routing uit).
2. **SVI (`interface vlan X`)**: een virtuele deur met een eigen IP-adres (de gateway) voor elk VLAN.
3. **Routed port (`no switchport`)**: een fysieke switchpoort die je ombouwt tot een echte routerpoort, handig voor de kabel naar een externe router.

> [!INFO] Een Layer-3 switch kan zowel schakelen (Layer 2 binnen een VLAN) als routeren (Layer 3 tussen VLAN's). Voor intern verkeer tussen VLAN's heb je geen losse router meer nodig.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Layer-3 switch** | Een switch met een ingebouwde router (de slimme conciërge) die zelf tussen VLAN's routeert. |
| **SVI (`interface vlan X`)** | *Switch Virtual Interface*. De virtuele poort en default gateway voor alle pc's in dat VLAN. |
| **`ip routing`** | Het commando dat routing op een Layer-3 switch aanzet. Zonder dit commando slaapt de conciërge. |
| **Routed port (`no switchport`)** | Een fysieke poort zonder VLAN die rechtstreeks een IP-adres krijgt, net als een routerpoort. |
| **Router-on-a-stick** | Oudere methode waarbij een losse router via één trunk-kabel tussen VLAN's routeert. |

> [!TIP] Wil je eerst nog even terugzien hoe router-on-a-stick werkt? Kijk bij [Onderwerp 13: Inter-VLAN Routing](studievertraging-oefenen-inter-vlan).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze opstelling met rechte netwerkkabels (*Copper Straight-Through*):

- **MLS1** (Catalyst 3560-24PS): `Fa0/1` naar **PC1**, `Fa0/2` naar **PC2**, `Gi0/1` naar **R1** (`Gi0/0`).
- **R1**: een gewone router (bijvoorbeeld Cisco 2911 of 4321).

Gebruik dit **IP-plan**:

| Apparaat / Interface | VLAN | IP-adres | Subnetmask | Gateway |
|---|---|---|---|---|
| **PC1** (`FastEthernet0`) | 10 | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |
| **PC2** (`FastEthernet0`) | 20 | `192.168.20.10` | `255.255.255.0` | `192.168.20.1` |
| **MLS1** (`interface vlan 10`) | 10 | `192.168.10.1` | `255.255.255.0` | n.v.t. |
| **MLS1** (`interface vlan 20`) | 20 | `192.168.20.1` | `255.255.255.0` | n.v.t. |
| **MLS1** (`GigabitEthernet0/1`) | Geen (routed) | `10.0.0.1` | `255.255.255.252` | n.v.t. |
| **R1** (`GigabitEthernet0/0`) | Geen (router) | `10.0.0.2` | `255.255.255.252` | n.v.t. |

> [!LET OP] Gebruik je in Packet Tracer een **Catalyst 3650-24PS**? Sleep dan onder *Physical* eerst een **AC-POWER-SUPPLY** in de switch zodat hij aangaat. De poorten heten daar `GigabitEthernet1/0/1`, `1/0/2` en `1/0/24`.

### Oefening 1: VLAN's aanmaken en pc's aansluiten

**Stap 1:** Vul op **PC1** en **PC2** via *Desktop > IP Configuration* de gegevens uit het IP-plan in.

**Stap 2: Maak op MLS1 VLAN 10 en 20 aan en wijs de poorten toe**

```cisco change
Switch> enable
Switch# configure terminal
Switch(config)# hostname MLS1
MLS1(config)# vlan 10
MLS1(config-vlan)# name DOCENTEN
MLS1(config-vlan)# vlan 20
MLS1(config-vlan)# name STUDENTEN
MLS1(config-vlan)# exit
MLS1(config)# interface fastethernet0/1
MLS1(config-if)# switchport mode access
MLS1(config-if)# switchport access vlan 10
MLS1(config-if)# interface fastethernet0/2
MLS1(config-if)# switchport mode access
MLS1(config-if)# switchport access vlan 20
MLS1(config-if)# end
```

**Stap 3: Controleer de VLAN-indeling**

```cisco safe
MLS1# show vlan brief
```

Zie je `Fa0/1` in VLAN 10 en `Fa0/2` in VLAN 20? Top. PC1 en PC2 kunnen elkaar nu nog niet pingen, want de conciërge slaapt nog.

***

### Oefening 2: SVI's aanmaken en `ip routing` aanzetten

**Stap 1: Geef elk VLAN een virtuele deur (SVI) en zet routing aan**

```cisco change
MLS1# configure terminal
MLS1(config)# interface vlan 10
MLS1(config-if)# ip address 192.168.10.1 255.255.255.0
MLS1(config-if)# no shutdown
MLS1(config-if)# interface vlan 20
MLS1(config-if)# ip address 192.168.20.1 255.255.255.0
MLS1(config-if)# no shutdown
MLS1(config-if)# exit
MLS1(config)# ip routing
MLS1(config)# end
```

**Stap 2: Controleer de routingtabel op MLS1**

```cisco safe
MLS1# show ip route
```

Je ziet nu direct verbonden routes (`C`) voor beide VLAN's:

```text output
Codes: C - connected, S - static, I - IGRP, R - RIP, M - mobile, B - BGP

Gateway of last resort is not set

C    192.168.10.0/24 is directly connected, Vlan10
C    192.168.20.0/24 is directly connected, Vlan20
```

**Stap 3:** Open de *Command Prompt* op **PC1** en typ `ping 192.168.20.10`. Na eventueel één eerste time-out (ARP) krijg je antwoord terug. MLS1 routeert nu zelf tussen beide VLAN's!

***

### Oefening 3: Een routed port maken met `no switchport` naar R1

Voor de uplink naar router **R1** hebben we geen VLAN nodig. We maken van `GigabitEthernet0/1` een echte routerpoort.

**Stap 1: Zet `GigabitEthernet0/1` op MLS1 om naar een routed port**

```cisco change
MLS1# configure terminal
MLS1(config)# interface gigabitethernet0/1
MLS1(config-if)# no switchport
MLS1(config-if)# ip address 10.0.0.1 255.255.255.252
MLS1(config-if)# no shutdown
MLS1(config-if)# end
```

**Stap 2: Configureer de overkant op router R1**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 10.0.0.2 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 3: Controleer de interfaces en test de verbinding**

```cisco safe
MLS1# show ip interface brief
MLS1# show interfaces gigabitethernet0/1 switchport
MLS1# ping 10.0.0.2
```

Bij `show ip interface brief` staan zowel je SVI's als de routed port netjes `up / up`:

```text output
Interface              IP-Address      OK? Method Status                Protocol
FastEthernet0/1        unassigned      YES unset  up                    up
FastEthernet0/2        unassigned      YES unset  up                    up
GigabitEthernet0/1     10.0.0.1        YES manual up                    up
Vlan10                 192.168.10.1    YES manual up                    up
Vlan20                 192.168.20.1    YES manual up                    up
```

En `show interfaces gigabitethernet0/1 switchport` meldt `Switchport: Disabled`: de poort is nu echt een Layer-3 poort.

## Mini-fout-experiment (zie zelf wat `ip routing` doet)

Zet de conciërge heel even terug in slaapstand op **MLS1**:

```cisco change
MLS1# configure terminal
MLS1(config)# no ip routing
MLS1(config)# end
```

Ping vanaf **PC1** naar `192.168.10.1` (lukt nog wel: je eigen gateway) en daarna naar `192.168.20.10` (mislukt direct: de switch routeert niet meer tussen VLAN's). Zet hem daarna weer aan:

```cisco change
MLS1# configure terminal
MLS1(config)# ip routing
MLS1(config)# end
```

Ping opnieuw naar `192.168.20.10`: de verbinding is meteen terug!

## Kleine testvragen (check of je het snapt)

1. Je SVI's staan allebei `up/up`, maar PC1 kan PC2 niet pingen. Welk commando op MLS1 ben je waarschijnlijk vergeten?
2. Waarvoor gebruiken pc's in VLAN 10 het IP-adres van `interface vlan 10`?
3. Welk commando moet je eerst typen voordat je `ip address` op een fysieke switchpoort mag zetten?
4. Waarom is een Layer-3 switch vaak sneller dan router-on-a-stick?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **`ip routing`**. Zonder dit commando blijft routing op de switch uitstaan. |
| **Vraag 2** | Als hun **default gateway** naar andere netwerken en VLAN's. |
| **Vraag 3** | **`no switchport`**. Daarmee maak je van de switchpoort een routed port. |
| **Vraag 4** | Verkeer tussen VLAN's blijft **binnen de switch** op hardware-snelheid, zonder smalle trunk-flessehals naar een losse router. |

## Wat doe je als het niet werkt?

Loop deze top 3 beginnersfouten langs als een ping mislukt:

1. **`ip routing` vergeten.** Check met `show ip route`. Zie je `Default gateway is not set` in plaats van `C`-routes? Zet `ip routing` aan.
2. **SVI staat `down/down` of `up/down`.** Een SVI werkt pas echt als het VLAN bestaat (`show vlan brief`), `no shutdown` op de SVI staat én minstens één actieve poort in dat VLAN `up` is.
3. **`no switchport` vergeten of verkeerde gateway op een pc.** Krijg je een foutmelding bij `ip address` op `Gi0/1`? Typ eerst `no switchport`. Check op PC1 en PC2 of de default gateway klopt.

> [!TIP] Wil je dat PC1 later ook router R1 (`10.0.0.2`) kan pingen? Voeg dan op R1 statische routes toe richting `192.168.10.0/24` en `192.168.20.0/24` via `10.0.0.1`.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen waarom een Layer-3 switch sneller routeert tussen VLAN's dan router-on-a-stick.
- [ ] Ik weet wat een **SVI** (`interface vlan X`) is en hoe deze werkt als default gateway.
- [ ] Ik heb met SVI's en `ip routing` een werkende ping tussen VLAN 10 en VLAN 20 gebouwd in Packet Tracer.
- [ ] Ik heb met `no switchport` een **routed port** ingesteld en verbinding met R1 getest.
- [ ] Ik heb met het mini-fout-experiment (`no ip routing`) gezien wat er gebeurt als routing uitstaat.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Uitgebreide naslag: [Layer-3 switch: ip routing en SVI](cisco-layer3-switch-ip-routing-svi)
- Meer over uplinks: [Routed poort (no switchport) op een Layer-3 switch](cisco-routed-poort-no-switchport-l3)
- Vergelijk met router-on-a-stick: [Onderwerp 13: Inter-VLAN Routing](studievertraging-oefenen-inter-vlan)
