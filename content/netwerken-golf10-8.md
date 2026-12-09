---
id: nmap-poortscan-met-toestemming-basis
title: Poortscans met nmap: basisopties, scantypen en werken met toestemming
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt de belangrijkste nmap-opties uit voor host discovery, TCP- en UDP-poortscans en dienstherkenning, hoe je de uitkomsten open, closed en filtered leest en waarom je alleen met schriftelijke toestemming scant.
kind: command
platform: Linux, Windows, macOS
difficulty: gemiddeld
tech: [Netwerken, nmap, TCP, UDP, Beveiliging]
tags: [nmap, poortscan, host-discovery, syn-scan, servicedetectie, open, filtered, toestemming, inventarisatie]
wp: [B1-K2-W1, P2-K2-W1, B1-K3-W1]
status: general
source: Nmap-documentatie | https://nmap.org/book/man.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Controleren welke poorten en diensten op je eigen systemen openstaan, bijvoorbeeld na een firewallwijziging.

## Eerst toestemming

Scan alleen netwerken en systemen waarvoor je schriftelijk toestemming hebt van de eigenaar, met een afgesproken tijdstip en scope. Scannen van systemen van anderen kan strafbaar zijn en wordt vaak als aanval gezien.

## Basisopdrachten

```bash
nmap -sn 192.0.2.0/24
sudo nmap -sS --top-ports 100 192.0.2.10
nmap -sT -p 22,80,443 192.0.2.10
sudo nmap -sV -p 22,80,443 192.0.2.10
sudo nmap -sU -p 53,123,161 192.0.2.10
nmap -Pn -p 443 192.0.2.10 -oN scan-srv10.txt
```

| Optie | Betekenis |
| --- | --- |
| `-sn` | Alleen kijken welke hosts reageren, geen poortscan |
| `-sS` | SYN-scan (halfopen), vereist rootrechten |
| `-sT` | Volledige TCP-verbinding, werkt zonder rootrechten |
| `-sV` | Probeert de dienst en versie te herkennen |
| `-sU` | UDP-scan; traag en minder betrouwbaar |
| `-Pn` | Sla de ping-check over (voor hosts die ICMP blokkeren) |
| `-oN` | Bewaar het resultaat in een tekstbestand |

## Uitkomsten lezen

- **open:** er luistert een dienst.
- **closed:** de host antwoordt met een reset; er luistert niets, maar de host is bereikbaar.
- **filtered:** geen antwoord; een firewall gooit het verkeer weg.

## Controle achteraf

- Vergelijk het resultaat met de lijst diensten die open hoort te staan. Elke onverwachte open poort is een actiepunt.
- Bewaar het rapport bij de wijzigingsdocumentatie.
---
id: linux-traceroute-tcp-udp-icmp-varianten
title: Traceroute-varianten op Linux: UDP, ICMP, TCP en tracepath
category: netwerken
subcategory: Diagnostiek
description: Legt uit waarom een gewone traceroute soms sterretjes toont terwijl het pad werkt, en hoe je met ICMP- en TCP-traceroute en tracepath door firewalls heen het pad bepaalt.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Netwerken, Linux, ICMP, TCP, UDP]
tags: [traceroute, tcptraceroute, tracepath, icmp, udp, tcp-syn, firewall, pad, pmtu]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het pad naar een webserver achter een firewall in kaart brengen, ook als de standaard-traceroute vastloopt op sterretjes.

## Varianten

```bash
traceroute www.example.com
sudo traceroute -I www.example.com
sudo traceroute -T -p 443 www.example.com
tracepath www.example.com
mtr --tcp -P 443 -c 50 -r www.example.com
```

| Variant | Stuurt | Wanneer handig |
| --- | --- | --- |
| Standaard Linux | UDP naar hoge poorten (vanaf 33434) | Open netwerken |
| `-I` | ICMP echo (zoals Windows `tracert`) | Als UDP wordt gefilterd |
| `-T -p 443` | TCP SYN naar poort 443 | Door firewalls die alleen webverkeer doorlaten |
| `tracepath` | UDP, zonder rootrechten | Toont ook de Path MTU per hop |

## Sterretjes lezen

- Sterretjes op één tussenliggende hop, terwijl latere hops wel antwoorden: die router beperkt of negeert ICMP-meldingen. Geen probleem.
- Sterretjes vanaf een bepaalde hop tot het eind: daar wordt het verkeer gefilterd of zit de storing. Probeer dan `-T -p 443`.

## Veelvoorkomende fout

Conclusies trekken uit één run. Het pad en de vertraging kunnen per meting verschillen door load balancing (ECMP). Gebruik `mtr` voor een reeks metingen.

