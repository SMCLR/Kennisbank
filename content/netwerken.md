---
id: osi-en-tcpip-model
title: OSI-model en TCP/IP-model
category: netwerken
subcategory: Modellen
description: Uitleg van de zeven OSI-lagen en de vier TCP/IP-lagen, met voorbeelden van protocollen, apparaten en hoe je het model gebruikt bij troubleshooting.
kind: concept
platform: Platformonafhankelijk
version: Algemeen concept; geen versieafhankelijk gedrag
difficulty: beginner
tech: [TCP/IP, Ethernet, IP, TCP, UDP]
tags: [osi, osi-model, tcp/ip, lagen, layers, laag 2, laag 3, encapsulation, encapsulatie, pdu, frame, packet, segment, netwerkmodel]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [subnetting-cidr, arp-nat-pat-uitleg, netwerk-geen-verbinding-troubleshooting, wireshark-tcpdump-filters]
rights: Geen verhoogde rechten nodig
status: general
errorcodes: []
source: RFC 1122 Requirements for Internet Hosts - Communication Layers | https://www.rfc-editor.org/rfc/rfc1122 | official | niet live gecontroleerd (2026-12)
source: RFC 9293 Transmission Control Protocol (TCP) | https://www.rfc-editor.org/rfc/rfc9293 | official | niet live gecontroleerd (2026-12)
---

## Doel

Het OSI-model (7 lagen) en het TCP/IP-model (4 lagen) geven een gemeenschappelijke taal om te praten over netwerkproblemen en netwerkonderdelen. Je gebruikt ze vooral om een storing te lokaliseren: zit het probleem in de kabel, in de IP-configuratie, in de poort of in de applicatie?

## De zeven OSI-lagen

| Laag | Naam | PDU | Voorbeelden | Typisch apparaat |
|---|---|---|---|---|
| 7 | Applicatie | Data | HTTP, DNS, SMTP, SSH, LDAP | Webserver, browser |
| 6 | Presentatie | Data | TLS-versleuteling, tekenset, compressie | - |
| 5 | Sessie | Data | Sessie-opbouw en -afbouw, RPC | - |
| 4 | Transport | Segment (TCP) of datagram (UDP) | TCP, UDP, poortnummers | Firewall (stateful) |
| 3 | Netwerk | Packet | IPv4, IPv6, ICMP, routering | Router, layer-3-switch |
| 2 | Datalink | Frame | Ethernet, MAC-adres, VLAN-tag, ARP | Switch, access point |
| 1 | Fysiek | Bits | Koper (UTP), glasvezel, radiosignaal | Kabel, hub, repeater |

Een ezelsbruggetje van boven naar beneden is **A**lle **P**ersonen **S**peelden **T**oen **N**og **D**ubbel **F**eest; van beneden naar boven is het Fysiek, Datalink, Netwerk, Transport, Sessie, Presentatie, Applicatie.

## Het TCP/IP-model

Het TCP/IP-model (zoals beschreven in RFC 1122) kent vier lagen. In de praktijk gebruik je ze naast elkaar.

| TCP/IP-laag | OSI-lagen | Wat gebeurt er? |
|---|---|---|
| Applicatie | 5, 6, 7 | Gegevens van een programma, bijvoorbeeld een HTTP-verzoek |
| Transport | 4 | Poorten, betrouwbaarheid (TCP) of snelheid (UDP) |
| Internet | 3 | IP-adressering en routering tussen netwerken |
| Netwerktoegang (link) | 1, 2 | Frames op het lokale netwerk, MAC-adressen |

## Encapsulatie

Bij verzenden voegt elke laag een eigen header toe (bij Ethernet ook een trailer). De applicatiegegevens worden een TCP-segment, daarna een IP-packet, daarna een Ethernet-frame, daarna bits op de lijn. De ontvanger haalt de headers in omgekeerde volgorde weer af (decapsulatie). In Wireshark zie je deze lagen als uitklapbare blokken per pakket.

## Wanneer gebruik je dit?

Gebruik de lagen als checklist, meestal van onder naar boven:

1. Laag 1: is de kabel aangesloten, brandt de link-led, is de wifi-verbinding actief?
2. Laag 2: heeft de poort de juiste VLAN, wordt een MAC-adres geleerd, werkt ARP?
3. Laag 3: heeft de client een geldig IP-adres, subnetmasker en gateway? Werkt `ping`?
4. Laag 4: staat de poort open (`Test-NetConnection -Port`), blokkeert een firewall verkeer?
5. Laag 7: werkt de applicatie, DNS-naam, certificaat, inloggegevens?

> [!TIP] Werkt ping naar een IP-adres wel maar naar een naam niet, dan zit het probleem vrijwel zeker boven laag 3, meestal bij DNS (laag 7).

## Veelvoorkomende misverstanden

- Een switch werkt op laag 2, maar een layer-3-switch routeert ook op laag 3.
- Poortnummers horen bij laag 4, IP-adressen bij laag 3, MAC-adressen bij laag 2.
- Het OSI-model is een referentiemodel; echte protocolstacks (TCP/IP) volgen de lagen niet exact.
- ICMP (ping) is een laag-3-protocol en gebruikt geen poorten.

---
id: subnetting-cidr
title: Subnetting en CIDR berekenen
category: netwerken
subcategory: Adressering
description: Stap voor stap subnetten met CIDR-notatie, formules, een tabel van /24 tot /30 en uitgewerkte voorbeelden inclusief VLSM.
kind: reference
platform: Platformonafhankelijk
version: IPv4; geen versieafhankelijk gedrag
difficulty: gemiddeld
tech: [IPv4, CIDR, Subnetting, VLSM]
tags: [subnetting, subnet, cidr, subnetmasker, netmask, wildcard, broadcast, hosts, vlsm, ip-plan, prefix, slash-notatie, /24, /26, netwerkadres]
wp: [B1-K2-W1, P2-K1-W1]
related: [ip-bereiken-rfc1918-apipa-loopback, osi-en-tcpip-model, cisco-acl-standaard-uitgebreid, ipv6-basis, netwerk-geen-verbinding-troubleshooting, vlan-subnetplan-vlsm, ip-adresplan-sjabloon]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: []
source: RFC 4632 Classless Inter-domain Routing (CIDR) | https://www.rfc-editor.org/rfc/rfc4632 | official | niet live gecontroleerd (2026-12)
source: RFC 950 Internet Standard Subnetting Procedure | https://www.rfc-editor.org/rfc/rfc950 | official | niet live gecontroleerd (2026-12)
---

## Doel

Met subnetting verdeel je een IP-bereik in kleinere netwerken. In de CIDR-notatie (`192.168.10.0/26`) geeft het getal na de slash aan hoeveel bits van het adres bij het netwerkdeel horen. De rest zijn hostbits.

## Formules

Stel dat `h` het aantal hostbits is (32 min het prefix) en `n` het aantal bits dat je van de hostkant leent om subnetten te maken.

- Aantal adressen in een subnet: `2^h`
- Aantal bruikbare hosts: `2^h - 2` (netwerkadres en broadcastadres zijn niet bruikbaar)
- Aantal subnetten bij lenen van `n` bits: `2^n`
- Blokgrootte in het interessante octet: `256 - waarde van het masker in dat octet`
- Wildcardmasker: `255.255.255.255` min het subnetmasker

## Tabel /24 tot /30

| Prefix | Subnetmasker | Wildcard | Adressen | Bruikbare hosts |
|---|---|---|---|---|
| /24 | 255.255.255.0 | 0.0.0.255 | 256 | 254 |
| /25 | 255.255.255.128 | 0.0.0.127 | 128 | 126 |
| /26 | 255.255.255.192 | 0.0.0.63 | 64 | 62 |
| /27 | 255.255.255.224 | 0.0.0.31 | 32 | 30 |
| /28 | 255.255.255.240 | 0.0.0.15 | 16 | 14 |
| /29 | 255.255.255.248 | 0.0.0.7 | 8 | 6 |
| /30 | 255.255.255.252 | 0.0.0.3 | 4 | 2 |

> [!INFO] Een /31 (twee adressen, zonder netwerk- en broadcastadres) is toegestaan voor point-to-point-verbindingen volgens RFC 3021. Niet alle apparatuur ondersteunt dit; gebruik anders /30.

## Voorbeeld 1: 192.168.10.0/26

1. Prefix 26 betekent 6 hostbits (32 - 26 = 6).
2. Adressen: 2^6 = 64. Bruikbare hosts: 64 - 2 = 62.
3. Subnetmasker: het vierde octet heeft 2 netwerkbits (128 + 64 = 192), dus `255.255.255.192`.
4. Blokgrootte: 256 - 192 = 64.
5. Netwerkadres: `192.168.10.0`. Eerste host: `192.168.10.1`. Laatste host: `192.168.10.62`. Broadcast: `192.168.10.63`.
6. Het volgende subnet begint op `192.168.10.64` (broadcast `.127`), daarna `.128` (broadcast `.191`) en `.192` (broadcast `.255`).

## Voorbeeld 2: bij welk subnet hoort 172.16.5.77/28?

Een /28 heeft blokgrootte 16 (256 - 240). Het vierde octet is 77. Het grootste veelvoud van 16 dat niet groter is dan 77 is 64 (4 x 16).

| Eigenschap | Waarde |
|---|---|
| Netwerkadres | 172.16.5.64 |
| Eerste host | 172.16.5.65 |
| Laatste host | 172.16.5.78 |
| Broadcast | 172.16.5.79 |

## Voorbeeld 3: prefix kiezen bij een aantal hosts

Je hebt 50 hosts nodig. Zoek de kleinste `h` waarvoor 2^h - 2 groter of gelijk aan 50 is: 2^5 - 2 = 30 is te klein, 2^6 - 2 = 62 past. Dus h = 6 en het prefix is /26. Voor 500 hosts: 2^9 - 2 = 510, dus h = 9 en het prefix is /23 (masker `255.255.254.0`).

## Voorbeeld 4: VLSM-plan voor 192.168.10.0/24

Bij VLSM (variable length subnet masking) geef je elk netwerk een passende grootte. Begin met het grootste netwerk om uitlijning te bewaren.

| Netwerk | Nodig | Subnet | Bruikbaar bereik | Broadcast |
|---|---|---|---|---|
| Clients | 100 | 192.168.10.0/25 | .1 t/m .126 | .127 |
| Servers | 20 | 192.168.10.128/27 | .129 t/m .158 | .159 |
| Beheer | 10 | 192.168.10.160/28 | .161 t/m .174 | .175 |
| Koppeling router | 2 | 192.168.10.176/30 | .177 en .178 | .179 |

## Controle achteraf

- Controleer dat subnetten niet overlappen: elk netwerkadres moet een veelvoud van de blokgrootte zijn.
- Controleer dat het gateway-adres binnen het bruikbare bereik valt.
- Test met `ipconfig` of `ip addr` dat het masker op de client klopt.

## Veelvoorkomende fouten

- Netwerkadres of broadcastadres aan een host toekennen.
- Het masker en het prefix door elkaar halen (`/26` is `255.255.255.192`, niet `.26`).
- Een subnet kiezen dat net te klein is en geen ruimte laat voor groei.

