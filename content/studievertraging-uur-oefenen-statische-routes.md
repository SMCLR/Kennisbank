---
id: studievertraging-oefenen-statische-routes
title: 'Onderwerp 12 oefenen (Statische routes): de weg wijzen aan een router in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal hoe je een router met statische routes en een default route de weg wijst, hoe je de routingtabel leest en waarom het terugpad ook een route nodig heeft.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco IOS (syntaxis van ip route is stabiel)
difficulty: gemiddeld
tech: [Statische routes, Default route, Routingtabel, Cisco IOS, Router, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, statische route, default route, ip route, next-hop, exit-interface, routingtabel, show ip route, terugroute, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-lab, cisco-statische-routes-default-route]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je staat op een kruispunt met wegwijzers. Er hangen borden: *"Naar Utrecht: rechtdoor"* en *"Naar Zwolle: links"*. Onderaan hangt één bord met *"Alle andere richtingen: naar de snelweg"*. Je hoeft dus niet elke stad op een bord te hebben. Wat niet op een bord staat, stuur je gewoon richting de snelweg.

Een **router** is zo'n kruispunt. Hij krijgt een pakketje en vraagt zich af: *"Welke kant moet dit op?"* Daarvoor kijkt hij in zijn **routingtabel**. Dat is zijn lijst met wegwijzers. Een **statische route** is een bord dat jij zelf met de hand ophangt. De **default route** is het bord *"alle andere richtingen"*.

Er is één valkuil. Een ping is een **heen- en terugreis**. Ook de router aan de andere kant heeft dus een bord nodig dat naar jou terugwijst. Vergeet je dat, dan komt je ping aan, maar het antwoord raakt de weg kwijt.

> [!INFO] Een router kent van zichzelf alleen de netwerken waar hij **direct aan vastzit**. De rest moet je hem leren, bijvoorbeeld met de hand (statisch).

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Routingtabel** | De lijst met wegwijzers van de router. Je bekijkt hem met `show ip route`. |
| **Statische route** | Een wegwijzer die jij zelf ophangt met `ip route`. Hij verandert nooit vanzelf. |
| **Next-hop** | Het adres van de *volgende router* op de weg. "Geef het pakketje maar aan die buurman." |
| **Exit-interface** | De *deur* van je eigen router waar het pakketje door naar buiten gaat, bijvoorbeeld `GigabitEthernet0/1`. |
| **Default route** | Het bord "alle andere richtingen". Hij heet `0.0.0.0 0.0.0.0` en past op elk adres. |
| **C** | In `show ip route`: **C**onnected. Het netwerk zit direct aan een eigen interface. |
| **L** | In `show ip route`: **L**ocal. Het eigen IP-adres van de router zelf (altijd `/32`). |
| **S** | In `show ip route`: **S**tatic. Een route die jij met de hand hebt ingesteld. |
| **S\*** | Een statische route die ook de **default route** is. De ster betekent "kandidaat-standaardroute". |

> [!TIP] Kort verschil tussen next-hop en exit-interface: bij **next-hop** zeg je *"geef het aan die buurman met dit adres"*. Bij **exit-interface** zeg je *"stuur het maar door deze deur"*. Op Ethernet-kabels (zoals in dit lab) kies je bijna altijd de **next-hop**.

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw dit netwerkje met twee routers (bijvoorbeeld 2911) en twee pc's:

```text safe
PC1 ---- R1 ======= R2 ---- PC2
```

Verbind de apparaten met kabels zo:

- PC1 (`FastEthernet0`) met R1 `GigabitEthernet0/0` (rechte kabel, eigen LAN 1).
- R1 `GigabitEthernet0/1` met R2 `GigabitEthernet0/1` (kruiskabel, de verbinding tussen de routers).
- R2 `GigabitEthernet0/0` met PC2 (`FastEthernet0`) (kruiskabel, eigen LAN 2).

Dit is het IP-plan. Typ het precies zo over:

| Apparaat | Interface | IP-adres | Masker | Default gateway |
|---|---|---|---|---|
| PC1 | FastEthernet0 | `192.168.1.10` | `255.255.255.0` | `192.168.1.1` |
| R1 | Gi0/0 (LAN 1) | `192.168.1.1` | `255.255.255.0` | niet nodig |
| R1 | Gi0/1 (naar R2) | `10.0.0.1` | `255.255.255.252` | niet nodig |
| R2 | Gi0/1 (naar R1) | `10.0.0.2` | `255.255.255.252` | niet nodig |
| R2 | Gi0/0 (LAN 2) | `192.168.2.1` | `255.255.255.0` | niet nodig |
| PC2 | FastEthernet0 | `192.168.2.10` | `255.255.255.0` | `192.168.2.1` |