## Controle achteraf

- Bevestig het resultaat van de TCP-traceroute met een echte verbinding: `curl -I https://www.example.com`.
---
id: linux-sysctl-netwerkparameters
title: Belangrijke netwerkparameters in sysctl op Linux
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Een overzicht van veelgebruikte sysctl-instellingen voor netwerken: routering, reverse path filtering, ICMP-redirects, SYN-cookies en het lokale poortbereik, en hoe je ze blijvend instelt.
kind: reference
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, Kernel, TCP/IP]
tags: [sysctl, ip-forward, rp-filter, accept-redirects, tcp-syncookies, ip-local-port-range, log-martians, hardening, kernel]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Linux kernel-documentatie | https://docs.kernel.org/networking/ip-sysctl.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten welke kernelinstellingen het netwerkgedrag van een Linux-machine bepalen, en welke je op een server of router bewust instelt.

## Bekijken en tijdelijk wijzigen

```bash
sysctl net.ipv4.ip_forward
sudo sysctl -w net.ipv4.ip_forward=1
```

## Overzicht

| Parameter | Betekenis | Gebruikelijke waarde |
| --- | --- | --- |
| `net.ipv4.ip_forward` | Pakketten doorsturen tussen interfaces (router) | `0` op server, `1` op router |
| `net.ipv4.conf.all.rp_filter` | Reverse path filtering tegen spoofing | `1` (strikt) of `2` (los, bij asymmetrische routes) |
| `net.ipv4.conf.all.accept_redirects` | ICMP-redirects accepteren | `0` |
| `net.ipv4.conf.all.send_redirects` | ICMP-redirects versturen | `0`, behalve op een echte router |
| `net.ipv4.tcp_syncookies` | Bescherming tegen SYN-flood | `1` |
| `net.ipv4.icmp_echo_ignore_broadcasts` | Niet reageren op ping naar broadcast | `1` |
| `net.ipv4.conf.all.log_martians` | Pakketten met onmogelijke bronadressen loggen | `1` bij onderzoek |
| `net.ipv4.ip_local_port_range` | Bereik voor uitgaande bronpoorten | standaard `32768 60999` |

## Blijvend instellen

```bash
echo "net.ipv4.conf.all.accept_redirects = 0" | sudo tee /etc/sysctl.d/80-netwerk.conf
sudo sysctl --system
```

Zet je eigen instellingen in een apart bestand in `/etc/sysctl.d/`, zodat updates ze niet overschrijven.

## Let op

Pas instellingen aan op basis van een reden en documenteer die. Kopieer geen lange lijsten met 'optimalisaties' van internet zonder te weten wat elke regel doet.

## Controle achteraf

- Herstart en controleer met `sysctl <parameter>` dat de waarde blijft.
---
id: linux-macvlan-ipvlan-interfaces
title: macvlan en ipvlan op Linux: meerdere adressen op één netwerkkaart
category: netwerken
subcategory: Datacenter en virtualisatie
description: Legt het verschil uit tussen macvlan en ipvlan, wanneer je ze gebruikt (containers, labomgevingen) en welke beperkingen er zijn, zoals de communicatie met de host zelf en MAC-limieten op switches.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, Containers, Virtualisatie]
tags: [macvlan, ipvlan, containers, docker, mac-adres, port-security, wifi, linux, virtuele-interface]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Linux kernel-documentatie | https://docs.kernel.org/networking/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Containers of virtuele omgevingen een eigen adres in het gewone LAN geven, zonder bridge en NAT.

## macvlan

Elke subinterface krijgt een **eigen MAC-adres**. Voor het netwerk lijkt het op een extra fysiek apparaat.

```bash
sudo ip link add mv0 link eth0 type macvlan mode bridge
sudo ip addr add 192.0.2.60/24 dev mv0
sudo ip link set mv0 up
```

## ipvlan

Alle subinterfaces delen het **MAC-adres van de ouderkaart**; het onderscheid zit alleen in het IP-adres.

```bash
sudo ip link add ipv0 link eth0 type ipvlan mode l2
```

## Wanneer welke

| Situatie | Keuze |
| --- | --- |
| Gewoon bekabeld LAN | macvlan |
| Switchpoort met port-security (MAC-limiet) | ipvlan |
| Wifi-adapter (staat meestal maar één MAC toe) | ipvlan |
| Heel veel containers, MAC-tabel van de switch raakt vol | ipvlan |

## Belangrijke beperking

Met macvlan kan de host zelf niet direct praten met zijn eigen macvlan-interfaces via de ouderkaart. Wil je dat, maak dan op de host ook een macvlan-interface aan en gebruik die.

