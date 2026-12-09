---
id: ontwerp-referentiearchitectuur-onderwijsinstelling
title: Referentiearchitectuur voor een onderwijsinstelling
category: ontwerp
subcategory: Architectuur
description: Sectorarchitectuur voor scholen en mbo/hbo-instellingen met veilige BYOD-toegang, een geisoleerd toetsnetwerk, high-density wifi en betrouwbare leslokalen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Wifi, Security]
tags: [onderwijs, referentiearchitectuur, byod, toetsnetwerk, eduroam, high-density-wifi, 802.1x, vlan, leslokaal, mdm]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-vlan-segmentatie-zorg-onderwijs-kantoor, ontwerp-wifi-high-density-conferentie-leslokaal, ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-referentiearchitectuur-hybride-ad-m365]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onderwijsinstelling combineert duizenden onbeheerde leerling- en studentapparaten (BYOD) met gevoelige leerlingadministratie, digitale examens en audiovisuele middelen in leslokalen. Deze referentiearchitectuur biedt een herhaalbaar ontwerp waarmee je hoge gebruikersdichtheid, strikte scheiding tussen studenten en medewerkers en fraudebestendige toetsafname betrouwbaar inricht.

## Ontwerpprincipes en afwegingen

Het onderwijsnetwerk kenmerkt zich door sterke piekbelasting tijdens leswisselingen en digitale toetsen. Tegelijk is het vertrouwensniveau van BYOD-apparatuur laag, omdat de instelling geen endpointbeheer heeft op persoonlijke laptops en telefoons. Daarom pas je strikte netwerksegmentatie toe met 802.1X (RADIUS gekoppeld aan de centrale identity provider) en client isolation op draadloze netwerken.

| Domein of zone | Doelgroep en apparatuur | Authenticatie en toegang | Beleid en afweging |
| --- | --- | --- | --- |
| Medewerkers en beheer | Beheerde docentlaptops, administratie | 802.1X (EAP-TLS) + MDM-compliance | Toegang tot LAS/SIS en interne applicaties via Zero Trust |
| Studenten BYOD | Persoonlijke laptops, tablets, smartphones | 802.1X (eduroam of eigen SSID) | Alleen internet en SaaS, client isolation actief, geen LAN-toegang |
| Toets- en examennetwerk | Examen-pc's of beheerde Chromebooks | Dedicated VLAN of dynamische VLAN via RADIUS | Strikte allowlist naar toetsplatform, geen internet of AI-diensten |
| Leslokaal AV en IoT | Digiborden, beamers, printers, sensoren | MAC-auth/802.1X in apart AV-VLAN | Alleen bereikbaar vanuit docent-VLAN via mDNS-gateway of AirPlay-proxy |

## Aanpak en sjabloon

Werk van buiten naar binnen: begin bij de identiteit (Entra ID of Google Workspace met koppeling naar het leerlingadministratiesysteem), definieer daarna de netwerkzones en stem het wifi-ontwerp af op het maximale aantal apparaten per lokaal (reken op 1,5 tot 2 apparaten per student). Voor examens richt je een schakelbaar of fysiek gescheiden toetsprofiel in dat vooraf getest wordt.

```text safe
Referentiearchitectuur Onderwijsinstelling (ontwerpsjabloon)
1. Identiteit en werkplek:
   - Centrale IdP (Entra ID / Google Workspace) gesynchroniseerd met LAS/SIS
   - Beheerde docent- en stafwerkplekken via Intune/Jamf met MFA en EDR
   - BYOD-apparaten krijgen uitsluitend browser- en SaaS-toegang (Conditional Access)
2. Netwerksegmentatie en wifi:
   - VLAN 10: Beheer (switches, APs, controllers, out-of-band)
   - VLAN 20: Medewerkers (beheerde laptops, toegang tot interne diensten)
   - VLAN 30: Studenten BYOD (client isolation, NAT-pool ruim dimensioneren)
   - VLAN 40: Toetsnetwerk (allowlist alleen op toets-URLs, DNS-filtering actief)
   - VLAN 50: Leslokaal AV/IoT (digiborden, printers, geen direct internet)
   - Wifi: 1 high-density AP per leslokaal (5 GHz / 6 GHz, 20/40 MHz kanalen)
3. Internetontsluiting en continuiteit:
   - Dubbele glasvezel-uplink (bijv. SURF + backup-ISP) met firewall HA-paar
   - Ruime DHCP-scopes (/21 of /20 voor BYOD) met korte lease-tijd (2 uur)
```

## Voorbeeld

Een mbo-college met 2.400 studenten, 220 medewerkers en 65 leslokalen vervangt een verouderd plat netwerk waarin digiborden en studenten op hetzelfde subnet zaten. Tijdens centrale examens viel regelmatig de wifi weg door DHCP-uitputting en overspraak op 2,4 GHz.

```text output
Ontwerpuitwerking MBO-college (2.400 studenten, 220 medewerkers):
- Internetuplinks : 2x 10 Gbps (SURF primair + zakelijke glasvezel secundair)
- Firewall        : Active/Passive HA-paar met URL-filtering en TLS-inspectie op beheerde devices
- Wifi-dekking    : 75x Wi-Fi 6E APs (1 per leslokaal, 2 per aula/kantine)
- 2,4 GHz beleid  : Uitgeschakeld voor BYOD; alleen 5 GHz (20 MHz) en 6 GHz actief
- DHCP-capaciteit : BYOD VLAN 30 krijgt /20 (4.094 IP's), lease-tijd 120 minuten
- Toetsafname     : 3 examenlokalen met bekabelde thin clients in VLAN 40
                    Firewall-policy laat alleen toetsplatform (HTTPS) en NTP/DNS toe
- Resultaat       : 0 examenverstoringen, gescheiden netwerk voor LAS en digiborden
```

## Veelvoorkomende fouten

- **Te krappe DHCP-scopes en lange lease-tijden op BYOD**: bij 1.500 wisselende studenten met een lease van 8 dagen raakt een /22-subnet binnen een dag vol.
- **Brede wifi-kanalen (80 MHz) in leslokalen**: dit veroorzaakt sterke co-channel interference tussen naastgelegen lokalen, waardoor de doorvoersnelheid tijdens lessen instort.
- **Toetsnetwerk alleen met een captive portal beveiligen**: studenten omzeilen zwakke filters eenvoudig via eigen DNS-over-HTTPS of mobiele hotspots als er geen strikte firewall-allowlist en toezicht op endpoints is.
- **Digiborden in het studenten-VLAN plaatsen**: studenten kunnen dan zonder toestemming schermdeling kapen of firmware-instellingen van AV-apparatuur bereiken.

## Controle achteraf

- Test tijdens een gesimuleerde piekbelasting (of proefexamen) of alle clients binnen 10 seconden een IP-adres en 802.1X-autorisatie ontvangen.
- Verifieer vanaf een onbeheerde BYOD-laptop dat interne servers, beheerinterfaces, digiborden en andere BYOD-clients onbereikbaar zijn.
- Controleer op het toetsnetwerk of externe websites, chatdiensten, USB-opslag en alternatieve DNS-resolvers volledig zijn geblokkeerd.
- Documenteer de kanaalplanning, VLAN-matrix en noodprocedure voor een toetsdag (inclusief handmatige fallback naar papier of reservelokaal).
---
id: ontwerp-referentiearchitectuur-zorgorganisatie
title: Referentiearchitectuur voor een zorgorganisatie
category: ontwerp
subcategory: Architectuur
description: Ontwerpblauwdruk voor ziekenhuizen, klinieken en VVT-instellingen met veilige ECD-toegang, medische apparatuursegmentatie en NEN 7510-compliance.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Netwerkontwerp, Compliance]
tags: [zorg, nen7510, ecd, medische-apparatuur, segmentatie, referentiearchitectuur, beschikbaarheid, auditlogging, nac, hl7]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-vlan-segmentatie-zorg-onderwijs-kantoor, ontwerp-iot-ot-netwerkscheiding, iso27001-bio-informatiebeveiliging-basis-ontwerp, ontwerp-security-zones-mgmt-dmz-productie-ot]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een zorgorganisatie raakt IT-uitval of een beveiligingsincident direct de patientveiligheid en de vertrouwelijkheid van bijzondere persoonsgegevens. Deze referentiearchitectuur vertaalt eisen uit NEN 7510 naar een concrete technische inrichting voor het Elektronisch Clientendossier (ECD/EPD), medische apparatuur (IoMT), werkplekken op zorglocaties en 24/7-beschikbaarheid.

## Ontwerpprincipes en afwegingen

Zorgomgevingen kennen twee tegengestelde krachten: zorgverleners moeten razendsnel en zonder drempels bij patientgegevens kunnen (bijvoorbeeld via single sign-on met pasjes op gedeelde werkstations), terwijl medische apparatuur vaak draait op verouderde besturingssystemen die niet gepatcht mogen worden vanwege CE-certificering. De architectuur lost dit op met microsegmentatie, Network Access Control (NAC) en strenge auditlogging.

