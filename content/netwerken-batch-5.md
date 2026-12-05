---
id: ipv4-anti-spoofing-ingress-filtering
title: IPv4-bronadres-spoofing beperken met ingressfiltering
category: netwerken
subcategory: Netwerkbeveiliging
description: Ontwerp bronadresvalidatie aan netwerkranden om vervalste IPv4-bronnen te blokkeren.
kind: concept
difficulty: gevorderd
tags: [ipv4, spoofing, bcp38, filtering]
related: [ip-bereiken-rfc1918-apipa-loopback, cisco-acl-standaard-uitgebreid]
status: official
source: RFC 2827 - Network Ingress Filtering | https://www.rfc-editor.org/rfc/rfc2827 | official | 2026-12-01
---

Ingressfiltering controleert of bronadressen passen bij de interface of klantprefix waar verkeer binnenkomt. Dit beperkt misbruik van vervalste bronadressen en voorkomt dat verkeer met onmogelijk retourpad ongemerkt het netwerk verlaat.

## Ontwerpstappen

1. Definieer per edge-interface welke bronprefixen legitiem zijn: toegewezen klantprefixen, interne adressen, link-local of andere gereserveerde ranges volgens het ontwerp.
2. Bepaal de filteringrichting. Aan een klant- of accessrand kan een allowlist passend zijn; op transit- of multihomed verbindingen moet beleid rekening houden met meerdere geldige prefixen en routing.
3. Behandel uRPF of ACL-filtering als platform- en topology-afhankelijke opties. Strict reverse-path checks kunnen legitiem verkeer met asymmetrische routes blokkeren.
4. Begin met logging/monitoring of een beperkte pilot waar ondersteund. Vergelijk drops met routingtabellen en bevestigde bronprefixen.
5. Rol de regel gefaseerd uit, met uitzonderingen expliciet gedocumenteerd en rollback gereed.
6. Monitor drops, helpdeskimpact en wijzigingen in prefix-advertenties. Herzie de bronlijst bij provider-, VPN- of adresplanwijzigingen.

> [!WAARSCHUWING] Een onvolledige bronprefixlijst kan echte gebruikers of redundante paden blokkeren. Bevestig eerst de topologie en retourpaden; kopieer geen voorbeeld-ACL blind naar productie.

***

---
id: ipv6-ra-guard-beheer
title: IPv6 RA Guard tegen ongeautoriseerde Router Advertisements
category: netwerken
subcategory: IPv6-beveiliging
description: Beperk ongewenste Router Advertisements op accesssegmenten met gecontroleerd RA Guard-beleid.
kind: procedure
difficulty: gevorderd
tags: [ipv6, ra-guard, router-advertisement, layer2]
related: [ipv6-router-advertisement-nd-diagnose, ipv6-basis, ipv6-subnetting-slaac-dhcpv6]
status: official
source: RFC 6105 - IPv6 Router Advertisement Guard | https://www.rfc-editor.org/rfc/rfc6105 | official | 2026-12-01
source: RFC 7113 - Implementation Advice for IPv6 Router Advertisement Guard | https://www.rfc-editor.org/rfc/rfc7113 | official | 2026-12-01
---

RA Guard is een Layer 2-maatregel tegen Router Advertisements van ongeautoriseerde apparaten. Een foutieve RA kan clients een verkeerd default gateway of prefix laten gebruiken. De switch moet RA's correct herkennen; implementatiedetails en evasion-resistentie verschillen per platform.

## Invoering

1. Inventariseer VLAN's, legitieme IPv6-routers, accesspoorten, trunks en eventuele virtuele switches die RA-verkeer doorgeven.
2. Leg vast op welke interfaces Router Advertisements verwacht worden. Maak onderscheid tussen accesspoorten en uplinks; een uplink blokkeren kan het hele segment van IPv6-routerinformatie beroven.
3. Controleer platformondersteuning en de implementatieadviezen uit RFC 7113. Fragmentatie en extension headers kunnen van belang zijn voor oudere RA Guard-implementaties.
4. Implementeer eerst in een test-VLAN of monitorfase waar beschikbaar. Verifieer dat legitieme routers nog advertentiemeldingen verspreiden en clients prefix/default route ontvangen.
5. Controleer logs bij geblokkeerde RA's en herleid de bron-MAC naar switchpoort/apparaat. Behandel iedere niet-herkende router als onderzoek, niet als bewijs van kwaadwilligheid.
6. Leg toegestane routerpoorten, uitzonderingen en eigenaar vast. Test na wijzigingen aan accesspoints, hypervisors en VLAN-trunks.

