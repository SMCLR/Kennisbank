---
id: ontwerp-it-strategie-vertalen-naar-architectuur
title: IT-strategie vertalen naar architectuurprincipes en roadmap
category: ontwerp
subcategory: Architectuur
description: Gestructureerde aanpak om bedrijfsdoelen te vertalen naar meetbare IT-strategie, toetsbare architectuurprincipes en een gefaseerde uitvoeringsroadmap.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Strategie]
tags: [it-strategie, architectuurprincipes, roadmap, bedrijfsdoelen, enterprise-architectuur, besluitvorming, prioritering, portfolio]
wp: [P2-K1-W1, B1-K3-W1]
related: [adviesrapport-structuur-technisch-advies, ontwerp-it-governance-cobit-rolverdeling, ontwerp-architectuur-volwassenheidsmodel-meten, ontwerp-stakeholder-conflict-architectuurkeuze]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel IT-projecten starten vanuit losse incidenten of leveranciersaanbiedingen in plaats van vanuit de organisatiedoelen. Het gevolg is een versnipperd applicatielandschap met hoge beheerlast en tegenstrijdige keuzes. Door de bedrijfsstrategie systematisch te vertalen naar een IT-strategie, bindende architectuurprincipes en een uitvoeringsroadmap krijgt elke technische investering een duidelijke koers en toetsbare meerwaarde.

## Ontwerpprincipes en afwegingen

Een effectieve vertaalslag werkt van hoog naar laag in vier samenhangende lagen: bedrijfsdoelen (wat wil de organisatie bereiken), IT-strategie (welke digitale vermogens zijn nodig), architectuurprincipes (welke spelregels gelden bij elk ontwerp) en de uitvoeringsroadmap (in welke volgorde en met welk budget bouwen we dit op). Een goed architectuurprincipe bevat altijd een stelling, een onderbouwing (rationale) en concrete consequenties voor projecten en beheer.

| Vertaallaag | Kernvraag | Typische horizon | Concreet resultaat |
| --- | --- | --- | --- |
| Bedrijfsdoelen | Waar groeit, bespaart of voldoet de organisatie aan? | 3 tot 5 jaar | Meetbare KPI's op omzet, kwaliteit of compliance |
| IT-strategie | Welke digitale capabilities ondersteunen die doelen? | 2 tot 3 jaar | Doelarchitectuur en investeringsthema's |
| Architectuurprincipes | Welke richtinggevende regels sturen elk deelontwerp? | 2 tot 4 jaar | 8 tot 12 bindende principes met afwijkingsprocedure |
| Uitvoeringsroadmap | Welke projecten leveren per kwartaal waarde op? | 12 tot 24 maanden | Geprioriteerde backlog met afhankelijkheden en budget |

## Aanpak en sjabloon

Start met het ophalen van de drie tot vijf belangrijkste organisatiedoelen bij directie en afdelingshoofden. Koppel aan elk doel maximaal twee digitale capabilities (bijvoorbeeld mobiel werken, datagedreven sturing of ketenkoppeling). Formuleer daarna maximaal tien scherpe architectuurprincipes: principes die geen enkele keuze uitsluiten zijn te vaag. Werk tot slot een roadmap uit in logische golven: eerst fundament (identiteit, netwerk, security), daarna standaardisatie en pas als laatste innovatie.

```text safe
Sjabloon vertaalketen strategie naar roadmap
1. Bedrijfsdoel:
   - Doelstelling : [concrete bedrijfsdoelstelling + streefwaarde]
   - Eigenaar     : [directielid / proceseigenaar]

2. IT-strategie en capability:
   - Benodigde capability : [bijv. plaats- en tijdonafhankelijk samenwerken]
   - Huidige kloof        : [knelpunt in huidige infrastructuur of applicaties]

3. Architectuurprincipe (per principe invullen):
   - Stelling     : [bijv. "SaaS-tenzij voor ondersteunende bedrijfsprocessen"]
   - Onderbouwing : [waarom dit bijdraagt aan strategie en beheersbaarheid]
   - Consequentie : [wat dit vereist van inkoop, beheer en projecten]
   - Afwijking    : [alleen na schriftelijk besluit van Architectuurboard]

4. Roadmap-blok (per kwartaal / halfjaar):
   - Initiatief   : [projectnaam]
   - Afhankelijk  : [voorafgaande bouwsteen]
   - Budget/FTE   : [raming eenmalig + structureel]
   - Succescriterium : [meetbare oplevering]
```

## Voorbeeld

Een regionale Nederlandse VVT-zorginstelling (1.200 medewerkers) wil binnen twee jaar 20 procent minder administratietijd voor wijkverpleegkundigen realiseren en voldoen aan NEN 7510 en de NIS2-zorgplicht. De IT-architect vertaalt dit naar een samenhangende strategie en roadmap.

```text output
Bedrijfsdoel: 20% minder registratietijd in de wijk en aantoonbare informatiebeveiliging
IT-strategie: Mobiele werkplek met eenmalige aanmelding en gestandaardiseerde zorgkoppelingen

Kernprincipes:
- P1: Identiteit is de nieuwe perimeter (Entra ID + phishing-bestendige MFA voor elke app)
- P2: Geen maatwerkkoppelingen als een open zorgstandaard (HL7 FHIR / Koppeltaal) bestaat
- P3: SaaS-tenzij met verplichte dataverwerking binnen de EER en vastgelegde exitstrategie

Roadmap (18 maanden):
- Q1-Q2 Fundament     : Centrale IAM + SSO op ECD en roosterpakket (EUR 65.000)
- Q3    Standaardisatie: MDM-beheer voor 850 tablets + uitfaseren 4 losse formulierenapps
- Q4    Beveiliging   : 24/7 MDR-monitoring en jaarlijkse uitwijktest kritieke zorgketen
- Q5-Q6 Innovatie     : Spraakgestuurde verslaglegging gekoppeld via standaard-API aan ECD
```

## Veelvoorkomende fouten

- **Te abstracte principes schrijven**: een stelling als "IT moet veilig en betrouwbaar zijn" helpt bij geen enkele ontwerpkeuze omdat niemand daar tegen is.
- **De roadmap loskoppelen van beheercapaciteit**: ambitieuze projecten plannen zonder rekening te houden met de beschikbare uren van het beheerteam leidt tot half opgeleverde systemen.
- **Geen afwijkingsprocedure vastleggen**: zonder formele uitzonderingsroute worden principes in de praktijk stilzwijgend genegeerd zodra een project tijdsdruk ervaart.
- **Strategie eenmalig opstellen en in een la leggen**: bedrijfsdoelen en wetgeving veranderen elk jaar; een niet-onderhouden roadmap verliest binnen zes maanden draagvlak.

## Controle achteraf

- Controleer of elk project op de roadmap aantoonbaar te herleiden is tot minimaal een bedrijfsdoel en geen enkel architectuurprincipe ongedocumenteerd schendt.
- Toets elk architectuurprincipe op scherpheid: dwingt het principe in echte ontwerpsituaties een duidelijke keuze tussen alternatieven af?
- Verifieer dat voor elk roadmap-initiatief zowel eenmalige projectkosten als structurele beheerkosten en een verantwoordelijke eigenaar zijn opgenomen.
- Plan een halfjaarlijkse herijking met directie en IT-leiding om voortgang, afhankelijkheden en nieuwe risico's bij te sturen.
---
id: ontwerp-shadow-ai-beleid-veilig-alternatief
title: Shadow AI-beleid en veilige bedrijfsarchitectuur ontwerpen
category: ontwerp
subcategory: Securityarchitectuur
description: Richtlijnen en referentiearchitectuur om ongecontroleerd gebruik van generatieve AI (Shadow AI) terug te dringen met helder beleid en een veilig bedrijfsalternatief.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Governance]
tags: [shadow-ai, generatieve-ai, ai-beleid, datalekpreventie, dlp, avg, privacy, llm-gateway]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-schaduw-it-beheersen-saas-beleid, ontwerp-it-governance-cobit-rolverdeling, ontwerp-technische-documentatie-doelgroepen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers gebruiken steeds vaker publieke AI-chatbots, vertaaldiensten en notuleertools om sneller te werken. Zonder duidelijke kaders belanden klantgegevens, broncode, medische dossiers of vertrouwelijke offertes in gratis consumentendiensten die prompts gebruiken voor modeltraining. Een puur verbod werkt averechts en drijft gebruik ondergronds. Met een combinatie van helder AI-gebruiksbeleid, technische vangnetten en een gebruiksvriendelijk bedrijfsalternatief blijft productiviteitswinst behouden zonder datalekken of AVG-overtredingen.

## Ontwerpprincipes en afwegingen

De kern van een houdbaar Shadow AI-ontwerp is de balans tussen faciliteren en begrenzen. Medewerkers stappen pas over naar een goedgekeurde AI-dienst als deze laagdrempelig beschikbaar is binnen hun dagelijkse werkomgeving. Tegelijkertijd moet de dataclassificatie eenduidig bepalen welke informatie wel en niet in een taalmodel mag worden ingevoerd, ondersteund door technische maatregelen op identiteits-, netwerk- en eindpuntlaag.

