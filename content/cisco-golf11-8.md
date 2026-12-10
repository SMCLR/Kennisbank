---
id: cisco-cucm-cme-webex-calling
title: Cisco-telefonieplatformen vergeleken: CUCM, CME en Webex Calling
category: cisco
subcategory: voice
description: Vergelijking van Cisco Unified Communications Manager, CME op een router en Webex Calling in de cloud, met typische inzet en controles.
kind: concept
platform: Cisco Unified CM / IOS XE / Webex
difficulty: gemiddeld
tech: [Cisco, VoIP, Webex Calling]
tags: [cucm, cme, webex calling, voip, ip telefonie, cube]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco Collaboration | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kunt uitleggen welk Cisco-belplatform bij welke organisatie past en waar je bij een telefoniestoring moet zoeken. Alle drie regelen de callcontrol: toestellen registreren, nummers vertalen en gesprekken opzetten. Het verschil zit in waar die functie draait en wie hem beheert.

## Vergelijking

| Kenmerk | CUCM | CME | Webex Calling |
| --- | --- | --- | --- |
| Draait op | Cluster van virtuele servers | IOS XE-router op de locatie | Cloud van Cisco |
| Beheer | Webinterface van de publisher | CLI van de router | Control Hub |
| Schaal | Groot, meerdere vestigingen | Eén kleine vestiging | Klein tot groot |
| Redundantie | Publisher met subscribers | Afhankelijk van de router | Geregeld door de dienst |
| Openbaar telefoonnet | SIP-trunk, vaak via CUBE | Spraakpoorten of SIP-trunk | Belabonnement of eigen lokale gateway |

## Typische inzet

- **CUCM**: grotere organisaties die zelf de regie willen, met uitgebreide belplannen en integraties zoals contactcenters. Reken op onderhoud van servers, upgrades en back-ups.
- **CME**: een zelfstandige locatie met een beperkt aantal toestellen, waar de router tegelijk netwerk en telefooncentrale is.
- **Webex Calling**: organisaties die geen eigen belservers willen. De internetverbinding wordt cruciaal. Voor een vestiging die bij uitval intern moet kunnen bellen bestaat een survivability gateway.

Bij een migratie van on-premises naar cloud bestaan platformen vaak een tijd naast elkaar, gekoppeld met een SIP-trunk.

## CME controleren

Op een CME-router zie je welke toestellen geregistreerd zijn. SCCP-toestellen en SIP-toestellen hebben aparte commando's.

```cisco safe
show telephony-service
show ephone registered
show voice register all
show dial-peer voice summary
```

## Vragen bij een storing

1. Is één toestel geraakt, één vestiging of iedereen?
2. Registreert het toestel? Zo niet, controleer voice-VLAN, DHCP, DNS en de bereikbaarheid van de callcontrol.
3. Werkt intern bellen wel maar extern niet? Kijk dan naar de trunk, de gateway of de provider.
4. Is er eenrichtingsaudio? Controleer routering en firewallregels voor het mediaverkeer.

## Controle achteraf

Doe na een wijziging een intern gesprek, een uitgaand en een inkomend extern gesprek, en test doorschakelen. Controleer ook of noodnummers volgens het belplan goed worden gerouteerd, zonder onaangekondigd een echt noodnummer te bellen.

---
id: cisco-aci-concept
title: Cisco ACI: concept van het datacenter-fabric met APIC, tenants en EPG's
category: cisco
subcategory: datacenter
description: Uitleg van de kernbegrippen van Cisco ACI, de spine-leaf-opbouw en de manier waarop contracts verkeer tussen groepen toestaan.
kind: concept
platform: Cisco ACI / Nexus 9000
difficulty: gevorderd
tech: [Cisco ACI, APIC, VXLAN]
tags: [aci, apic, spine leaf, tenant, epg, contract, datacenter]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: Cisco Application Centric Infrastructure | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt de basisbegrippen van Application Centric Infrastructure (ACI), zodat je een gesprek of storingsmelding over het fabric kunt volgen. In ACI configureer je niet switch voor switch, maar beschrijf je centraal welke systemen met elkaar mogen praten.

## Opbouw van het fabric

