---
id: ontwerp-campus-lan-distributie-stacking
title: Campus-LAN ontwerpen met switch-stacking, MLAG/vPC en uplinks zonder single point of failure
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijnen om een campus-LAN vrij van single points of failure op te bouwen met switch-stacking op de access-laag en MLAG/vPC op de distributie- en core-laag.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, Switching]
tags: [campus-lan, stacking, mlag, vpc, lacp, redundantie, uplinks, spanning-tree, spof]
wp: [P2-K1-W1, P2-K2-W1]
related: [netwerkontwerp-3-tier-collapsed-core, ontwerp-netwerk-redundantie-dual-isp-dual-firewall, ontwerp-wifi-6e-7-6ghz-migratieplan]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een campusnetwerk van een ziekenhuis, onderwijsinstelling of groter kantoorgebouw leidt een defecte switch, kapotte glasvezelpatch of firmware-upgrade zonder redundantie direct tot uitval van complete afdelingen. Door access-switches slim te stapelen (stacking) en de distributie- of core-laag uit te voeren met onafhankelijke control planes via Multi-Chassis Link Aggregation (MLAG/vPC), elimineer je single points of failure en kun je onderhoud uitvoeren zonder merkbare onderbreking.

## Ontwerpprincipes en afwegingen

Het belangrijkste architectuurbesluit in een campus-LAN is waar je kiest voor een gedeelde control plane (switch-stacking / virtual chassis) en waar voor gescheiden control planes (MLAG, vPC of MC-LAG). Bij stacking gedragen meerdere fysieke switches zich als één logische switch. Dat vereenvoudigt beheer op de access-laag, maar maakt een firmware-upgrade of control-plane-bug een risico voor de hele stack. Op de distributie- en core-laag kies je daarom vrijwel altijd voor twee onafhankelijke switches met MLAG/vPC en een gescheiden peer-link plus keepalive-link.

| Eigenschap | Switch-stacking (Access) | MLAG / vPC (Distributie/Core) | Routed Access (L3 tot aan closet) |
| --- | --- | --- | --- |
| Control plane | Gedeeld (1 logische switch) | Gescheiden (2 onafhankelijke switches) | Volledig gescheiden per switch |
| Impact firmware-upgrade | Gehele stack herstart (tenzij ISSU) | Hitless per switch uitvoerbaar | Hitless per pad met ECMP |
| Spanning Tree (STP) | Nog aanwezig bij verkeerde bekabeling | Vrijwel overbodig door actieve LACP | Geen STP nodig tussen lagen |
| Uplink-benutting | Actief-actief via LACP naar boven | Actief-actief op alle uplinks | Actief-actief via OSPF/BGP ECMP |
| Complexiteit en kosten | Laag, ideaal voor patchkasten | Gemiddeld, standaard voor campus-core | Hoog, vereist L3-licenties op access |

## Aanpak en sjabloon

Een robuust campusontwerp combineert gestapelde access-switches in de verdiepingskasten (IDF) met een MLAG/vPC-paar in de centrale patchruimte (MDF). Koppel elke access-stack met minimaal twee fysiek gescheiden glasvezel-uplinks via LACP: één naar distributieswitch A (bij voorkeur vanaf stack-member 1) en één naar distributieswitch B (vanaf de laatste stack-member). Zo blijft de verdieping bereikbaar bij uitval van zowel een distributieswitch als een losse access-member.

```text safe
Ontwerpsjabloon Campus-LAN zonder SPOF
1. Access-laag (IDF / verdiepingskast):
   - Switch-stack in gesloten ringtopologie (stack-kabels gekruist, geen open keten)
   - Minimaal 2 uplinks per stack in 1 LACP-portchannel (bijv. 2x 10G of 2x 25G SFP28)
   - Uplink 1 op Member 1 -> Distributie-A; Uplink 2 op Member N -> Distributie-B
   - Schakel BPDU Guard, Root Guard en Storm Control in op alle eindgebruikerspoorten
2. Distributie / Collapsed Core (MDF):
   - Twee fysieke switches met eigen control plane (MLAG / vPC)
   - Peer-link: minimaal 2x 25G of 2x 40G/100G LACP met hogere bandbreedte dan grootste downlink
   - Peer-keepalive: aparte out-of-band L3-verbinding (nooit over de peer-link zelf)
   - Stroomvoorziening: Switch A op UPS-A, Switch B op UPS-B (dubbele voedingen kruislings)
3. Spanning Tree en routing:
   - Gebruik RSTP of MSTP als vangnet; zet Distributie-A op prioriteit 4096 en B op 8192
   - Gebruik FHRP (VRRP/HSRP) of Anycast Gateway voor snelle default-gateway failover
4. Kabelpaden en documentatie:
   - Waar mogelijk fysiek gescheiden stijgschachten voor uplink A en uplink B
   - Label elke glasvezelpatch met bron-switch/poort, bestemming en patchpaneelnummer
```

## Voorbeeld

Een regionale hogeschool met vier bouwlagen en 1.400 gelijktijdige gebruikers vervangt een verouderd netwerk met enkele core-switch en STP-geblokkeerde uplinks. In de centrale serverruimte komt een collapsed core bestaande uit twee MLAG-switches. Elke verdiepingskast krijgt een stack van vier 48-poorts PoE++-switches met dubbele 25G-glasvezel-uplinks.

```text output
Campusontwerp Hogeschool (4 verdiepingen, 1 MDF + 8 IDF-kasten)

MDF (Collapsed Core - MLAG-paar):
- CORE-A & CORE-B : 2x 32-poorts 25G/100G L3-switches (gescheiden control plane)
- Peer-link       : 2x 100G QSFP28 LACP (200 Gbps capaciteit)
- Peer-keepalive  : 1G dedicated management-interface via OOB-switch
- Gateway         : Active-Active Anycast Gateway voor 12 campus-VLANs

IDF-verdeling (per kast, 8 kasten totaal):
- Stack           : 4x 48p multi-gigabit PoE++ in gesloten stack-ring
- Uplink-1        : Member 1 poort 1/1/49 -> CORE-A (25G LR SMF, stijgschacht Noord)
- Uplink-2        : Member 4 poort 4/1/49 -> CORE-B (25G LR SMF, stijgschacht Zuid)
- Port-channel    : LACP Active (50 Gbps actief-actief, 0 STP-geblokkeerde poorten)

Failover-testresultaat bij onderhoudsvenster:
- Herstart CORE-A tijdens firmware-upgrade : 1 ping verloren (< 400 ms herstel)
- Uitval Member 1 in IDF-2                 : Member 2-4 blijven online via Uplink-2
```

## Veelvoorkomende fouten

- **Stacking gebruiken op de core-laag**: één gedeelde control plane in de core betekent dat een softwarebug of reguliere upgrade het volledige campusnetwerk platlegt.
- **Alle uplinks op dezelfde stack-member prikken**: als Member 1 uitvalt, verliest de hele verdiepingsstack zijn verbinding met het kernnetwerk, ondanks dubbele glasvezels.
- **Peer-keepalive over de peer-link routeren**: bij een breuk in de peer-link valt ook de keepalive weg, wat leidt tot een split-brain situatie waarbij beide distributieswitches actief blijven en verkeer zwartgaten.
- **Open stack-keten zonder retourkabel**: een losse stack-kabel halverwege splitst de stack in twee delen met dubbele IP-adressen en identieke MAC-tabellen.

## Controle achteraf

- Controleer of de stack-topologie op elke IDF-kast de status `Full Ring` meldt en of beide uplinks op verschillende stack-members zijn aangesloten.
- Verifieer met een gecontroleerde failover-test (één uplink loskoppelen en één core-switch herstarten) dat VoIP- en Wi-Fi-sessies binnen een seconde herstellen.
- Controleer of de MLAG peer-keepalive via een gescheiden managementpad loopt en of `peer-link` niet overbelast raakt bij asymmetrisch verkeer.
- Leg de poortmapping, VLAN-trunks en stroomverdeling (A/B-feed) vast in het netwerkontwerp en beheerportaal.
---
id: ontwerp-dmz-dual-firewall-sandwich
title: Dual-firewall DMZ-architectuur ontwerpen (single firewall vs back-to-back firewalls van verschillende leveranciers)
category: ontwerp
subcategory: Securityarchitectuur
description: Afwegingskader en ontwerpmodel voor een DMZ met een enkele HA-firewall versus een back-to-back dual-firewall architectuur met twee leveranciers.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Firewall]
tags: [dmz, dual-firewall, sandwich, defense-in-depth, firewall, segmentatie, perimeter, zero-day, securityzones]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-security-zones-mgmt-dmz-productie-ot, ontwerp-netwerk-redundantie-dual-isp-dual-firewall, ontwerp-proxy-egress-filtering-uitgaand-verkeer]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Publiek bereikbare diensten zoals webportalen, mailrelays en API-gateways vormen het primaire aanvalsoppervlak vanaf het internet. Een Demilitarized Zone (DMZ) schermt het interne netwerk af van deze blootgestelde servers. In dit artikel weeg je af wanneer een enkelvoudig HA-firewallpaar volstaat en wanneer een dual-firewall (back-to-back of sandwich) architectuur met twee verschillende leveranciers vereist is voor defense-in-depth.

## Ontwerpprincipes en afwegingen

Bij een enkelvoudige firewall-architectuur (three-legged DMZ) beheert één firewallpaar zowel het verkeer tussen internet en DMZ als tussen DMZ en intern netwerk. Een kritieke zero-day kwetsbaarheid of een menselijke fout in de regelset raakt dan direct beide grenzen. In een dual-firewall sandwich-architectuur staat de DMZ fysiek en logisch tussen een buitenste (perimeter) firewall en een binnenste (interne) firewall, idealiter van twee verschillende fabrikanten en beheerd door gescheiden regelsets.

