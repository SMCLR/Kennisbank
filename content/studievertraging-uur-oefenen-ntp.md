---
id: studievertraging-oefenen-ntp
title: Onderwerp 33 oefenen (NTP): alle netwerkklokken gelijk zetten in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Diensten
description: Leer in simpele taal hoe NTP alle klokken in een netwerk gelijk zet met clock set, ntp master en ntp server, en waarom gelijke tijd onmisbaar is voor logs.
kind: procedure
platform: Cisco IOS op routers en switches in Packet Tracer
version: Cisco IOS (NTPv3 / NTPv4)
difficulty: beginner
tech: [NTP, Cisco IOS, Syslog, Packet Tracer]
tags: [ntp, clock set, ntp server, ntp master, show ntp status, show clock, logs, tijdsynchronisatie, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-logging-klok-ntp, cisco-ntp-configuratie-authenticatie, pt-dns-http-mail-ntp-syslog-servers, cisco-syslog-meldingen-severity-lezen]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je op een school bent met dertig lokalen. In elk lokaal hangt een klok, maar elke klok staat anders: lokaal 1 loopt tien minuten voor, lokaal 5 loopt een kwartier achter en de aula staat nog op gisteravond. Niemand weet meer wanneer de bel gaat of wie er te laat was.

De oplossing is simpel: er hangt één **hoofdklok** bij de ingang. Alle andere klokken in de school kijken steeds naar die hoofdklok en zetten zichzelf op de seconde gelijk.

In een netwerk doet **NTP (Network Time Protocol)** precies dat. Eén apparaat is de hoofdklok (**NTP-server**). Alle andere routers, switches en servers (**NTP-clients**) vragen via UDP-poort 123 hoe laat het is en passen hun klok automatisch aan.

Waarom is dat zo belangrijk? Vooral voor **logs (logboeken)**. Stel dat er om 14:15 uur een storing is. Als de router zegt dat de fout om 14:15 was, de switch denkt dat het 1993 is en de firewall zegt 16:02, dan kun je de meldingen nooit op volgorde leggen. Met NTP staat bij elke logregel in het hele netwerk dezelfde tijd.

> [!INFO] Zonder NTP begint een router of switch na een herstart vaak weer op een oude standaarddatum. Daarom gebruik je in echte netwerken altijd NTP.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **NTP** | Network Time Protocol: de afspraak waarmee apparaten via het netwerk automatisch de juiste tijd ophalen. |
| **NTP-server** | De hoofdklok van het netwerk die de tijd uitdeelt aan andere apparaten. |
| **NTP-client** | Een router of switch die luistert naar de NTP-server en zijn eigen klok aanpast. |
| **Stratum** | De afstand tot een echte atoomklok (`1` t/m `15`). Lager is betrouwbaarder. `Stratum 16` betekent: niet gesynchroniseerd. |
| **`ntp master`** | Commando waarmee een router zichzelf als hoofdklok mag gebruiken, ook zonder internet. Handig in een lab. |
| **Tijdstempel (timestamp)** | De datum en tijd vooraan elke logregel, zodat je precies ziet wanneer iets gebeurde. |

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats twee **2911-routers** (of 1941-routers): **R1** en **R2**. Verbind `GigabitEthernet0/0` van **R1** met `GigabitEthernet0/0` van **R2** via een crossover-kabel (of de bliksem-kabel).

| Apparaat | Rol | Poort | IP-adres | Subnetmasker |
|---|---|---|---|---|
| **R1** | Hoofdklok (NTP-server) | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` |
| **R2** | Volgklok (NTP-client) | `GigabitEthernet0/0` | `192.168.10.2` | `255.255.255.0` |

> [!LET OP] In Packet Tracer kennen routers (zoals de 2911) het commando `ntp master`, maar veel 2960-switches niet. Gebruik daarom twee routers, of een **Server-PT** met de NTP-dienst op `On`.

### Oefening 1: Verbinding bouwen en de klok zetten met `clock set`

Eerst zorgen we dat R1 en R2 elkaar kunnen pingen. Daarna zetten we de klok op R1 handmatig goed.

**Stap 1: Stel R1 in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Stel R2 in en test met `ping`**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 192.168.10.2 255.255.255.0
R2(config-if)# no shutdown
R2(config-if)# end
```

```cisco safe
R2# ping 192.168.10.1
```

Zie je uitroeptekens (`!!!!!`)? Dan werkt de verbinding.

**Stap 3: Bekijk de klok en zet hem op R1 handmatig goed**

```cisco safe
R1# show clock
```

Meestal staat er een oude datum (bijvoorbeeld in 1993). Zet de klok op **R1** nu goed in privileged EXEC (`#`), dus **niet** in `configure terminal`:

```cisco change
R1# clock set 14:30:00 17 Dec 2026
```

Controleer daarna met `show clock`:

```cisco safe
R1# show clock
```

```text output
14:30:05.120 UTC Thu Dec 17 2026
```

Kijk ook even op **R2** met `show clock`: die loopt nog steeds helemaal achter.

***

### Oefening 2: R1 als hoofdklok (`ntp master`) en R2 als client (`ntp server`)

Nu maken we van R1 de hoofdklok en laten we R2 automatisch meebewegen.

**Stap 1: Zet `ntp master` aan op R1**

```cisco change
R1# configure terminal
R1(config)# ntp master 3
R1(config)# end
```

**Stap 2: Wijs op R2 naar R1 als NTP-server**

```cisco change
R2# configure terminal
R2(config)# ntp server 192.168.10.1
R2(config)# end
```

**Stap 3: Controleer op R2 met `show ntp status` en `show clock`**

