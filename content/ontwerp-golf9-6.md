---
id: ontwerp-enterprise-architectuur-togaf-archimate
title: Enterprise Architectuur en TOGAF/ArchiMate praktisch inzetten voor infrastructuurbesluiten
category: ontwerp
subcategory: Architectuur
description: Praktische aanpak om TOGAF-fasen en ArchiMate-lagen zonder papieren overhead in te zetten voor onderbouwde infrastructuur- en applicatiebesluiten.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance]
tags: [enterprise-architectuur, togaf, archimate, adm, bedrijfsarchitectuur, infrastructuurbesluiten, landschap, bouwblokken]
wp: [P2-K1-W1, P2-K2-W1]
related: [architectuur-besluitregistratie-adr, ontwerp-architecture-board-governance-proces, architectuurreview-proces-ontwerpen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Enterprise Architectuur (EA) verbindt bedrijfsdoelen met keuzes voor applicaties, data en infrastructuur. In de praktijk verzanden TOGAF en ArchiMate vaak in dikke documenten die niemand leest. Door beide raamwerken lichtgewicht toe te passen als beslisinstrument maak je afhankelijkheden direct zichtbaar, voorkom je eilandautomatisering en onderbouw je investeringen richting directie en beheer.

## TOGAF en ArchiMate pragmatisch koppelen

TOGAF biedt met de Architecture Development Method (ADM) een procescyclus van visie naar migratieplanning. ArchiMate levert de visuele modelleertaal om die lagen eenduidig te tekenen: bedrijfslaag (geel), applicatielaag (blauw) en technologielaag (groen). Voor infrastructuurbesluiten hoef je niet de volledige ADM-cyclus uit te schrijven; focus op de huidige situatie (Baseline), de gewenste eindsituatie (Target) en de overbrugging (Gap en Roadmap).

| EA-laag (ArchiMate) | Kernvraag bij infrastructuurbesluiten | Praktisch artefact | Betrokken rollen |
| --- | --- | --- | --- |
| Bedrijfslaag (Business) | Welke bedrijfsprocessen en SLA-eisen worden geraakt? | Proces- en ketenoverzicht | Proceseigenaar, directie |
| Applicatielaag (Application) | Welke applicaties en koppelingen leunen op deze infra? | Applicatielandschap en koppelvlakken | Applicatiebeheerder, informatieanalist |
| Technologielaag (Technology) | Welke servers, netwerken, cloud en security leveren dit? | Infrastructuur- en netwerkplaat | Infrastructuurarchitect, systeembeheerder |
| Motivatie en migratie | Welke wetgeving, risico's en tussenstappen sturen de keuze? | Principes, risico's en transitieroadmap | Enterprise-architect, CISO, projectleider |

## Aanpak en sjabloon

Start altijd vanuit een concreet beslisvraagstuk in plaats van het hele bedrijfslandschap in één keer te modelleren. Werk in vier korte stappen: breng de drijfveren in kaart, teken alleen de geraakte keten over de drie ArchiMate-lagen, voer een gap-analyse uit en leg het besluit vast in een Architecture Decision Record (ADR).

```text safe
Lichtgewicht TOGAF/ArchiMate Beslisdossier (1-pager sjabloon)
1. Aanleiding en bedrijfsdoel (TOGAF Fase A - Vision):
   - Strategisch doel / compliance-eis: [bijv. BIO, NIS2, kostenreductie]
   - Betrokken bedrijfsprocessen: [procesnamen + maximale uitvaltijd]
2. Impact over ArchiMate-lagen (Baseline -> Target):
   - Bedrijfslaag     : [welke diensten/gebruikers merken verandering]
   - Applicatielaag   : [geraakte applicaties, API's, databases]
   - Technologielaag  : [compute, storage, netwerk, IAM, logging]
3. Gap-analyse en architectuurprincipes:
   - Getoetst aan principes: [bijv. Cloud-first, Zero Trust, Standaard tenzij]
   - Belangrijkste gaps    : [ontbrekende redundantie, legacy-koppeling]
4. Transitie en besluit (TOGAF Fase E/F):
   - Gekozen optie + alternatieven
   - Migratiepad in tussenstappen (Plateau 1 -> Plateau 2)
   - Gekoppelde ADR-referentie: ADR-YYYY-NNN
```

## Voorbeeld

Een Nederlandse gemeente met 450 medewerkers wil haar verouderde on-premises file- en printinfrastructuur uitfaseren. In plaats van een maandenlange TOGAF-studie maakt de architect een gericht ArchiMate-ketenmodel van de drie lagen rondom zaakgericht werken, koppelt dit aan de BIO-principes en werkt twee migratieplateaus uit voor de directie.

```text output
EA-Beslisdossier: Uitfasering On-Premises Fileservers (Gemeente)
- Drijfveer         : Einde levensduur SAN (Q4), thuiswerken, BIO-classificatie BBN2
- Bedrijfslaag      : Zaakbehandeling Burgerzaken, Vergunningen, Staf (450 mdw)
- Applicatielaag    : Zaaksysteem (SaaS), DMS-koppeling, Office-suite
- Technologielaag   :
    Baseline        : 2x Windows Fileserver + DFS + VPN-concentrator
    Target          : SharePoint Online + Entra ID + Conditional Access + Purview DLP
- Gap-analyse       :
    1. Legacy GIS-bestanden (>2 GB) draaien niet soepel op SharePoint
    2. Lokale multifunctionals scannen nog via SMBv2 naar netwerkschijf
- Transitieplan     :
    Plateau 1 (Q2)  : Kantoorbestanden naar SharePoint + DLP-labels actief
    Plateau 2 (Q3)  : GIS-data naar Azure Files met Private Endpoint + scan-to-cloud
- Besluit           : Goedgekeurd met ADR-2026-014; SAN-vervanging geannuleerd
```

## Veelvoorkomende fouten

- **Het hele bedrijf eerst willen modelleren**: maandenlang alle applicaties en servers uittekenen leidt tot verouderde platen voordat het eerste besluit is genomen.
- **Alleen in de technologielaag tekenen**: zonder koppeling aan bedrijfsprocessen en applicaties begrijpt de directie de urgentie en kosten van een infrastructuurkeuze niet.
- **ArchiMate-symbolen door elkaar gebruiken**: het mixen van willekeurige vormen en relaties maakt modellen onleesbaar voor collega-architecten en audits.
- **Geen koppeling met projectuitvoering**: een doelarchitectuur die niet terugkomt in Project Start Architectuur (PSA) en ADR's blijft een papieren tijger.

## Controle achteraf

- Controleer of de gemaakte keuzes herleidbaar zijn naar ten minste twee vastgestelde bedrijfsdoelen of architectuurprincipes.
- Verifieer of elke geraakte applicatie en koppeling in de keten een aangewezen eigenaar heeft die het ontwerp heeft gereviewd.
- Controleer of het migratiepad concrete tussenstappen (plateaus) bevat zodat lopende dienstverlening niet wordt onderbroken.
- Leg het definitieve model en de verwijzing naar de bijbehorende ADR vast in de centrale architectuurrepository.
---
id: ontwerp-architecture-board-governance-proces
title: Architecture Review Board (ARB) inrichten met mandaat, waivers en besluitvorming
category: ontwerp
subcategory: Governance en advies
description: Inrichtingsontwerp voor een Architecture Review Board (ARB) met helder mandaat, toetsingscriteria, uitzonderingsprocedure (waivers) en transparante besluitvorming.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance]
tags: [arb, architecture-review-board, governance, waiver, uitzondering, besluitvorming, mandaat, compliance, review]
wp: [P2-K1-W1, B1-K3-W1]
related: [architectuurreview-proces-ontwerpen, architectuur-besluitregistratie-adr, ontwerp-enterprise-architectuur-togaf-archimate]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder formele toetsing kiest elk project zijn eigen clouddienst, database of beveiligingsaanpak, waardoor technische schuld en beheerlast razendsnel oplopen. Een Architecture Review Board (ARB) bewaakt de samenhang, veiligheid en beheerbaarheid van IT-ontwerpen zonder projecten onnodig te vertragen. Met een duidelijk mandaat en een strakke waiver-procedure blijft afwijken gecontroleerd en tijdelijk.

## Mandaat, samenstelling en beslistypen

Een effectieve ARB bestaat uit een compacte, vaste kern: de voorzitter (Lead/Enterprise Architect), een infrastructuurarchitect, een security-architect (CISO-afvaardiging), een domein- of applicatiearchitect en een vertegenwoordiger van IT-beheer. Projectleiders en leveranciers schuiven alleen aan als indiener. De ARB beoordeelt ontwerpen op basis van vooraf bekende principes en kent vier eenduidige uitspraken.

