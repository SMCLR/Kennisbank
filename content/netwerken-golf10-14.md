---
id: mac-adrestabel-aging-flooding-unknown-unicast
title: Hoe een switch leert en doorstuurt: MAC-adrestabel, aging en flooding
category: netwerken
subcategory: Switching
description: Legt stap voor stap uit hoe een switch MAC-adressen leert, frames doorstuurt of flooded, wat aging doet en wanneer een switch verkeer naar alle poorten stuurt.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Switching, Ethernet, MAC-adres]
tags: [mac-adrestabel, cam-tabel, aging, flooding, unknown-unicast, broadcast, leren, doorsturen, switch]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat een switch met elk binnenkomend frame doet. Dat is de basis voor het oplossen van bijna elk laag 2-probleem.

## Stap 1: leren

Bij elk frame kijkt de switch naar het **bronadres** en noteert: "dit MAC-adres zit achter deze poort, in dit VLAN". Dat komt in de MAC-adrestabel.

## Stap 2: doorsturen

De switch kijkt naar het **doeladres**:

| Situatie | Wat de switch doet |
| --- | --- |
| Doeladres staat in de tabel | Alleen naar die ene poort sturen |
| Doeladres staat niet in de tabel (unknown unicast) | Naar alle poorten in het VLAN sturen, behalve de binnenkomende (flooding) |
| Broadcast (`FF:FF:FF:FF:FF:FF`) | Naar alle poorten in het VLAN |
| Doeladres zit achter dezelfde poort als waar het vandaan kwam | Weggooien (filteren) |

## Stap 3: aging

Een vermelding verdwijnt als het adres een tijd geen verkeer heeft gestuurd. Bij veel switches is dat standaard **300 seconden**. Zo blijft de tabel actueel als een apparaat verhuist.

## Bekijken

```text
show mac address-table dynamic
show mac address-table address 001a.2b3c.4d5e
show mac address-table aging-time
```

## Waarom dit ertoe doet

- Een stil apparaat (zoals een printer die alleen ontvangt) verdwijnt uit de tabel. Verkeer ernaartoe wordt dan geflood, wat op een druk netwerk merkbaar is.
- Hetzelfde MAC-adres dat snel tussen poorten wisselt (MAC-flapping) wijst op een lus of een verkeerd aangesloten apparaat.

## Controle achteraf

- Ping een apparaat en zoek direct daarna zijn MAC-adres op in de tabel van de switch om de poort te vinden.
---
id: unknown-unicast-flooding-oorzaken
title: Onverwachte unknown unicast flooding onderzoeken (aging versus ARP-timeout)
category: netwerken
subcategory: Troubleshooting
description: Een diagnosepad voor netwerken waar unicastverkeer naar veel poorten wordt gestuurd, met de klassieke oorzaak: een verschil tussen de MAC-aging-tijd van switches en de ARP-timeout van routers bij asymmetrische routes.
kind: troubleshooting
platform: Cisco IOS en andere switches
difficulty: gevorderd
tech: [Netwerken, Switching, ARP, Routing]
tags: [unknown-unicast-flooding, mac-aging, arp-timeout, asymmetrische-routing, flooding, verzadigde-poorten, laag-2, cisco, diagnose]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verklaren waarom gewone gebruikerspoorten veel verkeer ontvangen dat niet voor hen bedoeld is, bijvoorbeeld zichtbaar als volle links of in een packet capture op een willekeurige pc.

## Symptomen

- Op een capture van een gewone pc zie je unicastverkeer tussen twee andere apparaten.
- Uitgaand verkeer op access-poorten is veel hoger dan verwacht.

## Klassieke oorzaak

1. Een router of L3-switch onthoudt ARP-vermeldingen lang (vaak 4 uur).
2. De switch onthoudt MAC-adressen kort (vaak 5 minuten).
3. Bij **asymmetrische routes** gaat het verkeer naar een server via router A, maar het antwoord komt via router B. Router A ziet dus nooit verkeer van die server terug.
4. De switch vergeet na 5 minuten op welke poort de server zit, maar router A blijft frames naar het MAC-adres van de server sturen (hij kent het nog uit zijn ARP-tabel).
5. Gevolg: elk frame is unknown unicast en wordt naar alle poorten in het VLAN geflood.

## Onderzoeken

```text
show mac address-table address <mac-van-server>
show ip arp <ip-van-server>
show mac address-table aging-time
```

Een adres dat wel in de ARP-tabel van de router staat maar niet in de MAC-tabel van de switch is verdacht.

## Oplossingen

