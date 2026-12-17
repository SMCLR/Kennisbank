---
id: studievertraging-oefenen-storm-control-bpdu-guard
title: 'Onderwerp 48 oefenen (Storm-control en BPDU Guard): gebruikerspoorten veilig afsluiten in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Beveiliging
description: Leer in simpele taal hoe je gebruikerspoorten op een Cisco-switch beveiligt met PortFast, BPDU Guard, switchport nonegotiate, storm-control en een blackhole-VLAN voor ongebruikte poorten.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS 15.x (Catalyst 2960 in Packet Tracer)
difficulty: gemiddeld
tech: [Storm Control, BPDU Guard, PortFast, DTP, Blackhole VLAN, Cisco IOS, Catalyst, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, storm-control, bpdu guard, portfast, switchport nonegotiate, blackhole vlan, ongebruikte poorten, err-disabled, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-loopbescherming-stp-storm-control, cisco-stp-portfast-bpduguard, netwerk-storm-control-broadcast-storm-beperken, studievertraging-oefenen-port-security]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een schoolgebouw voor met twintig lokalen. In twee lokalen zitten leerlingen, de andere achttien staan leeg. Die lege lokalen laat je niet openstaan: je draait ze op slot (**afgesloten kamers**) en haalt alles eruit. Zo kan een inbreker daar niets vinden.

In de gebruikte lokalen hang je een **brandblusser** aan de muur. Begint er een klein vuurtje, dan blust die het meteen voordat het hele gebouw in brand staat. Op een switch werkt **storm-control** precies zo: schreeuwt een kapotte pc het netwerk vol met berichten (een broadcast storm), dan knijpt de switch die poort meteen af.

Daarnaast zet je drie extra sloten op elke werkpoort: **PortFast** laat een pc direct online gaan zonder wachten. **BPDU Guard** is de bewaker bij de deur: prikt iemand stiekem een eigen switch in het stopcontact, dan gaat de poort meteen op slot. En **switchport nonegotiate** plakt een bordje "niet onderhandelen" op de deur, zodat niemand stiekem een trunk-verbinding kan afdwingen.