| Beslistype | Betekenis | Gevolg voor project | Vervolgactie |
| --- | --- | --- | --- |
| Goedgekeurd (Approved) | Voldoet aan architectuur- en securityprincipes | Mag door naar realisatie | Vastleggen in ARB-besluitenlijst en ADR |
| Goedgekeurd onder voorwaarden | Kleine tekortkomingen zonder structureel risico | Mag starten, voorwaarden voor go-live | Controle bij opleverreview door lead-architect |
| Tijdelijke uitzondering (Waiver) | Bewuste afwijking met geaccepteerd restrisico | Mag door met einddatum en mitigatie | Risico-eigenaar tekent; automatische herbeoordeling |
| Afgewezen (Rejected) | Onacceptabel risico of strijdig met doelarchitectuur | Geen akkoord op inkoop of realisatie | Herontwerp indienen voor volgende ARB-sessie |

## Aanpak en sjabloon

Richt een voorspelbaar ritme in (bijvoorbeeld tweewekelijks 60 minuten) met een harde aanleverdeadline van minimaal drie werkdagen vooraf. Gebruik een triage-regel: kleine standaardwijzigingen gaan niet naar de ARB, maar alleen ontwerpen met nieuwe bouwblokken, externe koppelingen, verwerking van gevoelige data of afwijkingen op standaarden. Leg elke uitzondering vast met een verplicht waiver-formulier.

```yaml safe
arb_waiver_record:
  waiver_id: "WVR-2026-009"
  project: "Koppeling Laboratoriumsysteem"
  aanvrager: "Projectleider Zorg-ICT"
  afgeweken_principe: "SEC-04: Alle externe API's gebruiken OAuth 2.0 met mTLS"
  reden_afwijking: "Huidige leveranciersversie ondersteunt alleen API-key over TLS 1.2"
  mitigerende_maatregelen:
    - "IP-allowlisting op reverse proxy"
    - "Maandelijkse handmatige sleutelrotatie"
    - "SIEM-alert op afwijkend aanroepvolume"
  restrisico_niveau: "Middel"
  risico_eigenaar: "Manager Zorginformatie (schriftelijk akkoord)"
  geldig_tot: "2026-12-31"
  exit_plan: "Upgrade naar leveranciersversie 5.2 in Q4 2026 met OAuth 2.0"
  arb_besluit: "Waiver verleend met automatische review op 2026-11-15"
```

## Voorbeeld

Een regionale zorginstelling met 1.200 medewerkers merkt dat afdelingen rechtstreeks SaaS-tools aanschaffen zonder toetsing. De CIO richt een tweewekelijkse ARB in die gekoppeld is aan het inkoopproces: zonder ARB-nummer keurt Inkoop geen contract boven 15.000 euro goed. Tijdens de vergadering worden drie voorstellen in één uur afgehandeld.

```text output
ARB-Besluitenlijst - Vergadering 2026-W18 (Duur: 55 min)
1. [ARB-2026-041] Nieuwe Rooster-SaaS voor thuiszorg
   - Uitslag   : Goedgekeurd onder voorwaarden
   - Voorwaarde: SSO via Entra ID + verwerkersovereenkomst afgerond voor pilot
   - Eigenaar  : Applicatiebeheer HR/Zorg

2. [ARB-2026-042] Lokale SQL-server voor afdeling Facilitair
   - Uitslag   : Afgewezen
   - Reden     : Strijdig met Cloud-first en centrale database-standaard
   - Advies    : Gebruik bestaande Azure SQL Managed Instance (sjabloon DB-STD-02)

3. [ARB-2026-043] Labkoppeling met statische API-key
   - Uitslag   : Waiver verleend (WVR-2026-009) tot 2026-12-31
   - Akkoord   : Risico-eigenaar + CISO; herbeoordeling ingepland in november
```

## Veelvoorkomende fouten

- **ARB als vertragende ivoren toren inrichten**: als teams pas na vier weken een oordeel krijgen, gaan ze de ARB omzeilen via schaduw-IT.
- **Waivers zonder einddatum goedkeuren**: een tijdelijke uitzondering zonder vervaldatum en exit-plan wordt vrijwel altijd een permanente kwetsbaarheid.
- **De ARB zelf risico's laten accepteren**: de ARB adviseert en toetst, maar de business- of risico-eigenaar moet het restrisico formeel accepteren.
- **Geen koppeling met budget of inkoop**: een ARB zonder mandaat om inkoop of go-live tegen te houden wordt genegeerd zodra er tijdsdruk ontstaat.

## Controle achteraf

- Controleer of het ARB-charter helder vastlegt welke projecten wel en niet reviewplichtig zijn (drempelwaarden).
- Verifieer dat elke verleende waiver een einddatum, een ondertekende risico-eigenaar en een geplande reviewdatum in het register heeft.
- Meet de gemiddelde doorlooptijd van indiening tot besluit (streefwaarde: maximaal 10 werkdagen).
- Evalueer halfjaarlijks welke principes het vaakst tot waivers leiden; pas zo nodig het principe of de standaardbouwblokken aan.
---
id: ontwerp-make-or-buy-saas-maatwerk-afweging
title: Make-or-buy-afweging opstellen voor standaard SaaS, pakket of maatwerk
category: ontwerp
subcategory: Governance en advies
description: Gestructureerde beslis- en wegingsmethode om objectief te kiezen tussen standaard SaaS, een configureerbaar pakket en eigen maatwerksoftware.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Cloud]
tags: [make-or-buy, saas, maatwerk, pakketselectie, tco, leveranciersafhankelijkheid, businesscase, architectuurkeuze]
wp: [P2-K1-W1, B1-K3-W1]
related: [kosten-batenanalyse-businesscase-it-investering, tco-kostenraming-hardware-cloud-advies, ontwerp-escrow-regeling-broncode-continuiteit]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij elke nieuwe IT-behoefte ontstaat de discussie: kopen we een standaard SaaS-oplossing, configureren we een bestaand pakket of bouwen we zelf maatwerk? Een ongestructureerde keuze leidt vaak tot hoge verborgen onderhoudskosten of juist een knellend pakket dat kernprocessen blokkeert. Met een objectieve make-or-buy-afweging onderbouw je de beste strategische en financiële optie over een horizon van drie tot vijf jaar.

## Onderscheidend vermogen en keuzecriteria

De belangrijkste vuistregel in moderne IT-architectuur is: koop standaard voor ondersteunende processen (commodity) en bouw alleen maatwerk waar je als organisatie echt onderscheidend wilt zijn (core differentiator). Daarnaast wegen doorlooptijd, totale eigendomskosten (TCO), databeschikbaarheid en de aanwezigheid van eigen ontwikkelaars zwaar mee.

| Criterium | Standaard SaaS (Buy) | Configureerbaar pakket / Low-code | Maatwerksoftware (Make) |
| --- | --- | --- | --- |
| Tijd tot livegang | Zeer kort (weken) | Gemiddeld (2 tot 6 maanden) | Lang (6 tot 18+ maanden) |
| Initiële investering | Laag (implementatie + licentie) | Gemiddeld (licentie + inrichting) | Hoog (ontwikkelteam + architectuur) |
| Doorlopend beheer | Leverancier (updates inbegrepen) | Gedeeld (configuratie + upgrades) | Volledig eigen beheer (security, bugs) |
| Aanpasbaarheid proces | Beperkt (adopt, not adapt) | Hoog binnen pakketkaders | Volledig vrij ontwerp |
| Grootste risico | Vendor lock-in en prijsstijgingen | Upgrade-pijn door te veel maatwerk | Kennisverlies en stijgende onderhoudslast |

## Aanpak en sjabloon

Bepaal eerst of het proces uniek is voor jouw organisatie. Stel daarna maximaal zes tot acht meetbare criteria op met een vooraf vastgesteld gewicht (totaal 100%). Score elke optie op een schaal van 1 tot 5 met een korte bewijsvoering, en neem verplicht een gevoeligheidsanalyse op voor een looptijd van vijf jaar.

