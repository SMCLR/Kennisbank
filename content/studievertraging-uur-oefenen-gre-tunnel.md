---
id: studievertraging-oefenen-gre-tunnel
title: Onderwerp 31 oefenen (GRE-tunnel): een privé-tunnel tussen routers in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Routing
description: Leer in simpele taal hoe een GRE-tunnel twee kantoren verbindt over een openbaar netwerk, hoe je interface tunnel 0 instelt en hoe je verkeer door de tunnel routeert.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco IOS 15.x (GRE over IPv4)
difficulty: gemiddeld
tech: [GRE, Tunnel, Routing, Cisco IOS, Packet Tracer]
tags: [gre, tunnel, routing, interface tunnel, tunnel source, tunnel destination, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-gre-tunnel-basis, cisco-gre-recursive-routing, netwerk-gre-ipsec-tunnels-verschil, studievertraging-oefenen-statische-routes]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat jouw bedrijf twee kantoren heeft: een hoofdkantoor en een filiaal aan de andere kant van het land. Daartussen ligt de **openbare weg** (het internet van de provider). Op die weg mogen alleen auto's met een publiek kenteken rijden (publieke IP-adressen). Jouw interne werkverkeer met privé-adressen (zoals `192.168.10.x` en `192.168.20.x`) mag daar niet los op rijden, want de provider kent die adressen niet.

Een **GRE-tunnel (Generic Routing Encapsulation)** werkt als een **privé-tunnel door de openbare weg**. De router op het hoofdkantoor stopt elk intern pakketje in een stevige buiten-envelop met het publieke adres van het andere kantoor erop. De provider brengt die buiten-envelop netjes naar de overkant. Daar opent de andere router de envelop en stuurt het originele pakketje het interne netwerk op.

Voor beide routers voelt de tunnel als één directe kabel tussen de kantoren. Je stuurt er gewoon routes overheen, terwijl het verkeer in het echt via de provider reist.

> [!LET OP] Een gewone GRE-tunnel pakt pakketjes alleen in, maar **versleutelt ze niet**. Iemand op de openbare weg kan nog steeds meelezen. In het echt zet je er daarom bijna altijd **IPsec** bij voor de beveiliging.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **GRE** | *Generic Routing Encapsulation*: de techniek die een pakketje in een nieuw IP-pakket verpakt om door een ander netwerk te reizen. |
| **Tunnel-interface (`Tunnel0`)** | Een virtuele poort op de router zonder fysieke kabel, die zich gedraagt als een gewone netwerkverbinding. |
| **Tunnel source** | Het vertrekpunt van de tunnel: de eigen WAN-poort of het publieke IP-adres van deze router. |
| **Tunnel destination** | Het eindpunt van de tunnel: het publieke IP-adres van de router aan de overkant. |
| **Encapsulatie** | Het inpakken van het originele pakketje in een extra buiten-envelop (nieuwe IP- en GRE-header). |
| **Underlay / Overlay** | De **underlay** is de openbare weg (ISP); de **overlay** is de privé-tunnel erbovenop. |
| **Recursive routing** | Een fout waarbij de router het tunnel-eindpunt *door de tunnel zelf* probeert te bereiken, waardoor de tunnel uitvalt. |

> [!TIP] Wil je nog even opfrissen hoe je statische routes op een Cisco-router instelt? Kijk dan eerst bij [Statische routes oefenen](studievertraging-oefenen-statische-routes).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet drie Cisco **2911**-routers op een rij: **R1** (Hoofdkantoor), **ISP** (openbare weg) en **R2** (Filiaal). Hang **PC1** aan R1 (`G0/0`) en **PC2** aan R2 (`G0/0`).

| Apparaat | Interface | IP-adres | Masker | Rol |
|---|---|---|---|---|
| **PC1** | Fa0 | `192.168.10.10` | `/24` | LAN 1 (gw `192.168.10.1`) |
| **R1** | G0/0 | `192.168.10.1` | `/24` | LAN hoofdkantoor |
| **R1** | G0/1 | `203.0.113.1` | `/30` | WAN naar ISP |
| **R1** | Tunnel0 | `10.10.10.1` | `/30` | GRE-tunnel (kant R1) |
| **ISP** | G0/0 / G0/1 | `203.0.113.2` / `198.51.100.1` | `/30` | Openbare weg |
| **R2** | G0/1 | `198.51.100.2` | `/30` | WAN naar ISP |
| **R2** | G0/0 | `192.168.20.1` | `/24` | LAN filiaal |
| **R2** | Tunnel0 | `10.10.10.2` | `/30` | GRE-tunnel (kant R2) |
| **PC2** | Fa0 | `192.168.20.10` | `/24` | LAN 2 (gw `192.168.20.1`) |

