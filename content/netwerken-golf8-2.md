---
id: netwerk-dhcp-failover-scope-split-80-20-ontwerp
title: DHCP-failover en 80/20 split-scope ontwerpen
category: netwerken
subcategory: DHCP
description: Vergelijk stateful DHCP-failover met het klassieke 80/20 split-scope-model voor redundante IP-uitgifte in bedrijfsnetwerken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, DHCP]
tags: [dhcp, failover, split-scope, 80-20, load-balancing, hot-standby, mclt, beschikbaarheid, lease, scope, ip-helper, high-availability]
wp: [B1-K2-W1, B1-K2-W2]
related: [dhcp-dora, arp-nat-pat-uitleg, netwerk-vlan-voice-data-lldp-med-toewijzing, ipv6-subnetting-slaac-dhcpv6]
status: general
errorcodes: []
source: IETF RFC-standaarden en Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder redundantie op de DHCP-server krijgen nieuwe of herstartende werkstations na het verlopen van hun lease geen geldig IP-adres meer. Dit artikel legt uit hoe je hoge beschikbaarheid ontwerpt met een klassieke 80/20 split-scope of met stateful DHCP-failover, en welke afwegingen daarbij horen voor subnets, DHCP-relays en leasetijden.

## Split-scope 80/20 versus stateful DHCP-failover

Bij een **80/20 split-scope** delen twee onafhankelijke DHCP-servers hetzelfde subnet, maar elke server beheert een eigen niet-overlappend deel van de adresruimte. De primaire server krijgt 80 procent van de pool en reageert direct. De secundaire server krijgt 20 procent en wacht met een korte vertraging (vaak 500 tot 1000 milliseconden) voordat een DHCP Offer wordt verstuurd. Omdat beide servers hun lease-database niet uitwisselen, mag dezelfde IP-reeks nooit actief op beide servers staan.

Bij **stateful DHCP-failover** synchroniseren twee servers hun leasetabel continu via een failover-protocol. Beide servers beheren gezamenlijk 100 procent van de scope. Je kiest daarbij tussen **Load Balance** (meestal 50/50 verdeling op basis van een hash over het MAC-adres) en **Hot Standby** (primair actief, secundair neemt pas over bij uitval). De parameter **MCLT** (Maximum Client Lead Time, vaak 1 uur) bepaalt hoe lang een partner maximaal een voorlopige lease mag uitgeven wanneer het contact tussen beide servers wegvalt.

| Kenmerk | 80/20 split-scope | Failover Load Balance | Failover Hot Standby |
| :--- | :--- | :--- | :--- |
| Adresbenutting per subnet | Maximaal 80 procent normaal | 100 procent gezamenlijk | 100 procent (met standby-reserve) |
| Lease-synchronisatie | Geen (losse databases) | Continu via failover-poort | Continu via failover-poort |
| Configuratiecomplexiteit | Laag, werkt merkneutraal | Gemiddeld, gelijke serverstack | Gemiddeld, gelijke serverstack |
| Risico bij volle subnets | Hoog (20 procent snel uitgeput) | Laag | Laag |
| Typisch gebruiksscenario | Eenvoudige VLANs of gemengde servers | Hoofdkantoor met twee lokale servers | Vestiging met centrale backup-server |

In gesegmenteerde netwerken stuur je broadcast-aanvragen vanuit client-VLANs via een DHCP-relay door. Voeg op elke Layer-3-interface altijd beide DHCP-servers toe als bestemming, zodat bij uitval van de primaire server de aanvraag alsnog bij de tweede server aankomt.

## Ontwerp en inspectiecommando's

Onderstaand ontwerp toont een `/24`-subnet waarbij de adresruimte ofwel als 80/20 split-scope ofwel als stateful failover wordt ingericht.

```text safe
# Subnet: 10.20.10.0/24 (gateway 10.20.10.1, statisch 10.20.10.1-10.20.10.20)
# Beschikbare DHCP-pool: 10.20.10.21 - 10.20.10.250 (230 adressen)

Optie A - 80/20 split-scope:
  DHCP-01 (primair, delay 0 ms)   : 10.20.10.21  - 10.20.10.204 (184 adressen)
  DHCP-02 (secundair, delay 1000ms): 10.20.10.205 - 10.20.10.250 (46 adressen)

Optie B - Stateful DHCP-failover (Load Balance 50/50):
  DHCP-01 + DHCP-02 gezamenlijk   : 10.20.10.21  - 10.20.10.250 (230 adressen)
  MCLT                            : 3600 seconden
  State Switchover Interval       : 60 minuten

L3-switch SVI VLAN 10:
  ip helper-address 10.20.1.10
  ip helper-address 10.20.1.11
```