```text safe
Make-or-Buy Beslismatrix (gewogen scoremodel)
Stap 1: Classificeer het domein
  [ ] Ondersteunend (HR, finance, ticketing) -> sterke voorkeur voor Standaard SaaS
  [ ] Sectorspecifiek (ECD, ERP, leerlingvolgsysteem) -> SaaS of pakket
  [ ] Strategisch onderscheidend (uniek klantportaal/algoritme) -> Maatwerk overwegen

Stap 2: Weging en score (1 = slecht, 5 = uitstekend)
  Criterium                          Gewicht  SaaS  Pakket  Maatwerk
  1. Functionele fit (kernwensen)      25%     [ ]    [ ]      [ ]
  2. TCO over 5 jaar (incl. beheer)    20%     [ ]    [ ]      [ ]
  3. Time-to-market                    15%     [ ]    [ ]      [ ]
  4. Security, privacy & compliance    15%     [ ]    [ ]      [ ]
  5. Integratie & data-exitbaarheid    15%     [ ]    [ ]      [ ]
  6. Interne kennis & beheerbaarheid   10%     [ ]    [ ]      [ ]
  ------------------------------------------------------------------
  Gewogen totaalscore (max 5,00)      100%

Stap 3: Knock-out check
  - Voldoet de winnaar aan AVG/BIO/NIS2 en data-exporteisen?
  - Is er een exit-strategie (of escrow) geregeld?
```

## Voorbeeld

Een middelgrote logistieke MKB-onderneming (180 medewerkers) wil het verouderde klantportaal voor zendingstatus en schadeclaims vervangen. De afdeling Operations wil alles op maat laten bouwen, terwijl IT eerst een make-or-buy-afweging maakt op basis van 5-jaars TCO en de aanwezige teamcapaciteit (slechts één interne ontwikkelaar).

```text output
Make-or-Buy Uitkomst: Klantportaal Logistiek (Horizon: 5 jaar)
Optie A: Standaard SaaS-portaal met API-koppeling naar TMS
Optie B: Low-code portaal op bestaand Microsoft Power Platform
Optie C: Volledig maatwerk webportaal (.NET + React) via externe partij

Gewogen scoretabel:
- Functionele fit (25%)     : A=3,5 | B=4,5 | C=5,0
- 5-jaars TCO (20%)         : A=4,5 (€165k) | B=4,0 (€210k) | C=2,0 (€440k)
- Time-to-market (15%)      : A=5,0 (2 mnd) | B=4,0 (4 mnd) | C=2,0 (10 mnd)
- Security/AVG (15%)        : A=4,0 | B=4,5 | C=3,5
- Integratie/Exit (15%)     : A=3,0 | B=4,0 | C=4,5
- Beheerbaarheid (10%)      : A=4,5 | B=4,0 | C=2,0

Eindscore:
- Optie A (Standaard SaaS)  : 4,03
- Optie B (Low-code pakket) : 4,20  <-- ADVIES
- Optie C (Maatwerk)        : 3,30

Conclusie: Kies Optie B; dekt unieke schadeclaim-workflow zonder hoog
onderhoudsrisico van volledig maatwerk.
```

## Veelvoorkomende fouten

- **Onderhoudskosten van maatwerk onderschatten**: na livegang kost maatwerk gemiddeld 15 tot 25 procent van de initiële bouwkosten per jaar aan updates, securitypatches en doorontwikkeling.
- **Een standaardpakket volbouwen met maatwerk**: te veel aanpassingen in een pakket maken toekomstige leveranciersupgrades duur of onmogelijk.
- **Gewichten achteraf aanpassen naar de favoriete optie**: stel wegingen vast voordat leveranciers of teams opties gaan scoren.
- **Exit-kosten en datamigratie vergeten**: goedkope SaaS kan over vijf jaar duur uitpakken als data-export alleen tegen hoge consultancykosten mogelijk is.

## Controle achteraf

- Controleer of de TCO-berekening zowel eenmalige implementatiekosten als 5 jaar aan licenties, beheeruren en upgrades bevat.
- Verifieer dat de beoordeling is uitgevoerd met zowel business- als IT-beheervertegenwoordigers om blinde vlekken te voorkomen.
- Check of de gekozen optie past bij de beschikbare interne kennis of dat een realistisch beheercontract is meegenomen.
- Documenteer de afweging en de afgewezen alternatieven in een architectuurbesluit (ADR) voor toekomstige revisies.
---
id: ontwerp-escrow-regeling-broncode-continuiteit
title: Software-escrow en SaaS-continuïteitsregeling opnemen in contract en ontwerp
category: ontwerp
subcategory: Continuiteit
description: Richtlijnen en ontwerpeisen om via broncode-escrow of SaaS-continuïteitsregelingen bedrijfskritische applicaties te beschermen tegen faillissement of uitval van een leverancier.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Continuiteit, Governance]
tags: [escrow, saas-continuiteit, broncode, leveranciersrisico, exit-strategie, faillissement, contractmanagement, bcp]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerp-make-or-buy-saas-maatwerk-afweging, ontwerp-beheercontract-sla-kpi-rapportagestructuur, architectuur-besluitregistratie-adr]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een organisatie afhankelijk is van bedrijfskritische software of een niche-SaaS-leverancier, vormt faillissement, overname of abrupte beëindiging van de dienst een direct continuïteitsrisico. Met een goed ontworpen escrow- of SaaS-continuïteitsregeling borg je dat broncode, configuraties, data en hostingrechten aantoonbaar overdraagbaar blijven, zodat de dienstverlening tijdens een transitie of migratie kan doordraaien.

## Vormen van escrow en SaaS-continuïteit

Traditionele broncode-escrow (een zip-bestand met code bij een notaris of escrow-agent) is bij moderne cloud- en SaaS-applicaties zelden voldoende. Zonder infrastructuurcode (IaC), build-pipelines, databaseschema's en toegang tot het onderliggende cloudaccount krijg je de applicatie niet werkend. Stem de regeling daarom af op de architectuur en de gewenste hersteltijd (RTO).

| Regelingstype | Wat wordt gedeponeerd of geborgd | Geschikt voor | Herstelbaarheid |
| --- | --- | --- | --- |
| Passieve broncode-escrow | Broncode, documentatie, build-instructies | On-premises maatwerk of pakketsoftware | Laag tot middel (handmatig bouwen kost weken) |
| Actieve / geverifieerde escrow | Broncode + periodieke build-verificatie door escrow-agent | Kritieke maatwerkapplicaties | Middel tot hoog (aantoonbaar compileerbaar) |
| SaaS-continuïteitsregeling | Cloud-account op naam stichting/derde + IaC + data-export | Kritieke SaaS-diensten van kleinere leveranciers | Hoog (doorstart op bestaande cloudomgeving) |
| Data-escrow (geautomatiseerde export) | Periodieke versleutelde kopie van klantdata in open formaat | SaaS waar vervanging via andere leverancier mogelijk is | Hoog voor datarecovery en snelle overstap |

## Aanpak en sjabloon

Bepaal op basis van de Business Impact Analyse (BIA) of een applicatie continuïteitskritisch is. Neem vervolgens zowel contractuele afgiftegronden (triggers) als technische verificatie-eisen op in het ontwerp- en inkooptraject. Zonder periodieke test heeft een escrow-depot in de praktijk weinig waarde.

```text safe
Ontwerp- en Contractchecklist Escrow / SaaS-Continuïteit
1. Scope van het depot (technisch):
   - Volledige broncode + afhankelijkheden (package lockfiles, containers)
   - Infrastructure-as-Code (Terraform/Bicep), CI/CD-scripts en build-handleiding
   - Databaseschema's, migratiescripts en actuele architectuurdocumentatie
   - Overzicht van gebruikte third-party licenties en open-source componenten
2. SaaS-specifieke borging (indien cloud-hosted):
   - Hostingcontract ondergebracht in aparte continuïteitsstichting of op eigen tenant
   - Recht om cloudomgeving minimaal 6 tot 12 maanden door te exploiteren
   - Geautomatiseerde wekelijkse data-export naar eigen opslag in open formaat (CSV/JSON/SQL)
3. Afgiftegronden (triggers):
   - Faillissement of surseance van betaling van de leverancier
   - Staken van ondersteuning of aantoonbaar niet nakomen van kritieke SLA's
   - Overname waarbij het product binnen 12 maanden wordt uitgefaseerd
4. Verificatie en actualisatie:
   - Depot-update bij elke major release (minimaal 2x per jaar)
   - Jaarlijkse verificatietest door onafhankelijke escrow-agent (build + opstartcheck)
```

## Voorbeeld

Een onderwijsinstelling (MBO met 6.500 studenten) gebruikt een gespecialiseerde SaaS-applicatie voor stagebegeleiding en examinering, geleverd door een Nederlandse leverancier met 14 medewerkers. Omdat uitval tijdens examenperiodes onacceptabel is, eist de instelling bij contractverlenging een gecombineerde SaaS-continuïteits- en data-escrowregeling.

