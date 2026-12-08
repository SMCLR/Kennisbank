---
id: netwerk-bgp-as-path-local-preference-med-basis
title: BGP-padselectie met AS_PATH, Local Preference en MED
category: netwerken
subcategory: Routing
description: Legt uit hoe BGP met Local Preference, AS_PATH en MED het beste pad kiest voor uitgaand en inkomend verkeer.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, BGP, Routing, TCP/IP]
tags: [bgp, as-path, local-preference, med, padselectie, path-selection, ebgp, ibgp, autonomous-system, routing, multi-homing, verkeerssturing]
wp: [B1-K2-W1, P2-K2-W1]
related: [bgp-ospf-rip-routing-concepten, netwerk-ospf-cost-hello-dead-timers-afstemmen, netwerk-traceroute-mtr-pakketverlies-correct-lezen, firewall-zones-dmz-stateful-nat]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe BGP tussen meerdere routes naar hetzelfde prefix het beste pad kiest en hoe je met Local Preference, AS_PATH en MED verkeer gericht over twee of meer uplinks stuurt.

## Werking van BGP-padattributen

BGP (Border Gateway Protocol) is een path-vectorprotocol dat routes uitwisselt tussen Autonomous Systems (AS). Zodra een router hetzelfde netwerk via meerdere buren leert, loopt BGP stap voor stap een vaste beslisboom af. In de praktijk zijn drie attributen het belangrijkst voor MBO-4 netwerkbeheer en multi-homing.

| Attribuut | Verkeersrichting | Scope | Voorkeur | Typische toepassing |
| --- | --- | --- | --- | --- |
| Local Preference (`LocPrf`) | Uitgaand verkeer | Alleen binnen eigen AS (iBGP) | Hoogste waarde wint (standaard 100) | Primaire ISP kiezen voor al het uitgaande verkeer |
| `AS_PATH` | Uitgaand en inkomend | Wereldwijd (eBGP en iBGP) | Kortste lijst van AS-nummers wint | Luspreventie en sturen van inkomend verkeer via AS-path prepending |
| MED (`Metric`) | Inkomend verkeer | Tussen twee aangrenzende AS'en | Laagste waarde wint (standaard 0) | Voorkeurs-ingang aangeven bij dubbele koppeling naar dezelfde ISP |

De volgorde in de BGP-beslisboom is cruciaal: `Local Preference` wordt eerst vergeleken, daarna de lengte van `AS_PATH`, en pas later `MED`. Daardoor overschrijft een hogere Local Preference een langer AS-pad.

***

## Diagnosecommando's

Bekijk op een Linux-router met FRRouting (FRR) de BGP-buren en de geselecteerde padattributen voor een specifiek prefix:

```bash safe
vtysh -c "show bgp ipv4 unicast summary"
vtysh -c "show bgp ipv4 unicast 203.0.113.0/24"
```

Op een standaard router-CLI (zoals Cisco IOS of vergelijkbaar) gebruik je deze leescommando's:

```text safe
show ip bgp summary
show ip bgp 203.0.113.0/24
show ip route bgp
```

## Voorbeeld

Onderstaande uitvoer toont twee paden naar `203.0.113.0/24`. Het pad via `198.51.100.1` krijgt de markering `*>` (geldig en beste pad) omdat `LocPrf` 200 hoger is dan 100, ook al is het `AS_PATH` via `198.51.100.5` korter.

```text output
BGP table version is 14, local router ID is 192.0.2.1
Status codes: s suppressed, d damped, h history, * valid, > best, i - internal
Origin codes: i - IGP, e - EGP, ? - incomplete

   Network          Next Hop            Metric LocPrf Weight Path
*> 203.0.113.0/24   198.51.100.1            20    200      0 65100 65200 i
*  203.0.113.0/24   198.51.100.5            10    100      0 65300 i
```

## Veelvoorkomende fouten

- **Local Preference naar een eBGP-buur willen meesturen:** `LocPrf` verlaat het eigen AS niet; de buur-ISP negeert of stript dit attribuut.
- **MED vergelijken tussen twee verschillende ISP's:** Standaard vergelijkt BGP de `MED`-waarde alleen voor routes uit hetzelfde aangrenzende AS.
- **Overmatig AS-path prepending toepassen:** Te veel herhalingen van je eigen AS-nummer garanderen geen omschakeling als een andere ISP een hogere Local Preference op klantroutes zet.
- **Vergeten van een soft reset na route-map wijziging:** Zonder `clear bgp ... soft` blijven oude attributen actief tot de sessie opnieuw opbouwt.

