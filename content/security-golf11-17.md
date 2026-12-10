---
id: iso-27002-2022-themas-attributen
title: ISO 27002:2022: de vier thema's en attributen van beheersmaatregelen
category: security
subcategory: governance en compliance
description: Hoe ISO 27002:2022 de beheersmaatregelen indeelt in vier thema's en hoe je met attributen selecties en overzichten maakt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ISO 27002, ISO 27001]
tags: [iso27002, beheersmaatregelen, attributen, governance, compliance]
wp: [P2-K2-W2]
status: general
source: ISO | https://www.iso.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een maatregel snel kunnen plaatsen in ISO 27002:2022 en attributen gebruiken om gerichte overzichten te maken. ISO 27001 bevat de eisen waarop je kunt certificeren; ISO 27002 geeft uitleg en richtlijnen bij de maatregelen.

## De vier thema's

De versie van 2022 telt 93 maatregelen. De vroegere veertien hoofdstukken zijn vervangen door vier thema's.

| Hoofdstuk | Thema | Aantal | Voorbeeld |
|---|---|---|---|
| 5 | Organisatorisch | 37 | 5.15 toegangsbeveiliging, 5.23 gebruik van clouddiensten |
| 6 | Mensgericht | 8 | 6.3 bewustwording en training |
| 7 | Fysiek | 14 | 7.4 monitoring van de fysieke beveiliging |
| 8 | Technologisch | 34 | 8.9 configuratiebeheer, 8.13 back-up, 8.15 logging |

Nieuw zijn onder meer dreigingsinformatie (5.7), wissen van informatie (8.10), datamaskering (8.11), voorkomen van datalekken (8.12), webfiltering (8.23) en veilig programmeren (8.28).

## De attributen

Elke maatregel heeft labels uit vijf groepen.

| Attribuut | Waarden |
|---|---|
| Type maatregel | Preventief, detectief, corrigerend |
| Eigenschap | Vertrouwelijkheid, integriteit, beschikbaarheid |
| Cybersecurityconcept | Identificeren, beschermen, detecteren, reageren, herstellen |
| Operationele capaciteit | Bijvoorbeeld assetbeheer of identiteits- en toegangsbeheer |
| Beveiligingsdomein | Governance en ecosysteem, bescherming, verdediging, weerbaarheid |

Attributen zijn een hulpmiddel en geen eis. Je mag ook eigen attributen toevoegen, zoals eigenaar of systeem.

## Zo gebruik je ze

1. Zet alle maatregelen in een spreadsheet met per attribuutgroep een kolom.
2. Voeg kolommen toe voor eigenaar, status en bewijs.
3. Filter op *detectief* om te zien wat je kunt opmerken als preventie faalt.
4. Filter op *herstellen* ter voorbereiding van een uitwijktest.
5. Bespreek lege plekken met de risico-eigenaar en leg de keuze vast in de verklaring van toepasselijkheid.

## Controle achteraf

1. Elke maatregel heeft een eigenaar en een status.
2. Verwijzingen naar nummers uit de versie van 2013 zijn omgezet.
3. Uitgesloten maatregelen hebben een onderbouwing.
4. Het overzicht sluit aan op de risicoanalyse en is geen losse afvinklijst.

---
id: cyber-resilience-act-eisen-producten
title: De Cyber Resilience Act: beveiligingseisen voor producten met digitale elementen
category: security
subcategory: governance en compliance
description: Wat de Europese Cyber Resilience Act van fabrikanten vraagt en welke vragen je daarom stelt bij de aanschaf van hard- en software.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Cyber Resilience Act, Inkoop]
tags: [cra, productbeveiliging, sbom, ce-markering, leveranciers]
wp: [P2-K2-W2, P2-K1-W1]
status: general
source: EUR-Lex | https://eur-lex.europa.eu/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten wat de Cyber Resilience Act (CRA, Verordening (EU) 2024/2847) van leveranciers vraagt en dit gebruiken bij aanschaf en beheer.

## Tijdlijn

| Datum | Wat geldt |
|---|---|
| 10 december 2024 | Verordening in werking getreden |
| 11 september 2026 | Meldplicht voor fabrikanten geldt |
| 11 december 2027 | Alle hoofdverplichtingen gelden |

## Wat valt eronder?

