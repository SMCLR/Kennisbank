---
id: studievertraging-oefenen-stp
title: 'Onderwerp 9 oefenen (STP): lussen voorkomen en de root bridge kiezen in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Switching
description: Leer in simpele taal waarom een lus tussen switches een broadcast storm geeft, hoe STP de root bridge kiest en hoe je PortFast, BPDU Guard en Rapid-PVST+ instelt.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS 15.x (PVST+ en Rapid-PVST+)
difficulty: gemiddeld
tech: [STP, RSTP, PVST+, Rapid-PVST+, PortFast, BPDU Guard, Cisco IOS, Catalyst, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, stp, rstp, spanning tree, rapid-pvst, root bridge, bridge id, priority, portfast, bpdu guard, broadcast storm, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-vtp, cisco-stp-rstp-concepten-en-verkiezing]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat drie dorpen met drie wegen een driehoek vormen. Je kunt van elk dorp naar elk ander dorp rijden. Handig, want als één weg dicht is, neem je de andere. Maar er is een probleem: een auto die niet weet waar hij heen moet, rijdt rondjes. Rond, rond, rond. Er komen steeds meer auto's bij en na een tijdje staat alles vast.

Switches hebben precies dit probleem. Een **broadcast** is een bericht aan *iedereen* ("Wie is hier?"). Zit er een kring in je kabels, dan blijft zo'n bericht eindeloos rondgaan. Een netwerkpakketje op laag 2 heeft geen "houdbaar tot"-datum, dus het stopt nooit. Dat heet een **broadcast storm**. Binnen een paar seconden is het hele netwerk dichtgeslibd.

**STP (Spanning Tree Protocol)** is de verkeersagent. Hij zet één weg van de kring op slot, zodat er geen kring meer is. De kabel blijft zitten. Valt een andere weg uit, dan gaat de agent de afgesloten weg weer open. Zo heb je een reserve-route zonder rondjes.

De verkeersagent heeft een baas nodig. Daarom kiezen de switches eerst samen één **root bridge**: de hoofdswitch waar alle wegen naartoe lopen. De switch met het **laagste Bridge ID** wint. Zijn de prioriteiten gelijk, dan wint de switch met het **laagste MAC-adres**.

> [!INFO] STP kijkt per VLAN. Dat heet **PVST+** (Per-VLAN Spanning Tree). In deze oefening gebruiken we alleen VLAN 1, dus je ziet één boom.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Broadcast storm** | Een bericht voor iedereen dat eindeloos rondgaat in een kring van kabels. Het netwerk loopt vast. |
| **BPDU** | Het briefje waarmee switches elkaar vertellen wie zij zijn en wie zij als baas zien. Ze sturen dit elke 2 seconden. |
| **Bridge ID** | Het "paspoortnummer" van een switch voor de verkiezing: *priority* + *VLAN-nummer* + *MAC-adres*. Laagste wint. |
| **Priority** | Een cijfer dat je zelf kunt kiezen. Standaard `32768`. Je kiest een veelvoud van `4096`. Lager is beter. |
| **Root bridge** | De baas-switch. Elke poort op de root bridge staat altijd aan. |
| **Root port** | Op elke andere switch: de poort met de beste weg naar de baas. |
| **Designated port** | De poort die op een kabelstuk mag doorgeven. Elk kabelstuk heeft er één. |
| **Blocking / Alternate** | De poort die door de verkeersagent is afgesloten. Hij luistert wel mee, maar stuurt geen gewoon verkeer door. In de uitvoer zie je `Altn BLK`. |
| **PortFast** | Voor poorten met een pc eraan. De poort gaat meteen aan, zonder te wachten op de verkeersagent. |
| **BPDU Guard** | De portier op een pc-poort. Komt er toch een briefje van een switch binnen, dan zet hij de poort uit (`err-disabled`). |
| **Rapid-PVST+** | De snelle versie van STP. Hij is klaar in 1 tot 2 seconden. Oude STP doet er 30 tot 50 seconden over. |

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet drie Catalyst 2960-switches neer: **SW1**, **SW2** en **SW3**. Verbind ze in een **driehoek** met kruiskabels (copper cross-over):

- SW1 `GigabitEthernet0/1` naar SW2 `GigabitEthernet0/1`
- SW2 `GigabitEthernet0/2` naar SW3 `GigabitEthernet0/1`
- SW3 `GigabitEthernet0/2` naar SW1 `GigabitEthernet0/2`

Zet ook één pc (**PC1**) neer. Verbind hem met een rechte kabel met `FastEthernet0/1` van SW3. Wacht na het aansluiten even tot alle lampjes groen zijn.

### Oefening 1: Rapid-PVST+ aanzetten en de root bridge vinden

