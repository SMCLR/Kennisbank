---
id: cisco-single-area-ospfv2-configuratie
title: Single-Area OSPFv2: Router-ID, DR/BDR, kosten, timers en default route
category: cisco
subcategory: Routing
description: Volledige configuratie- en tuninggids voor Single-Area OSPFv2 op Cisco IOS: Router-ID selectievolgorde, network vs. interface-activatie, passive-interface, DR/BDR-verkiezing, referentiebandbreedte, Hello/Dead timers en default-information originate.
kind: procedure
platform: Cisco IOS 15.x / IOS-XE
difficulty: gemiddeld
tech: [Cisco IOS, OSPF, OSPFv2, Routing]
tags: [ospf, ospfv2, single-area, area 0, router-id, dr, bdr, priority, reference-bandwidth, passive-interface, default-information originate, cisco]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-routing-concepten-cef-ad-lpm, pt-ospf-single-en-multi-area, pt-storing-ospf-en-routing]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## OSPF Router-ID selectievolgorde

OSPF kiest de 32-bits **Router-ID** in deze vaste prioriteitsvolgorde:
1. Handmatig ingesteld met `router-id x.x.x.x` (sterk aanbevolen!).
2. Hoogste IPv4-adres op een actieve **Loopback-interface**.
3. Hoogste IPv4-adres op een actieve fysieke interface.

*(Wijzig je de Router-ID later? Voer dan `clear ip ospf process` uit om de nieuwe ID actief te maken.)*

## Twee manieren om OSPF op interfaces te activeren

### Methode 1: `network`-statements (met wildcard mask)

```cisco change
configure terminal
router ospf 10
 router-id 1.1.1.1
 auto-cost reference-bandwidth 10000
 passive-interface default
 no passive-interface GigabitEthernet0/0/1
 network 192.168.10.0 0.0.0.255 area 0
 network 10.0.12.0 0.0.0.3 area 0
 default-information originate
exit
```

### Methode 2: Direct op de interface (modern, geen wildcard-fouten!)

```cisco change
configure terminal
interface GigabitEthernet0/0/1
 ip ospf 10 area 0
 ip ospf network point-to-point
 ip ospf priority 100
 ip ospf hello-interval 10
 ip ospf dead-interval 40
exit
```

## DR/BDR-verkiezing en OSPF-kosten

- Op een **multi-access (Ethernet) netwerk** kiezen routers één **DR** en één **BDR** om LSA-flooding te beperken: hoogste `ip ospf priority` (0–255, standaard 1; `0` = nooit DR/BDR), bij gelijkspel hoogste **Router-ID**. De verkiezing is **niet preemptive**!
- Op point-to-point Ethernet-links voorkomt `ip ospf network point-to-point` een onnodige DR/BDR-verkiezing.
- **Cost = Reference Bandwidth / Interface Bandwidth**. Standaard is de referentie 100 Mbps (waardoor FastEthernet, 1 Gbps en 10 Gbps allemaal cost `1` krijgen!). Stel daarom op **alle** routers `auto-cost reference-bandwidth 10000` (10 Gbps) in.

## Verificatie

```cisco safe
show ip ospf neighbor
show ip ospf interface brief
show ip route ospf
show ip protocols
```

---
id: cisco-netwerkbeveiliging-concepten-cryptografie
title: Netwerkbeveiliging: dreigingen, cryptografie (AES, RSA, SHA, PKI) en Zero Trust
category: cisco
subcategory: Beveiliging
description: Verdiepende beveiligingsconcepten voor bedrijfsnetwerken: threat actors, aanvalsvectoren (DoS, spoofing, amplification), cryptografie (hashing, HMAC, symmetrisch vs. asymmetrisch, Diffie-Hellman, PKI), firewalls, IPS/IDS en Zero Trust.
kind: concept
platform: Cisco / Algemeen netwerken
difficulty: gemiddeld
tech: [Network Security, Cryptography, PKI, Firewall, IPS, Zero Trust]
tags: [security, cryptografie, aes, rsa, sha-256, hmac, diffie-hellman, pki, certificaten, ids, ips, zero trust, ddos, cisco]
wp: [P2-K2-W1, P2-K2-W2]
related: [cisco-netwerkbeveiliging-basis-hardening, cisco-vpn-en-ipsec-architectuur, cisco-acl-ipv4-standaard-uitgebreid-named]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Cryptografie: de vier bouwstenen van veilige communicatie