Hardware en software die in de EU op de markt komen en met een apparaat of netwerk verbonden kunnen worden, zoals routers, IoT-sensoren, besturingssystemen en applicaties. Losse SaaS valt er in beginsel niet onder, tenzij het gaat om externe gegevensverwerking die nodig is voor de werking van een product. Sommige sectoren, zoals medische hulpmiddelen en voertuigen, hebben eigen regels. Voor belangrijke en kritieke producten gelden zwaardere beoordelingen.

## Plichten van de fabrikant

- Veilig ontwerpen op basis van een risicobeoordeling, met veilige standaardinstellingen.
- Geen bekende uitbuitbare kwetsbaarheden bij het op de markt brengen.
- Beveiligingsupdates gedurende een ondersteuningsperiode van in beginsel minimaal vijf jaar, of korter als het product korter gebruikt wordt.
- Een softwarestuklijst (SBOM) bijhouden en kwetsbaarheden afhandelen.
- Actief misbruikte kwetsbaarheden en ernstige incidenten melden via het EU-meldplatform: een vroege waarschuwing binnen 24 uur en een melding binnen 72 uur.
- CE-markering die ook de cyberbeveiligingseisen dekt.

## Vragen bij aanschaf

| Vraag | Goed antwoord |
|---|---|
| Tot wanneer komen er beveiligingsupdates? | Een concrete einddatum |
| Waar meld ik een kwetsbaarheid? | Vast contactpunt en beleid |
| Zijn updates automatisch en controleerbaar? | Ondertekende updates, instelbaar |
| Is er een SBOM of inzicht in componenten? | Beschikbaar of op aanvraag |
| Welke accounts en poorten staan standaard aan? | Gedocumenteerd, geen gedeeld standaardwachtwoord |

Neem de einddatum van de ondersteuning op in je assetregister en plan vervanging ruim daarvoor. De CRA vervangt je eigen plichten niet: updates installeren en veilig configureren blijft jouw werk.

## Controle achteraf

1. Bij nieuwe aankopen staat de ondersteuningstermijn zwart op wit.
2. Je volgt de beveiligingsmeldingen van elke leverancier.
3. Apparaten zonder updates staan op een vervang- of isolatielijst.

---
id: dora-ict-risicobeheer-financiele-sector
title: DORA: ICT-risicobeheer en incidentmelding in de financiële sector
category: security
subcategory: governance en compliance
description: De vijf pijlers van DORA en de bijdrage van IT-beheer aan risicobeheer en het melden van ernstige ICT-incidenten.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [DORA, Incidentbeheer]
tags: [dora, financiele sector, incidentmelding, weerbaarheid, compliance]
wp: [P2-K2-W2, B1-K1-W2]
status: general
source: De Nederlandsche Bank | https://www.dnb.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat de Digital Operational Resilience Act (Verordening (EU) 2022/2554) van je werk vraagt bij een bank, verzekeraar, pensioenfonds of leverancier daarvan. DORA is van toepassing sinds 17 januari 2025. In Nederland houden DNB en AFM toezicht.

## De vijf pijlers

| Pijler | Wat jij ervan merkt |
|---|---|
| ICT-risicobeheer | Assetregister, toegangsbeheer, patchen, back-up en herstel |
| Incidentbeheer en melding | Elk incident registreren en classificeren |
| Testen van weerbaarheid | Scans, hersteltesten, en voor aangewezen instellingen dreigingsgestuurde penetratietests |
| Risico van ICT-derden | Informatieregister van contracten, exitplannen |
| Informatie-uitwisseling | Vrijwillig delen van dreigingsinformatie |

## Meldtermijnen bij een ernstig incident

| Rapport | Termijn |
|---|---|
| Eerste melding | Binnen 4 uur na classificatie als ernstig, uiterlijk 24 uur na kennisname |
| Tussentijds verslag | Binnen 72 uur na de eerste melding |
| Eindverslag | Binnen een maand na het (laatst bijgewerkte) tussentijdse verslag |

## Wat doe je als beheerder?

1. Leg bij het eerste signaal het tijdstip van waarneming vast.
2. Noteer in het ticket: geraakte diensten, aantal klanten of transacties, duur, locaties en gegevensverlies.
3. Escaleer direct naar de incidentmanager; de classificatie bepaalt of er gemeld wordt.
4. Bewaar logs en bewijs voordat je systemen herinstalleert.
5. Werk na herstel de oorzaakanalyse en verbeteracties bij.

