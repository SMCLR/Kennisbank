---
id: encapsulatie-pdu-namen-lagen
title: Encapsulatie en PDU-namen per laag (segment, pakket, frame)
category: netwerken
subcategory: Netwerkmodellen en protocollen
description: Hoe data bij het verzenden laag voor laag wordt ingepakt, welke naam de data per laag draagt en hoe je dat in een Wireshark-capture terugziet.
kind: concept
platform: Windows, Linux
difficulty: beginner
tech: [Ethernet, IP, TCP, UDP, Wireshark]
tags: [encapsulatie, encapsulation, decapsulatie, pdu, protocol data unit, segment, datagram, pakket, packet, frame, bits, osi, tcp/ip, header, trailer, payload, netwerkmodel, lagen]
wp: [B1-K1-W1, B1-K2-W1]
related: [osi-en-tcpip-model, tcp-handshake-flags-uitleg, wireshark-tcpdump-filters, ethernet-frame-mac-adres-oui]
status: general
source: RFC 1122 - Requirements for Internet Hosts - Communication Layers | https://www.rfc-editor.org/rfc/rfc1122 | official | niet live gecontroleerd
---
## Doel

Encapsulatie is het inpakken van data: elke laag voegt een eigen header toe (Ethernet voegt ook een trailer toe) en geeft het resultaat door aan de laag eronder. De ontvanger pakt in omgekeerde volgorde uit (decapsulatie). Een Protocol Data Unit (PDU) is de eenheid data op een bepaalde laag.

## Wanneer gebruik je dit?

- Je moet uitleggen waarom een pakket in Wireshark meerdere headers heeft.
- Je zoekt een fout en wilt weten op welke laag een adres of poort thuishoort (MAC op laag 2, IP op laag 3, poort op laag 4).
- Je beantwoordt examenvragen over PDU-namen.

## De PDU-namen

| OSI-laag | TCP/IP-laag | PDU-naam | Adressering |
|---|---|---|---|
| 7 Toepassing, 6 Presentatie, 5 Sessie | Toepassing | data / bericht | geen (protocolspecifiek, bijvoorbeeld hostnaam of URL) |
| 4 Transport | Transport | segment (TCP) of datagram (UDP) | poortnummer |
| 3 Netwerk | Internet | pakket (packet) | IP-adres |
| 2 Datalink | Netwerktoegang | frame | MAC-adres |
| 1 Fysiek | Netwerktoegang | bits | geen |

> [!INFO] De naamgeving is niet overal strikt. In dagelijks gebruik zegt men "pakket" voor bijna alles. In examens en documentatie hoort bij laag 4 "segment" (TCP) en bij laag 2 "frame".

## Voorbeeld: een HTTP-verzoek over Ethernet

1. De toepassing maakt de data: `GET / HTTP/1.1` met headers.
2. TCP voegt een header toe met bronpoort (bijvoorbeeld 51514) en doelpoort 80, volgnummers en vlaggen. Het resultaat is een segment.
3. IPv4 voegt een header toe met bron- en doel-IP-adres en het protocolnummer 6 (TCP). Het resultaat is een pakket.
4. Ethernet voegt een header toe met doel- en bron-MAC en de EtherType 0x0800 (IPv4) en achteraan een FCS (controlegetal). Het resultaat is een frame.
5. De netwerkkaart zet het frame om in signalen (bits) op de kabel.

Een router haalt het IP-pakket uit het frame, kiest de volgende hop en bouwt een nieuw frame met nieuwe MAC-adressen. IP-adressen blijven gelijk (zonder NAT), MAC-adressen veranderen per hop.

## Grootte in cijfers

| Onderdeel | Grootte |
|---|---|
| Ethernet-header (zonder VLAN-tag) | 14 bytes |
| Ethernet-FCS | 4 bytes |
| IPv4-header (zonder opties) | 20 bytes |
| TCP-header (zonder opties) | 20 bytes |
| UDP-header | 8 bytes |
| Standaard Ethernet-MTU (payload) | 1500 bytes |

Met 1500 bytes MTU blijft voor TCP-data 1500 - 20 - 20 = 1460 bytes over (de MSS bij IPv4 zonder opties).

## Commando's: encapsulatie zichtbaar maken

Capture op Linux, tien pakketten van HTTP-verkeer, met link-level header (`-e`) en zonder naamresolutie (`-n`). Vereist rechten om te capturen.

```bash safe admin
sudo tcpdump -i eth0 -n -e -c 10 tcp port 80
```

In Wireshark toont het middelste paneel de lagen van boven naar beneden als `Frame`, `Ethernet II`, `Internet Protocol Version 4`, `Transmission Control Protocol` en daarna het toepassingsprotocol. Filter op een laag met `eth`, `ip`, `tcp` of `http`.

```text output
Frame 12: 74 bytes on wire
Ethernet II, Src: aa:bb:cc:00:00:01, Dst: aa:bb:cc:00:00:02
Internet Protocol Version 4, Src: 192.168.10.20, Dst: 192.168.10.1
Transmission Control Protocol, Src Port: 51514, Dst Port: 80
```

> [!INFO] Bovenstaande uitvoer is een opgebouwd voorbeeld met fictieve adressen, geen echte capture.

## Veelvoorkomende fouten

- Denken dat het MAC-adres van de eindbestemming in het frame staat bij verkeer buiten het eigen subnet: daar staat het MAC-adres van de standaardgateway.
- "Poort" en "IP-adres" op dezelfde laag plaatsen. De poort hoort bij transport, het IP-adres bij netwerk.
- Het segment/pakket-verschil negeren bij vragen over fragmentatie: IP fragmenteert pakketten, TCP segmenteert datastromen.

## Controle achteraf

Controleer in een capture dat de lengte van het Ethernet-payload gelijk is aan de IP-totaallengte (plus eventuele padding bij kleine frames) en dat het IP-protocolveld (6 voor TCP, 17 voor UDP) klopt met de transportheader.

## Waarschuwingen

> [!LET OP] Maak captures alleen op netwerken waar je dat mag. Captures kunnen wachtwoorden en persoonsgegevens bevatten; bewaar en deel ze met zorg.
---
id: ethernet-frame-mac-adres-oui
title: Ethernet-frame, MAC-adres en OUI uitgelegd
category: netwerken
subcategory: Laag 2
description: Opbouw van een Ethernet II-frame, de betekenis van de bits in een MAC-adres, het OUI-deel, unicast/multicast/broadcast en gerandomiseerde MAC-adressen.
kind: reference
platform: Windows, Linux
difficulty: beginner
tech: [Ethernet, MAC, Wireshark]
tags: [ethernet, frame, mac-adres, mac address, oui, ethertype, fcs, preamble, broadcast, ff:ff:ff:ff:ff:ff, locally administered, gerandomiseerd, private wi-fi address, getmac, ip link, layer 2, laag 2]
wp: [B1-K1-W1, B1-K2-W1]
related: [encapsulatie-pdu-namen-lagen, arp-route-ip-neigh, cisco-mac-adrestabel, multicast-broadcast-unicast-uitleg]
status: general
source: IEEE OUI-registry | https://standards-oui.ieee.org/ | official | niet live gecontroleerd
---
## Doel

Een Ethernet-frame is de eenheid waarmee hosts en switches op laag 2 communiceren. Het MAC-adres identificeert een netwerkinterface binnen een lokaal netwerksegment. Dit artikel laat zien hoe je een frame en een MAC-adres leest.

## Opbouw van een Ethernet II-frame

| Veld | Grootte | Inhoud |
|---|---|---|
| Preamble + SFD | 7 + 1 bytes | synchronisatie; zie je niet in Wireshark |
| Bestemmings-MAC | 6 bytes | ontvanger (unicast, multicast of broadcast) |
| Bron-MAC | 6 bytes | zender |
| (optioneel) 802.1Q-tag | 4 bytes | VLAN-id en prioriteit; EtherType 0x8100 |
| EtherType | 2 bytes | welk protocol in de payload zit |
| Payload | 46 tot 1500 bytes | bijvoorbeeld een IP-pakket; kleiner wordt opgevuld (padding) |
| FCS | 4 bytes | CRC-controlegetal |

- Minimale framegrootte is 64 bytes (zonder preamble), maximale 1518 bytes zonder VLAN-tag en 1522 met tag.
- Veelvoorkomende EtherTypes: `0x0800` IPv4, `0x0806` ARP, `0x86DD` IPv6, `0x8100` 802.1Q-VLAN.
- Tussen frames zit een pauze (inter-frame gap) van 12 bytes tijd.

> [!INFO] Je netwerkkaart verwijdert de FCS meestal voordat de capture-software het frame ziet. Wireshark toont daarom vaak geen FCS en geen fouten daarvan.

## Opbouw van een MAC-adres

Een MAC-adres is 48 bits, genoteerd als zes hexbytes, bijvoorbeeld `00:1a:2b:3c:4d:5e` (Windows toont `00-1A-2B-3C-4D-5E`).

- De eerste 3 bytes vormen de OUI (Organizationally Unique Identifier), toegekend door de IEEE aan een fabrikant. De laatste 3 bytes kiest de fabrikant.
- Bit 0 van de eerste byte (het minst significante bit) is de I/G-bit: 0 is unicast, 1 is groepsadres (multicast of broadcast).
- Bit 1 van de eerste byte is de U/L-bit: 0 is door de IEEE toegekend (universal), 1 is lokaal ingesteld (locally administered).

Voorbeelden:

| MAC | Eerste byte (binair) | Betekenis |
|---|---|---|
| `00:1a:2b:3c:4d:5e` | 00000000 | unicast, universeel toegekend |
| `01:00:5e:00:00:fb` | 00000001 | multicast (IPv4-multicast-mapping) |
| `33:33:00:00:00:01` | 00110011 | multicast (IPv6-multicast-mapping) |
| `ff:ff:ff:ff:ff:ff` | 11111111 | broadcast |
| `02:11:22:33:44:55` | 00000010 | unicast, lokaal ingesteld |
| `da:a1:19:00:00:01` | 11011010 | unicast, lokaal ingesteld (tweede bit is 1) |

> [!INFO] Moderne telefoons en Windows-instellingen kunnen per Wi-Fi-netwerk een gerandomiseerd MAC-adres gebruiken. Dat herken je aan U/L-bit = 1; de OUI zegt dan niets over de fabrikant. Dit verklaart waarom een DHCP-reservering "niet meer werkt" of een apparaat een nieuw adres lijkt te hebben.

## Commando's

MAC-adressen van adapters tonen.

```cmd safe
getmac /v /fo table
```

```powershell safe
Get-NetAdapter | Select-Object Name, Status, MacAddress, LinkSpeed
```

```bash safe
ip -br link show
```

MAC-adressen van buren in de ARP-cache bekijken.

```bash safe
ip neigh show
```

```cmd safe
arp -a
```

Filteren in Wireshark op MAC-adres, EtherType of broadcast.

```text safe
eth.addr == 00:1a:2b:3c:4d:5e
eth.dst == ff:ff:ff:ff:ff:ff
eth.type == 0x0806
```

## OUI opzoeken

