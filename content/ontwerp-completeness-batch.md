---
id: operational-readiness-acceptatie
title: Operationele gereedheid beoordelen vóór ingebruikname
category: ontwerp
subcategory: Oplevering en beheer
description: Beoordeel vóór productie of beheer, support, beveiliging, herstel en monitoring klaar zijn en leg een onderbouwd go/no-go-besluit vast.
kind: template
platform: IT-diensten en infrastructuur
difficulty: gemiddeld
tech: [Service transition, operations, monitoring, beheer]
tags: [operationele acceptatie, operational readiness, productie, go-live, beheeracceptatie]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [acceptatietest-uat-fat-sat-checklist, beheerhandleiding-overdracht-checklist, implementatie-testplan-sjabloon, monitoring-alerting-ontwerp, backup-herstelprocedure, runbook-standaardprocedure-sop-sjabloon]
status: general
errorcodes: []
source: Google SRE - Production Readiness Reviews | https://sre.google/sre-book/evolving-sre-engagement-model/ | official | 2026-12-01
---
## Doel

Een geslaagde gebruikerstest bewijst niet automatisch dat een dienst veilig en beheersbaar in productie kan. Een operationele gereedheidsbeoordeling (operational readiness review, ORR) controleert of de ontvangende beheer- en supportteams de dienst kunnen bewaken, ondersteunen en herstellen.

Gebruik deze checklist als aanvulling op functionele acceptatie, implementatieplan en beheerhandleiding. De inhoud is een startpunt; stem de criteria af op impact en risico.

## Beoordelingsgebieden

| Gebied | Controleer | Bewijs of eigenaar |
| --- | --- | --- |
| Dienst en eigenaarschap | Is er een service owner, technisch eigenaar, supportgroep en escalatiecontact? | Contactlijst en verantwoordelijkheden |
| Monitoring en incidenten | Zijn signalen, drempels, meldroutes en diagnose-informatie bekend? | Dashboard, alerttest, incidentprocedure |
| Herstel en continuïteit | Zijn back-up, restore, afhankelijkheden, hersteldoelen en rollback getest of expliciet geaccepteerd? | Hersteltest, rollbackplan, bekende beperkingen |
| Toegang en beveiliging | Zijn beheeraccounts, toegangsrechten, geheimen, logging en beveiligingsmaatregelen geregeld? | Toegangsreview en beveiligingscontrole |
| Capaciteit en prestaties | Is er een bekende baseline en zijn groei- en capaciteitsrisico's benoemd? | Meetgegevens en capaciteitsafspraken |
| Support en kennis | Kan de servicedesk het probleem herkennen en naar de juiste groep routeren? | Kennisartikel, runbook en training |
| Wijzigingen en lifecycle | Is duidelijk hoe updates, wijzigingen, leveranciersmeldingen en einde-ondersteuning worden opgevolgd? | Eigenaar, kalender en procedure |
| Gebruikers en communicatie | Zijn impact, supportvenster, bekende beperkingen en communicatieplan klaar? | Gebruikersbericht en supportrooster |

## Besluitprocedure

1. **Bepaal scope en impact.** Noteer welke dienst, gebruikersgroepen, gegevens, locaties en externe afhankelijkheden worden beoordeeld.
2. **Wijs eigenaren toe.** Laat service owner, beheer, support, security en relevante leverancier ieder hun eigen criteria bevestigen.
3. **Verzamel bewijs.** Noteer per criterium het bewijs, de datum, eigenaar en resultaat. Een vinkje zonder controleerbaar bewijs is geen acceptatie.
4. **Registreer afwijkingen.** Leg ontbrekende controles, risico, impact, tijdelijke maatregel, verantwoordelijke en uiterste oplosdatum vast.
5. **Beslis volgens vooraf afgesproken criteria.** Leg `go`, `go met voorwaarden` of `no-go` vast met beslisser, datum en voorwaarden. Een open hoog risico vereist expliciete acceptatie door de bevoegde eigenaar.
6. **Plan nazorg.** Leg hypercare-periode, monitoring, supportbezetting, evaluatiemoment en criteria voor overdracht naar regulier beheer vast.