De pc's stel je in via **Desktop** en dan **IP Configuration**.

### Oefening 1: Interfaces aanzetten en de routingtabel lezen

Eerst geven we elke router zijn eigen adressen. Daarna kijken we wat de router al weet zonder dat wij iets uitleggen.

**Stap 1: Stel R1 in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip address 10.0.0.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Stel R2 in**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R2
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 192.168.2.1 255.255.255.0
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# interface gigabitethernet0/1
R2(config-if)# ip address 10.0.0.2 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# end
```

**Stap 3: Bekijk de routingtabel van R1**

```cisco safe
R1# show ip route
```

Je ziet ongeveer dit (de uitleg bovenaan met alle codes laten we weg):

```text output
Gateway of last resort is not set

     10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C       10.0.0.0/30 is directly connected, GigabitEthernet0/1
L       10.0.0.1/32 is directly connected, GigabitEthernet0/1
     192.168.1.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.1.0/24 is directly connected, GigabitEthernet0/0
L       192.168.1.1/32 is directly connected, GigabitEthernet0/0
```

R1 kent alleen zijn eigen netwerken: twee keer **C** (de netwerken aan zijn kabels) en twee keer **L** (zijn eigen adressen). Van `192.168.2.0/24` weet hij niets. Er is nog geen bord opgehangen.

**Stap 4: Probeer te pingen vanaf PC1**

Open op PC1 **Desktop** en dan **Command Prompt**. Typ `ping 192.168.2.10`. Dit lukt nog niet: R1 weet niet waar `192.168.2.0/24` is en meldt iets als `Destination host unreachable`.

***

### Oefening 2: Statische routes ophangen (heen én terug)

Nu hangen we op elke router een bord op voor het netwerk aan de andere kant. De volgorde van het commando is: `ip route <netwerk> <masker> <next-hop>`.

**Stap 1: Leer R1 waar LAN 2 is (via R2)**

```cisco change
R1# configure terminal
R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.0.2
R1(config)# end
```

Lees dit als: *"Alles voor 192.168.2.0/24? Geef het aan de buurman op 10.0.0.2."*

**Stap 2: Leer R2 waar LAN 1 is (via R1), het terugpad**

```cisco change
R2# configure terminal
R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.0.1
R2(config)# end
```

**Stap 3: Controleer alleen de statische routes**

```cisco safe
R1# show ip route static
```

```text output
S    192.168.2.0/24 [1/0] via 10.0.0.2
```

De **S** staat voor *Static*. Het getal `[1/0]` hoef je nu nog niet te onthouden.

**Stap 4: Ping over twee routers heen**

Typ op PC1 in de Command Prompt:

```text safe
ping 192.168.2.10
```

Het eerste pakketje faalt vaak met `Request timed out`, omdat de apparaten nog elkaars adres zoeken. De rest slaagt:

```text output
Reply from 192.168.2.10: bytes=32 time=1ms TTL=126
```

`TTL=126` klopt: het pakketje ging door twee routers heen, dus de teller zakte van 128 naar 126.

***

### Oefening 3: De default route en het mini-fout-experiment

R1 is een kleine zijtak: alles buiten LAN 1 moet toch naar R2. Dan hoef je niet elk netwerk op te schrijven. Je gebruikt het bord *"alle andere richtingen"*.

**Stap 1: Vervang de specifieke route op R1 door een default route**

```cisco change
R1# configure terminal
R1(config)# no ip route 192.168.2.0 255.255.255.0 10.0.0.2
R1(config)# ip route 0.0.0.0 0.0.0.0 10.0.0.2
R1(config)# end
```

```cisco safe
R1# show ip route
```

```text output
Gateway of last resort is 10.0.0.2 to network 0.0.0.0

