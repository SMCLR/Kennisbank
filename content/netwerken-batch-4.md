---
id: ipv4-duplicate-adres-diagnose
title: Een IPv4-adresconflict onderzoeken en oplossen
category: netwerken
subcategory: Adressering
description: Spoor een dubbel gebruikt IPv4-adres op zonder netwerkapparaten blind te herstarten.
kind: troubleshooting
difficulty: gemiddeld
tags: [ipv4, adresconflict, arp, dhcp]
related: [arp-route-ip-neigh, dhcp-dora, dhcp-scope-uitputting-diagnose]
status: official
source: RFC 5227 - IPv4 Address Conflict Detection | https://www.rfc-editor.org/rfc/rfc5227 | official | 2026-12-01
---

Een adresconflict ontstaat wanneer twee apparaten hetzelfde IPv4-adres gebruiken. Symptomen kunnen wisselende bereikbaarheid, ARP-vermeldingen die van MAC-adres veranderen of een melding van het besturingssysteem zijn. Leg eerst vast welk subnet, adres en tijdstip betrokken zijn.

## Werkwijze

1. **Bevestig het conflict.** Vergelijk de IP-configuratie van het getroffen apparaat met de bedoelde subnet- en DHCP-configuratie. Herhaal de controle vanaf een tweede host in hetzelfde VLAN; een melding alleen bewijst nog niet welk apparaat de tweede eigenaar is.
2. **Bekijk de ARP-toewijzing.** Controleer op de gateway en een host of het conflicterende IP-adres aan een MAC-adres is gekoppeld. Noteer tijdstip en VLAN. Een ARP-tabel is een momentopname en kan verouderd zijn.
3. **Koppel MAC-adressen aan poorten.** Gebruik de beheerde switch- of draadloze controllerinventaris om de MAC-adressen naar poort, access point of client te herleiden. Verifieer of de apparaten daadwerkelijk actief zijn.
4. **Controleer de bron van het adres.** Onderzoek DHCP-leases, reserveringen, uitgesloten bereiken en eventuele statische configuraties. Een reservering voorkomt geen conflict als hetzelfde adres ook handmatig elders is ingesteld.
5. **Herstel gecontroleerd.** Wijs een uniek adres toe volgens het adresplan of corrigeer de DHCP-configuratie. Wijzig geen productieadres zonder eigenaar en impact te bevestigen.
6. **Verifieer.** Controleer dat de MAC-toewijzing stabiel blijft, de client het bedoelde adres gebruikt en verkeer naar gateway en relevante dienst werkt. Documenteer de oorzaak.

> [!LET OP] Wis niet routinematig de volledige ARP-tabel of herstart een switch. Dat kan tijdelijk extra verstoring veroorzaken en verwijdert bewijs zonder de dubbele adresconfiguratie te herstellen.

***

---
id: dns-negatieve-cache-diagnose
title: DNS-fouten door negatieve caching onderzoeken
category: netwerken
subcategory: DNS
description: Onderscheid een blijvend DNS-recordprobleem van een gecachte NXDOMAIN- of andere foutrespons.
kind: troubleshooting
difficulty: gemiddeld
tags: [dns, cache, nxdomain, ttl]
related: [dns-resolving-proces, dns-recordtypen-uitleg, nslookup-dig]
status: official
source: RFC 9520 - Negative Caching of DNS Resolution Failures | https://www.rfc-editor.org/rfc/rfc9520 | official | 2026-12-01
---

Een resolver kan een negatieve DNS-respons tijdelijk bewaren. Daardoor kan een nieuw of hersteld record nog niet overal zichtbaar zijn. RFC 9520 beschrijft caching van mislukte resoluties; het gedrag en de bewaartijd hangen af van de respons, resolver en configuratie.

## Diagnose

