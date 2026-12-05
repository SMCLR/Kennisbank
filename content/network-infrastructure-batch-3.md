---
id: ipv6-router-advertisement-nd-diagnose
title: IPv6 Router Advertisements en Neighbor Discovery diagnosticeren
category: netwerken
subcategory: IPv6
description: Onderzoek waarom een IPv6-host geen bruikbaar adres, default gateway of buuradres leert.
kind: troubleshooting
platform: IPv6-netwerken
difficulty: gemiddeld
tech: [IPv6, ICMPv6, Neighbor Discovery, SLAAC]
tags: [ipv6, nd, router-advertisement, slaac, troubleshooting]
related: [ipv6-basis, arp-route-ip-neigh, wifi-problemen-diagnosepad]
status: official
source: RFC 4861 - Neighbor Discovery for IP version 6 | https://www.rfc-editor.org/rfc/rfc4861 | official | 2026-12-01
source: RFC 4862 - IPv6 Stateless Address Autoconfiguration | https://www.rfc-editor.org/rfc/rfc4862 | official | 2026-12-01
---
## Wat een host leert

IPv6-hosts gebruiken ICMPv6 Neighbor Discovery (ND) om routers en buren te ontdekken. Een Router Solicitation (RS) kan een Router Advertisement (RA) uitlokken. De RA bevat onder meer router lifetime, prefixinformatie en opties die bepalen hoe hosts adressen en andere configuratie leren. Neighbor Solicitation en Neighbor Advertisement ondersteunen adresresolutie, bereikbaarheid en Duplicate Address Detection (DAD).

Een geldig IPv6-adres alleen bewijst niet dat de default route, DNS-configuratie of applicatieverbinding werkt. Beoordeel elk onderdeel afzonderlijk.

## Diagnosevolgorde

1. Noteer host, VLAN/link, verwacht prefix, default gateway, tijdstip en of de storing nieuw of periodiek is.
2. Controleer op de host of een link-local adres bestaat, of globale adressen zijn aangemaakt en of een default route aanwezig is. Vergelijk met een werkende host op dezelfde link.
3. Maak op dezelfde Layer 2-link een korte capture van ICMPv6. Kijk naar RS/RA, Neighbor Solicitation/Advertisement en DAD. Een router kan periodieke RA's sturen; alleen een gemiste RS/RA op één capture bewijst niet dat RA ontbreekt.
4. Controleer in de ontvangen RA de bron, hop limit, router lifetime, prefixinformatie en flags. Controleer of de geadverteerde prefix en lifetimes bij het netwerkplan passen.
5. Controleer of NDP-resolutie naar de default router slaagt en of de host de verwachte buurstatus leert. Controleer daarna pas routering, ACL/firewall en DNS.
6. Bij DAD-conflict: identificeer het dubbele adres en de link waarop het conflict optreedt. Ken niet handmatig hetzelfde adres toe en verwijder geen buurcache voordat de oorzaak bekend is.

## Capturevoorbeeld

Op Linux met `tcpdump` kan een beheerder op de betrokken interface ICMPv6 observeren. Dit is alleen-lezen; vervang de interfacenaam en stop de capture na een korte reproduceerbare test.

```bash safe admin
sudo tcpdump -ni eth0 'icmp6'
```

Gebruik geen packet capture buiten het goedgekeurde segment of langer dan nodig. Houd rekening met privacygevoelige metadata.

## Mogelijke oorzaken

| Waarneming | Onderzoek vervolgens |
|---|---|
| Geen RA zichtbaar op de link | Routerinterface/VLAN, RA-configuratie, multicastfiltering of L2-pad |
| RA zichtbaar, maar geen globale adresconfiguratie | Prefixinformatie en autonomous flag, hostbeleid, DAD en adresconfiguratiebeleid |
| Adres aanwezig, default route ontbreekt | Router lifetime, geldigheid van de RA en hostrouterselectie |
| Link-local buuradres blijft onbereikbaar | VLAN/link, ND-filtering, buurapparaat en eventuele duplicaten |
| Meerdere onverwachte default routers | Onbedoelde/rogue RA-bron en beheer van IPv6-RA-beveiliging op de switch |

> [!LET OP] Zet ICMPv6 niet breed uit om een probleem te omzeilen. Neighbor Discovery en Router Discovery zijn essentieel voor IPv6. Een capture of OS-weergave toont niet altijd dezelfde velden; controleer implementatiegedrag en de lokale platformdocumentatie.

Registreer de waarnemingen vóór en na een wijziging en test met een host op dezelfde VLAN én met een relevante bestemming buiten het subnet.

***

---
id: dhcp-scope-uitputting-diagnose
title: DHCP-adrespool raakt vol: leases onderzoeken en uitbreiden
category: netwerken
subcategory: DHCP
description: Bepaal waarom een DHCP-scope geen adressen meer uitdeelt en kies een veilige hersteloptie.
kind: troubleshooting
platform: DHCPv4-netwerken, leveranciersneutraal
difficulty: gemiddeld
tech: [DHCPv4, IPv4, IPAM]
tags: [dhcp, scope, lease, adrespool, troubleshooting]
related: [dhcp-dora, dhcp-opties-lease-gedrag, dhcp-probleem-169-254-diagnosepad, ip-adresplan-sjabloon]
status: general
source: RFC 2131 - Dynamic Host Configuration Protocol | https://www.rfc-editor.org/rfc/rfc2131 | official | 2026-12-01
source: Microsoft Learn - Increase the number of IP addresses on a subnet | https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/change-ip-hosts-amount-on-subnet | official | 2026-12-01
---
## Symptoom en impact vaststellen

