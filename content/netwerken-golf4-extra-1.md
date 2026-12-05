---
id: netwerk-gre-ipsec-tunnels-verschil
title: Verschil tussen GRE-tunnels en IPsec-tunnels
category: netwerken
subcategory: VPN en tunneling
description: Uitleg over de werking, verschillen en combinatie van GRE- en IPsec-tunnels voor site-to-site netwerkverbindingen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [GRE, IPsec, OSPF, Linux, Routing]
tags: [gre, ipsec, tunnel, gre-over-ipsec, vpn, site-to-site, encapsulatie, multicast, mtu, mss, routing, iproute2]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [wireguard-openvpn-ipsec-vergelijking, mtu-mss-fragmentatie-pmtud, bgp-ospf-rip-routing-concepten, firewall-zones-dmz-stateful-nat]
status: general
errorcodes: []
source: IETF RFC 2784 en RFC 4301 (GRE en IPsec Architecture) | https://datatracker.ietf.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit overzicht wanneer je twee vestigingen of netwerken over een bestaand IP-netwerk wilt koppelen en moet kiezen tussen GRE, IPsec of GRE over IPsec. In de praktijk bepaalt de behoefte aan versleuteling en dynamische routing welke tunnelvorm geschikt is.

## Vergelijking tussen GRE, IPsec en GRE over IPsec

GRE (Generic Routing Encapsulation) pakt IP-pakketten, multicast en niet-IP-verkeer in een nieuw IP-pakket, maar versleutelt de inhoud niet. IPsec biedt vertrouwelijkheid, integriteit en authenticatie, maar ondersteunt in klassieke policy-based tunnelmodus standaard geen multicast-verkeer voor protocollen zoals OSPF of EIGRP. Door GRE in IPsec te verpakken (GRE over IPsec) combineer je dynamische routing met sterke versleuteling.

| Eigenschap | GRE | IPsec (tunnelmodus) | GRE over IPsec |
| --- | --- | --- | --- |
| IP-protocol / poorten | IP-protocol 47 | UDP 500/4500 en IP-protocol 50 (ESP) | IP-protocol 47 binnen ESP (UDP 500/4500) |
| Versleuteling | Geen (plaintext) | Ja (bijv. AES-GCM) | Ja (via IPsec) |
| Multicast en dynamische routing | Ja (bijv. OSPF, RIP) | Nee (zonder VTI/route-based VPN) | Ja |
| Extra header-overhead | 24 bytes (20 IP + 4 GRE) | Circa 50 tot 73 bytes | Circa 74 tot 97 bytes |
| Typisch gebruik | Interne WAN-tunnels zonder internet | Site-to-site VPN over internet | Site-to-site VPN met OSPF/BGP |

## Praktische GRE-tunnelconfiguratie op Linux

Onderstaande commando's zetten op een Linux-router een punt-naar-punt GRE-tunnel op tussen twee publieke eindpunten en verlagen de MTU om fragmentatie te voorkomen. Voor internetverkeer koppel je hier een IPsec-policy (bijvoorbeeld via strongSwan in transportmodus) aan vast.

```bash change admin
ip tunnel add gre1 mode gre remote 203.0.113.2 local 198.51.100.1 ttl 255
ip addr add 10.255.0.1/30 dev gre1
ip link set gre1 mtu 1400
ip link set gre1 up
ip route add 10.20.20.0/24 dev gre1
```

> [!VERIFIEER] De optimale MTU en TCP MSS-clamping hangen af van het gekozen IPsec-algoritme, NAT-Traversal (NAT-T) en eventuele PPPoE-overhead. Controleer per leverancier (Cisco IOS, FortiGate, pfSense of Linux strongSwan) de exacte syntax voor route-based VPN (VTI) als modern alternatief voor GRE over IPsec.

## Voorbeeld

Op router `RTR-HQ` van `contoso.local` (`198.51.100.1`) is tunnel `gre1` gekoppeld aan filiaalrouter `RTR-BR1` (`203.0.113.2`) zodat server `SRV-01` (`10.20.10.5`) het filiaalnetwerk `10.20.20.0/24` kan bereiken.