1. Noteer de volledige naam, recordsoort (bijvoorbeeld A, AAAA of MX), resolver, clientlocatie en het tijdstip waarop de fout begon.
2. Vraag dezelfde naam op bij de normale bedrijfsresolver en vergelijk met een tweede resolver die voor die zone gezaghebbend is. Gebruik alleen een resolver die je mag bevragen; publieke DNS-resolvers kunnen split-horizon records niet kennen.
3. Maak onderscheid tussen `NXDOMAIN` (naam bestaat niet), `NODATA` (naam bestaat, gevraagd type ontbreekt) en time-out of `SERVFAIL`. Een `SERVFAIL` is niet hetzelfde als een ontbrekend record.
4. Controleer de gezaghebbende zone: naam, recordtype, inhoud, delegatie en eventuele recente wijziging. Controleer ook of client en applicatie werkelijk dezelfde DNS-naam gebruiken.
5. Als de autoritatieve data correct is, onderzoek de negatieve cache op de resolver. Wacht de geldende cacheperiode af of gebruik een goedgekeurde cache-invalidering op de resolver; forceer geen wijzigingen op alle clients als de resolver de fout blijft aanbieden.
6. Test opnieuw via dezelfde resolver en vanaf de oorspronkelijke client. Leg vast welke resolver de fout cachete, wanneer die verdween en of andere zones geraakt zijn.

> [!LET OP] Een clientcache wissen helpt niet wanneer de recursieve resolver zelf nog een negatieve respons bewaart. Vermijd ook herhaald wijzigen van records: dat maakt de oorzaak moeilijker te isoleren.

***

---
id: ipv6-pmtud-diagnose
title: IPv6 Path MTU Discovery-storingen diagnosticeren
category: netwerken
subcategory: IPv6
description: Onderzoek waarom kleine IPv6-pakketten werken terwijl grotere overdrachten vastlopen.
kind: troubleshooting
difficulty: gevorderd
tags: [ipv6, mtu, pmtud, icmpv6]
related: [ipv6-basis, wireshark-tcpdump-filters, ping-tracert-pathping-traceroute]
status: official
source: RFC 8201 - Path MTU Discovery for IP version 6 | https://www.rfc-editor.org/rfc/rfc8201 | official | 2026-12-01
---

IPv6 Path MTU Discovery (PMTUD) gebruikt ICMPv6-berichten om de kleinste pakketgrootte op het pad te bepalen. Als een router een pakket niet kan doorsturen vanwege de MTU, hoort hij een ICMPv6 Packet Too Big-bericht terug te sturen. Filters die dit verkeer blokkeren kunnen grote overdrachten laten hangen terwijl eenvoudige tests slagen.

## Onderzoeksprocedure

1. Bepaal bron, bestemming, protocol en het moment waarop de overdracht stagneert. Vergelijk een kleine aanvraag met de mislukte grotere overdracht.
2. Controleer MTU-instellingen op hostinterfaces, tunnels en netwerkpaden. Een tunnel of encapsulatie kan de effectieve pad-MTU verlagen.
3. Maak op een passend meetpunt een packet capture en zoek naar ICMPv6 Packet Too Big (type 2) en hertransmissies. Controleer of het bericht de verzender bereikt.
4. Controleer firewallregels voor noodzakelijke ICMPv6-foutmeldingen in beide richtingen. Sta dit gericht toe volgens het netwerkbeleid; blokkeer ICMPv6 niet in zijn geheel.
5. Vergelijk het gedrag per pad en per bestemming. Een probleem dat alleen via een VPN of specifieke route optreedt wijst op die segmenten, maar bewijst de oorzaak nog niet.
6. Herhaal de oorspronkelijke overdracht nadat de verantwoordelijke netwerkbeheerder de fout heeft gecorrigeerd. Bevestig dat grote pakketten doorstromen en dat andere IPv6-functies intact zijn.

> [!WAARSCHUWING] Pas de MTU niet willekeurig op alle interfaces aan. Een lagere waarde kan symptomen maskeren en prestaties beïnvloeden; wijzig de relevante link of filter op basis van metingen.

***

---
id: snmp-traps-informs-diagnose
title: SNMP-traps en informs betrouwbaar diagnosticeren
category: netwerken
subcategory: Monitoring
description: Lokaliseer waar SNMP-notificaties verloren gaan tussen netwerkapparaat en monitoringplatform.
kind: troubleshooting
difficulty: gemiddeld
tags: [snmp, traps, informs, monitoring]
related: [snmp-concept, cisco-snmpv3-polling-configureren]
status: official
source: RFC 3413 - SNMP Applications | https://www.rfc-editor.org/rfc/rfc3413 | official | 2026-12-01
---

