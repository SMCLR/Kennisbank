---
id: wireshark-oefeningen-dns-dhcp-tcp
title: Wireshark-oefeningen: DNS, DHCP en TCP analyseren
category: netwerken
subcategory: Analyse en monitoring
description: Praktische Wireshark-oefeningen om DNS-queries, het DHCP DORA-proces en de TCP 3-way handshake inclusief foutanalyse zelf vast te leggen en uit te lezen.
kind: procedure
platform: Windows 10/11 en Linux (Wireshark / tshark)
difficulty: gemiddeld
tech: [Wireshark, tshark, DNS, DHCP, TCP]
tags: [wireshark, packet capture, pcap, dns, dhcp, dora, tcp, handshake, syn, ack, fin, rst, retransmission, display filter, capture filter, tshark, pakketanalyse, netwerkanalyse, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [wireshark-tcpdump-filters, dhcp-dora, dns-resolving-proces, dns-werkt-niet-diagnosepad, dhcp-probleem-169-254-diagnosepad]
status: practice
errorcodes: []
source: Wireshark User's Guide | https://www.wireshark.org/docs/wsug_html_chunked/ | official | niet live gecontroleerd (2026-12)
source: Wireshark Display Filter Reference | https://www.wireshark.org/docs/dfref/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Met Wireshark kun je letterlijk in het netwerkverkeer kijken om te zien waar een verbinding hapert. In dit artikel voer je drie gerichte praktijkoefeningen uit op je eigen werkstation of in een testlab: DNS-resolving controleren, het DHCP DORA-proces volgen en een TCP-verbinding van begin tot eind analyseren.

> [!LET OP] Voer pakketcaptures alleen uit op een eigen werkstation, in een testlab of met expliciete toestemming van de netwerkbeheerder.

## Voorbereiding

1. Open Wireshark en kies de actieve netwerkinterface (bijvoorbeeld `Ethernet` of `Wi-Fi`, herkenbaar aan het bewegende verkeersgrafiekje).
2. Sluit overbodige browser-tabbladen en achtergronddownloads zodat het capture-venster overzichtelijk blijft.
3. Ken het verschil tussen een **capture filter** (vooraf ingesteld, bepaalt wat wordt opgeslagen, BPF-syntaxis zoals `udp port 53`) en een **display filter** (achteraf in de filterbalk bovenin, verbergt alleen wat je niet wilt zien, zoals `dns`).

## Oefening 1: DNS-query en -response volgen

Met deze oefening controleer je of een naamresolutie slaagt, welke DNS-server antwoordt en of er foutcodes zoals `NXDOMAIN` optreden.

### Stappen

1. Start een capture in Wireshark.
2. Typ in de display-filterbalk `dns` en druk op Enter.
3. Voer op je client een opzoekopdracht uit voor zowel een bestaand als een niet-bestaand domein:

```cmd safe
nslookup www.voorbeeld.nl
nslookup bestaatniet.voorbeeld.nl
```

Op Linux kun je hetzelfde doen met `dig`:

```bash safe
dig www.voorbeeld.nl
dig bestaatniet.voorbeeld.nl
```

4. Stop de capture (rode vierkant) en bekijk de pakketten.

### Waar let je op in Wireshark?

- **Protocol en poort**: standaard UDP poort 53 (TCP poort 53 bij grote antwoorden of zone transfers).
- **Transaction ID**: een query en het bijbehorende antwoord hebben hetzelfde hexadecimale ID (bijv. `0x4a2f`).
- **Response code**: `No error` (`rcode == 0`) betekent geslaagd; `No such name` (`NXDOMAIN`, `rcode == 3`) betekent dat de naam niet bestaat; `Server failure` (`SERVFAIL`, `rcode == 2`) wijst op een probleem bij de DNS-server.

Handige display filters voor DNS:

```text safe
dns
dns.qry.name contains "voorbeeld.nl"
dns.flags.response == 0
dns.flags.rcode != 0
```

## Oefening 2: DHCP DORA-proces vastleggen

Met deze oefening zie je hoe een client via **Discover, Offer, Request, ACK** een IP-adres krijgt en welke opties (gateway, DNS, leasetijd) de DHCP-server meestuurt.

### Stappen

1. Start een nieuwe capture in Wireshark en stel het display filter in op `dhcp`.
2. Geef op Windows (in een verhoogde opdrachtprompt) het huidige IP-adres vrij en vraag direct een nieuw adres aan:

```cmd change admin
ipconfig /release
ipconfig /renew
```

Op Linux (met `dhclient`, afhankelijk van de distributie en netwerkmanager):

```bash change admin
sudo dhclient -r eth0
sudo dhclient eth0
```

> [!WAARSCHUWING] Voer `ipconfig /release` of `dhclient -r` niet uit via een externe RDP- of SSH-sessie op dezelfde interface; je verliest dan de verbinding met het apparaat.

3. Stop de capture nadat de client weer een IP-adres heeft.

### Waar let je op in Wireshark?

| Stap | Bericht | Bron-IP -> Doel-IP | Betekenis |
|---|---|---|---|
| 1 | DHCP Discover | `0.0.0.0` -> `255.255.255.255` | Client zoekt een DHCP-server via broadcast (UDP 68 -> 67) |
| 2 | DHCP Offer | `<DHCP-IP>` -> `255.255.255.255` of aangeboden IP | Server biedt een vrij IP-adres aan (UDP 67 -> 68) |
| 3 | DHCP Request | `0.0.0.0` -> `255.255.255.255` | Client vraagt het aangeboden IP formeel aan |
| 4 | DHCP ACK | `<DHCP-IP>` -> `255.255.255.255` of toegewezen IP | Server bevestigt de lease met opties |

Klap in het middelste paneel (Packet Details) **Dynamic Host Configuration Protocol** open en controleer:
- `Your (client) IP address` (het aangeboden/toegewezen adres).
- `Option: (1) Subnet Mask`, `Option: (3) Router` (default gateway), `Option: (6) Domain Name Server` en `Option: (51) IP Address Lease Time`.

Handige display filters voor DHCP:

```text safe
dhcp
dhcp.option.dhcp == 1 || dhcp.option.dhcp == 2 || dhcp.option.dhcp == 3 || dhcp.option.dhcp == 5
udp.port == 67 || udp.port == 68
```

## Oefening 3: TCP 3-way handshake, data en afsluiting

Met deze oefening bekijk je hoe een betrouwbare TCP-verbinding wordt opgebouwd, gegevens verstuurt en netjes (of abrupt) wordt afgesloten.

### Stappen

1. Start een capture in Wireshark.
2. Open een HTTP- of HTTPS-verbinding naar een testserver, bijvoorbeeld met `curl` of PowerShell:

```powershell safe
Test-NetConnection -ComputerName 192.168.10.20 -Port 80
```

Of met `curl` (HTTP op een lokale webserver laat ook leesbare headers zien):

```bash safe
curl -I http://192.168.10.20
```

3. Stop de capture en filter op het doel-IP en de poort:

```text safe
ip.addr == 192.168.10.20 && tcp.port == 80
```

4. Klik met de rechtermuisknop op het eerste `SYN`-pakket en kies **Follow -> TCP Stream**. Wireshark zet automatisch een filter als `tcp.stream eq 0` zodat je precies die ene sessie ziet.

### Waar let je op in Wireshark?

- **Opbouw (3-way handshake)**:
  1. Client -> Server: `[SYN] Seq=0`
  2. Server -> Client: `[SYN, ACK] Seq=0 Ack=1`
  3. Client -> Server: `[ACK] Seq=1 Ack=1`
- **Afsluiting**: netjes via `[FIN, ACK]` van beide kanten, of abrupt via `[RST]` (bijvoorbeeld als een poort dicht staat of een firewall de sessie afbreekt).
- **Verbindingsproblemen opsporen**:

```text safe
tcp.analysis.retransmission
tcp.flags.reset == 1
tcp.flags.syn == 1 && tcp.flags.ack == 0
```

## Voorbeelduitvoer

Onderstaand voorbeeld toont een samenvatting (vergelijkbaar met het bovenste paneel van Wireshark of `tshark`) van de drie oefeningen met fictieve adressen:

```text output
# Oefening 1 - DNS
12  0.410  192.168.10.50 -> 192.168.10.10  DNS   Standard query 0x4a2f A www.voorbeeld.nl
13  0.422  192.168.10.10 -> 192.168.10.50  DNS   Standard query response 0x4a2f A www.voorbeeld.nl A 203.0.113.15
18  1.105  192.168.10.50 -> 192.168.10.10  DNS   Standard query 0x8b11 A bestaatniet.voorbeeld.nl
19  1.118  192.168.10.10 -> 192.168.10.50  DNS   Standard query response 0x8b11 No such name A bestaatniet.voorbeeld.nl

# Oefening 2 - DHCP DORA
41  4.002  0.0.0.0       -> 255.255.255.255 DHCP  DHCP Discover - Transaction ID 0x9c12a001
42  4.008  192.168.10.10 -> 192.168.10.50   DHCP  DHCP Offer    - Transaction ID 0x9c12a001
43  4.010  0.0.0.0       -> 255.255.255.255 DHCP  DHCP Request  - Transaction ID 0x9c12a001
44  4.014  192.168.10.10 -> 192.168.10.50   DHCP  DHCP ACK      - Transaction ID 0x9c12a001

# Oefening 3 - TCP handshake en afsluiting
70  8.200  192.168.10.50 -> 192.168.10.20  TCP   51422 -> 80 [SYN] Seq=0 Win=64240 Len=0 MSS=1460
71  8.202  192.168.10.20 -> 192.168.10.50  TCP   80 -> 51422 [SYN, ACK] Seq=0 Ack=1 Win=65160 Len=0 MSS=1460
72  8.202  192.168.10.50 -> 192.168.10.20  TCP   51422 -> 80 [ACK] Seq=1 Ack=1 Win=64240 Len=0
73  8.205  192.168.10.50 -> 192.168.10.20  HTTP  HEAD / HTTP/1.1
74  8.209  192.168.10.20 -> 192.168.10.50  HTTP  HTTP/1.1 200 OK
75  8.210  192.168.10.50 -> 192.168.10.20  TCP   51422 -> 80 [FIN, ACK] Seq=79 Ack=184
76  8.211  192.168.10.20 -> 192.168.10.50  TCP   80 -> 51422 [FIN, ACK] Seq=184 Ack=80
77  8.211  192.168.10.50 -> 192.168.10.20  TCP   51422 -> 80 [ACK] Seq=80 Ack=185
```

## Veelvoorkomende fouten

- **Leeg capturescherm**: verkeerde netwerkinterface gekozen (bijvoorbeeld een virtuele adapter in plaats van de actieve Ethernet/Wi-Fi-adapter).
- **Filterbalk kleurt rood**: je gebruikt capture-filter-syntaxis (`port 53`) in de display-filterbalk. Gebruik voor display filters Wireshark-syntaxis (`udp.port == 53` of `dns`).
- **Verkeer van andere pc's niet zichtbaar**: een switch stuurt unicast-verkeer alleen naar de doelpoort. Op een eigen werkstation zie je vooral eigen verkeer en broadcasts (zoals DHCP Discover). Voor verkeer van andere apparaten is port mirroring (SPAN) op de switch nodig.
- **Geen DHCP Discover na `renew`**: bij een vernieuwing van een bestaande lease stuurt de client vaak direct een unicast `DHCP Request` zonder `Discover`/`Offer`. Gebruik eerst `/release` om een volledige DORA te forceren.
- **Oude notatie `bootp`**: oudere handleidingen gebruiken `bootp` als display filter; in moderne Wireshark-versies is `dhcp` de standaard.

## Controle achteraf

- Kun je bij een DNS-query de bijbehorende response aanwijzen via de Transaction ID en de responstijd aflezen?
- Zie je bij DHCP alle vier de DORA-berichten en kun je gateway, DNS-server en leasetijd uit de opties halen?
- Herken je het verschil tussen een geslaagde TCP-verbinding (`SYN` -> `SYN, ACK` -> `ACK`), een gesloten poort (`SYN` -> `RST, ACK`) en een geblokkeerde poort (`SYN` gevolgd door retransmissions zonder antwoord)?

---
id: netwerkmonitoring-zabbix-prtg-pingsweep
title: Netwerkmonitoring: Zabbix, PRTG en ping sweep
category: netwerken
subcategory: Analyse en monitoring
description: Overzicht van proactieve netwerkmonitoring met Zabbix en PRTG, veelgebruikte monitoringprotocollen (ICMP, SNMP, agents) en het uitvoeren van een snelle ping sweep.
kind: concept
platform: Platformonafhankelijk (Windows en Linux)
difficulty: gemiddeld
tech: [Zabbix, PRTG, SNMP, ICMP, PowerShell, Bash, Nmap]
tags: [monitoring, netwerkmonitoring, zabbix, prtg, ping sweep, icmp, snmp, wmi, agent, netflow, alerting, beschikbaarheid, uptime, ontdekking, discovery, powershell, bash, nmap]
wp: [B1-K2-W1, P2-K2-W1]
related: [snmp-concept, monitoring-capaciteitsplan, monitoring-alerting-ontwerp, ping-tracert-pathping-traceroute, server-prestaties-get-counter-perfmon]
status: practice
errorcodes: []
source: Zabbix Documentation | https://www.zabbix.com/documentation/current/en/manual | official | niet live gecontroleerd (2026-12)
source: Paessler PRTG Manual | https://www.paessler.com/manuals/prtg | official | niet live gecontroleerd (2026-12)
---

## Doel

Met netwerkmonitoring bewaak je continu de beschikbaarheid, prestaties en foutmeldingen van switches, routers, firewalls en servers. Zo ontdek je problemen voordat gebruikers bellen. Dit artikel legt de belangrijkste monitoringmethoden uit, vergelijkt Zabbix en PRTG en laat zien hoe je handmatig een ping sweep uitvoert om actieve hosts in een subnet te inventariseren.

## Monitoringmethoden

Een monitoringsysteem verzamelt gegevens op verschillende manieren, afhankelijk van het type apparaat:

| Methode | Geschikt voor | Hoe het werkt | Aandachtspunt |
|---|---|---|---|
| **ICMP (Ping)** | Alle IP-apparaten | Meet bereikbaarheid en responstijd (latency/packet loss) | Kan door firewalls geblokkeerd worden |
| **SNMP (v2c / v3)** | Switches, routers, printers, UPS, NAS | Pollt tellers (interface-status, verkeer, CPU) via OID's; apparaten kunnen ook traps sturen | Gebruik in productie bij voorkeur SNMPv3 (authenticatie en versleuteling) |
| **Agent (bijv. Zabbix Agent)** | Windows- en Linux-servers | Lokale dienst op de server meet CPU, RAM, schijf, services en logs | Vereist installatie en onderhoud op elke host |
| **WMI / WinRM** | Windows-servers (agentless) | Leest prestatiemeters en services uit zonder aparte agent | Vereist juiste credentials en firewallpoorten |
| **Syslog / SNMP Traps** | Netwerkapparatuur, firewalls | Apparaat stuurt zelf direct een melding bij een gebeurtenis (bijv. link down) | Werkt push-gebaseerd; combineer met polling |
| **NetFlow / sFlow / IPFIX** | Routers en core-switches | Analyseert wie met wie communiceert en welke applicatie bandbreedte gebruikt | Kost extra opslag en verwerking |

## Zabbix versus PRTG

Zabbix en PRTG zijn twee veelgebruikte monitoringtools in het bedrijfsleven en op MBO-stages.

| Kenmerk | Zabbix | PRTG Network Monitor |
|---|---|---|
| **Licentiemodel** | Open source (geen licentiekosten per apparaat of metric) | Commercieel, gelicentieerd per aantal **sensoren** (gratis versie tot 100 sensoren) |
| **Serverplatform** | Linux (o.a. Ubuntu, Debian, RHEL) met database (PostgreSQL/MySQL) | Windows Server (met optionele remote probes op Windows of multi-platform probes) |
| **Inrichting** | Zeer flexibel via templates, triggers, autodiscovery en LLD; steilere leercurve | Snel inzetbaar via auto-discovery, kant-en-klare sensoren en overzichtelijke webinterface |
| **Schaalbaarheid** | Zeer hoog met Zabbix Proxies voor meerdere vestigingen | Hoog met Remote Probes, maar kosten stijgen bij veel sensoren |
| **Typische keuze** | Grotere of hybride Linux/Windows-omgevingen met eigen beheerkennis | Windows-gerichte MKB-omgevingen die snel visueel overzicht willen |

> [!VERIFIEER] Controleer het actuele licentiemodel en de ondersteunde besturingssystemen op de websites van Zabbix en Paessler; voorwaarden en sensorlimieten kunnen wijzigen.

## Ping sweep: actieve hosts in een subnet vinden

Voordat je apparaten toevoegt aan Zabbix of PRTG, of tijdens een snelle netwerkinventarisatie, wil je vaak weten welke IP-adressen in een subnet actief zijn. Dat doe je met een **ping sweep**.

> [!LET OP] Voer een ping sweep of netwerkscan alleen uit op netwerken die je zelf beheert of waarvoor je toestemming hebt. IDS/IPS-systemen kunnen scans als verdacht aanmerken.

### Ping sweep met PowerShell (Windows)

```powershell safe
1..254 | ForEach-Object {
    $ip = "192.168.10.$_"
    if (Test-Connection -ComputerName $ip -Count 1 -Quiet) {
        [PSCustomObject]@{ IP = $ip; Status = "Online" }
    }
}
```

> [!TIP] In PowerShell 7 kun je `-TimeoutSeconds 1` gebruiken of `ForEach-Object -Parallel` inzetten om een `/24`-subnet veel sneller te scannen.

### Ping sweep met Bash (Linux)

```bash safe
for i in $(seq 1 254); do
    ip="192.168.10.$i"
    if ping -c 1 -W 1 "$ip" > /dev/null 2>&1; then
        echo "$ip is online"
    fi
done
```

### Ping sweep met Nmap (host discovery zonder poortscan)

Als Nmap is geïnstalleerd, is `nmap -sn` aanzienlijk sneller en gebruikt het op het lokale subnet naast ICMP ook ARP-verzoeken (waardoor hosts die ping blokkeren toch zichtbaar worden):

```bash safe
nmap -sn 192.168.10.0/24
```

## Voorbeelduitvoer

Voorbeelduitvoer van een ping sweep op een fictief kantoornetwerk `192.168.10.0/24`:

```text output
IP             Status
--             ------
192.168.10.1   Online
192.168.10.10  Online
192.168.10.11  Online
192.168.10.20  Online
192.168.10.50  Online
```

Voorbeelduitvoer van `nmap -sn 192.168.10.0/24`:

```text output
Starting Nmap 7.94 ( https://nmap.org )
Nmap scan report for gw-kantoor.voorbeeld.local (192.168.10.1)
Host is up (0.0012s latency).
Nmap scan report for dc01.voorbeeld.local (192.168.10.10)
Host is up (0.0008s latency).
Nmap scan report for sw-acc-01.voorbeeld.local (192.168.10.20)
Host is up (0.0021s latency).
Nmap done: 256 IP addresses (3 hosts up) scanned in 2.41 seconds
```

## Veelvoorkomende fouten

- **Host lijkt offline door Windows Firewall**: Windows blokkeert inkomende ICMP Echo Requests standaard in het publieke profiel. Een host die niet reageert op ping kan dus wel degelijk aanstaan; controleer de ARP-tabel (`arp -a` of `ip neigh`) of test een bekende TCP-poort.
- **Alert fatigue (meldingsmoeheid)**: te strakke drempelwaarden of elke korte piek als kritieke melding laten mailen zorgt ervoor dat beheerders meldingen gaan negeren. Gebruik een vertraging (bijv. 3 mislukte metingen achter elkaar) en onderscheid tussen *Warning* en *Critical*.
- **SNMPv2c met standaard community `public`**: laat nooit de standaard community string actief en beperk SNMP-toegang op switches met een ACL tot alleen het IP-adres van de monitoringserver.
- **Te korte polling-intervallen**: elke 5 seconden honderden switchpoorten via SNMP opvragen kan de CPU van een switch onnodig belasten. Een interval van 60 seconden is voor de meeste interfaces voldoende.

## Controle achteraf

- Staan alle kritieke apparaten (firewall, switches, servers, access points, UPS) in het monitoringsysteem met een logische naamgeving?
- Levert een gecontroleerde test (bijvoorbeeld het uitschakelen van een testservice of ongebruikte testpoort) binnen de verwachte tijd een melding op in het juiste kanaal?
- Zijn gevonden IP-adressen uit de ping sweep vergeleken met het IP-adresplan zodat onbekende of niet-gedocumenteerde apparaten opvallen?

---
id: monitoring-capaciteitsplan
title: Monitoring- en capaciteitsplan opstellen (sjabloon)
category: ontwerp
subcategory: Ontwerp en planning
description: Praktisch sjabloon en stappenplan voor een monitoring- en capaciteitsplan met KPI's, baselines, drempelwaarden, escalatie en groeiprognose.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Monitoring, Capaciteitsplanning, Baseline, SLA, KPI]
tags: [monitoringplan, capaciteitsplan, sjabloon, template, baseline, drempelwaarden, thresholds, warning, critical, headroom, groei, kpi, sla, beheerplan, ontwerp]
wp: [B1-K1-W1, P2-K1-W1, P2-K2-W1]
related: [capaciteitsplanning, bandbreedte-berekeningen, monitoring-alerting-ontwerp, netwerkmonitoring-zabbix-prtg-pingsweep, sla-kpi-afspraken, server-prestaties-get-counter-perfmon]
status: general
errorcodes: []
source: ITIL 4 Capacity and Performance Management (algemeen raamwerk) | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een **monitoring- en capaciteitsplan** legt vooraf vast *wat* je meet, *wanneer* een alarm afgaat en *hoeveel groeiruimte* (headroom) de infrastructuur heeft voordat uitbreiding nodig is. Dit voorkomt zowel verrassingen door volle schijven of overbelaste uplinks als onnodig dure hardware-aankopen.

## Stappen om het plan op te stellen

1. **Scope en kritieke diensten bepalen**: inventariseer welke servers, netwerkcomponenten en applicaties essentieel zijn voor de bedrijfsvoering (bijv. AD/DNS/DHCP, firewall/WAN, fileserver, ERP/database, back-up).
2. **Baseline meten**: verzamel gedurende minimaal een normale werkweek (inclusief piekmomenten zoals inlogpiek om 09:00 en nachtelijke back-ups) het normale verbruik van CPU, RAM, schijfruimte, IOPS en netwerkverkeer.
3. **Drempelwaarden (Warning en Critical) vastleggen**: bepaal bij welke waarden een waarschuwing (actie tijdens kantoortijd) of kritieke melding (directe actie) nodig is, en hoe lang een piek mag duren voor er een melding uitgaat.
4. **Groeiprognose en uitbreidingsmoment berekenen**: reken door wat 10-30% groei per jaar (extra gebruikers, data, VM's) betekent voor CPU, RAM, opslag en bandbreedte. Spreek een **triggerpunt** af (bijv. opslag > 75% vol = uitbreiding bestellen).
5. **Escalatie en onderhoud vastleggen**: bepaal wie meldingen ontvangt, binnen welke SLA wordt gereageerd en hoe vaak (bijv. elk kwartaal) de rapportages worden geëvalueerd.

## Richtlijnen voor metrieken en drempelwaarden

Onderstaande tabel dient als praktisch startpunt voor een gemiddelde MKB-omgeving. Pas waarden altijd aan op basis van de gemeten baseline.

| Component | Metriek | Warning | Critical | Duur / conditie | Actie bij overschrijding |
|---|---|---|---|---|---|
| **Server (CPU)** | Gemiddeld CPU-gebruik | > 80% | > 90% | Langer dan 15 min | Processen onderzoeken; bij structurele piek vCPU/host uitbreiden |
| **Server (RAM)** | Geheugengebruik | > 85% | > 95% | Langer dan 15 min | Geheugenlek of databasecache controleren; RAM bijplaatsen |
| **Opslag (Disk)** | Gebruikte schijfruimte | > 80% | > 90% | Direct | Logs/temp opschonen; volume uitbreiden bij structurele groei |
| **Netwerk (Uplink/WAN)** | Bandbreedtebenutting | > 70% | > 85% | Langer dan 10 min | Top-talkers/verkeer analyseren; QoS of lijnupgrade plannen |
| **Netwerk (Interface)** | Interface errors / drops | > 0,1% | > 1% | Langer dan 5 min | Bekabeling, SFP/poort en duplex-instellingen controleren |
| **Beschikbaarheid** | ICMP / kritieke service | 1 check gemist | 3 checks gemist | Ca. 2-3 min | Incident aanmaken en oorzaak direct onderzoeken |
| **Back-up** | Laatste succesvolle job | Waarschuwing / > 24u | Mislukt / > 48u | Direct | Back-uplog controleren en herstarten voor volgend venster |

## Snel een eerste baseline meten

Voordat je een volledig monitoringsysteem hebt ingericht, kun je met een kort script een momentopname vastleggen op Windows of Linux.

Op Windows (PowerShell):

```powershell safe
Get-Counter -Counter @(
    '\Processor(_Total)\% Processor Time',
    '\Memory\% Committed Bytes In Use',
    '\LogicalDisk(C:)\% Free Space'
) -SampleInterval 5 -MaxSamples 6
```

Op Linux (Bash):

```bash safe
uptime
free -h
df -h / /var
```

## Sjabloon: monitoring- en capaciteitsplan

Kopieer onderstaand sjabloon als basis voor een project- of stageverslag:

```text safe
# Monitoring- en capaciteitsplan - <Organisatie / Projectnaam>
Versie: 1.0 | Datum: <JJJJ-MM-DD> | Auteur: <Naam>

1. Doel en scope
- Omgeving: <aantal locaties, gebruikers, servers, switches>
- Monitoringtool: <bijv. Zabbix / PRTG>
- Rapportagefrequentie: <bijv. maandelijks capaciteitsoverzicht>

2. Kritieke componenten en meetpunten
| Object | Type | Methode | Interval | Warning | Critical | Escalatie |
|---|---|---|---|---|---|---|
| FW-01 | Firewall / WAN | SNMPv3 + ICMP | 60s | >70% / 10m | Down / >85% | Netwerkbeheer |
| HV-01 | Hyper-V host | Agent | 60s | CPU>80% RAM>85% | CPU>90% RAM>95% | Systeembeheer |
| FS-01 | Fileserver | Agent | 300s | Disk>80% | Disk>90% | Systeembeheer |

3. Gemeten baseline (huidige situatie)
- Aantal gebruikers: <bijv. 60>
- Gemiddeld / piek CPU-verbruik cluster: <bijv. 32% / 58%>
- Geheugengebruik cluster: <bijv. 140 GB van 256 GB (55%)>
- Opslagverbruik fileserver: <bijv. 4,2 TB van 8 TB (52,5%)>
- WAN-piekverkeer (kantooruren / back-up): <bijv. 180 Mbps / 420 Mbps op 1 Gbps lijn>

4. Groeiprognose (3 jaar)
- Verwachte groei personeel: <bijv. +15% per jaar>
- Verwachte datagroei: <bijv. +1,2 TB per jaar>
- N+1 redundantie-eis: <bijv. bij uitval van 1 host moet de overgebleven host max. 80% belast zijn>
- Gepland uitbreidingsmoment: <bijv. opslag uitbreiden in Q3 jaar 2 bij bereiken van 75% (6 TB)>

5. Onderhoud en evaluatie
- Kwartaalreview van top-10 meest belaste systemen en terugkerende meldingen.
- Jaarlijkse herijking van drempelwaarden en groeiprognose.
```

## Voorbeelduitvoer

Voorbeeld van een ingevulde capaciteitsprognose voor een fictieve fileserver (`FS-01`, bruikbare opslag 8 TB, huidige bezetting 4,2 TB, groei 1,2 TB/jaar, uitbreidingsgrens 75% = 6,0 TB):

```text output
Jaar  Verwacht verbruik  Bezetting  Status (grens 75% = 6,0 TB)
----  -----------------  ---------  ---------------------------
Nu    4,2 TB             52,5%      OK - voldoende headroom
+1    5,4 TB             67,5%      OK - uitbreiding begroten
+2    6,6 TB             82,5%      ACTIE - grens 75% overschreden halverwege jaar 2
+3    7,8 TB             97,5%      KRITIEK - zonder uitbreiding vol
```

## Veelvoorkomende fouten

- **Alleen gemiddelden bekijken**: een WAN-lijn met 20% daggemiddelde kan tussen 09:00 en 10:00 toch op 100% zitten. Neem altijd het 95e percentiel of piekwaarden mee in de baseline.
- **N+1 redundantie vergeten**: twee virtualisatiehosts die beide op 65% RAM draaien lijken gezond, maar bij uitval van één host heeft de ander 130% nodig en crashen VM's.
- **Geen actie gekoppeld aan een drempelwaarde**: een Warning-melding zonder duidelijke eigenaar of opvolging leidt ertoe dat niemand ingrijpt tot de Critical-grens wordt geraakt.
- **Plan eenmalig schrijven en niet bijwerken**: nieuwe applicaties, extra vestigingen of cloudmigraties veranderen het verkeerspatroon en maken oude baselines ongeldig.

## Controle achteraf

- Is voor elk kritiek systeem zowel een Warning- als een Critical-drempel vastgelegd met een duidelijke eigenaar?
- Bevat de capaciteitsprognose een concreet rekenvoorbeeld inclusief redundantie (N+1) en een vooraf afgesproken bestel- of uitbreidingsmoment?
- Sluiten de drempelwaarden in de monitoringtool daadwerkelijk aan op het opgestelde plan?

---
id: bandbreedte-berekeningen
title: Bandbreedte berekenen: bits, bytes, doorvoersnelheid en overdrachttijd
category: netwerken
subcategory: Ontwerp en planning
description: Praktische formules en rekenvoorbeelden voor netwerkbandbreedte, bits versus bytes, overdrachttijd van back-ups, gebruikerscapaciteit en uplink-overboeking.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Bandbreedte, Throughput, QoS]
tags: [bandbreedte, bandwidth, throughput, doorvoersnelheid, bits, bytes, mbps, gbps, overdrachttijd, backup venster, overhead, oversubscription, overboeking, voip, wan, uplink, rekenen, berekening]
wp: [B1-K1-W1, P2-K1-W1, P2-K2-W1]
related: [capaciteitsplanning, monitoring-capaciteitsplan, qos-concept, netwerkontwerp-3-tier-collapsed-core, wifi-standaarden-kanalen-frequenties]
status: general
errorcodes: []
source: IEC 80000-13 (binaire en decimale voorvoegsels - algemeen overzicht) | https://en.wikipedia.org/wiki/Byte | general | niet live gecontroleerd (2026-12)
source: Cisco Campus Network Design (oversubscription-richtlijnen) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het ontwerpen van een netwerk, het kiezen van een internetverbinding of het plannen van een nachtelijke back-up moet je kunnen rekenen met **bandbreedte** en **overdrachttijd**. Een veelgemaakte fout is het verwarren van bits (`b`) en bytes (`B`) of het vergeten van protocol-overhead. Dit naslagwerk geeft de kernformules, vuistregels en uitgewerkte rekenvoorbeelden.

## Bits, bytes en voorvoegsels

- **1 Byte (`B`) = 8 bits (`b`)**. Netwerksnelheden worden vrijwel altijd uitgedrukt in **bits per seconde** (`Mbps`, `Gbps`), terwijl bestandsgroottes en schijfcapaciteit in **bytes** (`MB`, `GB`, `TB`) staan.
- **Decimaal (SI, basis 1000)**: standaard voor netwerksnelheden (`1 Gbps = 1000 Mbps = 1.000.000 kbps`).
- **Binair (IEC, basis 1024)**: vaak gebruikt door besturingssystemen voor bestandsgroottes (`1 GiB = 1024 MiB`). Windows toont vaak `GB` terwijl het eigenlijk `GiB` bedoelt.

| Netwerksnelheid | Theoretisch max. in MB/s (SI) | Praktisch haalbaar (~85% effectief) |
|---|---|---|
| 100 Mbps (Fast Ethernet) | 12,5 MB/s | ca. 10,6 MB/s |
| 1 Gbps (Gigabit Ethernet) | 125 MB/s | ca. 106 MB/s |
| 2,5 Gbps | 312,5 MB/s | ca. 265 MB/s |
| 10 Gbps (10GbE) | 1.250 MB/s | ca. 1.060 MB/s |

> [!INFO] De **effectieve doorvoersnelheid (goodput)** ligt altijd lager dan de bruto lijnsnelheid door Ethernet-, IP-, TCP- en eventuele VPN/TLS-headers (vaak 5% tot 15% overhead, bij IPsec-VPN soms nog iets meer).

## Kernformules

1. **Omrekenen van bytes naar bits**:
   - `Aantal bits = Aantal bytes × 8`
   - Met 1 GB (SI) = `1000 MB` = `8000 Mb` (`8 Gb`).
2. **Overdrachttijd berekenen**:
   - `Tijd (sec) = Bestandsgrootte (Mb) / Effectieve snelheid (Mbps)`
3. **Benodigde bandbreedte voor een tijdvenster (bijv. back-up)**:
   - `Benodigde Mbps = Bestandsgrootte (Mb) / Beschikbare tijd (sec)`
   - Tel daar marge (headroom, bijv. +20% tot +30%) bij op.
4. **Overboekingsverhouding (oversubscription ratio)**:
   - `Ratio = Som van alle access-poortsnelheden / Totale uplink-snelheid`

## Rekenvoorbeelden

### Voorbeeld 1: Overdrachttijd van een off-site back-up

**Vraag**: Je wilt elke nacht `500 GB` (SI) aan back-updata overzetten over een `500 Mbps` glasvezelverbinding. Reken met `85%` effectieve benutting door TCP/IP- en VPN-overhead. Past dit binnen een back-upvenster van `4 uur`?

1. Zet `500 GB` om naar megabits: `500 GB × 1000 = 500.000 MB` -> `500.000 MB × 8 = 4.000.000 Mb`.
2. Bepaal de effectieve snelheid: `500 Mbps × 0,85 = 425 Mbps`.
3. Bereken de tijd in seconden: `4.000.000 Mb / 425 Mbps ≈ 9.412 seconden`.
4. Zet om naar uren: `9.412 / 3600 ≈ 2,61 uur` (ongeveer `2 uur en 37 minuten`).

**Conclusie**: ja, dit past ruim binnen het venster van 4 uur (er blijft ca. 1 uur en 23 minuten marge over voor groei of herpogingen).

### Voorbeeld 2: Benodigde WAN-bandbreedte voor een kantoor (50 gebruikers)

Een kantoor heeft 50 medewerkers. Niet iedereen doet tegelijk het zwaarste werk; daarom reken je met een **gelijktijdigheidsfactor (concurrency)**.

| Toepassing | Richtwaarde per gebruiker | Aantal gelijktijdig | Subtotaal |
|---|---|---|---|
| Web / e-mail / cloud-office | 1 Mbps | 40 | 40 Mbps |
| VoIP-telefonie (G.711 incl. overhead) | 0,1 Mbps (100 kbps) | 15 | 1,5 Mbps |
| Videovergadering (HD) | 3 Mbps | 15 | 45 Mbps |
| SaaS / bestandssynchronisatie piek | 2 Mbps | 10 | 20 Mbps |

- **Subtotaal actief verkeer**: `40 + 1,5 + 45 + 20 = 106,5 Mbps`.
- **Groei- en piekmarge (+30%)**: `106,5 × 1,30 ≈ 138,5 Mbps`.
- **Advies**: kies minimaal een symmetrische **200 Mbps** (of **500 Mbps** bij veel grote uploads/cloudback-ups) zakelijke verbinding, en richt QoS in zodat VoIP voorrang krijgt.

### Voorbeeld 3: Uplink-overboeking (oversubscription) op een switch

Een access-switch heeft `48 poorten van 1 Gbps` (= `48 Gbps` totaal) en is met een `2 × 1 Gbps` LACP-bundel (`2 Gbps`) verbonden met de core-switch.
- `Ratio = 48 Gbps / 2 Gbps = 24 : 1`.
- Gangbare vuistregel voor kantoor-access naar distributie is maximaal **20 : 1** (en tussen distributie en core rond **4 : 1**). Met een `2 × 10 Gbps` uplink (`20 Gbps`) daalt de ratio naar `48 / 20 = 2,4 : 1`, wat veel ruimer is voor moderne werkplekken en Wi-Fi 6/6E access points.

## Snel uitrekenen met PowerShell of Python

Met PowerShell:

```powershell safe
$grootteGB = 500
$snelheidMbps = 500
$effectief = 0.85

$totaalMb = $grootteGB * 1000 * 8
$effectieveMbps = $snelheidMbps * $effectief
$seconden = $totaalMb / $effectieveMbps
$tijd = [TimeSpan]::FromSeconds($seconden)

[PSCustomObject]@{
    GrootteGB       = $grootteGB
    EffectieveMbps  = $effectieveMbps
    Duur            = "{0:hh\:mm\:ss}" -f $tijd
}
```

Met Python:

```python safe
grootte_gb = 500
snelheid_mbps = 500
effectief = 0.85

totaal_mb = grootte_gb * 1000 * 8
seconden = totaal_mb / (snelheid_mbps * effectief)
uren = int(seconden // 3600)
minuten = int((seconden % 3600) // 60)
print(f"Effectief: {snelheid_mbps * effectief:.1f} Mbps | Duur: {uren}u {minuten}m")
```

## Voorbeelduitvoer

Uitvoer van bovenstaande PowerShell-berekening:

```text output
GrootteGB EffectieveMbps Duur
--------- -------------- ----
      500            425 02:36:51
```

## Veelvoorkomende fouten

- **Factor 8 vergeten**: `500 GB / 500 Mbps = 1000 seconden` is fout omdat `GB` in bytes staat en `Mbps` in bits. Je zit er dan een factor 8 naast.
- **Asymmetrische internetlijn negeren**: een kabel- of DSL-verbinding met `1000 Mbps` download en `50 Mbps` upload is ongeschikt voor grote off-site back-ups of veel thuiswerkers via VPN, omdat juist de **upload** de flessenhals wordt.
- **Alleen naar lijnsnelheid kijken, niet naar schijfsnelheid**: een `10 Gbps` netwerkverbinding haalt maar ~150 MB/s als de bron- of doelschijf een enkele harde schijf (HDD) is.
- **Wi-Fi bruto snelheid als netto snelheid rekenen**: Wi-Fi werkt half-duplex met veel radio-overhead; de werkelijke doorvoer ligt vaak rond 40% tot 60% van de opgegeven koppelsnelheid.

## Controle achteraf

- Staan alle eenheden in je berekening consequent in bits (`b`, `Mb`, `Gb`) of in bytes (`B`, `MB`, `GB`)?
- Heb je zowel protocol-overhead (bijv. 15%) als toekomstige groei (headroom) meegenomen?
- Klopt je berekening met zowel de download- als de uploadsnelheid van de gekozen verbinding?

---
id: netwerkontwerp-3-tier-collapsed-core
title: Netwerkontwerp: 3-tier architectuur versus collapsed core
category: ontwerp
subcategory: Netwerkarchitectuur
description: Uitleg van het hiërarchische 3-tier campusmodel (Access, Distribution, Core) en collapsed core (2-tier), inclusief vergelijking, redundantie en ontwerpkeuzes.
kind: concept
platform: Platformonafhankelijk (o.a. Cisco Campus Architecture)
difficulty: gemiddeld
tech: [Netwerkontwerp, 3-Tier, Collapsed Core, Switching, Redundantie]
tags: [netwerkontwerp, architectuur, 3-tier, collapsed core, 2-tier, access, distribution, core, campus, redundantie, etherchannel, lacp, hsrp, vrrp, stp, layer 3, schaalbaarheid, ontwerp]
wp: [B1-K1-W1, P2-K1-W1]
related: [vlan-subnetplan-vlsm, cisco-vlan-ontwerp-voorbeeld, cisco-layer3-switch-ip-routing-svi, netwerkdocumentatie-kabelplan, netwerkdiagram-tekenen-conventies, bandbreedte-berekeningen]
status: general
errorcodes: []
source: Cisco Campus LAN and Wireless LAN Design Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een goed ontworpen bedrijfsnetwerk is modulair, voorspelbaar en bestand tegen uitval van een enkele switch of kabel. In plaats van switches willekeurig aan elkaar te koppelen (een "plat" netwerk), gebruik je een **hiërarchisch model**: het **3-tier model** of de **collapsed core (2-tier)**. Dit artikel legt beide architecturen uit en helpt je de juiste keuze te onderbouwen in een netwerkontwerp.

## De drie lagen van het 3-tier model

In een klassiek 3-tier campusnetwerk heeft elke laag een eigen, afgebakende taak:

| Laag | Primaire taak | Typische functies en kenmerken |
|---|---|---|
| **Access-laag** | Eindapparaten aansluiten op het netwerk | Werkplekken, IP-telefoons, access points, printers; VLAN-toewijzing, PoE/PoE+, Port Security, 802.1X, QoS-markering |
| **Distribution-laag** | Verkeer van access-switches aggregeren en routeren | Layer 3-grens (SVI's / default gateways met HSRP/VRRP), inter-VLAN routing, ACL's/beleid, routeringssamenvatting, dubbele uplinks |
| **Core-laag** | Razendsnel transport tussen distributieblokken en datacenter/WAN | Hoge snelheid (10/25/40/100 Gbps), lage latency, redundantie; **geen** zware ACL's of eindgebruikerspoorten |

### Schema: 3-tier architectuur

```text safe
                 [ Core-1 ] ========= [ Core-2 ]
                  /      \            /      \
                 /        \          /        \
        [ Dist-1 ] ====== [ Dist-2 ]   [ Dist-3 ] ====== [ Dist-4 ]
         /      \          /      \
        /        \        /        \
   [ Acc-1 ]  [ Acc-2 ]  [ Acc-3 ]  (Gebouw A)          (Gebouw B)
    |  |  |    |  |  |    |  |  |
   PCs/APs    PCs/APs    PCs/APs
```

## Collapsed core (2-tier architectuur)

Voor kleine tot middelgrote organisaties (bijvoorbeeld één gebouw met 2 tot 10 patchkasten) is een aparte core-laag vaak onnodig duur en complex. Bij een **collapsed core** worden de **Distribution-laag en Core-laag samengevoegd** in één redundante kernlaag van twee Layer 3-switches.

### Schema: Collapsed core (2-tier)

```text safe
                    [ Firewall / WAN ]
                        /        \
            [ Core/Dist-1 ] == [ Core/Dist-2 ]   (Stack / MLAG / HSRP)
              /     |     \    /     |     \
             /      |      \  /      |      \
        [ Acc-1 ]  [ Acc-2 ]  [ Acc-3 ]  [ Server-SW ]
         |  |  |    |  |  |    |  |  |      |  |  |
        PCs/APs    PCs/APs    PCs/APs      Servers
```

## Vergelijking: 3-tier versus Collapsed core

| Criterium | 3-tier (Access / Dist / Core) | Collapsed core (2-tier) |
|---|---|---|
| **Geschikt voor** | Grote campussen, meerdere gebouwen, veel distributieblokken | MKB, enkele locatie of middelgroot kantoorgebouw |
| **Kosten (hardware & stroom)** | Hoger (extra core-switches en glasvezelverbindingen) | Lager (één kernlaag minder) |
| **Schaalbaarheid** | Zeer hoog; nieuw gebouw = nieuw distributieblok op de core | Goed, maar beperkt door aantal SFP+/uplink-poorten op de kern |
| **Beheercomplexiteit** | Hoger (meer lagen, meer routing-relaties) | Overzichtelijker en sneller te troubleshooten |
| **Latency** | Iets hoger (extra hop via core) | Laag (access -> kern -> access) |
| **Foutdomein** | Klein en strak gescheiden per distributieblok | Iets groter, maar goed beheersbaar met L3-scheiding en stack/MLAG |

> [!TIP] Voor vrijwel elk MBO-ontwerpvraagstuk rond een kantoor van 30 tot 300 werkplekken is een **collapsed core** met twee redundante Layer 3-switches de best onderbouwde en meest realistische keuze.

## Redundantie en fouttolerantie in het ontwerp

Een goed hiërarchisch ontwerp voorkomt een **Single Point of Failure (SPOF)**:

- **Dubbele uplinks**: elke access-switch heeft minimaal één uplink naar `Core/Dist-1` en één naar `Core/Dist-2` (bij voorkeur via verschillende kabelgoten of patchpanelen).
- **Linkaggregatie (LACP / EtherChannel)**: bundel poorten voor extra bandbreedte en failover. Als de twee kern-switches als één logisch systeem werken (Stacking, StackWise Virtual, VSS of MLAG/vPC), kunnen beide uplinks tegelijk actief zijn zonder dat Spanning Tree een link blokkeert.
- **Default gateway-redundantie**: gebruik een First Hop Redundancy Protocol (**HSRP** of **VRRP**) als de twee kern-switches zelfstandig draaien, zodat clients bij uitval van één switch automatisch via de ander blijven routeren.
- **Hardware-redundantie**: kies voor de kernlaag switches met dubbele voedingen (aangesloten op aparte stroomgroepen / UPS).

## Korte noot over Spine-Leaf (datacenter)

In moderne datacenters wordt steeds vaker een **Spine-Leaf**-architectuur gebruikt in plaats van 3-tier. Daarbij is elke Leaf-switch met elke Spine-switch verbonden op Layer 3 (ECMP), wat ideaal is voor veel onderling serververkeer (oost-westverkeer). Voor standaard kantoornetwerken blijft 2-tier (collapsed core) of 3-tier de norm.

## Veelvoorkomende fouten

- **Switches doorlussen (daisy-chaining)**: access-switches in een keten achter elkaar hangen (`Core -> Acc-1 -> Acc-2 -> Acc-3`). Als `Acc-1` uitvalt, ligt de hele keten eruit en neemt de oversubscription sterk toe.
- **Enkele core-switch zonder redundantie**: één grote switch in de serverruimte vormt een directe SPOF voor het hele bedrijf.
- **Eén groot plat VLAN uitrekken over het hele gebouw**: vergroot het broadcastdomein en het foutdomein van Spanning Tree. Beperk VLAN's bij voorkeur tot logische functies of verdiepingen en routeer op Layer 3.
- **Eindgebruikers of printers direct op de core-switches aansluiten**: dit ondermijnt de scheiding van lagen en zorgt voor onnodige configuratiewijzigingen op kritieke kernapparatuur.
- **ACL's en beleid in de core-laag plaatsen (bij 3-tier)**: filterverkeer hoort in de distributielaag (of zo dicht mogelijk bij de bron), zodat de core puur op snelheid schakelt.

## Controle achteraf

- Is er in je topologie nergens een enkel apparaat of enkele kabel waarvan uitval het hele netwerk platlegt (geen SPOF in de kern)?
- Heeft elke access-switch dubbele uplinks naar twee verschillende kern-/distributieswitches?
- Is de keuze tussen collapsed core en 3-tier expliciet onderbouwd op basis van aantal gebruikers, aantal gebouwen, budget en groeiverwachting?
- Kloppen de uplink-snelheden met de berekende bandbreedtebehoefte en overboekingsverhouding?

---
id: netwerkdocumentatie-kabelplan
title: Netwerkdocumentatie en kabelplan opstellen
category: ontwerp
subcategory: Documentatie
description: Praktisch sjabloon en richtlijnen voor een netwerk- en kabelplan, patchlijst, rack-indeling en consistente labellingsconventie voor patchkasten en werkplekken.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerkdocumentatie, Kabelplan, Patchkast, TIA-606]
tags: [netwerkdocumentatie, kabelplan, patchplan, patchlijst, patchkast, rack, rack elevation, labelen, kleurcode, cat6, cat6a, glasvezel, patchpaneel, wandcontactdoos, tia-606, sjabloon, template, oplevering]
wp: [B1-K1-W1, B1-K1-W3, B1-K2-W1, P2-K1-W3]
related: [ip-adresplan-sjabloon, netwerkdiagram-tekenen-conventies, cisco-netwerkdocumentatie-sjabloon, beheerhandleiding-overdracht-checklist, netwerkontwerp-3-tier-collapsed-core]
status: general
errorcodes: []
source: ANSI/TIA-606 (Administration Standard for Telecommunications Infrastructure - algemeen overzicht) | https://en.wikipedia.org/wiki/TIA/EIA-606 | general | niet live gecontroleerd (2026-12)
---

## Doel

Zonder actuele netwerkdocumentatie en kabelplan verandert een patchkast al snel in een onoverzichtelijke spaghetti van kabels. Bij een storing of nieuwe werkplek kost het dan onnodig veel tijd om te achterhalen welke wandcontactdoos op welke switchpoort zit. Dit artikel biedt een praktisch sjabloon voor een **kabel- en patchplan**, een **rack-indeling** en een **labelconventie**.

## Onderdelen van complete netwerkdocumentatie

Een volwaardig netwerkdossier bestaat doorgaans uit vijf samenhangende onderdelen:

1. **Logisch netwerkdiagram**: VLAN's, subnetten, routers, firewalls en routingstromen.
2. **Fysiek netwerkdiagram**: gebouwen, verdiepingen, patchkasten (MDF/IDF) en fysieke uplinks (koper/glasvezel).
3. **IP- en VLAN-plan**: subnetten, gateways, DHCP-scopes en statische IP-adressen.
4. **Rack-indeling (rack elevation)**: waar elk apparaat (switch, patchpaneel, UPS, server) op welke U-hoogte hangt.
5. **Kabel- en patchplan (patchlijst)**: exacte koppeling tussen wandcontactdoos (WCD), patchpaneel, switchpoort, VLAN en kabeltype.

## Labelconventie (gebaseerd op TIA-606-principes)

Een goede labelcode is uniek, kort en direct leesbaar zonder in een map te hoeven zoeken. Een veelgebruikte opbouw is:

`[Verdieping]-[Ruimte/Kast]-[Paneel]-[Poort]`

Voorbeelden:
- `V1-SER01-PP01-08`: Verdieping 1, Serverruimte 01, Patchpaneel 1, Poort 08.
- `V2-IDF02-PP03-14`: Verdieping 2, Patchkast IDF02, Patchpaneel 3, Poort 14.
- `UPL-SER01-IDF02-01`: Uplink tussen SER01 en IDF02, lijn 1 (bijv. OM4 glasvezel).

> [!TIP] Label **altijd beide uiteinden** van elke patchkabel en elke vaste kabel, plus de voorzijde van het patchpaneel en de wandcontactdoos op de werkplek met exact dezelfde code.

## Kleurcodering van patchkabels

Kleurcodering is niet wettelijk vastgelegd, maar een vaste bedrijfsstandaard maakt een patchkast in één oogopslag leesbaar. Leg de gekozen standaard altijd vast in de documentatie (en eventueel op een gelamineerde kaart in de kast).

| Kleur (voorbeeldstandaard) | Toepassing |
|---|---|
| **Blauw** | Werkplekken / standaard data (access-poorten) |
| **Geel** | Uplink / trunk tussen switches, routers en firewalls (koper) |
| **Groen** | Servers, NAS en opslag (datacenter/server-VLAN) |
| **Grijs / Wit** | Access points (Wi-Fi) of IP-telefonie (PoE) |
| **Rood** | Management-netwerk (iLO/iDRAC/OOB) of DMZ / WAN-uplink |
| **Aqua (lichtblauw) / Geel (glas)** | Multimode OM3/OM4 glasvezel (aqua) of Singlemode OS2 glasvezel (geel) |

## Sjabloon: rack-indeling (19-inch kast, 18U voorbeeld)

```text safe
+-----+-----------------------------------------------+
| U18 | Patchpaneel 1 (PP01: WCD V1-01 t/m V1-24)     |
| U17 | Kabelgoot 1U                                  |
| U16 | Switch SW-ACC-01 (48p PoE+ / 4x SFP+)         |
| U15 | Kabelgoot 1U                                  |
| U14 | Patchpaneel 2 (PP02: WCD V1-25 t/m V1-48)     |
| U13 | Glasvezel-patchpaneel (FO01: Uplink MDF)      |
| U12 | Firewall FW-01 (1U)                           |
| U11 | (Vrij / luchtstroom)                          |
| U10 | Core-switch SW-CORE-01 (1U)                   |
| U09 | Core-switch SW-CORE-02 (1U)                   |
| U08 | (Vrij voor uitbreiding)                       |
| ... | ...                                           |
| U03 | PDU (stekkerbalk, groep A)                    |
| U02 | UPS-01 (2U, onderin i.v.m. gewicht)           |
| U01 | UPS-01 (vervolg)                              |
+-----+-----------------------------------------------+
```

> [!INFO] Plaats zware apparatuur zoals een **UPS** altijd onderin het rack voor stabiliteit en veiligheid.

## Sjabloon: kabel- en patchplan (CSV-formaat)

Je kunt het kabelplan bijhouden in een spreadsheet, versiebeheerde CSV of documentatietool (zoals NetBox).

```text safe
Kabel-ID;Van (Apparaat/Poort);Naar (Paneel/WCD);Kabeltype;Kleur;VLAN;PoE;Opmerking
```

## Voorbeelduitvoer

Ingevuld voorbeeld van een kabelplan voor een fictieve verdiepingskast (`V1-SER01`):

```text output
Kabel-ID           | Van                 | Naar                | Type       | Kleur | VLAN      | PoE | Opmerking
-------------------+---------------------+---------------------+------------+-------+-----------+-----+-------------------------
UPL-SER01-CORE-01  | SW-ACC-01 Te1/0/1   | SW-CORE-01 Te1/0/1  | OM4 LC-LC  | Aqua  | Trunk     | Nee | LACP Po1 (lid 1)
UPL-SER01-CORE-02  | SW-ACC-01 Te1/0/2   | SW-CORE-02 Te1/0/1  | OM4 LC-LC  | Aqua  | Trunk     | Nee | LACP Po1 (lid 2)
V1-SER01-PP01-01   | SW-ACC-01 Gi1/0/1   | PP01-01 / WCD-101A  | Cat6A 0,5m | Blauw | 10 (Data) | Nee | Werkplek receptie 1
V1-SER01-PP01-02   | SW-ACC-01 Gi1/0/2   | PP01-02 / WCD-101B  | Cat6A 0,5m | Grijs | 30 (VoIP) | Ja  | IP-telefoon receptie
V1-SER01-PP01-12   | SW-ACC-01 Gi1/0/12  | PP01-12 / Plafond-1 | Cat6A 1,0m | Grijs | Trunk     | Ja  | Access Point AP-V1-01
V1-SER01-MGMT-01   | SW-ACC-01 Gi1/0/48  | HV-01 iDRAC         | Cat6 1,5m  | Rood  | 99 (Mgmt) | Nee | Out-of-band beheer
```

## Koppeling met switchconfiguratie

Neem dezelfde locatie- of WCD-code op in de `description` van elke switchpoort. Daarmee komen fysieke en logische documentatie direct overeen:

```cisco change
interface GigabitEthernet1/0/1
 description PP01-01 | WCD-101A | Receptie 1
interface GigabitEthernet1/0/12
 description PP01-12 | AP-V1-01 | Plafond gang
```

## Veelvoorkomende fouten

- **Documentatie niet bijwerken na wijzigingen**: na drie ad-hoc verplaatsingen klopt de lijst niet meer en vertrouwt niemand het kabelplan nog. Maak bijwerken een vast onderdeel van elke wijziging (RFC/ticket).
- **Te lange patchkabels gebruiken**: een kabel van 3 meter tussen een patchpaneel en switch die 1U uit elkaar hangen zorgt voor chaos en blokkeert luchtstroom. Gebruik korte patchkabels (0,3 m tot 1 m) met 1U kabelgoten.
- **Alleen datakabels documenteren**: vergeet stroomkabels (PDU A/B en UPS-aansluitingen) en glasvezel-uplinks niet.
- **Geen fysieke test bij oplevering**: een verkeerd afgemonteerde RJ45-aansluiting (bijv. gesplitste paren of los contact) veroorzaakt later vage snelheids- of linkproblemen.

## Controle achteraf

- Zijn alle vaste verbindingen getest met een kabeltester (wiremap / certificering) en komen de WCD-nummers overeen met het patchpaneel?
- Komen de fysieke uplinks en aangesloten apparaten overeen met de uitvoer van `show lldp neighbors` / `show cdp neighbors` op de switches?
- Staat de actuele versie van het kabelplan op een centrale, voor beheerders bereikbare locatie (en eventueel als noodkopie bij de patchkast)?

---
id: pki-certificaten-uitleg
title: PKI en digitale certificaten (X.509) uitgelegd
category: security
subcategory: Cryptografie en certificaten
description: Uitleg van Public Key Infrastructure (PKI), publieke en private sleutels, Certificate Authorities, vertrouwensketens, X.509-velden, bestandsformaten en veelvoorkomende certificaatfouten.
kind: concept
platform: Platformonafhankelijk (Windows, Linux, TLS/HTTPS)
difficulty: gemiddeld
tech: [PKI, X.509, CA, TLS, OpenSSL, PowerShell]
tags: [pki, public key infrastructure, certificaat, certificate, x509, ca, certificate authority, root ca, intermediate ca, chain, keten, csr, san, subject alternative name, pem, pfx, p12, cer, crt, crl, ocsp, tls, https, ssl, encryptie, asymmetrisch]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W2]
related: [tls-certificaten-openssl, adcs-enterprise-ca-concept-installatie, adcs-certificaatsjablonen-autoenrollment, wifi-wpa2-wpa3-enterprise-8021x, cia-triad-least-privilege]
status: general
errorcodes: []
source: RFC 5280 - Internet X.509 Public Key Infrastructure Certificate and CRL Profile | https://datatracker.ietf.org/doc/html/rfc5280 | official | niet live gecontroleerd (2026-12)
source: OpenSSL Documentation | https://docs.openssl.org/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Digitale certificaten zorgen voor **identiteit (authenticatie)**, **vertrouwelijkheid (versleuteling)** en **integriteit** bij onder meer HTTPS-websites, VPN's, e-mail, Wi-Fi (802.1X) en code signing. **PKI (Public Key Infrastructure)** is het geheel van rollen, regels, software en procedures waarmee deze certificaten worden uitgegeven, vertrouwd en zo nodig ingetrokken.