| Criterium | Single HA-firewall (Three-legged DMZ) | Dual-firewall Sandwich (1 leverancier) | Dual-firewall Sandwich (2 leveranciers) |
| --- | --- | --- | --- |
| Bescherming tegen zero-day in firewall-OS | Laag (1 kwetsbaarheid omzeilt hele grens) | Laag (zelfde kwetsbaarheid op beide lagen) | Hoog (aanvaller moet 2 verschillende platformen breken) |
| Bescherming tegen configuratiefout | Beperkt (1 regelset, fout raakt direct LAN) | Gemiddeld (fout moet op 2 firewalls plaatsvinden) | Hoog (gescheiden beheerconsole en syntaxis) |
| Beheerlast en kennisvereisten | Laag (1 platform, 1 logging-integratie) | Gemiddeld (dubbele regelset, 1 platform) | Hoog (twee platformen, patchcycli en specialismen) |
| Kosten (licenties, hardware, rackspace) | Basis | Circa 2x basis | Circa 2x tot 2,5x basis + opleiding |
| Typische toepassing | MKB, standaard kantooromgeving | Grotere organisaties met strikte functiescheiding | Zorg, overheid (BIO), financiële sector, vitale infra |

## Aanpak en sjabloon

Kies alleen voor een dual-vendor sandwich als het risicoprofiel, wet- en regelgeving (zoals BIO, NIS2 of NEN 7510) en de volwassenheid van het beheerteam dit rechtvaardigen. Een slecht beheerde tweede firewall met verouderde firmware of ruime `any-any` regels verlaagt de veiligheid in plaats van deze te verhogen.

```text safe
Ontwerpsjabloon Dual-Firewall DMZ (Sandwich-architectuur)
1. Perimeter-laag (Externe Firewall - Leverancier A, HA-paar):
   - Inspecteert inkomend internetverkeer (DDoS-protectie, Geo-IP, IPS, reverse proxy/WAF)
   - Laat uitsluitend poort 443/TCP (of specifieke protocollen) toe naar DMZ-VIP's
   - Blokkeert alle directe routes naar interne RFC 1918-netwerken (geen bypass-pad)
2. DMZ-segment (tussen FW-Extern en FW-Intern):
   - Gescheiden VLAN/VRF op eigen switchpaar of strikt gescheiden L2-domein
   - Bevat uitsluitend frontend-componenten (reverse proxy, mailrelay, Bastion/VDI-gateway)
   - Geen directe opslag van gevoelige klant- of patiëntdata in de DMZ
   - Geen directe verbinding tussen DMZ-servers onderling (microsegmentatie / private VLAN)
3. Interne laag (Interne Firewall - Leverancier B, HA-paar):
   - Staat uitsluitend strikt gedefinieerde applicatiepoorten toe van DMZ naar App-laag
   - Verplicht authenticatie/mTLS waar mogelijk; blokkeert SMB, RDP, LDAP en WinRM vanuit DMZ
   - Voert eigen IPS/IDS-inspectie en aparte SIEM-logging uit
4. Beheer en functiescheiding:
   - Gescheiden management-VLAN's en aparte beheeraccounts met MFA
   - Wijzigingen in externe en interne firewall doorlopen vier-ogenprincipe
```

## Voorbeeld

Een middelgrote gemeente met 450 medewerkers host een burgerportaal en DigiD-koppeling die vallen onder de Baseline Informatiebeveiliging Overheid (BIO). Omdat een misconfiguratie of firewall-kwetsbaarheid niet mag leiden tot directe toegang tot de BRP-database in het interne netwerk, ontwerpt de architect een dual-firewall DMZ met twee leveranciers.

```text output
Dual-Firewall DMZ Ontwerp - Gemeente (BIO-conform)

[Internet / Dual ISP]
        |
[FW-EXT-A/B] (Leverancier A, Active-Passive HA)
   - Beleid: Internet -> DMZ-ReverseProxy (alleen TCP/443 + WAF/IPS)
   - Beleid: DMZ -> Internet (alleen expliciete OS-update proxy, geen vrij uitgaand)
        |
[DMZ-Segment: 10.250.10.0/24]
   - 2x Reverse Proxy (TLS-terminatie, geen lokale database)
   - 2x SMTP Mailrelay (inkomende/uitgaande e-mailfiltering)
        |
[FW-INT-A/B] (Leverancier B, Active-Passive HA)
   - Beleid: DMZ-ReverseProxy -> App-Server-Portaal (alleen TCP/8443 met mTLS)
   - Beleid: DMZ-Mailrelay -> Exchange/Mail-intern (alleen TCP/25 TLS)
   - Beleid: Alles overig DMZ -> LAN = DENY + LOG naar SIEM
        |
[Intern Applicatie- & Databasenetwerk: 10.20.0.0/16]
```

## Veelvoorkomende fouten

- **Een bypass-VLAN naast de interne firewall aanleggen**: voor het gemak wordt een beheer- of back-upverbinding direct van DMZ naar intern gerouteerd, waardoor de hele sandwich-architectuur wordt ondermijnd.
- **Identieke regelsets blind kopiëren**: als beide firewalls door één beheerder met dezelfde geautomatiseerde template zonder review worden gevuld, wordt een fout alsnog op beide lagen doorgevoerd.
- **Kennisgebrek bij de tweede leverancier**: een tweede firewallplatform dat niemand echt beheerst blijft achter op patches of draait op standaardinstellingen zonder actieve IPS.
- **Asymmetrische routing in de DMZ**: wanneer DMZ-servers een verkeerde default gateway of statische route hebben, raken stateful sessies op één van de firewalls verbroken.

## Controle achteraf

- Controleer via een routeringstabel- en poortscan vanuit de DMZ dat geen enkel intern subnet bereikbaar is zonder passage langs de interne firewall.
- Verifieer dat externe en interne firewalls op verschillende patchcycli en met gescheiden beheercredentials worden beheerd.
- Controleer of logregels van beide firewalls gecorreleerd binnenkomen in het SIEM voor detectie van verdacht verkeer in de DMZ.
- Bevestig dat alle DMZ-hosts onderling geïsoleerd zijn en geen persistente gevoelige data bevatten.
---
id: ontwerp-load-balancer-l4-vs-l7-architectuur
title: Load balancing ontwerpen: Layer 4 versus Layer 7, TLS-offloading en health probes
category: ontwerp
subcategory: Infrastructuurontwerp
description: Architectuurkeuzes voor Layer 4 en Layer 7 load balancing, inclusief TLS-offloading, sessiepersistentie en betrouwbare health probes.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Cloud]
tags: [load-balancing, layer-4, layer-7, tls-offloading, health-probes, reverse-proxy, ha, schaalbaarheid]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-dmz-dual-firewall-sandwich, ontwerp-dns-anycast-geo-routing-ontwerp, ontwerp-security-zones-mgmt-dmz-productie-ot]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een load balancer verdeelt inkomend verkeer over meerdere backend-servers om hoge beschikbaarheid, horizontale schaalbaarheid en onderhoud zonder downtime mogelijk te maken. De keuze tussen Layer 4 (transportlaag) en Layer 7 (applicatielaag), gecombineerd met een goede TLS-strategie en zinvolle health probes, bepaalt zowel de prestaties als de veiligheid van de achterliggende dienst.

## Ontwerpprincipes en afwegingen

Een Layer 4 load balancer routeert verkeer op basis van IP-adres en TCP/UDP-poort zonder de inhoud van het pakket te inspecteren. Dit geeft extreem lage latency en hoge doorvoer. Een Layer 7 load balancer (application delivery controller of reverse proxy) termineert de verbinding, leest HTTP-headers, URL-paden en cookies, en kan slimme routering, WAF-inspectie en compressie toepassen.

| Kenmerk | Layer 4 Load Balancing (TCP/UDP) | Layer 7 Load Balancing (HTTP/HTTPS/gRPC) |
| --- | --- | --- |
| Besliscriteria | Bron/doel-IP en TCP/UDP-poort | Hostname, URL-pad, HTTP-headers, cookies |
| TLS-verwerking | Passthrough (backend doet TLS) | TLS-offloading of TLS-bridging (re-encrypt) |
| Prestaties en latency | Zeer hoog, minimale CPU-belasting | Lager dan L4 door TLS- en HTTP-inspectie |
| Beveiligingsfuncties | Basis SYN-flood en rate-limiting | WAF, header-sanitizing, mTLS, path-filtering |
| Geschikte workloads | Databases, LDAP, SMTP, RDP, gaming, VoIP | Webapplicaties, REST API's, microservices |

Bij TLS-verwerking op Layer 7 bestaan drie patronen: **TLS-offloading** (ontsleutelen op load balancer, onversleuteld naar backend), **TLS-bridging / re-encryption** (ontsleutelen voor inspectie, opnieuw versleuteld naar backend) en **TLS-passthrough** (L4-modus zonder inspectie). In moderne zero-trust omgevingen is TLS-bridging de standaard, zodat intern netwerkverkeer versleuteld blijft.

## Aanpak en sjabloon

Ontwerp naast het balanceringsalgoritme (zoals Least Connections) altijd diepgaande health probes. Een simpele TCP-poortcheck op poort 443 meldt een server als gezond, zelfs als de applicatie een `HTTP 500` geeft of de databasekoppeling is weggevallen.

```text safe
Ontwerpsjabloon Load Balancer Configuratie (L7 met TLS-bridging)
1. Frontend & Redundantie:
   - Deploy load balancers altijd als HA-paar (Active-Passive of Active-Active met VRRP/BGP)
   - Virtual IP (VIP) op TCP/443 met TLS 1.2/1.3 (schakel TLS 1.0/1.1 en zwakke ciphers uit)
   - Redirect TCP/80 automatisch naar HTTPS met HSTS-header
2. Verkeersverdeling & Sessies:
   - Algoritme: Least Connections (voorkeur bij variabele verwerkingstijd)
   - Sessiepersistentie: bij voorkeur stateless applicatie (sessies in Redis/DB)
   - Indien sticky sessions nodig: cookie-gebaseerd (niet op bron-IP i.v.m. bedrijfs-NAT)
   - Geef echte client-IP door via X-Forwarded-For of PROXY-protocol
3. Backend-beveiliging:
   - Gebruik TLS-bridging (herversleuteling) tussen load balancer en backend-servers
   - Gebruik een eigen intern PKI-certificaat op de backends
4. Health Probes (applicatieniveau):
   - Endpoint: GET /healthz (controleert applicatieproces en kritieke afhankelijkheden)
   - Interval: elke 5 seconden; Timeout: 2 seconden
   - Drempel: 3 opeenvolgende fouten = offline; 2 opeenvolgende HTTP 200 = online
   - Voeg graceful draining toe (30-60 sec) voor gepland serveronderhoud
```

