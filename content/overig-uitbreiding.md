---
id: dns-recordtypen-uitleg
title: DNS-recordtypen uitgelegd (A, AAAA, CNAME, MX, NS, PTR, SRV, TXT, SOA)
category: netwerken
subcategory: DNS
description: Overzicht van de belangrijkste DNS-recordtypen met doel, voorbeeld, opvraagcommando's en veelgemaakte fouten, zoals een CNAME op de zone-apex.
kind: reference
platform: Platformonafhankelijk
version: Algemeen DNS-gedrag (RFC 1034/1035)
difficulty: beginner
tech: [DNS, nslookup, dig, PowerShell]
tags: [dns, record, recordtype, a record, aaaa, cname, mx, ns, ptr, srv, txt, soa, spf, dkim, dmarc, reverse lookup, zone, ttl, resolve-dnsname, nslookup, dig, mailserver, alias, naamserver]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [dns-resolving-proces, nslookup-dig, dns-server-zones-records, dns-werkt-niet-diagnosepad, dns-cache-legen-windows]
rights: Opvragen vereist geen verhoogde rechten
status: official
errorcodes: [NXDOMAIN, SERVFAIL]
source: RFC 1034 Domain Names - Concepts and Facilities | https://www.rfc-editor.org/rfc/rfc1034 | official | niet live gecontroleerd (2026-12)
source: RFC 1035 Domain Names - Implementation and Specification | https://www.rfc-editor.org/rfc/rfc1035 | official | niet live gecontroleerd (2026-12)
source: Resolve-DnsName | https://learn.microsoft.com/en-us/powershell/module/dnsclient/resolve-dnsname | official | niet live gecontroleerd (2026-12)
---
## Doel

DNS koppelt namen aan gegevens. Elk soort gegeven heeft een eigen recordtype. Als je weet welk type je nodig hebt, vraag je gericht op en vind je sneller de oorzaak van een naam-, mail- of domeinprobleem.

## De recordtypen

| Type | Betekenis | Voorbeeld van de waarde |
|---|---|---|
| A | Naam naar IPv4-adres | `www.example.com` -> `192.0.2.10` |
| AAAA | Naam naar IPv6-adres | `www.example.com` -> `2001:db8::10` |
| CNAME | Alias naar een andere naam (canonical name) | `intranet.example.com` -> `web01.example.com` |
| MX | Mailserver voor het domein, met voorkeurswaarde | `10 mail.example.com` |
| NS | Welke naamservers gezaghebbend zijn voor de zone | `ns1.example.com` |
| PTR | IP-adres naar naam (reverse lookup) | `10.2.0.192.in-addr.arpa` -> `www.example.com` |
| SRV | Dienst met host, poort, prioriteit en gewicht | `_ldap._tcp.example.com` |
| TXT | Vrije tekst, vaak voor SPF, DKIM, DMARC en domeinverificatie | `v=spf1 include:... -all` |
| SOA | Beheerinfo van de zone: primaire server, serienummer, timers | zie hieronder |

De adressen in de voorbeelden komen uit de documentatiebereiken (192.0.2.0/24 en 2001:db8::/32) en zijn dus niet echt in gebruik.

## Opvragen

```powershell safe
Resolve-DnsName -Name example.com -Type MX
Resolve-DnsName -Name example.com -Type TXT
Resolve-DnsName -Name example.com -Type NS
Resolve-DnsName -Name example.com -Type SOA
Resolve-DnsName -Name 192.0.2.10 -Type PTR
```

```cmd safe
nslookup -type=MX example.com
nslookup -type=SRV _ldap._tcp.example.com
```

```bash safe
dig example.com MX +short
dig example.com TXT
dig -x 192.0.2.10 +short
```

## Verwachte uitvoer (voorbeeld)

```text output
> nslookup -type=MX example.com
Non-authoritative answer:
example.com    MX preference = 10, mail exchanger = mail.example.com
```

## Praktische regels per type

- **CNAME**: een naam met een CNAME mag geen andere records hebben. Daarom mag je op de zone-apex (`example.com` zelf) normaal geen CNAME zetten, omdat daar ook SOA en NS staan.
- **MX**: een MX wijst naar een naam, nooit rechtstreeks naar een IP-adres. Een lagere voorkeurswaarde wordt eerst geprobeerd.
- **PTR**: reverse zones staan onder `in-addr.arpa` (IPv4, adres omgekeerd) en `ip6.arpa` (IPv6). Mailservers controleren vaak of PTR en A bij elkaar passen.
- **SRV**: Active Directory gebruikt SRV-records om domeincontrollers te vinden, bijvoorbeeld `_ldap._tcp.dc._msdcs.<domein>`. Ontbreken ze, dan kan een client niet aanmelden.
- **TXT**: SPF, DKIM en DMARC staan in TXT-records. Een fout in de syntaxis maakt dat mail als spam wordt gemarkeerd.
- **SOA**: bevat onder meer het serienummer. Een secondary server haalt de zone op als het serienummer hoger is dan zijn eigen kopie.
- **TTL**: elke record heeft een TTL (seconden). Verlaag de TTL ruim voor een geplande wijziging, anders blijven oude antwoorden lang in caches.

## Veelvoorkomende fouten

- Wijziging doorgevoerd, maar oude waarde blijft zichtbaar: de cache (TTL) is nog niet verlopen. Vraag direct bij de gezaghebbende server op met `-Server`.
- Een CNAME op de apex of een CNAME naast een MX op dezelfde naam.
- MX verwijst naar een naam zonder A- of AAAA-record.
- Reverse zone ontbreekt, waardoor `nslookup <ip>` "Non-existent domain" geeft.

## Controle achteraf

Vraag het record op bij de gezaghebbende server en bij een publieke resolver. Komen beide overeen, dan is de wijziging gepropageerd.

```powershell safe
Resolve-DnsName -Name example.com -Type A -Server 1.1.1.1 -DnsOnly
```

> [!TIP] Zie `dns-resolving-proces` voor wat er tussen de client en de gezaghebbende server gebeurt, en `dns-server-zones-records` voor het aanmaken van records op Windows Server.

---
id: dns-resolving-proces
title: DNS-opbouw en het resolving-proces
category: netwerken
subcategory: DNS
description: Hoe DNS hierarchisch is opgebouwd (root, TLD, gezaghebbende server) en welke stappen een naamopvraging doorloopt van client tot antwoord, inclusief caching.
kind: concept
platform: Platformonafhankelijk
version: Algemeen concept
difficulty: beginner
tech: [DNS, dig, nslookup]
tags: [dns, resolver, recursive, iteratief, root, tld, authoritative, gezaghebbend, stub resolver, cache, ttl, forwarder, dig +trace, naamresolutie, resolving, fqdn, zone, delegatie]
wp: [B1-K2-W1, B1-K2-W2]
related: [dns-recordtypen-uitleg, nslookup-dig, dns-werkt-niet-diagnosepad, dns-server-zones-records, dns-cache-legen-windows]
rights: Geen verhoogde rechten nodig
status: general
errorcodes: [NXDOMAIN, SERVFAIL]
source: RFC 1034 Domain Names - Concepts and Facilities | https://www.rfc-editor.org/rfc/rfc1034 | official | niet live gecontroleerd (2026-12)
---
## Doel

Begrijpen hoe een naam als `www.example.com` een IP-adres wordt. Dat helpt bij het kiezen van het juiste testcommando en bij het bepalen welke server een fout veroorzaakt.

## Opbouw van de naamruimte

Een naam wordt van rechts naar links gelezen: de root (een punt aan het einde), dan het topleveldomein (TLD, bijvoorbeeld `.com` of `.nl`), dan het domein (`example`), dan de host (`www`). Elk niveau kan gezag **delegeren** aan een andere set naamservers via NS-records. Een volledige naam heet FQDN.

## Rollen

| Rol | Taak |
|---|---|
| Stub resolver | Kleine resolver in het besturingssysteem; stuurt de vraag door naar de ingestelde DNS-server |
| Recursive resolver | Doet het zoekwerk namens de client en bewaart antwoorden in cache (provider, router of bedrijfs-DNS) |
| Root-servers | Weten welke servers bij elke TLD horen |
| TLD-servers | Weten welke servers bij een domein horen |
| Gezaghebbende server | Heeft de echte records van de zone |

## Stappen van een opvraging

1. De applicatie vraagt het OS om `www.example.com`. Eerst wordt het hosts-bestand en de lokale DNS-cache bekeken.
2. De stub resolver stuurt de vraag naar de ingestelde DNS-server (meestal een recursive resolver).
3. Heeft de resolver het antwoord in cache en is de TTL niet verlopen, dan antwoordt hij direct.
4. Anders vraagt hij een root-server, krijgt een verwijzing naar de TLD-servers, vraagt die, en krijgt een verwijzing naar de gezaghebbende servers van het domein.
5. De gezaghebbende server geeft het antwoord. De resolver bewaart het voor de duur van de TTL en geeft het door.
6. De client bewaart het ook kort in de eigen cache.

Een bedrijfs-DNS-server gebruikt vaak een **forwarder**: hij stuurt vragen voor externe namen door naar een andere resolver in plaats van zelf bij de root te beginnen.

## Het pad zichtbaar maken

```bash safe
dig +trace www.example.com
```

Dit toont stap voor stap de verwijzingen vanaf de root. Het vraagt alleen openbare DNS-informatie op.

```powershell safe
Resolve-DnsName -Name www.example.com -Type A
Resolve-DnsName -Name www.example.com -Type A -Server 192.0.2.53 -DnsOnly
```

De tweede regel vraagt rechtstreeks aan een bepaalde server (hier een voorbeeldadres) en slaat de lokale cache en het hosts-bestand over.

## Antwoordtypen en foutcodes

| Resultaat | Betekenis |
|---|---|
| NOERROR met antwoord | Record gevonden |
| NOERROR zonder antwoord | Naam bestaat, maar niet voor dit recordtype |
| NXDOMAIN | Naam bestaat niet |
| SERVFAIL | De server kon de vraag niet beantwoorden (bijvoorbeeld probleem bij de gezaghebbende server of DNSSEC) |

Ook een negatief antwoord (NXDOMAIN) wordt gecachet; de duur wordt bepaald door waarden in het SOA-record van de zone.

## Veelvoorkomende fouten

- Client gebruikt een publieke DNS-server voor interne namen: interne namen geven NXDOMAIN. Gebruik de interne DNS-server.
- Twee DNS-servers ingesteld waarvan er een geen interne zone kent: sporadische fouten.
- Oud antwoord door cache: lees TTL en leeg zo nodig de cache.

## Controle achteraf

Vraag dezelfde naam op via de interne resolver en via een externe. Verschillen duiden op split-DNS of een ontbrekend record.

---
id: dhcp-opties-lease-gedrag
title: DHCP-opties en lease-gedrag
category: netwerken
subcategory: DHCP
description: Welke DHCP-opties een client meekrijgt (router, DNS, domein, boot), hoe leasetijd, verlenging (T1/T2) en herbinden werken, en hoe je dat controleert.
kind: reference
platform: Windows en Linux
version: Algemeen DHCPv4-gedrag (RFC 2131/2132)
difficulty: gemiddeld
tech: [DHCP, ipconfig, PowerShell]
tags: [dhcp, opties, option 3, option 6, option 15, option 51, option 66, option 67, option 43, option 60, option 82, lease, leasetijd, renew, rebind, t1, t2, release, relay, ip helper, reservering, pxe]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [dhcp-dora, dhcp-scope-beheren, dhcp-probleem-169-254-diagnosepad, ipconfig-ip-configuratie, wireshark-oefeningen-dns-dhcp-tcp]
rights: Uitlezen client: geen verhoogde rechten; serverbeheer: DHCP-beheerder
status: official
errorcodes: []
source: RFC 2131 Dynamic Host Configuration Protocol | https://www.rfc-editor.org/rfc/rfc2131 | official | niet live gecontroleerd (2026-12)
source: RFC 2132 DHCP Options and BOOTP Vendor Extensions | https://www.rfc-editor.org/rfc/rfc2132 | official | niet live gecontroleerd (2026-12)
source: ipconfig | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig | official | niet live gecontroleerd (2026-12)
---
## Doel

DHCP deelt meer uit dan een IP-adres. Met opties vertel je clients welke gateway, DNS-server en domeinnaam ze gebruiken. Het lease-gedrag bepaalt hoe lang een client een adres houdt en wat er gebeurt als de server wegvalt.

## Veelgebruikte opties

| Optie | Naam | Gebruik |
|---|---|---|
| 1 | Subnet mask | Subnetmasker |
| 3 | Router | Standaardgateway |
| 6 | DNS servers | DNS-servers voor de client |
| 15 | Domain name | DNS-achtervoegsel |
| 51 | Lease time | Duur van de lease in seconden |
| 53 | Message type | Discover, Offer, Request, Ack, Nak, enzovoort |
| 54 | Server identifier | Welke DHCP-server antwoordt |
| 58 en 59 | Renewal (T1) en rebinding (T2) | Wanneer de client verlengt |
| 66 en 67 | TFTP-server en bootbestandsnaam | Netwerkboot, bijvoorbeeld PXE |
| 43 en 60 | Vendor-specific en vendor class | Apparaatspecifieke instellingen, zoals access points |
| 82 | Relay agent information | Toegevoegd door een relay |

Optie 119 (zoeklijst voor domeinen) en 121 (classless static routes) bestaan ook; controleer de werking per besturingssysteem voor je erop rekent.

## Levenscyclus van een lease

- Bij 50 procent van de leasetijd (T1, standaardwaarde) probeert de client te verlengen bij de server die hem het adres gaf (unicast).
- Reageert die niet, dan probeert de client bij ongeveer 87,5 procent (T2) een broadcast naar elke DHCP-server.
- Verloopt de lease zonder antwoord, dan laat de client het adres vallen en begint opnieuw met Discover.
- Een korte lease (uren) past bij wifi met veel wisselende apparaten; een lange lease (dagen) bij vaste kantoornetwerken.
- Een **reservering** koppelt een MAC-adres aan een vast IP-adres, terwijl het apparaat toch DHCP blijft gebruiken.

## DHCP-relay

DHCP gebruikt broadcast, die een router niet doorlaat. Een relay (op Cisco `ip helper-address`) stuurt de vraag als unicast naar de DHCP-server en voegt het gateway-adres toe, zodat de server het juiste scope kiest.

## Controleren op de client

```cmd safe
ipconfig /all
```

Let op regels zoals DHCP Enabled, DHCP Server, Lease Obtained en Lease Expires.

```cmd change
ipconfig /release
ipconfig /renew
```

`/release` laat het adres los en verbreekt tijdelijk de verbinding; doe dit niet via een externe sessie die op dat adres loopt.

## Controleren op de Windows-server

```powershell safe admin
Get-DhcpServerv4Scope
Get-DhcpServerv4OptionValue -ScopeId 192.168.10.0
Get-DhcpServerv4Lease -ScopeId 192.168.10.0
```

## Veelvoorkomende fouten

- Optie 6 verwijst naar een DNS-server die intern niets kent: clients hebben internet maar kennen interne namen niet.
- Optie 3 ontbreekt of is fout: lokaal netwerk werkt, buiten het subnet niet.
- Scope te klein of leases te lang: adressen raken op, nieuwe clients krijgen 169.254.x.x.
- Twee DHCP-servers (bijvoorbeeld een thuisrouter op het bedrijfsnetwerk): clients krijgen het verkeerde bereik.

## Controle achteraf

Controleer op de client dat adres, gateway en DNS kloppen en dat `Lease Expires` een logische tijd toont. Wijzig je opties op de server, dan zie je ze pas bij de volgende verlenging of na `ipconfig /renew`.

---
id: snmp-concept
title: SNMP: concept, versies en OID's
category: netwerken
subcategory: Monitoring
description: Hoe SNMP werkt (manager, agent, MIB, OID, traps), de verschillen tussen v1, v2c en v3, en hoe je veilig een apparaat uitleest.
kind: concept
platform: Platformonafhankelijk
version: SNMPv1, v2c en v3
difficulty: gemiddeld
tech: [SNMP, Net-SNMP, MIB]
tags: [snmp, mib, oid, community string, trap, agent, manager, snmpwalk, snmpget, polling, monitoring, snmpv3, authpriv, udp 161, udp 162, netwerkbeheer]
wp: [B1-K2-W2, B1-K2-W1]
related: [netwerkmonitoring-zabbix-prtg-pingsweep, poorten-veelgebruikt, monitoring-capaciteitsplan, qos-concept]
rights: Leesrechten op het apparaat (read-only community of SNMPv3-gebruiker)
status: general
errorcodes: []
source: RFC 3411 Architecture for SNMP Management Frameworks | https://www.rfc-editor.org/rfc/rfc3411 | official | niet live gecontroleerd (2026-12)
source: Net-SNMP documentatie | https://www.net-snmp.org/docs/ | official | niet live gecontroleerd (2026-12)
---
## Doel

SNMP (Simple Network Management Protocol) laat een beheersysteem gegevens ophalen van netwerkapparaten zoals switches, routers, printers en UPS'en: uptime, verkeer per poort, CPU, temperatuur.

## Onderdelen

- **Manager**: het monitoringsysteem dat vraagt (polling).
- **Agent**: de dienst op het apparaat die antwoordt.
- **MIB**: beschrijving van de beschikbare gegevens.
- **OID**: een numerieke boomnaam voor een waarde, zoals `1.3.6.1.2.1.1.3.0` (sysUpTime) of `1.3.6.1.2.1.1.1.0` (sysDescr).
- **Trap/inform**: de agent meldt zelf een gebeurtenis aan de manager.

Gebruikte poorten: UDP 161 voor opvragen (agent), UDP 162 voor traps (manager).

## Versies

| Versie | Beveiliging | Opmerking |
|---|---|---|
| v1 | Community string in leesbare tekst | Oud; vermijd |
| v2c | Community string in leesbare tekst | Nog veel gebruikt; beperk tot een beheer-VLAN en read-only |
| v3 | Authenticatie en optioneel versleuteling per gebruiker | Voorkeur; niveau `authPriv` voor zowel authenticatie als versleuteling |

> [!WAARSCHUWING] De standaard community strings `public` en `private` zijn algemeen bekend. Gebruik ze niet in productie. Een schrijfbare community geeft een aanvaller de mogelijkheid om configuratie te wijzigen.

## Uitlezen met Net-SNMP

Alleen op apparaten waarvoor je beheerrechten hebt. Vervang de community door de eigen waarde.

```bash safe
snmpget -v2c -c <community> 192.168.10.1 1.3.6.1.2.1.1.3.0
snmpwalk -v2c -c <community> 192.168.10.1 system
```

## Verwachte uitvoer (voorbeeld)

```text output
SNMPv2-MIB::sysDescr.0 = STRING: Voorbeeld switch software
SNMPv2-MIB::sysUpTime.0 = Timeticks: (123456789) 14 days, 6:56:07.89
```

Timeticks staan in honderdsten van een seconde.

## Wat meet je er typisch mee?

- Verkeer per interface (tellers voor in- en uitgaande octets; reken zelf het verschil tussen twee metingen om naar Mbit/s)
- Foutentellers en weggegooide pakketten per poort
- Uptime (onverwachte herstart zichtbaar)
- Temperatuur, voeding en ventilatoren, afhankelijk van de leverancier-MIB

## Veelvoorkomende fouten

- Timeout: SNMP staat niet aan, de community klopt niet, of een ACL/firewall blokkeert UDP 161.
- Tellers lijken terug te springen: 32-bit tellers lopen over op snelle poorten; gebruik 64-bit tellers waar het apparaat dat ondersteunt.
- Alleen v2c ingesteld op een apparaat dat v3 verplicht stelt.

## Controle achteraf

Controleer dat het monitoringsysteem waarden ontvangt, dat de community of v3-gebruiker alleen leesrechten heeft en dat toegang alleen vanaf het beheersysteem is toegestaan.

---
id: qos-concept
title: QoS (Quality of Service): concept
category: netwerken
subcategory: Verkeersbeheer
description: Waarom QoS nodig is voor spraak en video, hoe markering (DSCP, 802.1p), classificatie en queueing werken, en wat je beslist in een ontwerp.
kind: concept
platform: Platformonafhankelijk
version: Algemeen concept
difficulty: gevorderd
tech: [QoS, DSCP, 802.1p, VoIP]
tags: [qos, quality of service, dscp, ef, af41, cs, 802.1p, cos, voip, spraak, voice, prioriteit, queue, policing, shaping, jitter, latency, packet loss, bandbreedte]
wp: [B1-K2-W1, P2-K1-W1]
related: [bandbreedte-berekeningen, snmp-concept, vlan-trunking-cisco-ios, netwerkontwerp-3-tier-collapsed-core]
rights: Beheerrechten op switches en routers
status: general
errorcodes: []
source: RFC 2474 Definition of the Differentiated Services Field | https://www.rfc-editor.org/rfc/rfc2474 | official | niet live gecontroleerd (2026-12)
source: RFC 3246 An Expedited Forwarding PHB | https://www.rfc-editor.org/rfc/rfc3246 | official | niet live gecontroleerd (2026-12)
---
## Doel