---
id: ip-bereiken-rfc1918-apipa-loopback
title: Private IP-bereiken, APIPA en loopback
category: netwerken
subcategory: Adressering
description: Overzicht van de private IPv4-bereiken uit RFC 1918, link-local adressen (APIPA, 169.254.0.0/16) en loopback (127.0.0.0/8) met praktische herkenning van problemen.
kind: reference
platform: Platformonafhankelijk
version: IPv4; geen versieafhankelijk gedrag
difficulty: beginner
tech: [IPv4, DHCP, NAT]
tags: [private ip, rfc 1918, rfc1918, apipa, 169.254, link-local, loopback, 127.0.0.1, localhost, 10.0.0.0, 172.16.0.0, 192.168.0.0, openbaar ip, publiek ip, cgnat]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [subnetting-cidr, dhcp-dora, arp-nat-pat-uitleg, netwerk-geen-verbinding-troubleshooting]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: [169.254.x.x]
source: RFC 1918 Address Allocation for Private Internets | https://www.rfc-editor.org/rfc/rfc1918 | official | niet live gecontroleerd (2026-12)
source: RFC 3927 Dynamic Configuration of IPv4 Link-Local Addresses | https://www.rfc-editor.org/rfc/rfc3927 | official | niet live gecontroleerd (2026-12)
source: RFC 1122 Requirements for Internet Hosts - Communication Layers | https://www.rfc-editor.org/rfc/rfc1122 | official | niet live gecontroleerd (2026-12)
---

## Doel

Weten welke IPv4-adressen intern bedoeld zijn en welke speciale bereiken je tegenkomt bij troubleshooting.

## Private bereiken (RFC 1918)

Deze adressen worden niet op het internet gerouteerd. Je gebruikt ze binnen een organisatie en vertaalt ze via NAT naar een publiek adres.

| Bereik | CIDR | Aantal adressen | Typisch gebruik |
|---|---|---|---|
| 10.0.0.0 t/m 10.255.255.255 | 10.0.0.0/8 | 16.777.216 | Grote organisaties, meerdere locaties |
| 172.16.0.0 t/m 172.31.255.255 | 172.16.0.0/12 | 1.048.576 | Middelgrote netwerken |
| 192.168.0.0 t/m 192.168.255.255 | 192.168.0.0/16 | 65.536 | Thuis, kleine kantoren, lab |

> [!INFO] 172.32.x.x valt niet in het private bereik. Alleen 172.16.0.0 tot en met 172.31.255.255 is privaat.

## Speciale bereiken

| Bereik | Betekenis | Bron |
|---|---|---|
| 169.254.0.0/16 | Link-local; Windows noemt dit APIPA (Automatic Private IP Addressing) | RFC 3927 |
| 127.0.0.0/8 | Loopback; `127.0.0.1` is localhost | RFC 1122 |
| 0.0.0.0 | Onbekend adres; als route: standaardroute (`0.0.0.0/0`) | RFC 1122 |
| 255.255.255.255 | Beperkte broadcast op het lokale netwerk | RFC 919 / RFC 1122 |
| 100.64.0.0/10 | Gedeelde adresruimte (CGNAT) door providers | RFC 6598 |

## APIPA herkennen

Een client met een adres in 169.254.x.x heeft geen DHCP-server kunnen bereiken en heeft zichzelf een link-local adres gegeven. Zo'n adres werkt alleen op het lokale netwerksegment, zonder gateway.

```cmd safe
ipconfig /all
```

Let op `Autoconfiguration IPv4 Address` en `DHCP Enabled`. Zie voor de oplossing het artikel over het DHCP-proces en het troubleshootingartikel voor netwerkproblemen.

## Loopback testen

Pingen naar `127.0.0.1` test alleen de lokale TCP/IP-stack, niet de netwerkkaart of het netwerk.

```cmd safe
ping 127.0.0.1
```

## Veelvoorkomende fouten

- Twee locaties met hetzelfde private bereik (bijvoorbeeld beide 192.168.1.0/24) kunnen niet zonder aanpassing via een VPN gekoppeld worden.
- Een adres in 169.254.x.x als geldig adres beschouwen en de gateway verwijten.
- 172.16.0.0/12 verwarren met 172.16.0.0/16.

## Controle achteraf

Controleer na een wijziging dat het adres binnen het bedoelde bereik valt en dat de gateway op hetzelfde subnet ligt.

---
id: poorten-veelgebruikt
title: Veelgebruikte poorten en protocollen
category: netwerken
subcategory: Poorten
description: Naslagtabel met bekende TCP- en UDP-poorten voor beheer, DNS, DHCP, AD, e-mail en databases, op basis van het IANA-register.
kind: reference
platform: Platformonafhankelijk
version: Poortnummers volgens IANA; gedrag van een product kan afwijken door configuratie
difficulty: beginner
tech: [TCP, UDP, Firewall]
tags: [poorten, ports, tcp, udp, 22, 53, 80, 443, 445, 3389, 1433, 3306, 5432, ssh, rdp, smb, dns, ldap, kerberos, ntp, firewall, well-known ports]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [test-netconnection, netstat-ss, osi-en-tcpip-model, dhcp-dora, wireshark-tcpdump-filters]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: []
source: IANA Service Name and Transport Protocol Port Number Registry | https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml | official | niet live gecontroleerd (2026-12)
---

## Doel

Snel opzoeken welke poort bij welke dienst hoort, bijvoorbeeld bij het opstellen van firewallregels of het testen van een verbinding.

## Poortbereiken

| Bereik | Naam | Gebruik |
|---|---|---|
| 0 t/m 1023 | Well-known (system) ports | Vaste diensten zoals SSH, HTTP |
| 1024 t/m 49151 | Registered ports | Geregistreerde applicaties zoals databases |
| 49152 t/m 65535 | Dynamische (ephemeral) poorten | Tijdelijke clientpoorten |

## Beheer en toegang

| Poort | Protocol | Dienst |
|---|---|---|
| 22 | TCP | SSH (ook SFTP en SCP) |
| 23 | TCP | Telnet (onversleuteld, vermijden) |
| 3389 | TCP | RDP (Remote Desktop) |
| 5985 | TCP | WinRM (HTTP, wsman) |
| 5986 | TCP | WinRM (HTTPS) |
| 161 | UDP | SNMP |
| 514 | UDP | Syslog |

## Naamresolutie, tijd en netwerkconfiguratie

| Poort | Protocol | Dienst |
|---|---|---|
| 53 | UDP en TCP | DNS |
| 67 | UDP | DHCP-server |
| 68 | UDP | DHCP-client |
| 69 | UDP | TFTP |
| 123 | UDP | NTP |

## Webverkeer en bestanden

| Poort | Protocol | Dienst |
|---|---|---|
| 21 | TCP | FTP (besturing) |
| 80 | TCP | HTTP |
| 443 | TCP | HTTPS |
| 445 | TCP | SMB (Windows-bestandsdeling) |
| 139 | TCP | NetBIOS Session Service |

## Active Directory en inlog

| Poort | Protocol | Dienst |
|---|---|---|
| 88 | TCP en UDP | Kerberos |
| 135 | TCP | RPC Endpoint Mapper |
| 389 | TCP en UDP | LDAP |
| 636 | TCP | LDAPS (LDAP over TLS) |
| 3268 | TCP | Global Catalog (LDAP) |
| 3269 | TCP | Global Catalog over TLS |
| 1812 | UDP | RADIUS-authenticatie |

## E-mail

| Poort | Protocol | Dienst |
|---|---|---|
| 25 | TCP | SMTP (server naar server) |
| 587 | TCP | SMTP submission (client naar server) |
| 110 | TCP | POP3 |
| 143 | TCP | IMAP |
| 993 | TCP | IMAP over TLS |
| 995 | TCP | POP3 over TLS |

## Databases

| Poort | Protocol | Dienst |
|---|---|---|
| 1433 | TCP | Microsoft SQL Server (standaardinstantie) |
| 3306 | TCP | MySQL en MariaDB |
| 5432 | TCP | PostgreSQL |

> [!INFO] Een benoemde SQL Server-instantie gebruikt vaak een dynamische poort, opgezocht via de SQL Server Browser-dienst op UDP 1434. De standaardpoort 1433 geldt alleen voor de standaardinstantie.

## Poorten testen

Of een poort bereikbaar is, test je met `Test-NetConnection -Port` (Windows) of met `ss` en een clienttool (Linux). Welk proces een poort gebruikt zie je met `netstat -ano` of `ss -tulpn`.

> [!WAARSCHUWING] Een poort die open staat is geen bewijs dat de dienst veilig is. Beperk beheerpoorten zoals 22, 3389 en 5985 tot beheernetwerken of via een VPN.

---
id: ping-tracert-pathping-traceroute
title: Ping, tracert, pathping en traceroute
category: netwerken
subcategory: Diagnostiek
description: Bereikbaarheid en route testen met ping, tracert, pathping (Windows) en ping en traceroute (Linux), inclusief uitvoer en foutmeldingen.
kind: command
platform: Windows 10/11, Windows Server, Linux (Debian/Ubuntu)
version: Windows 10 22H2, Windows 11 23H2+; Linux iputils en traceroute; opties kunnen per versie verschillen
difficulty: beginner
tech: [CMD, PowerShell, Bash, ICMP, Linux]
tags: [ping, tracert, pathping, traceroute, icmp, bereikbaarheid, latency, packet loss, hops, ttl, mtu, request timed out, destination host unreachable]
wp: [B1-K1-W1, B1-K2-W2]
related: [test-netconnection, osi-en-tcpip-model, netwerk-geen-verbinding-troubleshooting, nslookup-dig, wireshark-tcpdump-filters]
rights: Geen verhoogde rechten nodig (traceroute -I op Linux vraagt root)
status: practice
errorcodes: [Request timed out, Destination host unreachable, General failure, TTL expired in transit]
source: Microsoft Learn - ping | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ping | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - tracert | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/tracert | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - pathping | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/pathping | official | niet live gecontroleerd (2026-12)
source: traceroute (Linux) projectpagina | https://traceroute.sourceforge.net/ | unverified | Linux-opties (-I, -T, -n) per distributie controleren met man traceroute
---

## Doel

Met deze commando's test je of een apparaat bereikbaar is, hoe lang antwoorden duren en welke route het verkeer neemt. Alle commando's hieronder zijn alleen-lezen diagnose.

## Wanneer gebruik je dit?

- Een gebruiker kan een server of website niet bereiken.
- Je wilt weten waar onderweg verkeer verloren gaat.
- Je wilt vertraging (latency) of pakketverlies meten.

## Commando's

```cmd safe
ping 192.168.10.1
ping -n 10 192.168.10.1
ping -t 192.168.10.1
ping -4 server01
tracert -d 192.168.20.10
pathping -n -q 10 -h 15 192.168.20.10
```

```bash safe
ping -c 4 192.168.10.1
ping -c 4 -s 1472 -M do 192.168.20.10
traceroute -n 192.168.20.10
sudo traceroute -I -n 192.168.20.10
```

## Parameters

| Commando | Optie | Betekenis |
|---|---|---|
| ping (Windows) | `-n aantal` | Aantal echoverzoeken (standaard 4) |
| ping (Windows) | `-t` | Blijft pingen tot Ctrl+C |
| ping (Windows) | `-l grootte` en `-f` | Pakketgrootte en Don't Fragment, voor MTU-test |
| ping (Linux) | `-c aantal` | Aantal pakketten (standaard blijft het doorgaan) |
| ping (Linux) | `-s grootte` en `-M do` | Datagrootte en niet fragmenteren |
| tracert | `-d` | Geen namen opzoeken, sneller |
| tracert | `-h aantal` | Maximaal aantal hops (standaard 30) |
| pathping | `-n` | Geen namen opzoeken |
| pathping | `-q aantal` | Aantal queries per hop |
| pathping | `-h aantal` | Maximaal aantal hops |
| traceroute | `-n` | Geen namen opzoeken |
| traceroute | `-I` | Gebruik ICMP in plaats van UDP (root nodig) |

