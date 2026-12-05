---
id: wired-8021x-radius-toegangscontrole
title: Bekabelde 802.1X-toegang met RADIUS uitrollen en troubleshooten
category: netwerken
subcategory: Toegangscontrole
description: Een gefaseerde werkwijze voor bekabelde 802.1X-toegangscontrole met een RADIUS-server, inclusief voorbereiding, pilot, verificatie en diagnose van geweigerde aanmeldingen.
kind: procedure
platform: Platformonafhankelijk; RADIUS-voorbeeld met Windows Server NPS
difficulty: gevorderd
tech: [IEEE 802.1X, RADIUS, EAP, NPS, bekabeld netwerk]
tags: [802.1x, wired 802.1x, radius, nps, eap, eap-tls, netwerktoegang, toegangscontrole, supplicant, authenticator, switchpoort, nac]
related: [wifi-wpa2-wpa3-enterprise-8021x, cisco-ssh-aaa-tacacs-radius-beheer, cisco-switch-hardening, cmdb-assetbeheer-onboarding-offboarding]
status: general
source: Microsoft Learn - Configure RADIUS Clients | https://learn.microsoft.com/en-us/windows-server/networking/technologies/nps/nps-radius-clients-configure | official | gecontroleerd 2026-12-01
source: Microsoft Learn - Core network components | https://learn.microsoft.com/en-us/windows-server/networking/core-network-guide/core-network-guide | official | gecontroleerd 2026-12-01
---

## Doel

Met bekabelde 802.1X laat je een access-switch de toegang van een aangesloten apparaat controleren via een authenticatieserver, meestal met RADIUS. De werkplek is de **supplicant**, de switchpoort is de **authenticator** en de RADIUS-server beoordeelt het verzoek volgens het ingestelde beleid.

Deze procedure gaat over werkplektoegang via Ethernet. Ze behandelt geen algemene Cisco-beheerlogin met TACACS+ of RADIUS en geen Wi-Fi-configuratie. Apparaten en EAP-methoden verschillen per leverancier; gebruik de handleiding voor de betreffende switch, supplicant en authenticatieserver.

## Voorbereiding

Leg vóór de wijziging vast:

- welke switches, poorten en apparaatgroepen onder de pilot vallen;
- welke gebruikers- of apparaatidentiteiten mogen aanmelden en hoe ze beheerd worden;
- of authenticatie met certificaten (bijvoorbeeld EAP-TLS) of een andere ondersteunde EAP-methode plaatsvindt;
- welk netwerk of VLAN na een geslaagde aanmelding wordt gebruikt, als beleid dat dynamisch toewijst;
- hoe onbekende, niet-beheerde of tijdelijk niet-authenticeerbare apparaten worden behandeld;
- een beheerpad buiten de 802.1X-poorten, hersteltoegang en een terugrolplan.

Zorg dat certificaten, trustketens, DNS, tijdsynchronisatie en bereikbaarheid van de RADIUS-server op orde zijn voor de gekozen methode. Een gebruiker moet de serveridentiteit kunnen controleren; schakel die controle niet uit om een test te laten slagen.

## Uitrol in fasen

1. **Bouw een kleine pilot.** Gebruik testwerkplekken en een beperkt aantal poorten. Houd een alternatief beheerpad beschikbaar.
2. **Registreer elke switch als RADIUS-client.** In NPS is de authenticerende switch het RADIUS-clientapparaat. Registreer het juiste bronadres en gebruik hetzelfde gedeelde geheim op NPS en de switch. Beperk UDP-verkeer voor authenticatie en accounting tot de benodigde netwerkpaden.
3. **Maak beleid voor de pilotgroep.** Koppel de juiste gebruikers- of apparaatgroep, EAP-methode en toegestane netwerktoegang. Kies bewust of een niet-beschikbaar authenticatiesysteem toegang weigert of een gecontroleerde tijdelijke uitwijk toestaat.
4. **Richt de supplicant in.** Lever instellingen via het platform voor apparaatbeheer of het besturingssysteem. Test certificaatkeuze, servervalidatie en herauthenticatie.
5. **Controleer succes en afwijzing.** Test een toegestaan apparaat, een onbekend apparaat en een apparaat met een ongeldig of verlopen certificaat. Controleer zowel de switchsessie als de RADIUS-logregistratie.
6. **Breid stapsgewijs uit.** Neem printers, telefoons, vergaderruimtes, scanners en andere niet-standaard clients apart mee. Gebruik uitzonderingen alleen met eigenaar, motivering, netwerkbeperking en herbeoordelingsdatum.

## Diagnosepad

| Symptoom | Eerst controleren |
|---|---|
| Geen RADIUS-verzoek zichtbaar | Komt het verzoek vanaf het geregistreerde switchadres? Zijn route, firewall en UDP-poorten voor RADIUS beschikbaar? |
| RADIUS ontvangt het verzoek maar weigert | Bekijk de NPS-gebeurtenis, reden van afwijzing, policyvolgorde, groep, EAP-methode en certificaatstatus. |
| Aanmelding slaagt maar netwerktoegang ontbreekt | Controleer poortstatus, VLAN-/toegangsbeleid, DHCP en eventuele dynamische VLAN-toewijzing aan beide kanten. |
| Alleen bepaalde werkplekken falen | Vergelijk supplicantprofiel, apparaatidentiteit, certificaatketen, klok en ondersteunde EAP-instellingen. |
| Verzoeken vallen periodiek uit | Controleer herauthenticatie, redundantie en bereikbaarheid van RADIUS, en eventuele wijziging aan certificaten of gedeelde geheimen. |