| Dataclassificatie | Publieke gratis AI | Zakelijke AI-omgeving (geen training) | Eigen / geïsoleerd model (EU-tenant) |
| --- | --- | --- | --- |
| Openbaar (website, vacatures) | Toegestaan met broncontrole | Toegestaan | Toegestaan |
| Intern (beleid, werkinstructies) | Verboden | Toegestaan met SSO en logging | Toegestaan |
| Vertrouwelijk (klantdata, contracten) | Verboden | Alleen met verwerkersovereenkomst en EU-opslag | Voorkeursoplossing |
| Zeer vertrouwelijk (BSN, zorgdata, geheimen) | Verboden | Verboden tenzij expliciet vrijgegeven na DPIA | Alleen na DPIA en DLP-filtering |

## Aanpak en sjabloon

Breng eerst in kaart welke AI-diensten nu al worden gebruikt via proxy-logs, DNS-statistieken of CASB-detectie. Richt vervolgens een goedgekeurde zakelijke AI-werkruimte in met Single Sign-On, contractuele opt-out voor modeltraining en gegevensverwerking binnen de EER. Koppel dit aan een kort, begrijpelijk gebruiksbeleid van maximaal twee pagina's en activeer geleidelijk browser-DLP en waarschuwingsschermen (coaching) voordat je onveilige consumententools blokkeert.

```text safe
Ontwerpsjabloon Shadow AI-aanpak (4 pijlers)
1. Goedgekeurd alternatief:
   - Dienst           : [bijv. zakelijke LLM-omgeving via Azure OpenAI EU of M365 Copilot]
   - Contractgarantie : Geen training op bedrijfsdata, EER-dataverwerking, DPIA uitgevoerd
   - Toegang          : Via centrale SSO + MFA, gelogd zonder volledige prompt-inhoud tenzij vereist

2. Dataclassificatie & gebruiksregels:
   - Verboden invoer  : Persoonsgegevens (AVG), wachtwoorden, API-keys, ongepubliceerde cijfers
   - Verplichte check : Menselijke controle op juistheid en bronnen voor extern gebruik
   - Transparantie    : Aangeven wanneer AI substantieel is ingezet bij klantproducten

3. Technische beheersmaatregelen:
   - Detectie         : CASB / webproxy-rapportage op top-50 generatieve AI-domeinen
   - Preventie        : DLP-regels op kopieren/plakken van BSN, IBAN en vertrouwelijke labels
   - Afhandeling      : Eerst 30 dagen waarschuwingsbanner met link naar veilige tool, daarna blokkade

4. Adoptie & governance:
   - Training         : Korte praktijkworkshop prompten en privacy (30 min per team)
   - Aanvraagproces   : Fast-track beoordeling (binnen 10 werkdagen) voor nieuwe AI-tools
```

## Voorbeeld

Een Nederlands ingenieurs- en adviesbureau (180 medewerkers) ontdekt via firewall- en DNS-rapportages dat 95 medewerkers wekelijks gratis publieke AI-tools gebruiken voor het samenvatten van aanbestedingsdocumenten en het schrijven van Python-scripts. De IT-architect ontwerpt een veilige invoering in acht weken.

```text output
Nulmeting (week 1-2):
- 14 verschillende publieke AI-diensten gedetecteerd (tekst, transcriptie, code)
- Grootste risico: uploaden van vertrouwelijke klantbestekken en vergunningsteksten

Gekozen architectuur (week 3-5):
- Zakelijke AI-chat via eigen EU-tenant (SSO via Entra ID, zero-data-retention)
- Goedgekeurde AI-codeassistent voor 35 engineers met uitgeschakelde telemetrie
- Browser-DLP ingesteld op waarschuwen bij uploaden van documenten met label "Vertrouwelijk"

Uitrol en resultaat (week 6-8):
- 165 van 180 medewerkers afgerond op e-learning "Veilig werken met AI"
- Publieke gratis AI-chatbots na 30 dagen overgangsperiode omgezet naar blokkade met doorverwijzing
- Shadow AI-verkeer daalt met 88%; medewerkers behouden 3 tot 4 uur tijdwinst per week
```

## Veelvoorkomende fouten

- **Direct alles blokkeren zonder alternatief**: medewerkers wijken dan uit naar hun privetelefoon of thuisnetwerk, waardoor elk zicht op datastromen verdwijnt.
- **Alleen focussen op een bekende chatbot**: Shadow AI zit net zo vaak in gratis transcriptie-bots voor vergaderingen, PDF-samenvatters en browserextensies.
- **Vergeten dat AI-output fouten en bias kan bevatten**: zonder menselijke reviewplicht kunnen verzonnen wetsartikelen of onveilige code direct in productie belanden.
- **Geen snelle toetsingsroute voor nieuwe AI-functies**: als een beoordeling drie maanden duurt, kopen teams zelf met een creditcard een abonnement.

## Controle achteraf

- Controleer of de verwerkersovereenkomst en instellingen van de goedgekeurde AI-dienst expliciet uitsluiten dat prompts en bestanden worden gebruikt voor modeltraining.
- Verifieer met een testbestand met fictieve persoonsgegevens (zoals een test-BSN) of de DLP-waarschuwing of blokkade op ongeautoriseerde AI-sites daadwerkelijk werkt.
- Toets of medewerkers binnen twee klikken de goedgekeurde bedrijfs-AI kunnen bereiken en weten waar ze een nieuwe AI-tool kunnen aanvragen.
- Evalueer per kwartaal de proxy- en CASB-rapportages om nieuwe opkomende AI-diensten tijdig te classificeren.
---
id: ontwerp-digitale-weerbaarheid-oefenkalender
title: Meerjarige oefenkalender voor digitale weerbaarheid ontwerpen
category: ontwerp
subcategory: Continuiteit
description: Gestructureerd ontwerp voor een meerjarige oefenkalender die cybercrisisoefeningen, back-uphersteltests en technische uitwijktests planmatig combineert.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit, Security]
tags: [digitale-weerbaarheid, oefenkalender, cybercrisis, uitwijktest, backup-herstel, tabletop, nis2, continuiteit]
wp: [P2-K2-W1, B1-K2-W2]
related: [ontwerp-ketenafhankelijkheden-derden-risico, service-eigenaarschap-raci-matrix, ontwerp-it-governance-cobit-rolverdeling]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een disaster recovery plan of incidentresponsplan dat alleen op papier bestaat, faalt vrijwel altijd onder echte tijdsdruk. Back-ups blijken onvolledig, contactlijsten zijn verouderd of het crisisteam weet niet wie de beslissing mag nemen om systemen af te schakelen. Met een meerjarige oefenkalender wordt digitale weerbaarheid een voorspelbaar, terugkerend proces dat zowel technische herstelcapaciteit als bestuurlijke besluitvorming aantoonbaar op niveau houdt.

## Ontwerpprincipes en afwegingen

Goed oefenen bouwt op van klein en veilig naar realistisch en integraal. Niet elke oefening vereist een volledige productie-uitwijk; door verschillende oefenvormen slim over het jaar te spreiden, blijven de kosten en verstoringen laag terwijl de leeropbrengst hoog is. Belangrijk is om naast het eigen IT-team ook directie, communicatie, juridische zaken en kritieke leveranciers te betrekken.

| Oefenvorm | Doelgroep | Frequentie | Focus en opbrengst |
| --- | --- | --- | --- |
| Technische hersteltest | Systeem- en applicatiebeheerders | Maandelijks / per kwartaal | Aantonen dat back-ups integriteit hebben en binnen RTO herstellen |
| Tabletop-oefening | Crisisteam, directie, CISO, communicatie | Halfjaarlijks | Besluitvorming, meldplichten (AVG/NIS2) en rolverdeling onder druk |
| Functionele uitwijktest | IT-beheer + kerngebruikers | Jaarlijks | Daadwerkelijke failover van kritieke keten naar uitwijk- of cloudlocatie |
| Ketenoefening met derden | Eigen organisatie + MSP / SaaS-leverancier | Jaarlijks / tweejaarlijks | Afstemming escalatiepaden, SLA's en communicatie bij ketenincident |

## Aanpak en sjabloon

Koppel de oefenkalender aan de risicobeoordeling en de kroonjuwelen van de organisatie. Plan per jaar minimaal vier technische hersteltests, twee tabletop-scenario's en een uitgebreide uitwijk- of ketenoefening. Spreek vooraf heldere stopcriteria af voor live tests zodat de reguliere bedrijfsvoering niet onbedoeld geraakt wordt. Leg elke oefening vast in een kort evaluatieverslag met maximaal vijf concrete verbeteracties die binnen 60 dagen worden gesloten.

