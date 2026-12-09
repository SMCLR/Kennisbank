---
id: oorzaakanalyse-rca-5-waaroms-netwerk
title: Oorzaakanalyse (RCA) na een netwerkstoring met de 5 waaroms
category: netwerken
subcategory: Change en incident
description: Laat zien hoe je na een storing met de 5-waaroms-methode van de directe oorzaak naar de onderliggende oorzaak komt, met een uitgewerkt voorbeeld en tips om verbeteracties te formuleren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Incidentbeheer, Probleembeheer]
tags: [rca, root-cause-analysis, 5-waaroms, probleembeheer, onderliggende-oorzaak, verbeteractie, post-mortem, blameless, storing]
wp: [B1-K2-W1, B1-K3-W2, P2-K2-W2]
status: general
source: ITIL | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat dezelfde storing terugkomt, door niet alleen het symptoom maar ook de oorzaak aan te pakken.

## Methode

Begin bij het probleem en vraag steeds "waarom?", tot je bij een oorzaak komt die je met een proces- of ontwerpwijziging kunt aanpakken. Vijf keer is een richtlijn, geen regel.

## Voorbeeld

**Probleem:** het hele kantoor had 40 minuten geen netwerk.

1. **Waarom?** De kernswitch stopte met het doorsturen van verkeer.
2. **Waarom?** Er ontstond een broadcaststorm door een netwerklus.
3. **Waarom?** Een medewerker verbond twee wandcontactdozen met één kabel.
4. **Waarom leidde dat tot een storing?** Op de access-poorten stond geen BPDU Guard of stormcontrol.
5. **Waarom niet?** De standaardconfiguratie voor access-poorten bevat die instellingen niet, en nieuwe switches worden met de hand ingericht.

**Onderliggende oorzaak:** ontbrekende standaard en handmatige inrichting.

## Verbeteracties

| Actie | Soort |
| --- | --- |
| BPDU Guard en stormcontrol op alle access-poorten | Technisch |
| Standaardconfiguratie bijwerken en via sjabloon uitrollen | Proces |
| Melding bij een poort die door BPDU Guard wordt uitgeschakeld | Detectie |

"Medewerker instrueren" alleen is zelden genoeg: een goede maatregel maakt de fout onmogelijk of direct zichtbaar.

## Tips

- Voer de analyse uit met meerdere betrokkenen, zonder schuldvraag.
- Er kunnen meerdere oorzaken zijn; volg elke tak.
- Onderbouw elk antwoord met bewijs (logs, configuratie), niet met aannames.

## Controle achteraf

- Elke verbeteractie heeft een eigenaar en wordt na uitvoering getoetst op effect.
---
id: onderhoudsvenster-netwerkwijziging-plannen
title: Een onderhoudsvenster voor een netwerkwijziging plannen en uitvoeren
category: netwerken
subcategory: Change en incident
description: Een draaiboek voor ingrijpende netwerkwijzigingen buiten kantooruren, met voorbereiding, communicatie, go/no-go-momenten, uitvoering, testen en terugval.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Change management, Beheer]
tags: [onderhoudsvenster, change, draaiboek, go-no-go, terugvalplan, communicatie, testplan, rollback, planning]
wp: [B1-K2-W2, B1-K3-W2, P2-K2-W2]
status: general
source: ITIL | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een wijziging met mogelijke impact (vervanging van de kernswitch, firewallmigratie, omnummeren) gecontroleerd uitvoeren.

## Voorbereiding (dagen tot weken vooraf)

1. Change goedgekeurd met beschrijving, risico's en terugvalplan.
2. Draaiboek met elke stap, de verwachte duur en wie het doet.
3. Momentopname van de huidige situatie: configuraties, routeringstabellen, buren, belangrijke `show`-uitvoer.
4. Testplan: welke diensten test je na afloop, en hoe?
5. Communicatie naar gebruikers en betrokken leveranciers, met tijdstip en verwachte impact.
6. Bereikbaarheid van leveranciers en een escalatiecontact tijdens het venster.