Verander per diagnose één oorzaak tegelijk en bewaar de relevante gebeurtenis- en wijzigingsgegevens. RADIUS-geheimen en private sleutels horen niet in tickets of logexports.

## Controle achteraf

- Een toegestaan testapparaat krijgt de bedoelde toegang en een niet-toegestaan testapparaat niet.
- De switch en RADIUS-server tonen dezelfde identiteit, policy-uitkomst en tijd.
- Uitzonderingen zijn beperkt, gedocumenteerd en periodiek herbeoordeeld.
- De pilot laat een werkend beheer- en herstelpad zien voordat de uitrol wordt uitgebreid.

> [!VERIFIEER] Switchcommando's, dynamische VLAN-toewijzing, fallbackgedrag en EAP-ondersteuning zijn platform- en versieafhankelijk. Verifieer deze onderdelen in de documentatie van de exacte switch en NPS-versie en test ze op een pilotpoort.

***

---
id: ipfix-netwerkflow-monitoring
title: Netwerkverkeer monitoren met IPFIX en flowdata
category: netwerken
subcategory: Analyse en monitoring
description: Richt flowmonitoring in met exporters en collectors, controleer de volledigheid van IPFIX-data en gebruik die voor capaciteitsanalyse en netwerkdiagnose.
kind: concept
platform: Platformonafhankelijk; IPFIX-conforme netwerkapparatuur en collector
difficulty: gemiddeld
tech: [IPFIX, flowmonitoring, netwerkbeheer]
tags: [ipfix, netflow, flowdata, exporter, collector, netwerkmonitoring, bandbreedte, top talkers, verkeersanalyse]
related: [snmp-concept, netwerkmonitoring-zabbix-prtg-pingsweep, wireshark-tcpdump-filters, monitoring-alerting-ontwerp, bandbreedte-berekeningen]
status: general
source: RFC 7011 - Specification of the IPFIX Protocol | https://www.rfc-editor.org/rfc/rfc7011 | official | gecontroleerd 2026-12-01
---

## Doel

Flowmonitoring geeft een samenvatting van verkeer dat een meetpunt passeert: bijvoorbeeld bron en bestemming, protocol, poorten, tijdsduur en aantallen bytes of pakketten. Een **exporter** maakt flowrecords en verstuurt ze; een **collector** ontvangt, bewaart en presenteert ze.

IPFIX standaardiseert het uitwisselen van flowinformatie. Fabrikanten kunnen daarnaast eigen velden of uitbreidingen aanbieden. Flowdata is bruikbaar voor verkeerspatronen en capaciteitsvragen, maar vervangt geen packet capture: je ziet doorgaans geen volledige pakketinhoud.

## Ontwerp vóór de configuratie

1. Kies de vraag die je wilt beantwoorden: top talkers, verkeer per applicatie/protocol, trend per uplink, of onderzoek van een tijdvenster.
2. Kies meetpunten die het relevante verkeer zien. Een flow die alleen aan één kant van een router of firewall wordt gemeten, geeft geen totaalbeeld van beide richtingen.
3. Controleer welke velden de exporter levert en of de collector de bijbehorende IPFIX-templates ondersteunt.
4. Bepaal exportfrequentie, bewaartermijn, opslag en toegang. Flowrecords kunnen interne adressen, gebruikerspatronen en dienstrelaties onthullen.
5. Synchroniseer de klok van exporters en collectors met de tijdsbron van de organisatie.

## Inrichten en valideren

Configureer op de exporter het meetpunt, de geselecteerde flowvelden, de collectorbestemming en de transportinstellingen die beide producten ondersteunen. Laat de collector IPFIX op het afgesproken adres en transport ontvangen. Beperk het exportpad met ACL's of firewallbeleid tot de beheer- en monitoringnetwerken.

Valideer daarna in deze volgorde:

1. De exporter heeft een actieve flowmonitor en exportbestemming.
2. De collector ontvangt templates én datarecords van de verwachte exporter.
3. De interface, richting, tijdstempels en byte-/pakketvelden zijn herkenbaar.
4. Een gecontroleerde teststroom verschijnt binnen de afgesproken export- en verwerkingstijd.
5. Een vergelijking met interfacecounters laat zien dat de datastroom plausibel is. Flowmetingen en interfacecounters hoeven door sampling, timing en meetpunt niet exact gelijk te zijn.

## Flowdata interpreteren

| Waarneming | Onderzoeksvraag |
|---|---|
| Veel verkeer van één bron | Is dit een verwachte back-up, softwaredistributie, update of onverwachte activiteit? |
| Ongebruikelijke bestemming of poort | Is de bestemming bekend en past het protocol bij de applicatie? Bevestig zo nodig met firewalllogs of packet capture. |
| Verkeer groeit over meerdere meetperioden | Is er een structurele groei of een tijdelijk piekmoment? Vergelijk met de bandbreedte en wijzigingskalender. |
| Collector toont gaten of onbekende velden | Ontbreken templates, exportpakketten, tijdsynchronisatie of ondersteuning voor fabrikantvelden? |

