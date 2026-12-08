---
id: netwerk-arp-spoofing-gratuitous-arp-werking
title: ARP spoofing en Gratuitous ARP: werking, risico's en detectie
category: netwerken
subcategory: Protocollen
description: Uitleg over de werking van ARP, legitieme Gratuitous ARP-meldingen, ARP spoofing (cache poisoning) en detectie met systeemcommando's en Wireshark.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Ethernet, ARP, Wireshark]
tags: [arp, arp-spoofing, arp-poisoning, gratuitous-arp, garp, mitm, mac-adres, layer-2, dai, dhcp-snooping, vrrp, wireshark]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [arp-nat-pat-uitleg, wireshark-tcpdump-filters, osi-en-tcpip-model, netwerk-icmp-types-codes-unreachable-ttl-exceeded]
status: general
errorcodes: []
source: IETF RFC-standaarden (ARP, ICMP, TCP, UDP, QUIC) | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Inzicht krijgen in het verschil tussen reguliere ARP-afhandeling, legitieme Gratuitous ARP (GARP) en kwaadaardige ARP spoofing op laag 2, zodat je netwerkverstoringen en Man-in-the-Middle-aanvallen kunt herkennen en verhelpen.

## Werking van ARP en Gratuitous ARP

Het Address Resolution Protocol (ARP, RFC 826) vertaalt binnen een IPv4-broadcastdomein een IPv4-adres naar een Ethernet MAC-adres. Omdat ARP **stateless** is, verifieert een host standaard niet of een ontvangen ARP Reply wel bij een eerder verstuurde ARP Request hoort. Daardoor overschrijven veel besturingssystemen hun ARP-cache direct bij het ontvangen van een nieuw ARP-bericht.

Een **Gratuitous ARP (GARP)** is een ongevraagd broadcast-ARP-pakket waarbij het Sender IP-adres gelijk is aan het Target IP-adres. Dit heeft twee belangrijke legitieme toepassingen:

- **Duplicate Address Detection (DAD):** een host controleert bij het activeren van een interface of een ander apparaat hetzelfde IPv4-adres al gebruikt.
- **Failover en migratie:** bij VRRP, HSRP of een VM-livemigratie verhuist een virtueel IP-adres naar een andere fysieke interface. Een GARP-broadcast dwingt switches om hun MAC-adrestabel bij te werken en laat clients hun ARP-cache direct vernieuwen zonder te wachten op timeout.

Bij **ARP spoofing** (ook wel ARP cache poisoning) misbruikt een aanvaller ditzelfde mechanisme. De aanvaller stuurt herhaaldelijk vervalste ARP Replies naar zowel een werkstation als de default gateway, waarin hij zijn eigen MAC-adres koppelt aan het IP-adres van de ander. Alle IP-pakketten lopen daarna via het apparaat van de aanvaller (Man-in-the-Middle).

## Overzicht ARP-typen en bescherming

| Berichttype / mechanisme | Kenmerk in frame | Legitiem gebruik | Risico of tegenmaatregel |
| --- | --- | --- | --- |
| ARP Request (`opcode 1`) | Broadcast (`ff:ff:ff:ff:ff:ff`), zoekt MAC bij IP | Standaard adresresolutie op LAN | Recon-scans op lokaal subnet |
| ARP Reply (`opcode 2`) | Unicast (soms broadcast), meldt IP-MAC-koppeling | Antwoord op ARP Request | Vervalste replies veroorzaken cache poisoning |
| Gratuitous ARP (GARP) | `Sender IP == Target IP`, broadcast | VRRP/HSRP-failover, VM-migratie, IP-conflictcheck | Kan gebruikt worden om hele VLAN-caches te vergiftigen |
| Dynamic ARP Inspection (DAI) | Switch valideert ARP tegen DHCP Snooping-tabel | Voorkomt ongeautoriseerde IP-MAC-claims op access-poorten | Vereist DHCP Snooping en trusted-poortconfiguratie |

## Diagnosecommando's en Wireshark-filters

Controleer de lokale ARP-tabel en vang ARP-verkeer op met onderstaande commando's:

```bash safe
# Linux: ARP-cache tonen inclusief status (REACHABLE, STALE, FAILED)
ip neigh show

# Windows / macOS / Linux: klassieke ARP-tabel bekijken
arp -a

# Live ARP-verkeer meelezen op interface eth0
tcpdump -ni eth0 -e arp
```