Beoordeel niet zelf in stilte dat iets klein is: de criteria kijken ook naar klanten, reputatie en kritieke diensten.

## Controle achteraf

1. Het ticketsysteem heeft verplichte velden voor de classificatiecriteria.
2. Buiten kantoortijd is bekend wie mag classificeren en melden.
3. De meldprocedure is minstens eenmaal geoefend.
4. Kritieke functies zijn gekoppeld aan systemen en leveranciers.

---
id: essential-eight-maatregelen-uitgelegd
title: Essential Eight: acht basismaatregelen tegen veelvoorkomende aanvallen
category: security
subcategory: governance en compliance
description: De acht maatregelen van het Australische kader, de volwassenheidsniveaus en het gebruik als praktische checklist.
kind: reference
platform: Windows, Microsoft 365
difficulty: beginner
tech: [Essential Eight, Hardening]
tags: [essential eight, hardening, volwassenheid, checklist, ransomware]
wp: [P2-K2-W2]
status: general
source: Australian Signals Directorate | https://www.cyber.gov.au/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een korte lijst bepalen waar een omgeving kwetsbaar is. De Essential Eight is opgesteld door de Australian Signals Directorate en richt zich vooral op kantoor-IT met internetverbinding.

## De acht maatregelen

| Maatregel | Controlevraag | Voorbeeld |
|---|---|---|
| Applicatiebeheersing | Kan alleen goedgekeurde software draaien? | App Control for Business, AppLocker |
| Applicaties patchen | Worden browsers, Office en PDF-lezers snel bijgewerkt? | Intune, patchtool |
| Office-macro's beperken | Zijn macro's uit voor wie ze niet nodig heeft? | Groepsbeleid |
| Applicaties hardenen | Zijn overbodige functies uitgeschakeld? | Browserbeleid |
| Beheerrechten beperken | Hebben beheerders aparte accounts? | Geen mail met adminaccount |
| Besturingssystemen patchen | Draait alles op een ondersteunde versie? | Windows Update-ringen |
| Multifactorauthenticatie | Is MFA verplicht, liefst phishingbestendig? | FIDO2, passkeys |
| Regelmatige back-ups | Is herstel getest en zijn back-ups beschermd? | Onveranderbare opslag |

## Volwassenheidsniveaus

| Niveau | Betekenis in het kort |
|---|---|
| 0 | Duidelijke zwakke plekken aanwezig |
| 1 | Bestand tegen aanvallers met algemeen beschikbare middelen |
| 2 | Bestand tegen aanvallers die meer moeite doen en gerichter werken |
| 3 | Bestand tegen meer aangepaste, minder voorspelbare aanvallers |

De exacte eisen en patchtermijnen per niveau staan in het actuele maturity model. Het advies is om eerst alle acht op hetzelfde niveau te brengen voordat je doorgroeit.

## Gebruik als checklist

1. Kies een doelniveau op basis van risico.
2. Beoordeel per maatregel de huidige stand met bewijs, zoals een rapport of export van beleid.
3. Noteer uitzonderingen met eigenaar en einddatum.
4. Pak de laagste score eerst aan.
5. Herhaal de meting bijvoorbeeld elk halfjaar.

Het kader dekt niet alles: netwerksegmentatie, logging, awareness en incidentrespons regel je apart.

## Controle achteraf

1. Elke maatregel heeft een score met onderbouwing.
2. Een herstel uit back-up is werkelijk uitgevoerd.
3. Een niet-goedgekeurd programma wordt op een testapparaat echt geblokkeerd.
4. Er is een actielijst met data en eigenaren.