Met `tcpdump` op een Linux-beheerhost of DHCP-server controleer je of DHCP-relaypakketten (UDP 67 en 68) daadwerkelijk beide servers bereiken en of failover-verkeer niet door een firewall wordt tegengehouden.

```bash safe
# Volg DHCP DORA-verkeer en relay-aanvragen op UDP-poorten 67 en 68
sudo tcpdump -i eth0 -n -v 'udp port 67 or udp port 68'

# Controleer of de klokken op beide DHCP-servers gesynchroniseerd zijn (NTP)
timedatectl status
```

## Voorbeeld

Onderstaande statusuitvoer toont een gezonde stateful DHCP-failoverrelatie in Load Balance-modus waarbij beide partners actief synchroniseren.

```text output
Failover Relationship : FO-VLAN10-CORP
Mode                  : LoadBalance (50% / 50%)
Local Server          : dhcp-01.bedrijf.local (10.20.1.10)
Partner Server        : dhcp-02.bedrijf.local (10.20.1.11)
State                 : Normal
MCLT                  : 01:00:00
AutoStateTransition   : Enabled (60 min)
ScopeId               : 10.20.10.0
Addresses In Use      : 142 / 230 (61.7%)
Last Sync             : 2026-12-06 14:18:04 UTC
```

## Veelvoorkomende fouten

- **Tweede DHCP-relay vergeten**: Alleen het IP-adres van de primaire server staat als `ip helper-address` op de router of L3-switch. Bij een storing bereikt geen enkel broadcast-verzoek de tweede server.
- **Overlappende reeksen bij split-scope**: Zonder uitsluitingen geven beide servers identieke IP-adressen uit, met IP-conflicten en onbereikbare werkstations als gevolg.
- **Tijdsverschil tussen failover-partners**: Wanneer NTP ontbreekt en de systeemklokken meer dan ongeveer een minuut afwijken, weigeren failover-partners synchronisatie en blijft de relatie hangen in een foutstatus.
- **Te krappe 20-procent-pool**: In een subnet met 90 procent bezetting raakt de secundaire split-scope bij een langdurige storing snel vol.

## Controle achteraf

- Verifieer dat elke client-VLAN-gateway beide DHCP-servers als relay-doel heeft ingesteld.
- Test een geplande uitval door de primaire DHCP-service tijdelijk te stoppen en op een testclient een nieuwe lease aan te vragen.
- Controleer na herstart van de primaire server of de failover-status terugkeert naar `Normal` en of de leasetabellen gelijk zijn.
---
id: netwerk-vlan-voice-data-lldp-med-toewijzing
title: Voice- en data-VLAN toewijzen via LLDP-MED
category: netwerken
subcategory: VLAN
description: Configureer gescheiden data- en voice-VLANs op één access-poort met automatische VLAN- en QoS-toewijzing via LLDP-MED.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, VLAN, VoIP]
tags: [vlan, voice-vlan, data-vlan, lldp, lldp-med, voip, qos, dscp, access-poort, tagging, 802.1q, poe]
wp: [B1-K2-W1, B1-K2-W2]
related: [dhcp-dora, netwerk-dhcp-failover-scope-split-80-20-ontwerp, wireshark-tcpdump-filters, netwerk-firewall-nat-hairpinning-nat-reflection]
status: general
errorcodes: []
source: IETF RFC-standaarden en Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een moderne werkplek sluit je een pc vaak via een VoIP-telefoon op dezelfde wandcontactdoos en switchpoort aan. Met een apart voice-VLAN en **LLDP-MED** (Link Layer Discovery Protocol - Media Endpoint Discovery) scheid je spraakverkeer automatisch van dataverkeer en geef je VoIP-pakketten direct de juiste QoS-prioriteit.

## Werking van gescheiden data- en voice-verkeer

Een VoIP-telefoon bevat intern een kleine 2-poorts switch: één poort gaat naar de netwerkswitch en de pc-poort verbindt het werkstation. Zodra de telefoon opstart (meestal gevoed via PoE), wisselt hij LLDP-frames uit met de access-switch. De switch stuurt een **LLDP-MED Network Policy TLV** terug waarin het voice-VLAN-ID, de Layer-2-prioriteit (802.1p CoS) en de Layer-3-markering (DSCP) staan.