## Voorbeeld

Een Nederlandse e-commerce organisatie (MKB, 120 medewerkers) draait een webshop met zowel een winkelomgeving (`/shop`) als een aparte API (`/api`) achter twee redundante L7 load balancers in de DMZ. Voorheen zorgde een eenvoudige TCP-check ervoor dat een vastgelopen webnode toch klantverkeer bleef ontvangen.

```text output
Load Balancer Ontwerp Webshop (HA-paar in DMZ)

VIP: 203.0.113.50:443 (TLS 1.3, certificaat via geautomatiseerde ACME)
- Route /shop/* -> Pool WEB-FRONTEND (3 nodes, Least Connections)
- Route /api/*  -> Pool API-WORKERS  (4 nodes, Least Connections)
- TLS-modus     -> TLS-bridging (HTTPS naar backends op TCP/8443)
- Client-IP     -> Header X-Forwarded-For toegevoegd; oude headers gestript

Health Probe configuratie:
- WEB-FRONTEND : HTTPS GET /healthz -> verwacht HTTP 200 + body "status:ok"
- Interval     : 5s | Timeout: 2s | Unhealthy: 3x | Healthy: 2x
- Onderhoud    : Drain-modus 45s (lopende winkelmand-requests ronden netjes af)

Resultaat na uitval van backend web-02:
- Detectietijd : 15 seconden (3 mislukte probes)
- Impact       : 0 verloren transacties bij gepland onderhoud, < 1% herpoging bij harde crash
```

## Veelvoorkomende fouten

- **Alleen een TCP- of ICMP-healthcheck gebruiken**: een bevroren webserver accepteert nog wel een TCP-handshake, waardoor gebruikers foutmeldingen blijven krijgen.
- **Sessiepersistentie op bron-IP instellen**: alle gebruikers achter één bedrijfs-NAT of mobiele CGNAT-gateway belanden op dezelfde backend-server, wat leidt tot scheve belasting.
- **Onversleutelde TLS-offloading over gedeelde netwerken**: wachtwoorden en sessietokens reizen in leesbare tekst tussen de load balancer en de backend-servers.
- **Geen X-Forwarded-For sanitizing toepassen**: als de load balancer binnenkomende `X-Forwarded-For` headers niet overschrijft, kunnen aanvallers hun bron-IP vervalsen in logs en rate-limiters.

## Controle achteraf

- Test de health probe door op één backend-node de applicatie een foutcode (`HTTP 503`) te laten teruggeven en verifieer dat de node binnen 15 seconden uit de pool wordt gehaald.
- Controleer met een TLS-scanner op het externe VIP dat uitsluitend moderne protocollen (TLS 1.2/1.3) en sterke cipher suites actief zijn.
- Verifieer in de applicatielogs van de backend-servers dat het echte client-IP-adres correct wordt geregistreerd.
- Test een geplande failover tussen de primaire en secundaire load balancer tijdens gesimuleerd verkeer.
---
id: ontwerp-dns-anycast-geo-routing-ontwerp
title: Globale en lokale DNS-beschikbaarheid ontwerpen met Anycast en Geo-DNS
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpmethode om DNS-resolutie en applicatietoegang hoogbeschikbaar en snel te maken met Anycast-routering en geografische DNS-sturing (Geo-DNS).
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, DNS]
tags: [dns, anycast, geo-dns, bgp, gslb, beschikbaarheid, failover, ttl, latency]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-dns-dhcp-redundantie-twee-locaties, ontwerp-load-balancer-l4-vs-l7-architectuur, ontwerp-multi-site-wan-redundantie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

DNS is een kritieke afhankelijkheid voor vrijwel elke interne en externe IT-dienst: als DNS niet antwoordt, lijkt het hele netwerk onbereikbaar. Door Anycast in te zetten voor DNS-servers zelf en Geo-DNS (Global Server Load Balancing) voor het sturen van gebruikers naar het dichtstbijzijnde gezonde datacenter, bereik je lage latency, automatische failover en betere weerbaarheid tegen DDoS-aanvallen.

## Ontwerpprincipes en afwegingen

Anycast en Geo-DNS lossen verschillende problemen op en worden in professionele infrastructuren vaak gecombineerd. Bij **Anycast** adverteren meerdere fysieke servers op verschillende locaties exact hetzelfde IP-adres via BGP (extern) of OSPF/BGP (intern). Het netwerk routeert elke DNS-query automatisch naar het topologisch dichtstbijzijnde knooppunt. Bij **Geo-DNS** geeft de autoritatieve DNS-server op basis van de geschatte locatie van de gebruiker (of EDNS Client Subnet) een ander IP-adres terug per regio, gekoppeld aan actieve health checks.

| Eigenschap | Unicast DNS (Primair/Secundair) | Anycast DNS | Geo-DNS (GSLB) |
| --- | --- | --- | --- |
| Doel | Basis redundantie | Snelle, lokale DNS-resolutie & DDoS-absorptie | Gebruikers sturen naar dichtstbijzijnd gezond datacenter |
| Failover-mechanisme | Client timeout (vaak 2 tot 5 sec) | BGP/OSPF route-intrekking (seconden) | DNS-record aanpassing + TTL-verloop |
| IP-configuratie | Elke server eigen uniek IP | Meerdere servers delen één Anycast-IP | Verschillende doel-IP's per regio/site |
| Afhankelijkheid van TTL | Ja (voor records) | Nee (routing beslist per pakket) | Ja (lage TTL van 30-60 sec vereist) |
| Beheercomplexiteit | Laag | Gemiddeld tot hoog (dynamische routing) | Gemiddeld (vaak als managed DNS-dienst) |

## Aanpak en sjabloon

Gebruik Anycast intern om werkplekken en servers altijd hetzelfde paar resolver-IP's te geven (bijvoorbeeld op elke vestiging een lokale resolver met hetzelfde Anycast-IP), zonder per locatie DHCP-opties te hoeven aanpassen. Gebruik Geo-DNS extern om webverkeer over twee of meer datacenters te verdelen en bij uitval automatisch om te schakelen.

```text safe
Ontwerpsjabloon Anycast DNS (Intern) & Geo-DNS (Extern)
1. Interne Anycast DNS-resolvers:
   - Reserveer twee losse /32 Anycast-adressen (bijv. 10.255.53.1 en 10.255.53.2)
   - Draai op elke kernlocatie een DNS-resolver met een loopback-interface op het Anycast-IP
   - Koppel een lokaal health-check script (bijv. ExaBGP of FRR met BFD):
     * DNS-proces gezond -> adverteer /32 via BGP/OSPF naar de core-router
     * DNS-proces faalt  -> trek /32 direct in; verkeer vloeit naar de dichtstbijzijnde andere site
   - Gebruik twee gescheiden Anycast-pools (Pool A en Pool B) zodat onderhoud gefaseerd kan
2. Externe Geo-DNS / GSLB voor publieke diensten:
   - Gebruik een externe autoritatieve DNS-provider met Anycast-nameservers
   - Configureer TTL op 60 seconden voor failover-records (balans tussen snelheid en query-load)
   - Koppel HTTPS health checks vanuit minimaal 3 geografisch gescheiden meetpunten
   - Definieer een duidelijke fallback-regel (bijv. Europa-West -> Europa-Noord bij uitval)
3. DNSSEC en monitoring:
   - Schakel DNSSEC in op publieke zones en monitor zone-synchronisatie en query-latency
```

## Voorbeeld

Een Nederlandse logistieke dienstverlener met vijf Europese distributiecentra en twee datacenters (Amsterdam en Frankfurt) wil interne DNS-vertragingen elimineren en het externe klantportaal automatisch laten uitwijken bij datacenteruitval.

```text output
DNS-architectuur Logistieke Dienstverlener

1. Intern Anycast DNS (5 vestigingen):
   - DHCP-configuratie overal gelijk : DNS1 = 10.255.53.1, DNS2 = 10.255.53.2
   - Vestiging Rotterdam, Eindhoven, Venlo, Antwerpen, Duisburg draaien elk 2 lokale nodes
   - BGP + BFD trekt /32 binnen 1,5 seconde in bij uitval van lokale DNS-daemon
   - Gemiddelde DNS-responstijd gedaald van 28 ms (over WAN) naar < 2 ms (lokaal)

2. Extern Geo-DNS (klantportaal.voorbeeld.nl):
   - Regio Benelux/UK   -> DC-Amsterdam (198.51.100.10), TTL 60s
   - Regio DACH/Overig  -> DC-Frankfurt (203.0.113.20), TTL 60s
   - Health check       -> HTTPS GET /health elke 10s vanaf 3 meetpunten (2/3 fout = failover)
   - Bij uitval DC-AMS  -> Geo-DNS schakelt Benelux binnen 70-90s om naar DC-Frankfurt
```

## Veelvoorkomende fouten

- **Anycast adverteren zonder lokale applicatie-healthcheck**: als de DNS-daemon crasht maar de server zelf nog aanstaat, blijft BGP de route adverteren en ontstaat een blackhole voor de hele vestiging.
- **Eén enkel Anycast-IP voor zowel primaire als secundaire DNS**: bij een configuratiefout in de gedeelde DNS-configuratie vallen beide paden tegelijk uit. Gebruik altijd twee gescheiden Anycast-IP's.
- **Verwachten dat Geo-DNS binnen 1 seconde omschakelt**: door DNS-caching bij ISP's en browsers (die soms lage TTL's negeren) duurt DNS-failover in de praktijk altijd één tot enkele minuten.
- **EDNS Client Subnet (ECS) vergeten bij Geo-DNS**: gebruikers die publieke resolvers gebruiken (zoals 1.1.1.1 of 8.8.8.8) kunnen naar het verkeerde continent worden gestuurd als de resolver geen ECS ondersteunt.

## Controle achteraf

