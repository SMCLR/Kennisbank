---
id: it-servicecatalogus-ontwerp
title: IT-servicecatalogus ontwerpen en onderhouden
category: ontwerp
subcategory: Serviceontwerp
description: Leg IT-diensten, doelgroepen, eigenaarschap, grenzen en aanvraagroutes eenduidig vast.
kind: template
platform: IT-dienstverlening
difficulty: beginner
tech: [ITSM, serviceontwerp]
tags: [servicecatalogus, diensten, eigenaarschap]
related: [operational-readiness-acceptatie, beheerhandleiding-overdracht-checklist]
status: practice
source: What is an IT service catalog? | https://www.servicenow.com/products/itsm/what-is-it-service-catalog.html | practice | 2026-12-01
---

Een servicecatalogus beschrijft welke diensten een IT-organisatie aanbiedt en hoe gebruikers of afnemers die kunnen aanvragen. Maak de catalogus begrijpelijk voor de doelgroep; een technisch componentenoverzicht is geen gebruikerscatalogus.

## Ontwerp per dienst

Neem per dienst minimaal op:

- **Naam en doel:** beschrijf de uitkomst voor de gebruiker, niet alleen het product.
- **Doelgroep en voorwaarden:** wie mag de dienst gebruiken en welke randvoorwaarden gelden?
- **Omvang:** wat is inbegrepen en wat valt erbuiten?
- **Aanvraag en wijzigingen:** welk portaal, formulier of proces wordt gebruikt; welke goedkeuring is nodig?
- **Eigenaar en ondersteuning:** benoem de service owner, uitvoerende teams, supporturen en escalatieroute.
- **Verwachtingen:** verwijs naar de toepasselijke SLA of serviceafspraken. Verzin geen beschikbaarheids- of hersteltijden.
- **Afhankelijkheden en levenscyclus:** leg belangrijke onderliggende diensten vast en markeer diensten als gepland, actief of uitgefaseerd.

## Publicatiecheck

Laat de inhoud beoordelen door de service owner, servicedesk en relevante technische teams. Controleer of een gebruiker de juiste aanvraag kan kiezen zonder interne teamnamen te hoeven kennen. Controleer ook of de aanvraagroute, kosteninformatie en voorwaarden overeenkomen met de feitelijke uitvoering.

Plan een eigenaar en herzieningsmoment. Herzie een catalogusitem na een grote wijziging, wijziging in eigenaarschap, contract of supportmodel en bij uitfasering. Een catalogus zonder onderhoudsproces veroudert snel.

> [!LET OP] Publiceer geen belofte die niet is afgestemd met de teams die de dienst leveren. Verwijs bij formele prestaties naar de goedgekeurde SLA of overeenkomst.

***

---
id: service-eigenaarschap-raci-matrix
title: Service-eigenaarschap en verantwoordelijkheden vastleggen met RACI
category: ontwerp
subcategory: Governance
description: Maak besluitvorming en uitvoering rond een IT-dienst expliciet met een passende verantwoordelijkhedenmatrix.
kind: template
platform: IT-dienstverlening
difficulty: beginner
tech: [RACI, governance]
tags: [eigenaarschap, verantwoordelijkheden, raci]
related: [operational-readiness-acceptatie, wijzigingsbeheer-rfc-sjabloon]
status: practice
source: RACI als praktijkmodel voor verantwoordelijkheden | https://www.atlassian.com/work-management/project-management/raci-chart | practice | 2026-12-01
---

Een RACI-matrix maakt zichtbaar wie werk uitvoert, eindverantwoordelijk is, wordt geraadpleegd of geïnformeerd. Gebruik haar voor concrete activiteiten en besluiten rond één dienst, project of wijzigingsproces; probeer niet de volledige organisatie in één spreadsheet te modelleren.

## Werkwijze

1. Baken de dienst of het proces af en benoem de eigenaar van de matrix.
2. Schrijf activiteiten als toetsbare werkwoorden, bijvoorbeeld *goedkeuren van productie-uitrol* of *beoordelen van een beveiligingsincident*.
3. Zet rollen in kolommen en activiteiten in rijen. Gebruik rollen, geen persoonsnamen, zodat personeelswisselingen de matrix niet direct ongeldig maken.
4. Wijs per rij één persoon of rol aan die eindverantwoordelijk is en beslissingen neemt. Wijs uitvoerende rollen aan waar het werk daadwerkelijk plaatsvindt.
5. Beperk raadplegen en informeren tot rollen die daar een aantoonbare reden voor hebben.
6. Bespreek conflicten met de betrokken teamleads en service owner; publiceer pas na akkoord.