SNMP-polling en SNMP-notificaties zijn verschillende verkeersstromen. Een werkende uitlezing door een monitor bewijst niet dat traps of informs aankomen. Een trap is een notificatie zonder ontvangstbevestiging op SNMP-niveau; een inform verwacht een bevestiging en kan opnieuw worden verzonden.

## Stapsgewijze controle

1. Leg vast welk apparaat, welke notificatie, het tijdstip en de verwachte ontvanger betrokken zijn. Controleer of het incident ook in de lokale apparaatlog staat.
2. Verifieer aan de zenderzijde de geconfigureerde bestemmingshost, versie, security- of community-instellingen en het gekozen notificatietype. Deel geen community strings of sleutels in tickets.
3. Controleer dat de monitoringontvanger op het verwachte adres luistert en dat routing en toegangsregels notificatieverkeer toestaan. De standaardpoort voor SNMP-notificaties verschilt van polling; controleer de feitelijke configuratie.
4. Gebruik zo nodig een goedgekeurde packet capture op zendernabij en ontvanger-nabij meetpunt. Zo stel je vast of het pakket vertrekt, aankomt en door de collector wordt verwerkt.
5. Vergelijk een testnotificatie met een bestaande pollingcontrole. Controleer daarna mapping van enterprise OID, trap-ID en eventuele filtering in de collector.
6. Herhaal de gebeurtenis of test na de correctie en bevestig dat de notificatie aan het juiste object en tijdstip wordt gekoppeld.

> [!LET OP] SNMPv1/v2c beveiligen community strings niet cryptografisch. Gebruik waar ondersteund een goedgekeurd SNMPv3-profiel en beperk bron- en bestemmingsverkeer volgens beleid.

***

---
id: pim-sparse-mode-multicast-routing
title: PIM Sparse Mode en multicast-routering onderzoeken
category: netwerken
subcategory: Multicast
description: Volg de multicast-ontvangstketen van IGMP-aanmelding tot routering via PIM Sparse Mode.
kind: troubleshooting
difficulty: gevorderd
tags: [multicast, pim, igmp, rpf]
related: [multicast-igmp-snooping-querier, arp-route-ip-neigh]
status: official
source: RFC 7761 - Protocol Independent Multicast - Sparse Mode | https://www.rfc-editor.org/rfc/rfc7761 | official | 2026-12-01
---

IGMP-snooping werkt op Layer 2 en helpt een switch multicast binnen een VLAN naar luisterende poorten te sturen. PIM-SM bouwt daarboven multicast-distributie tussen routers. Een correcte snoopingconfiguratie alleen garandeert dus niet dat een bron in een ander subnet de ontvangers bereikt.

## Controlepad

1. Noteer multicastgroep, bronadres indien bekend, ontvanger-VLAN, bron-VLAN en gewenste richting. Bevestig dat de toepassing dezelfde groep en poort gebruikt.
2. Controleer bij de ontvanger of een IGMP-lidmaatschap zichtbaar is op het bedoelde VLAN. Controleer daarnaast de Layer 2 snoopingstatus en querier; dit bevestigt nog geen routerpad.
3. Volg op de routers de multicast-route voor de groep en controleer de PIM-neighborrelaties op de interfaces in het pad.
4. Controleer voor een brongebonden stroom de reverse-path-forwarding (RPF)-keuze richting bron. Een ontbrekende of onverwachte unicast-route kan multicast tegenhouden.
5. Bij PIM-SM: controleer of de gedeelde boom en Rendezvous Point (RP) voor de groep overeenkomen met het ontwerp. Gebruik het lokale platformhandboek voor precieze inspectiecommando's.
6. Vergelijk tellers op opeenvolgende routers en switchpoorten om het punt te vinden waar pakketten stoppen. Wijzig geen RP, route of multicastfilter zonder impact- en rollbackplan.
7. Test de stream vanaf ontvanger en bron en bevestig dat alleen bedoelde VLAN's en hosts de stroom ontvangen.

> [!LET OP] Multicastgroepen zijn niet automatisch beperkt tot één sender of één VLAN. Beoordeel toegang, bronfilters en netwerkbeleid afzonderlijk.

***