Gebruik in Wireshark deze display filters om verdachte patronen direct te isoleren:

```text safe
arp.duplicate-address-detected
arp.isgratuitous
arp.opcode == 2
```

## Voorbeeld

In de uitvoer hieronder zie je dat twee verschillende IP-adressen (de gateway `192.168.10.1` en een client `192.168.10.42`) plotseling exact hetzelfde MAC-adres hebben, gevolgd door herhaalde ongevraagde ARP Replies in `tcpdump`:

```text output
$ ip neigh show
192.168.10.1  dev eth0 lladdr aa:bb:cc:11:22:33 REACHABLE
192.168.10.42 dev eth0 lladdr aa:bb:cc:11:22:33 REACHABLE
192.168.10.15 dev eth0 lladdr 00:1a:2b:3c:4d:5e STALE

$ tcpdump -ni eth0 -e arp
14:12:01.104 aa:bb:cc:11:22:33 > 00:1a:2b:3c:4d:5e, ethertype ARP (0x0806), length 42: Reply 192.168.10.1 is-at aa:bb:cc:11:22:33
14:12:03.106 aa:bb:cc:11:22:33 > 00:1a:2b:3c:4d:5e, ethertype ARP (0x0806), length 42: Reply 192.168.10.1 is-at aa:bb:cc:11:22:33
```

## Veelvoorkomende fouten

- **Legitieme failover aanzien voor een aanval:** een geplande VRRP- of firewall-HA-overschakeling genereert korte pieken in GARP-frames; controleer eerst of het nieuwe MAC-adres bij de secundaire node of het virtuele VRRP-MAC (`00:00:5e:00:01:xx`) hoort.
- **DAI inschakelen zonder DHCP Snooping:** Dynamic ARP Inspection gebruikt de DHCP Snooping binding table; voor servers met een vast IP-adres moet je anders een statische ARP ACL aanmaken, anders wordt hun verkeer gedropt.
- **Vertrouwen op een laag-3 firewall tegen ARP spoofing:** een perimeter-firewall ziet intra-VLAN laag-2 ARP-verkeer niet; mitigatie moet op de access-switches (DAI, Port Security, VLAN-segmentatie) plaatsvinden.
- **Dubbele MAC-adressen op één host verkeerd interpreteren:** bij proxy-ARP of een router met meerdere secundaire IP-adressen op dezelfde interface is een gedeeld MAC-adres voor meerdere IP's normaal.

## Controle achteraf