| Activiteit | Service owner | Platformteam | Servicedesk | Security |
|---|---|---|---|---|
| Dienstdoel en scope goedkeuren | A | C | C | C |
| Technische wijziging uitvoeren | I | R | I | C |
| Gebruikerscommunicatie versturen | A | C | R | I |

Dit is een voorbeeldindeling, geen voorgeschreven rolverdeling. Leg in de legenda vast hoe de organisatie R, A, C en I interpreteert. Als geen team de verantwoordelijkheid kan accepteren, is het eigenaarschapsprobleem nog niet opgelost.

## Beheer

Neem de matrix op bij de servicebeschrijving en wijs een herzieningsmoment toe, bijvoorbeeld na een reorganisatie of grote proceswijziging. Laat de eigenaar controleren of kritieke activiteiten geen dubbele of ontbrekende eindverantwoordelijkheid hebben.

> [!INFO] RACI ondersteunt de bestaande bevoegdheden en procesafspraken; het vervangt geen formele autorisatie, contract of escalatieprocedure.

***

---
id: business-impactanalyse-bia
title: Business-impactanalyse uitvoeren voor een IT-dienst
category: ontwerp
subcategory: Continuïteitsontwerp
description: Breng gevolgen van uitval en herstelprioriteiten in kaart als input voor continuïteits- en herstelontwerp.
kind: procedure
platform: IT-dienstverlening
difficulty: gemiddeld
tech: [BIA, continuïteit]
tags: [impactanalyse, herstel, afhankelijkheden]
related: [disaster-recovery-plan-bcp-sjabloon, backup-herstelprocedure, high-availability-beschikbaarheid-sla-rekenen]
status: official
source: NIST SP 800-34 Rev. 1 Contingency Planning Guide | https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final | official | 2026-12-01
---

Een business-impactanalyse (BIA) helpt de organisatie de gevolgen van onderbreking te begrijpen en herstelprioriteiten te onderbouwen. De uitkomst is input voor continuïteits- en herstelplannen; de BIA zelf is geen DR-plan en bepaalt niet zelfstandig welke oplossing moet worden gekocht.

## Analyse uitvoeren

1. **Baken af:** benoem de dienst, processen, locaties, betrokken afdelingen en analyse-eigenaar.
2. **Betrek proceseigenaren:** vraag welke bedrijfsactiviteiten van de dienst afhangen en welke alternatieven beschikbaar zijn.
3. **Beschrijf impacts over tijd:** bespreek operationele, financiële, wettelijke, klant- en reputatiegevolgen direct na uitval en bij langere onderbreking. Gebruik organisatie-eigen impactschalen en leg aannames vast.
4. **Leg afhankelijkheden vast:** identificeer applicaties, identiteiten, netwerken, leveranciers, gegevens, locaties en sleutelrollen. Valideer de lijst met de teams die die onderdelen beheren.
5. **Bepaal herstelbehoefte:** laat de bedrijfsverantwoordelijke gewenste hersteltijden en maximaal aanvaardbaar gegevensverlies vaststellen. Behandel deze waarden als doelen die op haalbaarheid moeten worden getoetst, niet als bestaande garanties.
6. **Prioriteer en laat accorderen:** documenteer de onderbouwing, conflicten met andere diensten en eventuele uitzonderingen. Laat proceseigenaar en continuïteitsverantwoordelijke de resultaten goedkeuren.

## Vast te leggen resultaat

Bewaar scope, deelnemers, impacttijdlijn, afhankelijkheden, hersteldoelen, aannames, besluitvormer, goedkeuringsdatum en open punten. Gebruik deze gegevens om herstelvolgorde, capaciteit, alternatieve werkwijzen en tests te ontwerpen. Herzie de BIA wanneer processen, leveranciers of architectuur wezenlijk veranderen.