```text output
Continuïteitsontwerp: Stage- en Examenportaal (MBO-instelling)
- Leveranciersrisico : Hoog (kleine leverancier, nicheproduct, geen directe vervanger)
- Gekozen regeling   :
  1. Stichting Continuïteit SaaS houdt het Azure-productieaccount en domeinnaam aan
  2. Halfjaarlijkse geverifieerde code- en Terraform-deposit bij escrow-agent
  3. Dagelijkse geautomatiseerde export van examendossiers (PDF + JSON-metadata)
     naar eigen Azure Storage Account van de onderwijsinstelling
- Trigger bij uitval : Bij faillissement neemt stichting Azure-facturatie over (max 9 mnd)
- Jaarlijkse kosten  : € 4.800 (gedeeld met 12 aangesloten scholen in gebruikersvereniging)
- Testresultaat 2026 : Build-verificatie geslaagd; restore op test-tenant binnen 6 uur
```

## Veelvoorkomende fouten

- **Alleen broncode deponeren zonder build-omgeving**: zonder compiler-versies, secrets-sjablonen en deploy-scripts kan geen enkel team de software in de lucht brengen.
- **Geen gebruiksrecht na afgifte regelen**: fysiek toegang hebben tot broncode betekent juridisch nog niet dat je de software mag aanpassen of laten hosten door een derde partij.
- **Depot niet laten meegroeien met releases**: een escrow-depot dat drie jaar geleden eenmalig is gevuld, sluit niet meer aan op de huidige productiedata.
- **Escrow kiezen terwijl data-export volstaat**: voor een vervangbare SaaS-tool is een goede, geteste data-export en exit-clausule vaak goedkoper en effectiever dan volledige broncode-escrow.

## Controle achteraf

- Controleer of de escrow-overeenkomst een onafhankelijke derde partij (escrow-agent) en duidelijke, objectieve afgiftetriggers bevat.
- Verifieer het meest recente verificatierapport van de escrow-agent op volledigheid van broncode, documentatie en IaC-scripts.
- Test of de periodieke data-export daadwerkelijk leesbaar en volledig is op een losse testomgeving.
- Neem de escrow- en exit-procedure op in het jaarlijkse Business Continuity Plan (BCP) van de organisatie.
---
id: ontwerp-service-level-package-slp-ontwerpen
title: Service Level Package (SLP) met brons-, zilver- en goudniveaus ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpmethode om gestandaardiseerde Service Level Packages (Brons, Zilver, Goud) met meetbare beschikbaarheid, responstijden en kosten door te voeren in de IT-dienstencatalogus.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, ITIL, Governance]
tags: [slp, service-level-package, sla, brons-zilver-goud, dienstencatalogus, rto, rpo, beschikbaarheid, itil]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-beheercontract-sla-kpi-rapportagestructuur, ontwerp-kpi-dashboard-beschikbaarheid-mttr-mtbf, ontwerp-it-budget-capex-versus-opex]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als elke afdeling of applicatie-eigenaar zijn eigen unieke beschikbaarheids- en hersteltijden afspreekt, ontstaat een onbeheersbare lappendeken van maatwerk-SLA's. Met een Service Level Package (SLP) standaardiseer je IT-dienstverlening in drie heldere pakketten (Brons, Zilver en Goud). Zo weet de business direct wat een hoger niveau oplevert en kost, en kan IT de onderliggende infrastructuur en beheerorganisatie uniform ontwerpen.

## Opbouw van Brons, Zilver en Goud

Een goed SLP koppelt niet alleen een beschikbaarheidspercentage aan een pakket, maar bundelt alle samenhangende beheer- en architectuurkenmerken: servicetijden, incidentresponstijd, hersteltijd (RTO), maximaal dataverlies (RPO), patchvenster en redundantie. Daardoor voorkom je dat een applicatie op papier een Goud-SLA krijgt terwijl de onderliggende server enkelvoudig is uitgevoerd.

| Kenmerk | Brons (Basis) | Zilver (Zakelijk) | Goud (Bedrijfskritisch) |
| --- | --- | --- | --- |
| Doelbeschikbaarheid | 98,5% (kantoortijden) | 99,5% (verruimde uren) | 99,9% (24/7) |
| Support- en servicetijden | Ma-Vr 08:30 - 17:00 | Ma-Za 07:00 - 21:00 | 24/7 incl. consignatiedienst |
| Responstijd Prio 1 incident | 4 werkuren | 1 uur | 15 minuten |
| RTO / RPO (hersteldoel) | RTO 24 uur / RPO 24 uur | RTO 4 uur / RPO 1 uur | RTO 30 min / RPO 15 min |
| Architectuurpatroon | Enkelvoudig + dagelijkse back-up | Redundant (N+1) op 1 locatie | Geo-redundant (Active-Active/Passive) |
| Kostenfactor (indicatief) | 1,0x (basis) | 1,6x | 2,8x |

## Aanpak en sjabloon

Start met het classificeren van alle bestaande en nieuwe applicaties op basis van bedrijfskritikaliteit (BIA). Koppel elk SLP-niveau aan concrete technische bouwblokken en een transparante interne doorbelasting of kostenindicatie. Zonder zichtbaar prijsverschil kiest elke afdeling namelijk automatisch voor Goud.

```yaml safe
service_level_package:
  pakket_id: "SLP-ZILVER-2026"
  naam: "Zilver - Zakelijke Bedrijfsvoering"
  geschikt_voor: "Afdelingskritische applicaties en standaard webportalen"
  beschikbaarheid:
    doelpercentage: "99.5% gemeten per kwartaal"
    meetvenster: "Maandag t/m zaterdag, 07:00 - 21:00"
    gepland_onderhoud: "Uitgesloten; maandelijks zondag 02:00 - 06:00"
  incidentafhandeling:
    prio1_reactie: "60 minuten"
    prio1_oplosstreef: "4 uur"
    prio2_reactie: "4 werkuren"
  continuiteit:
    rto: "4 uur"
    rpo: "60 minuten"
    backup_retentie: "30 dagen dagelijks, 12 maanden maandelijks (immutable)"
  architectuureis:
    redundantie: "Minimaal N+1 compute en opslag binnen primaire regio"
    monitoring: "24/7 geautomatiseerd met alarmering binnen servicevenster"
  interne_verrekening: "€ 420 per applicatie-unit per maand"
```

## Voorbeeld

Een middelgrote woningcorporatie (320 medewerkers) introduceert SLP's voor haar 45 applicaties. Voorheen claimden 30 applicatie-eigenaren dat hun systeem "24/7 kritisch" was. Nadat de kostenfactor en de concrete RTO/RPO-verschillen per pakket inzichtelijk zijn gemaakt, herclassificeert het managementteam de portefeuille realistisch.

```text output
SLP-Portefeuilleverdeling na herclassificatie (45 applicaties):
- Goud (99,9% | 24/7 | RTO 30m)   :  6 applicaties (13%)
  o.a. Klantportaal huurders, Telefonie/KCC, ERP-kern, Identity (Entra ID)
- Zilver (99,5% | 07-21 | RTO 4u) : 21 applicaties (47%)
  o.a. Vastgoedbeheer, DMS, Factuurverwerking, Onderhoudsplanning
- Brons (98,5% | Kantoor | RTO 24u): 18 applicaties (40%)
  o.a. Archiefviewer, Testomgevingen, Interne rapportagetools

Resultaat:
- Consignatiedienst alleen nog ingezet voor 6 Goud-applicaties
- Jaarlijkse cloud- en licentiekosten met 22% gedaald door afschalen overbodige HA
- Duidelijke verwachtingen richting directie en leveranciers
```

## Veelvoorkomende fouten