```text output
# ip -d tunnel show gre1
gre1: gre/ip remote 203.0.113.2 local 198.51.100.1 ttl 255

# ip -brief addr show gre1
gre1@NONE        UNKNOWN        10.255.0.1/30

# ip route get 10.20.20.10 from 10.20.10.5
10.20.20.10 from 10.20.10.5 dev gre1 uid 0
    cache
```

## Veelvoorkomende fouten

- **GRE zonder versleuteling over het publieke internet gebruiken**: al het tunnelverkeer is leesbaar voor derden. Gebruik over onvertrouwde netwerken altijd IPsec of WireGuard.
- **Firewall blokkeert IP-protocol 47 of ESP (protocol 50)**: het openzetten van alleen UDP 500/4500 is onvoldoende als er geen NAT-T actief is of als GRE-verkeer niet in IPsec zit.
- **MTU en MSS niet aangepast**: pakketten van 1500 bytes passen niet in de tunnel, waardoor webpagina's of SMB-sessies blijven hangen bij ontbrekende PMTUD.
- **Recursieve routing op het tunnel-eindpunt**: als de route naar het publieke `remote`-adres per ongeluk via de GRE-tunnel zelf wordt geleerd (bijvoorbeeld via OSPF), klapt de tunnel continu dicht.

## Controle achteraf

Test de bereikbaarheid door de tunnel met het Don't Fragment-bit actief en controleer of bij GRE over IPsec daadwerkelijk ESP-pakketten worden uitgewisseld.

```bash safe
ping -c 4 -M do -s 1372 10.255.0.2
ip -s link show gre1
ip xfrm state
```
---
id: netwerk-vxlan-overlay-basisconcept
title: VXLAN overlay-netwerken basisconcept
category: netwerken
subcategory: Datacenter en virtualisatie
description: Uitleg over VXLAN, VTEP, VNI en het onderscheid tussen underlay- en overlay-netwerken in moderne datacenters.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [VXLAN, VTEP, EVPN, Linux, VLAN]
tags: [vxlan, overlay, underlay, vni, vtep, datacenter, vlan-limiet, udp-4789, l2-over-l3, evpn, linux-bridge, netwerkvirtualisatie]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [osi-en-tcpip-model, mtu-mss-fragmentatie-pmtud, spanning-tree-stp-rstp-uitleg, netwerk-gre-ipsec-tunnels-verschil]
status: general
errorcodes: []
source: IETF RFC 7348 (Virtual eXtensible Local Area Network) | https://datatracker.ietf.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik VXLAN (Virtual eXtensible Local Area Network) wanneer je laag-2-netwerken flexibel wilt uitstrekken over een laag-3-netwerk, bijvoorbeeld tussen hypervisors in een datacenter of multi-tenant cloudomgeving. VXLAN heft de klassieke VLAN-limiet en de beperkingen van Spanning Tree Protocol (STP) op.

## Underlay, overlay en vergelijking met VLAN

Een VXLAN-architectuur bestaat uit twee lagen: het fysieke IP-netwerk (de **underlay**) en het gevirtualiseerde laag-2-netwerk daarbovenop (de **overlay**). Een **VTEP** (VXLAN Tunnel Endpoint) — op een hypervisor of Top-of-Rack-switch — kapselt Ethernet-frames in UDP-pakketten (standaard UDP-poort `4789`) en voorziet ze van een 24-bits **VNI** (VXLAN Network Identifier).

| Kenmerk | Klassiek VLAN (802.1Q) | VXLAN (RFC 7348) |
| --- | --- | --- |
| Aantal segmenten | Maximaal 4.094 (12-bits VID) | Ruim 16 miljoen (24-bits VNI) |
| Transportlaag | Laag 2 (Ethernet) | Laag 2 ingekapseld in Laag 3/4 (UDP 4789) |
| Extra header-overhead | 4 bytes | 50 bytes (IPv4) of 70 bytes (IPv6) |
| Luspreventie en padkeuze | STP blokkeert redundante links | IP-routing met ECMP benut alle paden |
| MAC-learning tussen locaties | Broadcast/flooding op L2 | Multicast, head-end replication of BGP EVPN |

