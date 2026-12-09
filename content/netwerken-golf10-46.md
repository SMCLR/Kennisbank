---
id: dect-ip-basisstations-netwerk
title: DECT over IP: draadloze telefoons met basisstations in het netwerk
category: netwerken
subcategory: Spraak en video
description: Legt uit hoe zakelijke DECT-systemen met meerdere basisstations via het IP-netwerk werken, waarom ze vaak gekozen worden naast wifi, en welke eisen ze stellen aan het netwerk zoals synchronisatie, VLAN en QoS.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, VoIP, DECT]
tags: [dect, ip-dect, basisstation, handoff, synchronisatie, voip, qos, voice-vlan, zorg]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: ETSI DECT | https://www.etsi.org/technologies/dect | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een DECT-telefoniesysteem goed in het netwerk opnemen, bijvoorbeeld in een magazijn, zorginstelling of hotel.

## Werking

- Draadloze handsets verbinden via DECT (in Europa rond 1,9 GHz) met basisstations.
- De basisstations zijn via het IP-netwerk verbonden met een DECT-controller of direct met de telefooncentrale.
- Loopt een gebruiker door het gebouw, dan wordt het gesprek zonder onderbreking overgedragen aan een ander basisstation (handoff).

## Waarom DECT naast wifi

| | DECT | Spraak over wifi |
| --- | --- | --- |
| Frequentie | Eigen band, geen storing met wifi | Gedeeld met al het andere wifi-verkeer |
| Accuduur handset | Lang | Korter |
| Overdracht tussen zenders | Gemaakt voor spraak | Vraagt een goed afgesteld wifi-netwerk |

## Eisen aan het netwerk

- **Synchronisatie:** basisstations moeten onderling gesynchroniseerd zijn voor een naadloze overdracht. Dat gebeurt via de radio of via het netwerk; volg het advies van de fabrikant.
- **Eigen VLAN** voor basisstations en controller.
- **QoS:** spraakverkeer gemarkeerd en met voorrang.
- **PoE** voor de basisstations, en de switches op een UPS als telefonie bij stroomuitval moet blijven werken.

## Plaatsing

Net als bij wifi is een site-survey nodig. Basisstations hebben overlap nodig voor de overdracht.

## Controle achteraf

- Loop met een actief gesprek door het hele gebouw en controleer dat het gesprek bij elke overdracht doorloopt.
---
id: iptv-multicast-thuis-en-zakelijk
title: IPTV en multicast in het netwerk: waarom tv-beeld hapert of het netwerk vol loopt
category: netwerken
subcategory: Protocollen
description: Legt uit hoe IPTV-zenders via multicast worden verspreid, welke rol IGMP en IGMP-snooping spelen, en waarom een netwerk zonder snooping vol kan lopen met tv-verkeer.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Multicast, IGMP]
tags: [iptv, multicast, igmp, igmp-snooping, igmp-proxy, querier, wifi-multicast, provider-vlan, tv]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 4541 | https://datatracker.ietf.org/doc/html/rfc4541 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe tv via het netwerk wordt verspreid, en storingen herkennen die daardoor ontstaan.

## Multicast

Een tv-zender wordt één keer verstuurd naar een **multicastadres**. Alleen apparaten die zich daarvoor aanmelden, ontvangen hem. Zo kost een zender evenveel bandbreedte op de lijn, of nu één of honderd mensen kijken.

## IGMP

- Een tv-ontvanger meldt zich met **IGMP** aan voor een zender (*join*) en meldt zich af bij zappen (*leave*).
- Een router of de modem van de provider (met **IGMP-proxy**) zorgt dat de zender binnenkomt.

## IGMP-snooping

Een switch zonder IGMP-snooping behandelt multicast als broadcast: elke tv-stream gaat naar **alle** poorten. Gevolg: volle links, trage pc's en wifi die verstopt raakt.

Met IGMP-snooping luistert de switch mee met de aanmeldingen en stuurt elke stream alleen naar de poorten waar iemand kijkt. Daarvoor is een **querier** nodig in het netwerk (meestal de router).

## Multicast en wifi

Multicast over wifi gaat op de laagste datasnelheid en kan het hele draadloze netwerk vertragen. Veel access points zetten multicast om naar unicast per apparaat, of filteren het.

## Thuis met eigen router

Bij providers die IPTV via een eigen VLAN leveren, moet een eigen router dat VLAN en een IGMP-proxy ondersteunen. Anders werkt tv niet of alleen gedeeltelijk.

## Controle achteraf