> [!LET OP] Er bestaat geen universele hersteltijd die voor elke organisatie of dienst passend is. Laat bedrijfsverantwoordelijken prioriteiten expliciet vaststellen en technisch toetsen.

***

---
id: sli-slo-errorbudget-ontwerpen
title: SLI, SLO en error budget voor een dienst ontwerpen
category: ontwerp
subcategory: Betrouwbaarheid
description: Vertaal gebruikersverwachtingen naar meetbare indicatoren, doelen en afspraken voor betrouwbaarheid.
kind: procedure
platform: Dienstbetrouwbaarheid
difficulty: gemiddeld
tech: [SRE, SLI, SLO]
tags: [betrouwbaarheid, service-level-objective, error-budget]
related: [monitoring-alerting-ontwerp, high-availability-beschikbaarheid-sla-rekenen, monitoring-capaciteitsplan]
status: official
source: Google SRE Workbook, Implementing SLOs | https://sre.google/workbook/implementing-slos/ | official | 2026-12-01
---

Een **SLI** is een meetindicator voor een gebruikersrelevante eigenschap, een **SLO** is het doel voor die indicator over een afgesproken venster. Een error budget is de toegestane ruimte voor onbetrouwbaarheid die volgt uit het SLO. Het ontwerp helpt teams betrouwbaarheid en veranderingssnelheid bespreekbaar te maken; het is geen automatische SLA of garantie.

## Ontwerpen

1. Kies eerst de gebruikersreis of dienstgrens. Meet waar mogelijk wat de gebruiker ervaart, niet alleen een interne componentstatus.
2. Kies een SLI met teller, noemer, meetbron, uitsluitingen en eigenaar. Voorbeelden zijn succesvolle verzoeken gedeeld door geldige verzoeken of geslaagde taken binnen een responstijddrempel.
3. Definieer het SLO-doel en meetvenster op basis van impact, historische prestaties, contractuele afspraken en meetkwaliteit. Neem een reden voor het gekozen doel op.
4. Beschrijf hoe het error budget wordt berekend en wie de uitkomst beoordeelt. Bepaal vooraf welke acties volgen bij budgetverbruik, zoals extra risico-overleg of prioriteit voor betrouwbaarheid.
5. Test de meetdefinitie met historische of representatieve data. Controleer ontbrekende meetpunten, retries, onderhoudsvensters en dubbele telling.
6. Laat service owner, productverantwoordelijke en operatie de afspraken goedkeuren en periodiek herzien.

| Onderdeel | In te vullen ontwerpbesluit |
|---|---|
| Gebruikersreis | Welke uitkomst moet de gebruiker bereiken? |
| SLI | Exacte teller, noemer, meetbron en uitzonderingen |
| SLO | Doelwaarde, venster en motivatie |
| Error budget | Berekeningswijze en reviewcadans |
| Actie | Beslisser en maatregelen bij overschrijding |

> [!LET OP] Kies geen doel uitsluitend omdat een monitoringplatform dat standaard aanbiedt. Een SLO is pas bruikbaar als meetdefinitie en besluitproces zijn overeengekomen.

***

---
id: service-afhankelijkhedenkaart
title: Afhankelijkhedenkaart voor een IT-dienst maken
category: ontwerp
subcategory: Architectuurdocumentatie
description: Breng kritieke technische en organisatorische afhankelijkheden van een dienst in kaart voor wijzigingen en herstel.
kind: template
platform: IT-architectuur
difficulty: gemiddeld
tech: [service mapping, architectuur]
tags: [afhankelijkheden, service-map, documentatie]
related: [serverinventarisatie-sjabloon, netwerkdiagram-tekenen-conventies, disaster-recovery-plan-bcp-sjabloon]
status: practice
source: Serviceafhankelijkhedenkaart als architectuurpraktijk | https://learn.microsoft.com/en-us/azure/well-architected/mission-critical/mission-critical-architecture | practice | 2026-12-01
---

Een afhankelijkhedenkaart beschrijft welke onderdelen samen nodig zijn om een gebruikersdienst te leveren. Zij vult netwerkdiagrammen en inventarislijsten aan met de relatie tussen bedrijfsfunctie, applicatie, platform, leverancier en herstelvolgorde.

## Opbouw

Begin met de dienst of gebruikersreis bovenaan en volg de gegevens- en controlestromen naar onderliggende componenten. Noteer per component:

- eigenaar en ondersteunend team;
- rol in de dienst en kriticiteit;
- interface of afhankelijkheidsrelatie;
- locatie of foutdomein, indien relevant;
- leverancier en contractuele afhankelijkheid;
- bekende fallback of handmatige werkwijze;
- herstelvolgorde en bron van die informatie.

Gebruik pijlen met een vaste betekenis, bijvoorbeeld *vereist voor aanmelden* of *levert gegevens aan*. Vermijd pijlen waarvan richting of betekenis niet duidelijk is. Houd een overzicht op dienstniveau en maak alleen detailkaarten voor delen waar incidentanalyse, verandering of continuïteit dat nodig maakt.

## Valideren en beheren

Controleer de kaart samen met applicatie- en platformeigenaren. Vergelijk met actuele configuratie- of servicegegevens, maar markeer niet-gevalideerde aannames. Laat de kaart na grote wijzigingen bijwerken en koppel eigenaarschap aan een bestaande reviewcyclus.

Gebruik de kaart bij impactanalyse, wijzigingsbeoordeling en herstelplanning. Een diagram alleen bewijst niet dat failover, back-up of herstel werkt; daarvoor zijn afzonderlijke technische tests nodig.

> [!INFO] Leg detail vast waar het beslissingen ondersteunt. Een onleesbare kaart met elk bekend component is minder bruikbaar dan een onderhouden overzicht met duidelijke grenzen.

***

---
id: azure-landingzone-ontwerp
title: Azure landing zone ontwerpen voor workloads
category: ontwerp
subcategory: Cloudarchitectuur
description: Ontwerp een beheerde Azure-basis en workloadomgeving met expliciete governance-, beveiligings- en beheerkeuzes.
kind: procedure
platform: Azure
difficulty: gevorderd
tech: [Azure, Cloud Adoption Framework]
tags: [landing-zone, cloud, governance]
related: [cloudmodellen-iaas-paas-saas-hybride, data-classificatie-retentieplan, avg-gdpr-privacy-voor-it-beheer]
status: official
source: Microsoft Cloud Adoption Framework, Azure landing zones | https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/ | official | 2026-12-01
---

Een Azure landing zone is een architectuurfundament voor governance, beveiliging en schaalbare workloadomgevingen. Microsoft onderscheidt een platform landing zone voor gedeelde centrale mogelijkheden en workload landing zones voor afzonderlijke workloads. Pas de referentiearchitectuur aan de eisen en bestaande verantwoordelijkheden van de organisatie aan.

## Ontwerpbesluiten

1. **Inventariseer eisen:** leg identiteit, netwerkconnectiviteit, gegevenslocatie, compliance, beheer, kostenverantwoordelijkheid en operationele eigenaars vast.
2. **Bepaal platform- en workloadgrens:** beslis welke gedeelde functies centraal worden beheerd en welke workloadteams zelf beheren.
3. **Ontwerp resource-organisatie:** bepaal management group- en subscriptionstructuur op basis van eigenaarschap, beleid, facturering en isolatiebehoefte.
4. **Ontwerp identiteit en toegang:** leg beheerdersrollen, workloadidentiteiten, privilegegrenzen en reviewproces vast volgens het organisatiebeleid.
5. **Ontwerp netwerk en connectiviteit:** beschrijf ingress, egress, naamresolutie, hybride verbindingen, segmentatie en foutdomeinen. Laat netwerkkeuzes aansluiten op bestaand IP- en netwerkontwerp.
6. **Ontwerp governance:** koppel policies en tags aan concrete controls; definieer uitzonderingen, eigenaar en vervaldatum.
7. **Ontwerp beheer en automatisering:** leg logging, monitoring, back-upverantwoordelijkheid, deployments en configuratiebeheer vast.
8. **Valideer met een representatieve workload:** toets of de basis veilig genoeg is zonder onnodige blokkades voor workloadteams.

## Besluitregistratie

Bewaar per ontwerpgebied de behoefte, gekozen optie, alternatieven, eigenaar en open risico's. Gebruik Microsofts landing-zone design areas als controlelijst; neem een referentiearchitectuur niet blind over. De uiteindelijke implementatie hangt af van contracten, regio's, bestaande tenantstructuur en actuele platformmogelijkheden.