## Basisconfiguratie van een VXLAN-interface op Linux

Op een Linux-hypervisor koppel je een VXLAN-interface aan een bridge zodat virtuele machines op verschillende hosts in hetzelfde laag-2-segment zitten. De fysieke underlay-interface `eth0` moet hiervoor bij voorkeur Jumbo Frames ondersteunen (minimaal MTU 1550, in de praktijk vaak 9000).

```bash change admin
ip link set dev eth0 mtu 9000
ip link add vxlan100 type vxlan id 10010 dev eth0 local 10.20.10.5 remote 10.20.10.6 dstport 4789
ip link add br-vxlan100 type bridge
ip link set vxlan100 master br-vxlan100
ip link set vxlan100 up
ip link set br-vxlan100 up
```

> [!VERIFIEER] RFC 7348 standaardiseert UDP-poort `4789`, maar oudere Linux-kernels en sommige virtualisatieplatformen gebruiken standaard `8472`. Controleer vooraf of alle VTEP-eindpunten dezelfde doelpoort en dezelfde VNI-mapping gebruiken.

## Voorbeeld

Hypervisor `HV-01.contoso.local` (`10.20.10.5`) wisselt laag-2-frames voor VNI `10010` uit met `HV-02.contoso.local` (`10.20.10.6`). Onderstaande uitvoer toont de actieve VXLAN-koppeling en de geleerde remote VTEP in de forwarding database (FDB).

```text output
# ip -d link show vxlan100
7: vxlan100: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 master br-vxlan100 state UNKNOWN
    link/ether 52:54:00:1a:2b:3c brd ff:ff:ff:ff:ff:ff
    vxlan id 10010 remote 10.20.10.6 local 10.20.10.5 dev eth0 srcport 0 0 dstport 4789 ttl auto

# bridge fdb show dev vxlan100
00:00:00:00:00:00 dst 10.20.10.6 self permanent
52:54:00:9f:88:12 dst 10.20.10.6 self
```

## Veelvoorkomende fouten

- **Underlay-MTU op 1500 bytes laten staan**: door de 50 bytes VXLAN-overhead ontstaan gefragmenteerde UDP-pakketten of pakketverlies bij volledige Ethernet-frames van VM's.
- **UDP-poort 4789 geblokkeerd door hostfirewall of ACL**: de underlay-ping tussen VTEP's werkt dan wel, maar geen enkel overlay-frame komt over.
- **Ongelijke VNI op bron- en doel-VTEP**: beide eindpunten moeten exact dezelfde VNI (bijvoorbeeld `10010`) gebruiken voor hetzelfde segment.
- **Multicast-flooding gebruiken op switches zonder PIM/IGMP**: in netwerken zonder multicast-routing moet je kiezen voor statische FDB-entries, head-end replication of een control plane zoals BGP EVPN.

## Controle achteraf

Controleer de status van de VXLAN-interface, de geleerde MAC-adressen in de FDB en of ingekapselde UDP-pakketten daadwerkelijk over de underlay lopen.

```bash safe
ip -d link show vxlan100
bridge fdb show dev vxlan100
tcpdump -ni eth0 -c 5 udp port 4789
```
---
id: netwerk-mld-ipv6-multicast-basis
title: MLD en IPv6-multicast basisprincipes
category: netwerken
subcategory: IPv6 en multicast
description: Hoe Multicast Listener Discovery (MLD) en IPv6-multicast werken voor NDP, SLAAC en efficiënte multicast-distributie op switches.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [IPv6, MLDv2, ICMPv6, NDP, Multicast]
tags: [mld, mldv1, mldv2, ipv6, multicast, icmpv6, ndp, solicited-node, mld-snooping, ff02, igmp, switch]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [ipv6-basis, ipv6-subnetting-slaac-dhcpv6, wireshark-tcpdump-filters, osi-en-tcpip-model]
status: general
errorcodes: []
source: IETF RFC 3810 (Multicast Listener Discovery Version 2 voor IPv6) | https://datatracker.ietf.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze kennis wanneer je IPv6-netwerken ontwerpt, switches configureert met MLD Snooping of storingen rondom Neighbor Discovery (NDP) en IPv6-multicast onderzoekt. Omdat IPv6 geen broadcast kent, vervullen multicast en MLD een onmisbare basisrol in elk lokaal IPv6-segment.