Een flowrecord bewijst op zichzelf niet dat een applicatie of gebruiker verantwoordelijk is. NAT, proxies, sampling, asymmetrische routes en overlappende meetpunten beïnvloeden de interpretatie.

## Veelvoorkomende fouten

- Alleen de collector configureren en vergeten het exportpad vanaf de netwerkapparatuur toe te staan.
- Flowdata behandelen als volledige packet capture of als exacte meting van elke interfacebyte.
- Geen rekening houden met templates, waardoor de collector records niet goed kan decoderen.
- Een te lange bewaartermijn instellen zonder opslag- en toegangsbeleid.
- Een conclusie trekken uit één exporter terwijl het relevante pad op meerdere routers of firewalls loopt.

## Controle achteraf

Controleer periodiek of alle verwachte exporters data aanleveren, templates worden bijgewerkt, de klok klopt en de collector geen verlies of opslagproblemen meldt. Leg meetpunten en exporter-ID's vast in de netwerkdocumentatie.

***

---
id: cisco-eigrp-configuratie-troubleshooting
title: EIGRP op Cisco IOS XE configureren en troubleshooten
category: cisco
subcategory: Routing
description: Configureer een eenvoudige EIGRP IPv4-topologie op Cisco IOS XE, beperk hello-verkeer met passive-interface en diagnoseer ontbrekende buren of routes.
kind: procedure
platform: Cisco IOS XE; classic EIGRP-configuratiemodus
difficulty: gevorderd
tech: [Cisco IOS XE, EIGRP, IPv4, dynamische routing]
tags: [eigrp, router eigrp, dynamic routing, routing, eigrp neighbor, eigrp troubleshooting, passive-interface]
related: [cisco-routingprotocollen-vergelijking, cisco-ospfv2-single-area-config, cisco-routing-diagnosepad, cisco-routingtabel-show-ip-route-lezen]
status: official
source: Cisco - IP Routing Configuration Guide, IOS XE 17.x, EIGRP | https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ip-routing/b-ip-routing/m_ire-enhanced-igrp.html | official | gecontroleerd 2026-12-01
---

## Doel en uitgangspunt

EIGRP is een dynamisch routeringsprotocol. Dit voorbeeld gebruikt classic mode op twee Cisco IOS XE-routers die via `GigabitEthernet0/0` met elkaar zijn verbonden. Het transitnetwerk is `10.1.12.0/24`; R1 heeft daarnaast `10.10.10.0/24` en R2 `10.20.20.0/24` als LAN-netwerken.

De interfaces moeten vooraf geadresseerd en operationeel zijn. Gebruik dit voorbeeld alleen in een lab of na een goedgekeurde wijziging: een routeringswijziging kan routes toevoegen, wijzigen of verwijderen.

## EIGRP configureren

Configureer op R1 het transitnetwerk en het LAN. De LAN-interface is passive: het netwerk wordt wel in EIGRP opgenomen, maar er worden geen EIGRP-buurberichten naar clients gestuurd.

```cisco change admin
router eigrp 100
 network 10.1.12.0 0.0.0.255
 network 10.10.10.0 0.0.0.255
 passive-interface GigabitEthernet0/1
```

Configureer op R2 dezelfde autonomous system-waarde en de eigen LAN-prefix:

```cisco change admin
router eigrp 100
 network 10.1.12.0 0.0.0.255
 network 10.20.20.0 0.0.0.255
 passive-interface GigabitEthernet0/1
```

De interface-indeling verschilt per router. Controleer vóór invoer welke interface naar de buurrouter wijst en welke naar het LAN. De `network`-regels selecteren lokale interfaces op basis van adres en wildcardmasker; ze zijn geen vervanging voor het configureren van interfaceadressen.

## Controleren

```cisco safe admin
show ip eigrp neighbors
show ip protocols
show ip eigrp topology
show ip route eigrp
```

Verwacht een buur op het transitnetwerk en EIGRP-routes voor de LAN-prefix van de andere router. Controleer ook dat lokale LAN-netwerken niet als EIGRP-bureninterfaces actief zijn.

## Diagnosepad

1. **Geen buur zichtbaar:** controleer interface status, IP-adressen en subnet, bereikbaarheid op het transitnetwerk, hetzelfde EIGRP-AS-nummer en of een interface onbedoeld passive is.
2. **Buur bestaat, maar route ontbreekt:** controleer of het bedoelde netwerk door een `network`-regel wordt geselecteerd, of de prefix in de topologietabel staat en of routefilters of distribute-lists de route blokkeren.
3. **Verkeerde interface adverteert:** verfijn de `network`-wildcards en maak clientinterfaces passive.
4. **Route staat wel in EIGRP maar niet in de routingtabel:** onderzoek concurrerende routes, administrative distance, next-hop bereikbaarheid en eventuele interface- of routefilters.

Vergelijk op beide routers `show ip protocols`, de buurstatus en de routeprefix. Verander niet tegelijk timers, K-waarden, authenticatie en netwerkselectie; isoleer eerst de afwijking.

## Veelvoorkomende fouten

- Op de twee routers een verschillend AS-nummer configureren.
- Een wildcardmasker gebruiken dat meer interfaces selecteert dan bedoeld.
- De transitinterface passive maken en daardoor geen buur vormen.
- Een client-LAN niet passive maken, waardoor EIGRP-hellos op een gebruikerssegment worden verzonden.
- Verwachten dat `network` zelf een interface-IP-adres instelt.