- Stop de DNS-service op één Anycast-node en controleer in de routeringstabel van de core-router dat de `/32`-route binnen enkele seconden verdwijnt.
- Test Geo-DNS failover door het health-endpoint van het primaire datacenter tijdelijk onbereikbaar te maken en meet de daadwerkelijke omschakeltijd vanaf een extern netwerk.
- Controleer of alle autoritatieve nameservers synchrone SOA-serienummers hebben en of DNSSEC-validatie slaagt.
- Verifieer dat monitoring per fysieke node (via het unieke unicast management-IP) alarm slaat als een Anycast-node wegvalt.
---
id: ontwerp-remote-office-branch-office-robo
title: Remote Office / Branch Office (ROBO) netwerk- en serverontwerp voor kleine vestigingen
category: ontwerp
subcategory: Infrastructuurontwerp
description: Gestandaardiseerd ontwerpsjabloon voor kleine nevenvestigingen (ROBO) met focus op centrale beheerbaarheid, lokale overlevingskracht en minimale lokale hardware.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Werkplekbeheer]
tags: [robo, nevenvestiging, sd-wan, branch-office, standaardisatie, local-breakout, 5g-backup, edge]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-kantoorautomatisering-nieuwe-vestiging, ontwerp-multi-site-wan-redundantie, ontwerp-dark-fiber-vs-mpls-vs-internet]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties met veel kleine vestigingen — zoals zorglocaties, winkels, bouwketen of regionale advieskantoren — lopen vaak aan tegen wildgroei in apparatuur, gebrek aan lokaal IT-personeel en hoge beheerkosten. Een goed Remote Office / Branch Office (ROBO) ontwerp standaardiseert de hardware in één compacte bouwsteen, minimaliseert lokale servers en zorgt dat medewerkers bij een korte WAN-storing toch veilig kunnen doorwerken.

## Ontwerpprincipes en afwegingen

De kernvraag bij een ROBO-ontwerp is hoeveel infrastructuur lokaal draait en hoeveel centraal (hoofdkantoor of cloud). Hoe minder lokale servers er in een onbeveiligde meterkast staan, hoe kleiner het risico op diefstal, koelingsproblemen en patchachterstand. Alleen wanneer bandbreedte beperkt is of lokale applicaties (zoals een kassaserver, printspooler of medisch apparaat) offline moeten doorwerken, plaats je een compacte edge-server.

| ROBO-profiel | Aantal gebruikers | Lokale infrastructuur | WAN-connectiviteit | Typische toepassing |
| --- | --- | --- | --- | --- |
| Micro (Cloud-only) | 1 tot 15 | 1x SD-WAN/firewall + 1x PoE-switch + AP's | Zakelijk glasvezel/coax + 4G/5G-backup | Wijkteam zorg, kleine winkel, tijdelijk kantoor |
| Standaard (Cloud + HQ) | 15 tot 50 | 1x SD-WAN/firewall + 2x PoE-switch + AP's + UPS | Dual-ISP (glasvezel + 5G of coax) | Regionaal advieskantoor, huisartsenpraktijk |
| Uitgebreid (Local Edge) | 50 tot 100 | HA-firewall + switch-stack + 2-node HCI/edge + UPS | Dual-ISP met gescheiden intrede | Productielocatie, distributiecentrum, polikliniek |

## Aanpak en sjabloon

Ontwerp maximaal twee of drie gestandaardiseerde ROBO-t-shirtmaten (S, M, L) met identieke VLAN-ID's en gestandaardiseerde IP-blokken per locatie (bijvoorbeeld `10.<site-id>.<vlan-id>.0/24`). Gebruik Zero-Touch Provisioning (ZTP) zodat een vervangende firewall of switch na aansluiten automatisch zijn configuratie ophaalt zonder dat een senior engineer op locatie hoeft te komen.

```text safe
Standaard ROBO-ontwerpsjabloon (Maat M: 15-50 medewerkers)
1. Fysieke opstelling (wandkast 12U, afgesloten):
   - 1x Cloud-managed SD-WAN Firewall (met ingebouwde of externe 5G-backup)
   - 1x of 2x 24/48-poorts PoE+ switch (voeding voor AP's, VoIP en camera's)
   - 1x Line-Interactive UPS (1500 VA, minimaal 20 min runtime voor netwerkapparatuur)
   - Temperatuursensor en fysiek slot op de patchkast
2. Netwerksegmentatie (identieke VLAN-nummers op alle vestigingen):
   - VLAN 10: Werkplekken (802.1X of certificaat-authenticatie)
   - VLAN 20: VoIP / Telefonie (QoS DSCP EF / 46)
   - VLAN 30: Printers & IoT (geen toegang tot werkplekken of internet)
   - VLAN 40: Gast-Wi-Fi (directe local breakout, client isolation actief)
   - VLAN 99: Management (alleen bereikbaar vanaf centraal beheer-VLAN)
3. Verkeersroutering (Local Internet Breakout):
   - SaaS-verkeer (Microsoft 365, Teams) direct lokaal via de firewall uitbreken
   - Bedrijfsapplicaties via versleutelde SD-WAN/IPsec-tunnel naar hoofdkantoor/cloud
4. Lokale diensten & herstel:
   - DHCP en DNS-caching lokaal op de firewall (geen lokale Domain Controller tenzij vereist)
   - Reserve-configuratie en koud reserve-exemplaar op het hoofdkantoor (next-day swap)
```

## Voorbeeld

Een Nederlandse thuiszorgorganisatie heeft 18 kleine wijkkantoren met elk 12 tot 25 medewerkers. Voorheen had elke locatie een eigen consumentenrouter en een oude lokale fileserver. De IT-architect vervangt dit door één gestandaardiseerd ROBO-profiel (Maat S/M) zonder lokale servers.

```text output
ROBO-standaard Zorgorganisatie (18 wijkkantoren)

Hardware per locatie (10U wandkast):
- Firewall : 1x SD-WAN appliance (ZTP via centraal cloudportaal)
- WAN-1    : Zakelijk glasvezel 200/200 Mbps (primair)
- WAN-2    : 5G-router op buitenmuur/raam met zakelijke simkaart (failover < 5 sec)
- Switching: 1x 24-poorts PoE+ switch + 2x Wi-Fi 6E access points
- UPS      : 1000 VA Line-Interactive (houdt WAN + switch + AP 35 minuten online)

IP-plan (Site 07 - Wijkkantoor Zuid):
- Supernet : 10.107.0.0/20
- VLAN 10  : 10.107.10.0/24 (Medewerkers - Entra ID laptops, geen lokale server)
- VLAN 30  : 10.107.30.0/24 (MFP-printer, alleen print-relay naar cloud)
- VLAN 40  : 10.107.40.0/24 (Gasten/cliënten, geïsoleerde local breakout)

Operationeel voordeel:
- Uitroltijd nieuwe vestiging gedaald van 3 dagen naar 3 uur (ZTP-sjabloon)
- Storing in patchkast oplosbaar door koerier met voorgeconfigureerde swap-unit
```

## Veelvoorkomende fouten

- **Een lokale Domain Controller in een onbeveiligde meterkast plaatsen**: diefstal van een fysieke server met een schrijfbaar AD-bestand vormt een groot beveiligingsrisico. Gebruik desnoods een Read-Only Domain Controller (RODC) met BitLocker, of liever cloud-authenticatie.
- **Al het SaaS-verkeer terugtunnelen naar het hoofdkantoor (hairpinning)**: dit veroorzaakt hoge latency bij Teams/videobellen en overbelast de WAN-lijn van het hoofdkantoor.
- **Elke vestiging met de hand anders inrichten**: afwijkende VLAN-nummers en subnetmaskers maken troubleshooting en automatisering bij groei onbeheersbaar.
- **De 5G-backupantenne in een metalen patchkast in de kelder plaatsen**: zonder bereikstest blijkt de backupverbinding pas tijdens een echte glasvezelstoring onbruikbaar.

## Controle achteraf

- Test de automatische failover naar de 4G/5G-backup door de primaire glasvezelverbinding fysiek los te trekken en controleer of VPN-tunnels en Teams binnen enkele seconden herstellen.
- Controleer of de wandkast fysiek afsluitbaar is en of ongebruikte wandcontactdozen (UTP) op de switch zijn uitgeschakeld of in een zwartgat-VLAN staan.
- Verifieer dat de configuratie volledig vanuit het centrale beheersysteem (template/ZTP) wordt uitgerold zonder lokale uitzonderingen.
- Bevestig dat de lokale UPS de volledige netwerkstack minimaal 15 tot 30 minuten online houdt en bij stroomuitval een melding stuurt naar het monitoringplatform.
---
id: ontwerp-dark-fiber-vs-mpls-vs-internet
title: WAN-verbindingstype kiezen: Dark Fiber, MPLS, zakelijk glasvezel en 5G-backup
category: ontwerp
subcategory: Infrastructuurontwerp
description: Vergelijking en beslismodel om het juiste WAN-verbindingstype te kiezen op basis van bandbreedte, latency, SLA, versleuteling en totale kosten.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, WAN]
tags: [wan, dark-fiber, mpls, glasvezel, 5g-backup, sd-wan, sla, latency, connectiviteit]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-multi-site-wan-redundantie, ontwerp-netwerk-redundantie-dual-isp-dual-firewall, ontwerp-remote-office-branch-office-robo]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De keuze voor een WAN-verbinding bepaalt de beschikbaarheid, snelheid en maandelijkse exploitatielasten van verbindingen tussen vestigingen, datacenters en de cloud. Door Dark Fiber, MPLS, zakelijk glasvezel (DIA/FTTO) en 5G-backup systematisch af te wegen op technische eisen en totale kosten (TCO), voorkom je zowel dure overdimensionering als onacceptabele uitvalrisico's.

## Ontwerpprincipes en afwegingen

Waar MPLS vroeger de standaard was voor gegarandeerde bedrijfskritische koppelingen, verschuift het landschap sterk richting zakelijk glasvezel met SD-WAN en IPsec-versleuteling voor kantoorlocaties, en Dark Fiber voor korte, zware datacenterkoppelingen (DCI). Let bij het vergelijken altijd op het verschil tussen *best-effort* consumentenverbindingen en *Dedicated Internet Access (DIA)* met gegarandeerde overboeking (1:1) en een harde hersteltijd (MTTR).