NTP heeft even tijd nodig. Klik in Packet Tracer twee of drie keer op **Fast Forward Time** (de dubbele pijltjes onderin) en check daarna de status:

```cisco safe
R2# show ntp status
R2# show clock
```

Voorbeelduitvoer van `show ntp status`:

```text output
Clock is synchronized, stratum 4, reference is 192.168.10.1
nominal freq is 250.0000 Hz, actual freq is 249.9990 Hz, precision is 2**19
reference time is EE8A1234.12345678 (14:31:10.000 UTC Thu Dec 17 2026)
clock offset is 0.00 msec, root delay is 0.00 msec
root dispersion is 12.00 msec, peer dispersion is 0.12 msec
```

Let op drie dingen:
- `Clock is synchronized`: R2 loopt gelijk met R1.
- `stratum 4`: R1 had stratum `3`, dus R2 krijgt automatisch één hoger (`4`).
- `reference is 192.168.10.1`: R2 haalt de tijd echt bij R1 op.

Bij `show clock` op R2 staat nu dezelfde datum en tijd als op R1.

***

### Oefening 3: Zien waarom tijd belangrijk is voor logs

Zet op R2 datum- en tijdstempels aan voor logregels en maak een test-interface aan:

```cisco change
R2# configure terminal
R2(config)# service timestamps log datetime msec
R2(config)# interface loopback 0
R2(config-if)# ip address 10.0.0.1 255.255.255.255
R2(config-if)# end
```

Bekijk nu het logboek van R2:

```cisco safe
R2# show logging
```

Onderaan zie je een melding met de echte datum en tijd ervoor:

```text output
*Dec 17 14:32:18.412: %LINEPROTO-5-UPDOWN: Line protocol on Interface Loopback0, changed state to up
```

Als er nu een kabel uitvalt, staat op zowel R1 als R2 dezelfde tijd in het logboek. Zo leg je bij een storing alle gebeurtenissen moeiteloos op volgorde.

> [!TIP] Een sterretje (`*`) voor een tijdstempel betekent in Cisco IOS dat de klok nog niet volledig betrouwbaar of gesynchroniseerd is. Op een echte router verdwijnt dat sterretje zodra NTP stabiel loopt; in Packet Tracer blijft het soms toch staan.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst uit je hoofd te beantwoorden.

1. In welke modus typ je `clock set`, en in welke modus typ je `ntp server`?
2. R1 heeft `ntp master 3`. Welk stratum krijgt R2 na synchronisatie?
3. Je ziet bij `show ntp status`: `Clock is unsynchronized, stratum 16`. Wat betekent dat?
4. Waarom zijn logs zonder NTP lastig te gebruiken bij een storing?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | `clock set` typ je in privileged EXEC (`R1#`); `ntp server` in global configuration (`R2(config)#`). |
| **Vraag 2** | **Stratum 4.** Elke stap weg van de bron telt er `1` bij op. |
| **Vraag 3** | R2 is **niet** gesynchroniseerd met een NTP-server. `Stratum 16` betekent altijd ongesynchroniseerd. |
| **Vraag 4** | De tijdstempels tussen routers en switches kloppen niet met elkaar, waardoor je de volgorde van fouten niet kunt zien. |

## Wat doe je als het niet werkt?

Blijft R2 op `Clock is unsynchronized` staan? Controleer deze top 3 fouten:

1. **Geen IP-verbinding.** Kan R2 de server niet pingen (`ping 192.168.10.1`), dan komt er geen tijd binnen. Controleer IP-adressen en `no shutdown`.
2. **Te kort gewacht.** NTP synchroniseert niet direct. Klik in Packet Tracer een paar keer op **Fast Forward Time** en kijk opnieuw met `show ntp status`.
3. **Verkeerde serverinstelling of poort geblokkeerd.** Check op R1 of `ntp master` aanstaat en op R2 of het IP-adres bij `ntp server` klopt. In grotere netwerken moet **UDP-poort 123** openstaan.

### Mini-fout-experiment: wat zie je als de hoofdklok fout staat?

Maak op **R2** expres een typfout in het serveradres en kijk wat er gebeurt:

```cisco change
R2# configure terminal
R2(config)# no ntp server 192.168.10.1
R2(config)# ntp server 192.168.10.99
R2(config)# end
```

Klik een paar keer op **Fast Forward Time** en controleer de status:

```cisco safe
R2# show ntp status
```

R2 valt terug naar `Clock is unsynchronized, stratum 16, no reference clock`. Herstel daarna `192.168.10.1` (en verwijder `192.168.10.99`), spoel vooruit en controleer dat R2 weer op `synchronized` springt.

## Aftekenlijst (klaar voor het volgende onderwerp?)

Kun je alle vakjes afvinken? Dan snap je NTP en kun je door!

- [ ] Ik kan uitleggen wat NTP doet en waarom gelijke tijd belangrijk is voor logs.
- [ ] Ik kan de tijd instellen met `clock set` en bekijken met `show clock`.
- [ ] Ik heb in Packet Tracer R1 als `ntp master` en R2 als `ntp server`-client ingesteld.
- [ ] Ik kan met `show ntp status` aflezen of de klok `synchronized` is, wat het stratum is en welke server wordt gebruikt.
- [ ] Ik weet wat `stratum 16` betekent en welke top 3 fouten ik controleer als NTP niet werkt.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer over tijdzones en syslog: [Cisco logging, tijd en NTP (uitgebreid)](cisco-logging-klok-ntp)
- Verdere verdieping: [Cisco NTP-configuratie en authenticatie](cisco-ntp-configuratie-authenticatie)
- Oefenen met een Server-PT: [Packet Tracer servers: DNS, HTTP, Mail, NTP en Syslog](pt-dns-http-mail-ntp-syslog-servers)