## Asymmetrische cryptografie in het kort

PKI bouwt voort op **asymmetrische versleuteling** met een sleutelpaar:
- **Publieke sleutel (public key)**: mag iedereen hebben en staat in het digitale certificaat.
- **Private sleutel (private key)**: blijft strikt geheim op de server of client.

Wat met de ene sleutel wordt versleuteld of ondertekend, kan alleen met de bijbehorende andere sleutel worden ontsleuteld of geverifieerd. Bij TLS/HTTPS wordt het certificaat gebruikt om de identiteit van de server te bewijzen en veilig een snelle symmetrische sessiesleutel af te spreken.

## Bouwstenen van een PKI

| Onderdeel | Afkorting | Taak |
|---|---|---|
| **Root Certificate Authority** | Root CA | Hoogste vertrouwensanker; ondertekent zijn eigen certificaat (self-signed) en staat doorgaans offline opgeslagen |
| **Intermediate / Issuing CA** | Sub CA | Ondertekend door de Root CA; geeft in de praktijk certificaten uit aan servers en gebruikers |
| **Registration Authority** | RA | Controleert de identiteit van de aanvrager voordat de CA tekent (vaak geïntegreerd in de CA) |
| **Certificate Revocation List** | CRL | Lijst met voortijdig ingetrokken certificaten (bijv. na een gestolen private key) |
| **Online Certificate Status Protocol** | OCSP | Online controle of een specifiek certificaat nog geldig is zonder de hele CRL te downloaden |
| **Certificate Store** | Trust Store | Lokale opslag in Windows, Linux of de browser met vertrouwde Root CA-certificaten |

