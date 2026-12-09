---
id: netwerkontwerp-casus-winkelketen-filialen
title: "Netwerkontwerp-casus: een winkelketen met twintig filialen"
category: netwerken
subcategory: Netwerkontwerp
description: Een uitgewerkte ontwerpcasus voor een winkelketen met twintig filialen, met een standaard filiaalontwerp, SD-WAN of VPN naar het hoofdkantoor en de cloud, gescheiden kassanetwerk, back-upverbindingen en centraal beheer.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Netwerkontwerp, SD-WAN, Segmentatie]
tags: [casus, winkelketen, filialen, sd-wan, kassasysteem, pci-dss, standaardisatie, back-upverbinding, ontwerp]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: PCI Security Standards Council | https://www.pcisecuritystandards.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ontwerp maken dat op veel locaties gelijk wordt uitgerold en centraal beheerd kan worden.

## Uitgangssituatie

- 20 winkels met elk 2–4 kassa's, een pinautomaat per kassa, een kantoor-pc, camera's, wifi voor personeel en klanten.
- Hoofdkantoor met voorraad- en kassabeheer; een deel van de systemen in de cloud.
- Geen IT-personeel in de winkels.

## Standaard filiaalontwerp

| Onderdeel | Keuze |
| --- | --- |
| Router/firewall | SD-WAN-apparaat of firewall met centraal beheer |
| Verbindingen | Glasvezel of kabel + 4G/5G-back-up |
| Switch | Kleine PoE-switch, centraal beheerd |
| Wifi | Eén of twee access points, cloudbeheerd |

**Segmenten per filiaal:**

| Segment | Inhoud |
| --- | --- |
| KASSA | Kassa's en pinautomaten, strikt beperkt |
| KANTOOR | Kantoor-pc, printer |
| CAMERA | Camera's en recorder |
| PERSONEEL-WIFI | Handscanners, tablets |
| KLANT-WIFI | Alleen internet, captive portal |
| BEHEER | Netwerkapparatuur |

**Adresplan:** elk filiaal krijgt een eigen blok volgens een vast patroon, bijvoorbeeld 10.[filiaalnummer].[VLAN].0/24.

## Aandachtspunten

- **Betaalverkeer:** het kassasegment zo klein en afgeschermd mogelijk; dat beperkt ook de reikwijdte van betaalnormen zoals PCI DSS.
- **Uitrol:** één sjabloon, automatisch toegepast (zero-touch provisioning), zodat een nieuw filiaal binnen een dag draait.
- **Uitval:** kassa's moeten bij uitval van de hoofdverbinding via 4G/5G verder kunnen; test dat.
- **Monitoring:** centraal overzicht met meldingen per filiaal.

## Controle achteraf