---
id: purview-ediscovery-intern-onderzoek
title: eDiscovery-zoekopdrachten in Microsoft Purview bij een intern onderzoek
category: security
subcategory: microsoft 365
description: Zorgvuldig mail en bestanden doorzoeken, veiligstellen en exporteren met de juiste rollen en een controleerbare vastlegging.
kind: procedure
platform: Microsoft 365
difficulty: gevorderd
tech: [Microsoft Purview, eDiscovery]
tags: [ediscovery, intern onderzoek, hold, export, avg]
wp: [P2-K2-W2, B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gegevens voor een intern onderzoek vinden en bewaren zonder meer in te zien dan nodig, en later kunnen aantonen wat er is gedaan.

## Vooraf regelen

- Schriftelijke opdracht met doel, personen, periode en opdrachtgever.
- Toetsing door juridische zaken en privacyfunctionaris; kijk ook naar het gedragsreglement en de rol van de ondernemingsraad.
- Een uitvoerder die zelf niet betrokken is.

## Rollen

Wijs in de Purview-portal onder de rolgroepen de rolgroep **eDiscovery Manager** toe. Daarbinnen ziet een *eDiscovery Manager* alleen de eigen cases; een *eDiscovery Administrator* kan bij alle cases. Geef rechten tijdelijk. Globale beheerder zijn geeft niet vanzelf toegang tot eDiscovery.

## Stappen

1. Open de Microsoft Purview-portal en ga naar **eDiscovery**.
2. Maak een case met een neutrale naam en het zaaknummer.
3. Voeg een **hold** toe op de relevante postvakken, OneDrive of sites als gegevens niet mogen verdwijnen.
4. Maak een zoekopdracht met alleen die gegevensbronnen.
5. Beperk met een query, bijvoorbeeld:

```text
(from:j.devries@contoso.nl OR to:j.devries@contoso.nl) AND "project Delta" AND sent>=2026-09-01 AND sent<=2026-10-31
```

6. Bekijk eerst de statistieken en een steekproef, en scherp de query aan.
7. Exporteer alleen het benodigde en sla het op in een afgeschermde locatie.

De datumvoorwaarde `sent` geldt voor mail; zoek je bestanden, gebruik dan een datumvoorwaarde op wijziging of aanmaak.

## Vastleggen

| Wat | Voorbeeld |
|---|---|
| Opdracht en toestemming | Verwijzing naar het document |
| Zoekopdracht | Bronnen, exacte query, tijdstip |
| Resultaat | Aantal items en niet-geïndexeerde items |
| Export | Bestandsnaam, SHA-256-hash, ontvanger |

```powershell
Get-FileHash -Algorithm SHA256 -Path .\export.zip
```

## Controle achteraf

1. Holds zijn na afsluiting bewust verwijderd of verlengd.
2. Tijdelijke rollen zijn ingetrokken.
3. Exports zijn volgens afspraak bewaard of vernietigd.
4. De auditlog en je logboek komen overeen.

---
id: ot-beveiliging-purdue-model-basis
title: OT-beveiliging: verschillen met IT en het Purdue-model
category: security
subcategory: netwerkbeveiliging
description: Waarom industriële systemen andere beveiligingsprioriteiten hebben en welke regels je hanteert bij het scheiden en beheren van IT en OT.
kind: concept
platform: Industriële omgevingen
difficulty: gemiddeld
tech: [OT, ICS, Segmentatie]
tags: [ot-beveiliging, ics, purdue, idmz, iec 62443]
wp: [P2-K2-W2, B1-K1-W3]
status: general
source: NIST | https://www.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat je gewone IT-gewoonten ongetoetst toepast op operationele technologie (OT): systemen die machines, pompen, deuren of klimaat aansturen. Een fout kan stilstand of gevaar voor mensen geven.

## Andere prioriteiten

| Onderwerp | IT | OT |
|---|---|---|
| Eerste zorg | Vertrouwelijkheid van gegevens | Veiligheid van mensen en beschikbaarheid |
| Levensduur | Enkele jaren | Vaak tientallen jaren |
| Patchen | Maandelijks | In onderhoudsvensters, na goedkeuring van de leverancier |
| Herstarten | Meestal gewoon | Kan het proces stilleggen |
| Scannen | Actief scannen is normaal | Kan apparaten laten vastlopen |
| Protocollen | Vaak versleuteld | Vaak zonder authenticatie, zoals klassiek Modbus/TCP (poort 502) |

## Zones volgens Purdue

| Zone | Niveaus | Inhoud |
|---|---|---|
| IT | 4 en 5 | Kantoor, ERP, internet |
| Industriële DMZ | 3,5 | Jumphost, updateserver, datakopie |
| OT | 0 tot en met 3 | Sensoren, PLC's, HMI, productiebeheer |

## Regels voor de scheiding

- Geen directe sessies tussen IT en OT: beide kanten verbinden met de DMZ.
- Firewalls staan standaard op weigeren; leg per regel bron, doel, poort en eigenaar vast.
- Leveranciers komen binnen via de jumphost, met MFA, op aanvraag en met logging.
- Geen rechtstreekse internettoegang voor PLC's en HMI's.
- OT krijgt eigen accounts; neem niet blind het kantoordomein over.

## Veilig aan de slag

1. Inventariseer passief, bijvoorbeeld via een SPAN-poort of tap.
2. Maak met de procesverantwoordelijke een tekening van de verkeersstromen.
3. Voer firewallregels eerst in met alleen logging van wat geweigerd zou worden.
4. Handhaaf pas in een afgesproken venster met terugvalplan.
5. Bewaar offline kopieën van PLC-programma's en configuraties.

Is patchen niet mogelijk, beperk dan de bereikbaarheid en bewaak het verkeer.

## Controle achteraf

1. Vanaf een kantoorwerkplek is een PLC niet bereikbaar.
2. Het productieproces werkt na de wijziging aantoonbaar normaal.
3. Externe toegang staat uit wanneer niemand werkt.
4. Herstel van een PLC-programma is beschreven en beproefd.

---
id: rfid-toegangspassen-klonen-risico
title: RFID-toegangspassen: kloonrisico's en veiligere kaarttypen
category: security
subcategory: fysieke beveiliging
description: Waarom oudere toegangspassen te kopiëren zijn, welke kaarttypen veiliger zijn en hoe je een overstap voorbereidt.
kind: concept
platform: Toegangscontrolesystemen
difficulty: gemiddeld
tech: [RFID, NFC, OSDP]
tags: [rfid, toegangspas, mifare, klonen, toegangscontrole]
wp: [P2-K2-W2]
status: general
source: NXP | https://www.nxp.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het risico van de gebruikte passen kunnen inschatten en een veiliger alternatief adviseren.

## Waarom kopiëren kan

- **125 kHz-passen** (zoals EM4100 en klassieke HID Prox) zenden een vast nummer uit zonder cryptografie. Elke geschikte lezer kan het opvangen en op een andere tag zetten.
- **MIFARE Classic** (13,56 MHz) gebruikt het eigen algoritme Crypto1, dat al jaren gebroken is. Sleutels en inhoud zijn met goedkope hulpmiddelen te achterhalen.
- **Alleen het UID uitlezen** is ook zwak: leest het systeem uitsluitend het kaartnummer, dan helpt een moderne kaart nauwelijks.

## Kaarttypen vergeleken

| Type | Beveiliging | Advies |
|---|---|---|
| 125 kHz-proximity | Geen | Vervangen |
| MIFARE Classic | Gebroken | Vervangen |
| MIFARE DESFire EV2 of EV3 | AES en wederzijdse authenticatie | Geschikt, mits goed ingericht |
| HID Seos | Moderne cryptografie | Geschikt |
| Telefoonpas | Afhankelijk van platform en leverancier | Beoordeel sleutelbeheer en intrekken |

## Ook de keten telt

De verbinding tussen lezer en controller is vaak **Wiegand**, zonder versleuteling. **OSDP met Secure Channel** beschermt die verbinding; zet wel unieke sleutels in en geen standaardsleutel. Hang de controller aan de beveiligde kant van de deur.

## Overstappen

1. Vraag de leverancier welk kaarttype en welke gegevens de lezers werkelijk gebruiken.
2. Controleer of de lezers de nieuwe technologie ondersteunen.
3. Kies eigen sleutelbeheer en leg vast wie de sleutels bezit.
4. Migreer in fasen, te beginnen bij serverruimte en andere kritieke deuren.
5. Schakel daarna de oude technologie op de lezers **uit**; anders blijft een kopie van een oude pas werken.

Tot die tijd: combineer pas met pincode bij gevoelige ruimtes, blokkeer verloren passen direct en controleer vreemde tijdstippen in de toegangslog.

## Controle achteraf

1. Een oude testpas opent na de migratie geen enkele deur.
2. Verloren en ongebruikte passen zijn geblokkeerd.
3. Er is geen pas die alleen op UID wordt toegelaten.
4. Test met kopieën alleen na schriftelijke toestemming.

---
id: camerabewaking-kantoor-avg-beveiliging
title: Camerabewaking op kantoor: beveiliging van het systeem en AVG-regels
category: security
subcategory: fysieke beveiliging
description: IP-camera's en recorders afschermen en de regels voor doel, bewaartermijn, informatieplicht en toegang toepassen.
kind: procedure
platform: IP-camera's en NVR
difficulty: gemiddeld
tech: [NVR, VLAN, Firewall]
tags: [camerabewaking, avg, nvr, bewaartermijn, ip-camera]
wp: [P2-K2-W2, B1-K1-W3]
status: general
source: Autoriteit Persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een camerasysteem dat niet zelf een lek wordt en dat past binnen de AVG.

## Eerst de juridische basis

- Leg doel en gerechtvaardigd belang vast, en waarom een minder ingrijpend middel niet volstaat.
- Beoordeel of een DPIA nodig is.
- Bij camera's die personeel kunnen volgen heeft de ondernemingsraad in beginsel instemmingsrecht.
- Informeer bezoekers en medewerkers met zichtbare borden en een toelichting (wie, waarom, hoe lang, rechten).
- Richt camera's niet op toiletten of kleedruimtes en zo min mogelijk op werkplekken of de openbare weg.
- Richtlijn voor bewaren: maximaal vier weken, korter als dat kan. Beelden van een incident mag je bewaren tot het is afgehandeld.

## Techniek afschermen

1. Zet camera's en recorder in een eigen VLAN.
2. Sta alleen noodzakelijk verkeer toe:

| Van | Naar | Doel |
|---|---|---|
| Recorder | Camera's | Videostream, bijvoorbeeld RTSP (554) |
| Camera's en recorder | Interne NTP-server | Juiste tijd |
| Beheerwerkplek | Recorder | HTTPS |
| Camera-VLAN | Internet | Blokkeren |

3. Geef elk apparaat een uniek wachtwoord (`<wachtwoord>` uit de kluis).
4. Werk firmware bij; schakel UPnP, Telnet en ongebruikte clouddiensten uit.
5. Publiceer de recorder niet met port forwarding; gebruik VPN.
6. Plaats de recorder in een afgesloten ruimte.

## Toegang tot beelden

Werk met persoonlijke accounts en gescheiden rechten voor live kijken, terugkijken en exporteren. Noteer elke export: wie, wanneer, welk fragment, waarom en aan wie.

## Controle achteraf

Controleer vanaf een gewone werkplek of de camera dicht zit; verwacht `TcpTestSucceeded : False`.

```powershell
Test-NetConnection -ComputerName <camera-ip> -Port 554
```

1. De oudste opname is niet ouder dan de ingestelde termijn.
2. De tijd op camera's en recorder klopt.
3. Oud-medewerkers hebben geen account meer.

---
id: purview-gevoeligheidslabels-toepassen
title: Gevoeligheidslabels in Microsoft Purview: documenten en mail classificeren en beschermen
category: security
subcategory: microsoft 365
description: Gevoeligheidslabels aanmaken, voorzien van markering en versleuteling, publiceren naar gebruikers en testen.
kind: procedure
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Purview, PowerShell]
tags: [gevoeligheidslabels, classificatie, versleuteling, publiceren, purview]
wp: [P2-K2-W2, B1-K1-W3]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een kleine set labels uitrollen waarmee gebruikers mail en documenten classificeren, met bescherming die met het bestand meereist. Controleer vooraf of de licenties dit toestaan.