## Hoe werkt de vertrouwensketen (Certificate Chain)?

Een client (browser of OS) vertrouwt een website-certificaat niet zomaar op zijn blauwe ogen, maar volgt de **handtekeningen omhoog** tot een vertrouwde Root CA:

```text safe
[ Root CA ]  (Self-signed; vooraf aanwezig in Trusted Root Store van OS/browser)
     |
     | tekent
     v
[ Intermediate CA ]  (Meegezonden door de webserver tijdens TLS-handshake)
     |
     | tekent
     v
[ Servercertificaat (Leaf) ]  (bijv. portal.voorbeeld.nl)
```

Als een client de hele keten kan verifiëren, de geldigheidsdatum klopt, de domeinnaam overeenkomt met het certificaat en het certificaat niet is ingetrokken, is de verbinding vertrouwd.

## Belangrijkste velden in een X.509-certificaat

- **Subject / Common Name (CN)**: naam van het object (bijv. `portal.voorbeeld.nl`).
- **Subject Alternative Name (SAN)**: lijst met alle geldige DNS-namen (en eventueel IP-adressen) waarvoor het certificaat geldt. Moderne browsers controleren **verplicht** het SAN-veld en negeren de CN als SAN ontbreekt.
- **Issuer**: welke CA het certificaat heeft ondertekend.
- **Validity (`Not Before` / `Not After`)**: begin- en einddatum van de geldigheid.
- **Public Key**: de publieke sleutel (bijv. RSA 2048/4096-bit of ECDSA P-256).
- **Key Usage / Extended Key Usage (EKU)**: waarvoor het certificaat gebruikt mag worden (bijv. `Server Authentication`, `Client Authentication`, `Code Signing`).