```text safe
Sjabloon meerjarige oefenkalender (cyclus 2 jaar)
Jaar 1 - Basis op orde en kritieke ketens:
- Q1: Back-uphersteltest domeincontroller + kerndatabase in geisoleerde testomgeving
- Q2: Tabletop ransomware-aanval (directie, IT, communicatie, FG) + toets meldplicht
- Q3: Technische uitwijktest primaire applicatieketen (meting werkelijke RTO en RPO)
- Q4: Communicatie- en belboomtest buiten kantoortijden (out-of-band kanaal)

Jaar 2 - Verdieping en ketenafhankelijkheid:
- Q1: Hersteltest SaaS-data (bijv. Microsoft 365 / ERP) uit onafhankelijke back-up
- Q2: Gezamenlijke tabletop met externe MSP over leverancierscompromittering
- Q3: Volledige failback-oefening (terugschakelen van uitwijk naar productie)
- Q4: Onaangekondigde detectie- en triage-oefening (SOC/MDR responstijd meten)

Verplichte oplevering per oefening:
- Doel en scenario        : [1 zin]
- Gemeten RTO / RPO       : [streefwaarde vs. werkelijk behaald]
- Top-5 verbeterpunten    : [actie, eigenaar, deadline]
```

## Voorbeeld

Een middelgrote Nederlandse gemeente (65.000 inwoners, 480 medewerkers) moet aantoonbaar voldoen aan de BIO en voorbereid zijn op de Cyberbeveiligingswet (NIS2). De gemeentelijk CISO en infrastructuurarchitect richten een jaarlijkse oefencyclus in rond de kritieke processen Burgerzaken, Sociaal Domein en Crisiscommunicatie.

```text output
Oefenjaar 2026 - Gemeente Voorbeeldstad:
- Maart (Hersteltest):
  Herstel Burgerzaken-database uit immutable back-up in sandbox.
  Resultaat: RPO 1 uur gehaald; RTO 5u20m (streefwaarde 4u00m -> script aangepast).
- Juni (Tabletop Directie & Burgemeester):
  Scenario: Versleuteling centrale bestanden na gecompromitteerd beheeraccount.
  Bevinding: Out-of-band communicatielijst op papier ontbrak bij locoburgemeester.
- September (Ketenoefening):
  Uitval dataverbinding naar externe hostingpartner.
  Bevinding: Escalatie bij leverancier duurde 45 min door verouderde contactpersoon.
- November (Evaluatie):
  11 van 12 verbeteracties afgesloten; rapportage aangeboden aan college en auditcommissie.
```

## Veelvoorkomende fouten

- **Alleen testen of een back-upjob groen staat**: een succesvolle back-upmelding garandeert niet dat een volledig systeem of database daadwerkelijk bruikbaar opstart.
- **Dezelfde bekende beheerder altijd laten oefenen**: als die ene specialist met vakantie is tijdens een echte crisis, blijkt de documentatie onvoldoende voor collega's.
- **Geen opvolging geven aan verbeterpunten**: dezelfde fouten bij drie opeenvolgende oefeningen ondermijnen het draagvlak bij directie en deelnemers.
- **Vergeten om terugschakelen (failback) te oefenen**: uitwijken lukt vaak nog wel, maar data veilig en zonder verlies terugbrengen naar de hoofdlocatie veroorzaakt in de praktijk de meeste fouten.

## Controle achteraf

- Controleer of de oefenkalender is vastgesteld door het management en of de benodigde uren zijn geborgd in de jaarplanning van zowel IT als de betrokken afdelingen.
- Verifieer dat voor elke uitgevoerde oefening de gemeten RTO en RPO zijn vergeleken met de afgesproken herstelnormen uit de Business Impact Analyse.
- Toets of out-of-band communicatiemiddelen (zoals een aparte berichtendienst of papieren contactlijst) tijdens de oefening echt zijn gebruikt zonder afhankelijkheid van het reguliere bedrijfsnetwerk.
- Controleer na 60 dagen of alle vastgestelde verbeteracties aantoonbaar zijn doorgevoerd in procedures, scripts of configuraties.
---
id: ontwerp-open-standaarden-interoperabiliteit
title: Open standaarden en interoperabiliteit borgen in IT-ontwerpen
category: ontwerp
subcategory: Architectuur
description: Praktische aanpak om open standaarden, Pas-toe-of-leg-uit en duurzame interoperabiliteit structureel op te nemen in IT-ontwerpen en inkooptrajecten.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Interoperabiliteit, Governance]
tags: [open-standaarden, interoperabiliteit, pas-toe-of-leg-uit, vendor-lock-in, api, gegevensuitwisseling, aanbesteding, architectuur]
wp: [P2-K1-W1, P2-K1-W2]
related: [leveranciers-exitstrategie-vendor-lock-in, ontwerp-leveranciersafhankelijkheid-risicoscore, ontwerp-it-strategie-vertalen-naar-architectuur]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties raken vaak ongemerkt opgesloten bij een leverancier doordat applicaties werken met gesloten bestandsformaten, propriëtaire koppelingen of eigen authenticatieprotocollen. Het koppelen van nieuwe systemen wordt daardoor duur en foutgevoelig, en overstappen wordt vrijwel onmogelijk. Door open standaarden en interoperabiliteit vooraf als harde ontwerpeisen op te nemen, blijven gegevens duurzaam uitwisselbaar en behoudt de organisatie regie over het eigen IT-landschap.

## Ontwerpprincipes en afwegingen

Interoperabiliteit speelt op vier niveaus: technisch (protocollen en netwerk), syntactisch (gegevensformaten zoals JSON of XML), semantisch (eenduidige betekenis van velden, zoals een studentnummer of adres) en organisatorisch (afspraken over gebruik en beheer). Voor de Nederlandse publieke sector geldt bovendien de lijst met verplichte open standaarden van Forum Standaardisatie volgens het principe "Pas toe of leg uit". Ook voor commerciële organisaties is dit een waardevol toetsingskader om vendor lock-in te voorkomen.

| Domein | Voorkeurs open standaarden | Risico bij gesloten alternatief |
| --- | --- | --- |
| Identiteit en toegang | OpenID Connect (OIDC), SAML 2.0, SCIM 2.0 | Losse wachtwoorden per app, geen automatische uitdiensttreding |
| Koppelingen en API's | REST / OpenAPI 3, JSON, OAuth 2.0 | Dure maatwerkconnectors en breekbare punt-tot-puntkoppelingen |
| E-mail en domeinbeveiliging | SPF, DKIM, DMARC, DNSSEC, STARTTLS/DANE | Verhoogde kans op phishing, spoofing en bezorgproblemen |
| Documenten en data-export | ODF, PDF/A, CSV (RFC 4180), SQL/Parquet | Data blijft vastzitten in leveranciersspecifiek formaat bij exit |

## Aanpak en sjabloon

Neem open standaarden op in het Programma van Eisen (PvE) voordat offertes worden uitgevraagd. Maak onderscheid tussen knock-out eisen (bijvoorbeeld ondersteuning voor OIDC/SAML en volledige data-export in een open formaat) en wensen. Wanneer een leverancier een verplichte standaard niet ondersteunt, pas je het "Pas toe of leg uit"-principe strikt toe: leg schriftelijk vast waarom wordt afgeweken, wat het risico is, welke tijdelijke compensatie geldt en wanneer de standaard alsnog wordt ingevoerd.

```text safe
Sjabloon toetsing open standaarden (Pas-toe-of-leg-uit)
Project / Applicatie : [naam systeem]
Beoordeeld door      : [architect / adviseur]

1. Checklist verplichte standaarden:
   [ ] Authenticatie  : OIDC of SAML 2.0 zonder meerprijs voor enterprise-SSO
   [ ] Provisioning   : SCIM 2.0 voor geautomatiseerd gebruikersbeheer
   [ ] API-koppeling  : Gedocumenteerde REST API (OpenAPI) met OAuth 2.0
   [ ] Data-export    : Volledige export inclusief metadata in JSON/CSV/PDF-A
   [ ] Transport/Mail : TLS 1.2/1.3, DKIM/DMARC-ondersteuning bij uitgaande mail

2. Afwijkingsverklaring (alleen invullen bij "Leg uit"):
   - Niet-ondersteunde standaard : [naam standaard]
   - Reden van afwijking         : [bijv. ontbreekt in marktstandaard pakket]
   - Risico & impact             : [bijv. handmatig accountbeheer, hogere foutkans]
   - Compenserende maatregel     : [bijv. periodieke kwartaalcontrole accounts]
   - Einddatum / roadmap         : [datum waarop leverancier standaard oplevert]
```

## Voorbeeld

Een Nederlandse mbo-onderwijsinstelling (12.000 studenten, 950 medewerkers) besteedt een nieuw stage- en praktijkvolgsysteem aan. In het verleden kostte elke koppeling met het studentinformatiesysteem tienduizenden euro's aan maatwerk. De architect stelt een verplicht interoperabiliteitskader op.