- Schrijf het filiaalsjabloon uit (VLAN's, adressen, regels) en controleer dat een tweede filiaal er zonder aanpassingen behalve het filiaalnummer mee kan worden ingericht.
---
id: netwerkontwerp-casus-evenement-tijdelijk
title: "Netwerkontwerp-casus: een tijdelijk netwerk voor een evenement"
category: netwerken
subcategory: Netwerkontwerp
description: Een uitgewerkte ontwerpcasus voor een netwerk op een evenemententerrein voor een paar dagen, met tijdelijke verbindingen, wifi voor veel bezoekers, gescheiden netwerken voor kassa's, organisatie en pers, en snelle opbouw en afbouw.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Netwerkontwerp, Wi-Fi, WAN]
tags: [casus, evenement, tijdelijk-netwerk, hoge-dichtheid-wifi, 5g, point-to-point, kassa, buitenopstelling, ontwerp]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een netwerk ontwerpen dat snel op te bouwen is, veel gebruikers aankan en betrouwbaar blijft onder lastige omstandigheden.

## Uitgangssituatie

- Een festivalterrein voor 3 dagen, 10.000 bezoekers per dag.
- Netwerk nodig voor: kassa's en toegangscontrole, organisatie en productie, pers, beveiligingscamera's en bezoekerswifi op een paar plekken.
- Geen vaste verbindingen op het terrein.

## Ontwerp

**Internet:** meerdere verbindingen naast elkaar, bijvoorbeeld een tijdelijke glasvezel of straalverbinding vanaf een nabij gebouw, aangevuld met meerdere 5G-routers of satellietverbinding, gebundeld via een SD-WAN-apparaat.

**Verdeling over het terrein:** glasvezel of point-to-point-straalverbindingen naar elke zone (kassa's, productie, podium); in elke zone een buitenbestendige switch.

**Segmenten:**

| Segment | Prioriteit |
| --- | --- |
| KASSA en TOEGANG | Hoogst; eigen bandbreedtegarantie |
| PRODUCTIE en ORGANISATIE | Hoog |
| PERS | Gemiddeld, eigen bandbreedtelimiet |
| CAMERA | Lokaal, geen internet nodig |
| BEZOEKERS | Laagst, strikte limiet per apparaat, client-isolatie |

**Wifi voor veel bezoekers:** veel access points met lage zendsterkte en richtantennes, 20 MHz-kanalen, alleen 5 en 6 GHz voor bezoekers, minimale datasnelheden verhoogd.

## Aandachtspunten

- **Opbouw:** alle apparatuur vooraf geconfigureerd en getest; elk onderdeel gelabeld met zone en functie.
- **Weer en stroom:** waterdichte behuizingen, stroom via aggregaten met UPS op kritieke punten.
- **Kassa's:** moeten offline kunnen doorwerken als de verbinding wegvalt.
- **Monitoring:** een centraal scherm met de status van alle zones.

## Controle achteraf

- Voer de dag voor opening een volledige test uit per zone, inclusief uitval van de primaire internetverbinding.
---
id: netwerkontwerp-casus-basisschool
title: "Netwerkontwerp-casus: een basisschool"
category: netwerken
subcategory: Netwerkontwerp
description: Een uitgewerkte ontwerpcasus voor het netwerk van een basisschool met leerlingapparaten, leerkrachtlaptops, digiborden, administratie en gastwifi, met aandacht voor wifi in klaslokalen, contentfiltering en beperkt beheer.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Netwerkontwerp, Wi-Fi, Segmentatie]
tags: [casus, basisschool, onderwijs, chromebooks, digibord, contentfilter, wifi-dichtheid, segmentatie, ontwerp]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Kennisnet | https://www.kennisnet.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een netwerk ontwerpen dat in elke klas stabiel werkt, leerlingen beschermt en met weinig beheer te onderhouden is.

## Uitgangssituatie

- 12 lokalen, ongeveer 300 leerlingen, veel leerlingapparaten (tablets of Chromebooks) die in de klas tegelijk worden gebruikt.
- Leerkrachtlaptops, digiborden of touchscreens per lokaal, printers.
- Administratie met gevoelige leerlinggegevens (meestal in de cloud).
- Een externe IT-partner die op afstand beheert.

## Ontwerp

| Segment | Inhoud | Bijzonderheden |
| --- | --- | --- |
| LEERLING | Leerlingapparaten | Contentfilter, client-isolatie |
| PERSONEEL | Leerkracht- en kantoorlaptops | 802.1X of eigen SSID |
| PRESENTATIE | Digiborden en schermen | Bereikbaar vanuit PERSONEEL voor schermdelen |
| ADMINISTRATIE | Administratie-pc's | Strenger toegangsbeleid |
| GAST | Ouders, bezoekers | Alleen internet, beperkte snelheid |
| BEHEER | Netwerkapparatuur | Alleen IT-partner |

**Wifi:** één access point per lokaal (een klas vol apparaten heeft dat nodig), 5 GHz voor leerlingapparaten, 20 of 40 MHz-kanalen.

**Internet:** een glasvezelverbinding met voldoende capaciteit voor gelijktijdige video en updates; updates bij voorkeur buiten lestijd of via caching.

## Aandachtspunten

- **Contentfilter** (DNS- of proxyfilter) voor leerlingen, met een eenvoudige manier voor leerkrachten om een onterecht geblokkeerde site te melden.
- **Schermdelen** naar digiborden werkt vaak met mDNS; over segmenten heen is een gateway of een specifieke oplossing van de leverancier nodig.
- **Privacy:** gegevens over het internetgebruik van leerlingen zijn gevoelig; beperk logging en bewaartermijnen.

## Controle achteraf

- Test in een klaslokaal met alle apparaten tegelijk actief (bijvoorbeeld een online toets) en meet de stabiliteit.
---
id: netwerkontwerp-casus-klein-advocatenkantoor
title: "Netwerkontwerp-casus: een klein kantoor met hoge vertrouwelijkheid"
category: netwerken
subcategory: Netwerkontwerp
description: Een uitgewerkte ontwerpcasus voor een klein kantoor (zoals een advocaten- of notariskantoor) met vertrouwelijke dossiers, thuiswerkers, cloudtoepassingen en een beperkt budget, met aandacht voor toegangsbeheer en logging.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Netwerkontwerp, Beveiliging, VPN]
tags: [casus, advocatenkantoor, vertrouwelijkheid, mkb, thuiswerken, ztna, mfa, segmentatie, ontwerp]
wp: [B1-K2-W2, P2-K1-W1, B1-K3-W1]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een eenvoudig te beheren netwerk dat past bij de hoge eisen aan vertrouwelijkheid van een klein kantoor.

