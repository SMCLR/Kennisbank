---
id: studievertraging-oefenen-acl-vty
title: Onderwerp 46 oefenen (ACL op VTY): SSH-toegang beperken met access-class in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Beveiliging
description: Leer in simpele taal hoe je SSH-toegang op de VTY-lijnen van een Cisco-router beperkt met een standaard ACL en access-class, zodat alleen de beheer-pc naar binnen mag.
kind: procedure
platform: Cisco IOS op routers/switches en Packet Tracer
version: Cisco IOS 15.x en Packet Tracer
difficulty: gemiddeld
tech: [ACL, SSH, VTY, Cisco IOS, Packet Tracer]
tags: [acl, vty, access-class, ssh, standaard acl, ip access-list standard, beveiliging, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-acl-vty-access-class, cisco-acl-troubleshooting, studievertraging-acl, studievertraging-oefenen-beveiliging]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een school voor met een **beheerdeur** naar de technische ruimte. Er zit al een goed slot op (dat is **SSH** met een wachtwoord). Toch kan elke leerling vanaf de gang naar die deur lopen en eindeloos proberen het slot te kraken.

Daarom zet je een bewaker voor de deur met één simpele regel: **alleen de conciërgekamer mag de beheerdeur openen**. Komt er iemand uit een klaslokaal? Dan stuurt de bewaker diegene direct weg, nog voordat hij een wachtwoord mag intikken.

Op een Cisco-router werkt dat precies zo. De **VTY-lijnen** zijn de digitale beheerdeuren voor SSH. Met een **standaard ACL** (`ip access-list standard`) maak je de gastenlijst met toegestane IP-adressen. Met **`access-class`** hang je die lijst op de VTY-lijnen. Alleen de beheer-pc mag nog naar binnen; elke andere pc krijgt direct een dichte deur.

> [!INFO] Voor verkeer *door* een routerpoort gebruik je `ip access-group`. Voor beheertoegang *tot* de router zelf via VTY gebruik je altijd **`access-class`**.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **VTY-lijn (`line vty`)** | Virtuele beheerdeur op een router of switch om op afstand in te loggen met SSH. |
| **SSH** | Versleutelde verbinding waarmee je veilig op afstand commando's typt op een router of switch. |
| **Standaard ACL** | Simpele gastenlijst die alleen kijkt naar het **bron-IP-adres** (wie klopt er aan?). |
| **`ip access-list standard`** | Commando waarmee je een standaard ACL met een naam maakt, zoals `VTY-BEHEER`. |
| **`access-class`** | Commando op `line vty` waarmee je de ACL vastmaakt aan de beheerdeur. |
| **Richting `in`** | Verkeer dat **binnenkomt** op de VTY-lijn (iemand logt in *op* jouw router). |
| **Impliciete `deny any`** | Onzichtbare laatste regel onder elke ACL: sta je niet op de lijst, dan kom je er niet in. |

> [!TIP] Eerst even opfrissen hoe ACL's werken? Kijk bij [ACL (uitgebreid)](studievertraging-acl).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet neer: **R1** (Cisco 2911-router), **SW1** (2960-switch), **PC-Beheer** (conciërgekamer) en **PC-Gast** (gang). Verbind alles met rechte koperkabels: `R1 g0/0` -> `SW1 g0/1`, `PC-Beheer Fa0` -> `SW1 Fa0/1` en `PC-Gast Fa0` -> `SW1 Fa0/2`.

Gebruik dit **IP-plan** (`192.168.10.0/24`):

| Apparaat | Interface | IP-adres | Subnetmasker | Default gateway |
|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` | n.v.t. |
| **PC-Beheer** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |
| **PC-Gast** | `FastEthernet0` | `192.168.10.20` | `255.255.255.0` | `192.168.10.1` |

Stel eerst de IP-adressen in op **PC-Beheer** en **PC-Gast** (*Desktop -> IP Configuration*).

### Oefening 1: SSH aanzetten op R1 en testen zonder bewaker

Eerst maken we SSH werkend en zien we dat nog **iedereen** mag aankloppen.

**Stap 1: Geef R1 een IP-adres en schakel SSH in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# ip domain-name lab.local
R1(config)# username beheer secret Welkom123
R1(config)# crypto key generate rsa
```

Kies bij de vraag naar het aantal bits voor `1024` en druk op Enter. Maak daarna SSH v2 en de VTY-lijnen af:

```cisco change
R1(config)# ip ssh version 2
R1(config)# line vty 0 4
R1(config-line)# login local
R1(config-line)# transport input ssh
R1(config-line)# end
```

**Stap 2: Controleer SSH op R1 en test vanaf beide pc's**

```cisco safe
R1# show ip ssh
```

Open op **PC-Beheer** en **PC-Gast** de *Command Prompt* en log in:

```cmd safe
ssh -l beheer 192.168.10.1
```

Vul `Welkom123` in. Beide pc's komen nu op `R1>`. Log op beide pc's weer uit met `exit`.

***

### Oefening 2: Standaard ACL maken en met `access-class` koppelen

Nu zetten we alleen **PC-Beheer** (`192.168.10.10`) op de gastenlijst.

**Stap 1: Maak de standaard ACL op R1**

```cisco change
R1# configure terminal
R1(config)# ip access-list standard VTY-BEHEER
R1(config-std-nacl)# permit host 192.168.10.10
R1(config-std-nacl)# deny any
R1(config-std-nacl)# exit
```

We schrijven `deny any` er bewust bij zodat je straks bij `show access-lists` de tellers ziet oplopen wanneer PC-Gast wordt tegengehouden.

> [!LET OP] Op echte routers gebruik je vaak `deny any log` om meldingen te loggen. In Packet Tracer werkt `log` op VTY-ACL's niet in elke versie. Met `deny any` zie je de teller wel altijd betrouwbaar oplopen.