QoS zorgt ervoor dat tijdgevoelig verkeer (spraak, video) bij drukte voorrang krijgt boven verkeer dat vertraging verdraagt (back-ups, downloads). Het is alleen nodig waar een link kan verzadigen; bij ruim voldoende bandbreedte is het zelden de oplossing.

## Meetwaarden

- **Latency**: vertraging van de reis.
- **Jitter**: variatie in die vertraging; storend voor spraak.
- **Pakketverlies**: verloren pakketten; storend voor video en spraak.
- **Doorvoer**: beschikbare bandbreedte.

## Stappen in QoS

1. **Classificeren**: herken het verkeer (poort, protocol, bron, VLAN of bestaande markering).
2. **Markeren**: zet een waarde in de header. In IP is dat de DSCP-waarde (6 bits); op laag 2 gebruikt 802.1Q een prioriteitsveld (802.1p, CoS 0 tot 7).
3. **Wachtrijen**: verkeer wordt in klassen in queues gezet. Een prioriteitsqueue stuurt spraak eerst; andere klassen krijgen een gegarandeerd minimum.
4. **Policing en shaping**: policing gooit verkeer boven een limiet weg; shaping vertraagt het.

## Veelgebruikte DSCP-waarden

| Klasse | DSCP | Gebruik |
|---|---|---|
| EF (Expedited Forwarding) | 46 | Spraak (RTP) |
| AF41 | 34 | Interactieve video |
| CS3 | 24 | Signalering |
| Default (best effort) | 0 | Overig verkeer |

Controleer de afspraken van de leverancier; waarden en klasse-indeling verschillen per organisatie.

## Trust boundary

Bepaal waar je markeringen vertrouwt. Een IP-telefoon mag zijn eigen markering meesturen, een pc niet: markeer of herschrijf aan de rand (access-poort). Zo kan een gebruiker zichzelf geen voorrang geven.

## Ontwerpvragen