> [!VERIFIEER] Cisco biedt zowel classic als named EIGRP-configuratiemodi. Deze procedure gebruikt classic mode; controleer op het exacte routermodel en IOS XE-release welke modus en commando's worden ondersteund voordat je ze in productie gebruikt.

***

---
id: cisco-ebgp-peering-prefixfilters
title: eBGP op Cisco IOS XE configureren met prefixfilters
category: cisco
subcategory: Routing
description: Richt een eenvoudige eBGP-peering op Cisco IOS XE in met expliciete import- en exportfilters, en controleer sessie, geadverteerde prefixes en ontvangen routes.
kind: procedure
platform: Cisco IOS XE 17.x; IPv4 eBGP
difficulty: gevorderd
tech: [Cisco IOS XE, BGP, eBGP, prefix-list, route-map]
tags: [bgp, ebgp, bgp peering, route filtering, route-map, prefix-list, route leak, isp]
related: [cisco-routingprotocollen-vergelijking, cisco-routing-diagnosepad, cisco-route-summarization, cisco-redistribute-concept]
status: official
source: Cisco - Connecting to a Service Provider Using External BGP, IOS XE 17.x | https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ip-routing/b-ip-routing/m_irg-external-sp-0.html | official | gecontroleerd 2026-12-01
source: RFC 8212 - Default External BGP Route Propagation Behavior without Policies | https://www.rfc-editor.org/rfc/rfc8212 | official | gecontroleerd 2026-12-01
---

## Doel en labtopologie

Dit voorbeeld richt een IPv4 eBGP-sessie op tussen een eigen router in AS `64520` en een upstream-peer in AS `64530`. De peeradressen `192.0.2.1` en `192.0.2.2`, plus de geadverteerde prefix `203.0.113.0/24`, zijn documentatieadressen en geen productieallocaties.

De interfaces en peerroute moeten al werken. De lokale route voor de geadverteerde prefix moet in de routingtabel staan. De voorbeeldimport accepteert alleen de default route, bedoeld voor een kleine edge-router die van de provider uitsluitend een default route hoort te ontvangen.

## Filters maken en aan de peer koppelen

De outbound prefix-list laat alleen de expliciete voorbeeldprefix toe. De inbound prefix-list accepteert alleen `0.0.0.0/0`. De route-map gebruikt de prefix-list en heeft daardoor een impliciete weigering voor niet-gematchte prefixes.

```cisco change admin
ip prefix-list PL-TO-UPSTREAM seq 5 permit 203.0.113.0/24
ip prefix-list PL-FROM-UPSTREAM seq 5 permit 0.0.0.0/0
route-map RM-TO-UPSTREAM permit 10
 match ip address prefix-list PL-TO-UPSTREAM
route-map RM-FROM-UPSTREAM permit 10
 match ip address prefix-list PL-FROM-UPSTREAM
router bgp 64520
 neighbor 192.0.2.2 remote-as 64530
 address-family ipv4
  network 203.0.113.0 mask 255.255.255.0
  neighbor 192.0.2.2 activate
  neighbor 192.0.2.2 route-map RM-FROM-UPSTREAM in
  neighbor 192.0.2.2 route-map RM-TO-UPSTREAM out
 exit-address-family
```

Het `network`-statement maakt een prefix alleen bekend als dezelfde prefix in de lokale routingtabel aanwezig is. Voor deze voorbeeldconfiguratie moet de upstream-peer aan zijn kant eveneens de juiste AS, peerconfiguratie en beleidsfilters hebben.

## Verifiëren

```cisco safe admin
show ip bgp summary
show ip bgp
show ip bgp neighbors 192.0.2.2 advertised-routes
show ip prefix-list PL-TO-UPSTREAM
show ip prefix-list PL-FROM-UPSTREAM
show route-map RM-TO-UPSTREAM
show route-map RM-FROM-UPSTREAM
```

Controleer dat de sessie `Established` is, dat alleen de bedoelde lokale prefix wordt geadverteerd en dat alleen de verwachte default route wordt geaccepteerd. Een sessie kan `Established` zijn terwijl beleidsfilters alle routes weigeren.

## Veelvoorkomende fouten

- Remote-AS, peeradres, interfaceadres of bronpad klopt niet.
- De lokale prefix staat niet exact in de routingtabel, zodat `network` niets origineert.
- De peer wordt niet in de IPv4 address family geactiveerd.
- Prefix-list of route-map is niet aan de juiste neighbor-richting gekoppeld.
- Importbeleid is te ruim of exportbeleid bevat ongewenste netwerken.

> [!WAARSCHUWING] Een BGP-fout kan verkeer omleiden of routes ongewenst verspreiden. Gebruik geen generieke `permit any`-policy en pas voorbeeldprefixes nooit rechtstreeks toe op een ISP-peering. Valideer toegewezen prefixes, import- en exportbeleid, peerafspraken, route-objecten en eventuele RPKI-controles volgens het eigen netwerkbeleid.

> [!VERIFIEER] Cisco IOS XE ondersteunt meerdere BGP-configuratiemodi en beleidsopties. Controleer de exacte syntax op het gebruikte platform en de release; test een beleidswijziging waar mogelijk eerst zonder live productiepeering.

***