```text output
Toetsing aanbesteding Stagevolgsysteem (3 inschrijvers):
- Leverancier A: Ondersteunt SAML 2.0, SCIM 2.0, OOAPI (Open Onderwijs API) en JSON-export.
  Score open standaarden: 100% conform.
- Leverancier B: Ondersteunt SAML 2.0 alleen in duurste licentie; export enkel via losse PDF's.
  Score open standaarden: Afgewezen op knock-out eis data-portabiliteit.
- Leverancier C: Ondersteunt OIDC en REST API, maar geen SCIM 2.0 (gepland Q4 volgend jaar).
  Beoordeling: Alleen toelaatbaar met "Leg uit"-clausule en contractuele opleverdatum.

Besluit: Gunning aan Leverancier A.
Resultaat: Koppeling met studentinformatiesysteem in 3 dagen gerealiseerd zonder maatwerk.
```

## Veelvoorkomende fouten

- **Open standaarden pas bespreken na gunning**: zodra het contract getekend is, rekent de leverancier hoge meerwerkprijzen voor SSO, API-toegang of data-export.
- **Alleen naar techniek kijken en semantiek vergeten**: twee systemen die beide JSON spreken, kunnen alsnog niet samenwerken als het ene systeem "status=1" gebruikt en het andere "actief".
- **"SSO-tax" over het hoofd zien**: sommige SaaS-leveranciers ondersteunen SAML of OIDC formeel wel, maar alleen in een drie keer zo duur Enterprise-abonnement.
- **Afwijkingen zonder einddatum goedkeuren**: een tijdelijke "Leg uit"-uitzondering wordt zonder herzieningsdatum een blijvend architectuurlek.

## Controle achteraf

- Controleer of alle verplichte open standaarden expliciet als contractuele eis zijn opgenomen in de aanbesteding of leveranciersovereenkomst.
- Test tijdens de acceptatiefase daadwerkelijk een volledige data-export en een koppeling via de gedocumenteerde open API in plaats van alleen op de brochure van de leverancier te vertrouwen.
- Verifieer dat eventuele "Leg uit"-afwijkingen zijn geregistreerd in het architectuurregister met eigenaar en vervaldatum.
- Controleer of externe mail- en webdiensten voldoen aan actuele transport- en domeinstandaarden via een onafhankelijke controle (zoals internet.nl).
---
id: ontwerp-stakeholder-conflict-architectuurkeuze
title: Stakeholderconflicten oplossen bij architectuurkeuzes
category: ontwerp
subcategory: Governance en advies
description: Gestructureerde werkwijze om tegenstrijdige belangen rond kosten, snelheid, veiligheid en gebruiksgemak transparant af te wegen en vast te leggen in architectuurbesluiten.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Advies]
tags: [stakeholders, conflictbemiddeling, architectuurkeuze, trade-off, wegingscriteria, adr, besluitvorming, advies]
wp: [P2-K1-W1, B1-K3-W1]
related: [stakeholderanalyse-it-project, ontwerp-technisch-advies-alternatieven-afwegen, presentatie-oplossing-niet-technische-klant, adviesrapport-structuur-technisch-advies]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij vrijwel elk middelgroot of groot IT-ontwerp botsen belangen. De financiële directie wil lage kosten, de operatie wil snel live, de CISO eist strikte beveiliging en eindgebruikers willen maximaal gemak. Als een architect kiest zonder deze spanning expliciet te maken, ontstaat weerstand, vertraging of schaduw-IT. Met een gestructureerde trade-off-aanpak verschuift het gesprek van meningen naar transparante, gedragen besluitvorming.

## Ontwerpprincipes en afwegingen

Een stakeholderconflict is zelden persoonlijk; het komt voort uit verschillende verantwoordelijkheden en KPI's. De rol van de architect is niet om iedereen zijn zin te geven, maar om de gevolgen van elke optie zichtbaar te maken en het juiste beslisorgaan te laten kiezen. Leg eerst de niet-onderhandelbare kaders vast (zoals wetgeving en minimale securitybaseline) en weeg pas daarna de flexibele ontwerpvariabelen tegen elkaar af.

| Belangenconflict | Typische voorstanders | Onderliggende waarde | Oplossingsrichting in ontwerp |
| --- | --- | --- | --- |
| Kosten vs. Beschikbaarheid | Finance vs. Operatie | Budgetbeheersing vs. continuiteit | Tiering: alleen kritieke keten hoogbeschikbaar (HA) ontwerpen |
| Snelheid vs. Kwaliteit/Beheer | Projectleider vs. Beheerteam | Time-to-market vs. lage beheerlast | Gefaseerde livegang (MVP) met verplichte hardening-sprint |
| Veiligheid vs. Gebruiksgemak | CISO vs. Eindgebruikers | Risicoreductie vs. productiviteit | Risicogebaseerde toegang (SSO + FIDO2/Windows Hello i.p.v. vaak wachtwoord typen) |
| Maatwerk vs. Standaardisatie | Vakafdeling vs. IT-architect | Specifieke werkwijze vs. lage TCO | 80/20-regel: standaardproces volgen, alleen echt onderscheidend proces aanpassen |

## Aanpak en sjabloon

Doorloop vier vaste stappen zodra een conflict dreigt. Ten eerste: vertaal standpunten naar onderliggende eisen ("wij willen geen MFA" wordt "wij verliezen te veel tijd bij het wisselen van werkplek"). Ten tweede: stel maximaal drie realistische ontwerpopties op, inclusief een hybride middenweg. Ten derde: scoor de opties samen met de stakeholders op vooraf gewogen criteria. Ten vierde: leg het uiteindelijke besluit inclusief de geaccepteerde nadelen vast in een Architecture Decision Record (ADR).

```text safe
Sjabloon Trade-off & Architecture Decision Record (ADR)
ADR-nummer & titel : ADR-014 [korte naam keuze]
Status             : Voorgesteld / Goedgekeurd / Vervangen
Beslisser(s)       : [naam rol, bijv. IT-stuurgroep]

1. Context en spanningsveld:
   - Betrokken stakeholders : [Finance, CISO, Operatie, Beheer]
   - Niet-onderhandelbaar   : [bijv. AVG, NIS2, max budget EUR X]
   - Kernconflict           : [welke twee waarden botsen]

2. Gewogen opties (schaal 1-5):
   - Criterium A (weging 35%): Beveiliging & compliance
   - Criterium B (weging 25%): Totale kosten (3 jaar TCO)
   - Criterium C (weging 25%): Gebruiksgemak & adoptie
   - Criterium D (weging 15%): Realisatiesnelheid

3. Besluit en geaccepteerde consequenties:
   - Gekozen optie          : [Optie X]
   - Waarom niet de rest    : [korte onderbouwing]
   - Geaccepteerd restrisico: [wat we bewust accepteren + eigenaar]
   - Evaluatiemoment        : [datum over 6 maanden]
```

## Voorbeeld

Een Nederlands MKB-productie- en logistiekbedrijf (320 medewerkers) vervangt de gedeelde terminals op de magazijnvloer. De CISO eist persoonlijke accounts met MFA op elke terminal. De magazijnmanager vreest 15 minuten productiviteitsverlies per medewerker per dienst. Finance wil geen extra kosten voor dure smartphones voor 140 magazijnmedewerkers.

```text output
Afgewogen opties (ADR-019 Toegang magazijnterminals):
- Optie 1: Gedeelde accounts zonder MFA
  -> Afgewezen: schendt niet-onderhandelbare audit- en herleidbaarheidseis.
- Optie 2: Persoonlijke accounts + bedrijfs-smartphone met authenticator-app
  -> Kosten 3 jaar: EUR 78.000 | Gebruiksgemak: 2/5 | Beveiliging: 4/5
- Optie 3: Persoonlijke NFC/FIDO2-badge op bestaande personeelspas + snelle sessiewissel
  -> Kosten 3 jaar: EUR 19.500 | Gebruiksgemak: 5/5 | Beveiliging: 5/5

Besluit stuurgroep: Optie 3 (NFC/FIDO2-badge).
Resultaat: Inlogtijd daalt naar 3 seconden, volledige persoonlijke logging behaald en EUR 58.500 bespaard ten opzichte van smartphones.
```

## Veelvoorkomende fouten

- **Technisch jargon gebruiken in een belangenconflict**: praten over protocollen en architectuurlagen terwijl bestuurders zoeken naar kosten, risico en doorlooptijd vergroot de afstand.
- **De gewichten pas aanpassen na het scoren**: criteria en wegingen achteraf bijsturen om een favoriete oplossing te laten winnen vernietigt het vertrouwen in de architect.
- **Een compromis kiezen dat niemand helpt**: twee onverenigbare opties halverwege mengen leidt soms tot hoge kosten zonder dat de veiligheid of snelheid echt verbetert.
- **Het besluit niet schriftelijk vastleggen**: zes maanden later ontstaat exact dezelfde discussie opnieuw zodra er een nieuwe manager of projectleider aantreedt.

## Controle achteraf