| Criterium | Dark Fiber (Onbelicht glas) | MPLS (Managed IP-VPN) | Zakelijk Glasvezel (DIA / FTTO) | 5G Zakelijke Backup |
| --- | --- | --- | --- | --- |
| Bandbreedte | Onbeperkt (10G/100G/DWDM, eigen optiek) | 10 Mbps tot 10 Gbps (duur per Mbps) | 100 Mbps tot 10 Gbps (zeer kostenefficiënt) | 50 tot 500 Mbps (afhankelijk van mast/drukte) |
| Latency & Jitter | Extreem laag en deterministisch | Laag met gegarandeerde QoS-klassen | Laag tot gemiddeld (geen end-to-end QoS) | Variabel (15 tot 40 ms, hoger bij congestie) |
| Beveiliging | Fysiek gescheiden vezel (+ eigen MACsec) | Logisch gescheiden (niet standaard versleuteld) | Publiek internet (altijd IPsec/SD-WAN nodig) | Publiek mobiel netwerk (IPsec/SD-WAN nodig) |
| Kostenstructuur | Hoge aanleg/huur per km + eigen hardware | Hoge maandkosten per locatie | Lage tot gemiddelde maandkosten | Zeer lage maandkosten, snelle levering |
| Beste toepassing | Datacenter-interconnect (DCI), campus-ring | Legacy real-time verkeer met strikte QoS | Hoofd- en nevenvestigingen met SD-WAN/SaaS | Snelle failover-lijn en fysieke pad-diversiteit |

## Aanpak en sjabloon

Bepaal per locatietype eerst de maximale toelaatbare uitvaltijd (RTO), het verkeersprofiel (cloud-first of datacenter-centrisch) en de eis voor fysieke padscheiding (geografisch gescheiden graaftracé). Een dure dubbele glasvezelverbinding van twee providers heeft weinig zin als beide vezels in dezelfde straatbuis liggen en door één graafmachine worden doorbroken.

```text safe
Beslismodel WAN-verbinding kiezen (per locatie)
1. Bepaal het locatietype en verkeerspatroon:
   - Datacenter <-> Datacenter (synchrone replicatie, < 5 ms RTT, > 10 Gbps):
     -> Kies 2x Dark Fiber over geografisch gescheiden routes met MACsec-versleuteling
   - Hoofdkantoor (> 100 gebruikers, veel SaaS + datacentertoegang):
     -> Kies 2x Zakelijk Glasvezel (DIA 1:1) via twee verschillende netwerkleveranciers
        en bij voorkeur gescheiden gebouwinvoer + SD-WAN
   - Nevenvestiging (10 - 100 gebruikers, cloud-first):
     -> Kies 1x Zakelijk Glasvezel (FTTO/DIA) + 1x Zakelijk Coax of 5G-backup via SD-WAN
   - Specifieke OT/VoIP-locatie met strikte end-to-end QoS-eis zonder internetblootstelling:
     -> Overweeg MPLS of een Layer 2 Ethernet-VPN naast een lokale internetlijn
2. Controleer SLA- en redundantie-eisen:
   - Overboekingsfactor (1:1 voor DIA, vermijd 1:20 voor kritieke locaties)
   - MTTR (bijv. 4 uur of 8 uur 24x7) en beschikbaarheidsgarantie (99,9% vs 99,95%)
   - Controleer onderliggende drager (KPN, Eurofiber, Ziggo) om verborgen enkele vezel te vermijden
3. Versleuteling:
   - Behandel elk WAN-pad (inclusief MPLS en Dark Fiber) als onbetrouwbaar: versleutel met IPsec of MACsec
```

## Voorbeeld

Een regionale ziekenhuisgroep met twee hoofdlocaties (afstand 14 km) en zes kleine prikposten herziet het aflopende MPLS-contract. De oude MPLS-lijnen zijn te traag voor medische beeldvorming (PACS) en onnodig duur voor internet- en cloudverkeer.

```text output
WAN-herontwerp Ziekenhuisgroep (2 hoofdlocaties + 6 prikposten)

1. Koppeling Ziekenhuis A <-> Ziekenhuis B (14 km, PACS + synchrone storage-replicatie):
   - Keuze  : 2x Dark Fiber (Noord-tracé via leverancier X, Zuid-tracé via leverancier Y)
   - Optiek : 2x 100G CWDM met hardwarematige MACsec-versleuteling (RTT: 0,4 ms)
   - Reden  : Maximale bandbreedte, voorspelbare latency, geen maandelijkse Mbps-kosten

2. Internettoegang Hoofdlocaties (A en B):
   - Keuze  : Per locatie 1x 2 Gbps DIA (1:1, MTTR 4u) van twee verschillende carriers + BGP
   - Resultaat: Volledige redundantie bij uitval van één ISP of één ziekenhuislocatie

3. Prikposten (6 kleine locaties, 5-15 medewerkers):
   - Keuze  : 1x Zakelijk Glasvezel 200 Mbps + 1x 5G-backup met externe antenne + SD-WAN
   - Kosten : 42% lagere jaarlijkse WAN-kosten ten opzichte van het oude MPLS-contract
```

## Veelvoorkomende fouten

- **Twee ISP's inkopen die over dezelfde fysieke glasvezel leveren**: bij een kabelbreuk in de straat vallen zowel de primaire als de secundaire verbinding tegelijk uit. Vraag altijd een tracétekening of dragerverklaring op.
- **Ervan uitgaan dat MPLS automatisch versleuteld is**: MPLS scheidt verkeer logisch via labels, maar versleutelt de inhoud niet tegen afluisteren op het providernetwerk.
- **Alleen op bandbreedte selecteren en overboeking/MTTR negeren**: een goedkope 1 Gbps best-effort lijn met 48 uur hersteltijd is ongeschikt voor een bedrijfskritische locatie.
- **5G-backup met datalimiet of NAT-beperkingen vergeten**: een klein databundel-abonnement wordt bij een daglange glasvezelstoring direct geknepen naar onbruikbare snelheden.

## Controle achteraf

- Verifieer bij de leveranciers (via een officiële *diversity check*) dat primaire en secundaire verbindingen gebruikmaken van verschillende fysieke dragers en wijkcentrales.
- Controleer de contractuele SLA-parameters (beschikbaarheid, MTTR, responstijd en boeteclausule) tegen de bedrijfscontinuïteitseisen (RTO).
- Voer bij oplevering een iPerf- en latency/jitter-meting uit op zowel de primaire als de backup-verbinding onder realistische belasting.
- Test of de 5G-backup een publiek of geschikt tunnel-eindpunt ondersteunt voor stabiele IPsec/SD-WAN-opbouw zonder CGNAT-problemen.
---
id: ontwerp-proxy-egress-filtering-uitgaand-verkeer
title: Uitgaand internetverkeer ontwerpen met expliciete proxy, TLS-inspectie en egress-filtering
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerprichtlijnen om uitgaand internetverkeer (egress) te beheersen met expliciete proxy's, selectieve TLS-inspectie, domeinfiltering en blokkade van directe uitgaande poorten.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Proxy]
tags: [proxy, egress-filtering, tls-inspectie, swg, firewall, url-filtering, exfiltratie, c2]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-security-zones-mgmt-dmz-productie-ot, ontwerp-dmz-dual-firewall-sandwich, ontwerp-netwerk-redundantie-dual-isp-dual-firewall]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel organisaties beveiligen inkomend internetverkeer streng, maar laten uitgaand verkeer (egress) vrijwel ongehinderd door via een brede `LAN -> Internet: ANY` regel. Daardoor kunnen malware, ransomware (Command & Control) en data-exfiltratie vrijwel onopgemerkt naar buiten communiceren. Met een goed ontworpen egress-architectuur op basis van expliciete proxy's (of Secure Web Gateway), selectieve TLS-inspectie en strikte firewall-egress-filtering verklein je dit risico drastisch.

## Ontwerpprincipes en afwegingen

Egress-beveiliging rust op twee pijlers: **beperken wat direct naar buiten mag** op de firewall, en **inspecteren van toegestaan webverkeer** via een proxy of Secure Web Gateway (SWG). Omdat meer dan 95% van het webverkeer versleuteld is met TLS, ziet een firewall zonder TLS-inspectie alleen het IP-adres en de SNI-hostnaam, niet de bezochte URL of gedownloade malware. TLS-inspectie vraagt echter om zorgvuldige afweging rondom privacy (AVG) en certificaat-pinning.

| Benadering | Expliciete Proxy (PAC / GPO) | Transparante Proxy (Firewall/WCCP) | Cloud Secure Web Gateway (SWG / SSE) |
| --- | --- | --- | --- |
| Client-configuratie | Vereist (PAC-bestand of proxy-instelling) | Geen client-configuratie nodig | Endpoint-agent op laptop/werkplek |
| Zichtbaarheid gebruikers | Hoog (authenticatie via Kerberos/SAML) | Beperkt (meestal IP-gebaseerd) | Zeer hoog (ook voor thuiswerkers) |
| Foutafhandeling & blokkades | Duidelijke proxy-blokkadepagina | Soms vage TLS-fouten bij bypasses | Consistente meldingen overal |
| Geschikt voor servers | Zeer geschikt (expliciete allowlist) | Minder geschikt (verborgen afhankelijkheden) | Minder geschikt (gericht op gebruikers) |
| Complexiteit | Gemiddeld (beheer PAC & uitzonderingen) | Laag voor uitrol, lastig bij troubleshooting | Laag netwerkbeheer, afhankelijk van cloud-agent |

## Aanpak en sjabloon

Maak onderscheid tussen **werkplekken** (gebruikers surfen naar veel domeinen, behoefte aan URL-categorisatie en TLS-inspectie) en **servers** (hebben slechts enkele bekende update- of API-eindpunten nodig via een strikte allowlist). Blokkeer op de perimeterfirewall altijd direct uitgaand verkeer voor clients op alle poorten (inclusief 80/443 en DNS 53) zodat de proxy niet omzeild kan worden.