## Compact registratiesjabloon

| Veld | In te vullen |
| --- | --- |
| Dienst en release | Naam, versie, omgeving |
| Beoordelingsdatum | Datum, deelnemers en besluitbevoegdheid |
| Open voorwaarden | Risico, maatregel, eigenaar en einddatum |
| Besluit | Go/no-go, motivering en ondertekenaars |
| Nazorg | Periode, contactpunt, evaluatie en afsluitcriterium |

> [!LET OP] ORR is geen vervanging van acceptatietesten of formele security-, privacy- en wijzigingsgoedkeuring. Gebruik de bestaande processen en leg vast welke beoordeling welk bewijs oplevert.

***

---
id: it-platform-lifecycle-eol
title: IT-platform lifecycle en einde-ondersteuning plannen
category: ontwerp
subcategory: Beheer en lifecycle
description: Breng software- en platformversies, leveranciersdeadlines, afhankelijkheden, risico's en migratiebesluiten samen in een beheersbare lifecycle-roadmap.
kind: procedure
platform: IT-infrastructuur en clouddiensten
difficulty: gemiddeld
tech: [Assetbeheer, lifecyclebeheer, migratieplanning]
tags: [lifecycle, end of life, end of support, eol, eos, platform, migratie]
wp: [B1-K2-W1, B1-K3-W1]
related: [serverinventarisatie-sjabloon, cmdb-assetbeheer-onboarding-offboarding, migratieplan-opstellen, technische-risicoanalyse, wijzigingsbeheer-rfc-sjabloon, capaciteitsplanning]
status: general
errorcodes: []
source: Microsoft Learn - Microsoft Lifecycle Policy | https://learn.microsoft.com/en-us/lifecycle/ | official | 2026-12-01
source: Microsoft Learn - Product End of Support and Retirements | https://learn.microsoft.com/en-us/lifecycle/overview/product-end-of-support-overview | official | 2026-12-01
---
## Doel

Een lifecycle-roadmap maakt zichtbaar welke platforms ondersteuning verliezen, welke diensten daarvan afhangen en wanneer een organisatie moet upgraden, vervangen, migreren of uitfaseren. Leg per product de exacte lifecycle vast via de leverancier; neem geen algemene supporttermijn aan voor een hele productfamilie.

## Inventarisatie

Verzamel per product of dienst minimaal:

- productnaam, editie, versie/build en licentie- of servicemodel;
- omgeving, locatie, eigenaar en technisch beheerteam;
- bedrijfsdiensten, interfaces, clients, databases en leveranciers die ervan afhangen;
- leverancier, supportstatus, laatste bekende supportdatum en bronlink;
- huidige kwetsbaarheden, supportbeperkingen en operationele afhankelijkheden;
- contract- en licentieverval, kosten, migratievenster en beschikbare opvolger.

Controleer de deadline op de officiële productpagina. Noteer wanneer die is gecontroleerd en plan een hercontrole, omdat cloudservices en moderne lifecycleproducten andere wijzigingsmodellen kunnen gebruiken dan producten met vaste datums.

## Beslisopties

| Optie | Wanneer onderzoeken | Belangrijkste toets |
| --- | --- | --- |
| Upgraden | Er is een ondersteunde opvolgversie en de toepassing blijft passend | Compatibiliteit, testdekking, hardware en licenties |
| Vervangen | Het product voldoet niet meer aan functionele of technische eisen | Alternatieven, data- en integratiemigratie, exitkosten |
| Migreren naar een dienst | De dienst kan naar een SaaS- of cloudplatform verhuizen | Identiteit, netwerk, gegevenslocatie, contract, exit en beheer |
| Tijdelijk risico accepteren | Er is geen haalbare opvolger binnen de deadline | Formele eigenaar, compenserende maatregelen, einddatum en herbeoordeling |
| Uitfaseren | De functie of afhankelijkheid is niet meer nodig | Dataretentie, archivering, accounts, DNS, certificaten en contractbeëindiging |