Daarna plaatst de telefoon zijn eigen SIP- en RTP-frames **tagged** (802.1Q) in het voice-VLAN en vraagt daar via DHCP een IP-adres en provisioning-server op. De aangesloten pc merkt hier niets van en blijft **untagged** in het data-VLAN werken.

| Eigenschap | Data-VLAN (werkstation) | Voice-VLAN (VoIP-telefoon) |
| :--- | :--- | :--- |
| Frame-tagging op access-poort | Untagged (PVID / access VLAN) | Tagged via 802.1Q |
| Toewijzingsmechanisme | Vaste poortconfiguratie of 802.1X | Automatisch via LLDP-MED TLV |
| Typische QoS-markering | Best Effort (`DSCP 0`, `CoS 0`) | Expedited Forwarding (`DSCP 46`, `CoS 5`) |
| Stroomvoorziening | Eigen voeding | Meestal PoE (802.3af/at) |
| DHCP-scope | Kantoor-subnet | Apart telefonie-subnet met provisioning-opties |

## Configuratie en inspectie

Onderstaand vendor-neutraal configuratiepatroon laat zien welke bouwstenen je op een access-switch nodig hebt: eerst de VLANs en LLDP globaal activeren, daarna de poort instellen voor zowel untagged data als tagged voice.

```text safe
# 1. VLANs aanmaken
vlan 10
  name DATA_WERKPLEKKEN
vlan 20
  name VOICE_VOIP

# 2. LLDP globaal inschakelen en MED-beleid definieren
lldp run
lldp med network-policy 1 voice vlan 20 vlan-type tagged l2-priority 5 dscp 46

# 3. Access-poort configureren (1 kabel voor telefoon + pc)
interface GigabitEthernet1/0/12
  description Werkplek-12-PC-en-VoIP
  switchport mode access
  switchport access vlan 10
  switchport voice vlan 20
  lldp transmit
  lldp receive
  lldp med network-policy 1
  spanning-tree portfast
```

Op een Linux-werkstation of tijdens packetanalyse controleer je met `tcpdump` op EtherType `0x88cc` of de switch daadwerkelijk LLDP-MED-advertenties verstuurt.

```bash safe
# Vang LLDP-frames op (EtherType 0x88cc) om VLAN- en QoS-TLVs te inspecteren
sudo tcpdump -i eth0 -n -v -s 1500 'ether proto 0x88cc'

# Toon ontvangen LLDP-buren wanneer lldpd op Linux actief is
lldpctl
```

## Voorbeeld

Deze vereenvoudigde buurrapportage van een access-switch bevestigt dat de VoIP-telefoon het LLDP-MED-beleid heeft overgenomen en in VLAN 20 met DSCP 46 werkt.

```text output
Local Interface       : Gi1/0/12
Chassis ID            : 0015.65ab.4421
System Name           : SIP-T46U-Desk12
Capabilities          : Bridge, Telephone
MED Device Type       : Endpoint Class III
Network Policy        : Voice, VLAN 20 (Tagged), L2 Priority 5, DSCP 46
Power via MDI         : PD (PoE 802.3af, Class 2, 6.4W allocated)
MAC Address Table     : VLAN 10 -> d4be.d910.22aa (Werkstation)
                      : VLAN 20 -> 0015.65ab.4421 (VoIP-telefoon)
```

## Veelvoorkomende fouten

- **LLDP uitgeschakeld op switch of poort**: Zonder `lldp run` ontvangt een niet-Cisco-telefoon geen voice-VLAN en belandt hij untagged in het data-VLAN.
- **Voice-VLAN ontbreekt op de uplink-trunk**: De telefoon krijgt lokaal VLAN 20 toegewezen, maar bereikt de DHCP-server of PBX niet omdat VLAN 20 niet is toegestaan op de trunk naar de core-switch.
- **Geen DHCP-relay op het voice-VLAN**: De SVI voor VLAN 20 mist een `ip helper-address`, waardoor telefoons blijven hangen op "Obtaining IP".
- **Verkeerde QoS-trust op de access-poort**: Wanneer de switch DSCP-markeringen op een access-poort standaard overschrijft naar `0`, gaat de spraakprioriteit tijdens netwerkdrukte verloren.

## Controle achteraf