## Voorbeeld

Controleer eerst de gateway, daarna een server op een ander netwerk en gebruik tracert als de server niet antwoordt.

## Verwachte uitvoer

```text output
Pinging 192.168.10.1 with 32 bytes of data:
Reply from 192.168.10.1: bytes=32 time=1ms TTL=64
Reply from 192.168.10.1: bytes=32 time<1ms TTL=64
Reply from 192.168.10.1: bytes=32 time=1ms TTL=64
Reply from 192.168.10.1: bytes=32 time=1ms TTL=64

Ping statistics for 192.168.10.1:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 1ms, Average = 0ms
```

```text output
Tracing route to 192.168.20.10 over a maximum of 30 hops

  1    <1 ms    <1 ms    <1 ms  192.168.10.1
  2     1 ms     1 ms     1 ms  192.168.20.10

Trace complete.
```

## Veelvoorkomende fouten

| Melding | Betekenis en aanpak |
|---|---|
| Request timed out. | Geen antwoord binnen de tijd. Doel is uit, het pad is verbroken of een firewall blokkeert ICMP. Test met een andere methode zoals `Test-NetConnection -Port`. |
| Destination host unreachable. | Een router (of de eigen client) meldt dat het doel niet bereikbaar is. Komt het antwoord van het eigen IP-adres, dan ontbreekt een route of wordt ARP niet beantwoord. |
| General failure. | Vaak een probleem met de netwerkadapter of IP-configuratie op de client. Controleer `ipconfig /all`. |
| TTL expired in transit. | Een routeringslus of te lage TTL; kijk met `tracert` naar herhalende hops. |
| Ping request could not find host. | Naamresolutie mislukt; test met het IP-adres en daarna met `nslookup`. |

> [!INFO] Een uitblijvend antwoord bewijst niet dat het doel offline is. Veel firewalls blokkeren ICMP-echo standaard, ook Windows Firewall voor inkomend verkeer op sommige profielen.

## Controle achteraf

Herhaal de test nadat je een wijziging doorvoerde. Bewaar de uitvoer in het ticket zodat je kunt vergelijken.

## Waarschuwingen

- `pathping` doet per hop statistiek over ongeveer 25 seconden per hop bij de standaardwaarde; het commando duurt daardoor lang.
- Tijden van tussenliggende routers in `tracert` zijn niet altijd betrouwbaar; routers geven ICMP-antwoorden lage prioriteit.
- Test geen externe systemen die niet van jou zijn met `ping -t` of grote pakketten.

---
id: test-netconnection
title: Test-NetConnection voor poort- en routetests
category: netwerken
subcategory: Diagnostiek
description: Met het PowerShell-cmdlet Test-NetConnection test je ICMP, een TCP-poort en de route naar een doel, handig als vervanging van telnet.
kind: command
platform: Windows 10/11, Windows Server (PowerShell 5.1 en hoger)
version: Windows 10 22H2, Windows 11 23H2+; cmdlet uit module NetTCPIP; uitvoer kan per versie verschillen
difficulty: beginner
tech: [PowerShell, TCP, Windows]
tags: [test-netconnection, tnc, poort testen, port test, tcp, telnet, portqry, rdp test, 3389, 443, firewall test, winrm]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W2]
related: [ping-tracert-pathping-traceroute, poorten-veelgebruikt, netstat-ss, netwerk-geen-verbinding-troubleshooting, remote-desktop-inschakelen-gebruiken, net-use-systeemfouten-5-53-67-1219-1326]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: [TcpTestSucceeded False, PingSucceeded False]
source: Microsoft Learn - Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | niet live gecontroleerd (2026-12)
---

## Doel

`Test-NetConnection` (alias `tnc`) controleert of een TCP-poort op een doel bereikbaar is. Dat is nuttiger dan alleen ping: een server kan op ping antwoorden terwijl de dienst niet luistert of door een firewall wordt geblokkeerd.

## Commando's

```powershell safe
Test-NetConnection -ComputerName 192.168.10.10
Test-NetConnection -ComputerName 192.168.10.10 -Port 3389
Test-NetConnection -ComputerName server01 -CommonTCPPort SMB
Test-NetConnection -ComputerName 192.168.20.10 -TraceRoute
Test-NetConnection -ComputerName 192.168.10.10 -Port 443 -InformationLevel Quiet
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-ComputerName` | Doelnaam of IP-adres |
| `-Port` | TCP-poortnummer om te testen |
| `-CommonTCPPort` | Vaste namen: HTTP, RDP, SMB, WINRM |
| `-TraceRoute` | Toont ook de route naar het doel |
| `-InformationLevel` | `Quiet` geeft alleen True of False; `Detailed` geeft meer details |

## Voorbeeld

Een beheerder wil weten of RDP bereikbaar is op server `192.168.10.10`:

```powershell safe
Test-NetConnection -ComputerName 192.168.10.10 -Port 3389
```

Meerdere poorten achter elkaar testen, bijvoorbeeld voor een domeincontroller:

```powershell safe
foreach ($p in 53,88,389,445) {
    $ok = Test-NetConnection -ComputerName 192.168.10.10 -Port $p -InformationLevel Quiet -WarningAction SilentlyContinue
    '{0}: {1}' -f $p, $ok
}
```

## Verwachte uitvoer

```text output
ComputerName     : 192.168.10.10
RemoteAddress    : 192.168.10.10
RemotePort       : 3389
InterfaceAlias   : Ethernet
SourceAddress    : 192.168.10.50
TcpTestSucceeded : True
```

## Veelvoorkomende fouten

- `TcpTestSucceeded : False`: de poort is gesloten, de dienst draait niet of een firewall blokkeert het verkeer. Controleer op de server met `netstat -ano` of de poort luistert.
- `PingSucceeded : False` terwijl de poort wel werkt: ICMP wordt geblokkeerd; dat is vaak normaal.
- Waarschuwing dat de naamresolutie mislukte: controleer DNS of gebruik een IP-adres.

> [!INFO] `Test-NetConnection` test alleen TCP. Voor UDP-poorten zoals 53 of 123 geeft dit cmdlet geen betrouwbaar antwoord; gebruik een applicatietest (bijvoorbeeld `nslookup` voor DNS).

## Controle achteraf

Herhaal de test na een firewallwijziging en leg `TcpTestSucceeded` vast in het ticket.

## Waarschuwingen

De test is alleen-lezen, maar een verbindingspoging verschijnt in logs van het doel. Test alleen systemen waarvoor je beheerrechten of toestemming hebt.

---
id: nslookup-dig
title: DNS opvragen met nslookup en dig
category: netwerken
subcategory: Diagnostiek
description: DNS-records opvragen en DNS-problemen onderzoeken met nslookup (Windows en Linux) en dig (Linux), inclusief een specifieke DNS-server en recordtypes.
kind: command
platform: Windows 10/11, Windows Server, Linux (Debian/Ubuntu)
version: nslookup uit Windows; dig uit bind9-dnsutils (Debian/Ubuntu); opties kunnen per versie verschillen
difficulty: beginner
tech: [CMD, Bash, DNS, Linux]
tags: [nslookup, dig, dns, a-record, mx, srv, ptr, reverse lookup, naamresolutie, nxdomain, servfail, dns-server, resolve-dnsname]
wp: [B1-K1-W1, B1-K2-W2]
related: [ping-tracert-pathping-traceroute, poorten-veelgebruikt, netwerk-geen-verbinding-troubleshooting, wireshark-tcpdump-filters, dns-werkt-niet-diagnosepad, dns-cache-legen-windows]
rights: Geen verhoogde rechten nodig
status: practice
errorcodes: [Non-existent domain, NXDOMAIN, SERVFAIL, DNS request timed out]
source: Microsoft Learn - nslookup | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/nslookup | official | niet live gecontroleerd (2026-12)
source: BIND 9 documentatie (dig) | https://bind9.readthedocs.io/ | unverified | diepe link naar man-page dig niet gecontroleerd
---

## Doel

Controleren of een naam correct naar een IP-adres wordt vertaald (en andersom), en welke DNS-server antwoordt. Alle commando's zijn alleen-lezen.

## Commando's

```cmd safe
nslookup srv01.lab.local
nslookup srv01.lab.local 192.168.10.10
nslookup -type=MX example.com
nslookup 192.168.20.10
nslookup -type=SRV _ldap._tcp.dc._msdcs.lab.local
```

```bash safe
dig srv01.lab.local
dig +short srv01.lab.local
dig @192.168.10.10 srv01.lab.local A
dig example.com MX
dig -x 192.168.20.10
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `nslookup naam server` | Vraagt `naam` aan een specifieke DNS-server |
| `-type=` (nslookup) | Recordtype zoals A, AAAA, MX, SRV, PTR, NS |
| `dig @server` | Gebruik deze DNS-server |
| `dig +short` | Alleen het antwoord tonen |
| `dig -x` | Reverse lookup (PTR) op een IP-adres |

## Voorbeeld

Een client vindt `srv01` niet. Vraag de naam eerst aan de standaard DNS-server, daarna rechtstreeks aan de domeincontroller om te zien of de fout in de client of in de server zit.

## Verwachte uitvoer

```text output
Server:  dc01.lab.local
Address:  192.168.10.10