> [!LET OP] RA Guard beschermt het Layer 2-segment volgens de mogelijkheden van de switch; het vervangt geen hostbeveiliging, IPv6-firewallbeleid of controle op routerconfiguratie.

***

---
id: rogue-dhcp-dhcp-snooping
title: Een rogue DHCP-server opsporen en DHCP Snooping beoordelen
category: netwerken
subcategory: DHCP-beveiliging
description: Lokaliseer een ongeautoriseerde DHCP-server en controleer de bescherming van access-VLAN's.
kind: troubleshooting
difficulty: gemiddeld
tags: [dhcp, snooping, rogue-server, layer2]
related: [dhcp-dora, dhcp-relay-pad-diagnose, dhcp-scope-uitputting-diagnose]
status: official
source: Cisco - Operate and Troubleshoot DHCP Snooping on Catalyst 9000 Switches | https://www.cisco.com/c/en/us/support/docs/ip/dynamic-host-configuration-protocol-dhcp-dhcpv6/217055-operate-and-troubleshoot-dhcp-snooping.html | official | 2026-12-01
---

Een ongeautoriseerde DHCP-server kan clients een verkeerd adres, gateway of DNS-server geven. DHCP Snooping op een beheerde switch onderscheidt vertrouwde serverwaartse interfaces van niet-vertrouwde clientpoorten en kan DHCP-serverberichten op niet-vertrouwde poorten blokkeren.

## Incidentonderzoek

1. Bevestig het VLAN, getroffen clients en afwijkende DHCP-opties. Vergelijk leases en gateway/DNS met de goedgekeurde DHCP-configuratie.
2. Leg op een getroffen client de DHCP-uitwisseling vast. Noteer MAC-adres en server identifier uit het antwoord; bescherm captures omdat ze hostidentificatoren kunnen bevatten.
3. Herleid de server-MAC via switch forwarding/MAC-tabellen en poortinventaris. Volg trunks en accesspoints totdat de fysieke of virtuele bron bekend is.
4. Controleer of een legitieme server, relay of redundante server recent is verplaatst of gewijzigd voordat je een apparaat isoleert.
5. Beoordeel DHCP Snooping-status, VLAN-scope, binding database en truststatus. Vertrouw alleen interfaces die aantoonbaar naar goedgekeurde DHCP-servers of noodzakelijke uplinks leiden.
6. Corrigeer de bron of trustconfiguratie via changeproces. Controleer daarna dat DORA-antwoorden uitsluitend van goedgekeurde bronnen komen en clients juiste opties ontvangen.

> [!WAARSCHUWING] Een verkeerde trustgrens kan ook de legitieme DHCP-respons blokkeren. Controleer relaypaden, trunks en failoverservers voordat je een interface op trusted/untrusted wijzigt.

***

---
id: stp-loop-mac-flap-incident
title: Layer 2-loop en MAC-flapping op switches onderzoeken
category: netwerken
subcategory: Switching
description: Beperk een switchingloop en zoek de oorzaak via MAC-flaps, STP-status en interfacegedrag.
kind: troubleshooting
difficulty: gevorderd
tags: [stp, loop, mac-flap, broadcast]
related: [spanning-tree-stp-rstp-uitleg, vlan-trunking-cisco-ios, cisco-ios-switch-basis]
status: official
source: Cisco - Troubleshoot Layer-2 Loops on Catalyst 9000 | https://www.cisco.com/c/en/us/support/docs/switches/catalyst-9200-series-switches/221191-troubleshoot-layer-2-loops.pdf | official | 2026-12-01
source: Cisco - Troubleshoot STP Issues on Catalyst Switches | https://www.cisco.com/c/en/us/support/docs/lan-switching/spanning-tree-protocol/28943-170.html | official | 2026-12-01
---

