---
id: studievertraging-oefenen-packet-tracer-simulatie
title: Onderwerp 18 oefenen (Simulation Mode): PDU's, OSI-lagen en de Event List in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Lab
description: Leer in simpele taal hoe je in Packet Tracer Simulation Mode een PDU stap voor stap volgt, per apparaat de OSI-lagen bekijkt en de Event List gebruikt om fouten op te sporen.
kind: procedure
platform: Cisco Packet Tracer (IOS-routers, Catalyst-switches en pc's)
version: Cisco Packet Tracer 8.x
difficulty: beginner
tech: [Packet Tracer, Simulation Mode, PDU, OSI-model, ICMP, ARP, Cisco IOS]
tags: [packet tracer, simulation mode, pdu, osi-model, event list, icmp, arp, troubleshooting, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-lab, cisco-troubleshooting-osi-methode, cisco-diagnose-ping-werkt-niet, cisco-icmp-ndp-ping-traceroute]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je online schoenen bestelt en het pakketje komt niet aan. Dan gok je niet wat er misging, maar open je de **track-and-trace**. Je ziet precies elke halte: *opgehaald*, *sorteercentrum A*, *sorteercentrum B*. Blijft het bij sorteercentrum A hangen, dan weet je meteen waar je moet zoeken.

In **Cisco Packet Tracer** werkt **Simulation Mode** precies zo. Normaal staat Packet Tracer op **Realtime Mode**: alles gaat op echte snelheid en je ziet alleen of een ping lukt of faalt.

Zet je **Simulation Mode** aan, dan zet je het netwerk op pauze. Elk datapakketje — een **PDU** — verschijnt als een envelopje. Met één klik gaat het envelopje één halte verder. In de **Event List** zie je de hele track-and-trace, en door op het envelopje te klikken zie je precies welke **OSI-lagen** elk apparaat gebruikt.

> [!INFO] In Simulation Mode zie je niet alleen *dat* een ping faalt, maar ook bij *welk apparaat* en op *welke OSI-laag* het pakketje stopt.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Realtime / Simulation Mode** | Gewone snelheid versus slowmotion-stand waarin jij elke stap zelf doorklikt. |
| **PDU (Protocol Data Unit)** | De nette naam voor een netwerkpakketje. In Packet Tracer is dit het gekleurde envelopje. |
| **Simple PDU** | Een snelle ping die je met het envelopje-icoon tussen twee pc's stuurt. |
| **Event List** | De track-and-trace-lijst rechts in beeld: elke regel is één stap bij een apparaat. |
| **Capture / Forward** | De knop waarmee je het envelopje één halte verder laat reizen. |
| **Edit Filters** | Het zeefje voor de Event List, zodat je alleen relevante protocollen (zoals `ICMP` en `ARP`) ziet. |
| **OSI-lagen (In / Out Layers)** | De lagen waarop een apparaat het pakketje leest: Laag 1 (kabel), Laag 2 (MAC-adres op een switch) en Laag 3 (IP-adres op een router). |

> [!TIP] Wil je eerst nog oefenen met het opbouwen van een klein netwerk? Kijk dan bij [Onderwerp 11: Integraal Lab](studievertraging-oefenen-lab).

## Stap voor stap oefenen (3 kleine opdrachten)

Bouw in Packet Tracer deze opstelling met twee netwerken, zodat je het verschil ziet tussen een **pc**, een **switch** en een **router**.

**Topologie:**
- **PC1** (`FastEthernet0`) — rechte kabel — **SW1** (`FastEthernet0/1`, Catalyst 2960)
- **SW1** (`GigabitEthernet0/1`) — rechte kabel — **R1** (`GigabitEthernet0/0`, router 2911 of 1941)
- **R1** (`GigabitEthernet0/1`) — rechte kabel — **SW2** (`GigabitEthernet0/1`, Catalyst 2960)
- **SW2** (`FastEthernet0/1`) — rechte kabel — **PC2** (`FastEthernet0`)

**IP-plan:**

| Apparaat | Poort | IP-adres | Subnetmasker | Default Gateway |
|---|---|---|---|---|
| **PC1** | FastEthernet0 | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |
| **R1** | GigabitEthernet0/0 | `192.168.10.1` | `255.255.255.0` | n.v.t. |
| **R1** | GigabitEthernet0/1 | `192.168.20.1` | `255.255.255.0` | n.v.t. |
| **PC2** | FastEthernet0 | `192.168.20.10` | `255.255.255.0` | `192.168.20.1` |

### Oefening 1: Opstelling bouwen en testen in Realtime Mode

Stel op **PC1** en **PC2** via **Desktop** -> **IP Configuration** de adressen uit de tabel in. SW1 en SW2 hoeven geen configuratie.

**Stap 1: Configureer de twee poorten op router R1**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip address 192.168.20.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Controleer de poorten op R1**

```cisco safe
R1# show ip interface brief
```

Bij beide poorten moet `up` en `up` staan:

```text output
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.10.1    YES manual up                    up
GigabitEthernet0/1     192.168.20.1    YES manual up                    up
Vlan1                  unassigned      YES unset  administratively down down
```

**Stap 3: Test met ping vanaf PC1**

Open op **PC1** de **Command Prompt** en typ `ping 192.168.20.10`. De eerste ping kan één keer mislukken door ARP; daarna zie je `Reply from 192.168.20.10`.

***

### Oefening 2: PDU volgen in Simulation Mode en de Event List

**Stap 1: Zet Simulation Mode aan en filter het verkeer**
1. Klik rechtsonder op **Simulation** (naast **Realtime**). Het **Simulation Panel** met de **Event List** opent zich.
2. Klik op **Show All/None** tot *Visible Events* leeg is.
3. Klik op **Edit Filters** en vink onder **IPv4** alleen **ICMP** en **ARP** aan.

**Stap 2: Stuur een Simple PDU en klik stap voor stap door**
1. Klik op **Add Simple PDU** (gesloten envelopje, of toets `P`).
2. Klik eerst op **PC1** en daarna op **PC2**.
3. Klik steeds op **Capture / Forward** (pijltje naar rechts) en volg het envelopje: `PC1` -> `SW1` -> `R1` -> `SW2` -> `PC2`, en weer terug naar `PC1`. Onderaan verschijnt `Successful`.

Een stukje van je **Event List** ziet er zo uit:

```text output
Time(sec)  Last Device  At Device  Type
0.000      --           PC1        ICMP
0.001      PC1          SW1        ICMP
0.002      SW1          R1         ICMP
0.003      R1           SW2        ICMP
0.004      SW2          PC2        ICMP
```

> [!LET OP] Zie je eerst **ARP**-envelopjes? Dat gebeurt als een apparaat het MAC-adres van de volgende halte nog niet kent. Klik rustig door tot ARP klaar is; daarna gaat ICMP verder.

***

### Oefening 3: OSI-lagen per apparaat vergelijken

**Stap 1: Kijk in het pakketje bij switch SW1**
1. Klik in de **Event List** op het gekleurde vierkantje in de kolom **Info** bij `At Device: SW1` (`ICMP`).
2. Op het tabblad **OSI Model** zie je bij **In Layers** en **Out Layers** alleen **Layer 1** en **Layer 2** actief. Layer 3 blijft leeg: een gewone switch leest alleen MAC-adressen.

**Stap 2: Kijk in het pakketje bij router R1**
1. Klik nu in de **Event List** op het vierkantje bij `At Device: R1` (`ICMP`).
2. Bij **R1** zijn **Layer 1**, **Layer 2** én **Layer 3** actief.
3. Vergelijk **Inbound PDU Details** met **Outbound PDU Details**: op **Layer 3** blijven `SRC IP` (`192.168.10.10`) en `DST IP` (`192.168.20.10`) gelijk, maar op **Layer 2** veranderen de MAC-adressen voor het nieuwe netwerk.

**Stap 3: Check waarom R1 de weg wist**

```cisco safe
R1# show ip route
R1# show arp
```

In `show ip route` staan beide netwerken als `C` (Connected) en in `show arp` staan de bijbehorende MAC-adressen.

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Tot welke OSI-laag pakt **SW1** (Catalyst 2960) een ICMP-pakketje uit?
2. Wat verandert router **R1** aan het pakketje: de IP-adressen of de MAC-adressen?
3. Waarom zet je in **Edit Filters** meestal alleen `ICMP` en `ARP` aan?
4. Wat betekent een **rood kruisje** op een envelopje in Simulation Mode?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Tot en met **Layer 2** (Ethernet/MAC). Een gewone switch kijkt niet naar Layer 3 (IP). |
| **Vraag 2** | De **MAC-adressen** (Layer 2) veranderen; de bron- en doel-**IP-adressen** (Layer 3) blijven gelijk. |
| **Vraag 3** | Zo blijft de **Event List** schoon en raak je niet afgeleid door achtergrondverkeer (zoals STP of CDP). |
| **Vraag 4** | Het pakketje is daar **weggegooid (dropped)**. Klik op het vierkantje in de Event List om op **OSI Model** te lezen waarom. |

## Wat doe je als het niet werkt?

1. **Verkeerd protocolfilter.** Staat `ICMP` uit in **Edit Filters**, dan zie je geen envelopje bij een ping. Controleer *Visible Events* onderin het Simulation Panel.
2. **Event List staat vol met oude testen.** Klik op **Reset Simulation** (of verwijder oude PDU's met **Delete**) voor een schone lijst.
3. **Vergeten terug te schakelen naar Realtime Mode.** Lijkt een gewone ping in de Command Prompt vast te lopen? Klik rechtsonder weer op **Realtime**.

### Mini-fout-experiment: De verkeerde gateway op PC1

1. Zet op **PC1** (**Desktop** -> **IP Configuration**) de **Default Gateway** expres op `192.168.10.99`.
2. Klik in **Simulation Mode** op **Reset Simulation** (filter op `ARP` en `ICMP`) en stuur een **Simple PDU** van PC1 naar PC2.
3. Klik op **Capture / Forward**: PC1 stuurt een **ARP-vraag** voor `192.168.10.99`. R1 negeert die (want R1 is `.1`) en het ICMP-pakketje krijgt een **rood kruisje** op PC1 zelf.
4. Zet de Default Gateway op PC1 weer terug naar `192.168.10.1` en test opnieuw.

> [!TIP] Zie je ergens een rood kruisje? Open altijd direct het **PDU Information**-venster op die regel: onderaan **OSI Model** staat letterlijk waarom het pakketje stopte.

## Aftekenlijst (klaar met Onderwerp 18?)

- [ ] Ik ken het verschil tussen **Realtime Mode** en **Simulation Mode**.
- [ ] Ik kan de **Event List** filteren op alleen `ICMP` en `ARP`.
- [ ] Ik heb een **Simple PDU** met **Capture / Forward** van PC1 naar PC2 en terug gevolgd.
- [ ] Ik heb gezien dat SW1 tot **Layer 2** werkt en R1 tot **Layer 3** (nieuwe MAC-adressen, zelfde IP-adressen).
- [ ] Ik heb het mini-fout-experiment gedaan en gezien hoe een rood kruisje de fout aanwijst.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Foutzoeken per OSI-laag: [Troubleshooting met de OSI-methode](cisco-troubleshooting-osi-methode)
- Als een ping niet aankomt: [Diagnose: ping werkt niet](cisco-diagnose-ping-werkt-niet)
- Meer over ping en ICMP: [ICMP, NDP, ping en traceroute](cisco-icmp-ndp-ping-traceroute)
