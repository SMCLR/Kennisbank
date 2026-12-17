---
id: studievertraging-oefenen-syslog
title: 'Onderwerp 34 oefenen (Syslog): meldingen verzamelen in een logboek in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Diensten
description: Leer in simpele taal hoe Syslog werkt op Cisco-apparaten, wat severity-levels 0 tot en met 7 betekenen en hoe je logging host, logging trap, service timestamps en show logging gebruikt in Packet Tracer.
kind: procedure
platform: Cisco IOS op routers, switches en Packet Tracer
version: Cisco IOS 15.x en Packet Tracer
difficulty: beginner
tech: [Syslog, Cisco IOS, UDP, Packet Tracer]
tags: [syslog, logging, logging host, logging trap, severity, show logging, service timestamps, udp 514, diensten, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-syslog-severity-logging-host, cisco-logging-klok-ntp, cisco-ios-syslog-buffered-trap-logging-beheer]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een groot kantoorgebouw voor met bij de ingang een portier met een dik **logboek**. Alles wat er gebeurt, schrijft de portier netjes op met datum en tijd: "09:02 – deur vergaderzaal open", "10:15 – brandmelder verdieping 2", "14:40 – verkeerde pas bij de ingang". Gaat er iets mis, dan lees je in dat ene logboek precies terug wat er gebeurde en hoe laat.

Routers en switches maken ook zulke meldingen aan, bijvoorbeeld als een kabel losraakt of een poort aangaat. Zonder hulp bewaren ze die alleen even in hun eigen geheugen. Valt de stroom uit, dan is alles weg. En bij twintig switches moet je overal apart kijken.

**Syslog** is het centrale logboek van je netwerk. Alle apparaten sturen hun meldingen automatisch door naar één **Syslog-server** (via **UDP-poort 514**). Met een getal van **0 tot en met 7** (het **severity-level**) bepaal je hoe ernstig een melding moet zijn om doorgestuurd te worden.

> [!INFO] Syslog werkt standaard via **UDP-poort 514**. Dat is snel, maar geeft geen ontvangstbevestiging: als de server uitstaat, merkt de router daar niets van.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Syslog** | Het systeem waarmee netwerkapparaten meldingen opschrijven en doorsturen. |
| **Syslog-server** | De centrale server die het logboek bijhoudt voor alle routers en switches samen. |
| **`logging host`** | Vertelt de router op welk IP-adres de Syslog-server staat. |
| **`logging trap`** | De filterknop: kiest vanaf welk ernst-niveau meldingen naar de server gaan. |
| **Severity-level (0–7)** | Cijfer voor de ernst van een melding: **0** is grootste paniek, **7** is het kleinste detail. |
| **`service timestamps`** | Zet datum en tijd (met milliseconden) voor elke logregel. |
| **`show logging`** | Laat de logging-instellingen en de lokale logbuffer op de router zien. |

### De 8 severity-levels op een rij

Gouden regel: **hoe lager het getal, hoe ernstiger de melding**. Met `logging trap` stuurt de router dat level **en alle lagere getallen** door.

| Level | Naam | Betekenis |
|---|---|---|
| **0** | `emergencies` | Noodgeval: systeem onbruikbaar. |
| **1** | `alerts` | Direct ingrijpen nodig. |
| **2** | `critical` | Kritieke fout. |
| **3** | `errors` | Foutmelding (bijv. `%LINK-3-UPDOWN`). |
| **4** | `warnings` | Waarschuwing: er dreigt een probleem. |
| **5** | `notifications` | Normale, belangrijke melding (bijv. `%LINEPROTO-5-UPDOWN`). |
| **6** | `informational` | Gewone informatieve berichten. |
| **7** | `debugging` | Uitgebreide details voor foutopsporing. |

> [!TIP] Ezelsbruggetje voor 0 t/m 7: **E**very **A**wesome **C**isco **E**ngineer **W**ill **N**eed **I**cecream **D**aily (`Emergencies` t/m `Debugging`).