## Werking van MLD en essentiële IPv6-multicastadressen

MLD (Multicast Listener Discovery) is de IPv6-tegenhanger van IGMP bij IPv4 en draait direct bovenop **ICMPv6** (altijd link-local met Hop Limit 1). Hosts melden via MLDv1 (ICMPv6 type 131) of MLDv2 (ICMPv6 type 143) aan lokale routers en switches bij welke multicastgroepen zij luisteren; routers sturen periodiek MLD Queries (ICMPv6 type 130).

| IPv6-multicastadres | Bereik (scope) | Functie in het netwerk |
| --- | --- | --- |
| `ff02::1` | Link-local | Alle IPv6-nodes op het lokale segment |
| `ff02::2` | Link-local | Alle IPv6-routers (bijv. voor Router Solicitation) |
| `ff02::16` | Link-local | Alle MLDv2-geschikte routers |
| `ff02::1:2` | Link-local | Alle DHCPv6-servers en relay-agents |
| `ff02::1:ff00:0/104` | Link-local | Solicited-node multicast voor NDP en Duplicate Address Detection (DAD) |

Op managed switches zorgt **MLD Snooping** ervoor dat multicastverkeer alleen wordt doorgestuurd naar switchpoorten waarop een host zich via MLD heeft aangemeld, in plaats van alle poorten te flooden.

## MLD-groepen inspecteren op Linux en Windows

Met onderstaande opdrachten bekijk je op welke IPv6-multicastgroepen een netwerkinterface luistert en vang je MLD-berichten af voor diagnose.

```bash safe
ip -6 maddr show dev eth0
tcpdump -ni eth0 -c 10 'icmp6 and (ip6[40] == 130 or ip6[40] == 131 or ip6[40] == 143)'
```

Op een Windows-host gebruik je `netsh` om de geregistreerde multicast-joins per interface weer te geven.

```powershell safe
netsh interface ipv6 show joins
```

> [!VERIFIEER] De exacte configuratie van MLD Snooping en de MLD Snooping Querier verschilt per switchfabrikant (bijv. Cisco IOS, Aruba AOS-CX, Juniper Junos). Zonder actieve MLD Querier in een puur laag-2-VLAN kan MLD Snooping solicited-node multicast blokkeren, waardoor IPv6-NDP uitvalt.

## Voorbeeld

Op Linux-server `SRV-01.contoso.local` met IPv6-adres `2001:db8:20:10::5` zijn de standaard link-local multicastgroepen en het bijbehorende solicited-node adres (`ff02::1:ff00:5`) automatisch actief op `eth0`.

```text output
# ip -6 maddr show dev eth0
2:      eth0
        inet6 ff02::1:ff00:5
        inet6 ff02::1:ff1a:2b3c
        inet6 ff02::1
        inet6 ff01::1
```

## Veelvoorkomende fouten

- **ICMPv6 volledig blokkeren op host- of netwerkfirewalls**: als ICMPv6-types 130, 131, 132 en 143 (MLD) of 133 tot 136 (NDP) worden geblokkeerd, verliezen hosts hun IPv6-connectiviteit.
- **MLD Snooping inschakelen zonder MLD Querier**: zonder router of switch-querier vervallen de MLD-registraties na de time-out en bereiken NDP Neighbor Solicitations de doelhost niet meer.
- **IPv4 IGMP-instellingen verwarren met IPv6 MLD**: IGMP Snooping op een switch regelt alleen IPv4-multicast; IPv6 vereist afzonderlijke MLD Snooping-configuratie.
- **Verkeerde Hop Limit op MLD-filters**: MLD-pakketten hebben altijd Hop Limit 1 en worden nooit buiten het lokale VLAN gerouteerd.