- Maak de routering symmetrisch (beste oplossing).
- Stem de tijden op elkaar af: zet de ARP-timeout op de router lager dan de MAC-aging-tijd, of verhoog de aging-tijd op de switch.

## Controle achteraf

- Leg opnieuw verkeer vast op een access-poort: het vreemde unicastverkeer moet verdwenen zijn.
---
id: switch-store-and-forward-cut-through
title: Store-and-forward en cut-through switching vergeleken
category: netwerken
subcategory: Switching
description: Legt het verschil uit tussen store-and-forward, cut-through en fragment-free switching, wat het betekent voor vertraging en het doorgeven van beschadigde frames, en waarom de meeste switches store-and-forward gebruiken.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Switching, Ethernet]
tags: [store-and-forward, cut-through, fragment-free, latency, fcs, crc, switch-architectuur, datacenter, ethernet]
wp: [B1-K2-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een switch beschadigde frames wel of niet doorstuurt en wat dat zegt over waar je een fout moet zoeken.

## De methoden

| Methode | Werking | Voordeel | Nadeel |
| --- | --- | --- | --- |
| Store-and-forward | Ontvangt het hele frame, controleert de checksum (FCS) en stuurt het dan door | Beschadigde frames worden weggegooid | Iets meer vertraging bij grote frames |
| Cut-through | Begint met doorsturen zodra het doeladres binnen is | Zeer lage vertraging | Beschadigde frames gaan verder het netwerk in |
| Fragment-free | Wacht de eerste 64 bytes af, daarna doorsturen | Houdt de meeste botsingsresten tegen | Vangt latere fouten niet |

## In de praktijk

- De meeste kantoor- en campusswitches werken store-and-forward.
- Cut-through vind je in datacenterswitches waar elke microseconde telt.
- Bij een overgang tussen snelheden (bijvoorbeeld 10 Gbit/s naar 1 Gbit/s) moet een switch het frame toch bufferen, dus gedraagt hij zich als store-and-forward.

## Gevolg voor troubleshooting

Bij **store-and-forward** blijven CRC-fouten beperkt tot de link waar ze ontstaan. Zie je CRC-fouten op een poort, dan zit de oorzaak op die link (kabel, connector, SFP of de netwerkkaart aan de andere kant).

Bij **cut-through** kan een beschadigd frame meerdere switches passeren. Volg de fouttellers dan terug naar de eerste switch waar ze oplopen.

## Controle achteraf

- Vergelijk de CRC-tellers (`show interfaces counters errors`) op beide kanten van een verdachte link.
---
id: managed-smart-unmanaged-switches-vergelijken
title: Unmanaged, smart en managed switches: verschillen en wanneer je welke kiest
category: netwerken
subcategory: Switching en toegang
description: Vergelijkt unmanaged, smart (web-managed) en volledig managed switches op functies zoals VLAN's, monitoring, beveiliging en beheer, met advies per situatie.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Switching, VLAN]
tags: [unmanaged-switch, smart-switch, managed-switch, vlan, snmp, poe, aanschaf, klein-kantoor, switchkeuze]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij aanschaf of advies de juiste soort switch kiezen.

## Vergelijking

| | Unmanaged | Smart (web-managed) | Managed |
| --- | --- | --- | --- |
| Configuratie | Geen | Webinterface, beperkt | CLI, web, API |
| VLAN's | Nee | Ja, basis | Ja, uitgebreid |
| Monitoring (SNMP, syslog) | Nee | Soms beperkt | Ja |
| Beveiliging (802.1X, port-security, DHCP-snooping) | Nee | Beperkt | Ja |
| Spanning Tree, LACP | Meestal niet | Vaak basis | Ja |
| Prijs | Laag | Gemiddeld | Hoger |

## Wanneer welke

- **Unmanaged:** thuis, of om tijdelijk een paar apparaten in één VLAN aan te sluiten. Niet in een bedrijfsnetwerk met VLAN's: een unmanaged switch achter een trunkpoort kan verkeer van VLAN's mengen.
- **Smart:** klein kantoor met een paar VLAN's (bijvoorbeeld kantoor, gasten, telefonie) en weinig beheer.
- **Managed:** elk netwerk waar je beveiliging, monitoring en centrale configuratie nodig hebt.

## Let ook op

- PoE-budget als er access points, telefoons of camera's op komen.
- Uplinksnelheid (bijvoorbeeld 10 Gbit/s SFP+).
- Updates en ondersteuningsduur van de fabrikant.

## Controle achteraf

- Leg in de netwerkdocumentatie per switch het type, de firmwareversie en de beheertoegang vast.
---
id: switch-stacking-chassis-vergelijken
title: Switches koppelen: stacking, chassis of losse switches met LACP vergeleken
category: netwerken
subcategory: Netwerkontwerp
description: Vergelijkt stacking, een chassis-switch en losse switches met MLAG of Spanning Tree op beheer, redundantie, uitbreidbaarheid en het risico tijdens firmware-updates.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Switching, Redundantie]
tags: [stacking, chassis, mlag, redundantie, control-plane, firmware-update, uitbreidbaarheid, switch-ontwerp, single-point-of-failure]
wp: [B1-K2-W2, P2-K1-W1, P2-K2-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bewuste keuze maken hoe meerdere switches in een netwerkkast of kern samenwerken.

## Opties

| | Stacking | Chassis | Losse switches met MLAG |
| --- | --- | --- | --- |
| Beheer | Eén logische switch | Eén switch met kaarten | Twee aparte switches |
| Control plane | Gedeeld | Vaak dubbele supervisor | Per switch eigen |
| LACP naar één apparaat over twee kasten | Ja | Ja (over twee kaarten) | Ja |
| Firmware-update | Vaak hele stack tegelijk herstarten | Zonder onderbreking mogelijk bij dubbele supervisor | Eén voor één |
| Kosten | Laag tot gemiddeld | Hoog | Gemiddeld |

## Afwegingen

- **Stacking** is eenvoudig te beheren, maar een fout in de gedeelde software raakt alle switches in de stack. Een update betekent vaak dat de hele stack kort uitvalt.
- **Chassis** past bij een grote kern of distributielaag met veel poorten en hoge beschikbaarheidseisen.
- **Losse switches met MLAG** geven aparte storingsdomeinen: een softwarefout op de ene switch raakt de andere niet.

## Vuistregel

- Toegangslaag in een verdieping: stacking is meestal prima.
- Kern van een middelgroot netwerk: twee losse switches met MLAG, of een chassis.

## Controle achteraf

- Test de gekozen opzet: zet één lid of één switch uit en meet hoe lang verbindingen wegvallen.
---
id: mlag-vpc-een-uplink-over-twee-switches
title: MLAG en vPC: één LACP-bundel verdeeld over twee switches
category: netwerken
subcategory: Redundantie
description: Legt uit hoe Multi-Chassis Link Aggregation (MLAG, bij Cisco Nexus vPC) twee switches als één LACP-partner laat optreden, welke rol de peer-link en keepalive hebben en welke fouten je moet voorkomen.
kind: concept
platform: Datacenter- en campusswitches
difficulty: gevorderd
tech: [Netwerken, Switching, LACP, Redundantie]
tags: [mlag, vpc, mc-lag, peer-link, keepalive, lacp, split-brain, redundantie, datacenter]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IEEE 802.1AX | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een server of switch met twee kabels op twee verschillende switches aansluiten, en beide kabels tegelijk actief gebruiken zonder Spanning Tree-blokkade.

## Werking

- Twee switches gedragen zich naar buiten als **één LACP-partner**, met hetzelfde systeem-ID.
- Het aangesloten apparaat ziet een gewone port-channel en verdeelt verkeer over beide links.
- Valt één switch uit, dan loopt alles via de andere.

## Onderdelen

| Onderdeel | Functie |
| --- | --- |
| Peer-link | Verbinding tussen de twee switches voor synchronisatie en verkeer dat de andere kant op moet |
| Keepalive | Aparte, eenvoudige verbinding (vaak via beheer) om te controleren of de andere switch nog leeft |
| MLAG-poorten | De poorten naar het aangesloten apparaat, op beide switches met hetzelfde ID |

## Split-brain voorkomen

Valt de peer-link uit terwijl beide switches nog werken, dan kunnen ze allebei denken dat ze alleen zijn. De keepalive voorkomt dat: de ondergeschikte switch zet dan zijn MLAG-poorten uit. Leid de keepalive daarom **niet** over de peer-link.

## Veelvoorkomende fouten

- Instellingen verschillen tussen beide switches (VLAN's, MTU, LACP-modus). Veel platforms zetten de bundel dan (deels) uit.
- Een apparaat zonder LACP aan beide switches koppelen: dan ontstaat een lus of één link blijft ongebruikt.

## Controle achteraf

- Controleer de MLAG- of vPC-status op beide switches (consistentie en peer-status).
- Trek de kabel naar één switch los en controleer dat het apparaat bereikbaar blijft.