## Controle achteraf

- Controleer met `show bgp ipv4 unicast` of exact het verwachte pad met `*>` als beste route is gemarkeerd.
- Verifieer dat de gewenste route ook daadwerkelijk in de forwarding table (`show ip route bgp`) is opgenomen.
- Test met een traceroute naar een extern doelwit of het uitgaande verkeer via de juiste uplink vertrekt.
---
id: netwerk-ospf-cost-hello-dead-timers-afstemmen
title: OSPF Cost, Hello- en Dead-timers afstemmen
category: netwerken
subcategory: Routing
description: Legt uit hoe je OSPF-padkosten via reference bandwidth berekent en Hello- en Dead-timers veilig op elkaar afstemt.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, OSPF, Routing, TCP/IP]
tags: [ospf, ospf-cost, reference-bandwidth, hello-timer, dead-timer, adjacency, neighbor, link-state, routing, spf, convergence, netwerkbeheer]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [bgp-ospf-rip-routing-concepten, netwerk-bgp-as-path-local-preference-med-basis, netwerk-traceroute-mtr-pakketverlies-correct-lezen, qos-concept]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat OSPF trage en snelle verbindingen gelijk behandelt door de `reference-bandwidth` correct in te stellen, en burenrelaties stabiel houden met passende Hello- en Dead-timers.

## OSPF Cost en Reference Bandwidth

OSPF berekent de kosten van elke interface met de formule `Cost = Reference Bandwidth / Interface Bandwidth` (afgerond naar beneden, met een minimum van `1`). De standaard referentiebandbreedte is `100 Mbps`. Daardoor krijgen een 100 Mbps-, 1 Gbps- en 10 Gbps-link allemaal cost `1`, waardoor OSPF mogelijk verkeer over een tragere lijn stuurt.

| Interfacesnelheid | Cost bij 100 Mbps ref (standaard) | Cost bij 10.000 Mbps ref (10G) | Cost bij 100.000 Mbps ref (100G) |
| --- | --- | --- | --- |
| 100 Mbps (FastEthernet) | 1 | 100 | 1000 |
| 1 Gbps (GigabitEthernet) | 1 | 10 | 100 |
| 10 Gbps (TenGigabitEthernet) | 1 | 1 | 10 |

Verhoog de `auto-cost reference-bandwidth` altijd uniform op alle OSPF-routers binnen het volledige OSPF-domein, zodat iedere router dezelfde schaal gebruikt.

## Hello- en Dead-timers

Routers ontdekken elkaar en bewaken verbindingen via Hello-pakketten. Als er binnen de Dead-timer geen Hello is ontvangen, verklaart de router de buur dood en herrekent de SPF-boom. Op standaard Ethernet-segmenten (broadcast) en point-to-point-links is de Hello-timer `10` seconden en de Dead-timer `40` seconden (meestal 4 keer Hello). Op NBMA-netwerken is dit standaard `30` en `120` seconden. Beide waarden moeten op aangrenzende interfaces exact gelijk zijn, anders ontstaat er geen adjacency.

***

## Diagnosecommando's

Controleer op een Linux-router met FRR de OSPF-buren, kosten en actieve timers per interface:

```bash safe
vtysh -c "show ip ospf neighbor"
vtysh -c "show ip ospf interface eth0"
```

Op een router-CLI gebruik je deze standaard controlecommando's:

```text safe
show ip ospf neighbor
show ip ospf interface GigabitEthernet0/1
show ip ospf
```

## Voorbeeld

In deze uitvoer is zichtbaar dat `eth0` een cost van `10` heeft (bij een referentiebandbreedte van 10 Gbps op een 1 Gbps-link) en dat de timers op `Hello 10, Dead 40` staan terwijl buur `10.0.0.2` de status `FULL` heeft.

```text output
eth0 is up
  Internet Address 10.10.12.1/30, Area 0.0.0.0
  Router ID 10.0.0.1, Network Type POINTTOPOINT, Cost: 10
  Timer intervals configured, Hello 10s, Dead 40s, Wait 40s, Retransmit 5
  Neighbor Count is 1, Adjacent neighbor count is 1

Neighbor ID     Pri State           Dead Time Address         Interface
10.0.0.2          1 Full/-            34.120s 10.10.12.2      eth0:10.10.12.1
```

## Veelvoorkomende fouten