| Architectuurlaag | Technische invulling | NEN 7510 / patientveiligheidseis | Aandachtspunt in praktijk |
| --- | --- | --- | --- |
| Identiteit en toegang | RBAC gekoppeld aan HR-systeem, MFA/smartcard, SSO | Alleen behandelrelatie krijgt toegang (autorisatie + logging) | Snel wisselen van gebruiker op gedeelde balie- of afdelings-pc |
| ECD / EPD-platform | SaaS of redundante private cloud via dubbele VPN/ExpressRoute | Hoge beschikbaarheid (99,9%+) en versleuteling in transit/at rest | Noodleesomgeving (offline of secundaire kopie) bij internetuitval |
| Medische apparatuur (IoMT) | Gescheiden IoMT-VLANs per apparatuurgroep met NAC | Isolatie van niet-patchbare apparatuur zonder verstoring van zorg | Alleen specifieke poorten (bijv. HL7/DICOM) naar integratiebroker |
| Zorglocaties en wifi | Dubbele WAN (glasvezel + 5G/4G), medische wifi voor alarmering | Continuiteit van oproepsystemen en mobiele zorgapps | Strikte scheiding tussen zorgwifi, gastenwifi en domotica |

## Aanpak en sjabloon

Start met een classificatie van alle informatiesystemen en medische apparaten (BIV-classificatie: Beschikbaarheid, Integriteit, Vertrouwelijkheid). Koppel medische apparatuur nooit rechtstreeks aan het kantoornetwerk of internet, maar laat gegevensuitwisseling (zoals metingen of beelden) via een gecontroleerde integratielaag of broker lopen. Richt centrale SIEM-logging in met onveranderlijke opslag voor inzagecontroles (NEN 7513).

```text safe
Referentiearchitectuur Zorgorganisatie (ontwerpsjabloon)
1. Netwerkzones per zorglocatie:
   - Zone Zorg-Werkplek : Gedeelde VDI/thin clients en mobiele tablets (802.1X)
   - Zone IoMT-Medisch  : Pompen, monitors, beeldvorming (NAC-profiling, default deny)
   - Zone Zorgdomotica  : Verpleegoproep, toegangscontrole, dwaaldetectie (gescheiden VLAN)
   - Zone Gasten/Client : Volledig geisoleerde internetuitbraak (eigen publiek IP)
2. Koppeling met ECD en ketenpartners:
   - Redundante WAN-verbinding (glasvezel + LTE/5G failover) naar centrale hub
   - Integratiebroker (HL7/FHIR) in afgeschermde applicatiezone
   - Noodprocedure: periodieke versleutelde read-only export (medicatie- en allergielijst)
3. NEN 7510 beveiliging en continuiteit:
   - Centrale SIEM-logging van ECD-inzage, admin-acties en firewall-blokkades
   - Onveranderlijke (immutable) back-ups volgens 3-2-1-1-0 principe
   - Leverancierstoegang uitsluitend via PAM-jumpserver met tijdgebonden goedkeuring
```

## Voorbeeld

Een regionale VVT-organisatie (verpleeg-, verzorgingshuizen en thuiszorg) met 12 woonzorglocaties, 1.400 medewerkers en een SaaS-ECD herontwerpt haar infrastructuur om te voldoen aan een NEN 7510-audit en om uitval van verpleegoproepsystemen te voorkomen.

```text output
Ontwerpuitwerking Regionale VVT-organisatie (12 locaties):
- WAN per locatie : 1 Gbps glasvezel + 5G-backup met SD-WAN failover (< 15 sec)
- Werkplekken     : 450 iPads voor wijkverpleging (MDM + VPN-on-demand + MFA)
                    180 gedeelde Windows-terminals op afdelingen met RFID-pas SSO
- Segmentatie     : 5 vaste VLANs per locatie (Beheer, Zorg-IT, Verpleegoproep, IoT/Domotica, Bewoners-wifi)
- Noodstroom      : 30 minuten UPS op core-switch, firewall en wifi-APs voor verpleegoproep
- ECD-continuiteit: Automatische versleutelde nachtelijke noodexport naar beveiligde lokale kluis
- Logging & PAM   : Centrale SIEM (retentie 365 dagen); leveranciers van zorgdomotica
                    hebben geen directe VPN maar werken via tijdgebonden PAM-sessie met opname
```

## Veelvoorkomende fouten

- **Medische apparatuur en domotica op het reguliere kantoornetwerk plaatsen**: een ransomware-uitbraak op een kantoorwerkplek legt dan direct vitale zorgapparatuur of alarmering plat.
- **Geen offline noodvoorziening voor het ECD ontwerpen**: bij een landelijke glasvezelstoring of SaaS-uitval hebben zorgverleners geen actuele medicatielijsten meer.
- **Permanente leveranciers-VPN's open laten staan**: externe leveranciers van medische systemen vormen een groot aanvalsoppervlak als hun toegang niet via PAM en MFA wordt beperkt.
- **Bewoners- of patientenwifi via dezelfde internetlijn zonder QoS laten lopen**: grote streams of downloads door bezoekers drukken dan spraak- en alarmeringsverkeer weg.

## Controle achteraf

