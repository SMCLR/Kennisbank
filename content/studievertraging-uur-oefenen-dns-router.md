---
id: studievertraging-oefenen-dns-router
title: 'Onderwerp 36 oefenen (DNS): namen vertalen naar IP-adressen in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Diensten
description: Leer in simpele taal hoe DNS werkt als het telefoonboek van het netwerk, hoe je een DNS-server instelt in Packet Tracer en hoe een router namen opzoekt met ip name-server, ip domain-lookup en ip host.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco IOS 15.x en Packet Tracer
difficulty: beginner
tech: [DNS, Cisco IOS, Packet Tracer, nslookup]
tags: [dns, ip name-server, ip domain-lookup, ip host, nslookup, a-record, router, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-ip-dns-server-router-forwarder, studievertraging-oefenen-dhcp, dns-resolving-proces]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Denk aan de contactenlijst op je telefoon. Als je je moeder belt, tik je geen lang nummer in, maar kies je gewoon **Mama**. Je telefoon zoekt het nummer erbij. Precies dat doet **DNS (Domain Name System)**: het is **het telefoonboek van het netwerk**.

Mensen onthouden makkelijk namen zoals `web.lab.local`, maar computers en routers praten met cijfers zoals `192.168.10.10`. Met DNS vraagt jouw pc aan de **DNS-server**: "Welk IP-adres hoort bij `web.lab.local`?" De DNS-server bladert door zijn telefoonboek en antwoordt `192.168.10.10`. Pas daarna maakt je pc verbinding.

Op een Cisco-router kun je twee dingen doen: de router naar een echte DNS-server sturen (`ip name-server`), of zelf een paar vaste namen op een kladblaadje in de router schrijven (`ip host`).

> [!INFO] DNS gebruikt meestal **UDP-poort 53**. Werkt `ping 192.168.10.10` wel, maar `ping web.lab.local` niet? Dan is je netwerk in orde, maar hapert het telefoonboek (DNS).

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **DNS** | Het telefoonboek van het netwerk: vertaalt een naam naar een IP-adres. |
| **DNS-server** | Het apparaat dat het telefoonboek bewaart en vragen beantwoordt. |
| **A-record** | Eén regel in het telefoonboek die een naam koppelt aan een IPv4-adres (`web.lab.local` -> `192.168.10.10`). |
| **`nslookup`** | Testcommando op je pc waarmee je direct bij de DNS-server een naam opzoekt. |
| **`ip domain-lookup`** | Zet op een Cisco-router het opzoeken van namen via DNS aan. |
| **`no ip domain-lookup`** | Zet DNS-opzoeken op de router uit, zodat een typfout niet blijft hangen. |
| **`ip name-server`** | Het IP-adres van de DNS-server dat je op de router invult. |
| **`ip host`** | Een klein eigen telefoonboekje in het geheugen van de router zelf. |

> [!TIP] Krijgen jouw pc's hun DNS-adres automatisch via DHCP? Kijk dan ook bij [Onderwerp 13: DHCP](studievertraging-oefenen-dhcp).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats **R1** (router 1941), **SW1** (switch 2960), **SRV1** (Server-PT) en **PC1**. Verbind met rechte kabels: `GigabitEthernet0/0` van **R1** naar `FastEthernet0/24` van **SW1**, **SRV1** naar `FastEthernet0/1` en **PC1** naar `FastEthernet0/2`.

Gebruik dit IP-plan:

| Apparaat | Interface | IP-adres | Subnetmasker | Gateway | DNS-server |
|---|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` | n.v.t. | `192.168.10.10` |
| **SRV1** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` | `192.168.10.10` |
| **PC1** | `FastEthernet0` | `192.168.10.20` | `255.255.255.0` | `192.168.10.1` | `192.168.10.10` |

Zet eerst het IP-adres op **R1**:

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
```

Vul daarna op **SRV1** en **PC1** via **Desktop -> IP Configuration** de adressen uit het IP-plan in en controleer met `ping 192.168.10.1` en `ping 192.168.10.10` of het netwerk werkt.

### Oefening 1: DNS-server in Packet Tracer instellen en testen met `nslookup`

**Stap 1: Zet DNS aan op SRV1 en voeg A-records toe**

1. Klik op **SRV1** en open **Services -> DNS**.
2. Zet **DNS Service** op **On**.
3. Voeg twee **A Record**-regels toe en klik telkens op **Add**:
   - `web.lab.local` -> `192.168.10.10`
   - `r1.lab.local` -> `192.168.10.1`

**Stap 2: Test vanaf PC1 via Desktop -> Command Prompt**

```cmd safe
nslookup web.lab.local
ping web.lab.local
```

Je ziet dat `nslookup` het antwoord direct van `192.168.10.10` ophaalt:

```text output
Server:  192.168.10.10
Address: 192.168.10.10

Name:    web.lab.local
Address: 192.168.10.10
```

Ook `ping web.lab.local` en `http://web.lab.local` in de **Web Browser** van PC1 werken nu direct.

> [!LET OP] Packet Tracer ondersteunt alleen eenvoudige `nslookup <naam>`-opdrachten. Uitgebreide vlaggen zoals `nslookup -type=mx` werken in Packet Tracer meestal niet.

***

### Oefening 2: De router R1 koppelen aan de DNS-server