| Doel | Techniek / algoritme | Werking |
|---|---|---|
| **Integriteit** (ongewijzigd) | **SHA-256 / SHA-384 / SHA-512** | Eénrichtings-hashfunctie (MD5 en SHA-1 zijn verouderd/onveilig) |
| **Origin Authentication** | **HMAC-SHA256** | Combineert hash met een gedeeld geheim |
| **Vertrouwelijkheid (snel, bulkdata)** | **Symmetrisch: AES (128/192/256-bit)** | Zelfde sleutel voor versleutelen en ontsleutelen (DES/3DES zijn verouderd) |
| **Sleuteluitwisseling & handtekeningen** | **Asymmetrisch: RSA, ECDSA, Diffie-Hellman (DH)** | Publieke + privésleutel; DH laat twee partijen veilig over een onveilig netwerk een gedeelde geheime sleutel berekenen |

## PKI (Public Key Infrastructure) en digitale certificaten

Een **Certificate Authority (CA)** geeft X.509-certificaten uit die een publieke sleutel betrouwbaar koppelen aan een identiteit (domeinnaam of router). Browsers en VPN-gateways vertrouwen de handtekening van de CA en controleren intrekking via **CRL** of **OCSP**.

## Beveiligingsapparaten en Zero Trust

- **Stateful Firewall / NGFW:** houdt actieve sessies bij (`state table`) en voegt bij NGFW applicatieherkenning (L7), URL-filtering en geïntegreerde IPS toe.
- **IDS vs. IPS:** een **IDS** (Intrusion Detection System) luistert passief mee (via SPAN) en geeft alarm; een **IPS** (Intrusion Prevention System) staat *inline* en blokkeert kwaadaardige pakketten direct.
- **Zero Trust-model:** *"Never trust, always verify"* — ook verkeer binnen het eigen LAN wordt geauthenticeerd, geautoriseerd (least privilege) en microgesegmenteerd.

---
id: cisco-acl-ipv4-standaard-uitgebreid-named
title: IPv4 Access Control Lists (ACL): Standard, Extended, Named, Established en VTY
category: cisco
subcategory: ACL
description: Volledige handleiding voor IPv4 ACL's op Cisco IOS: verwerkingsvolgorde, wildcard masks, Standard vs. Extended, Named ACL's bewerken op sequence number, het established-keyword en VTY-beveiliging.
kind: procedure
platform: Cisco IOS 15.x / IOS-XE
difficulty: gemiddeld
tech: [Cisco IOS, ACL, Security]
tags: [acl, access-list, standard acl, extended acl, named acl, wildcard, sequence number, established, access-class, ip access-group, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-standaard-en-uitgebreide-acl, pt-storing-nat-acl-en-dns, cisco-nat-ipv4-static-dynamic-pat]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Verwerkingsregels van een Cisco ACL

1. **Top-down, first match wins:** IOS leest ACE's (Access Control Entries) van boven naar beneden en stopt direct bij de eerste match. Zet specifieke regels daarom **bovenaan** en brede regels onderaan.
2. **Impliciete `deny any`** aan het einde van elke ACL.
3. **Eén ACL per protocol, per richting (`in`/`out`), per interface.**
4. **Eigen routerverkeer:** een uitgaande (`out`) ACL filtert **geen** pakketten die de router zelf genereert (zoals OSPF of eigen pings).

## Uitgebreide Named ACL met `established` en logging

Sta interne hosts toe om webverkeer naar buiten te starten, maar blokkeer nieuw inkomend TCP-verkeer vanaf buiten (behalve antwoorden op bestaande sessies via `established`, wat kijkt naar de TCP ACK/RST-vlaggen):

```cisco change
configure terminal
ip access-list extended WAN-IN
 10 permit tcp any 192.168.10.0 0.0.0.255 established
 20 permit icmp any 192.168.10.0 0.0.0.255 echo-reply
 30 deny ip any any log
exit

interface GigabitEthernet0/0/1
 ip access-group WAN-IN in
exit
```

## Sequence numbers bewerken zonder de hele ACL te verwijderen

