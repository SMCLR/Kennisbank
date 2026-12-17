---
id: studievertraging-oefenen-access-trunking
title: Onderwerp 4 oefenen (Access & Trunk): poorten en 802.1Q-labels in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Switching
description: Leer in simpele taal het verschil tussen access- en trunkpoorten, hoe 802.1Q-tags en native VLAN werken en waarom je DTP uitzet.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: IEEE 802.1Q VLAN-tagging en Cisco DTP
difficulty: gemiddeld
tech: [802.1Q, Trunk, Access, DTP, Cisco IOS, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, access, trunk, 802.1q, native vlan, allowed vlan, dtp, nonegotiate, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-access-trunking, studievertraging-oefenen-vlan, studievertraging-oefenen-vtp]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: IEEE 802.1Q VLAN-tagging | https://standards.ieee.org/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor: je hebt twee gebouwen (SW1 en SW2) en in beide gebouwen werken twee groepen mensen: groep Blauw (VLAN 10) en groep Groen (VLAN 20). Nu wil je dat iemand uit groep Blauw in gebouw 1 kan praten met iemand uit groep Blauw in gebouw 2.

Op een switch heb je daarvoor twee soorten poorten:

- **Een access-poort** is de **voordeur voor één groep**. Hier sluit je een pc, printer of telefoon op aan. Alles wat door deze deur naar binnen of naar buiten gaat, hoort bij dat ene VLAN. De pc hoeft helemaal niets te weten van VLAN's.
- **Een trunk-poort** is de **snelweg tussen twee switches**. Over één kabel rijden pakketjes van meerdere VLAN's tegelijk. Om de groepen niet door elkaar te halen, plakt de switch bij het oprijden van de snelweg een gekleurd naamkaartje op elk pakketje: een **802.1Q-tag**. De andere switch leest dat kaartje, haalt het er weer af en stuurt het pakketje door de juiste access-voordeur naar de pc.