Een Layer 2-loop kan broadcasts vermenigvuldigen en MAC-adressen snel tussen poorten laten wisselen. Een MAC-flap kan ook door legitieme redundantie of een foutieve port-channel ontstaan; behandel die melding daarom als aanwijzing en lokaliseer de topologie voordat je links uitschakelt.

## Incidentpad

1. Noteer VLAN, betrokken MAC-adressen, switchpoorten, meldingen, broadcastbelasting en begintijd. Bepaal of de storing lokaal of campusbreed is.
2. Controleer STP-root, port roles/states, topology changes en meldingen over BPDU Guard, Root Guard of inconsistent states.
3. Bekijk MAC-learning op opeenvolgende switches. Eenzelfde source MAC die kort achter elkaar op twee poorten verschijnt, kan naar een lus, dual-homing of port-channel-mismatch wijzen.
4. Vergelijk de fysieke patching, port-channelconfiguratie en VLAN-allowlists aan beide linkeinden. Controleer onverwachte access-switches, unmanaged switches, bridges of hypervisor uplinks.
5. Gebruik het changeproces om één verdacht redundantiepad gecontroleerd te isoleren, indien nodig. Bewaak direct of broadcaststorm en MAC-flaps stoppen.
6. Herstel de bedoelde STP-/aggregatieconfiguratie en bevestig stabiele root, forwarding states, MAC-learning en clientconnectiviteit.

> [!GEVAAR] Schakel niet meerdere uplinks tegelijk uit. Dat kan netwerksegmenten isoleren of een tweede storing veroorzaken. Volg het lokale incidentplan en behoud out-of-band beheer.

***

---
id: lacp-portchannel-lid-storing
title: LACP-port-channel met ontbrekend of individueel lid diagnosticeren
category: netwerken
subcategory: Linkaggregatie
description: Zoek configuratie- en partnerafwijkingen wanneer LACP-links niet in hetzelfde port-channel bundelen.
kind: troubleshooting
difficulty: gemiddeld
tags: [lacp, etherchannel, port-channel, switching]
related: [etherchannel-lacp-link-aggregation, cisco-ios-switch-basis]
status: official
source: Cisco - Troubleshoot EtherChannels on Catalyst 9000 Switches | https://www.cisco.com/c/en/us/support/docs/switches/catalyst-9300-series-switches/220367-troubleshoot-etherchannels-on-catalyst-9.html | official | 2026-12-01
---

Een LACP-port-channel kan gedeeltelijk actief zijn wanneer een link niet synchroniseert of door de partner niet als aggregatable wordt herkend. Capaciteit en redundantie zijn dan lager dan verwacht; verkeer kan nog wel door de resterende leden stromen.

## Diagnose

1. Controleer status van port-channel en fysieke interfaces. Gebruik op Catalyst IOS XE alleen-lezen commando's zoals:

```cisco safe
show etherchannel summary
show etherchannel detail
show lacp 1 neighbor
show interfaces status
```

Vervang `1` door het channel-groupnummer. De exacte uitvoer verschilt per platform/release.

2. Vergelijk aan beide kanten protocol, channel-group, mode (active/passive), partner system ID en member-interface status.
3. Vergelijk trunk/access mode, toegestane VLAN's, native VLAN, speed/duplex en MTU op alle leden. De leden moeten voor aggregatie compatibele parameters hebben.
4. Controleer LACP-neighborflags, counters en logs op timeouts of partnerwissels. Maak geen ongerichte debug aan op een druk productiesysteem.
5. Controleer bekabeling en fysieke fouttellers. Een link die up is kan nog CRC-errors of flaps hebben.
6. Corrigeer één afwijking per change en verifieer dat alle bedoelde leden gebundeld zijn en verkeer volgens het load-balancingbeleid stroomt.

> [!LET OP] Dezelfde flow wordt doorgaans niet over alle fysieke leden opgesplitst; hashbeleid en flowmix bepalen de verdeling. Een enkele flow haalt dus niet noodzakelijk de som van alle linkcapaciteiten.

***