## Roadmap maken

1. Sorteer systemen op supportdatum, bedrijfsimpact, blootstelling aan internet, gegevensgevoeligheid en migratiecomplexiteit.
2. Groepeer afhankelijkheden tot migratiegolven; voorkom dat een database, identity-provider of netwerkdienst los van de afhankelijke applicaties wordt gepland.
3. Bepaal voor elke golf de gewenste optie, voorlopige planning, eigenaar, budget, test- en rollbackbehoefte.
4. Benoem expliciet de risico's van uitstel, waaronder ontbrekende beveiligingsupdates of vendor-support. Koppel elk uitstel aan een bevoegde risicobeslisser en een vervaldatum.
5. Herzie de roadmap periodiek en bij contract-, leveranciers- of architectuurwijzigingen.

## Voorbeeldvelden voor een register

| Product | Versie | Supporteinde | Dienstowner | Afhankelijkheden | Besluit | Doeldatum | Risico-eigenaar |
| --- | --- | --- | --- | --- | --- | --- | --- |
| In te vullen | In te vullen | Bron en datum toevoegen | In te vullen | Applicaties/interfaces | Upgrade, vervang, migreer, uitfaseer | In te vullen | In te vullen |

> [!VERIFIEER] Einde-ondersteuningsdatums en supportvoorwaarden veranderen per product, versie, editie, regio en contract. Verifieer deze in de actuele leveranciersbron voordat je een planning of risico-score vaststelt.

***

---
id: it-leveranciersbeoordeling-matrix
title: IT-leveranciers en producten objectief beoordelen
category: ontwerp
subcategory: Advies en selectie
description: Vergelijk IT-leveranciers en producten met vooraf vastgestelde functionele, technische, beveiligings-, privacy-, beheer- en exitcriteria.
kind: template
platform: IT-inkoop en ontwerp
difficulty: gemiddeld
tech: [Leveranciersbeheer, productselectie, risicoanalyse]
tags: [leverancier, vendor assessment, productselectie, inkoop, beoordelingsmatrix, exitstrategie]
wp: [B1-K2-W1, B1-K3-W1]
related: [requirements-verzamelen, tco-kostenraming-hardware-cloud-advies, technische-risicoanalyse, avg-gdpr-privacy-voor-it-beheer, migratieplan-opstellen]
status: general
errorcodes: []
source: NIST SP 800-161 Rev. 1 Update 1 - Cybersecurity Supply Chain Risk Management Practices | https://csrc.nist.gov/pubs/sp/800/161/r1/upd1/final | official | 2026-12-01
---
## Doel

Een leveranciersbeoordeling maakt keuzes controleerbaar en voorkomt dat een demo of lage aanschafprijs de volledige beslissing bepaalt. Definieer eerst de eisen en gewichten; beoordeel daarna alle kandidaten met dezelfde vragen en bewijsstandaard.

## Beoordelingsgebieden

| Gebied | Voorbeeldvragen | Bewijs |
| --- | --- | --- |
| Functionele eisen | Welke must-have use-cases worden ondersteund? Wat ontbreekt? | Demo met scenario's, productdocumentatie |
| Architectuur en integratie | Past het product bij identiteit, netwerk, dataformaten en bestaande interfaces? | Architectuurreview, API- en integratietest |
| Beveiliging en privacy | Hoe worden toegang, logging, encryptie, kwetsbaarheden en incidenten beheerd? | Securitydocumentatie, contractbijlagen, assessment |
| Beschikbaarheid en support | Welke supportvensters, escalaties, herstelafspraken en statusmeldingen zijn inbegrepen? | SLA, supportmatrix, referenties |
| Beheer en lifecycle | Hoe worden updates, configuratie, monitoring en einde-ondersteuning afgehandeld? | Lifecyclebeleid, beheerhandleiding, roadmap |
| Kosten en contract | Wat zijn implementatie-, licentie-, gebruiks-, support- en exitkosten? | TCO-berekening en contractvoorstel |
| Exit en portabiliteit | Hoe exporteer en verwijder je gegevens, configuratie en accounts bij vertrek? | Exitplan, exportformaat, contractuele afspraken |
| Leveranciersrisico | Welke onderleveranciers, afhankelijkheden en continuïteitsrisico's zijn relevant? | Leveranciersverklaring, continuïteits- en risicoanalyse |