- Welke applicaties zijn tijdgevoelig, en hoeveel bandbreedte hebben ze nodig?
- Waar kan congestie ontstaan (WAN-link, uplink, wifi)?
- Wordt markering onderweg bewaard (VPN's en providers herschrijven DSCP soms)?
- Welk deel van de link reserveer je voor prioriteitsverkeer? Een te grote prioriteitsqueue verdringt al het andere.

## Veelvoorkomende fouten

- QoS alleen op een deel van het pad configureren: voorrang verdwijnt bij het eerste apparaat zonder beleid.
- Alles op hoge prioriteit zetten: dan is niets meer prioriteit.
- Klachten over spraak die eigenlijk wifi-interferentie of een duplexfout zijn.

## Controle achteraf

Meet tijdens drukte latency en jitter van spraakverkeer en bekijk de tellers per klasse op het apparaat. Zonder meting bewijs je niet dat QoS werkt.

> [!VERIFIEER] Exacte QoS-opdrachten verschillen per fabrikant en versie; zie de handleiding van het apparaat voor de syntaxis.

---
id: wifi-standaarden-kanalen-frequenties
title: Wifi-standaarden, frequenties en kanalen
category: netwerken
subcategory: Draadloos
description: Overzicht van 802.11-standaarden (Wi-Fi 4 tot 7), de 2,4-, 5- en 6-GHz-banden, kanaalbreedte, overlap en praktische kanaalkeuze.
kind: reference
platform: Platformonafhankelijk
version: IEEE 802.11n, ac, ax en be
difficulty: gemiddeld
tech: [Wi-Fi, 802.11, netsh, nmcli]
tags: [wifi, wi-fi, wlan, 802.11, 802.11n, 802.11ac, 802.11ax, wifi 5, wifi 6, wifi 6e, wifi 7, 2,4 ghz, 5 ghz, 6 ghz, kanaal, channel, kanaalbreedte, interferentie, ssid, roaming, access point, dfs]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [wifi-basis, wifi-wpa2-wpa3-enterprise-8021x, wifi-problemen-diagnosepad, netwerkdocumentatie-kabelplan]
rights: Geen verhoogde rechten voor uitlezen; netsh wlan show wlanreport vraagt Administrator
status: general
errorcodes: []
source: Wi-Fi Alliance Discover Wi-Fi | https://www.wi-fi.org/discover-wi-fi | official | niet live gecontroleerd (2026-12)
source: IEEE 802.11 werkgroep | https://www.ieee802.org/11/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Weten welke wifi-standaard en band bij een situatie passen, en hoe je kanalen kiest zodat accesspoints elkaar niet storen.

## Standaarden

| Naam | IEEE | Banden | Opmerking |
|---|---|---|---|
| Wi-Fi 4 | 802.11n | 2,4 en 5 GHz | MIMO |
| Wi-Fi 5 | 802.11ac | 5 GHz | Bredere kanalen, MU-MIMO (downlink) |
| Wi-Fi 6 | 802.11ax | 2,4 en 5 GHz | Beter bij veel clients (OFDMA) |
| Wi-Fi 6E | 802.11ax | ook 6 GHz | Extra spectrum in 6 GHz |
| Wi-Fi 7 | 802.11be | 2,4, 5 en 6 GHz | Nog bredere kanalen en multi-link |

Maximale theoretische snelheden zijn nooit de praktijkdoorvoer: afstand, muren, aantal clients en overhead verlagen die sterk. Reken in ontwerpen met een fractie van de koppelsnelheid.

## Banden

- **2,4 GHz**: groot bereik, goede wandpenetratie, maar weinig ruimte en veel storing (magnetron, Bluetooth, buren). In Europa zijn de kanalen 1 tot 13 beschikbaar; kanalen van 20 MHz overlappen elkaar, dus gebruik bij voorkeur 1, 5, 9 en 13 of de klassieke combinatie 1, 6 en 11, en houd kanalen van 20 MHz.
- **5 GHz**: meer kanalen, minder storing, kleiner bereik. Op een deel van de kanalen geldt DFS (radar-detectie): de accesspoint moet van kanaal wisselen als er radar wordt gezien.
- **6 GHz**: alleen voor Wi-Fi 6E en 7; weinig storing, korter bereik.

## Kanaalbreedte

Kanalen kunnen 20, 40, 80 of 160 MHz breed zijn. Breder is sneller, maar laat minder niet-overlappende kanalen over. In drukke omgevingen met veel accesspoints kies je smalle kanalen (20 of 40 MHz) en meer cellen.

## Ontwerpprincipes

- Plan cellen met overlap van circa 15 tot 20 procent voor roaming, maar buurcellen op een verschillend kanaal.
- Zet 2,4 GHz op lager vermogen of schakel het deels uit waar 5 GHz volstaat.
- Gebruik dezelfde SSID en beveiliging op alle accesspoints voor roaming.
- Laat een site survey doen bij grote of lastige panden.

## Uitlezen op een client

```cmd safe
netsh wlan show interfaces
netsh wlan show networks mode=bssid
```

```bash safe
nmcli dev wifi list
```

Let op de velden voor kanaal, radiotype, signaalsterkte en ontvangst- en verzendsnelheid.

## Veelvoorkomende fouten

- Alle accesspoints op hetzelfde kanaal: veel onderlinge storing.
- Kanaalbreedte 80 of 160 MHz in een omgeving met veel buren.
- Oude apparaten (alleen 2,4 GHz) trekken de hele cel omlaag.
- SSID's per accesspoint verschillend, waardoor roaming niet werkt.

## Controle achteraf

Loop de ruimtes met een laptop of telefoon en noteer signaalsterkte en doorvoer. Bevestig dat clients tijdens het lopen van accesspoint wisselen en dat kanalen niet dubbel voorkomen bij buren.

---
id: wifi-wpa2-wpa3-enterprise-8021x
title: Wifi-beveiliging: WPA2, WPA3 en Enterprise (802.1X)
category: netwerken
subcategory: Draadloos
description: Verschil tussen WPA2-Personal, WPA3-Personal (SAE) en Enterprise met 802.1X, RADIUS en EAP-methoden, met advies over keuze en veelvoorkomende fouten.
kind: concept
platform: Platformonafhankelijk
version: WPA2, WPA3, IEEE 802.1X
difficulty: gevorderd
tech: [WPA2, WPA3, 802.1X, RADIUS, EAP]
tags: [wpa2, wpa3, psk, sae, enterprise, 802.1x, radius, eap, eap-tls, peap, mschapv2, wifi beveiliging, wachtwoord wifi, gastnetwerk, nps, certificaat, supplicant, authenticator, wpa2-enterprise]
wp: [B1-K2-W1, P2-K2-W1]
related: [wifi-standaarden-kanalen-frequenties, wifi-basis, tls-certificaten-openssl, pki-certificaten-uitleg, wifi-problemen-diagnosepad]
rights: Beheerrechten op accesspoints en RADIUS-server
status: general
errorcodes: []
source: Wi-Fi Alliance beveiliging | https://www.wi-fi.org/discover-wi-fi/security | official | niet live gecontroleerd (2026-12)
source: RFC 3748 Extensible Authentication Protocol (EAP) | https://www.rfc-editor.org/rfc/rfc3748 | official | niet live gecontroleerd (2026-12)
---
## Doel

Kiezen en begrijpen hoe een draadloos netwerk wordt beveiligd, en weten waarom bedrijven vaak 802.1X gebruiken in plaats van een gedeeld wachtwoord.

## Overzicht

| Modus | Authenticatie | Opmerking |
|---|---|---|
| WPA2-Personal (PSK) | Een gedeeld wachtwoord | Eenvoudig; iedereen met het wachtwoord kan meeluisteren op het eigen sleutelmateriaal als hij de handshake opvangt |
| WPA3-Personal | SAE (gelijktijdige authenticatie van gelijken) | Beter tegen offline raden van het wachtwoord |
| WPA2-Enterprise en WPA3-Enterprise | 802.1X met RADIUS en EAP | Individuele inlog of certificaat per gebruiker of apparaat |
| Open | Geen | Alleen met aanvullende maatregelen; gastnetwerk met portal |

Combinaties (WPA2/WPA3 gemengd) bieden overgangsgemak, maar houden de zwakkere modus beschikbaar voor oude apparaten.

## Rollen in 802.1X

- **Supplicant**: de client (laptop, telefoon).
- **Authenticator**: de accesspoint (of switchpoort bij bekabeld 802.1X).
- **Authenticatieserver**: RADIUS-server, bijvoorbeeld Windows NPS of FreeRADIUS, vaak gekoppeld aan Active Directory.

De client en de RADIUS-server praten via EAP; de accesspoint stuurt het door. RADIUS gebruikt standaard UDP 1812 (authenticatie) en 1813 (accounting) met een gedeeld geheim tussen accesspoint en server.

## EAP-methoden

- **EAP-TLS**: certificaten op client en server. Sterkste optie, maar vraagt een PKI en certificaatuitrol.
- **PEAP met MSCHAPv2**: gebruikersnaam en wachtwoord in een TLS-tunnel; de client moet het servercertificaat valideren.

> [!WAARSCHUWING] Als clients het servercertificaat niet valideren, kan een nep-accesspoint inloggegevens onderscheppen. Stel de vertrouwde CA en servernaam in via beleid (GPO of MDM).

## Keuzehulp

- Thuis of klein kantoor: WPA3-Personal of WPA2-Personal met een lang, uniek wachtwoord.
- Bedrijf met accounts: Enterprise, zodat uitdienst-nemen van een medewerker het account blokkeert en niet elk apparaat een nieuw wachtwoord nodig heeft.
- Gasten: apart gast-SSID op een eigen VLAN zonder toegang tot interne systemen.
- Dwing de minimale beveiliging af die alle apparaten aankunnen en vervang oude apparaten die dat niet halen.

## Veelvoorkomende fouten

- Gedeeld wachtwoord op een sticker bij de ingang en nooit gewijzigd.
- Servercertificaat van de RADIUS-server verlopen: alle clients kunnen niet meer verbinden.
- Tijd op de RADIUS-server of clients wijkt af, waardoor certificaten ongeldig lijken.
- Klok, firewall of verkeerd shared secret: de accesspoint krijgt geen antwoord van de RADIUS-server.

## Controle achteraf

Verbind met een testaccount en met een geblokkeerd account (die moet worden geweigerd), en bekijk de logs op de RADIUS-server. Controleer dat gastverkeer niet bij interne systemen kan.

> [!INFO] Servercertificaten en CA's worden uitgelegd in `pki-certificaten-uitleg`.


---
id: tcp-handshake-flags-uitleg
title: TCP-handshake en TCP-flags (SYN, ACK, FIN, RST)
category: netwerken
subcategory: Transport
description: Hoe een TCP-verbinding wordt opgebouwd en afgesloten, wat de flags betekenen en hoe je aan SYN, RST en time-outs ziet waar een verbinding vastloopt.
kind: concept
platform: Platformonafhankelijk
version: TCP volgens RFC 9293
difficulty: gemiddeld
tech: [TCP, Wireshark, Test-NetConnection, ss, netstat]
tags: [tcp, handshake, three-way handshake, syn, syn-ack, ack, fin, rst, psh, urg, flags, poort, connection refused, timeout, tcp state, established, time_wait, syn_sent, listen, wireshark, verbinding]
wp: [B1-K2-W2, B1-K1-W1]
related: [osi-en-tcpip-model, test-netconnection, netstat-ss, wireshark-tcpdump-filters, wireshark-oefeningen-dns-dhcp-tcp, poorten-veelgebruikt]
rights: Alleen op eigen of toegestane systemen testen
status: official
errorcodes: []
source: RFC 9293 Transmission Control Protocol (TCP) | https://www.rfc-editor.org/rfc/rfc9293 | official | niet live gecontroleerd (2026-12)
---
## Doel

TCP zorgt voor een betrouwbare verbinding tussen twee eindpunten. Als je de handshake en de flags kent, zie je in een packetcapture of in `Test-NetConnection` of een poort dicht is, door een firewall wordt geblokkeerd of dat de server niet reageert.

## De driestapshandshake

1. De client stuurt een segment met de vlag **SYN** (verbinding aanvragen).
2. De server antwoordt met **SYN, ACK** (akkoord, en zijn eigen aanvraag).
3. De client stuurt **ACK**. De verbinding is nu opgebouwd (ESTABLISHED).

Daarna wisselen beide kanten data uit. Afsluiten gebeurt netjes met **FIN** en **ACK** in beide richtingen. Een **RST** breekt een verbinding direct af of weigert een nieuwe verbinding.

## Flags in een tabel

| Flag | Betekenis |
|---|---|
| SYN | Start van een verbinding, synchroniseert volgnummers |
| ACK | Bevestigt ontvangen data of de handshake |
| FIN | Verzender is klaar met zenden, nette afsluiting |
| RST | Verbinding afbreken of weigeren |
| PSH | Data direct aan de applicatie aanbieden |
| URG | Urgente data (zelden gebruikt) |

## Wat je ziet bij een probleem

| Symptoom in de capture | Betekenis |
|---|---|
| SYN, daarna SYN-ACK, daarna ACK | Gezonde verbinding |
| SYN, geen antwoord (herhaalde SYN) | Pakket gaat verloren of een firewall laat het stil vallen: time-out |
| SYN, direct RST | Poort is dicht of de server weigert: "connection refused" |
| Veel retransmissions in het midden | Pakketverlies of overbelaste link |
| RST midden in een sessie | Een apparaat (firewall, server) breekt de sessie af |

## Controleren op een client

```powershell safe
Test-NetConnection -ComputerName www.example.com -Port 443
```

```text output
ComputerName     : www.example.com
RemotePort       : 443
TcpTestSucceeded : True
```

Bij `TcpTestSucceeded : False` is de handshake niet gelukt. Dat zegt niet waarom: kijk met een capture of er een RST (dicht) of niets (gefilterd) terugkomt.

```cmd safe
netstat -ano | findstr :443
```

```bash safe
ss -tan state established '( dport = :443 )'
ss -tln
```

Veelvoorkomende toestanden: `LISTEN` (server wacht), `SYN_SENT` (client wacht op SYN-ACK), `ESTABLISHED`, `TIME_WAIT` (verbinding is net netjes gesloten).

## Wireshark-filters

```text safe
tcp.flags.syn == 1 && tcp.flags.ack == 0
tcp.flags.reset == 1
tcp.analysis.retransmission
tcp.analysis.flags
```

## Veelvoorkomende fouten

- Een time-out verwarren met "poort dicht". Bij een dichte poort komt er meteen een RST; bij een firewall-drop komt er niets.
- Alleen op de client kijken terwijl de firewall tussen client en server de SYN laat vallen.
- Lang `SYN_SENT` zien en denken dat de applicatie traag is, terwijl de handshake nooit slaagt.
- Een grote hoeveelheid `TIME_WAIT` meteen als fout zien. Dat is normaal gedrag na afsluiten.

## Controle achteraf

Herhaal `Test-NetConnection` naar de poort. Controleer in een capture dat de volledige handshake (SYN, SYN-ACK, ACK) voorkomt en dat er daarna data wordt uitgewisseld.

> [!INFO] Poortnummers van veelgebruikte diensten staan in `poorten-veelgebruikt`. Filters voor Wireshark staan in `wireshark-tcpdump-filters`.

---
id: ipsec-ike-esp-uitleg
title: IPsec, IKE en ESP uitgelegd
category: netwerken
subcategory: VPN
description: Concept van IPsec met IKE (fase 1 en 2), ESP, tunnel- en transportmodus, de gebruikte poorten en de meest voorkomende oorzaken als een site-to-site-tunnel niet opkomt.
kind: concept
platform: Platformonafhankelijk
version: IKEv1 en IKEv2
difficulty: gevorderd
tech: [IPsec, IKE, ESP, VPN, Cisco IOS, strongSwan]
tags: [ipsec, ike, ikev2, ikev1, esp, ah, isakmp, vpn, site-to-site, tunnel, tunnelmodus, transportmodus, nat-t, udp 500, udp 4500, security association, sa, psk, pre-shared key, proposal, lifetime, traffic selector]
wp: [B1-K2-W1, B1-K2-W2]
related: [vpn-typen, wireguard-openvpn-ipsec-vergelijking, vpn-problemen-diagnosepad, mtu-mss-fragmentatie-pmtud, firewall-zones-dmz-stateful-nat]
rights: Configuratie alleen op eigen apparatuur
status: official
errorcodes: []
source: RFC 4301 Security Architecture for the Internet Protocol | https://www.rfc-editor.org/rfc/rfc4301 | official | niet live gecontroleerd (2026-12)
source: RFC 7296 Internet Key Exchange Protocol Version 2 (IKEv2) | https://www.rfc-editor.org/rfc/rfc7296 | official | niet live gecontroleerd (2026-12)
---
## Doel

IPsec versleutelt en authenticeert IP-verkeer tussen twee gateways of tussen een client en een gateway. Het wordt veel gebruikt voor site-to-site-VPN's. Dit artikel legt de onderdelen uit zodat je weet waar je moet kijken als een tunnel niet opkomt. Het is een concept-artikel, geen configuratiehandleiding voor een specifiek merk.

## Onderdelen

| Onderdeel | Taak |
|---|---|
| IKE | Onderhandelt de instellingen, authenticeert beide kanten en wisselt sleutels uit (UDP 500) |
| ESP | Versleutelt en authenticeert het eigenlijke verkeer (IP-protocol 50) |
| AH | Alleen authenticatie zonder versleuteling (IP-protocol 51), weinig gebruikt |
| NAT-T | ESP in UDP verpakt, zodat het door NAT kan (UDP 4500) |
| SA | Security Association: de afgesproken parameters voor een richting |

## Twee fasen (IKEv1) en IKEv2

- **IKEv1**: fase 1 maakt een beveiligd beheerkanaal (ISAKMP SA), fase 2 maakt de SA's voor het dataverkeer (IPsec SA).
- **IKEv2**: doet hetzelfde in minder berichten (IKE_SA_INIT en IKE_AUTH) en ondersteunt NAT-T en herstel beter. Kies IKEv2 als beide kanten het kunnen.

Beide kanten moeten dezelfde voorstellen (proposals) ondersteunen: encryptie, integriteit, Diffie-Hellman-groep en authenticatiemethode.

## Tunnel- en transportmodus

- **Tunnelmodus**: het hele oorspronkelijke IP-pakket wordt ingepakt. Gebruikt voor site-to-site.
- **Transportmodus**: alleen de payload wordt beschermd. Wordt vaak gebruikt tussen twee hosts.

## Veelvoorkomende oorzaken als de tunnel niet opkomt

| Oorzaak | Hoe je het herkent |
|---|---|
| Voorstellen komen niet overeen | Fase 1 mislukt, log meldt geen geschikt voorstel |
| Pre-shared key verschilt | Authenticatie mislukt |
| UDP 500 of 4500 geblokkeerd | Geen antwoord van de andere kant |
| Verkeerd interessant verkeer (ACL of traffic selectors) | Fase 1 slaagt, fase 2 mislukt of verkeer gaat niet door de tunnel |
| Lifetimes sterk verschillend | Tunnel valt periodiek weg |
| MTU/MSS te hoog | Kleine pakketten werken, grote niet |

## Controleren op een Cisco-router

```cisco safe
show crypto isakmp sa
show crypto ipsec sa
```

Bij een gezonde IKEv1-tunnel toont de ISAKMP SA de status `QM_IDLE`. Bij IKEv2 gebruik je de IKEv2-varianten van de show-commando's.

## Controleren op Linux met strongSwan

```bash safe
sudo ipsec statusall
```

> [!VERIFIEER] De statuscommando's verschillen per strongSwan-versie en configuratiestijl (`ipsec` of `swanctl`). Controleer dit tegen de documentatie van je versie.

## Controle achteraf

- Beide SA's staan actief en tellers voor versleutelde en ontsleutelde pakketten lopen op.
- Een ping door de tunnel naar een host in het andere netwerk slaagt.
- Een groot pakket (bijvoorbeeld een bestand via de tunnel) werkt; anders MSS aanpassen, zie `mtu-mss-fragmentatie-pmtud`.

---
id: iperf3-doorvoersnelheid-meten
title: Doorvoersnelheid meten met iperf3
category: netwerken
subcategory: Prestaties
description: Netwerksnelheid tussen twee eigen systemen meten met iperf3: server en client starten, richting omdraaien, meerdere streams en UDP-tests.
kind: command
platform: Windows, Linux, macOS
version: iperf3
difficulty: gemiddeld
tech: [iperf3, TCP, UDP]
tags: [iperf, iperf3, doorvoer, throughput, snelheid, bandbreedte, netwerk testen, speedtest, tcp test, udp test, jitter, pakketverlies, poort 5201, bandbreedte meten, lan snelheid]
wp: [B1-K2-W2, B1-K1-W1]
related: [bandbreedte-berekeningen, ethernet-duplex-autonegotiation-diagnose, qos-concept, netwerk-geen-verbinding-troubleshooting]
rights: Alleen tussen eigen of toegestane systemen; de test kan een link volledig vullen
status: official
errorcodes: []
source: iperf3 documentatie | https://iperf.fr/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Met iperf3 meet je hoeveel data twee systemen werkelijk over het netwerk kunnen sturen. Daarmee scheid je een traag netwerk van een trage applicatie of schijf. Je hebt een server en een client nodig.

> [!WAARSCHUWING] Een iperf3-test kan de link volledig vullen. Voer hem niet uit over een productielink in werktijd zonder afspraak, en alleen tussen systemen die jij beheert.

## Stappen

Start op het ene systeem de server. De standaardpoort is 5201.

```bash safe
iperf3 -s
```

Start op het andere systeem de client en wijs naar het IP-adres van de server.

```bash safe
iperf3 -c 192.0.2.10
iperf3 -c 192.0.2.10 -t 30
iperf3 -c 192.0.2.10 -R
iperf3 -c 192.0.2.10 -P 4
```

- `-t 30`: test 30 seconden (standaard is 10).
- `-R`: omgekeerde richting, de server zendt. Zo test je beide richtingen zonder rollen te wisselen.
- `-P 4`: vier parallelle streams; een enkele TCP-stream haalt op verbindingen met hoge vertraging soms niet de volle snelheid.

UDP-test met een vaste snelheid, bruikbaar voor jitter en pakketverlies:

```bash safe
iperf3 -c 192.0.2.10 -u -b 100M
```

## Voorbeelduitvoer

```text output
[ ID] Interval           Transfer     Bitrate
[  5]   0.00-10.00  sec  1.09 GBytes   938 Mbits/sec   sender
[  5]   0.00-10.00  sec  1.09 GBytes   937 Mbits/sec   receiver
```

Dit is een voorbeeld. Op een gigabit-link zie je meestal ongeveer 940 Mbit/s, omdat de headers van Ethernet, IP en TCP ruimte kosten.

## Veelvoorkomende fouten

- De firewall op de server blokkeert poort 5201 (de client meldt dat hij niet kan verbinden).
- Testen via wifi en dan de uitkomst aan de bekabeling toeschrijven.
- Alleen een enkele stream gebruiken op een verbinding met hoge vertraging.
- Verschil in richting over het hoofd zien: een duplexprobleem of asymmetrische link laat zich zien met `-R`.
- Cijfers vergelijken zonder te letten op bits (Mbit/s) versus bytes (MB/s).

## Controle achteraf

Stop de server met `Ctrl+C` en verwijder tijdelijke firewallregels die je voor de test hebt geopend. Noteer de gemeten waarden (richting, aantal streams, tijdstip) in het ticket.

> [!TIP] Reken verwachte waarden uit met `bandbreedte-berekeningen`. Bij afwijkende resultaten, controleer de linksnelheid en duplex met `ethernet-duplex-autonegotiation-diagnose`.

---
id: ethernet-duplex-autonegotiation-diagnose
title: Ethernet-snelheid, duplex en auto-negotiation controleren
category: netwerken
subcategory: Bekabeling en Ethernet
description: Overzicht van gangbare Ethernet-standaarden en hoe je snelheid en duplex op Windows, Linux en Cisco controleert en een duplex mismatch herkent.
kind: troubleshooting
platform: Windows, Linux, Cisco IOS
version: Algemeen
difficulty: gemiddeld
tech: [Ethernet, Get-NetAdapter, ethtool, Cisco IOS]
tags: [ethernet, duplex, half duplex, full duplex, auto-negotiation, autonegotiatie, linksnelheid, 1000base-t, 10gbase-t, cat5e, cat6a, mismatch, crc, late collision, runts, giants, trage verbinding, ethtool, get-netadapter, show interfaces]
wp: [B1-K2-W2, B1-K1-W1]
related: [poe-bekabeling-utp-glasvezel, cisco-show-interfaces-foutteller, bandbreedte-berekeningen, iperf3-doorvoersnelheid-meten, netwerk-geen-verbinding-troubleshooting]
rights: Alleen lezen; aanpassen van poortinstellingen vereist rechten
status: official
errorcodes: []
source: Get-NetAdapter | https://learn.microsoft.com/en-us/powershell/module/netadapter/get-netadapter | official | niet live gecontroleerd (2026-12)
---
## Doel

Een netwerkverbinding die "wel werkt maar traag is" komt vaak door een verkeerde linksnelheid of een duplex mismatch. Dit artikel laat zien hoe je dat controleert.

## Veelgebruikte koperstandaarden

| Standaard | Snelheid | Minimale kabel | Maximale lengte |
|---|---|---|---|
| 100BASE-TX | 100 Mbit/s | Cat5 | 100 m |
| 1000BASE-T | 1 Gbit/s | Cat5e | 100 m |
| 2.5GBASE-T en 5GBASE-T | 2,5 en 5 Gbit/s | Cat5e of beter | 100 m |
| 10GBASE-T | 10 Gbit/s | Cat6a (Cat6 alleen op kortere afstand) | 100 m |

Glasvezelstandaarden en PoE staan in `poe-bekabeling-utp-glasvezel`.

## Controleren

```powershell safe
Get-NetAdapter | Select-Object Name, Status, LinkSpeed, FullDuplex
```

```bash safe
ethtool eth0
```

In de uitvoer van `ethtool` kijk je naar `Speed`, `Duplex` en `Auto-negotiation`. De interfacenaam (`eth0`) verschilt per systeem, bijvoorbeeld `enp3s0`.

```cisco safe
show interfaces GigabitEthernet0/1
show interfaces status
```

## Herkennen van een duplex mismatch

Eén kant staat op full duplex, de andere op half duplex. De verbinding werkt, maar traag en met fouten.

| Teller op de switch | Wijst op |
|---|---|
| late collision | Half-duplexkant ziet botsingen laat; typisch voor mismatch of te lange kabel |
| CRC, runts | Beschadigde frames: kabel, connector of mismatch |
| input errors die oplopen | Slechte kabel of mismatch |

## Aanpak

1. Laat beide kanten op **auto-negotiation** staan, tenzij een oud apparaat dat niet ondersteunt.
2. Als je een kant vast instelt, stel dan beide kanten vast in op dezelfde waarden.
3. Vervang eerst de patchkabel en test een andere poort voor je het apparaat de schuld geeft.
4. Een link die op 100 Mbit/s onderhandelt terwijl 1 Gbit/s verwacht wordt, wijst vaak op een slechte kabel of connector (bij 1000BASE-T worden alle vier de aderparen gebruikt).

## Veelvoorkomende fouten

- Een kant vastzetten op 100/full en de andere op auto laten staan.
- Een Cat5-kabel gebruiken voor een gigabit-link.
- Fouttellers niet resetten en daardoor oude waarden meten.

## Controle achteraf

Controleer dat beide kanten dezelfde snelheid en duplex tonen, dat de foutenteller niet meer oploopt en meet de snelheid met `iperf3-doorvoersnelheid-meten`.

---
id: ngfw-ids-ips-tls-inspectie-concept
title: Next-generation firewall, IDS/IPS en TLS-inspectie (concept)
category: netwerken
subcategory: Firewalls
description: Wat een next-generation firewall meer doet dan een stateful firewall, het verschil tussen IDS en IPS, en wat TLS-inspectie betekent voor privacy en onderhoud.
kind: concept
platform: Platformonafhankelijk
version: Algemeen
difficulty: gemiddeld
tech: [Firewall, NGFW, IDS, IPS]
tags: [ngfw, next generation firewall, ids, ips, intrusion detection, intrusion prevention, tls inspectie, ssl inspectie, application control, url filtering, stateful, packet filter, handtekeningen, false positive, utm]
wp: [B1-K2-W1, P2-K2-W1]
related: [firewall-zones-dmz-stateful-nat, zero-trust-netwerksegmentatie-microsegmentatie, opnsense-pfsense-basisconfiguratie, reverse-proxy-load-balancing-concept, avg-gdpr-privacy-voor-it-beheer]
rights: Geen
status: unverified
errorcodes: []
source: NIST SP 800-41 Rev. 1 Guidelines on Firewalls and Firewall Policy | https://csrc.nist.gov/pubs/sp/800/41/r1/final | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Dit artikel legt in algemene termen uit waar een next-generation firewall (NGFW) verschilt van een gewone stateful firewall, zodat je een keuze of een melding in een beheeromgeving kunt plaatsen. Functies en namen verschillen per fabrikant.

> [!VERIFIEER] Dit is een algemeen conceptartikel. Controleer de functies en licenties van een concreet product in de documentatie van de fabrikant.

## Van packetfilter naar NGFW

| Type | Wat het beoordeelt | Beperking |
|---|---|---|
| Packetfilter | IP-adres, poort en protocol per pakket | Kent geen context van de sessie |
| Stateful firewall | Idem, plus de toestand van de verbinding | Ziet niet welke applicatie er over een poort loopt |
| NGFW | Stateful, plus applicatieherkenning, gebruikersidentiteit, URL-filtering en vaak IPS | Meer rekenkracht, licenties en onderhoud |

## IDS versus IPS

- **IDS** (detectie): kijkt mee en waarschuwt. Grijpt zelf niet in.
- **IPS** (preventie): staat in het verkeerspad en kan pakketten blokkeren of verbindingen verbreken.

Een IPS werkt met handtekeningen en gedragsregels. Beide kunnen *false positives* geven (legitiem verkeer wordt geblokkeerd). Begin daarom in detectiemodus, kijk naar de meldingen en schakel pas daarna blokkeren in.

## TLS-inspectie

Bijna al het verkeer is versleuteld, dus een NGFW kan zonder TLS-inspectie weinig zien. Bij inspectie breekt de firewall de TLS-sessie op en bouwt hem opnieuw op, met een eigen certificaat dat clients moeten vertrouwen.

- Voordeel: de firewall kan malware en beleid beoordelen in versleuteld verkeer.
- Nadelen: privacy (medewerkers), rekenkracht, certificaatbeheer, en sommige applicaties (certificate pinning) werken niet meer.
- Sluit categorieën uit waar privacy of wetgeving dat vraagt, zoals bankieren en gezondheid.

## Veelvoorkomende fouten

- Een NGFW kopen en alleen als packetfilter gebruiken.
- IPS direct op blokkeren zetten en daarna legitieme diensten verstoren.
- Handtekeningen en firmware niet bijwerken.
- TLS-inspectie inschakelen zonder het interne CA-certificaat te verspreiden: certificaatfouten bij alle gebruikers.
- Inspectie zonder duidelijke privacy-afspraak met de organisatie.

## Controle achteraf

Controleer in de logs dat verwachte diensten niet worden geblokkeerd, dat meldingen worden doorgestuurd naar logging of een SIEM, en dat het beleid is vastgelegd in het ontwerp.

---
id: load-balancer-algoritmen-health-checks
title: Load balancer: algoritmen, health checks en sessies
category: netwerken
subcategory: Proxies en load balancers
description: Verdeelmethoden zoals round robin en least connections, het verschil tussen laag 4 en laag 7, health checks, sticky sessions en een voorbeeld met nginx.
kind: concept
platform: Platformonafhankelijk
version: nginx als voorbeeld
difficulty: gemiddeld
tech: [Load balancer, nginx, HTTP]
tags: [load balancer, loadbalancer, round robin, least connections, ip hash, weighted, health check, sticky session, session persistence, laag 4, laag 7, x-forwarded-for, upstream, nginx, hoge beschikbaarheid, backend, vip]
wp: [B1-K2-W1, B1-K3-W1]
related: [reverse-proxy-load-balancing-concept, linux-reverse-proxy-nginx-certbot, high-availability-beschikbaarheid-sla-rekenen, fhrp-hsrp-vrrp-gateway-redundantie, api-health-check-monitoring-endpoint]
rights: Configuratie op eigen servers
status: official
errorcodes: []
source: nginx documentatie, ngx_http_upstream_module | https://nginx.org/en/docs/http/ngx_http_upstream_module.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een load balancer verdeelt verkeer over meerdere servers (backends) voor meer capaciteit en beschikbaarheid. Dit artikel gaat over de keuzes die je maakt: verdeelmethode, health check en sessiegedrag.

## Laag 4 versus laag 7

| Type | Beslist op basis van | Eigenschap |
|---|---|---|
| Laag 4 | IP-adres en poort (TCP/UDP) | Snel, kent de inhoud niet |
| Laag 7 | HTTP-gegevens zoals host, pad en cookie | Slimmer routeren, TLS kan hier worden afgehandeld |

## Verdeelmethoden

| Methode | Werking | Geschikt voor |
|---|---|---|
| Round robin | Om de beurt | Gelijke servers en gelijke verzoeken |
| Weighted | Zwaardere server krijgt meer verkeer | Ongelijke servers |
| Least connections | Server met minste actieve verbindingen | Verzoeken met wisselende duur |
| IP-hash | Zelfde client naar dezelfde server | Eenvoudige sessiebinding |

## Health checks

De load balancer controleert of een backend gezond is, bijvoorbeeld met een HTTP-verzoek naar een eigen pad of een TCP-verbinding. Een server die niet reageert wordt tijdelijk uit de verdeling gehaald. Kies een check die echt de applicatie test, niet alleen of de poort open is. Zie `api-health-check-monitoring-endpoint`.

## Sessies

Een applicatie die sessiegegevens in het geheugen van één server bewaart, heeft *sticky sessions* nodig. Beter is de sessie centraal op te slaan (database of cache), zodat elke server het verzoek kan afhandelen.

## Voorbeeld met nginx

```nginx change
upstream backend {
    least_conn;
    server 10.0.0.11:8080 max_fails=3 fail_timeout=30s;
    server 10.0.0.12:8080 max_fails=3 fail_timeout=30s;
}

server {
    listen 80;
    location / {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

`max_fails` en `fail_timeout` zorgen voor passieve controle: na meerdere mislukte verzoeken wordt de server tijdelijk overgeslagen. De adressen `10.0.0.x` zijn voorbeelden.

```bash safe
sudo nginx -t
```

Pas de configuratie pas toe nadat `nginx -t` geen fouten meldt.

## Veelvoorkomende fouten

- De applicatie ziet alleen het IP-adres van de load balancer: gebruik `X-Forwarded-For` en laat de applicatie die header alleen van de balancer vertrouwen.
- Health check die alleen de poort test terwijl de applicatie intern kapot is.
- De load balancer zelf als single point of failure laten bestaan: bouw hem redundant uit.
- Sessies per server en geen sticky sessions, waardoor gebruikers steeds worden uitgelogd.

## Controle achteraf

Zet één backend uit en controleer dat gebruikers niets merken. Zet hem weer aan en controleer dat hij weer verkeer krijgt. Noteer de gekozen methode en health check in de ontwerpdocumentatie.

---
id: dns-ttl-wijzigingen-plannen
title: DNS-TTL en het plannen van DNS-wijzigingen
category: netwerken
subcategory: DNS
description: Wat de TTL van een DNS-record doet, hoe je de TTL controleert en hoe je een wijziging (migratie, nieuw IP-adres) plant zodat gebruikers niet lang naar het oude adres gaan.
kind: procedure
platform: Platformonafhankelijk
version: Algemeen DNS-gedrag
difficulty: gemiddeld
tech: [DNS, Resolve-DnsName, dig]
tags: [dns, ttl, time to live, propagatie, dns propagation, cache, negative caching, soa, migratie, wijziging, nieuw ip, cutover, oude adres, resolver cache, clear-dnsclientcache]
wp: [B1-K2-W1, B1-K2-W2]
related: [dns-recordtypen-uitleg, dns-resolving-proces, dns-cache-legen-windows, nslookup-dig, migratieplan-opstellen, dns-werkt-niet-diagnosepad]
rights: Records aanpassen vereist beheerrechten bij de DNS-host
status: official
errorcodes: [NXDOMAIN]
source: RFC 1035 Domain Names - Implementation and Specification | https://www.rfc-editor.org/rfc/rfc1035 | official | niet live gecontroleerd (2026-12)
source: RFC 2308 Negative Caching of DNS Queries | https://www.rfc-editor.org/rfc/rfc2308 | official | niet live gecontroleerd (2026-12)
---
## Doel

Elk DNS-antwoord heeft een TTL (time to live) in seconden. Zolang die loopt, mogen resolvers en clients het antwoord uit hun cache gebruiken. Daarom is een DNS-wijziging niet direct overal zichtbaar. Met een goede planning houd je de overlap kort.

## Hoe het werkt

- Een resolver bewaart een antwoord tot de TTL op is en vraagt dan opnieuw.
- Een TTL van 3600 betekent dat sommige gebruikers tot een uur het oude antwoord kunnen houden, nadat je het record hebt gewijzigd.
- Een antwoord dat zegt dat een naam niet bestaat (NXDOMAIN) wordt ook gecachet. Die duur volgt uit de SOA-gegevens van de zone (negatieve caching).
- Een resolver kan de TTL in de praktijk soms langer of korter aanhouden dan jij instelt.

## TTL controleren

```powershell safe
Resolve-DnsName -Name www.example.com -Type A
```

```bash safe
dig www.example.com A
```

In beide uitvoeren zie je de resterende TTL van het antwoord. Vraag je meerdere keren achter elkaar aan dezelfde resolver, dan loopt die waarde terug tot de cache vernieuwd wordt.

## Wijziging plannen

1. Noteer de huidige TTL van het record.
2. Verlaag de TTL ruim vóór de wijziging, minstens zo lang als de oude TTL, bijvoorbeeld naar 300 seconden.
3. Wacht tot de oude TTL is verstreken zodat alle caches de korte TTL kennen.
4. Voer de wijziging uit (nieuw IP-adres of nieuwe doelnaam).
5. Controleer op meerdere resolvers dat het nieuwe antwoord komt.
6. Laat de oude server nog even actief, voor gebruikers met een cache.
7. Zet de TTL na een rustige periode weer terug naar de normale waarde.

## Voorbeeld van de controle bij een wijziging

```powershell safe
Resolve-DnsName -Name www.example.com -Type A -Server 1.1.1.1 -DnsOnly
Resolve-DnsName -Name www.example.com -Type A -Server 8.8.8.8 -DnsOnly
```

Een client die nog het oude adres geeft, kun je helpen met:

```cmd change
ipconfig /flushdns
```

Dit leegt alleen de cache op die client, niet die van de resolver of het netwerk.

## Veelvoorkomende fouten

- De TTL pas verlagen op het moment van de wijziging: dan helpt het pas na de oude TTL.
- De oude server direct uitzetten, waardoor gebruikers met een cache een fout zien.
- Vergeten dat er ook een CNAME of een tweede record (bijvoorbeeld AAAA) naar het oude adres wijst.
- Een lage TTL voor altijd laten staan: meer DNS-verkeer en meer afhankelijkheid van de DNS-server.
- Een nieuwe naam aanmaken nadat een client al NXDOMAIN heeft gecachet: die client moet wachten op de negatieve cache.

## Controle achteraf

Controleer vanaf meerdere locaties en resolvers dat het nieuwe antwoord wordt gegeven, dat de applicatie werkt op het nieuwe adres en dat de TTL weer op de normale waarde staat. Leg de wijziging vast in het wijzigingsverzoek.

---
id: ipv6-adresplan-prefix-ontwerp
title: IPv6-adresplan: prefix per locatie en per VLAN
category: netwerken
subcategory: IPv6
description: Hoe je een IPv6-adresplan opbouwt met een /48 per locatie en een /64 per VLAN, welke adresbereiken je kent (GUA, ULA, link-local) en welke keuzes je documenteert.
kind: template
platform: Platformonafhankelijk
version: IPv6 volgens RFC 4291
difficulty: gemiddeld
tech: [IPv6, SLAAC, DHCPv6]
tags: [ipv6, adresplan, prefix, /48, /64, /56, vlan, subnet, gua, ula, link-local, fe80, fd00, documentatie prefix, 2001:db8, prefix delegation, ontwerp, adresplanning, slaac]
wp: [B1-K2-W1, P2-K1-W1]
related: [ipv6-basis, ipv6-subnetting-slaac-dhcpv6, ipv6-router-advertisement-nd-diagnose, ip-adresplan-sjabloon, vlan-subnetplan-vlsm, subnetting-cidr]
rights: Geen
status: official
errorcodes: []
source: RFC 4291 IP Version 6 Addressing Architecture | https://www.rfc-editor.org/rfc/rfc4291 | official | niet live gecontroleerd (2026-12)
source: RFC 6177 IPv6 Address Assignment to End Sites | https://www.rfc-editor.org/rfc/rfc6177 | official | niet live gecontroleerd (2026-12)
---
## Doel

IPv6 geeft ruim voldoende adresruimte, dus je plant op overzicht en niet op zuinigheid. Een vast patroon maakt het adresplan leesbaar, makkelijk te filteren in firewallregels en geschikt voor uitbreiding. De voorbeelden gebruiken de documentatieprefix `2001:db8::/32`, die niet echt gebruikt wordt.

## Basisregels

- Een LAN-segment (VLAN) krijgt altijd een **/64**. SLAAC werkt alleen met een /64.
- Een locatie krijgt meestal een **/48** (65.536 mogelijke /64's) of, bij kleine locaties of thuiskantoren, een /56. De provider bepaalt wat je krijgt.
- Gebruik de ruimte tussen /48 en /64 voor het VLAN of de functie.

## Adrestypen om te kennen

| Type | Bereik | Gebruik |
|---|---|---|
| Global unicast (GUA) | Door de provider toegewezen | Internetroutering |
| Unique local (ULA) | `fc00::/7` (in de praktijk `fd00::/8`) | Intern gebruik, niet door het internet gerouteerd |
| Link-local | `fe80::/10` | Alleen op het eigen segment, onderdeel van elk IPv6-interface |
| Documentatie | `2001:db8::/32` | Voorbeelden en handleidingen |

## Voorbeeld van een plan

Neem locatie Amsterdam met `2001:db8:a100::/48`. Het VLAN-nummer wordt in het vierde blok gebruikt, zodat het verband zichtbaar is.

| VLAN | Functie | Prefix |
|---|---|---|
| 10 | Gebruikers | `2001:db8:a100:10::/64` |
| 20 | Servers | `2001:db8:a100:20::/64` |
| 30 | Voice | `2001:db8:a100:30::/64` |
| 99 | Beheer | `2001:db8:a100:99::/64` |

Hier is het VLAN-nummer als decimaal getal letterlijk in het hexadecimale blok geschreven. Dat is een leesbaarheidsafspraak, geen eis.

## Wat je vastlegt in het plan

- Welke prefix de provider geeft (GUA) en of er ook een ULA wordt gebruikt.
- Per VLAN de prefix, het gateway-adres en hoe adressen worden toegekend (SLAAC, DHCPv6 of statisch).
- Vaste adressen voor servers en netwerkapparatuur, bijvoorbeeld altijd `::1` voor de gateway.
- Welke diensten via DNS (AAAA-records) bereikbaar zijn.
- De firewallregels voor IPv6: IPv6 vereist eigen regels, de IPv4-regels gelden niet automatisch.

## Controleren op een host

```powershell safe
Get-NetIPAddress -AddressFamily IPv6 | Select-Object InterfaceAlias, IPAddress, PrefixLength
```

```bash safe
ip -6 addr show
```

## Veelvoorkomende fouten

- Een kleinere prefix dan /64 op een LAN gebruiken, waardoor SLAAC niet werkt.
- IPv6 inschakelen zonder firewallregels: hosts zijn dan rechtstreeks bereikbaar.
- Alleen IPv4 documenteren en IPv6-adressen later onbekend laten rondzwerven.
- Adressen met de hand in het ongestructureerde bereik kiezen zonder plan.

## Controle achteraf

Controleer dat elk VLAN de juiste prefix adverteert, dat clients een adres in die prefix krijgen en dat het plan is opgenomen in de netwerkdocumentatie.

---
id: sysmon-installatie-events-concept
title: Sysmon: installeren, configureren en events lezen
category: security
subcategory: Logging en detectie
description: Wat Sysmon toevoegt aan het Windows-logboek, hoe je het installeert met een configuratiebestand, welke event-ID's je het eerst bekijkt en hoe je ze met PowerShell uitleest.
kind: procedure
platform: Windows 10/11, Windows Server
version: Sysmon (Sysinternals)
difficulty: gevorderd
tech: [Sysmon, Sysinternals, Windows Event Log, PowerShell]
tags: [sysmon, sysinternals, system monitor, logging, detectie, process create, event id 1, event id 3, event id 11, event id 22, netwerkverbinding, dns query, bestand aanmaken, configuratie xml, threat hunting, forensics, siem]
wp: [P2-K2-W1, P2-K2-W2]
related: [logbeheer-siem-concept, event-viewer-get-winevent-wevtutil, windows-auditbeleid-auditpol-4688, verdachte-processen-netwerkverbindingen, edr-xdr-antivirus-detectie]
rights: Installeren vereist beheerrechten
status: official
errorcodes: []
source: Sysmon (Sysinternals) | https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon | official | niet live gecontroleerd (2026-12)
---
## Doel

Sysmon (System Monitor) is een Sysinternals-service en -driver die gedetailleerde events schrijft over procescreatie, netwerkverbindingen en bestandswijzigingen. Het vult het gewone Windows-logboek aan en is nuttig voor onderzoek naar verdachte activiteit en voor een SIEM. Het blokkeert niets: Sysmon legt alleen vast.

> [!LET OP] Sysmon logt zonder goede configuratie veel. Test eerst op een testsysteem, bepaal wat je wilt vastleggen en stem de logopslag af.

## Belangrijke event-ID's

| Event-ID | Betekenis |
|---|---|
| 1 | Process create (met commandoregel en bovenliggend proces) |
| 3 | Network connection |
| 7 | Image loaded |
| 11 | File create |
| 13 | Registry value set |
| 22 | DNS query |

Het logboek heet `Microsoft-Windows-Sysmon/Operational`.

## Installeren

Download Sysmon uit de officiële Sysinternals-bron en controleer de herkomst. Pak het uit op een beheerlocatie.

```cmd change admin
sysmon64.exe -accepteula -i sysmonconfig.xml
```

Een configuratie later vervangen:

```cmd change admin
sysmon64.exe -c sysmonconfig.xml
```

De huidige configuratie tonen:

```cmd safe admin
sysmon64.exe -c
```

Verwijderen:

```cmd change admin
sysmon64.exe -u
```

## Opbouw van een configuratiebestand

Het configuratiebestand is XML. Een minimale skeletstructuur ziet er zo uit; de waarde van `schemaversion` en de beschikbare regels hangen af van de Sysmon-versie.

```xml
<Sysmon>
  <EventFiltering>
    <RuleGroup name="" groupRelation="or">
      <ProcessCreate onmatch="exclude">
      </ProcessCreate>
    </RuleGroup>
  </EventFiltering>
</Sysmon>
```

Een `exclude`-regel zonder voorwaarden logt alles van dat type. Een `include`-regel logt alleen wat overeenkomt. Maak niet zelf een config van nul: gebruik een door de community onderhouden voorbeeld als basis en pas die aan.

> [!VERIFIEER] Controleer de actuele XML-syntaxis en het `schemaversion`-veld in de documentatie van de Sysmon-versie die je gebruikt.

## Events lezen

```powershell safe admin
Get-WinEvent -LogName "Microsoft-Windows-Sysmon/Operational" -MaxEvents 20
```

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = "Microsoft-Windows-Sysmon/Operational"; Id = 1 } -MaxEvents 10 | Format-List TimeCreated, Message
```

## Veelvoorkomende fouten

- Sysmon met een lege of te ruime configuratie uitrollen: de logs lopen vol.
- De maximale logbestandsgrootte niet verhogen, waardoor oude events snel worden overschreven.
- Sysmon installeren maar de events niet doorsturen: bij een gecompromitteerde machine zijn lokale logs onbetrouwbaar.
- Aannemen dat Sysmon aanvallen blokkeert.

## Controle achteraf

Controleer met `Get-Service sysmon64` (of `Sysmon`) dat de service draait en dat er events binnenkomen. Controleer dat de config actief is met `sysmon64.exe -c`, dat het logboek groot genoeg is en dat events naar centrale logging gaan.

---
id: windows-auditbeleid-auditpol-4688
title: Windows-auditbeleid met auditpol en procescreatie (event 4688)
category: security
subcategory: Logging en detectie
description: Auditinstellingen bekijken en aanpassen met auditpol, procescreatie met commandoregel vastleggen en de belangrijkste Security-event-ID's lezen met PowerShell.
kind: procedure
platform: Windows 10/11, Windows Server
version: Windows 10/11 en Server 2016+
difficulty: gevorderd
tech: [auditpol, Windows Security log, PowerShell, GPO]
tags: [auditpol, audit, auditbeleid, security log, event 4688, procescreatie, commandoregel, 4624, 4625, 4634, 4672, 4720, 4740, logon audit, advanced audit policy, gpo, reg add, get-winevent]
wp: [P2-K2-W1, P2-K2-W2]
related: [windows-security-event-ids-4624-4625, event-viewer-get-winevent-wevtutil, sysmon-installatie-events-concept, logbeheer-siem-concept, windows-event-forwarding-operation]
rights: Beheerrechten nodig om het Security-log te lezen en het beleid te wijzigen
status: official
errorcodes: []
source: auditpol | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/auditpol | official | niet live gecontroleerd (2026-12)
---
## Doel

Windows schrijft alleen security-events voor wat het auditbeleid vastlegt. Met `auditpol` zie je wat staat ingeschakeld en kun je het per subcategorie aanpassen. Een veelgebruikt voorbeeld is procescreatie (event 4688) met de volledige commandoregel.

> [!INFO] In een domein stel je het auditbeleid bij voorkeur centraal in met een GPO (Advanced Audit Policy Configuration). Lokale wijzigingen kunnen door een GPO worden overschreven.

## Huidig beleid bekijken

```cmd safe admin
auditpol /get /category:*
```

Met een subcategorie:

```cmd safe admin
auditpol /get /subcategory:"Process Creation"
```

De uitvoer toont per subcategorie `Success`, `Failure`, `Success and Failure` of `No Auditing`.

## Procescreatie inschakelen

```cmd change admin
auditpol /set /subcategory:"Process Creation" /success:enable
```

Om ook de commandoregel in event 4688 te krijgen, moet een registerwaarde worden gezet (of de overeenkomstige GPO-instelling):

```cmd change admin
reg add "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Audit" /v ProcessCreationIncludeCmdLine_Enabled /t REG_DWORD /d 1 /f
```

> [!WAARSCHUWING] Commandoregels kunnen wachtwoorden of andere gevoelige gegevens bevatten. Beperk toegang tot het Security-log en leg de bewaartermijn vast.

## Veelgebruikte event-ID's in het Security-log

| ID | Betekenis |
|---|---|
| 4624 | Succesvolle aanmelding |
| 4625 | Mislukte aanmelding |
| 4634 | Afmelding |
| 4672 | Speciale rechten toegewezen bij aanmelding |
| 4688 | Nieuw proces aangemaakt |
| 4720 | Gebruikersaccount aangemaakt |
| 4740 | Gebruikersaccount geblokkeerd (lockout) |

## Events lezen

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4688; StartTime = (Get-Date).AddHours(-1) } -MaxEvents 20 | Format-List TimeCreated, Message
```

Verwacht: een lijst met events van het laatste uur. Als de lijst leeg blijft, is de auditing niet actief of is er niets gestart. Zonder beheerrechten krijg je een toegangsfout.

## Veelvoorkomende fouten

- Auditing aanzetten maar de logbestandsgrootte niet verhogen: oude events verdwijnen snel.
- Wel 4688 inschakelen maar de commandoregel-instelling vergeten, waardoor het event weinig waarde heeft.
- Alleen lokaal kijken en niets doorsturen naar centrale logging.
- Een GPO die de lokale `auditpol`-instelling terugzet.

## Controle achteraf

Start een onschuldig programma, zoek het event 4688 op en controleer of het gewenste veld aanwezig is. Controleer met `auditpol /get` dat de instelling blijft staan na een herstart en na `gpupdate`.

---
id: windows-defender-scan-update-cmdlets
title: Microsoft Defender Antivirus bedienen met PowerShell
category: windows
subcategory: Beveiliging
description: Handtekeningen bijwerken, een snelle of volledige scan starten en bevindingen bekijken met de Defender-cmdlets Update-MpSignature, Start-MpScan, Get-MpThreat en Get-MpThreatDetection.
kind: command
platform: Windows 10/11, Windows Server
version: Defender-module
difficulty: gemiddeld
tech: [PowerShell, Microsoft Defender, Start-MpScan]
tags: [defender, microsoft defender, antivirus, start-mpscan, update-mpsignature, get-mpthreat, get-mpthreatdetection, get-mpcomputerstatus, set-mppreference, get-mppreference, quick scan, full scan, handtekeningen, malware, scan, uitsluitingen]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, edr-xdr-antivirus-detectie, malware-ransomware-incident-procedure, microsoft-defender-asr-regels-uitrol]
rights: Voor de meeste cmdlets zijn beheerrechten nodig
status: official
errorcodes: []
source: Defender-module cmdlets | https://learn.microsoft.com/en-us/powershell/module/defender/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Met de Defender-cmdlets controleer je de status van Microsoft Defender Antivirus, werk je handtekeningen bij, start je een scan en bekijk je wat er is gevonden. De status zelf staat in `windows-defender-mpcomputerstatus`; dit artikel gaat over bijwerken, scannen en bevindingen.

## Handtekeningen bijwerken

```powershell change admin
Update-MpSignature
```

Controleer daarna de status:

```powershell safe
Get-MpComputerStatus | Select-Object AMServiceEnabled, AntivirusSignatureLastUpdated, AntivirusSignatureVersion
```

## Scan starten

```powershell change admin
Start-MpScan -ScanType QuickScan
```

Een volledige scan duurt langer en belast het systeem:

```powershell change admin
Start-MpScan -ScanType FullScan
```

Een scan van een map:

```powershell change admin
Start-MpScan -ScanType CustomScan -ScanPath "C:\Gedownload"
```

## Bevindingen bekijken

```powershell safe admin
Get-MpThreatDetection
Get-MpThreat
```

`Get-MpThreatDetection` toont detecties met tijdstip en betrokken bronnen. `Get-MpThreat` toont de dreigingen die Defender kent op dit systeem.

## Instellingen bekijken

```powershell safe admin
Get-MpPreference | Select-Object DisableRealtimeMonitoring, ExclusionPath, ExclusionExtension
```

Uitsluitingen (exclusions) zijn een risico: malware kan zich in een uitgesloten map nestelen. Controleer of de lijst alleen bewuste uitzonderingen bevat.

> [!WAARSCHUWING] Zet realtimebeveiliging niet uit om een probleem op te lossen. Als een applicatie hinder ondervindt, onderzoek dan welk bestand wordt geblokkeerd en maak zo nodig een beperkte, gedocumenteerde uitzondering.

## Veelvoorkomende fouten

- `Update-MpSignature` of `Start-MpScan` zonder beheerrechten starten.
- Een volledige scan midden op de werkdag op een trage laptop.
- Uitsluitingen voor een hele schijf of een map als `C:\Temp` zonder reden.
- Defender in een omgeving met een ander antivirusproduct: de status kan afwijken omdat Defender dan passief draait.

## Controle achteraf

Controleer dat de handtekeningen recent zijn bijgewerkt, dat de scan geen openstaande dreigingen toont en dat de realtimebeveiliging aan staat.

---
id: applocker-wdac-toepassingsbeheer-concept
title: Toepassingsbeheer met AppLocker en WDAC (concept)
category: security
subcategory: Hardening
description: Wat toepassingsbeheer inhoudt, hoe AppLocker-regels, audit- en blokmodus werken, het verschil met WDAC, en hoe je een beleid veilig uitrolt en controleert.
kind: concept
platform: Windows 10/11, Windows Server
version: AppLocker en WDAC
difficulty: gevorderd
tech: [AppLocker, WDAC, Windows, PowerShell]
tags: [applocker, wdac, windows defender application control, app control, toepassingsbeheer, whitelisting, allowlist, hardening, regels, publisher, path, hash, audit modus, enforce, applocker events, 8003, 8004, appidsvc, ransomware]
wp: [P2-K2-W1, B1-K1-W3]
related: [hardening-checklist-windows-linux, cis-benchmarks-security-baselines, windows-defender-scan-update-cmdlets, microsoft-defender-asr-regels-uitrol, gpo-beheer-powershell]
rights: Beleid beheren vereist beheerrechten
status: unverified
errorcodes: []
source: AppLocker overzicht | https://learn.microsoft.com/en-us/windows/security/application-security/application-control/app-control-for-business/applocker/applocker-overview | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Toepassingsbeheer bepaalt welke programma's, scripts en installers op een systeem mogen draaien. Dat beperkt de schade van malware en ongewenste software. Dit artikel geeft het concept en een veilige aanpak. Details en beschikbaarheid per Windows-editie vind je in de actuele documentatie van de fabrikant.

> [!VERIFIEER] Controleer de actuele URL's, de beschikbaarheid per Windows-editie en de naamgeving (WDAC heet in nieuwere documentatie App Control for Business) in de Microsoft-documentatie.

## Twee technieken

| Techniek | Kenmerk |
|---|---|
| AppLocker | Regels per gebruiker of groep op basis van uitgever (publisher), pad of bestandshash. Wordt vaak via GPO beheerd |
| WDAC | Beleid dat op systeemniveau wordt afgedwongen, strenger en minder omzeilbaar, met een eigen beleidsformaat |

## Regelcollecties bij AppLocker

AppLocker kent aparte collecties voor uitvoerbare bestanden, Windows Installer-bestanden, scripts, verpakte apps en DLL's. Begin met uitvoerbare bestanden en scripts. DLL-regels geven meer overhead en meer kans op problemen.

## Veilige aanpak

1. Start in **auditmodus** (alleen loggen, niets blokkeren).
2. Maak standaardregels en voeg regels toe voor je eigen applicaties, bij voorkeur op basis van uitgever.
3. Bekijk de auditlogs en pas de regels aan.
4. Test met een kleine pilotgroep.
5. Schakel pas daarna over op afdwingen (enforce).
6. Leg vast wie uitzonderingen mag goedkeuren.

AppLocker heeft de service `Application Identity` (AppIDSvc) nodig.

```powershell safe
Get-Service AppIDSvc
```

## Beleid controleren

```powershell safe
Get-AppLockerPolicy -Effective -Xml
```

Een bestand of pad testen tegen het beleid:

```powershell safe
Test-AppLockerPolicy -XmlPolicy .\policy.xml -Path "C:\Programmas\voorbeeld.exe" -User Everyone
```

Events staan in de logboeken onder `Applications and Services Logs > Microsoft > Windows > AppLocker`. In de praktijk betekent event 8003 dat een bestand in auditmodus geblokkeerd zou zijn en event 8004 dat het echt is geblokkeerd.

## Veelvoorkomende fouten

- Direct enforce zonder auditperiode: beheerprogramma's en updates falen.
- Padregels in schrijfbare mappen: een gebruiker kan daar een eigen programma neerzetten.
- Geen proces voor uitzonderingen: gebruikers vragen steeds om tijdelijke vrijstelling.
- Beheerders vrijstellen en daarna vergeten dat hun accounts ook risico lopen.

## Controle achteraf

Controleer dat de service draait, dat het beleid op de doelsystemen is toegepast (`gpresult`) en dat in de logs geen onverwachte blokkades staan. Test dat een niet-toegestaan programma daadwerkelijk wordt tegengehouden.

---
id: lynis-linux-audit-concept
title: Linux-hardening controleren met Lynis
category: security
subcategory: Hardening
description: Wat Lynis is, hoe je een audit draait op je eigen Linux-systeem, hoe je de uitvoer (warnings, suggestions, hardening index) leest en hoe je bevindingen opvolgt.
kind: procedure
platform: Linux
version: Lynis
difficulty: gemiddeld
tech: [Lynis, Linux, bash]
tags: [lynis, linux, hardening, audit, security audit, hardening index, warnings, suggestions, cisofy, compliance, ssh, firewall, kernel, pakketten, kwetsbaarheden, auditing]
wp: [P2-K2-W1, B1-K2-W2]
related: [ssh-hardening, linux-ufw-firewall, linux-fail2ban-ssh-bescherming, hardening-checklist-windows-linux, cis-benchmarks-security-baselines, linux-sysctl-configuratie-veilig-wijzigen]
rights: Draai alleen op eigen of toegestane systemen
status: official
errorcodes: []
source: Lynis | https://cisofy.com/lynis/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Lynis is een open-source auditprogramma voor Unix-achtige systemen. Het controleert instellingen (SSH, firewall, kernel, pakketten, bestandsrechten en meer) en geeft een lijst met waarschuwingen en suggesties. Lynis wijzigt zelf niets: het leest en rapporteert. Gebruik het op systemen die je zelf beheert.

## Installeren

Op Debian en Ubuntu staat Lynis meestal in de pakketbronnen, maar die versie kan ouder zijn dan de actuele release.

```bash change admin
sudo apt install lynis
```

## Audit uitvoeren

```bash safe admin
sudo lynis audit system
```

De audit loopt in stappen door het systeem en vraagt soms om een toets. Een volledige run duurt enkele minuten.

## Uitvoer lezen

Aan het eind staat een samenvatting. Belangrijke onderdelen:

| Onderdeel | Betekenis |
|---|---|
| Warnings | Dingen die je serieus moet bekijken |
| Suggestions | Verbeteringen die je kunt overwegen |
| Hardening index | Een score als indicatie van de algemene status, geen garantie |
| Test-ID tussen haakjes | Verwijzing naar de uitgevoerde test voor meer uitleg |

Logs en het rapport worden standaard opgeslagen in `/var/log/lynis.log` en `/var/log/lynis-report.dat`.

```bash safe admin
sudo less /var/log/lynis-report.dat
```

Meer uitleg bij één suggestie krijg je met de test-ID:

```bash safe
lynis show details TEST-ID
```

Vervang `TEST-ID` door een ID uit de uitvoer.

> [!INFO] Een hogere index betekent niet automatisch een veilig systeem, en een lagere index niet automatisch een onveilig systeem. Beoordeel elke bevinding op risico en op de rol van het systeem.

## Opvolgen

1. Sorteer op warnings en op onderwerpen die externe toegang raken (SSH, firewall, open poorten).
2. Pas instellingen aan via de gewone beheerprocedures, met een wijzigingsverzoek en een back-up van de configuratie.
3. Draai Lynis opnieuw en vergelijk.
4. Leg bewuste uitzonderingen vast met reden.

## Veelvoorkomende fouten

- Alle suggesties blind doorvoeren en een dienst breken (bijvoorbeeld SSH of een applicatie).
- Draaien op een systeem waar je geen toestemming voor hebt.
- Het rapport bewaren op het systeem zelf: het bevat informatie die voor een aanvaller nuttig is. Bewaar het beperkt en beveiligd.
- Eenmalig draaien en nooit herhalen.

## Controle achteraf

Draai de audit opnieuw na de aanpassingen, controleer dat de diensten nog werken en leg de nieuwe uitkomst vast.

---
id: cve-cvss-kwetsbaarheden-uitleg
title: CVE, CVSS en het beoordelen van kwetsbaarheden
category: security
subcategory: Kwetsbaarhedenbeheer
description: Wat een CVE-nummer is, hoe CVSS-scores en -vectoren worden gelezen, waarom een score niet het hele risico bepaalt en hoe je patches prioriteert.
kind: concept
platform: Platformonafhankelijk
version: CVSS v3.1 en v4.0
difficulty: gemiddeld
tech: [CVE, CVSS, NVD]
tags: [cve, cvss, cvss 3.1, cvss 4.0, nvd, kwetsbaarheid, vulnerability, score, vector, base score, kritiek, hoog, medium, laag, severity, exploit, zero-day, kev, epss, patch, prioriteit, risico]
wp: [P2-K2-W1, B1-K3-W2]
related: [kwetsbaarheden-scannen-nmap, kwetsbaarhedenbevindingen-opvolgen, patchmanagement-procedure, technische-risicoanalyse, security-awareness-checklist]
rights: Geen
status: official
errorcodes: []
source: FIRST CVSS | https://www.first.org/cvss/ | official | niet live gecontroleerd (2026-12)
source: National Vulnerability Database | https://nvd.nist.gov/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij kwetsbaarheden kom je twee begrippen steeds tegen: CVE en CVSS. Dit artikel legt uit wat ze betekenen en hoe je ze gebruikt zonder alleen op de score te varen.

## CVE

Een CVE (Common Vulnerabilities and Exposures) is een uniek nummer voor een bekende kwetsbaarheid, in de vorm `CVE-JAAR-NUMMER`, bijvoorbeeld `CVE-2024-12345` (voorbeeldnummer). Leveranciers, scanners en nieuwsberichten verwijzen ernaar. Zo weet je dat ze het over dezelfde kwetsbaarheid hebben.

## CVSS

CVSS (Common Vulnerability Scoring System) geeft een kwetsbaarheid een score van 0,0 tot 10,0 op basis van eigenschappen zoals hoe die wordt misbruikt en wat de gevolgen zijn. De ernstniveaus in CVSS v3.1:

| Score | Niveau |
|---|---|
| 0,0 | Geen |
| 0,1 tot 3,9 | Laag |
| 4,0 tot 6,9 | Gemiddeld |
| 7,0 tot 8,9 | Hoog |
| 9,0 tot 10,0 | Kritiek |

Een **vector** beschrijft hoe de score is opgebouwd. Voorbeeld voor CVSS v3.1:

```text
CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H
```

| Onderdeel | Betekenis in dit voorbeeld |
|---|---|
| AV:N | Aanvalsvector netwerk: vanaf afstand te misbruiken |
| AC:L | Lage complexiteit |
| PR:N | Geen rechten nodig |
| UI:N | Geen actie van een gebruiker nodig |
| C:H, I:H, A:H | Hoge impact op vertrouwelijkheid, integriteit en beschikbaarheid |

Deze combinatie levert een score van 9,8 op (kritiek).

De *base score* beschrijft de kwetsbaarheid zelf. Er zijn ook temporele en omgevingsmetrics om rekening te houden met actuele exploits en jouw eigen situatie. CVSS v4.0 is een nieuwere versie met aangepaste metrics; controleer welke versie een bron gebruikt voor je scores vergelijkt.

## Een score is niet het hele risico

Kijk voor prioriteit ook naar:

- Is er al misbruik bekend (bijvoorbeeld de lijst van de Amerikaanse CISA met actief misbruikte kwetsbaarheden)?
- Is het systeem bereikbaar vanaf internet of alleen intern?
- Hoe belangrijk zijn het systeem en de data?
- Zijn er compenserende maatregelen zoals segmentatie of een WAF?
- Is er een patch beschikbaar, en wat is de bijwerking?

## Controleren welke updates op een Windows-systeem staan

```powershell safe
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 10
```

## Veelvoorkomende fouten

- Alleen op de score sorteren en een hoge score op een geïsoleerd testsysteem eerst patchen.
- Een lage score negeren die samen met een andere kwetsbaarheid een aanvalsketen vormt.
- Scans zien als eenmalige actie in plaats van een proces.
- Geen eigenaar of termijn per bevinding vastleggen.

## Controle achteraf

Controleer na het patchen met een nieuwe scan dat de kwetsbaarheid verdwenen is, en leg het resultaat vast in het bevindingenregister. Zie `kwetsbaarhedenbevindingen-opvolgen` voor de opvolging.

---
id: phishing-herkennen-gebruikersinstructie
title: Phishing herkennen: instructie voor gebruikers
category: security
subcategory: Awareness
description: Een korte instructie voor medewerkers met herkenningspunten van phishing, wat je wel en niet doet, hoe je meldt en een voorbeeldtekst die een servicedeskmedewerker kan gebruiken.
kind: template
platform: Platformonafhankelijk
version: Algemeen
difficulty: beginner
tech: [E-mail, Phishing, Awareness]
tags: [phishing, spear phishing, smishing, vishing, nepmail, verdachte mail, link, bijlage, afzender, urgentie, melden, gebruikersinstructie, awareness, voorlichting, qr-code, quishing, ceo-fraude, factuurfraude]
wp: [B1-K1-W2, P2-K2-W1]
related: [phishingincident-procedure, emailbeveiliging-spf-dkim-dmarc, gecompromitteerd-account-afhandelen, mfa-authenticatie, security-awareness-checklist, gebruikersinstructie-schrijven]
rights: Geen
status: unverified
errorcodes: []
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Gebruikers zijn de laatste verdedigingslinie tegen phishing. Deze instructie is geschreven op beginnersniveau en past in een handleiding of een bericht aan medewerkers. Pas namen, meldadres en procedure aan op jouw organisatie.

> [!VERIFIEER] Dit is een praktijkinstructie. Controleer de meldprocedure en de actuele adviezen van bijvoorbeeld het NCSC voor je dit uitdeelt.

## Herkenningspunten

| Signaal | Voorbeeld |
|---|---|
| Druk of dreiging | "Uw account wordt vandaag geblokkeerd" |
| Onverwacht verzoek om geld of gegevens | Nieuw rekeningnummer, cadeaukaarten, wachtwoord invullen |
| Afzenderadres klopt niet | Naam is bekend, e-mailadres wijkt af of komt van een ander domein |
| Link wijst ergens anders heen | De tekst zegt één adres, de link (muis erboven houden) een ander |
| Onverwachte bijlage | Factuur, voicemail of "document" dat je niet verwachtte |
| Aanhef en taal | Algemene aanhef, vreemde zinnen, onverwachte tekens |
| QR-code in een bericht | Leidt naar een onbekende pagina |

Ook sms, telefoontjes en berichten via chat kunnen phishing zijn.

## Wat je doet

1. Stop. Klik niet en open geen bijlage.
2. Controleer de afzender en het echte linkadres door de muisaanwijzer boven de link te houden.
3. Twijfel je? Neem contact op met de afzender via een kanaal dat je zelf kent, niet via de gegevens in het bericht.
4. Meld de mail volgens de afspraak (meldknop of bericht aan de servicedesk).
5. Verwijder het bericht pas nadat je het hebt gemeld.

## Als je toch hebt geklikt of iets hebt ingevuld

Dit gebeurt iedereen weleens. Belangrijk is dat je het snel meldt.

1. Meld het direct bij de servicedesk, ook als je het niet zeker weet.
2. Voer geen wachtwoord opnieuw in op de pagina waar je op klikte.
3. Verander het wachtwoord van het betrokken account via de officiële site of de vaste procedure, op een apparaat waarvan je het vertrouwt.
4. Wacht op instructies van de servicedesk.

De servicedesk volgt dan `phishingincident-procedure` en eventueel `gecompromitteerd-account-afhandelen`.

## Voorbeeldbericht voor gebruikers

```text
Onderwerp: Let op: nepmail in omloop