- Verifieer het werkelijke MAC-adres van de default gateway op de router zelf en vergelijk dit met `ip neigh show` of `arp -a` op de client.
- Controleer op de access-switch op welke fysieke poort het verdachte MAC-adres is geleerd en inspecteer de logregels voor DAI of Port Security.
- Bevestig na herstel en het opschonen van de ARP-cache dat `arp.duplicate-address-detected` in Wireshark geen nieuwe meldingen meer toont.
---
id: netwerk-icmp-types-codes-unreachable-ttl-exceeded
title: ICMP Types en Codes: Destination Unreachable en Time Exceeded
category: netwerken
subcategory: Protocollen
description: Praktisch naslagwerk voor belangrijke ICMPv4- en ICMPv6-types en codes, waaronder Destination Unreachable, Time Exceeded en Path MTU Discovery.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, TCP/IP, ICMP, Wireshark]
tags: [icmp, icmpv6, type-3, type-11, destination-unreachable, ttl-exceeded, pmtud, mtu, traceroute, ping, wireshark, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [osi-en-tcpip-model, wireshark-tcpdump-filters, firewall-zones-dmz-stateful-nat, netwerk-udp-gedrag-dns-voip-quic]
status: general
errorcodes: []
source: IETF RFC-standaarden (ARP, ICMP, TCP, UDP, QUIC) | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

ICMP-foutmeldingen snel kunnen interpreteren tijdens netwerkstoringen, zodat je het verschil ziet tussen ontbrekende routes, gesloten poorten, firewallblokkades, routeringslussen en MTU-problemen.

## Opbouw van ICMP-meldingen

Het Internet Control Message Protocol (ICMPv4 in RFC 792, ICMPv6 in RFC 4443) werkt op netwerklaag 3 om status- en foutinformatie terug te melden aan de verzender van een IP-pakket. Elk ICMP-bericht bevat een **Type** (de hoofdcategorie) en een **Code** (de exacte oorzaak binnen dat type).

Veel beheerders associëren ICMP alleen met `ping` (Echo Request/Reply), maar het protocol is onmisbaar voor een stabiel netwerk. Routers gebruiken ICMP Time Exceeded om eindeloze routeringslussen zichtbaar te maken (`traceroute`), en gebruiken ICMP Destination Unreachable Code 4 (IPv4) of Packet Too Big (ICMPv6 Type 2) voor **Path MTU Discovery (PMTUD)**.

## Overzicht belangrijke ICMP-types en codes

| Protocol | Type / Code | Naam | Praktische betekenis en oorzaak |
| --- | --- | --- | --- |
| ICMPv4 | Type 8 / Code 0 | Echo Request | Ping-aanvraag naar doelhost |
| ICMPv4 | Type 0 / Code 0 | Echo Reply | Ping-antwoord vanaf doelhost |
| ICMPv4 | Type 3 / Code 0 | Network Unreachable | Router heeft geen route naar het doelnetwerk |
| ICMPv4 | Type 3 / Code 1 | Host Unreachable | Laatste router krijgt geen ARP-antwoord van doelhost |
| ICMPv4 | Type 3 / Code 3 | Port Unreachable | Doelhost bereikbaar, maar geen service op de UDP-poort |
| ICMPv4 | Type 3 / Code 4 | Fragmentation Needed | Pakket te groot voor volgende link en DF-bit staat aan (PMTUD) |
| ICMPv4 | Type 3 / Code 13 | Administratively Prohibited | Pakket actief geweigerd door firewall of ACL (reject) |
| ICMPv4 | Type 11 / Code 0 | TTL Exceeded in Transit | TTL bereikte 0 onderweg; normaal bij `traceroute`, anders routing loop |
| ICMPv6 | Type 2 / Code 0 | Packet Too Big | IPv6-equivalent van Type 3 Code 4; verplicht voor PMTUD |

## Diagnosecommando's en Wireshark-filters

Test bereikbaarheid, pad-MTU en tussenliggende hops zonder DNS-vertraging:

```bash safe
# Linux: test maximale payload zonder fragmentatie (1472 + 28 bytes IP/ICMP = 1500 MTU)
ping -c 4 -M do -s 1472 198.51.100.10

# Traceroute zonder DNS-lookups (toont ICMP Type 11 van elke hop)
traceroute -n 198.51.100.10

# Alle ICMP-berichten live vastleggen
tcpdump -ni eth0 icmp or icmp6
```

Filter in Wireshark direct op foutmeldingen om ruis van gewone pings weg te laten:

```text safe
icmp.type == 3 || icmp.type == 11
icmp.type == 3 && icmp.code == 4
icmpv6.type == 1 || icmpv6.type == 2 || icmpv6.type == 3
```

## Voorbeeld

Hieronder zie je een MTU-test over een VPN-tunnel met MTU 1420 en een `traceroute` waarbij een router onderweg geen route heeft naar het doelnetwerk:

```text output
$ ping -c 2 -M do -s 1472 10.50.0.10
PING 10.50.0.10 (10.50.0.10) 1472(1500) bytes of data.
From 10.10.0.1 icmp_seq=1 Frag needed and DF set (mtu = 1420)
ping: local error: message too long, mtu=1420

$ traceroute -n 10.99.4.5
 1  192.168.10.1   0.812 ms  0.744 ms  0.701 ms
 2  172.16.0.2     4.120 ms  3.980 ms !N
```

De markering `!N` geeft aan dat hop `172.16.0.2` een ICMP Type 3 Code 0 (Network Unreachable) heeft teruggestuurd.

## Veelvoorkomende fouten

- **Al het ICMP-verkeer blokkeren op firewalls:** het volledig dichtzetten van ICMP breekt Path MTU Discovery, waardoor kleine pakketten (zoals SSH-prompts of ping) wel werken maar grote TLS-handshakes of bestandsoverdrachten blijven hangen (PMTUD black hole).
- **Sterretjes (`* * *`) in `traceroute` aanzien voor netwerkuitval:** als een tussenliggende hop `* * *` toont maar latere hops normaal antwoorden, past die router meestal alleen ICMP rate-limiting toe op zijn control plane.
- **Type 3 Code 13 verwarren met een offline server:** Administratively Prohibited betekent juist dat een firewall of router actief met een reject-regel antwoordt; bij een silent drop krijg je helemaal geen ICMP terug.
- **Alleen naar IPv4-ICMP kijken in dual-stack netwerken:** bij IPv6 zijn Neighbor Discovery (Type 135/136) en Packet Too Big (Type 2) noodzakelijk voor basisconnectiviteit.

## Controle achteraf

- Controleer bij `Type 3 Code 0` de routeringstabel van de router die het ICMP-bericht verstuurde (afzender-IP van de foutmelding).
- Verifieer bij `Type 3 Code 4` of de maximale payload met `ping -M do -s <grootte>` wel door de tunnel past en of TCP MSS clamping is ingesteld.
- Controleer op firewalls dat minimaal ICMPv4 Type 3 Code 4, Type 11 en de benodigde ICMPv6-types zijn toegestaan.
---
id: netwerk-tcp-keepalive-idle-timeout-firewalls
title: TCP Keepalive en idle timeouts bij stateful firewalls
category: netwerken
subcategory: Protocollen
description: Analyse van verbroken stille TCP-sessies door stateful firewall-timeouts, werking van TCP keepalive-timers en verificatie met ss en Wireshark.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, TCP/IP, Firewalls, Wireshark]
tags: [tcp, keepalive, idle-timeout, stateful-firewall, nat-timeout, session-table, rst, ssh, database, sysctl, wireshark, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [firewall-zones-dmz-stateful-nat, wireshark-tcpdump-filters, osi-en-tcpip-model, netwerk-split-tunnel-vs-full-tunnel-vpn-afweging]
status: general
errorcodes: []
source: IETF RFC-standaarden (ARP, ICMP, TCP, UDP, QUIC) | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Oorzaak en oplossing begrijpen van langlopende TCP-verbindingen (zoals SSH, RDP, database-pools of ERP-clients) die na een periode van inactiviteit bevriezen of met een reset worden afgebroken door tussenliggende stateful firewalls of NAT-gateways.

## Waarom stille TCP-verbindingen wegvallen

Een stateful firewall of NAT-router bewaart elke actieve TCP-verbinding in een **sessietabel** (state table). Zolang pakketten heen en weer gaan, blijft de sessie actief. Om geheugen vrij te maken voor dode verbindingen hanteert de firewall een **TCP idle timeout** (vaak 30 tot 60 minuten, en bij cloud load balancers of NAT-gateways regelmatig slechts 4 tot 15 minuten).

Verloopt deze idle timeout zonder verkeer, dan verwijdert de firewall de sessie meestal met een **silent drop** (zonder `FIN` of `RST` naar client of server te sturen). Beide eindpunten denken dat de TCP-verbinding nog openstaat (`ESTABLISHED`). Zodra de client later weer data verstuurt, herkent de firewall de sessie niet meer, blokkeert het pakket of stuurt een `RST`, en bevriest de applicatie tot de hertransmissie-timeout afloopt.

**TCP Keepalive** (RFC 9293) voorkomt dit door op een stille verbinding periodiek een leeg ACK-pakket met sequentienummer `SND.NXT - 1` te sturen. De andere zijde antwoordt met een Keepalive ACK, waardoor elke firewall en NAT-tabel onderweg de idle timer reset.

## Overzicht timers en lagen

| Parameter / mechanisme | Typische standaardwaarde | Functie | Praktisch aandachtspunt |
| --- | --- | --- | --- |
| `tcp_keepalive_time` | 7200 sec (2 uur) | Wachttijd van inactiviteit vóór eerste probe | Veel te hoog voor firewalls met 5-60 min timeout |
| `tcp_keepalive_intvl` | 75 sec | Interval tussen opeenvolgende probes zonder antwoord | Bepaalt hoe snel een dode peer wordt gedetecteerd |
| `tcp_keepalive_probes` | 9 pogingen | Aantal onbeantwoorde probes vóór sluiten socket | Na `intvl * probes` geeft OS een timeout-fout |
| Firewall TCP idle timeout | 300 tot 3600 sec | Maximale stilte voordat state uit tabel verdwijnt | Moet hoger zijn dan de gekozen keepalive-interval |
| Applicatie-keepalive | Bijv. SSH 60 sec | Hartslag op laag 7 binnen versleutelde sessie | Werkt onafhankelijk van OS-socketoptie `SO_KEEPALIVE` |

## Diagnosecommando's en Wireshark-filters

Inspecteer de actieve TCP-keepalive-instellingen en lopende timers op Linux:

```bash safe
# Huidige kernelparameters voor TCP keepalive bekijken
sysctl net.ipv4.tcp_keepalive_time net.ipv4.tcp_keepalive_intvl net.ipv4.tcp_keepalive_probes

# Actieve TCP-sockets inclusief timerinformatie (o.a. keepalive) tonen
ss -tno state established

# Voorbeeld: SSH-sessie actief houden met applicatie-keepalive elke 60 seconden
ssh -o ServerAliveInterval=60 -o ServerAliveCountMax=3 beheerder@10.20.1.15
```

Controleer in Wireshark of keepalive-probes verstuurd worden en of sessies op een reset of hertransmissie stuklopen:

```text safe
tcp.analysis.keep_alive || tcp.analysis.keep_alive_ack
tcp.analysis.retransmission || tcp.flags.reset == 1
```

## Voorbeeld

Onderstaande `ss -tno`-uitvoer laat zien dat de verbinding naar poort 5432 (PostgreSQL) een actieve `keepalive`-timer heeft, terwijl de SSH-sessie op poort 22 geen TCP-keepalive gebruikt. Daarna volgt de Wireshark-weergave van een gezonde keepalive-cyclus:

```text output
$ ss -tno state established '( dport = :5432 or dport = :22 )'
Recv-Q Send-Q Local Address:Port   Peer Address:Port   Process
0      0      10.10.2.25:49812     10.20.4.10:5432     timer:(keepalive,4min22sec,0)
0      0      10.10.2.25:51104     10.20.1.15:22

# Wireshark packet summary (gezonde keepalive elke 300s)
124  300.0012  10.10.2.25 -> 10.20.4.10  TCP  [TCP Keep-Alive] 49812 -> 5432 [ACK] Seq=1041 Ack=2890 Win=502
125  300.0031  10.20.4.10 -> 10.10.2.25  TCP  [TCP Keep-Alive ACK] 5432 -> 49812 [ACK] Seq=2890 Ack=1042 Win=509
```

## Veelvoorkomende fouten

- **Vertrouwen op de OS-standaard van 2 uur:** bijna elke stateful firewall of cloud load balancer ruimt stille sessies veel eerder op dan 7200 seconden; stem keepalive af op minder dan de helft van de kortste idle timeout in het pad.
- **Vergeten dat de applicatie `SO_KEEPALIVE` moet aanzetten:** het aanpassen van `sysctl`-waarden heeft geen effect op sockets waarvoor de applicatie zelf geen keepalive-optie inschakelt.
- **Firewall idle timeouts globaal extreem verhogen:** een idle timeout van 24 uur op een perimeter-firewall verhoogt het risico dat de sessietabel volloopt tijdens piekbelasting of PoS/DoS-aanvallen.
- **TCP keepalive verwarren met HTTP Keep-Alive:** HTTP Keep-Alive hergebruikt één TCP-verbinding voor meerdere HTTP-requests, maar verstuurt zelf geen periodieke hartslagpakketten om een firewall-sessie wakker te houden.

## Controle achteraf

- Meet de kortste TCP idle timeout in het volledige pad (client-router, firewall, NAT-gateway en load balancer).
- Bevestig met `ss -tno` of een packet capture dat keepalive-pakketten daadwerkelijk vóór de idle timeout over de lijn gaan.
- Test een inactieve sessie langer dan de firewall-timeout (bijv. 20 of 65 minuten) en verifieer dat het eerste nieuwe commando zonder vertraging of disconnect wordt verwerkt.
---
id: netwerk-udp-gedrag-dns-voip-quic
title: UDP-gedrag in de praktijk: DNS, VoIP en QUIC
category: netwerken
subcategory: Protocollen
description: Overzicht van verbindingsloos UDP-verkeer, pseudo-states op firewalls en het specifieke netwerkgedrag van DNS, VoIP (SIP/RTP) en QUIC (HTTP/3).
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, TCP/IP, UDP, QUIC, Wireshark]
tags: [udp, dns, voip, rtp, sip, quic, http3, latency, jitter, stateful-firewall, wireshark, protocollen]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [osi-en-tcpip-model, firewall-zones-dmz-stateful-nat, wireshark-tcpdump-filters, netwerk-icmp-types-codes-unreachable-ttl-exceeded]
status: general
errorcodes: []
source: IETF RFC-standaarden (ARP, ICMP, TCP, UDP, QUIC) | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom uiteenlopende diensten zoals DNS, VoIP en QUIC voor UDP kiezen, hoe firewalls verbindingsloos UDP-verkeer toch stateful verwerken en welke diagnosepunten bij storingen belangrijk zijn.