---
id: wifi-rf-kanaalbezetting-interferentie
title: Wi-Fi-kanaalbezetting en co-channelinterferentie beoordelen
category: netwerken
subcategory: Draadloos
description: Onderscheid zwak signaal van druk airtimegebruik en co-channelinterferentie bij Wi-Fi-klachten.
kind: troubleshooting
difficulty: gemiddeld
tags: [wifi, rf, kanaalbezetting, interferentie]
related: [wifi-standaarden-kanalen-frequenties, wifi-basis, wifi-roaming-80211kvr-diagnose]
status: official
source: Cisco - Validate Wi-Fi Throughput Testing and Monitoring Guide | https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/221766-validate-wi-fi-throughput-testing-and.pdf | official | 2026-12-01
---

Wi-Fi deelt radio-airtime. Hoge kanaalbezetting of co-channelactiviteit kan throughput en latency verslechteren, zelfs bij een bruikbaar RSSI-signaal. Meer access points toevoegen is niet automatisch de oplossing: extra zenders kunnen airtimecompetitie vergroten.

## Meetprocedure

1. Leg client, locatie, band, SSID, tijdstip en applicatieklacht vast. Vergelijk bekabelde toegang en een andere locatie om het domein af te bakenen.
2. Meet per radio kanaalbezetting, retrypercentage, signaal/ruisverhouding en clientdata rates. Gebruik controller- en clientmetingen; één indicator afzonderlijk verklaart de storing niet.
3. Voer een gecontroleerde throughputtest uit met één client dicht bij het AP en een server op het juiste lokale netwerksegment. Noteer band, kanaalbreedte, securitytype en testduur.
4. Bij hoge utilization: identificeer co-channelnabijgelegen AP's, niet-Wi-Fi-interferentie en clients met veel retries. Controleer of kanaalbreedte en zendvermogen bij de RF-omgeving passen.
5. Wijzig kanaal of kanaalbreedte alleen volgens RF-ontwerp en controllerbeleid; voorkom handmatige instellingen die automatische kanaalplanning tegenwerken.
6. Herhaal op hetzelfde meetpunt en tijdvak. Verifieer dat airtime, retries en gebruikerservaring verbeteren zonder dekking of roaming te verslechteren.

> [!LET OP] Tests met meerdere clients kunnen elkaars airtime beïnvloeden. Houd meetopstelling en frequentie reproduceerbaar en voorkom dat een test zelf de radio overbelast.

***

---
id: nat-pat-poortuitputting-diagnose
title: NAT/PAT-poortuitputting en mappingdruk diagnosticeren
category: netwerken
subcategory: NAT
description: Onderzoek verbindingsfouten die ontstaan wanneer een NAT-gateway onvoldoende vrije mappings of poorten heeft.
kind: troubleshooting
difficulty: gevorderd
tags: [nat, pat, poortuitputting, sessies]
related: [arp-nat-pat-uitleg, poorten-veelgebruikt, ipsec-ike-esp-uitleg]
status: official
source: RFC 4787 - Network Address Translation Behavioral Requirements for UDP | https://www.rfc-editor.org/rfc/rfc4787 | official | 2026-12-01
source: RFC 5382 - NAT Behavioral Requirements for TCP | https://www.rfc-editor.org/rfc/rfc5382 | official | 2026-12-01
---

PAT/NAT-apparaten houden stateful mappings bij tussen interne verbindingen en externe adressen/poorten. Een uitputting kan nieuwe sessies laten falen terwijl bestaande verbindingen nog werken. De oorzaak kan een te kleine publieke pool, hoge churn, lange timers, lekgedrag of een onverwachte verkeerspiek zijn.

## Onderzoek

1. Leg bronsegment, bestemmingen, protocol, fouttijd en getroffen applicaties vast. Vergelijk nieuwe verbindingen met reeds bestaande sessies.
2. Controleer op de gateway sessietabel, vrije mappingcapaciteit, uitputtingsmeldingen, protocolverdeling, timeouts en gebruik per publieke adrespool.
3. Bepaal of druk door veel korte verbindingen, één host, UDP-stromen of een applicatiepatroon ontstaat. Correlateer aantallen met interface- en flowmetingen.
4. Controleer of timeouts en NAT-poolgrootte bij het ontwerp passen. Verlaag timers niet blind: dat kan actieve langlopende verbindingen verbreken.
5. Beoordeel applicatie connection pooling, onverwachte retries en bestemmingstoename; herstel het verkeerspatroon waar mogelijk voordat je alleen capaciteit verhoogt.
6. Bij een goedgekeurde aanpassing meet je nieuwe sessies, bestaande sessies, drop counters en gebruik van de adrespool. Leg de nieuwe grenswaarden en alerts vast.