Nu leren we **R1** waar het telefoonboek staat met `ip domain-lookup` en `ip name-server`.

**Stap 1: Stel DNS in op R1**

```cisco change
R1# configure terminal
R1(config)# ip domain-lookup
R1(config)# ip name-server 192.168.10.10
R1(config)# end
```

**Stap 2: Test vanaf R1 met een naam**

```cisco safe
R1# ping web.lab.local
```

Je ziet eerst de vertaling via `192.168.10.10` en daarna de uitroeptekens:

```text output
Translating "web.lab.local"...domain server (192.168.10.10) [OK]

Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 192.168.10.10, timeout is 2 seconds:
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 0/0/1 ms
```

> [!LET OP] Op een echte Cisco-router bestaat soms `ip dns server` om de router zelf als DNS-server te laten werken. In Packet Tracer werkt dat meestal niet; gebruik daar altijd een Server-PT als DNS-server.

***

### Oefening 3: Een eigen klein telefoonboekje op de router met `ip host`

Heb je geen DNS-server, of wil je een paar vaste namen altijd paraat hebben? Zet ze dan lokaal op de router met `ip host`.

**Stap 1: Voeg twee lokale namen toe op R1**

```cisco change
R1# configure terminal
R1(config)# ip host pc1 192.168.10.20
R1(config)# ip host srv1 192.168.10.10
R1(config)# end
```

**Stap 2: Bekijk de host-tabel en ping de korte naam**

```cisco safe
R1# show hosts
R1# ping pc1
```

In `show hosts` zie je jouw vaste namen (`perm` = permanent) en de ingestelde DNS-server:

```text output
Default domain is not set
Name/address lookup uses domain service
Name servers are 192.168.10.10

Host                      Port  Flags      Age Type   Address(es)
pc1                       None  (perm, OK)  0   IP    192.168.10.20
srv1                      None  (perm, OK)  0   IP    192.168.10.10
```

De router kijkt **altijd eerst** in zijn eigen `ip host`-lijst voordat hij de DNS-server vraagt.

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Wat koppelt een **A-record** op een DNS-server aan elkaar?
2. Op PC1 werkt `ping 192.168.10.10` wel, maar `ping web.lab.local` niet. Waar ligt de fout waarschijnlijk?
3. Wat is het verschil tussen `ip name-server` en `ip host` op een Cisco-router?
4. Waarom gebruiken beheerders in kleine labs zonder DNS-server vaak `no ip domain-lookup`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Een leesbare naam (zoals `web.lab.local`) en een **IPv4-adres** (zoals `192.168.10.10`). |
| **Vraag 2** | Bij **DNS** (DNS-dienst uit, spelfout in het A-record of verkeerde DNS-server op PC1). |
| **Vraag 3** | `ip name-server` wijst naar een **externe DNS-server**; `ip host` slaat een **vaste naam** lokaal op de router op. |
| **Vraag 4** | Anders zoekt de router elke typfout op als domeinnaam en moet je steeds secondenlang wachten. |

## Wat doe je als het niet werkt?

Loop deze top 3 fouten langs als namen niet worden vertaald:

1. **DNS staat nog op `Off` op SRV1.** In Packet Tracer staat de DNS-dienst standaard uit. Check **Services -> DNS** en zet hem op **On**.
2. **Verkeerd of leeg DNS-adres.** Controleer op PC1 of **DNS Server** op `192.168.10.10` staat. Check op R1 met `show hosts` of `ip name-server` goed staat en of `ip domain-lookup` aan staat.
3. **Typfout in het A-record.** Vergelijk de spelling van `web.lab.local` op SRV1 letter voor letter met wat je intypt bij `nslookup` of `ping`.

### Mini-fout-experiment: zie zelf het verschil tussen IP en DNS

1. Zet op **SRV1** bij **Services -> DNS** de **DNS Service** tijdelijk op **Off**.
2. Typ op **PC1** eerst `ping 192.168.10.10` (werkt wel!) en daarna `ping web.lab.local` en `nslookup web.lab.local` (mislukt!).
3. Typ op **R1** `ping pc1` in: dat werkt **nog wel**, omdat `pc1` in het eigen kladblaadje (`ip host`) staat.
4. Zet op **SRV1** de **DNS Service** weer op **On** en controleer dat `nslookup web.lab.local` weer werkt.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen waarom DNS het telefoonboek van het netwerk heet en wat een A-record is.
- [ ] Ik heb in Packet Tracer de DNS-server aangezet en A-records aangemaakt.
- [ ] Ik heb vanaf PC1 met `nslookup` getest dat een naam naar een IP-adres wordt vertaald.
- [ ] Ik heb op R1 `ip domain-lookup` en `ip name-server` ingesteld en via een naam gepingd.
- [ ] Ik heb op R1 een lokale naam gemaakt met `ip host` en gecontroleerd met `show hosts`.
- [ ] Ik heb het mini-fout-experiment gedaan en herken het verschil tussen een netwerkfout en een DNS-fout.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang op Cisco-routers: [DNS-server en forwarder op een Cisco-router](cisco-ip-dns-server-router-forwarder)
- Aansluitend oefenen met automatisch DNS uitdelen: [Onderwerp 13: DHCP](studievertraging-oefenen-dhcp)