Geen paniek over de kring: Packet Tracer-switches hebben STP al standaard aan. Daarom ontstaat er geen storm. Wij zetten de snelle variant aan en kijken wie de baas is.

**Stap 1: Zet op alle drie de switches Rapid-PVST+ aan**

Doe dit op SW1, SW2 en SW3. Verander alleen de naam voor de prompt.

```cisco change
SW1> enable
SW1# configure terminal
SW1(config)# spanning-tree mode rapid-pvst
SW1(config)# end
```

**Stap 2: Kijk op elke switch wat STP ervan maakt**

```cisco safe
SW1# show spanning-tree
```

Voer dit commando op alle drie de switches uit. Je ziet twee blokken. Het blok **Root ID** is de baas. Het blok **Bridge ID** is de switch waar je nu op zit. Je ziet ongeveer dit (de getallen op jouw scherm zijn anders):

```text output
VLAN0001
  Spanning tree enabled protocol rstp
  Root ID    Priority    32769
             Address     0001.4321.AAAA
             Cost        4
             Port        1(GigabitEthernet0/1)
             Hello Time  2 sec  Max Age 20 sec  Forward Delay 15 sec

  Bridge ID  Priority    32769  (priority 32768 sys-id-ext 1)
             Address     0002.1634.BBBB
             Hello Time  2 sec  Max Age 20 sec  Forward Delay 15 sec
             Aging Time  20

Interface        Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- --------------------------------
Gi0/1            Root FWD 4         128.25   P2p
Gi0/2            Altn BLK 4         128.26   P2p
```

Zo lees je het:

- Staat bij `Root ID` hetzelfde `Address` als bij `Bridge ID`? Dan ben jij de root bridge. Op de root bridge staat in de uitvoer ook de zin `This bridge is the root`.
- De prioriteit is `32769`. Dat is `32768` plus het VLAN-nummer `1`. Zo is het Bridge ID opgebouwd.
- Heeft niemand zijn priority aangepast? Dan wint het **laagste MAC-adres**.
- Zoek in de tabel onderaan de rol `Altn` met status `BLK`. Dat is de afgesloten weg. In jouw driehoek is er **precies één** zo'n poort in het hele netwerk.

> [!LET OP] Schrijf op welke switch de root is en welke poort op `BLK` staat. In oefening 3 vergelijk je dit met de nieuwe situatie.

***

### Oefening 2: De root bridge zelf kiezen en de pc-poort beschermen

Laat je het aan de MAC-adressen over, dan wint soms een oude, trage switch. Dat wil je niet. Daarom kies je zelf de baas.

**Stap 1: Maak SW1 de root bridge voor VLAN 1**

```cisco change
SW1# configure terminal
SW1(config)# spanning-tree vlan 1 root primary
SW1(config)# end
```

Met `root primary` rekent de switch zelf een priority uit die lager is dan die van de huidige root. Je hoeft zelf geen getal te kiezen.

**Stap 2: Maak SW2 de reserve-baas**

Valt SW1 uit, dan moet SW2 het overnemen. Met `root secondary` krijgt SW2 een lage priority, maar iets hoger dan die van SW1.

```cisco change
SW2# configure terminal
SW2(config)# spanning-tree vlan 1 root secondary
SW2(config)# end
```

**Stap 3: Controleer op alle drie de switches**

```cisco safe
SW1# show spanning-tree vlan 1
```

Op SW1 zie je nu `This bridge is the root`. De `Priority` is lager dan `32769`. Kijk ook of de afgesloten poort (`Altn BLK`) nu bij een andere switch zit dan in oefening 1. Dat is normaal. Een nieuwe baas betekent een nieuwe boom.

**Stap 4: Zet PortFast en BPDU Guard op de pc-poort van SW3**

Een pc stuurt geen STP-briefjes, dus de poort hoeft niet te wachten. Hangt er toch een switch aan, dan moet de poort meteen dichtgaan.

```cisco change
SW3# configure terminal
SW3(config)# interface fastethernet0/1
SW3(config-if)# switchport mode access
SW3(config-if)# spanning-tree portfast
SW3(config-if)# spanning-tree bpduguard enable
SW3(config-if)# end
```

Controleer het resultaat:

```cisco safe
SW3# show spanning-tree interface fastethernet0/1 portfast
SW3# show running-config interface fastethernet0/1
```

> [!WARNING] Zet PortFast en BPDU Guard **alleen** op poorten voor pc's, printers en andere eindapparaten. Nooit op een poort naar een andere switch. Daar zou PortFast juist weer een kring kunnen laten ontstaan.

***

### Oefening 3: Mini-experiment, een switch steelt de baan van de root

Wat gebeurt er als iemand per ongeluk een veel te lage priority instelt? Dat probeer je nu uit. Zo zie je ook waarom je de root bridge zelf moet kiezen.

