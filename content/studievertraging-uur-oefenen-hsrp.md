---
id: studievertraging-oefenen-hsrp
title: Onderwerp 29 oefenen (HSRP): twee routers delen één gateway in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal hoe HSRP twee routers laat samenwerken achter één virtuele default gateway, met standby ip, priority, preempt en show standby brief.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco HSRP v1 en v2
difficulty: gemiddeld
tech: [HSRP, FHRP, Routing, Default Gateway, Cisco IOS, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, hsrp, fhrp, standby, priority, preempt, virtuele gateway, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-hsrp-configuratie-verificatie, cisco-hsrp-preempt-tracking, cisco-hsrp-beide-active]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een school voor met één balie bij de ingang. Daar zit een conciërge die iedereen de weg wijst. Wordt die ene conciërge ziek, dan loopt alles vast. De oplossing: je zet **twee conciërges** op het rooster. De ene zit achter de balie (**Active**) en de tweede zit op de reservebank (**Standby**). Valt de eerste uit, dan schuift de tweede binnen een paar seconden achter dezelfde balie. Voor de leerlingen verandert er niets: zij lopen nog steeds naar precies dezelfde balie.

In een netwerk werkt een **default gateway** net zo. Op elke pc vul je maar **één** gateway-IP in. Valt die router uit, dan zitten alle pc's zonder verbinding, zelfs als er een tweede router naast staat.

**HSRP (Hot Standby Router Protocol)** hoort bij **FHRP (First Hop Redundancy Protocol)**. Met HSRP delen twee Cisco-routers één **virtueel IP-adres** — de gezamenlijke balie. Alle pc's gebruiken dat virtuele IP als default gateway. De **Active**-router stuurt het verkeer door. De **Standby**-router luistert mee met korte hallo-berichten. Blijft het stil bij de Active-router? Dan neemt de Standby-router het virtuele IP vanzelf over.

> [!INFO] HSRP is van Cisco. Andere bekende FHRP-protocollen zijn **VRRP** (open standaard voor meerdere merken) en **GLBP** (ook van Cisco, verdeelt verkeer over routers).

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **FHRP** | Verzamelnaam voor protocollen die zorgen voor een reserve-gateway (HSRP, VRRP, GLBP). |
| **HSRP** | Cisco-protocol waarmee twee routers samen één virtuele default gateway delen. |
| **Virtueel IP (VIP)** | Het gedeelde balie-adres dat je als default gateway op de pc's invult. |
| **Active router** | De conciërge achter de balie: verwerkt nu het verkeer voor het virtuele IP. |
| **Standby router** | De reserve-conciërge: neemt de balie direct over als de Active router uitvalt. |
| **Groepsnummer** | Het nummer van de samenwerking (bijv. `1`). Beide routers moeten hetzelfde nummer hebben. |
| **Priority** | Cijfer van `0` t/m `255` (standaard `100`). De **hoogste** priority wordt Active. |
| **Preempt** | Zorgt dat de hoofdconciërge zijn plek weer **terugpakt** zodra hij terug is. |

> [!TIP] Vuistregel: **hoogste priority wint**, en **preempt** pakt de Active-rol terug na herstel.

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet dit neer: **1 pc** (`PC1`), **1 Catalyst 2960-switch** (`SW1`, niets op instellen) en **2 Cisco 2911-routers** (`R1` en `R2`). Verbind met rechte netwerkkabels: `PC1` (`Fa0`) ↔ `SW1` (`Fa0/1`), `R1` (`Gi0/0`) ↔ `SW1` (`Gi0/1`), `R2` (`Gi0/0`) ↔ `SW1` (`Gi0/2`).

**IP-plan (`192.168.10.0/24`):**

| Apparaat | Interface | IP-adres | Masker | Gateway / HSRP-rol |
|---|---|---|---|---|
| `PC1` | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | Gateway `192.168.10.1` |
| `R1` | `GigabitEthernet0/0` | `192.168.10.2` | `255.255.255.0` | Active (groep `1`, priority `110`, preempt) |
| `R2` | `GigabitEthernet0/0` | `192.168.10.3` | `255.255.255.0` | Standby (groep `1`, priority `100`) |
| Virtueel | HSRP groep `1` | `192.168.10.1` | `255.255.255.0` | Gedeelde gateway |

Stel op `PC1` (Desktop → IP Configuration) eerst `192.168.10.10`, masker `255.255.255.0` en Default Gateway `192.168.10.1` in.

### Oefening 1: Eigen IP en virtueel IP instellen op `R1` en `R2`

Geef elke router zijn eigen IP en stel samen het virtuele IP `192.168.10.1` in groep `1` in.