Collega's, er gaat een mail rond die zegt dat uw account verloopt en vraagt om in te loggen via een link. Dit is phishing.
- Klik niet op de link en open geen bijlage.
- Heeft u al geklikt of iets ingevuld? Bel direct de servicedesk.
- Twijfelt u over een mail? Stuur hem door naar het meldadres van de servicedesk.
Wij zien liever een melding te veel dan een te weinig.
```

## Veelvoorkomende fouten (gedrag)

- Uit schaamte niet melden dat je geklikt hebt.
- De mail doorsturen naar collega's "om te waarschuwen" in plaats van naar de servicedesk.
- Op de link klikken "om te kijken of het echt is".
- Meerdere gebruikers dezelfde mail laten openen zonder dat de servicedesk is gewaarschuwd.

## Controle achteraf

Controleer dat de melding is vastgelegd, dat de servicedesk de mail uit andere postvakken heeft verwijderd als dat kan, en dat gebruikers die hebben geklikt zijn geholpen.

---
id: security-awareness-checklist
title: Security-awareness: checklist voor medewerkers en beheerders
category: security
subcategory: Awareness
description: Een praktische checklist met de belangrijkste gewoonten voor medewerkers en voor IT-beheerders, om security-awareness te starten, te herhalen en te meten.
kind: template
platform: Platformonafhankelijk
version: Algemeen
difficulty: beginner
tech: [Security, Awareness]
tags: [awareness, security awareness, checklist, medewerkers, bewustzijn, wachtwoord, mfa, updates, vergrendelen, clean desk, usb, phishing, meldplicht, bring your own device, thuiswerken, publiek wifi, back-up, training]
wp: [B1-K1-W2, P2-K2-W1]
related: [phishing-herkennen-gebruikersinstructie, mfa-authenticatie, wachtwoordrichtlijnen-nist-wachtwoordmanager, cia-triad-least-privilege, avg-gdpr-privacy-voor-it-beheer, gebruikersinstructie-schrijven]
rights: Geen
status: unverified
errorcodes: []
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Techniek alleen is niet genoeg. Deze checklist helpt je een eenvoudig awareness-programma op te zetten. Gebruik de gewoonten voor medewerkers als basis voor een instructie of training. Pas de punten aan op de organisatie.

> [!VERIFIEER] Dit is een algemene praktijkchecklist. Leg hem af tegen het beleid van de organisatie.

## Gewoonten voor medewerkers

| Onderwerp | Gewoonte |
|---|---|
| Wachtwoorden | Een uniek, lang wachtwoord per dienst, liefst in een wachtwoordmanager. Nooit delen |
| Inloggen | Multifactor-authenticatie (MFA) aan zetten waar het kan |
| Mail | Niet klikken op onverwachte links of bijlagen; verdachte mail melden |
| Scherm | Vergrendel het scherm als je weggaat |
| Updates | Installeer updates en herstart wanneer dat gevraagd wordt |
| Apparaten | Geen onbekende USB-sticks aansluiten; werkgegevens niet naar privéaccounts sturen |
| Onderweg | Voorzichtig met openbare wifi; gebruik de VPN van de organisatie |
| Papier en scherm | Gevoelige gegevens niet in het zicht laten (clean desk) |
| Melden | Verlies of diefstal van een apparaat en vreemd gedrag direct melden |

## Taken voor beheerders

- Er is een duidelijke, gemakkelijke manier om incidenten te melden en die wordt bekendgemaakt.
- Nieuwe medewerkers krijgen bij start een korte instructie; iedereen krijgt jaarlijks een herhaling.
- Phishing-oefeningen worden gebruikt om te leren, niet om collega's af te rekenen.
- MFA is verplicht voor beheerdersaccounts en externe toegang.
- Back-ups worden getest, en medewerkers weten wat ze moeten doen bij een incident.
- Rechten worden bij functiewijziging en uitdiensttreding aangepast.
- Meldingen en incidenten worden gebruikt om de instructies te verbeteren.

## Meten

Kijk naar bruikbare indicatoren, zoals het aantal meldingen van verdachte mail (meer is vaak goed), het aantal medewerkers met MFA en de tijd tussen een incident en de melding. Gebruik cijfers voor verbetering en niet voor schuldigen.

## Veelvoorkomende fouten

- Eenmalig een training geven en daarna niets meer doen.
- Alleen verboden opleggen zonder uit te leggen waarom.
- Een meldprocedure die ingewikkeld is, waardoor gebruikers niet melden.
- Straffen na een melding, waardoor medewerkers fouten verbergen.

## Controle achteraf

Controleer dat de checklist is vastgesteld door de organisatie, dat medewerkers weten waar ze melden en dat er een vast moment is voor herhaling.

---
id: wachtwoordrichtlijnen-nist-wachtwoordmanager
title: Moderne wachtwoordrichtlijnen en wachtwoordmanagers
category: security
subcategory: Authenticatie
description: Wat moderne richtlijnen (zoals NIST SP 800-63B) adviseren voor wachtwoordbeleid: lengte boven complexiteit, geen verplichte periodieke wijziging, blocklists, MFA en wachtwoordmanagers.
kind: concept
platform: Platformonafhankelijk
version: NIST SP 800-63B
difficulty: beginner
tech: [Wachtwoorden, MFA, Wachtwoordmanager]
tags: [wachtwoord, wachtwoordbeleid, nist, 800-63b, passphrase, lengte, complexiteit, periodiek wijzigen, blocklist, gelekte wachtwoorden, mfa, wachtwoordmanager, hergebruik, lockout, brute force, credential stuffing, wachtwoordzin]
wp: [P2-K2-W1, B1-K1-W2]
related: [wachtwoordbeleid-laps, windows-lokaal-wachtwoordbeleid-net-accounts, password-hashing-encryptie-symmetrisch-asymmetrisch, mfa-authenticatie, security-awareness-checklist]
rights: Geen
status: official
errorcodes: []
source: NIST SP 800-63B Digital Identity Guidelines, Authentication | https://pages.nist.gov/800-63-3/sp800-63b.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Veel wachtwoordbeleid is gebaseerd op oude gewoonten (verplicht een hoofdletter, cijfer en elke 90 dagen wijzigen). Moderne richtlijnen zoals NIST SP 800-63B adviseren iets anders. Dit artikel vat de hoofdlijnen samen om een beleid te kunnen beoordelen. Werk altijd binnen het beleid en de eisen van je organisatie.

## Hoofdlijnen van de richtlijn

| Onderwerp | Advies |
|---|---|
| Lengte | Langer is beter; sta lange wachtwoorden en wachtwoordzinnen toe (NIST noemt minimaal 8 tekens voor door gebruikers gekozen wachtwoorden en dat systemen minstens 64 tekens moeten accepteren) |
| Complexiteitsregels | Dwing geen samenstelling af (bijvoorbeeld "één hoofdletter, één cijfer") |
| Periodiek wijzigen | Dwing geen wijziging op een vast interval af, maar wijzig wel na bewijs of vermoeden van een lek |
| Blocklist | Controleer nieuwe wachtwoorden op bekende gelekte of veelgebruikte wachtwoorden |
| Plakken | Sta plakken toe, zodat wachtwoordmanagers werken |
| MFA | Gebruik multifactor-authenticatie waar mogelijk |
| Verkeerde pogingen | Beperk het aantal pogingen met vertraging of tijdelijke blokkade |

> [!INFO] Controleer de actuele versie van de richtlijn. De cijfers hierboven zijn bedoeld als oriëntatie.

## Waarom lengte en uniekheid

- Aanvallers raden met lijsten van gelekte wachtwoorden (credential stuffing). Hergebruik van een wachtwoord op meerdere sites is daarom het grootste risico.
- Een wachtwoordzin van meerdere willekeurige woorden is makkelijker te onthouden dan een korte ingewikkelde reeks en vaak sterker.
- Verplicht regelmatig wisselen leidt tot voorspelbare patronen (`Welkom01`, `Welkom02`).

## Wachtwoordmanager

Een wachtwoordmanager maakt unieke, lange wachtwoorden en vult ze in. Het wachtwoord voor de manager zelf (hoofdwachtwoord) moet lang en uniek zijn, met MFA voor de kluis. Voor teams bestaan beheerde varianten met delen en herstel. Kies een product volgens het beleid van de organisatie.

## Bij een melding van een lek

1. Verander het wachtwoord van het getroffen account en van elke dienst waar het hergebruikt is.
2. Controleer op verdachte aanmeldingen.
3. Zet MFA aan als dat nog niet zo was.
4. Zie `gecompromitteerd-account-afhandelen` voor de beheerprocedure.

## Veelvoorkomende fouten

- Dezelfde wachtwoorden op privé- en werkdiensten.
- Wachtwoorden in een gedeeld spreadsheet of in een mail.
- Complexiteit eisen maar geen controle op gelekte wachtwoorden.
- MFA alleen voor beheerders en niet voor externe toegang.

## Controle achteraf

Controleer dat het beleid is vastgelegd, dat gebruikers instructie hebben gekregen en dat MFA voor kritieke toegang aan staat.

---
id: ssh-aanvallen-auth-log-analyseren-linux
title: SSH-aanvallen herkennen in de Linux auth-logs
category: security
subcategory: Logging en detectie
description: Mislukte SSH-aanmeldingen vinden en tellen per IP-adres met journalctl, grep en awk, en wat je daarna doet (fail2ban, sleutels, firewall) op je eigen server.
kind: troubleshooting
platform: Linux (Debian/Ubuntu en RHEL-familie)
version: OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, journalctl, grep, awk, bash]
tags: [ssh, auth.log, secure, journalctl, failed password, invalid user, brute force, aanvallen, logs, awk, uniq, lastb, btmp, fail2ban, ssh sleutels, poort 22, root login, logging, detectie]
wp: [P2-K2-W2, B1-K2-W2]
related: [ssh-hardening, linux-fail2ban-ssh-bescherming, linux-ssh-sleutels, linux-troubleshooting-logs, linux-ufw-firewall, logbeheer-siem-concept]
rights: Leesrechten op de logs (vaak root of sudo)
status: official
errorcodes: []
source: OpenSSH documentatie | https://www.openssh.com/manual.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een SSH-server die bereikbaar is vanaf internet krijgt binnen korte tijd inlogpogingen van bots. Dit artikel laat zien hoe je op je eigen server die pogingen vindt, telt en de volgende stap kiest. Gebruik de commando's alleen op systemen die je beheert.

## Waar de logs staan

- Debian en Ubuntu: `/var/log/auth.log`, of via `journalctl`.
- RHEL-familie: `/var/log/secure`, of via `journalctl`.
- De eenheid heet `ssh` op Debian/Ubuntu en `sshd` op RHEL.

## Mislukte pogingen bekijken

```bash safe
sudo journalctl -u ssh --since "1 hour ago" | grep "Failed password"
```

```bash safe
sudo grep "Failed password" /var/log/auth.log | tail -n 20
```

Voorbeeldregel (aangepast voorbeeld, het IP-adres komt uit het documentatiebereik):

```text output
Failed password for invalid user admin from 203.0.113.5 port 52114 ssh2
```

## Tellen per IP-adres

In bovenstaand formaat staat het IP-adres als vierde veld vanaf het einde van de regel:

```bash safe
sudo grep "Failed password" /var/log/auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -rn | head
```

Voorbeelduitvoer:

```text output
    214 203.0.113.5
     37 198.51.100.17