## Controle achteraf

Verifieer na wijzigingen aan switch- of firewallregels of de host lid blijft van zijn solicited-node multicastgroep en of IPv6-buren succesvol worden opgelost.

```bash safe
ip -6 maddr show dev eth0
ip -6 neigh show dev eth0
```
---
id: netwerk-proxy-pac-wpad-expliciete-transparante-proxy
title: Expliciete en transparante proxy met PAC en WPAD
category: netwerken
subcategory: Webproxy en toegangscontrole
description: Overzicht van expliciete en transparante HTTP-proxies en hoe clients automatisch worden geconfigureerd via PAC-bestanden en WPAD.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [HTTP-proxy, PAC, WPAD, DHCP, DNS]
tags: [proxy, pac, wpad, expliciete-proxy, transparante-proxy, squid, dhcp-optie-252, wpad-dat, tls-inspectie, webfiltering, browserconfiguratie, winhttp]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [firewall-zones-dmz-stateful-nat, dns-resolving-proces, wireshark-tcpdump-filters, netwerk-anycast-dns-cdn-werking]
status: general
errorcodes: []
source: MDN Web Docs (Proxy Auto-Configuration PAC file) | https://developer.mozilla.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentieartikel wanneer je uitgaand HTTP/HTTPS-verkeer via een centrale webproxy wilt leiden voor filtering, logging of caching. Je kiest hierbij tussen een expliciete proxy (eventueel met PAC/WPAD) of een transparante proxy op de netwerklaag.

## Expliciete proxy versus transparante proxy

Bij een **expliciete proxy** weet de client dat er een proxy bestaat (handmatig, via GPO/MDM, PAC of WPAD) en stuurt de browser voor HTTPS een `HTTP CONNECT`-verzoek naar de proxy. Bij een **transparante proxy** onderschept de router of firewall poort 80/443 zonder configuratie op de client.

| Kenmerk | Expliciete proxy | Transparante proxy |
| --- | --- | --- |
| Configuratie op client | Vereist (statisch, PAC of WPAD) | Niet nodig op de client |
| HTTPS-afhandeling | Via `HTTP CONNECT` zonder gedwongen TLS-decryptie | Vereist SNI-inspectie of TLS-decryptie met intern CA-certificaat |
| Gebruikersauthenticatie | Ondersteund (bijv. Kerberos/NTLM/Basic) | Lastig; vaak alleen op basis van IP-adres |
| Niet-proxy-bewuste apps | Respecteren proxy niet altijd automatisch | Verkeer wordt op netwerkniveau toch afgevangen |
| Typisch gebruik | Bedrijfsnetwerken met Active Directory / MDM | Gastnetwerken of eenvoudige inline gateways |

Een **PAC-bestand** (Proxy Auto-Configuration) is een JavaScript-bestand dat per URL bepaalt of verkeer direct (`DIRECT`) of via een proxy gaat. Met **WPAD** (Web Proxy Auto-Discovery) vindt de client de URL van `wpad.dat` automatisch via DHCP-optie `252` of een DNS-A-record `wpad.contoso.local`.

## Sjabloon voor een PAC-bestand

Plaats dit bestand als `wpad.dat` of `proxy.pac` op een interne webserver met MIME-type `application/x-ns-proxy-autoconfig`.

```javascript safe
function FindProxyForURL(url, host) {
    if (isPlainHostName(host) ||
        dnsDomainIs(host, ".contoso.local") ||
        isInNet(host, "10.20.0.0", "255.255.0.0")) {
        return "DIRECT";
    }
    return "PROXY proxy01.contoso.local:8080; DIRECT";
}
```