Een uitgeputte DHCP-pool kan nieuwe clients zonder lease laten, terwijl bestaande clients met een nog geldige lease blijven werken. Dit kan eruitzien als een clientprobleem of netwerkstoring. Noteer eerst de scope/subnet, getroffen VLAN, tijdvak, aantal getroffen clients en eventuele wijzigingen.

## Onderzoek in volgorde

1. **Bevestig de scope.** Controleer welk DHCP-serverpaar en welke scope bij het VLAN horen. Controleer relay/IP-helper, subnetmasker en gateway tegen het IP-plan.
2. **Bekijk poolgebruik en leases.** Vergelijk vrije adressen, actieve leases, reserveringen, exclusions en conflictdetectie. Bepaal of de pool echt vol is of dat de server geen requests van het subnet ontvangt.
3. **Zoek naar pieken of foutieve clients.** Kijk naar veel korte leases, herhaalde DISCOVER/REQUEST-berichten, onbekende MAC-adressen, verkeerd aangesloten testapparatuur, VM-clones of clients die van VLAN wisselen.
4. **Controleer bereikbaarheid en relay.** Als het aantal beschikbare adressen niet vol is, controleer DHCP-authorisatie, serverstatus, relay-adres, firewallregels en retourroute. Een relay-fout kan hetzelfde clientresultaat geven als pooluitputting.
5. **Kies pas daarna een oplossing.** Mogelijkheden zijn opruimen van aantoonbaar verouderde reserveringen, leasebeleid aanpassen op basis van churn, een extra subnet/VLAN ontwerpen of het bestaande subnet gecontroleerd vergroten.

## Uitbreiden is een subnetwijziging

Een groter DHCP-adresbereik binnen hetzelfde subnet geeft niet automatisch meer geldige hostadressen. Als het subnetmasker verandert, moeten gateways, statische hosts, reserveringen, ACL's, DHCP-opties, relayconfiguratie en alle betrokken clients worden meegenomen. Plan migratie, overlap en rollback; vergroot niet alleen de DHCP-scope terwijl routering en hosts de oude prefix blijven gebruiken.

Vermijd het verwijderen van leases om snel ruimte te maken zonder te weten of clients nog actief zijn. Een actief adres opnieuw uitgeven kan een duplicate-IP-situatie veroorzaken. Gebruik voor urgente capaciteit alleen vrijgegeven adressen uit IPAM en laat netwerkeigenaar en DHCP-eigenaar de wijziging goedkeuren.

## Controle na herstel

- Vraag met een testclient op het getroffen VLAN een lease aan en controleer adres, prefix, gateway en DNS-opties.
- Controleer dat een bestaande client zijn lease kan vernieuwen.
- Volg scopegebruik en DHCP-servermeldingen tijdens de piekperiode.
- Werk IP-plan, reserveringen, relay- en subnetdocumentatie bij.

> [!WAARSCHUWING] Een subnetmasker aanpassen kan alle statisch geconfigureerde hosts en gateways buiten bereik zetten. Voer die wijziging uit als een netwerkmigratie met inventarisatie, onderhoudsvenster en terugvalplan.

***

---
id: dnssec-validatie-storing-diagnose
title: DNSSEC-validatiefouten in DNS-resolutie diagnosticeren
category: netwerken
subcategory: DNS
description: Onderscheid een DNSSEC-validatiefout van een ontbrekend record, bereikbaarheidstoring of cache-effect.
kind: troubleshooting
platform: DNS-resolvers en DNSSEC-ondertekende zones
difficulty: gevorderd
tech: [DNS, DNSSEC, dig, DNS-resolver]
tags: [dnssec, dns, validatie, rrsig, ds, dnskey]
related: [dns-resolving-proces, dns-recordtypen-uitleg, dns-werkt-niet-diagnosepad, tls-certificaten-openssl]
status: official
source: RFC 4035 - Protocol Modifications for the DNS Security Extensions | https://www.rfc-editor.org/rfc/rfc4035 | official | 2026-12-01
source: RFC 9520 - Negative Caching of DNS Resolution Failures | https://www.rfc-editor.org/rfc/rfc9520 | official | 2026-12-01
---
## DNSSEC in het kort

DNSSEC laat een validerende resolver controleren of DNS-data cryptografisch bij de ondertekende zoneketen hoort en niet onderweg is gewijzigd. Een fout kan ontstaan door een verlopen of ontbrekende handtekening, een onjuiste DS/DNSKEY-koppeling, een mislukte key rollover, een verkeerde systeemklok of een fout in de resolverketen. DNSSEC versleutelt DNS-verkeer niet.

## Diagnosepad

1. Noteer de volledige naam, recordsoort, resolver, clientnetwerk, tijdstip en exacte foutmelding. Vergelijk een getroffen client met een werkende client via dezelfde resolver.
2. Vraag hetzelfde record op bij de normale resolver en bij een tweede goedgekeurde resolver. Vergelijk antwoordcode, antwoorddata en validatiestatus. Verschillen kunnen wijzen op cache, forwarding of resolverconfiguratie.
3. Controleer de zoneketen vanaf de ouderzone: DS-record, DNSKEY-set en RRSIG-tijdvensters. Controleer ook delegatie, nameserver-bereikbaarheid, zonepublicatie en of een recente key-rollover volledig is uitgerold.
4. Controleer tijdsynchronisatie op authoritative servers en validerende resolvers. Een klok die buiten de RRSIG-validiteitsperiode valt, kan geldige data als ongeldig laten beoordelen.
5. Gebruik `dig`-diagnostiek alleen om onderscheid te maken tussen normale validatie en het teruggeven van data bij checking-disabled verzoeken. Als een antwoord met CD-instelling terugkomt terwijl de gewone query faalt, kan dat op validatie wijzen; het is geen bewijs dat de data veilig of correct is.
6. Controleer negatieve antwoorden en cache. Moderne resolvers kunnen validatiefouten tijdelijk cachen; herhaal niet agressief upstream queries en wis niet zonder analyse alle productiecache.