```

Het formaat van logregels verschilt per versie en configuratie; controleer eerst of de positie klopt.

## Geslaagde aanmeldingen controleren

```bash safe
sudo grep "Accepted" /var/log/auth.log | tail -n 20
last -n 20
```

Kijk of er aanmeldingen zijn van onbekende IP-adressen, op vreemde tijden of met onverwachte accounts.

## Wat je doet

1. Controleer eerst dat er geen geslaagde aanmelding is van een IP-adres dat je niet kent. Is die er wel, behandel het dan als incident (`incidentrespons-fasen`).
2. Zet wachtwoordauthenticatie uit en gebruik sleutels (`ssh-hardening`, `linux-ssh-sleutels`).
3. Sta root-login via SSH niet toe.
4. Beperk wie mag verbinden met een firewall (`linux-ufw-firewall`) of een VPN.
5. Gebruik `fail2ban` om herhaalde mislukte pogingen tijdelijk te blokkeren (`linux-fail2ban-ssh-bescherming`).

> [!WAARSCHUWING] Test SSH-wijzigingen met een tweede open sessie. Een fout in de configuratie of firewall kan je buitensluiten.

## Veelvoorkomende fouten

- Een IP-adres uit je eigen kantoor blokkeren door tekstmatch op een deel van het adres.
- Alleen mislukte pogingen tellen en geslaagde pogingen vergeten te controleren.
- Aanvallen zien en de poort alleen verleggen zonder echte maatregelen.
- Logs voor onderzoek verliezen doordat ze niet worden bewaard of doorgestuurd.

## Controle achteraf

Controleer dat het aantal mislukte pogingen daalt, dat alleen bedoelde gebruikers kunnen inloggen en dat de logs naar een centrale plek gaan.

---
id: windows-lokaal-wachtwoordbeleid-net-accounts
title: Lokaal wachtwoordbeleid en lockout controleren (net accounts, secedit)
category: windows
subcategory: Beveiliging
description: Het lokale wachtwoord- en lockoutbeleid van een Windows-pc of -server bekijken en aanpassen met net accounts, en het beleid exporteren met secedit.
kind: command
platform: Windows 10/11, Windows Server
version: Algemeen
difficulty: gemiddeld
tech: [net accounts, secedit, CMD, Local Security Policy]
tags: [net accounts, wachtwoordbeleid, lockout, accountvergrendeling, minpwlen, maxpwage, minpwage, lockoutthreshold, lockoutduration, lockoutwindow, secedit, lokaal beveiligingsbeleid, secpol, gpo, domein, passwordhistory]
wp: [B1-K1-W3, P2-K2-W1]
related: [wachtwoordbeleid-laps, wachtwoordrichtlijnen-nist-wachtwoordmanager, ad-account-lockout-diagnose, lokale-gebruikers-groepen, gpo-beheer-powershell]
rights: Wijzigen vereist beheerrechten
status: official
errorcodes: []
source: net accounts | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/net-accounts | official | niet live gecontroleerd (2026-12)
source: secedit | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/secedit | official | niet live gecontroleerd (2026-12)
---
## Doel

Op een pc die niet in een domein zit, geldt het lokale wachtwoord- en lockoutbeleid. Met `net accounts` zie en wijzig je dat. In een domein bepaalt meestal een GPO het beleid voor domeinaccounts; lokale instellingen kunnen dan worden overschreven.

## Beleid bekijken

```cmd safe
net accounts
```

De uitvoer toont onder andere de minimale en maximale wachtwoordleeftijd, de minimale wachtwoordlengte, de lengte van de wachtwoordgeschiedenis en de lockout-instellingen. De exacte tekst van de regels verschilt per taal en Windows-versie.

## Beleid aanpassen

> [!LET OP] In een domein geldt voor domeinaccounts het domeinbeleid. Pas lokale instellingen alleen aan als dat de bedoeling is, bijvoorbeeld op een werkgroepcomputer. Een wijziging kan gebruikers buitensluiten.

Een minimale wachtwoordlengte instellen:

```cmd change admin
net accounts /minpwlen:12
```

Lockout instellen (aantal mislukte pogingen, blokkadeduur en observatievenster, beide in minuten):

```cmd change admin
net accounts /lockoutthreshold:5
net accounts /lockoutduration:30
net accounts /lockoutwindow:30
```

Verplicht periodiek wijzigen uitzetten of instellen:

```cmd change admin
net accounts /maxpwage:UNLIMITED
```

Overweeg bij het kiezen van waarden de richtlijnen in `wachtwoordrichtlijnen-nist-wachtwoordmanager`.

## Beleid exporteren met secedit

```cmd safe admin
secedit /export /cfg "C:\Temp\secpol.cfg"
```

Het geëxporteerde bestand is leesbaar tekst met onder meer `MinimumPasswordLength` en `LockoutBadCount`. Het commando schrijft een bestand en wijzigt geen beleid. Verwijder het bestand daarna als je het niet meer nodig hebt.

## Veelvoorkomende fouten

- Een te lage lockoutdrempel instellen: een gebruiker kan zichzelf of een service-account blokkeren.
- Lokale wijzigingen doen op een domeinlid en later verbaasd zijn dat de GPO ze terugzet.
- Een beleid wijzigen zonder te weten welke accounts geraakt worden.
- Lockout en een wachtwoordwijziging verwarren met een uitgeschakeld account.

## Controle achteraf

Voer `net accounts` opnieuw uit en controleer de waarden. Test met een proefaccount dat het beleid werkt, en controleer in een domein met `gpresult /r` welk beleid werkelijk geldt.

---
id: bluetooth-usb-monitor-diagnosepad
title: Bluetooth-, USB- en monitorproblemen: diagnosepad
category: servicedesk
subcategory: Randapparatuur
description: Stappenplan met beslismomenten voor een Bluetooth-apparaat dat niet verbindt, een USB-apparaat dat niet wordt herkend en een monitor die geen beeld geeft, met controles via Apparaatbeheer en PowerShell.
kind: troubleshooting
platform: Windows 10/11
version: Algemeen
difficulty: beginner
tech: [Windows, Apparaatbeheer, PowerShell, Bluetooth, USB]
tags: [bluetooth, usb, monitor, beeldscherm, hdmi, displayport, dock, docking station, geen beeld, apparaat niet herkend, usb-fout, muis, toetsenbord, headset, koppelen, driver, apparaatbeheer, get-pnpdevice, bthserv]
wp: [B1-K1-W1, B1-K1-W3]
related: [systeeminformatie-drivers, trage-pc-diagnosepad, windows-camera-microfoon-toegang, oplossing-documenteren-escaleren, intake-checklist-meldingen]
rights: Apparaatbeheer en servicebeheer vereisen soms beheerrechten
status: practice
errorcodes: []
source: Get-PnpDevice | https://learn.microsoft.com/en-us/powershell/module/pnpdevice/get-pnpdevice | official | niet live gecontroleerd (2026-12)
---
## Doel

Randapparatuur is een veelvoorkomende bron van meldingen. Dit diagnosepad werkt van eenvoudig naar ingewikkeld en voorkomt dat je een driver herinstalleert terwijl het probleem een losse kabel is.

## Eerst de basis (alle apparaten)

1. Is het apparaat aangesloten, ingeschakeld en opgeladen (accu of batterij)?
2. Werkt het op een andere poort of een ander apparaat? Zo ja, dan ligt het aan de pc of poort; zo nee, aan het apparaat.
3. Is er een kabel, adapter of dock tussen? Sla die over als dat kan.
4. Een herstart van de pc lost veel op.

## Bluetooth

1. Staat Bluetooth aan in de instellingen en staat vliegtuigmodus uit?
2. Staat het apparaat in koppelmodus (vaak een knop lang indrukken)?
3. Verwijder een oude koppeling en koppel opnieuw.
4. Controleer de service en het apparaat:

```powershell safe
Get-Service bthserv
Get-PnpDevice -Class Bluetooth
```

De service heet "Bluetooth Support Service". Staat die op `Stopped` en moet dat anders:

```powershell change admin
Restart-Service bthserv
```

## USB

1. Probeer een andere USB-poort, liefst direct op de pc en niet via een hub.
2. Kijk in Apparaatbeheer naar een apparaat met een geel uitroepteken of een onbekend apparaat.
3. Controleer welke apparaten een fout hebben:

```powershell safe
Get-PnpDevice -PresentOnly | Where-Object Status -ne 'OK'
```

Apparaten met een andere status dan `OK` (bijvoorbeeld `Error` of `Unknown`) verdienen aandacht. Noteer de naam en zoek de driver bij de fabrikant of via Windows Update.

4. Een extern opslagapparaat of apparaat met veel stroomverbruik kan een poort zonder eigen voeding niet aan; probeer een voorziene hub of een ander apparaat.

## Monitor

1. Is de monitor aan en staat de juiste ingang (HDMI, DisplayPort) geselecteerd?
2. Controleer beide kanten van de kabel en probeer een andere kabel of poort.
3. Druk op `Windows + P` en kies het juiste projectiemodus (alleen pc-scherm, dupliceren, uitbreiden).
4. Met `Windows + Ctrl + Shift + B` herstart je het grafische stuurprogramma zonder te herstarten.
5. Staat de resolutie of verversingssnelheid te hoog voor de kabel of monitor? Verlaag die in de weergave-instellingen.
6. Bij een dock: koppel het los, wacht even en sluit opnieuw aan; controleer ook de firmware en driver van de dock.

## Beslismoment: escaleren

Escaleer naar een tweedelijns of de leverancier als het apparaat op een tweede pc ook niet werkt (waarschijnlijk defect), of als er een driver- of firmwareprobleem is dat je niet mag of kunt oplossen. Leg de uitgevoerde stappen vast.

## Veelvoorkomende fouten

- Driver herinstalleren terwijl de kabel de oorzaak is.
- Een USB-hub zonder voeding gebruiken voor apparaten die veel stroom vragen.
- Bluetooth-apparaat aan een tweede pc gekoppeld laten, waardoor het apparaat niet meer koppelt.
- De monitor testen zonder te weten of de juiste ingang is gekozen.

## Controle achteraf

Laat de gebruiker het apparaat gebruiken, controleer dat het na een herstart nog werkt en leg de oorzaak en oplossing vast in het ticket.

---
id: bsod-minidump-analyse-basis
title: BSOD-analyse: minidumps en events bekijken
category: servicedesk
subcategory: Windows-fouten
description: Hoe je na een blauw scherm (BSOD) de stopcode, het minidump-bestand en de relevante events vindt, welke eerste controles je doet en wanneer je het dumpbestand laat analyseren.
kind: troubleshooting
platform: Windows 10/11
version: Algemeen
difficulty: gevorderd
tech: [Windows, Event Viewer, PowerShell, WinDbg]
tags: [bsod, blauw scherm, blue screen, minidump, memory.dmp, stopcode, bugcheck, kernel-power, event 41, event 1001, windbg, analyze, driver, geheugen, mdsched, crash, herstart, dumpbestand]
wp: [B1-K1-W1, B1-K1-W3]
related: [blauw-scherm-stopcodes, systeeminformatie-drivers, sfc-dism-systeembestanden-herstellen, event-viewer-get-winevent-wevtutil, windows-opstartproblemen-bcdedit-winre, oplossing-documenteren-escaleren]
rights: Systeemlogs lezen en dumpbestanden openen vereist beheerrechten
status: practice
errorcodes: []
source: Windows Debugger (WinDbg) | https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een blauw scherm geeft een stopcode en laat na herstart een dumpbestand achter. Met een systematische eerste analyse kun je vaak de oorzaak (driver, geheugen, schijf of update) afbakenen. De betekenis van de stopcodes staat in `blauw-scherm-stopcodes`.

## Stap 1: noteer wat je weet

- Stopcode en eventuele bestandsnaam op het scherm.
- Wanneer begon het: na een update, nieuwe hardware of software?
- Treedt het op onder vaste omstandigheden (spelen, slaapstand, docking)?
- Gaat het om één pc of meer?

## Stap 2: vind de dumpbestanden

Kleine dumps (minidumps) staan normaal in `C:\Windows\Minidump`. Een volledig of kerneldump staat als `C:\Windows\MEMORY.DMP`. Welk type wordt geschreven, staat in de instellingen voor opstarten en herstellen.

```powershell safe
Get-ChildItem C:\Windows\Minidump | Sort-Object LastWriteTime -Descending | Select-Object Name, Length, LastWriteTime
```

## Stap 3: events bekijken

Na een crash schrijft Windows een gebeurtenis over de bugcheck, en vaak een melding van onverwacht afsluiten.

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-WER-SystemErrorReporting'; Id = 1001 } -MaxEvents 5 | Format-List TimeCreated, Message
```