- Controleer in de MAC-adrestabel van de switch of het MAC-adres van de telefoon in VLAN 20 staat en het MAC-adres van de pc in VLAN 10.
- Verifieer op de telefoon of het ontvangen IP-adres binnen het voice-subnet valt.
- Plaats een testgesprek terwijl op de aangesloten pc een grote bestandsoverdracht loopt om te controleren of audio vrij blijft van haperingen.
---
id: netwerk-firewall-nat-hairpinning-nat-reflection
title: NAT-hairpinning en NAT-reflection begrijpen en oplossen
category: netwerken
subcategory: Firewalls
description: Los verbindingsproblemen op wanneer interne clients een eigen server benaderen via het publieke IP-adres met NAT-hairpinning of split-horizon DNS.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Firewalls, NAT, DNS]
tags: [nat, hairpinning, nat-reflection, nat-loopback, split-dns, split-horizon, firewall, port-forwarding, dnat, snat, asymmetrische-routing, dmz]
wp: [B1-K2-W2, P2-K1-W1]
related: [arp-nat-pat-uitleg, firewall-zones-dmz-stateful-nat, netwerk-wireshark-tls-sni-dns-analyse-zonder-decryptie, netwerk-vlan-voice-data-lldp-med-toewijzing]
status: general
errorcodes: []
source: IETF RFC-standaarden en Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een interne web- of applicatieserver is vaak bereikbaar vanaf internet via port forwarding (DNAT) op een publiek IP-adres. Wanneer gebruikers op kantoor diezelfde domeinnaam openen, mislukt de verbinding soms met een time-out of reset terwijl externe gebruikers geen problemen hebben. Dit artikel verklaart deze **NAT-hairpinning**-fout en vergelijkt de twee gangbare oplossingen.

## Waarom directe toegang via publiek IP mislukt

Stel dat een client (`192.168.10.50`) en een webserver (`192.168.10.20`) in hetzelfde interne subnet staan, terwijl de firewall het publieke adres `203.0.113.10` via DNAT doorstuurt naar `192.168.10.20`. De client lost `app.bedrijf.nl` op naar `203.0.113.10` en stuurt een TCP SYN naar zijn default gateway (de firewall).

De firewall past alleen DNAT toe en stuurt het pakket terug het LAN in met bron `192.168.10.50` en doel `192.168.10.20`. De webserver ziet dat het bronadres in zijn eigen lokale subnet zit en stuurt de TCP SYN-ACK rechtstreeks over Layer 2 terug naar `192.168.10.50`, buiten de firewall om. De client verwacht echter een antwoord van `203.0.113.10`, herkent de sessie van `192.168.10.20` niet en verbreekt de poging met een TCP RST. Dit heet **asymmetrische routing**.

| Oplossing | Werking | Voordeel | Nadeel |
| :--- | :--- | :--- | :--- |
| NAT-hairpinning (DNAT + SNAT) | Firewall vertaalt zowel doel-IP als bron-IP naar LAN-IP van firewall | Werkt direct voor hardcoded publieke IP's en zonder DNS-aanpassing | Extra belasting op firewall; server ziet firewall-IP in logs |
| Split-horizon DNS (Split-DNS) | Interne DNS geeft direct `192.168.10.20` terug, externe DNS geeft `203.0.113.10` | Kortste pad, geen firewall-bottleneck, echte client-IP's behouden | Vereist beheer van interne DNS-zone en werkt niet bij kale IP-adressen |
| Server verplaatsen naar aparte DMZ | Client in LAN en server in DMZ routen altijd via de firewall | Strakkere segmentatie en volledige firewall-inspectie | Grotere netwerkwijziging in subnetten en firewallbeleid |

## Diagnose en oplossingsregels

In een professionele omgeving heeft **split-horizon DNS** meestal de voorkeur, eventueel gecombineerd met een DMZ. Wanneer een applicatie of certificaatcontrole toch via het publieke IP moet werken, configureer je op de firewall zowel DNAT als een bijbehorende SNAT-regel (masquerade) voor verkeer uit het LAN naar de interne server.