- Controleer of elke medische apparaatgroep in een eigen VLAN zit met expliciete firewallregels (geen `any-any` verkeer naar kantoor of internet).
- Test per locatie een fysieke failover van de primaire glasvezel naar 5G/4G en meet of verpleegoproep en ECD-sessies bruikbaar blijven.
- Verifieer of alle inzagen in het ECD en alle beheeracties door externe leveranciers volledig en controleerbaar in het SIEM landen.
- Oefen minimaal jaarlijks de offline noodprocedure voor ECD-uitval samen met een zorgteam.
---
id: ontwerp-referentiearchitectuur-gemeente-overheid
title: Referentiearchitectuur voor een gemeente of overheidsorganisatie
category: ontwerp
subcategory: Architectuur
description: Referentiearchitectuur voor Nederlandse gemeenten en overheden op basis van BIO, GEMMA, Common Ground en veilige koppelingen met landelijke voorzieningen.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Security, Compliance]
tags: [gemeente, overheid, bio, gemma, common-ground, digid, diginetwerk, referentiearchitectuur, bbn, gegevensbeheer]
wp: [P2-K1-W1, B1-K2-W1]
related: [iso27001-bio-informatiebeveiliging-basis-ontwerp, ontwerp-security-zones-mgmt-dmz-productie-ot, ontwerp-referentiearchitectuur-hybride-datacenter, ontwerp-referentiearchitectuur-zorgorganisatie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nederlandse gemeenten en uitvoeringsorganisaties werken met gevoelige burgergegevens zoals de Basisregistratie Personen (BRP) en koppelen met landelijke voorzieningen zoals DigiD, Suwinet en Diginetwerk. Deze referentiearchitectuur biedt een praktisch ontwerp dat aansluit op de Baseline Informatiebeveiliging Overheid (BIO), de Gemeentelijke Model Architectuur (GEMMA) en het vijf-lagenmodel van Common Ground.

## Ontwerpprincipes en afwegingen

Binnen de overheid staat scheiding van gegevens en processen centraal (Common Ground): gegevens blijven bij de bron en worden via gestandaardiseerde API's ontsloten in plaats van gekopieerd naar losse vakapplicaties. Daarnaast bepaalt het Basisbeveiligingsniveau (BBN1, BBN2 of BBN3 uit de BIO) hoe streng netwerkzones, encryptie en toegangsbeheer moeten worden ingericht.

| Architectuurlaag (Common Ground / BIO) | Functie in het ontwerp | Verplichte kaders en standaarden | Ontwerpafweging |
| --- | --- | --- | --- |
| Interactie- en proceslaag | Burgerportaal, zaaksysteem, medewerkersportaal | DigiD, eHerkenning, WCAG 2.1 AA | Publieke webportalen altijd via WAF en gescheiden DMZ |
| Integratielaag | API-gateway, NLX/FSC-componenten, berichtenverkeer | REST/JSON, OAuth2/PKIoverheid | Centrale logging en certificatenbeheer voorkomt punt-tot-punt spaghetti |
| Gegevenslaag | BRP, BAG, WOZ, financiele administratie | BIO BBN2/BBN3, Archiefwet, AVG | Strikte scheiding tussen productie- en kopie/testdata (geen echte BSN's in test) |
| Infrastructuur en connectiviteit | Diginetwerk, hybride cloud, werkplek | PKIoverheid, TLS 1.3, NCSC-richtlijnen | Datasoevereiniteit (EU/EER) en onafhankelijke exit-strategie bij SaaS |

## Aanpak en sjabloon

Bepaal per informatiesysteem eerst de BIV-classificatie en het bijbehorende BIO-niveau (meestal BBN2 voor gemeentelijke kernsystemen, BBN3 voor hoog-risico componenten zoals verkiezingen of kritieke BRP-koppelingen). Ontwerp een strikte zonering tussen het publieke internet, de DMZ, Diginetwerk, de applicatielaag en het afgeschermde gegevensdomein.

```text safe
Referentiearchitectuur Gemeente (BIO & Common Ground sjabloon)
1. Externe koppelingen en perimeter:
   - Publieke portalen : Reverse proxy + WAF in DMZ, TLS 1.3 (PKIoverheid), DDoS-mitigatie
   - Overheidskoppeling: Dedicated Diginetwerk-zone voor BRP, Suwinet, CORV, DigiD
   - E-mailbeveiliging : SPF, DKIM, DMARC (p=reject), DANE en STARTTLS verplicht
2. Interne zonering (Zero Trust + BIO BBN2):
   - Zone Werkplek     : Beheerde laptops (Intune/VDI), MFA via FIDO2/authenticator
   - Zone Integratie   : API-gateway / FSC-outway & inway met wederzijdse TLS (mTLS)
   - Zone Kerngegevens : BRP/Zaak-databases, alleen bereikbaar via integratielaag
   - Zone Beheer       : Privileged Access Workstations (PAW) + SIEM/SOC-koppeling (IBD)
3. Governance en continuiteit:
   - ENSIA-verantwoording gekoppeld aan aantoonbare technische controles
   - Gescheiden OTAP-straat (geen productie-persoonsgegevens in O, T of A)
   - Immutable back-ups op geografisch gescheiden locaties binnen de EU
```

## Voorbeeld

Een middelgrote gemeente (65.000 inwoners, 550 ambtenaren) migreert van een verouderde on-premises omgeving naar een hybride Common Ground-architectuur met een nieuw zaaksysteem (SaaS), een centrale API-gateway en een vernieuwde Diginetwerk-koppeling.

```text output
Ontwerpuitwerking Gemeente (65.000 inwoners, 550 medewerkers):
- Connectiviteit  : Redundante Diginetwerk-aansluiting + dubbele zakelijke glasvezel
- Integratielaag  : Centrale API-gateway in EU-cloud met PKIoverheid-certificaten (mTLS)
                    Koppelt SaaS-zaaksysteem met on-premises BRP-bron en landelijke diensten
- Beveiliging     : 24/7 SOC/SIEM aangesloten op meldingen van de IBD (Informatiebeveiligingsdienst)
                    Alle beheerders werken via PAW en Just-In-Time (JIT) elevatie
- Testomgeving    : Geautomatiseerde synthetische testdata voor BRP in T- en A-omgeving
- Beschikbaarheid : RTO 4 uur / RPO 15 minuten voor kernsystemen (BRP, Burgerzaken, Zaaksysteem)
- ENSIA-borging   : Maandelijkse geautomatiseerde compliance-rapportage op patching, MFA en logging
```

## Veelvoorkomende fouten

- **Echte burgergegevens (BSN, adressen) kopieren naar test- of acceptatieomgevingen**: dit is een ernstige overtreding van de AVG en BIO, omdat testomgevingen vaak minder streng zijn beveiligd.
- **Punt-tot-punt koppelingen blijven bouwen naast de integratielaag**: zonder verplichte API-gateway ontstaat onbeheersbare afhankelijkheid en verliezen beheerders het zicht op datastromen.
- **Diginetwerk beschouwen als een vertrouwd intern netwerk**: ook verkeer vanaf landelijke ketenpartners moet via firewalls, mTLS en logging gecontroleerd worden.
- **Exit-strategie en datasoevereiniteit vergeten bij SaaS-aanbestedingen**: als data buiten de EER staat of niet in een open standaard exporteerbaar is, voldoet de gemeente niet aan de Archiefwet en BIO.

## Controle achteraf

- Controleer via internet.nl en interne scans of alle publieke domeinen, portalen en e-mailstromen voldoen aan de verplichte open standaarden (TLS 1.3, DNSSEC, DMARC, DANE).
- Verifieer dat de Diginetwerk-zone en de kerngegevenszone alleen via geautoriseerde integratiecomponenten met elkaar communiceren.
- Toets de technische maatregelen aan de jaarlijkse ENSIA-vragenlijst (waaronder BRP, DigiD, Suwinet en BIO-beheersmaatregelen).
- Controleer of de OTAP-omgevingen strikt gescheiden zijn qua accounts, netwerk en data.
---
id: ontwerp-referentiearchitectuur-productiebedrijf-ot
title: Referentiearchitectuur voor een productiebedrijf met IT en OT
category: ontwerp
subcategory: Securityarchitectuur
description: Industriele referentiearchitectuur op basis van het Purdue-model voor veilige scheiding tussen kantoor-IT, MES-systemen en productie-OT (PLC en SCADA).
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, OT-Security, Netwerkontwerp, Security]
tags: [productiebedrijf, ot, purdue-model, iec62443, mes, scada, plc, idmz, netwerkscheiding, referentiearchitectuur]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-iot-ot-netwerkscheiding, ontwerp-security-zones-mgmt-dmz-productie-ot, ontwerp-referentiearchitectuur-logistiek-magazijn, ontwerp-referentiearchitectuur-hybride-datacenter]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een productiebedrijf kan een ransomware-aanval op het kantoornetwerk de volledige fabriek stilzetten als IT en Operational Technology (OT) onvoldoende gescheiden zijn. Deze referentiearchitectuur past het Purdue-model en IEC 62443 toe om ERP, Manufacturing Execution Systems (MES), SCADA en PLC's veilig te koppelen zonder de real-time productiecontinuiteit in gevaar te brengen.

## Ontwerpprincipes en afwegingen

In kantoor-IT staat vertrouwelijkheid vaak bovenaan, maar in OT zijn fysieke veiligheid (safety) en ononderbroken beschikbaarheid leidend. Een standaard virusscanner of actieve netwerkscan kan een kwetsbare PLC laten vastlopen. Daarom plaats je altijd een Industrial DMZ (IDMZ, Level 3.5) tussen IT en OT, zodat er nooit een directe netwerkverbinding bestaat tussen een kantoorwerkplek en een machinebesturing.

| Purdue-level | Domein en componenten | Netwerk- en beveiligingseis | Voorbeeldverkeer |
| --- | --- | --- | --- |
| Level 4 - 5 (Enterprise IT) | ERP, kantoorwerkplekken, e-mail, internet | Standaard IT-beveiliging (EDR, MFA, patching) | Orderdata sturen naar IDMZ-broker |
| Level 3.5 (Industrial DMZ) | Jumpservers, patch-proxy, data-historian replica, MES-koppeling | Dubbele firewall (IT-FW en OT-FW), geen direct pass-through verkeer | Beveiligde data-uitwisseling en remote vendor access |
| Level 3 (Site Operations) | MES, lokale SCADA-servers, engineering workstations | Strikte allowlisting, passieve OT-monitoring, eigen AD of lokale auth | Recepten, productieorders en statusverzameling |
| Level 0 - 2 (Control & Field) | HMI's, PLC's, robots, sensoren, actuatoren | Cel-/zone-scheiding per productielijn, geen internettoegang | Real-time sturing (PROFINET, Modbus TCP, OPC-UA) |

## Aanpak en sjabloon

Inventariseer eerst alle productielijnen, PLC's, HMI's en externe machineleveranciers. Richt een fysiek of strikt gescheiden OT-netwerk in met industriele switches (DIN-rail, bestand tegen stof en temperatuur) en plaats een IDMZ-zone als enige brug naar IT. Voor leveranciers die machines op afstand onderhouden, vervang je losse 4G-modems in schakelkasten door een gecontroleerde jumpserver in de IDMZ met goedkeuring door de plantmanager.

```text safe
Referentiearchitectuur Productiebedrijf (Purdue-model sjabloon)
1. Zone-indeling en firewalls:
   - IT-Firewall (tussen Level 4 en Level 3.5 IDMZ)
   - OT-Firewall (tussen Level 3.5 IDMZ en Level 3/2 OT-netwerk)
   - Regel: GEEN enkel pakket mag direct van Level 4 naar Level 3 of lager
2. Componenten in Level 3.5 (IDMZ):
   - PAM/Jumpserver voor beheerders en machineleveranciers (MFA + sessie-opname)
   - OPC-UA / MQTT-broker of staging-database tussen ERP (L4) en MES (L3)
   - WSUS/patch-mirror en antivirus-updateserver (pull-model vanuit IDMZ)
3. Bescherming van de productievloer (Level 0 - 3):
   - Elke productielijn in een eigen cel-VLAN (conduit-beperking volgens IEC 62443)
   - Passieve OT-IDS sensor op SPAN/TAP-poort (geen actieve vulnerability scans!)
   - USB-poorten op HMI's en engineering laptops fysiek of via beleid geblokkeerd
   - Lokale offline back-ups van PLC-projecten en HMI-images
```

## Voorbeeld

Een Nederlandse voedingsmiddelenproducent met 3 productielijnen, 180 medewerkers, SAP ERP en een lokaal MES-systeem wil voldoen aan NIS2-eisen en de afhankelijkheid van 4G-dongles van machinebouwers beeindigen.

```text output
Ontwerpuitwerking Voedingsmiddelenproducent (3 productielijnen):
- Perimeter       : IT-firewall (leverancier A) + OT-firewall (leverancier B) rond IDMZ
- ERP-MES bridge  : Staging-SQL/API-broker in IDMZ; ERP push naar IDMZ, MES pull uit IDMZ
- Productielijnen : Lijn 1, 2 en 3 in gescheiden VLANs (101, 102, 103) op industriele ring-switches
- Leveranciers    : 6 onbeheerde 4G-modems verwijderd uit schakelkasten
                    Vervangen door tijdgebonden PAM-toegang via IDMZ-jumpserver na akkoord TD
- Monitoring      : Passieve OT-detectiesensor op core OT-switch, alerts doorgestuurd naar IT-SIEM
- Continuiteit    : Bij complete IT-uitval draaien lijn 1-3 nog 48 uur door op lokale MES-buffer
```