## Kenmerken van UDP en firewall-pseudo-states

Het User Datagram Protocol (UDP, RFC 768) is een lichtgewicht, verbindingsloos transportprotocol met een header van slechts 8 bytes. UDP kent geen three-way handshake, geen volgordenummering en geen automatische hertransmissie op laag 4. Eventuele betrouwbaarheid, timing of congestiecontrole wordt volledig aan de applicatie of een hogere laag overgelaten.

Omdat UDP geen `SYN`- of `FIN`-vlaggen heeft, bouwt een stateful firewall een **pseudo-state** op basis van bron-IP, bronpoort, doel-IP, doelpoort en protocol. Zodra een client een UDP-pakket naar buiten stuurt, laat de firewall tijdelijk het retourverkeer op dezelfde 5-tuple toe. De idle timeout voor UDP-states is veel korter dan bij TCP (doorgaans 30 tot 180 seconden), waardoor lange stiltes snel leiden tot het wegvallen van NAT-mappings.

## Vergelijking van DNS, VoIP en QUIC over UDP

| Toepassing | Standaardpoorten | Foutafhandeling en gedrag | Gevoelig voor | Firewall- en netwerkaandachtspunt |
| --- | --- | --- | --- | --- |
| **DNS** | UDP/53 (fallback TCP/53) | Client stuurt bij geen antwoord opnieuw; schakelt over op TCP bij truncated (`TC`) respons (o.a. DNSSEC) | Hoge latency, blokkade TCP/53 | Sta naast UDP/53 ook TCP/53 toe voor grote antwoorden en zonetransfers |
| **VoIP (SIP/RTP)** | SIP UDP/5060 (of TLS/5061), RTP hoog UDP-bereik | RTP doet geen hertransmissie; gemiste spraakpakketten worden overgeslagen | Jitter, pakketverlies, NAT-verstoring | Gebruik QoS (DSCP EF) en controleer of SIP ALG geen eenrichtingsaudio veroorzaakt |
| **QUIC (HTTP/3)** | UDP/443 | Regelt zelf TLS 1.3-encryptie, hertransmissie en multiplexing zonder TCP head-of-line blocking | Pakketfragmentatie (PMTUD), UDP-throttling | UDP/443 openzetten omzeilt soms TCP-only TLS-inspectie; blokkeren forceert terugval naar HTTPS/TCP |