> [!LET OP] Gedragsvereisten in RFC's zijn geen garantie dat elk NAT-platform dezelfde tabellen, timeouts of monitoring exposeert. Gebruik vendor-documentatie voor productspecifieke grenzen.

***

---
id: dns-delegatie-glue-diagnose
title: DNS-delegatie, glue-records en onbereikbare nameservers diagnosticeren
category: netwerken
subcategory: DNS
description: Volg DNS-delegatie van parentzone naar autoritatieve nameserver bij NXDOMAIN-, timeout- of lame-delegationfouten.
kind: troubleshooting
difficulty: gemiddeld
tags: [dns, delegatie, glue, nameserver]
related: [dns-resolving-proces, dns-recordtypen-uitleg, nslookup-dig]
status: official
source: RFC 1034 - Domain Names: Concepts and Facilities | https://www.rfc-editor.org/rfc/rfc1034 | official | 2026-12-01
source: RFC 1035 - Domain Names: Implementation and Specification | https://www.rfc-editor.org/rfc/rfc1035 | official | 2026-12-01
---

Een zone-delegatie verwijst resolvers van de parentzone naar gezaghebbende nameservers voor een childzone. Als de nameservernaam binnen de gedelegeerde zone zelf ligt, kan glue nodig zijn om de server op te zoeken zonder een circulaire afhankelijkheid. Foutieve NS/glue-data geeft vaak time-outs of inconsistente antwoorden.

## Controleketen

1. Noteer de domeinnaam, foutsoort, resolver en tijd. Vraag de parentdelegatie en de childzone afzonderlijk op bij geautoriseerde meetpunten.
2. Vergelijk NS-records in de parentzone met de NS-set die de autoritatieve childzone zelf publiceert. De sets horen volgens het DNS-ontwerp consistent te zijn.
3. Controleer A/AAAA glue voor in-bailiwick nameservers via de registrar/registry-data en bereikbaarheid van de opgegeven adressen.
4. Test elke autoritatieve nameserver apart op UDP en TCP DNS, en controleer of hij `AA`-antwoorden voor de zone geeft. Een server die niet autoritatief antwoordt kan wijzen op een lame delegation.
5. Controleer zonebelasting, firewall, luisterende interfaces en eventuele recente wijziging bij registrar of DNS-provider.
6. Corrigeer NS/glue op de juiste beheerplek en houd rekening met TTL/caching. Verifieer daarna via meerdere onafhankelijke resolvers en controleer opnieuw de autoritatieve data.

> [!LET OP] Een recursieve resolver kan oude delegatiedata tijdelijk cachen. Vergelijk daarom steeds de actuele parent- en childantwoorden voordat je wijzigingen publiceert.

***

---
id: dns-zone-transfer-ixfr-axfr-beheer
title: DNS-zoneoverdracht met AXFR en IXFR beveiligen en testen
category: netwerken
subcategory: DNS-beheer
description: Beheer secundaire DNS-zones en zoneoverdracht zonder volledige zone-inhoud onbedoeld bloot te stellen.
kind: procedure
difficulty: gevorderd
tags: [dns, axfr, ixfr, zone-transfer]
related: [dns-recordtypen-uitleg, dns-resolving-proces, dnssec-validatie-storing-diagnose]
status: official
source: RFC 5936 - DNS Zone Transfer Protocol (AXFR) | https://www.rfc-editor.org/rfc/rfc5936 | official | 2026-12-01
source: RFC 1996 - A Mechanism for Prompt Notification of Zone Changes (NOTIFY) | https://www.rfc-editor.org/rfc/rfc1996 | official | 2026-12-01
---

AXFR draagt een volledige zone over; IXFR kan wijzigingen overdragen op basis van serialnummers wanneer beide servers de benodigde history hebben. NOTIFY kan secundaire servers waarschuwen dat een zone is bijgewerkt. Deze functies zijn beheerinterfaces en horen alleen voor aangewezen secundaire servers toegankelijk te zijn.