## Veelvoorkomende fouten

- **Active Directory van kantoor-IT rechtstreeks doorzetten naar de OT-vloer**: bij een compromittering van het IT-domein kan een aanvaller direct alle OT-servers en engineering workstations overnemen.
- **Actieve netwerk- of kwetsbaarheidsscanners op het OT-netwerk draaien**: verouderde PLC's en industriele protocollen raken hierdoor overbelast of vallen in storing, met productiestilstand als gevolg.
- **Schaduw-4G-modems van machineleveranciers negeren**: deze omzeilen de volledige IDMZ en vormen een onzichtbare achterdeur rechtstreeks naar Level 1/2.
- **Geen lokale buffer of autonomie ontwerpen voor het MES**: als het ERP-systeem in de cloud korte tijd onbereikbaar is, valt de hele fabriek stil terwijl productie gewoon had kunnen doordraaien.

## Controle achteraf

- Controleer in beide firewalls (IT en OT) dat er geen directe routing of NAT bestaat tussen Level 4 en Level 0-3.
- Verifieer fysiek in alle schakelkasten of ongeautoriseerde 4G-routers, wifi-dongles en open switchpoorten zijn verwijderd of uitgeschakeld.
- Test de autonomie van de productielijnen door gecontroleerd de koppeling tussen Level 4 en Level 3.5 te onderbreken tijdens een onderhoudsvenster.
- Controleer of actuele offline back-ups van alle PLC-programma's en SCADA-configuraties aanwezig en herstelbaar zijn.
---
id: ontwerp-referentiearchitectuur-retail-winkelketen
title: Referentiearchitectuur voor een retailketen
category: ontwerp
subcategory: Infrastructuurontwerp
description: Schaalbare architectuur voor winkels en hoofdkantoor met PCI-DSS kassasysteemsegmentatie, SD-WAN, 5G-failover en centraal zero-touch beheer.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, SD-WAN, Security]
tags: [retail, winkelketen, pci-dss, kassasysteem, pinautomaat, sd-wan, 5g-failover, zero-touch, referentiearchitectuur, pos]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-referentiearchitectuur-klein-mkb-netwerk, ontwerp-security-zones-mgmt-dmz-productie-ot, ontwerp-referentiearchitectuur-logistiek-magazijn, ontwerp-vlan-segmentatie-zorg-onderwijs-kantoor]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een retailketen met tientallen of honderden filialen heeft behoefte aan een volledig gestandaardiseerde winkelarchitectuur die betaaltransacties (PIN/POS) veilig en ononderbroken laat verlopen. Deze referentiearchitectuur beschrijft hoe je winkelnetwerken inricht met strikte PCI-DSS-segmentatie, automatische 5G-failover en centraal beheer zonder lokale IT-specialisten op de winkelvloer.

## Ontwerpprincipes en afwegingen

In retail is elke minuut dat de kassa of pinautomaat niet werkt direct omzetverlies. Tegelijk mag een besmette winkel-pc, muziekspeler of klant op gastenwifi nooit bij het betaalverkeer kunnen komen. Door elke winkel volgens een identieke blauwdruk (cookie-cutter ontwerp) uit te rollen met SD-WAN en Zero-Touch Provisioning (ZTP), houd je de beheerkosten laag en verklein je de PCI-DSS auditscope tot het minimale aantal apparaten.

| Winkelzone | Aangesloten apparatuur | Netwerk- en veiligheidseis | Failover-prioriteit |
| --- | --- | --- | --- |
| Betaalzone (CDE / PCI) | Pinautomaten (PIN/EMV), kassaterminals (POS) | Strikt gescheiden VLAN, alleen TLS naar payment provider en POS-backend | Hoogste prioriteit (QoS + directe 5G-failover) |
| Winkelbeheer & backoffice | Filiaalmanager-pc, voorraadhandhelds, labelprinters | Beheerde endpoints (MDM), VPN/SD-WAN naar hoofdkantoor/ERP | Hoog (toegang tot voorraad en roosters) |
| Winkel-IoT & faciliteiten | Narrowcasting, achtergrondmuziek, camerabewaking, klantentellers | Alleen uitgaand naar specifieke cloud-endpoints, geen onderling verkeer | Laag (geblokkeerd op 5G om datakosten te sparen) |
| Klantenwifi | Smartphones van winkelbezoekers | Volledig geisoleerd, eigen NAT/uitbraak, captive portal en bandbreedtelimiet | Uitgeschakeld bij 5G-failover |

## Aanpak en sjabloon

Gebruik een uniforme hardware-set per filiaal: een compacte SD-WAN firewall met geintegreerde of externe 5G-router, een PoE-switch en 1 tot 3 plafond-AP's afhankelijk van de winkeloppervlakte. Configureer alles via centrale templates (cloud-managed), zodat een defecte router door winkelpersoneel zelf vervangen kan worden door kabels 1-op-1 over te zetten.

```text safe
Referentiearchitectuur Retailfiliaal (standaard winkelblauwdruk)
1. WAN en failover:
   - Primair : Zakelijke glasvezel of coax (lokaal internet + SD-WAN tunnel naar hub/cloud)
   - Backup  : 5G-modem met externe antenne bij etalage (andere provider dan primair)
   - Policy  : Bij uitval primair schakelen alleen VLAN 10 (POS/PIN) en VLAN 20 (Backoffice) over
2. Netwerksegmentatie per filiaal (identieke VLAN-IDs in elke winkel):
   - VLAN 10 : POS en PIN (PCI-DSS scope, default deny, alleen allowlist naar PSP en POS-cloud)
   - VLAN 20 : Winkelpersoneel (handhelds, backoffice-pc, 802.1X)
   - VLAN 30 : IoT en faciliteiten (narrowcasting, CCTV, muziek, poortbeveiliging actief)
   - VLAN 40 : Klantenwifi (client isolation, max 5 Mbps per client, geen 5G-failover)
   - VLAN 99 : Beheer (switch, AP, UPS-management)
3. Fysieke beveiliging en continuiteit:
   - Afgesloten patchkast in magazijn met kleine Line-Interactive UPS (15 min)
   - Ongebruikte netwerkpoorten op de winkelvloer administratief uitgeschakeld (shutdown)
   - Kleurgecodeerde patchkabels (rood=WAN, geel=POS/PIN, blauw=AP, grijs=overig)
```

## Voorbeeld

Een Nederlandse mode- en schoenenketen met 45 winkels en een centraal distributiecentrum vervangt losse ADSL-lijnen en handmatig geconfigureerde routers door een centraal beheerde SD-WAN winkelarchitectuur.

```text output
Ontwerpuitwerking Retailketen (45 filialen + hoofdkantoor):
- Standaard kit   : 1x SD-WAN appliance, 1x 5G-router, 1x 24-poorts PoE-switch, 2x Wifi 6 AP, 1x 1000VA UPS
- Uitroltijd      : < 45 minuten per filiaal via Zero-Touch Provisioning vanuit centrale portal
- PCI-DSS scope   : Beperkt tot VLAN 10 (2 pinautomaten + 2 kassa's per winkel)
                    Pinautomaten gebruiken P2PE (Point-to-Point Encryption) rechtstreeks naar PSP
- Failover-test   : Glasvezel losgekoppeld -> PIN-transactie en POS-cloud binnen 8 seconden over op 5G
                    Klantenwifi en narrowcasting automatisch gepauzeerd tijdens 5G-failover
- Centrale hub    : Redundante SD-WAN hubs in 2 datacenters voor ERP- en voorraadkoppeling
```

## Veelvoorkomende fouten

- **Pinautomaten en kassa's op hetzelfde netwerk zetten als de backoffice-pc of narrowcasting**: hierdoor valt de hele winkel-IT onder de strenge PCI-DSS auditscope en stijgt het risico op skimming of malware.
- **Alle winkelverkeer over de 5G-backup laten lopen tijdens een storing**: klantenwifi en camerastreams trekken de 5G-bundel binnen enkele uren leeg en vertragen het betaalverkeer.
- **Unieke handmatige configuraties per filiaal bijhouden**: bij 30 of meer winkels leidt dit tot configuratiedrift, trage storingsafhandeling en onoverzichtelijke firewallregels.
- **5G-modem diep in een betonnen magazijn of kelder plaatsen**: door slechte ontvangst faalt de failover juist op het moment dat de vaste lijn uitvalt.

## Controle achteraf