- **Geen kostenverschil koppelen aan SLP-niveaus**: als Goud gratis lijkt voor de aanvrager, vraagt iedereen het hoogste niveau aan en raakt het IT-budget uitgeput.
- **Onderliggende leverancierscontracten (UC's) niet laten aansluiten**: je kunt intern geen Goud-SLA met 15 minuten responstijd beloven als de externe SaaS- of hardwareleverancier slechts een 4-uurs contract heeft.
- **Te veel pakketten ontwerpen**: meer dan drie of vier niveaus (bijvoorbeeld Brons+, Zilver-licht, Platina) veroorzaakt verwarring en ondermijnt standaardisatie.
- **Gepland onderhoud niet expliciet definiëren**: onduidelijkheid over onderhoudsvensters leidt tot discussies over vermeende SLA-schendingen tijdens patchrondes.

## Controle achteraf

- Controleer of elk SLP-niveau technisch haalbaar is met de bestaande infrastructuur, back-uparchitectuur en beheerbezetting.
- Verifieer dat de bijbehorende Underpinning Contracts (UC's) en Operational Level Agreements (OLA's) de beloofde RTO en responstijden ondersteunen.
- Check of elke applicatie in de CMDB een toegewezen SLP-label (Brons, Zilver of Goud) en een verantwoordelijke applicatie-eigenaar heeft.
- Rapporteer per kwartaal per SLP-niveau over gerealiseerde beschikbaarheid en incidentafhandeling.
---
id: ontwerp-it-budget-capex-versus-opex
title: CAPEX versus OPEX en afschrijvingstermijnen verwerken in een IT-investeringsvoorstel
category: ontwerp
subcategory: Governance en advies
description: Praktische handleiding en rekenmodel om investeringskosten (CAPEX), exploitatiekosten (OPEX) en afschrijvingstermijnen correct te verwerken in een IT-businesscase.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Cloud]
tags: [capex, opex, it-budget, afschrijving, businesscase, tco, cloudkosten, investeringsvoorstel, financieel]
wp: [P2-K1-W1, B1-K3-W1]
related: [kosten-batenanalyse-businesscase-it-investering, tco-kostenraming-hardware-cloud-advies, ontwerp-service-level-package-slp-ontwerpen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Technisch sterke IT-ontwerpen sneuvelen regelmatig bij de directie of afdeling Finance omdat de financiële onderbouwing niet aansluit op de begrotingsregels. Door het verschil tussen CAPEX (investeringen op de balans) en OPEX (doorlopende exploitatiekosten) scherp te verwerken, inclusief realistische afschrijvingstermijnen, maak je on-premises en cloudvarianten eerlijk vergelijkbaar en voorkom je budgetverrassingen.

## Verschil tussen CAPEX, OPEX en afschrijving

CAPEX (Capital Expenditure) betreft eenmalige uitgaven voor bedrijfsmiddelen met een economische levensduur langer dan één jaar, zoals servers, switches of eeuwigdurende softwarelicenties. Deze worden geactiveerd op de balans en lineair afgeschreven over de gebruiksduur. OPEX (Operational Expenditure) betreft terugkerende kosten die direct ten laste komen van het jaarresultaat, zoals cloudabonnementen, SaaS-licenties, stroom en beheercontracten.

| Kostensoort | Financiële categorie | Gebruikelijke afschrijvingstermijn | Voorbeelden in IT-ontwerp |
| --- | --- | --- | --- |
| Servers, storage, hyperconverged | CAPEX | 3 tot 5 jaar | Virtualisatiehosts, SAN-array, back-up appliance |
| Netwerk- en Wi-Fi-infrastructuur | CAPEX | 5 tot 7 jaar | Core-switches, firewalls, access points, bekabeling |
| Werkplekhardware (laptops, schermen) | CAPEX | 3 tot 4 jaar | Zakelijke laptops, dockingstations, tablets |
| Cloud IaaS/PaaS en SaaS-abonnementen | OPEX | Geen (maandelijkse/jaarlijkse last) | Microsoft 365, Azure VM's, AWS RDS, SaaS-CRM |
| Onderhoud, support en beheeruren | OPEX | Geen (directe exploitatie) | Hardware-supportcontract, SOC-dienst, MSP-beheer |
| Implementatie- en migratieproject | Afhankelijk van beleid | Vaak OPEX (soms deels CAPEX) | Consultancy, datamigratie, training eindgebruikers |

## Aanpak en sjabloon

Stem vooraf met de financial controller af welke activeringsdrempel (bijvoorbeeld vanaf 2.500 euro) en welke afschrijvingstermijnen binnen de organisatie gelden. Werk vervolgens voor elk ontwerp-alternatief een 5-jaars overzicht uit waarin zowel de jaarlijkse lasten op de resultatenrekening (afschrijving + OPEX) als de kasstroom (cashflow) zichtbaar zijn.

```text safe
Rekenmodel CAPEX vs OPEX (5-jaars TCO-vergelijking)
Voor elke optie (bijv. On-Premises vs. Cloud):
1. Bepaal CAPEX (eenmalige investering in jaar 0):
   CAPEX_totaal = Hardware + Eeuwigdurende licenties + (indien toegestaan) activatie-inrichting
2. Bereken jaarlijkse afschrijving (lineair, restwaarde € 0):
   Afschrijving_per_jaar = CAPEX_totaal / Afschrijvingstermijn_in_jaren
3. Bepaal jaarlijkse OPEX (jaar 1 t/m 5):
   OPEX_jaar = Abonnementen + Supportcontracten + Energie/Koeling + Beheeruren + Indexatie (bijv. 3%/jr)
4. Bereken totale jaarlast (Resultatenrekening / P&L):
   Jaarlast = Afschrijving_per_jaar + OPEX_jaar
5. Vergelijk op twee assen:
   - Totale 5-jaars TCO (som van alle kasstromen)
   - Piekinvestering in jaar 0 (benodigde liquiditeit / investeringsbudget)
```

## Voorbeeld

Een productiebedrijf in het MKB (140 medewerkers) moet een 5 jaar oud virtualisatiecluster vervangen. De IT-adviseur vergelijkt vervanging met eigen hardware (CAPEX-gedreven) tegenover verhuizing naar Azure IaaS met 3-jaars Reserved Instances (OPEX-gedreven) over een periode van vijf jaar.

```text output
Financiële Vergelijking Virtualisatieplatform (5 jaar, bedragen in €)

Optie 1: Nieuw On-Premises Cluster (3 hosts + SAN, afschrijving 5 jaar)
- CAPEX jaar 0          : € 115.000 (hardware + 5 jr supportpakket deels CAPEX)
- Afschrijving per jaar : €  23.000 / jr
- OPEX per jaar         : €  14.500 / jr (stroom, koeling, licenties, MSP-beheer)
- Totale jaarlast (P&L) : €  37.500 / jr
- 5-jaars TCO totaal    : € 187.500 (waarvan € 115.000 direct in jaar 0)

Optie 2: Public Cloud IaaS (Azure + Reserved Instances + SaaS back-up)
- CAPEX jaar 0          : €       0
- Eenmalige migratie    : €  18.000 (OPEX jaar 1)
- OPEX per jaar         : €  36.000 / jr (compute, storage, netwerk, back-up, beheer)
- 5-jaars TCO totaal    : € 198.000 (gelijkmatige cashflow, geen piek in jaar 0)

Advies aan directie:
- Optie 1 is over 5 jaar € 10.500 goedkoper in TCO, maar vraagt € 115k direct kapitaal.
- Optie 2 ontziet het investeringsbudget en biedt schaalbaarheid bij verwachte overname.
```

## Veelvoorkomende fouten

- **Cloud als "goedkoper" presenteren zonder 5-jaars TCO**: doordat er geen grote uitgave in jaar 0 is, lijkt OPEX optisch goedkoper terwijl de cumulatieve kosten over vijf jaar hoger kunnen uitvallen.
- **Verborgen OPEX bij on-premises vergeten**: stroom, koeling, UPS-onderhoud, rackruimte en eigen beheeruren worden vaak weggelaten in hardware-offertes.
- **Migratiekosten en dubbele lasten negeren**: tijdens een migratie van zes maanden betaal je tijdelijk voor zowel de oude omgeving als de nieuwe clouddienst.
- **Geen rekening houden met prijsindexatie en volumegroei**: cloud- en SaaS-leveranciers verhogen tarieven regelmatig met 3 tot 8 procent per jaar.

## Controle achteraf

- Stem de gehanteerde afschrijvingstermijnen en het al dan niet mogen activeren van implementatiekosten vooraf af met Finance.
- Controleer of zowel de totale 5-jaars TCO als de cashflow per jaar overzichtelijk in het investeringsvoorstel staan.
- Verifieer dat prijsindexatie, datagroei en dubbele transitiekosten zijn meegenomen in de berekening.
- Voeg een korte gevoeligheidsanalyse toe (+15% groei of +10% licentieverhoging) om het financiële risico transparant te maken.
---
id: ontwerp-runbook-vs-playbook-vs-sop
title: Verschil en samenhang tussen SOP, Runbook, Playbook en Knowledge Article
category: ontwerp
subcategory: Documentatie
description: Heldere afbakening en documentatie-architectuur voor SOP's, Runbooks, Playbooks en Knowledge Articles zodat beheerteams sneller en consistenter handelen.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Documentatie, ITIL]
tags: [sop, runbook, playbook, knowledge-article, documentatie, beheerprocessen, incidentresponse, kennisbeheer]
wp: [B1-K2-W2, P2-K2-W1]
related: [runbook-standaardprocedure-sop-sjabloon, ontwerp-documentatie-as-code-markdown-git-review, ontwerp-diagrams-as-code-mermaid-plantuml]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel IT-organisaties worden termen als SOP, Runbook, Playbook en Knowledge Article door elkaar gebruikt. Het gevolg is dat beheerders tijdens een storing of audit eindeloos zoeken in verouderde wiki-pagina's zonder te weten welk document leidend is. Met een eenduidige documentatie-taxonomie weet elke medewerker precies welk documenttype hij moet raadplegen of bijwerken.

## Afbakening van de vier documenttypen

Elk documenttype heeft een eigen doelgroep, mate van detail en gebruiksmoment. Een SOP borgt naleving en standaardisatie, een Runbook geeft exacte technische stappen voor een specifieke taak, een Playbook stuurt een team door een complex scenario met beslispunten, en een Knowledge Article (KBA) helpt bij snelle diagnose en probleemoplossing op de servicedesk.

| Documenttype | Hoofddoel | Typische gebruiker | Structuur en kenmerken | Voorbeeld |
| --- | --- | --- | --- | --- |
| SOP (Standard Operating Procedure) | Uniform, auditbaar uitvoeren van een terugkerend proces | Beheerder, auditor, nieuwe medewerker | Doel, rollen, randvoorwaarden, processtappen, registratie | Onboarding van een nieuwe medewerker in IAM |
| Runbook | Exacte technische uitvoering van een operationele taak of herstelactie | Systeembeheerder, SRE, engineer | Kopieerbare commando's, controles, rollback-stappen | Failover uitvoeren op SQL Always On cluster |
| Playbook | Coördineren van een complex incident of beveiligingsscenario | Incidentmanager, SOC-analist, crisisteam | Beslisboom, escalatiepaden, communicatie, links naar runbooks | Ransomware-respons of langdurige datacenteruitval |
| Knowledge Article (KBA) | Snel herkennen en oplossen van bekende klachten en foutmeldingen | Servicedesk (1e/2e lijn), eindgebruiker | Symptoom, oorzaak, oplossing, foutcodes, zoekwoorden | Foutmelding MFA-token op iOS-werkplek oplossen |

## Aanpak en sjabloon

Ontwerp je documentatie als een gelaagd geheel waarin documenten naar elkaar verwijzen in plaats van tekst te kopiëren. Een Playbook verwijst bijvoorbeeld naar concrete Runbooks voor technische acties, terwijl een SOP verwijst naar KBA's voor veelvoorkomende uitzonderingen. Leg voor elk type vaste metadata vast (eigenaar, revisiedatum en reviewcyclus).

```text safe
Beslisboom: Welk documenttype schrijf ik?
1. Gaat het om een specifieke foutmelding of bekende gebruikersvraag?
   -> JA: Schrijf een Knowledge Article (KBA) in de servicedesk-kennisbank.
2. Gaat het om een onvoorspelbaar incident met meerdere teams, keuzes en escalaties?
   -> JA: Schrijf een Playbook (met verwijzingen naar losse runbooks).
3. Gaat het om een concrete technische handeling met commando's, scripts en rollback?
   -> JA: Schrijf een Runbook (versiebeheerd bij de infrastructuur/code).
4. Gaat het om een terugkerend beheerproces met verantwoordelijkheden en compliance-eis?
   -> JA: Schrijf een SOP (onderdeel van het kwaliteits- of ISMS-handboek).

Verplichte metadata op elk document:
- Document-ID & Type : [SOP / RB / PB / KBA]
- Eigenaar (rol)     : [bijv. Teamlead Infrastructuur]
- Laatste review     : [YYYY-MM-DD]
- Geldig voor versie : [systeem- of platformversie]
```

## Voorbeeld

Een regionale GGZ-instelling met 900 werkplekken ruimt haar rommelige intranet-wiki op voor een aanstaande NEN 7510-audit. Alle losse handleidingen rondom het elektronisch cliëntendossier (ECD) en incidentafhandeling worden ondergebracht in de vier duidelijke documenttypen met een vaste eigenaar per domein.

```text output
Herstructurering Documentatieketen: Certificaat- en Incidentbeheer (GGZ)
- SOP-IAM-012  : Proces voor aanvragen, goedkeuren en intrekken van TLS-certificaten
                 (Eigenaar: Security Officer | Review: jaarlijks)
- RB-NET-034   : Technisch runbook voor vernieuwen wildcard-certificaat op reverse proxy
                 incl. PowerShell/CLI-commando's en rollback (Eigenaar: Netwerkteam)
- PB-SEC-004   : Playbook bij verlopen productiecertificaat of gecompromitteerde private key
                 incl. crisiscommunicatie en verwijzing naar RB-NET-034 (Eigenaar: SOC)
- KBA-SD-219   : Servicedesk-artikel "Beveiligingswaarschuwing browser bij ECD-login"
                 met snelle checklist voor 1e lijn (Eigenaar: Servicedesk)

Effect na 3 maanden:
- Gemiddelde oplostijd (MTTR) bij terugkerende storingen daalde met 35%
- Geen bevindingen op verouderde procedures tijdens NEN 7510-audit
```

## Veelvoorkomende fouten

- **Commando's dupliceren over meerdere documenten**: als een servernaam of script wijzigt, blijven oude versies achter in kopieën en voeren beheerders foutieve acties uit.
- **Playbooks volstoppen met klik-voor-klik schermafbeeldingen**: tijdens een crisis heeft een incidentmanager overzicht en beslispunten nodig; technische details horen in gelinkte runbooks.
- **Documenten op persoonlijke naam zetten**: als een medewerker vertrekt, voelt niemand zich eigenaar; koppel eigenaarschap altijd aan een rol of team.
- **Geen reviewcyclus afspreken**: ongeteste runbooks falen vrijwel altijd op het moment dat ze tijdens een echte storing het hardst nodig zijn.

## Controle achteraf

- Controleer of in de kennisbank heldere sjablonen en naamconventies (SOP-, RB-, PB-, KBA-) beschikbaar zijn voor alle beheerteams.
- Verifieer dat elk kritisch Playbook actuele links bevat naar de onderliggende Runbooks zonder dubbele instructies.
- Test kritieke Runbooks minimaal halfjaarlijks in een test- of acceptatieomgeving om verouderde commando's op te sporen.
- Controleer per kwartaal via een rapportage welke documenten hun revisiedatum hebben overschreden.
---
id: ontwerp-diagrams-as-code-mermaid-plantuml
title: Diagrams as Code ontwerpen en onderhouden met Mermaid, PlantUML en Git
category: ontwerp
subcategory: Documentatie
description: Ontwerpaanpak om architectuur- en netwerkdiagrammen als tekstuele code in Git te beheren met Mermaid of PlantUML voor versiebeheer, reviews en automatische publicatie.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Documentatie, DevOps]
tags: [diagrams-as-code, mermaid, plantuml, git, documentatie, architectuurdiagrammen, ci-cd, versiebeheer]
wp: [B1-K2-W2, P2-K2-W1]
related: [ontwerp-documentatie-as-code-markdown-git-review, architectuur-besluitregistratie-adr, ontwerp-runbook-vs-playbook-vs-sop]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Architectuur- en netwerkdiagrammen die in binaire tekenprogramma's zoals Visio of losse PowerPoint-slides staan, raken snel verouderd en zijn lastig te reviewen op wijzigingen. Met Diagrams as Code schrijf je diagrammen als leesbare tekstbestanden naast je documentatie en infrastructuurcode in Git. Daardoor kun je wijzigingen via Pull Requests beoordelen, diffs lezen en afbeeldingen automatisch genereren in je CI/CD-pipeline.