## Tijdens het venster

| Moment | Actie |
| --- | --- |
| Start | Go/no-go: is iedereen aanwezig, zijn er geen lopende storingen? |
| Uitvoering | Stappen afvinken, tijden en bijzonderheden noteren |
| Tussenmoment | Go/no-go: loopt het volgens plan, of terugvallen? |
| Testen | Testplan uitvoeren, ook vanaf de gebruikerskant |
| Uiterste tijd | Lukt het niet voor dit tijdstip, dan altijd terugvallen |

Leg vooraf het **uiterste terugvalmoment** vast: het tijdstip waarop je nog genoeg tijd hebt om de oude situatie te herstellen voor het venster sluit.

## Na afloop

- Communicatie dat het werk klaar is.
- Extra monitoring en aanwezigheid op de eerste werkdag.
- Documentatie bijwerken en de change afsluiten met de resultaten.

## Controle achteraf

- Alle tests uit het testplan zijn geslaagd en vastgelegd, of de terugval is uitgevoerd en de reden gedocumenteerd.
---
id: hierarchisch-netwerkontwerp-core-distributie-toegang
title: Hiërarchisch netwerkontwerp: kern, distributie en toegang
category: netwerken
subcategory: Netwerkontwerp
description: Legt het drielagenmodel uit met de taken van de kern-, distributie- en toegangslaag, het samengevoegde tweelagenontwerp voor kleinere locaties en de voordelen voor schaalbaarheid en storingsbeperking.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Netwerkontwerp, Switching]
tags: [hierarchisch-ontwerp, core, distribution, access, collapsed-core, drielagenmodel, campusnetwerk, redundantie, schaalbaarheid]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een campus- of kantoornetwerk zo opbouwen dat het overzichtelijk, uitbreidbaar en storingsbestendig is.

## De drie lagen

| Laag | Taak | Kenmerken |
| --- | --- | --- |
| Toegang (access) | Eindapparaten aansluiten | PoE, VLAN's, poortbeveiliging, 802.1X |
| Distributie | Toegangsswitches samenbrengen, routeren tussen VLAN's | Beleid, ACL's, redundante uplinks |
| Kern (core) | Snel verkeer doorgeven tussen distributieblokken | Hoge snelheid, eenvoudige configuratie, geen beleid |

## Samengevoegde kern (collapsed core)

Op kleinere locaties worden kern en distributie gecombineerd in één paar switches. Dat is goedkoper en eenvoudiger, en past bij de meeste kantoren tot enkele honderden gebruikers.

## Voordelen

- **Storingsbeperking:** een probleem in één toegangsblok blijft daar.
- **Uitbreidbaarheid:** een nieuwe verdieping is een nieuw toegangsblok op de distributie.
- **Voorspelbaarheid:** elk verkeerspad heeft hetzelfde aantal stappen.
- **Redundantie:** elke toegangsswitch heeft twee uplinks naar twee distributieswitches.

## Ontwerpkeuzes

- Routeren op de distributielaag beperkt de omvang van laag 2-domeinen (en daarmee Spanning Tree-problemen).
- Gebruik MLAG of stacking op de distributielaag om beide uplinks actief te maken.

## Controle achteraf

- Teken het netwerk van je eigen locatie in drie lagen. Is er een plek waar één apparaat alles kan platleggen?
---
id: spine-leaf-datacenterontwerp
title: Spine-leaf: het standaardontwerp voor moderne datacenters
category: netwerken
subcategory: Netwerkontwerp
description: Legt uit hoe een spine-leaf-netwerk werkt, waarom elk leaf met elke spine is verbonden, wat ECMP en een laag 3-onderlaag toevoegen en hoe het zich verhoudt tot het klassieke drielagenmodel.
kind: concept
platform: Datacenter
difficulty: gevorderd
tech: [Netwerken, Datacenter, Netwerkontwerp]
tags: [spine-leaf, clos, ecmp, oost-west-verkeer, vxlan, evpn, bgp, underlay, datacenter]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IETF RFC 7938 | https://datatracker.ietf.org/doc/html/rfc7938 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe datacenters worden gebouwd waar veel verkeer tussen servers loopt.