Voorbeeldvragen aan een resolver:

```bash safe
dig voorbeeld.nl A +dnssec
dig voorbeeld.nl A +dnssec +cd
```

`+dnssec` vraagt DNSSEC-records aan waar de resolver die teruggeeft; `+cd` zet de Checking Disabled-bit in de query. Resolvergedrag verschilt, en de flags vervangen geen controle van DS/DNSKEY/RRSIG en resolverlogs.

## Herstel en verificatie

Corrigeer de fout bij de zone- of resolverbeheerder: herstel ondertekende zonepublicatie, DS/DNSKEY-overeenkomst of tijdsynchronisatie volgens het key-rolloverplan. Schakel DNSSEC-validatie niet permanent uit als workaround. Bevestig daarna dat gewone clients weer een gevalideerd antwoord krijgen, controleer de resolverlogs en wacht rekening houdend met caches voordat je de storing sluit.

> [!LET OP] DNSSEC-validatiefoutcaching en negatieve caching kunnen maken dat herstel niet direct zichtbaar is. Voorkom ongecoördineerde cache flushes of wijzigingen aan DS-records; een foutieve DS-publicatie kan een volledige zone onbereikbaar maken voor validerende resolvers.

***

---
id: wifi-roaming-80211kvr-diagnose
title: Wi-Fi-roaming met 802.11k, 802.11v en 802.11r troubleshooten
category: netwerken
subcategory: Wi-Fi
description: Onderzoek haperingen tijdens roaming en bepaal of client, RF-ontwerp of roamingondersteuning de oorzaak is.
kind: troubleshooting
platform: IEEE 802.11 WLAN; productvoorbeelden gebaseerd op Cisco Catalyst 9800
difficulty: gevorderd
tech: [Wi-Fi, 802.11k, 802.11v, 802.11r, WLAN-controller]
tags: [wifi, roaming, 80211k, 80211v, 80211r, rf]
related: [wifi-basis, wifi-standaarden-kanalen-frequenties, wifi-wpa2-wpa3-enterprise-8021x, wifi-problemen-diagnosepad]
status: official
source: Cisco - Understand 802.11r/11k/11v Fast Roams on 9800 WLCs | https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/221671-understand-802-11r-11k-11v-fast-roams-on.html | official | 2026-12-01
---
## Functies onderscheiden

- **802.11k** kan clients helpen nabije AP-kandidaten te ontdekken met neighbor reports.
- **802.11v** kan clients managementinformatie of een BSS Transition Suggestion geven. De client beslist doorgaans zelf of hij het advies volgt.
- **802.11r** ondersteunt een snellere beveiligde overgang tussen access points binnen een WLAN, mits client en infrastructuur compatibel zijn.

Deze functies verbeteren niet zelfstandig een slecht RF-ontwerp. Een client kan sticky blijven, de dekking kan onvoldoende zijn of de clientimplementatie kan anders reageren dan verwacht.

## Diagnose in een reproduceerbare loop

1. Registreer clientmodel/OS, WLAN/SSID, securitymethode, AP's, locatie, tijdstip en applicatie-impact. Reproduceer een loop van dezelfde client en vergelijk met een tweede client.
2. Controleer RF eerst: signaalsterkte en kwaliteit op beide AP's, kanaalinterferentie, dekkingsoverlap, bandkeuze en airtimebelasting. Een roam die pas bij zeer zwak signaal start kan vooral een dekkings- of clientkeuzeprobleem zijn.
3. Vergelijk client- en controllerlogs rond het roam-event: vertrekreden, association/authenticatie, EAP/RADIUS-uitwisseling, client-RSSI, doel-AP en eventuele deauthenticatie. Maak tijdstempels synchroon.
4. Controleer of beide AP's dezelfde SSID, security-instellingen, VLAN/beleid en roamingdomein leveren. Een geslaagde radioverbinding kan nog steeds een sessiebreuk door VLAN-, DHCP- of policyverschil geven.
5. Test 802.11k, 802.11v en 802.11r afzonderlijk in een beperkte pilot. Verander niet alle opties tegelijk. Vergelijk roamingtijd, pakketverlies, applicatieherstel en clientcompatibiliteit.
6. Behoud een fallbackprofiel voor legacy- of IoT-clients. Schakel fast roaming niet netwerkbreed in voordat kritieke clienttypen zijn gevalideerd.

## Wanneer welke richting kiezen

| Symptoom | Eerst onderzoeken |
|---|---|
| Client vindt doel-AP traag | RF-scan, neighbor reports, kanaalplan en clientondersteuning voor 802.11k |
| Client blijft op een zwakke AP | Client roam thresholds, RF-overlap en of 802.11v-aanbevelingen worden gevolgd |
| Korte onderbreking tijdens herauthenticatie | 802.11r/clientondersteuning, EAP/RADIUS-latency en security-instellingen |
| Roam lukt maar applicatie valt weg | IP-adres/VLAN/policy-continuïteit, DHCP en sessiegedrag van applicatie |
| Alleen één clienttype faalt | Driver, firmware, supplicant en compatibiliteit; vermijd een universele WLAN-wijziging |