---
id: vrrp-failover-testprocedure
title: VRRP-gatewayfailover gecontroleerd testen
category: netwerken
subcategory: Beschikbaarheid
description: Valideer redundantie van een virtuele gateway met een gepland en meetbaar failovertestplan.
kind: procedure
difficulty: gevorderd
tags: [vrrp, gateway, failover, beschikbaarheid]
related: [cisco-hsrp-configuratie-verificatie]
status: official
source: RFC 5798 - Virtual Router Redundancy Protocol Version 3 | https://www.rfc-editor.org/rfc/rfc5798 | official | 2026-12-01
---

VRRP laat routers een virtuele IPv4- of IPv6-gateway delen. Een failovertest controleert meer dan alleen de rolwisseling: hosts moeten de virtuele gateway blijven gebruiken en verkeer moet via de nieuwe actieve router werken.

## Voorbereiding

- Bevestig groep/virtueel adres, actieve router, peers, prioriteiten, timers, preemptiegedrag en eventuele koppeling aan uplinkstatus.
- Identificeer getroffen VLAN's, kritieke applicaties, meetpunten, changevenster, verantwoordelijken en stopcriteria.
- Zorg voor out-of-band beheer en een rollbackplan. Gebruik uitsluitend een goedgekeurde testmethode voor het platform.

## Test en herstel

1. Leg voor de wijziging de VRRP-status op alle peers vast en controleer dat peers elkaar zien.
2. Meet vanaf een testclient de bereikbaarheid van de virtuele gateway én een gecontroleerde bestemming achter de router. Noteer latency en pakketverlies.
3. Voer alleen de vooraf goedgekeurde failovertest uit, bijvoorbeeld een gecontroleerde uitschakeling of isolatie van de actieve router. Voer geen willekeurige interface-shutdown uit in productie.
4. Controleer dat de bedoelde peer Master wordt, dat het virtuele adres bereikbaar blijft en dat routes, NAT- of firewallstate en applicatieverkeer zich gedragen zoals ontworpen.
5. Herstel de beginsituatie volgens changeplan en observeer eventuele preemptie/terugschakeling.
6. Leg omschakeltijd, verlies, onverwachte effecten en resterende afwijkingen vast. Sluit de change pas wanneer alle stop- en acceptatiecriteria zijn beoordeeld.

> [!WAARSCHUWING] VRRP-status kan per adresfamilie, platform en configuratie verschillen. Gebruik de handleiding van het ingezette platform voor de exacte verificatiecommando's; forceer geen failover buiten een gepland venster.

***

---
id: wifi-eap-radius-diagnose
title: Wi-Fi Enterprise-aanmelding met EAP en RADIUS diagnosticeren
category: netwerken
subcategory: Draadloos
description: Bepaal of een draadloze aanmelding faalt bij associatie, EAP, RADIUS-beleid of netwerktoewijzing.
kind: troubleshooting
difficulty: gemiddeld
tags: [wifi, eap, radius, 8021x]
related: [wifi-wpa2-wpa3-enterprise-8021x, wired-8021x-radius-toegangscontrole, wifi-basis]
status: official
source: RFC 3748 - Extensible Authentication Protocol (EAP) | https://www.rfc-editor.org/rfc/rfc3748 | official | 2026-12-01
source: RFC 2865 - Remote Authentication Dial In User Service (RADIUS) | https://www.rfc-editor.org/rfc/rfc2865 | official | 2026-12-01
---

Enterprise-Wi-Fi-aanmelding omvat meerdere stappen. De client associeert met het access point, voert EAP uit via de infrastructuur en de authenticator laat een RADIUS-server het beleid beoordelen. Een foutmelding “kan geen verbinding maken” vertelt niet in welke stap het misgaat.

## Diagnose in lagen

1. Bevestig SSID, client, locatie, tijdstip en of andere clients op dezelfde plek kunnen aanmelden. Noteer het exacte foutbericht zonder wachtwoorden of gevoelige identiteiten te delen.
2. Controleer of de client het SSID ziet en associeert. Problemen vóór de EAP-uitwisseling wijzen eerder naar radio, beveiligingscompatibiliteit of beleid voor het SSID.
3. Bekijk de authenticatielog van de controller en de RADIUS-server voor dezelfde client en tijd. Bepaal of er een Access-Request aankomt en of de server Accept, Reject of geen antwoord geeft.
4. Bij geen request: controleer bereikbaarheid naar RADIUS, bronadres/NAS-identiteit, routing en toegangsregels. Bij Reject: onderzoek de serverreden, accountstatus, certificaatvalidatie en toegewezen beleid. Bij timeout: onderzoek serverbeschikbaarheid en retourpad.
5. Controleer bij certificaat-gebaseerde EAP de geldigheid, naam/vertrouwensketen en tijdsinstellingen aan client- en serverzijde. Vraag gebruikers nooit om certificaatvalidatie uit te schakelen als oplossing.
6. Bij succesvolle authenticatie maar geen netwerktoegang: controleer VLAN/roltoewijzing, DHCP, gateway en toegangsbeleid als afzonderlijke vervolgstappen.
7. Herhaal met een beheerde testclient en bevestig zowel aanmelding als toegang tot de bedoelde diensten.