S*   0.0.0.0/0 [1/0] via 10.0.0.2
```

De **S\*** is je default route. Bovenaan staat nu ook een *Gateway of last resort*: de buurman naar de "snelweg". Ping opnieuw vanaf PC1. Het werkt nog steeds.

**Stap 2: Het mini-fout-experiment: haal het terugpad weg**

Nu breken we het expres. Haal op **R2** de route naar LAN 1 weg:

```cisco change
R2# configure terminal
R2(config)# no ip route 192.168.1.0 255.255.255.0 10.0.0.1
R2(config)# end
```

Ping nu opnieuw vanaf PC1 naar `192.168.2.10`:

```text output
Request timed out.
Request timed out.
Request timed out.
Request timed out.
```

Het pakketje komt wel bij PC2 aan, want R1 wijst de weg. Maar R2 weet niet waar `192.168.1.0/24` zit en gooit het antwoord weg. Dit is **de** veelgemaakte fout: de heenweg werkt, de terugweg niet. Zet het terugpad nu weer terug:

```cisco change
R2# configure terminal
R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.0.1
R2(config)# end
```

Ping nog eens. Het werkt weer. 

> [!LET OP] Twee default routes die naar elkaar wijzen geven een lus: het pakketje gaat heen en weer tot zijn teller (TTL) op is.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even uit je hoofd te beantwoorden.

1. Welke code staat in `show ip route` voor een route die jij zelf met `ip route` hebt ingesteld, en welke code voor de default route?
2. Wat is het verschil tussen de code **C** en de code **L**?
3. R1 heeft een route naar LAN 2, maar de ping van PC1 naar PC2 geeft toch `Request timed out`. Wat vergat je waarschijnlijk?
4. Wat betekent het commando `ip route 0.0.0.0 0.0.0.0 10.0.0.2` in gewone taal?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **S** voor een statische route en **S\*** voor de default route (de statische route naar `0.0.0.0/0`). |
| **Vraag 2** | **C** is het netwerk dat direct aan een interface hangt (bijvoorbeeld `192.168.1.0/24`). **L** is het eigen adres van de router zelf (bijvoorbeeld `192.168.1.1/32`). |
| **Vraag 3** | De **terugroute** op R2 naar `192.168.1.0/24`. Het pakketje komt aan, maar het antwoord weet de weg terug niet. |
| **Vraag 4** | "Alle andere richtingen: geef het pakketje aan de buurman op `10.0.0.2`." Het is het bord voor alles wat niet op een specifieker bord staat. |

## Wat doe je als het niet werkt?

Lukt de ping niet? Loop dan deze top 3 beginnersfouten langs:

1. **Je bent het terugpad vergeten.** Controleer op de router aan de andere kant met `show ip route` of er een route (of default route) naar het netwerk van de afzender staat. Dit is veruit de meest gemaakte fout.
2. **Het next-hop adres klopt niet.** Een typefout (bijvoorbeeld `10.0.0.3` in plaats van `10.0.0.2`) wijst naar een buurman die niet bestaat. Vergelijk het adres in `show running-config | include ip route` met het echte adres van de buur-interface.
3. **Een interface staat uit of heeft geen `no shutdown`.** Kijk met `show ip interface brief` of de status van beide routerinterfaces `up` en `up` is. Staat er `administratively down`, typ dan `no shutdown` op die interface. Een route met een onbereikbare next-hop verschijnt dan ook niet in de routingtabel.

```cisco safe
R1# show ip interface brief
R1# show running-config | include ip route
```

> [!TIP] Staat er geen **S** in `show ip route`, terwijl je wel een route hebt ingetypt? Dan is de next-hop meestal niet bereikbaar.

## Aftekenlijst (klaar voor Onderwerp 13?)

Kun je alle vakjes hieronder met een gerust hart afvinken? Dan snap je statische routes en ben je klaar voor het volgende onderwerp!

- [ ] Ik kan in mijn eigen woorden uitleggen wat een routingtabel is (de wegwijzers van de router).
- [ ] Ik kan `ip route <netwerk> <masker> <next-hop>` voor een eigen netwerk zelf typen.
- [ ] Ik kan de codes **C**, **L**, **S** en **S\*** in `show ip route` aflezen.
- [ ] Ik heb in Packet Tracer succesvol over twee routers heen gepingd, met `show ip route static` gecontroleerd en een default route gemaakt.
- [ ] Ik weet waarom het terugpad ook een route nodig heeft en heb zelf gezien wat er gebeurt als die ontbreekt.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over dit onderwerp: [Statische routes en default route](cisco-statische-routes-default-route)
- Het vorige oefenonderwerp: [Onderwerp 11: Inter-VLAN routing](studievertraging-oefenen-inter-vlan)
- Door naar het volgende oefenonderwerp: [Onderwerp 13: DHCP](studievertraging-oefenen-dhcp)