## Uitgangssituatie

- 15 medewerkers, deels thuiswerkend.
- Dossiers en e-mail in clouddiensten; een kleine lokale server voor een oudere toepassing.
- Klanten die in de vergaderzaal soms wifi nodig hebben.
- Geen eigen IT-afdeling; een externe beheerder.

## Ontwerp

| Onderdeel | Keuze |
| --- | --- |
| Firewall | Zakelijke firewall met centraal beheer, updates en logging |
| Segmenten | MEDEWERKERS, SERVER, PRINT, GAST, BEHEER |
| Wifi | Medewerkers via WPA3-Enterprise of beheerde certificaten; gasten op een eigen SSID met isolatie |
| Toegang op afstand | ZTNA of VPN met MFA, alleen vanaf beheerde laptops |
| Lokale server | In eigen segment, alleen bereikbaar vanuit MEDEWERKERS op de benodigde poorten |

## Aandachtspunten

- **Beheerde apparaten:** alleen laptops van kantoor mogen bij dossiers; privé-apparaten alleen op het gastnetwerk.
- **MFA overal:** op cloudtoepassingen, VPN/ZTNA en de beheeromgeving van de firewall.
- **Logging:** aanmeldingen en beheeracties bewaren volgens een vastgelegd beleid, zodat een incident te reconstrueren is.
- **Printers:** scan-to-mail via een beveiligde relay, geen open SMTP.
- **Fysiek:** netwerkkast afgesloten, geen actieve wandcontactdozen in de wachtruimte.

## Controle achteraf

- Probeer vanaf het gastnetwerk en vanaf een privélaptop de lokale server en de dossieromgeving te bereiken: beide moeten worden geweigerd.
---
id: netwerkontwerp-casus-productiebedrijf-ot
title: "Netwerkontwerp-casus: een productiebedrijf met kantoor en fabriekshal"
category: netwerken
subcategory: Netwerkontwerp
description: Een uitgewerkte ontwerpcasus voor een middelgroot productiebedrijf met een kantoornetwerk en een fabriekshal met machines, PLC's en een SCADA-systeem, met scheiding tussen IT en OT, een DMZ en veilige toegang voor leveranciers.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Netwerkontwerp, OT, Segmentatie]
tags: [casus, productiebedrijf, ot, it-ot-scheiding, idmz, scada, plc, leverancierstoegang, ontwerp]
wp: [B1-K2-W2, P2-K1-W1, B1-K3-W1]
status: general
source: ISA/IEC 62443 | https://www.isa.org/standards-and-publications/isa-standards/isa-iec-62443-series-of-standards | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kantoor en productie verbinden voor gegevensuitwisseling, zonder dat een kantoorincident de productie stillegt.

## Uitgangssituatie

- 80 kantoormedewerkers met gewone kantoortoepassingen.
- Een fabriekshal met 15 machines (PLC's), een SCADA-systeem en een historian.
- De planningsafdeling wil productiecijfers zien; machineleveranciers willen op afstand onderhoud doen.

## Ontwerp

| Zone | Inhoud |
| --- | --- |
| KANTOOR | Werkplekken, kantoorservers |
| IT/OT-DMZ | Gespiegelde historian, jumphost voor leveranciers, updateserver |
| OT-TOEZICHT | SCADA, HMI-werkstations, historian |
| OT-BESTURING | PLC's per productielijn, eventueel per lijn een eigen segment |

**Regels:**

- Kantoor kan alleen bij de **DMZ** (bijvoorbeeld de gespiegelde historian), nooit rechtstreeks in OT.
- De historian in OT stuurt gegevens naar de kopie in de DMZ (alleen die richting).
- Leveranciers loggen in op de jumphost in de DMZ (MFA, tijdelijke toegang, sessie-opname) en gaan van daaruit alleen naar hun eigen machine.
- OT heeft geen internettoegang.

**Netwerkapparatuur:** aparte switches voor OT, bij voorkeur industriële uitvoering in de hal; een firewall tussen elke zone.

## Aandachtspunten

- Voer wijzigingen in OT alleen uit na overleg met productie; een herstart kan een lijn stilleggen.
- Inventariseer alle verbindingen die machines nu gebruiken voordat je regels aanscherpt.
- Ransomware in het kantoornetwerk is het grootste risico: de scheiding moet voorkomen dat het overspringt.

## Controle achteraf

- Test vanaf een kantoorwerkplek dat geen enkel OT-adres bereikbaar is, en vanaf de jumphost dat een leverancier alleen zijn eigen machine bereikt.