> [!INFO] Deze beveiligingen horen op **gebruikerspoorten** (naar pc's en printers) of op **ongebruikte poorten**. Zet PortFast en BPDU Guard nooit op een uplink naar een andere switch.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **PortFast** | Snelle doorgang voor een pc of printer. De poort slaat de Spanning Tree-wachttijd (circa 30 seconden) over en is direct actief. |
| **BPDU** | Een "hallo, ik ben een switch"-bericht voor Spanning Tree. Een gewone pc stuurt dit nooit. |
| **BPDU Guard** | Bewaker op een PortFast-poort. Komt er toch een BPDU binnen, dan zet hij de poort op slot (`err-disabled`). |
| **DTP (`nonegotiate`)** | Dynamic Trunking Protocol onderhandelt automatisch over trunks. Met `switchport nonegotiate` zet je dat uit. |
| **Storm-control** | De brandblusser op een poort. Remt overmatig broadcast-verkeer af boven een gekozen percentage. |
| **Blackhole-VLAN** | Een leeg "zwart gat"-VLAN (bijv. VLAN 999) zonder router of apparaten. Ongebruikte poorten gaan hierin én op `shutdown`. |
| **Err-disabled** | Noodstop van een poort. De switch schakelt de poort zelf uit na een overtreding. |

> [!TIP] Wil je Spanning Tree even opfrissen? Kijk dan bij [Onderwerp 6: STP](studievertraging-oefenen-stp) of [Port security](studievertraging-oefenen-port-security).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze opstelling:

- **SW1** (Catalyst 2960-switch) met **PC1** op `FastEthernet0/1` en **PC2** op `FastEthernet0/2`.
- **SW-Fout** (tweede Catalyst 2960-switch), nog **niet** aangesloten.

Stel op PC1 en PC2 via *Desktop* > *IP Configuration* dit IP-plan in:

| Apparaat | Poort op SW1 | IP-adres | Masker | VLAN |
|---|---|---|---|---|
| **PC1** | `Fa0/1` | `192.168.10.11` | `255.255.255.0` | 10 (`WERKPLEK`) |
| **PC2** | `Fa0/2` | `192.168.10.12` | `255.255.255.0` | 10 (`WERKPLEK`) |
| **Lege poorten** | `Fa0/3-24`, `Gi0/1-2` | Geen | Geen | 999 (`BLACKHOLE`) |

### Oefening 1: Gebruikerspoorten beveiligen op SW1

We maken VLAN 10 aan en zetten op `Fa0/1` en `Fa0/2` alle beveiligingen aan: access-modus, geen DTP, PortFast, BPDU Guard en storm-control.

**Stap 1: Maak VLAN 10 aan en beveilig poort Fa0/1 en Fa0/2**

```cisco change
SW1> enable
SW1# configure terminal
SW1(config)# vlan 10
SW1(config-vlan)# name WERKPLEK
SW1(config-vlan)# exit
SW1(config)# interface range fastethernet0/1 - 2
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 10
SW1(config-if-range)# switchport nonegotiate
SW1(config-if-range)# spanning-tree portfast
SW1(config-if-range)# spanning-tree bpduguard enable
SW1(config-if-range)# end
```

Kort uitgelegd: `switchport mode access` zet de poort vast, `switchport nonegotiate` stopt DTP, `spanning-tree portfast` geeft direct verbinding en `spanning-tree bpduguard enable` zet de bewaker aan.

**Stap 2: Voeg storm-control toe (de brandblusser)**

Op een echte Catalyst-switch begrens je broadcasts bijvoorbeeld op 20% van de poortsnelheid:

```cisco change
SW1# configure terminal
SW1(config)# interface range fastethernet0/1 - 2
SW1(config-if-range)# storm-control broadcast level 20
SW1(config-if-range)# end
```

> [!LET OP] In sommige Packet Tracer-versies kent de 2960 `storm-control` niet (`% Invalid input detected`). Dat ligt aan de simulator, niet aan jou. Onthoud het commando en `show storm-control broadcast` wel voor echte switches.

**Stap 3: Controleer en test**

```cisco safe
SW1# show interfaces fastethernet0/1 switchport
SW1# show spanning-tree interface fastethernet0/1 detail
```

Check of `Negotiation of Trunking: Off` staat. Ping daarna vanaf PC1 naar PC2 (`ping 192.168.10.12`).

***

### Oefening 2: Ongebruikte poorten in een blackhole-VLAN

Alle lege poorten (`Fa0/3-24` en `Gi0/1-2`) gaan in VLAN 999 (`BLACKHOLE`) én op `shutdown`.

**Stap 1: Maak VLAN 999 aan en zet lege poorten uit**

```cisco change
SW1# configure terminal
SW1(config)# vlan 999
SW1(config-vlan)# name BLACKHOLE
SW1(config-vlan)# exit
SW1(config)# interface range fastethernet0/3 - 24, gigabitethernet0/1 - 2
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 999
SW1(config-if-range)# switchport nonegotiate
SW1(config-if-range)# shutdown
SW1(config-if-range)# end
```

Dubbele beveiliging: de deur zit op slot (`shutdown`), en zet iemand de poort ooit per ongeluk aan, dan belandt het apparaat alsnog in het lege VLAN 999.

**Stap 2: Controleer VLAN's en poortstatus**

```cisco safe
SW1# show vlan brief
SW1# show interfaces status
```

Voorbeelduitvoer van `show interfaces status`:

```text output
Port      Name               Status       Vlan       Duplex  Speed Type
Fa0/1                        connected    10         a-full  a-100 10/100BaseTX
Fa0/2                        connected    10         a-full  a-100 10/100BaseTX
Fa0/3                        disabled     999        auto    auto  10/100BaseTX
Fa0/4                        disabled     999        auto    auto  10/100BaseTX
```

***

### Oefening 3: Mini-fout-experiment, een vreemde switch op Fa0/1

**Stap 1: Haal PC1 los en sluit SW-Fout aan op Fa0/1**

Koppel PC1 los en verbind **SW-Fout** (`Fa0/1`) met `Fa0/1` op SW1 (cross-over of automatische kabel). Klik eventueel op *Fast Forward Time*. Zodra SW-Fout een BPDU stuurt, slaat BPDU Guard toe:

```text output
%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port FastEthernet0/1 with BPDU Guard enabled. Disabling port.
%PM-4-ERR_DISABLE: bpduguard error detected on Fa0/1, putting Fa0/1 in err-disable state
%LINK-5-CHANGED: Interface FastEthernet0/1, changed state to administratively down
```

Het lampje op `Fa0/1` van SW1 wordt **rood**. Check dit met `show interfaces status`: bij `Fa0/1` staat nu `err-disabled`.

**Stap 2: Herstel de poort**

Haal **SW-Fout** los, prik **PC1** weer in `Fa0/1` en herstart de poort:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/1
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
SW1(config-if)# end
```

Door PortFast wordt het lampje direct groen. Ping vanaf PC1 opnieuw `192.168.10.12`: het werkt weer!

> [!TIP] Globaal aanzetten voor alle access-poorten kan met `spanning-tree portfast default` en `spanning-tree portfast bpduguard default`. Trunks worden automatisch overgeslagen.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst uit je hoofd te beantwoorden.

1. Waarom zet je **BPDU Guard** bijna altijd samen met **PortFast** aan?
2. Wat voorkomt `switchport nonegotiate`?
3. Waarom zet je ongebruikte poorten in een **blackhole-VLAN** naast `shutdown`?
4. Wat doet **storm-control**, en met welke vergelijking onthoud je dat?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | PortFast slaat de Spanning Tree-wachttijd over. Hangt iemand er toch een switch aan, dan voorkomt BPDU Guard een lus door de poort op `err-disabled` te zetten. |
| **Vraag 2** | Het zet **DTP** uit, zodat een aanvaller niet automatisch een trunk kan afdwingen om andere VLAN's mee te lezen. |
| **Vraag 3** | Als extra vangnet: zet iemand de poort per ongeluk weer aan, dan komt het apparaat nog steeds in een leeg VLAN zonder toegang tot bedrijfsdata. |
| **Vraag 4** | Het remt overmatig broadcast-verkeer op een poort af, net als een **brandblusser** die een brandje stopt voordat het hele netwerk platligt. |

## Wat doe je als het niet werkt?

Krijg je een foutmelding of blijft een poort rood? Loop deze top 3 beginnersfouten langs:

1. **`switchport nonegotiate` geweigerd.** Zet de poort eerst vast met `switchport mode access` (of `trunk`); op een dynamische poort werkt dit niet.
2. **Poort blijft `err-disabled` na `no shutdown`.** Typ eerst `shutdown` en pas daarna `no shutdown`, nadat SW-Fout is losgekoppeld.
3. **PortFast of BPDU Guard op een uplink.** Dan gaat de verbinding naar de andere switch op `err-disabled`. Verwijder ze met `no spanning-tree portfast` en `no spanning-tree bpduguard enable`, en herstart de poort.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan met brandblussers en afgesloten kamers uitleggen waarom poortbeveiliging nodig is.
- [ ] Ik heb op SW1 een gebruikerspoort beveiligd met `switchport mode access`, `switchport nonegotiate`, `spanning-tree portfast` en `spanning-tree bpduguard enable`.
- [ ] Ik weet wat `storm-control broadcast level` doet en waarom Packet Tracer dit niet altijd kent.
- [ ] Ik heb ongebruikte poorten in VLAN 999 (`BLACKHOLE`) gezet en uitgezet met `shutdown`.
- [ ] Ik heb in het mini-fout-experiment een switch aangesloten, `err-disabled` gezien en de poort hersteld.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang: [Loopbescherming: STP, BPDU guard en storm control](cisco-loopbescherming-stp-storm-control)
- Uitgebreide uitleg: [PortFast en BPDU Guard op access-poorten](cisco-stp-portfast-bpduguard)
- Nog een laag beveiliging: [Onderwerp 14: Port security](studievertraging-oefenen-port-security)