## Stap voor stap oefenen (3 kleine opdrachten)

Bouw dit kleine lab in **Packet Tracer**: een Cisco **2911**-router (**R1**), een Catalyst **2960**-switch (**SW1**) en een **Server-PT** (**SRV-LOG**). Verbind `GigabitEthernet0/0` van R1 met `FastEthernet0/1` van SW1, en `FastEthernet0/2` van SW1 met `FastEthernet0` van SRV-LOG (beide straight-through).

**IP-plan (`192.168.10.0/24`):**

| Apparaat | Poort | IP-adres | Subnetmasker | Default Gateway |
|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` | n.v.t. |
| **SRV-LOG** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |

***

### Oefening 1: Tijdstempels en `logging host` instellen

**Stap 1: Stel SRV-LOG in**
Vul onder **Desktop -> IP Configuration** het IP-plan in (`192.168.10.10`, masker `255.255.255.0`, gateway `192.168.10.1`). Controleer onder **Services -> SYSLOG** dat **Service** op **On** staat.

**Stap 2: Configureer de klok, poort en Syslog op R1**

```cisco change
R1> enable
R1# clock set 11:30:00 17 Dec 2026
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# service timestamps log datetime msec
R1(config)# logging on
R1(config)# logging host 192.168.10.10
R1(config)# end
```

> [!LET OP] Oudere Packet Tracer-routers gebruiken soms `logging 192.168.10.10` (zonder `host`). Extra opties na `service timestamps log datetime msec` (zoals `localtime`) werken niet in elke Packet Tracer-versie.

**Stap 3: Test de verbinding**

```cisco safe
R1# ping 192.168.10.10
```

Krijg je `!!!!!`? Dan kan R1 de Syslog-server bereiken.

***

### Oefening 2: `logging trap` instellen en `show logging` lezen

We stellen het ernst-niveau in en wekken meldingen op met een virtuele testpoort (`Loopback0`).

**Stap 1: Zet `logging trap` op `informational` (level 0 t/m 6) en test met `Loopback0`**

```cisco change
R1# configure terminal
R1(config)# logging trap informational
R1(config)# interface loopback0
R1(config-if)# ip address 10.0.0.1 255.255.255.255
R1(config-if)# shutdown
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Kijk in het logboek op SRV-LOG**
Open **SRV-LOG** -> **Services -> SYSLOG**. Je ziet nu meldingen van `192.168.10.1` over `Loopback0`, compleet met tijdstempel.

**Stap 3: Controleer op R1 met `show logging`**

```cisco safe
R1# show logging
```

Voorbeelduitvoer:

```text output
Syslog logging: enabled (0 messages dropped, 0 messages rate-limited)
    Console logging: level debugging, 18 messages logged
    Buffer logging:  level debugging, 18 messages logged
    Trap logging: level informational, 12 message lines logged
        Logging to 192.168.10.10  (udp port 514, link up), 12 message lines logged

Log Buffer (4096 bytes):
*Dec 17 11:32:10.120: %LINK-5-CHANGED: Interface Loopback0, changed state to administratively down
*Dec 17 11:32:11.120: %LINEPROTO-5-UPDOWN: Line protocol on Interface Loopback0, changed state to down
*Dec 17 11:32:14.250: %LINK-3-UPDOWN: Interface Loopback0, changed state to up
*Dec 17 11:32:15.250: %LINEPROTO-5-UPDOWN: Line protocol on Interface Loopback0, changed state to up
```

Opbouw van `%LINK-3-UPDOWN`: `LINK` is het onderdeel (*facility*), `3` is het **severity-level** (`errors`), `UPDOWN` is de korte code (*mnemonic*).

***

### Oefening 3: Mini-fout-experiment — filter te streng gezet

We maken expres een veelgemaakte fout: we zetten `logging trap` te streng.