```cisco change
configure terminal
ip access-list extended WAN-IN
 no 20
 15 permit tcp any host 192.168.30.10 eq 443
exit
```

## Verificatie

```cisco safe
show access-lists
show ip interface GigabitEthernet0/0/1
```

---
id: cisco-nat-ipv4-static-dynamic-pat
title: NAT voor IPv4: Inside/Outside Local & Global, Static NAT, Dynamic NAT en PAT
category: cisco
subcategory: NAT
description: Volledige uitleg en configuratie van IPv4 NAT op Cisco IOS: de 4 NAT-adrestermen (Inside/Outside Local & Global), Static NAT, Dynamic NAT-pool, PAT/Overload, port forwarding en verificatie.
kind: procedure
platform: Cisco IOS 15.x / IOS-XE
difficulty: gemiddeld
tech: [Cisco IOS, NAT, PAT, IPv4]
tags: [nat, pat, overload, inside local, inside global, outside local, outside global, static nat, dynamic nat, ip nat pool, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-nat-pat-en-port-forwarding, pt-storing-nat-acl-en-dns, cisco-acl-ipv4-standaard-uitgebreid-named]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## De 4 NAT-adrestermen helder uitgelegd

| Term | Betekenis | Voorbeeld |
|---|---|---|
| **Inside Local** | Privé-IP van een interne host gezien van binnenuit | `192.168.10.50` |
| **Inside Global** | Publiek IP van diezelfde interne host gezien vanaf internet (na NAT) | `203.0.113.2` |
| **Outside Local** | IP van een externe server zoals interne hosts het zien (meestal gelijk aan Outside Global) | `198.51.100.10` |
| **Outside Global** | Echte publieke IP van de externe server op internet | `198.51.100.10` |

## Dynamic NAT met Pool én PAT (Overload) met Pool

```cisco change
configure terminal
! Interfaces markeren
interface GigabitEthernet0/0/0
 ip nat inside
exit
interface GigabitEthernet0/0/1
 ip nat outside
exit

! Interne netwerken selecteren
access-list 10 permit 192.168.10.0 0.0.0.255
access-list 10 permit 192.168.20.0 0.0.0.255

! Optie A: PAT op het publieke interface-IP (meest gebruikt)
ip nat inside source list 10 interface GigabitEthernet0/0/1 overload

! Optie B: PAT op een pool van meerdere publieke IP's
ip nat pool PUB-POOL 203.0.113.10 203.0.113.14 netmask 255.255.255.248
ip nat inside source list 10 pool PUB-POOL overload

! Optie C: Static NAT 1-op-1 voor een DMZ-webserver
ip nat inside source static 192.168.30.10 203.0.113.15
exit
```

## Verificatie

```cisco safe
show ip nat translations
show ip nat statistics
```

---
id: cisco-wan-concepten-mpls-sdwan
title: WAN-concepten: terminologie, private vs. publieke WAN's, MPLS en SD-WAN
category: cisco
subcategory: Concepten
description: Overzicht van Wide Area Networks (WAN): CPE/DTE/DCE/Demarcation Point, private WAN-technologieën (leased lines, Metro Ethernet, MPLS) vs. publiek breedband (DSL, glasvezel, 5G), topologieën en moderne SD-WAN-architectuur.
kind: concept
platform: Cisco / Enterprise WAN
difficulty: gemiddeld
tech: [WAN, MPLS, Metro Ethernet, SD-WAN]
tags: [wan, cpe, dte, dce, demarcation, local loop, mpls, metro ethernet, leased line, sd-wan, hub and spoke, full mesh, cisco]
wp: [P2-K1-W1, B1-K2-W2]
related: [pt-wan-serieel-en-gre-tunnel, cisco-vpn-en-ipsec-architectuur, cisco-qos-concepten-dscp-llq-shaping]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## WAN-terminologie

| Term | Betekenis |
|---|---|
| **CPE (Customer Premises Equipment)** | Apparatuur op locatie van de klant (router, modem, firewall) |
| **DTE (Data Terminal Equipment)** | Klantapparaat dat data verstuurt/ontvangt (meestal de klantrouter) |
| **DCE (Data Communications Equipment)** | Provider-apparaat (CSU/DSU of modem) dat de klok/signalering levert |
| **Demarcation Point (ISRA/FTU)** | Fysieke grens waar verantwoordelijkheid van de klant stopt en de ISP begint |
| **Local Loop (Last Mile)** | Kabel/glasvezel tussen het klantpand en de wijkcentrale (Central Office / CO) |