Name:    srv01.lab.local
Address:  192.168.20.10
```

```text output
192.168.20.10
```

## Veelvoorkomende fouten

| Melding | Betekenis |
|---|---|
| Non-existent domain (NXDOMAIN) | De naam bestaat niet in DNS. Controleer spelling, DNS-suffix en of er een record is. |
| DNS request timed out | De DNS-server antwoordt niet. Controleer het IP-adres van de DNS-server en poort 53. |
| SERVFAIL | De DNS-server kon de vraag niet beantwoorden, bijvoorbeeld door een probleem met een doorstuurserver. |
| Antwoord van een onverwachte server | De client gebruikt een andere DNS-server dan bedoeld; controleer `ipconfig /all`. |

> [!INFO] `nslookup` gebruikt zijn eigen resolver en houdt geen rekening met het hosts-bestand. Windows zelf gebruikt voor `ping` wel het hosts-bestand en de DNS-clientcache. In PowerShell kan `Resolve-DnsName` ook gebruikt worden.

## Controle achteraf

Controleer na een DNS-wijziging dat het juiste IP-adres terugkomt en leeg zo nodig de clientcache met `ipconfig /flushdns` (wijzigt alleen de lokale cache).

## Waarschuwingen

Een reverse lookup (PTR) kan leeg zijn zonder dat het een fout is. Niet elke host heeft een PTR-record.

---
id: netstat-ss
title: Verbindingen en luisterende poorten met netstat en ss
category: netwerken
subcategory: Diagnostiek
description: Actieve verbindingen en luisterende poorten bekijken en aan een proces koppelen met netstat en Get-NetTCPConnection (Windows) en ss (Linux).
kind: command
platform: Windows 10/11, Windows Server, Linux (Debian/Ubuntu)
version: Windows 10 22H2, Windows 11 23H2+; Linux iproute2 (ss); uitvoer kan per versie verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, Bash, TCP, Linux]
tags: [netstat, ss, listening, luisterende poorten, established, verbindingen, pid, proces, get-nettcpconnection, poort in gebruik, port in use, socket]
wp: [B1-K1-W1, B1-K2-W2, P2-K2-W2]
related: [poorten-veelgebruikt, test-netconnection, arp-route-ip-neigh, ping-tracert-pathping-traceroute, verdachte-processen-netwerkverbindingen, linux-netwerk-ip-ss-netplan]
rights: Geen verhoogde rechten nodig voor overzicht; netstat -b en ss -p voor alle processen vragen admin of root
status: practice
errorcodes: []
source: Microsoft Learn - netstat | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netstat | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Get-NetTCPConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-nettcpconnection | official | niet live gecontroleerd (2026-12)
source: ss(8) man-page | https://man7.org/linux/man-pages/man8/ss.8.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Zien welke poorten een systeem openhoudt, welke verbindingen actief zijn en welk proces erbij hoort. Handig bij "poort al in gebruik", bij verdachte verbindingen en bij het controleren van een firewallwijziging.

## Commando's Windows

```cmd safe
netstat -ano
netstat -ano | findstr :443
netstat -an | findstr LISTENING
netstat -s
tasklist /fi "PID eq 8124"
```

```cmd safe admin
netstat -b
```

```powershell safe
Get-NetTCPConnection -State Listen
Get-NetTCPConnection -LocalPort 443
Get-Process -Id 8124
```

## Commando's Linux

```bash safe
ss -tulpn
ss -tan
ss -s
ss -tn state established
ss -ltn 'sport = :22'
```

## Parameters

| Optie | Betekenis |
|---|---|
| `netstat -a` | Alle verbindingen en luisterende poorten |
| `netstat -n` | Numeriek, geen naamresolutie |
| `netstat -o` | Toont het proces-ID (PID) |
| `netstat -b` | Toont het uitvoerbare bestand (admin) |
| `ss -t` / `ss -u` | TCP of UDP |
| `ss -l` | Alleen luisterende sockets |
| `ss -p` | Proces tonen (root voor andermans processen) |
| `ss -n` | Numeriek |

## Verwachte uitvoer

```text output
  Proto  Local Address          Foreign Address        State           PID
  TCP    0.0.0.0:445            0.0.0.0:0              LISTENING       4
  TCP    192.168.10.50:51512    192.168.20.10:443      ESTABLISHED     8124
```

```text output
Netid State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
tcp   LISTEN 0      128    0.0.0.0:22         0.0.0.0:*         users:(("sshd",pid=812,fd=3))
```

## Veelvoorkomende fouten

- `0.0.0.0` of `[::]` bij LISTENING betekent: luistert op alle interfaces. `127.0.0.1` betekent: alleen lokaal, dus niet bereikbaar vanaf andere systemen, ook al luistert de dienst.
- Geen processen zichtbaar bij `ss -p`: voer uit met `sudo`.
- Poort is in gebruik door een onverwacht proces: zoek via de PID in `tasklist` of `Get-Process` (Windows), of in de `Process`-kolom (Linux).
- `TIME_WAIT`-verbindingen zijn normaal na het sluiten van verbindingen.

## Controle achteraf

Controleer na het starten van een dienst dat de poort in LISTEN staat op het bedoelde adres, en test daarna van buiten met `Test-NetConnection`.

## Waarschuwingen

Beëindig een proces niet alleen op basis van een poortnummer; controleer eerst wat het proces doet.

---
id: arp-route-ip-neigh
title: ARP-cache en routeringstabel bekijken (arp, route, ip neigh, ip route)
category: netwerken
subcategory: Diagnostiek
description: ARP-cache en routeringstabel lezen en zo nodig aanpassen met arp en route op Windows en ip neigh en ip route op Linux.
kind: command
platform: Windows 10/11, Windows Server, Linux (Debian/Ubuntu)
version: Windows 10 22H2, Windows 11 23H2+; Linux iproute2; uitvoer kan per versie verschillen
difficulty: gemiddeld
tech: [CMD, PowerShell, Bash, ARP, Routing, Linux]
tags: [arp, arp -a, route print, route add, ip neigh, ip route, routeringstabel, routing table, standaardgateway, default gateway, mac-adres, arp cache, statische route]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [arp-nat-pat-uitleg, netstat-ss, ping-tracert-pathping-traceroute, subnetting-cidr, netwerk-geen-verbinding-troubleshooting]
rights: Lezen zonder verhoogde rechten; wijzigen vraagt Administrator (Windows) of root (Linux)
status: practice
errorcodes: []
source: Microsoft Learn - arp | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/arp | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - route | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/route | unverified | niet live gecontroleerd (2026-12)
source: ip(8) man-page | https://man7.org/linux/man-pages/man8/ip.8.html | official | niet live gecontroleerd (2026-12)
---

## Doel

De ARP-cache laat zien welk MAC-adres bij welk IP-adres hoort op het lokale netwerk. De routeringstabel bepaalt via welke gateway verkeer naar een ander netwerk gaat. Samen verklaren ze de meeste "ik bereik dit netwerk niet"-problemen.

## Lezen (alleen-lezen)

```cmd safe
arp -a
arp -a 192.168.10.1
route print
route print -4
```

```powershell safe
Get-NetNeighbor -AddressFamily IPv4
Get-NetRoute -AddressFamily IPv4
```

```bash safe
ip neigh show
ip route show
ip route get 192.168.20.10
```

## Wijzigen

> [!WAARSCHUWING] Een foute route kan een systeem van het netwerk afsnijden, zeker bij een standaardroute. Test op een labsysteem of met fysieke toegang tot de console.

```cmd change admin
arp -d 192.168.10.1
route add 10.20.0.0 mask 255.255.0.0 192.168.10.254
route delete 10.20.0.0
```

```bash change admin
sudo ip neigh flush dev eth0
sudo ip route add 10.20.0.0/16 via 192.168.10.254
sudo ip route del 10.20.0.0/16
```

## Parameters

| Commando | Betekenis |
|---|---|
| `arp -a` | Toont de ARP-cache |
| `arp -d adres` | Verwijdert een ingang (admin) |
| `route print` | Toont de routeringstabel |
| `route add doel mask masker gateway` | Voegt een route toe, verdwijnt na herstart zonder `-p` |
| `ip route get adres` | Toont welke route gebruikt wordt voor een doeladres |
| `ip neigh flush dev interface` | Leegt de neighbor-cache van een interface |

## Voorbeeld

Een server op `192.168.20.10` is vanaf de client niet bereikbaar. Controleer eerst of het IP-adres van de gateway in de ARP-cache staat met een MAC-adres, en kijk daarna of er een route naar `192.168.20.0/24` of een standaardroute bestaat.

## Verwachte uitvoer

```text output
Interface: 192.168.10.50 --- 0x7
  Internet Address      Physical Address      Type
  192.168.10.1          00-11-22-33-44-55     dynamic
  192.168.10.255        ff-ff-ff-ff-ff-ff     static
```

```text output
default via 192.168.10.1 dev eth0 proto dhcp metric 100
192.168.10.0/24 dev eth0 proto kernel scope link src 192.168.10.50 metric 100
```

## Veelvoorkomende fouten

- Geen MAC-adres of status `incomplete` bij de gateway: de gateway antwoordt niet op ARP; controleer kabel, VLAN en het gateway-adres.
- Geen standaardroute (`0.0.0.0` of `default`): internet werkt niet; controleer de DHCP-opties of het ingestelde gateway-adres.
- Dubbele MAC-adressen voor verschillende IP's of wisselende MAC voor één IP kan wijzen op een IP-conflict of ARP-spoofing.

## Controle achteraf

Controleer met `route print` of `ip route show` dat de nieuwe route zichtbaar is en test met `ping` en `tracert` of `traceroute` of verkeer de bedoelde gateway neemt.

## Waarschuwingen

Routes die je met `route add` zonder `-p` toevoegt zijn tijdelijk. Het commando `ip route add` is op Linux ook tijdelijk; maak het permanent via netwerkconfiguratie van de distributie.

---
id: arp-nat-pat-uitleg
title: ARP en NAT/PAT uitgelegd
category: netwerken
subcategory: Concepten
description: Uitleg hoe ARP IP-adressen aan MAC-adressen koppelt en hoe NAT en PAT private adressen naar een publiek adres vertalen, met een Cisco-configuratievoorbeeld.
kind: concept
platform: Platformonafhankelijk; configuratievoorbeeld voor Cisco IOS
version: Concept; Cisco-opdrachten kunnen per IOS-versie en platform verschillen
difficulty: gemiddeld
tech: [ARP, NAT, PAT, IPv4, Cisco IOS]
tags: [arp, nat, pat, nat overload, masquerade, port address translation, mac-adres, who-has, gratuitous arp, arp spoofing, inside local, inside global, snat, dnat, port forwarding]
wp: [B1-K2-W1, B1-K2-W2]
related: [arp-route-ip-neigh, ip-bereiken-rfc1918-apipa-loopback, cisco-ios-switch-basis, osi-en-tcpip-model, wireshark-tcpdump-filters]
rights: Geen verhoogde rechten nodig voor uitleg; configuratie op Cisco vraagt privileged EXEC
status: practice
errorcodes: []
source: RFC 826 An Ethernet Address Resolution Protocol | https://www.rfc-editor.org/rfc/rfc826 | official | niet live gecontroleerd (2026-12)
source: RFC 3022 Traditional IP Network Address Translator | https://www.rfc-editor.org/rfc/rfc3022 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | exacte opdrachten en syntaxis per IOS-versie controleren
---

## ARP: van IP naar MAC

Een host die een pakket naar een IPv4-adres op hetzelfde subnet wil sturen, moet het MAC-adres van de ontvanger weten. Dat gaat zo:

1. De host kijkt in zijn ARP-cache of het IP-adres al bekend is.
2. Zo niet, dan stuurt hij een ARP-request als broadcast naar `ff:ff:ff:ff:ff:ff`: "Wie heeft 192.168.10.1?" (who-has).
3. De eigenaar van dat IP-adres antwoordt met een unicast ARP-reply met zijn MAC-adres (is-at).
4. De host bewaart het resultaat tijdelijk in de ARP-cache.

Voor een doel op een ander subnet vraagt de host ARP voor het MAC-adres van de **gateway**, niet van het eindadres.

**Gratuitous ARP** is een ARP-bericht dat een host over zijn eigen adres stuurt, bijvoorbeeld bij het opstarten of bij failover, om caches te verversen en dubbele IP-adressen te ontdekken.

> [!WAARSCHUWING] ARP kent geen authenticatie. Bij ARP-spoofing doet een aanvaller zich voor als de gateway. Switches bieden hiertegen maatregelen zoals Dynamic ARP Inspection; controleer de beschikbaarheid per platform.

## NAT en PAT

NAT (Network Address Translation) vertaalt adressen in IP-headers, meestal op de grens tussen het private netwerk en het internet.

| Soort | Werking | Gebruik |
|---|---|---|
| Statische NAT | Eén intern adres naar één vast extern adres | Interne server publiek bereikbaar maken |
| Dynamische NAT | Interne adressen naar een pool van externe adressen | Zeldzaam, beperkt door poolgrootte |
| PAT (NAT overload) | Veel interne adressen naar één extern adres, onderscheiden door poortnummers | Standaard bij thuis- en kantoornetwerken |

Een PAT-tabel kan er zo uitzien (adressen uit documentatiebereiken):

| Inside local | Inside global | Outside global |
|---|---|---|
| 192.168.10.50:51512 | 203.0.113.5:51512 | 198.51.100.20:443 |
| 192.168.10.51:51512 | 203.0.113.5:51513 | 198.51.100.20:443 |

De router houdt deze tabel bij en vertaalt terugkerend verkeer naar het juiste interne adres en de juiste poort.

## Voorbeeld op Cisco IOS

Interface `GigabitEthernet0/0` is het interne netwerk, `GigabitEthernet0/1` de buitenkant. Het interne netwerk is `192.168.10.0/24`.

```cisco change admin
interface GigabitEthernet0/0
 ip address 192.168.10.1 255.255.255.0
 ip nat inside