> [!VERIFIEER] WPAD vormt een beveiligingsrisico wanneer clients terugvallen op LLMNR of NetBIOS-naamresolutie op onvertrouwde netwerken. Schakel LLMNR/NBT-NS uit via GPO, blokkeer ongeautoriseerde registratie van de hostnaam `wpad` in DNS en geef op beheerde werkstations de voorkeur aan een expliciete PAC-URL via GPO of Intune.

## Voorbeeld

Op Windows-server `SRV-01.contoso.local` (`10.20.10.5`) wordt gecontroleerd of de WPAD-webserver bereikbaar is met het juiste MIME-type en welke systeemproxy actief is voor WinHTTP-services.

```text output
PS C:\> netsh winhttp show proxy

Current WinHTTP proxy settings:

    Proxy Server(s) :  proxy01.contoso.local:8080
    Bypass List     :  *.contoso.local;10.20.*

PS C:\> curl.exe -sI http://wpad.contoso.local/wpad.dat
HTTP/1.1 200 OK
Content-Type: application/x-ns-proxy-autoconfig
Content-Length: 268
```

## Veelvoorkomende fouten

- **Verkeerd MIME-type voor het PAC-bestand**: als de webserver `wpad.dat` serveert als `text/plain` of `application/octet-stream`, negeren sommige browsers of Windows-onderdelen het script.
- **Interne adressen niet uitsluiten met `DIRECT`**: lokaal intranetverkeer en beheerportalen maken dan onnodige omwegen of falen op interne authenticatie.
- **WinHTTP vergeten op Windows-servers**: systeemdiensten zoals Windows Update en PowerShell-modules gebruiken vaak WinHTTP in plaats van de browserproxy van de ingelogde gebruiker.
- **Foutieve JavaScript-syntax in `proxy.pac`**: één ontbrekende puntkomma of haakje zorgt ervoor dat de hele functie faalt en clients terugvallen op `DIRECT` (waardoor internettoegang stopt als de firewall direct verkeer blokkeert).

## Controle achteraf

Controleer vanaf een client of `wpad.contoso.local` naar het juiste interne IP-adres verwijst, of het PAC-bestand zonder fouten kan worden opgehaald en of WinHTTP goed is ingesteld.

```powershell safe
Resolve-DnsName wpad.contoso.local
Invoke-WebRequest -Uri http://wpad.contoso.local/wpad.dat -UseBasicParsing
netsh winhttp show proxy
```
---
id: netwerk-anycast-dns-cdn-werking
title: Werking van Anycast voor DNS en CDN
category: netwerken
subcategory: Routing en internetdiensten
description: Hoe IP-Anycast met BGP zorgt voor lage latency, hoge beschikbaarheid en DDoS-spreiding bij DNS-servers en CDN-netwerken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Anycast, BGP, DNS, CDN, ECMP]
tags: [anycast, bgp, dns, cdn, unicast, multicast, latency, ddos-mitigatie, root-dns, ecmp, routing, beschikbaarheid]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [dns-resolving-proces, bgp-ospf-rip-routing-concepten, fhrp-hsrp-vrrp-gateway-redundantie, netwerk-proxy-pac-wpad-expliciete-transparante-proxy]
status: general
errorcodes: []
source: IETF RFC 4786 (Operation of Anycast Services) | https://datatracker.ietf.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit artikel om te begrijpen hoe één enkel IP-adres wereldwijd door tientallen of honderden servers tegelijk kan worden aangeboden. Anycast is de standaardtechniek achter DNS-rootservers, publieke DNS-resolvers (zoals `1.1.1.1` en `8.8.8.8`) en Content Delivery Networks (CDN's).

## Anycast vergeleken met andere adresseervormen