## Private WAN versus Public WAN

- **Private WAN (gegarandeerde SLA & privacy):**
  - **Leased Lines (T1/E1/T3):** exclusieve point-to-point huurlijn (duur, verouderend).
  - **Metro Ethernet:** hoge bandbreedte (100 Mbps – 100 Gbps) via standaard Ethernet-interfaces.
  - **MPLS (Multiprotocol Label Switching):** provider-netwerk dat pakketten ultrasnel schakelt op basis van **labels** (Laag 2.5) en uitstekend QoS en L3VPN ondersteunt.
- **Public WAN (internet-gebaseerd, goedkoop, combineren met IPsec VPN):**
  - **Glasvezel (FTTH/FTTB), DOCSIS Kabel, xDSL, 4G/5G mobiel, LEO-satelliet.**

## WAN-topologieën en SD-WAN

- **Point-to-Point:** 2 locaties direct verbonden.
- **Hub-and-Spoke:** alle vestigingen (spokes) naar één hoofdkantoor (hub); goedkoop, maar hub is *single point of failure*.
- **Dual-Homed:** elke vestiging verbonden met 2 hubs of 2 ISP's voor redundantie.
- **Full / Partial Mesh:** directe verbindingen tussen vestigingen onderling.
- **SD-WAN (Software-Defined WAN):** scheidt het **Control Plane** (centrale controller) van het **Data Plane**, combineert MPLS + breedband + 5G tegelijk als één versleutelde overlay en stuurt kritische applicaties (zoals Teams/VoIP) automatisch over de lijn met de laagste latency en jitter.

---
id: cisco-vpn-en-ipsec-architectuur
title: VPN en IPsec-concepten: Site-to-Site, Remote Access, AH/ESP, IKE en GRE over IPsec
category: cisco
subcategory: VPN en tunnels
description: Volledige uitleg van VPN-types en het IPsec-raamwerk: Site-to-Site vs. Remote Access (SSL/TLS vs. IPsec), vertrouwelijkheid/integriteit/authenticatie/DH, AH vs. ESP, Transport vs. Tunnel mode en IKE Phase 1 & 2.
kind: concept
platform: Cisco IOS / ASA / AnyConnect
difficulty: gevorderd
tech: [VPN, IPsec, IKE, ESP, AH, GRE, SSL/TLS]
tags: [vpn, ipsec, site-to-site, remote access, ssl vpn, esp, ah, tunnel mode, transport mode, ike, isakmp, diffie-hellman, gre over ipsec, cisco]
wp: [P2-K1-W1, P2-K2-W1]
related: [cisco-netwerkbeveiliging-concepten-cryptografie, cisco-wan-concepten-mpls-sdwan, pt-wan-serieel-en-gre-tunnel]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## VPN-typen

- **Site-to-Site VPN:** verbindt twee vaste netwerken (bijv. hoofdkantoor en nevenvestiging) permanent via VPN-gateways (routers/firewalls). Eindgebruikers hebben geen VPN-client nodig.
- **Remote-Access VPN:** verbindt individuele thuiswerkers (laptop/mobiel) met het bedrijfsnetwerk via een VPN-client (bijv. Cisco Secure Client / AnyConnect) over **SSL/TLS (TCP 443)** of **IPsec (IKEv2)**.
- **GRE over IPsec:** puur IPsec ondersteunt alleen unicast (geen OSPF/EIGRP multicast!). Door eerst een GRE-tunnel te bouwen en die vervolgens in IPsec te verpakken, kun je dynamische routing veilig versleuteld over internet draaien.

## Het IPsec-raamwerk (4 bouwstenen)

1. **Confidentiality (versleuteling):** AES-128 / AES-256 (of AES-GCM).
2. **Integrity (hash):** HMAC-SHA256 / SHA-384 / SHA-512.
3. **Authentication (identiteit):** Pre-Shared Key (PSK) of RSA-certificaten.
4. **Secure Key Exchange:** Diffie-Hellman (DH Group 14 / 19 / 20 / 21).