- **Leaf-switches**: hier sluit je servers, firewalls en externe routers op aan.
- **Spine-switches**: verbinden de leafs onderling. Elke leaf is met elke spine verbonden.
- **APIC**: de controller, meestal een cluster van drie. Hierin staat het beleid. Gebruikersverkeer loopt niet via de APIC, dus bij uitval blijft het fabric doorsturen.

Onder water gebruikt het fabric IS-IS als underlay en VXLAN als overlay. Die hoef je niet zelf te configureren.

## Logisch model

| Begrip | Betekenis |
| --- | --- |
| Tenant | Afgescheiden beheerdomein, bijvoorbeeld een klant of afdeling |
| VRF | Eigen routeringstabel binnen een tenant |
| Bridge domain | Layer 2-domein, met eventueel een of meer subnetten als gateway |
| Application profile | Verzameling groepen die samen een toepassing vormen |
| EPG | Endpoint group: systemen met hetzelfde beleid |
| Contract | Regels (filters) voor verkeer tussen EPG's |
| L3Out | Koppeling naar een gerouteerd netwerk buiten het fabric |

Standaard mogen systemen binnen dezelfde EPG met elkaar communiceren. Verkeer tussen verschillende EPG's wordt geblokkeerd totdat een contract het toestaat. Eén EPG **provides** het contract, de andere **consumes** het.

## Voorbeeld

Een webapplicatie krijgt EPG `web`, `app` en `db`. Je maakt een contract van `app` (consumer) naar `db` (provider) dat alleen de databasepoort toestaat. `web` kan de database dan niet rechtstreeks bereiken.

## Eerste controles

Op de APIC-CLI bekijk je de clusterstatus en de geregistreerde switches.

```bash
acidiag avread
acidiag fnvread
moquery -c fvTenant
```

Bij een verbindingsprobleem controleer je in de APIC-webinterface achtereenvolgens: is het endpoint geleerd, zit het in de juiste EPG, is er een contract en staan er faults op de betrokken objecten.

## Controle achteraf

Test na een beleidswijziging zowel het verkeer dat moet werken als verkeer dat geblokkeerd hoort te blijven, en kijk of er nieuwe faults zijn verschenen op de tenant.

---
id: cisco-ucs-intersight-concept
title: Cisco UCS en Intersight: servers beheren met service profiles
category: cisco
subcategory: datacenter
description: Hoe Cisco UCS servers als stateless hardware via profielen beheert en welke rol Intersight speelt.
kind: concept
platform: Cisco UCS / Intersight
difficulty: gevorderd
tech: [Cisco UCS, Intersight, Datacenter]
tags: [ucs, intersight, service profile, fabric interconnect, stateless, firmware]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco Unified Computing System | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt waarom een UCS-server zijn identiteit uit een profiel haalt en wat dat betekent bij vervanging van hardware.

## Onderdelen

- **Blade- en rackservers**: de rekenkracht.
- **Fabric Interconnects**: meestal een paar, waarop de servers en chassis zijn aangesloten. Ze leveren netwerk- en opslagverbindingen.
- **UCS Manager**: beheersoftware die op de Fabric Interconnects draait.
- **Intersight**: beheerplatform als clouddienst, ook als virtual appliance voor eigen datacenters.

## Stateless computing

Een service profile beschrijft wie een server is. De fysieke blade is vervangbaar.

| In het profiel | Voorbeeld |
| --- | --- |
| Identiteit | UUID, MAC-adressen, WWN's uit pools |
| Netwerk en opslag | vNIC's, VLAN's, vHBA's |
| Gedrag | Bootvolgorde, BIOS-instellingen |
| Onderhoud | Firmwarebeleid |

Gaat een blade kapot, dan koppel je het profiel aan een reserveblade. Die krijgt dezelfde adressen, zodat opslagzonering en licenties die daaraan hangen blijven kloppen. Voorwaarde is dat het besturingssysteem van centrale opslag start, of dat je de lokale schijven meeneemt.

Een **template** gebruik je om veel gelijke profielen te maken. Bij een *updating template* werken wijzigingen door naar alle gekoppelde profielen, bij een *initial template* niet.

## Rol van Intersight

Intersight geeft één overzicht over meerdere locaties: inventaris, gezondheidsmeldingen, controle op ondersteunde combinaties van firmware en drivers, en het openen van supportzaken. In **Intersight Managed Mode** beheer je de Fabric Interconnects vanuit Intersight en heten de profielen daar server profiles. UCS Manager Mode is de klassieke variant.