```text safe
# Conceptuele NAT-hairpinning regels op een firewall (LAN: 192.168.10.0/24)
# Stap 1: DNAT voor verkeer naar publiek IP 203.0.113.10:443
DNAT: src=any               dst=203.0.113.10:443 -> dst=192.168.10.20:443

# Stap 2: SNAT (Hairpin) alleen wanneer bron en server in hetzelfde LAN zitten
SNAT: src=192.168.10.0/24   dst=192.168.10.20:443 -> src=192.168.10.1 (LAN-GW)

# Alternatief: Split-horizon DNS-record op interne DNS-server
app.bedrijf.nl.   IN   A   192.168.10.20
```

Met onderstaande commando's op een client stel je snel vast welk IP-adres DNS teruggeeft en of een HTTPS-verbinding via dat adres slaagt.

```bash safe
# Controleer welk IP-adres de interne DNS-resolver teruggeeft
dig +short app.bedrijf.nl A

# Test TCP- en TLS-opbouw met korte time-out
curl -I --connect-timeout 5 https://app.bedrijf.nl
```

## Voorbeeld

Deze vereenvoudigde pakketweergave toont eerst de mislukte asymmetrische stroom (zonder SNAT) en daarna de geslaagde hairpinning-stroom (met SNAT naar `192.168.10.1`).

```text output
[Zonder SNAT - fout]
1. Client -> FW     : 192.168.10.50:51420 -> 203.0.113.10:443  [SYN]
2. FW     -> Server : 192.168.10.50:51420 -> 192.168.10.20:443 [SYN] (DNAT)
3. Server -> Client : 192.168.10.20:443   -> 192.168.10.50:51420 [SYN,ACK] (direct L2)
4. Client -> Server : 192.168.10.50:51420 -> 192.168.10.20:443 [RST] (onbekende bron)

[Met NAT-hairpinning - werkend]
1. Client -> FW     : 192.168.10.50:51421 -> 203.0.113.10:443  [SYN]
2. FW     -> Server : 192.168.10.1:40112  -> 192.168.10.20:443 [SYN] (DNAT + SNAT)
3. Server -> FW     : 192.168.10.20:443   -> 192.168.10.1:40112 [SYN,ACK]
4. FW     -> Client : 203.0.113.10:443    -> 192.168.10.50:51421 [SYN,ACK]
```

## Veelvoorkomende fouten

- **Alleen DNAT op de WAN-interface binden**: Als de port-forwarding-regel uitsluitend op verkeer vanaf de WAN-interface matcht, negeert de firewall aanvragen vanaf het LAN naar het publieke IP.
- **SNAT te breed instellen**: Door een algemene masquerade-regel op al het interne verkeer te zetten verlies je in webserverlogs alle echte bron-IP's, wat auditing en fail2ban verstoort.
- **Verouderde DNS-records bij split-DNS**: Na een servermigratie wordt het externe DNS-record wel aangepast maar het interne A-record niet, waardoor alleen kantoorgebruikers een fout krijgen.
- **Stateful firewall blokkeert intra-zone verkeer**: Sommige firewalls staan verkeer dat via dezelfde zone binnenkomt en weer vertrekt standaard niet toe zonder expliciete beleidsregel.

## Controle achteraf

- Test de domeinnaam zowel vanaf het interne LAN als vanaf een extern netwerk (bijvoorbeeld mobiele hotspot).
- Controleer op de webserver of de verbindingslogs het verwachte bron-IP-adres tonen (echte client bij split-DNS of firewall-LAN-IP bij hairpinning).
- Verifieer met een pakketopname of er geen onverwachte TCP RST-pakketten meer optreden tijdens het openen van de dienst.
---
id: netwerk-wireshark-tls-sni-dns-analyse-zonder-decryptie
title: Versleuteld verkeer analyseren met TLS SNI en DNS in Wireshark
category: netwerken
subcategory: Packetanalyse
description: Analyseer versleutelde HTTPS-verbindingen zonder SSL-decryptie door DNS-queries, TCP-handshakes, TLS SNI en certificaatvelden te correleren in Wireshark.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wireshark, TLS, DNS]
tags: [wireshark, tls, sni, dns, packetanalyse, display-filter, client-hello, handshake, certificaat, troubleshooting, tcp, tshark]
wp: [B1-K2-W2, P2-K1-W1]
related: [wireshark-tcpdump-filters, firewall-zones-dmz-stateful-nat, netwerk-firewall-nat-hairpinning-nat-reflection, arp-nat-pat-uitleg]
status: general
errorcodes: []
source: IETF RFC-standaarden en Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne netwerken is bijna al het web- en API-verkeer versleuteld met TLS. Toch kun je als beheerder zonder privésleutels of TLS-decryptie veel verbindingsfouten oplossen. Door DNS-aanvragen, TCP-handshakes en niet-versleutelde TLS-handshakevelden zoals **SNI** (Server Name Indication) in Wireshark te combineren, zie je precies met welke host een client praat en waar een verbinding stukloopt.