Event 41 van de bron Kernel-Power wijst op een herstart zonder nette afsluiting. Dat kan ook door stroomverlies of een harde uitschakeling komen, dus niet elke 41 is een BSOD.

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41 } -MaxEvents 5 | Format-List TimeCreated, Message
```

## Stap 4: eerste controles

1. Installeer updates voor Windows en voor de drivers van de fabrikant. Een recente driverwijziging is een veel voorkomende oorzaak.
2. Draai de systeembestandcontrole (zie `sfc-dism-systeembestanden-herstellen`).
3. Controleer het geheugen met het Windows-geheugendiagnoseprogramma:

```cmd change admin
mdsched.exe
```

Het programma vraagt om een herstart en test het geheugen. Plan dit buiten werktijd.

4. Controleer de schijf (`Get-PhysicalDisk | Select FriendlyName, HealthStatus`) en de temperatuur.
5. Maak hardware zo klein mogelijk: koppel recent toegevoegde randapparatuur los.

## Stap 5: dump laten analyseren

Open een minidump met WinDbg (Windows Debugger) en voer `!analyze -v` uit. De uitvoer noemt vaak de waarschijnlijke module of driver. Zonder de juiste symbolen is de uitvoer minder bruikbaar. Neem de bevindingen in het ticket op en verwijs naar de driver of leverancier.

> [!WAARSCHUWING] Dumpbestanden kunnen gevoelige gegevens uit het geheugen bevatten. Deel ze alleen met bevoegde personen of leveranciers en bewaar ze veilig.

## Veelvoorkomende fouten

- Direct Windows opnieuw installeren zonder oorzaak te zoeken.
- Alle events 41 als blauw scherm behandelen.
- Dumpbestanden niet bewaren voor ze door opschoonsoftware worden verwijderd.
- Meerdere wijzigingen tegelijk doorvoeren, waardoor je de oorzaak niet kunt onderscheiden.

## Controle achteraf

Houd het systeem enige tijd onder observatie. Komen er geen nieuwe crashes, leg dan oorzaak en oplossing vast. Blijft het terugkomen, escaleer met de stopcode, de dump en de gedane stappen.

---
id: trage-opstart-windows-diagnose
title: Trage opstart van Windows: diagnose en aanpak
category: servicedesk
subcategory: Prestaties
description: Een trage opstart van een Windows-pc onderzoeken met opstarttijden uit het eventlog, opstartprogramma's, schijfstatus en vrije ruimte, en een aanpak die gebruikers kunnen herhalen.
kind: troubleshooting
platform: Windows 10/11
version: Algemeen
difficulty: gemiddeld
tech: [Windows, Event Viewer, PowerShell, Taakbeheer]
tags: [trage opstart, langzaam opstarten, startup, opstartprogramma's, boot time, boottijd, event 100, diagnostics-performance, snel opstarten, fast startup, taakbeheer, autostart, schijf, hdd, ssd, trage pc, inlogtijd, inloggen duurt lang]
wp: [B1-K1-W1, B1-K1-W3]
related: [trage-pc-diagnosepad, schijf-vol-windows-diagnosepad, windows-clean-boot-diagnose, services-processen-beheren, event-viewer-get-winevent-wevtutil, gebruikersprofiel-corrupt-tijdelijk-profiel]
rights: Alleen lezen voor de meeste stappen; wijzigen vereist beheerrechten
status: practice
errorcodes: []
source: Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | official | niet live gecontroleerd (2026-12)
---
## Doel

Een pc die lang over het opstarten of inloggen doet, kost iedere dag tijd. Dit diagnosepad helpt je onderscheiden of de oorzaak ligt bij de schijf, bij opstartprogramma's, bij het netwerk (bij domeinaanmelding) of bij het gebruikersprofiel. Voor een algemeen trage pc, zie `trage-pc-diagnosepad`.

## Stap 1: wanneer is het traag?

- Traag tot het inlogscherm, of na het inloggen tot het bureaublad bruikbaar is?
- Altijd, of sinds een update of nieuwe software?
- Op één pc, of bij meer gebruikers? In het laatste geval denk aan netwerk, GPO's of inlogscripts.

## Stap 2: bekijk de gemeten opstarttijd

Windows schrijft de opstartduur weg in het logboek Diagnostics-Performance. Event 100 beschrijft de totale opstarttijd.

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'Microsoft-Windows-Diagnostics-Performance/Operational'; Id = 100 } -MaxEvents 5 | Format-List TimeCreated, Message
```

In de tekst staat de opstarttijd in milliseconden. Vergelijk meerdere opstarten om te zien of het structureel is.

## Stap 3: opstartprogramma's

In Taakbeheer staat op het tabblad Opstarten per programma de opstartimpact. Programma's uitschakelen die de gebruiker niet nodig heeft, is vaak de snelste winst.

```powershell safe
Get-CimInstance Win32_StartupCommand | Select-Object Name, Command, Location
```

## Stap 4: schijf en geheugen

```powershell safe
Get-PhysicalDisk | Select-Object FriendlyName, MediaType, HealthStatus
Get-Volume | Select-Object DriveLetter, SizeRemaining, Size
```

- `MediaType` `HDD` is merkbaar trager dan `SSD`.
- Weinig vrije ruimte op de systeemschijf vertraagt veel. Zie `schijf-vol-windows-diagnosepad`.
- Controleer in Taakbeheer of het geheugen vol zit.

## Stap 5: bij domeinpc's

Een trage aanmelding komt vaak door een traag netwerk, een niet bereikbare domeincontroller, grote profielen of inlogscripts. Controleer of de pc de domeincontroller snel vindt (DNS) en kijk naar GPO-verwerking met `gpresult`. Zie `gpupdate-gpresult` en `dns-werkt-niet-diagnosepad`.

## Stap 6: uitsluiten van software

Als je vermoedt dat software de oorzaak is, gebruik een schone start om te testen. Zie `windows-clean-boot-diagnose`.

## Veelvoorkomende fouten

- Alle opstartprogramma's uitzetten, inclusief beveiligingssoftware.
- Een snelle opstartoptie aanzetten of uitzetten zonder te weten wat het doet.
- De oorzaak in Windows zoeken terwijl de harde schijf bijna defect is.
- Een schone installatie doen zonder eerst te meten.

## Controle achteraf

Start de pc opnieuw op en meet de opstarttijd met het eventlog. Leg de voor- en nameting vast in het ticket. Is er geen verbetering, escaleer met de meetgegevens.

---
id: telefonische-gespreksvoering-servicedesk
title: Gespreksvoering aan de telefoon: gebruikers instrueren
category: servicedesk
subcategory: Communicatie
description: Een vaste gespreksopbouw voor de servicedesk (openen, vragen, samenvatten, instrueren, controleren en afsluiten) met voorbeeldzinnen voor gebruikers met weinig technische kennis.
kind: template
platform: Platformonafhankelijk
version: Algemeen
difficulty: beginner
tech: [Servicedesk, Communicatie]
tags: [gespreksvoering, telefoon, servicedesk, communicatie, gebruiker instrueren, klantvriendelijk, luisteren, samenvatten, doorvragen, instructie, stap voor stap, moeilijke gebruiker, taalgebruik, empathie, afsluiten]
wp: [B1-K1-W2, B1-K1-W1]
related: [gebruikersinstructie-schrijven, intake-checklist-meldingen, ticketkwaliteit-escalatiematrix, oplossing-documenteren-escaleren, kennisartikel-schrijven-kb]
rights: Geen
status: unverified
errorcodes: []
---
## Doel

Een goede gespreksopbouw maakt dat je sneller het echte probleem vindt, de gebruiker zich gehoord voelt en een instructie ook echt uitgevoerd wordt. Deze opbouw is een praktijkmodel voor B1-K1-W2 (gebruikers instrueren) en geen vaste norm.

> [!VERIFIEER] Dit is een praktijkopbouw. Pas hem aan op de afspraken van je eigen servicedesk.

## De opbouw in zes stappen