## AH versus ESP en Transport versus Tunnel Mode

| Protocol / Modus | Versleuteling? | Integriteit & Authenticatie? | Gebruik |
|---|---|---|---|
| **AH (IP protocol 51)** | **Nee** | Ja (incl. IP-header → breekt bij NAT!) | Zelden gebruikt |
| **ESP (IP protocol 50)** | **Ja** | Ja (payload + ESP-header; werkt met NAT-T UDP 4500) | **Standaard in praktijk** |
| **Transport Mode** | Alleen payload (originele IP-header blijft) | Ja | Host-naar-host of GRE-over-IPsec |
| **Tunnel Mode** | **Hele originele IP-pakket** + nieuwe buitenste IP-header | Ja | **Site-to-Site VPN tussen gateways** |

## IKE (Internet Key Exchange — UDP 500 / 4500)

- **IKE Phase 1:** bouwt een veilige managementtunnel (**IKE SA**) door beleid te onderhandelen, DH-sleutels uit te wisselen en beide gateways te authenticeren.
- **IKE Phase 2:** gebruikt de Phase 1-tunnel om de daadwerkelijke **IPsec SA's** (voor ESP-dataverkeer) op te zetten.

---
id: cisco-qos-concepten-dscp-llq-shaping
title: QoS-concepten: Delay, Jitter, LLQ, DiffServ, DSCP-marking, WRED, Policing en Shaping
category: cisco
subcategory: QoS
description: Complete QoS-uitleg voor Cisco-netwerken: eisen voor spraak en video, wachtrij-algoritmen (FIFO, WFQ, CBWFQ, LLQ), Best-Effort vs. IntServ vs. DiffServ, CoS & DSCP-waarden (EF, AF, CS), WRED en het verschil tussen policing en shaping.
kind: concept
platform: Cisco IOS / IOS-XE / Catalyst
difficulty: gevorderd
tech: [QoS, DSCP, LLQ, DiffServ, VoIP]
tags: [qos, delay, jitter, packet loss, fifo, wfq, cbwfq, llq, diffserv, intserv, dscp, ef, af41, cos, wred, policing, shaping, cisco]
wp: [P2-K1-W1, B1-K2-W2]
related: [cisco-wan-concepten-mpls-sdwan, pt-voip-ip-telefonie-basis]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Verkeerskenmerken en streefwaarden

| Verkeerstype | Karakter | Streefwaarden (éénrichting) |
|---|---|---|
| **Spraak (VoIP)** | Klein, continu, niet-vergevingsgezind (UDP, geen retransmissie) | Latency **≤ 150 ms**, Jitter **≤ 30 ms**, Packet Loss **≤ 1%** |
| **Interactieve Video** | Groter, bursty, gevoelig voor vertraging (UDP) | Latency **≤ 200–400 ms**, Jitter **≤ 30–50 ms**, Loss **≤ 0,1–1%** |
| **Data (HTTP, SMB, backup)** | Bursty, meestal TCP (herstuurt verloren pakketten) | Geen harde latency-eis; prioriteer bedrijfskritische apps boven bulk/backups |

## Wachtrij-algoritmen (Queuing)

- **FIFO:** wie het eerst komt, wordt het eerst verstuurd (geen QoS).
- **WFQ (Weighted Fair Queuing):** verdeelt bandbreedte eerlijk over stromen, maar biedt geen vaste garanties.
- **CBWFQ (Class-Based WFQ):** laat je zelf klassen definiëren met gegarandeerde minimale bandbreedte.
- **LLQ (Low Latency Queuing — aanbevolen):** CBWFQ + een **strikte Priority Queue (PQ)** die spraak/video altijd direct voorrang geeft vóór alle andere wachtrijen.

## QoS-modellen en Marking (CoS & DSCP)