> [!VERIFIEER] Cisco-voorbeelden en ondersteunde combinaties hangen af van controllerrelease, access point en client. De genoemde standaarden beschrijven mogelijkheden; test de feitelijke clientervaring in de eigen omgeving voordat instellingen worden aangepast.

***

---
id: cisco-vrf-lite-segmentatie
title: Cisco VRF-Lite configureren en routing per VRF verifiëren
category: cisco
subcategory: Routing
description: Scheid Layer 3-routingtabellen op één Cisco Catalyst-switch en controleer de isolatie.
kind: procedure
platform: Catalyst 9200, IOS XE 17.18; controleer andere modellen/releases
difficulty: gevorderd
tech: [Cisco IOS XE, VRF-Lite, Layer 3 switching]
tags: [vrf, segmentatie, routing, cisco]
related: [cisco-layer3-switch-ip-routing-svi, cisco-routingtabel-show-ip-route-lezen, zero-trust-netwerksegmentatie-microsegmentatie]
status: official
source: Cisco Catalyst 9200 IOS XE 17.18 - Configuring VRF-lite | https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9200/software/release/17-18/configuration_guide/rtng/b_1718_rtng_9200_cg/configuring_vrf_lite.html | official | 2026-12-01
---
## Werking en ontwerp

VRF-Lite koppelt Layer 3-interfaces aan afzonderlijke forwarding- en routingtabelcontexten. Daardoor kunnen netwerken met overlappende IP-adressen gescheiden blijven. Een Layer 3-interface hoort bij één VRF tegelijk. VRF-Lite op zichzelf routeert geen verkeer tussen VRF's; route leaking vereist expliciet ontwerp en beleid.

Plan per VRF naam, doel, IP-plan, uplink/peer, benodigde routes, beheerpad en eigenaar. Controleer routecapaciteit en platformlimieten voordat je veel VRF's toevoegt.

## Voorbeeld van één geïsoleerde VRF

Onderstaand voorbeeld maakt een VRF aan en koppelt een routed fysieke interface. Het IP-adres en de interface zijn voorbeeldwaarden. Toepassing van `vrf forwarding` op een bestaande interface kan het bestaande Layer 3-adres verwijderen; voer de overgang uit met consoletoegang en herstelplan.

```cisco change admin
configure terminal
vrf definition GUEST
 rd 65000:20
 address-family ipv4
 exit-address-family
interface GigabitEthernet1/0/10
 no switchport
 vrf forwarding GUEST
 ip address 192.0.2.1 255.255.255.0
 no shutdown
end
```

Voeg pas daarna de benodigde VRF-specifieke peer of route toe volgens het routingontwerp. Een static route op IOS XE gebruikt doorgaans de VRF-context in de routeopdracht; bevestig de exacte syntaxis en volgende-hop-bereikbaarheid voor het platform voordat je een default route invoert.

## Verifiëren

```cisco safe admin
show vrf definition GUEST
show ip route vrf GUEST
show ip interface brief
show running-config interface GigabitEthernet1/0/10
```

Controleer dat het subnet in de bedoelde VRF staat, dat de globale tabel het niet onverwacht bevat en dat een testbestemming alleen via verwachte routes bereikbaar is. Voer ping- of traceroutetests uit met expliciete VRF-context wanneer het platform dat ondersteunt.

## Troubleshooting en rollback

- **Interfaceadres verdwenen:** controleer de volgorde en VRF-toewijzing; herstel het geplande IP-adres onder de juiste context.
- **Geen route zichtbaar:** controleer dat interface up/up is, juiste VRF toont, en dat statische of dynamische route daar wordt geleerd.
- **Verkeer komt niet terug:** controleer retourroute aan de peerzijde; gescheiden VRF-tabellen delen routes niet automatisch.
- **Onbedoelde kruisverbinding:** controleer expliciete route leaking, route-targets of beleid. Neem geen impliciete verbinding aan.

Rollback herstelt de vorige interface-/VRF-configuratie en routes volgens de change. Verwijder een VRF niet zolang interfaces of routes er nog aan gekoppeld zijn.

***

---
id: cisco-qos-mqc-voice-queue
title: Cisco Catalyst QoS met MQC: EF-verkeer classificeren en prioriteren
category: cisco
subcategory: QoS
description: Maak een DSCP-class en egress-policy voor voiceverkeer en controleer de queue-counters.
kind: procedure
platform: Catalyst 9200, IOS XE 17.18; controleer platformondersteuning en bestaande QoS-policy
difficulty: gevorderd
tech: [Cisco IOS XE, MQC, QoS, DSCP]
tags: [qos, mqc, dscp, voice, cisco]
related: [qos-concept, cisco-voice-vlan, cisco-show-interfaces-foutteller]
status: official
source: Cisco Catalyst 9200 IOS XE 17.18 - Configuring QoS | https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9200/software/release/17-18/configuration_guide/qos/b_1718_qos_9200_cg/configuring_qos.html | official | 2026-12-01
---
## MQC-stappen

Modular QoS CLI (MQC) scheidt classificatie (`class-map`), behandeling (`policy-map`) en toepassing op een interface (`service-policy`). Dit voorbeeld matcht reeds gemarkeerd DSCP EF-verkeer op uitgaand verkeer. Het zet niet zelf DSCP-markeringen en garandeert niet dat alle verkeer dat EF draagt vertrouwd mag worden.

## Voorbeeldpolicy

De policer begrenst de priority-queue in dit voorbeeld op 10% van de interfacebandbreedte; dit percentage is alleen een illustratie. Bereken voiceconcurrency, codec-overhead, linkcapaciteit en platformgedrag voordat je een waarde kiest. De policy kan frames boven de ingestelde limiet droppen.