## Keuze tussen Mermaid, PlantUML en andere tools

De keuze voor een diagramtaal hangt af van de gewenste diepgang, het platform waar de documentatie wordt gelezen en of je complexe netwerk- of C4-modellen nodig hebt. Mermaid wordt direct gerenderd in GitHub, GitLab en Azure DevOps Markdown, terwijl PlantUML sterker is in uitgebreide UML-, C4- en infrastructuuriconen.

| Tool | Sterke punten | Beperkingen | Beste inzetgebied |
| --- | --- | --- | --- |
| Mermaid | Native weergave in GitHub/GitLab/Azure DevOps; lage instapdrempel | Beperkte controle over exacte lay-out bij grote platen | Flowcharts, sequentiediagrammen, lichtgewicht architectuur |
| PlantUML | Zeer rijk (UML, C4-model, Azure/AWS-iconsets, netwerk) | Vereist Java/Graphviz of render-server in pipeline | Formele systeemontwerpen, C4-context/container, detail-UML |
| Structurizr DSL | Eén model voor meerdere C4-views zonder duplicatie | Hogere leercurve; specifieke tooling nodig | Enterprise- en domeinarchitectuur met veel hergebruik |
| Draw.io (XML in Git) | Visueel slepen voor niet-programmeurs + opslag als tekst | Grote, lastig leesbare XML-diffs bij Pull Requests | Workshops en vrije infrastructuurschetsen |

## Aanpak en sjabloon