- Test na oplevering van een pilotwinkel een volledige failover door de primaire WAN-kabel los te trekken en direct een echte PIN-betaling uit te voeren.
- Controleer via een interne netwerkscan vanaf het gasten- en IoT-VLAN dat geen enkele kassa, pinautomaat of backoffice-pc bereikbaar is.
- Verifieer de 5G-signaalsterkte (RSRP/SINR) op de definitieve montagelocatie in elke winkel.
- Controleer of de kleurcodering van patchkabels en de reserve-hardwareprocedure (swap door winkelmanager) gedocumenteerd zijn.
---
id: ontwerp-referentiearchitectuur-logistiek-magazijn
title: Referentiearchitectuur voor een magazijn en distributiecentrum
category: ontwerp
subcategory: Infrastructuurontwerp
description: Praktijkarchitectuur voor logistieke hallen en distributiecentra met robuuste wifi-roaming voor handscanners, WMS-koppelingen en continuiteit in zware omgevingen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Wifi, Netwerkontwerp, OT-Security]
tags: [logistiek, magazijn, distributiecentrum, wms, handscanners, wifi-roaming, 802.11r, stellingen, referentiearchitectuur, rf]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-wifi-high-density-conferentie-leslokaal, ontwerp-referentiearchitectuur-productiebedrijf-ot, ontwerp-referentiearchitectuur-retail-winkelketen, ontwerp-iot-ot-netwerkscheiding]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een modern magazijn of distributiecentrum hangt elke orderpick, inslag en verzending af van draadloze handscanners, heftruckterminals en het Warehouse Management System (WMS). Deze referentiearchitectuur beschrijft hoe je een storingsvrij wifi-netwerk met snelle roaming, betrouwbare netwerksegmentatie en robuuste infrastructuur ontwerpt voor grote hallen met hoge stellingen en wisselende voorraad.

## Ontwerpprincipes en afwegingen

Magazijnen zijn een van de lastigste omgevingen voor draadloze netwerken: hoge metalen stellingen, pallets vol vloeistoffen en koelcellen veroorzaken sterke signaalreflecties en demping. Bovendien bewegen orderpickers en heftrucks continu met hoge snelheid door smalle gangpaden. Een goed ontwerp vertrouwt niet op standaard plafond-AP's met maximale zendkracht, maar op gerichte antennes (directioneel), een actieve site survey en snelle roaming-protocollen (802.11r/k/v).

| Omgevingszone | RF- en infrastructuurkeuze | Netwerk- en roamingeis | Typische valkuil |
| --- | --- | --- | --- |
| Smalle hoge gangpaden (8-14 m) | AP's met externe directionele patch-antennes langs gangpaden | 802.11k/v/r actief, overlap 15-20% bij -65 dBm | Omnidirectionele AP hoog aan dak: signaal verdwijnt tussen volle stellingen |
| Expeditie en laaddocks | Robuuste IP65/IP67 AP's tegen kou, vocht en stof | Naadloze handover van hal naar laaddock | Slechte dekking achterin metalen trailers tijdens laden |
| Koel- of vriescel (-20 graden) | Speciale freezer-behuizing of externe antennes door wand | Verwarmde behuizing of AP buiten cel met coax-doorvoer | Standaard AP bevriest of krijgt condensschade |
| Automatisering (conveyors/AGV) | Gescheiden OT-VLAN met strikte latency-eisen | Deterministische verbinding, geen interferentie met kantoorwifi | AGV's stoppen bij korte wifi-hapering of hoge jitter |

## Aanpak en sjabloon

Voer altijd eerst een fysieke RF site survey (AP-on-a-stick) uit bij een representatieve vullingsgraad van het magazijn. Ontwerp de vaste infrastructuur met glasvezel tussen de centrale serverruimte en decentrale industriele patchkasten in de hal (omdat koperbekabeling de 90 meter overschrijdt). Scheid WMS-scanners, kantoorwerkplekken, labelprinters en transportbanden (OT) in afzonderlijke VLANs.

```text safe
Referentiearchitectuur Logistiek & Magazijn (ontwerpsjabloon)
1. Bekabeling en schakellaag:
   - Redundante glasvezel-ring (single-mode of OM4) naar stofdichte hal-patchkasten (IP54)
   - Switches met dubbele voeding of lokale UPS voor kritieke dock- en WMS-zones
2. Wifi-ontwerp voor handscanners en heftrucks:
   - Primaire band: 5 GHz met 20 MHz kanalen (maximaal aantal niet-overlappende kanalen)
   - Roaming: 802.11k + 802.11v + 802.11r (of OKC) afgestemd op scanner-OS (Android Enterprise)
   - Dedicated SSID voor scanners/heftrucks (PSK-per-device of EAP-TLS certificaat via MDM)
   - Geen DFS-kanalen gebruiken als er een vliegveld of weerradar in de buurt ligt
3. Netwerksegmentatie en WMS-continuiteit:
   - VLAN 10: WMS-scanners en heftruckterminals (alleen toegang tot WMS-app/server)
   - VLAN 20: Labelprinters en weegschalen (vaste IP-reserveringen, alleen vanaf WMS)
   - VLAN 30: Mechanisatie/OT (sorteerbanden, AGV's, strikt gescheiden)
   - VLAN 40: Kantoor en chauffeursbalie
   - WAN: Dubbele internet/MPLS-lijn (glasvezel + 5G) voor cloud-WMS en EDI-koppelingen
```

## Voorbeeld

Een logistiek dienstverlener (3PL) met een distributiecentrum van 18.000 m2, 12 meter hoge stellingen, 85 Android-handscanners, 14 heftruckterminals en een cloud-WMS verhelpt structurele verbindingsverbrekingen in de hoogbouwgangen.

```text output
Ontwerpuitwerking Distributiecentrum (18.000 m2, 85 scanners):
- Hal-infrastructuur : 4 stofdichte hal-patchkasten gekoppeld via 10 Gbps glasvezel-ring
- Wifi-architectuur  : 42 AP's totaal (28 met directionele gangpad-antennes op 6m hoogte,
                       10 bij laaddocks/expeditie, 4 in kantoor/balie)
- RF-instellingen    : 5 GHz op 20 MHz, DFS uitgeschakeld (locatie nabij luchthaven)
                       Minimale datasnelheid 12 Mbps om sticky clients te voorkomen
- MDM en authenticatie: Alle 99 scanners/terminals beheerd via MDM met EAP-TLS certificaten
- WAN & continuiteit : 2x 1 Gbps glasvezel (verschillende routes) + 5G-backup voor cloud-WMS
- Resultaat          : Roaming-tijd gedaald van > 4 seconden (sessie-timeout) naar < 60 ms
```

## Veelvoorkomende fouten

- **Wifi-ontwerp baseren op een leeg magazijn**: zodra de stellingen gevuld zijn met goederen (zeker vloeistoffen of metaal), daalt het signaal met 10 tot 20 dB en ontstaan grote dode hoeken.
- **Zendvermogen van AP's op maximaal zetten**: de handscanner hoort het AP wel, maar heeft zelf een veel zwakkere zender waardoor terugverkeer wegvalt (asymmetrische link) en de scanner te laat roamt.
- **DFS-kanalen inzetten voor kritieke handscanners nabij radarbronnen**: bij een radar-detectie schakelt het AP direct van kanaal, waardoor heftruckterminals en WMS-sessies direct uitvallen.
- **Labelprinters en sorteermachines op hetzelfde VLAN als gasten of kantoor plaatsen**: een foutieve printjob of besmet kantoorstation verstoort direct de volledige expeditie.

## Controle achteraf

- Voer na installatie een validatie-survey uit met een echte handscanner uit het magazijn (niet alleen een laptop) door alle gangpaden en achterin een geparkeerde trailer.
- Test een actieve WMS-pickopdracht terwijl een heftruck op normale rijsnelheid langs meerdere AP's rijdt en controleer dat de sessie niet wegvalt.
- Verifieer dat alle scanners via MDM centraal van wifi-certificaten en OS-updates worden voorzien zonder handmatige configuratie.
- Test de WAN-failover zodat verzendlabels en WMS-bevestigingen ook bij uitval van de primaire glasvezel blijven doorlopen.
---
id: ontwerp-referentiearchitectuur-accountancy-juridisch
title: Referentiearchitectuur voor een accountancy- of advocatenkantoor
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpblauwdruk voor zakelijke dienstverleners met strikte geheimhouding, Document Management Systeem (DMS), dataclassificatie en veilige klantdeling.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Modern Workplace, Compliance]
tags: [accountancy, advocatuur, juridisch, geheimhouding, dms, dlp, ethische-muren, referentiearchitectuur, m365, informatiebeveiliging]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-remote-access-vpn-ztna, iso27001-bio-informatiebeveiliging-basis-ontwerp, ontwerp-referentiearchitectuur-thuiswerk-first]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Accountancy-, advies- en advocatenkantoren verwerken hoogst vertrouwelijke klantdossiers, fusieplannen, jaarrekeningen en processtukken onder een wettelijke of beroepsmatige geheimhoudingsplicht. Deze referentiearchitectuur beschrijft hoe je het Document Management Systeem (DMS), databeveiliging (DLP/labels), toegangsscheiding (ethical walls) en veilig werken onderweg inricht zonder de werkbaarheid voor adviseurs te blokkeren.

## Ontwerpprincipes en afwegingen

In de zakelijke dienstverlening werken partners, juristen en accountants vaak bij klanten op locatie, in de trein of vanuit huis. Het kantoornetwerk is daardoor niet langer de primaire beveiligingsgrens; de beveiliging moet meebewegen met de identiteit, het apparaat en het document zelf (Zero Trust en Information Protection). Daarnaast moeten dossiers strikt op zaak- of klantniveau afgeschermd worden om belangenverstrengeling te voorkomen.

