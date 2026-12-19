---
id: ccna-notitie-dns
title: DNS - Domain Name System
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe DNS namen naar IP-adressen vertaalt, welke Windows-commando's je daarvoor gebruikt en hoe je een Cisco-router als DNS-server of DNS-client instelt.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: beginner
tech: [DNS, nslookup, ipconfig, hosts-bestand]
tags: [ccna, cursusnotities, dns, nslookup, ipconfig, dns cache, hosts file, ip name-server, ip host]
wp: [B1-K2-W1]
related: [ccna-notitie-dhcp, ccna-notitie-ntp, ccna-notitie-tcp-and-udp, ccna-notitie-ipv4-addressing-part1]
rights: Global configuration (enable)
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Mensen onthouden namen als youtube.com, apparaten werken met IP-adressen. DNS vertaalt (resolve) tussen die twee. Je leert hoe dat werkt en hoe je het op pc's en Cisco-routers instelt en controleert.

## Het doel van DNS

- DNS wordt gebruikt om voor mensen leesbare namen (google.com) naar IP-adressen te vertalen (resolve).
- Machines zoals pc's gebruiken geen namen, maar adressen (IPv4/IPv6).
- Namen zijn voor ons veel makkelijker te gebruiken en te onthouden dan IP-adressen.
  - Wat is het IP-adres van youtube.com?
- Als je `youtube.com` in een webbrowser typt, vraagt je apparaat aan een DNS-server wat het IP-adres van youtube.com is.
- De DNS-server(s) die je apparaat gebruikt kunnen handmatig worden ingesteld of via DHCP worden geleerd.

> [!INFO] DNS gebruikt standaard UDP-poort 53 (en TCP-poort 53 voor grotere antwoorden).

## Basisfuncties van DNS op een pc

### ipconfig /all

Toont de lokale IP-configuratie van het huidige apparaat, inclusief de ingestelde DNS-servers.

```text
C:\> ipconfig /all
```

### nslookup

Toont IP-informatie voor een bepaalde DNS-naam.

```text
C:\> nslookup youtube.com
```

In een Wireshark-capture van deze commando's zie je een DNS-query van de pc naar de DNS-server en het antwoord met het IP-adres terug.

### DNS-cache

Je pc onthoudt eerder opgezochte namen in een DNS-cache.

```text
C:\> ipconfig /displaydns
C:\> ipconfig /flushdns
```

- `ipconfig /displaydns` toont de DNS-cache.
- `ipconfig /flushdns` wist de DNS-cache.

### Hosts-bestand

Windows kijkt eerst in zijn eigen hosts-bestand en in de cache, voordat het een DNS-server vraagt. Daarin kun je handmatig naam-naar-IP-koppelingen zetten.

```text
C:\Windows\System32\drivers\etc\hosts
```

## DNS configureren in Cisco IOS

- Om hosts in een netwerk DNS te laten gebruiken hoef je DNS niet op de routers te configureren. Ze sturen de DNS-berichten gewoon door als elk ander packet.
- Een Cisco-router kan wel als DNS-server worden geconfigureerd, hoewel dat zeldzaam is.
  - Als een interne DNS-server wordt gebruikt, is dat meestal een Windows- of Linux-server.
- Een Cisco-router kan ook als DNS-client worden geconfigureerd.

### Router als DNS-server

Met `ip dns server` schakel je de DNS-serverfunctie in en met `ip host` voeg je naam-naar-IP-koppelingen toe.

```cisco
R1(config)# ip dns server
R1(config)# ip host r1 192.168.1.1
R1(config)# ip host r2 192.168.1.2
R1(config)# ip host pc1 192.168.1.10
```

De koppelingen bekijk je met:

```cisco
R1# show hosts
```

### Router als DNS-client

Met `ip name-server` geef je het adres van de DNS-server op en met `ip domain lookup` schakel je DNS-opzoeking in (dat staat standaard al aan).

```cisco
R2(config)# ip name-server 192.168.1.1
R2(config)# ip domain lookup
```

Daarna kun je op R2 namen gebruiken in plaats van IP-adressen.

```cisco
R2# ping pc1
```

Bij een typefout probeert IOS het ingetypte woord als hostnaam op te zoeken, wat een vertraging kan geven. Met `no ip domain lookup` schakel je dat uit.

```cisco
R2(config)# no ip domain lookup
```

## Commando's op een rij

| Doel | Commando |
|---|---|
| DNS-serverfunctie op router inschakelen | `ip dns server` |
| Naam-IP-koppeling toevoegen | `ip host hostname ip-address` |
| DNS-server voor de router opgeven | `ip name-server ip-address` |
| DNS-opzoeking in-/uitschakelen | `[no] ip domain lookup` |
| Koppelingen en cache tonen | `show hosts` |
| Windows: IP- en DNS-config tonen | `ipconfig /all` |
| Windows: naam opzoeken | `nslookup naam` |
| Windows: DNS-cache tonen en wissen | `ipconfig /displaydns`, `ipconfig /flushdns` |

## Onthoud

- DNS vertaalt namen naar IP-adressen. Apparaten gebruiken adressen, mensen namen.
- DNS-servers worden handmatig ingesteld of via DHCP geleerd.
- Routers hoeven niets voor DNS te doen, ze sturen DNS-berichten gewoon door.
- Een Cisco-router kan DNS-server (`ip dns server` + `ip host`) of DNS-client (`ip name-server` + `ip domain lookup`) zijn.
- Windows: `nslookup`, `ipconfig /all`, `/displaydns`, `/flushdns`, plus het hosts-bestand.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 38: DNS, uitleg](https://www.youtube.com/watch?v=4C6eeQes4cs)
- [Dag 38: lab, DNS](https://www.youtube.com/watch?v=7D_FapNrRUM)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