## Diagnosecommando's en Wireshark-filters

Controleer luisterende UDP-sockets, meet DNS-responstijden en vang specifiek UDP-verkeer af:

```bash safe
# Luisterende en actieve UDP-sockets met procesnaam tonen
ss -uapn

# DNS-query uitvoeren en grootte plus responstijd inspecteren
dig @1.1.1.1 example.com A +stats

# UDP-verkeer op DNS- en QUIC-poorten vastleggen
tcpdump -ni eth0 "udp port 53 or udp port 443"
```

Gebruik deze Wireshark-filters om de drie protocolfamilies gescheiden te analyseren:

```text safe
dns && (dns.flags.truncated == 1 || dns.flags.rcode != 0)
sip || rtp
quic
```

## Voorbeeld

Hieronder zie je een `dig`-uitvoer waarbij de responstijd en pakketgrootte direct zichtbaar zijn, gevolgd door een `ss -uapn`-overzicht met een actieve UDP-socket:

```text output
$ dig @1.1.1.1 example.com A +stats
;; OPT PSEUDOSECTION:
; EDNS: version: 0, flags:; udp: 1232
;; ANSWER SECTION:
example.com.        300     IN      A       93.184.216.34
;; Query time: 11 msec
;; SERVER: 1.1.1.1#53(1.1.1.1) (UDP)
;; MSG SIZE  rcvd: 56

$ ss -uapn | grep -E "53|443"
UNCONN 0 0 127.0.0.53%lo:53  0.0.0.0:*        users:(("systemd-resolve",pid=612,fd=13))
ESTAB  0 0 10.10.2.25:54910  172.64.155.1:443 users:(("chrome",pid=4120,fd=88))
```