| Stap | Doel | Voorbeeldzin |
|---|---|---|
| 1. Openen | Duidelijk wie je bent en dat je helpt | "Servicedesk, u spreekt met Sam. Waarmee kan ik u helpen?" |
| 2. Luisteren en doorvragen | Het echte probleem boven water krijgen | "Wat ziet u precies op het scherm?" |
| 3. Samenvatten | Controleren dat je het goed begrijpt | "Dus als ik het goed begrijp, komt de fout sinds vanochtend bij het openen van Outlook. Klopt dat?" |
| 4. Instrueren | Kleine stappen, één tegelijk | "Klik linksonder op de Startknop. Zegt u het maar als u dat gedaan hebt." |
| 5. Controleren | Zien dat het werkt | "Kunt u nu uw mail openen?" |
| 6. Afsluiten | Afspraken, ticketnummer en vervolg | "Ik leg dit vast onder nummer ... Mocht het terugkomen, belt u ons dan met dit nummer." |

## Hoe je instrueert

- Gebruik gewone taal en leg een technisch woord uit als je het toch gebruikt.
- Geef één stap tegelijk en wacht op bevestiging voor je doorgaat.
- Benoem wat de gebruiker op het scherm moet zien ("Er verschijnt een venster met de titel ...").
- Vraag de gebruiker te herhalen wat ze doen als je het niet kunt zien.
- Laat de gebruiker de handeling uitvoeren in plaats van het zelf over te nemen, tenzij overnemen (op afstand) nodig is en toegestaan.
- Controleer na de instructie of het gelukt is en niet alleen of de gebruiker het begrepen heeft.

## Lastige situaties

| Situatie | Aanpak |
|---|---|
| Gebruiker is gefrustreerd | Erken het ("Ik snap dat dit vervelend is"), blijf rustig en noem concreet wat je gaat doen |
| Gebruiker weet het niet | Vraag naar wat ze zien of deden, niet naar wat ze denken dat de oorzaak is |
| Je weet het zelf niet | Zeg eerlijk dat je het uitzoekt of doorzet, en wanneer ze iets horen |
| Gebruiker belt vaak met hetzelfde | Zoek de oorzaak (probleem in plaats van incident), zie `itil-incident-probleem-wijziging` |

## Veelvoorkomende fouten

- Vakjargon gebruiken (DNS, cache, driver) zonder uitleg.
- Meerdere stappen tegelijk geven.
- Niet samenvatten en dus een verkeerd probleem oplossen.
- Een toezegging doen ("het is vanmiddag opgelost") die je niet kunt waarmaken.
- Het gesprek afsluiten zonder te controleren of het probleem echt weg is.

## Controle achteraf

Leg het gesprek vast in het ticket met de stappen en de uitkomst. Controleer dat de gebruiker weet wat er gebeurd is en wat de volgende stap is.

---
id: prioriteit-impact-urgentie-matrix
title: Prioriteit bepalen met impact en urgentie
category: servicedesk
subcategory: ITIL-begrippen
description: Hoe je de prioriteit van een melding bepaalt met een impact-urgentiematrix, met een voorbeeldmatrix, voorbeeldmeldingen en het verband met SLA-responstijden.
kind: reference
platform: Platformonafhankelijk
version: ITIL-begrippen, algemeen
difficulty: beginner
tech: [ITIL, Servicedesk]
tags: [prioriteit, impact, urgentie, matrix, p1, p2, p3, p4, incident, sla, responstijd, hersteltijd, escalatie, ernst, triage, major incident, prioriteitsmatrix]
wp: [B1-K1-W1, B1-K2-W2]
related: [itil-incident-probleem-wijziging, sla-kpi-afspraken, ticketkwaliteit-escalatiematrix, intake-checklist-meldingen, incidentrespons-fasen]
rights: Geen
status: unverified
errorcodes: []
---
## Doel

Niet elke melding is even dringend. Prioriteit bepaalt in welke volgorde meldingen worden opgepakt en welke afspraken (SLA) gelden. De gangbare manier is de combinatie van **impact** en **urgentie**.

> [!VERIFIEER] De tijden en namen in dit artikel zijn een voorbeeld. Gebruik die uit de eigen SLA van de organisatie.

## Begrippen

- **Impact**: hoeveel gebruikers of processen worden geraakt (een persoon, een afdeling, de hele organisatie).
- **Urgentie**: hoe snel de oplossing nodig is (kan de gebruiker even doorwerken of staat het werk stil, is er een deadline).
- **Prioriteit**: volgt uit impact en urgentie samen.

## Voorbeeldmatrix

| Impact / Urgentie | Hoog | Midden | Laag |
|---|---|---|---|
| Hoog (veel gebruikers) | P1 | P2 | P3 |
| Midden (afdeling) | P2 | P3 | P4 |
| Laag (één gebruiker) | P3 | P4 | P4 |

## Voorbeeldmeldingen

| Melding | Impact | Urgentie | Prioriteit |
|---|---|---|---|
| Het hele bedrijf kan niet inloggen | Hoog | Hoog | P1 |
| Een afdeling kan niet printen, een uitwijkprinter is er | Midden | Laag | P4 |
| Een medewerker kan niet werken, klantgesprek over een uur | Laag | Hoog | P3 |
| Vraag om een nieuwe muis | Laag | Laag | P4 |

Let op: ook dezelfde melding kan een andere prioriteit krijgen, afhankelijk van wie het meldt (bijvoorbeeld een systeem dat een betalingsproces draagt).

## Voorbeeld van doelen per prioriteit

| Prioriteit | Responstijd | Hersteltijd |
|---|---|---|
| P1 | 15 minuten | 4 uur |
| P2 | 1 uur | 8 uur |
| P3 | 4 uur | 3 werkdagen |
| P4 | 1 werkdag | 5 werkdagen |

Dit zijn fictieve getallen om de structuur te tonen. Zie `sla-kpi-afspraken` voor hoe doelen worden afgesproken.

## Hoe je de prioriteit vaststelt

1. Vraag hoeveel mensen last hebben en wat er niet kan.
2. Vraag of er een deadline of een omweg is.
3. Bepaal impact en urgentie, lees de prioriteit af en leg die vast met de reden.
4. Herbeoordeel als de situatie verandert (meer mensen getroffen, omweg gevonden).
5. Bij hoogste prioriteit (P1) volg je de afgesproken procedure voor ernstige verstoringen.

## Veelvoorkomende fouten

- Prioriteit bepalen op basis van wie het hardst belt of de functie van de melder.
- Een prioriteit eenmalig vastleggen en nooit herzien.
- Alles P1 maken, waardoor de prioriteit zijn betekenis verliest.
- Responstijd en hersteltijd door elkaar halen.

## Controle achteraf

Controleer of de gekozen prioriteit en de reden in het ticket staan en of de afgesproken tijden zijn gehaald. Bespreek afwijkingen in een evaluatie.

---
id: ticketkwaliteit-escalatiematrix
title: Ticketkwaliteit en escalatiematrix
category: servicedesk
subcategory: Procesinrichting
description: Wat een goed ticket bevat, een checklist voor de kwaliteit van een ticket, en een voorbeeld van een escalatiematrix met functionele en hiërarchische escalatie.
kind: template
platform: Platformonafhankelijk
version: Algemeen
difficulty: gemiddeld
tech: [Servicedesk, ITIL]
tags: [ticket, ticketkwaliteit, escalatie, escalatiematrix, functionele escalatie, hiërarchische escalatie, eerstelijns, tweedelijns, derdelijns, overdracht, ticketregistratie, oplossingsbeschrijving, kennisbank, doorzetten, notitie, sjabloon]
wp: [B1-K1-W1, B1-K1-W2]
related: [oplossing-documenteren-escaleren, prioriteit-impact-urgentie-matrix, intake-checklist-meldingen, itil-incident-probleem-wijziging, kennisartikel-schrijven-kb, sla-kpi-afspraken]
rights: Geen
status: unverified
errorcodes: []
---
## Doel

Een goed ticket is voor de volgende persoon zonder extra vragen te begrijpen en op te pakken. Een vaste escalatiematrix zorgt dat bekend is wie een melding oppakt als de eerstelijns niet verder komt.

> [!VERIFIEER] Dit is een praktijkmodel. Namen, rollen en tijden zijn voorbeelden; pas ze aan op je organisatie.

## Wat een goed ticket bevat

| Onderdeel | Voorbeeld |
|---|---|
| Wie meldt | Naam, afdeling en bereikbaarheid |
| Wat is het probleem | Eén duidelijke zin plus de letterlijke foutmelding |
| Wanneer begon het | Datum en tijd, en wat er is veranderd |
| Welk systeem | Apparaatnaam, applicatie en versie |
| Impact en prioriteit | Hoeveel gebruikers en welke prioriteit, met reden |
| Stappen al gedaan | Wat is geprobeerd en wat was het resultaat |
| Oplossing of vervolg | Wat is gedaan en door wie |
| Controle | Is het met de gebruiker bevestigd dat het werkt |

## Kwaliteitschecklist

- [ ] De titel zegt wat er aan de hand is (niet "probleem" of "help").
- [ ] De letterlijke foutmelding staat erin, liefst met schermafbeelding in het systeem.
- [ ] De stappen die al zijn uitgevoerd staan er, zodat ze niet worden herhaald.
- [ ] Er staan geen wachtwoorden of andere geheimen in.
- [ ] De prioriteit en de reden staan erin.
- [ ] De oplossing is zo beschreven dat een collega hem kan herhalen.
- [ ] De gebruiker heeft bevestigd dat het is opgelost.
- [ ] Bij terugkerende problemen is er een kennisartikel of een probleemticket.

## Voorbeeld van een escalatiematrix

| Situatie | Wie | Termijn (voorbeeld) |
|---|---|---|
| Niet opgelost door eerstelijns binnen 30 minuten (P3) | Tweedelijns, functionele escalatie | Direct doorzetten met alle stappen |
| P1 of P2 meldt zich | Tweedelijns plus teamleider op de hoogte stellen | Onmiddellijk |
| Responstijd dreigt verlopen | Teamleider, hiërarchische escalatie | Voor het verloopt |
| Beveiligingsincident vermoed | Securityverantwoordelijke volgens incidentprocedure | Direct, zie `incidentrespons-fasen` |
| Leverancier nodig | Leveranciersbeheerder of aangewezen contactpersoon | Volgens contract |

**Functionele escalatie** gaat naar iemand met meer kennis. **Hiërarchische escalatie** gaat naar iemand met meer beslissingsbevoegdheid.

## Veelvoorkomende fouten

- Doorzetten zonder stappen of foutmelding: de volgende lijn moet alles opnieuw vragen.
- Tickets sluiten zonder dat de gebruiker het bevestigd heeft.
- Een melding laten liggen omdat niemand eigenaar is.
- Niet escaleren uit angst voor kritiek terwijl de tijd verloopt.

## Controle achteraf

Neem periodiek een steekproef van gesloten tickets op de checklist. Bespreek terugkerende tekortkomingen in het team en verbeter de instructies.

---
id: intake-checklist-meldingen
title: Intakechecklist voor meldingen: de juiste vragen stellen
category: servicedesk
subcategory: Procesinrichting
description: Een lijst met intakevragen voor de servicedesk, onderverdeeld per type probleem (algemeen, netwerk, applicatie, hardware), om bij de eerste melding de nodige gegevens te verzamelen.
kind: template
platform: Platformonafhankelijk
version: Algemeen
difficulty: beginner
tech: [Servicedesk]
tags: [intake, intakevragen, melding, servicedesk, checklist, vragen, informatie verzamelen, eerste contact, triage, foutmelding, wat is er veranderd, apparaatnaam, ip-adres, ticket, gesprek]
wp: [B1-K1-W1, B1-K1-W2]
related: [ticketkwaliteit-escalatiematrix, telefonische-gespreksvoering-servicedesk, prioriteit-impact-urgentie-matrix, netwerk-geen-verbinding-troubleshooting, systeeminformatie-drivers]
rights: Geen
status: unverified
errorcodes: []
---
## Doel

Met een vaste set vragen vind je sneller de oorzaak en hoef je niet drie keer terug te bellen. Dit is een hulpmiddel, geen vragenlijst om af te werken: pas je vragen aan op de situatie.

> [!VERIFIEER] Praktijkchecklist zonder externe bron. Stem af met de afspraken van je servicedesk.

## Altijd vragen

1. Wat werkt er niet en wat probeert u te doen?
2. Welke foutmelding ziet u, precies zoals die op het scherm staat?
3. Sinds wanneer? Werkte het eerder, en wat is er sindsdien veranderd (update, verhuizing, nieuw apparaat)?
4. Gebeurt het steeds of af en toe? Bij iedereen of alleen bij u?
5. Wat kunt u hierdoor niet doen, en is er een deadline?
6. Is er al iets geprobeerd, zoals herstarten?
7. Hoe kan ik u bereiken?

## Netwerk en internet

- Via kabel of wifi? Werkt een ander apparaat op hetzelfde netwerk?
- Is alleen internet weg, of ook interne systemen?
- Welke melding ziet het apparaat in de verbindingsstatus?
- Op de pc, voor de beheerder te controleren: `ipconfig /all` en `Test-NetConnection`. Zie `geen-internet-diagnosepad`.

## Applicatie

- Welke applicatie en welke versie? Gaat het om één functie of de hele applicatie?
- Werkt het in de webversie of op een andere pc?
- Heeft de gebruiker een andere rol of recht gekregen of verloren?

## Hardware en randapparatuur

- Welk apparaat (merk, type, apparaatnaam of serienummer)?
- Geeft het apparaat geluid, lampjes of meldingen?
- Is het apparaat gevallen, nat geworden of net verplaatst?
- Werkt het op een andere poort of op een andere pc?

## Inloggen en account

- Welk account en welke melding? (Nooit het wachtwoord vragen.)
- Is het wachtwoord recent gewijzigd of verlopen?
- Werkt aanmelden op een andere plek of een ander apparaat?

## Gegevens die de gebruiker kan aanleveren

- Een schermafbeelding van de melding.
- De exacte tijd van de fout.
- De naam van de computer. Windows toont die in de systeeminformatie.

## Veelvoorkomende fouten

- Een oplossing voorstellen voor je de foutmelding hebt gehoord.
- Naar een wachtwoord vragen.
- Alleen vragen naar wat de gebruiker denkt dat de oorzaak is.
- De antwoorden niet in het ticket zetten.

## Controle achteraf

Controleer dat in het ticket staat: wie, wat, wanneer, wat veranderd, foutmelding, impact en reeds geprobeerde stappen.

---
id: ola-underpinning-contract-sla-keten
title: SLA, OLA en underpinning contract: de keten van afspraken
category: ontwerp
subcategory: Servicemanagement
description: Het verschil tussen SLA, OLA en underpinning contract (UC), hoe ze samenhangen, hoe beschikbaarheid in een keten wordt berekend en wat een OLA-sjabloon bevat.
kind: concept
platform: Platformonafhankelijk
version: ITIL-begrippen, algemeen
difficulty: gemiddeld
tech: [ITIL, SLA, OLA]
tags: [sla, ola, uc, underpinning contract, service level agreement, operational level agreement, leverancier, intern, beschikbaarheid, keten, serieel, hersteltijd, responstijd, servicemanagement, afspraken, sjabloon, kpi]
wp: [P2-K1-W1, B1-K2-W2]
related: [sla-kpi-afspraken, high-availability-beschikbaarheid-sla-rekenen, sli-slo-errorbudget-ontwerpen, it-leveranciersbeoordeling-matrix, service-eigenaarschap-raci-matrix, it-servicecatalogus-ontwerp]
rights: Geen
status: unverified
errorcodes: []
---
## Doel

Een afspraak met de klant is alleen haalbaar als de afspraken eronder ook kloppen. Daarom onderscheidt men drie soorten afspraken. Dit artikel legt het verband uit en geeft een rekenvoorbeeld en een sjabloon.

> [!VERIFIEER] Dit is een algemene uitleg. Controleer de definities en eisen tegen de eigen servicemanagementstandaard van de organisatie.

## De drie afspraken

| Afspraak | Tussen | Voorbeeld |
|---|---|---|
| SLA (service level agreement) | Aanbieder en klant | "Het ticketsysteem is 99,5 procent van de werkuren beschikbaar" |
| OLA (operational level agreement) | Twee interne teams | "Het netwerkteam herstelt een storing op een kernswitch binnen 2 uur" |
| UC (underpinning contract) | Aanbieder en externe leverancier | "De hostingpartij garandeert 99,9 procent beschikbaarheid" |

De SLA met de klant kan alleen worden nagekomen als de OLA's en UC's eronder minstens zo strak zijn.

## Beschikbaarheid in een keten

Hangt een dienst achter elkaar van meerdere onderdelen af, dan vermenigvuldig je de beschikbaarheden.

Voorbeeld: een applicatie is afhankelijk van hosting (99,9 procent) en een internetlijn (99,9 procent).

`0,999 x 0,999 = 0,998001`, dus ongeveer 99,8 procent. Dat is lager dan elk onderdeel afzonderlijk. Een SLA van 99,9 procent is dus niet haalbaar zonder redundantie. Zie `high-availability-beschikbaarheid-sla-rekenen`.

## Wat een OLA-sjabloon bevat

| Onderdeel | Toelichting |
|---|---|
| Partijen | Welk team levert aan welk team |
| Dienst en scope | Wat wordt geleverd en wat niet |
| Servicetijden | Wanneer is het team beschikbaar (kantooruren, piket) |
| Responstijd en hersteltijd | Per prioriteit, afgestemd op de SLA |
| Contactpersonen en escalatie | Wie, hoe te bereiken, wat bij overschrijding |
| Rapportage | Welke cijfers, hoe vaak, aan wie |
| Review | Wanneer en door wie de afspraak wordt herzien |

## Hoe je de keten controleert

1. Maak een lijst van de onderdelen waar de dienst van afhangt (zie `service-afhankelijkhedenkaart`).
2. Zoek per onderdeel de bijbehorende OLA of UC.
3. Controleer dat de doelen in de OLA's en UC's de SLA ondersteunen.
4. Leg ontbrekende afspraken vast of pas de SLA aan.

## Veelvoorkomende fouten

- Een SLA afspreken zonder te kijken naar de afhankelijkheden.
- OLA's wel hebben, maar niemand die ze bewaakt.
- Externe leveranciersgaranties (UC) ongeprobeerd aannemen: ze gelden vaak met uitzonderingen zoals gepland onderhoud.
- Doelen uit de SLA niet terugzien in de rapportage.

## Controle achteraf

Leg in een overzicht per dienst vast welke OLA's en UC's de SLA ondersteunen, en wanneer die worden herzien.

---
id: testrapport-sjabloon
title: Testrapport: sjabloon en voorbeeld
category: ontwerp
subcategory: Testen en oplevering
description: Een sjabloon voor een testrapport na een implementatie of wijziging, met scope, testgevallen, resultaten, afwijkingen en een oordeel, plus tips voor het schrijven.
kind: template
platform: Platformonafhankelijk
version: Algemeen
difficulty: gemiddeld
tech: [Testen, Documentatie]
tags: [testrapport, testplan, testresultaat, testgeval, afwijking, bevinding, acceptatie, oplevering, sjabloon, rapportage, regressietest, testomgeving, goedkeuring, testverslag, tester]
wp: [P2-K1-W1, B1-K2-W1]
related: [implementatie-testplan-sjabloon, acceptatietest-uat-fat-sat-checklist, opleverdocument-sjabloon, operational-readiness-acceptatie, wijzigingsbeheer-rfc-sjabloon]
rights: Geen
status: unverified
errorcodes: []
---
## Doel

Een testrapport legt vast wat is getest, wat het resultaat was en wat nog open staat. Het is de basis voor de beslissing om op te leveren. Het sluit aan op het testplan (`implementatie-testplan-sjabloon`).

> [!VERIFIEER] Dit is een praktijksjabloon. Pas de onderdelen aan op de afspraken van het project.

## Sjabloon

```text
TESTRAPPORT
Project / wijziging:
Datum en versie van het rapport:
Opgesteld door:
Testomgeving en versies:

1. Doel en scope
   Wat is getest, wat niet, en waarom.

2. Uitgangspunten
   Gebruikte testplan, data, rechten en beperkingen.

3. Resultaten per testgeval
   ID | Beschrijving | Verwacht resultaat | Werkelijk resultaat | Status (geslaagd / mislukt / niet getest)

4. Afwijkingen en bevindingen
   ID | Omschrijving | Ernst | Eigenaar | Status (open / opgelost / geaccepteerd)

5. Samenvatting
   Aantal geslaagd, mislukt, niet getest.

6. Oordeel en advies
   Opleveren / opleveren met voorwaarden / niet opleveren, met reden.

7. Goedkeuring
   Naam, rol, datum.
```

## Voorbeeld van een resultaatregel

| ID | Beschrijving | Verwacht | Werkelijk | Status |
|---|---|---|---|---|
| T-03 | Nieuwe gebruiker kan inloggen via VPN | Verbinding gelukt, interne server bereikbaar | Verbinding gelukt, interne server bereikbaar | Geslaagd |
| T-07 | Failover van de primaire firewall | Verkeer hervat binnen 30 seconden | Verkeer hervat na 75 seconden | Mislukt |

De namen en getallen zijn een voorbeeld.

## Tips voor het schrijven

- Beschrijf het verwachte resultaat vooraf, niet na afloop.
- Noteer bij een mislukte test hoe je de fout reproduceert en wat je zag, liefst met het exacte tijdstip.
- Geef elke afwijking een ernst en een eigenaar, zodat de beslissing over opleveren onderbouwd is.
- Vermeld wat je niet hebt getest, en dat je dat bewust deed.
- Test op een omgeving die lijkt op productie, en noteer de verschillen.