- Controleer op de switch dat IGMP-snooping aan staat en dat er een querier actief is, en kijk of tv-streams alleen naar de juiste poorten gaan.
---
id: av-over-ip-netwerkeisen
title: Audio en video over IP (AV-over-IP): eisen aan het netwerk
category: netwerken
subcategory: Spraak en video
description: Legt uit welke eisen professionele audio- en videosystemen over IP stellen aan het netwerk, zoals bandbreedte, multicast, tijdsynchronisatie (PTP), QoS en gescheiden VLAN's, en hoe je met de AV-leverancier samenwerkt.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Multicast, QoS, Tijdsynchronisatie]
tags: [av-over-ip, audio-over-ip, video-over-ip, ptp, multicast, igmp-snooping, qos, vergaderzaal, broadcast]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: AES67 / IEEE 1588 | https://www.aes.org/publications/standards/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het netwerk geschikt maken voor audiovisuele systemen in vergaderzalen, aula's, theaters of studio's.

## Wat AV-over-IP vraagt

| Eis | Waarom |
| --- | --- |
| Bandbreedte | Ongecomprimeerde of licht gecomprimeerde video kan honderden Mbit/s tot meerdere Gbit/s per stroom vragen |
| Multicast met IGMP-snooping | Een bron gaat naar meerdere schermen of luidsprekers zonder alle poorten te overspoelen |
| Tijdsynchronisatie | Audio- en videostromen moeten exact gelijk lopen; vaak via PTP (IEEE 1588) |
| QoS | PTP- en audioverkeer hebben voorrang nodig om vertraging en variatie laag te houden |
| Lage, stabiele vertraging | Geluid en beeld moeten synchroon en zonder haperingen zijn |

## Ontwerpadvies

- **Eigen VLAN** (of eigen switches) voor AV, gescheiden van kantoorverkeer.
- Switches die IGMP-snooping met een querier, PTP (bij voorkeur als boundary clock) en QoS goed ondersteunen.
- Energy Efficient Ethernet uit op AV-poorten; dit kan timing verstoren.
- Uplinks met voldoende capaciteit, zeker bij video.

## Samenwerking

AV-leveranciers hebben vaak specifieke instellingen nodig (DSCP-waarden, PTP-domein, multicastbereiken). Leg die vooraf vast in een gezamenlijk ontwerp, en test samen voor de oplevering.

## Controle achteraf

- Controleer dat PTP-klokken gesynchroniseerd zijn en dat multicaststromen alleen naar de poorten van de juiste ontvangers gaan.
---
id: kvm-over-ip-en-redfish-serverbeheer
title: Servers op afstand beheren: IPMI, Redfish en KVM-over-IP
category: netwerken
subcategory: Beheer en remote access
description: Legt uit hoe serverbeheerkaarten (zoals iLO, iDRAC en BMC's) met IPMI en de modernere Redfish-API servers op afstand laten aan- en uitzetten en bekijken, en hoe je deze kwetsbare interfaces in het netwerk afschermt.
kind: concept
platform: Serverhardware
difficulty: gemiddeld
tech: [Netwerken, Beheer, Beveiliging]
tags: [ipmi, redfish, bmc, ilo, idrac, kvm-over-ip, out-of-band, beheernetwerk, beveiliging]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: DMTF Redfish | https://www.dmtf.org/standards/redfish | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten hoe serverbeheerkaarten werken en hoe je ze veilig in het netwerk opneemt.

## Wat een BMC is

Een **Baseboard Management Controller** is een kleine computer in de server met een eigen netwerkpoort. Hij werkt ook als de server uit staat (zolang er stroom is). Fabrikanten noemen hem bijvoorbeeld iLO, iDRAC of XClarity.

## Mogelijkheden

- Server aan- en uitzetten en herstarten.
- Het beeldscherm op afstand zien en bedienen (KVM-over-IP), ook tijdens het opstarten.
- Een installatiemedium op afstand koppelen.
- Temperatuur, ventilatoren, voedingen en logboeken uitlezen.

## Protocollen

| Protocol | Kenmerken |
| --- | --- |
| IPMI | Oud, breed ondersteund, bekende zwakheden in authenticatie |
| Redfish | Moderne REST-API over HTTPS, met JSON; geschikt voor automatisering |

```bash
curl -k -u beheer https://bmc01.beheer.intern/redfish/v1/Systems
```

## Beveiliging

Een BMC geeft volledige controle over de server. Daarom:

- **Altijd in een apart beheernetwerk**, nooit bereikbaar vanaf werkplekken of internet.
- Standaardwachtwoorden direct wijzigen; persoonlijke accounts of koppeling met de centrale directory.
- Firmware van de BMC net zo goed bijwerken als die van de server.
- IPMI over het netwerk uitschakelen als je het niet gebruikt.

## Controle achteraf

- Scan het werkplek- en servernetwerk (met toestemming) en controleer dat geen enkele BMC daar bereikbaar is.
---
id: dcim-datacenter-infrastructuurbeheer
title: DCIM: overzicht van racks, stroom en koeling in serverruimte en datacenter
category: netwerken
subcategory: Fysieke infrastructuur
description: Legt uit wat Data Center Infrastructure Management is, welke gegevens je vastlegt (rackposities, stroom, poorten, koeling) en hoe het helpt bij capaciteitsplanning en storingen, met een open-source voorbeeld.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Documentatie, Datacenter]
tags: [dcim, rackbeheer, stroombeheer, pdu, kabelregistratie, capaciteit, netbox, documentatie, datacenter]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: NetBox | https://netbox.dev/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een betrouwbaar overzicht van de fysieke infrastructuur in een serverruimte of datacenter.