- **Reference bandwidth slechts op een deel van de routers verhogen:** Dit veroorzaakt asymmetrische routing omdat routers dezelfde link verschillend waarderen.
- **Timers aan een kant verlagen:** Een mismatch tussen Hello- of Dead-timers verhindert direct het opbouwen van de OSPF-adjacency.
- **Timers te agressief verlagen zonder BFD:** Zeer korte OSPF-timers (bijvoorbeeld 1s/3s) zorgen bij korte CPU-pieken voor klapperende routes; gebruik liever BFD voor sub-seconde detectie.
- **Verkeerd netwerktype op een zijde:** Als een kant op `broadcast` staat en de andere op `point-to-point`, bouwen buren soms wel `FULL` op maar komen routes niet goed in de tabel.

## Controle achteraf

- Controleer met `show ip ospf neighbor` dat alle verwachte buren stabiel in status `FULL` staan (of `2WAY` tussen DROTHER-routers op een broadcast-segment).
- Verifieer met `show ip ospf interface` dat de getoonde `Cost`, `Hello` en `Dead` overeenkomen met het netwerkontwerp.
- Bevestig in `show ip route ospf` dat de totale padmetric nu duidelijk de snelste link verkiest.
---
id: netwerk-voip-sip-rtp-nat-alg-problemen
title: VoIP-problemen met SIP, RTP, NAT en SIP ALG oplossen
category: netwerken
subcategory: Troubleshooting
description: Helpt bij het opsporen en verhelpen van eenrichtingsgeluid, mislukte gespreksopbouw en SIP ALG-conflicten achter NAT.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, VoIP, SIP, RTP, NAT]
tags: [voip, sip, rtp, nat, sip-alg, one-way-audio, eenrichtingsgeluid, sdp, firewall, telefonie, udp, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [arp-nat-pat-uitleg, firewall-zones-dmz-stateful-nat, qos-concept, netwerk-traceroute-mtr-pakketverlies-correct-lezen]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Systematisch achterhalen waarom VoIP-gesprekken wel overgaan maar geen geluid of eenrichtingsgeluid geven, en hoe NAT en SIP ALG hierbij een rol spelen.

## Verschil tussen SIP en RTP achter NAT

VoIP splitst het verkeer in twee gescheiden stromen. `SIP` (meestal UDP/TCP poort `5060` of TLS `5061`) regelt registratie, opbellen en ophangen. In de inhoud van SIP-berichten zit een `SDP`-blok (Session Description Protocol) waarin het toestel aangeeft op welk IP-adres en welke UDP-poort het de spraak wil ontvangen. De spraak zelf loopt via `RTP` over dynamische UDP-poorten (vaak tussen `10000` en `20000`).

Een standaard NAT-router vertaalt alleen de IP- en UDP-headers, niet de inhoud van het SDP-blok. Als een toestel zijn lokale IP-adres (zoals `192.168.10.25`) in SDP zet, kan de externe VoIP-centrale daar geen RTP-pakketten naartoe sturen.

| Symptoom | Meest waarschijnlijke oorzaak | Betrokken onderdeel | Eerste controle |
| --- | --- | --- | --- |
| Toestel gaat over, maar een kant hoort niets | Prive-IP in SDP of geblokkeerde RTP-poorten | NAT / SDP / Firewall | Controleer `c=IN IP4` in SIP INVITE en UDP-regels |
| Gesprek verbreekt na exact 30 seconden | `ACK` bereikt de beller niet door fout `Contact`-adres | SIP ALG / NAT-mapping | Vergelijk `Contact`-header voor en na de firewall |
| Registratie faalt of valt willekeurig weg | UDP NAT-timeout te kort voor SIP-registratie | Firewall state table | Controleer UDP-session timeout vs SIP keep-alive |
| Haperend of vervormd geluid | Pakketverlies, jitter of ontbrekende QoS | WAN-link / Router | Meet jitter/loss en controleer DSCP EF (46) |

Veel routers hebben standaard `SIP ALG` (Application Layer Gateway) aanstaan om SDP-adressen automatisch te herschrijven. In moderne cloud-VoIP-omgevingen met een Session Border Controller (SBC) of STUN veroorzaakt SIP ALG echter vaak dubbele of kapotte herschrijvingen. Uitschakelen van SIP ALG op de lokale router lost de meeste vage VoIP-storingen direct op.

***

## Diagnosecommando's

Leg op een Linux-gateway of spiegelpoort zowel SIP-signalering als een deel van het RTP-verkeer vast:

```bash safe
sudo tcpdump -i eth0 -nn -A 'udp port 5060'
sudo tcpdump -i eth0 -nn 'udp portrange 10000-20000'
```

Controleer op de router of firewall de instellingen voor ALG en UDP-sessietimeouts:

```text safe
show ip nat translations
show running-config | include sip
```

## Voorbeeld

In deze SIP-capture staat een RFC1918-adres (`192.168.10.25`) in zowel `Contact` als de SDP-regel `c=IN IP4`. De externe PBX probeert audio naar dit onbereikbare interne adres te sturen, met eenrichtingsgeluid als gevolg.

```text output
INVITE sip:0205550199@pbx.voorbeeld.nl SIP/2.0
Via: SIP/2.0/UDP 192.168.10.25:5060;branch=z9hG4bK776asdhds
Contact: <sip:201@192.168.10.25:5060>
Content-Type: application/sdp

v=0
o=201 8000 8000 IN IP4 192.168.10.25
c=IN IP4 192.168.10.25
m=audio 16384 RTP/AVP 8 0 101
```

## Veelvoorkomende fouten

- **SIP ALG aan laten terwijl de VoIP-provider zelf NAT-traversal doet:** De router verminkt headers of verwijdert parameters waar de SBC op vertrouwt.
- **Alleen poort 5060 openzetten op de firewall:** Signalering werkt dan wel, maar RTP-audio op hoge UDP-poorten wordt geblokkeerd.
- **Dubbele NAT over het hoofd zien:** Een modem-router van de ISP in router-mode voor de eigen firewall maakt SIP/RTP-vertaling extra kwetsbaar.
- **SIP over TLS vergeten bij packet capture:** Bij TLS (poort 5061) kan SIP ALG de versleutelde payload niet lezen en zie je SDP-velden niet leesbaar in `tcpdump`.

## Controle achteraf

- Plaats een testgesprek van intern naar extern en andersom en controleer of spraak direct in beide richtingen hoorbaar is.
- Houd het testgesprek minimaal twee minuten open om uit te sluiten dat een ontbrekende `ACK` of korte UDP-timeout de lijn verbreekt.
- Controleer in de packet capture dat RTP-pakketten in beide richtingen over dezelfde NAT-mapping lopen.
---
id: netwerk-ddos-syn-flood-amplificatie-mitigatie-concept
title: DDoS-aanvallen: SYN-flood, amplificatie en mitigatie
category: netwerken
subcategory: Netwerkbeveiliging
description: Beschrijft de werking van SYN-floods en UDP-amplificatieaanvallen en welke mitigaties op host-, firewall- en ISP-niveau werken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Netwerkbeveiliging, TCP/IP, DDoS]
tags: [ddos, syn-flood, syn-cookies, amplificatie, reflectie, dns-amplificatie, ntp, rate-limiting, scrubbing, mitigatie, netwerkbeveiliging, tcp-handshake]
wp: [B1-K2-W2, P2-K2-W1]
related: [firewall-zones-dmz-stateful-nat, qos-concept, netwerk-bgp-as-path-local-preference-med-basis, netwerk-traceroute-mtr-pakketverlies-correct-lezen]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onderscheid maken tussen verbindingsuitputting (SYN-flood) en volumetrische reflectie- of amplificatieaanvallen, en per aanvalstype de juiste tegenmaatregel kiezen.