```cisco change admin
configure terminal
class-map match-any VOICE-EF
 match dscp ef
policy-map EDGE-VOICE-OUT
 class VOICE-EF
  priority level 1
  police rate percent 10
   conform-action transmit
   exceed-action drop
interface GigabitEthernet1/0/1
 service-policy output EDGE-VOICE-OUT
end
```

Pas dit niet blind toe op een trunk of uplink met onbekende QoS-configuratie. Bestaande policy's kunnen niet op dezelfde manier worden gecombineerd; controleer eerst `show running-config` en platformqueue-indeling. Classificatie van EF vanuit onbetrouwbare accesspoorten hoort bij een expliciet trust-boundary-ontwerp.

## Verificatie en diagnose

```cisco safe admin
show policy-map EDGE-VOICE-OUT
show policy-map interface GigabitEthernet1/0/1
show class-map VOICE-EF
show running-config interface GigabitEthernet1/0/1
```

Controleer dat de policy in de bedoelde uitgaande richting hangt, de class matcht en tellers veranderen tijdens een gecontroleerde voice-test. Controleer drops/policing, queuebelasting en end-to-end voicekwaliteit. Een match-counter bewijst classificatie, geen succesvolle aflevering op het hele pad.

## Wijzigingsbeheer

Leg de vorige policy en interfaceconfiguratie vast en plan terugrol. Verwijder de service-policy of herstel de oude policy als de test onverwachte drops of degradatie toont. QoS-effect is alleen voorspelbaar wanneer de relevante switches, uplinks en WAN-rand dezelfde markeringen en prioriteiten consistent behandelen.

> [!LET OP] Cisco Catalyst 9200 IOS XE 17.18 documenteert priority levels 1 en 2 en policiemogelijkheden; queuegedrag en ondersteunde actions verschillen per platform. Controleer release- en hardwaredocumentatie vóór productiegebruik.

***

---
id: cisco-ospf-multiarea-areas
title: Cisco OSPFv2 multi-area ontwerpen en verbindingen controleren
category: cisco
subcategory: Routing
description: Deel een OSPF-domein op in backbone- en niet-backbonegebieden en diagnoseer ontbrekende routes.
kind: concept
platform: Cisco IOS XE; voorbeeldsyntax voor IOS XE 17.x
difficulty: gevorderd
tech: [Cisco IOS XE, OSPFv2, ABR]
tags: [ospf, multi-area, area-0, routing]
related: [cisco-ospfv2-single-area-config, cisco-routing-diagnosepad, cisco-route-summarization]
status: official
source: Cisco Catalyst 9200 IOS XE 17.18 - Configuring OSPF | https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9200/software/release/17-18/configuration_guide/rtng/b_1718_rtng_9200_cg/configuring_ospf.html | official | 2026-12-01
---
## Area-indeling

OSPF deelt een routingdomein op in areas om de link-state-database en flooding te structureren. Area 0 is de backbone. Normale niet-backbone-areas verbinden via een Area Border Router (ABR) met Area 0. Een router die meerdere areas verbindt onderhoudt per area de relevante OSPF-topologie-informatie.

Een area-indeling is een ontwerpskeuze, geen automatische schaaloplossing. Plan router-ID's, linknetwerken, area-grenzen, samenvatting, authenticatie en herstelpad. Vermijd een geïsoleerde area zonder bedoelde backboneverbinding; virtual links voegen afhankelijkheden toe en moeten bewust worden ontworpen.

## Voorbeeld op een ABR

In dit schematische voorbeeld bevindt het transitnetwerk naar Area 0 zich in `10.0.0.0/24`; LAN-prefix `10.20.0.0/24` ligt in Area 20. De `network`-statements selecteren interfaces op basis van hun lokale adressen. Configureer eerst adressen en controleer interfaces.

```cisco change admin
configure terminal
router ospf 10
 router-id 10.255.0.1
 network 10.0.0.0 0.0.0.255 area 0
 network 10.20.0.0 0.0.0.255 area 20
 passive-interface GigabitEthernet1/0/10
end
```

Configureer de andere routers met overeenkomende area-toewijzing op de gedeelde link. Maak een gebruikers-LAN-interface passive als daar geen OSPF-buur hoort te ontstaan; maak het transitpad tussen routers niet passive.

## Controle

```cisco safe admin
show ip ospf neighbor
show ip ospf interface brief
show ip ospf database
show ip route ospf
show ip protocols
```

Controleer dat de ABR voor elke bedoelde area interfaces heeft, buren op de transitlinks Full worden en de verwachte intra-/inter-area-routes aanwezig zijn. Als buren ontbreken, vergelijk area-ID, subnet, timers, netwerktype, authenticatie en passive-interface. Als buurstatus goed is maar routes ontbreken, controleer area-advertenties, filters, summarization en route-installatie.

## Ontwerp- en changeveiligheid

Verander één area- of interface-instelling tegelijk. Bij wijziging van area-lidmaatschap kunnen adjacency en routebeschikbaarheid veranderen. Bewaar bestaande configuratie en test reachability naar meerdere prefixes voordat je de wijziging uitbreidt.

***