## Veelvoorkomende fouten

- **Denken dat UDP altijd onbetrouwbaar is:** UDP zelf garandeert geen aflevering, maar QUIC (RFC 9000) bouwt volledige betrouwbaarheid, hertransmissie en congestiecontrole bovenop UDP.
- **Alleen UDP/53 openstellen voor DNS:** bij grote antwoorden (zoals DNSSEC-handtekeningen of veel TXT/SPF-records) zet de DNS-server de `TC`-vlag (Truncated) en schakelt de client over op TCP/53; zonder TCP/53 falen lookups stilzwijgend.
- **SIP ALG ingeschakeld laten op routers bij moderne VoIP:** een verkeerd werkende SIP Application Layer Gateway herschrijft IP-adressen in SIP/SDP-headers foutief, wat vaak leidt tot wel overgaan van de telefoon maar geen of eenrichtingsgeluid.
- **QUIC (UDP/443) vergeten bij webfiltering:** als een firewall alleen op TCP/443 TLS-inspectie of webfiltering uitvoert maar UDP/443 ongemerkt doorlaat, omzeilen moderne browsers het filterbeleid via HTTP/3.

## Controle achteraf

- Controleer met `dig` of grote DNS-antwoorden via EDNS0 of TCP-fallback foutloos binnenkomen.
- Meet bij VoIP-klachten zowel latency als jitter en controleer in Wireshark of RTP-pakketten in beide richtingen aankomen.
- Verifieer op de firewall of het beleid voor UDP/443 (QUIC toestaan of gecontroleerd blokkeren voor fallback naar TCP/443) overeenkomt met het inspectiebeleid.
---
id: netwerk-split-tunnel-vs-full-tunnel-vpn-afweging
title: Split-tunnel vs. full-tunnel VPN: routering en security-afweging
category: netwerken
subcategory: VPN
description: Vergelijking van split-tunnel en full-tunnel VPN op het gebied van routeringstabellen, prestaties, DNS-lekkage en beveiligingsrisico's.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, VPN, Routing, Firewalls]
tags: [vpn, split-tunnel, full-tunnel, default-route, routing-table, dns-leak, split-dns, wireguard, ipsec, openvpn, saas, security]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [wireguard-openvpn-ipsec-vergelijking, firewall-zones-dmz-stateful-nat, netwerk-tcp-keepalive-idle-timeout-firewalls, netwerk-icmp-types-codes-unreachable-ttl-exceeded]
status: general
errorcodes: []
source: IETF RFC-standaarden (ARP, ICMP, TCP, UDP, QUIC) | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onderbouwde keuze kunnen maken tussen split-tunnel en full-tunnel VPN voor thuiswerkers en beheerders, en de werkelijke verkeersstroom op een client kunnen verifiëren via de routetabel en DNS-instellingen.

