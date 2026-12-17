---
id: studievertraging-oefenen-rapid-pvst
title: 'Onderwerp 23 oefenen (Rapid PVST+): snel omschakelen, PortFast en BPDU Guard in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Switching
description: Leer in simpele taal waarom Rapid PVST+ veel sneller werkt dan klassiek STP, wat poortrollen en -toestanden betekenen en hoe je PortFast en BPDU Guard instelt.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS 15.x (Rapid PVST+ / IEEE 802.1w)
difficulty: gemiddeld
tech: [Rapid PVST+, RSTP, STP, PortFast, BPDU Guard, Cisco IOS, Catalyst, Packet Tracer]
tags: [studievertraging, jip en janneke, oefenen, rapid-pvst, rstp, stp, spanning tree, portfast, bpdu guard, poortrollen, poorttoestanden, err-disabled]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-stp, cisco-stp-rapid-pvst-configureren, cisco-stp-portfast-bpduguard]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een kruispunt voor met een oud verkeerslicht. Ook als de weg vrij is, blijft het licht eerst 30 seconden op rood en oranje staan. Iedereen wacht voor niets.

**Klassiek STP (802.1D)** werkt precies zo. Valt een kabel uit of prik je een pc in, dan wacht het 30 tot 50 seconden voordat verkeer door mag. Telefoongesprekken vallen dan weg en pc's krijgen te laat een IP-adres.

**Rapid PVST+ (802.1w / RSTP)** is een verkeerslicht dat snel groen wordt. Bij een kabelbreuk overleggen switches direct en springt de reserveweg in 1 tot 2 seconden op groen. Pc-poorten krijgen **PortFast** (meteen groen) en **BPDU Guard** (een portier die de poort sluit als iemand er toch een switch aan hangt).

> [!INFO] Cisco gebruikt **PVST+**: elk VLAN krijgt zijn eigen boom. Met `spanning-tree mode rapid-pvst` zet je de snelle versie aan voor alle VLAN's.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Rapid PVST+** | Snelle Spanning Tree van Cisco (herstel in 1-2 s in plaats van 30-50 s). |
| **Root-poort (`Root`)** | Snelste weg naar de baas-switch (root bridge). Elke niet-root switch heeft er één. |
| **Designated-poort (`Desg`)** | De poort die op een kabelstuk verkeer doorgeeft. Op de root bridge zijn alle actieve poorten Designated. |
| **Alternate-poort (`Altn`)** | Warme reserve-ingang. Blokkeert nu tegen lussen, maar neemt direct over als de Root-poort uitvalt. |
| **Backup-poort (`Back`)** | Reservepoort op hetzelfde kabelstuk (bijv. bij een oude hub). |
| **Discarding** | Geeft geen verkeer door en leert geen MAC-adressen (Cisco toont vaak `BLK`). |
| **Learning** | Leert alvast MAC-adressen, maar geeft nog geen verkeer door. |
| **Forwarding (`FWD`)** | Groen licht: leert MAC-adressen en geeft verkeer door. |
| **PortFast (Edge)** | Voor pc-poorten: slaat wachten over en gaat meteen naar `Forwarding`. |
| **BPDU Guard** | Portier op een PortFast-poort: bij een switch-bericht (BPDU) gaat de poort op `err-disabled`. |

> [!TIP] Eerst nog even herhalen hoe lussen en de root bridge werken? Kijk bij [Onderwerp 9: STP](studievertraging-oefenen-stp).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats drie Catalyst 2960-switches (**SW1**, **SW2**, **SW3**), twee pc's (**PC1**, **PC2**) en één losse switch (**SW4**, nog niet aansluiten).