## Controleren in UCS Manager

```text
show server status
show server inventory
show service-profile inventory
```

## Aandachtspunten

- Wijzigen van een updating template kan veel servers tegelijk raken, soms met een herstart.
- Stel een onderhoudsbeleid in dat herstarts pas na bevestiging uitvoert.
- Maak een back-up van de configuratie voor grote wijzigingen en firmware-upgrades.

## Controle achteraf

Controleer of elk profiel gekoppeld is aan de bedoelde server, of er geen openstaande kritieke meldingen zijn en of het besturingssysteem netwerk en opslag over beide paden ziet.

---
id: cisco-sd-access-concept
title: Cisco SD-Access: fabric, LISP, VXLAN en rol van Catalyst Center en ISE
category: cisco
subcategory: campus
description: Uitleg in beginnerstermen van hoe SD-Access een campusnetwerk als fabric met automatische segmentatie opbouwt.
kind: concept
platform: Cisco IOS XE / Catalyst Center
difficulty: gemiddeld
tech: [SD-Access, LISP, VXLAN, ISE, Catalyst Center]
tags: [sd-access, fabric, lisp, vxlan, sgt, catalyst center, ise]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: Cisco Software-Defined Access | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kunt uitleggen wat SD-Access anders doet dan een klassiek campusnetwerk met VLAN's en ACL's per switch.

## Underlay en overlay

De **underlay** is het gewone gerouteerde netwerk tussen de switches, vaak met IS-IS. Zijn enige taak is dat alle fabric-switches elkaar kunnen bereiken. Daarbovenop ligt de **overlay**: virtuele netwerken waarin gebruikersverkeer in tunnels wordt vervoerd.

| Techniek | Vraag die hij beantwoordt |
| --- | --- |
| LISP | Achter welke switch zit dit apparaat nu? |
| VXLAN | Hoe vervoer ik het verkeer ernaartoe? |
| SGT | Tot welke groep behoort de gebruiker en wat mag die? |

## Rollen in het fabric

- **Edge node**: de access-switch waarop apparaten aansluiten. Elke edge gebruikt hetzelfde gateway-adres (anycast gateway), zodat een apparaat kan verhuizen zonder nieuw IP-adres.
- **Control plane node**: houdt met LISP bij waar elk apparaat zit.
- **Border node**: de uitgang naar datacenter, WAN en internet.

## Catalyst Center en ISE

**Catalyst Center** (voorheen DNA Center) is het beheerplatform: je ontwerpt locaties en adrespools en het rolt de configuratie uit naar de switches. **ISE** controleert wie of wat aansluit (802.1X of MAB) en geeft een virtueel netwerk en een Scalable Group Tag mee.