| Architectuurcomponent | Technische invulling | Beveiligingsdoel | Praktische afweging |
| --- | --- | --- | --- |
| Document Management (DMS) | Cloud-DMS (bijv. iManage, SharePoint/DMS-schil) met zaakstructuur | Versiebeheer, retentie en volledige audittrail per dossier | Dossiermappen automatisch aanmaken vanuit CRM/praktijksoftware |
| Toegangsscheiding | Need-to-know / Ethical Walls per klantdossier | Voorkomt inzage door onbevoegde teams (bijv. bij belangenconflict) | Standaard gesloten voor gevoelige dossiers, open voor standaardzaken |
| Databeveiliging (MIP/DLP) | Gevoeligheidslabels, versleuteling, DLP op e-mail en endpoints | Voorkomt datalekken via verkeerde bijlage of USB-stick | Melding + motivatie bij uitzonderingen voorkomt schaduw-IT |
| Veilige klantuitwisseling | Versleuteld klantportaal of veilige mail (Zivver/Purview) met 2FA | Vervangt onveilige e-mailbijlagen en WeTransfer | Moet laagdrempelig zijn voor externe klanten zonder eigen account |

## Aanpak en sjabloon

Koppel de levenscyclus van een klantdossier direct aan de praktijk- of urenregistratiesoftware: zodra een nieuw dossier opent, wordt automatisch de DMS-werkruimte met de juiste rechten en retentietermijn (bijv. 7 jaar fiscaal) aangemaakt. Dwing af dat bedrijfsdata uitsluitend op volledig beheerde en versleutelde apparaten (BitLocker/FileVault + EDR) geopend mag worden.

```text safe
Referentiearchitectuur Accountancy & Juridisch (ontwerpsjabloon)
1. Identiteit en werkplek (Zero Trust):
   - Entra ID met phishing-bestendige MFA (FIDO2 / Windows Hello for Business)
   - Conditional Access: toegang tot DMS en mail ALLEEN vanaf compliant, beheerde devices
   - Lokale opslag en USB-massaopslag geblokkeerd; synchronisatie via beheerde DMS-client
2. Informatiebescherming en DMS:
   - Automatische dossier-provisioning vanuit praktijksoftware (zaaknummer + teamrechten)
   - Gevoeligheidslabels: Openbaar, Intern, Vertrouwelijk-Klant, Strikt Geheim (Ethical Wall)
   - DLP-beleid op mail, Teams en browser (blokkeert upload naar persoonlijke cloud/AI-tools)
   - Beveiligde e-mailgateway voor versleuteld versturen van aangiften en processtukken
3. Kantoornetwerk en logging:
   - Kantoornetwerk behandeld als onvertrouwd (internet-only voor werkplekken)
   - Aparte gastenwifi voor bezoekende clienten in spreekkamers
   - Auditlogging op alle dossierinzagen, downloads en extern delen (minimaal 1 jaar retentie)
```

## Voorbeeld

Een middelgroot advocaten- en notariskantoor (110 medewerkers, 2 vestigingen) stapt over van een on-premises bestandsserver met handmatige maprechten naar een cloud-DMS met Microsoft Purview databeveiliging om te voldoen aan de eisen van de NOvA en ISO 27001.

```text output
Ontwerpuitwerking Advocaten- en Notariskantoor (110 medewerkers):
- Werkplekken     : 115 beheerde laptops (Intune, BitLocker, EDR, privacyschermfilter)
- Authenticatie   : Windows Hello for Business + FIDO2-sleutel voor partners en beheerders
- DMS-inrichting  : Cloud-DMS gekoppeld aan praktijksoftware; nieuwe zaken krijgen automatisch
                    alleen rechten voor het behandelende team (Ethical Wall standaard actief)
- DLP & AI-beleid : Upload van gelabelde dossiers naar publieke AI-diensten geblokkeerd via browser-DLP
                    Eigen afgeschermde AI-omgeving zonder trainingsopslag aangeboden
- Extern delen    : Klantportaal met SMS/app-verificatie; vervaldatum deellinks op 14 dagen
- Back-up         : Onafhankelijke SaaS-backup van DMS, mail en Teams (immutable, EU-datacenters)
```

## Veelvoorkomende fouten

- **Eén grote gedeelde schijf met open leesrechten voor alle medewerkers**: dit maakt het onmogelijk om geheimhouding of ethical walls af te dwingen en vergroot de impact van één gekaapt account enorm.
- **Geen gecontroleerd alternatief bieden voor veilig delen en AI-gebruik**: als het DMS of de mailbeveiliging te omslachtig is, wijken adviseurs uit naar privé-mail, WhatsApp of publieke AI-chatbots.
- **Geen onafhankelijke back-up maken van het cloud-DMS**: standaard prullenbakken en retentiebeleid beschermen onvoldoende tegen massale verwijdering of langdurige leveranciersstoring.
- **Onbeheerde privé-telefoons volledige synchronisatie van e-mail en bijlagen geven**: bij verlies of uitdiensttreding blijven vertrouwelijke stukken op het persoonlijke toestel achter (gebruik MAM/App Protection Policies).

## Controle achteraf

- Test met een proefaccount buiten een afgeschermd zaaksysteem of een gelabeld document ("Strikt Geheim") onzichtbaar is en niet via zoeken of deellinks geopend kan worden.
- Verifieer of een poging om een vertrouwelijk dossier naar een publieke cloudopslag of privé-mailadres te sturen direct wordt geblokkeerd en gelogd.
- Controleer of de blokkade op onbeheerde apparaten (Conditional Access) werkt voor zowel webmail, DMS als mobiele apps.
- Test het offboarding-proces: zijn alle actieve sessies, mobiele app-data en dossiertoegangen binnen 15 minuten volledig ingetrokken?
---
id: ontwerp-referentiearchitectuur-startup-scaleup-cloud
title: Cloud-native referentiearchitectuur voor een groeiende scale-up
category: ontwerp
subcategory: Cloudontwerp
description: Groeibestendige cloud-native architectuur zonder legacy-infrastructuur met Landing Zone, Infrastructure as Code, identiteitsbeheer en kostenbeheersing.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, DevOps, Security]
tags: [scale-up, startup, cloud-native, landing-zone, iac, finops, kubernetes, zero-trust, referentiearchitectuur, saas]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-referentiearchitectuur-thuiswerk-first, ontwerp-referentiearchitectuur-hybride-datacenter, ontwerp-remote-access-vpn-ztna]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een snelgroeiende startup of scale-up heeft geen last van oude on-premises servers, maar loopt het risico om door snelle ad-hoc groei onbeheersbare cloudkosten, zwakke beveiliging en een chaotische accountstructuur op te bouwen. Deze referentiearchitectuur biedt een schaalbare cloud-native basis (Landing Zone) waarmee een organisatie veilig kan doorgroeien van 15 naar 250+ medewerkers en internationale klanten kan bedienen.

## Ontwerpprincipes en afwegingen

De kern van een scale-up architectuur is "geen eigen ijzer, alles als code". Werkplekken zijn volledig cloud-beheerd (geen Active Directory-domeincontroller), en productieworkloads draaien op managed PaaS- of containerdiensten (zoals Azure Container Apps, AWS ECS/EKS of Cloud Run). Door vanaf het begin een multi-account/multi-subscription structuur en Infrastructure as Code (Terraform/Bicep) in te richten, voorkom je een kostbare herstructurering zodra enterprise-klanten om een ISO 27001- of SOC 2-certificering vragen.

| Architectuurpijler | Aanpak voor een scale-up | Waarom nu al inrichten | Risico bij uitstel |
| --- | --- | --- | --- |
| Cloud Landing Zone | Gescheiden accounts/subscriptions voor Prod, Staging, Dev en Security | Beperkt blast radius en scheidt facturatie en rechten | Ontwikkelaars met admin-rechten op productie-klantdata |
| Infrastructure as Code | Alles gedeployed via Terraform/OpenTofu + Git CI/CD pipelines | Herhaalbare omgevingen, peer review en audittrail | Handmatige click-ops configuraties die niemand meer durft aan te passen |
| Identiteit & SSO | Centrale IdP (Entra ID / Okta / Google) met SSO naar alle SaaS en cloud | Eén plek voor onboarding, MFA en directe offboarding | Vergeten accounts bij tientallen losse SaaS-tools |
| FinOps & observability | Verplichte tags (team, env, cost-center), budget-alerts en centrale telemetry | Houdt cloudkosten voorspelbaar tijdens snelle groei | Onverwachte rekening door vergeten testclusters of dataverkeer |

## Aanpak en sjabloon

Scheid vanaf dag één de corporate IT (werkplekken, e-mail, HR, finance) strikt van het productplatform (de SaaS-applicatie die klanten afnemen). Gebruik short-lived credentials (OIDC vanuit GitHub Actions/GitLab CI naar de cloud) in plaats van statische API-sleutels, en kies standaard voor managed databases en serverless componenten om operationele last op het kleine platformteam minimaal te houden.