## Werkwijze

1. Leid beoordelingscriteria af uit goedgekeurde requirements en label elk criterium als must-have, gewogen voorkeur of uitsluitingscriterium.
2. Spreek beoordelingsschaal en bewijsregels vooraf af. Bijvoorbeeld: `0 = ontbreekt`, `1 = deels`, `2 = aantoonbaar voldoet`; pas deze schaal consistent toe en behandel ontbrekend bewijs niet automatisch als voldoende.
3. Vraag alle kandidaten dezelfde antwoorden en demonstraties te geven. Leg per score de bron, evaluator en onzekerheid vast.
4. Test kritieke integraties of beheerprocessen in een afgebakende proef. Gebruik synthetische of goedgekeurde testdata.
5. Maak een gevoeligheidsanalyse: verandert de rangorde wanneer gewichten of onzekere aannames anders uitvallen?
6. Leg besluit, afwegingen, restrisico's, contractvoorwaarden en afwijzingsgronden vast. Betrek inkoop, security, privacy, architectuur en juridisch advies volgens het interne beleid.

## Compacte scorematrix

| Criterium | Gewicht | Kandidaat A | Kandidaat B | Bewijs/opmerking |
| --- | --- | --- | --- | --- |
| Must-have: in te vullen | Uitsluiting | Voldoet / voldoet niet | Voldoet / voldoet niet | Bron en testresultaat |
| Integratie | In te vullen | 0-2 | 0-2 | In te vullen |
| Beheer en support | In te vullen | 0-2 | 0-2 | In te vullen |
| Security en privacy | In te vullen | 0-2 | 0-2 | In te vullen |
| Exit en data-export | In te vullen | 0-2 | 0-2 | In te vullen |

> [!LET OP] Een totaalscore vervangt geen risico- of contractreview. Een must-have die niet wordt gehaald kan niet worden gecompenseerd door hoge scores op andere criteria.

> [!VERIFIEER] NIST SP 800-161 is cybersecurity supply-chainrichtlijn, geen universele inkoopnorm of wettelijke eis voor iedere organisatie. Pas onderdelen proportioneel toe op de eigen sector en governance.

***

---
id: data-classificatie-retentieplan
title: Gegevens classificeren en bewaartermijnen vastleggen
category: ontwerp
subcategory: Compliance en privacy
description: Ontwerp een gegevensclassificatie en retentiematrix met eigenaarschap, toegangsmaatregelen, bewaardoel en gecontroleerde verwijdering per datacategorie.
kind: template
platform: Organisatiebrede gegevensverwerking
difficulty: gevorderd
tech: [Data governance, privacy, informatiebeveiliging]
tags: [data-classificatie, retentie, bewaartermijn, gegevensbeheer, AVG, verwijdering]
wp: [B1-K2-W1, B1-K3-W1]
related: [avg-gdpr-privacy-voor-it-beheer, backup-herstelprocedure, back-ups-beschermen-tegen-ransomware, technische-risicoanalyse, beheerhandleiding-overdracht-checklist]
status: general
errorcodes: []
source: EUR-Lex - Verordening (EU) 2016/679, artikel 5 | https://eur-lex.europa.eu/eli/reg/2016/679/oj | official | 2026-12-01
---
## Doel