interface GigabitEthernet0/1
 ip address dhcp
 ip nat outside
access-list 1 permit 192.168.10.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/1 overload
```

Controle:

```cisco safe
show ip nat translations
show ip nat statistics
```

> [!VERIFIEER] Opdrachten en uitvoer verschillen per IOS-versie en platform. Raadpleeg de Cisco IOS Command Reference van het gebruikte platform.

## Veelvoorkomende problemen

- Intern verkeer wordt niet vertaald: `ip nat inside` of `ip nat outside` staat op de verkeerde interface, of de toegangslijst past niet bij het interne bereik.
- Externe gebruikers bereiken een interne dienst niet: PAT alleen laat inkomend verkeer niet toe; hiervoor is statische NAT of poortdoorsturing nodig.
- Sommige protocollen met adressen in de payload werken slecht achter NAT.

## Controle achteraf

Voer vanaf een client een test naar buiten uit en controleer in `show ip nat translations` dat er een ingang is aangemaakt.

---
id: vlan-trunking-cisco-ios
title: VLAN's en trunking op Cisco IOS
category: netwerken
subcategory: Cisco
description: VLAN's aanmaken, poorten aan VLAN's toewijzen, een 802.1Q-trunk instellen en de configuratie controleren op een Cisco IOS-switch, plus router-on-a-stick.
kind: procedure
platform: Cisco IOS (Catalyst-switch); syntaxis kan per model en versie verschillen
version: Cisco IOS en IOS XE; platformafhankelijk (zie opmerking over trunk encapsulation)
difficulty: gemiddeld
tech: [Cisco IOS, VLAN, Trunking, 802.1Q]
tags: [vlan, trunk, trunking, 802.1q, dot1q, access port, native vlan, switchport, router-on-a-stick, show vlan brief, show interfaces trunk, cisco, inter-vlan routing]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-ios-switch-basis, cisco-acl-standaard-uitgebreid, subnetting-cidr, osi-en-tcpip-model, netwerk-geen-verbinding-troubleshooting, vlan-subnetplan-vlsm, hyperv-virtual-switches]
rights: Privileged EXEC (enable) op de switch
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | exacte syntaxis per platform en IOS-versie controleren
source: IEEE 802.1Q (VLAN-tagging) | https://www.ieee802.org/1/ | general | algemene verwijzing naar de IEEE 802.1-werkgroep
---

## Doel

Een VLAN splitst één fysieke switch in meerdere logische netwerken (layer-2-domeinen). Een trunk draagt het verkeer van meerdere VLAN's over één verbinding tussen switches of naar een router, met een 802.1Q-tag per frame.

## Wanneer gebruik je dit?

- Je wilt clients, servers en beheer van elkaar scheiden.
- Je koppelt twee switches die dezelfde VLAN's moeten delen.
- Je routeert tussen VLAN's via een router.

## Procedure

Het voorbeeld gebruikt VLAN 10 (ADMIN, `192.168.10.0/24`) en VLAN 20 (SERVERS, `192.168.20.0/24`), een clientpoort `Gi0/1`, een serverpoort `Gi0/2` en een trunk `Gi0/24`.

1. Maak de VLAN's aan en geef ze een naam.
2. Zet de clientpoorten in access-modus en wijs ze aan een VLAN toe.
3. Maak de uplink een trunk en beperk de toegestane VLAN's.
4. Controleer de configuratie met de show-opdrachten.
5. Sla de configuratie op.

```cisco change admin
configure terminal
vlan 10
 name ADMIN
vlan 20
 name SERVERS
exit
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 10
interface GigabitEthernet0/2
 switchport mode access
 switchport access vlan 20
interface GigabitEthernet0/24
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 switchport trunk native vlan 99
end
copy running-config startup-config
```

> [!VERIFIEER] Op sommige platformen moet je vóór `switchport mode trunk` eerst `switchport trunk encapsulation dot1q` instellen. Nieuwere switches ondersteunen alleen 802.1Q en kennen deze opdracht niet. Native VLAN 99 moet ook aan beide kanten van de trunk bestaan en gelijk zijn.

## Router-on-a-stick

Voor routering tussen VLAN's via een router gebruik je subinterfaces op de trunkpoort van de router.

```cisco change admin
interface GigabitEthernet0/0
 no shutdown
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
interface GigabitEthernet0/0.20
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
```

## Controle achteraf

```cisco safe
show vlan brief
show interfaces trunk
show interfaces status
show running-config interface GigabitEthernet0/24
```

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
10   ADMIN                            active    Gi0/1
20   SERVERS                          active    Gi0/2
```

## Veelvoorkomende fouten

- Een poort staat in het verkeerde VLAN: de client krijgt geen adres of een adres uit het verkeerde bereik. Controleer met `show vlan brief`.
- Een VLAN ontbreekt in `switchport trunk allowed vlan`: verkeer van dat VLAN komt niet over de trunk.
- Native VLAN-mismatch tussen twee kanten van de trunk: de switch meldt dit meestal in de log; stel beide kanten gelijk in.
- Beide kanten op `switchport mode dynamic` laten staan: wees expliciet met `access` of `trunk`.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig nooit de uplink waarover je zelf beheert (trunk of beheer-VLAN) zonder toegang via een console of back-upverbinding. Je kunt jezelf buitensluiten.

---
id: cisco-ios-switch-basis
title: Cisco IOS basisconfiguratie van een switch
category: netwerken
subcategory: Cisco
description: Een nieuwe Cisco IOS-switch basaal instellen met hostnaam, enable secret, SSH-toegang, beheer-IP op een VLAN-interface en opslaan van de configuratie.
kind: procedure
platform: Cisco IOS (Catalyst-switch); syntaxis kan per model en versie verschillen
version: Cisco IOS en IOS XE; sommige opdrachten zijn platformafhankelijk
difficulty: gemiddeld
tech: [Cisco IOS, SSH, VLAN]
tags: [cisco, ios, switch, hostname, enable secret, ssh, vty, crypto key generate rsa, interface vlan, management ip, ip default-gateway, running-config, startup-config, copy run start, banner motd]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [vlan-trunking-cisco-ios, cisco-acl-standaard-uitgebreid, subnetting-cidr, netwerk-geen-verbinding-troubleshooting]
rights: Privileged EXEC (enable) op de switch
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | exacte syntaxis per platform en IOS-versie controleren
---

## Doel

Een nieuwe of gereset Cisco IOS-switch minimaal beveiligd en bereikbaar maken voor beheer met SSH. Dit is een praktijkvoorbeeld; Cisco-documentatie voor het gebruikte platform en de IOS-versie is leidend.

## Voor je begint

- Je hebt consoletoegang (kabel en terminalprogramma).
- Bepaal het beheer-IP: in dit voorbeeld `192.168.10.2` met masker `255.255.255.0`, gateway `192.168.10.1`, beheer-VLAN 10.
- Kies zelf sterke wachtwoorden; vervang de plaatsaanduidingen `<wachtwoord-enable>` en `<wachtwoord-beheer>`.

## Procedure

```cisco change admin
enable
configure terminal
hostname SW-ACC-01
enable secret <wachtwoord-enable>
service password-encryption
no ip domain-lookup
ip domain-name lab.local
username beheer privilege 15 secret <wachtwoord-beheer>
crypto key generate rsa modulus 2048
ip ssh version 2
line console 0
 logging synchronous
 login local
line vty 0 15
 login local
 transport input ssh
exit
vlan 10
 name BEHEER
interface vlan 10
 ip address 192.168.10.2 255.255.255.0
 no shutdown
exit
ip default-gateway 192.168.10.1
banner motd #Alleen geautoriseerd gebruik#
end
copy running-config startup-config
```

> [!VERIFIEER] `crypto key generate rsa` werkt alleen als de switch een hostnaam en domeinnaam heeft en de IOS-image crypto ondersteunt. Een poort moet in VLAN 10 staan, of een trunk moet VLAN 10 dragen, voordat de interface `vlan 10` omhoog komt. Opdrachten zoals `ip default-gateway` gelden voor een layer-2-switch zonder `ip routing`.

## Controle achteraf

```cisco safe
show running-config
show ip interface brief
show ip ssh
show version
```

Controleer daarna vanaf een client in hetzelfde VLAN:

```cmd safe
ping 192.168.10.2
ssh beheer@192.168.10.2
```

## Veelvoorkomende fouten

- SSH weigert verbinding: SSH is niet ingeschakeld omdat de RSA-sleutel ontbreekt, of de `line vty` heeft nog `transport input telnet`.
- Authenticatie mislukt: `login local` staat aan maar er is geen gebruiker met `username` aangemaakt.
- `interface vlan 10` staat down/down: geen enkele actieve poort of trunk in VLAN 10.
- De configuratie is na een herstart verdwenen: `copy running-config startup-config` is vergeten.

## Waarschuwingen

> [!WAARSCHUWING] Zet geen echte wachtwoorden in tickets, documentatie of scripts. Gebruik `enable secret` (gehasht) en geen `enable password`. `service password-encryption` is slechts lichte versluiering, geen echte beveiliging.

---
id: cisco-acl-standaard-uitgebreid
title: Cisco ACL's: standaard en uitgebreid
category: netwerken
subcategory: Cisco
description: Standaard en uitgebreide toegangslijsten (ACL) op Cisco IOS opstellen, op een interface of vty-lijn toepassen en controleren, met wildcardmaskers en plaatsingsregels.
kind: procedure
platform: Cisco IOS (router of layer-3-switch); syntaxis kan per model en versie verschillen
version: Cisco IOS en IOS XE; platformafhankelijk
difficulty: gevorderd
tech: [Cisco IOS, ACL, Firewall]
tags: [acl, access-list, standaard acl, extended acl, uitgebreide acl, wildcard, access-group, access-class, ip access-list, permit, deny, implicit deny, show access-lists, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-ios-switch-basis, vlan-trunking-cisco-ios, subnetting-cidr, poorten-veelgebruikt, arp-nat-pat-uitleg]
rights: Privileged EXEC (enable) op het apparaat
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | exacte syntaxis per platform en IOS-versie controleren
---

## Doel

Met een ACL filter je verkeer op IP-niveau. Een standaard ACL kijkt alleen naar het bronadres. Een uitgebreide ACL kijkt ook naar het doeladres, het protocol en poorten.

## Kernregels

- ACL's worden van boven naar beneden gelezen; de eerste treffer wint.
- Aan het einde staat een onzichtbare `deny any` (implicit deny).
- Een wildcardmasker is het omgekeerde van een subnetmasker: voor `/24` is dat `0.0.0.255`, voor `/26` is dat `0.0.0.63`.
- Per interface, richting (in of out) en protocol (IPv4) kan één ACL actief zijn.
- Plaatsing: standaard ACL zo dicht mogelijk bij het doel, uitgebreide ACL zo dicht mogelijk bij de bron.

## Standaard ACL