## Hoe een SYN-flood werkt

Bij een normale TCP-verbinding wisselen client en server `SYN`, `SYN-ACK` en `ACK` uit. Na ontvangst van een `SYN` reserveert de server geheugen in zijn wachtrij voor half-open verbindingen (`SYN_RECV`). Bij een SYN-flood stuurt een botnet grote aantallen `SYN`-pakketten met vervalste bronadressen zonder ooit een `ACK` terug te sturen. De wachtrij raakt vol, waardoor legitieme gebruikers geen nieuwe sessies meer kunnen opzetten.

## Hoe reflectie en amplificatie werken

Bij een reflectie- en amplificatieaanval misbruikt de aanvaller UDP-diensten zonder handshake, zoals open DNS-resolvers, NTP-servers of verkeerd geconfigureerde Memcached-instances. De aanvaller stuurt kleine verzoeken met het IP-adres van het slachtoffer als gespooft bronadres. De misbruikte servers sturen veel grotere antwoorden naar het slachtoffer (versterkingsfactor 10x tot meer dan 50x), waardoor de internetverbinding volledig verzadigt.

| Aanvalstype | Wat raakt uitgeput | Herkenbaar signaal | Effectieve mitigatie |
| --- | --- | --- | --- |
| SYN-flood | State table van firewall of TCP-backlog van server | Honderden/duizenden `SYN-RECV`-sessies met willekeurige bron-IP's | SYN cookies, SYN proxy op firewall, verhoogde backlog |
| UDP-amplificatie (DNS/NTP) | Bandbreedte van de WAN-uplink | Enorme piek in inkomend UDP-verkeer vanaf poort 53 of 123 | Upstream scrubbing center, ISP rate-limiting, BGP RTBH |
| Applicatie-DDoS (HTTP-flood) | CPU, RAM of database-connecties | Normale TCP-handshakes maar extreem veel dure requests | WAF, rate-limiting per sessie, caching/CDN |

