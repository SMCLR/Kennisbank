---
id: ccna-notitie-ipv4-addressing-part2
title: IPv4-adressering deel 2 - aantal hosts, bruikbare adressen en interfaceconfiguratie
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert het maximale aantal hosts per netwerk te berekenen, het eerste en laatste bruikbare adres te bepalen en een IPv4-adres op een Cisco-router in te stellen en te controleren.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [IPv4, show ip interface brief, no shutdown, Cisco IOS]
tags: [ccna, cursusnotities, IPv4, hosts per netwerk, usable addresses, show ip interface brief, ip address, no shutdown, description]
wp: [B1-K2-W2]
related: [ccna-notitie-ipv4-addressing-part1, ccna-notitie-intro-to-cli, ccna-notitie-subnetting-part1, ccna-notitie-switch-interfaces]
rights: Privileged EXEC (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

In dit deel reken je uit hoeveel hosts een netwerk kan hebben en welke adressen bruikbaar zijn. Daarna stel je een IP-adres in op een Cisco-routerinterface en controleer je het.

## Maximaal aantal hosts per netwerk

### Klasse C

```text
192.168.1.0/24   (bereik 0 tot 255)
```

Het hostdeel is 8 bits, dus 2^8 = 256 adressen. Het netwerkadres `192.168.1.0` en het broadcastadres `192.168.1.255` zijn gereserveerd:

```text
Maximaal aantal hosts = 2^8 - 2 = 254
```

### Klasse B

```text
172.16.0.0/16 ----> 172.16.255.255/16
```

Hostdeel = 16 bits = 2^16 = 65.536. Maximaal aantal hosts = 2^16 - 2 = **65.534**.

### Klasse A

```text
10.0.0.0/8 ----> 10.255.255.255/8
```

Hostdeel = 24 bits = 2^24 = 16.777.216. Maximaal aantal hosts = 2^24 - 2 = **16.777.214**.

### Formule

```text
2^N - 2      (N = aantal hostbits)
```

## Eerste en laatste bruikbare adres

### Klasse C

```text
192.168.1.0/24    netwerkadres
```

Tel 1 op, zodat het hostdeel `00000001` is: `192.168.1.1/24` is het **eerste bruikbare adres**.

```text
192.168.1.255/24  broadcastadres
```

Trek 1 af, zodat het hostdeel `11111110` is: `192.168.1.254/24` is het **laatste bruikbare adres**.

### Klasse B

```text
172.16.0.0/16     netwerkadres
```

Tel 1 op bij het hostdeel (`0000 0000 0000 0001`): `172.16.0.1/16` is het eerste bruikbare adres.

```text
172.16.255.255/16 broadcastadres
```

Trek 1 af (`1111 1111 1111 1110`): `172.16.255.254/16` is het laatste bruikbare adres.

### Klasse A

```text
10.0.0.0/8        netwerkadres
```

Tel 1 op bij het hostdeel (`00000000 00000000 00000001`): `10.0.0.1/8` is het eerste bruikbare adres.

```text
10.255.255.255/8  broadcastadres
```

Trek 1 af (`11111111 11111111 11111110`): `10.255.255.254/8` is het laatste bruikbare adres.

## Cisco CLI - apparaat configureren

### Interfaces bekijken

```cisco
R1> enable
R1# show ip interface brief
```

De uitvoer toont de interfaces, IP-adressen, de methode, de status en het protocol.

| Kolom | Betekenis |
| --- | --- |
| Interface | Welke poorten beschikbaar of verbonden zijn |
| IP-Address | Welk IP-adres is toegewezen |
| Method | Op welke manier het IP-adres is toegewezen |
| Status | Layer 1-status van de interface |
| Protocol | Layer 2-status. Kan niet werken als de Status (Layer 1) down is |

- `administratively down` betekent dat de interface is uitgeschakeld met het commando `shutdown`.
- Administratively down is de **standaardstatus** van Cisco-routerinterfaces.
- Interfaces van Cisco-switches zijn standaard **niet** administratively down.

### IP-adres instellen

```cisco
R1# conf t
R1(config)# interface gigabitethernet 0/0
R1(config-if)# ip address 10.255.255.254 255.0.0.0
R1(config-if)# no shutdown
```

- `interface gigabitethernet 0/0` gaat naar interfaceconfiguratiemodus. Dit kun je verkorten tot `g0/0`, zoals het ook in fysieke netwerkschema's staat.
- `ip address` stelt het IP-adres en het subnetmask in.
- `no shutdown` schakelt de interface in.

Er verschijnen twee berichten. Het eerste toont dat de status (Status) naar `up` is gegaan, het tweede dat het line protocol (Protocol) nu `up` is.

Met `do` voer je een Privileged EXEC-commando uit vanuit een configuratiemodus. Zo bevestig je dat de interface actief is:

```cisco
R1(config-if)# do show ip interface brief
```

## Meer show-commando's

```cisco
R1# show interfaces <interfacenaam>
```

- Toont Layer 1- en Layer 2-informatie over de interface en ook wat Layer 3.
- Toont het MAC-adres (of BIA-adres), het IP-adres en nog veel meer.

```cisco
R1# show interfaces description
```

Toont de beschrijving per interface.

### Beschrijving instellen

```cisco
R1(config)# interface g0/0
R1(config-if)# description ## to SW1 ##
```

Hierdoor toont de kolom Description:

```text
Interface        Description
Gi0/0            ## to SW1 ##
```

## Onthoud

- Aantal hosts per netwerk = 2^N - 2 (N = hostbits): 254 voor /24, 65.534 voor /16 en 16.777.214 voor /8.
- Eerste bruikbare adres = netwerkadres + 1. Laatste bruikbare adres = broadcastadres - 1.
- `show ip interface brief` toont Status (Layer 1) en Protocol (Layer 2). Routerinterfaces staan standaard administratively down.
- Configureren: `interface g0/0`, `ip address <ip> <mask>`, `no shutdown`.
- `do` voert een Privileged EXEC-commando uit in een configuratiemodus. `description` geeft een interface een omschrijving.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 8: IPv4-adressering (deel 2), uitleg](https://www.youtube.com/watch?v=FiAatRd84XI)
- [Dag 8: lab, IP-adressen configureren](https://www.youtube.com/watch?v=e1jbvyMeS5I)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