```text safe
Ontwerpsjabloon Egress-filtering & Proxy-architectuur
1. Firewall Egress-basisbeleid (Default Deny):
   - Werkplek-VLAN -> Internet: DENY ALL (uitsluitend verkeer naar interne proxy/SWG toegestaan)
   - Server-VLAN   -> Internet: DENY ALL (uitsluitend via server-proxy met domein-allowlist)
   - DNS (UDP/TCP 53) en DoH/DoT (TCP/853): blokkeer direct naar internet, forceer interne DNS
   - Blokkeer QUIC (UDP/443) naar internet als proxy alleen TCP/443 kan inspecteren (fallback naar TCP)
2. Expliciete Proxy / SWG voor Werkplekken:
   - Distributeer proxy-instelling via GPO/Intune (geen onbeveiligde WPAD via DHCP/DNS)
   - Schakel URL-filtering in: blokkeer nieuw geregistreerde domeinen (< 30 dagen), malware, C2
   - Schakel TLS-inspectie in met eigen intern CA-certificaat uitgerold via MDM/GPO
3. Verplichte TLS-inspectie uitzonderingen (Bypass-lijst):
   - Privacygevoelige categorieën: bankieren, zorg/medisch, overheid (AVG-vereiste)
   - Technisch noodzakelijk: applicaties met certificate pinning (Microsoft 365, OS-updates, EDR)
   - Documenteer elke uitzondering met eigenaar, reden en periodieke reviewdatum
4. Logging & Detectie:
   - Log bron-IP, gebruiker, volledige URL, HTTP-status, bytes uitgaand en categorie naar SIEM
```

## Voorbeeld

Een Nederlandse onderwijsinstelling met 300 medewerkers en een centrale serveromgeving wil voorkomen dat een besmette werkplek of server ongemerkt data kan wegsluizen. Voor medewerkers wordt een cloud-SWG met endpoint-agent ingericht; voor servers in het datacenter komt een expliciete HA-proxy met strikte allowlist.

```text output
Egress-architectuur Onderwijsinstelling

1. Werkplekken (300 laptops, kantoor + thuis):
   - Verkeer via Cloud-SWG agent; op kantoor blokkeert firewall direct TCP/UDP 80, 443, 53
   - TLS-inspectie : Actief op algemene webcategorieën, bestandsopslag en onbekende sites
   - TLS-bypass    : Categorieën Finance, Health, Government + Microsoft 365 optimalisatielijst
   - Beleid        : Blokkade op Newly Registered Domains (< 14 dagen) en ongecategoriseerde sites

2. Servers (45 Windows/Linux servers in datacenter):
   - Geen directe internetroute op de firewall (0.0.0.0/0 naar internet geblokkeerd)
   - Expliciete HA-proxy (10.50.10.20:3128) met domein-allowlist per servergroep:
     * Groep Windows-Updates -> *.update.microsoft.com, *.windowsupdate.com
     * Groep Linux-Servers   -> archive.ubuntu.com, security.ubuntu.com
     * Groep API-Koppeling   -> api.duo.nl (alleen vanaf specifieke applicatieservers)

3. Resultaat penetratietest:
   - Poging tot reverse shell via TCP/443 en DNS-tunneling direct geblokkeerd en gemeld in SIEM
```

## Veelvoorkomende fouten

- **WPAD (Web Proxy Auto-Discovery) onbeveiligd open laten staan**: aanvallers op het lokale netwerk kunnen met LLMNR/NBNS-spoofing een kwaadaardig WPAD-bestand aanbieden en al het webverkeer onderscheppen.
- **QUIC (UDP/443) vergeten te blokkeren**: moderne browsers schakelen automatisch over op HTTP/3 (QUIC), waardoor transparante firewalls en oudere proxy's geen TLS-inspectie kunnen uitvoeren.
- **TLS-inspectie aanzetten zonder privacy- en OR-afstemming**: het ontsleutelen van bank- of zorgverkeer van medewerkers kan in strijd zijn met de AVG en het interne privacyreglement.
- **Een te ruime allowlist voor servers (`*.amazonaws.com` of `*.github.com`)**: aanvallers misbruiken legitieme clouddiensten en opslagbuckets voor data-exfiltratie als het domein niet specifiek genoeg is.

## Controle achteraf

- Test vanaf een standaard werkplek en een productieserver of een directe verbinding naar een extern IP-adres op poort 80, 443, 53 en 22 door de firewall wordt geblokkeerd.
- Controleer op een testwerkplek of een reguliere HTTPS-site het interne proxy-CA-certificaat toont, terwijl een bank- of zorgsite het originele externe certificaat behoudt (bypass).
- Verifieer dat geblokkeerde pogingen direct met gebruikersnaam, bron-IP en doel-URL zichtbaar zijn in het SIEM.
- Controleer of de TLS-bypasslijst is gedocumenteerd en formeel is goedgekeurd door de Security Officer en Functionaris Gegevensbescherming (FG).
---
id: ontwerp-netwerk-tijd-ptp-vs-ntp
title: Tijdsynchronisatie op hoge nauwkeurigheid ontwerpen: NTP versus PTP (Precision Time Protocol)
category: ontwerp
subcategory: Infrastructuurontwerp
description: Architectuurvergelijking tussen NTP en PTP (IEEE 1588) voor tijdsynchronisatie van milliseconde- tot sub-microseconde-nauwkeurigheid in netwerken.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, Infrastructuur]
tags: [ptp, ntp, ieee-1588, tijdsynchronisatie, stratum, grandmaster, hardware-timestamping, logging]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-ntp-tijdarchitectuur-infrastructuur, ontwerp-campus-lan-distributie-stacking, ontwerp-dns-dhcp-redundantie-twee-locaties]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nauwkeurige tijdsynchronisatie is onmisbaar voor Kerberos-authenticatie, TLS-certificaten, SIEM-logcorrelatie en gedistribueerde databases. Voor standaard IT-omgevingen volstaat Network Time Protocol (NTP), maar in sectoren zoals financiële handel (MiFID II), telecom (5G), broadcast (SMPTE ST 2110) en industriële automatisering is sub-microseconde-nauwkeurigheid vereist. In dit artikel ontwerp je de juiste keuze tussen NTP en Precision Time Protocol (PTP / IEEE 1588).

## Ontwerpprincipes en afwegingen

Het fundamentele verschil tussen NTP en PTP zit in waar de tijdstempel wordt gezet en hoe netwerkvertraging wordt gecompenseerd. NTP werkt softwarematig op de applicatielaag en schat de vertraging over het netwerk; jitter en switch-wachtrijen beperken de nauwkeurigheid in een LAN doorgaans tot enkele honderden microseconden tot enkele milliseconden. PTP (IEEE 1588v2) gebruikt **hardware-timestamping** direct op de netwerkkaart (NIC) en vereist PTP-bewuste switches (Boundary Clocks of Transparent Clocks) die de exacte verblijftijd van elk pakket in de switch corrigeren.

| Kenmerk | NTP (RFC 5905) | PTP (IEEE 1588v2) |
| --- | --- | --- |
| Typische nauwkeurigheid (LAN) | 0,5 tot 10 milliseconden | 50 nanoseconden tot < 1 microseconde |
| Timestamping | Softwarematig (OS-kernel/daemon) | Hardwarematig (NIC-PHY en switch-ASIC) |
| Netwerkvereisten | Werkt over elk standaard IP-netwerk en WAN | Vereist PTP-geschikte switches (BC/TC) in het hele pad |
| Primaire tijdbron | Stratum 1 (GNSS/GPS) of publieke pools | PTP Grandmaster Clock met GNSS/GPS + Rubidium holdover |
| Beveiliging | NTS (Network Time Security) / symmetrische sleutels | Profielafhankelijk (IEEE 1588-2019 Prong A/B, MACsec) |
| Typische toepassing | AD, Linux/Windows servers, SIEM, firewalls | Financiële transacties, 5G-masten, broadcast, energie-OT |

## Aanpak en sjabloon

Kies nooit voor PTP "omdat het nauwkeuriger is" als de applicaties aan 1 tot 5 milliseconden (NTP) ruim genoeg hebben; PTP stelt strenge eisen aan switches, netwerkkaarten en kabelasymmetrie. Als PTP wel vereist is, bouw dan een gescheiden hiërarchie met dubbele Grandmaster Clocks (GNSS/GPS met holdover-oscillator) en schakel op elke tussenliggende switch Boundary Clock (BC) of Transparent Clock (TC) in.

```text safe
Ontwerpsjabloon Tijdsynchronisatie (NTP vs. PTP)
1. Eiseninventarisatie:
   - Tolerantie > 1 ms (AD, SIEM, databases, VDI) -> Kies NTP (Stratum 1 intern of 4x Stratum 2)
   - Tolerantie < 100 us (MiFID II, broadcast, OT-synchronisatie) -> Kies PTP (IEEE 1588v2)
2. PTP-architectuur (indien vereist):
   - Tijdbron: 2x GNSS/GPS Grandmaster Clocks (verschillende dakantennes, dual-constellation GPS+Galileo)
   - Holdover: OCXO of Rubidium-oscillator in Grandmaster voor overbrugging bij GPS-jamming
   - Netwerklaag: Elke switch in het pad moet hardware-PTP ondersteunen (voorkeur: Boundary Clock)
   - Selectie: Gebruik Best Master Clock Algorithm (BMCA) met vaste prioriteiten (Priority1/Priority2)
   - Endpoints: Servers met PTP-hardware-NIC (PHC) + daemon zoals linuxptp (ptp4l + phc2sys)
3. Hybride inzet (veelvoorkomend in grote organisaties):
   - Gebruik dezelfde GNSS-appliances om zowel PTP (voor kritieke domeinen) als NTP (voor reguliere IT)
     aan te bieden vanaf één betrouwbare interne bron
4. Monitoring:
   - Monitor offset (afwijking), jitter, GNSS-satellietlock en Grandmaster-wisselingen continu
```

## Voorbeeld

Een Nederlandse energiebeheerder (OT-omgeving voor hoogspanningsstations) en een bijbehorend kantoornetwerk moeten zowel reguliere kantoor-IT als synchrophasor-metingen (vereiste nauwkeurigheid < 1 microseconde) van betrouwbare tijd voorzien. De architect kiest voor een hybride ontwerp met dubbele GNSS-tijdservers.