## Wat wel en niet zichtbaar is zonder decryptie

Voordat versleutelde applicatiedata stroomt, doorloopt een client drie herkenbare fasen: eerst een DNS-query naar het doeladres, daarna de TCP three-way handshake en tot slot de TLS-handshake. Tijdens het eerste TLS-bericht (**Client Hello**) stuurt de client standaard de gewenste hostnaam in platte tekst mee in de **SNI-extensie**, zodat een webserver of reverse proxy met meerdere sites op één IP-adres het juiste certificaat kan kiezen.

Bij **TLS 1.2** zijn ook het servercertificaat en foutmeldingen (TLS Alerts) in de handshake leesbaar. Bij **TLS 1.3** versleutelt de server het certificaat al direct na de Server Hello, maar blijven SNI, ALPN (zoals `h2` of `http/1.1`), de ondersteunde TLS-versies en eventuele TCP-resets of pre-handshake alerts wel zichtbaar. Wanneer een browser **ECH** (Encrypted Client Hello) gebruikt, kan zelfs de SNI afgeschermd zijn.

| Laag / fase | Zichtbaar zonder decryptie | Niet zichtbaar zonder decryptie |
| :--- | :--- | :--- |
| DNS (UDP/TCP 53) | Opgevraagde domeinnaam, A/AAAA-antwoorden, RCODE (`NXDOMAIN`, `SERVFAIL`) | Payload van DoH of DoT (versleutelde DNS) |
| TCP | Bron-/doel-IP, poorten, RTT, retransmissions, `SYN`/`FIN`/`RST` | Applicatie-inhoud |
| TLS 1.2 handshake | SNI-hostnaam, ALPN, cipher suites, servercertificaat (CN/SAN), TLS Alerts | HTTP-URL-pad, headers, cookies, body |
| TLS 1.3 handshake | SNI-hostnaam (tenzij ECH), ALPN, `supported_versions`, vroege Alerts | Servercertificaat, HTTP-pad, headers, body |

## Praktische Wireshark-filters en tshark-commando's

Gebruik in de display-filterbalk van Wireshark de `tls.*`-filters (niet de verouderde `ssl.*`-notatie) om snel relevante DNS- en handshake-pakketten naast elkaar te tonen.

```text safe
# Toon alleen DNS-verkeer, TLS Client Hello's en TLS-foutmeldingen
dns or tls.handshake.type == 1 or tls.alert_message

# Filter op een specifieke hostnaam in de TLS SNI-extensie
tls.handshake.extensions_server_name contains "bedrijf.nl"

# Zoek alle verbroken verbindingen (TLS Alerts of TCP Resets)
tls.alert_message or tcp.flags.reset == 1

# Bekijk bij TLS 1.2 het onderwerp van uitgegeven servercertificaten
tls.handshake.certificate
```

Met `tshark` haal je dezelfde correlatie direct vanuit een opgeslagen `.pcapng`-bestand op in tabelvorm, handig bij grote captures op een server.

```bash safe
# Extraheer tijdstip, IP's, DNS-query, TLS SNI en TLS Alert-code uit een capture
tshark -r incident.pcapng \
  -Y "dns.qry.name or tls.handshake.extensions_server_name or tls.alert_message" \
  -T fields -E header=y -E separator='|' \
  -e frame.time_relative -e ip.src -e ip.dst \
  -e dns.qry.name -e tls.handshake.extensions_server_name -e tls.alert_message.desc
```

## Voorbeeld

In onderstaande `tshark`-uitvoer lost werkstation `10.10.20.15` eerst `portal.bedrijf.nl` op, start de TLS-handshake naar `198.51.100.44` met de juiste SNI en breekt de client de sessie vervolgens af met TLS Alert `46` (`certificate_unknown`), wat wijst op een niet-vertrouwd of zelfondertekend certificaat.

```text output
frame.time_relative|ip.src|ip.dst|dns.qry.name|tls.handshake.extensions_server_name|tls.alert_message.desc
0.000000|10.10.20.15|10.10.1.53|portal.bedrijf.nl||
0.008412|10.10.1.53|10.10.20.15|portal.bedrijf.nl||
0.021905|10.10.20.15|198.51.100.44||portal.bedrijf.nl|
0.049310|10.10.20.15|198.51.100.44|||46
```