## Opbouw

- **Leaf-switches:** servers, opslag en firewalls zijn hierop aangesloten (vaak boven in elk rack: top-of-rack).
- **Spine-switches:** verbinden alle leafs met elkaar.
- **Elk leaf is verbonden met elke spine.** Leafs zijn niet met elkaar verbonden, spines ook niet.

Daardoor is elke server precies **twee stappen** (leaf–spine–leaf) van elke andere server.

## Waarom niet het drielagenmodel

Het klassieke model is ontworpen voor verkeer van gebruikers naar servers (noord-zuid). In datacenters gaat het meeste verkeer tussen servers (oost-west). Bij spine-leaf is dat pad kort en voorspelbaar.

## Kenmerken

- **Laag 3 tussen leaf en spine**, vaak met BGP of OSPF. Geen Spanning Tree tussen de switches.
- **ECMP:** verkeer wordt verdeeld over alle spines tegelijk.
- **Schalen:** meer capaciteit tussen racks door een spine toe te voegen; meer poorten door een leaf toe te voegen.
- **Laag 2 over laag 3:** als VLAN's over meerdere racks nodig zijn, gebruikt men VXLAN met EVPN als overlay.

## Controle achteraf

- Kun je uitleggen wat er gebeurt met de capaciteit als in een netwerk met vier spines er één uitvalt? (Antwoord: 75 % blijft over, het verkeer verdeelt zich over de rest.)
---
id: single-point-of-failure-checklist-netwerk
title: Checklist: single points of failure in het netwerk opsporen
category: netwerken
subcategory: Netwerkontwerp
description: Een checklist om per laag (stroom, bekabeling, apparatuur, verbindingen, diensten en kennis) na te gaan welke onderdelen bij uitval het hele netwerk of een locatie platleggen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Redundantie, Netwerkontwerp]
tags: [single-point-of-failure, spof, redundantie, checklist, beschikbaarheid, risicoanalyse, ups, dubbele-uplink, documentatie]
wp: [B1-K2-W2, P2-K1-W1, P2-K2-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bewust kiezen welke risico's je accepteert en welke je oplost met redundantie.

## Checklist

**Stroom**

- [ ] Hebben kernswitches en firewalls dubbele voedingen, aangesloten op verschillende groepen?
- [ ] Is er een UPS, en hoe lang houdt die het vol?
- [ ] Zijn PoE-switches voor telefonie en access points op de UPS aangesloten?

**Bekabeling en ruimte**

- [ ] Lopen redundante uplinks via verschillende kabelroutes?
- [ ] Komen beide internetverbindingen via verschillende routes het gebouw binnen?
- [ ] Is de koeling van de serverruimte redundant?

**Apparatuur**

- [ ] Is er één kernswitch, of een paar?
- [ ] Is er één firewall, of een cluster?
- [ ] Is er reserve-apparatuur voor toegangsswitches?

**Verbindingen**

- [ ] Eén internetverbinding of twee, bij verschillende providers?
- [ ] Hebben vestigingen een back-up naar het hoofdkantoor of de cloud?

**Diensten**

- [ ] Zijn DNS en DHCP dubbel uitgevoerd?
- [ ] Is authenticatie (RADIUS, domeincontrollers) redundant?
- [ ] Wat gebeurt er als de wifi-controller of het cloudbeheer uitvalt?

**Kennis en toegang**

- [ ] Kan meer dan één persoon het netwerk beheren?
- [ ] Is de documentatie actueel en ook bereikbaar als het netwerk uitligt?
- [ ] Zijn wachtwoorden veilig gedeeld (wachtwoordkluis) en niet alleen bekend bij één persoon?

## Uitwerken

Noteer per gevonden SPOF: impact, kans, kosten van een oplossing en het besluit (oplossen of accepteren).

## Controle achteraf

- Elke SPOF heeft een vastgelegd besluit, en geaccepteerde risico's zijn bekend bij het management.