## Beheer en controle

1. Inventariseer primaire en secundaire servers, zone-eigenaar, transferbestemming, authenticatiemethode, firewallpad en wijzigingsproces.
2. Beperk zoneoverdracht tot expliciet goedgekeurde secundaire servers. Gebruik waar ondersteund TSIG of een gelijkwaardige authenticatie volgens de DNS-serverdocumentatie.
3. Controleer dat serialnummers bij zonewijziging volgens het gebruikte formaat toenemen en dat SOA-data op primair en secundair overeenkomt.
4. Test een gecontroleerde wijziging: bevestig NOTIFY of de ingestelde refreshcontrole, succesvolle AXFR/IXFR en het verwachte record op de secundaire server.
5. Controleer in logs of niet-geautoriseerde transferaanvragen worden geweigerd. Publiceer geen interne zonegegevens via een brede transferregel.
6. Verifieer bij storing bereikbaarheid over TCP en UDP DNS volgens de rol en policy, tijdsynchronisatie, sleutelstatus en serialverschil.

> [!WAARSCHUWING] Open zoneoverdracht niet naar willekeurige internetbronnen “om DNS te testen”. De volledige zone kan interne hostnamen en infrastructuurdetails bevatten.

***

---
id: tcp-zero-window-diagnose
title: TCP Zero Window en vastlopende datastromen onderzoeken
category: netwerken
subcategory: Transportlaag
description: Onderscheid receiver backpressure van netwerkverlies wanneer TCP-verkeer niet verder lijkt te gaan.
kind: troubleshooting
difficulty: gemiddeld
tags: [tcp, zero-window, flow-control, wireshark]
related: [tcp-handshake-flags-uitleg, tcp-retransmissies-diagnose, wireshark-tcpdump-filters]
status: official
source: RFC 9293 - Transmission Control Protocol (TCP) | https://www.rfc-editor.org/rfc/rfc9293 | official | 2026-12-01
---

Een TCP-ontvanger adverteert in het window hoeveel data hij nog kan accepteren. Een zero window betekent dat de ontvangende kant tijdelijk geen nieuwe data aangeeft te kunnen verwerken. Dit wijst vaak op receiver/applicatiebufferdruk en is iets anders dan een verloren pakket of een netwerkroute die wegvalt.

## Diagnose

1. Bepaal welke endpoint de zero window-advertentie verstuurt en welke richting de data op gaat. Noteer flow, tijd en applicatiefase.
2. Controleer de packet capture op window updates, persist probes, ACK-gedrag en eventuele retransmissies. Houd rekening met offloading en captureverlies.
3. Meet op de ontvangende host CPU, geheugen, socket buffers, applicatieverwerking en disk-/backendvertraging gedurende hetzelfde tijdvak.
4. Vergelijk met de verzendende host: blijft die data aanbieden terwijl de ontvanger het window op nul houdt, dan moet onderzoek ook bij de ontvangende toepassing plaatsvinden.
5. Controleer of proxies, inspectie of buffering tussen endpoints het waargenomen window beïnvloeden. Vergelijk captures dicht bij beide endpoints indien mogelijk.
6. Herhaal dezelfde belasting na herstel en verifieer dat de ontvanger het window opent en de stroom vordert.

> [!LET OP] Een Zero Window is een symptoom van flow control, geen diagnose van één specifieke oorzaak. Verhoog TCP-buffers niet zonder workloadmeting en platformadvies.

***

---
id: rpki-route-origin-validation-diagnose
title: BGP RPKI Route Origin Validation-states onderzoeken
category: netwerken
subcategory: BGP-beveiliging
description: Gebruik RPKI-validatiestatus om onjuiste route-origin-informatie te onderzoeken zonder geldige routes blind te filteren.
kind: troubleshooting
difficulty: gevorderd
tags: [bgp, rpki, roa, route-origin]
related: [bgp-ospf-rip-routing-concepten, cisco-ebgp-peering-prefixfilters]
status: official
source: RFC 6811 - BGP Prefix Origin Validation | https://www.rfc-editor.org/rfc/rfc6811 | official | 2026-12-01
source: RFC 7115 - Origin Validation Operation Based on the RPKI | https://www.rfc-editor.org/rfc/rfc7115 | official | 2026-12-01
---