- Controleer of alle sleutelstakeholders hun onderliggende belangen herkennen in de probleemstelling voordat de keuze wordt voorgelegd.
- Verifieer dat de niet-onderhandelbare randvoorwaarden (wetgeving, security-baseline, budgetplafond) vooraf expliciet zijn gescheiden van de afweegbare wensen.
- Controleer of de goedgekeurde ADR is opgeslagen in het centrale architectuurregister inclusief de naam van de beslisser en eventueel geaccepteerde restrisico's.
- Toets tijdens een korte evaluatie na livegang of de voorspelde effecten op kosten, snelheid of gebruiksgemak in de praktijk uitkomen.
---
id: ontwerp-leveranciersafhankelijkheid-risicoscore
title: Leveranciersafhankelijkheid en concentratierisico scoren
category: ontwerp
subcategory: Governance en advies
description: Praktisch scoringsmodel om leveranciersafhankelijkheid en concentratierisico over SaaS-, IaaS- en beheerpartners objectief te meten en te mitigeren.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Continuiteit]
tags: [leveranciersrisico, concentratierisico, saas, iaas, vendor-lock-in, risicoscore, ketenrisico, exitstrategie]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-ketenafhankelijkheden-derden-risico, leveranciers-exitstrategie-vendor-lock-in, ontwerp-open-standaarden-interoperabiliteit]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne organisaties leunen zwaar op een klein aantal cloudproviders, SaaS-leveranciers en Managed Service Providers (MSP's). Vaak stapelen afhankelijkheden zich ongemerkt op: identiteit, e-mail, bestanden, back-ups en monitoring blijken allemaal bij dezelfde aanbieder of op hetzelfde onderliggende cloudplatform te draaien. Met een objectieve risicoscore voor leveranciersafhankelijkheid en concentratierisico wordt zichtbaar waar een enkele storing, faillissement of prijsverhoging de hele organisatie kan stilleggen.

## Ontwerpprincipes en afwegingen

Leveranciersrisico bestaat uit twee dimensies: de **kritikaliteit** van de dienst voor de bedrijfsvoering en de **vervangbaarheid** van de leverancier (hoeveel tijd, geld en dataverlies kost een overstap). Daarnaast speelt **concentratierisico**: als vier verschillende SaaS-applicaties allemaal op dezelfde hyperscaler of via dezelfde MSP worden beheerd, heb je toch een Single Point of Failure in de keten (ook wel vierdepartijrisico genoemd).

| Risicofactor | Lage score (1 punt) | Gemiddelde score (3 punten) | Hoge score (5 punten) |
| --- | --- | --- | --- |
| Bedrijfskritikaliteit | Uitval > 1 week acceptabel | Uitval 1 tot 3 dagen hinderlijk | Uitval > 4 uur legt kernproces stil |
| Vervangbaarheid / Exitduur | Overstap < 1 maand, open export | Overstap 3 tot 6 maanden | Overstap > 12 maanden of gesloten data |
| Concentratie (aantal functies) | 1 ondersteunende functie | 2 tot 3 bedrijfsfuncties | Kern-IAM + data + back-up bij 1 partij |
| Onderliggende keten (4th party) | Onafhankelijke infrastructuur | Gedeeld datacenter / cloudregio | Zelfde onderliggende cloud/MSP als rest |

## Aanpak en sjabloon

Inventariseer alle directe IT-leveranciers (SaaS, IaaS, netwerk, MSP) en vraag expliciet naar hun belangrijkste subverwerkers en hostingregio's. Scoor elke leverancier op de vier dimensies (totaalscore 4 tot 20 punten). Definieer vervolgens harde drempelwaarden: bij een score van 15 of hoger is een geteste exitstrategie, onafhankelijke back-up of tweede uitwijkpartner verplicht.

```text safe
Sjabloon leveranciers- en concentratiescore (max 20 punten)
Leverancier        : [naam partij]
Type dienst        : [SaaS / IaaS / MSP / Connectiviteit]
Onderliggende host : [subverwerker + regio, bijv. Azure West Europe]

Scoreberekening (1 = laag, 3 = midden, 5 = hoog):
- Bedrijfskritikaliteit (1-5) : [score]
- Vervangbaarheid/Exit  (1-5) : [score]
- Concentratie functies (1-5) : [score]
- Ketenoverlap 4th-party(1-5) : [score]
Totaalscore (4-20)            : [som]

Maatregelklasse:
-  4 -  9 punten (Laag)   : Standaard contractbeheer en jaarlijkse review
- 10 - 14 punten (Midden) : Vastgelegde data-exportprocedure en SLA-monitoring
- 15 - 20 punten (Hoog)   : Verplichte exitstrategie, onafhankelijke back-up (andere cloud),
                            directie-acceptatie en periodieke ketenoefening
```

## Voorbeeld

Een Nederlandse gehandicaptenzorginstelling (900 medewerkers) beoordeelt haar belangrijkste IT-partners in het kader van continuiteitsbeheer en NIS2-ketenzorgplicht. De architect brengt zowel de directe leveranciers als de onderliggende afhankelijkheden in kaart.

```text output
Leveranciersrisico-overzicht (top 3):
1. Leverancier A (SaaS-ECD, gehost op Azure EU):
   Kritikaliteit: 5 | Exit: 5 | Concentratie: 3 | Ketenoverlap: 3 -> Totaal: 16 (HOOG)
   Mitigatie: Contractuele exit-clausule + nachtelijke onafhankelijke export naar eigen omgeving.

2. Leverancier B (Microsoft 365 + Entra ID + Intune):
   Kritikaliteit: 5 | Exit: 4 | Concentratie: 5 | Ketenoverlap: 4 -> Totaal: 18 (HOOG)
   Mitigatie: Onafhankelijke cloud-to-cloud back-up bij andere aanbieder (buiten Azure) + break-glass plan.

3. Leverancier C (Externe MSP voor netwerk, werkplek en SOC):
   Kritikaliteit: 4 | Exit: 3 | Concentratie: 4 | Ketenoverlap: 3 -> Totaal: 14 (MIDDEN)
   Mitigatie: Eigen beheerdocumentatie in eigen tenant houden + jaarlijkse overdrachtsproef.
```

## Veelvoorkomende fouten

- **Alleen de directe contractpartner bekijken**: drie losse SaaS-leveranciers lijken gespreid risico, maar blijken soms alle drie afhankelijk van hetzelfde kleine datacenter of dezelfde identiteitsdienst.
- **Back-ups bij dezelfde provider bewaren**: als een cloudaccount wordt geblokkeerd door een factuurgeschil, aanval of storing, zijn zowel productie als back-up onbereikbaar.
- **De risicoscore eenmalig bij inkoop berekenen**: door extra modules en koppelingen groeit een onschuldig hulpmiddel binnen drie jaar vaak uit tot een bedrijfskritieke afhankelijkheid.
- **Geen eigenaarschap voor de exitstrategie beleggen**: zonder contractuele afspraken over dataformaat, medewerkingsplicht en tarieven bij beeindiging is de exit op papier onuitvoerbaar.

## Controle achteraf

- Controleer of alle bedrijfskritieke SaaS-, IaaS- en MSP-leveranciers in het register staan inclusief hun primaire subverwerkers en dataverwerkingslocatie.
- Verifieer dat voor elke leverancier met risicoscore 15 of hoger een actuele, getoetste exitstrategie en onafhankelijke back-up aanwezig zijn.
- Toets of beheerrechten, domeinnamen en documentatie juridisch en technisch op naam van de eigen organisatie staan en niet exclusief bij de MSP.
- Plan een jaarlijkse herberekening van de concentratiescore tijdens de begrotings- of contractverlengingscyclus.
---
id: ontwerp-technische-documentatie-doelgroepen
title: Technische documentatie op maat ontwerpen per doelgroep
category: ontwerp
subcategory: Documentatie
description: Ontwerpkader om technische documentatie gestructureerd op te splitsen naar de informatiebehoefte van directie, eindgebruikers, servicedesk en specialisten.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Documentatie, Beheer]
tags: [documentatie, doelgroepen, directie, eindgebruikers, servicedesk, beheerders, overdracht, kennisbeheer]
wp: [B1-K2-W1, P2-K1-W2]
related: [documentatiestandaarden-naamgeving-versie-review, presentatie-oplossing-niet-technische-klant, adviesrapport-structuur-technisch-advies]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel IT-projecten wordt een enkel dik technisch document van tachtig pagina's opgeleverd. De directie leest het niet omdat het vol vakjargon staat, eindgebruikers kunnen er geen praktische stappen in vinden, de servicedesk mist snelle storingsprocedures en specialisten missen exacte configuratiedetails. Door documentatie bewust per doelgroep te ontwerpen, wordt kennis daadwerkelijk gebruikt, daalt het aantal supporttickets en verloopt de overdracht naar beheer soepel.

## Ontwerpprincipes en afwegingen