## Controle achteraf

- `ip -d link show mv0` toont het type en de modus.
- Ping het nieuwe adres vanaf een ander apparaat in het LAN, niet vanaf de host zelf.
---
id: linux-vrf-ip-vrf-routeringsdomeinen
title: VRF op Linux: gescheiden routeringstabellen per interface
category: netwerken
subcategory: Linux als router
description: Laat zien hoe je op Linux een VRF-apparaat aanmaakt, interfaces daaraan koppelt en opdrachten binnen die VRF uitvoert, bijvoorbeeld om een beheernetwerk volledig van het productieverkeer te scheiden.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, VRF, Routing]
tags: [vrf, ip-vrf, routetabel, beheernetwerk, scheiding, ip-vrf-exec, linux-router, segmentatie, iproute2]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Linux kernel-documentatie | https://docs.kernel.org/networking/vrf.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een beheerinterface met een eigen standaardroute naast de productie-interface laten bestaan, zonder dat de routes elkaar beïnvloeden.

## Stappen

```bash
sudo ip link add vrf-beheer type vrf table 10
sudo ip link set vrf-beheer up
sudo ip link set eth1 master vrf-beheer
sudo ip route add default via 10.10.10.1 vrf vrf-beheer
```

## Controleren

```bash
ip -br link show type vrf
ip -br link show master vrf-beheer
ip route show vrf vrf-beheer
```

## Opdrachten binnen de VRF

```bash
sudo ip vrf exec vrf-beheer ping -c 2 10.10.10.1
sudo ip vrf exec vrf-beheer ssh beheer@10.10.20.5
```

Zonder `ip vrf exec` gebruikt een programma de gewone routetabel, en bereikt het het beheernetwerk dus niet.

## Let op

- Diensten die in de VRF moeten luisteren (zoals sshd voor beheer) moeten aan de VRF gebonden worden of met `net.ipv4.tcp_l3mdev_accept=1` verbindingen uit VRF's accepteren.
- Commando's met `ip` zijn niet blijvend. Leg de VRF vast in systemd-networkd, NetworkManager of ifupdown2.

## Controle achteraf

- `ip route get 10.10.20.5 vrf vrf-beheer` toont de route via `eth1`.
- Een ping naar het beheernetwerk zonder `ip vrf exec` moet mislukken.
---
id: linux-keepalived-vrrp-zwevend-ip
title: Een zwevend IP-adres met keepalived (VRRP) tussen twee Linux-servers
category: netwerken
subcategory: Redundantie
description: Legt uit hoe je met keepalived een virtueel IP-adres laat overgaan naar een tweede server als de eerste of een dienst uitvalt, inclusief healthcheck-script en firewallregel voor VRRP.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, VRRP, Hoge beschikbaarheid]
tags: [keepalived, vrrp, virtueel-ip, failover, hoge-beschikbaarheid, vrrp-script, protocol-112, load-balancer, linux]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Keepalived-documentatie | https://keepalived.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Twee webservers of load balancers één gezamenlijk IP-adres geven, zodat gebruikers niets merken als één server uitvalt.

## Configuratie op server 1 (master)

`/etc/keepalived/keepalived.conf`:

```text
vrrp_script chk_nginx {
    script "/usr/bin/pgrep nginx"
    interval 2
    weight -60
}

vrrp_instance WEB {
    state MASTER
    interface eth0
    virtual_router_id 51
    priority 150
    advert_int 1
    virtual_ipaddress {
        192.0.2.100/24
    }
    track_script {
        chk_nginx
    }
}
```

Server 2 krijgt dezelfde configuratie met `state BACKUP` en `priority 100`. Het `virtual_router_id` moet op beide gelijk zijn en uniek in het netwerk.

## Hoe de failover werkt

Valt nginx op server 1 uit, dan verlaagt het script de prioriteit met 60 tot 90. Server 2 heeft dan de hoogste prioriteit en neemt het adres over.

## Firewall

VRRP is IP-protocol 112 naar multicastadres 224.0.0.18. Sta dat toe tussen beide servers, bijvoorbeeld in nftables:

```text
ip protocol vrrp ip daddr 224.0.0.18 accept
```

## Starten en controleren

```bash
sudo systemctl enable --now keepalived
ip addr show eth0 | grep 192.0.2.100
journalctl -u keepalived -n 20
```

## Controle achteraf

- Stop nginx op server 1 en controleer dat het adres binnen enkele seconden op server 2 staat.
- Start nginx weer en controleer dat het adres terugkeert (standaard gedrag bij hogere prioriteit).