## Levenscyclus van een certificaat

1. **Sleutelpaar en CSR genereren**: de server maakt een private key en een **CSR (Certificate Signing Request)** met de publieke sleutel en gewenste DNS-namen (SAN).
2. **Validatie door CA**: bij publieke CA's gebeurt dit op niveau **DV** (Domain Validation, controle op domeinbeheer), **OV** (Organization Validation) of **EV** (Extended Validation). Bij een interne CA (zoals AD CS) gebeurt dit via domeinbeleid.
3. **Uitgifte en installatie**: de CA tekent de CSR en levert het certificaat (plus intermediate-keten). De beheerder installeert dit samen met de private key op de server.
4. **Vernieuwing (renewal) of intrekking (revocation)**: vóór de verloopdatum wordt het certificaat vernieuwd (vaak geautomatiseerd via ACME/Let's Encrypt of AD CS autoenrollment). Bij compromittering wordt het direct ingetrokken via CRL/OCSP.

## Veelgebruikte certificaatbestanden en extensies

| Extensie | Codering | Typische inhoud |
|---|---|---|
| `.pem` | Base64-tekst (`-----BEGIN ...-----`) | Kan een certificaat, keten, CSR of private key bevatten (veelgebruikt op Linux/Apache/Nginx) |
| `.crt` / `.cer` | PEM (tekst) of DER (binair) | Alleen het publieke certificaat (zonder private key) |
| `.der` | Binair | Enkel certificaat in binaire vorm (o.a. Java/Windows) |
| `.key` | PEM (tekst) | Private key — strikt geheim houden! |
| `.csr` | PEM (tekst) | Certificate Signing Request voor aanvraag bij een CA |
| `.pfx` / `.p12` | Binair (PKCS#12, wachtwoordbeveiligd) | Bundel van certificaat + keten + **private key** (veelgebruikt bij Windows/IIS en export/import) |

## Certificaten inspecteren (OpenSSL en PowerShell)

Op Linux/Windows met OpenSSL een lokaal certificaatbestand uitlezen:

```bash safe
openssl x509 -in portal.voorbeeld.nl.crt -noout -subject -issuer -dates -ext subjectAltName
```

Op Windows met PowerShell de geïnstalleerde computercertificaten en hun verloopdatum bekijken:

```powershell safe
Get-ChildItem -Path Cert:\LocalMachine\My |
    Select-Object Subject, NotAfter, Thumbprint |
    Sort-Object NotAfter
```

## Voorbeelduitvoer

Voorbeelduitvoer van `openssl x509` op een fictief servercertificaat:

```text output
subject=CN = portal.voorbeeld.nl
issuer=C = NL, O = Voorbeeld Organisatie, CN = Voorbeeld Issuing CA 01
notBefore=Jan 15 08:00:00 2026 GMT
notAfter=Jan 15 08:00:00 2027 GMT
X509v3 Subject Alternative Name:
    DNS:portal.voorbeeld.nl, DNS:www.portal.voorbeeld.nl
```

## Veelvoorkomende fouten

- **Ontbrekend Intermediate-certificaat**: het servercertificaat is wel geïnstalleerd, maar de webserver stuurt de tussenliggende CA niet mee. Sommige clients (vooral mobiel of Linux/curl) geven dan een vertrouwensfout.
- **Naam komt niet overeen (SAN ontbreekt)**: een certificaat voor `voorbeeld.nl` werkt niet automatisch voor `www.voorbeeld.nl` of `intranet.voorbeeld.local` tenzij die namen expliciet in de **SAN** staan.
- **Verlopen certificaat**: leidt direct tot blokkades in browsers en uitval van koppelingen/API's. Monitor verloopdatums (bijv. Warning op 30 dagen, Critical op 14 dagen) en automatiseer vernieuwing waar mogelijk.
- **Self-signed certificaat zonder distributie**: handig voor een snelle test, maar in productie geeft het waarschuwingen die gebruikers aanleren om beveiligingsmeldingen weg te klikken. Gebruik intern een eigen Enterprise CA (waarvan de Root CA via GPO wordt uitgerold) of publiek een erkende CA.
- **Private key onbeveiligd opslaan of meesturen**: deel nooit een `.key`-bestand of onbeveiligde `.pfx` via e-mail of chat, en beperk bestandsrechten op de server tot alleen het benodigde serviceaccount/root.

## Controle achteraf

- Klopt de volledige vertrouwensketen (Leaf -> Intermediate -> Root) en wordt deze door een schone testclient zonder waarschuwing vertrouwd?
- Staan alle gebruikte hostnamen (FQDN's) in het `Subject Alternative Name`-veld?
- Staat de verloopdatum van het certificaat in de monitoring (of is automatische vernieuwing ingericht en getest)?