---
id: cisco-policy-based-routing-pbr
title: Cisco Policy-Based Routing met route-map toepassen en controleren
category: cisco
subcategory: Routing
description: Stuur geselecteerd inkomend verkeer via een direct bereikbare volgende hop in plaats van alleen op bestemmingsroute te vertrouwen.
kind: procedure
platform: Catalyst 9200, IOS XE 17.18; controleer beperkingen op andere hardware
difficulty: gevorderd
tech: [Cisco IOS XE, PBR, ACL, route-map]
tags: [pbr, route-map, routing, cisco]
related: [cisco-statische-routes-default-route, cisco-routing-diagnosepad, cisco-acl-troubleshooting]
status: official
source: Cisco Catalyst 9200 IOS XE 17.18 - Protocol-Independent Features | https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9200/software/release/17-18/configuration_guide/rtng/b_1718_rtng_9200_cg/protocol_independent_features.html | official | 2026-12-01
---
## Wanneer PBR gebruiken

Policy-Based Routing (PBR) selecteert een forwardingactie op basis van matchcriteria, zoals bron-/bestemmingsadressen. Het wordt toegepast op verkeer dat een Layer 3-interface binnenkomt. Gebruik PBR alleen als normale destination-based routing het gewenste beleid niet kan uitdrukken; het maakt het pad minder vanzelfsprekend en kan asymmetrie veroorzaken.

## Voorbeeld met een adjacent next-hop

Dit voorbeeld markeert verkeer van een geselecteerd bronnetwerk en stuurt het naar een rechtstreeks bereikbare next-hop. Vervang documentatieadressen door goedgekeurde adressen. De next-hop moet op Catalyst 9200 volgens de gids adjacent/directly connected zijn.

```cisco change admin
configure terminal
ip access-list extended PBR-SOURCES
 permit ip 10.10.10.0 0.0.0.255 any
route-map PBR-WEB permit 10
 match ip address PBR-SOURCES
 set ip next-hop 192.0.2.1
interface Vlan10
 ip policy route-map PBR-WEB
end
```

Controleer dat de interface een Layer 3-ingangsinterface is, dat ACL alleen de bedoelde bronnen matcht en dat de volgende hop via het normale netwerk bereikbaar is. Niet-gematcht verkeer volgt normale routing. Plan retourrouting: de doelzijde moet het verkeer kunnen beantwoorden via een passend pad.

## Controle en beperkingen

```cisco safe admin
show ip policy
show route-map PBR-WEB
show ip access-lists PBR-SOURCES
show ip route 192.0.2.1
```

Valideer met een gecontroleerde client en bestemming. Controleer interface-/route-map counters en beide richtingen van het gesprek. Op Catalyst 9200 is PBR onder meer beperkt in combinatie met VRF of WCCP op dezelfde interface; NAT en PBR kunnen niet samen op dezelfde interface worden gebruikt. Fragmented verkeer kan het normale pad volgen. Bevestig de exacte beperkingen voor het gebruikte model en release.

## Rollback

Verwijder de `ip policy route-map`-regel van de interface en herstel de vorige route-map/ACL-configuratie volgens changebeheer. Test normale routing opnieuw en bevestig dat geen ongewenst verkeer op het alternatieve pad blijft.

> [!WAARSCHUWING] Een foutieve PBR-match kan veel verkeer omleiden of onbereikbaar maken. Pas geen brede ACL of next-hop toe zonder gecontroleerde scope, retourpad en console-/rollbacktoegang.

***

---
id: kubernetes-pvc-storageclass-diagnose
title: Kubernetes PVC en StorageClass beheren en Pending oplossen
category: virtualisatie
subcategory: Kubernetes
description: Volg de binding van PersistentVolumeClaim naar volume en diagnoseer waarom opslag niet beschikbaar komt.
kind: troubleshooting
platform: Kubernetes met CSI- of andere volumeprovisioner
difficulty: gemiddeld
tech: [Kubernetes, PVC, PersistentVolume, StorageClass, CSI]
tags: [kubernetes, storage, pvc, persistentvolume, csi]
related: [kubernetes-basisbegrippen-pods-services, docker-netwerken-volumes-persistentie, backup-herstelprocedure]
status: official
source: Kubernetes Documentation - Persistent Volumes | https://kubernetes.io/docs/concepts/storage/persistent-volumes/ | official | 2026-12-01
---
## Begrippen

Een PersistentVolumeClaim (PVC) vraagt opslag aan; een PersistentVolume (PV) vertegenwoordigt een beschikbaar volume. Een StorageClass beschrijft hoe dynamische provisioning kan plaatsvinden. De PVC en Pod moeten in dezelfde namespace staan, maar het PV-object is clusterbreed. Een claim die `Pending` blijft betekent dat provisioning of binding nog niet is gelukt.

## PVC aanvragen

Kies een StorageClass die in het cluster bestaat en past bij beschikbaarheid, performance, encryptie, backup en herstelbeleid. Het volgende manifest is een voorbeeld van een ReadWriteOnce-claim; beschikbare access modes en betekenis hangen ook af van provisioner en storage backend.

```yaml change
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: app-data
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: fast-rwo
  resources:
    requests:
      storage: 10Gi
```

Controleer voor toepassing of `fast-rwo` bestaat, of quota en capaciteit toereikend zijn en of de workload deze claimnaam gebruikt. PVC verwijderen kan gevolgen hebben voor het onderliggende volume; controleer vooraf reclaim policy en data-eigenaarschap.

## Diagnose van Pending of mount-fouten

```bash safe
kubectl get pvc -n <namespace>
kubectl describe pvc app-data -n <namespace>
kubectl get storageclass
kubectl get pv
kubectl get events -n <namespace> --sort-by=.metadata.creationTimestamp
```