```text safe
Referentiearchitectuur Cloud-Native Scale-up (Landing Zone sjabloon)
1. Organisatie- en accountstructuur (AWS Organizations / Azure Management Groups):
   - Management / Billing : Alleen facturatie en globale guardrails (geen workloads)
   - Security & Logging   : Centrale SIEM/audit-logs (write-only vanuit andere accounts)
   - Shared Services      : CI/CD-runners, container registry, DNS-zones
   - Workloads-Prod       : Productie-SaaS (strikte toegang, alleen via CI/CD)
   - Workloads-NonProd    : Dev en Staging (automatisch uitschakelen buiten werktijd)
2. Applicatie- en datalaag (voorkeur voor managed services):
   - Edge     : CDN + WAF + DDoS-bescherming + automatische TLS-certificaten
   - Compute  : Managed containers (ECS/AKS/Cloud Run) met autoscaling over 2+ AZ's
   - Data     : Managed PostgreSQL/SQL met automatische back-ups en point-in-time recovery
   - Secrets  : Cloud Secrets Manager / Key Vault (nooit secrets in Git of env-bestanden)
3. Corporate IT (100% SaaS & Cloud-beheerd):
   - Centrale IdP met SCIM-provisioning naar Slack, GitHub, Jira en cloud-console
   - Laptops (macOS/Windows) via Zero-Touch MDM (Jamf/Intune) + EDR
```

## Voorbeeld

Een Nederlandse FinTech scale-up (45 medewerkers, 3 ontwikkelteams) heeft net een Series A-investering opgehaald en wil haar SaaS-platform klaarmaken voor Europese banken en een SOC 2 Type II-audit.

```text output
Ontwerpuitwerking FinTech Scale-up (45 medewerkers, AWS/Azure):
- Accountstructuur : 5 gescheiden cloud-accounts onder centrale guardrails (SCP / Azure Policy)
- Deployments      : 100% via Terraform en GitHub Actions met OIDC (0 statische access keys)
- Toegang tot Prod : Geen permanente admin-rechten; ontwikkelaars gebruiken Just-In-Time (JIT)
                     read-only toegang met automatische goedkeuring in Slack en 2-uur limiet
- Beschikbaarheid  : Multi-AZ containerplatform + managed PostgreSQL (RPO < 5 min, RTO < 30 min)
- Kostenbeheer     : Verplichte tags (env, service, owner); Staging-omgeving schakelt tussen
                     20:00 en 07:00 automatisch terug (besparing: 38% op non-prod kosten)
- Corporate IT     : 100% cloud-only laptops via MDM, phishing-bestendige MFA (passkeys)
```

## Veelvoorkomende fouten

- **Alles in één cloud-account of subscription bouwen**: dev, test en productie delen dan netwerken, quotas en rechten, waardoor een testfout of gelekte sleutel direct productie raakt.
- **Te vroeg kiezen voor zelfbeheerde Kubernetes-clusters**: een klein team besteedt dan meer tijd aan cluster-upgrades en netwerkproblemen dan aan het eigen product, terwijl managed PaaS volstaat.
- **Statische cloud-sleutels opslaan in CI/CD-variabelen of lokale ontwikkelomgevingen**: gelekte langlevende keys zijn de meest voorkomende oorzaak van cloud-hacks en cryptomining.
- **Geen budget-alerts en kostenallocatie inrichten**: een foutieve autoscaling-regel of verkeerde logging-retentie kan binnen een weekend duizenden euro's kosten.

## Controle achteraf

- Controleer of geen enkele ontwikkelaar permanente schrijf- of admin-rechten heeft op de productieomgeving (alleen via CI/CD of tijdgebonden JIT-elevatie).
- Verifieer met een IaC-driftcheck of alle cloudresources daadwerkelijk in code staan en reproduceerbaar zijn.
- Test een geautomatiseerd database-herstel (point-in-time recovery) naar een geisoleerde testomgeving.
- Controleer of budget-alerts op 50%, 80% en 100% van de maandprognose actief zijn en bij het juiste team binnenkomen.
---
id: ontwerp-referentiearchitectuur-hybride-datacenter
title: Hybride referentiearchitectuur voor colocatie en public cloud
category: ontwerp
subcategory: Cloudontwerp
description: Architectuurontwerp voor het veilig en redundant koppelen van een eigen colocatie-datacenter aan een public cloud met netwerk-, identiteits- en dataintegratie.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, Netwerkontwerp, Datacenter]
tags: [hybride-cloud, colocatie, datacenter, expressroute, direct-connect, hub-and-spoke, bgp, referentiearchitectuur, latency, dr]
wp: [P2-K1-W1, P2-K2-W1]
related: [hybrid-cloud-netwerkontwerp-vpn-expressroute, ontwerp-security-zones-mgmt-dmz-productie-ot, ontwerp-referentiearchitectuur-hybride-ad-m365, ontwerp-referentiearchitectuur-gemeente-overheid]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel middelgrote en grote organisaties draaien een deel van hun kernapplicaties in een eigen colocatie-datacenter (vanwege legacy-software, lage latency, licentievoorwaarden of datasoevereiniteit) en plaatsen moderne applicaties, data-analytics en werkplekdiensten in de public cloud. Deze referentiearchitectuur beschrijft hoe je beide werelden veilig, schaalbaar en zonder enkelvoudige uitvalpunten (SPOF) met elkaar verbindt.

## Ontwerpprincipes en afwegingen

Het grootste risico in een hybride architectuur is "asymmetrische routing", onoverzichtelijke firewallregels en hoge datakosten (egress) door applicaties die voortdurend heen en weer praten tussen on-premises en cloud. Daarom hanteer je een heldere Hub-and-Spoke topologie, een niet-overlappend IP-adresplan (IPAM) en duidelijke plaatsingscriteria voor welke workload waar draait.

| Ontwerpaspect | Colocatie-datacenter (On-prem) | Public Cloud (Azure / AWS / GCP) | Hybride koppelingsprincipe |
| --- | --- | --- | --- |
| Connectiviteit | Redundante edge-routers (BGP) in 2 racks/feeds | Virtual Network Gateway / Transit Gateway | Private lijn (ExpressRoute/Direct Connect) + IPsec VPN als backup |
| Adressering & DNS | Bestaande RFC1918-ranges, interne DNS-servers | Nieuwe, niet-overlappende CIDR-blokken (/16) | Conditional forwarders / Private DNS Resolver in beide richtingen |
| Beveiliging & inspectie | Next-Gen Firewall HA-paar aan rand van colocatie | Cloud Firewall / NVA in centrale Hub-VNet | Oost-west en noord-zuid verkeer altijd inspecteren en loggen |
| Workload-plaatsing | Legacy-ERP, latency-gevoelige OT/file-clusters | Webportalen, SaaS-integraties, data-platform, DR | Houd applicatie en bijbehorende database altijd aan dezelfde kant |

## Aanpak en sjabloon

Reserveer eerst een schoon, samenhangend IP-blok voor de public cloud dat nergens botst met bestaande vestigingen of datacenters. Bouw vervolgens een centrale Connectivity Hub in de cloud en koppel die via twee fysiek gescheiden paden aan de colocatie. Synchroniseer identiteiten veilig (met MFA en phishing-bestendige beheeraccounts) en richt centrale monitoring (SIEM en infrastructuurmetrics) in over beide omgevingen heen.

```text safe
Hybride Referentiearchitectuur (Colocatie + Public Cloud sjabloon)
1. Netwerkkoppeling (geen SPOF):
   - Pad 1 (Primair)  : Private dedicated circuit (ExpressRoute / Direct Connect) via carrier A
   - Pad 2 (Secundair): Tweede private circuit via carrier B OF redundante IPsec VPN over internet
   - Routing          : Dynamische BGP-routing met automatische failover en route-filtering
   - IP-plan (IPAM)   : Colocatie = 10.10.0.0/16 | Kantoren = 10.20.0.0/16 | Cloud = 10.100.0.0/16
2. Cloud Hub-and-Spoke topologie:
   - Hub VNet/VPC     : Gateways, centrale firewall (NVA), Private DNS Resolver, Bastion
   - Spoke Prod       : Productieworkloads (geen direct internet, egress via Hub-firewall)
   - Spoke NonProd    : Test en Acceptatie (geisoleerd van Prod-spoke en colocatie-prod)
3. Identiteit, beheer en data:
   - Hybride identiteit (AD + Entra ID) met gescheiden Tier-0 admin-accounts
   - Centrale SIEM ontvangt logs uit zowel colocatie-firewalls als cloud-activiteiten
   - Egress-beperking: grote data-replicaties en back-ups binnen dezelfde regio houden
```

## Voorbeeld

Een Nederlandse financiele dienstverlener (400 medewerkers) draait haar kernadministratie op een VMware-cluster in een Tier-3 colocatie-datacenter in Amsterdam en bouwt klantportalen en data-analytics in Microsoft Azure (West Europe).

```text output
Ontwerpuitwerking Hybride Datacenter (Colocatie Amsterdam + Azure West Europe):
- Connectiviteit  : 1 Gbps ExpressRoute Local (georedundante peering in Amsterdam, < 3 ms latency)
                    Secundaire actief/actief IPsec VPN over zakelijke glasvezel als fallback
- Netwerkplan     : Colocatie 10.10.0.0/16 | Azure Hub 10.100.0.0/22 | Spokes 10.100.16.0/20
- DNS-resolutie   : Azure Private DNS Resolver gekoppeld met on-premises AD-DNS via conditional forwarding
- Beveiliging     : Al het verkeer tussen colocatie en Azure-spokes loopt via zowel de
                    colocatie-firewall als de Azure Firewall in de Hub (strikte poort-allowlist)
- Workload-keuze  : Klantportaal gebruikt asynchrone API-sync naar kernadministratie (geen chatty SQL over WAN)
- Back-up & DR    : Colocatie-backups gaan immutable naar Azure Blob (ZRS/GRS) in West/North Europe
```