---
id: cisco-snmpv3-polling-configureren
title: Cisco IOS XE SNMPv3-polling met beperkte leesrechten configureren
category: cisco
subcategory: Monitoring en beheer
description: Configureer een SNMPv3-poller op Cisco IOS XE met authenticatie, privacy, een beperkte leesview en een toegestane monitoringbron.
kind: procedure
platform: Cisco IOS XE 17.x
difficulty: gevorderd
tech: [Cisco IOS XE, SNMPv3, monitoring, ACL]
tags: [snmp, snmpv3, authpriv, monitoring, read-only, access-list, nms]
related: [snmp-concept, netwerkmonitoring-zabbix-prtg-pingsweep, cisco-logging-klok-ntp, cisco-switch-hardening]
status: official
source: Cisco - SNMP Configuration Guide, IOS XE 17, Configuring SNMP Support | https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/snmp/configuration/xe-17-x/snmp-xe-17-book/nm-snmp-cfg-snmp-support.html | official | gecontroleerd 2026-12-01
---

## Doel

SNMPv3 kan authenticatie en privacy (versleuteling) gebruiken voor communicatie met een monitoringplatform. Deze configuratie is bedoeld voor **polling met alleen leesrechten** vanaf één NMS-adres. Ze configureert geen traps of informs en geeft het monitoringaccount geen schrijfview.

Vervang `192.0.2.50` door het vaste beheeradres van de poller. Gebruik unieke geheimen die voldoen aan het organisatiebeleid; zet echte wachtwoorden nooit in documentatie, tickets of gedeelde configuratievoorbeelden.

## Configuratie

Maak een standaard-ACL met alleen de NMS-bron, een read-view, een SNMPv3-groep op privacy-niveau en een gebruiker. `1.3.6.1.2.1` is hier een voorbeeld van de standaard MIB-2-subtree; beperk de view verder als de collector minder informatie nodig heeft.

```cisco change admin
ip access-list standard NMS-SOURCES
 permit host 192.0.2.50
snmp-server view NMS-READ 1.3.6.1.2.1 included
snmp-server group NMS-GROUP v3 priv read NMS-READ access NMS-SOURCES
snmp-server user nms-poller NMS-GROUP v3 auth sha-2 256 AUTH_SECRET priv aes 128 PRIV_SECRET
```

Vervang `AUTH_SECRET` en `PRIV_SECRET` door afzonderlijke geheime waarden in de CLI; deze placeholders zijn geen letterlijke wachtwoorden. Configureer aan de NMS-kant dezelfde gebruiker, authenticatie- en privacyprotocollen. Beperk netwerkverkeer tussen poller en apparaten tot wat het gekozen SNMP-ontwerp vereist.

## Controleren

```cisco safe admin
show snmp user nms-poller
show snmp group
show snmp view
show access-lists NMS-SOURCES
```

Controleer vervolgens in de NMS dat een poll slaagt vanaf de verwachte bron en dat de collector de gewenste gegevens kan lezen. Controleer ook dat een poll vanaf een niet-toegestaan adres wordt geweigerd. Gebruik geen write-community of write-view om een leesprobleem op te lossen.

## Diagnosepad

1. Geen user of groep zichtbaar: controleer of configuratie is geaccepteerd en opgeslagen; controleer daarna de releasebeperkingen.
2. Time-out vanaf de NMS: controleer ACL-bronadres, managementroute, firewall en het bronadres dat het apparaat werkelijk ziet.
3. Authenticatiefout: vergelijk gebruikersnaam, authenticatiealgoritme en authenticatiegeheim aan beide kanten.
4. Privacy/decryptiefout: controleer privacy-algoritme en privacygeheim; deze staan los van de authenticatiegegevens.
5. Poll slaagt maar verwachte OID's ontbreken: controleer de read-view, MIB-ondersteuning van het platform en permissies in de collector.

## Veelvoorkomende fouten

- De NMS heeft een ander bronadres dan de ACL toestaat.
- Een gebruiker is aan een andere groep gekoppeld dan verwacht.
- Alleen de gebruiker is aangemaakt, maar er ontbreekt een passende SNMP-groep.
- De view is te breed of er wordt onnodig een write-view toegekend.
- Secrets worden hergebruikt tussen apparaten of letterlijk in configuratiebeheer opgeslagen.

> [!VERIFIEER] De ondersteunde SHA- en AES-varianten verschillen per IOS XE-release en hardware. Deze voorbeeldconfiguratie gebruikt SHA-2 256 en AES 128; bevestig die opties met de command reference voor het exacte apparaat en test NMS-interoperabiliteit vóór uitrol.

***

---
id: hyperv-vlan-host-vm-trunk-configuratie
title: VLAN's op Hyper-V host- en VM-adapters configureren
category: virtualisatie
subcategory: Hyper-V
description: Wijs Hyper-V management- en VM-adapters toe aan access-VLAN's of configureer een trunk voor een netwerkapparaat in een gast-VM, met verificatie en terugrolpunten.
kind: procedure
platform: Windows Server 2019/2022/2025 met Hyper-V; cmdlets verschillen per release
difficulty: gevorderd
tech: [Hyper-V, PowerShell, 802.1Q, VLAN]
tags: [hyper-v, vlan, vmnetworkadaptervlan, virtual switch, trunk, access, management os]
related: [hyperv-virtual-switches, proxmox-storage-netwerk-cluster, vsphere-netwerk-vswitch-portgroup, vlan-trunking-cisco-ios, vm-troubleshooting]
status: official
source: Microsoft Learn - Configure virtual local area networks for Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/deploy/configure-virtual-local-area-networks-for-hyper-v | official | gecontroleerd 2026-12-01
source: Microsoft Learn - Set-VMNetworkAdapterVlan | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmnetworkadaptervlan?view=windowsserver2022-ps | official | gecontroleerd 2026-12-01
---