## Veelvoorkomende fouten

- **Verouderde `ssl`-filters gebruiken**: Nieuwe Wireshark-versies gebruiken `tls.*`; oude notaties zoals `ssl.handshake.extensions_server_name` geven foutmeldingen of lege resultaten.
- **Certificaat zoeken in TLS 1.3-verkeer**: Wanneer het veld `tls.handshake.certificate` leeg blijft bij moderne sites, is dat normaal gedrag van TLS 1.3 en geen mislukte opname.
- **DNS-verkeer missen door DoH**: Als een browser DNS-over-HTTPS gebruikt, zie je geen UDP-poort-53-queries meer; filter dan direct op `tls.handshake.extensions_server_name`.
- **Verkeerde sessie volgen bij CDN's**: Meerdere domeinen delen vaak hetzelfde IP-adres. Filter altijd op `tcp.stream eq N` vanuit het gevonden Client Hello-pakket in plaats van alleen op `ip.addr`.

## Controle achteraf

- Controleer of de gevonden SNI-hostnaam overeenkomt met de eerder opgevraagde DNS-naam en het doel-IP-adres.
- Volg de specifieke `tcp.stream` om te bepalen of de fout bij DNS, TCP (time-out of RST) of de TLS-handshake (Alert) ligt.
- Bevestig bij een certificaatalert (zoals code 42, 45 of 46) op de client of de root-CA vertrouwd is en of de systeemtijd klopt.
---
id: netwerk-ipv6-ula-vs-gua-link-local-adressering
title: IPv6-adrestypen ULA, GUA en Link-Local in netwerkontwerp
category: netwerken
subcategory: IPv6
description: Onderscheid IPv6 Global Unicast, Unique Local en Link-Local adressen en bepaal wanneer elk adrestype op één interface wordt ingezet.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, IPv6]
tags: [ipv6, gua, ula, link-local, fe80, fc00, fd00, 2000, adressering, prefix, slaac, routing]
wp: [B1-K2-W1, B1-K2-W2]
related: [ipv6-basis, ipv6-subnetting-slaac-dhcpv6, arp-nat-pat-uitleg, netwerk-dhcp-failover-scope-split-80-20-ontwerp]
status: general
errorcodes: []
source: IETF RFC-standaarden en Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Anders dan bij IPv4 heeft een IPv6-netwerkinterface bijna altijd meerdere IPv6-adressen tegelijkertijd. Elk adrestype heeft een eigen bereik (scope) en rol binnen het netwerk. Dit artikel legt het verschil uit tussen **GUA**, **ULA** en **Link-Local**, zodat je een schoon en toekomstbestendig IPv6-adresplan opstelt zonder overbodige NAT.

## Vergelijking van GUA, ULA en Link-Local

Een **Link-Local**-adres (`fe80::/10`, in de praktijk vrijwel altijd binnen `fe80::/64`) wordt automatisch aangemaakt zodra IPv6 op een interface actief is. Het verlaat nooit het lokale Layer-2-segment; routers sturen pakketten met een Link-Local bestemming niet door. Toch is het essentieel: Neighbor Discovery (NDP), Router Advertisements en de default gateway van clients gebruiken vrijwel altijd het Link-Local adres van de router.

Een **Global Unicast Address (GUA)** valt binnen `2000::/3` (herkenbaar aan een eerste hex-cijfer `2` of `3`) en is wereldwijd uniek en routeerbaar op internet. Omdat elke organisatie een eigen prefix (vaak `/48` of `/56`) van de ISP of RIR krijgt, communiceert een client direct met internet zonder NAT; een stateful firewall bewaakt daarbij nog steeds welk inkomend verkeer is toegestaan.

Een **Unique Local Address (ULA)** valt binnen `fc00::/7`, waarbij lokaal toegewezen reeksen altijd starten met `fd00::/8` gevolgd door een **willekeurige 40-bit Global ID** en een 16-bit Subnet ID. ULA is routeerbaar binnen het eigen bedrijfsnetwerk of via VPN-koppelingen, maar niet op het publieke internet. Het biedt stabiele interne adressering voor bijvoorbeeld printers, beheernetwerken of interne servers, zelfs als de ISP-prefix wijzigt.