Goede documentatie volgt het principe "een bron van waarheid, meerdere weergaven". Dat betekent dat kerngegevens (zoals architectuurkeuzes, IP-plannen of supportcontacten) op een vaste plek worden bijgehouden, terwijl elk document exact aansluit op het doel en kennisniveau van de lezer. Korter en scanbaar wint het vrijwel altijd van lang en volledig.

| Doelgroep | Hoofdvraag van de lezer | Gewenst format en lengte | Taalgebruik en detailniveau |
| --- | --- | --- | --- |
| Directie / Bestuur | Wat levert het op, wat kost het en wat zijn de risico's? | Managementsamenvatting (1-2 pagina's) | Zakelijk, geen jargon, nadruk op impact en besluiten |
| Eindgebruikers | Hoe werk ik er vandaag veilig en snel mee? | Stappenplan / FAQ (1 pagina + korte visuals) | Eenvoudige taal, taakgericht ("Hoe doe ik...") |
| Servicedesk (1e lijn) | Hoe los ik top-10 meldingen op en wanneer escaleer ik? | Kennisbankartikel / beslisboom | Praktisch, herkenbare foutmeldingen en checks |
| Specialisten (2e/3e lijn) | Hoe is het gebouwd, gekoppeld en te herstellen? | Technisch ontwerp (TO) + runbook | Exact: netwerkdiagram, VLAN's, poorten, herstelstappen |

## Aanpak en sjabloon

Bepaal al bij de start van een project welke vier documentatiesets bij oplevering vereist zijn en neem ze op in de Definition of Done. Schrijf niet achteraf onder tijdsdruk, maar bouw de gebruikershandleiding en servicedesk-runbooks parallel aan de testfase (UAT) op, zodat echte foutmeldingen en vragen direct worden verwerkt. Wijs per documenttype een beheerder en een vaste reviewcyclus toe.

```text safe
Sjabloon documentatiepakket bij projectoplevering
1. Directiesamenvatting (max 2 A4):
   - Doel en bedrijfsresultaat
   - Realisatie t.o.v. planning en budget
   - Belangrijkste restrisico's en beheerafspraken (SLA)

2. Eindgebruikersgids (intranet / snelstartkaart):
   - Wat verandert er voor jou? (3 bullets)
   - Top-5 dagelijkse handelingen (stap-voor-stap)
   - Waar meld ik een probleem? (contact + openingstijden)

3. Servicedesk-draaiboek (ITSM-kennisbank):
   - Korte systeemomschrijving en afhankelijkheden
   - Top-10 bekende meldingen met directe oplossing
   - Escalatiematrix (wanneer naar 2e lijn of leverancier + benodigde info)

4. Technisch Ontwerp & Beheerrunbook (Wiki / CMDB):
   - Architectuurschema en datastromen
   - Configuratiebaseline, poorten, certificaten en licenties
   - Back-up-, update- en noodherstelprocedure (stap-voor-stap)
```

## Voorbeeld

Een Nederlandse scholengroep in het voortgezet onderwijs (6 vestigingen, 4.200 leerlingen en 420 medewerkers) rolt een nieuw Wi-Fi-netwerk met certificaat-authenticatie (802.1X) en een nieuw gastportaal uit. De projectarchitect levert een opgesplitst documentatiepakket op.

```text output
Opgeleverde documentatieset "Wi-Fi 2026":
- College van Bestuur (1,5 pagina):
  Overzicht dekking per gebouw, investering EUR 145.000, daling storingen en naleving privacyregels.
- Docenten & leerlingen (2 aparte snelstartkaarten):
  "In 3 stappen verbinden met eduroam/school-WiFi" (zonder termen als RADIUS of EAP-TLS).
- Servicedesk (6 ITSM-artikelen):
  Snelle check op certificaatstatus, gastcode aanmaken en escalatiechecklist voor slechte dekking.
- Netwerkspecialisten (TO + runbook in Wiki):
  VLAN-tabel per vestiging, RADIUS-koppeling, switchpoortprofielen en rollback-procedure.

Meetbaar effect na 4 weken: 62% minder eerstelijns Wi-Fi-tickets dan bij de vorige uitrol.
```

## Veelvoorkomende fouten

- **Een document voor iedereen proberen te schrijven**: het resultaat is te technisch voor bestuurders en eindgebruikers, en tegelijk te oppervlakkig voor beheerders.
- **Documentatie opslaan op persoonlijke schijven of in e-mailbijlagen**: bij een storing of vertrek van een collega is de actuele versie onvindbaar.
- **Screenshots en stappen niet bijwerken na updates**: verouderde handleidingen ondermijnen het vertrouwen, waardoor medewerkers stoppen met lezen en direct de servicedesk bellen.
- **Vergeten de servicedesk te laten meelezen voor livegang**: specialisten slaan onbewust tussenstappen over die voor eerstelijns medewerkers juist essentieel zijn.

## Controle achteraf

- Laat elk documenttype voor livegang proeflezen door een echte vertegenwoordiger van die doelgroep (bijvoorbeeld een docent of eerstelijns medewerker).
- Controleer of alle vier documenten op de afgesproken centrale vindplaats staan met eigenaar, versienummer en volgende reviewdatum.
- Verifieer dat gevoelige gegevens (zoals wachtwoorden of privésleutels) nooit in documentatie staan, maar veilig in een wachtwoordkluis met alleen een verwijzing.
- Toets vier weken na oplevering via de top-5 binnengekomen tickets welke ontbrekende instructies nog aan de kennisbank moeten worden toegevoegd.
---
id: ontwerp-it-governance-cobit-rolverdeling
title: IT-governance en besluitvormingsrechten inrichten met COBIT-principes
category: ontwerp
subcategory: Governance en advies
description: Praktische blauwdruk om IT-governance, besluitvormingsrechten en rolverdeling tussen bestuur, business en IT helder in te richten op basis van COBIT-principes.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Beheer]
tags: [it-governance, cobit, besluitvorming, rolverdeling, raci, architectuurboard, risicobeheer, compliance]
wp: [P2-K1-W1, B1-K3-W1]
related: [service-eigenaarschap-raci-matrix, ontwerp-it-strategie-vertalen-naar-architectuur, ontwerp-architectuur-volwassenheidsmodel-meten]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer onduidelijk is wie mag beslissen over nieuwe applicaties, budgetprioriteiten, risicobeheer of architectuurafwijkingen, ontstaan er twee uitersten: ofwel alles blijft liggen in eindeloos overleg, ofwel afdelingen nemen zelf ongecoördineerde besluiten. Door IT-governance en besluitvormingsrechten expliciet in te richten volgens COBIT-principes weet elke rol precies waarvoor hij stuurt, uitvoert of controleert.

## Ontwerpprincipes en afwegingen

Het belangrijkste onderscheid uit COBIT is de scheiding tussen **Governance** (richting geven, kaders stellen en toezicht houden: *Evaluate, Direct, Monitor*) en **Management** (plannen, bouwen, uitvoeren en bewaken: *Plan, Build, Run, Monitor*). Bestuurders hoeven geen firewallregels te beoordelen, maar mogen risicobeslissingen en grote investeringskeuzes ook niet volledig doorschuiven naar de IT-afdeling. Daarnaast moet governance proportioneel blijven: een organisatie van 300 medewerkers heeft geen vijf zware commissies nodig, maar wel drie heldere beslistafels met duidelijke mandaten.

| Besluitdomein | Governance-vraag (Bestuur / Stuurgroep) | Management-uitvoering (IT / Business) | Typisch mandaat |
| --- | --- | --- | --- |
| IT-portfolio & budget | Welke projecten leveren meeste waarde? | Businesscases opstellen en uitvoeren | Directie / IT-Stuurgroep |
| Architectuur & standaarden | Welke principes en kaders zijn bindend? | Ontwerpen toetsen en uitzonderingen wegen | Architectuurboard / Lead Architect |
| Informatiebeveiliging & risico | Welk restrisico accepteren wij? | Maatregelen treffen, auditen en rapporteren | Directie op advies van CISO |
| Operationeel beheer & changes | Welke SLA en beschikbaarheid is vereist? | Changes goedkeuren en incidenten oplossen | Change Advisory Board (CAB) / Beheer |

## Aanpak en sjabloon

Leg de besluitvormingsrechten vast in een compacte governancematrix van maximaal een pagina. Bepaal voor elk van de vijf tot zeven kernbesluiten wie het voorstel voorbereidt (Responsible), wie definitief beslist (Accountable), wie verplicht advies geeft (Consulted) en wie geinformeerd wordt (Informed). Koppel hier een vaste vergadercyclus en een heldere financiele en risicodrempel aan, zodat kleine keuzes snel op de werkvloer kunnen worden genomen en grote keuzes automatisch escaleren.