Een lokale firewall kan een SYN-flood met een SYN proxy vaak nog opvangen, maar zodra een volumetrische amplificatieaanval de eigen uplink vult, moet filtering stroomopwaarts gebeuren bij de ISP of een DDoS-scrubbingdienst.

***

## Diagnosecommando's

Controleer op een Linux-server het aantal half-open TCP-verbindingen en of SYN cookies actief zijn:

```bash safe
ss -tan state syn-recv | wc -l
sysctl net.ipv4.tcp_syncookies net.ipv4.tcp_max_syn_backlog
```

Inspecteer verdachte pieken in binnenkomende SYN-pakketten of UDP-antwoorden vanaf poort 53 of 123:

```bash safe
sudo tcpdump -i eth0 -nn -c 50 'tcp[tcpflags] == tcp-syn or udp src port 53 or udp src port 123'
```

## Voorbeeld

Onderstaande uitvoer laat een sterke toename van `SYN-RECV`-sessies op poort 443 zien, terwijl `net.ipv4.tcp_syncookies = 1` voorkomt dat de backlog direct nieuwe geldige verbindingen weigert.

```text output
1842
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_max_syn_backlog = 4096

State     Recv-Q Send-Q Local Address:Port   Peer Address:Port
SYN-RECV  0      0      203.0.113.10:443     198.51.100.44:51822
SYN-RECV  0      0      203.0.113.10:443     198.51.100.91:60114
```

## Veelvoorkomende fouten

- **Proberen een verzadigde uplink lokaal te blokkeren:** Een firewallregel op je eigen router dropt pakketten pas nadat ze de WAN-lijn al hebben volgestopt.
- **Open resolvers laten draaien op publieke servers:** Een eigen DNS-server die recursie toestaat voor het hele internet wordt zelf misbruikt als versterker.
- **Geen bronadresvalidatie (BCP 38) op uitgaande netwerken:** Zonder egress-filtering op eigen subnetten kunnen gecompromitteerde hosts IP-spoofing uitvoeren.
- **Geen draaiboek voor ISP-contact:** Tijdens een aanval kost het zoeken naar noodnummers of BGP blackhole-communities waardevolle minuten.

## Controle achteraf