## Doel en vereisten

Met een VLAN-instelling op de virtuele netwerkadapter bepaalt Hyper-V welke VLAN-tag bij VM- of hostverkeer wordt gebruikt. Dit artikel vult de basisuitleg over externe, interne en private virtual switches aan. Het gaat om VLAN-toewijzing op adapters, niet om het aanmaken van die switchtypen.

Controleer vóór wijziging:

- dat de fysieke adapter en upstream-switch 802.1Q ondersteunen;
- dat de fysieke switchpoort als access of trunk is ingericht zoals het ontwerp vereist;
- dat de externe Hyper-V-switch en eventuele management-OS-vNIC bekend zijn;
- dat je console- of out-of-band-toegang hebt als de managementverbinding kan wegvallen.

Een VLAN op de Hyper-V-adapter maakt het VLAN niet automatisch aan op de fysieke switch en maakt routering tussen VLAN's niet mogelijk.

## Access-VLAN voor een VM

Bekijk eerst de huidige switch en VLAN-koppeling:

```powershell safe admin
Get-VMNetworkAdapter -VMName "APP01"
Get-VMNetworkAdapterVlan -VMName "APP01"
```

Koppel daarna de adapter aan een access-VLAN. Dit wijzigt de netwerkconfiguratie van de VM:

```powershell change admin
Set-VMNetworkAdapterVlan -VMName "APP01" -Access -VlanId 20
```

Gebruik het VLAN-ID dat in het netwerkplan voor deze VM hoort. Verifieer dat de VM-adapter met de bedoelde virtuele switch is verbonden en dat de upstream-poort dit VLAN doorlaat.

## Management-OS-VLAN

Als de host het externe switchpad deelt, wijs je de management-OS-vNIC expliciet toe aan het beheernetwerk. Lees eerst de adapternaam uit en gebruik exact die naam:

```powershell safe admin
Get-VMNetworkAdapter -ManagementOS
Get-VMNetworkAdapterVlan -ManagementOS
```

```powershell change admin
Set-VMNetworkAdapterVlan -ManagementOS -VMNetworkAdapterName "Management" -Access -VlanId 10
```

Vervang `Management` door de bestaande management-OS-adapternaam. Verlies van de managementverbinding is mogelijk als VLAN, adapternaam of fysieke switchpoort niet overeenkomen.

## Trunk voor een netwerk-VM

Een trunk is alleen nodig als een virtueel netwerkapparaat in de VM zelf meerdere VLAN's afhandelt, bijvoorbeeld een labrouter. Laat niet zonder noodzaak gewone server-VM's VLAN-tags injecteren.

```powershell change admin
Set-VMNetworkAdapterVlan -VMName "RTR-LAB" -Trunk -AllowedVlanIdList "10,20,30" -NativeVlanId 10
```

Stem native VLAN en toegestane VLAN's af op de configuratie van de fysieke en virtuele paden. Controleer vervolgens de ingestelde VLAN-modus:

```powershell safe admin
Get-VMNetworkAdapterVlan -VMName "RTR-LAB"
```

## Veelvoorkomende fouten

- De VM-adapter is correct getagd, maar de upstream-switchpoort laat het VLAN niet toe.
- De management-OS-vNIC krijgt een VLAN-ID die afwijkt van het beheerontwerp.
- Een trunk heeft een verkeerde native VLAN of te ruime toegestane VLAN-lijst.
- Het IP-adres of de gateway in de gast hoort bij een ander subnet dan het toegewezen VLAN.
- Een externe wijziging verbreekt de remote beheersessie met de Hyper-V-host.

## Controle achteraf

Controleer adapter, switch, VLAN en IP-configuratie aan beide kanten. Test daarna gatewaybereikbaarheid en de bedoelde dienst. Houd een terugrolplan klaar voordat je managementnetwerken wijzigt.

> [!WAARSCHUWING] Een VLAN-wijziging op een management-OS-adapter kan de bereikbaarheid van de host verbreken. Voer die wijziging uit met consoletoegang en een terugrolmogelijkheid.

> [!VERIFIEER] Cmdletparameters, adapternamen en trunkondersteuning hangen af van Hyper-V-versie en adaptertype. Controleer de lokale `Get-Help`-informatie en Microsoft-documentatie voor de hostversie.

***