Bewaar diagrammen direct in de map van de bijbehorende documentatie of infrastructuurrepository (bijvoorbeeld `/docs/diagrams/`). Gebruik een consistente naamgeving en laat een CI-pipeline controleren of elk diagram foutloos rendert voordat een Pull Request mag worden gemerged.

```text safe
Voorbeeld Mermaid-diagram in Markdown (opslag in docs/diagrams/web-keten.mmd)

flowchart LR
    User["Eindgebruiker (Browser)"] -->|HTTPS 443| WAF["WAF / Reverse Proxy"]
    WAF -->|TLS 1.3| WebApp["Webapplicatie (DMZ)"]
    WebApp -->|TCP 1433 / Private Endpoint| DB[("SQL Database")]
    WebApp -->|OIDC| IdP["Identity Provider (Entra ID)"]
    WAF -.->|Syslog / CEF| SIEM["SIEM & Monitoring"]

Aanbevolen mappenstructuur in Git:
  docs/
    adr/
      ADR-2026-001-waf-plaatsing.md
    diagrams/
      web-keten.mmd
      c4-container.puml
    ontwerp-webplatform.md
```

## Voorbeeld

Een middelgrote SaaS-leverancier in Nederland (65 medewerkers) vervangt haar verouderde Visio-map op een netwerkschijf door Diagrams as Code in GitLab. Bij elke wijziging aan firewallregels of Terraform-modules wordt in dezelfde Merge Request het bijbehorende Mermaid-diagram bijgewerkt en automatisch gecontroleerd door de pipeline.

```text output
CI/CD Pipeline-uitvoer: docs-diagrams-check (Merge Request !142)
- Stap 1: Detectie gewijzigde bestanden
    Gewijzigd: infra/terraform/network.tf
    Gewijzigd: docs/diagrams/netwerk-segmentatie.mmd
- Stap 2: Validatie syntax via mermaid-cli (mmdc)
    OK: docs/diagrams/netwerk-segmentatie.mmd -> build/netwerk-segmentatie.svg
- Stap 3: Review-check door architect
    Diff toont toevoeging "VLAN-40 (Management)" met poort 443 naar Bastion
    Status: Approved door Lead Infra Architect
- Stap 4: Publicatie naar interne documentatiesite (MkDocs)
    Resultaat: Live documentatie binnen 2 minuten gesynchroniseerd met productie
```

## Veelvoorkomende fouten

- **Alles in één gigantisch diagram proppen**: tekstuele diagrammen met meer dan 25 componenten worden onoverzichtelijk; splits op in overzicht (Context) en detail (Container/Netwerk).
- **Handmatig geëxporteerde PNG's in Git zetten zonder bronbestand**: dan verlies je het hele voordeel van versiebeheer en raken tekst en afbeelding alsnog uit sync.
- **Externe publieke render-servers gebruiken voor gevoelige ontwerpen**: het versturen van interne IP-plannen of architectuurcode naar publieke webdiensten veroorzaakt een datalek; render altijd lokaal of in eigen CI/CD.
- **Geen stijlafspraken vastleggen**: zonder vaste conventies voor richting (`LR`/`TD`), kleurgebruik en benaming tekent elke engineer op een andere manier.

## Controle achteraf

- Controleer of alle bronbestanden (`.mmd` of `.puml`) in Git staan en gekoppeld zijn aan een Pull Request-reviewproces.
- Verifieer dat de rendering lokaal of in de eigen CI/CD-omgeving draait zonder externe cloud-renderservers voor vertrouwelijke platen.
- Check of diagrammen bij infrastructuurwijzigingen onderdeel zijn van de Definition of Done (DoD) van het team.
- Controleer op een testexport of labels leesbaar zijn en geen gevoelige gegevens (zoals echte wachtwoorden of publieke sleutels) bevatten.
---
id: ontwerp-change-advisory-board-risicomatrix
title: Wijzigingsrisicomatrix ontwerpen voor standaard-, normale en hoog-risico changes
category: ontwerp
subcategory: Beheerprocessen
description: Objectief scoringsmodel en risicomatrix om IT-wijzigingen eenduidig in te delen in standaard-, normale en hoog-risico changes met passend goedkeuringsniveau.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, ITIL, Governance]
tags: [change-management, cab, risicomatrix, standaard-change, normaal-change, impactanalyse, itil, goedkeuring]
wp: [P2-K2-W1, B1-K2-W1]
related: [cab-vergadering-agenda-besluitvorming, itil-change-enablement-standaard-normaal-nood, ontwerp-architecture-board-governance-proces]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder objectieve risico-indeling belandt elke kleine configuratiewijziging op de agenda van de Change Advisory Board (CAB), terwijl echte hoog-risico wijzigingen soms te snel worden goedgekeurd door tijdsdruk. Met een eenduidige wijzigingsrisicomatrix bepaal je op basis van vaste criteria automatisch het risiconiveau, de vereiste testdiepte en het juiste goedkeuringsmandaat.

## Criteria voor impact en kans op verstoring

Een bruikbare risicomatrix beoordeelt elke wijziging op twee dimensies: de potentiële impact bij falen (aantal gebruikers, SLP-niveau van het systeem, security- of dataverliesrisico) en de kans op falen (complexiteit, nieuwheid, testdekking en omkeerbaarheid via rollback). De totaalscore bepaalt het changetype en de autorisatieroute.

| Risicoscore | Indeling | Goedkeuringsmandaat | Vereiste voorbereiding |
| --- | --- | --- | --- |
| Pre-approved | Standaard Change | Vooraf goedgekeurd (geen CAB) | Vastgelegd in standaardcatalogus + geteste SOP/Runbook |
| 5 tot 9 punten | Normaal - Laag risico | Peer-review (4-ogenprincipe binnen team) | Testbewijs in T/A + korte rollback-beschrijving |
| 10 tot 14 punten | Normaal - Middel risico | Change Manager + applicatie-eigenaar | Volledig testverslag, communicatieplan, terugvalplan |
| 15 tot 20 punten | Normaal - Hoog risico | Volledige CAB (+ CISO bij security-impact) | Dry-run op acceptatie, go/no-go-moment, nazorgteam |

## Aanpak en sjabloon

Richt de risicomatrix direct in binnen het ITSM-systeem (zoals TOPdesk, ServiceNow of Jira Service Management) als verplichte vragenlijst van vijf korte vragen. Elke vraag levert 1 tot 4 punten op (totaal 5 tot 20 punten). Zo rekent het systeem direct het risiconiveau en de bijbehorende goedkeuringsworkflow uit, zonder subjectieve discussies.

```text safe
Objectieve Wijzigingsrisicomatrix (5 vragen, 1-4 punten per vraag)

1. Kritikaliteit systeem (SLP-klasse):
   [1] Brons / Testomgeving   [2] Zilver (1 afdeling)
   [3] Zilver (organisatie)   [4] Goud (24/7 bedrijfskritisch)

2. Complexiteit en betrokken teams:
   [1] 1 team, bekende actie  [2] 1 team, nieuwe handeling
   [3] 2 teams / koppelingen  [4] 3+ teams of ketenwijziging

3. Testdekking vooraf:
   [1] Volledig getest op A   [2] Deels getest op T/A
   [3] Alleen review/simulatie[4] Niet vooraf testbaar

4. Omkeerbaarheid (Rollback):
   [1] Automatisch < 15 min   [2] Handmatig < 1 uur
   [3] Complex (> 1 uur)      [4] Niet omkeerbaar (forward-only)

5. Security- en privacy-impact:
   [1] Geen impact            [2] Interne rechten/configuratie
   [3] Externe koppeling/DMZ  [4] Identity, firewall-core of persoonsgegevens

Totaalscore = som(Vraag 1 t/m 5):
- 5-9   -> Laag (Peer-review)
- 10-14 -> Middel (Change Manager)
- 15-20 -> Hoog (Volledige CAB)
```

## Voorbeeld

Een Nederlandse gemeente met 600 medewerkers verwerkt maandelijks 180 wijzigingen. Voorheen besprak de wekelijkse CAB ruim 40 changes per sessie, waardoor vergaderingen twee uur duurden. Na invoering van de risicomatrix en een catalogus met 25 standaard changes verschuift 80 procent van de wijzigingen naar pre-approved of peer-review, en focust de CAB zich op de echte risico's.