> [!LET OP] Een landing zone is geen eenmalige installatie. Wijs beheer- en beleidsverantwoordelijkheid toe voordat workloads erop worden geplaatst.

***

---
id: cloudkosten-governance-tags-budgetten
title: Cloudkosten governance ontwerpen met tagging en budgetten
category: ontwerp
subcategory: Cloud governance
description: Ontwerp kostenverantwoordelijkheid, toewijzing en signalering voor cloudresources.
kind: procedure
platform: Cloud
difficulty: gemiddeld
tech: [FinOps, cloud governance]
tags: [kosten, budgetten, tagging]
related: [tco-kostenraming-hardware-cloud-advies, cloudmodellen-iaas-paas-saas-hybride]
status: official
source: Microsoft Cost Management, Overview of Cost Management | https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/overview-cost-management | official | 2026-12-01
---

Kostenbeheer begint bij de architectuur: resources moeten aan een eigenaar, workload en kostenverantwoordelijkheid te koppelen zijn. Tags en budgetmeldingen ondersteunen zichtbaarheid en signalering, maar zijn geen vervanging voor budgetgoedkeuring, capaciteitskeuzes of factuurcontrole.

## Ontwerp een bruikbaar model

1. Definieer verplichte dimensies, bijvoorbeeld workload, eigenaar, kostenplaats, omgeving en gegevensclassificatie. Beperk de set tot velden die daadwerkelijk worden gebruikt.
2. Leg toegestane waarden, hoofdlettergebruik, eigenaar van de taxonomie en uitzonderingsproces vast.
3. Bepaal waar tags worden afgedwongen of overgenomen. Controleer wat niet automatisch wordt getagd en hoe gedeelde platformkosten worden verdeeld.
4. Koppel kostenviews aan budgethouders. Stel budgetten en meldingen af op rapportageperiode, kostenbereik, ontvangers en benodigde actie.
5. Definieer hoe afwijkingen worden beoordeeld: onverwachte groei, ongebruikte resources, verkeerde eigenaar of onjuiste verdeling.
6. Test de rapportage op steekproeven en vergelijk toewijzing met de werkelijke organisatie- en factuurstructuur.

## Governance-ritme

Houd periodieke reviews met technische en financiële eigenaren. Registreer een afwijking als actie met eigenaar en datum; wijzig niet automatisch productiecapaciteit op basis van alleen een kostenalarm. Als gedeelde kosten worden verdeeld, documenteer de verdeelsleutel en welke kostensoorten erbuiten vallen.

Microsoft Cost Management beschrijft tags, budgetten en kostenallocatie voor Azure. Ondersteuning en gedrag kunnen per cloudprovider, scope en kostensoort verschillen; controleer de actuele platformdocumentatie bij implementatie.

> [!LET OP] Een budgetmelding is doorgaans een signaal om te beoordelen, geen harde technische limiet. Ontwerp afzonderlijke maatregelen als daadwerkelijke begrenzing vereist is.

***

---
id: api-contract-versiebeheer-ontwerp
title: API-contracten ontwerpen en versiebeleid vastleggen
category: ontwerp
subcategory: Integratieontwerp
description: Leg interfaces, foutgedrag, compatibiliteit en wijzigingsbeleid vast voordat systemen aan elkaar worden gekoppeld.
kind: template
platform: API-integraties
difficulty: gevorderd
tech: [REST, OpenAPI, API-design]
tags: [api, contract, versiebeheer]
related: [architectuur-besluitregistratie-adr, requirements-verzamelen, technische-risicoanalyse]
status: official
source: Microsoft REST API Guidelines | https://github.com/microsoft/api-guidelines/blob/vNext/Guidelines.md | official | 2026-12-01
---

Een API-contract maakt afspraken tussen producent en afnemer expliciet. Het voorkomt dat teams alleen op basis van een implementatie of mondelinge kennis integreren. Dit artikel beschrijft een ontwerpchecklist; specifieke conventies moeten aansluiten op de gekozen API-stijl en organisatie.

## Contractinhoud