- Controleer of `net.ipv4.tcp_syncookies` op `1` staat op publiek bereikbare Linux-servers en of de firewall SYN-proxy ondersteunt.
- Verifieer dat externe DNS- en NTP-diensten geen open recursie of `monlist`-antwoorden geven aan onbekende bronnen.
- Leg contactgegevens en escalatieprocedures voor DDoS-mitigatie met de ISP vast in het beheerplan.
---
id: netwerk-traceroute-mtr-pakketverlies-correct-lezen
title: Traceroute en MTR: pakketverlies en latency correct lezen
category: netwerken
subcategory: Troubleshooting
description: Leert hoe je MTR- en traceroute-uitvoer betrouwbaar interpreteert en vals pakketverlies door ICMP rate-limiting herkent.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, TCP/IP, ICMP, Troubleshooting]
tags: [traceroute, mtr, pakketverlies, packet-loss, latency, jitter, icmp-rate-limiting, control-plane, hop, ttl, routing, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [ping-tracert-pathping-traceroute, qos-concept, netwerk-bgp-as-path-local-preference-med-basis, netwerk-ospf-cost-hello-dead-timers-afstemmen]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat je verkeerde conclusies trekt uit `traceroute` of `mtr` door onderscheid te maken tussen router-CPU-beperkingen en echt pakketverlies op het netwerkpad.

## Control plane versus data plane

Een router verwerkt gewoon doorgaand verkeer in de snelle `data plane` (hardware/ASIC). Zodra een traceroute- of MTR-pakket met verlopende TTL aankomt, moet de router zelf een `ICMP Time Exceeded`-bericht genereren op de `control plane` (CPU). Om de CPU te beschermen passen providers `Control Plane Policing` (CoPP) of ICMP rate-limiting toe. De router negeert dan een deel van de MTR-probes, terwijl het echte gebruikersverkeer zonder enig verlies wordt doorgestuurd.

Daarom geldt een gouden vuistregel: **pakketverlies op een tussenliggende hop dat op latere hops weer naar 0% zakt, is bijna altijd vals alarm.**

| Patroon in MTR-rapport | Betekenis | Echt netwerkprobleem? | Vervolgstap |
| --- | --- | --- | --- |
| Verlies op hop 3, maar 0% op hop 4 en einddoel | ICMP rate-limiting op control plane van hop 3 | Nee | Negeren; focus op eind-tot-eindmeting |
| Verlies begint bij hop 4 en blijft zichtbaar t/m einddoel | Congestie, kapotte link of slechte router bij hop 4 | Ja | Controleer retouroute en meld met MTR-bewijs bij beheerder/ISP |
| Plotselinge latency-sprong die hoog blijft tot einddoel | Geografische afstand, druk segment of omleiding | Mogelijk | Vergelijk met normale baseline en controleer routingpad |
| Alleen `???` op een tussenliggende hop | Router reageert helemaal niet op TTL-verloop | Nee | Normaal gedrag als volgende hops wel antwoorden |

Let daarnaast op asymmetrische routing: het heenpad en het terugpad lopen op internet vaak via verschillende routers. Een hoge latency op hop 5 kan daardoor ook ontstaan op de terugweg naar jouw werkstation.

***

## Diagnosecommando's

Draai een statisch MTR-rapport met 50 pakketten zonder DNS-vertraging en met AS-nummers:

```bash safe
mtr -rwznc 50 203.0.113.10
```

Test met TCP-probes op poort 443 wanneer ICMP onderweg wordt gefilterd, of gebruik een klassieke traceroute zonder reverse DNS:

```bash safe
sudo mtr -rwzn -T -P 443 -c 30 203.0.113.10
traceroute -n 203.0.113.10
```

## Voorbeeld

In dit rapport lijkt hop 3 ernstig pakketverlies (`42.0%`) te hebben. Omdat hop 4 en eindbestemming hop 5 keurig `0.0%` verlies en stabiele latency tonen, is de verbinding in werkelijkheid gezond.

```text output
Start: 2026-12-06T20:40:00+0100
HOST: werkstation-01              Loss%   Snt   Last   Avg  Best  Wrst StDev
  1. AS???   192.168.1.1           0.0%    50    0.6   0.7   0.5   1.2   0.1
  2. AS65100 198.51.100.1          0.0%    50    4.2   4.4   3.9   5.8   0.4
  3. AS65100 198.51.100.14        42.0%    50   11.5  12.1  10.8  18.4   1.8
  4. AS65200 203.0.113.1           0.0%    50   14.1  14.3  13.8  16.0   0.5
  5. AS65200 203.0.113.10          0.0%    50   14.4  14.6  14.1  15.9   0.4
```

## Veelvoorkomende fouten

- **Een incident escaleren op basis van verlies op een losse tussen-hop:** Dit leidt tot onnodige tickets terwijl het eind-tot-eindpad 0% verlies heeft.
- **Te weinig pakketten versturen:** Een standaard korte run van 5 of 10 probes maakt toevallige uitschieters al snel 10% tot 20% verlies.
- **Alleen in een richting meten:** Zonder MTR vanaf de server terug naar de client mis je problemen die uitsluitend op het retourpad zitten.
- **DNS-resolutie aan laten tijdens snelle diagnose:** Trage reverse-DNS lookups vertragen de weergave en maken output minder overzichtelijk; gebruik `-n` of `-b`.

## Controle achteraf

- Controleer altijd eerst het `Loss%`- en `StDev`-cijfer op de laatste hop (de eindbestemming).
- Voer bij aantoonbaar eind-tot-eindverlies een bidirectionele MTR uit (van bron naar doel en terug) met minimaal 50 tot 100 pakketten.
- Bewaar de volledige tekstuitvoer inclusief tijdstip en gebruikt protocol (ICMP, UDP of TCP) in het storingsrapport.