| Eigenschap | Link-Local | ULA (Unique Local) | GUA (Global Unicast) |
| :--- | :--- | :--- | :--- |
| Prefixbereik | `fe80::/10` | `fc00::/7` (lokaal `fd00::/8`) | `2000::/3` (documentatie `2001:db8::/32`) |
| Bereik (scope) | Alleen lokaal linksegment | Intern netwerk en VPN-sites | Wereldwijd publiek internet |
| Door router doorgestuurd | Nee | Ja (intern) | Ja (intern en internet) |
| Vereist per interface | Verplicht | Optioneel | Voor internettoegang |
| Praktische rol | Default gateway, NDP, routing-buren | Stabiele interne diensten onafhankelijk van ISP | Clients en servers met directe internettoegang |

## Adresplan en controlecommando's

In een dual-prefix bedrijfsnetwerk kan een interface naast zijn verplichte Link-Local adres zowel een ULA-adres (intern beheer) als een GUA-adres (internet) ontvangen via Router Advertisements (SLAAC) of DHCPv6.

```text safe
# Voorbeeld van drie IPv6-adressen op een server-interface (VLAN 30)
Link-Local : fe80::1a2b:3cff:fe4d:5e6f/64   (automatisch, alleen lokaal segment)
ULA        : fd74:9c12:4a01:0030::20/64     (intern, random 40-bit Global ID 749c124a01)
GUA        : 2001:db8:100:30::20/64         (publiek routeerbaar, documentatieprefix)
Gateway    : fe80::1                        (Link-Local adres van L3-gateway)
```

Met onderstaande Linux-commando's inspecteer je alle actieve IPv6-adressen, de scope per adres en de standaardroute. Bij het pingen van een Link-Local adres moet je altijd de uitgaande interface (zone-index) opgeven.

```bash safe
# Toon alle IPv6-adressen en hun scope (link vs global)
ip -6 addr show dev eth0

# Toon de IPv6-routeringstabel inclusief Link-Local default gateway
ip -6 route show

# Ping een Link-Local gateway met verplichte interface-aanduiding
ping -6 -c 3 fe80::1%eth0
```

## Voorbeeld

Deze uitvoer laat een Linux-host zien met tegelijk een GUA, een ULA en een Link-Local adres op `eth0`, met de router bereikbaar op `fe80::1`.

```text output
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500
    inet6 2001:db8:100:30::20/64 scope global dynamic mngtmpaddr noprefixroute
       valid_lft 86320sec preferred_lft 14320sec
    inet6 fd74:9c12:4a01:30::20/64 scope global
       valid_lft forever preferred_lft forever
    inet6 fe80::1a2b:3cff:fe4d:5e6f/64 scope link
       valid_lft forever preferred_lft forever

default via fe80::1 dev eth0 proto ra metric 100 pref medium
fd74:9c12:4a01:30::/64 dev eth0 proto kernel metric 256
2001:db8:100:30::/64 dev eth0 proto ra metric 256
```

## Veelvoorkomende fouten

- **Zone-index vergeten bij Link-Local**: Een ping naar `fe80::1` zonder `%eth0` (Linux) of `%12` (Windows) mislukt, omdat `fe80::/64` op elke interface tegelijk bestaat.
- **Voorspelbare ULA kiezen zoals `fd00::/48`**: Zonder willekeurige 40-bit Global ID ontstaan bij bedrijfskoppelingen of VPN's alsnog adresconflicten, precies het probleem dat ULA moet voorkomen.
- **Verwachten dat ULA altijd voorrang krijgt op IPv4**: Volgens de standaard bronadresselectie (RFC 6724) krijgt IPv4 vaak voorrang boven ULA wanneer een host zowel IPv4 als alleen ULA heeft zonder GUA.
- **NAT66 inzetten met ULA voor internet**: Gebruik voor uitgaand internetverkeer GUA-adressen met een stateful firewall in plaats van adresvertaling.

## Controle achteraf

- Verifieer met `ip -6 addr` (of `ipconfig` op Windows) dat elke actieve interface een `fe80::`-adres heeft en alleen de bedoelde ULA- of GUA-prefixen ontvangt.
- Controleer op de perimeterfirewall dat ULA-verkeer (`fc00::/7`) niet naar het publieke internet wordt doorgestuurd.
- Test zowel interne bereikbaarheid (via ULA of GUA) als externe bereikbaarheid (via GUA) met `ping -6`.