- **Doel en eigenaarschap:** benoem API-eigenaar, consumenten, lifecycle en supportcontact.
- **Resources en bewerkingen:** beschrijf resource-identiteit, toegestane bewerkingen en betekenis van velden.
- **Schema:** leg typen, verplichte velden, nullability, enumeraties, validatie en voorbeelden vast.
- **Authenticatie en autorisatie:** documenteer verwachte identiteit en scopes/rollen zonder geheimen in het contract op te nemen.
- **Foutmodel:** definieer machineleesbare foutcodes, status, herstelbaarheid en veilige foutdetails.
- **Paginering en limieten:** beschrijf omvangsgrenzen, voortzetting en eventueel throttlinggedrag.
- **Compatibiliteit:** benoem welke wijzigingen achterwaarts compatibel zijn en hoe incompatibele wijzigingen worden aangekondigd en uitgefaseerd.
- **Observability en support:** beschrijf correlatie-ID's, logginggrenzen en informatie voor support zonder gevoelige data te lekken.

## Review en beheer

Beheer het contract versieerbaar naast implementatie of in een gedeelde API-catalogus. Laat ten minste een producer en een consumer contractwijzigingen beoordelen. Test compatibiliteit met representatieve clients en leg vast wie een verwijdering of migratie goedkeurt.

| Reviewvraag | Bewijs |
|---|---|
| Is elk veld eenduidig gedefinieerd? | Schema en voorbeelden |
| Kan een bestaande client een wijziging verwerken? | Compatibiliteitstest of expliciet breekwijzigingsplan |
| Kan een fout veilig worden onderzocht? | Foutmodel en correlatieafspraak |

> [!VERIFIEER] Microsofts richtlijnen zijn geschreven voor Microsoft API-ontwerp en zijn niet automatisch bindend voor iedere organisatie of API-stijl. Leg de gekozen conventies expliciet vast.

***

---
id: threat-model-dataflow-vertrouwensgrenzen
title: Threat model opstellen met dataflows en vertrouwensgrenzen
category: ontwerp
subcategory: Securityarchitectuur
description: Breng systeemcomponenten, gegevensstromen en trust boundaries in kaart om dreigingen vroeg in het ontwerp te bespreken.
kind: procedure
platform: IT-architectuur
difficulty: gevorderd
tech: [OWASP, STRIDE, dataflow]
tags: [threat-model, security, trust-boundary]
related: [technische-risicoanalyse, data-classificatie-retentieplan, architectuur-besluitregistratie-adr]
status: official
source: OWASP Threat Modeling Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html | official | 2026-12-01
---

Een threat model maakt beveiligingsaannames bespreekbaar voordat een systeem in productie staat. OWASP beschrijft onder meer decompositie, dreigingsidentificatie en -prioritering, maatregelen en review. Een dataflowdiagram kan componenten, gegevensstromen, gegevensopslag, externe partijen en vertrouwensgrenzen zichtbaar maken.

## Sessie uitvoeren

1. Baken systeem, gegevens, gebruikers en relevante externe afhankelijkheden af.
2. Teken een actueel overzicht van processen, stores, externe entiteiten en gegevensstromen.
3. Markeer waar vertrouwen of bevoegdheden veranderen, zoals een internetgrens, tenantgrens, service-identiteit of beheerpad.
4. Benoem voor elk onderdeel en elke stroom wat kan worden misbruikt. STRIDE is een bruikbare techniek voor technische ontwerpen, maar niet de enige methode.
5. Prioriteer bevindingen met de afgesproken risicomethode en leg aannames, bestaande beheersmaatregelen en resterend risico vast.
6. Wijs maatregelen toe aan een eigenaar en volg ze via het bestaande risico- of backlogproces.
7. Herhaal de review na wezenlijke architectuurwijzigingen of nieuwe dreigingsinformatie.

## Resultaat

Bewaar scope, deelnemers, diagramversie, dreigingen, prioriteit, maatregelen, eigenaar, besluit en herzieningsmoment. Houd het diagram leesbaar; detailleer alleen waar dit een bedreiging of maatregel verduidelijkt.

> [!LET OP] Een workshop of ingevulde STRIDE-lijst bewijst niet dat een systeem veilig is. Laat bevindingen beoordelen door passende security- en productverantwoordelijken en verifieer maatregelen in ontwerp en implementatie.

***