- **DiffServ (Differentiated Services — industriestandaard):** elk pakket wordt dicht bij de bron (*trust boundary*) gemarkeerd en per hop (*Per-Hop Behavior*) behandeld — schaalt uitstekend (in tegenstelling tot **IntServ/RSVP**).
- **Layer 2 marking:** 3-bit **CoS** (0–7) in de 802.1Q-tag (`CoS 5` = Voice).
- **Layer 3 marking:** 6-bit **DSCP** (0–63) in de IP-header:
  - **`EF` (Expedited Forwarding, DSCP 46):** spraakverkeer (VoIP) → gaat in de LLQ Priority Queue.
  - **`AF41` (Assured Forwarding, DSCP 34):** interactieve video.
  - **`CS3` (DSCP 24):** call signaling (SIP/SCCP).
  - **`BE` (Best Effort, DSCP 0):** standaard overig verkeer.

## Congestievermijding, Policing en Shaping

- **WRED (Weighted Random Early Detection):** dropt vroegtijdig willekeurige TCP-pakketten met lagere prioriteit voordat een wachtrij volloopt (voorkomt *TCP Global Synchronization*).
- **Traffic Policing:** **dropt** (of hermarkeert) verkeer direct zodra het boven de limiet komt — gebruikt op inkomende/uitgaande ISP-randen (veroorzaakt TCP-retransmissies).
- **Traffic Shaping:** **buffert** overtollige bursts tijdelijk in een wachtrij en stuurt ze gelijkmatig uit — gebruikt op uitgaande WAN-interfaces om verlies te voorkomen (voegt wel lichte vertraging toe).

---
id: cisco-netwerk-troubleshooting-methoden
title: Netwerk-troubleshooting: methodologie, documentatie, baselines en diagnosetools
category: cisco
subcategory: Troubleshooting
description: Gestructureerd netwerkproblemen oplossen: het 6-stappenplan, alle 6 troubleshooting-methoden (Bottom-Up, Top-Down, Divide-and-Conquer, Follow-the-Path), baselines, SNMP/Syslog/NetFlow/SPAN en symptoomanalyse per OSI-laag.
kind: troubleshooting
platform: Cisco IOS / Enterprise netwerken
difficulty: gemiddeld
tech: [Troubleshooting, SNMP, Syslog, NetFlow, SPAN, OSI]
tags: [troubleshooting, bottom-up, top-down, divide and conquer, baseline, documentatie, snmp, syslog, netflow, span, wireshark, cisco]
wp: [B1-K1-W1, B1-K2-W2]
related: [pt-troubleshooting-stappenplan-osi, cisco-troubleshooting-statische-en-default-routes, cisco-icmp-ndp-ping-traceroute]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Het 6-stappen troubleshootproces