### Oefening 1: De openbare weg klaarzetten (zonder tunnel)

Eerst zorgen we dat R1 en R2 elkaars WAN-adres kunnen bereiken via de ISP. De ISP krijgt **geen** routes naar `192.168.10.0/24` en `192.168.20.0/24`.

**Stap 1: Basisconfiguratie op R1**

```cisco change
R1> enable
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# interface gigabitethernet0/1
R1(config-if)# ip address 203.0.113.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.2
R1(config)# end
```

**Stap 2: Poorten op ISP en R2**

Stel op **ISP** `G0/0` in op `203.0.113.2/30` en `G0/1` op `198.51.100.1/30` (met `no shutdown`). Stel op **R2** op dezelfde manier `G0/0` (`192.168.20.1/24`), `G0/1` (`198.51.100.2/30`) en de default route in:

```cisco change
R2(config)# ip route 0.0.0.0 0.0.0.0 198.51.100.1
```

**Stap 3: Test de openbare weg**

```cisco safe
R1# ping 198.51.100.2
```

Krijg je `!!!!!`? Dan werkt de openbare weg. Pingen van PC1 naar PC2 (`192.168.20.10`) faalt nu nog, want de ISP kent de privé-netwerken niet.

***

### Oefening 2: De GRE-tunnel aanleggen (`interface tunnel 0`)

Nu graven we de privé-tunnel tussen R1 en R2. Let goed op dat `tunnel source` en `tunnel destination` aan beide kanten precies elkaars spiegelbeeld zijn.

**Stap 1: Maak `Tunnel0` aan op R1**

```cisco change
R1# configure terminal
R1(config)# interface tunnel 0
R1(config-if)# ip address 10.10.10.1 255.255.255.252
R1(config-if)# tunnel source gigabitethernet0/1
R1(config-if)# tunnel destination 198.51.100.2
R1(config-if)# end
```

**Stap 2: Maak `Tunnel0` aan op R2**

```cisco change
R2# configure terminal
R2(config)# interface tunnel 0
R2(config-if)# ip address 10.10.10.2 255.255.255.252
R2(config-if)# tunnel source gigabitethernet0/1
R2(config-if)# tunnel destination 203.0.113.1
R2(config-if)# end
```

> [!INFO] Op Cisco IOS staat een nieuwe tunnel standaard al op **GRE over IPv4** (`tunnel mode gre ip`). Je hoeft dat commando dus meestal niet apart in te typen.

**Stap 3: Controleer de tunnel en ping naar de overkant**

```cisco safe
R1# show interfaces tunnel 0
R1# ping 10.10.10.2
```

Bij `show interfaces tunnel 0` zie je iets dat lijkt op dit voorbeeld:

```text output
Tunnel0 is up, line protocol is up (connected)
  Hardware is Tunnel
  Internet address is 10.10.10.1/30
  MTU 17916 bytes, BW 100 Kbit/sec, DLY 50000 usec,
     reliability 255/255, txload 1/255, rxload 1/255
  Encapsulation TUNNEL, loopback not set
  Keepalive not set
  Tunnel source 203.0.113.1 (GigabitEthernet0/1), destination 198.51.100.2
  Tunnel protocol/transport GRE/IP
```

Kijk naar deze drie regels:
- `Tunnel0 is up, line protocol is up`: de tunnel is actief.
- `Tunnel source ... destination ...`: vertrek- en eindadres kloppen.
- `Tunnel protocol/transport GRE/IP`: het is echt een GRE-tunnel.

> [!LET OP] In Packet Tracer werken opties zoals `keepalive` of `ip tcp adjust-mss` niet op elk routermodel. Gebruik daarom altijd `show interfaces tunnel 0` én een `ping` naar het tunnel-IP van de overkant.

***

### Oefening 3: Verkeer tussen de kantoren door de tunnel sturen

De tunnel ligt er, maar R1 weet nog steeds niet dat het filiaal (`192.168.20.0/24`) aan het einde van die tunnel zit. Dat vertellen we nu met een statische route over de tunnel.

**Stap 1: Voeg op R1 een route toe naar het LAN van R2**

```cisco change
R1# configure terminal
R1(config)# ip route 192.168.20.0 255.255.255.0 10.10.10.2
R1(config)# end
```

**Stap 2: Voeg op R2 een route toe naar het LAN van R1**

```cisco change
R2# configure terminal
R2(config)# ip route 192.168.10.0 255.255.255.0 10.10.10.1
R2(config)# end
```