> [!WAARSCHUWING] Deel geen RADIUS shared secret, gebruikerswachtwoorden of private sleutels in tickets of packet captures. Bescherm authenticatielogs volgens het privacy- en bewaarbeleid.

***

---
id: dhcp-relay-pad-diagnose
title: DHCP-relay tussen client-VLAN en server diagnosticeren
category: netwerken
subcategory: DHCP
description: Volg DHCP-verkeer via een relay en lokaliseer ontbrekende verzoeken of antwoorden.
kind: troubleshooting
difficulty: gemiddeld
tags: [dhcp, relay, vlan, broadcast]
related: [dhcp-dora, cisco-dhcp-server-relay-ip-helper, dhcp-scope-uitputting-diagnose]
status: official
source: RFC 2131 - Dynamic Host Configuration Protocol | https://www.rfc-editor.org/rfc/rfc2131 | official | 2026-12-01
---

DHCP-clients beginnen op een lokaal segment met broadcastverkeer. Een relay-agent kan verzoeken doorsturen naar een DHCP-server op een ander subnet en voegt context over het clientnetwerk toe. Deze procedure volgt de hele keten zonder opnieuw algemene DORA-commando's uit te leggen.

## Onderzoek

1. Noteer client-MAC, access-VLAN, relay-interface, serveradres en tijd. Controleer of meerdere clients in hetzelfde subnet getroffen zijn.
2. Bevestig dat de client daadwerkelijk een Discover/Request verstuurt en op het bedoelde VLAN zit. Een foutieve VLAN-toewijzing kan een gezonde relay omzeilen.
3. Controleer op de Layer 3-interface voor het clientsubnet welke relaybestemming is ingesteld en of de relay-interface actief is. Vergelijk dit met het goedgekeurde DHCP-ontwerp.
4. Controleer aan serverzijde of een verzoek van de relay aankomt en of het bij het juiste subnet/scope hoort. Onderzoek scopecapaciteit, exclusions, policies en eventuele reservering.
5. Als de server antwoordt, volg het antwoord terug naar relay en clientsegment. Controleer routing, ACL/firewallregels en of de relay het antwoord op het juiste VLAN uitstuurt.
6. Controleer op een meetpunt aan clientzijde of Offer/ACK aankomt. Vergelijk een werkende en falende client waar dat mogelijk is.
7. Herhaal de leasevernieuwing volgens lokale procedures en bevestig adres, subnetmasker, gateway, DNS en bereikbaarheid van de bedoelde dienst.

> [!LET OP] Pas een relayadres of scope niet aan zonder te weten welk subnet de relaywaarde aan de server doorgeeft. Verkeerde scopekoppeling kan meerdere clients van onjuiste adressen voorzien.

***

---
id: tcp-retransmissies-diagnose
title: TCP-hertransmissies en pakketverlies lokaliseren
category: netwerken
subcategory: Transportlaag
description: Gebruik TCP-tijdlijn en meetpunten om verlies, vertraging of een serverprobleem van elkaar te onderscheiden.
kind: troubleshooting
difficulty: gemiddeld
tags: [tcp, retransmissie, pakketverlies, wireshark]
related: [tcp-handshake-flags-uitleg, wireshark-tcpdump-filters, iperf3-doorvoersnelheid-meten]
status: official
source: RFC 9293 - Transmission Control Protocol (TCP) | https://www.rfc-editor.org/rfc/rfc9293 | official | 2026-12-01
---

Een TCP-retransmissie betekent dat data opnieuw is verzonden omdat de verwachte bevestiging niet op tijd of niet in de verwachte volgorde is aangekomen. Dat bewijst op zichzelf niet dat een specifiek netwerkapparaat pakketten laat vallen: congestie, padwijzigingen, asymmetrie en endpointbelasting kunnen vergelijkbare signalen geven.