## Veelvoorkomende fouten

- Een rapport met alleen "alles werkt".
- Resultaten zonder verwachte uitkomst.
- Open afwijkingen die niet in het oordeel terugkomen.
- Geen versienummers van de geteste omgeving, waardoor de test later niet te herhalen is.

## Controle achteraf

Controleer dat elk testgeval uit het plan in het rapport staat, dat elke afwijking een eigenaar heeft en dat het oordeel past bij de uitkomsten.

---
id: opleverdocument-sjabloon
title: Opleverdocument: sjabloon voor de overdracht
category: ontwerp
subcategory: Testen en oplevering
description: Een sjabloon voor een opleverdocument bij een afgeronde implementatie, met wat is opgeleverd, instellingen, openstaande punten, beheerafspraken en een akkoordblok.
kind: template
platform: Platformonafhankelijk
version: Algemeen
difficulty: gemiddeld
tech: [Documentatie, Oplevering]
tags: [oplevering, opleverdocument, overdracht, acceptatie, akkoord, projectafsluiting, beheer, documentatie, openstaande punten, restpunten, as-built, sjabloon, garantie, handtekening, checklist]
wp: [P2-K1-W1, B1-K2-W1]
related: [testrapport-sjabloon, beheerhandleiding-overdracht-checklist, operational-readiness-acceptatie, acceptatietest-uat-fat-sat-checklist, serverinventarisatie-sjabloon, netwerkdocumentatie-kabelplan]
rights: Geen
status: unverified
errorcodes: []
---
## Doel

Een opleverdocument beschrijft wat er is opgeleverd, in welke staat en met welke afspraken voor beheer. Het is de formele afsluiting van een implementatie en het begin van de beheerfase. Sluit aan op `testrapport-sjabloon` en `beheerhandleiding-overdracht-checklist`.

> [!VERIFIEER] Praktijksjabloon. Pas aan op de contractuele en organisatorische afspraken.

## Sjabloon

```text
OPLEVERDOCUMENT
Project:
Opdrachtgever / opdrachtnemer:
Datum oplevering en versie:

1. Wat is opgeleverd
   Lijst met componenten, apparaten, diensten of functies.

2. As-built informatie
   Netwerkschema, IP-plan, serverlijst, versies, licenties.
   Verwijzing naar de documentatie (locatie).

3. Testresultaat
   Verwijzing naar het testrapport en het oordeel.

4. Openstaande punten
   ID | Omschrijving | Eigenaar | Afgesproken datum

5. Beheerafspraken
   Wie beheert wat, back-ups, monitoring, onderhoudsvensters, escalatie.

6. Overdracht van kennis
   Welke instructies of sessies zijn gegeven, aan wie.

7. Toegang en geheimen
   Hoe toegang is overgedragen (niet in dit document: geen wachtwoorden).

8. Garantie en support
   Looptijd, voorwaarden, contactgegevens.

9. Akkoord
   Naam, rol, datum en handtekening van beide partijen.
```

## Checklist voor de oplevering

- [ ] Alle documenten zijn actueel en op een afgesproken plek opgeslagen.
- [ ] De monitoring en de back-up zijn actief en de eerste back-up is met een hersteltest gecontroleerd.
- [ ] Licenties en contracten staan op de juiste naam met een einddatum.
- [ ] Tijdelijke accounts, testgegevens en tijdelijke firewallregels zijn verwijderd.
- [ ] Beheerders hebben een instructie gehad en weten waar de documentatie staat.
- [ ] Openstaande punten hebben een eigenaar en een datum.

## Veelvoorkomende fouten

- Wachtwoorden in het opleverdocument opnemen. Gebruik een kluis of wachtwoordmanager.
- Tijdelijke toegang van het projectteam laten staan.
- De oplevering ondertekenen terwijl kritieke punten nog open staan zonder afspraak.
- Documentatie die niet overeenkomt met de werkelijke situatie.

## Controle achteraf

Controleer dat beide partijen het document hebben ondertekend, dat de documentatie is overgedragen en dat de beheerorganisatie de dienst in haar overzicht heeft opgenomen.

---
id: onderhoudsvenster-patchplanning-sjabloon
title: Onderhoudsvenster en patchplanning: sjabloon
category: ontwerp
subcategory: Beheer en onderhoud
description: Een sjabloon voor een patch- en onderhoudsvensterplan met ringen (test, pilot, breed), tijdvensters, terugdraaiplan, communicatie en controle achteraf.
kind: template
platform: Platformonafhankelijk
version: Algemeen
difficulty: gemiddeld
tech: [Patchmanagement, Onderhoud]
tags: [onderhoudsvenster, maintenance window, patch, patchplanning, patch tuesday, ringen, pilot, test, uitrol, terugdraaien, rollback, communicatie, wijzigingsvenster, planning, herstart, downtime, change]
wp: [B1-K3-W2, B1-K2-W2, P2-K1-W1]
related: [patchmanagement-procedure, wijzigingsbeheer-rfc-sjabloon, wsus-groepen-goedkeuringen-gpo, windows-update-fouten-diagnosepad, backup-herstelprocedure, kwetsbaarhedenbevindingen-opvolgen]
rights: Geen
status: unverified
errorcodes: []
---
## Doel

Patchen is noodzakelijk, maar een slecht gepland onderhoud veroorzaakt zelf storingen. Een plan met ringen, vaste vensters en een terugdraaiplan houdt het risico beheersbaar. Dit sjabloon vult `patchmanagement-procedure` aan met planning en communicatie.

> [!VERIFIEER] Praktijksjabloon. Tijden en ringen zijn voorbeelden; leg vast wat past bij de organisatie.

## Ringen

| Ring | Doel | Voorbeeldgroep | Wachttijd |
|---|---|---|---|
| 0 | Testomgeving | Testsystemen en IT-beheer | Direct |
| 1 | Pilot | Enkele gebruikers van verschillende afdelingen | Enkele dagen |
| 2 | Breed | Rest van de clients | Na akkoord van de pilot |
| 3 | Kritiek | Servers en kernsystemen | Afgestemd, in een afgesproken venster |

## Sjabloon voor een patchplan

```text
PATCH- EN ONDERHOUDSPLAN
Periode / patchronde:
Verantwoordelijke en vervanger:

1. Wat wordt gepatcht
   Systemen, updates en reden (kwetsbaarheden, functies).

2. Ringen en planning
   Ring | Systemen | Datum en tijd | Duur

3. Voorbereiding
   Back-up of snapshot, vrije schijfruimte, testresultaat, goedgekeurd wijzigingsverzoek.

4. Communicatie
   Wie wordt wanneer geïnformeerd (gebruikers, servicedesk, leveranciers).

5. Uitvoering
   Stappen, volgorde van systemen, afhankelijkheden (eerst database, dan applicatie).

6. Terugdraaiplan
   Criteria voor terugdraaien, hoe, wie beslist, maximale tijd.

7. Controle na afloop
   Diensten gestart, monitoring groen, steekproef door gebruikers.

8. Afsluiting
   Resultaat, afwijkingen, geleerde punten.
```

## Voorbereiden

- Kies een tijdvenster met de minste hinder en leg het vast in de agenda en in een wijzigingsverzoek.
- Zorg voor een back-up of snapshot en test of herstel mogelijk is (zie `backup-herstelprocedure`).
- Houd rekening met afhankelijkheden: begin bij de onderkant van de keten (database, domeincontroller) en eindig bij de bovenkant (applicaties), of volg de leveranciersvolgorde.
- Zorg dat de servicedesk weet wat er gebeurt en welke meldingen te verwachten zijn.

## Controle na afloop

Controleer welke updates zijn geïnstalleerd:

```powershell safe
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 10
```

Controleer ook dat diensten draaien, dat monitoring geen nieuwe meldingen toont en dat gebruikers kunnen werken.

## Veelvoorkomende fouten

- Alle systemen tegelijk patchen, ook servers die van elkaar afhangen.
- Geen terugdraaiplan, of een plan dat niet is getest.
- Vensters die niet met gebruikers of leveranciers zijn afgestemd.
- Een mislukte update negeren omdat het venster al is afgelopen.
- Niet controleren of het systeem na een herstart wel opkomt.

## Controle achteraf

Leg in het ticket of wijzigingsverzoek vast wat is uitgevoerd, wat afweek en wat dat betekent voor de volgende ronde. Werk de lijst met open kwetsbaarheden bij.

---
id: software-uitrol-pilot-terugdraaiplan
title: Software uitrollen met pilotgroep en terugdraaiplan
category: applicaties-databases
subcategory: Software-uitrol
description: Een stappenplan voor het uitrollen van een applicatie of update in fasen, met inventarisatie van geïnstalleerde versies, pilotgroep, succescriteria en een terugdraaiplan.
kind: procedure
platform: Windows
version: Algemeen
difficulty: gemiddeld
tech: [PowerShell, Software-uitrol, Intune, winget]
tags: [uitrol, software uitrol, pilot, pilotgroep, terugdraaien, rollback, versie, inventaris, uninstall, deployment, applicatiebeheer, release, fasen, succescriteria, packaging, communicatie]
wp: [B1-K3-W1, B1-K3-W2]
related: [applicatie-installatie-advies-checklist, msiexec-silent-install-software-uitrol, winget-softwarebeheer, chocolatey-winget-intune-packaging, veilige-releasepatronen-bluegreen-canary, onderhoudsvenster-patchplanning-sjabloon]
rights: Uitrol vereist beheerrechten of een uitrolsysteem
status: official
errorcodes: []
source: Get-ItemProperty | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-itemproperty | official | niet live gecontroleerd (2026-12)
---
## Doel

Een nieuwe applicatie of een nieuwe versie rol je niet in één keer bij iedereen uit. Een kleine pilotgroep ontdekt problemen met beperkte schade, en een terugdraaiplan beperkt de duur van een storing. De technische uitrol (installatie op de achtergrond) staat in `msiexec-silent-install-software-uitrol`; dit artikel gaat over de aanpak.

## Stappen

1. **Inventariseer** welke versie nu geïnstalleerd is en op welke apparaten.
2. **Test** op een testsysteem dat lijkt op een gewone werkplek, inclusief koppelingen met andere software.
3. **Kies een pilotgroep** met gebruikers uit verschillende afdelingen en een contactpersoon.
4. **Bepaal succescriteria**: installatie slaagt, applicatie start, kernfuncties werken, geen klachten binnen de afgesproken periode.
5. **Communiceer** wat er gebeurt, wanneer en bij wie ze terecht kunnen.
6. **Rol uit naar de pilot** en bewaak de meldingen.
7. **Beslis** of je breed uitrolt, aanpast of terugdraait.
8. **Rol breed uit** in golven, bij voorkeur buiten drukke momenten.
9. **Controleer** de uitkomst en sluit af.

## Geïnstalleerde versies inventariseren

Op één Windows-systeem lees je de geïnstalleerde programma's uit het register:

```powershell safe
Get-ItemProperty HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\* | Where-Object DisplayName -like "*Voorbeeld*" | Select-Object DisplayName, DisplayVersion, Publisher
```

Vervang `Voorbeeld` door de naam van de applicatie. Op een 64-bits systeem staan 32-bitsprogramma's onder `HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*`. Voor inventarisatie op afstand kun je dit met `Invoke-Command` uitvoeren, zie `powershell-remoting-invoke-command`.

> [!INFO] Gebruik niet `Get-CimInstance Win32_Product` voor inventarisatie: die query kan een herconfiguratie van installaties veroorzaken en is traag.

## Terugdraaiplan

Leg vooraf vast:

- Hoe verwijder je de nieuwe versie, en kan de oude versie worden teruggezet?
- Blijven gegevens en instellingen van gebruikers behouden?
- Wie beslist over terugdraaien, en op basis van welke criteria (bijvoorbeeld meer dan een bepaald aantal meldingen)?
- Hoe snel is terugdraaien mogelijk, en wat is de impact?
- Bewaar het oude installatiepakket en de configuratie.

## Veelvoorkomende fouten

- Een pilotgroep die alleen uit IT-medewerkers bestaat.
- Geen succescriteria, waardoor onduidelijk is wanneer de pilot "klaar" is.
- Een nieuwe versie die het gegevensformaat wijzigt waardoor terugdraaien niet meer kan.
- Licenties niet vooraf controleren.
- De pilot beëindigen zonder feedback te verzamelen.

## Controle achteraf

Controleer met een inventarisatie dat alle beoogde systemen de nieuwe versie hebben, dat er geen oude versies meer zijn, en dat de servicedesk geen terugkerende meldingen heeft. Werk de documentatie en de licentieadministratie bij.

---
id: database-backupstrategie-rpo-rto
title: Back-upstrategie voor databases: RPO, RTO en herstelcontrole
category: applicaties-databases
subcategory: Back-up en herstel
description: Hoe je een database-back-upstrategie opzet met RPO en RTO, volledige, differentiële en logback-ups, de 3-2-1-regel en het controleren van back-ups, met voorbeelden voor SQL Server.
kind: concept
platform: SQL Server, PostgreSQL, MySQL/MariaDB (concept)
version: Algemeen
difficulty: gemiddeld
tech: [SQL Server, PostgreSQL, MySQL, T-SQL]
tags: [back-up, backup, database, rpo, rto, volledige back-up, differentiële back-up, transactielog, 3-2-1, herstel, restore, verify, restore verifyonly, checksum, retentie, point in time, herstelpunt, hersteltijd]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-backup-restore, sql-server-transactielog-backup-pitr, postgresql-back-up-pg-dump-restore, backup-testen-hersteltest-draaiboek, business-impactanalyse-bia, back-ups-beschermen-tegen-ransomware]
rights: Back-ups maken en terugzetten vereist databaserechten
status: official
errorcodes: []
source: Back-up en herstel van SQL Server | https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/back-up-and-restore-of-sql-server-databases | official | niet live gecontroleerd (2026-12)
---
## Doel

Een back-up is pas goed als je binnen de afgesproken tijd en met het afgesproken dataverlies kunt herstellen. Dit artikel gaat over de keuzes: hoe vaak, welk type en hoe controleer je. De commando's per databasesysteem staan in de verwante artikelen.

## RPO en RTO

| Begrip | Betekenis | Voorbeeld |
|---|---|---|
| RPO (recovery point objective) | Hoeveel dataverlies is acceptabel, uitgedrukt in tijd | "Maximaal 15 minuten" |
| RTO (recovery time objective) | Hoe lang mag herstel duren | "Binnen 4 uur weer beschikbaar" |

De RPO bepaalt hoe vaak je back-ups of logbestanden maakt. De RTO bepaalt hoe snel herstel moet zijn en dus welke techniek je kiest (bijvoorbeeld replicatie voor een korte RTO). Stem beide af met de eigenaar van de gegevens (zie `business-impactanalyse-bia`).

## Back-uptypen (voorbeeld voor SQL Server)

| Type | Wat | Voordeel | Nadeel |
|---|---|---|---|
| Volledig | Alle gegevens | Eenvoudig herstel | Groot en traag |
| Differentieel | Wijzigingen sinds de laatste volledige | Sneller en kleiner | Herstel heeft volledige plus laatste differentiële nodig |
| Transactielog | Wijzigingen sinds de vorige logback-up | Zeer kleine RPO, point-in-time herstel | Alleen bij een geschikt herstelmodel, logketen moet compleet zijn |

Voorbeeldschema: wekelijks volledig, dagelijks differentieel, elk kwartier een logback-up. Dat past bij een RPO van 15 minuten.

## Voorbeeld voor SQL Server

```sql change
BACKUP DATABASE Voorbeeld
TO DISK = 'D:\Backup\Voorbeeld_full.bak'
WITH CHECKSUM;
```

De databasenaam `Voorbeeld` en het pad zijn voorbeelden. `CHECKSUM` laat SQL Server de pagina's controleren tijdens de back-up.

Controleer het bestand zonder te herstellen:

```sql safe
RESTORE VERIFYONLY
FROM DISK = 'D:\Backup\Voorbeeld_full.bak'
WITH CHECKSUM;
```

> [!LET OP] `RESTORE VERIFYONLY` controleert dat het bestand leesbaar en compleet is, maar bewijst niet dat een volledig herstel slaagt. Doe daarom ook regelmatig een echte hersteltest op een testserver.

Voor PostgreSQL en MySQL/MariaDB zie `postgresql-back-up-pg-dump-restore` en `mysql-mariadb-installatie-beheer-cli`.

## De 3-2-1-regel

- 3 kopieën van de gegevens,
- op 2 verschillende soorten opslag,
- waarvan 1 buiten de locatie (of onveranderbaar, tegen ransomware).

## Veelvoorkomende fouten

- Back-ups maken maar nooit een herstel testen.
- Back-ups op dezelfde schijf of server als de database.
- Logback-ups zonder volledige keten: herstel naar een tijdstip lukt niet.
- RPO beloven die niet past bij de back-upfrequentie.
- Back-ups die door een aanvaller kunnen worden verwijderd met dezelfde beheerrechten.

## Controle achteraf

Voer periodiek een hersteltest uit en noteer hoe lang het duurde (is dat binnen de RTO?) en hoeveel gegevens ontbraken (is dat binnen de RPO?). Zie `backup-testen-hersteltest-draaiboek`.

---
id: api-health-check-monitoring-endpoint
title: Health check-endpoint van een applicatie of API controleren
category: applicaties-databases
subcategory: Monitoring van applicaties
description: Wat een goed health check-endpoint teruggeeft, hoe je het met PowerShell en curl controleert, welke statuscodes je verwacht en hoe load balancers en monitoring het gebruiken.
kind: procedure
platform: Windows, Linux
version: HTTP
difficulty: gemiddeld
tech: [HTTP, PowerShell, curl, REST]
tags: [health check, healthcheck, health endpoint, /health, /healthz, readiness, liveness, api, monitoring, statuscode, 200, 503, invoke-webrequest, curl, timeout, load balancer, applicatiemonitoring, uptime]
wp: [B1-K3-W2, B1-K2-W2]
related: [http-statuscodes-rest, load-balancer-algoritmen-health-checks, monitoring-alerting-ontwerp, powershell-rest-json, linux-curl-wget-netwerk-cli, applicatie-logs-onderhoud-updates]
rights: Alleen eigen of toegestane endpoints controleren
status: official
errorcodes: []
source: Invoke-WebRequest | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/invoke-webrequest | official | niet live gecontroleerd (2026-12)
---
## Doel

Een health check-endpoint is een kleine URL (vaak `/health`) waarmee monitoring of een load balancer controleert of een applicatie werkt. Zo ontdek je een storing voordat gebruikers bellen. Dit artikel laat zien wat je kunt verwachten en hoe je het handmatig controleert.

## Wat een goede health check teruggeeft

| Situatie | HTTP-status | Betekenis |
|---|---|---|
| Alles gezond | 200 | Applicatie en afhankelijkheden werken |
| Niet gezond of niet klaar | 503 | Server draait, maar kan geen verkeer aan (bijvoorbeeld database onbereikbaar) |
| Geen antwoord | Time-out | Applicatie of server reageert niet |

Het antwoord kan korte JSON bevatten, bijvoorbeeld de status per onderdeel. De vorm verschilt per applicatie. Zie `http-statuscodes-rest` voor de betekenis van statuscodes.

Onderscheid:

- **Liveness**: draait het proces nog?
- **Readiness**: kan het verkeer aannemen (afhankelijkheden gereed)?

## Controleren met PowerShell

```powershell safe
Invoke-WebRequest -Uri "https://app.example.com/health" -UseBasicParsing -TimeoutSec 10 | Select-Object StatusCode, Content
```

Bij een statuscode vanaf 400 geeft `Invoke-WebRequest` een fout. Vang die op om de statuscode te lezen:

```powershell safe
try {
    $r = Invoke-WebRequest -Uri "https://app.example.com/health" -UseBasicParsing -TimeoutSec 10
    "Status: $($r.StatusCode)"
} catch {
    "Fout: $($_.Exception.Message)"
}
```

## Controleren met curl

```bash safe
curl -s -o /dev/null -w "%{http_code}\n" --max-time 10 https://app.example.com/health
```

Voorbeelduitvoer:

```text output
200
```

## Wat je in de health check opneemt

- Controle op de database en andere kritieke afhankelijkheden, niet alleen "het proces draait".
- Een korte time-out, zodat een hangende afhankelijkheid de check niet ook laat hangen.
- Geen gevoelige gegevens in het antwoord.
- Geen zware bewerkingen: de check wordt vaak aangeroepen.

## Veelvoorkomende fouten

- Een health check die altijd 200 geeft, ook als de database weg is.
- Een health check die te zwaar is en zelf de applicatie belast.
- De health check zonder authenticatie openbaar maken met te veel interne details.
- Monitoring die alleen controleert of de poort open is.
- Time-out in monitoring langer dan de time-out van de load balancer.

## Controle achteraf

Controleer dat monitoring bij een storing een melding geeft (test met een tijdelijk uitgeschakelde afhankelijkheid in een testomgeving) en dat de load balancer een ongezonde server uit de verdeling haalt.