Classificatie beschrijft hoe gegevens behandeld moeten worden. Een retentieschema beschrijft waarom gegevens worden bewaard, wie daarvoor verantwoordelijk is en wanneer verwijdering of herbeoordeling plaatsvindt. Dit zijn organisatiekeuzes die moeten aansluiten op wetgeving, contracten, bedrijfsdoelen en beveiligingsbeleid.

De AVG noemt onder meer doelbinding, dataminimalisatie en opslagbeperking als beginselen voor persoonsgegevens. Deze beginselen geven geen universele bewaartermijn voor alle soorten data. Laat specifieke juridische termijnen en uitzonderingen door de privacy- of juridische functie vaststellen.

## Ontwerpstappen

1. **Inventariseer gegevens en systemen.** Leg vast welke gegevens worden verwerkt, waar ze staan, wie ze gebruikt, welke applicaties ze kopiëren en welke partijen ze ontvangen.
2. **Wijs een eigenaar aan.** De business- of data-eigenaar bepaalt doel, gebruik, toegangsgroep, bewaarbehoefte en verwijderbesluit; IT implementeert de afgesproken controles.
3. **Definieer classificatieniveaus.** Stel een beperkt aantal niveaus vast met concrete voorbeelden en afhandelregels. De namen hieronder zijn slechts voorbeeldlabels, geen wettelijke classificatie.
4. **Stel bewaarschema vast.** Per categorie documenteer je doel, triggerdatum, termijn of beoordelingsmoment, juridische/contractuele grondslag, bewaareigenaar en verwijderactie.
5. **Breng kopieën en uitzonderingen in kaart.** Neem exports, testomgevingen, mailboxen, logs, archieven, back-ups en derde partijen mee. Leg vast hoe een juridische bewaarplicht of hold verwijdering tijdelijk kan blokkeren.
6. **Implementeer en test.** Configureer toegang en retentie in de relevante systemen, test met representatieve gegevens en controleer bewijs van verwijdering of geanonimiseerde archivering.
7. **Herbeoordeel periodiek.** Controleer wijzigingen in doel, wetgeving, contract, systeem, leverancier en gegevensgebruik.

## Voorbeeldmatrix

| Gegevensgroep | Classificatie (voorbeeld) | Eigenaar | Bewaarreden | Termijn/trigger | Toegang en opslag | Verwijdering/herbeoordeling |
| --- | --- | --- | --- | --- | --- | --- |
| Publieke website-inhoud | Publiek | In te vullen | Publicatie | In te vullen | Publicatierechten | Reviewdatum en archiefbeleid |
| Interne operationele documentatie | Intern | In te vullen | Bedrijfsvoering | In te vullen | Organisatieaccount en rol | Review bij wijziging dienst |
| Persoonsgegevens in klantdossier | Vertrouwelijk (voorbeeld) | In te vullen | Contractueel/doel vaststellen | Juridisch te bepalen | Beperkte rollen, logging | Gecontroleerde verwijdering of anonimisering |
| Beveiligings- of authenticatiegegevens | Beperkt (voorbeeld) | In te vullen | Beveiliging en onderzoek | In te vullen met privacy/security | Strikte toegang en beschermde opslag | Veilige verwijdering en auditspoor |

## Bewaartermijn is niet gelijk aan back-up

Een back-up is bedoeld voor herstel en kan eigen bewaarbeperkingen hebben; hij vervangt geen goedgekeurd retentieschema voor de actieve gegevensbron. Documenteer hoe verwijderingen, juridische holds en verlopen back-ups zich tot elkaar verhouden. Test dat verwijderde gegevens niet onbeperkt in exports, snapshots of leverancierssystemen blijven bestaan.

> [!VERIFIEER] Dit artikel is geen juridisch advies. De toepasselijke rechtsgrond, bewaartermijn, uitzonderingen, archivering en verwijderplicht verschillen per gegevenscategorie, sector en jurisdictie. Laat het schema toetsen door privacy/juridische functionarissen voordat je het als beleid toepast.

***