---
id: hyperv-backup-herstel-windows-server-backup
title: Hyper-V VM's back-uppen en herstellen met Windows Server Backup
category: virtualisatie
subcategory: Hyper-V
description: Plan een Windows Server Backup voor Hyper-V met aandacht voor VM-volumes, VSS, herstelbereik en bekende beperkingen; sluit af met een hersteltest.
kind: procedure
platform: Windows Server met Hyper-V en Windows Server Backup
difficulty: gemiddeld
tech: [Hyper-V, Windows Server Backup, VSS, hersteltest]
tags: [hyper-v, backup, back-up, restore, herstel, windows server backup, vss, csv]
related: [windows-server-backup-wbadmin, hyperv-checkpoints, proxmox-backup-vzdump-pbs, backup-herstelprocedure, backup-testen-hersteltest-draaiboek]
status: unverified
source: Microsoft Learn - Back up virtual machines from parent partition | https://learn.microsoft.com/en-us/troubleshoot/windows-server/virtualization/back-up-hyper-v-vm-from-parent-partition | official | gecontroleerd 2026-12-01
---

## Doel en reikwijdte

Dit artikel beschrijft de aandachtspunten voor VM-back-up en herstel met **Windows Server Backup (WSB)** op een Hyper-V-host. WSB is één mogelijke oplossing; clusters, CSV-opslag, applicatie-eisen en herstel op VM-niveau kunnen een andere back-uptool vereisen. Volg voor de algemene strategie ook de organisatieprocedure voor back-up en herstel.

Een Hyper-V-checkpoint is geen onafhankelijke back-up. Back-updata hoort op een afzonderlijk beschermd doel te staan en moet periodiek worden teruggezet in een testomgeving.

## Voorbereiding

1. Inventariseer voor elke VM waar configuratiebestanden, VHD/VHDX-bestanden en relevante hostbestanden staan.
2. Bepaal of de VM op standalone-opslag of CSV staat en of de gekozen WSB-versie en oplossing die opslag ondersteunt.
3. Controleer de gastintegratieservices en VSS-ondersteuning voor de besturingssystemen en applicaties die je beschermt.
4. Stel vast of herstel van losse VM's nodig is. Microsofts WSB-procedure kan bij Hyper-V-herstel alle volumes herstellen; herstel van één individuele VM is daarmee niet vanzelfsprekend beschikbaar.
5. Kies retentie, back-updoel, versleuteling, toegangsbeheer en hersteldoel conform het 3-2-1- en RPO/RTO-beleid.

## Back-up inrichten

De Microsoft-procedure voor WSB vereist dat de Hyper-V VSS-writer voor de gebruikte configuratie correct beschikbaar is. Controleer in WSB dat Hyper-V als toepassingsbron wordt herkend; volg voor eventuele registratie de Microsoft-instructie voor de specifieke Windows Server-versie. Maak vooraf een systeemstatus-/registryback-up wanneer die instructie een registerwijziging voorschrijft.

Neem alle volumes mee die VM-configuratie, virtuele schijven en benodigde Hyper-V-configuratiebestanden bevatten. Alleen het volume met de zichtbare VM-map selecteren kan onvoldoende zijn als bestanden verdeeld staan over meerdere volumes.

Voer eerst een gecontroleerde back-up uit en controleer de WSB-resultaten en relevante VSS-/Hyper-V-logboeken. Een succesvolle taakmelding is nog geen bewijs dat een VM bruikbaar hersteld kan worden.

## Herstellen

Voer herstel eerst uit naar een geïsoleerde of alternatieve locatie waar dit door de gekozen WSB-workflow wordt ondersteund. De Microsoft-workflow voor toepassingsherstel verloopt in grote lijnen als volgt:

1. Open Windows Server Backup en start **Recover**.
2. Selecteer de server en het herstelpunt.
3. Kies **Applications** als hersteltype en selecteer **Hyper-V**.
4. Kies de door de herstelprocedure aangeboden doel-/herstellocatie en start herstel.
5. Controleer de VM-configuratie, virtuele schijven, integratieservices en eventuele checkpoints.
6. Start de VM in isolatie, controleer het besturingssysteem en laat de applicatie-eigenaar een functionele controle uitvoeren.

Plan een volledig VM-herstel volgens de exacte WSB-versie en Microsoft-procedure. De documentatie beschrijft specifieke beperkingen, waaronder CSV-opslag en situaties met meerdere checkpoints; neem niet aan dat een oudere workaround voor iedere huidige omgeving geldt.

## Veelvoorkomende fouten

- Niet alle volumes met VM-bestanden of configuratie meenemen.
- Back-upstatus verwarren met een geslaagde hersteltest.
- Een checkpoint als back-up beschouwen.
- Verwachten dat WSB altijd één individuele VM kan herstellen.
- De CSV- en checkpointbeperkingen van de gekozen tool niet vooraf controleren.

## Controle achteraf

- De back-up bevat het bedoelde VM-herstelpunt en de relevante volumes.
- Een hersteltest start de VM en valideert data en applicatiegedrag.
- De gemeten hersteltijd past bij de afgesproken RTO; herstelpunt en dataverlies passen bij de RPO.
- Back-upkopieën zijn afgeschermd tegen ongeautoriseerde wijziging of verwijdering.
- De procedure is bijgewerkt na wijzigingen aan opslaglocatie, clusters of back-upsoftware.

> [!VERIFIEER] De gekoppelde Microsoft-pagina beschrijft WSB-gedrag en beperkingen die afhangen van Windows Server-versie, CSV-gebruik, VM-configuratie en checkpointstructuur. Bevestig de actuele ondersteuningsmatrix bij Microsoft en de back-upleverancier voordat je WSB als productieoplossing kiest.

***