## Meetprocedure

1. Leg bron, bestemming, poort, tijdstip, applicatieactie en impact vast. Vergelijk waar mogelijk een werkende en falende sessie.
2. Verzamel gelijktijdige captures aan beide kanten van het verdachte pad, met toestemming en passende privacymaatregelen. Zorg dat klokken voldoende gelijklopen.
3. Bekijk TCP-sequentie- en ACK-ontwikkeling, duplicaat-ACK's, retransmissies, resets en zero-window-indicaties. Houd rekening met captureverlies en offloading op endpoints.
4. Vergelijk dezelfde stroom aan de twee meetpunten. Pakket aanwezig aan ingang maar ontbrekend aan uitgang verkleint het zoekgebied; meet opnieuw om capture-artefacten uit te sluiten.
5. Controleer interfacefouten, drops, congestietellers en veranderingen aan routing/QoS/firewall op het geïsoleerde segment. Leg tellerwaarden vóór en na een meetinterval vast.
6. Bepaal of vertraging door het netwerk, endpoint of applicatie ontstaat; een zero window wijst bijvoorbeeld op ontvangercapaciteit, niet automatisch op pakketverlies.
7. Herhaal met dezelfde applicatiebelasting na herstel en verifieer dat retransmissies en gebruikersimpact afnemen.

> [!LET OP] Een enkele packet capture kan pakketverlies niet altijd betrouwbaar aantonen. Offload, bufferdruk en een druk meetpunt kunnen de waarneming vertekenen.

***

---
id: asymmetrische-routing-diagnose
title: Asymmetrische routering en stateful firewallproblemen onderzoeken
category: netwerken
subcategory: Routering
description: Controleer of heen- en retourverkeer verschillende paden nemen en daardoor sessies of filtering verstoren.
kind: troubleshooting
difficulty: gevorderd
tags: [routing, firewall, asymmetrie, traceroute]
related: [arp-route-ip-neigh, ping-tracert-pathping-traceroute, ngfw-ids-ips-tls-inspectie-concept]
status: official
source: RFC 1812 - Requirements for IP Version 4 Routers | https://www.rfc-editor.org/rfc/rfc1812 | official | 2026-12-01
---

Asymmetrische routering betekent dat verzoek en antwoord verschillende netwerkpaden volgen. Dat kan normaal en toegestaan zijn, maar stateful firewalls, NAT of inspectiepunten kunnen problemen krijgen als slechts één richting door dezelfde stateful component loopt.

## Diagnosepad

1. Noteer beide endpoints, protocol/poort, tijd en de component waar de sessie faalt. Bevestig of het om een specifieke bestemming of locatie gaat.
2. Controleer routekeuzes in beide richtingen. Een traceroute toont alleen het pad vanaf het meetpunt en kan door filtering of ECMP onvolledig zijn; gebruik waar mogelijk router- en firewalllogs.
3. Zoek de sessie op het stateful apparaat en controleer of SYN/aanvraag en antwoord dezelfde state-context bereiken. Let op drops wegens ontbrekende sessie, ongeldige volgorde of NAT-mismatch.
4. Vergelijk ingress/egress-interface, next hop en policy op beide kanten. Houd rekening met meerdere actieve paden, policy-based routing en load balancing.
5. Bespreek de waarnemingen met routing- en firewallbeheer. Kies een ontwerpconforme oplossing, zoals padconsistentie of expliciet ondersteunde state-synchronisatie; voeg niet zomaar een brede allow-regel toe.
6. Verifieer met dezelfde applicatiesessie dat heen- en retourverkeer correct wordt verwerkt en dat andere paden niet zijn verslechterd.

> [!WAARSCHUWING] Forceer geen symmetrische route door willekeurig routes of NAT-regels te wijzigen. Dat kan verkeer omleiden of redundantie wegnemen.

***