```text safe
Sjabloon IT-governance en besluitvormingsrechten (RACI)
Besluitonderwerp                 | Directie | Business-eigenaar | IT-Manager | Architect | CISO
---------------------------------|----------|-------------------|------------|-----------|------
Jaarlijks IT-portfolio & budget  | A        | C                 | R          | C         | C
Aankoop nieuwe SaaS > EUR 15k    | A        | R                 | C          | C         | C
Afwijking architectuurprincipe   | I        | C                 | C          | A/R       | C
Acceptatie hoog securityrisico   | A        | C                 | I          | C         | R
Standaard wijziging (change)     | I        | I                 | A          | I         | I
Noodwijziging bij cyberincident  | I (achteraf) | I             | R          | C         | A

Overlegstructuur (proportioneel):
- IT-Stuurgroep (kwartaal)     : Portfolio, budget, grote risico's en escalaties
- Architectuur & Security Board (maandelijks) : Ontwerptoetsing, standaarden, DPIA's
- Operationeel CAB (wekelijks) : Beheerwijzigingen, onderhoudsvensters en SLA-bewaking
```

## Voorbeeld

Een Nederlandse gemeente (45.000 inwoners) kampt met vertraging in digitale dienstverlening: vakafdelingen sluiten zelf SaaS-contracten af zonder securitytoets, terwijl IT-projecten vastlopen omdat niemand durft te prioriteren. De organisatie richt een lichte COBIT-geïnspireerde governance in.

```text output
Inrichting IT-governance Gemeente:
- Drempelwaarde ingevoerd: elke nieuwe applicatie of koppeling > EUR 10.000 of met persoonsgegevens
  doorloopt verplicht de maandelijkse I-Toets (Architect + CISO + FG) binnen 10 werkdagen.
- Risicoacceptatie verplaatst: de CISO adviseert en classificeert; alleen het managementteam (MT)
  mag een hoog risico formeel accepteren en ondertekenen.
- Kwartaal-stuurgroep ingesteld: directie prioriteert maximaal 6 lopende hoofdprojecten tegelijk.

Resultaat na 2 kwartalen:
- Doorlooptijd van aanvraag naar besluit gedaald van 11 weken naar 3 weken.
- Aantal ongeautoriseerde SaaS-aankopen gedaald naar nul.
- Duidelijke verantwoording bij jaarlijkse ENSIA- en BIO-audit.
```

## Veelvoorkomende fouten

- **Governance verwarren met bureaucratie**: als voor elke kleine wijziging drie commissies moeten tekenen, vertraagt de organisatie en ontstaat alsnog schaduw-IT.
- **Geen enkele 'A' (Accountable) of meerdere 'A's aanwijzen**: als twee afdelingen samen eindverantwoordelijk zijn, neemt niemand de knoop door bij tegenslag.
- **De CISO of architect de eindbeslissing over risico's laten nemen**: adviseurs moeten onafhankelijk kunnen waarschuwen; het bestuur of de proceseigenaar draagt het bedrijfsrisico.
- **Governance alleen op papier zetten zonder koppeling aan inkoop en budget**: zolang facturen zonder architectuur- of securitycheck worden betaald, blijft de matrix krachteloos.

## Controle achteraf

- Controleer of in de governancematrix elke rij precies een eindverantwoordelijke (Accountable) heeft en of die rol ook daadwerkelijk beslisbevoegdheid heeft.
- Verifieer dat de governanceregels zijn gekoppeld aan het inkoopproces (inkoop blokkeert nieuwe IT-contracten zonder verplichte toets).
- Toets na zes maanden bij projectleiders en afdelingshoofden of de doorlooptijd van besluiten binnen de afgesproken norm (bijvoorbeeld 10 werkdagen) blijft.
- Controleer of notulen en risicobesluiten van de stuurgroep en architectuurboard centraal en auditeerbaar worden gearchiveerd.
---
id: ontwerp-automatisering-businesscase-roi-beheer
title: Businesscase opstellen voor beheerautomatisering en ROI
category: ontwerp
subcategory: Beheerprocessen
description: Rekenmethode en sjabloon om een realistische businesscase voor IT-beheerautomatisering op te stellen op basis van tijdsbesparing, foutreductie en onderhoudslast.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Beheer, Automatisering]
tags: [businesscase, automatisering, roi, terugverdientijd, foutreductie, onderhoudslast, beheer, kosten-batenanalyse]
wp: [P2-K1-W1, B1-K3-W1]
related: [kosten-batenanalyse-businesscase-it-investering, adviesrapport-structuur-technisch-advies, ontwerp-technisch-advies-alternatieven-afwegen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerteams weten vaak intuïtief welke handmatige taken tijd kosten en foutgevoelig zijn, zoals gebruikers aanmaken, rechten toekennen, certificaten vernieuwen of servers patchen. Toch stranden automatiseringsvoorstellen regelmatig bij het management omdat de bouwtijd direct geld kost terwijl de opbrengst vaag blijft. Met een nuchtere businesscase die naast tijdsbesparing ook foutreductie en structurele onderhoudslast meerekent, worden de juiste automatiseringsprojecten gekozen en gefinancierd.

## Ontwerpprincipes en afwegingen

Niet elke repeterende taak is de moeite waard om te automatiseren. Een script dat 40 uur bouwtijd en 10 uur jaarlijks onderhoud kost om een taak van 5 minuten per maand te vervangen, heeft een negatieve Return on Investment (ROI). De waarde van beheerautomatisering zit in drie pijlers: **directe urenbesparing**, **foutreductie en lagere herstelkosten** (minder foutieve rechten of uitval) en **kortere doorlooptijd** voor eindgebruikers (bijvoorbeeld directe onboarding op dag een).

| Component | Wat tel je mee? | Realistische vuistregel |
| --- | --- | --- |
| Eenmalige investering | Ontwerp, bouwen, testen, documentatie, licentie-opstart | Reken 30% extra tijd voor foutafhandeling en testen |
| Structurele onderhoudslast | API-wijzigingen, scriptupdates, monitoring, licenties per jaar | Vaak 15% tot 25% van de oorspronkelijke bouwtijd per jaar |
| Directe tijdsbesparing | Frequentie x minuten per keer x intern uurtarief | Gebruik reele gemeten tijden, geen optimistische schattingen |
| Kwaliteits- en risicobaten | Minder incidenten, snellere uitdiensttreding, auditbewijs | Voorzichtig monetariseren op basis van historische tickets |

## Aanpak en sjabloon

Meet eerst gedurende twee tot vier weken hoe vaak een handmatige beheertaak voorkomt, hoeveel minuten die gemiddeld kost en hoeveel hersteltickets ontstaan door handmatige fouten. Bereken daarna de totale kosten over een periode van drie jaar (inclusief jaarlijks onderhoud) en zet die af tegen de baten. Een goede vuistregel voor beheerautomatisering is een terugverdientijd (Payback Period) van maximaal 12 tot 18 maanden, tenzij een zwaar security- of compliancebelang doorslaggevend is.

```text safe
Rekenmodel Businesscase Beheerautomatisering (horizon 3 jaar)
1. Huidige handmatige kosten per jaar:
   K_handmatig = (Aantal_keren_per_jaar x Uren_per_keer x Uurtarief)
               + (Aantal_fouten_per_jaar x Hersteluren x Uurtarief)

2. Investering en onderhoud automatisering:
   I_eenmalig  = Bouw_en_testuren x Uurtarief + Opstartkosten_tooling
   K_onderhoud = (Jaarlijkse_onderhoudsuren x Uurtarief) + Jaarlicentie

3. Netto jaarlijkse besparing:
   B_netto_jaar = K_handmatig - K_onderhoud

4. Kengetallen:
   Terugverdientijd (maanden) = (I_eenmalig / B_netto_jaar) x 12
   ROI over 3 jaar (%)        = (((3 x B_netto_jaar) - I_eenmalig) / I_eenmalig) x 100
```

## Voorbeeld

Een Nederlandse zakelijke dienstverlener (450 medewerkers, hoog verloop door flexibele projectteams) verwerkt jaarlijks 180 in- en uitdiensttredingen en 240 functiewijzigingen handmatig in Entra ID, Microsoft 365 en drie SaaS-pakketten. Het beheerteam stelt een businesscase op voor een geautomatiseerde koppeling tussen het HR-systeem en Entra ID (intern uurtarief EUR 75).

```text output
Huidige situatie (per jaar):
- 420 mutaties x 35 minuten (0,583 uur) x EUR 75  = EUR 18.365
- 32 fouttickets/jaar x 1,5 uur herstel x EUR 75  = EUR  3.600
Totale huidige beheerkosten                       = EUR 21.965 / jaar

Automatisering (HR-naar-Entra ID + SCIM-provisioning):
- Eenmalige bouw, test & documentatie: 140 uur x EUR 75 = EUR 10.500
- Externe consultancy / connector-opstart               = EUR  3.500
Totale eenmalige investering                            = EUR 14.000
- Jaarlijks onderhoud (24 uur x EUR 75) + licentie      = EUR  4.200 / jaar

Resultaat:
- Netto besparing per jaar : EUR 21.965 - EUR 4.200 = EUR 17.765
- Terugverdientijd         : (14.000 / 17.765) x 12 = 9,5 maanden
- Netto voordeel 3 jaar    : (3 x 17.765) - 14.000  = EUR 39.295 (ROI: 281%)
- Extra strategische baat  : Accounts bij uitdiensttreding binnen 1 uur automatisch geblokkeerd
```

## Veelvoorkomende fouten

- **Onderhoudslast vergeten mee te rekenen**: scripts en API-koppelingen breken bij leveranciersupdates; zonder gereserveerde onderhoudsuren valt de automatisering binnen een jaar stil.
- **Urenbesparing presenteren als directe salarisbesparing**: een besparing van 0,2 FTE betekent zelden dat je iemand ontslaat; formuleer het eerlijk als vrijgespeelde capaciteit voor achterstallig security- en projectwerk.
- **Een kapot proces automatiseren**: als de brondata in het HR-systeem onvolledig of inconsistent is, verspreidt automatisering fouten alleen maar sneller.
- **Bouwen door een enkele specialist zonder documentatie**: als het script een "black box" is, durft niemand het aan te passen zodra de maker vertrekt.

## Controle achteraf

- Controleer of de huidige tijdsbesteding en foutenaantallen gebaseerd zijn op echte ticketcijfers in plaats van grove schattingen.
- Verifieer dat testen, foutafhandeling, logging, documentatie en jaarlijks onderhoud expliciet in de kostenkant zijn opgenomen.
- Toets drie maanden na livegang of de verwachte tijdsbesparing en daling in fouttickets daadwerkelijk zijn gerealiseerd en stuur bij waar nodig.
- Controleer of de automatisering in versiebeheer (zoals Git) staat en door minimaal twee beheerders zelfstandig kan worden onderhouden.
---
id: ontwerp-architectuur-volwassenheidsmodel-meten
title: IT-architectuur- en beheervolwassenheid meten met CMMI
category: ontwerp
subcategory: Architectuur
description: Stappenplan en scoringskader om de volwassenheid van IT-architectuur en -beheer op CMMI-niveaus 1 tot en met 5 te meten en gerichte verbeterstappen te kiezen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Beheer]
tags: [volwassenheidsmodel, cmmi, nulmeting, verbeterplan, it-architectuur, beheervolwassenheid, governance, roadmap]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-it-strategie-vertalen-naar-architectuur, ontwerp-it-governance-cobit-rolverdeling, ontwerp-digitale-weerbaarheid-oefenkalender]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties willen hun IT-architectuur en beheer vaak "professionaliseren", maar weten niet waar ze nu precies staan en welk niveau realistisch en zinvol is. Zonder nulmeting wordt al snel te veel geïnvesteerd in zware tooling of complexe processen terwijl de basis nog niet op orde is. Met een CMMI-gebaseerd volwassenheidsmodel (niveaus 1 tot en met 5) breng je per domein objectief de huidige staat en het gewenste streefniveau in kaart.