**Stap 1: Stel `R1` in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.2 255.255.255.0
R1(config-if)# standby version 2
R1(config-if)# standby 1 ip 192.168.10.1
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Stel `R2` in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 192.168.10.3 255.255.255.0
R2(config-if)# standby version 2
R2(config-if)# standby 1 ip 192.168.10.1
R2(config-if)# no shutdown
R2(config-if)# end
```

> [!LET OP] Op een Cisco 2911 in Packet Tracer werkt `standby version 2` normaal gesproken prima. Krijg je op een ouder routermodel in Packet Tracer een foutmelding op die regel? Laat `standby version 2` dan op **beide** routers weg; HSRP versie 1 werkt voor deze oefening net zo goed.

**Stap 3: Test vanaf `PC1`**

Open de Command Prompt op `PC1` en ping het virtuele IP:

```cmd safe
ping 192.168.10.1
```

Krijg je antwoord? Dan staat de gedeelde balie open.

***

### Oefening 2: `R1` als baas aanwijzen met `priority` en `preempt`

Standaard hebben `R1` en `R2` allebei priority `100`. Bij gelijke stand wint vaak het hoogste IP (`R2`). Wij willen dat `R1` altijd de hoofdconciërge is, dus verhogen we de priority op `R1` naar `110` en zetten we `preempt` aan.

**Stap 1: Priority en preempt instellen op `R1`**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# standby 1 priority 110
R1(config-if)# standby 1 preempt
R1(config-if)# end
```

**Stap 2: Controleren met `show standby brief`**

```cisco safe
R1# show standby brief
```

Uitvoer op `R1`:

```text output
                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State    Active          Standby         Virtual IP
Gig0/0      1    110 P Active   local           192.168.10.3    192.168.10.1
```

Doe hetzelfde op `R2` (`show standby brief`). Daar staat `Pri 100`, geen `P`, en `State Standby` met `Active 192.168.10.2`. De letter `P` op `R1` laat zien dat `preempt` actief is.

***

### Oefening 3: Failover testen (ziek worden en herstellen)

**Stap 1: Start op `PC1` een doorlopende ping**

```cmd safe
ping -t 192.168.10.1
```

**Stap 2: Laat `R1` uitvallen**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# shutdown
R1(config-if)# end
```

Op `PC1` mis je hooguit 1 tot 3 pings, daarna loopt de ping gewoon door! Draai op `R2` het commando `show standby brief`: `R2` staat nu op `Active` (`local`). De reserve-conciërge heeft het overgenomen.

**Stap 3: Zet `R1` weer aan**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# no shutdown
R1(config-if)# end
```

Wacht een paar seconden en bekijk `show standby brief` op `R1`. Dankzij `priority 110` en `preempt` is `R1` weer `Active` en `R2` weer `Standby`.

## Kleine testvragen (check of je het snapt)

1. Welk IP vul je op `PC1` in als default gateway: dat van `R1`, van `R2` of het virtuele IP?
2. `R1` heeft priority `100` en `R2` heeft priority `120` (beide met `preempt`). Wie wordt `Active`?
3. Wat betekent de letter `P` in `show standby brief`?
4. `R1` (priority `110`) komt terug na een storing, maar `R2` (priority `100`) blijft `Active`. Wat ben je op `R1` vergeten?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Het **virtuele IP** (`192.168.10.1`). |
| **Vraag 2** | **`R2`**, want de hoogste priority (`120`) wint. |
| **Vraag 3** | Dat **`preempt`** is ingesteld op die interface. |
| **Vraag 4** | **`standby 1 preempt`** op `R1`. |

## Wat doe je als het niet werkt?

1. **Beide routers staan op `Active`.** Ze horen elkaars hallo-berichten niet. Controleer of groepsnummer (`1`), HSRP-versie (`version 2`) en subnet op beide routers gelijk zijn.
2. **`PC1` kan het virtuele IP niet pingen.** Check met `show ip interface brief` of `Gig0/0` op `up/up` staat (`no shutdown` vergeten?) en of `PC1` in `192.168.10.0/24` zit.
3. **`R1` pakt `Active` na herstel niet terug.** Kijk bij `show standby brief` op `R1`: ontbreekt de `P` achter de priority, dan staat `standby 1 preempt` niet aan.

## Mini-fout-experiment (zie zelf waarom `preempt` nodig is)

Zet `preempt` expres even uit op `R1` en laat de poort uitvallen:

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# no standby 1 preempt
R1(config-if)# shutdown
```

Wacht tot `R2` op `Active` staat (`show standby brief`) en zet `R1` weer aan:

```cisco change
R1(config-if)# no shutdown
R1(config-if)# end
```

Check `show standby brief` op `R1`: ondanks priority `110` blijft `R1` op `Standby` staan! Zonder `preempt` stuurt de herstelde conciërge de invaller niet weg. Herstel het daarna met `standby 1 preempt` onder `interface gigabitethernet0/0` en zie `R1` direct weer `Active` worden.

## Aftekenlijst (klaar met dit onderwerp?)

- [ ] Ik kan uitleggen waarom één fysieke gateway een zwakke plek is en hoe HSRP dat oplost.
- [ ] Ik ken de begrippen **Active**, **Standby**, **virtueel IP**, **priority** en **preempt**.
- [ ] Ik heb `standby 1 ip`, `standby 1 priority` en `standby 1 preempt` werkend gekregen in Packet Tracer.
- [ ] Ik kan `show standby brief` lezen en de Active- en Standby-router aanwijzen.
- [ ] Ik heb failover getest met `shutdown` / `no shutdown` en het mini-fout-experiment uitgevoerd.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang (tracking, timers en Layer 3-switches): [Cisco HSRP configureren en verifiëren](cisco-hsrp-configuratie-verificatie)
- Storingen oplossen als beide routers Active zijn: [HSRP: beide routers Active oplossen](cisco-hsrp-beide-active)