---
id: vsphere-performance-troubleshooting-esxtop
title: vSphere VM-prestaties troubleshooten met host- en VM-metrics
category: virtualisatie
subcategory: VMware vSphere
description: Isoleer prestatieproblemen van vSphere-VM's door gast-, host-, CPU-, geheugen-, opslag- en netwerkmetingen in samenhang te vergelijken.
kind: troubleshooting
platform: VMware vSphere ESXi 7.x en 8.x; controleer andere releases afzonderlijk
difficulty: gevorderd
tech: [VMware vSphere, ESXi, esxtop, CPU Ready, opslaglatency]
tags: [vsphere, esxi, vm traag, performance troubleshooting, esxtop, cpu ready, memory ballooning, storage latency, network latency]
related: [vm-troubleshooting, vsphere-concepten-esxi-vcenter, vsphere-netwerk-vswitch-portgroup, server-prestaties-get-counter-perfmon, capaciteitsplanning]
status: official
source: Broadcom Knowledge Base - Troubleshooting ESX/ESXi virtual machine performance issues | https://knowledge.broadcom.com/external/article/304594/troubleshooting-esxesxi-virtual-machine.html | official | gecontroleerd 2026-12-01
---

## Doel

Dit diagnosepad verdiept de algemene VM-troubleshooting met ESXi-hostmetingen. Gebruik het wanneer applicaties traag of onregelmatig reageren en de oorzaak niet direct in de gast zichtbaar is. Vergelijk bij voorkeur de getroffen VM met een gezonde VM op dezelfde host, datastore of port group.

Meet eerst symptoom, beginmoment, duur, betrokken VM's en recente wijzigingen. Een hoge hostbelasting op zichzelf bewijst niet dat die de gemelde applicatietraagheid veroorzaakt.

## Diagnosevolgorde

### 1. Gast en applicatie

Controleer eerst CPU, geheugen, disk en netwerk in de gast, plus applicatie- en OS-logboeken. Bepaal of de vertraging alleen in één applicatie optreedt of ook bij andere diensten in dezelfde VM. Vergelijk met een periode waarin de VM goed functioneerde.

### 2. Host-CPU

Gebruik vSphere Performance Charts of `esxtop` om hostbelasting en scheduling te vergelijken. In `esxtop` zijn `%RDY` (CPU Ready) en `%CSTP` (co-stop) signalen om nader te onderzoeken; interpreteer ze per VM, vCPU-aantal, meetvenster en workload. Controleer CPU-limits, resource pools, overcommit en het aantal toegewezen vCPU's voordat je meer CPU toevoegt.

```bash safe admin
esxtop
```

### 3. Geheugen

Vergelijk toegewezen, actief en hostbeschikbaar geheugen. Controleer ballooning, host swapping en eventueel swapgedrag in de gast. Ga na of een VM- of resourcepoollimiet het gedrag verklaart. Een hoge toegewezen hoeveelheid is niet hetzelfde als actief geheugengebruik.

### 4. Datastore en opslagpad

Bekijk latency en queue-indicatoren op VM-, host- en datastorelaag. In `esxtop` kunnen DAVG, KAVG en GAVG helpen bepalen of vertraging bij de opslaglaag, VMkernel of totale opslagroute ontstaat. Vergelijk het tijdvenster met pieken, back-ups, snapshots, andere VM's en meldingen van het storageplatform.

### 5. Virtueel en fysiek netwerk

Controleer VM-vNIC, port group, vSwitch/uplink, drops en fouten aan host- en fysieke switchzijde. Vergelijk de betrokken VM met andere VM's op hetzelfde netwerkpad. Een netwerkprobleem kan zich als applicatielatency voordoen; bevestig de richting met netwerkmetingen en niet alleen met CPU-statistieken.

## Oorzaak isoleren en herstellen

1. Noteer de meetwaarden en het tijdvenster waarin het probleem optreedt.
2. Vergelijk VM, host, datastore en netwerkpad om vast te stellen waar het verschil begint.
3. Wijzig één relevante factor tegelijk, bijvoorbeeld een onbedoelde resource limit of aantoonbaar overbelaste host.
4. Herhaal dezelfde meting en controleer de applicatie met de service-eigenaar.
5. Escaleer met timestamps, VM/hostnamen, grafieken, `esxtop`-gegevens en relevante events naar storage-, netwerk- of platformbeheer wanneer de oorzaak buiten de VM ligt.

## Veelvoorkomende fouten

- Extra vCPU's toevoegen terwijl scheduling contention al de oorzaak is.
- Eén percentage als universele drempel gebruiken zonder de workload en het meetvenster te kennen.
- Alleen in de gast meten en host- of datastorelatency overslaan.
- Een storageprobleem aan de VM toeschrijven zonder DAVG/KAVG/GAVG of storage-arraygegevens te vergelijken.
- Een snapshot- of back-uptaak tijdens het meetvenster negeren.

## Controle achteraf

Vergelijk dezelfde metrics en applicatietest vóór en na de wijziging. Controleer dat de verbetering aanhoudt tijdens de belasting waarin het probleem eerder voorkwam en dat geen andere VM of dienst nadelig is beïnvloed.

> [!VERIFIEER] Metriekdefinities, beschikbare Performance Charts en `esxtop`-velden verschillen per ESXi-release en hardware. De genoemde waarden zijn diagnose-indicatoren, geen universele prestatiedrempels; volg de documentatie voor de gebruikte vSphere-versie.