RPKI Route Origin Validation vergelijkt een BGP-prefix en origin-AS met Route Origin Authorizations (ROA). De gebruikelijke states zijn Valid, Invalid en NotFound. Een Invalid-route geeft aan dat prefixlengte of origin-AS niet door de gevonden ROA wordt toegestaan; het is geen bewijs dat de route kwaadaardig is.

## Onderzoek

1. Leg prefix, prefixlengte, origin-AS, peer, ontvangen tijd en routepolicy vast. Vergelijk de RPKI-state bij meerdere validators indien de lokale procedure dat toestaat.
2. Bij `Invalid`: zoek de toepasselijke ROA en controleer authorized origin en maximale prefixlengte. Vraag de prefix-eigenaar om de bedoelde origin te bevestigen.
3. Bij `NotFound`: controleer of voor de prefix bewust geen ROA bestaat; deze state is niet gelijk aan `Invalid`.
4. Controleer validatorbereikbaarheid, cache freshness en route refresh/status voordat je conclusies trekt. Een verouderde validator kan tijdelijk andere states opleveren.
5. Pas reject/prefer policy alleen toe volgens peeringovereenkomst en changeprocedure. Vermijd een brede policywijziging die routes buiten het onderzochte prefix beïnvloedt.
6. Herhaal validatie na ROA-publicatie of policycorrectie en documenteer routeconvergentie en effect op bereikbaarheid.

> [!WAARSCHUWING] Reject van RPKI-invalid routes kan gewenste bereikbaarheid verbreken als een ROA foutief of onvolledig is. Verifieer met de prefixhouder en eigen routingbeleid.

***

---
id: ipsec-tunnel-up-geen-verkeer-diagnose
title: IPsec-tunnel is actief maar applicatieverkeer komt niet door
category: netwerken
subcategory: VPN
description: Traceer dataplaneverkeer door routes, selectors, NAT, policies en IPsec-tellers nadat IKE succesvol is.
kind: troubleshooting
difficulty: gevorderd
tags: [ipsec, vpn, selectors, routing]
related: [ipsec-ike-esp-uitleg, vpn-typen, asymmetrische-routing-diagnose]
status: official
source: RFC 4301 - Security Architecture for the Internet Protocol | https://www.rfc-editor.org/rfc/rfc4301 | official | 2026-12-01
---

Een IKE-SA of “tunnel up”-status bewijst alleen dat een deel van de control plane werkt. Applicatiepakketten kunnen nog ontbreken door verkeerde routes, traffic selectors, NAT, security policy of retourpad. Volg één concrete flow in beide richtingen.

## Diagnosepad

1. Noteer lokale en remote host/subnet, protocol/poort, tijd en verwachte tunnelinterface. Gebruik representatieve endpoints aan beide kanten.
2. Controleer routes naar het remote netwerk en het retourpad naar het lokale bronadres. Bevestig dat verkeer daadwerkelijk het VPN-gateway bereikt.
3. Vergelijk negotiated traffic selectors/proxy IDs met de gebruikte bron- en bestemmingsprefixen. Een tunnel kan up zijn voor een andere selector dan die van de applicatie.
4. Controleer NAT-exempt/no-NAT-voorwaarden vóór algemene NAT-regels en controleer firewallpolicy aan beide kanten.
5. Vergelijk encrypt/decrypt- en drop counters vóór en na een testflow. Alleen encrypt die stijgt kan wijzen op ontbrekend retourverkeer; geen encrypt kan betekenen dat flow de tunnelpolicy niet matcht.
6. Controleer packet capture op binnenzijde en buitenzijde om te zien waar cleartext wordt geselecteerd, ESP/UDP-encapsulated verkeer vertrekt en antwoord terugkomt.
7. Corrigeer één component via changeproces en herhaal test in beide richtingen. Bevestig applicatieverkeer, niet alleen IKE-status.

> [!LET OP] Platformnamen voor selectors, tunnelinterfaces, counters en NAT-exempt verschillen. Raadpleeg de documentatie van de gebruikte firewall/router; verwijder geen actieve SA's zonder impactinschatting.

***