## Veelvoorkomende fouten

- **Applicatie in de cloud plaatsen terwijl de database on-premises blijft staan**: door netwerklatency en hoge aantallen SQL-queries stort de performance in en lopen cloud-egresskosten snel op.
- **Overlappende IP-adressen meenemen naar de cloud**: hierdoor is complexe NAT nodig tussen datacenter en cloud, wat troubleshooting en logging enorm bemoeilijkt.
- **Alleen één ExpressRoute- of VPN-verbinding aanleggen zonder failover-pad**: bij onderhoud of een glasvezelbreuk bij de carrier zijn alle hybride applicaties direct onbereikbaar.
- **On-premises Active Directory-beheerders automatisch Global Admin maken in de cloud**: een hack in het datacenter geeft de aanvaller dan direct volledige controle over zowel de cloud als de cloud-backups.

## Controle achteraf

- Test een gecontroleerde BGP-failover door het primaire circuit te deactiveren en meet de omschakeltijd en pakketverlies richting kritieke applicaties.
- Controleer met traceroute en firewall-logs vanuit beide richtingen dat er geen asymmetrische routing optreedt.
- Verifieer dat DNS-resolutie van interne domeinen en Azure/AWS Private Endpoints vanuit zowel colocatie als cloud foutloos werkt.
- Controleer maandelijks de dataverkeer- en egress-rapportage om onverwachte datastromen tussen datacenter en cloud tijdig te signaleren.
---
id: ontwerp-referentiearchitectuur-thuiswerk-first
title: Referentiearchitectuur voor een volledig remote-first organisatie
category: ontwerp
subcategory: Architectuur
description: Zero Trust-referentiearchitectuur voor organisaties zonder centraal kantoornetwerk met cloud-beheerde werkplekken, ZTNA, SaaS-beveiliging en remote ondersteuning.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Modern Workplace, Security, Cloud]
tags: [remote-first, thuiswerken, zero-trust, ztna, modern-workplace, mdm, autopilot, saas, referentiearchitectuur, sase]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-remote-access-vpn-ztna, ontwerp-referentiearchitectuur-startup-scaleup-cloud, ontwerp-referentiearchitectuur-accountancy-juridisch]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een remote-first organisatie heeft geen centraal bedrijfsnetwerk of fysieke serverruimte meer: medewerkers werken vanuit huis, flexplekken of het buitenland op onvertrouwde thuis- en openbare wifi-netwerken. Deze referentiearchitectuur laat zien hoe je veiligheid, beheerbaarheid, onboarding en samenwerking volledig rondom identiteit, endpointbeheer en cloud-diensten ontwerpt.

## Ontwerpprincipes en afwegingen

Zonder kantoorperimeter vervalt de traditionele netwerkfirewall als belangrijkste verdedigingslinie. Elk thuisnetwerk wordt behandeld als potentieel onveilig (Zero Trust: *never trust, always verify*). De beveiliging verschuift naar vier pijlers: sterke phishing-bestendige identiteit, volledig cloud-beheerde endpoints met Zero-Touch uitrol, veilige internet- en applicatietoegang via SASE/ZTNA en geautomatiseerde SaaS-beveiliging.

| Architectuurpijler | Technische invulling | Wat het oplost voor remote-first | Belangrijke afweging |
| --- | --- | --- | --- |
| Zero-Touch werkplek | Windows Autopilot / Apple ABM + Intune/Jamf + EDR | Nieuwe medewerker ontvangt verzegelde laptop rechtstreeks thuis | Leverancier moet serienummers vooraf registreren in MDM |
| Identiteit & toegang | Centrale IdP, Passkeys/FIDO2, Conditional Access | Voorkomt accountovername vanaf onbekende locaties en IP-adressen | Noodprocedure (account recovery) goed inrichten bij verlies telefoon/sleutel |
| Connectiviteit (ZTNA/SSE) | Cloud-proxy / DNS-filtering / ZTNA-agent (geen centrale VPN-concentrator) | Beschermt tegen schadelijke links op thuiswifi en geeft app-toegang | Vermijd backhauling van al het internetverkeer (slecht voor Teams/Zoom) |
| Ondersteuning & logistiek | Remote support tool met gebruikersakkoord + depot-omruilservice | Snelle hulp bij defecte laptop zonder fysieke servicedesk | Reservevoorraad (5-10% voorgeconfigureerd) bij logistieke partner |

## Aanpak en sjabloon

Richt eerst de volledige levenscyclus van een medewerker digitaal in (Joiner-Mover-Leaver): HR-systeem triggert accountcreatie in de IdP, de hardwareleverancier verzendt een voorgeregistreerde laptop naar het huisadres en bij eerste login configureert het MDM-platform automatisch alle beveiligingsinstellingen, encryptie en apps. Bij uitdiensttreding wordt het apparaat direct op afstand geblokkeerd en gewist (remote wipe) en via een retourlabel opgehaald.

```text safe
Referentiearchitectuur Remote-First Organisatie (ontwerpsjabloon)
1. Identiteit en Zero Trust-toegang:
   - Centrale IdP (Entra ID / Okta) gekoppeld aan HR-systeem (automatische JML-flow)
   - Phishing-bestendige MFA (FIDO2 / Passkeys / Windows Hello) verplicht voor iedereen
   - Conditional Access: alleen compliant bedrijfsapparaten krijgen toegang tot bedrijfsdata
   - Geografische toegangscontrole (bijv. blokkeren hoog-risicolanden, reismelding voor werk in buitenland)
2. Endpoint-architectuur (geen lokaal AD):
   - 100% cloud-joined laptops (Windows Autopilot / macOS ABM) zonder lokale admin-rechten
   - Schijfversleuteling (BitLocker/FileVault) met recovery-key in MDM
   - EDR + geautomatiseerde OS- en browserpatching (binnen 7 dagen na release)
   - DNS-beveiliging / Secure Web Gateway (SSE) op de endpoint voor veilig internetten
3. Samenwerking, SaaS en databeveiliging:
   - Alle bestanden in cloud-samenwerkingsplatform (M365 / Google Workspace), geen VPN-fileshares
   - ZTNA-connector alleen voor specifieke interne of cloud-hosted ontwikkel/ERP-applicaties
   - Onafhankelijke cloud-to-cloud back-up van alle SaaS-data (mail, drives, chat, code)
```

## Voorbeeld

Een volledig remote werkend software- en adviesbureau met 95 medewerkers verspreid over Nederland, Belgie en Duitsland zegt het laatste gehuurde kantoor op en standaardiseert de volledige IT-architectuur op remote-first werken.

```text output
Ontwerpuitwerking Remote-First Bureau (95 medewerkers, 3 landen):
- Onboarding      : Leverancier verstuurt voorgeregistreerde MacBook/Windows-laptop naar huisadres
                    Medewerker logt in met Temporary Access Pass (TAP) -> laptop in 25 min gebruiksklaar
- Netwerkbeveiliging: Geen centrale VPN meer; cloud SSE-agent verzorgt DNS-filtering en ZTNA
                    Directe lokale uitbraak voor Teams/Zoom (optimale audio/videokwaliteit)
- Beveiligingsniveau: 100% schijfversleuteling, geen lokale admin (JIT-elevatie via MDM bij uitzondering)
                    Passkeys verplicht; sessieduur op onbeheerde browsers geblokkeerd
- Hardware-swap   : Logistieke partner houdt 6 reservelaptops op voorraad (next-business-day levering)
- Offboarding     : HR zet einddatum -> IdP trekt tokens in -> MDM voert remote lock & wipe uit
```

## Veelvoorkomende fouten

- **Medewerkers lokale administrator-rechten geven "omdat ze op afstand werken"**: dit vergroot de kans op malware en ongeautoriseerde software enorm; gebruik in plaats daarvan een bedrijfsportaal of tijdgebonden elevatie (EPM).
- **Alle thuiswerkverkeer via één traditionele VPN-concentrator tunnelen**: dit zorgt voor haperende videogesprekken, hoge latentie en een enkelvoudig uitvalpunt voor het hele bedrijf.
- **Geen helder proces hebben voor defecte hardware of een vergeten MFA-methode**: een thuiswerker met een kapotte laptop of nieuwe telefoon zit zonder goed depot- en verificatieproces dagenlang stil.
- **Vergeten dat thuisnetwerken gedeeld worden met IoT-apparaten en huisgenoten**: zonder endpoint-firewall (blokkeren van inkomend LAN-verkeer op de laptop) kan een besmet thuisapparaat de werklaptop scannen of aanvallen.

## Controle achteraf

- Test de volledige remote onboarding met een schone laptop op een willekeurig thuisnetwerk en meet of deze zonder tussenkomst van IT binnen 30 minuten compliant is.
- Verifieer vanaf een privé-laptop dat inloggen op bedrijfsmail, chat en bestanden volledig wordt geblokkeerd door Conditional Access.
- Controleer op een beheerde laptop of inkomend netwerkverkeer vanaf andere apparaten in hetzelfde thuisnetwerk door de host-firewall wordt geblokkeerd.
- Test het offboarding- en remote-wipe scenario op een testlaptop om te bevestigen dat actieve sessies en lokale data direct ontoegankelijk worden.