## Ontwerp

| Label | Markering | Versleuteling |
|---|---|---|
| Openbaar | Geen | Nee |
| Intern | Voettekst | Nee |
| Vertrouwelijk | Koptekst en voettekst | Ja, alleen medewerkers |

De volgorde bepaalt de prioriteit: het gevoeligste label staat het laagst in de lijst en heeft de hoogste prioriteit.

## Aanmaken

1. Open de Purview-portal en ga naar **Information Protection** en dan de gevoeligheidslabels.
2. Maak een label met een naam en een uitleg die een gebruiker begrijpt.
3. Kies het bereik: bestanden en e-mail.
4. Stel zo nodig inhoudsmarkering in.
5. Stel bij Vertrouwelijk versleuteling in: wie krijgt welke rechten en of toegang verloopt. Neem een groep op die altijd kan herstellen, of regel dit via de supergebruikersfunctie.

## Publiceren

1. Publiceer de labels met een labelbeleid, eerst naar een pilotgroep.
2. Kies een standaardlabel en eis een motivering bij verlagen.
3. Reken op wachttijd: zichtbaarheid kan tot ongeveer een dag duren.

Om versleutelde Office-bestanden in SharePoint en OneDrive te kunnen verwerken, schakel je dit in met SharePoint Online PowerShell:

```powershell
Set-SPOTenant -EnableAIPIntegration $true
```

## Controleren met PowerShell

```powershell
Connect-IPPSSession
Get-Label | Format-Table DisplayName, Priority
Get-LabelPolicy | Format-List Name, Labels
```

## Testen

| Test | Verwacht |
|---|---|
| Intern document opslaan | Voettekst zichtbaar |
| Vertrouwelijk bestand naar privéadres | Ontvanger kan niet openen |
| Collega opent in de browser | Bewerken werkt |
| Label verlagen | Motivering gevraagd |

## Controle achteraf

1. Pilotgebruikers zien precies de bedoelde labels.
2. Een herstelaccount of groep kan beschermde inhoud openen.
3. Mobiele apps en externe partners zijn getest.
4. De servicedesk weet wat te doen bij toegang geweigerd.

---
id: wachtwoordbeveiligde-office-pdf-bestanden-waarde
title: Wachtwoordbeveiligde Office- en PDF-bestanden: wat de beveiliging echt waard is
category: security
subcategory: cryptografie
description: Het verschil tussen openwachtwoord, bewerkingsbeperking en versleuteling, en hoe je beveiligde bestanden veilig deelt.
kind: concept
platform: Windows, Microsoft Office, PDF
difficulty: beginner
tech: [Microsoft Office, qpdf]
tags: [pdf, office, versleuteling, wachtwoord, veilig delen]
wp: [B1-K1-W2, P2-K2-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker eerlijk kunnen vertellen welke instelling inhoud echt geheim houdt en welke alleen ongewenste bewerkingen ontmoedigt.

## Wat doet wat?

| Instelling | Versleutelt de inhoud? | Waarde |
|---|---|---|
| Office: versleutelen met wachtwoord | Ja, AES in moderne formaten | Sterk bij een sterk wachtwoord |
| Excel: blad of werkmapstructuur beveiligen | Nee | Voorkomt vergissingen |
| Word: bewerken beperken | Nee | Geen geheimhouding |
| PDF: openwachtwoord | Ja | Sterk met AES-256 en sterk wachtwoord |
| PDF: rechtenwachtwoord (afdrukken, kopiëren) | Zonder openwachtwoord feitelijk niet beschermd | Software kan de beperking negeren |
| Oude formaten zoals .doc en .xls | Soms zwakke versleuteling | Niet voor gevoelige gegevens |

## Instellen

Office: **Bestand** > **Info** > **Document beveiligen** (in Excel **Werkmap beveiligen**) > **Versleutelen met wachtwoord**.

PDF met qpdf, in AES-256:

```bash
qpdf --encrypt "<openwachtwoord>" "<beheerwachtwoord>" 256 -- invoer.pdf beveiligd.pdf
qpdf --password="<openwachtwoord>" --show-encryption beveiligd.pdf
```

Wachtwoorden op de opdrachtregel kunnen in de geschiedenis of proceslijst terechtkomen; doe dit niet op een gedeeld systeem.

## Grenzen

- Wie het bestand heeft, kan onbeperkt en offline wachtwoorden proberen. Er is geen vergrendeling.
- Je kunt toegang niet intrekken, en een ontvanger kan de inhoud kopiëren.
- Bestandsnaam en omvang blijven zichtbaar.
- Een vergeten wachtwoord is meestal niet te herstellen.

## Veilig delen

1. Gebruik liefst een deellink met aanmelding en vervaldatum, of een gevoeligheidslabel.
2. Moet het met wachtwoord, gebruik dan een lange willekeurige wachtwoordzin, uniek per ontvanger.
3. Stuur het wachtwoord via een ander kanaal, bijvoorbeeld telefonisch of met een eenmalige link uit een wachtwoordmanager.
4. Zet het nooit in dezelfde mail of een vervolgmail naar hetzelfde postvak.

## Controle achteraf

1. Sluit het bestand en open het opnieuw: er wordt om het wachtwoord gevraagd.
2. De onbeveiligde kopie is niet meegestuurd.
3. Het wachtwoord staat veilig in de kluis als de organisatie het bestand later nodig heeft.