---
id: ntp-netwerk-tijd-diagnose
title: NTP-tijdsynchronisatie in netwerken diagnosticeren
category: netwerken
subcategory: Tijd en beheer
description: Onderzoek waarom een netwerkapparaat geen betrouwbare tijdbron bereikt of een afwijkende klok houdt.
kind: troubleshooting
difficulty: gemiddeld
tags: [ntp, tijd, udp, monitoring]
related: [cisco-logging-klok-ntp, snmp-concept, dns-resolving-proces]
status: official
source: RFC 5905 - Network Time Protocol Version 4 | https://www.rfc-editor.org/rfc/rfc5905 | official | 2026-12-01
---

Correcte tijd ondersteunt logcorrelatie, certificaatvalidatie en monitoring. Een ingestelde NTP-server betekent niet automatisch dat een apparaat gesynchroniseerd is. Controleer bronselectie, bereikbaarheid, kwaliteit en afwijking voordat je de klok handmatig verandert.

## Stappen

1. Noteer lokale tijd, tijdzone, gemeten offset, apparaatrol en het verwachte tijdsynchronisatieontwerp.
2. Controleer welke tijdbronnen geconfigureerd en daadwerkelijk geselecteerd zijn. Let op status zoals ongesynchroniseerd, unreachable of een bron die niet als betrouwbaar wordt beschouwd; precieze veldnamen verschillen per platform.
3. Controleer naamresolutie indien de servernaam wordt gebruikt, daarna routing en ACL/firewallbeleid tussen client en tijdbron. NTP gebruikt doorgaans UDP-poort 123; controleer het concrete ontwerp en beide verkeersrichtingen.
4. Controleer de tijdbron zelf: synchronisatiestatus, upstream, stratum/kwaliteit en eventuele restricties voor clients. Vergelijk met een tweede goedgekeurde bron.
5. Onderzoek offset en drift over een meetperiode. Een grote sprong kan applicaties beïnvloeden; voer een klokcorrectie alleen volgens platform- en changebeleid uit.
6. Verifieer na correctie dat het apparaat een bedoelde bron selecteert, de afwijking stabiel blijft en logtijd overeenkomt met andere systemen.

> [!LET OP] Stratum is geen eenvoudige ranglijst van nauwkeurigheid. Beoordeel ook synchronisatiestatus, bronkwaliteit en netwerkvertraging.

***

---
id: ipv4-fragmentatie-diagnose
title: IPv4-fragmentatie en geblokkeerde ICMP-foutmeldingen onderzoeken
category: netwerken
subcategory: IPv4
description: Diagnoseer IPv4-verkeer dat op een pad met kleinere MTU vastloopt door fragmentatie of filtering.
kind: troubleshooting
difficulty: gevorderd
tags: [ipv4, fragmentatie, mtu, icmp]
related: [wireshark-tcpdump-filters, ping-tracert-pathping-traceroute]
status: official
source: RFC 1191 - Path MTU Discovery | https://www.rfc-editor.org/rfc/rfc1191 | official | 2026-12-01
---

IPv4-pakketten kunnen onderweg fragmenteren als fragmentatie is toegestaan. Wanneer de verzender de Don't Fragment-bit gebruikt, kan een router een pakket boven de uitgaande MTU niet doorsturen en hoort hij een ICMP Destination Unreachable-bericht met code “fragmentation needed” terug te sturen. Als dat bericht wordt gefilterd, kan een verbinding met grotere segmenten vastlopen.

## Onderzoek

1. Vergelijk kleine en grotere overdrachten naar dezelfde bestemming en noteer of het probleem alleen via een tunnel of bepaald pad optreedt.
2. Controleer de MTU van broninterface, tunnel en tussenliggende verbindingen. Gebruik platformtools of captures om pakketgrootte en DF-bit vast te stellen.
3. Zoek op een capturepunt naar IPv4 ICMP type 3/code 4 (fragmentation needed) en controleer of dit de oorspronkelijke verzender bereikt.
4. Controleer of firewallbeleid deze gerichte foutmeldingen toestaat. Sta niet alle ICMP zonder beoordeling toe en zet DF niet blind uit als workaround.
5. Corrigeer de relevante MTU, filtering of tunnelconfiguratie volgens netwerkontwerp en changeproces.
6. Herhaal de overdracht met kleine en grote payloads en controleer dat ook applicatieverkeer normaal werkt.

> [!WAARSCHUWING] Het uitschakelen van DF of willekeurig verlagen van MTU kan fragmentatie of verborgen problemen introduceren. Gebruik packet captures en meetwaarden om de juiste schakel te vinden.

***