## Verschil in routering en verkeersstroom

Bij een remote-access VPN (zoals WireGuard, IPsec/IKEv2 of OpenVPN) bepaalt de client-routetabel welk verkeer de versleutelde tunnel ingaat en welk verkeer lokaal via de internetverbinding van de gebruiker blijft lopen:

- **Full-tunnel VPN:** de VPN-client plaatst een default route (`0.0.0.0/0` en bij dual-stack ook `::/0`) richting de virtuele VPN-interface (bijv. `tun0` of `wg0`). Al het netwerkverkeer — zowel naar interne bedrijfsservers als naar het publieke internet — loopt via de centrale VPN-gateway en bedrijfsfirewall.
- **Split-tunnel VPN:** alleen specifieke bedrijfsprefixen (bijv. `10.20.0.0/16` en `172.16.10.0/24`) worden via de VPN-interface gerouteerd. Overig internetverkeer blijft de lokale default gateway gebruiken. Een veelgebruikte tussenvorm is **split-exclude**, waarbij alles door de VPN gaat behalve vertrouwde, bandbreedte-intensieve SaaS-diensten (zoals videovergaderingen).

Het kernverschil draait om **zichtbaarheid en beveiliging versus prestaties en schaalbaarheid**. Bij full-tunnel inspecteert de bedrijfsfirewall al het uitgaande verkeer en voorkom je dat een client op een onbetrouwbaar publiek wifi-netwerk onbeschermd het internet op gaat. Daartegenover belast full-tunnel de centrale VPN-concentrator en internetuplink zwaar en voegt het extra latency toe (hairpinning) voor cloud- en videodiensten.