1. **PVC Pending:** lees Events; controleer StorageClassnaam, provisionercontroller, quota, requested size, access mode en backend-capaciteit.
2. **PVC Bound maar Pod Pending:** bekijk Pod-events en node-/zone-affinity. Een volume kan alleen aan een passende node of zone kunnen worden gekoppeld.
3. **Pod scheduled maar mount faalt:** onderzoek CSI nodeplugin, credentials, volume attachments, filesystem- of netwerkfouten en eventuele node-events.
4. **Claim bindt aan verkeerde PV:** controleer labels/selectors, capaciteit, access modes en expliciete `volumeName`-binding.
5. **Data niet verwacht na herstart:** controleer of de Pod werkelijk de PVC mount, of de applicatie naar het mountpad schrijft en of de juiste claim is gebruikt.

## Afronding en bescherming

Test schrijf-/leesgedrag met de eigenaar van de workload, controleer herstart en rescheduling waar relevant en verifieer backup/restore los van volume-beschikbaarheid. Documenteer StorageClass, claim, PV/backend, zone, reclaim policy en herstelprocedure.

> [!LET OP] Een Kubernetes-PV is geen backup. `ReadWriteOnce` betekent niet automatisch dat slechts één Pod het volume kan gebruiken; exacte multi-attach- en filesystemmogelijkheden zijn afhankelijk van CSI-driver en storageplatform.

***

---
id: kubernetes-node-drain-onderhoud
title: Kubernetes-node gecontroleerd drainen voor onderhoud
category: virtualisatie
subcategory: Kubernetes
description: Verplaats geschikte workloads veilig van een node voordat die node onderhoud krijgt.
kind: procedure
platform: Kubernetes met kubectl en Eviction API
difficulty: gemiddeld
tech: [Kubernetes, kubectl, PodDisruptionBudget]
tags: [kubernetes, node, drain, onderhoud, pdb]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-networkpolicy-pod-isolatie, vm-troubleshooting]
status: official
source: Kubernetes Documentation - Safely Drain a Node | https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/ | official | 2026-12-01
---
## Voorwaarden

`kubectl drain` markeert een node unschedulable en probeert Pods gecontroleerd te evicten. Controleer eerst clustergezondheid, capaciteit op andere nodes, replicas, PodDisruptionBudgets (PDB's), lokale tijdelijke data, DaemonSets en stateful workloads. Drain geen node als de overblijvende capaciteit of quorum onvoldoende is.

## Onderhoudsprocedure

1. Leg node, reden, onderhoudsvenster, workloads en rollback vast. Controleer dat je context naar het juiste cluster wijst.
2. Bekijk nodes, Pods op de doelnode, PDB's en cluster-events. Los bestaande unready replicas of capaciteitstekorten eerst op.
3. Cordon de node zodat nieuwe gewone Pods er niet worden gepland.

```bash change admin
kubectl cordon worker-01
```

4. Drain de node. De optie `--ignore-daemonsets` laat DaemonSet-Pods staan; die moeten tijdens nodeonderhoud bewust worden behandeld. Voeg `--delete-emptydir-data` niet routinematig toe: daarmee accepteer je verlies van data in `emptyDir`-volumes.

```bash change admin
kubectl drain worker-01 --ignore-daemonsets --timeout=10m
```

5. Controleer drainresultaat en applicatiegezondheid op de resterende nodes. Als drain wordt geblokkeerd door PDB of unmanaged Pod, stop en onderzoek de eigenaar en beschikbaarheidsvereisten. Forceer niet blind.
6. Voer onderhoud uit via het platformrunbook. Controleer nodecondities, kubelet/runtime, netwerk en storage voordat de node terugkeert.
7. Maak de node weer schedulable en valideer dat gewenste workloads gezond zijn.

```bash change admin
kubectl uncordon worker-01
```

## Verificatie

Controleer `kubectl get nodes`, Pods, events, PDB-status en workload-level health checks. `Ready` op de node is noodzakelijk maar niet voldoende: laat de applicatie-eigenaar bevestigen dat verkeer, persistent storage en replicatie normaal zijn.

> [!WAARSCHUWING] PDB's kunnen drain tegenhouden om beschikbaarheid te beschermen. Verlaag een PDB of forceer Pod-verwijdering alleen na expliciete impactbeoordeling door de service-eigenaar.

***

---
id: kubernetes-resource-requests-limits
title: Kubernetes resource requests en limits afstellen
category: virtualisatie
subcategory: Kubernetes
description: Begrijp scheduler-reserveringen, CPU-throttling en memory OOM-risico bij resourceconfiguratie.
kind: troubleshooting
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, CPU, geheugen, scheduler]
tags: [kubernetes, requests, limits, resources, oom]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-pvc-storageclass-diagnose, vsphere-performance-troubleshooting-esxtop]
status: official
source: Kubernetes Documentation - Resource Management for Pods and Containers | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ | official | 2026-12-01
---
## Requests en limits

Een **request** geeft de scheduler een waarde om te bepalen of een Pod op een node past. Een **limit** begrenst runtimegebruik als de container die resource overschrijdt. CPU wordt in cores/millicores uitgedrukt; geheugen als hoeveelheid bytes met suffixen zoals `Mi` of `Gi`. Vergeet niet dat waarden per container worden ingesteld en Pod-totalen de som van containers en eventuele init-containerregels kunnen omvatten.

## Voorbeeld

```yaml change
apiVersion: v1
kind: Pod
metadata:
  name: api-example
spec:
  containers:
    - name: api
      image: nginx:1.27
      resources:
        requests:
          cpu: "250m"
          memory: "256Mi"
        limits:
          cpu: "1"
          memory: "512Mi"
```

Dit zijn voorbeeldwaarden, geen universele aanbeveling. Gebruik een goedgekeurde imageversie en stem requests/limits af op metingen, pieken, startupgedrag en workload-SLO's. `nginx:1.27` is hier alleen illustratief; pin en beheer images volgens de organisatieprocedure.