```text output
Beoordeling van 3 voorbeelden met de nieuwe risicomatrix:

1. CHG-2026-1102: Toevoegen nieuwe printer aan printserver
   - Indeling  : Standaard Change (STD-014) -> Direct uitvoerbaar, geen CAB

2. CHG-2026-1108: Minor update DMS-applicatie (getest op A, rollback 20 min)
   - Scores    : SLP(3) + Complex(2) + Test(1) + Rollback(2) + Security(1) = 9 pnt
   - Indeling  : Normaal - Laag risico -> Goedkeuring door peer-reviewer in team

3. CHG-2026-1115: Migratie firewall-core naar nieuw HA-paar (niet volledig testbaar)
   - Scores    : SLP(4) + Complex(3) + Test(3) + Rollback(3) + Security(4) = 17 pnt
   - Indeling  : Normaal - Hoog risico -> Verplicht naar CAB + CISO-akkoord
   - Maatregel : Weekendvenster, go/no-go-call om 11:00, netwerkengineer op locatie
```

## Veelvoorkomende fouten

- **De risicomatrix manipuleren om de CAB te ontwijken**: als beheerders bewust lage scores invullen om sneller door te mogen, verliest het model zijn waarde; steekproeven door de Change Manager voorkomen dit.
- **Noodwijzigingen (Emergency Changes) door de normale CAB-route sturen**: een acute storing of zero-day patch vereist een versnelde ECAB-route met verplichte evaluatie achteraf.
- **Geen periodieke promotie naar Standaard Change**: een normale wijziging die vijf keer foutloos is uitgevoerd volgens hetzelfde runbook hoort te promoveren naar de standaardcatalogus.
- **De vragenlijst te lang maken**: bij meer dan zeven vragen haken beheerders af en gaan ze wijzigingen buiten het systeem om uitvoeren.

## Controle achteraf

- Controleer maandelijks het percentage geslaagde wijzigingen (Change Success Rate) per risicocategorie om te zien of de drempelwaarden kloppen.
- Voer bij elke mislukte laag- of middel-risico wijziging een korte evaluatie uit om te bepalen of een vraag of weging in de matrix moet worden aangescherpt.
- Verifieer dat de koppeling tussen CMDB (SLP-niveau) en de risicomatrix actueel is.
- Beoordeel per kwartaal welke terugkerende laag-risico wijzigingen kunnen worden omgezet in vooraf goedgekeurde Standaard Changes.
---
id: ontwerp-kpi-vs-kri-vs-csf-sturing
title: Stuurgetallen ontwerpen met het verschil tussen CSF, KPI en KRI in IT-governance
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader om Kritieke Succesfactoren (CSF), Key Performance Indicators (KPI) en Key Risk Indicators (KRI) helder te onderscheiden en te vertalen naar bestuurlijke sturing.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Security]
tags: [csf, kpi, kri, stuurgetallen, governance, risicomanagement, dashboard, security-metrics, rapportage]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerp-kpi-dashboard-beschikbaarheid-mttr-mtbf, ontwerp-beheercontract-sla-kpi-rapportagestructuur, ontwerp-architecture-board-governance-proces]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel IT- en securitydashboards staan vol met losse cijfers zoals aantallen tickets, geblokkeerde firewallpakketten of uptime-percentages, zonder dat het management weet of de organisatie daadwerkelijk in control is. Door Kritieke Succesfactoren (CSF), Key Performance Indicators (KPI) en Key Risk Indicators (KRI) gestructureerd aan elkaar te koppelen, ontwerp je stuurgetallen die zowel prestaties achteraf als opkomende risico's vooraf zichtbaar maken.

## Verschil en samenhang tussen CSF, KPI en KRI

Een CSF benoemt kwalitatief wat absoluut goed moet gaan om een bedrijfsdoel te halen. Een KPI meet kwantitatief hoe goed een proces of dienst presteert ten opzichte van een norm (vaak achteruitkijkend). Een KRI werkt juist als vroegtijdig waarschuwingssignaal (vooruitkijkend) dat een risico richting de risicotolerantie beweegt, nog voordat een incident optreedt.

| Begrip | Kernvraag | Tijdsperspectief | Voorbeeld in IT & Security |
| --- | --- | --- | --- |
| CSF (Kritieke Succesfactor) | Wat moet slagen om ons doel te bereiken? | Strategisch (kwalitatief) | Continuïteit en veiligheid van digitale patiëntenzorg borgen |
| KPI (Key Performance Indicator) | Presteren we volgens afspraak en norm? | Achteruitkijkend (prestatie) | 99,92% beschikbaarheid van het ECD; gemiddelde MTTR < 2 uur |
| KRI (Key Risk Indicator) | Loopt de kans op uitval of een incident op? | Vooruitkijkend (waarschuwing) | 14% van kritieke servers mist beveiligingspatch > 14 dagen |

## Aanpak en sjabloon

Werk altijd top-down: begin bij maximaal drie tot vijf bedrijfsdoelen en leid daar per doel één CSF, twee KPI's en twee KRI's uit af. Leg voor elke KPI en KRI een eenduidige rekenformule, databron, normwaarde (groen/oranje/rood) en verantwoordelijke eigenaar vast, inclusief welke actie direct volgt zodra een drempelwaarde wordt overschreden.

```yaml safe
stuurgetal_definitie:
  bedrijfsdoel: "Betrouwbare en veilige digitale dienstverlening"
  csf: "Tijdige kwetsbaarheidsbeheersing en snelle herstelbaarheid van kritieke IT"
  kpi:
    naam: "Patch-compliance kritieke systemen"
    formule: "(Aantal Goud-systemen binnen 14 dagen gepatcht / Totaal Goud-systemen) x 100%"
    databron: "Vulnerability Management & Endpoint Manager"
    norm_groen: ">= 95%"
    norm_rood: "< 85%"
    eigenaar: "Teamlead Infrastructuur"
  kri:
    naam: "Openstaande kritieke kwetsbaarheden met bekende exploit (KEV) > 72 uur"
    formule: "Aantal productie-assets met actieve CISA-KEV ouder dan 72 uur"
    databron: "SIEM / Vulnerability Scanner"
    drempel_oranje: ">= 1 asset"
    drempel_rood: ">= 3 assets"
    actie_bij_overschrijding: "Directe escalatie naar CISO en starten Emergency Change"
```

## Voorbeeld

Een middelgrote ziekenhuisorganisatie vervangt een 18 pagina's tellende maandrapportage vol technische tellers door een bestuurlijk kwartaaloverzicht met 3 CSF's, 6 KPI's en 6 KRI's. In het tweede kwartaal staan alle KPI's op groen, maar slaat één KRI op rood waardoor tijdig kan worden ingegrepen voordat een storing ontstaat.

```text output
Bestuurlijk IT- & Securityoverzicht (Q2 2026 - Fragment)
CSF-1: Ononderbroken beschikbaarheid van klinische kernapplicaties

Prestatie-indicatoren (KPI):
- Beschikbaarheid ECD (norm >= 99,9%)     : 99,96%  [GROEN]
- Hersteltijd Prio-1 incident (norm <= 2u): 1u 15m  [GROEN]

Risico-indicatoren (KRI):
- Aandeel kritieke servers > 5 jr oud     : 22%     [ROOD - drempel 10%]
- Ongeteste back-up restores > 90 dagen   : 2 stuks [ORANJE - drempel 0]

Bestuurlijke actie (besluit MT):
Ondanks groene uptime-KPI's toont de KRI een acuut verouderingsrisico.
Budget voor vervanging storage-cluster wordt naar voren gehaald naar Q3
en een hersteltest wordt verplicht binnen 14 dagen ingepland.
```

## Veelvoorkomende fouten

- **Activiteitentellers aanzien voor KPI's of KRI's**: "420.000 geblokkeerde firewallpogingen" zegt niets over het restrisico of de prestatie van je beveiliging.
- **Alleen op KPI's sturen (rijden in de achteruitkijkspiegel)**: een uptime van 100 procent over het afgelopen jaar maskeert dat de back-ups al drie maanden niet zijn getest.
- **Geen actie koppelen aan een rode KRI**: een waarschuwingslampje zonder afgesproken escalatiepad en eigenaar leidt tot normalisering van risico's.
- **Te veel indicatoren op één dashboard zetten**: een directie of manager kan effectief sturen op 8 tot 12 kernindicatoren, niet op 60 losse grafieken.

## Controle achteraf

- Controleer of elke KPI en KRI direct herleidbaar is naar een vastgestelde CSF en bedrijfsdoelstelling.
- Verifieer dat voor elke indicator de exacte berekening, bronregistratie en meetfrequentie zijn vastgelegd zodat cijfers reproduceerbaar zijn.
- Check of bij elke KRI een vooraf afgesproken drempelwaarde en concrete vervolgactie (escalatie) zijn benoemd.
- Evalueer jaarlijks of indicatoren geen ongewenst gedrag uitlokken (bijvoorbeeld tickets te vroeg sluiten om de MTTR-KPI kunstmatig te verbeteren).