**Bekabeling (driehoek + 2 pc's):**

- SW1 `Gi0/1` naar SW2 `Gi0/1`, SW2 `Gi0/2` naar SW3 `Gi0/1`, SW3 `Gi0/2` naar SW1 `Gi0/2` (kruiskabels)
- PC1 naar SW3 `Fa0/1` en PC2 naar SW1 `Fa0/1` (rechte kabels)

**IP-plan (VLAN 1):**

| Apparaat | Interface | IP-adres | Subnetmasker |
|---|---|---|---|
| **PC1** | FastEthernet0 | `192.168.10.11` | `255.255.255.0` |
| **PC2** | FastEthernet0 | `192.168.10.12` | `255.255.255.0` |

Stel het IP-adres en subnetmasker in op PC1 en PC2. Wacht kort tot de lampjes gestabiliseerd zijn.

### Oefening 1: Rapid PVST+ aanzetten en poortrollen aflezen

Standaard draaien 2960-switches in Packet Tracer op klassiek PVST+. We schakelen alle drie de switches om naar **Rapid PVST+** en maken **SW1** de vaste root bridge.

**Stap 1: Zet Rapid PVST+ aan op SW1, SW2 en SW3 (pas de hostname per switch aan)**

```cisco change
Switch> enable
Switch# configure terminal
Switch(config)# hostname SW1
SW1(config)# spanning-tree mode rapid-pvst
SW1(config)# end
```

**Stap 2: Maak SW1 de vaste root bridge voor VLAN 1**

```cisco change
SW1# configure terminal
SW1(config)# spanning-tree vlan 1 root primary
SW1(config)# end
```

**Stap 3: Controleer modus, poortrollen en -toestanden op SW3**

```cisco safe
SW3# show spanning-tree summary
SW3# show spanning-tree vlan 1
```

Bij `show spanning-tree summary` zie je `Switch is in rapid-pvst mode`. Bij `show spanning-tree vlan 1` op SW3 zie je iets als:

```text output
VLAN0001
  Spanning tree enabled protocol rstp
  Root ID    Priority    24577
             Address     0001.42AA.1101
             Cost        4
             Port        26(GigabitEthernet0/2)

Interface        Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- --------------------------------
Fa0/1            Desg FWD 19        128.1    P2p
Gi0/1            Altn BLK 4         128.25   P2p
Gi0/2            Root FWD 4         128.26   P2p
```

Je ziet direct: `Gi0/2` is `Root FWD` (snelste weg naar SW1), `Gi0/1` is `Altn BLK` (warme reserve) en `Fa0/1` is `Desg FWD` (naar PC1).

> [!LET OP] De geblokkeerde toestand heet bij Rapid PVST+ officieel **Discarding**, maar Cisco IOS en Packet Tracer tonen in de `Sts`-kolom nog steeds `BLK`. Bij `protocol rstp` betekent `Altn BLK` dus gewoon: Alternate-poort in Discarding.

***

### Oefening 2: PortFast en BPDU Guard instellen op pc-poorten

Trek je nu de kabel van PC1 uit SW3 `Fa0/1` en prik je hem terug, dan blijft het lampje eerst oranje. Voor een pc is dat onnodig. We zetten **PortFast** en **BPDU Guard** aan.

**Stap 1: Configureer `Fa0/1` op SW3 (en herhaal dit op SW1 `Fa0/1` voor PC2)**

```cisco change
SW3# configure terminal
SW3(config)# interface fastethernet0/1
SW3(config-if)# switchport mode access
SW3(config-if)# spanning-tree portfast
SW3(config-if)# spanning-tree bpduguard enable
SW3(config-if)# end
```

**Stap 2: Controleer en test het snelle verkeerslicht**

```cisco safe
SW3# show spanning-tree vlan 1
```

Rechts bij `Fa0/1` staat nu `P2p Edge` (of `Edge`). Haal de kabel van PC1 los en sluit hem opnieuw aan: het lampje springt direct op **groen**!

> [!LET OP] Op echte switches kun je dit ook globaal aanzetten met `spanning-tree portfast default` en `spanning-tree portfast bpduguard default`. In Packet Tracer werken de per-poort commando's op een 2960 het meest betrouwbaar.

***

### Oefening 3: Kabelbreuk testen (waarom Rapid PVST+ sneller is)

Klassiek STP wacht vaste timers af (15 s `Listening` + 15 s `Learning`, plus soms 20 s `Max Age`). Rapid PVST+ slaat `Listening` over en schakelt via directe vraag-en-antwoord handdruk direct om naar de `Altn`-poort.

**Stap 1: Start een doorlopende ping op PC1 (Command Prompt)**

```cmd safe
ping -t 192.168.10.12
```

**Stap 2: Verwijder de kabel tussen SW3 `Gi0/2` en SW1 `Gi0/2`**

Kijk naar de ping op PC1 en de lampjes op SW3 `Gi0/1`. Controleer daarna op SW3:

```cisco safe
SW3# show spanning-tree vlan 1
```

`Gi0/1` springt bijna direct van `Altn BLK` naar `Root FWD`. Je mist maar 0 tot 2 pings. Sluit de kabel tussen SW3 `Gi0/2` en SW1 `Gi0/2` daarna weer aan.

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Welke drie poorttoestanden kent Rapid PVST+, en welke oude toestand uit klassiek STP is verdwenen?
2. Waarom herstelt Rapid PVST+ na een kabelbreuk meestal in 1 tot 2 seconden in plaats van 30 tot 50 seconden?
3. Mag je `spanning-tree portfast` aanzetten op een trunk tussen SW1 en SW2? Waarom?
4. Wat doet **BPDU Guard** als er een BPDU van een switch binnenkomt op een beveiligde pc-poort?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **Discarding**, **Learning** en **Forwarding**. De oude toestand `Listening` is verdwenen (`Disabled`/`Blocking`/`Listening` zijn samengevoegd in `Discarding`). |
| **Vraag 2** | Rapid PVST+ wacht niet op vaste 15-seconden timers, maar overlegt direct met buur-switches en schakelt een warme **Alternate-poort** razendsnel naar `Forwarding`. |
| **Vraag 3** | **Nee.** Een poort naar een andere switch moet altijd op lussen controleren; PortFast kan daar een tijdelijke broadcast storm veroorzaken. |
| **Vraag 4** | De poort wordt direct uitgeschakeld en komt in de status **`err-disabled`** te staan. |

## Wat doe je als het niet werkt?

Loop deze top 3 fouten langs als het verkeerslicht traag blijft of uitvalt:

1. **Niet elke switch staat op `rapid-pvst`.** Draait één switch nog klassiek PVST+, dan valt die verbinding terug op het trage tempo. Check elke switch met `show spanning-tree summary`.
2. **PortFast ontbreekt op de pc-poort.** Blijft het lampje lang oranje? Controleer met `show spanning-tree vlan 1` of er `Edge` achter de poort staat en stel anders `switchport mode access` en `spanning-tree portfast` in.
3. **Poort staat vast in `err-disabled`.** Brandt het lampje rood? Check met `show interfaces status`. Verwijder eerst de verkeerde switch of kabel en herstel daarna met `shutdown` gevolgd door `no shutdown`.

## Mini-fout-experiment: BPDU Guard zelf laten ingrijpen

Test zelf hoe de portier ingrijpt als iemand een switch op een pc-poort prikt:

1. Haal PC1 los van SW3 `Fa0/1` en sluit de losse switch **SW4** aan op SW3 `Fa0/1`.
2. Zodra SW4 een BPDU stuurt, wordt het lampje **rood** en zie je op SW3:

```text output
%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port FastEthernet0/1 with BPDU Guard enabled. Disabling port.
%PM-4-ERR_DISABLE: bpduguard error detected on Fa0/1, putting Fa0/1 in err-disable state
```

3. Controleer de status met `show interfaces status`: bij `Fa0/1` staat nu `err-disabled`.
4. Koppel SW4 weer los, prik PC1 terug en herstel de poort op SW3:

```cisco change
SW3# configure terminal
SW3(config)# interface fastethernet0/1
SW3(config-if)# shutdown
SW3(config-if)# no shutdown
SW3(config-if)# end
```

Het lampje van PC1 wordt direct weer groen.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen waarom Rapid PVST+ veel sneller omschakelt dan klassiek STP.
- [ ] Ik kan poortrollen (`Root`, `Desg`, `Altn`) en toestanden (`Discarding`/`BLK`, `Learning`, `Forwarding`) aflezen in `show spanning-tree`.
- [ ] Ik heb `spanning-tree mode rapid-pvst` ingesteld en een snelle failover na kabelbreuk getest.
- [ ] Ik heb `PortFast` en `BPDU Guard` op een access-poort ingesteld en getest.
- [ ] Ik heb een `err-disabled` poort uitgelokt met een extra switch en hersteld met `shutdown` / `no shutdown`.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Verdieping Rapid PVST+: [Cisco Rapid-PVST+ inschakelen en controleren](cisco-stp-rapid-pvst-configureren)
- Verdieping PortFast en BPDU Guard: [Cisco STP: PortFast en BPDU Guard op access-poorten](cisco-stp-portfast-bpduguard)
- Basis STP herhalen: [Onderwerp 9: STP](studievertraging-oefenen-stp)