## Symptomen interpreteren

- **Pod blijft Pending:** controleer requests versus node allocatable, quota, affinity/taints en events. Scheduler plant op requests, niet alleen huidig CPU-gebruik.
- **CPU throttling of latency:** vergelijk CPU request/limit met container usage en throttled time. Een lage CPU limit kan uitvoering afknijpen; verhoog die niet zonder capacity review.
- **OOMKilled/restarts:** inspecteer containerstatus, events, geheugenpiek en werkelijke applicatiebehoefte. Een memory limit-overschrijding kan containerbeëindiging veroorzaken.
- **Node druk/eviction:** onderzoek totale requests, daadwerkelijk verbruik, `ephemeral-storage`, system-reserved en workloadprioriteit.
- **Onverwachte defaults:** controleer namespace `LimitRange`, quota en admission-mutaties; waarden kunnen worden ingevuld als de manifesten ze weglaten.

## Meten en aanpassen

Gebruik metrics over representatieve piek- en batchmomenten, niet één momentopname. Wijzig één workload tegelijk, review door service-eigenaar, observeer restarts/latency/queue en rollback bij degradatie. Controleer ook init containers en sidecars.

```bash safe
kubectl describe pod api-example -n <namespace>
kubectl get events -n <namespace> --sort-by=.metadata.creationTimestamp
kubectl top pod api-example -n <namespace>
```

`kubectl top` vereist beschikbare metrics en geeft geen volledige historische analyse. Vergelijk de resultaten met metrics van de monitoringstack en met de geconfigureerde requests/limits.

> [!LET OP] Kubernetes-gedrag hangt af van versie, cgroup-runtime, nodeconfiguratie en admissionbeleid. Beschouw voorbeeldwaarden alleen als startpunt voor gecontroleerde meting.

***

---
id: hyperv-dynamic-memory-capaciteit
title: Hyper-V Dynamic Memory voor VM's plannen en troubleshooten
category: virtualisatie
subcategory: Hyper-V
description: Stel startup-, minimum- en maximumgeheugen af en diagnoseer waarom een VM geheugen tekortkomt.
kind: troubleshooting
platform: Hyper-V op Windows Server; controleer guest- en hostondersteuning
difficulty: gemiddeld
tech: [Hyper-V, Dynamic Memory, PowerShell]
tags: [hyper-v, geheugen, dynamic-memory, vm]
related: [hyperv-vm-aanmaken-powershell, hyperv-checkpoints, vm-troubleshooting, server-prestaties-get-counter-perfmon]
status: official
source: Microsoft Learn - Dynamic Memory for Hyper-V Virtual Machines | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/dynamic-memory | official | 2026-12-01
---
## Geheugenwaarden

Dynamic Memory laat Hyper-V geheugen binnen grenzen aanpassen aan de vraag van een ondersteunde VM. **Startup RAM** is het geheugen bij start; **Minimum RAM** is de laagste dynamische toewijzing na startup; **Maximum RAM** is de bovengrens. De VM-gast, integratiecomponenten en workload moeten dit ondersteunen. Dynamic Memory lost geen applicatielek of host-overcommit automatisch op.

## Huidige configuratie bekijken

```powershell safe admin
Get-VMMemory -VMName 'APP01' |
    Select-Object VMName, DynamicMemoryEnabled, Startup, Minimum, Maximum, Buffer, Priority
```

Controleer ook hostbeschikbaarheid, andere VM's, failover-clusterreserveringen en guest-geheugenindicatoren. Vergelijk de ingestelde grenzen met werkelijke piekbelasting en startupvereisten.

## Voorbeeldinstelling

Het onderstaande voorbeeld schakelt Dynamic Memory in en stelt voorbeeldgrenzen in. Pas de waarden per workload aan en wijzig ze in een goedgekeurd onderhoudsvenster. Controleer eerst dat de VM en host deze configuratie ondersteunen.

```powershell change admin
Set-VMMemory -VMName 'APP01' -DynamicMemoryEnabled $true `
    -StartupBytes 4GB -MinimumBytes 2GB -MaximumBytes 8GB
```

Controleer na wijziging de VM-configuratie en gueststatus. Een te lage startupwaarde kan startup of workloadinitialisatie verhinderen; een te lage minimumwaarde kan ernstige guestdruk veroorzaken. Een ruime maximumwaarde is geen reservering van fysiek hostgeheugen.

## Diagnose

1. **VM meldt weinig geheugen maar host heeft ruimte:** controleer guestgebruik, startup/minimum/maximum en of de guest Dynamic Memory correct detecteert.
2. **Host raakt onder druk:** vergelijk totaal toegewezen geheugen, workloadpieken en clusterreserveringen. Houd capaciteit over voor host- en failoverdiensten.
3. **VM krijgt geheugen niet snel genoeg:** onderzoek workloadpiek en configuratie van startup/minimum/buffer. Verhoog niet willekeurig de buffer zonder hostcapaciteit te toetsen.
4. **Applicatie blijft traag ondanks extra geheugen:** controleer paging, CPU, storage latency, applicatiecache en memory leak; wijzig niet alleen de VM-grens.
5. **Waarden lijken niet actief:** controleer VM-generatie, guestondersteuning, integratieservices en of wijziging direct of pas na herstart effect heeft volgens de gebruikte versie.

> [!VERIFIEER] Beschikbare runtimewijzigingen en ondersteuning hangen af van Windows Server/Hyper-V-versie, VM-configuratie en guestbesturingssysteem. Verifieer de actuele Microsoft-matrix voordat je geheugenbeleid voor productie vastlegt.

***