## Vergelijking split-tunnel vs. full-tunnel

| Criterium | Full-tunnel VPN | Split-tunnel VPN | Praktijkadvies |
| --- | --- | --- | --- |
| **Routeconfiguratie** | Default route (`0.0.0.0/0`, `::/0`) via VPN | Specifieke interne subnetten via VPN | Gebruik split-exclude voor zware SaaS-media indien toegestaan |
| **Bandbreedte & latency** | Hoge belasting op centrale gateway; kans op hairpinning | Lage belasting; directe route naar internet en SaaS | Split-tunnel verbetert kwaliteit van Teams/Zoom merkbaar |
| **Security & inspectie** | Al het verkeer langs centrale firewall/proxy en logging | Direct internetverkeer mist centrale firewall-inspectie | Combineer split-tunnel altijd met EDR, host-firewall en DNS-filtering |
| **Risico op brugfunctie** | Laag (lokaal LAN vaak geblokkeerd) | Hoger: gecompromitteerde client kan lokaal LAN met VPN verbinden | Blokkeer inkomend verkeer op de client-firewall |
| **DNS-gedrag** | Alle DNS via interne resolvers | Split-DNS: interne domeinen via VPN, publiek via ISP/cloud | Controleer expliciet op DNS-lekkage |

## Routetabel en DNS controleren

Verifieer op een Linux-client welke interface gekozen wordt voor een interne server en een publiek IP-adres:

```bash safe
# Volledige IPv4-routetabel bekijken
ip route show

# Exacte route opvragen voor een intern bedrijfsadres
ip route get 10.20.5.10

# Exacte route opvragen voor een publiek internetadres
ip route get 1.1.1.1

# Controleren welke DNS-servers en zoekdomeinen per interface actief zijn
resolvectl status
```

## Voorbeeld

In deze uitvoer is een **split-tunnel** actief op interface `wg0`: verkeer naar `10.20.0.0/16` gaat de tunnel in, terwijl verkeer naar `1.1.1.1` rechtstreeks via `wlan0` en de lokale router `192.168.1.1` vertrekt:

```text output
$ ip route show
default via 192.168.1.1 dev wlan0 proto dhcp metric 600
10.20.0.0/16 dev wg0 scope link
192.168.1.0/24 dev wlan0 proto kernel scope link src 192.168.1.48 metric 600

$ ip route get 10.20.5.10
10.20.5.10 dev wg0 src 10.20.250.14 uid 1000

$ ip route get 1.1.1.1
1.1.1.1 via 192.168.1.1 dev wlan0 src 192.168.1.48 uid 1000
```

Bij een **full-tunnel** zou `ip route get 1.1.1.1` eveneens `dev wg0` (of `dev tun0`) als uitgaande interface tonen.

## Veelvoorkomende fouten

- **IPv6 vergeten bij een full-tunnel VPN:** als alleen `0.0.0.0/0` door de tunnel gaat maar de client een lokaal IPv6-adres heeft, lekt al het IPv6-verkeer alsnog rechtstreeks via de lokale ISP naar buiten.
- **DNS-lekkage of niet-werkende interne hostnames:** bij split-tunnel moet split-DNS zo zijn ingesteld dat interne zones (zoals `corp.local` of `intern.bedrijf.nl`) via de interne DNS-server in de tunnel lopen.
- **Split-tunnel zonder endpoint-beveiliging:** zonder actieve host-firewall, EDR en cloud-DNS-beveiliging op de laptop vormt direct internetverkeer vanaf onbetrouwbare netwerken een verhoogd risico.
- **Te brede routes bij split-tunnel (overlap met thuisnetwerk):** als het bedrijfsnetwerk `192.168.1.0/24` gebruikt, botst dit met het thuisnetwerk van gebruikers en raken lokale gateways of printers onbereikbaar.

## Controle achteraf

- Controleer met `ip route get` (of `route print` op Windows) dat interne bestemmingen via de VPN-interface lopen en publieke bestemmingen het gekozen tunnelbeleid volgen.
- Test met `ip -6 route show` dat IPv6 niet onbedoeld buiten een full-tunnel om lekt.
- Verifieer met `resolvectl status` of `nslookup` dat interne domeinnamen resolven via de bedrijfs-DNS en dat het publieke uitgaande IP-adres klopt met het gekozen ontwerp.