1. **Identificeer het probleem:** verzamel klachten, scope (1 gebruiker vs. hele afdeling), en wat er recent is gewijzigd.
2. **Stel een hypothese op** voor de meest waarschijnlijke oorzaak.
3. **Test de hypothese** (met `ping`, `traceroute`, `show`-commando's, packet capture). Klopt hij niet? Stel een nieuwe hypothese op.
4. **Maak een actieplan en voer de oplossing uit** (liefst één wijziging tegelijk!).
5. **Verifieer volledige werking** (en controleer of je niets anders hebt stukgemaakt).
6. **Documenteer** oorzaak, oplossing en pas netwerkdocumentatie/baselines aan.

## De 6 troubleshootmethoden

| Methode | Wanneer gebruiken? |
|---|---|
| **Bottom-Up (L1 → L7)** | Vermoeden van fysiek of switch-probleem (kabel, poort, VLAN) |
| **Top-Down (L7 → L1)** | Vermoeden van applicatie-, DNS- of browserprobleem |
| **Divide-and-Conquer** | Meest efficiënt voor ervaren beheerders: start in het midden (bijv. L3 `ping`), ga omhoog als het slaagt of omlaag als het faalt |
| **Follow-the-Path** | Bij routing-, NAT- of firewall-problemen: volg het pakket hop voor hop |
| **Substitution** | Snel defecte hardware (kabel, SFP, patchpoort, laptop) uitsluiten door te wisselen |
| **Comparison** | Vergelijk `show running-config` van een defecte switch met een identieke werkende switch |

## Monitoring- en diagnosetools

- **Syslog (UDP 514):** centrale fout- en statusmeldingen met ernstniveaus `0` (Emergencies) t/m `7` (Debugging).
- **SNMP (UDP 161/162):** apparaatgezondheid (CPU, geheugen, bandbreedte) opvragen via MIB/OID's en traps ontvangen.
- **NetFlow:** analyseert *wie* met *wie* praat, over welke poorten en hoeveel volume (flow-statistieken).
- **SPAN (Port Mirroring):** kopieert verkeer van een switchpoort of VLAN naar een monitorpoort met Wireshark.

---
id: cisco-netwerkautomatisering-json-rest-ansible-dna
title: Netwerkautomatisering: JSON, YAML, XML, REST API's, Ansible en Cisco Catalyst Center
category: cisco
subcategory: Beheer
description: Volledig overzicht van moderne netwerkautomatisering: dataformaten (JSON, YAML, XML), REST API's (CRUD/HTTP-methoden en statuscodes), configuratiemanagement (Ansible, Puppet, Chef) en Intent-Based Networking met Cisco DNA / Catalyst Center.
kind: reference
platform: Cisco IOS-XE / Catalyst Center / Ansible / REST
difficulty: gemiddeld
tech: [Network Automation, JSON, YAML, XML, REST API, Ansible, Cisco DNA Center]
tags: [automatisering, automation, json, yaml, xml, rest api, crud, http, ansible, puppet, chef, dna center, catalyst center, ibn, cisco]
wp: [P2-K1-W2, B1-K2-W2]
related: [cisco-wan-concepten-mpls-sdwan, cisco-basis-routerconfiguratie-dualstack]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA: Enterprise Networking, Security, and Automation | https://www.netacad.com/ | official | 2026-12-08
---

## Dataformaten vergeleken (dezelfde interface in JSON, YAML en XML)

### JSON (JavaScript Object Notation — standaard voor REST API's)

```json safe
{
  "interface": {
    "name": "GigabitEthernet0/0/0",
    "ipv4": "192.168.10.1",
    "mask": "255.255.255.0",
    "enabled": true
  }
}
```

### YAML (menselijk leesbaar, inspringing met spaties — gebruikt door Ansible)

```yaml safe
interface:
  name: GigabitEthernet0/0/0
  ipv4: 192.168.10.1
  mask: 255.255.255.0
  enabled: true
```

### XML (tags zoals HTML — gebruikt door NETCONF)

```xml safe
<interface>
  <name>GigabitEthernet0/0/0</name>
  <ipv4>192.168.10.1</ipv4>
  <mask>255.255.255.0</mask>
  <enabled>true</enabled>
</interface>
```

## REST API's en CRUD-mapping

| CRUD-actie | HTTP-methode | Betekenis |
|---|---|---|
| **Create** | `POST` | Nieuw object aanmaken |
| **Read** | `GET` | Gegevens ophalen (wijzigt niets) |
| **Update** | `PUT` / `PATCH` | Volledig vervangen (`PUT`) of deels aanpassen (`PATCH`) |
| **Delete** | `DELETE` | Object verwijderen |

Belangrijkste HTTP-statuscodes: `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `500 Internal Server Error`.

## Configuratiemanagement-tools vergeleken

| Tool | Architectuur | Taal / formaat | Model | Geschikt voor Cisco? |
|---|---|---|---|---|
| **Ansible** | **Agentless** (via SSH / NETCONF / REST) | Python / **YAML** (Playbooks) | **Push** | **Uitstekend** (geen agent op routers/switches nodig!) |
| **Puppet** | Agent-gebaseerd (of agentless proxy) | Ruby / Puppet DSL | **Pull** (master/agent) | Vooral servers |
| **Chef** | Agent-gebaseerd | Ruby (Cookbooks/Recipes) | **Pull** | Vooral servers |

## Cisco DNA Center (Catalyst Center) en Intent-Based Networking (IBN)

**Cisco Catalyst Center** (voorheen DNA Center) is de centrale SDN-controller voor bedrijfsnetwerken:
- **Northbound API (REST/JSON):** koppelt externe applicaties, ticketing (ServiceNow) en Python/Ansible-scripts aan de controller.
- **Southbound API (NETCONF, RESTCONF, SSH, SNMP):** vertaalt jouw *intent* (bijv. *"Geef VLAN 20 overal dezelfde QoS en ACL"*) automatisch naar de juiste configuratie op honderden switches, routers en WLC's tegelijk.
- **Assurance & Telemetry:** bewaakt continu de gezondheid van clients, applicaties en netwerkapparatuur met proactieve foutanalyse.