---
id: configuratiebaseline-driftbeheer
title: Configuratiebaseline en driftbeheer ontwerpen
category: ontwerp
subcategory: Configuratiebeheer
description: Leg goedgekeurde configuratiestanden, afwijkingen en wijzigingsverantwoordelijkheid beheersbaar vast.
kind: procedure
platform: IT-infrastructuur
difficulty: gemiddeld
tech: [configuratiebeheer, baseline]
tags: [baseline, configuratie, drift]
related: [serverinventarisatie-sjabloon, wijzigingsbeheer-rfc-sjabloon, technische-risicoanalyse]
status: official
source: NIST SP 800-128, Security-Focused Configuration Management | https://csrc.nist.gov/pubs/sp/800/128/upd1/final | official | 2026-12-01
---

Een configuratiebaseline beschrijft een goedgekeurde toestand waartegen wijzigingen en afwijkingen kunnen worden beoordeeld. Definieer de scope en verantwoordelijke teams; een baseline is geen momentopname die automatisch voor elk systeemtype geldt.

## Baseline ontwerpen

1. Selecteer systemen of configuratie-items en wijs een eigenaar aan.
2. Leg vast welke eigenschappen worden beheerd, zoals versie, beveiligingsinstelling, netwerkparameter of softwarepakket.
3. Noteer de bron van waarheid, goedkeuringsstatus, ingangsdatum en toepasselijke uitzonderingen.
4. Bepaal hoe wijzigingen worden aangevraagd, getest, goedgekeurd en uitgerold.
5. Ontwerp detectie van drift: welke gegevens worden vergeleken, hoe vaak, wie afwijkingen beoordeelt en hoe false positives worden afgehandeld.
6. Bepaal herstelbeleid per instelling. Corrigeer niet automatisch elke afwijking wanneer die mogelijk een bewust goedgekeurde noodwijziging of bedrijfsvereiste is.
7. Bewaar bewijs van beoordeling en periodieke herziening.

| Veld | Voorbeeldwaarde |
|---|---|
| Configuratie-item | Applicatieservergroep productie |
| Baseline-eigenaar | Platformteam |
| Bronversie | Goedgekeurde configuratierelease |
| Afwijkingsroute | Registreren, classificeren, eigenaar toewijzen |
| Uitzondering | Reden, goedkeurder, vervaldatum |

NIST SP 800-128 behandelt security-focused configuratiebeheer van informatiesystemen. Vertaal zulke richtlijnen naar de scope, risico's en technische mogelijkheden van de eigen omgeving.

> [!LET OP] Scheid detectie, goedkeuring en herstel. Onbedoeld automatisch terugzetten kan beschikbaarheid verstoren of een noodzakelijke uitzondering ongedaan maken.

***

---
id: technische-schuld-register-prioriteren
title: Technische schuld registreren en prioriteren
category: ontwerp
subcategory: Architectuurbeheer
description: Maak technische schuld zichtbaar met impact, eigenaar en een onderbouwde aanpak voor opvolging.
kind: template
platform: IT-ontwikkeling en beheer
difficulty: gemiddeld
tech: [technische schuld, architectuur]
tags: [technische-schuld, prioritering, lifecycle]
related: [technische-risicoanalyse, it-platform-lifecycle-eol, architectuur-besluitregistratie-adr]
status: practice
source: Technical Debt | https://martinfowler.com/bliki/TechnicalDebt.html | practice | 2026-12-01
---

Technische schuld is een bewuste of onbewuste ontwerp- of implementatiekeuze die later extra werk of beperkingen veroorzaakt. Een register helpt teams de consequenties zichtbaar te maken; het is geen oordeel dat iedere afwijking onmiddellijk moet worden weggewerkt.

## Registreer per item

- systeem, component en concrete schuld;
- oorzaak en context, inclusief waarom de huidige oplossing is gekozen;
- gevolgen voor wijzigingen, betrouwbaarheid, beveiliging, ondersteuning of kosten;
- bewijs of voorbeelden, zoals terugkerende handmatige stappen of beperkte testbaarheid;
- eigenaar, afhankelijkheden en voorgestelde oplossingsrichting;
- inspanningsinschatting en gevolgen van uitstel;
- moment of gebeurtenis waarop herbeoordeling nodig is.

## Prioriteren