Segmentatie heeft twee niveaus. Virtuele netwerken (VRF's) scheiden bijvoorbeeld gasten van medewerkers. Binnen zo'n netwerk bepalen SGT's welke groepen met elkaar mogen praten, los van het IP-adres.

## Kijken op een edge node

```cisco safe
show lisp session
show device-tracking database
show access-session
show cts environment-data
show cts role-based sgt-map all
```

Beheer de fabric-configuratie vanuit Catalyst Center. Handmatige wijzigingen op de CLI kunnen later worden overschreven of voor afwijkingen zorgen.

## Wanneer wel en niet

SD-Access loont bij grotere campussen met veel segmentatie-eisen. Het vraagt geschikte switches, licenties, ISE en kennis van het platform. Voor een klein kantoor is een gewoon ontwerp met VLAN's meestal beter te beheren.

## Controle achteraf

Controleer of een testapparaat is geauthenticeerd, de juiste SGT en pool heeft gekregen, de LISP-sessie actief is en het beleid zowel toegestaan als geblokkeerd verkeer goed behandelt.

---
id: cisco-catalyst-sdwan-componenten
title: Cisco Catalyst SD-WAN: Manager, Controller, Validator en WAN Edge
category: cisco
subcategory: vpn en wan
description: De rol van elk onderdeel in de Cisco Catalyst SD-WAN-architectuur en hoe ze samenwerken.
kind: concept
platform: Cisco IOS XE Catalyst SD-WAN
difficulty: gemiddeld
tech: [Cisco SD-WAN, OMP, IPsec]
tags: [sd-wan, vmanage, vsmart, vbond, wan edge, omp, tloc]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Catalyst SD-WAN | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je weet welk onderdeel waarvoor verantwoordelijk is, zodat je bij een storing op de juiste plek zoekt.

## Onderdelen

| Naam nu | Oude naam | Vlak | Taak |
| --- | --- | --- | --- |
| SD-WAN Manager | vManage | Beheer | Webinterface, configuratie, bewaking, software-updates |
| SD-WAN Controller | vSmart | Control | Verdeelt routes, sleutels en beleid via OMP |
| SD-WAN Validator | vBond | Orchestratie | Eerste aanmelding en authenticatie, helpt bij NAT |
| WAN Edge | vEdge / cEdge | Data | Router op de locatie die het verkeer doorstuurt |

## Hoe ze samenwerken

1. Een nieuwe WAN Edge krijgt via zero-touch provisioning of een bootstrapbestand het adres van de Validator.
2. Router en Validator controleren elkaars identiteit met certificaten. De Validator vertelt waar Manager en Controllers staan.
3. De router bouwt beveiligde control-verbindingen (DTLS of TLS) op met Manager en Controller.
4. Via OMP (Overlay Management Protocol) adverteert de router zijn netwerken en **TLOC's**: de aansluitpunten per transport, zoals internet of MPLS.
5. Tussen de WAN Edges ontstaan IPsec-tunnels. BFD meet per tunnel verlies, vertraging en jitter.

Gebruikersverkeer loopt niet via de Controllers. Valt de control-verbinding weg, dan blijft een router tijdelijk doorsturen met de laatst geleerde informatie. Nieuwe wijzigingen komen dan niet binnen.

## Controleren op een IOS XE-router

```cisco safe
show sdwan control local-properties
show sdwan control connections
show sdwan omp peers
show sdwan omp routes
show sdwan bfd sessions
```

## Storingszoeken

| Symptoom | Eerst controleren |
| --- | --- |
| Geen control-verbinding | Klok, certificaat, serienummerlijst, DNS en firewall |
| Control goed, geen BFD-sessie | NAT-type en gefilterde UDP-poorten tussen locaties |
| Tunnel goed, subnet onbereikbaar | OMP-routes en toegepast beleid |

## Controle achteraf

Controleer in de Manager en op de router dat alle verwachte control-verbindingen en BFD-sessies actief zijn en test verkeer naar een andere locatie over elk transport.

---
id: cisco-thousandeyes-concept
title: Cisco ThousandEyes: zichtbaarheid in internet- en SaaS-paden
category: cisco
subcategory: monitoring
description: Hoe ThousandEyes-agents netwerkpaden en applicatieprestaties buiten je eigen netwerk meten.
kind: concept
platform: Cisco ThousandEyes
difficulty: beginner
tech: [ThousandEyes, Monitoring, SaaS]
tags: [thousandeyes, agent, path visualization, saas, bgp, internet]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: ThousandEyes | https://www.thousandeyes.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt hoe je aantoont waar een probleem met een clouddienst zit: bij de werkplek, het eigen netwerk, de provider of de dienst zelf. SNMP-monitoring ziet alleen je eigen apparaten. ThousandEyes voert actieve tests uit over het hele pad.

## Soorten agents

| Agent | Waar | Gebruik |
| --- | --- | --- |
| Cloud Agent | Door ThousandEyes beheerd op veel locaties | Je publieke diensten van buitenaf testen |
| Enterprise Agent | VM, container of ondersteunde Cisco-switch of router | Vanuit kantoor of datacenter meten |
| Endpoint Agent | Laptop van de gebruiker | Wifi, VPN en ervaring van één gebruiker |

## Soorten tests

- **Netwerk**: verlies, vertraging en jitter tussen agent en doel of tussen agents.
- **DNS**: antwoordtijd en juistheid van naamresolutie.
- **Web**: HTTP-bereikbaarheid, laadtijd van pagina's en gescripte transacties.
- **Voice**: kwaliteit van een gesimuleerde RTP-stroom.
- **BGP**: of je prefixen wereldwijd correct zichtbaar zijn.

**Path Visualization** tekent de hops van agent naar doel, zodat je ziet in welk netwerk verlies of vertraging begint.

## Voorbeeldaanpak: een SaaS-dienst is traag

1. Zet een HTTP-test naar de aanmeldpagina op vanaf een Enterprise Agent op kantoor en enkele Cloud Agents.
2. Zijn ook de Cloud Agents traag, dan ligt het waarschijnlijk bij de dienst.
3. Is alleen kantoor traag, bekijk dan het pad en het verlies bij je provider.
4. Is alleen één thuiswerker traag, gebruik dan de Endpoint Agent om wifi en VPN te beoordelen.

Draait de agent op een Catalyst-switch, dan zie je de status van de container met:

```cisco safe
show app-hosting list
```

## Aandachtspunten

- Een hop die niet antwoordt in de padweergave is niet automatisch een storing. Beoordeel het verlies tot aan het einddoel.
- De agent heeft uitgaande HTTPS-toegang naar het platform nodig.
- Meer tests en kortere intervallen verbruiken meer licentie-eenheden.
- Endpoint Agents verzamelen gegevens over werkplekken. Stem dit af met privacybeleid en informeer gebruikers.

## Controle achteraf

Controleer of de agent online is, de test resultaten levert en of de alarmregel een nulmeting heeft, zodat hij niet bij normale schommelingen afgaat.

---
id: cisco-ios-xr-commit-model
title: Cisco IOS XR: het commit-model en verschillen met IOS voor beheerders
category: cisco
subcategory: beheer en hardware
description: Configureren op IOS XR met kandidaat-configuratie, commit en rollback, en de belangrijkste verschillen met IOS.
kind: procedure
platform: Cisco IOS XR
difficulty: gevorderd
tech: [Cisco IOS XR, Configuratiebeheer]
tags: [ios xr, commit, rollback, kandidaat-configuratie, commit confirmed, service provider]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS XR | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kunt veilig een wijziging doorvoeren op IOS XR. In IOS werkt elke regel meteen. In XR verzamel je wijzigingen eerst in een **kandidaat-configuratie** (target config) die pas na `commit` actief wordt.

## Verschillen met IOS

| Onderwerp | IOS / IOS XE | IOS XR |
| --- | --- | --- |
| Activeren | Direct per regel | Na `commit` |
| Opslaan | `write memory` | Automatisch bij commit |
| Terugdraaien | Handmatig of via archief | Ingebouwde rollback |
| eBGP | Route-map optioneel | Route policy nodig om routes uit te wisselen |

## Wijzigen en controleren

```cisco change
configure
 interface GigabitEthernet0/0/0/1
  description Uplink-core
  ipv4 address 192.0.2.1 255.255.255.252
  no shutdown
 exit
 show configuration
 show commit changes diff
 commit confirmed 120
```

`show configuration` toont de nog niet actieve regels. `commit confirmed 120` activeert ze 120 seconden. Controleer in die tijd of je de router nog bereikt en bevestig met:

```cisco change
commit
```

Bevestig je niet, dan draait XR de wijziging automatisch terug.

## Afbreken en fouten

- `abort` verlaat de configuratiemodus en gooit niet-gecommitte regels weg.
- Bij `exit` of `end` met openstaande wijzigingen vraagt XR of je ze wilt committen. Kies bij twijfel `no`.
- Mislukt een commit, bekijk dan de reden met `show configuration failed`.
- `configure exclusive` voorkomt dat anderen tegelijk committen.

> [!WARNING] `commit replace` vervangt de volledige actieve configuratie door de kandidaat. Alles wat daar niet in staat, verdwijnt, inclusief beheertoegang.

## Terugdraaien na een commit

```cisco safe
show configuration commit list
show configuration commit changes last 1
```

```cisco change
rollback configuration last 1
```

Geef belangrijke wijzigingen een herkenbare naam met `commit label` of een toelichting met `commit comment`.

## Controle achteraf

Controleer met `show configuration commit list` dat je commit is geregistreerd, bekijk `show ipv4 interface brief` en controleer de routeringsburen die de wijziging kan raken.

---
id: cisco-smart-call-home
title: Cisco Smart Call Home: automatische meldingen bij hardware- en softwareproblemen
category: cisco
subcategory: monitoring
description: Hoe Call Home diagnose- en storingsberichten naar Cisco of een eigen mailbox stuurt en hoe je dat controleert.
kind: procedure
platform: Cisco IOS XE / NX-OS
difficulty: gemiddeld
tech: [Cisco IOS XE, Call Home, Monitoring]
tags: [call home, smart call home, diagnostiek, tac, e-mail, alert group]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco Smart Call Home | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je laat een apparaat zelf een melding sturen bij bijvoorbeeld een defecte voeding, temperatuurprobleem of mislukte diagnosetest, met de inventaris en uitvoer die nodig zijn voor het onderzoek.

## Opbouw

| Begrip | Betekenis |
| --- | --- |
| Profiel | Bepaalt bestemming en transport (HTTPS of e-mail) |
| Alert group | Soort gebeurtenis: diagnostic, environment, inventory, configuration, syslog |
| Severity | Drempel vanaf welke ernst wordt verzonden |
| `CiscoTAC-1` | Vooraf gedefinieerd profiel richting Cisco |

## Eigen mailprofiel instellen

De syntaxis hieronder is voor IOS XE. NX-OS gebruikt andere commando's.

```cisco change
configure terminal
service call-home
call-home
 contact-email-addr beheer@example.com
 mail-server 192.0.2.25 priority 1
 sender from switch01@example.com
 profile NOC-MAIL
  destination transport-method email
  no destination transport-method http
  destination address email noc@example.com
  subscribe-to-alert-group diagnostic severity minor
  subscribe-to-alert-group environment severity minor
  subscribe-to-alert-group inventory periodic monthly 1 03:00
  active
 end
```

Voor verzending naar Cisco gebruik je het profiel `CiscoTAC-1` met HTTPS. Daarvoor zijn naamresolutie, internettoegang en een vertrouwd CA-certificaat nodig. Volg de documentatie van je release, want ook Smart Licensing kan van Call Home afhangen en dat verschilt per versie.

## Testen en controleren

```cisco safe
show call-home
show call-home profile all
show call-home statistics
```

Stuur een testbericht naar het eigen profiel:

```cisco change
call-home test "Test vanaf switch01" profile NOC-MAIL
```

## Privacy en beheer

Berichten kunnen configuratie en netwerkgegevens bevatten. Overleg voor verzending naar buiten met de verantwoordelijke voor informatiebeveiliging. Met `data-privacy level high` onder `call-home` laat je meer gevoelige gegevens filteren, maar controleer zelf wat er nog wordt meegestuurd.

Call Home vervangt geen monitoring: een apparaat zonder stroom of verbinding kan niets meer melden.

## Controle achteraf

Controleer dat het testbericht in de mailbox is aangekomen, dat de statistieken geen mislukte verzendingen tonen en sla de configuratie op met `copy running-config startup-config`.

---
id: cisco-hqos-shaping-uplink
title: Hiërarchische QoS op een Cisco-internetuplink: shapen op de providersnelheid
category: cisco
subcategory: qos
description: Een parent-shaper met child-policy zodat prioritering werkt op een lijn die trager is dan de fysieke poort.
kind: procedure
platform: Cisco IOS XE routers
difficulty: gevorderd
tech: [Cisco IOS XE, QoS, MQC]
tags: [hqos, shaping, child policy, llq, internetuplink, congestie]
wp: [B1-K1-W3, P2-K2-W1]
status: general
source: Cisco IOS XE QoS Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je hebt een 100 Mbit/s-internetlijn op een 1 Gbit/s-poort. De router ziet zelf geen congestie, dus wachtrijen doen niets en de provider gooit willekeurig pakketten weg. Met een shaper verplaats je de wachtrij naar je eigen router, waar jij bepaalt wat voorgaat.

## Stap 1: klassen en child-policy

Dit voorbeeld gaat ervan uit dat het verkeer al van een DSCP-markering is voorzien.

```cisco change
configure terminal
class-map match-any CM-SPRAAK
 match dscp ef
class-map match-any CM-KRITIEK
 match dscp af31 cs3
policy-map PM-CHILD
 class CM-SPRAAK
  priority percent 20
 class CM-KRITIEK
  bandwidth remaining percent 40
 class class-default
  fair-queue
```

## Stap 2: parent-shaper en toepassen

```cisco change
policy-map PM-SHAPE-100M
 class class-default
  shape average 95000000
  service-policy PM-CHILD
interface GigabitEthernet0/0/0
 service-policy output PM-SHAPE-100M
end
```

De percentages in de child worden berekend over de shapesnelheid. De waarde van 95 Mbit/s laat ruimte voor overhead die de shaper niet volledig meetelt. Stem dit af op wat de provider werkelijk levert.

## Controleren

```cisco safe
show policy-map interface GigabitEthernet0/0/0
```

| Waar kijken | Betekenis |
| --- | --- |
| Tellers per klasse | Komt verkeer in de bedoelde klasse? |
| Drops in `CM-SPRAAK` | Spraak past niet binnen de prioriteitsgrens |
| Oplopende queue in `class-default` | Shaper is actief, normaal bij volle lijn |

## Aandachtspunten

- `shape` buffert verkeer, `police` gooit het overschot weg of markeert het opnieuw.
- Dit regelt alleen uitgaand verkeer (upload). Download beheer je niet volledig vanaf deze kant van de lijn.
- Houd de prioriteitsklasse klein, anders verdringt ze het overige verkeer.
- Terugdraaien: `no service-policy output PM-SHAPE-100M` op de interface.

## Controle achteraf

Vul de lijn met een gecontroleerde upload en voer tegelijk een testgesprek. Controleer of de spraakklasse geen drops toont, de doorvoer rond de ingestelde waarde blijft en sla daarna de configuratie op.

---
id: cisco-nbar2-applicatieherkenning
title: NBAR2 op Cisco: applicaties herkennen voor QoS en rapportage
category: cisco
subcategory: qos
description: Hoe NBAR2 verkeer op applicatieniveau classificeert en hoe je protocolstatistieken bekijkt.
kind: procedure
platform: Cisco IOS XE
difficulty: gemiddeld
tech: [Cisco IOS XE, NBAR2, QoS]
tags: [nbar2, applicatieherkenning, protocol discovery, protocol pack, dscp, classificatie]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Cisco NBAR2 Documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel applicaties gebruiken TCP of UDP 443, dus een ACL op poortnummer zegt weinig. NBAR2 (Network Based Application Recognition) herkent applicaties aan kenmerken in het verkeer, zoals de servernaam bij het opzetten van TLS en DNS-informatie. De inhoud van versleuteld verkeer wordt niet leesbaar.

## Stap 1: meten met protocol discovery

```cisco change
configure terminal
interface GigabitEthernet0/0/1
 ip nbar protocol-discovery
end
```

Wacht een representatieve periode en bekijk de grootste verbruikers.

```cisco safe
show ip nbar protocol-discovery interface GigabitEthernet0/0/1 stats bit-rate top-n 10
show ip nbar protocol-id | include webex
show ip nbar protocol-pack active
```

## Stap 2: markeren op basis van applicatie

Markeer zo dicht mogelijk bij de bron, hier inkomend op de LAN-interface.

```cisco change
configure terminal
class-map match-any CM-VERGADEREN
 match protocol webex-meeting
class-map match-any CM-ONBELANGRIJK
 match protocol bittorrent
 match protocol youtube
policy-map PM-MARKEREN
 class CM-VERGADEREN
  set dscp af41
 class CM-ONBELANGRIJK
  set dscp cs1
interface GigabitEthernet0/0/1
 service-policy input PM-MARKEREN
end
```

Op de WAN-uplink kun je daarna met een queuingbeleid op deze DSCP-waarden reageren.

## Protocol Packs

De herkenning staat in een Protocol Pack. Nieuwe of gewijzigde clouddiensten worden beter herkend na een update. Controleer eerst of het pack past bij je IOS XE-versie.

## Aandachtspunten

- NBAR2 kost CPU en geheugen. Meet de belasting met `show processes cpu sorted` voor en na het inschakelen.
- Beschikbaarheid hangt af van platform en licentie.
- Onherkend verkeer verschijnt als `unknown`.
- Een eerste pakket kan nog niet herkend zijn, omdat classificatie soms meerdere pakketten nodig heeft.
- Rapportage over gebruik raakt privacy: bewaar niet meer en niet langer dan nodig.

## Controle achteraf

Bekijk met `show policy-map interface GigabitEthernet0/0/1` of de tellers in de verwachte klassen oplopen, start een testvergadering en controleer of die in `CM-VERGADEREN` valt.