> [!TIP] Onthoud dit ezelsbruggetje: een pc gaat altijd op een access-poort, en een kabel tussen twee switches (met meerdere VLAN's) is een trunk-poort.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Access-poort** | Een switchpoort voor één apparaat (zoals een pc). Hoort bij precies één VLAN en stuurt pakketjes zonder label. |
| **Trunk-poort** | Een verbindingspoort tussen twee switches (of naar een router) waar meerdere VLAN's tegelijk over één kabel mogen reizen. |
| **802.1Q-tag** | Het gekleurde naamkaartje (4 bytes) met het VLAN-nummer. Met kaartje heet een pakketje **tagged**, zonder kaartje heet het **untagged**. |
| **Native VLAN** | Het ene VLAN dat op een trunk-snelweg *zonder* naamkaartje (untagged) reist. Standaard is dit VLAN 1, maar je zet dit liever op een ander nummer (zoals 99) aan beide kanten gelijk. |
| **Allowed VLAN's** | De gastenlijst van de trunk: welke VLAN's mogen er over deze kabel? Standaard zijn dat ze allemaal, maar je beperkt dit tot wat echt nodig is. |
| **DTP (`nonegotiate`)** | Dynamic Trunking Protocol: een Cisco-functie waarbij switches automatisch proberen af te spreken of een kabel een trunk wordt. Dat is onvoorspelbaar en onveilig, dus zet je de poort vast en schakel je DTP uit met `switchport nonegotiate`. |

## Stap voor stap oefenen (3 kleine opdrachten)

Open Packet Tracer en zet een simpel oefennetwerkje neer:
- Twee switches: **SW1** en **SW2**, verbonden via **GigabitEthernet0/1** aan beide kanten.
- Twee pc's in **VLAN 10**: **PC1** op SW1 (`Fa0/1`, IP `192.168.10.10/24`) en **PC2** op SW2 (`Fa0/1`, IP `192.168.10.20/24`).
- Zorg dat op zowel SW1 als SW2 de VLAN's **10**, **20** en **99** bestaan, en zet `Fa0/1` op beide switches als access-poort in VLAN 10:

```cisco change
SW1(config)# interface fastethernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# no shutdown
```

Doe precies hetzelfde op SW2 voor `FastEthernet0/1` (waar PC2 aan hangt). Nu ben je klaar voor de drie opdrachten!

### Oefening 1: Een nette trunk aanleggen tussen SW1 en SW2

We maken van `GigabitEthernet0/1` op SW1 én op SW2 een vaste trunk-snelweg. We kiezen VLAN 99 als native VLAN, laten alleen VLAN 10, 20 en 99 toe en zetten DTP netjes uit.

Typ op **SW1**:

```cisco change
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# description Trunk naar SW2
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# switchport nonegotiate
SW1(config-if)# no shutdown
```

Doe nu precies hetzelfde op **SW2** (met als omschrijving `Trunk naar SW1`):

```cisco change
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# description Trunk naar SW1
SW2(config-if)# switchport mode trunk
SW2(config-if)# switchport trunk native vlan 99
SW2(config-if)# switchport trunk allowed vlan 10,20,99
SW2(config-if)# switchport nonegotiate
SW2(config-if)# no shutdown
```

> [!LET OP] Omdat je `switchport nonegotiate` gebruikt, praten de switches niet meer via DTP met elkaar. Daarom moet je `switchport mode trunk` aan **beide** kanten handmatig instellen, anders komt de verbinding niet op.

### Oefening 2: Controleren met `show interfaces trunk` en pingen

Geloof nooit zomaar dat het werkt: check het eerst op de switch! Voer dit commando uit op **SW1**:

```cisco safe
SW1# show interfaces trunk
```

Je krijgt dan iets te zien dat hierop lijkt:

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/1       10,20,99

Port        Vlans allowed and active in management domain
Gi0/1       10,20,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi0/1       10,20,99
```

Kijk naar deze vier dingen:
1. **Status** is `trunking` (de snelweg is open).
2. **Encapsulation** is `802.1q` (de naamkaartjes worden gebruikt).
3. **Native vlan** is `99` (check ook of SW2 `99` laat zien).
4. **Vlans allowed on trunk** bevat `10,20,99` (jouw VLAN 10 staat op de gastenlijst).

Open nu de Command Prompt op **PC1** en ping naar **PC2** (`192.168.10.20`). Krijg je een antwoord (`Reply from 192.168.10.20`)? Top! Dan reizen jouw pakketjes nu met een 802.1Q-tag voor VLAN 10 netjes van SW1 naar SW2.

> [!INFO] Wil je later nog een extra VLAN (bijvoorbeeld VLAN 30) toevoegen aan de gastenlijst? Gebruik dan `switchport trunk allowed vlan add 30`. Vergeet je het woordje `add`, dan overschrijf je de oude lijst!

### Oefening 3: Het "Native VLAN mismatch"-experiment

Nu gaan we heel even expres iets stukmaken, zodat je de foutmelding op een toets of in de praktijk direct herkent.

1. Ga naar **SW2** en zet het native VLAN op `Gi0/1` terug naar VLAN 1:

```cisco change
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# switchport trunk native vlan 1
```

2. Wacht even (of druk op Fast Forward Time in Packet Tracer) en kijk naar de console van SW1 of SW2. Je ziet deze waarschuwing verschijnen:

```text output
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet0/1 (99), with SW2 GigabitEthernet0/1 (1).
```

Wat een duidelijke melding! SW1 zegt: "Hé, ik heb native VLAN 99 op `Gi0/1`, maar mijn buurman SW2 heeft native VLAN 1!" Als je dit laat staan, komen pakketjes zonder naamkaartje op de andere switch in het verkeerde VLAN terecht.

3. Los het direct weer netjes op op **SW2**:

```cisco change
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# switchport trunk native vlan 99
```

4. Controleer met `show interfaces trunk` op SW2 of **Native vlan** weer op `99` staat.

## Kleine testvragen (check of je het snapt)

Probeer de antwoorden eerst in je hoofd te bedenken voordat je in de tabel kijkt.

1. Je sluit een gewone laptop aan op een switchpoort. Maak je daar een access-poort of een trunk-poort van?
2. Welk VLAN gaat op een 802.1Q-trunk *zonder* naamkaartje (untagged) over de kabel?
3. Wat is het nut van het commando `switchport nonegotiate` op een trunk-poort?
4. Welk commando typ je om te zien of een trunk werkt, welk native VLAN actief is en welke VLAN's eroverheen mogen?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Een **access-poort**. Een laptop of pc snapt geen 802.1Q-tags en hoort in één VLAN. |
| **Vraag 2** | Het **native VLAN**. Zorg dat dit aan beide kanten van de trunk hetzelfde nummer is. |
| **Vraag 3** | Het zet **DTP** uit, zodat de switch niet meer automatisch over trunking onderhandelt. Dat maakt de verbinding voorspelbaar en veiliger. |
| **Vraag 4** | `show interfaces trunk` (hiermee zie je status, native VLAN en allowed VLAN's in één overzicht). |

## Wat doe je als het niet werkt?

Dit zijn de drie fouten die bijna elke beginner een keer maakt. Loop ze rustig na als je ping niet aankomt:

1. **Een pc staat per ongeluk op een trunk-poort.** Een normale pc begrijpt geen 802.1Q-naamkaartjes en gooit het verkeer weg. Controleer de poort met `show interfaces fastethernet0/1 switchport` en zet hem vast op `switchport mode access` met het juiste VLAN.
2. **Het VLAN ontbreekt in de allowed-lijst (of bestaat niet op de andere switch).** Kijk bij `show interfaces trunk` onder *Vlans allowed on trunk*. Staat jouw VLAN er niet tussen? Voeg het toe met `switchport trunk allowed vlan add <nummer>`. Controleer ook met `show vlan brief` of het VLAN wel echt is aangemaakt op beide switches.
3. **De native VLAN is niet gelijk aan beide kanten.** Zie je `%CDP-4-NATIVE_VLAN_MISMATCH` in de console of gedraagt verkeer zich vreemd? Controleer met `show interfaces trunk` of het nummer onder **Native vlan** op SW1 en SW2 precies hetzelfde is.

## Aftekenlijst (klaar voor Onderwerp 5?)

- [ ] Ik kan in eigen woorden uitleggen wat het verschil is tussen een access-poort en een trunk-poort.
- [ ] Ik weet wat een 802.1Q-tag is en wat het verschil is tussen tagged en untagged verkeer.
- [ ] Ik kan op twee switches een vaste trunk instellen met een eigen native VLAN, een allowed-lijst en `switchport nonegotiate`.
- [ ] Ik kan de trunk controleren met `show interfaces trunk` en de uitvoer uitlezen.
- [ ] Ik herken een native VLAN-mismatch in de console en weet hoe ik die oplos.

Goed bezig! Ga verder met het overzicht of duik nog dieper in de stof:
- Terug naar het [Studieplan](studievertraging-studieplan)
- Nog een keer nalezen: [Access & Trunk (uitgebreid)](studievertraging-access-trunking)
- Door naar het volgende onderwerp: [Onderwerp 5: VTP](studievertraging-oefenen-vtp)