Bij **Anycast** adverteren meerdere geografisch gespreide locaties (Points of Presence of PoP's) exact hetzelfde IP-prefix via **BGP** (Border Gateway Protocol). Routers op het internet sturen elke client automatisch naar de topologisch dichtstbijzijnde node. Valt één locatie uit, dan trekt die locatie zijn BGP-route in en neemt een naburige PoP het verkeer binnen seconden over.

| Methode | Relatie zender-ontvanger | Routingprincipe | Voorbeeldtoepassing |
| --- | --- | --- | --- |
| Unicast | Eén-op-één | Naar één uniek eindpunt | Reguliere webserver of SSH-server |
| Broadcast | Eén-op-alle (IPv4-subnet) | Naar alle hosts in één L2-segment | ARP en DHCP-discover |
| Multicast | Eén-op-groep | Naar aangemelde groepsleden | IPTV, OSPF en IPv6 NDP |
| Anycast | Eén-op-dichtstbijzijnde | Via BGP/IGP naar dichtstbijzijnde node | DNS-rootservers, publieke DNS, CDN-edges |

DNS over UDP is ideaal voor Anycast omdat één query en één antwoord stateless zijn. CDN's gebruiken Anycast ook voor HTTP/HTTPS (TCP/QUIC), waarbij een stabiele BGP-topologie en lokale ECMP-hashing ervoor zorgen dat pakketten van één sessie op dezelfde edge-server blijven landen. Bovendien wordt een volumetrische DDoS-aanval automatisch verspreid over de dichtstbijzijnde PoP's van de aanvallende bronnen.

## Actieve Anycast-node achterhalen

Met `dig` kun je bij veel Anycast DNS-diensten via de Chaos-klasse (`CH TXT`) opvragen welke specifieke PoP jouw aanvraag afhandelt. Combineer dit met `traceroute` om het pad en de vertraging te controleren.

```bash safe
dig +short CH TXT id.server @1.1.1.1
dig +short CH TXT hostname.bind @198.41.0.4
traceroute -n -m 10 1.1.1.1
```

> [!VERIFIEER] Niet elke DNS-server beantwoordt Chaos-TXT-queries (`id.server` of `hostname.bind`); beheerders schakelen deze respons soms uit of leveren een eigen locatienaam terug. Bij HTTP-CDN's zie je de gebruikte edge-locatie meestal terug in HTTP-responseheaders (zoals een PoP-code).

## Voorbeeld

Vanaf server `SRV-01.contoso.local` (`10.20.10.5`) wordt getest welke Anycast-locatie van `1.1.1.1` reageert en hoe snel het netwerkpad naar die node is.

```text output
$ dig +short CH TXT id.server @1.1.1.1
"ams04"

$ traceroute -n -m 6 1.1.1.1
traceroute to 1.1.1.1 (1.1.1.1), 6 hops max, 60 byte packets
 1  10.20.10.1  0.612 ms  0.540 ms  0.511 ms
 2  198.51.100.1  2.145 ms  2.098 ms  2.110 ms
 3  1.1.1.1  4.832 ms  4.791 ms  4.805 ms
```

## Veelvoorkomende fouten

- **Aannemen dat geografisch dichtbij gelijk is aan BGP-dichtbij**: door peering-afspraken en AS-path-lengte kan een Nederlandse client soms via Frankfurt of Londen worden gerouteerd.
- **Geen healthcheck koppelen aan de BGP-advertentie**: als een DNS- of webdienst crasht terwijl de router de Anycast-route blijft adverteren, ontstaat een blackhole voor alle gebruikers in die regio.
- **Een te klein IP-prefix proberen te adverteren op internet**: op het publieke internet worden BGP-prefixes kleiner dan `/24` (IPv4) of `/48` (IPv6) vrijwel altijd uitgefilterd.
- **Langlopende stateful TCP-sessies zonder failover-ontwerp**: bij plotselinge BGP-routewijzigingen kunnen actieve TCP-verbindingen naar een andere PoP verhuizen en gereset worden.

## Controle achteraf

Controleer of de DNS-resolutie snel antwoordt en of het pad consistent uitkomt bij een nabijgelegen PoP zonder pakketverlies.

```powershell safe
Resolve-DnsName example.com -Server 1.1.1.1
tracert -d -h 10 1.1.1.1
```