**Stap 1: Wis het logboek op SRV-LOG en kies `logging trap critical` (level 2)**

Klik op **SRV-LOG** -> **Services** -> **SYSLOG** -> **Clear Log**. Typ op **R1**:

```cisco change
R1# configure terminal
R1(config)# logging trap critical
R1(config)# interface loopback0
R1(config-if)# shutdown
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Vergelijk SRV-LOG met `show logging` op R1**

Het logboek op **SRV-LOG** blijft leeg, terwijl `show logging` op R1 de `Loopback0`-meldingen wél laat zien. Reden: `Loopback0` geeft meldingen op level **3** en **5**, maar `critical` (level 2) laat alleen **0, 1 en 2** door.

**Stap 3: Herstel het filter naar `informational` (level 6)**

```cisco change
R1# configure terminal
R1(config)# logging trap informational
R1(config)# interface loopback0
R1(config-if)# shutdown
R1(config-if)# no shutdown
R1(config-if)# end
```

Kijk nog eens op **SRV-LOG**: de meldingen stromen direct weer binnen!

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even uit je hoofd te beantwoorden.

1. Welk severity-level is ernstiger: **level 2 (`critical`)** of **level 6 (`informational`)**?
2. Je stelt op R1 `logging trap warnings` (level 4) in. Welke severity-levels worden dan naar de Syslog-server gestuurd?
3. Je ziet in de uitvoer van `show logging` de regel `%LINEPROTO-5-UPDOWN: Line protocol on Interface Loopback0, changed state to up`. Welk severity-level heeft deze melding?
4. Waarom zet je `service timestamps log datetime msec` aan op een router?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **Level 2 (`critical`)** is ernstiger: lager getal = groter probleem. |
| **Vraag 2** | **Levels 0 t/m 4** (`emergencies` t/m `warnings`). Levels 5, 6 en 7 worden niet gestuurd. |
| **Vraag 3** | **Level 5 (`notifications`)**: het cijfer tussen de streepjes (`-5-`). |
| **Vraag 4** | Dan krijgt elke regel **datum en tijd** (met milliseconden), zodat je gebeurtenissen op tijdvolgorde kunt terugzoeken. |

## Wat doe je als het niet werkt?

Komen er geen meldingen binnen op SRV-LOG? Loop deze top 3 fouten langs:

1. **Geen verbinding of verkeerd IP bij `logging host`.** Test eerst met `ping 192.168.10.10` vanaf R1 en check met `show logging` of het juiste IP-adres bij `Logging to ...` staat.
2. **Syslog-dienst staat uit op SRV-LOG.** Controleer op de server onder **Services -> SYSLOG** of **Service** echt op **On** staat.
3. **`logging trap` staat te streng.** Staat `Trap logging` in `show logging` op `critical` (2) of `errors` (3), dan mis je meldingen op level 5 of 6. Zet het filter op `logging trap informational`.

> [!TIP] Staat er een oude datum zoals `Mar 1 1993` bij je logs? Zet de klok gelijk met `clock set` (of gebruik later NTP).

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen waarom een centrale Syslog-server handiger is dan losse logboeken.
- [ ] Ik weet dat Syslog via **UDP 514** werkt en dat **0** het ernstigst is en **7** het minst ernstig.
- [ ] Ik heb in Packet Tracer `service timestamps log datetime msec`, `logging host` en `logging trap` ingesteld.
- [ ] Ik kan met `show logging` het trap-level, server-IP en severity-cijfer aflezen.
- [ ] Ik heb met het mini-fout-experiment gezien wat een te streng `logging trap`-level doet.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over Syslog en buffers: [Cisco syslog: logging host, severity-levels en logbuffer](cisco-syslog-severity-logging-host)
- Klok automatisch gelijkzetten met NTP: [Cisco logging, klok en NTP](cisco-logging-klok-ntp)