```text output
Hybride Tijdarchitectuur Energiebeheerder

Tijdbron (Serverruimte A en Serverruimte B):
- 2x Dual-GNSS Grandmaster Appliance (GPS + Galileo + GLONASS, Rubidium holdover 72 uur)
- Externe dakantennes met bliksembeveiliging en anti-spoofing detectie

Domein 1: Reguliere IT & SIEM (NTP):
- 4x Interne Stratum 2 NTP-servers (synchroniseren met beide GNSS-appliances + NL-pool backup)
- Werkplekken, firewalls en AD halen tijd via NTP/NTS op
- Gemeten afwijking: < 2 milliseconden (ruim binnen Kerberos- en SIEM-eisen)

Domein 2: OT-meetnetwerk (PTP IEEE 1588v2 Power Profile):
- Switches in OT-ring geconfigureerd als PTP Boundary Clocks (hardware-timestamping)
- BMCA: Grandmaster-A Priority1=100, Grandmaster-B Priority1=110
- Gemeten afwijking op meetunits: 180 nanoseconden (eis < 1000 ns ruimschoots gehaald)
```

## Veelvoorkomende fouten

- **PTP over gewone (niet-PTP) switches sturen**: zonder Boundary Clock of Transparent Clock veroorzaken switch-buffers onvoorspelbare vertraging, waardoor PTP slechter presteert dan goed ingerichte NTP.
- **Geen GNSS-jamming of spoofing incalculeren**: als beide tijdservers afhankelijk zijn van één onbeschermde GPS-antenne zonder holdover-oscillator, verloopt de tijd direct bij verstoring van het satellietsignaal.
- **Asymmetrische glasvezelpaden negeren**: PTP gaat ervan uit dat de heen- en terugweg exact even lang zijn; een lengteverschil van 200 meter tussen TX- en RX-vezel introduceert al circa 500 nanoseconden vaste fout.
- **PTP inzetten terwijl het besturingssysteem of de NIC alleen software-timestamping ondersteunt**: zonder hardware-clock op de NIC gaat de beoogde microseconde-nauwkeurigheid volledig verloren.

## Controle achteraf

- Controleer op PTP-clients (bijvoorbeeld via `pmc` of `ptp4l`-logs) dat de status `SLAVE` is, de hardware-clock (`PHC`) actief is en de offset stabiel onder de ontwerpgrens blijft.
- Simuleer het wegvallen van Grandmaster-A en verifieer dat het Best Master Clock Algorithm (BMCA) zonder tijdsprong overschakelt naar Grandmaster-B.
- Verifieer voor het NTP-domein dat geen enkele interne server direct met externe internet-NTP-servers praat, maar uitsluitend met de interne Stratum 1/2-laag.
- Test de monitoring-alerts bij verlies van GNSS-lock of bij een tijdafwijking boven de drempelwaarde.
---
id: ontwerp-ipv4-uitputting-cgnat-rfc1918-overlap
title: Omgaan met RFC 1918 IPv4-adresoverlap bij fusies, VPN's en cloudkoppelingen
category: ontwerp
subcategory: Infrastructuurontwerp
description: Praktische ontwerpstrategieën en stappenplan om IPv4-adresoverlap (RFC 1918) op te lossen met renumbering, 1-op-1 NAT, CGNAT-ruimte (RFC 6598) of IPv6.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, Routing]
tags: [ipv4, rfc1918, overlap, cgnat, rfc6598, nat, fusie, vpn, cloudkoppeling]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-ip-adresplan-supernetting-groeiruimte, ontwerp-multi-site-wan-redundantie, ontwerp-remote-office-branch-office-robo]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij bedrijfsovernames, fusies, partner-VPN's of het koppelen van meerdere cloud-omgevingen (Azure VNet / AWS VPC) stuiten architecten bijna altijd op hetzelfde probleem: beide partijen gebruiken exact dezelfde RFC 1918 IPv4-reeksen, zoals `192.168.1.0/24` of `10.0.0.0/16`. Zonder een doordachte architectuuroplossing kunnen netwerken niet rechtstreeks met elkaar routeren. Dit artikel biedt een gestructureerde aanpak om zowel snel (tijdelijk) te koppelen als structureel schoon op te lossen.

## Ontwerpprincipes en afwegingen

Er zijn vier hoofdstrategieën om IPv4-overlap op te lossen: **her-nummeren (renumbering)**, **statische 1-op-1 NAT / Twice NAT**, **tussenliggende CGNAT-ruimte (RFC 6598: `100.64.0.0/10`)** voor underlay/transit of nieuwe clusters, en **applicatieproxy's / Private Link** zodat L3-routering helemaal niet nodig is. Kies op basis van levensduur van de koppeling: een tijdelijke partner-VPN los je op met NAT of Private Link; bij een permanente fusie is gefaseerd her-nummeren op termijn vrijwel altijd goedkoper dan jarenlange NAT-complexiteit.

| Oplossing | Implementatiesnelheid | Beheerlast op lange termijn | Geschikt voor |
| --- | --- | --- | --- |
| Volledig her-nummeren (Renumbering) | Laag (maanden planning) | Zeer laag (schoon eindbeeld) | Permanente fusies, nieuwbouw, nieuwe cloud-landingszones |
| 1-op-1 NAT / Twice NAT op VPN-gateway | Hoog (dagen) | Hoog (DNS-aanpassingen, lastig debuggen) | Korte termijn overbrugging, partner-VPN met weinig hosts |
| Reverse Proxy / Cloud Private Link | Hoog (dagen) | Laag (alleen benodigde app bereikbaar) | Toegang tot enkele webapps/API's of databases zonder L3-koppeling |
| RFC 6598 (`100.64.0.0/10`) als extra ruimte | Gemiddeld | Gemiddeld (let op ISP/SD-WAN gebruik) | Container-pods (Kubernetes), transit-links, cloud-workloads |

## Aanpak en sjabloon

Vermijd het blind toepassen van Twice NAT op complete `/16`-blokken; dit breekt protocollen die IP-adressen in de payload meesturen (zoals SIP, FTP of bepaalde legacy ERP-clients) en bemoeilijkt SIEM-logging. Gebruik onderstaand stappenplan om direct connectiviteit te leveren én een uitfaseringspad vast te leggen.

```text safe
Stappenplan oplossen RFC 1918 IPv4-overlap
1. Inventariseer en classificeer de overlap:
   - Breng alle overlappende subnetten, DHCP-scopes en statische server-IP's in kaart
   - Bepaal welke applicaties daadwerkelijk over de grens moeten praten (vaak < 10% van de hosts)
2. Kies de kortetermijnoplossing (Dag-1 koppeling):
   - Optie A (Voorkeur voor web/API): Publiceer applicaties via Reverse Proxy of Cloud Private Link
   - Optie B (L3 nodig): Pas 1-op-1 NAT toe op een gereserveerde, niet-overlappende transit-reeks
     (bijv. vertaal doel-subnet 10.10.1.0/24 naar 10.240.1.0/24 aan de VPN-grens)
   - Pas interne split-horizon DNS aan zodat clients de vertaalde (NAT) IP's opvragen via FQDN
3. Plan de langetermijnoplossing (Structureel bij fusies):
   - Reserveer een schoon, centraal beheerd IP-adresplan (IPAM) voor de gecombineerde organisatie
   - Migreer eerst DHCP-subnetten (werkplekken, Wi-Fi): laagste impact, snel resultaat
   - Migreer daarna server-VLAN's gefaseerd tijdens reguliere OS-vervanging of cloudmigratie
   - Gebruik dual-stack (IPv6 ULA/GUA) voor nieuwe omgevingen om toekomstige overlap uit te sluiten
4. Documenteer uitzonderingen:
   - Leg elke NAT-mapping met einddatum vast in het IPAM-systeem en de firewalldocumentatie
```

## Voorbeeld

Een middelgrote zorginstelling (Bedrijf A, netwerk `10.10.0.0/16`) neemt een regionale kliniek over (Bedrijf B, netwerk eveneens `10.10.0.0/16`). Binnen vier weken moeten medewerkers van Bedrijf B kunnen inloggen op het centrale EPD-portaal van Bedrijf A, en moet de centrale back-upserver bij de servers van Bedrijf B kunnen.

```text output
Migratieplan IP-overlap Zorgfusie (Bedrijf A + Bedrijf B)

Probleem:
- Bedrijf A (Hoofdlocatie): 10.10.0.0/16 (Servers in 10.10.20.0/24, Werkplekken in 10.10.10.0/24)
- Bedrijf B (Kliniek)     : 10.10.0.0/16 (Servers in 10.10.20.0/24, Werkplekken in 10.10.10.0/24)

Fase 1 - Snelle koppeling (Week 1-4):
- EPD-portaal : Ontsloten via HTTPS Reverse Proxy (geen L3-routering nodig)
- Beheer/Backup via IPsec VPN met 1-op-1 Twice NAT op de grensfirewall:
  * Bedrijf A ziet servers Bedrijf B als : 10.241.20.0/24 -> NAT naar 10.10.20.0/24
  * Bedrijf B ziet backup-server A als   : 10.242.20.15   -> NAT naar 10.10.20.15
- DNS-forwarding ingesteld zodat beheerders alleen FQDN's gebruiken

Fase 2 - Structureel opruimen (Maand 2-9):
- Bedrijf B krijgt nieuw schoon supernet toegewezen uit IPAM: 10.30.0.0/16
- Werkplek- en Wi-Fi-VLAN's van Bedrijf B in één weekend via DHCP omgezet naar 10.30.10.0/24
- Oude servers van Bedrijf B uitgefaseerd naar centraal datacenter; NAT-regels in maand 9 verwijderd
```

## Veelvoorkomende fouten

- **Hardgecodeerde IP-adressen in plaats van DNS gebruiken**: zodra NAT of renumbering wordt ingezet, vallen applicaties met vast ingevulde IP-adressen direct om.
- **RFC 6598 (`100.64.0.0/10`) blind gebruiken zonder ISP- en SD-WAN-check**: veel telecomproviders, VPN-clients (zoals Tailscale) en cloud-gateways gebruiken deze reeks zelf al, wat opnieuw voor verborgen routingsconflicten zorgt.
- **Twice NAT als permanente architectuur accepteren**: bij elke nieuwe koppeling stapelt de NAT-complexiteit zich op, waardoor troubleshooting en security-audits vrijwel onmogelijk worden.
- **Asymmetrische NAT-logging in het SIEM**: zonder log-correlatie van zowel het pre-NAT als post-NAT IP-adres is tijdens een beveiligingsincident niet te achterhalen welke host het verkeer initieerde.