---
id: architectuur-besluitregistratie-adr
title: Architectuurbesluiten vastleggen met een ADR
category: ontwerp
subcategory: Architectuur en documentatie
description: Leg een architectuurbesluit, context, alternatieven en gevolgen vast in een kort Architecture Decision Record dat later terug te vinden en te herzien is.
kind: template
platform: IT-ontwerp en software-/infrastructuurprojecten
difficulty: gemiddeld
tech: [Architectuur, besluitvorming, documentatie]
tags: [ADR, architecture decision record, architectuurbesluit, ontwerpbesluit, besluitlogboek]
wp: [B1-K2-W1, B1-K3-W1]
related: [requirements-verzamelen, technische-risicoanalyse, netwerkdiagram-tekenen-conventies, beheerhandleiding-overdracht-checklist, wijzigingsbeheer-rfc-sjabloon]
status: general
errorcodes: []
source: AWS Prescriptive Guidance - Architectural decision records | https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/ | official | 2026-12-01
---
## Doel

Een Architecture Decision Record (ADR) legt één architectuurbesluit vast en waarom het is genomen. Het voorkomt dat teams dezelfde afweging telkens opnieuw doen of alleen de gekozen oplossing bewaren zonder context.

Gebruik een ADR voor keuzes met blijvende gevolgen, zoals een platform, integratiepatroon, identity-model, databank, hostingkeuze, beschikbaarheidsstrategie of belangrijke beveiligingsmaatregel. Een ADR is geen volledig technisch ontwerp, requirementsdocument of RFC voor de uitvoering van een wijziging.

## Werkwijze

1. Maak een ADR zodra een besluit architectuurbrede gevolgen heeft, vóórdat de implementatie het besluit feitelijk onomkeerbaar maakt.
2. Beschrijf het probleem en de context met de relevante eisen, beperkingen en betrokken systemen.
3. Noteer de reële alternatieven die zijn overwogen en de belangrijkste voor- en nadelen.
4. Leg de gekozen optie en redenen vast, inclusief gevolgen, risico's, aannames en vervolgacties.
5. Laat de juiste eigenaar of architect het besluit beoordelen en noteer status en datum.
6. Wijzig een geaccepteerde ADR niet stilzwijgend. Als een later besluit de keuze verandert, maak een nieuwe ADR en verwijs naar de vervangen ADR.
7. Bewaar ADR's dicht bij het ontwerp of de repository waar beheerders en opvolgende teams ze kunnen vinden.

## ADR-sjabloon

Neem per ADR de volgende velden op:

- **Titel en nummer:** een uniek nummer en een korte naam.
- **Status:** bijvoorbeeld voorgesteld, geaccepteerd, afgewezen of vervangen.
- **Datum en eigenaar:** wanneer besloten en wie verantwoordelijk is.
- **Context:** probleem, eisen, beperkingen en afhankelijkheden.
- **Besluit:** gekozen optie en motivering.
- **Alternatieven:** overwogen opties met voor- en nadelen.
- **Gevolgen:** effect op beheer, security, privacy, beschikbaarheid, kosten, integratie en lifecycle.
- **Vervolgacties:** actie, eigenaar en datum.
- **Relaties:** link naar de ADR die dit besluit vervangt, of naar het ontwerp en de RFC.

## Kwaliteitscontrole

- Is het besluit één duidelijke keuze en niet een verzameling losse onderwerpen?
- Is de context voldoende om de afweging later te begrijpen?
- Zijn belangrijke alternatieven en aannames zichtbaar?
- Zijn gevolgen voor beheer, security, kosten, migratie en exit benoemd?
- Zijn status, beslisser, datum en opvolgacties ingevuld?

> [!LET OP] Houd ADR's kort en verwijs naar detailontwerpen, requirements, risicoanalyses en RFC's. De ADR documenteert de afweging; het vervangt die onderliggende artefacten niet.

> [!VERIFIEER] Statusnamen en goedkeuringsrollen in dit sjabloon zijn een praktische conventie, geen universele norm. Stem ze af op de eigen architectuurgovernance.