Alleen het beheernetwerk `192.168.10.0/24` mag via SSH op de switch inloggen (toepassing op de vty-lijnen):

```cisco change admin
access-list 10 permit 192.168.10.0 0.0.0.255
line vty 0 15
 access-class 10 in
```

## Uitgebreide ACL met naam

Clients in `192.168.10.0/24` mogen HTTPS gebruiken naar webserver `192.168.20.10` en ICMP, al het andere naar het servernetwerk wordt geweigerd:

```cisco change admin
ip access-list extended ACL-CLIENTS-NAAR-SERVERS
 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq 443
 permit icmp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255
 deny ip any any log
interface GigabitEthernet0/0.10
 ip access-group ACL-CLIENTS-NAAR-SERVERS in
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `permit` / `deny` | Toestaan of weigeren |
| `host a.b.c.d` | Eén specifiek adres (wildcard 0.0.0.0) |
| `any` | Elk adres |
| `eq poort` | Gelijk aan een poort, bijvoorbeeld `eq 443` |
| `ip access-group naam in` | ACL op een interface voor inkomend verkeer |
| `access-class nr in` | ACL op vty-lijnen (beheertoegang) |
| `log` | Schrijft een logregel bij een treffer |

## Controle achteraf

```cisco safe
show access-lists
show ip interface GigabitEthernet0/0.10
show running-config | section access
```

Test daarna vanaf een client een toegestane en een geweigerde verbinding, bijvoorbeeld met `Test-NetConnection -Port 443` en `-Port 3389`. Bij `show access-lists` zie je tellers (matches) per regel.

## Veelvoorkomende fouten

- De ACL staat op de verkeerde interface of in de verkeerde richting en doet niets of blokkeert te veel.
- Terugkeerverkeer wordt geweigerd omdat een ACL niet stateful is; staat het antwoordverkeer expliciet toe als dat nodig is.
- Regelvolgorde: een brede `deny` vóór een specifieke `permit` maakt de `permit` nutteloos.
- Vergeten dat de implicit deny ook beheerverkeer of routeringsprotocollen blokkeert.

## Waarschuwingen

> [!WAARSCHUWING] Een ACL op de interface waarover je zelf beheert, kan je buitensluiten. Houd consoletoegang bij de hand, begin met een ruime `permit` voor jouw beheeradres en test eerst in een lab.

> [!VERIFIEER] Syntaxis van ACL-regels en sequentienummers (bijvoorbeeld `10 permit ...` bij het bewerken van benoemde ACL's) verschilt per IOS-versie. Controleer in de Command Reference van het gebruikte platform.

---
id: ipv6-basis
title: IPv6 basis: adresvormen en notatie
category: netwerken
subcategory: IPv6
description: Basis van IPv6: notatieregels, adressoorten (link-local fe80::/10, ULA fc00::/7, documentatie 2001:db8::/32), /64-subnets en eenvoudige diagnose.
kind: concept
platform: Platformonafhankelijk; voorbeelden voor Windows, Linux en Cisco IOS
version: IPv6; opdrachten kunnen per besturingssysteem en versie verschillen
difficulty: gemiddeld
tech: [IPv6, ICMPv6, PowerShell, Linux, Cisco IOS]
tags: [ipv6, fe80, link-local, ula, fc00, 2001:db8, documentatie, slaac, /64, ndp, neighbor discovery, global unicast, ipv6-notatie, prefix, dual stack]
wp: [B1-K2-W1, B1-K2-W2]
related: [subnetting-cidr, ip-bereiken-rfc1918-apipa-loopback, arp-nat-pat-uitleg, ping-tracert-pathping-traceroute, osi-en-tcpip-model]
rights: Geen verhoogde rechten nodig voor diagnose
status: official
errorcodes: []
source: RFC 4291 IP Version 6 Addressing Architecture | https://www.rfc-editor.org/rfc/rfc4291 | official | niet live gecontroleerd (2026-12)
source: RFC 4193 Unique Local IPv6 Unicast Addresses | https://www.rfc-editor.org/rfc/rfc4193 | official | niet live gecontroleerd (2026-12)
source: RFC 3849 IPv6 Address Prefix Reserved for Documentation | https://www.rfc-editor.org/rfc/rfc3849 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een IPv6-adres is 128 bits lang, genoteerd als acht groepen van vier hexadecimale tekens gescheiden door dubbele punten. Dit artikel geeft de basis om IPv6-adressen te lezen en eenvoudig te testen.

## Notatieregels

1. Voorloopnullen in een groep mogen weg.
2. Eén reeks opeenvolgende nulgroepen mag eenmalig worden vervangen door `::`.

Voorbeeld: `2001:0db8:0000:0000:0000:0000:0000:0001` wordt `2001:db8::1`. Een prefix geef je net als bij IPv4 aan met een slash: `2001:db8:10::/64`.

## Belangrijke adresbereiken

| Prefix | Naam | Gebruik |
|---|---|---|
| `::1/128` | Loopback | Eigen systeem |
| `fe80::/10` | Link-local | Automatisch op elke interface, alleen op het lokale segment |
| `fc00::/7` | Unique local (ULA) | Privé-adressen, vergelijkbaar met RFC 1918 (in de praktijk `fd00::/8`) |
| `2000::/3` | Global unicast | Publiek routeerbare adressen |
| `2001:db8::/32` | Documentatie | Alleen in voorbeelden en handleidingen |
| `ff00::/8` | Multicast | Vervangt broadcast |

## Subnets en /64

Een standaard IPv6-subnet is een /64: 64 bits voor het netwerkdeel en 64 bits voor de interface-ID. SLAAC (automatische adresconfiguratie) vereist een /64. Bij een /48 van een provider heb je 2^16 = 65.536 subnetten van /64 beschikbaar. Schaarste aan adressen speelt dus niet; je telt niet hosts per subnet.

## ARP bestaat niet in IPv6

In plaats van ARP gebruikt IPv6 Neighbor Discovery (NDP) over ICMPv6 en multicast. Een IPv6-client heeft altijd een link-local adres (`fe80::...`), dat nodig is voor de standaardgateway en voor NDP.

## Commando's

```powershell safe
ipconfig
ping -6 fe80::1%12
Get-NetIPAddress -AddressFamily IPv6
Get-NetNeighbor -AddressFamily IPv6
```

```bash safe
ip -6 addr show
ip -6 route show
ip -6 neigh show
ping -6 -c 4 2001:db8:10::1
```

Een link-local adres vereist bij ping een zone-ID (de interface), op Windows na het procentteken, op Linux bijvoorbeeld `ping fe80::1%eth0`.

## Voorbeeld op Cisco IOS

```cisco change admin
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 address 2001:db8:10::1/64
 no shutdown
```

```cisco safe
show ipv6 interface brief
show ipv6 route
```

> [!VERIFIEER] IPv6-opdrachten op Cisco verschillen per platform en IOS-versie. Raadpleeg de Command Reference van het gebruikte platform.

## Veelvoorkomende fouten

- Een adres met meer dan één `::` is ongeldig.
- Het zone-ID vergeten bij het pingen van een link-local adres.
- Een subnet kleiner dan /64 gebruiken voor clients, waardoor SLAAC niet werkt.
- Aannemen dat IPv6 uitgeschakeld is omdat er geen IPv6 internettoegang is; link-local werkt altijd.

## Controle achteraf

Controleer of de client een link-local en een (global of ULA) adres heeft, en of een standaardroute (`::/0`) naar de gateway bestaat.

---
id: wireshark-tcpdump-filters
title: Wireshark display filters, capture filters en tcpdump
category: netwerken
subcategory: Packetanalyse
description: Verschil tussen Wireshark capture filters (BPF) en display filters, met voorbeelden, en basisgebruik van tcpdump op Linux.
kind: reference
platform: Wireshark (Windows, Linux), tcpdump (Linux)
version: Wireshark 3.x en 4.x; veldnamen kunnen per versie verschillen (bijvoorbeeld dhcp en bootp)
difficulty: gemiddeld
tech: [Wireshark, tcpdump, TCP/IP, Linux]
tags: [wireshark, tcpdump, display filter, capture filter, bpf, pcap, packet capture, packetanalyse, ip.addr, tcp.port, dns, dhcp, syn, filter]
wp: [B1-K2-W2, P2-K2-W2, B1-K1-W1]
related: [osi-en-tcpip-model, dhcp-dora, nslookup-dig, poorten-veelgebruikt, arp-nat-pat-uitleg]
rights: Pakketten opvangen vraagt vaak Administrator (Windows, driver) of root (Linux)
status: practice
errorcodes: []
source: Wireshark User's Guide - Building display filter expressions | https://www.wireshark.org/docs/wsug_html_chunked/ChWorkBuildDisplayFilterSection.html | official | niet live gecontroleerd (2026-12)
source: Wireshark Display Filter Reference | https://www.wireshark.org/docs/dfref/ | official | niet live gecontroleerd (2026-12)
source: Wireshark Wiki - CaptureFilters | https://wiki.wireshark.org/CaptureFilters | official | niet live gecontroleerd (2026-12)
source: tcpdump man-page | https://www.tcpdump.org/manpages/tcpdump.1.html | official | niet live gecontroleerd (2026-12)
source: pcap-filter man-page | https://www.tcpdump.org/manpages/pcap-filter.7.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Een packetcapture laat zien wat er echt over het netwerk gaat. Door te filteren zie je alleen relevant verkeer. Er zijn twee soorten filters die verschillende syntaxis gebruiken, en dat is de meest gemaakte fout.

## Capture filter versus display filter

| Eigenschap | Capture filter | Display filter |
|---|---|---|
| Wanneer | Vóór het opvangen | Na het opvangen, op wat al in de capture staat |
| Effect | Verkeer dat niet voldoet wordt niet opgeslagen | Verkeer wordt alleen verborgen, niets gaat verloren |
| Syntaxis | BPF (zoals tcpdump) | Wireshark-eigen veldnamen |
| Voorbeeld | `host 192.168.10.5` | `ip.addr == 192.168.10.5` |

> [!TIP] Gebruik een capture filter om een capture klein te houden (bijvoorbeeld bij lange metingen) en display filters om daarna te zoeken. Een te streng capture filter kan precies het pakket missen dat je zoekt.

## Capture filters (BPF)

| Doel | Filter |
|---|---|
| Eén host | `host 192.168.10.5` |
| Een netwerk | `net 192.168.10.0/24` |
| Een poort | `port 53` |
| Alleen TCP-poort 443 | `tcp port 443` |
| Alles behalve SSH | `not port 22` |
| Combineren | `host 192.168.10.5 and port 443` |

## Display filters

| Doel | Filter |
|---|---|
| Eén IP-adres (bron of doel) | `ip.addr == 192.168.10.5` |
| Alleen bron | `ip.src == 192.168.10.5` |
| TCP-poort | `tcp.port == 443` |
| DNS-verkeer | `dns` |
| DHCP-verkeer | `dhcp` |
| ICMP | `icmp` |
| ARP | `arp` |
| TCP-verbindingsopbouw (SYN zonder ACK) | `tcp.flags.syn == 1 and tcp.flags.ack == 0` |
| Alles behalve ARP | `!arp` |
| TCP-retransmissies | `tcp.analysis.retransmission` |

> [!INFO] In oudere Wireshark-versies heette het DHCP-filter `bootp`. Controleer de Display Filter Reference voor de versie die je gebruikt.

## tcpdump op Linux

```bash safe admin
sudo tcpdump -D
sudo tcpdump -i eth0 -nn port 53
sudo tcpdump -i eth0 -nn host 192.168.10.5 and tcp port 443
sudo tcpdump -i eth0 -c 100 -w capture.pcap
tcpdump -nn -r capture.pcap
```

| Optie | Betekenis |
|---|---|
| `-D` | Lijst met beschikbare interfaces |
| `-i interface` | Interface om op te luisteren (bijvoorbeeld `eth0`) |
| `-nn` | Geen naam- of poortnaamresolutie |
| `-c aantal` | Stop na dit aantal pakketten |
| `-w bestand` | Schrijf pakketten naar een pcap-bestand |
| `-r bestand` | Lees een eerder opgenomen bestand |

Een opgenomen `capture.pcap` kun je daarna in Wireshark openen.

## Veelvoorkomende fouten

- Een display filter als capture filter invoeren (of andersom): Wireshark meldt een syntaxisfout.
- Geen pakketten zichtbaar: verkeerde interface gekozen, of op een switchpoort zie je alleen je eigen verkeer (switches sturen unicast niet naar alle poorten).
- Versleuteld verkeer (TLS) toont geen inhoud, alleen metadata.

## Waarschuwingen

> [!WAARSCHUWING] Captures kunnen wachtwoorden, persoonsgegevens en sessiegegevens bevatten. Vang alleen verkeer op waarvoor je toestemming hebt, bewaar bestanden veilig en verwijder ze na gebruik. Opnemen op andermans netwerk zonder toestemming is niet toegestaan.

---
id: dhcp-dora
title: DHCP en het DORA-proces
category: netwerken
subcategory: Concepten
description: Hoe een client een IP-adres krijgt via DHCP (Discover, Offer, Request, Acknowledge), hoe leases worden vernieuwd en wat je doet als er een 169.254-adres verschijnt.
kind: concept
platform: Platformonafhankelijk; commando's voor Windows en Cisco IOS
version: DHCPv4 volgens RFC 2131; opdrachten kunnen per versie verschillen
difficulty: gemiddeld
tech: [DHCP, UDP, CMD, Cisco IOS]
tags: [dhcp, dora, discover, offer, request, acknowledge, lease, ip-adres, dhcp relay, ip helper-address, ipconfig renew, apipa, 169.254, rogue dhcp, scope, t1, t2]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [ip-bereiken-rfc1918-apipa-loopback, poorten-veelgebruikt, wireshark-tcpdump-filters, netwerk-geen-verbinding-troubleshooting, vlan-trunking-cisco-ios, dhcp-scope-beheren, dhcp-probleem-169-254-diagnosepad]
rights: Voor ipconfig /release en /renew meestal Administrator nodig
status: official
errorcodes: [169.254.x.x]
source: RFC 2131 Dynamic Host Configuration Protocol | https://www.rfc-editor.org/rfc/rfc2131 | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - ipconfig | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig | official | niet live gecontroleerd (2026-12)
---

## Doel

DHCP deelt automatisch IP-adres, subnetmasker, gateway en DNS-servers uit aan clients. Begrip van het proces helpt bij het vinden van fouten wanneer een client geen adres krijgt.

## Het DORA-proces

| Stap | Bericht | Verzonden door | Hoe |
|---|---|---|---|
| 1 | **D**iscover | Client | Broadcast van `0.0.0.0` poort 68 naar `255.255.255.255` poort 67: "Is er een DHCP-server?" |
| 2 | **O**ffer | Server | Biedt een adres en instellingen aan |
| 3 | **R**equest | Client | Vraagt het aangeboden adres formeel aan (broadcast, zodat andere servers weten dat hun aanbod niet is gekozen) |
| 4 | **A**cknowledge | Server | Bevestigt de lease en stuurt de definitieve opties |

DHCP gebruikt UDP: poort 67 voor de server en poort 68 voor de client.

## Lease vernieuwen

Volgens RFC 2131 zijn de standaardtijden voor vernieuwing:

- Op **T1** (50 procent van de leaseduur) vraagt de client zijn lease te vernieuwen bij de eigen server (unicast).
- Op **T2** (87,5 procent) probeert hij het bij elke DHCP-server (broadcast, rebinding).
- Verloopt de lease, dan stopt hij met het adres en begint opnieuw met Discover.

## Relay over VLAN's

DHCP-broadcasts blijven in hun VLAN. Staat de DHCP-server in een ander netwerk, dan stuurt een router of layer-3-switch de aanvraag door als relay.

```cisco change admin
interface GigabitEthernet0/0.10
 ip helper-address 192.168.20.10