Zoek de eerste drie bytes op in de publieke OUI-registry van de IEEE (zoekfunctie op standards-oui.ieee.org). Zet het adres daarvoor in de vorm `001A2B`. Gerandomiseerde of virtuele MAC-adressen (VM's, containers) staan daar niet of horen bij de hypervisorfabrikant.

## Veelvoorkomende fouten

- Een OUI-opzoeking gebruiken als bewijs van het apparaattype bij een gerandomiseerd MAC-adres.
- Het MAC-adres van een gateway verwarren met dat van de bestemming: buiten het subnet is de bestemmings-MAC die van de router.
- Aannemen dat een MAC-adres "uniek in de wereld" blijft: het is te wijzigen of te spoofen.

## Controle achteraf

Controleer dat het MAC-adres in `ip neigh` of `arp -a` bij het verwachte IP-adres hoort en dat twee IP-adressen niet hetzelfde MAC-adres hebben zonder dat daar een reden voor is (bijvoorbeeld een router met proxy-ARP of een virtueel IP).

## Waarschuwingen

> [!LET OP] MAC-filtering is geen betrouwbare beveiliging: een MAC-adres is binnen het lokale netwerk zichtbaar en eenvoudig te vervalsen.
---
id: icmp-berichttypen-overzicht
title: ICMP-berichttypen en -codes: echo, unreachable, TTL exceeded
category: netwerken
subcategory: IP en ICMP
description: Overzicht van de belangrijkste ICMPv4- en ICMPv6-berichten, hoe ping en traceroute ze gebruiken en wat de meldingen in de uitvoer betekenen.
kind: reference
platform: Windows, Linux
difficulty: gemiddeld
tech: [ICMP, ICMPv6, ping, traceroute, Wireshark]
tags: [icmp, icmpv6, echo request, echo reply, destination unreachable, time exceeded, ttl exceeded, packet too big, redirect, type 3, type 8, type 11, frag needed, host unreachable, port unreachable, ping, tracert]
wp: [B1-K1-W1, B1-K2-W1]
related: [ping-tracert-pathping-traceroute, ipv4-fragmentatie-diagnose, ipv6-pmtud-diagnose, linux-firewall-icmp-policy, ttl-hop-limit-gedrag]
status: official
source: RFC 792 - Internet Control Message Protocol | https://www.rfc-editor.org/rfc/rfc792 | official | niet live gecontroleerd
source: RFC 4443 - ICMPv6 | https://www.rfc-editor.org/rfc/rfc4443 | official | niet live gecontroleerd
source: IANA ICMP-parameters | https://www.iana.org/assignments/icmp-parameters/ | official | niet live gecontroleerd
---
## Doel

ICMP is het controle- en foutberichtenprotocol van IP. Het draagt geen gebruikersdata maar meldt bereikbaarheid en problemen. Ping gebruikt echo-berichten; traceroute gebruikt de Time Exceeded-antwoorden (op Windows stuurt `tracert` ICMP echo, Linux-`traceroute` gebruikt standaard UDP-probes).

## Wanneer gebruik je dit?

- Je interpreteert een pingmelding als "Destination host unreachable" of "TTL expired in transit".
- Je beslist welke ICMP-typen een firewall moet toelaten.
- Je leest ICMP-pakketten in Wireshark of tcpdump.

## ICMPv4 - belangrijkste typen

| Type | Naam | Gebruik |
|---|---|---|
| 0 | Echo Reply | antwoord op ping |
| 3 | Destination Unreachable | bestemming of poort niet bereikbaar; code geeft reden |
| 5 | Redirect | router meldt een betere route |
| 8 | Echo Request | ping |
| 11 | Time Exceeded | TTL op 0 gekomen (code 0) of reassembly-time-out (code 1) |
| 12 | Parameter Problem | fout in IP-header |

Codes bij type 3:

| Code | Betekenis |
|---|---|
| 0 | net onbereikbaar |
| 1 | host onbereikbaar |
| 2 | protocol onbereikbaar |
| 3 | poort onbereikbaar (typisch bij UDP zonder luisterende service) |
| 4 | fragmentatie nodig maar DF-bit staat aan (basis van PMTUD) |
| 13 | communicatie administratief verboden (vaak een firewall) |

## ICMPv6 - belangrijkste typen

| Type | Naam |
|---|---|
| 1 | Destination Unreachable |
| 2 | Packet Too Big (onmisbaar voor PMTUD) |
| 3 | Time Exceeded (hop limit) |
| 128 / 129 | Echo Request / Echo Reply |
| 133 / 134 | Router Solicitation / Router Advertisement |
| 135 / 136 | Neighbor Solicitation / Neighbor Advertisement |

> [!WAARSCHUWING] Blokkeer ICMPv6 niet in zijn geheel. Zonder Neighbor Discovery (133-137) en Packet Too Big (2) werkt IPv6 niet of onbetrouwbaar.

## Commando's

Eenvoudige echo-test (Windows stuurt standaard 4 verzoeken, Linux gaat door tot Ctrl+C).

```cmd safe
ping 192.168.10.1
```

```bash safe
ping -c 4 192.168.10.1
```

Gebruikelijke meldingen:

| Melding | Betekenis |
|---|---|
| Windows: `Request timed out.` | geen antwoord; pakket of antwoord geblokkeerd of verloren |
| Windows: `Reply from <ip>: Destination host unreachable.` | type 3; staat het IP van de eigen host in "Reply from", dan werkt ARP/laag 2 niet |
| Windows: `TTL expired in transit.` | ICMP type 11 van een router onderweg |
| Linux: `Destination Host Unreachable` | type 3 van een router of de eigen host |
| Linux: `Time to live exceeded` | type 11 |

ICMP in een capture tonen.

```bash safe admin
sudo tcpdump -ni eth0 icmp
```

```text safe
icmp.type == 3
icmp.type == 11
icmpv6.type == 135
```

## Voorbeeld: Packet-too-big

Een host stuurt een pakket van 1500 bytes met DF-bit over een tunnel met MTU 1400. De router stuurt ICMP type 3 code 4 terug met de volgende MTU. Komt dat bericht niet aan (firewall), dan lijkt de verbinding te blijven hangen bij grote pakketten terwijl ping met kleine pakketten werkt.

## Veelvoorkomende fouten

- Concluderen dat een host "uit" staat omdat ping time-out geeft: veel hosts en firewalls laten echo-verzoeken vallen terwijl poorten wel open zijn.
- Alle ICMP blokkeren "om veiligheidsredenen" en daarna PMTUD-problemen krijgen.
- "Destination unreachable" van de eigen host lezen als een probleem op de bestemming.

## Controle achteraf

Controleer na een firewallwijziging dat echo (type 8/0), time exceeded (11) en type 3 code 4 (IPv4) respectievelijk 128/129, 1, 2 en 3 (IPv6) naar behoren worden doorgelaten of bewust zijn geblokkeerd.

## Waarschuwingen

> [!LET OP] Rate-limit ICMP liever dan het volledig te verbieden, en test alleen op systemen waarvoor je toestemming hebt.
---
id: ttl-hop-limit-gedrag
title: TTL en hop limit: hoe ze werken en wat je ervan kunt aflezen
category: netwerken
subcategory: IP en ICMP
description: Hoe het IPv4-TTL-veld en de IPv6 hop limit per router worden verlaagd, hoe traceroute dit gebruikt en wat de TTL in een pingantwoord wel en niet zegt.
kind: concept
platform: Windows, Linux
difficulty: gemiddeld
tech: [IP, ICMP, ping, traceroute]
tags: [ttl, time to live, hop limit, hops, routing loop, traceroute, tracert, ping -i, ping -t, ip_default_ttl, ttl expired, loop, 128, 64, 255]
wp: [B1-K1-W1, B1-K2-W1]
related: [icmp-berichttypen-overzicht, ping-tracert-pathping-traceroute, asymmetrische-routing-diagnose]
status: official
source: RFC 791 - Internet Protocol | https://www.rfc-editor.org/rfc/rfc791 | official | niet live gecontroleerd
source: RFC 8200 - IPv6 Specification | https://www.rfc-editor.org/rfc/rfc8200 | official | niet live gecontroleerd
---
## Doel

Het TTL-veld (IPv4) of hop limit (IPv6) is een teller van 8 bits in de IP-header. Elke router die het pakket doorstuurt verlaagt de waarde met 1. Bereikt de waarde 0, dan gooit de router het pakket weg en stuurt meestal een ICMP Time Exceeded-bericht (type 11 bij IPv4, type 3 bij ICMPv6) terug naar de afzender. Zo verdwijnen pakketten in een routeringslus niet eeuwig.

## Wanneer gebruik je dit?

- Je wilt weten hoeveel hops een bestemming ver weg ligt.
- Je vermoedt een routeringslus (dezelfde routers herhalen in tracert).
- Je wilt traceroute begrijpen.
- Je leest de TTL in een pingantwoord en vraagt je af wat die zegt.

## Werking

1. De zender zet een begin-TTL. Gangbaar: Windows 128, Linux en macOS 64, veel netwerkapparatuur 255 (afhankelijk van besturingssysteem en versie).
2. Elke router verlaagt de TTL met 1.
3. Bij 0 wordt het pakket weggegooid en volgt een ICMP Time Exceeded (code 0: TTL exceeded in transit).

Traceroute stuurt pakketten met TTL 1, 2, 3, ...; elke volgende router antwoordt met Time Exceeded, waardoor je het pad ziet. De bestemming antwoordt zelf met een echo reply (Windows) of een port unreachable (Linux met UDP-probes).

## Commando's

Pad en hops tonen (alleen lezen). `-d` voorkomt naamresolutie en maakt de uitvoer sneller.

```cmd safe
tracert -d -h 20 192.0.2.10
```

```bash safe
traceroute -n -m 20 192.0.2.10
```

Begin-TTL van pings instellen om een hop te testen: Windows `-i`, Linux (iputils) `-t`.

```cmd safe
ping -n 2 -i 3 192.0.2.10
```

```bash safe
ping -c 2 -t 3 192.0.2.10
```

Met TTL 3 verwacht je een `TTL expired in transit` van de derde router (als het doel verder weg ligt).

Standaard-TTL op Linux lezen:

```bash safe
sysctl net.ipv4.ip_default_ttl
```

## Wat zegt de TTL in een antwoord?

Een pingantwoord toont de TTL die de bestemming als begin-TTL gebruikte minus het aantal hops dat het antwoord aflegde. Ontvang je `TTL=118` en weet je dat de bron 128 gebruikt, dan zijn het ongeveer 10 hops (retourpad). Dat is een ruwe schatting: het heenpad kan anders zijn en een begin-TTL is te wijzigen.

> [!WAARSCHUWING] Gebruik de TTL niet als betrouwbaar bewijs voor het besturingssysteem van een host. Instellingen, firewalls en apparaten verschillen.

## Routeringslus herkennen

In tracert verschijnen dezelfde twee tot drie hops steeds opnieuw tot de maximale hopteller. Voorbeeld (opgebouwd, adressen uit documentatiebereik):

```text output
  4    10 ms    11 ms    10 ms  198.51.100.1
  5    12 ms    12 ms    12 ms  198.51.100.2
  6    12 ms    13 ms    12 ms  198.51.100.1
  7    13 ms    13 ms    14 ms  198.51.100.2
```

Los dit op bij de beheerder van die routers; een lus is een routeringsfout, geen clientprobleem.

## Veelvoorkomende fouten

- Sterretjes (`*`) in tracert lezen als "kapotte hop". Veel routers beantwoorden Time Exceeded niet of beperken het; als de hops daarna wel antwoorden, is er geen probleem.
- Aannemen dat het pad heen en terug gelijk is.
- Een te lage TTL instellen in een toepassing of tunnel en dan "willekeurige" time-outs krijgen.

## Controle achteraf

Controleer na een routewijziging met tracert dat het aantal hops en de volgende hop overeenkomen met het ontwerp.

## Waarschuwingen

> [!LET OP] Traceroute naar externe systemen genereert verkeer. Houd je aan beleid en voer geen massale scans uit.
---
id: udp-eigenschappen-gebruik
title: UDP: eigenschappen, headerindeling en typisch gebruik
category: netwerken
subcategory: Transportlaag
description: Wat UDP wel en niet doet, hoe de 8-byte header eruitziet, welke diensten UDP gebruiken en hoe je UDP-verkeer onderzoekt.
kind: concept
platform: Windows, Linux
difficulty: beginner
tech: [UDP, DNS, DHCP, NTP, QUIC]
tags: [udp, user datagram protocol, verbindingsloos, connectionless, datagram, poort, dns, dhcp, ntp, syslog, tftp, quic, rtp, checksum, get-netudpendpoint, ss -u, netstat udp]
wp: [B1-K1-W1, B1-K2-W1]
related: [tcp-handshake-flags-uitleg, poorten-veelgebruikt, linux-network-socket-udp-port-owner, poortnummerbereiken-sockets-uitleg]
status: official
source: RFC 768 - User Datagram Protocol | https://www.rfc-editor.org/rfc/rfc768 | official | niet live gecontroleerd
---
## Doel

UDP is een eenvoudig transportprotocol: het stuurt losse datagrammen zonder verbinding, zonder bevestiging, zonder hersteld verlies en zonder volgordebewaking. De toepassing moet zelf omgaan met verlies, volgorde en dubbele berichten.

## Wanneer gebruik je dit?

- Korte vraag-antwoordverkeer waarbij een handshake onnodig duur is (DNS, DHCP).
- Realtime verkeer waarbij een late retransmissie nutteloos is (spraak, video, games).
- Protocollen die hun eigen betrouwbaarheid regelen bovenop UDP (QUIC, dat HTTP/3 draagt over UDP poort 443).

## Headerindeling (8 bytes)

| Veld | Grootte |
|---|---|
| Bronpoort | 2 bytes |
| Doelpoort | 2 bytes |
| Lengte (header + data) | 2 bytes |
| Checksum | 2 bytes (bij IPv4 optioneel, bij IPv6 verplicht) |

TCP heeft minimaal 20 bytes header; UDP slechts 8.

## UDP vergeleken met TCP

| Eigenschap | UDP | TCP |
|---|---|---|
| Verbinding | nee | ja (drie-weg-handshake) |
| Betrouwbare aflevering | nee | ja |
| Volgorde | niet gegarandeerd | gegarandeerd |
| Flow- en congestiebeheer | nee (de toepassing doet dat) | ja |
| Overhead | laag | hoger |
| Broadcast/multicast | mogelijk | niet mogelijk |

## Gebruikelijke UDP-diensten

| Dienst | UDP-poort |
|---|---|
| DNS (kleine antwoorden; grote via TCP) | 53 |
| DHCP-server / client | 67 / 68 |
| TFTP | 69 |
| NTP | 123 |
| SNMP / traps | 161 / 162 |
| Syslog (klassiek) | 514 |
| IKE (IPsec) / NAT-T | 500 / 4500 |

## Commando's

Luisterende UDP-sockets tonen.

```bash safe
ss -ulnp
```

```powershell safe
Get-NetUDPEndpoint | Sort-Object LocalPort | Select-Object LocalAddress, LocalPort, OwningProcess
```

```cmd safe
netstat -ano -p UDP
```

UDP-verkeer capturen, bijvoorbeeld DNS:

```bash safe admin
sudo tcpdump -ni eth0 udp port 53
```

## Een UDP-poort testen

Omdat UDP geen verbindingsopbouw kent, bestaat er geen betrouwbare "poort is open"-test. Een `ICMP port unreachable` betekent: dicht. Geen antwoord betekent: open, gefilterd of de dienst reageert niet op jouw testpakket. Test daarom met een echt protocolverzoek, bijvoorbeeld een DNS-query met `nslookup` naar poort 53.

> [!INFO] `Test-NetConnection -Port` test alleen TCP. Voor UDP gebruik je een protocolspecifieke test of een capture.

## Veelvoorkomende fouten

- Een "geslaagde" nc-test op UDP lezen als bewijs dat de dienst werkt.
- Vergeten dat firewalls UDP-"verbindingen" alleen kortstondig onthouden (stateful time-out), waardoor lange stiltes de sessie breken.
- Een groot UDP-datagram boven de MTU sturen: het wordt gefragmenteerd en het verlies van een fragment kost het hele datagram.

## Controle achteraf

Controleer in een capture dat verzoeken beantwoord worden door de verwachte bron en dat het antwoord poortnummers heeft die omgedraaid zijn ten opzichte van het verzoek.

## Waarschuwingen

> [!LET OP] UDP-verkeer is eenvoudig te vervalsen (spoofing) en kan worden misbruikt voor versterkingsaanvallen. Laat open resolvers en onnodige UDP-diensten niet vanaf internet bereikbaar zijn.
---
id: poortnummerbereiken-sockets-uitleg
title: Poortnummerbereiken en sockets: well-known, registered en dynamic
category: netwerken
subcategory: Transportlaag
description: De drie poortbereiken van IANA, de dynamische poortbereiken van Windows en Linux, wat een socket en een 5-tuple is en hoe je dit in de praktijk uitleest.
kind: reference
platform: Windows, Linux
difficulty: gemiddeld
tech: [TCP, UDP, netstat, ss]
tags: [poort, port, poortnummer, well-known ports, registered ports, dynamic ports, ephemeral, tijdelijke poorten, socket, 5-tuple, iana, 49152, 65535, ip_local_port_range, dynamicport, listening, established]
wp: [B1-K1-W1, B1-K2-W1]
related: [poorten-veelgebruikt, netstat-ss, linux-socket-ephemeral-ports, nat-pat-poortuitputting-diagnose, udp-eigenschappen-gebruik]
status: official
source: IANA Service Name and Transport Protocol Port Number Registry | https://www.iana.org/assignments/service-name-port-numbers/ | official | niet live gecontroleerd
source: RFC 6335 - IANA Procedures for Ports | https://www.rfc-editor.org/rfc/rfc6335 | official | niet live gecontroleerd
---
## Doel

Een poortnummer (16 bits, 0 tot 65535) bepaalt welke toepassing op een host het verkeer krijgt. Dit artikel legt de bereiken en het begrip socket uit. Een lijst van veelgebruikte poorten staat in het artikel over veelgebruikte poorten.

## De bereiken volgens IANA

| Bereik | Naam | Gebruik |
|---|---|---|
| 0 - 1023 | System / well-known | vaste diensten zoals 22, 53, 80, 443 |
| 1024 - 49151 | User / registered | toegewezen aan specifieke toepassingen (bijvoorbeeld 3389, 5432) |
| 49152 - 65535 | Dynamic / private | tijdelijke clientpoorten; niet geregistreerd |

> [!INFO] Besturingssystemen houden zich niet altijd aan dat dynamische bereik. Linux gebruikt standaard een bereik van 32768 tot 60999 voor tijdelijke poorten, moderne Windows-versies 49152 tot 65535.

## Socket en 5-tuple

- Een socket is een combinatie van IP-adres, protocol en poort, bijvoorbeeld `192.168.10.5:443/TCP`.
- Een TCP-verbinding wordt uniek bepaald door de 5-tuple: protocol, bron-IP, bronpoort, doel-IP, doelpoort.
- Daarom kunnen duizenden clients tegelijk met poort 443 van een server verbinden: elke verbinding heeft een andere bron-IP/bronpoort-combinatie.
- Een luisterende (listening) socket wacht op verbindingen; een established socket is een lopende verbinding.

Voorbeeld: client `192.168.10.20:51514` naar server `203.0.113.10:443`. Een tweede tab van dezelfde client gebruikt bijvoorbeeld bronpoort `51515`.

## Commando's

Het dynamische bereik bekijken.

```cmd safe
netsh int ipv4 show dynamicport tcp
```

```bash safe
cat /proc/sys/net/ipv4/ip_local_port_range
```

Luisterende en actieve sockets bekijken.

```bash safe
ss -tulpn
```

```powershell safe
Get-NetTCPConnection -State Listen | Sort-Object LocalPort | Select-Object LocalAddress, LocalPort, OwningProcess
```

```cmd safe
netstat -ano
```

Proces bij een PID opzoeken op Windows:

```powershell safe
Get-Process -Id 4242
```

(vervang 4242 door de PID uit de netstat-uitvoer).

## Veelvoorkomende fouten

- Een poort onder 1024 gebruiken voor een eigen toepassing zonder te weten dat Linux hiervoor rechten of een capability eist.
- Denken dat "poort 443 open" betekent dat de dienst gezond is: dat zegt alleen dat er een socket luistert.
- Vergeten dat NAT/PAT ook bronpoorten verandert; daardoor ziet de server een andere bronpoort dan de client.
- Poortuitputting: een client of NAT-apparaat dat te veel korte verbindingen opent raakt zijn dynamische poorten kwijt.

## Controle achteraf

Controleer na het starten van een dienst dat deze luistert op het verwachte adres en de verwachte poort (`0.0.0.0` of `::` betekent: alle interfaces, `127.0.0.1` betekent: alleen lokaal).

## Waarschuwingen

> [!LET OP] Het wijzigen van het dynamische poortbereik met `netsh` of sysctl raakt alle toepassingen op de host. Doe dat alleen met een duidelijke reden en gedocumenteerd.
---
id: subnetting-oefenreeks-met-antwoorden
title: Subnetting-oefenreeks met uitgewerkte antwoorden
category: netwerken
subcategory: IP-adressering
description: Tien oefeningen met IPv4-subnetting en VLSM, elk met rekenstappen, netwerkadres, broadcast en hostbereik, zodat je je eigen rekenwerk kunt controleren.
kind: reference
platform: Algemeen
difficulty: gemiddeld
tech: [IPv4, CIDR, VLSM]
tags: [subnetting, oefeningen, cidr, vlsm, netwerkadres, broadcastadres, hostbereik, subnetmasker, blokgrootte, magic number, subnet berekenen, oefenen, ccna, mbo]
wp: [B1-K1-W1, B1-K2-W1]
related: [subnetting-cidr, ip-bereiken-rfc1918-apipa-loopback, supernetting-route-aggregatie-voorbeelden, cisco-vlan-ontwerp-voorbeeld]
status: general
source: RFC 4632 - CIDR | https://www.rfc-editor.org/rfc/rfc4632 | official | niet live gecontroleerd
---
## Doel

Subnetting leer je door te oefenen. Hieronder staan opgaven met antwoorden die je zelf kunt nareken. Maak de opgave eerst zelf, kijk daarna pas naar het antwoord.

## De rekenmethode in vier stappen

1. Bepaal de blokgrootte in de "interessante" octet: 256 min de waarde van die octet in het subnetmasker.
2. Het netwerkadres is het hoogste veelvoud van de blokgrootte dat kleiner of gelijk is aan het hostadres (in die octet).
3. Het broadcastadres is het volgende netwerkadres min 1.
4. Het hostbereik loopt van netwerkadres + 1 tot broadcastadres - 1. Aantal hosts = 2^(hostbits) - 2.

Handige tabel voor het laatste octet:

| Prefix | Masker (4e octet) | Blokgrootte | Hosts per subnet |
|---|---|---|---|
| /24 | 0 | 256 | 254 |
| /25 | 128 | 128 | 126 |
| /26 | 192 | 64 | 62 |
| /27 | 224 | 32 | 30 |
| /28 | 240 | 16 | 14 |
| /29 | 248 | 8 | 6 |
| /30 | 252 | 4 | 2 |

## Oefeningen en antwoorden

**Opgave 1.** Host `192.168.10.77/26`. Geef netwerk, broadcast en hostbereik.
Antwoord: blokgrootte 64. 77 valt in 64 tot 127. Netwerk `192.168.10.64`, broadcast `192.168.10.127`, hosts `.65` tot `.126` (62 hosts). Masker 255.255.255.192.

**Opgave 2.** Host `10.4.19.200/21`.
Antwoord: de eerste 21 bits zijn netwerk, dus masker 255.255.248.0. Blokgrootte in de derde octet is 8. 19 valt in 16 tot 23. Netwerk `10.4.16.0`, broadcast `10.4.23.255`, hosts `10.4.16.1` tot `10.4.23.254` (2^11 - 2 = 2046 hosts).

**Opgave 3.** Host `172.20.130.5/18`.
Antwoord: masker 255.255.192.0, blokgrootte in de derde octet 64. 130 valt in 128 tot 191. Netwerk `172.20.128.0`, broadcast `172.20.191.255`, 2^14 - 2 = 16382 hosts.

**Opgave 4.** Host `192.168.1.100/29`.
Antwoord: blokgrootte 8. 100 valt in 96 tot 103. Netwerk `192.168.1.96`, broadcast `192.168.1.103`, hosts `.97` tot `.102` (6 hosts).

**Opgave 5.** Welk masker heb je minimaal nodig voor 50, 120 en 500 hosts?
Antwoord: 50 hosts: 2^6 - 2 = 62 is genoeg, dus /26. 120 hosts: 2^7 - 2 = 126, dus /25. 500 hosts: 2^9 - 2 = 510, dus /23 (masker 255.255.254.0).

**Opgave 6.** Verdeel `192.168.50.0/24` in vier gelijke subnetten.
Antwoord: vier subnetten vragen 2 extra bits, dus /26: `192.168.50.0/26`, `192.168.50.64/26`, `192.168.50.128/26`, `192.168.50.192/26`.

**Opgave 7.** Zitten `10.1.1.20/25` en `10.1.1.130/25` in hetzelfde subnet?
Antwoord: nee. /25 heeft blokken van 128. 20 valt in 0 tot 127 (netwerk `10.1.1.0`), 130 valt in 128 tot 255 (netwerk `10.1.1.128`).

**Opgave 8.** Wat is het prefix bij masker 255.255.255.224 en hoeveel hosts?
Antwoord: 224 = 11100000, dus 3 extra bits: /27. Blokgrootte 32, 30 hosts.

**Opgave 9 (VLSM).** Verdeel `192.168.100.0/24` voor vier segmenten: A 100 hosts, B 50 hosts, C 20 hosts, D een koppeling met 2 hosts.
Antwoord (grootste eerst): A heeft /25 nodig: `192.168.100.0/25` (0 tot 127). B heeft /26 nodig: `192.168.100.128/26` (128 tot 191). C heeft /27 nodig: `192.168.100.192/27` (192 tot 223). D is een /30: `192.168.100.224/30` (224 tot 227). Rest vanaf `.228` blijft vrij voor uitbreiding.

**Opgave 10.** Is `192.168.5.255/23` een hostadres of een broadcastadres?
Antwoord: /23 heeft blokken van 2 in de derde octet. 5 valt in 4 tot 5. Netwerk `192.168.4.0`, broadcast `192.168.5.255`. Dit is dus het broadcastadres en niet te gebruiken als hostadres. Hostbereik: `192.168.4.1` tot `192.168.5.254` (510 hosts).

## Controle met een tool

Je kunt je antwoorden nalopen met een subnetcalculator, of met Python (alleen lezen):

```python safe
import ipaddress
n = ipaddress.ip_network("192.168.10.77/26", strict=False)
print(n.network_address, n.broadcast_address, n.num_addresses - 2)
```

Verwachte uitvoer:

```text output
192.168.10.64 192.168.10.127 62
```

## Veelvoorkomende fouten

- Netwerk- en broadcastadres meetellen als hosts (vergeet de "min 2").
- De verkeerde octet gebruiken voor de blokgrootte bij prefixen tussen /17 en /24 of /9 en /16.
- Bij VLSM de kleinste netwerken eerst indelen: dan raken blokken niet aligned. Begin met de grootste.
- /31 (point-to-point, RFC 3021) en /32 (host) niet kennen: dit zijn geldige uitzonderingen op de "min 2"-regel.

## Waarschuwingen

> [!LET OP] In de praktijk reserveer je ook adressen voor de gateway en eventuele HSRP/VRRP-adressen, en laat je ruimte voor groei.
---
id: supernetting-route-aggregatie-voorbeelden
title: Supernetting en route-aggregatie: voorbeelden met uitwerking
category: netwerken
subcategory: IP-adressering
description: Hoe je aaneengesloten netwerken samenvoegt tot een samenvattende route, wanneer dat wel en niet kan (uitlijning) en hoe je het prefix bepaalt.
kind: concept
platform: Algemeen
difficulty: gevorderd
tech: [IPv4, CIDR, routing]
tags: [supernetting, route aggregatie, route summarization, samenvatten, cidr, summary route, aggregate, uitlijning, alignment, binair, /22, /21, routeringstabel, overlap]
wp: [B1-K1-W1, B1-K2-W1]
related: [subnetting-cidr, subnetting-oefenreeks-met-antwoorden, cisco-route-summarization, bgp-ospf-rip-routing-concepten]
status: official
source: RFC 4632 - Classless Inter-domain Routing (CIDR) | https://www.rfc-editor.org/rfc/rfc4632 | official | niet live gecontroleerd
---
## Doel

Supernetting (route-aggregatie) vervangt meerdere routes door een enkele samenvattende route met een korter prefix. Dat verkleint routeringstabellen en verbergt interne wijzigingen.

## Wanneer gebruik je dit?

- Je ontwerpt een adresplan en wilt kunnen samenvatten.
- Je configureert een samenvatting (vendor-neutraal; Cisco-specifiek staat in het Cisco-artikel).
- Je controleert of een samenvatting te veel adresruimte omvat.

## Regel

N aaneengesloten netwerken van gelijke grootte kunnen alleen precies worden samengevat als N een macht van 2 is en het eerste netwerk op een grens ligt die een veelvoud is van de totale grootte. Het nieuwe prefix is oud prefix min log2(N).

## Voorbeelden

**Voorbeeld 1.** `192.168.0.0/24` tot en met `192.168.3.0/24`: vier netwerken, 2 bits minder. Derde octet 0 tot 3 is een veelvoud van 4. Samenvatting: `192.168.0.0/22` (netwerk 192.168.0.0, broadcast 192.168.3.255).

**Voorbeeld 2.** `10.1.8.0/24` tot en met `10.1.15.0/24`: acht netwerken, 3 bits minder. 8 is een veelvoud van 8. Samenvatting: `10.1.8.0/21`.

**Voorbeeld 3.** `172.16.4.0/24` tot en met `172.16.7.0/24`: vier netwerken. 4 is een veelvoud van 4. Samenvatting: `172.16.4.0/22`.

**Voorbeeld 4.** `10.0.0.0/25` en `10.0.0.128/25`: twee netwerken, 1 bit minder. Samenvatting: `10.0.0.0/24`.

**Voorbeeld 5 (kan niet precies).** `192.168.1.0/24` en `192.168.2.0/24`: twee netwerken, maar 1 is geen veelvoud van 2. Een samenvatting `192.168.0.0/22` zou ook `192.168.0.0/24` en `192.168.3.0/24` omvatten. Gebruik twee routes of zorg dat die extra netwerken ook via dezelfde hop bereikbaar zijn.

## Binaire methode

Schrijf het derde octet binair uit en zoek het langste gemeenschappelijke begin.

| Netwerk | Derde octet binair |
|---|---|
| 192.168.0.0/24 | 00000000 |
| 192.168.1.0/24 | 00000001 |
| 192.168.2.0/24 | 00000010 |
| 192.168.3.0/24 | 00000011 |

De eerste 6 bits van het derde octet zijn gelijk. Prefix = 16 + 6 = /22.

## Controle met Python

Alleen lezen; `collapse_addresses` voegt netwerken samen waar dat exact kan.

```python safe
import ipaddress
nets = [ipaddress.ip_network(f"192.168.{i}.0/24") for i in range(4)]
print(list(ipaddress.collapse_addresses(nets)))
```

```text output
[IPv4Network('192.168.0.0/22')]
```

## Routering: langste prefix wint

Een router kiest bij overlappende routes altijd de route met het langste overeenkomende prefix. Een specifiekere route (bijvoorbeeld `/24`) wint daarom van de samenvatting (`/22`). Dat kun je gebruiken voor uitzonderingen, maar ook per ongeluk verkeer verkeerd sturen.

## Veelvoorkomende fouten

- Samenvatten over een gat (niet-aaneengesloten) en daardoor verkeer naar niet-bestaande netwerken aantrekken (zwarte gaten).
- Een samenvatting met een prefix dat niet uitlijnt, zoals `192.168.1.0/23`: dat is geen geldig netwerkadres (het zou `192.168.0.0/23` moeten zijn).
- Een statische samenvatting die geen terugvaloptie heeft als een deel van de bereiken uitvalt.

## Controle achteraf

Controleer in de routeringstabel dat de samenvatting aanwezig is, en dat een test naar een adres binnen de samenvatting maar zonder echt netwerk niet in een lus eindigt.

## Waarschuwingen

> [!WAARSCHUWING] Een samenvatting die ruimer is dan wat je bezit, kan verkeer naar andere netwerken wegtrekken. Controleer altijd de omvang van de samenvatting.
---
id: ipv4-adresklassen-historisch
title: IPv4-adresklassen A tot en met E (historisch) en waarom CIDR ze verving
category: netwerken
subcategory: IP-adressering
description: De klassen A, B, C, D en E, hun bereiken en standaardmaskers, waarom classful adressering verdween en wat je er nog van terugziet.
kind: reference
platform: Algemeen
difficulty: beginner
tech: [IPv4, CIDR]
tags: [adresklassen, classful, klasse a, klasse b, klasse c, klasse d, klasse e, standaardmasker, cidr, classless, 127, loopback, multicast, experimenteel, ip-adres, examen]
wp: [B1-K1-W1, B1-K2-W1]
related: [subnetting-cidr, ip-bereiken-rfc1918-apipa-loopback, subnetting-oefenreeks-met-antwoorden, multicast-broadcast-unicast-uitleg]
status: official
source: RFC 791 - Internet Protocol | https://www.rfc-editor.org/rfc/rfc791 | official | niet live gecontroleerd
source: RFC 1519 - CIDR (vervangen door RFC 4632) | https://www.rfc-editor.org/rfc/rfc1519 | official | niet live gecontroleerd
---
## Doel

Oorspronkelijk (classful adressering) bepaalden de eerste bits van een IPv4-adres de klasse en daarmee de grootte van het netwerk. Sinds de invoering van CIDR (classless inter-domain routing, begin jaren negentig) is de klasse niet meer bepalend voor routering. De termen komen nog voor in cursussen, oude documentatie en in standaardmaskers.

## Klassen

| Klasse | Eerste bits | Eerste octet | Standaardmasker | Netwerken | Hosts per netwerk |
|---|---|---|---|---|---|
| A | 0 | 0 - 127 | 255.0.0.0 (/8) | 128 (0 en 127 gereserveerd) | 16.777.214 |
| B | 10 | 128 - 191 | 255.255.0.0 (/16) | 16.384 | 65.534 |
| C | 110 | 192 - 223 | 255.255.255.0 (/24) | 2.097.152 | 254 |
| D | 1110 | 224 - 239 | n.v.t. | multicast | n.v.t. |
| E | 1111 | 240 - 255 | n.v.t. | gereserveerd/experimenteel | n.v.t. |

Details:

- In klasse A is `0.0.0.0/8` "dit netwerk" en `127.0.0.0/8` de loopback. Gebruikbare netwerken lopen daarom van 1 tot 126.
- Het adres `255.255.255.255` valt in klasse E maar is het beperkte broadcastadres.
- De private bereiken uit RFC 1918 zijn één klasse-A-netwerk (10.0.0.0/8), 16 klasse-B-netwerken (172.16.0.0/12) en 256 klasse-C-netwerken (192.168.0.0/16).

## Het eerste octet herkennen

Een snelle toets: in het eerste octet kijk je naar de hoogste bits.

| Voorbeeld | Binair eerste octet | Klasse |
|---|---|---|
| 10.1.2.3 | 00001010 | A |
| 172.16.5.9 | 10101100 | B |
| 192.168.1.1 | 11000000 | C |
| 224.0.0.251 | 11100000 | D |

## Waarom verdween het systeem?

1. Verspilling: een organisatie met 300 hosts paste niet in een C (254) en kreeg een B (65.534), waarvan het grootste deel ongebruikt bleef.
2. Groei van de routeringstabellen van het internet.
3. Uitputting van adresruimte.

CIDR gebruikt een prefixlengte (`/22`) los van de klasse, waardoor je blokken op maat kunt maken en samenvatten.

## Wat je er nu nog van ziet

- Windows en andere systemen kunnen bij handmatig invullen van alleen een IP-adres een standaardmasker voorstellen op basis van de klasse. Controleer altijd het masker zelf.
- Sommige oude protocollen (zoals RIPv1) en leermateriaal gaan nog uit van klasse-A/B/C.
- Klasse D (224.0.0.0/4) is nog actueel als multicastbereik.

## Veelvoorkomende fouten

- Een adres met 192.x een /24-netwerk noemen terwijl het met CIDR een ander prefix kan hebben.
- Denken dat 172.x altijd klasse B met een /16-masker is; het privébereik is 172.16.0.0/12.
- Het gebruik van een klasse-masker als standaard aannemen in een moderne omgeving.

## Controle achteraf

Controleer van elk adres in een ontwerp het prefix expliciet (`/24`, `/22`) en neem geen klasse als gegeven aan.

## Waarschuwingen

> [!INFO] Gebruik de klasse alleen voor examenvragen of het lezen van oude documentatie, niet voor het ontwerpen van nieuwe netwerken.
---
id: special-use-ipv4-adressen-overzicht
title: Special-use IPv4-adressen: documentatie-, test- en gereserveerde bereiken
category: netwerken
subcategory: IP-adressering
description: Overzicht van de IANA special-purpose IPv4-bereiken buiten RFC 1918 (this-network, documentatie, benchmarking, multicast, gereserveerd) en wat je ermee doet in documentatie en filters.
kind: reference
platform: Algemeen
difficulty: gemiddeld
tech: [IPv4, IANA, RFC 6890]
tags: [special-use, rfc 6890, rfc 5737, iana, test-net, documentatie-adressen, 192.0.2.0, 198.51.100.0, 203.0.113.0, benchmarking, 198.18.0.0, bogon, martian, 0.0.0.0, 255.255.255.255, link-local, multicast, gereserveerd]
wp: [B1-K1-W1, B1-K2-W1]
related: [ip-bereiken-rfc1918-apipa-loopback, cgnat-shared-address-space-100-64, ipv4-anti-spoofing-ingress-filtering, ipv4-adresklassen-historisch]
status: official
source: IANA IPv4 Special-Purpose Address Registry | https://www.iana.org/assignments/iana-ipv4-special-registry/ | official | niet live gecontroleerd
source: RFC 5737 - IPv4 Address Blocks Reserved for Documentation | https://www.rfc-editor.org/rfc/rfc5737 | official | niet live gecontroleerd
source: RFC 6890 - Special-Purpose IP Address Registries | https://www.rfc-editor.org/rfc/rfc6890 | official | niet live gecontroleerd
---
## Doel

Naast de bekende private bereiken (RFC 1918), loopback en APIPA bestaan meer speciale IPv4-blokken. Je moet ze kennen om documentatie veilig te schrijven, bogon-filters te begrijpen en te herkennen waarom een adres nooit op het publieke internet hoort te verschijnen.

## Overzicht

| Bereik | Naam | Gebruik |
|---|---|---|
| 0.0.0.0/8 | This network | "dit netwerk"; 0.0.0.0 betekent "onbekend" of "alle interfaces" |
| 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 | Privé (RFC 1918) | intern gebruik |
| 100.64.0.0/10 | Shared Address Space | carrier-grade NAT |
| 127.0.0.0/8 | Loopback | de eigen host |
| 169.254.0.0/16 | Link-local | APIPA / zonder DHCP |
| 192.0.0.0/24 | IETF protocol assignments | gereserveerd voor protocollen |
| 192.0.2.0/24 | TEST-NET-1 | documentatie en voorbeelden |
| 198.51.100.0/24 | TEST-NET-2 | documentatie en voorbeelden |
| 203.0.113.0/24 | TEST-NET-3 | documentatie en voorbeelden |
| 198.18.0.0/15 | Benchmarking | testen van netwerkapparatuur |
| 224.0.0.0/4 | Multicast | groepsverkeer |
| 240.0.0.0/4 | Gereserveerd (klasse E) | toekomstig gebruik, niet routeerbaar |
| 255.255.255.255/32 | Limited broadcast | broadcast op het lokale segment |

> [!INFO] De 192.88.99.0/24-reeks (6to4-relay-anycast) is verouderd. Gebruik hem niet meer.

## Wanneer gebruik je dit?

- Je schrijft documentatie, scripts of trainingsmateriaal: gebruik `192.0.2.x`, `198.51.100.x` of `203.0.113.x` en geen echte publieke adressen.
- Je configureert bogon-filtering of ingress-filters op een rand van het netwerk.
- Je ziet een onverwacht adres in een log en wilt weten wat het is.

## Praktisch gebruik

- De voorbeeldbereiken in dit kennisbank (zoals `192.0.2.10`) zijn bewust documentatieadressen: ze verwijzen niet naar echte systemen.
- Een adres uit 198.18.0.0/15 verwacht je alleen in testopstellingen; op internet hoort het niet.
- `0.0.0.0` in een luisterende socket betekent "alle IPv4-interfaces". Als bronadres in een DHCP-DISCOVER is het "ik heb nog geen adres".

## Commando's

Zoek in de eigen interface- en routeringsinformatie of er speciale adressen in gebruik zijn.

```bash safe
ip -4 addr show
ip -4 route show
```

```powershell safe
Get-NetIPAddress -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, PrefixLength
```

Een log van een firewall of reverse proxy doorzoeken op een bereik (voorbeeld met grep op een bestand):

```bash safe
grep -E ' (169\.254|198\.1[89]|192\.0\.2)\.' /var/log/voorbeeld.log
```

## Veelvoorkomende fouten

- Een echt publiek adres gebruiken in voorbeelden of testconfiguraties en zo mogelijk verkeer naar een onbekende derde sturen.
- Een adres uit 100.64.0.0/10 als "privé" behandelen en overlap veroorzaken met een carrier-NAT of VPN.
- 169.254.x.x zien en denken dat het netwerk werkt: dat is meestal een mislukte DHCP.
- Klasse-E-adressen (240/4) in een LAN gebruiken: veel besturingssystemen en routers accepteren ze niet.

## Controle achteraf

Controleer dat je firewall- of ACL-regels bogon-bereiken aan de buitenkant blokkeren en dat interne documentatie alleen TEST-NET-adressen toont.

## Waarschuwingen

> [!LET OP] Een registry verandert na verloop van tijd. Controleer de actuele IANA-lijst voordat je filters op basis van dit overzicht uitrolt.
---
id: cgnat-shared-address-space-100-64
title: CGNAT en het adresbereik 100.64.0.0/10 herkennen
category: netwerken
subcategory: IP-adressering
description: Wat carrier-grade NAT is, hoe je aan een WAN-adres uit 100.64.0.0/10 ziet dat je achter CGNAT zit en wat dat betekent voor port forwarding, VPN en servers.
kind: troubleshooting
platform: Windows, Linux, routers
difficulty: gemiddeld
tech: [NAT, CGNAT, IPv4, IPv6]
tags: [cgnat, cg-nat, carrier grade nat, 100.64.0.0/10, shared address space, rfc 6598, nat444, port forwarding werkt niet, ds-lite, provider nat, dubbel nat, wan-ip, publiek ip, ipv6]
wp: [B1-K1-W1, B1-K2-W2]
related: [ip-bereiken-rfc1918-apipa-loopback, special-use-ipv4-adressen-overzicht, arp-nat-pat-uitleg, nat-pat-poortuitputting-diagnose]
status: official
source: RFC 6598 - IANA-Reserved IPv4 Prefix for Shared Address Space | https://www.rfc-editor.org/rfc/rfc6598 | official | niet live gecontroleerd
---
## Doel

Door de schaarste aan IPv4-adressen geven sommige providers klanten geen publiek IPv4-adres maar een adres uit het gedeelde bereik `100.64.0.0/10` (100.64.0.0 tot en met 100.127.255.255, ruim 4 miljoen adressen). Het adres wordt in de provider-infrastructuur nogmaals vertaald (CGNAT). Hierdoor werken inkomende verbindingen niet zonder meer.

## Wanneer gebruik je dit?

- Port forwarding op de router werkt niet, ook niet met de juiste regels.
- Een server thuis of op een klein kantoor is niet van buiten bereikbaar.
- Het WAN-adres in de routerpagina verschilt van het publieke adres dat een "wat is mijn IP"-dienst toont.
- Je kiest een VPN-ontwerp waarvoor een inkomende poort nodig is.

## Herkennen

1. Open de statuspagina van je router en noteer het WAN-/internetadres.
2. Valt dat adres in `100.64.0.0/10`, dan zit je achter CGNAT. Valt het in 10.x, 172.16-31.x of 192.168.x, dan zit je achter een andere NAT (bijvoorbeeld een modem in routermodus: dubbel NAT).
3. Vergelijk het WAN-adres met het publieke adres dat een externe webdienst toont. Zijn ze verschillend, dan staat er een NAT tussen.
4. Controleer het pad: de eerste hops van een traceroute naar buiten laten vaak adressen uit 100.64.0.0/10 zien.

```cmd safe
tracert -d -h 6 192.0.2.10
```

```bash safe
traceroute -n -m 6 192.0.2.10
```

Het voorbeeldadres `192.0.2.10` is een documentatieadres: gebruik een eigen bestemming die je mag testen.

> [!INFO] Een adres in 100.64.0.0/10 is niet hetzelfde als een privé-adres. Het is bedoeld voor de koppeling tussen klant en provider-NAT. Het hoort niet op een klant-LAN of in een eigen VPN omdat dat tot overlap kan leiden.

## Gevolgen

| Situatie | Gevolg |
|---|---|
| Inkomende verbindingen (servers, port forwarding) | werken niet zonder provider-medewerking |
| Uitgaand verkeer | werkt normaal |
| Meerdere klanten delen één publiek IP | reputatie en blokkades kunnen invloed hebben op alle klanten |
| Peer-to-peer en sommige VoIP | extra moeite door dubbele vertaling |

## Oplossingen

1. Vraag de provider om een publiek IPv4-adres (soms optioneel of tegen betaling).
2. Gebruik IPv6 als het netwerk dat biedt, mits de bereikbaarheid beveiligd is met firewallregels.
3. Laat een client een verbinding naar buiten opzetten, bijvoorbeeld naar een VPS of een relaydienst (reverse tunnel of VPN met uitgaande verbinding).
4. Gebruik een dienst die niet op inkomende poorten rekent, zoals een uitgaande tunnelverbinding.

## Veelvoorkomende fouten

- Uren port forwarding-regels aanpassen terwijl het WAN-adres al in 100.64.0.0/10 valt.
- Het bereik 100.64.0.0/10 als LAN gebruiken in combinatie met een VPN dat dezelfde reeks gebruikt.
- Bij een thuisserver direct een poort openzetten zonder firewall zodra een publiek adres beschikbaar komt.

## Controle achteraf

Controleer na een oplossing met een externe test (van buiten je netwerk, bijvoorbeeld via mobiel verkeer) dat de poort bereikbaar is en dat het WAN-adres niet meer in 100.64.0.0/10 valt.

## Waarschuwingen

> [!WAARSCHUWING] Zet bij een publiek IPv4- of IPv6-adres alleen noodzakelijke poorten open en gebruik sterke authenticatie en updates; een open dienst wordt snel gescand.
---
id: multicast-broadcast-unicast-uitleg
title: Unicast, broadcast, multicast en anycast: verschillen en adressen
category: netwerken
subcategory: IP en ICMP
description: Vier verzendmethoden uitgelegd met IPv4/IPv6-adressen, de bijbehorende MAC-adressen (ff:ff:..., 01:00:5e, 33:33) en voorbeelden uit de praktijk.
kind: concept
platform: Algemeen
difficulty: gemiddeld
tech: [IPv4, IPv6, Ethernet]
tags: [unicast, broadcast, multicast, anycast, 224.0.0.1, 224.0.0.251, 239.255.255.250, 255.255.255.255, ff02::1, 01:00:5e, 33:33, mdns, ssdp, igmp, mld, broadcastdomein, directed broadcast]
wp: [B1-K1-W1, B1-K2-W1]
related: [multicast-igmp-snooping-querier, pim-sparse-mode-multicast-routing, ethernet-frame-mac-adres-oui, ipv4-adresklassen-historisch, ipv6-adrestypen-scopes-overzicht]
status: official
source: RFC 1112 - Host Extensions for IP Multicasting | https://www.rfc-editor.org/rfc/rfc1112 | official | niet live gecontroleerd
source: RFC 4291 - IPv6 Addressing Architecture | https://www.rfc-editor.org/rfc/rfc4291 | official | niet live gecontroleerd
---
## Doel

Hoeveel ontvangers een pakket heeft, bepaalt de verzendmethode. Dit artikel zet unicast, broadcast, multicast en anycast naast elkaar en laat zien welke adressen daarbij horen.

## Overzicht

| Methode | Ontvangers | IPv4 | IPv6 | Doel-MAC |
|---|---|---|---|---|
| Unicast | een host | gewoon hostadres | gewoon hostadres | MAC van de ontvanger |
| Broadcast | alle hosts in het broadcastdomein | 255.255.255.255 of het subnet-broadcastadres | bestaat niet | ff:ff:ff:ff:ff:ff |
| Multicast | een groep geïnteresseerden | 224.0.0.0/4 | ff00::/8 | 01:00:5e:xx:xx:xx (IPv4), 33:33:xx:xx:xx:xx (IPv6) |
| Anycast | de "dichtstbijzijnde" van meerdere servers met hetzelfde adres | zelfde adres op meerdere locaties | idem | afhankelijk van routering |

## Broadcast

- Beperkt broadcast `255.255.255.255` blijft binnen het eigen segment; routers sturen het niet door.
- Gerichte broadcast gebruikt het hoogste adres van een subnet, bijvoorbeeld `192.168.10.255` in `192.168.10.0/24`.
- Voorbeelden: ARP-verzoek, DHCP-DISCOVER.
- Een broadcastdomein loopt tot de dichtstbijzijnde router (of VLAN-grens). Te grote domeinen geven veel ruis.

## Multicast

Een IPv4-multicastadres wordt omgezet naar een MAC-adres door de laatste 23 bits van het IP-adres achter het voorvoegsel `01:00:5e` te zetten.

| Groep | Betekenis | MAC |
|---|---|---|
| 224.0.0.1 | alle hosts op het segment | 01:00:5e:00:00:01 |
| 224.0.0.2 | alle routers op het segment | 01:00:5e:00:00:02 |
| 224.0.0.251 | mDNS | 01:00:5e:00:00:fb |
| 239.255.255.250 | SSDP/UPnP | 01:00:5e:7f:ff:fa |

Omdat slechts 23 van de 28 groepsbits worden gebruikt, delen 32 IP-groepen hetzelfde MAC-adres. Bereik 224.0.0.0/24 is link-local en wordt nooit door routers doorgestuurd.

Bij IPv6 worden de laatste 32 bits achter `33:33` gezet: `ff02::1` (alle nodes) wordt `33:33:00:00:00:01`.

> [!INFO] Hosts melden lidmaatschap van een groep via IGMP (IPv4) of MLD (IPv6). Switches gebruiken IGMP-snooping om multicast alleen naar interessante poorten te sturen. Zonder snooping gedraagt multicast zich als broadcast.

## Anycast

Meerdere servers delen hetzelfde adres. Routering stuurt het verkeer naar de dichtstbijzijnde. Het wordt veel gebruikt voor publieke DNS-resolvers en rootservers. Voor TCP-diensten moet de ontwerper rekening houden met routewisselingen halverwege een sessie.

## Commando's

Groepslidmaatschappen van een Linux-host bekijken.

```bash safe
ip maddr show
```

Multicast- en broadcastverkeer in een capture filteren (Wireshark display filters):

```text safe
eth.dst == ff:ff:ff:ff:ff:ff
eth.ig == 1
ip.dst >= 224.0.0.0 && ip.dst <= 239.255.255.255
```

Windows: multicastgroepen van de host.

```cmd safe
netsh interface ip show joins
```

## Veelvoorkomende fouten

- Denken dat IPv6 broadcast heeft; vervangen door multicast (bijvoorbeeld `ff02::1`).
- Een multicasttoepassing testen over een routeerde verbinding zonder PIM of IGMP-proxy.
- Het subnet-broadcastadres als hostadres configureren (zie ook de subnetting-oefenreeks).

## Controle achteraf

Controleer in Wireshark dat het doel-MAC-adres bij de verwachte verzendmethode past: unicast, `01:00:5e:...`, `33:33:...` of `ff:ff:ff:ff:ff:ff`.

## Waarschuwingen

> [!LET OP] Een broadcaststorm of ongecontroleerd multicastverkeer kan een heel VLAN verzadigen. Gebruik storm control en IGMP-snooping waar beschikbaar.
---
id: ipv6-adrestypen-scopes-overzicht
title: IPv6-adrestypen en scopes: link-local, ULA, global en multicast
category: netwerken
subcategory: IPv6
description: Overzicht van de IPv6-adresbereiken (fe80::/10, fc00::/7, 2000::/3, ff00::/8, documentatie), de scope van multicast en het gebruik van zone-ID's bij link-local adressen.
kind: reference
platform: Windows, Linux
difficulty: gemiddeld
tech: [IPv6]
tags: [ipv6, link-local, fe80, ula, unique local, fd00, global unicast, 2000::/3, multicast, ff02::1, ff02::2, documentatie, 2001:db8, loopback, ::1, zone id, scope, prefixlengte, /64, /48, /56, /128]
wp: [B1-K1-W1, B1-K2-W1]
related: [ipv6-basis, ipv6-subnetting-slaac-dhcpv6, ipv6-adresplan-prefix-ontwerp, multicast-broadcast-unicast-uitleg]
status: official
source: RFC 4291 - IP Version 6 Addressing Architecture | https://www.rfc-editor.org/rfc/rfc4291 | official | niet live gecontroleerd
source: IANA IPv6 Special-Purpose Address Registry | https://www.iana.org/assignments/iana-ipv6-special-registry/ | official | niet live gecontroleerd
---
## Doel

IPv6 kent geen klassen en geen broadcast, maar wel verschillende adrestypen met elk een eigen bereik en scope. Elke interface heeft meestal meerdere IPv6-adressen tegelijk.

## Overzicht

| Bereik | Type | Opmerking |
|---|---|---|
| ::1/128 | Loopback | gelijk aan 127.0.0.1 |
| ::/128 | Unspecified | "geen adres"; gebruikt als bron bij duplicate address detection |
| fe80::/10 | Link-local | geldig op één link; automatisch op elke interface |
| fc00::/7 | Unique local (ULA) | intern; in de praktijk `fd00::/8` (lokaal gegenereerd) |
| 2000::/3 | Global unicast | routeerbaar op internet |
| ff00::/8 | Multicast | zie scopes hieronder |
| 2001:db8::/32 | Documentatie | gebruik in voorbeelden |
| ::ffff:0:0/96 | IPv4-mapped | adresvorm voor IPv4 in IPv6-sockets |
| 64:ff9b::/96 | NAT64-prefix (well-known) | vertaling naar IPv4 |

## Multicast-scopes

Het vierde teken in een multicastadres (`ff0X::`) is de scope.

| Prefix | Scope |
|---|---|
| ff01:: | interface-local |
| ff02:: | link-local |
| ff05:: | site-local |
| ff0e:: | global |

Bekende groepen: `ff02::1` (alle nodes), `ff02::2` (alle routers), `ff02::1:ffXX:XXXX` (solicited-node, gebruikt door Neighbor Discovery; XX:XXXX zijn de laatste 24 bits van het unicastadres).

## Prefixlengtes in de praktijk

| Prefix | Gebruik |
|---|---|
| /128 | één host |
| /64 | standaard voor een LAN (vereist voor SLAAC) |
| /56 | veel kleine bedrijven of huishoudens (providerafhankelijk) |
| /48 | typisch een site of organisatie |

> [!INFO] Gebruik voor LAN-segmenten altijd /64, ook als er maar twee hosts zijn. Kleinere prefixen breken SLAAC en meerdere functies. Voor point-to-point routerlinks wordt soms /127 gebruikt (RFC 6164).

## Link-local en zone-ID

Een link-local adres is alleen zinvol met een interface erbij omdat dezelfde `fe80::`-prefix op elke interface voorkomt. Daarom voeg je een zone-ID toe: `%interface`.

```bash safe
ping -6 fe80::1%eth0
```

```cmd safe
ping fe80::1%12
```

Op Windows is het getal de interface-index (zie `netsh interface ipv6 show interface` of `ipconfig`, waar de zone-ID achter het adres staat). Op Linux is het de interfacenaam.

## Adressen bekijken

```bash safe
ip -6 addr show
```

```powershell safe
Get-NetIPAddress -AddressFamily IPv6 | Select-Object InterfaceAlias, IPAddress, PrefixLength, PrefixOrigin, SuffixOrigin
```

## Veelvoorkomende fouten

- Een link-local adres zonder zone-ID pingen en een foutmelding krijgen.
- Een LAN met een /112 of /120 inrichten (SLAAC werkt dan niet).
- ULA en global adressen mixen zonder duidelijke bronadresselectie.
- Hardcoded IPv6-adressen in documentatie: gebruik het documentatiebereik `2001:db8::/32`.

## Controle achteraf

Controleer dat elke interface een link-local adres heeft en dat een global of ULA-adres alleen aanwezig is met de verwachte prefix en prefixlengte.

## Waarschuwingen

> [!LET OP] Een global unicast-adres is rechtstreeks bereikbaar. Zonder een stateful firewall staan lokale diensten dan open voor internet.
---
id: ipv6-privacy-extensions-eui64
title: IPv6-interface-ID: EUI-64, privacy extensions en stabiele adressen
category: netwerken
subcategory: IPv6
description: Hoe SLAAC het onderste deel van een IPv6-adres kiest (EUI-64, tijdelijke adressen met privacy extensions, stabiele ondoorzichtige ID's) en hoe je dit controleert en uitlegt.
kind: concept
platform: Windows, Linux
difficulty: gevorderd
tech: [IPv6, SLAAC]
tags: [ipv6, slaac, eui-64, privacy extensions, rfc 4941, rfc 7217, tijdelijk adres, temporary address, stable privacy, interface identifier, interface-id, use_tempaddr, randomizeidentifiers, preferred lifetime, valid lifetime]
wp: [B1-K1-W1, B1-K2-W1]
related: [ipv6-subnetting-slaac-dhcpv6, ipv6-adrestypen-scopes-overzicht, ethernet-frame-mac-adres-oui, ipv6-router-advertisement-nd-diagnose]
status: official
source: RFC 4941 - Privacy Extensions for Stateless Address Autoconfiguration in IPv6 | https://www.rfc-editor.org/rfc/rfc4941 | official | niet live gecontroleerd
source: RFC 7217 - A Method for Generating Semantically Opaque Interface Identifiers | https://www.rfc-editor.org/rfc/rfc7217 | official | niet live gecontroleerd
---
## Doel

Bij SLAAC maakt een host zelf een IPv6-adres: de /64-prefix komt uit de Router Advertisement, de laatste 64 bits (interface-ID) kiest de host. Er zijn drie gangbare methoden.

## Methoden

| Methode | Werking | Eigenschap |
|---|---|---|
| EUI-64 | afgeleid van het MAC-adres | voorspelbaar en volgt de netwerkkaart door verschillende netwerken |
| Stable privacy (RFC 7217) | afgeleid van prefix, interface en geheime sleutel | stabiel binnen een netwerk, verschilt per netwerk |
| Temporary (RFC 4941) | willekeurig en wisselt na tijd | voorkomt tracking; gebruikt voor uitgaande verbindingen |

## EUI-64 uitgewerkt

Neem MAC `00:1a:2b:3c:4d:5e`.

1. Splits in twee helften: `00:1a:2b` en `3c:4d:5e`.
2. Voeg `ff:fe` in het midden in: `00:1a:2b:ff:fe:3c:4d:5e`.
3. Draai het U/L-bit om (tweede bit van de eerste byte): `00` wordt `02`.
4. Resultaat: `021a:2bff:fe3c:4d5e`.

Met prefix `2001:db8:10:20::/64` wordt het adres `2001:db8:10:20:21a:2bff:fe3c:4d5e` (leidende nul weggelaten; alleen een voorbeeld met een documentatieprefix).

> [!INFO] Aan `ff:fe` in het midden van een interface-ID herken je een EUI-64-adres, en daarmee het onderliggende MAC-adres. Moderne systemen gebruiken dit standaard niet meer voor globale adressen.

## Temporary addresses

Met privacy extensions heeft een host meestal twee globale adressen: een stabiel adres (voor inkomend verkeer) en een of meer tijdelijke adressen (voor uitgaand verkeer). Een tijdelijk adres heeft een beperkte levensduur (preferred en valid lifetime) en wordt na afloop vervangen.

## Commando's

Linux: adressen met levensduur zien. Tijdelijke adressen hebben de vlag `temporary`.

```bash safe
ip -6 addr show scope global
```

Linux: instelling bekijken. Waarden: 0 uit, 1 aan (tijdelijk naast stabiel), 2 aan en voorkeur voor tijdelijk.

```bash safe
sysctl net.ipv6.conf.all.use_tempaddr
```

Windows: een tijdelijk adres toont `ipconfig` als "Temporary IPv6 Address".

```cmd safe
ipconfig
```

```powershell safe
Get-NetIPAddress -AddressFamily IPv6 | Select-Object InterfaceAlias, IPAddress, PrefixOrigin, SuffixOrigin, AddressState
```

Windows: de instellingen voor privacy extensions bekijken.

```cmd safe
netsh interface ipv6 show privacy
```

> [!VERIFIEER] Controleer de exacte netsh-opties (`show privacy`, `set privacy`, `set global randomizeidentifiers`) op de gebruikte Windows-versie voordat je ze wijzigt; niet live gecontroleerd.

## Gevolgen voor beheer

- In logs en firewalls ziet een client wisselende bronadressen. Filter op prefix (/64) in plaats van een enkel adres.
- Voor inkomende verbindingen naar een server wil je een stabiel adres of een DNS-naam met vaste AAAA.
- Voor traceerbaarheid in bedrijfsnetwerken wordt vaak DHCPv6 of een neighbor-tabel gelogd in plaats van adressen te koppelen aan vaste MAC-adressen.

## Veelvoorkomende fouten

- Een firewallregel op één tijdelijk adres baseren; het adres verandert.
- Aannemen dat privacy extensions het apparaat volledig anoniem maken; de prefix blijft zichtbaar.
- Het MAC-adres uit een interface-ID aflezen op een systeem dat stable-privacy gebruikt: dat lukt niet.

## Controle achteraf

Controleer dat een server dat een vast adres moet hebben een stabiel (statisch of DHCPv6) adres heeft en dat clients tijdelijke adressen naar wens wel of niet gebruiken.

## Waarschuwingen

> [!LET OP] Wijzig privacy-instellingen niet zonder het beleid te kennen; logging, beveiligingsmonitoring en privacywetgeving kunnen invloed hebben op de juiste keuze.
---
id: ipv6-commandos-windows-linux
title: IPv6-commando's voor Windows en Linux: ping -6, ip -6, Test-NetConnection
category: netwerken
subcategory: IPv6
description: Praktisch overzicht van commando's om IPv6-adressen, routes, buren en bereikbaarheid te controleren op Windows en Linux, inclusief DNS (AAAA) en poorttests.
kind: command
platform: Windows 10/11, Linux
difficulty: gemiddeld
tech: [IPv6, PowerShell, iproute2]
tags: [ipv6, ping -6, ip -6, test-netconnection, get-netipaddress, get-netroute, get-netneighbor, tracert -6, traceroute -6, resolve-dnsname, aaaa, curl -6, ss -6, netsh interface ipv6, zone id]
wp: [B1-K1-W1, B1-K2-W1, B1-K2-W2]
related: [ipv6-basis, ipv6-adrestypen-scopes-overzicht, test-netconnection, nslookup-dig, ping-tracert-pathping-traceroute, nd-versus-arp-neighbor-discovery]
status: official
source: Microsoft Learn - Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | niet live gecontroleerd
source: Linux ip(8) manpage | https://man7.org/linux/man-pages/man8/ip.8.html | official | niet live gecontroleerd
---
## Doel

Snel vaststellen of IPv6 op een host werkt: adres, route, buren, DNS (AAAA) en bereikbaarheid. De commando's zijn alleen lezend, tenzij anders aangegeven.

## Wanneer gebruik je dit?

- Een dienst werkt via IPv4 maar niet via IPv6 (of andersom).
- Je wilt vaststellen waarom een client een bepaald adres kiest.
- Je moet IPv6 documenteren of testen na een wijziging.

## Adressen en routes

```bash safe
ip -6 addr show
ip -6 route show
ip -6 neigh show
```

```powershell safe
Get-NetIPAddress -AddressFamily IPv6
Get-NetRoute -AddressFamily IPv6 | Where-Object DestinationPrefix -eq '::/0'
Get-NetNeighbor -AddressFamily IPv6
```

```cmd safe
netsh interface ipv6 show neighbors
```

Een standaardroute naar `::/0` via een `fe80::`-adres van de router is normaal; de router gebruikt zijn link-local adres als next hop.

## DNS (AAAA)

```powershell safe
Resolve-DnsName example.com -Type AAAA
```

```bash safe
dig AAAA example.com +short
```

## Bereikbaarheid

```cmd safe
ping -6 example.com
tracert -6 example.com
```

```bash safe
ping -6 -c 4 example.com
traceroute -6 -n example.com
```

Poort testen via IPv6 (TCP). `Test-NetConnection` kiest zelf een adres van de naam; een IPv6-literal dwingt IPv6 af.

```powershell safe
Test-NetConnection -ComputerName 2001:db8::10 -Port 443
```

HTTP(S) via IPv6 afdwingen met curl; `-6` kiest IPv6 en `-I` toont alleen headers.

```bash safe
curl -6 -I https://example.com
```

Luisterende IPv6-sockets op Linux:

```bash safe
ss -6 -tln
```

## Verwachte uitvoer (voorbeeld)

```text output
2: eth0    UP    fe80::21a:2bff:fe3c:4d5e/64
2: eth0    UP    2001:db8:10:20::50/64
default via fe80::1 dev eth0 proto ra metric 1024
```

> [!INFO] De uitvoer is opgebouwd en niet van een echt systeem; adressen komen uit het documentatiebereik.

## Veelvoorkomende fouten

- `ping` zonder `-6` op een naam die zowel A als AAAA heeft: het OS kiest zelf.
- Een link-local adres zonder `%zone` gebruiken.
- Een firewall blokkeert ICMPv6 en dan lijkt IPv6 "kapot": controleer Neighbor Discovery en Packet Too Big.
- Een AAAA-record dat verwijst naar een server zonder IPv6-listener: clients wachten op een time-out voordat ze terugvallen op IPv4.

## Controle achteraf

Controleer na een wijziging dat de host een standaardroute heeft, dat de router in de neighbor-tabel REACHABLE of STALE (niet FAILED/INCOMPLETE) is en dat zowel ping als een TCP-poorttest slagen.

## Waarschuwingen

> [!LET OP] Een IPv6-test vanaf een host die een global adres heeft, toont aan dat de host van buiten bereikbaar kan zijn. Controleer de firewall voordat je diensten via IPv6 bereikbaar maakt.
---
id: nd-versus-arp-neighbor-discovery
title: Neighbor Discovery (IPv6) versus ARP (IPv4): werking en verschillen
category: netwerken
subcategory: IPv6
description: Hoe IPv4 met ARP en IPv6 met Neighbor Discovery het MAC-adres van een buur vinden, welke berichten en cachestatussen erbij horen en hoe je ze uitleest.
kind: concept
platform: Windows, Linux
difficulty: gemiddeld
tech: [ARP, NDP, ICMPv6]
tags: [nd, ndp, neighbor discovery, arp, neighbor solicitation, neighbor advertisement, solicited-node multicast, dad, duplicate address detection, reachable, stale, delay, probe, incomplete, failed, get-netneighbor, ip neigh, icmpv6 135, icmpv6 136]
wp: [B1-K1-W1, B1-K2-W1]
related: [arp-route-ip-neigh, arp-nat-pat-uitleg, ipv6-router-advertisement-nd-diagnose, ipv6-ra-guard-beheer, multicast-broadcast-unicast-uitleg]
status: official
source: RFC 4861 - Neighbor Discovery for IP version 6 | https://www.rfc-editor.org/rfc/rfc4861 | official | niet live gecontroleerd
source: RFC 826 - An Ethernet Address Resolution Protocol | https://www.rfc-editor.org/rfc/rfc826 | official | niet live gecontroleerd
---
## Doel

Om een pakket in een Ethernet-frame te verpakken moet een host het MAC-adres van de volgende hop weten. IPv4 doet dat met ARP (broadcast). IPv6 gebruikt Neighbor Discovery (ND), onderdeel van ICMPv6 en met multicast in plaats van broadcast.

## Vergelijking

| Onderwerp | IPv4 (ARP) | IPv6 (ND) |
|---|---|---|
| Protocol | eigen EtherType 0x0806 | ICMPv6 (IPv6 next header 58) |
| Adres opvragen | ARP Request (broadcast) | Neighbor Solicitation, ICMPv6 type 135 (naar solicited-node multicast) |
| Antwoord | ARP Reply (unicast) | Neighbor Advertisement, ICMPv6 type 136 |
| Doel-MAC van vraag | ff:ff:ff:ff:ff:ff | 33:33:ff:xx:xx:xx |
| Router vinden | handmatig of DHCP | Router Solicitation (133) en Router Advertisement (134) |
| Adresconflict | Gratuitous ARP / ARP probe | Duplicate Address Detection met een NS |
| Cache | ARP-cache | neighbor cache met statusmachine |

Het solicited-node-multicastadres is `ff02::1:ff` plus de laatste 24 bits van het gezochte adres. Alleen hosts met dezelfde laatste 24 bits luisteren mee, waardoor andere hosts niet worden gestoord (anders dan bij een ARP-broadcast).

## Neighbor cache - statussen

| Status | Betekenis |
|---|---|
| INCOMPLETE | oplossing loopt, nog geen antwoord |
| REACHABLE | recent bevestigd bereikbaar |
| STALE | niet recent bevestigd; wordt gebruikt maar bij gebruik gecontroleerd |
| DELAY / PROBE | bevestiging wordt gestuurd |
| FAILED (Linux) / Unreachable (Windows) | geen antwoord ontvangen |

Linux toont ook PERMANENT (statisch) en NOARP. Windows gebruikt dezelfde idee met namen als Unreachable, Incomplete, Probe, Delay, Stale, Reachable en Permanent.

## Commando's

```bash safe
ip neigh show
ip -6 neigh show
```

```powershell safe
Get-NetNeighbor -AddressFamily IPv6 | Select-Object InterfaceAlias, IPAddress, LinkLayerAddress, State
Get-NetNeighbor -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, LinkLayerAddress, State
```

```cmd safe
arp -a
netsh interface ipv6 show neighbors
```

Capture-filters voor het onderzoeken van het gedrag:

```text safe
arp
icmpv6.type == 135 || icmpv6.type == 136
```

## Voorbeeld: Neighbor Solicitation

Host `2001:db8:10:20::50` zoekt het MAC-adres van `2001:db8:10:20::1`. De NS gaat naar `ff02::1:ff00:1` (laatste 24 bits van `::1`). De NA van de router bevat het link-layer-adres (bijvoorbeeld `aa:bb:cc:00:00:01`). Het resultaat staat daarna in de neighbor cache als REACHABLE.

## Veelvoorkomende fouten

- Concluderen dat IPv6 "geen ARP" heeft en dus niet te onderzoeken is: de neighbor cache heeft dezelfde rol.
- Switch-multicastfiltering blokkeert NS-berichten (bijvoorbeeld door foute MLD-snooping); een host kan dan zijn gateway niet vinden.
- Een firewall die ICMPv6 type 135/136 blokkeert, waardoor de buurtabel op INCOMPLETE/FAILED blijft staan.
- Rogue Router Advertisements verwarren met normaal gedrag (zie RA Guard).

## Controle achteraf

Controleer dat de standaardgateway in de neighbor-tabel een geldig link-layer-adres heeft en de status REACHABLE of STALE (niet INCOMPLETE of FAILED).

## Waarschuwingen

> [!LET OP] ARP en ND kennen geen authenticatie: spoofing is mogelijk binnen een segment. Gebruik beveiligingsfuncties op switches (zoals DHCP Snooping, Dynamic ARP Inspection en RA Guard) waar beschikbaar.
---
id: dns-recursive-versus-iterative-opzoeken
title: DNS: recursieve en iteratieve queries en de rol van de resolver
category: netwerken
subcategory: DNS
description: Hoe een stub resolver, recursieve resolver en autoritatieve servers samenwerken, wat het verschil is tussen een recursieve en iteratieve query en hoe je dat met dig zichtbaar maakt.
kind: concept
platform: Windows, Linux
difficulty: gemiddeld
tech: [DNS, dig, nslookup]
tags: [dns, recursive, recursief, iteratief, iterative, resolver, stub resolver, recursive resolver, autoritatief, authoritative, root server, tld, referral, rd, ra, aa, flags, cache, dig +norecurse, dig +trace]
wp: [B1-K1-W1, B1-K2-W1, B1-K2-W2]
related: [dns-resolving-proces, dns-recordtypen-uitleg, nslookup-dig, dig-opties-trace-short-norecurse, dns-delegatie-glue-diagnose]
status: official
source: RFC 1034 - Domain Names - Concepts and Facilities | https://www.rfc-editor.org/rfc/rfc1034 | official | niet live gecontroleerd
source: RFC 1035 - Domain Names - Implementation and Specification | https://www.rfc-editor.org/rfc/rfc1035 | official | niet live gecontroleerd
---
## Doel

Dit artikel legt uit wie wat doet bij het opzoeken van een naam: wie "het werk" doet (recursie) en wie alleen wijst naar de volgende server (iteratie). Het artikel over het resolving-proces beschrijft de bouwstenen; hier ligt de nadruk op queryvormen en flags.

## Wie doet wat?

| Rol | Doet | Voorbeeld |
|---|---|---|
| Stub resolver | stuurt een recursieve vraag (RD) naar één of enkele geconfigureerde servers; heeft meestal een kleine cache | DNS Client op Windows, de resolver van de C-bibliotheek op Linux, een lokaal `systemd-resolved` |
| Recursieve resolver | beantwoordt de vraag volledig: zoekt zelf bij root, TLD en autoritatieve servers, en cachet | DNS-server van provider of bedrijf, publieke resolvers |
| Autoritatieve server | geeft het gezaghebbende antwoord voor zijn zones; recursie normaal uit | nameserver van de domeinhouder |
| Root- en TLD-servers | wijzen door met een verwijzing (referral) naar de volgende NS | rootservers, `.nl`, `.com` |

## Recursief en iteratief

- Recursieve query: "los dit volledig voor me op." De resolver geeft een eindantwoord of een fout (NXDOMAIN, SERVFAIL). In een DNS-pakket staat het RD-bit (Recursion Desired) aan.
- Iteratieve query: "geef me wat je weet." De server geeft een antwoord, of een verwijzing naar een server dichter bij het doel. Zo vraagt een recursieve resolver aan root, TLD en autoritatieve server.

Verloop voor `www.example.com` (resolver heeft een lege cache):

1. Client vraagt de recursieve resolver (recursief).
2. Resolver vraagt een rootserver (iteratief): antwoord is een verwijzing naar de `.com`-nameservers.
3. Resolver vraagt een `.com`-server: antwoord is een verwijzing naar de nameservers van `example.com`.
4. Resolver vraagt de autoritatieve server: antwoord met het A-record (flag aa).
5. Resolver cachet het antwoord voor de TTL en geeft het aan de client (met flag ra).

## Flags in de dig-uitvoer

| Flag | Betekenis |
|---|---|
| qr | dit is een antwoord |
| rd | recursie gewenst (door de client gezet) |
| ra | recursie beschikbaar op de server |
| aa | autoritatief antwoord |
| tc | afgekapt; probeer TCP |

## Commando's

Recursieve vraag aan een resolver. In de header zie je `rd` en bij een recursieve resolver ook `ra`.

```bash safe
dig @192.0.2.53 www.example.com A
```

Een iteratieve vraag nabootsen: zet recursie uit en vraag een server die niet voor jou resolvet.

```bash safe
dig +norecurse @a.root-servers.net www.example.com A
```

Het antwoord is een verwijzing (authority-sectie met NS-records van `com.`), geen A-record.

De hele keten zien (de client doet de iteraties zelf):

```bash safe
dig +trace www.example.com
```

Op Windows:

```cmd safe
nslookup -type=NS example.com 192.0.2.53
```

```powershell safe
Resolve-DnsName www.example.com -Type A -Server 192.0.2.53
```

Het adres `192.0.2.53` is een documentatieadres; gebruik een resolver die je mag bevragen.

## Veelvoorkomende fouten

- Een autoritatieve server "recursie aanzetten" voor het internet: dat maakt hem tot open resolver en misbruikbaar voor aanvallen.
- Een antwoord van een resolver zien als bewijs dat een autoritatieve server werkt; het kan uit de cache komen.
- Verwarren van `SERVFAIL` (probleem bij de resolver of de keten, bijvoorbeeld DNSSEC) met `NXDOMAIN` (naam bestaat niet).

## Controle achteraf

Controleer dat een recursieve resolver alleen voor je eigen clients antwoord geeft en dat een autoritatieve server zonder `ra` en met `aa` antwoordt.

## Waarschuwingen

> [!WAARSCHUWING] Laat een recursieve DNS-server niet voor het hele internet bereikbaar zijn; beperk hem tot eigen netwerken.
---
id: dns-soa-record-velden-uitleg
title: DNS SOA-record: velden, serienummer en timers uitgelegd
category: netwerken
subcategory: DNS
description: De zeven velden van het SOA-record (MNAME, RNAME, serial, refresh, retry, expire, minimum), hoe ze zone-overdracht en negative caching sturen en hoe je ze uitleest.
kind: reference
platform: Windows, Linux
difficulty: gemiddeld
tech: [DNS, dig, nslookup]
tags: [dns, soa, start of authority, mname, rname, serial, serienummer, refresh, retry, expire, minimum, negative ttl, negatieve cache, rfc 2308, zone transfer, secondary, notify, dig soa]
wp: [B1-K1-W1, B1-K2-W2]
related: [dns-recordtypen-uitleg, dns-negatieve-cache-diagnose, dns-zone-transfer-ixfr-axfr-beheer, dns-ttl-wijzigingen-plannen]
status: official
source: RFC 1035 - Domain Names - Implementation and Specification | https://www.rfc-editor.org/rfc/rfc1035 | official | niet live gecontroleerd
source: RFC 2308 - Negative Caching of DNS Queries | https://www.rfc-editor.org/rfc/rfc2308 | official | niet live gecontroleerd
---
## Doel

Elke DNS-zone heeft precies één SOA-record (Start of Authority). Het bevat beheergegevens voor secundaire servers en caches. Een verkeerde SOA geeft trage verspreiding van wijzigingen of lang bewaarde "bestaat niet"-antwoorden.

## De velden

| Veld | Betekenis |
|---|---|
| MNAME | primaire nameserver (bron van de zone) |
| RNAME | e-mailadres van de beheerder, met een punt in plaats van `@` (`hostmaster.example.com.` is `hostmaster@example.com`) |
| Serial | versienummer van de zone; secundaire servers halen de zone op als dit hoger is |
| Refresh | hoe vaak een secundaire server de serial bij de primaire controleert (seconden) |
| Retry | wachttijd voor een nieuwe poging als het verversen mislukte |
| Expire | na hoeveel tijd een secundaire server stopt met antwoorden als hij de primaire niet bereikt |
| Minimum | in RFC 2308 de TTL voor negatieve caching (NXDOMAIN en NODATA) |

Het serienummer wordt vaak als `YYYYMMDDnn` geschreven (datum plus tweecijferig volgnummer), bijvoorbeeld `2026120101`. Dat is een conventie, geen eis; belangrijk is dat de waarde bij elke wijziging oploopt.

> [!INFO] Volgens RFC 2308 is de negatieve cachetijd het minimum van de TTL van het SOA-record zelf en het Minimum-veld. Gebruik niet de oude lezing "Minimum is de standaard-TTL van alle records".

## Commando's

```bash safe
dig example.com SOA +noall +answer
```

```cmd safe
nslookup -type=SOA example.com
```

```powershell safe
Resolve-DnsName example.com -Type SOA
```

Voorbeeldantwoord (opgebouwd, met documentatienamen):

```text output
example.com.  3600  IN  SOA  ns1.example.com. hostmaster.example.com. 2026120101 7200 3600 1209600 300
```

Uitleg: serial `2026120101`, refresh 7200 s (2 uur), retry 3600 s (1 uur), expire 1209600 s (14 dagen), minimum 300 s (5 min).

## Serial vergelijken tussen servers

Een secundaire server loopt achter als zijn serial lager is dan die van de primaire.

```bash safe
dig @ns1.example.com example.com SOA +short
dig @ns2.example.com example.com SOA +short
```

Zijn de serials verschillend na een wijziging en een redelijke wachttijd, controleer dan NOTIFY en de zone-overdracht (AXFR/IXFR).

## Praktische waarden

| Veld | Gangbare bereik | Opmerking |
|---|---|---|
| Refresh | 1 tot 8 uur | bij NOTIFY minder kritiek |
| Retry | 15 min tot 1 uur | kleiner dan refresh |
| Expire | 1 tot 4 weken | groot genoeg voor langdurige storingen |
| Minimum | 5 min tot 1 uur | bepaalt hoe lang een "bestaat niet" in caches blijft |

Dit zijn praktijkrichtlijnen; gebruik de eisen van je beheerder of registrar.

## Veelvoorkomende fouten

- De serial niet verhogen na een wijziging: secundaire servers blijven de oude zone serveren.
- Een zeer hoge Minimum: een nieuw record is voor sommige clients lang "onvindbaar" omdat NXDOMAIN gecachet is.
- Het serienummer terugzetten (lager maken) zonder de secundaire servers te herstellen.
- Een RNAME met `@`: in een zonebestand moet dit een punt zijn.

## Controle achteraf

Controleer na een zonewijziging dat alle nameservers dezelfde serial teruggeven en dat nieuwe records op elke server te vinden zijn.

## Waarschuwingen

> [!LET OP] Wijzig SOA-timers niet zonder te weten hoe secundaire servers en registrar daarmee omgaan; een te korte Expire kan bij een storing tot het wegvallen van de zone leiden.
---
id: dig-opties-trace-short-norecurse
title: dig-opties in de praktijk: +short, +noall +answer, +trace, +tcp, -x
category: netwerken
subcategory: DNS
description: Overzicht van de belangrijkste dig-opties om DNS gericht te onderzoeken: korte uitvoer, het pad naar een autoritatieve server, TCP, zonder recursie en reverse lookup.
kind: command
platform: Linux, macOS, Windows (BIND-tools)
difficulty: gemiddeld
tech: [dig, DNS]
tags: [dig, +short, +noall, +answer, +trace, +tcp, +norecurse, +dnssec, +nssearch, -x, @server, dig aaaa, dig mx, dig ns, dns troubleshooting, bind-utils, dnsutils]
wp: [B1-K1-W1, B1-K2-W2]
related: [nslookup-dig, linux-dig-dns-recordtypen, dns-recursive-versus-iterative-opzoeken, dns-over-tcp-edns-grote-antwoorden]
status: official
source: BIND 9 documentatie (dig) | https://bind9.readthedocs.io/ | official | niet live gecontroleerd; hoofd-URL
---
## Doel

`dig` (domain information groper) is het standaardgereedschap om DNS te onderzoeken. Standaard is de uitvoer lang. Met een paar opties haal je precies de informatie op die je zoekt.

## Wanneer gebruik je dit?

- Je wilt in een script alleen het antwoord.
- Je wilt weten welke nameserver autoritatief is en wat die antwoordt.
- Je vermoedt een probleem met een cache of resolver.
- Je test een specifieke DNS-server.

## Basis

```bash safe
dig example.com A
dig @192.0.2.53 example.com A
```

- `@server` kiest de server die je bevraagt (zonder dit gebruikt dig de systeemresolver).
- Het recordtype komt na de naam: `A`, `AAAA`, `MX`, `NS`, `TXT`, `SOA`, `CNAME`, `PTR`, `ANY` wordt door veel servers niet meer volledig beantwoord.

## Handige opties

| Optie | Effect |
|---|---|
| `+short` | alleen de antwoorddata |
| `+noall +answer` | alleen de antwoordsectie, met naam, TTL en type |
| `+trace` | begint bij de rootservers en volgt de verwijzingen zelf |
| `+norecurse` | stuurt geen RD-bit; gebruikt om een autoritatieve server of cache te bevragen |
| `+tcp` | gebruik TCP in plaats van UDP |
| `+dnssec` | vraagt DNSSEC-records (RRSIG) mee |
| `+nssearch` | zoekt de SOA bij elke autoritatieve nameserver van de zone |
| `-x adres` | reverse lookup (PTR) |
| `+time=2 +tries=1` | kortere time-out en geen herhaling, handig bij testen |

## Voorbeelden

Alleen het IP-adres:

```bash safe
dig +short example.com A
```

Antwoord met TTL (zie hoe lang de cache het nog bewaart):

```bash safe
dig +noall +answer example.com A
```

De verwijzingsketen vanaf de root:

```bash safe
dig +trace example.com
```

Alle autoritatieve servers met hun serial vergelijken:

```bash safe
dig +nssearch example.com
```

Een server bevragen zonder dat die zelf verder zoekt:

```bash safe
dig +norecurse @192.0.2.53 example.com A
```

Reverse lookup:

```bash safe
dig -x 192.0.2.10 +short
```

Time-out testen op een server met korte wachttijd:

```bash safe
dig +time=2 +tries=1 @192.0.2.53 example.com A
```

## Antwoord lezen

- `status: NOERROR` met een lege antwoordsectie betekent: de naam bestaat, maar niet voor dit type (NODATA).
- `status: NXDOMAIN`: de naam bestaat niet.
- `status: SERVFAIL`: de server kon niet antwoorden (bijvoorbeeld DNSSEC-fout of onbereikbare nameserver).
- `status: REFUSED`: de server wil de vraag niet beantwoorden (bijvoorbeeld recursie niet toegestaan voor jouw adres).
- `flags: aa` betekent dat het antwoord autoritatief is.

## Dig op Windows

`dig` zit niet standaard in Windows. Je kunt de BIND-tools installeren of `Resolve-DnsName` en `nslookup` gebruiken.

```powershell safe
Resolve-DnsName example.com -Type MX -Server 192.0.2.53 -DnsOnly
```

## Veelvoorkomende fouten

- Een antwoord van de systeemresolver (cache) lezen als dat van de autoritatieve server. Gebruik `+trace` of `@ns` om de bron te bepalen.
- `dig +short` gebruiken om fouten te onderzoeken: de status en flags zie je dan niet.
- `ANY`-queries gebruiken voor een volledige zone-inventaris.

## Controle achteraf

Controleer dat een wijziging op alle autoritatieve servers zichtbaar is (`+nssearch`) en dat de resolver na het verlopen van de TTL het nieuwe antwoord geeft.

## Waarschuwingen

> [!LET OP] Voer geen grote aantallen queries uit tegen servers van derden; dat kan als misbruik worden gezien.
---
id: dns-over-tcp-edns-grote-antwoorden
title: DNS over TCP, EDNS0 en afgekapte antwoorden (TC-bit)
category: netwerken
subcategory: DNS
description: Wanneer DNS naar TCP overschakelt, wat EDNS0 en de UDP-groottes betekenen, hoe je afgekapte antwoorden herkent en waarom blokkeren van poort 53/TCP problemen geeft.
kind: troubleshooting
platform: Windows, Linux
difficulty: gevorderd
tech: [DNS, EDNS0, TCP, dig]
tags: [dns tcp, poort 53 tcp, edns0, edns, tc-bit, truncated, afgekapt, udp 512, bufsize, 1232, dnssec grote antwoorden, firewall dns, dig +tcp, nslookup -vc, rfc 7766, rfc 6891, fragmentatie]
wp: [B1-K1-W1, B1-K2-W2]
related: [dns-resolving-proces, dig-opties-trace-short-norecurse, dnssec-validatie-storing-diagnose, linux-firewall-icmp-policy, ipv4-fragmentatie-diagnose]
status: official
source: RFC 7766 - DNS Transport over TCP | https://www.rfc-editor.org/rfc/rfc7766 | official | niet live gecontroleerd
source: RFC 6891 - Extension Mechanisms for DNS (EDNS(0)) | https://www.rfc-editor.org/rfc/rfc6891 | official | niet live gecontroleerd
---
## Doel

DNS gebruikt standaard UDP poort 53, maar moet ook TCP poort 53 ondersteunen. Grote antwoorden (veel records, DNSSEC, lange TXT-records) en zone-overdracht gaan via TCP. Een firewall die TCP/53 blokkeert veroorzaakt moeilijk te herkennen problemen: kleine queries werken, sommige grote niet.

## Hoe het werkt

1. Een klassiek DNS-antwoord over UDP is maximaal 512 bytes.
2. Past het antwoord niet, dan zet de server het TC-bit (truncated) in een afgekapt antwoord.
3. De client herhaalt de vraag over TCP.
4. Met EDNS0 (RFC 6891) kondigt de client een grotere UDP-bufferomvang aan en kan de server grotere UDP-antwoorden sturen. Grote UDP-pakketten kunnen echter fragmenteren; veel beheerders kozen daarom een conservatieve grootte rond 1232 bytes (aanbeveling uit de "DNS Flag Day 2020").
5. TCP is verplicht voor zone-overdracht (AXFR/IXFR) en voor DNS-over-TLS (poort 853).

> [!INFO] RFC 7766 stelt dat DNS-implementaties TCP moeten ondersteunen. Een firewall mag TCP/53 naar een DNS-server niet zomaar blokkeren.

## Symptomen van geblokkeerde TCP/53

- Kleine antwoorden werken, maar domeinen met veel records of DNSSEC falen met time-outs of SERVFAIL.
- `dig +tcp` time-out terwijl `dig` over UDP werkt.
- Zone-overdracht mislukt.
- Vooral intermitterende problemen die per domein verschillen.

## Commando's

Dezelfde vraag via UDP en TCP vergelijken:

```bash safe
dig @192.0.2.53 example.com TXT
dig +tcp @192.0.2.53 example.com TXT
```

Zien of het antwoord wordt afgekapt: zet EDNS uit en de bufferomvang laag.

```bash safe
dig +noedns +ignore @192.0.2.53 example.com TXT
```

Met `+ignore` negeert dig de TC-bit en probeert het niet automatisch TCP; je ziet dan `flags: ... tc` in het antwoord. Zet bufferomvang expliciet:

```bash safe
dig +bufsize=1232 @192.0.2.53 example.com DNSKEY +dnssec
```

TCP-poort 53 testen:

```powershell safe
Test-NetConnection -ComputerName 192.0.2.53 -Port 53
```

```bash safe
nc -vz 192.0.2.53 53
```

Op Windows kan `nslookup` TCP forceren met `set vc` in de interactieve modus.

```text safe
nslookup
> set vc
> server 192.0.2.53
> example.com
```

Capture van DNS over TCP:

```bash safe admin
sudo tcpdump -ni eth0 tcp port 53
```

## Veelvoorkomende fouten

- Firewallregels die alleen UDP/53 openen voor een DNS-server.
- De UDP-bufferomvang te hoog zetten, zodat grote antwoorden fragmenteren en door netwerkapparatuur worden weggegooid.
- DNS-clients (bijvoorbeeld proxy's) die geen TCP-fallback implementeren.
- Aannemen dat een time-out bij een groot antwoord een server-probleem is zonder TCP en fragmentatie te onderzoeken.

## Controle achteraf

Controleer dat `dig +tcp` een volledig antwoord geeft en dat grote antwoorden (DNSKEY, lange TXT) zonder fouten worden opgelost via de gebruikte resolver.

## Waarschuwingen

> [!LET OP] Sta TCP/53 niet voor iedereen toe op een autoritatieve server als alleen UDP is bedoeld; houd AXFR beperkt tot bekende secundaire servers.
---
id: dns-reverse-lookup-ptr-arpa
title: Reverse DNS: PTR-records, in-addr.arpa en ip6.arpa uitgelegd
category: netwerken
subcategory: DNS
description: Hoe een IP-adres naar een hostnaam wordt vertaald, hoe de in-addr.arpa- en ip6.arpa-namen worden opgebouwd en hoe je reverse lookup test en controleert.
kind: concept
platform: Windows, Linux
difficulty: gemiddeld
tech: [DNS, PTR, dig]
tags: [reverse dns, ptr, reverse lookup, in-addr.arpa, ip6.arpa, dig -x, nslookup, reverse zone, delegatie, rfc 2317, fcrdns, mailserver ptr, resolve-dnsname, nibble]
wp: [B1-K1-W1, B1-K2-W2]
related: [dns-recordtypen-uitleg, dns-forwarders-conditional-reverse-lookup, linux-hostname-dns-consistency, nslookup-dig]
status: official
source: RFC 1035 - Domain Names - Implementation and Specification | https://www.rfc-editor.org/rfc/rfc1035 | official | niet live gecontroleerd
source: RFC 3596 - DNS Extensions to support IP Version 6 | https://www.rfc-editor.org/rfc/rfc3596 | official | niet live gecontroleerd
---
## Doel

Forward DNS zet een naam om naar een adres (A, AAAA). Reverse DNS zet een adres om naar een naam via een PTR-record in een speciale zone onder `in-addr.arpa` (IPv4) of `ip6.arpa` (IPv6).

## Wanneer gebruik je dit?

- Logs en monitoring tonen namen in plaats van adressen.
- Mailservers controleren de PTR van de verzendende server.
- Je controleert of een adres terug naar de verwachte hostnaam wijst.

## Namen opbouwen

IPv4: de octetten in omgekeerde volgorde, gevolgd door `in-addr.arpa`.

| Adres | PTR-naam |
|---|---|
| 192.168.10.5 | 5.10.168.192.in-addr.arpa |
| 203.0.113.17 | 17.113.0.203.in-addr.arpa |

IPv6: het volledig uitgeschreven adres (32 hexcijfers) cijfer voor cijfer omgekeerd, gescheiden door punten, gevolgd door `ip6.arpa`.

Voorbeeld voor `2001:db8::1` (volledig `2001:0db8:0000:0000:0000:0000:0000:0001`):

```text output
1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa
```

## Delegatie

De houder van het adresblok (de provider of RIR-klant) beheert de reverse zone. Voor een /24 delegeert de provider bijvoorbeeld `113.0.203.in-addr.arpa`. Voor blokken kleiner dan /24 is classless delegatie nodig (RFC 2317, met CNAME's). Intern beheer je zelf reverse zones op de eigen DNS-server.

## Commando's

```bash safe
dig -x 192.168.10.5 +short
dig PTR 5.10.168.192.in-addr.arpa +noall +answer
```

```cmd safe
nslookup 192.168.10.5
```

```powershell safe
Resolve-DnsName -Name 5.10.168.192.in-addr.arpa -Type PTR
```

Een IPv6-reverse lookup:

```bash safe
dig -x 2001:db8::1 +short
```

## Forward-confirmed reverse DNS (FCrDNS)

Controleer of het adres naar een naam wijst en die naam weer naar hetzelfde adres. Veel mailservers vragen deze combinatie.

1. Reverse: `dig -x 203.0.113.17 +short` geeft bijvoorbeeld `mail.example.com.`
2. Forward: `dig +short mail.example.com A` moet `203.0.113.17` teruggeven.

## Veelvoorkomende fouten

- Een PTR-record op een intern DNS aanmaken terwijl de provider de publieke reverse zone beheert (en andersom).
- Een PTR-naam die niet overeenkomt met de forward naam: mailafleverfouten en onduidelijke logs.
- Meerdere PTR-records voor één adres, waardoor toepassingen onvoorspelbaar kiezen.
- Vergeten dat IPv6-reverse veel langer is: tikfouten in handmatig opgebouwde namen.

## Controle achteraf

Controleer dat voor elk adres in een gebruikte reeks dat een naam hoort te hebben, de PTR bestaat en bij FCrDNS naar hetzelfde adres terugwijst.

## Waarschuwingen

> [!LET OP] Reverse DNS is informatief en niet betrouwbaar voor authenticatie: de houder van de reverse zone bepaalt de PTR-naam.
---
id: nat-mappinggedrag-hairpin-alg
title: NAT-mappinggedrag: cone, symmetric, hairpinning en ALG's
category: netwerken
subcategory: NAT en proxies
description: Hoe NAT-apparaten mappings en filtering toepassen (endpoint-independent versus symmetric), waarom VoIP, VPN en peer-to-peer daardoor falen en wat hairpinning en ALG's doen.
kind: concept
platform: Algemeen
difficulty: gevorderd
tech: [NAT, PAT, conntrack]
tags: [nat, mapping, filtering, full cone, restricted cone, port restricted cone, symmetric nat, endpoint-independent mapping, hairpin, nat loopback, nat reflection, alg, nat-t, stun, voip, udp keepalive, conntrack, rfc 4787]
wp: [B1-K1-W1, B1-K2-W2]
related: [arp-nat-pat-uitleg, nat-pat-poortuitputting-diagnose, firewall-zones-dmz-stateful-nat, cgnat-shared-address-space-100-64, ipsec-ike-esp-uitleg]
status: general
source: RFC 4787 - NAT Behavioral Requirements for Unicast UDP | https://www.rfc-editor.org/rfc/rfc4787 | official | niet live gecontroleerd
source: RFC 3022 - Traditional IP Network Address Translator | https://www.rfc-editor.org/rfc/rfc3022 | official | niet live gecontroleerd
---
## Doel

De basis van NAT en PAT staat in het artikel over ARP, NAT en PAT. Dit artikel gaat over het gedrag dat verschilt tussen NAT-apparaten en daarom problemen geeft bij protocollen die verbindingen van buiten verwachten of adressen in de payload dragen.

## Mapping en filtering

Een NAT maakt voor een uitgaande verbinding een mapping: intern `192.168.10.20:51514` naar extern `203.0.113.5:40001`. Twee aspecten bepalen het gedrag.

| Aspect | Vraag | Mogelijkheden (RFC 4787) |
|---|---|---|
| Mapping | krijgt dezelfde interne bron:poort dezelfde externe poort voor elke bestemming? | endpoint-independent, address-dependent, address-and-port-dependent |
| Filtering | wie mag binnenkomend verkeer op de mapping sturen? | endpoint-independent, address-dependent, address-and-port-dependent |

De oudere informele namen (uit RFC 3489, STUN):

| Naam | Mapping | Filtering |
|---|---|---|
| Full cone | endpoint-independent | iedereen mag naar de mapping sturen |
| Restricted cone | endpoint-independent | alleen adressen waar intern naar is gestuurd |
| Port-restricted cone | endpoint-independent | alleen adres plus poort waar naar is gestuurd |
| Symmetric | verschilt per bestemming | alleen de bestemming waar naar is gestuurd |

Symmetric NAT is het lastigst voor peer-to-peer (bijvoorbeeld VoIP en WebRTC): de externe poort verschilt per tegenpartij, zodat een derde partij die niet kan raden.

## Praktische gevolgen

- Een uitgaande UDP-mapping verloopt na een korte tijd zonder verkeer. Toepassingen sturen keepalives om de mapping open te houden.
- IPsec ESP (protocol 50) heeft geen poorten en kan niet door PAT; daarom bestaat NAT-T: ESP verpakt in UDP poort 4500.
- Protocollen die IP-adressen in de payload dragen (klassiek FTP in actieve modus, SIP) vragen een ALG (Application Layer Gateway) op het NAT-apparaat of een eigen traversal-methode (STUN, TURN, ICE). Een ALG kan zelf fouten veroorzaken; veel beheerders zetten SIP-ALG uit als spraak eenzijdig of met haperingen werkt.
- Inkomende verbindingen kun je alleen verwachten via een statische mapping (port forwarding).

## Hairpin NAT (NAT loopback)

Een interne client benadert de publieke naam van een intern gehoste server: `203.0.113.5:443`, dat door port forwarding naar `192.168.10.50:443` gaat. Hairpinning betekent dat de router dat verkeer terugstuurt naar het interne netwerk én ook de bron vertaalt, zodat het antwoord via de router terugkomt. Zonder hairpinning werkt de dienst van buiten, maar niet van binnen met de publieke naam.

Alternatieven: split-horizon DNS (intern wijst de naam naar het privé-adres) of een aparte interne naam.

## Commando's

Op een Linux-router: NAT-regels en mappings bekijken (alleen lezen).

```bash safe admin
sudo nft list ruleset
sudo iptables -t nat -L -n -v
sudo conntrack -L
```

`conntrack` hoort bij het pakket `conntrack-tools`; niet elke installatie heeft het. Gebruik `nft` of `iptables` afhankelijk van wat je systeem toepast.

Controleren welke externe poort een client krijgt: vergelijk de bronpoort lokaal met die op een server die hem toont.

```bash safe
ss -tn dst 203.0.113.80
```

## Veelvoorkomende fouten

- Aannemen dat "NAT" een veiligheidsfunctie is. Het is adresvertaling; de stateful firewall levert de bescherming.
- Een ALG aan laten staan terwijl de applicatie zelf adressen verwerkt, wat dubbele of foute vertalingen oplevert.
- Hairpinning niet testen na het instellen van port forwarding.
- Bij VPN's achter NAT geen NAT-T (UDP 4500) toelaten.

## Controle achteraf

Controleer na wijzigingen dat een uitgaande verbinding een mapping krijgt, dat port forwarding van buiten werkt, en dat interne clients de dienst ook via de gekozen naam bereiken.

## Waarschuwingen

> [!LET OP] Open voor port forwarding alleen de noodzakelijke poorten en beperk de bron waar mogelijk; elke forward is een toegangspunt vanaf internet.
---
id: forward-proxy-transparante-proxy-client-instellingen
title: Forward proxy, transparante proxy en proxy-instellingen op de client
category: netwerken
subcategory: NAT en proxies
description: Het verschil tussen een expliciete forward proxy, een transparante proxy en een reverse proxy, hoe HTTPS via CONNECT werkt en hoe je clientproxy-instellingen op Windows en met curl controleert.
kind: concept
platform: Windows, Linux
difficulty: gemiddeld
tech: [HTTP, proxy, curl, netsh]
tags: [proxy, forward proxy, transparante proxy, intercepting proxy, reverse proxy, connect, 407, proxy authentication, pac, wpad, autoconfigurl, netsh winhttp, proxy-instellingen, no_proxy, curl -x, squid, tls-inspectie]
wp: [B1-K1-W1, B1-K2-W2]
related: [reverse-proxy-load-balancing-concept, linux-internet-proxy-environment, linux-http-proxy-no-proxy-mismatch, ngfw-ids-ips-tls-inspectie-concept, http-statuscodes-rest]
status: general
source: RFC 9110 - HTTP Semantics (CONNECT-methode en 407) | https://www.rfc-editor.org/rfc/rfc9110 | official | niet live gecontroleerd
source: Microsoft Learn - netsh winhttp | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netsh-winhttp | official | niet live gecontroleerd
---
## Doel

Een proxy is een tussenstation voor verkeer. Dit artikel zet de varianten naast elkaar en laat zien hoe je op een client nagaat of een proxy wordt gebruikt.

## Varianten

| Type | Zit aan de kant van | Client weet het? | Doel |
|---|---|---|---|
| Forward proxy (expliciet) | clients | ja, geconfigureerd | filteren, loggen, cachen van uitgaand verkeer |
| Transparante (intercepting) proxy | clients | nee; verkeer wordt omgeleid | idem, zonder clientinstelling |
| Reverse proxy | servers | nee | publiceren, TLS afhandelen, load balancing |

Voor reverse proxies zie het artikel over reverse proxy en load balancing.

## HTTPS via een expliciete proxy

Voor HTTPS stuurt de client eerst `CONNECT example.com:443 HTTP/1.1` naar de proxy. Antwoordt de proxy met een 200-status, dan is er een tunnel en onderhandelt de client de TLS-sessie rechtstreeks met de server. De proxy ziet dan alleen de hostnaam en poort, tenzij hij TLS-inspectie doet met een eigen certificaat (de client moet dan de CA van de proxy vertrouwen).

Een proxy kan authenticatie eisen. De melding is dan `407 Proxy Authentication Required`.

## Configuratiemethoden op clients

- Handmatig: proxyadres en poort, met een uitzonderingenlijst.
- PAC-bestand (Proxy Auto-Config, een JavaScript-functie die per URL de proxy kiest), via een instelling "Use setup script".
- WPAD (automatisch zoeken van het configuratiebestand via DHCP of DNS).
- Omgevingsvariabelen op Linux: `http_proxy`, `https_proxy`, `no_proxy`.

## Commando's

Windows: systeemproxy voor WinHTTP (gebruikt door services en sommige tools) bekijken.

```cmd safe
netsh winhttp show proxy
```

Windows: proxy-instellingen van de gebruiker (Internet Options) bekijken.

```powershell safe
Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' | Select-Object ProxyEnable, ProxyServer, ProxyOverride, AutoConfigURL
```

WinHTTP-proxy overnemen van de instellingen van de gebruiker (wijzigt de systeemproxy):

```cmd change admin
netsh winhttp import proxy source=ie
```

WinHTTP-proxy terugzetten naar direct (wijzigt de systeemproxy):

```cmd change admin
netsh winhttp reset proxy
```

Linux: variabelen controleren.

```bash safe
env | grep -i proxy
```

Een verzoek expliciet via een proxy testen met curl; `-v` toont onder meer de `CONNECT`-regel.

```bash safe
curl -v -x http://proxy.example.local:3128 -I https://example.com
```

Zonder proxy testen (omzeilen):

```bash safe
curl -v --noproxy '*' -I https://example.com
```

## Veelvoorkomende fouten

- Een service (WinHTTP, systemd) werkt niet via de proxy terwijl de browser wel werkt: de instellingen zijn per component anders.
- `no_proxy` mist interne domeinen, waardoor intern verkeer via de proxy loopt.
- Een PAC-bestand dat via WPAD wordt gevonden en niet beveiligd is; WPAD kan misbruikt worden om verkeer om te leiden.
- Een TLS-inspectieproxy zonder dat de client de bijbehorende CA vertrouwt: certificaatfouten.

## Controle achteraf

Controleer met `curl -v` dat het verwachte pad wordt gebruikt (proxy of direct) en dat intern verkeer de uitzonderingenlijst respecteert.

## Waarschuwingen

> [!WAARSCHUWING] Voer het wijzigen van de systeemproxy alleen uit met toestemming; het raakt alle services op de computer.
---
id: curl-timing-write-out-diagnose
title: Vertraging lokaliseren met curl -w: DNS-, connect-, TLS- en first-byte-tijd
category: netwerken
subcategory: HTTP en TLS
description: Met curl --write-out de tijdsopbouw van een HTTP(S)-verzoek zichtbaar maken en bepalen of de vertraging in DNS, TCP-verbinding, TLS, server of overdracht zit.
kind: troubleshooting
platform: Windows, Linux
difficulty: gemiddeld
tech: [curl, HTTP, TLS]
tags: [curl, write-out, -w, time_namelookup, time_connect, time_appconnect, time_starttransfer, time_total, ttfb, trage website, latency, vertraging, dns-tijd, tls-tijd, http_code, remote_ip, curl.exe]
wp: [B1-K1-W1, B1-K2-W2]
related: [http-statuscodes-rest, linux-curl-dns-ip-resolve, linux-curl-tls-validatie-diagnose, dns-vertraging-diagnosepad, trage-netwerkverbinding-diagnosepad]
status: official
source: curl man page (--write-out) | https://curl.se/docs/manpage.html | official | niet live gecontroleerd
---
## Doel

Een "trage website" kan vier verschillende oorzaken hebben: trage naamresolutie, trage verbindingsopbouw, trage TLS-onderhandeling of een trage server. `curl` kan per verzoek de tijden meten waarmee je het onderdeel aanwijst.

## Variabelen in `--write-out` (`-w`)

| Variabele | Betekenis (seconden vanaf de start) |
|---|---|
| `time_namelookup` | naamresolutie klaar |
| `time_connect` | TCP-verbinding opgezet |
| `time_appconnect` | TLS-handshake klaar (bij HTTPS) |
| `time_starttransfer` | eerste byte van het antwoord ontvangen (TTFB) |
| `time_total` | alles ontvangen |
| `http_code` | statuscode |
| `remote_ip` | gebruikt IP-adres |
| `size_download` | aantal gedownloade bytes |

De tijden zijn cumulatief. Neem verschillen om de duur van een stap te krijgen:

- DNS = `time_namelookup`
- TCP = `time_connect` min `time_namelookup`
- TLS = `time_appconnect` min `time_connect`
- Server (wachttijd) = `time_starttransfer` min `time_appconnect` (bij HTTP: min `time_connect`)
- Overdracht = `time_total` min `time_starttransfer`

## Commando's

Linux of macOS:

```bash safe
curl -o /dev/null -s -w 'ip=%{remote_ip} code=%{http_code} dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n' https://example.com
```

Windows PowerShell (gebruik `curl.exe`, omdat `curl` in Windows PowerShell 5.1 een alias van `Invoke-WebRequest` kan zijn):

```powershell safe
curl.exe -o NUL -s -w 'ip=%{remote_ip} code=%{http_code} dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n' https://example.com
```

Herhaal een aantal keer om uitschieters te zien:

```bash safe
for i in 1 2 3 4 5; do curl -o /dev/null -s -w '%{time_total}\n' https://example.com; done
```

Voorbeelduitvoer (opgebouwd):

```text output
ip=203.0.113.80 code=200 dns=0.004 tcp=0.021 tls=0.058 ttfb=0.412 total=0.430
```

Hier: DNS 4 ms, TCP 17 ms, TLS 37 ms, serverwachttijd 354 ms, overdracht 18 ms. De vertraging zit dus bij de server (TTFB), niet in het netwerk.

## Interpretatie

| Opvallend | Mogelijke oorzaak |
|---|---|
| `dns` hoog | trage of onbereikbare DNS-server, eerste server in lijst faalt |
| `tcp` hoog | hoge latency of pakketverlies naar de server, SYN-retransmissies |
| `tls` hoog | trage TLS-handshake, certificaatketen, CPU op de server |
| `ttfb` hoog (met lage rest) | de server of back-end is traag |
| `total` hoog, rest laag | trage download (bandbreedte, MTU, windowing) |

## Een IP en hostnaam combineren

Wil je een bepaalde server testen zonder DNS aan te passen, dan helpt `--resolve` (zie het artikel over curl met een vast IP).

```bash safe
curl -o /dev/null -s -w 'total=%{time_total}\n' --resolve example.com:443:203.0.113.80 https://example.com
```

## Veelvoorkomende fouten

- De eerste meting (met koude cache en connectieopbouw) vergelijken met latere metingen.
- Een tijd lezen als duur van een stap terwijl hij cumulatief is.
- Het `%`-teken in `cmd` gebruiken: gebruik PowerShell of een bestand met `-w @bestand`.
- `-k` (certificaatcontrole uit) in metingen gebruiken en daarna conclusies over TLS trekken.

## Controle achteraf

Herhaal na een aanpassing de meting meerdere keren en vergelijk mediaan en uitschieters met de vorige.

## Waarschuwingen

> [!LET OP] Voer geen zware herhalingen uit op productiesystemen van derden; beperk het aantal verzoeken.
---
id: tls-handshake-stappen-uitleg
title: TLS-handshake stap voor stap (TLS 1.2 en 1.3) en wat je ervan ziet
category: netwerken
subcategory: HTTP en TLS
description: De berichten van een TLS-handshake, het verschil tussen TLS 1.2 en 1.3, de rol van SNI en ALPN en hoe je dit controleert met openssl s_client en Wireshark.
kind: concept
platform: Windows, Linux
difficulty: gevorderd
tech: [TLS, openssl, Wireshark]
tags: [tls, handshake, tls 1.2, tls 1.3, clienthello, serverhello, sni, alpn, certificaat, cipher suite, openssl s_client, -servername, wireshark tls, tls.handshake.type, rtt, https, forward secrecy]
wp: [B1-K1-W1, B1-K2-W2]
related: [pki-certificaten-uitleg, linux-curl-tls-validatie-diagnose, linux-openssl-certificaat-expiratie, curl-timing-write-out-diagnose, certificaat-ssl-fouten-diagnosepad]
status: official
source: RFC 8446 - The Transport Layer Security (TLS) Protocol Version 1.3 | https://www.rfc-editor.org/rfc/rfc8446 | official | niet live gecontroleerd
source: RFC 5246 - TLS 1.2 | https://www.rfc-editor.org/rfc/rfc5246 | official | niet live gecontroleerd
---
## Doel

TLS beveiligt HTTPS en veel andere protocollen. De handshake zorgt voor authenticatie van de server (certificaat), keuze van versie en cipher suite en afspraak over sleutels. Dit artikel laat zien welke berichten uitgewisseld worden en hoe je dat controleert.

## Overzicht handshake

TLS 1.2 (vereenvoudigd, 2 round trips na de TCP-handshake):

1. ClientHello: versie, willekeurig getal, ondersteunde cipher suites, extensies (SNI, ALPN).
2. ServerHello: gekozen versie en cipher suite; Certificate; ServerKeyExchange; ServerHelloDone.
3. ClientKeyExchange; ChangeCipherSpec; Finished.
4. ChangeCipherSpec; Finished van de server. Daarna versleutelde data.

TLS 1.3 (1 round trip na de TCP-handshake):

1. ClientHello met key share en lijst met ondersteunde groepen.
2. ServerHello met key share; daarna zijn de overige berichten (EncryptedExtensions, Certificate, Finished) al versleuteld.
3. Finished van de client; applicatiedata.

> [!INFO] In TLS 1.3 is het servercertificaat niet meer in leesbare vorm in de handshake zichtbaar. Alleen ClientHello (inclusief SNI, tenzij Encrypted Client Hello gebruikt wordt) en ServerHello zijn leesbaar.

## Belangrijke extensies

| Extensie | Doel |
|---|---|
| SNI (Server Name Indication) | de client vermeldt de gewenste hostnaam, zodat één IP meerdere certificaten kan bedienen |
| ALPN | afspraak over het applicatieprotocol (bijvoorbeeld `h2` of `http/1.1`) |
| supported_versions | TLS 1.3 onderhandelt hiermee zijn versie |

## Commando's

Handshake en certificaat bekijken met OpenSSL (op Linux, macOS of Windows met OpenSSL). Zonder `-servername` kan de server het verkeerde certificaat sturen.

```bash safe
openssl s_client -connect example.com:443 -servername example.com </dev/null
```

Alleen certificaatgegevens (onderwerp, uitgever en geldigheid):

```bash safe
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates
```

Een bepaalde versie forceren om te testen of de server hem ondersteunt:

```bash safe
openssl s_client -connect example.com:443 -servername example.com -tls1_2 </dev/null
openssl s_client -connect example.com:443 -servername example.com -tls1_3 </dev/null
```

Wireshark display filters voor de handshake:

```text safe
tls.handshake.type == 1
tls.handshake.type == 2
tls.handshake.extensions_server_name
```

Type 1 is ClientHello en type 2 is ServerHello.

## Tijdsopbouw

Bij HTTPS verstrijken voor de eerste byte data: DNS, TCP-handshake (1 RTT), TLS-handshake (1 RTT voor TLS 1.3 en 2 voor TLS 1.2) en dan het HTTP-verzoek. Daarom helpt een nieuwere TLS-versie bij verre servers. Met `curl -w` zie je dit in `time_appconnect`.

## Veelvoorkomende fouten

- `openssl s_client` zonder `-servername` gebruiken en dan een "verkeerd" certificaat zien.
- Aannemen dat een certificaatfout een netwerkprobleem is; vaak is het een verlopen certificaat, ontbrekende intermediate of een onjuist systeemtijdstip.
- Een middlebox (TLS-inspectie) herkennen aan een onverwachte uitgever in de keten.
- TLS 1.0 en 1.1 nog toestaan; die zijn verouderd.

## Controle achteraf

Controleer dat de server de verwachte versie, een geldige keten en een niet-verlopen certificaat toont, en dat de hostnaam in het certificaat (SAN) overeenkomt met de gebruikte naam.

## Waarschuwingen

> [!LET OP] Gebruik alleen openssl-tests op systemen waarvoor je toestemming hebt en deel geen privésleutels of sessiegeheimen bij het uitwisselen van captures.
---
id: captive-portal-detectie-uitleg
title: Captive portal: hoe detectie werkt en wat je kunt controleren
category: netwerken
subcategory: Wi-Fi en toegang
description: Hoe een gastnetwerk-portaal wordt herkend door besturingssystemen, welke redirect- en DNS-technieken erachter zitten en hoe je een portaal met curl kunt onderzoeken.
kind: concept
platform: Windows, Linux, mobiel
difficulty: gemiddeld
tech: [HTTP, DNS, Wi-Fi]
tags: [captive portal, gastnetwerk, hotspot, wifi login, redirect, 302, 204, connectivity check, ncsi, msftconnecttest, generate_204, walled garden, dns hijack, https-fout, dhcp optie 114, rfc 8910]
wp: [B1-K1-W1, B1-K2-W2]
related: [wifi-basis, wifi-wpa2-wpa3-enterprise-8021x, certificaat-ssl-fouten-diagnosepad, curl-timing-write-out-diagnose]
status: general
source: RFC 8910 - Captive-Portal Identification in DHCP and Router Advertisements | https://www.rfc-editor.org/rfc/rfc8910 | official | niet live gecontroleerd
source: RFC 8908 - Captive-Portal API | https://www.rfc-editor.org/rfc/rfc8908 | official | niet live gecontroleerd
---
## Doel

Een captive portal is een inlog- of akkoordpagina die op een open of gastnetwerk verschijnt voordat internettoegang wordt toegestaan. Dit artikel legt uit hoe besturingssystemen de portal ontdekken en waarom het soms niet automatisch opent.

## Detectie

Besturingssystemen sturen bij het verbinden een HTTP-verzoek (geen HTTPS) naar een bekende testlocatie en vergelijken het antwoord met de verwachte waarde. Wijkt het af (omleiding of andere inhoud), dan wordt een portal verondersteld.

| Systeem | Testlocatie (bekend) | Verwacht antwoord |
|---|---|---|
| Windows (NCSI) | `www.msftconnecttest.com/connecttest.txt` | tekst "Microsoft Connect Test" |
| Android | `connectivitycheck.gstatic.com/generate_204` | HTTP 204 zonder inhoud |
| Apple | `captive.apple.com` | een pagina met de tekst "Success" |

> [!VERIFIEER] De exacte testadressen en verwachte antwoorden kunnen per OS-versie veranderen. Controleer de actuele documentatie van de fabrikant voordat je een lijst voor een walled garden opstelt.

## Hoe de portal je omleidt

1. Het netwerk laat vóór inloggen alleen DNS (soms) en de portal zelf toe (walled garden).
2. HTTP-verzoeken krijgen een `302`-redirect naar de portal-URL, of DNS antwoordt met het adres van de portal voor elke naam.
3. Na akkoord of inloggen wordt het MAC-adres of de sessie van de client vrijgegeven.

Een nieuwere methode is het adverteren van de portal-URL via DHCP (optie 114) of Router Advertisement (RFC 8910), zodat het besturingssysteem de portal rechtstreeks kent, zonder HTTP-hijack.

## Waarom het soms niet verschijnt

- De browser gebruikt HTTPS of een HSTS-site: een omleiding kan een certificaatwaarschuwing veroorzaken. Open een gewone HTTP-pagina (zonder HSTS) om de portal te laten verschijnen.
- DNS over HTTPS in de browser omzeilt de DNS-omleiding.
- Een VPN-client of proxy staat actief en blokkeert de detectie.
- Een gerandomiseerd MAC-adres wisselt tussen sessies, waardoor het portal een client opnieuw vraagt in te loggen.

## Commando's

Zien wat er gebeurt bij het testverzoek van Windows (toont de redirect als er een portal is):

```cmd safe
curl.exe -i http://www.msftconnecttest.com/connecttest.txt
```

Zonder portal verwacht je `HTTP/1.1 200 OK` en de testtekst. Met portal zie je bijvoorbeeld `HTTP/1.1 302 Found` met een `Location:` naar de portal-URL.

```bash safe
curl -i http://connectivitycheck.gstatic.com/generate_204
```

Zonder portal volgt `HTTP/1.1 204 No Content`.

DNS-antwoord controleren (portals beantwoorden soms alle namen met hetzelfde adres):

```bash safe
dig +short example.com
```

## Voor beheerders van een gastnetwerk

- Zet de portal-URL en benodigde externe diensten (bijvoorbeeld inlog via derden) in de walled garden.
- Gebruik een geldig certificaat op de portal.
- Beperk de duur van sessies en isoleer gasten van het interne netwerk (client-isolatie en een apart VLAN).
- Houd rekening met de privacy-eisen voor het opslaan van inloggegevens en logging.

## Veelvoorkomende fouten

- De portal laten werken alleen voor HTTP, zodat moderne apparaten die HTTPS-testen gebruiken, geen portal tonen.
- Alle DNS-queries omleiden naar de portal terwijl de client een eigen resolver gebruikt.
- Gasten op hetzelfde VLAN plaatsen als interne systemen.

## Controle achteraf

Controleer vanaf een nieuw apparaat dat de portal verschijnt, dat inloggen internettoegang geeft en dat de sessie na de ingestelde tijd weer verloopt.

## Waarschuwingen

> [!WAARSCHUWING] Voer op een publieke hotspot geen gevoelige handelingen uit zolang je niet via een betrouwbare, versleutelde verbinding werkt; gebruik indien nodig een VPN.
---
id: snmp-interface-counters-verkeer-berekenen
title: Interfaceverkeer berekenen uit SNMP-counters (ifInOctets, ifHCInOctets)
category: netwerken
subcategory: Monitoring
description: Hoe je uit twee SNMP-metingen van interfacecounters de doorvoer en bezettingsgraad berekent, waarom 32-bit counters omslaan en wanneer je 64-bit counters (ifHC) gebruikt.
kind: procedure
platform: Linux (Net-SNMP), monitoring
difficulty: gevorderd
tech: [SNMP, Net-SNMP, IF-MIB]
tags: [snmp, counter32, counter64, ifinoctets, ifoutoctets, ifhcinoctets, ifspeed, ifhighspeed, iftable, ifxtable, counter wrap, omslaan, doorvoer berekenen, bezetting, utilization, snmpwalk, snmpget, polling-interval, mrtg, bps]
wp: [B1-K1-W1, B1-K2-W2]
related: [snmp-concept, snmp-traps-informs-diagnose, bandbreedte-berekeningen, netwerkmonitoring-zabbix-prtg-pingsweep, ipfix-netwerkflow-monitoring]
status: official
source: RFC 2863 - The Interfaces Group MIB | https://www.rfc-editor.org/rfc/rfc2863 | official | niet live gecontroleerd
source: Net-SNMP documentatie | https://www.net-snmp.org/docs/ | official | niet live gecontroleerd
---
## Doel

SNMP levert voor interfaces optellende tellers (counters). Een monitoringsysteem berekent het verkeer door twee metingen te nemen en het verschil door de tijd te delen. Dit artikel laat zien hoe, en welke valkuilen er zijn.

## De belangrijkste OID's (IF-MIB)

| Object | OID | Betekenis |
|---|---|---|
| ifDescr | 1.3.6.1.2.1.2.2.1.2 | interfacenaam |
| ifOperStatus | 1.3.6.1.2.1.2.2.1.8 | operationele status (1 = up, 2 = down) |
| ifSpeed | 1.3.6.1.2.1.2.2.1.5 | snelheid in bit/s (Gauge32, maximaal ongeveer 4,29 Gbit/s) |
| ifInOctets | 1.3.6.1.2.1.2.2.1.10 | ontvangen bytes (Counter32) |
| ifOutOctets | 1.3.6.1.2.1.2.2.1.16 | verzonden bytes (Counter32) |
| ifHCInOctets | 1.3.6.1.2.1.31.1.1.1.6 | ontvangen bytes (Counter64) |
| ifHCOutOctets | 1.3.6.1.2.1.31.1.1.1.10 | verzonden bytes (Counter64) |
| ifHighSpeed | 1.3.6.1.2.1.31.1.1.1.15 | snelheid in Mbit/s |

## Formule

Doorvoer (bit/s) = (waarde2 - waarde1) x 8 / (t2 - t1)

Bezetting (%) = doorvoer / interfacesnelheid x 100

Voorbeeld: ifHCInOctets is 1.000.000.000 op t1 en 1.375.000.000 op t2 = 300 seconden later.

- Verschil = 375.000.000 bytes
- Doorvoer = 375.000.000 x 8 / 300 = 10.000.000 bit/s = 10 Mbit/s
- Op een interface van 100 Mbit/s is de bezetting 10 procent.

## Waarom 32-bit counters omslaan

Een Counter32 loopt tot 2^32 = 4.294.967.296 en begint dan weer bij 0. Op een interface van 1 Gbit/s met volledig gebruik gebeurt dat in ongeveer 4.294.967.296 x 8 / 1.000.000.000 = 34,4 seconden. Pollt je systeem elke 5 minuten, dan mis je omslagen en rekent het verkeerd. Gebruik daarom op snelle interfaces de 64-bit ifHC-counters (SNMP versie 2c of 3).

Bij een enkele omslag corrigeer je: verschil = (2^32 - waarde1) + waarde2.

> [!LET OP] Een omslag na een herstart van het apparaat of reset van de teller geeft een negatief verschil. Behandel dat als een onderbreking en gebruik die meting niet.

## Commando's (Net-SNMP, alleen lezen)

Interfacenamen met index:

```bash safe
snmpwalk -v2c -c <community> 192.0.2.1 1.3.6.1.2.1.2.2.1.2
```

64-bit ontvangstteller van interface-index 2, met numerieke OID's in de uitvoer (`-On`):

```bash safe
snmpget -v2c -c <community> -On 192.0.2.1 1.3.6.1.2.1.31.1.1.1.6.2
```

Vervang `<community>` door de leesgemeenschapsnaam van je omgeving (of gebruik SNMPv3). Het adres `192.0.2.1` is een documentatieadres.

SNMPv3 met authenticatie en versleuteling (waarden zijn voorbeelden, geen echte geheimen):

```bash safe
snmpget -v3 -l authPriv -u monitor -a SHA -A '<auth-wachtwoord>' -x AES -X '<priv-wachtwoord>' 192.0.2.1 1.3.6.1.2.1.31.1.1.1.6.2
```

Een eenvoudige meting op twee tijdstippen in bash:

```bash safe
a=$(snmpget -v2c -c <community> -Oqv 192.0.2.1 1.3.6.1.2.1.31.1.1.1.6.2); sleep 60; b=$(snmpget -v2c -c <community> -Oqv 192.0.2.1 1.3.6.1.2.1.31.1.1.1.6.2); echo $(( (b-a)*8/60 )) bit/s
```

## Veelvoorkomende fouten

- Counter32 gebruiken op 10 Gbit/s-interfaces.
- ifSpeed gebruiken voor interfaces boven 4 Gbit/s (waarde is dan niet bruikbaar); gebruik ifHighSpeed.
- De ifIndex als vast beschouwen: indexen kunnen na herstart of firmware-update veranderen. Koppel op ifDescr of ifAlias.
- Een pollinginterval gebruiken dat te lang is voor de snelheid van de interface.

## Controle achteraf

Vergelijk de berekende waarde met een tweede bron (bijvoorbeeld de interfacestatistieken op het apparaat) en controleer dat de pollinginterval kleiner is dan de omslagtijd van de gebruikte counter.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik geen standaard communitynamen zoals "public" in productie en laat SNMP alleen vanaf de monitoringserver toe. SNMPv1 en v2c sturen de community onversleuteld.
---
id: trage-netwerkverbinding-diagnosepad
title: Diagnosepad: trage netwerkverbinding (latency, doorvoer of applicatie?)
category: netwerken
subcategory: Troubleshooting
description: Stapsgewijs bepalen of een traag werkende verbinding komt door latency, pakketverlies, bandbreedte, DNS of de server, met meetcommando's voor Windows en Linux en een beslisschema.
kind: troubleshooting
platform: Windows, Linux
difficulty: gemiddeld
tech: [ping, pathping, iperf3, curl, Wireshark]
tags: [trage verbinding, traag netwerk, latency, doorvoer, bandbreedte, packet loss, jitter, diagnosepad, ping, pathping, mtr, iperf3, curl, dns, wifi, duplex mismatch, troubleshooting, afbakenen, osi]
wp: [B1-K1-W1, B1-K2-W2, P2-K1-W1]
related: [netwerk-geen-verbinding-troubleshooting, iperf3-doorvoersnelheid-meten, ethernet-duplex-autonegotiation-diagnose, curl-timing-write-out-diagnose, packet-loss-hop-voor-hop-pathping-mtr, dns-vertraging-diagnosepad]
status: general
source: Microsoft Learn - pathping | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/pathping | official | niet live gecontroleerd
---
## Doel

"Het is traag" is geen diagnose. Dit diagnosepad splitst het probleem in meetbare onderdelen: lokale verbinding, latency en verlies, doorvoer, naamresolutie en server. Zo voorkom je gokken en kun je aantonen welk deel de vertraging veroorzaakt.

## Stap 0: afbakenen

Stel vast:

- Wie heeft er last (een gebruiker, een afdeling, iedereen)?
- Waarvan en waarnaartoe (intern, internet, een bepaalde dienst)?
- Sinds wanneer en op welke tijdstippen?
- Is het bekabeld of Wi-Fi?
- Wat is er veranderd (updates, configuratie, nieuwe apparatuur)?

## Stap 1: lokale verbinding

```cmd safe
ipconfig /all
```

```powershell safe
Get-NetAdapter | Select-Object Name, Status, LinkSpeed, FullDuplex
```

```bash safe
ip -s link show eth0
ethtool eth0
```

Let op: een linksnelheid lager dan verwacht (100 Mbit/s in plaats van 1 Gbit/s), half duplex of oplopende fout- en dropcounters wijzen op kabel, poort of auto-negotiation. Bij Wi-Fi: signaalsterkte en kanaalbezetting.

## Stap 2: latency en verlies naar de gateway en naar buiten

```cmd safe
ping -n 50 192.168.10.1
ping -n 50 192.0.2.10
```

```bash safe
ping -c 50 192.168.10.1
```

Lees het gemiddelde, de maximale tijd en het percentage verlies. Hoge variatie (jitter) wijst op een drukke link of een instabiele Wi-Fi-verbinding. Zie het artikel over pathping en mtr voor hop-voor-hop-analyse.

## Stap 3: naamresolutie

Meet hoe lang DNS duurt (zie het diagnosepad voor DNS-vertraging).

```powershell safe
Measure-Command { Resolve-DnsName example.com -DnsOnly } | Select-Object TotalMilliseconds
```

## Stap 4: doorvoer

Meet naar een server in het eigen netwerk met iperf3 om het netwerk van de applicatie te scheiden.

```bash safe
iperf3 -c 192.168.10.50
```

Zie het artikel over iperf3 voor de interpretatie. Een lage doorvoer met veel retransmissies wijst op verlies.

## Stap 5: de applicatielaag

Meet de opbouw van een HTTP-verzoek.

```bash safe
curl -o /dev/null -s -w 'dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n' https://example.com
```

Een hoge TTFB bij goede netwerktijden is een serverprobleem.

## Stap 6: een capture als bewijs

Bij aanhoudende twijfel: vang verkeer op en zoek naar retransmissies, zero windows en dubbele ACK's.

```text safe
tcp.analysis.retransmission
tcp.analysis.zero_window
tcp.analysis.duplicate_ack
```

## Beslisschema

| Waarneming | Waarschijnlijke oorzaak |
|---|---|
| Lage linksnelheid, errors | kabel, poort, auto-negotiation |
| Verlies of jitter al naar de gateway | lokale verbinding of Wi-Fi |
| Verlies pas na een bepaalde hop | probleem op dat pad of bij de provider |
| Hoge `dns`-tijd | DNS-server of resolverconfiguratie |
| Normale latency maar lage doorvoer | te kleine TCP-window bij hoge latency, MTU-problemen, verlies |
| Hoge TTFB alleen | server of applicatie |
| Alleen op bepaalde tijden | congestie, back-ups of andere piekbelasting |

## Veelvoorkomende fouten

- Snelheidstests via internet gebruiken om een intern probleem te zoeken.
- Een enkele meting voor een conclusie nemen; herhaal en vergelijk met een referentie (wanneer het wel goed was).
- Alleen kijken naar bandbreedte en latency negeren.
- Wijzigingen aanbrengen voordat de oorzaak is afgebakend.

## Controle achteraf

Voer dezelfde metingen na de oplossing uit, vergelijk met de eerste meting en leg beide vast in het ticket.

## Waarschuwingen

> [!LET OP] Zware doorvoertesten (iperf3) belasten het netwerk. Plan ze buiten kantoortijd of beperk de duur en de snelheid.
---
id: dns-vertraging-diagnosepad
title: Diagnosepad: trage of haperende DNS-resolutie
category: netwerken
subcategory: DNS
description: Stappen om vast te stellen of vertraging bij het openen van sites of diensten komt door DNS: eerste server in de lijst, zoeksuffixen, AAAA-time-outs en onbereikbare resolvers.
kind: troubleshooting
platform: Windows, Linux
difficulty: gemiddeld
tech: [DNS, PowerShell, dig]
tags: [dns, trage dns, dns vertraging, resolver, time-out, zoeksuffix, search domain, devolution, aaaa, llmnr, netbios, dns-server volgorde, query time, measure-command, resolvectl, get-dnsclientserveraddress, secundaire dns]
wp: [B1-K1-W1, B1-K2-W2, P2-K1-W1]
related: [dns-resolving-proces, dns-cache-legen-windows, dns-ttl-wijzigingen-plannen, dig-opties-trace-short-norecurse, trage-netwerkverbinding-diagnosepad]
status: general
source: Microsoft Learn - Resolve-DnsName | https://learn.microsoft.com/en-us/powershell/module/dnsclient/resolve-dnsname | official | niet live gecontroleerd
source: BIND 9 documentatie (dig) | https://bind9.readthedocs.io/ | official | niet live gecontroleerd; hoofd-URL
---
## Doel

Veel "traag internet"-klachten zijn DNS-problemen: de verbinding zelf is snel, maar de eerste stap (naam naar adres) duurt lang of mislukt in eerste instantie. Dit diagnosepad meet DNS apart.

## Symptomen

- Een pagina begint pas na een paar seconden te laden, daarna is hij snel.
- Eerste aanvraag traag, herhaalde aanvraag direct (cache).
- Sommige namen traag en andere niet.
- Interne namen traag of niet gevonden.

## Stap 1: welke DNS-servers gebruikt de client?

```cmd safe
ipconfig /all
```

```powershell safe
Get-DnsClientServerAddress -AddressFamily IPv4
```

```bash safe
resolvectl status
cat /etc/resolv.conf
```

Een eerste server in de lijst die niet reageert, veroorzaakt per query een wachttijd (vaak enkele seconden) voordat de tweede wordt geprobeerd.

## Stap 2: tijd per query meten

```powershell safe
Measure-Command { Resolve-DnsName www.example.com -Server 192.0.2.53 -DnsOnly } | Select-Object TotalMilliseconds
Measure-Command { Resolve-DnsName www.example.com -Server 192.0.2.54 -DnsOnly } | Select-Object TotalMilliseconds
```

```bash safe
dig @192.0.2.53 www.example.com A | grep "Query time"
dig @192.0.2.54 www.example.com A | grep "Query time"
```

Vergelijk beide servers. Een server met time-outs of seconden aan "Query time" is de verdachte. Gebruik documentatieadressen alleen als voorbeeld; vul je eigen resolvers in.

## Stap 3: eerste en herhaalde vraag

De eerste query laat zien of de resolver de naam uit de cache kan geven. Herhaal dezelfde vraag; is de tweede veel sneller, dan is de resolver of de upstream-keten traag.

## Stap 4: zoeksuffixen en korte namen

Bij een korte naam (zoals `server01`) probeert de client achtereenvolgens de DNS-zoeksuffixen, en op Windows kan daarna LLMNR of NetBIOS volgen. Een lange suffixlijst of een niet-bestaande suffix levert meerdere mislukte queries op.

```powershell safe
Get-DnsClientGlobalSetting | Select-Object SuffixSearchList
Get-DnsClient | Select-Object InterfaceAlias, ConnectionSpecificSuffix
```

Gebruik waar mogelijk een volledige naam (FQDN) met een punt achteraan in tests.

## Stap 5: IPv6 en AAAA

Vraagt de client een AAAA-record op en antwoordt een server niet, dan kan dat de totale tijd verlengen. Vergelijk A- en AAAA-queries.

```bash safe
dig @192.0.2.53 www.example.com A | grep "Query time"
dig @192.0.2.53 www.example.com AAAA | grep "Query time"
```

## Stap 6: TCP en grote antwoorden

Als alleen sommige namen traag zijn, test dan TCP/53 (zie het artikel over DNS over TCP en EDNS).

## Stap 7: cache

Een verouderd of fout antwoord in de lokale cache oplossen:

```cmd change
ipconfig /flushdns
```

Dit leegt alleen de lokale cache van de client en lost geen probleem bij de DNS-server zelf op.

## Beslisschema

| Waarneming | Oorzaak |
|---|---|
| Eerste server geeft time-out | verkeerde of onbereikbare resolver; verwijder hem of herstel hem |
| Alleen korte namen traag | zoeksuffixen of LLMNR/NetBIOS-fallback |
| AAAA traag, A snel | resolver of firewall verwerkt AAAA/IPv6 slecht |
| Alle namen traag, ook herhaald | resolver overbelast of upstream traag; bekijk forwarders |
| Alleen grote antwoorden | UDP/TCP-fragmentatie of geblokkeerde TCP/53 |

## Veelvoorkomende fouten

- Een externe resolver als eerste en een interne als tweede configureren op interne clients (interne namen mislukken, daarna trage fallback).
- DNS-servers van de ISP en een interne server door elkaar gebruiken.
- Meten met de lokale cache aan en dan concluderen dat DNS snel is.

## Controle achteraf

Meet na de wijziging dezelfde namen meerdere keren en vergelijk de eerste met de herhaalde meting.

## Waarschuwingen

> [!LET OP] Het aanpassen van DNS-servers op clients raakt alle naamresolutie. Wijzig bij voorkeur via DHCP of beleid en test eerst op één client.
---
id: packet-loss-hop-voor-hop-pathping-mtr
title: Pakketverlies per hop onderzoeken met pathping en mtr
category: netwerken
subcategory: Troubleshooting
description: Hoe je pakketverlies en latency per hop meet, waarom verlies op een tussenliggende hop vaak onschuldig is (ICMP rate limiting) en hoe je echt verlies herkent.
kind: troubleshooting
platform: Windows, Linux
difficulty: gemiddeld
tech: [pathping, mtr, ping, traceroute]
tags: [packet loss, pakketverlies, pathping, mtr, hop, icmp rate limiting, latency, jitter, traceroute, verlies per hop, windows pathping, mtr -rwn, route, provider, bewijs voor provider, tussenhop]
wp: [B1-K1-W1, B1-K2-W2, P2-K1-W1]
related: [ping-tracert-pathping-traceroute, ttl-hop-limit-gedrag, tcp-retransmissies-diagnose, icmp-berichttypen-overzicht, trage-netwerkverbinding-diagnosepad]
status: general
source: Microsoft Learn - pathping | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/pathping | official | niet live gecontroleerd
source: mtr man page | https://man7.org/linux/man-pages/man8/mtr.8.html | official | niet live gecontroleerd
---
## Doel

Een enkele ping zegt weinig over waar pakketten verloren gaan. `pathping` (Windows) en `mtr` (Linux) combineren traceroute en herhaalde pings en tonen verlies en latency per hop.

## Wanneer gebruik je dit?

- Verbinding is af en toe traag of valt weg.
- Je moet aan een provider laten zien waar het probleem zit.
- Je wilt weten of verlies lokaal, bij de provider of bij de bestemming zit.

## Commando's

Windows: `-n` voorkomt naamresolutie en `-q 50` stuurt 50 queries per hop (standaard 100). Het commando duurt enkele minuten omdat het na de route-opsporing statistieken verzamelt.

```cmd safe
pathping -n -q 50 192.0.2.10
```

Linux: `mtr` in rapportmodus (`-r`), brede uitvoer (`-w`), zonder naamresolutie (`-n`) en 100 pakketten per hop (`-c 100`). Eventueel moet het pakket `mtr` worden geïnstalleerd.

```bash safe
mtr -rwn -c 100 192.0.2.10
```

## Uitvoer lezen

Voorbeeld (opgebouwd, documentatieadressen):

```text output
Host            Loss%  Snt  Last  Avg  Best  Wrst
1. 192.168.10.1   0.0   100   1    1    1     3
2. 198.51.100.1   0.0   100   9    9    8    14
3. 198.51.100.2  42.0   100  11   12   10    30
4. 198.51.100.3   0.0   100  12   13   11    25
5. 192.0.2.10     0.0   100  14   14   13    20
```

Hop 3 toont 42 procent verlies, maar hop 4 en 5 zijn 0 procent. Dat betekent dat hop 3 de ICMP-antwoorden beperkt (rate limiting) of de-prioriteert, terwijl het doorgestuurde verkeer wel normaal aankomt. Dat is geen echt verlies.

## Regel: verlies telt als het doorloopt

| Patroon | Betekenis |
|---|---|
| Verlies op één tussenhop, daarna 0 procent | ICMP rate limiting; geen probleem |
| Verlies begint bij een hop en blijft op alle volgende hops | echt verlies vanaf die hop (of op de link ervoor) |
| Alleen verlies op de laatste hop | de bestemming beperkt ICMP of de last is overbelast; test met een echte dienst |
| Latency stijgt abrupt en blijft hoog | een trage of verzadigde link op dat punt |
| Latency pieken op één hop, daarna normaal | de hop stelt ICMP-afhandeling uit |

## Aanvullende tests

Een echte transportlaagtest gebruikt TCP, bijvoorbeeld iperf3 (zie het iperf3-artikel) en kijkt in een capture naar retransmissies.

```bash safe
iperf3 -c 192.168.10.50 -u -b 10M
```

Met `-u` (UDP) toont iperf3 ook verlies en jitter bij de ontvanger.

## Veelvoorkomende fouten

- Een provider een melding sturen op basis van verlies op één tussenhop.
- Te weinig pakketten sturen: met 10 pakketten per hop zegt 10 procent weinig.
- De test uitvoeren vanaf Wi-Fi en de eerste hop (draadloos) niet als bron van verlies meenemen.
- Asymmetrische routes negeren: verlies kan op het terugpad zitten, wat je niet ziet in de heenroute.

## Controle achteraf

Herhaal de meting op verschillende tijdstippen (druk en rustig) en bewaar de rapporten als bewijs bij de melding of het ticket.

## Waarschuwingen

> [!LET OP] Trace- en pingmetingen genereren verkeer richting derden. Gebruik beperkte aantallen en voer ze alleen uit naar bestemmingen waarvoor dat acceptabel is.
---
id: tcp-window-bandwidth-delay-product
title: Doorvoer en TCP-window: bandwidth-delay product en window scaling
category: netwerken
subcategory: Transportlaag
description: Waarom een snelle verbinding met hoge latency toch traag kan zijn, hoe je het bandwidth-delay product berekent en hoe window scaling en parallelle streams dit oplossen.
kind: concept
platform: Windows, Linux
difficulty: gevorderd
tech: [TCP, iperf3, Wireshark]
tags: [tcp window, window scaling, bandwidth-delay product, bdp, rtt, latency, doorvoer, throughput, receive window, rcv_wnd, tcp_rmem, auto-tuning, rfc 7323, iperf3 -P, iperf3 -w, lfn, long fat network, wan, tcp.window_size]
wp: [B1-K1-W1, B1-K2-W2]
related: [bandbreedte-berekeningen, iperf3-doorvoersnelheid-meten, tcp-zero-window-diagnose, tcp-retransmissies-diagnose, mtu-mss-fragmentatie-pmtud]
status: official
source: RFC 7323 - TCP Extensions for High Performance | https://www.rfc-editor.org/rfc/rfc7323 | official | niet live gecontroleerd
---
## Doel

TCP stuurt niet onbeperkt data zonder bevestiging: de ontvanger adverteert een window (hoeveel bytes de zender mag versturen voor een ACK nodig is). Op een verbinding met hoge latency beperkt dit de doorvoer, ook als de bandbreedte hoog is.

## De formule

Maximale doorvoer per verbinding = window / RTT

Bandwidth-delay product (BDP) = bandbreedte x RTT. Dit is de hoeveelheid data die "onderweg" is. Het window moet minimaal het BDP zijn om de link te vullen.

## Rekenvoorbeelden

| Situatie | Berekening | Uitkomst |
|---|---|---|
| Window 65.535 bytes, RTT 20 ms | 65.535 x 8 / 0,020 | ongeveer 26,2 Mbit/s |
| Window 65.535 bytes, RTT 1 ms (LAN) | 65.535 x 8 / 0,001 | ongeveer 524 Mbit/s |
| BDP voor 1 Gbit/s met RTT 20 ms | 1.000.000.000 x 0,020 / 8 | 2.500.000 bytes (2,5 MB) |
| BDP voor 100 Mbit/s met RTT 50 ms | 100.000.000 x 0,050 / 8 | 625.000 bytes |

Een window van 64 KB (het oorspronkelijke maximum) is dus te klein voor snelle verbindingen met een RTT van tientallen milliseconden.

## Window scaling

Het window-veld in de TCP-header is 16 bits. De window scale-optie (RFC 7323), die tijdens de handshake in SYN en SYN-ACK wordt onderhandeld, vermenigvuldigt het met een factor 2^shift (shift maximaal 14). Zo is een window van bijna 1 GiB mogelijk. Beide kanten moeten de optie in de handshake sturen; stript een middlebox hem, dan valt de doorvoer terug naar 64 KB per RTT.

## Commando's

Windows: auto-tuning van de ontvangstwindow bekijken.

```cmd safe
netsh int tcp show global
```

Zoek de regel "Receive Window Auto-Tuning Level".

Linux: instellingen van de TCP-buffers en window scaling lezen.

```bash safe
sysctl net.ipv4.tcp_window_scaling
sysctl net.ipv4.tcp_rmem net.ipv4.tcp_wmem
```

Doorvoer testen met iperf3, eerst met één stream en daarna met meerdere parallelle streams (`-P 4`); als parallel veel sneller is, beperkt een window of verlies de enkele verbinding.

```bash safe
iperf3 -c 192.168.10.50
iperf3 -c 192.168.10.50 -P 4
```

Window in een capture bekijken (Wireshark display filter / kolom):

```text safe
tcp.window_size_value
tcp.options.wscale.shift
```

## Wat te doen bij een trage lange verbinding

1. Controleer in de handshake of beide kanten window scaling gebruiken.
2. Controleer dat auto-tuning is ingeschakeld en dat buffers groot genoeg zijn.
3. Controleer verlies: bij verlies halveert TCP zijn snelheid en herstelt traag, zeker bij hoge RTT.
4. Gebruik parallelle streams of een transfertool die dat ondersteunt.

## Veelvoorkomende fouten

- Bandbreedte kopen terwijl het window de beperking is.
- Auto-tuning uitzetten omdat een oud advies dat zegt.
- Een firewall of WAN-optimizer die TCP-opties strippen negeren.
- iperf3 met een te klein window (`-w`) testen en de uitkomst voor de netwerksnelheid aanzien.

## Controle achteraf

Meet na een wijziging opnieuw met dezelfde testopzet en vergelijk enkele stream met parallelle streams.

## Waarschuwingen

> [!LET OP] Het verhogen van buffergroottes op servers met veel verbindingen verbruikt geheugen. Pas systeemwijde TCP-instellingen alleen aan met een meting en een terugdraaiplan.
---
id: collision-domain-broadcast-domain-uitleg
title: Collision domain en broadcast domain: hub, switch, router en VLAN
category: netwerken
subcategory: Netwerkmodellen en protocollen
description: Wat een collision domain en een broadcast domain zijn, hoe hub, bridge, switch, router en VLAN's ze begrenzen en waarom dat voor prestaties en ontwerp uitmaakt.
kind: concept
platform: Algemeen
difficulty: beginner
tech: [Ethernet, switch, router, VLAN]
tags: [collision domain, broadcast domain, botsingsdomein, broadcastdomein, hub, switch, bridge, router, vlan, csma/cd, half duplex, full duplex, layer 2, layer 3, segmentatie, broadcaststorm, ontwerp]
wp: [B1-K1-W1, B1-K2-W1]
related: [osi-en-tcpip-model, multicast-broadcast-unicast-uitleg, ethernet-frame-mac-adres-oui, cisco-vlan-ontwerp-voorbeeld, stp-loop-mac-flap-incident]
status: general
source: IEEE 802.3 Ethernet (CSMA/CD in half-duplex) | https://www.ieee802.org/3/ | unverified | niet live gecontroleerd; hoofd-URL
---
## Doel

Twee begrippen die vaak in examens en bij netwerkontwerp terugkomen: het collision domain (waar frames kunnen botsen) en het broadcast domain (waar een broadcast binnenkomt).

## Begrippen

- Collision domain: het deel van het netwerk waarin twee gelijktijdig zendende apparaten een botsing veroorzaken. Dit speelt alleen bij gedeeld medium en half duplex (CSMA/CD).
- Broadcast domain: alle apparaten die een broadcast op laag 2 (`ff:ff:ff:ff:ff:ff`) ontvangen.

## Per apparaat

| Apparaat | Laag | Collision domains | Broadcast domains |
|---|---|---|---|
| Hub (repeater) | 1 | een voor alle poorten | een |
| Bridge/switch | 2 | een per poort | een (zonder VLAN's) |
| Switch met VLAN's | 2 | een per poort | een per VLAN |
| Router (of layer 3-switch tussen VLAN's) | 3 | een per interface | een per interface/VLAN |

Een moderne switch met full-duplex-poorten kent geen botsingen meer: elk poortsegment is een eigen "domein" met alleen een host en de poort.

## Voorbeeld tellen

Een netwerk: een router met twee interfaces; aan elke interface een switch met 4 aangesloten computers (alle poorten full duplex); de twee switches zijn alleen via de router verbonden.

- Broadcast domains: 2 (een per routerinterface).
- Collision domains: elke koppeling is een eigen domein, dus 4 computers + 1 routerpoort per switch = 5 per switch, samen 10 (de router- en switchpoort van dezelfde koppeling tellen als 1).

> [!INFO] Tellen wisselt per bron (sommige tellen een koppeling als 1, anderen niet). Controleer de tel-regel van je cursus of examen.

## Waarom het ertoe doet

- Een groot broadcast domain geeft veel broadcastverkeer (ARP, DHCP, ontdekken) en verslechtert prestaties en beveiliging.
- Een lus in het layer 2-netwerk zonder spanning tree zorgt voor een broadcaststorm.
- VLAN's verkleinen broadcast domains; verkeer tussen VLAN's moet via een router.
- Bij ontwerp streeft men vaak naar maximaal enkele honderden hosts per VLAN, afhankelijk van de omgeving. Dit is een vuistregel, geen norm.

## Commando's

Zien hoeveel broadcasts je ontvangt (Wireshark display filter):

```text safe
eth.dst == ff:ff:ff:ff:ff:ff
```

Interface-statistieken (multicast en broadcast, indien beschikbaar):

```bash safe
ip -s link show eth0
```

Het gedrag van de duplexinstelling controleren (een mismatch veroorzaakt "late collisions"):

```bash safe
ethtool eth0
```

```powershell safe
Get-NetAdapter | Select-Object Name, LinkSpeed, FullDuplex
```

## Veelvoorkomende fouten

- Denken dat een switch een broadcast domain splitst; dat doet alleen een router of een VLAN.
- Een router alleen als "internetapparaat" zien en vergeten dat hij broadcast domains scheidt.
- Collision domains tellen in een volledig full-duplex netwerk als iets anders dan "een per koppeling".
- Een duplex mismatch niet herkennen: gebruikers klagen over trage verbindingen terwijl de link up is.

## Controle achteraf

Controleer na een wijziging in VLAN's dat hosts alleen broadcasts van hun eigen VLAN zien en dat communicatie tussen VLAN's via de router verloopt.

## Waarschuwingen

> [!LET OP] Het verkleinen van een broadcast domain verandert adressering en routering. Plan wijzigingen en test ze eerst in een onderhoudsvenster.
---
id: arp-incomplete-failed-diagnose
title: ARP-problemen diagnosticeren: incomplete, failed en onverwachte MAC-adressen
category: netwerken
subcategory: Troubleshooting
description: Wat "incomplete", "FAILED" of een verkeerd MAC-adres in de ARP-cache betekent, hoe gratuitous ARP en proxy ARP werken en hoe je een host met ping en een capture onderzoekt.
kind: troubleshooting
platform: Windows, Linux
difficulty: gemiddeld
tech: [ARP, Wireshark, iproute2]
tags: [arp, incomplete, failed, stale, reachable, arp-cache, arp -a, ip neigh, gratuitous arp, proxy arp, arp probe, arp request, arp reply, mac-adres, same subnet, subnetmasker, vlan, onbereikbaar, destination host unreachable]
wp: [B1-K1-W1, B1-K2-W2, P2-K1-W1]
related: [arp-route-ip-neigh, arp-nat-pat-uitleg, ipv4-duplicate-adres-diagnose, nd-versus-arp-neighbor-discovery, ethernet-frame-mac-adres-oui]
status: general
source: RFC 826 - An Ethernet Address Resolution Protocol | https://www.rfc-editor.org/rfc/rfc826 | official | niet live gecontroleerd
source: RFC 5227 - IPv4 Address Conflict Detection | https://www.rfc-editor.org/rfc/rfc5227 | official | niet live gecontroleerd
---
## Doel

ARP zet binnen een subnet een IPv4-adres om naar een MAC-adres. Als dat niet lukt, kan de host geen frames sturen en lijkt de bestemming onbereikbaar terwijl het IP-adres goed staat. Dit artikel helpt de oorzaak vinden.

## Symptomen

- Ping naar een host in het eigen subnet geeft op Windows `Reply from <eigen-ip>: Destination host unreachable`.
- Op Linux toont `ip neigh` de status `FAILED` of `INCOMPLETE` voor het doeladres.
- Een host is af en toe bereikbaar, daarna weer niet.
- Het MAC-adres bij een IP-adres klopt niet.

## Stap 1: ARP-cache bekijken

```bash safe
ip neigh show
```

```cmd safe
arp -a
```

Betekenis van de Linux-statussen: `REACHABLE` (recent bevestigd), `STALE` (oud, wordt bij gebruik gecontroleerd), `DELAY` of `PROBE` (bevestiging loopt), `INCOMPLETE` (vraag gesteld, nog geen antwoord) en `FAILED` (geen antwoord ontvangen). Windows toont in `arp -a` het type `dynamic` of `static` en in `Get-NetNeighbor` de status Reachable, Stale, Incomplete of Unreachable.

## Stap 2: past het adres in hetzelfde subnet?

ARP werkt alleen voor bestemmingen die de host in zijn eigen subnet denkt te hebben. Een verkeerd subnetmasker of gateway zorgt dat de host ARP voor een bestemming stuurt die eigenlijk achter de router ligt of andersom.

```cmd safe
ipconfig
```

```bash safe
ip -4 addr show
ip route get 192.168.10.50
```

## Stap 3: gebeurt er iets op de lijn?

Capture op de client en filter op ARP en het doeladres.

```bash safe admin
sudo tcpdump -ni eth0 arp and host 192.168.10.50
```

```text safe
arp.dst.proto_ipv4 == 192.168.10.50
```

- Alleen ARP-requests zonder reply: de bestemming of het pad reageert niet (host uit, VLAN, port security, firewall, kabel).
- Reply van een onverwacht MAC-adres: dubbel IP-adres, proxy ARP of ARP-spoofing.
- Reply wel zichtbaar maar de cache blijft INCOMPLETE: filtering op de lokale host.

## Stap 4: onverwachte replies

Komen er meerdere replies met verschillende MAC-adressen voor hetzelfde IP-adres, dan is er een adresconflict (zie het artikel over IPv4-adresconflicten) of een poging tot spoofing.

## Gratuitous ARP en ARP probe

- ARP probe: een host vraagt voor hij een adres gaat gebruiken of iemand dat adres al heeft (RFC 5227), met bron-IP `0.0.0.0`.
- Gratuitous ARP: een host kondigt zijn eigen adres/MAC aan, bijvoorbeeld na een failover of start, zodat caches worden bijgewerkt.
- Proxy ARP: een router antwoordt namens een ander netwerk met zijn eigen MAC-adres. Het kan hosts met een te groot masker "laten werken", maar maskeert fouten.

## Een cache-item verwijderen (wijzigt iets)

Alleen om te testen na een wijziging: verwijder een dynamisch item zodat de host opnieuw vraagt.

```bash change admin
sudo ip neigh flush dev eth0
```

```cmd change admin
netsh interface ip delete arpcache
```

## Veelvoorkomende fouten

- Een statisch ARP-item aanmaken om een probleem te "verhelpen" en het vergeten.
- Port security of DHCP snooping/DAI op de switch niet meenemen als oorzaak.
- Verkeerd masker op één host (/16 in plaats van /24) waardoor het ARP-verkeer naar niet-bestaande bestemmingen gaat.
- De cache bekijken zonder eerst een ping te sturen, zodat er niets in staat.

## Controle achteraf

Controleer dat de bestemming na het herstel een geldig MAC-adres in de cache krijgt, de status REACHABLE heeft en een ping slaagt.

## Waarschuwingen

> [!LET OP] ARP-cache leegmaken verstoort kort verkeer van die host. Doe dat niet op servers in productie zonder noodzaak.