**Stap 2: Koppel de ACL op de VTY-lijnen**

```cisco change
R1(config)# line vty 0 4
R1(config-line)# access-class VTY-BEHEER in
R1(config-line)# end
```

> [!TIP] Een Catalyst-switch (2960) heeft 16 VTY-lijnen (`line vty 0 15`). Zet `access-class` altijd op **alle** VTY-lijnen van je apparaat, anders blijft er een achterdeur open.

**Stap 3: Controleer je instellingen**

```cisco safe
R1# show access-lists
R1# show running-config
```

***

### Oefening 3: Testen met toegestane en geweigerde pc

**Stap 1: Test vanaf PC-Beheer (`192.168.10.10`)**

```cmd safe
ssh -l beheer 192.168.10.1
```

Je krijgt direct de wachtwoordvraag en logt zonder probleem in op `R1>`. De conciërgekamer mag dus naar binnen! Log daarna weer uit met `exit`.

**Stap 2: Test vanaf PC-Gast (`192.168.10.20`)**

```cmd safe
ssh -l beheer 192.168.10.1
```

Je krijgt **geen** wachtwoordvraag meer. Packet Tracer weigert de verbinding direct:

```text output
[Connection to 192.168.10.1 refused by remote host]
```

**Stap 3: Bekijk het bewijs in de ACL-tellers op R1**

```cisco safe
R1# show access-lists
```

Voorbeelduitvoer:

```text output
Standard IP access list VTY-BEHEER
    10 permit host 192.168.10.10 (1 match(es))
    20 deny any (1 match(es))
```

Regel 10 liet **PC-Beheer** door (`1 match(es)`) en regel 20 blokkeerde **PC-Gast** (`1 match(es)`). Met `show users` zie je ook live wie er is ingelogd.

***

### Mini-fout-experiment: wat gebeurt er bij `out` in plaats van `in`?

Veel studenten halen `in` en `out` door elkaar. Test dit even veilig op **R1**:

```cisco change
R1# configure terminal
R1(config)# line vty 0 4
R1(config-line)# no access-class VTY-BEHEER in
R1(config-line)# access-class VTY-BEHEER out
R1(config-line)# end
```

Probeer nu vanaf **PC-Gast** opnieuw `ssh -l beheer 192.168.10.1`. Opeens mag **PC-Gast weer naar binnen!** Waarom? Omdat `out` alleen uitgaande SSH-sessies *vanaf* R1 filtert. Voor inkomende beheersessies staat de deur dus weer open. Zet het direct terug:

```cisco change
R1# configure terminal
R1(config)# line vty 0 4
R1(config-line)# no access-class VTY-BEHEER out
R1(config-line)# access-class VTY-BEHEER in
R1(config-line)# end
```

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Welk commando zet je op `line vty 0 4`: `ip access-group` of `access-class`?
2. Je wilt het hele subnet `192.168.10.0/24` toestaan voor SSH. Welke `permit`-regel schrijf je?
3. Je ACL heet `VTY-BEHEER`, maar je typt `access-class vty-beheer in` (kleine letters). Wat gebeurt er?
4. Waarom beveilig je op een switch `line vty 0 15` en niet alleen `line vty 0 4`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **`access-class`**. `ip access-group` gebruik je alleen op netwerkinterfaces (zoals `g0/0`). |
| **Vraag 2** | `permit 192.168.10.0 0.0.0.255` (`0.0.0.255` is het wildcard-masker voor `/24`). |
| **Vraag 3** | ACL-namen zijn **hoofdlettergevoelig**. Omdat `vty-beheer` niet bestaat, is de filter niet actief en kan iedereen alsnog inloggen. |
| **Vraag 4** | Een switch heeft 16 VTY-lijnen (`0` t/m `15`); anders blijven lijnen `5 15` onbeschermd. |

## Wat doe je als het niet werkt?

Loop deze top 3 beginnersfouten langs als SSH niet werkt zoals verwacht:

1. **Verkeerde richting (`out` i.p.v. `in`).** Check met `show running-config` onder `line vty` of er echt `access-class VTY-BEHEER in` staat.
2. **Spelfout of verkeerde hoofdletter in de ACL-naam.** Vergelijk `show access-lists` letter voor letter met de naam onder `line vty`.
3. **Jezelf buitengesloten met een fout IP-adres.** Staat er per ongeluk `192.168.10.11` in plaats van `.10`? Klik in Packet Tracer op de **CLI** van R1 (consolekabel) en herstel de regel.

> [!TIP] Op een echte router op afstand check je altijd eerst je eigen IP met `show users` voordat je `access-class` aanzet.

## Aftekenlijst (klaar voor het volgende onderwerp?)

Kun je alle vakjes afvinken? Dan beheers je VTY-beveiliging met een standaard ACL!

- [ ] Ik ken het verschil tussen `ip access-group` (interface) en `access-class` (`line vty`).
- [ ] Ik heb in Packet Tracer SSH v2 ingesteld op R1 en getest vanaf twee pc's.
- [ ] Ik heb een standaard ACL gemaakt met `ip access-list standard` en gekoppeld met `access-class ... in`.
- [ ] Ik heb getest dat **PC-Beheer** mag inloggen en **PC-Gast** wordt geweigerd.
- [ ] Ik kan met `show access-lists` de tellers lezen en weet waarom `out` niet werkt voor inkomende SSH.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang en praktijkvangnet (`reload in 10`): [Cisco VTY-lijnen beveiligen met access-class en SSH](cisco-acl-vty-access-class)
- Fouten opsporen in ACL's: [Cisco ACL-troubleshooting](cisco-acl-troubleshooting)