**Stap 1: Zet SW3 op een veel lagere priority dan SW1**

```cisco change
SW3# configure terminal
SW3(config)# spanning-tree vlan 1 priority 4096
SW3(config)# end
```

**Stap 2: Kijk wie nu de baas is**

```cisco safe
SW3# show spanning-tree vlan 1
SW1# show spanning-tree vlan 1
```

SW3 heeft nu priority `4097` (dat is `4096` plus VLAN `1`) en wint de verkiezing van SW1. Kijk op SW1: bij `Root ID` staat nu het adres van SW3 en SW1 heeft een **Root Port** gekregen. De boom is binnen een paar seconden opnieuw opgebouwd. Waarschijnlijk zit de `Altn BLK`-poort nu op een andere plek. Vergelijk dit met wat je in oefening 1 en 2 hebt opgeschreven.

Het risico: één verkeerd getal op één switch, en het hele netwerk verlegt zijn verkeer.

**Stap 3: Herstel de oude situatie**

```cisco change
SW3# configure terminal
SW3(config)# no spanning-tree vlan 1 priority
SW3(config)# end
```

Met `no spanning-tree vlan 1 priority` zet je de priority terug op de standaard `32768`. SW1 wordt weer de root bridge. Controleer het nog even met `show spanning-tree vlan 1`.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even uit je hoofd te beantwoorden.

1. Wie wint de verkiezing van root bridge, en wat gebeurt er als twee switches dezelfde priority hebben?
2. Switch A heeft priority `32768` en een heel laag MAC-adres. Switch B heeft priority `4096` en een hoog MAC-adres. Wie wordt de root bridge?
3. Je drie switches vormen een driehoek. Hoeveel kabelstukken (poorten) worden door STP afgesloten?
4. Waarom zet je PortFast én BPDU Guard op de poort van een pc?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | De switch met het **laagste Bridge ID** (eerst priority, dan het MAC-adres). Bij gelijke priority wint het **laagste MAC-adres**. |
| **Vraag 2** | **Switch B.** De priority telt eerst. Het MAC-adres telt pas mee als de priority gelijk is. |
| **Vraag 3** | **Eén poort** (aan één kant van één kabel staat `Altn BLK`). Zo is de kring doorbroken. Alle kabels blijven aangesloten. |
| **Vraag 4** | **PortFast** zorgt dat de pc direct online is, zonder te wachten. **BPDU Guard** zet de poort uit als er toch een switch aan hangt, zodat er geen lus of nep-root kan ontstaan. |

## Wat doe je als het niet werkt?

Is het netwerk traag, valt een poort uit of wint de verkeerde switch? Loop dan deze top 3 beginnersfouten langs:

1. **Je ziet de root bridge niet goed.** Kijk op alle drie de switches naar `show spanning-tree vlan 1` en vergelijk het `Address` bij `Root ID`. Staat overal hetzelfde adres? Dan is de verkiezing klaar. Staan er verschillende adressen, dan zijn de switches niet goed verbonden of ze draaien niet dezelfde STP-modus. Controleer `spanning-tree mode rapid-pvst` op alle drie.
2. **Een poort staat in `err-disabled`.** Zie je bij `show interfaces status` het woord `err-disabled`? Dan heeft BPDU Guard toegeslagen. Haal eerst de switch weg die niet aan die poort hoort. Zet daarna de poort weer aan met `shutdown` en daarna `no shutdown` in de interface-modus.
3. **Je hebt PortFast op een switch-poort gezet, of een priority die geen veelvoud van 4096 is.** PortFast hoort alleen op eindapparaten. En de priority moet een getal als `4096`, `8192` of `24576` zijn. Een ander getal wordt afgewezen.

## Aftekenlijst (klaar voor Onderwerp 10?)

Kun je alle vakjes hieronder met een gerust hart afvinken? Dan snap je STP en ben je helemaal klaar voor het volgende onderwerp!

- [ ] Ik kan in mijn eigen woorden uitleggen waarom een lus tussen switches een broadcast storm geeft.
- [ ] Ik weet dat de switch met de **laagste priority** (en daarna het laagste MAC-adres) de root bridge wordt.
- [ ] Ik kan in `show spanning-tree` een root port, een designated port en een `Altn BLK`-poort aanwijzen.
- [ ] Ik heb in Packet Tracer met `spanning-tree vlan 1 root primary` en `priority 4096` de root bridge laten verschuiven.
- [ ] Ik weet waarom ik PortFast en BPDU Guard op pc-poorten zet en nooit op een poort naar een switch.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over regels, padkosten en timers: [STP uitgebreid](cisco-stp-rstp-concepten-en-verkiezing)
- Door naar het volgende oefenonderwerp: [Onderwerp 10: EtherChannel](studievertraging-oefenen-etherchannel)