## Wat je vastlegt

| Onderdeel | Voorbeelden |
| --- | --- |
| Locaties en ruimtes | Gebouw, ruimte, rij, rack |
| Rackposities | Welk apparaat in welke hoogte-eenheden (U), voor- of achterkant |
| Apparaten | Type, serienummer, eigenaar, garantie |
| Verbindingen | Welke poort aan welke poort, via welk patchpaneel |
| Stroom | Welke voeding aan welke PDU en welke groep, met het verbruik |
| Adressen | IP-adressen en VLAN's (vaak in hetzelfde systeem als IPAM) |

## Waarvoor het helpt

- **Capaciteit:** past er nog een server in rack 4, en is er genoeg stroom en koeling?
- **Storingen:** welke apparaten hangen aan de PDU die uitviel?
- **Wijzigingen:** welke kabel moet eruit als een server vertrekt?
- **Audit:** wat staat er werkelijk, en klopt dat met de administratie?

## Hulpmiddelen

Open-source **NetBox** combineert DCIM en IPAM en heeft een API, zodat scripts en automatisering de gegevens kunnen gebruiken. Daarnaast zijn er commerciële pakketten met koppelingen naar slimme PDU's en sensoren.

## Valkuil

Een DCIM-systeem is alleen nuttig als het klopt. Maak bijwerken onderdeel van elke change en doe periodiek een controle ter plaatse.

## Controle achteraf

- Kies een rack en vergelijk de werkelijkheid met de gegevens in het systeem: apparaten, posities en kabels.
---
id: 4g-5g-router-zakelijke-backup
title: Een 4G/5G-router als zakelijke back-upverbinding inrichten
category: netwerken
subcategory: WAN en internet
description: Legt uit waar je op let bij een mobiele back-upverbinding, zoals de plaatsing en antennes, de abonnementsvorm, APN-instellingen, CGNAT en het testen van de omschakeling.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, WAN, 4G/5G, Redundantie]
tags: [4g, 5g, backupverbinding, apn, antenne, cgnat, failover, signaalsterkte, rsrp]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: 3GPP | https://www.3gpp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een betrouwbare mobiele back-up voor de vaste internetverbinding van een locatie.

## Plaatsing en signaal

- De netwerkkast staat vaak in een kelder of binnenruimte met slecht bereik. Gebruik een router met **externe antennes** of plaats de router waar het signaal goed is en verbind hem met een kabel.
- Kijk naar de signaalwaarden in de router:

| Waarde | Betekenis | Richtwaarde (goed) |
| --- | --- | --- |
| RSRP | Signaalsterkte | Beter dan −100 dBm |
| SINR | Signaal ten opzichte van storing | Boven 10 dB |
| RSRQ | Kwaliteit | Beter dan −12 dB |

## Abonnement

- Zakelijk abonnement met voldoende data voor een storing van een paar dagen.
- Overweeg een andere aanbieder dan de vaste verbinding, zodat een storing bij één aanbieder niet beide treft.
- Vaste IP-adressen en inkomende verbindingen zijn vaak alleen mogelijk met een speciale **APN** van de aanbieder. Standaard zit een mobiele verbinding meestal achter CGNAT.

## Inrichting

1. Stel de APN in volgens de gegevens van de aanbieder.
2. Koppel de router aan de tweede WAN-poort van de firewall.
3. Stel failover in met een gezondheidscontrole naar internetadressen.
4. Beperk welk verkeer over de back-up mag (bijvoorbeeld geen back-ups of updates), om de databundel te sparen.

## Testen

- Trek periodiek de vaste verbinding los (in een onderhoudsvenster) en meet hoe lang omschakelen duurt.
- Controleer dat VPN-tunnels via de back-up opnieuw opkomen.

## Controle achteraf

- De firewall meldt een omschakeling, en de belangrijkste diensten blijven werken via de mobiele verbinding.