**Stap 3: Controleer de routingtabel en test vanaf PC1 naar PC2**

```cisco safe
R1# show ip route
R1# ping 192.168.20.1 source 192.168.10.1
```

In `show ip route` op R1 zie je nu een statische route (`S`) staan naar `192.168.20.0/24` via `10.10.10.2`. Open daarna de **Command Prompt** op PC1 en typ `ping 192.168.20.10`. De ping lukt, terwijl de ISP-router nog steeds niets weet over `192.168.10.0/24` of `192.168.20.0/24`!

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even uit je hoofd te beantwoorden.

1. Wat moet je invullen bij `tunnel destination` op R1: het LAN-adres van R2 (`192.168.20.1`), het tunnel-adres (`10.10.10.2`) of het WAN-adres van R2 (`198.51.100.2`)?
2. Versleutelt een standaard GRE-tunnel de gegevens die erdoorheen gaan?
3. Waarom moet je in Oefening 3 nog een statische route (of routingprotocol) instellen nadat de tunnel al `up/up` is?
4. Welke router hoeft de privé-netwerken (`192.168.10.0/24` en `192.168.20.0/24`) **niet** in zijn routingtabel te hebben?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Het **WAN-adres van R2 (`198.51.100.2`)**. Dat is het publieke adres waar de buiten-envelop over de openbare weg naartoe moet. |
| **Vraag 2** | **Nee.** GRE pakt pakketten alleen in, zonder versleuteling. Voor beveiliging combineer je GRE met IPsec. |
| **Vraag 3** | Een tunnel is alleen een virtuele kabel. Zonder route weet de router niet welke netwerken achter die kabel liggen. |
| **Vraag 4** | De **ISP-router**. Die ziet alleen de buiten-enveloppen met de publieke WAN-adressen. |

## Wat doe je als het niet werkt?

Lukt het pingen tussen PC1 en PC2 niet? Loop dan deze top 3 beginnersfouten langs:

1. **De openbare weg werkt niet.** Kan R1 `198.51.100.2` niet pingen? Dan werkt de tunnel nooit. Check eerst de WAN-poorten (`show ip interface brief`) en default routes.
2. **Verkeerde `tunnel source` of `tunnel destination`.** Controleer met `show interfaces tunnel 0` op beide routers of bron en bestemming elkaars spiegelbeeld zijn.
3. **Retourroute vergeten.** Heeft R1 wel een route naar `192.168.20.0/24` via `10.10.10.2`, maar R2 geen route terug naar `192.168.10.0/24` via `10.10.10.1`? Dan komt het antwoord nooit terug.

### Mini-fout-experiment: waarom `up/up` je voor de gek kan houden

Zet op **R2** expres een verkeerd eindpunt in (het adres van de ISP in plaats van R1):

```cisco change
R2# configure terminal
R2(config)# interface tunnel 0
R2(config-if)# tunnel destination 203.0.113.2
R2(config-if)# end
```

Check nu met `show interfaces tunnel 0` en `ping 10.10.10.1`. Je ziet dat `Tunnel0` nog steeds `up/up` staat, maar de ping faalt! GRE controleert standaard niet of de andere kant antwoordt (`Keepalive not set`). Zet daarna `tunnel destination 203.0.113.1` weer terug op R2 en test opnieuw met `ping 10.10.10.1`.

## Aftekenlijst (klaar voor het volgende onderwerp?)

Kun je alle vakjes hieronder met een gerust hart afvinken? Dan snap je hoe een GRE-tunnel werkt!

- [ ] Ik kan in eigen woorden uitleggen waarom een GRE-tunnel lijkt op een privé-tunnel door de openbare weg.
- [ ] Ik weet dat GRE zelf **niet** versleutelt en dat je daar in de praktijk IPsec bij gebruikt.
- [ ] Ik heb in Packet Tracer `interface tunnel 0` ingesteld met het juiste IP-adres, `tunnel source` en `tunnel destination`.
- [ ] Ik heb met `show interfaces tunnel 0` gecontroleerd of de tunnel actief is en of de bron en bestemming kloppen.
- [ ] Ik heb statische routes over de tunnel gemaakt en vanaf PC1 succesvol naar PC2 gepingd zonder dat de ISP de privé-netwerken kent.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang (inclusief MTU en MSS): [GRE-tunnel basis (uitgebreid)](cisco-gre-tunnel-basis)
- Verschil tussen GRE en IPsec begrijpen: [GRE en IPsec tunnels: het verschil](netwerk-gre-ipsec-tunnels-verschil)
- Bekende valkuil bekijken: [GRE recursive routing oplossen](cisco-gre-recursive-routing)