Beoordeel impact en waarschijnlijkheid in de eigen context. Neem mee of het item een blokkade vormt voor gepland werk, een ondersteunde leverancier, een beveiligingsmaatregel of herstelbaarheid. Rangschik niet alleen op ouderdom of technische elegantie. Bespreek de prioriteit met product-, platform- en service-eigenaren en koppel werk aan een concrete roadmap of wijzigingsbesluit.

Sluit een item wanneer het is opgelost of wanneer de organisatie expliciet heeft besloten de schuld te accepteren. Leg bij acceptatie de verantwoordelijke, reden en herzieningsdatum vast. Een besluit kan later opnieuw worden beoordeeld als aannames, risico of gebruik verandert.

| Item | Impact | Eigenaar | Besluit | Herziening |
|---|---|---|---|---|
| [Concrete beperking] | [Wie of wat wordt geraakt?] | [Rol/team] | [Oplossen/aanvaarden/onderzoeken] | [Datum of trigger] |

> [!INFO] Houd het register klein genoeg om regelmatig te beoordelen. Een lijst zonder eigenaar of besluitproces verandert technische schuld in een archief.

***

---
id: veilige-releasepatronen-bluegreen-canary
title: Veilige releasepatronen kiezen: blue-green, canary en gefaseerd
category: ontwerp
subcategory: Releaseontwerp
description: Kies een uitrolpatroon op basis van impact, terugvalmogelijkheden, meetbaarheid en infrastructuurbeperkingen.
kind: concept
platform: Applicatie- en platformdiensten
difficulty: gevorderd
tech: [blue-green, canary, releases]
tags: [release, rollback, uitrolstrategie]
related: [otap-straat-ontwikkel-test-acceptatie-productie, implementatie-testplan-sjabloon, monitoring-alerting-ontwerp]
status: official
source: Microsoft Azure Well-Architected Framework, Safe deployment practices | https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments | official | 2026-12-01
---

Een releasepatroon beperkt de impact van een wijziging en maakt gecontroleerde evaluatie mogelijk. Geen patroon levert op zichzelf nul uitval of eenvoudige rollback op; ontwerp ook voor datamigraties, afhankelijkheden, configuratie en gebruikerssessies.

| Patroon | Werking | Past wanneer | Ontwerp aandachtspunt |
|---|---|---|---|
| Gefaseerde/ring-uitrol | Versie wordt stapsgewijs aan groepen aangeboden | Gebruikersgroepen of locaties zijn te scheiden | Selectiecriteria en stopbesluit per ring |
| Canary | Beperkt deel van verkeer of gebruikers krijgt eerst de wijziging | Relevante gezondheidsmetingen en verkeerssturing bestaan | Representatieve steekproef en evaluatievenster |
| Blue-green | Twee omgevingen maken gecontroleerde verkeersomschakeling mogelijk | Dubbele capaciteit en compatibele toestand haalbaar zijn | Dataconsistentie, omschakeling en terugschakeling |
| Rolling | Instances worden in batches vervangen | De dienst meerdere gezonde instances kan behouden | Capaciteitsmarge en versiecompatibiliteit |

## Beslis- en terugvalplan

1. Bepaal gebruikersimpact, foutdomein en welke groep als eerste kan worden blootgesteld.
2. Controleer of de oude en nieuwe versie gelijktijdig kunnen werken met databases, berichten, schema's en clients.
3. Definieer vooraf meetbare stopcriteria en wie de uitrol mag pauzeren.
4. Beschrijf terugvalstappen en wie beslist. Test die stappen; alleen een deployment terugdraaien herstelt niet noodzakelijk data of externe effecten.
5. Kies het patroon dat de gewenste isolatie biedt binnen beschikbare capaciteit en platformfuncties.
6. Oefen de procedure en registreer wat na de eerste uitrol moet worden aangepast.

Microsofts Well-Architected-richtlijn beschrijft onder meer progressive/canary en blue-green benaderingen. Beschikbare mogelijkheden en exacte stappen zijn productspecifiek; verifieer ze voor de gekozen hostingdienst.

> [!LET OP] Een rollback kan onveilig zijn als een schema- of datamigratie niet achterwaarts compatibel is. Beoordeel applicatie en gegevenswijzigingen samen.