## Controle achteraf

- Controleer of alle nieuw gereserveerde transit- en doelreeksen zijn vastgelegd in een centraal IPAM-systeem om nieuwe overlap te voorkomen.
- Verifieer dat DNS-resolutie vanaf beide netwerken de juiste (vertaalde of nieuwe) IP-adressen oplevert zonder handmatige hosts-bestanden.
- Test een end-to-end verbinding over de NAT-grens en controleer in het SIEM dat zowel bron-IP vóór NAT als ná NAT in de firewalllogs zichtbaar zijn.
- Leg voor elke tijdelijke NAT-oplossing een concrete einddatum en eigenaar vast in de migratiekalender.
---
id: ontwerp-wifi-6e-7-6ghz-migratieplan
title: Migratieontwerp naar Wi-Fi 6E en Wi-Fi 7 (6 GHz-band, WPA3-verplichting en multi-gigabit uplinks)
category: ontwerp
subcategory: Infrastructuurontwerp
description: Praktisch migratieontwerp voor de overstap naar Wi-Fi 6E en Wi-Fi 7 met aandacht voor 6 GHz-dekking, verplichte WPA3-beveiliging, PoE++-vermogen en multi-gigabit switching.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Wi-Fi]
tags: [wifi-6e, wifi-7, 6ghz, wpa3, poe++, multi-gigabit, migratieplan, site-survey]
wp: [P2-K1-W1, P2-K2-W1]
related: [wifi-ontwerp-site-survey-dekking-capaciteit, ontwerp-wifi-high-density-conferentie-leslokaal, ontwerp-campus-lan-distributie-stacking]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De 2,4 GHz- en 5 GHz-banden raken in drukke kantoren, scholen en ziekenhuizen steeds voller door interferentie en het groeiend aantal draadloze apparaten. Wi-Fi 6E (802.11ax op 6 GHz) en Wi-Fi 7 (802.11be) openen in Europa 480 MHz aan schoon nieuw spectrum zonder legacy-apparaten. Een succesvolle overstap is echter geen simpele 1-op-1 vervanging van access points: de 6 GHz-band stelt strengere eisen aan dekking, beveiliging (WPA3), PoE-vermogen en bekabelde uplinks.

## Ontwerpprincipes en afwegingen

De overstap naar 6 GHz heeft drie directe architectuurgevolgen. Ten eerste dempt 6 GHz-signaal sterker door muren en glas dan 5 GHz, waardoor bestaande AP-posities vaak niet voldoende zijn voor een volledig dekkend 6 GHz-netwerk. Ten tweede is **WPA3** (of Enhanced Open / OWE voor gasten) verplicht op de 6 GHz-band; oudere WPA2-only apparaten kunnen geen verbinding maken. Ten derde trekken tri-band Wi-Fi 6E/7 access points vaak meer dan 30 Watt (PoE++ / 802.3bt) en kunnen ze een klassieke 1 Gbps switchpoort verzadigen.

| Ontwerpaspect | Wi-Fi 6 (5 GHz) | Wi-Fi 6E (6 GHz) | Wi-Fi 7 (6 GHz + MLO) |
| --- | --- | --- | --- |
| Beschikbaar spectrum (EU) | 2,4 + 5 GHz (met DFS-radar) | + 480 MHz op 6 GHz (geen DFS) | + 480 MHz, 320 MHz kanalen & Multi-Link (MLO) |
| Beveiligingsvereiste | WPA2 of WPA3 | WPA3 / OWE verplicht op 6 GHz | WPA3 / OWE verplicht op 6 GHz |
| Kanaalbreedte (Enterprise) | 20 of 40 MHz | 40 of 80 MHz (schoon spectrum) | 80 MHz (160/320 MHz zelden in enterprise) |
| PoE-voeding per AP | PoE+ (802.3at, tot 30 W) | PoE+ (beperkt) of PoE++ (802.3bt) | PoE++ (802.3bt Type 3/4, 45 tot 60 W) |
| Aanbevolen switch-uplink | 1 Gbps | 2,5 Gbps of 5 Gbps (mGig) | 5 Gbps of 10 Gbps (mGig, Cat6A) |

## Aanpak en sjabloon

Bereid de migratie voor vanuit de bekabelde infrastructuur en het client-landschap. Vervang nooit alle AP's zonder eerst de PoE-budgetten van de access-switches, de bekabelingsklasse (Cat6/Cat6A) en de WPA3-ondersteuning van bestaande laptops, scanners en IoT-apparaten te inventariseren.

```text safe
Migratiesjabloon Wi-Fi 6E / Wi-Fi 7 (6 GHz-band)
1. Inventarisatie Infrastructuur & Clients:
   - Controleer bekabeling naar AP-locaties: Cat6A vereist voor 5G/10G mGig op lange afstanden
   - Controleer PoE-budget per switch: bereken benodigd vermogen bij PoE++ (bijv. 45 W per AP)
   - Inventariseer Wi-Fi-clients: welke laptops/telefoons ondersteunen 6 GHz en WPA3?
   - Identificeer legacy-apparaten (printers, medische scanners, IoT) die alleen WPA2 ondersteunen
2. RF-ontwerp & Site Survey:
   - Voer een nieuwe predictive + on-site (AP-on-a-Stick) survey uit specifiek op 6 GHz (-65 dBm doel)
   - Plan in kantoor/onderwijs standaard 80 MHz kanalen op 6 GHz (6 niet-overlappende kanalen in EU)
   - Houd op 5 GHz 20/40 MHz aan voor stabiele fallback en roaming
3. SSID- en Security-ontwerp (WPA3-migratie):
   - Corporate SSID: gebruik WPA3-Enterprise (802.1X met certificaten) op 5 GHz en 6 GHz
   - Indien legacy-clients aanwezig: vermijd WPA2/WPA3-transition mode op de 6 GHz SSID als oudere
     drivers daarop crashen; maak zo nodig een tijdelijke aparte legacy-SSID op 2,4/5 GHz
   - Gast-SSID: gebruik Enhanced Open (OWE) op 6 GHz met transition mode op 5 GHz
4. Gefaseerde uitrol:
   - Fase 1: Upgrade access-switches (mGig + PoE++) en vervang oude Cat5e-kabels
   - Fase 2: Pilot op één verdieping; meet roaming, WPA3-compatibiliteit en 6 GHz-dekking
   - Fase 3: Gebouwbrede uitrol + post-installatie validatiesurvey
```

## Voorbeeld

Een modern ingenieursbureau (MKB, 240 medewerkers in een gerenoveerd pand met glazen vergaderruimtes) migreert van Wi-Fi 5 naar Wi-Fi 6E/7. Uit de inventarisatie blijkt dat 75% van de laptops Wi-Fi 6E ondersteunt, maar dat oudere labelprinters en vergaderschermen alleen WPA2 aankunnen.

```text output
Wi-Fi 6E/7 Migratieplan Ingenieursbureau (3 verdiepingen, 36 AP's)

1. Bekabelde randvoorwaarden:
   - Switches: Vervangen door 2,5G/5G multi-gigabit PoE++ switches (1440 W PoE-budget per switch)
   - Bekabeling: 36 AP-punten voorzien van Cat6A; uplinks naar core uitgebreid naar 2x 25G LACP
   - Voeding per AP: 42 W gealloceerd (alle drie radio's 2,4 + 5 + 6 GHz op vol vermogen)

2. RF- en SSID-indeling:
   - Aantal AP's verhoogd van 26 (oud Wi-Fi 5) naar 36 om 6 GHz-dekking (-65 dBm) achter glas te borgen
   - Kanalen: 6 GHz op 80 MHz (PSC-kanalen); 5 GHz op 40 MHz; 2,4 GHz op 20 MHz (deels uit)
   - SSID "Corp-Secure" (5 + 6 GHz): WPA3-Enterprise (EAP-TLS certificaten via Intune)
   - SSID "Corp-IoT" (alleen 2,4/5 GHz): WPA2-Personal met MAC-filtering voor printers/schermen
   - SSID "Guest" (5 + 6 GHz): OWE (Enhanced Open) met captive portal

3. Resultaat validatiesurvey na pilot op verdieping 2:
   - 78% van de moderne laptops kiest automatisch de 6 GHz-band
   - Gemiddelde doorvoer in drukke vergaderruimte gestegen van 110 Mbps naar 680 Mbps
```

## Veelvoorkomende fouten

- **1-op-1 AP-vervanging op oude Wi-Fi 5 posities**: door de hogere demping op 6 GHz ontstaan dekkingsgaten in vergaderruimtes en gangen, waardoor clients constant terugvallen naar 5 GHz.
- **PoE-budget onderschatten**: wanneer een switch slechts PoE+ (30 W) levert aan een Wi-Fi 7 AP dat 45 W vraagt, schakelt het AP stilzwijgend de 6 GHz-radio uit of verlaagt het de zendsterkte.
- **WPA2/WPA3-transition mode klakkeloos aanzetten voor alle clients**: verouderde Wi-Fi-drivers op oudere laptops en IoT-apparaten weigeren soms volledig verbinding te maken zodra Protected Management Frames (PMF/802.11w) op `optional` staat.
- **160 MHz of 320 MHz kanalen aanzetten in een kantooromgeving**: in Europa biedt 6 GHz maar één 320 MHz-kanaal en drie 160 MHz-kanalen, wat bij meerdere AP's direct leidt tot zware co-channel interferentie.

## Controle achteraf

- Voer een post-installatie validatiesurvey uit en controleer dat de 6 GHz-dekking in alle werk- en vergaderruimtes minimaal `-65 dBm` bedraagt met een schone SNR (> 25 dB).
- Controleer op de access-switches dat elk AP op de beoogde multi-gigabit snelheid (2,5G/5G) linkt en voldoende PoE++-vermogen krijgt zonder power-save degradatie.
- Verifieer met representatieve testapparaten (Windows, macOS, iOS, Android en legacy-clients) dat WPA3-verbinding en roaming tussen AP's probleemloos verlopen.
- Controleer via de draadloze controller of het aandeel 6 GHz-clients binnen enkele weken stabiel groeit en er geen afwijkende authenticatiefouten optreden.