```

> [!VERIFIEER] `ip helper-address` stuurt standaard meerdere UDP-diensten door (waaronder DHCP). Controleer het gedrag in de Command Reference van het gebruikte platform.

## Commando's op een Windows-client

```cmd safe
ipconfig /all
```

```cmd change admin
ipconfig /release
ipconfig /renew
```

Met `ipconfig /all` zie je `DHCP Server`, `Lease Obtained` en `Lease Expires`. `/release` laat het adres los; je bent daarna tijdelijk zonder adres. Doe dit niet via een externe sessie (RDP, SSH) die over dat adres loopt, want je verbreekt je eigen verbinding.

## Veelvoorkomende fouten

| Symptoom | Mogelijke oorzaak |
|---|---|
| Client heeft 169.254.x.x | Geen antwoord van een DHCP-server: scope vol, server uit, relay ontbreekt, verkeerd VLAN of kabelprobleem |
| Verkeerd adresbereik | Een tweede (rogue) DHCP-server, bijvoorbeeld een thuisrouter, deelt adressen uit |
| Duplicate IP-adres | Een statisch adres valt binnen de DHCP-scope; gebruik uitsluitingen of reserveringen |
| Wel adres, geen DNS | De DHCP-opties bevatten een verkeerde DNS-server |

## Controle achteraf

Controleer met `ipconfig /all` of de client een adres uit de juiste scope, de juiste gateway en DNS heeft. In Wireshark kun je de vier berichten zien met het display filter `dhcp`.

## Waarschuwingen

> [!WAARSCHUWING] Een rogue DHCP-server kan verkeer omleiden. Op switches bestaat DHCP snooping om alleen bevestigde poorten antwoorden te laten geven; controleer de ondersteuning per platform.

---
id: vpn-typen
title: VPN-typen en protocollen in het kort
category: netwerken
subcategory: VPN
description: Korte uitleg van VPN-typen (site-to-site, remote access), tunnelprotocollen (IPsec, TLS, WireGuard) en keuzes zoals split tunneling.
kind: concept
platform: Platformonafhankelijk
version: Algemeen concept; productspecifiek gedrag per leverancier
difficulty: gemiddeld
tech: [VPN, IPsec, TLS, WireGuard]
tags: [vpn, site-to-site, remote access, ipsec, ikev2, ssl vpn, openvpn, wireguard, l2tp, pptp, split tunnel, full tunnel, tunnel, esp, nat-t]
wp: [B1-K2-W1, P2-K2-W1]
related: [poorten-veelgebruikt, ip-bereiken-rfc1918-apipa-loopback, subnetting-cidr, arp-nat-pat-uitleg, wifi-basis, vpn-problemen-diagnosepad]
rights: Geen verhoogde rechten nodig voor uitleg
status: general
errorcodes: []
source: RFC 4301 Security Architecture for the Internet Protocol | https://www.rfc-editor.org/rfc/rfc4301 | official | niet live gecontroleerd (2026-12)
source: IANA Service Name and Transport Protocol Port Number Registry | https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml | official | niet live gecontroleerd (2026-12)
source: WireGuard projectpagina | https://www.wireguard.com/ | general | niet live gecontroleerd (2026-12)
---

## Doel

Een VPN (Virtual Private Network) bouwt een versleutelde tunnel over een onbetrouwbaar netwerk zoals het internet. Dit artikel geeft een eerste overzicht, geen configuratiehandleiding.

## Typen

| Type | Wat het doet | Voorbeeld |
|---|---|---|
| Site-to-site | Koppelt twee netwerken (kantoren) permanent via gateways | Hoofdkantoor en filiaal via firewalls |
| Remote access (client-to-site) | Eén gebruiker verbindt vanaf een apparaat met het bedrijfsnetwerk | Thuiswerker met VPN-client |
| Client-to-client (mesh) | Apparaten onderling verbonden | Kleine overlay-netwerken |

## Veelgebruikte protocollen

| Protocol | Kenmerken |
|---|---|
| IPsec (IKE en ESP) | Standaard voor site-to-site; IKE gebruikt UDP 500, bij NAT-doorgang UDP 4500; ESP is IP-protocol 50 (geen poort) |
| IKEv2 | Moderne sleutelonderhandeling, vaak gebruikt voor remote access, goed bij wisselend netwerk (mobiel) |
| TLS-gebaseerd (SSL VPN, bijvoorbeeld OpenVPN) | Draait over TLS of UDP; OpenVPN heeft UDP 1194 als geregistreerde poort |
| WireGuard | Compact, modern, UDP; geen vaste standaardpoort, 51820 is een veelgebruikte keuze |
| L2TP over IPsec | Ouder, nog in gebruik; L2TP gebruikt UDP 1701 |
| PPTP | Verouderd en onveilig; vermijden |

## Ontwerpkeuzes

- **Full tunnel**: al het verkeer van de client gaat door de VPN. Eenvoudig te controleren, maar belast de VPN-gateway en bandbreedte.
- **Split tunnel**: alleen verkeer voor het bedrijfsnetwerk gaat door de VPN, de rest gaat rechtstreeks. Minder belasting, maar minder controle op de client.
- **Adresplan**: de netwerken aan beide kanten van een site-to-site-VPN mogen niet overlappen. Twee kantoren die beide `192.168.1.0/24` gebruiken, geven problemen.
- **Authenticatie**: gebruik bij voorkeur certificaten of een tweede factor (MFA) in plaats van alleen een gedeeld wachtwoord.

## Veelvoorkomende problemen

- De tunnel komt niet op: UDP 500 of 4500 wordt door een tussenliggende firewall geblokkeerd, of de instellingen (algoritmen, sleutelduur) komen niet overeen.
- Tunnel is opgebouwd maar verkeer werkt niet: ontbrekende route, firewallregel of overlappende adresbereiken.
- Fragmentatie en MTU-problemen: grote pakketten verdwijnen, kleine werken; test met `ping` met een vaste grootte en Don't Fragment.

## Controle achteraf

Test na het opbouwen van een tunnel met `ping` en `Test-NetConnection` naar een doel aan de andere kant, en controleer met `tracert` dat het pad door de tunnel loopt.

## Waarschuwingen

> [!VERIFIEER] Poortnummers en gedrag verschillen per product (bijvoorbeeld een firewallleverancier). Raadpleeg de documentatie van het gebruikte VPN-product.

---
id: wifi-basis
title: Wi-Fi basis: standaarden, frequenties en beveiliging
category: netwerken
subcategory: Draadloos
description: Basisbegrippen van Wi-Fi: standaarden (802.11), 2,4 en 5 GHz, kanalen, SSID, beveiliging (WPA2, WPA3, 802.1X) en eenvoudige diagnose op Windows en Linux.
kind: concept
platform: Platformonafhankelijk; diagnosecommando's voor Windows en Linux
version: Algemeen concept; diagnosecommando's kunnen per versie verschillen
difficulty: beginner
tech: [Wi-Fi, 802.11, WPA3, Windows, Linux]
tags: [wifi, wi-fi, wlan, 802.11, ssid, bssid, 2.4 ghz, 5 ghz, 6 ghz, kanaal, wpa2, wpa3, 802.1x, radius, roaming, access point, netsh wlan, nmcli]
wp: [B1-K1-W1, B1-K2-W1, B1-K2-W2]
related: [osi-en-tcpip-model, vpn-typen, dhcp-dora, netwerk-geen-verbinding-troubleshooting, poorten-veelgebruikt, wifi-problemen-diagnosepad]
rights: Geen verhoogde rechten nodig voor weergave; een wlanreport vraagt Administrator
status: general
errorcodes: []
source: Wi-Fi Alliance | https://www.wi-fi.org/ | general | niet live gecontroleerd (2026-12)
source: Microsoft Learn - netsh wlan | https://learn.microsoft.com/en-us/windows-server/networking/technologies/netsh/netsh-wlan | unverified | diepe link niet gecontroleerd; hoofdsite van Microsoft Learn raadplegen
---

## Doel

Een basisbegrip van draadloze netwerken om klachten als "wifi is traag" of "verbinding valt weg" te kunnen plaatsen.

## Standaarden

| IEEE-standaard | Marketingnaam | Banden |
|---|---|---|
| 802.11n | Wi-Fi 4 | 2,4 en 5 GHz |
| 802.11ac | Wi-Fi 5 | 5 GHz |
| 802.11ax | Wi-Fi 6 (en 6E voor 6 GHz) | 2,4, 5 en bij 6E ook 6 GHz |
| 802.11be | Wi-Fi 7 | 2,4, 5 en 6 GHz |

## Frequenties en kanalen

- **2,4 GHz**: groter bereik en betere dekking door muren, maar weinig kanalen en veel storing (magnetron, bluetooth, buren). Gebruik bij voorkeur de niet-overlappende kanalen 1, 6 en 11.
- **5 GHz**: meer kanalen en hogere snelheid, korter bereik.
- **6 GHz**: nieuwe band bij Wi-Fi 6E en 7, met weinig storing maar nog korter bereik.

Meerdere access points die dezelfde SSID uitzenden, moeten op verschillende kanalen staan om storing onderling (co-channel interference) te beperken.

## Begrippen

| Term | Betekenis |
|---|---|
| SSID | Netwerknaam |
| BSSID | MAC-adres van een specifiek access point of radio |
| Roaming | Overstappen van het ene access point naar het andere |
| Signaalsterkte (RSSI) | Ontvangen signaalsterkte in dBm; hoe dichter bij 0, hoe sterker |

## Beveiliging

| Methode | Opmerking |
|---|---|
| WPA3-Personal | Modern, aanbevolen waar ondersteund |
| WPA2-Personal (AES/CCMP) | Veelgebruikt, acceptabel met een lang wachtwoord |
| WPA2/WPA3-Enterprise (802.1X) | Per gebruiker of apparaat inloggen via een RADIUS-server (poort 1812/UDP voor authenticatie); aanbevolen voor organisaties |
| WEP, WPA, TKIP | Verouderd en onveilig; niet meer gebruiken |
| Open netwerk | Geen versleuteling; alleen met extra beveiliging (bijvoorbeeld VPN) gebruiken |

## Diagnose

```cmd safe
netsh wlan show interfaces
netsh wlan show profiles
```

```cmd change admin
netsh wlan show wlanreport
```

`netsh wlan show wlanreport` maakt een HTML-rapport over recente wifi-sessies aan; het wijzigt geen instellingen maar schrijft wel een bestand.

```bash safe
nmcli device wifi list
iw dev wlan0 link
```

> [!VERIFIEER] Interfacenaam (`wlan0`), beschikbare opties en de uitvoer van `nmcli` en `iw` verschillen per distributie en versie. Controleer met `man` op het systeem zelf.

## Veelvoorkomende problemen

- Traag of onstabiel: veel apparaten, storing op dezelfde kanalen, te grote afstand of een bandbreedtebeperking aan de bekabelde kant. Test eerst bekabeld.
- Geen IP-adres na verbinding: het probleem zit vaak bij DHCP of VLAN-koppeling van de SSID.
- Verbinding wordt niet automatisch gemaakt na wachtwoordwijziging: verwijder het opgeslagen profiel en verbind opnieuw.

## Controle achteraf

Meet signaalsterkte op de plek van de gebruiker, controleer het kanaal en test een ping naar de gateway en een bekabelde referentie.

---
id: netwerk-geen-verbinding-troubleshooting
title: Troubleshooting: geen netwerk- of internetverbinding op een client
category: netwerken
subcategory: Troubleshooting
description: Genummerd diagnosepad voor een Windows-client zonder netwerk of internet, van kabel en IP-configuratie tot gateway, DNS en poorttest.
kind: troubleshooting
platform: Windows 10/11 (client); uitbreiding voor Linux waar vermeld
version: Windows 10 22H2, Windows 11 23H2+; gedrag per versie kan verschillen
difficulty: beginner
tech: [CMD, PowerShell, DNS, DHCP, ICMP]
tags: [geen internet, geen netwerk, geen verbinding, netwerkprobleem, troubleshooting, diagnosepad, ping, ipconfig, gateway, dns, dhcp, 169.254, kan website niet bereiken, servicedesk, connectivity]
wp: [B1-K1-W1, B1-K2-W2]
related: [osi-en-tcpip-model, ip-bereiken-rfc1918-apipa-loopback, dhcp-dora, ping-tracert-pathping-traceroute, nslookup-dig, test-netconnection, arp-route-ip-neigh, wifi-basis, geen-internet-diagnosepad, ipconfig-ip-configuratie]
rights: Geen verhoogde rechten nodig voor diagnose; herstelacties zoals ipconfig /renew vragen Administrator
status: practice
errorcodes: [Request timed out, Destination host unreachable, 169.254.x.x, DNS request timed out, General failure]
source: Microsoft Learn - ipconfig | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - ping | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ping | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt "ik heb geen internet" of "ik kom niet bij de server". Dit diagnosepad werkt van onder naar boven door de netwerklagen en stopt bij de eerste stap die mislukt. Elke stap is een alleen-lezen test, tenzij anders vermeld.

## Wanneer gebruik je dit?

Gebruik dit pad voor één client met een verbindingsprobleem. Hebben veel clients tegelijk dezelfde klacht, ga dan eerst uit van een centrale oorzaak (switch, router, DHCP of DNS) en kijk daar.

## Gebruikte commando's

```cmd safe
ipconfig /all
ping 127.0.0.1
ping 192.168.10.1
ping 8.8.8.8
ping www.example.com
nslookup www.example.com
```

```powershell safe
Test-NetConnection -ComputerName 192.168.10.10 -Port 443
```

De adressen in dit voorbeeld zijn voorbeeldwaarden: `192.168.10.1` is de gateway van de client, `8.8.8.8` een bekend extern IP-adres, en `192.168.10.10` een intern doelsysteem. Vervang ze door de waarden uit jouw omgeving.

## Diagnosepad

1. **Fysieke verbinding.** Is de kabel aangesloten en brandt de link-led, of is wifi verbonden? Ja: ga naar stap 2. Nee: controleer kabel, poort en wifi-schakelaar; probeer een andere kabel of poort; ga na stap herstel terug naar stap 1.
2. **IP-configuratie.** Voer `ipconfig /all` uit. Heeft de client een geldig adres in het verwachte bereik, met masker, gateway en DNS? Ja: ga naar stap 4. Adres begint met 169.254: ga naar stap 3. Geen adres of een verkeerd bereik: ga naar stap 3.
3. **DHCP of statische instelling.** Staat DHCP aan, dan geeft een 169.254-adres aan dat de DHCP-server niet bereikt wordt: controleer VLAN van de poort, DHCP-scope en relay. Probeer als herstel `ipconfig /release` en daarna `ipconfig /renew` (Administrator; niet over een externe sessie). Krijgt de client nu een goed adres? Ja: ga naar stap 4. Nee: ga naar stap 9. Staat een statisch adres ingesteld met een fout bereik of masker: corrigeer en ga naar stap 4.
4. **Lokale stack.** Lukt `ping 127.0.0.1`? Ja: ga naar stap 5. Nee: het probleem zit in de lokale TCP/IP-stack of een beveiligingssoftware; ga naar stap 9.
5. **Gateway.** Lukt `ping 192.168.10.1` (jouw gateway)? Ja: ga naar stap 6. Nee: controleer of het gateway-adres juist is, of het in het subnet van de client valt (`subnetting`), of het ARP-item bestaat (`arp -a`), en of de poort in het juiste VLAN staat. Los het op en ga terug naar stap 5. Blijft het mislukken: ga naar stap 9.
6. **Extern IP-adres.** Lukt `ping 8.8.8.8`? Ja: ga naar stap 7. Nee: het pad voorbij de gateway is verbroken (routering, NAT, firewall of internetverbinding van de locatie). Gebruik `tracert -d 8.8.8.8` om te zien waar het stopt en ga naar stap 9.
7. **Naamresolutie.** Lukt `ping www.example.com`, of geeft `nslookup www.example.com` een adres? Ja: DNS werkt, ga naar stap 8. Nee: controleer of het DNS-serveradres in `ipconfig /all` klopt, test `nslookup www.example.com 192.168.10.10` tegen de interne DNS-server, en kijk of poort 53 bereikbaar is. Los DNS op en ga terug naar stap 7.
8. **Dienst of poort.** Alleen één dienst werkt niet? Test de poort met `Test-NetConnection -Port`. `TcpTestSucceeded` is True: het netwerk is in orde, het probleem zit in de applicatie, rechten of het certificaat. False: poort geblokkeerd of dienst niet gestart; controleer firewall en de dienst op de server.
9. **Escaleren.** Documenteer de uitgevoerde stappen en uitkomsten (zie hieronder) en draag het over aan netwerkbeheer.

## Oorzaak, oplossing, verificatie

| Bevinding | Waarschijnlijke oorzaak | Oplossing | Verificatie |
|---|---|---|---|
| 169.254.x.x | DHCP niet bereikt | VLAN, scope en relay controleren; `ipconfig /renew` | Geldig adres in `ipconfig /all` |
| Ping gateway mislukt | Verkeerd VLAN, kabel of gateway-instelling | Poort, kabel en gateway-adres corrigeren | `ping` naar de gateway lukt |
| Ping IP wel, naam niet | DNS verkeerd of onbereikbaar | DNS-adres corrigeren, DNS-server controleren | `nslookup` geeft een adres |
| Ping werkt, dienst niet | Poort geblokkeerd of dienst gestopt | Firewallregel of dienst herstellen | `Test-NetConnection` geeft True |

## Controle achteraf

Voer de test uit die in het begin faalde opnieuw uit en laat de gebruiker de oorspronkelijke handeling herhalen.

## Documenteren

Noteer in het ticket: het adres en de gateway van de client, welke stap faalde, welke commando's je uitvoerde, de uitkomst en de oplossing. Dit helpt bij het herkennen van terugkerende problemen.

## Waarschuwingen

> [!WAARSCHUWING] Voer `ipconfig /release` niet uit in een externe sessie (RDP of SSH) die op dat IP-adres draait: je verliest direct de verbinding. Wacht met herstelacties op een kritiek systeem tot je fysieke of consoletoegang hebt.

> [!INFO] Een mislukte ping is niet altijd een fout: veel netwerken blokkeren ICMP. Bevestig met een poorttest voordat je concludeert dat een systeem onbereikbaar is.