## Ontwerpprincipes en afwegingen

Het belangrijkste principe bij volwassenheidsmetingen is dat **niveau 5 niet voor elke organisatie het doel is**. Voor de meeste middelgrote Nederlandse organisaties is niveau 3 (Gedefinieerd en gestandaardiseerd) voor algemene IT-processen en niveau 4 (Meetbaar gestuurd) voor informatiebeveiliging en continuiteit al ruim voldoende. Probeer bovendien nooit een niveau over te slaan: een organisatie op niveau 1 (ad hoc) kan niet direct naar niveau 4 springen zonder eerst vaste processen en documentatie op niveau 2 en 3 te borgen.

| CMMI-niveau | Typering | Herkenbaar in de praktijk | Belangrijkste risico / kans |
| --- | --- | --- | --- |
| 1 - Initieel | Ad hoc en persoonsafhankelijk | Brandjes blussen, kennis zit in hoofden van helden | Hoog uitvalrisico bij vertrek specialist |
| 2 - Beheerst | Herhaalbaar per project of team | Basisafspraken, ticketsysteem en losse checklists | Verschillen tussen teams, geen centrale lijn |
| 3 - Gedefinieerd | Organisatiebreed gestandaardiseerd | Architectuurprincipes, CMDB, uniforme change- en ontwerpaanpak | Stabiel fundament voor groei en compliance |
| 4 - Kwantitatief | Gestuurd op meetbare KPI's | Trendanalyses op uitval, RTO, kwetsbaarheden en kosten | Datagedreven bijsturing en voorspelbaarheid |
| 5 - Optimaliserend | Continu lerend en geautomatiseerd | Zelfherstellende infrastructuur, continue innovatiecyclus | Hoogste wendbaarheid, maar hoge investering |

## Aanpak en sjabloon

Selecteer vijf tot zeven kerndomeinen (bijvoorbeeld Architectuur & Standaarden, Security & Risk, Change- & Releasebeheer, Continuiteit & Back-up, Leveranciersbeheer en Documentatie). Voer korte interviews uit en verzamel aantoonbaar bewijs (zoals recente ontwerpen, CMDB-exports of testverslagen): een proces telt pas op een hoger niveau als het aantoonbaar wordt nageleefd. Bepaal per domein de huidige score, het realistische streefniveau over 18 maanden en de concrete tussenstappen.

```text safe
Sjabloon CMMI-volwassenheidsmeting en verbeterplan
Domein                       | Huidig | Streef (18m) | Bewijs / Waarneming
-----------------------------|--------|--------------|---------------------------------------
1. Architectuur & principes  | 1,5    | 3,0          | Losse ontwerpen, geen toetsingsboard
2. Identiteit & Security     | 2,5    | 4,0          | MFA actief, nog geen maandelijkse KPI's
3. Change- & Patchbeheer     | 2,0    | 3,0          | Patching gebeurt, CAB niet consequent
4. Continuiteit & Herstel    | 2,0    | 3,5          | Back-ups gemaakt, herstel zelden getest
5. Documentatie & CMDB       | 1,5    | 3,0          | Verspreid over SharePoint en schijven

Prioriteringsregel:
- Start met de 2 domeinen met het grootste gat tussen risico en huidige volwassenheid.
- Maximaal +1,0 niveau stijging per jaar per domein plannen.
- Herhaal de meting jaarlijks met dezelfde criteria om echte vooruitgang te tonen.
```

## Voorbeeld

Een Nederlandse woningcorporatie (220 medewerkers, 18.000 woningen) wil haar IT-landschap moderniseren en beter voorbereid zijn op audits. Een onafhankelijke adviseur voert in twee weken een CMMI-nulmeting uit over vijf domeinen.

```text output
Uitkomst nulmeting Woningcorporatie (gemiddelde score: 1,9 / 5,0):
- Architectuur & standaarden : Huidig 1,5 -> Streef 3,0 (kloof 1,5)
- Security & compliance      : Huidig 2,5 -> Streef 3,5 (kloof 1,0)
- Change- & Configbeheer     : Huidig 2,0 -> Streef 3,0 (kloof 1,0)
- Continuiteit & herstel     : Huidig 1,5 -> Streef 3,0 (kloof 1,5)
- Leveranciersregie          : Huidig 2,0 -> Streef 3,0 (kloof 1,0)

Gekozen verbeterplan (eerste 12 maanden, focus op 2 grootste kloven):
- Kwartaal 1-2: Vaststellen 8 architectuurprincipes + invoeren kwartaal-hersteltest back-ups.
- Kwartaal 3-4: Centrale CMDB voor top-20 applicaties + maandelijkse architectuurtoets.
Bewuste keuze: Niveau 4 en 5 worden nu niet nagestreefd om overbelasting van het 8-koppige IT-team te voorkomen.
```

## Veelvoorkomende fouten

- **Zelfoverschatting zonder bewijs**: een beleidsdocument uit 2022 dat niemand in de praktijk volgt levert geen niveau 3 op, maar blijft in werkelijkheid niveau 1 of 2.
- **Overal niveau 5 als doel stellen**: dit leidt tot onrealistische plannen, dure consultancylasten en demotivatie bij het beheerteam.
- **Alle domeinen tegelijk willen verbeteren**: zes grote procesveranderingen tegelijk starten verlamt de dagelijkse operatie; kies maximaal twee tot drie speerpunten per jaar.
- **De meting gebruiken als afrekeninstrument**: als medewerkers denken dat een lage score tot verwijten leidt, verbloemen ze knelpunten en wordt de nulmeting onbruikbaar.

## Controle achteraf

- Controleer of elke toegekende CMMI-score is onderbouwd met concreet, recent bewijs (documenten, logs, tickets of testrapporten) en niet alleen met mondelinge inschattingen.
- Verifieer dat het gekozen streefniveau past bij de omvang, het risicoprofiel en de beschikbare beheercapaciteit van de organisatie.
- Toets of voor elke gewenste niveaustijging concrete mijlpalen, een verantwoordelijke eigenaar en realistische uren zijn ingepland.
- Plan over twaalf maanden een korte hermeting langs exact dezelfde meetlat om vooruitgang zichtbaar te maken voor bestuur en team.
