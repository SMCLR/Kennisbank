---
id: ontwerp-problem-management-known-error-db
title: Problem Management en Known Error Database (KEDB) ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerprichtlijnen en sjabloon voor het inrichten van proactief en reactief Problem Management met een gestructureerde Known Error Database (KEDB) om terugkerende incidenten structureel weg te nemen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, ITIL, ITSM]
tags: [problem-management, kedb, known-error, root-cause-analysis, workaround, incident-reductie, itil, beheerproces]
wp: [B1-K2-W2, P2-K1-W2]
related: [incident-review-blameless-postmortem, ontwerp-knowledge-centered-service-kcs, ontwerp-major-incident-management-proces, itil-continual-improvement-pdca-model]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Incident Management herstelt de dienstverlening zo snel mogelijk, maar neemt de onderliggende oorzaak vaak niet weg. Zonder formeel Problem Management blijven dezelfde storingen terugkeren en raakt de servicedesk overbelast met herhaalmeldingen. Met een doordacht Problem-proces en een actuele Known Error Database (KEDB) leg je grondoorzaken en tijdelijke workarounds gestructureerd vast en stuur je gericht op definitieve oplossingen.

## Ontwerpprincipes en afwegingen

Een effectief ontwerp maakt onderscheid tussen reactief Problem Management (gestart na een Major Incident of trend in incidenten) en proactief Problem Management (gestart vanuit monitoringtrends, vendor-advisories of loganalyse). Zodra de grondoorzaak bekend is, verandert een Problem-record in een Known Error in de KEDB, gekoppeld aan een goedgekeurde workaround voor de eerstelijns- en tweedelijnsondersteuning.

| Procesfase | Trigger | Hoofdactiviteit | Output |
| --- | --- | --- | --- |
| Problem-identificatie | 3+ gelijke incidenten in 14 dagen of 1 Major Incident | Trendanalyse en registratie Problem-record | Gekoppeld Problem-ticket met prioriteit |
| Problem-onderzoek | Toegewezen aan 2e/3e lijn of Problem-coördinator | Grondoorzaakanalyse (5x Waarom, Ishikawa, foutboom) | Bevestigde grondoorzaak (Root Cause) |
| Error Control (KEDB) | Grondoorzaak vastgesteld, permanente fix nog niet klaar | Documenteren symptomen, oorzaak en geteste workaround | Actief KEDB-record zichtbaar voor servicedesk |
| Definitieve oplossing | Goedgekeurde wijziging of kosten-batenafweging | Aanvragen RFC (Change) of formeel risico accepteren | Gesloten Problem en gearchiveerde KEDB-kaart |

## Aanpak en sjabloon

Definieer duidelijke drempelwaarden waarop een incidenttrend automatisch een Problem-record oplevert en maak de KEDB direct doorzoekbaar vanuit het incidentformulier in het ITSM-systeem. Koppel elk KEDB-artikel aan een eigenaar en een vervaldatum, zodat workarounds niet stilzwijgend veranderen in permanente pleisters.

```text safe
KEDB-record sjabloon (ITSM-ontwerp)
------------------------------------------------------------
KEDB-ID          : KE-YYYY-NNN
Problem-ID       : PRB-YYYY-NNN
Status           : Actief | In RFC | Opgelost | Risico geaccepteerd
Eigenaar         : [Team / Technisch Specialist]
Betrokken CI(s)  : [Applicatie, server, netwerkcomponent]
Herkenbare symptomen:
  - Foutmeldingen / logregels die de servicedesk direct herkent
  - Betrokken gebruikersgroep of locatie
Vastgestelde grondoorzaak:
  - Korte technische beschrijving + bewijs uit logs/analyse
Goedgekeurde workaround (stap voor stap):
  1. [Controleer voorwaarde]
  2. [Voer tijdelijke herstelactie uit]
  3. [Verifieer herstel bij gebruiker]
Permanente oplossing:
  - RFC-nummer of leverancierscase + verwachte oplosdatum
Reviewdatum      : [Maximaal 30 of 90 dagen na aanmaak]
```

## Voorbeeld

Een regionale zorginstelling met 1.800 medewerkers merkt dat het elektronisch cliëntendossier (ECD) elke maandagochtend traag reageert bij de wisseling van nacht- naar dagdienst. De servicedesk handelt wekelijks ruim 25 losse incidenten af door sessies handmatig te resetten. Na invoering van Problem Management wordt bij meer dan 5 identieke incidenten per week automatisch een Problem-record aangemaakt.

```text output
Problem-record   : PRB-2026-042 (Prioriteit: Hoog)
Gekoppelde INC   : 34 incidenten in 4 weken (gem. hersteltijd 18 min)
RCA-methode      : 5x Waarom + SQL-query-analyse
Grondoorzaak     : Wekelijkse index-rebuild op rapportagedatabase loopt door
                   tot 07:45 en blokkeert inlogtabellen tijdens dienstwissel.
KEDB-record      : KE-2026-019 (gepubliceerd voor 1e en 2e lijn)
Workaround       : Gebruikers via alternatieve RDS-broker omleiden en
                   rapportagejob pauzeren via beheerknop (hersteltijd: 3 min).
Permanente fix   : CHG-2026-188 — onderhoudsvenster verplaatst naar zondag
                   02:00 en online index-rebuild geactiveerd.
Resultaat        : 0 herhaalincidenten in de 8 weken na doorvoering.
```

## Veelvoorkomende fouten

- **Elk los incident als Problem registreren**: hierdoor raakt de Problem-backlog overvol en blijft er geen capaciteit over voor echte structurele knelpunten.
- **Workarounds als definitieve oplossing laten bestaan**: zonder gekoppelde RFC en reviewdatum blijft de KEDB vol staan met verouderde noodoplossingen.
- **Problem-eigenaarschap niet beleggen**: als niemand formeel eindverantwoordelijk is voor voortgang, blijven onderzoeken liggen tussen 2e lijn, leverancier en applicatiebeheer.
- **KEDB loskoppelen van de servicedesktool**: wanneer medewerkers in een losse map of wiki moeten zoeken, gebruiken zij de KEDB niet tijdens het aannemen van meldingen.

## Controle achteraf

- Controleer of de triggerregels voor het aanmaken van Problem-records eenduidig zijn geconfigureerd en bekend zijn bij alle servicedeskmedewerkers.
- Verifieer dat elk actief KEDB-record een eigenaar, een geteste workaround en een gekoppelde RFC of vastgelegde risicoacceptatie bevat.
- Meet maandelijks het percentage herhaalincidenten en de daling in gemiddelde hersteltijd bij incidenten met een KEDB-koppeling.
---
id: ontwerp-request-fulfillment-standaardaanvragen
title: Request Fulfillment en geautomatiseerde standaardaanvragen ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpaanpak voor het scheiden van serviceverzoeken van incidenten en het standaardiseren en automatiseren van veelvoorkomende aanvragen in de servicecatalogus.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, ITIL, Automatisering]
tags: [request-fulfillment, serviceverzoek, standaardaanvraag, servicecatalogus, automatisering, workflow, selfservice, sla]
wp: [P2-K1-W1, B1-K2-W2]
related: [it-servicecatalogus-ontwerp, ontwerp-service-desk-selfservice-shift-left-strategie, ontwerp-service-level-management-xla, ontwerp-beheermodel-bisl-asl-itil-samenhang]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een groot deel van de werklast op een IT-servicedesk bestaat niet uit storingen, maar uit voorspelbare verzoeken zoals nieuwe accounts, extra rechten, software-installaties en hardware-aanvragen. Door Request Fulfillment strak te ontwerpen met vaste aanvraagmodellen, vooraf goedgekeurde workflows en automatische afhandeling dalen de doorlooptijden drastisch en voorkom je handmatige fouten.

## Ontwerpprincipes en afwegingen

Scheid Request Fulfillment altijd strikt van Incident Management. Een incident is een ongeplande onderbreking; een service request is een vooraf gedefinieerde, herhaalbare aanvraag met bekend risico. Hoe vaker een aanvraag voorkomt en hoe lager het risico, des te meer loont volledige automatisering via het ITSM-portaal gekoppeld aan Identity & Access Management (IAM) of endpointbeheer.

| Categorie aanvraag | Risico en goedkeuring | Aanbevolen afhandelmodel | Voorbeelden |
| --- | --- | --- | --- |
| Laag risico, hoog volume | Vooraf goedgekeurd (geen akkoord nodig) | Volledig geautomatiseerd (zero-touch) | Wachtwoordreset, standaardsoftware, Wi-Fi-gastaccount |
| Gemiddeld risico, middelhoog volume | Automatische manager- of data-eigenaar-goedkeuring | Semi-geautomatiseerd via workflow + script | Toegang tot afdelingsmap, extra licentie, gedeelde mailbox |
| Hoog risico of uitzondering | Meervoudige goedkeuring (manager + security/budget) | Gestandaardiseerde takenlijst met handmatige controle | Beheerdersrechten, niet-standaard hardware, VPN voor externen |

## Aanpak en sjabloon

Inventariseer eerst de top-15 meest voorkomende aanvragen van de afgelopen zes maanden. Ontwerp voor elke aanvraag een vast Request Model met verplichte invoervelden, goedkeuringsregels, afhandeltaken en een heldere levertijd (OLA/SLA). Voorkom vrije tekstvelden waar gestructureerde keuzelijsten mogelijk zijn, omdat vrije tekst automatisering blokkeert.

```yaml
request_model:
  id: REQ-APP-LICENTIE
  naam: Aanvraag aanvullende applicatielicentie
  categorie: Software & Licenties
  doelgroep: Alle medewerkers met actief dienstverband
  invoervelden:
    - naam: applicatie_naam
      type: keuzelijst
      verplicht: true
    - naam: kostenplaats
      type: automatisch_uit_hr
      verplicht: true
    - naam: zakelijke_onderbouwing
      type: tekst_max_250
      verplicht: true
  goedkeuring:
    type: lijnmanager_of_applicatieeigenaar
    escalatie_na_werkdagen: 3
  uitvoering:
    methode: api_koppeling_iam_groep
    automatisch_bij_akkoord: true
    fallback_team: Werkplekbeheer
  servicelevel:
    doel_doorlooptijd: 4 kantooruren na goedkeuring
    terugkoppeling: automatische e-mail + status in selfserviceportaal
```

## Voorbeeld

Een middelgrote gemeente met 650 ambtenaren verwerkt maandelijks 190 aanvragen voor gedeelde mailboxen, toegangsrechten en nieuwe werkplekken. Voorheen kwamen deze per e-mail binnen en duurde de afhandeling gemiddeld 4,5 werkdagen door heen-en-weer vragen over ontbrekende gegevens. Met een nieuw Request Fulfillment-ontwerp worden de 10 meest gevraagde diensten als gestructureerde catalogusitems aangeboden.

```text output
Resultaat na 3 maanden nieuw Request Fulfillment-ontwerp:
- Catalogusitems live         : 10 standaardaanvragen (68% van totaal volume)
- Volledig geautomatiseerd    : 4 aanvragen (o.a. standaardsoftware, distributielijst)
- Semi-geautomatiseerd        : 6 aanvragen (automatische manager-goedkeuring + IAM-taak)
- Gem. doorlooptijd voorheen  : 4,5 werkdagen
- Gem. doorlooptijd nu        : 3,5 uur (geautomatiseerd: < 15 minuten)
- Foutpercentage onvolledige aanvragen: gedaald van 41% naar 4%
- Bespaarde servicedesktijd   : 26 uur per maand (herbestemd voor Problem Management)
```

## Veelvoorkomende fouten

- **E-mail als invoerkanaal blijven toestaan voor standaardaanvragen**: hierdoor ontbreken verplichte velden en blijft de servicedesk handmatig gegevens navragen.
- **Te complexe catalogus met honderden losse items**: gebruikers verdwalen en kiezen alsnog voor het algemene formulier "Overige vraag".
- **Goedkeuringsstappen zonder vervangingsregeling**: als een manager op vakantie is, blijven aanvragen wekenlang stil liggen zonder automatische delegatie.
- **Licentie- en kostenimplicaties niet opnemen in de workflow**: automatische toekenning zonder budget- of licentiecontrole leidt snel tot onbeheerste softwarekosten.

## Controle achteraf

- Controleer of minstens de top-10 hoogvolume-aanvragen volledig via gestructureerde formulieren zonder verplichte handmatige herinvoer verlopen.
- Verifieer dat elke goedkeuringsworkflow een escalatiepad en afwezigheidsdelegatie heeft.
- Toets maandelijks welk percentage aanvragen nog via "Overige vraag" of e-mail binnenkomt en breid op basis daarvan de catalogus gericht uit.
---
id: ontwerp-major-incident-management-proces
title: Major Incident Management (MIM) ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerp voor een strak Major Incident Management-proces met eenduidige escalatiedrempels, rollen zoals de MIM-lead, een virtuele war room en gecontroleerde communicatie.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, ITIL, Continuiteit]
tags: [major-incident, mim, escalatie, war-room, crisiscommunicatie, prio-1, rollen, hersteltijd]
wp: [B1-K2-W2, B1-K3-W1]
related: [ontwerp-incidentcommunicatie-statuspagina-sjabloon, incident-review-blameless-postmortem, ontwerp-problem-management-known-error-db, ontwerp-availability-management-mtbf-mtbsi]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Major Incident (Prio 1) legt kritieke bedrijfsprocessen stil of vormt een ernstig veiligheids- of reputatierisico. In zo'n situatie faalt het reguliere incidentproces: ad-hoc overleg, tegenstrijdige updates en onduidelijk leiderschap verlengen de uitvaltijd onnodig. Een vooraf ontworpen Major Incident Management-proces (MIM) borgt directe coördinatie, focus op snel herstel en heldere communicatie naar directie en gebruikers.

## Ontwerpprincipes en afwegingen

De kern van MIM is strikte scheiding tussen procescoördinatie, technische oplossing en communicatie. De Major Incident Manager (MIM-lead) lost de storing niet zelf technisch op, maar bewaakt tempo, besluiten en tijdslijn. Technische specialisten mogen niet worden afgeleid door bellende managers; alle externe updates lopen via de communicatiecoördinator.

| Rol in MIM-team | Verantwoordelijkheid | Bevoegdheid | Wie vult deze rol in? |
| --- | --- | --- | --- |
| Major Incident Manager (MIM-lead) | Regie op proces, war room, escalaties en voortgang | Mag specialisten vrijmaken en noodwijzigingen initiëren | Servicemanager of aangewezen MIM-coördinator |
| Technisch Lead | Coördineert diagnose, hypothesen en herstelacties | Stuurt 2e/3e lijn en externe leveranciers technisch aan | Senior infrastructuur- of applicatiespecialist |
| Communicatiecoördinator | Stelt statusupdates op voor gebruikers, directie en statuspagina | Publiceert goedgekeurde berichten op vaste intervallen | Servicedesk-lead of communicatieadviseur |
| Scribent (Notulist) | Legt tijdslijn, besluiten, geteste hypothesen en acties vast | Vraagt verduidelijking in de bridge voor het logboek | Junior beheerder of servicedeskmedewerker |

## Aanpak en sjabloon

Leg objectieve drempelwaarden vast voor het uitroepen van een Major Incident, bijvoorbeeld: uitval van een Tier-1-applicatie, meer dan 25 procent van de medewerkers getroffen, of een vermoeden van een security-incident met datalekrisico. Richt een vooraf aangemaakte virtuele war room (Teams/Zoom-bridge + vast chatkanaal) en een noodbelboom in die ook werkt als het eigen bedrijfsnetwerk of de e-mail uitligt.

```text safe
MIM-runbook sjabloon (eerste 60 minuten)
------------------------------------------------------------
T+00 min | Detectie & Validatie
         - Controleer drempelcriteria (impact x urgentie = Prio 1)
         - Roep formeel Major Incident uit; start P1-ticket
T+10 min | Mobilisatie War Room
         - Alarmeer MIM-lead, Technisch Lead, Scribent en leveranciers
         - Open vooraf ingerichte bridge (inclusief out-of-band telefoonnummer)
T+15 min | Eerste interne en externe update
         - Publiceer melding op statuspagina: symptoom, impact, volgende update
T+20 min | Diagnose- en herstelcyclus (elke 15-30 min herhalen)
         - Inventariseer recente wijzigingen (laatste 24 uur)
         - Test 1 hypothese per specialist; leg uitkomst vast in tijdslijn
         - Besluit over workaround, failover of Emergency Change
Herstel  | Validatie & Sluiting
         - Laat key-users herstel bevestigen voordat P1 wordt verlaagd
         - Stuur eindbericht en plan binnen 5 werkdagen een postmortem
```

## Voorbeeld

Een mbo-onderwijsinstelling met 9.000 studenten kampt tijdens de centrale examenweek om 08:20 uur met uitval van de Identity Provider (SSO). Studenten kunnen niet inloggen in de digitale toetsomgeving. Omdat uitval tijdens examens direct aan het Prio-1-criterium voldoet, activeert de servicedesk binnen vijf minuten het MIM-proces.

```text output
MIM-logboek (samenvatting) — MI-2026-007
- 08:22 : Prio 1 uitgeroepen door servicedesk; MIM-lead gealarmeerd via SMS/belboom.
- 08:28 : War room actief (MIM-lead, IAM-specialist, Netwerkbeheerder, Examenbureau).
- 08:32 : Statuspagina bijgewerkt + SMS naar examenlocaties (volgende update 08:50).
- 08:39 : Scribent noteert nachtelijke certificaatvernieuwing op loadbalancer (03:00).
- 08:47 : Technisch Lead bevestigt ontbrekende tussenliggende CA-keten op proxy.
- 08:54 : Emergency Change uitgevoerd: volledige certificaatketen hersteld.
- 09:01 : Key-users op 3 locaties bevestigen succesvolle toetslogin (MTTR: 39 min).
- 09:05 : Eindbericht gepubliceerd; Problem-record PRB-2026-014 + postmortem gepland.
```

## Veelvoorkomende fouten

- **Onduidelijke drempelwaarden voor Prio 1**: zonder harde criteria wordt een grote storing te laat geëscaleerd of wordt elke klacht van een directeur ten onrechte een Major Incident.
- **Geen out-of-band communicatiekanaal**: als de war room uitsluitend via Microsoft Teams loopt terwijl de internetlijn of SSO-dienst plat ligt, kan het crisisteam elkaar niet bereiken.
- **Zoeken naar schuld tijdens de war room**: discussies over wie een fout maakte vertragen het herstel; grondoorzaak en leerpunten horen thuis in de postmortem achteraf.
- **Vergeten van een vaste updatecadans**: stilte vanuit IT leidt tot paniek en tientallen telefoontjes naar technici, zelfs als er inhoudelijk nog geen doorbraak is.

## Controle achteraf

- Controleer of de MIM-drempelwaarden, rollenmatrix en out-of-band contactlijst actueel en offline beschikbaar zijn voor alle dienstdoende coördinatoren.
- Voer minstens tweemaal per jaar een tabletop-oefening uit om de mobilisatietijd (doel: onder 15 minuten) en rolverdeling te toetsen.
- Verifieer na elk Major Incident of binnen vijf werkdagen een blameless postmortem en bijbehorend Problem-record zijn opgeleverd.
---
id: ontwerp-service-level-management-xla
title: Van klassieke SLA naar XLA (Experience Level Agreement)
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader om klassieke technische SLA-afspraken uit te breiden met Experience Level Agreements (XLA) zodat gebruikersbeleving en productiviteit meetbaar worden gestuurd.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, ITIL, Governance]
tags: [sla, xla, gebruikersbeleving, servicemanagement, kpi, watermelon-effect, tevredenheid, digital-employee-experience]
wp: [P2-K1-W1, P2-K1-W2]
related: [ontwerp-supplier-management-kwartaalreview, ontwerp-service-desk-selfservice-shift-left-strategie, itil4-service-value-system-guiding-principles, high-availability-beschikbaarheid-sla-rekenen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel IT-organisaties halen elke maand 99,8 procent beschikbaarheid en 95 procent van hun SLA-hersteltijden, terwijl eindgebruikers toch ontevreden zijn over trage werkplekken, ingewikkelde formulieren of onpersoonlijke ondersteuning. Dit staat bekend als het watermeloeneffect: groen van buiten, rood van binnen. Door naast technische SLA's een Experience Level Agreement (XLA) te ontwerpen, stuur je op daadwerkelijke gebruikerservaring en zakelijke waarde.

## Ontwerpprincipes en afwegingen

Een XLA vervangt de SLA niet, maar vult deze aan. De SLA borgt het technische fundament (uptime, responstijd, hersteltijd), terwijl de XLA meet hoe gebruikers het resultaat ervaren en hoeveel productiviteit zij verliezen door frictie. Een goed XLA-ontwerp combineert altijd subjectieve data (korte micro-enquêtes, CSAT/eNPS) met objectieve telemetrie (inlogtijd, applicatiecrashes, verloren werktijd).

| Dimensie | Klassieke SLA | Experience Level Agreement (XLA) |
| --- | --- | --- |
| Focus | Technische output en procesnaleving | Eindgebruikerservaring en werkproductiviteit |
| Typische meting | 99,5% uptime, 90% tickets opgelost binnen 8 uur | Minimaal 8,0 gebruikersscore, < 30 min verloren tijd/maand |
| Databronnen | ITSM-ticketsysteem, monitoringtools | Micro-surveys, DEX-telemetrie, sentimentanalyse, focusgroepen |
| Sturing | Contractuele naleving en boete/bonus | Continu verbeteren van werkprocessen en selfservice |

## Aanpak en sjabloon

Begin niet organisatiebreed, maar kies twee tot drie herkenbare gebruikersreizen (zoals "Nieuwe medewerker onboarden" of "Hybride werken op de digitale werkplek"). Definieer per reis één duidelijke XLA-doelstelling ondersteund door drie tot vier concrete ervaringsindicatoren (XPI's) en koppel deze aan bestaande technische indicatoren.

```text safe
XLA-ontwerpsjabloon per gebruikersreis
------------------------------------------------------------
Gebruikersreis     : Hybride werken op de digitale werkplek
XLA-ambitie        : Medewerkers kunnen zonder merkbare IT-frictie op elke
                     locatie direct productief werken.
Streefwaarde XLA   : Experience Score >= 7,8 (schaal 1-10) per kwartaal

Gekoppelde XPI's (ervaring + telemetrie):
1. Opstart- en inlogbeleving (objectief)
   - 95% van de laptops start en logt in binnen 45 seconden.
2. Onderbrekingsvrije werkdag (objectief)
   - Gemiddeld < 1 applicatiecrash of VPN-drop per gebruiker per maand.
3. Eerste-keer-goed ondersteuning (proces + gevoel)
   - Minimaal 80% van de meldingen zonder heropening opgelost;
     micro-enquête "Voelde u zich direct geholpen?" >= 8,0.
4. Verloren productieve tijd (impact)
   - Zelfgerapporteerd IT-tijdverlies <= 20 minuten per medewerker per maand.

Governance         : Maandelijkse XLA-bespreking tussen IT, HR en business-
                     vertegenwoordigers; acties vastleggen in CIR.
```

## Voorbeeld

Een Nederlandse zakelijke dienstverlener met 420 medewerkers rapporteerde maandenlang groene SLA-cijfers bij haar externe werkplekleverancier (99,7% uptime, 94% SLA-naleving). Toch bleek uit het jaarlijkse medewerkersonderzoek dat IT een 5,9 scoorde. Bij invoering van een XLA-pilot werden korte één-vraag-metingen na ticketafhandeling gecombineerd met endpoint-telemetrie.

```text output
XLA-kwartaalrapportage Q3 — Digitale Werkplek (420 medewerkers)
- Klassieke SLA-status       : GROEN (99,7% uptime, 93% op tijd opgelost)
- XLA Experience Score       : 6,4 (doel >= 7,8 -> ORANJE/ROOD)
- Grootste frictiepunt #1    : Gem. laptop-opstarttijd 118 sec (oorzaak:
                               dubbele security-agents na recente migratie)
- Grootste frictiepunt #2    : 34% van de tickets na 1e sluiting binnen 5 dagen
                               opnieuw gemeld (te snelle ticket-sluiting)
- Verbeteracties Q4          : Security-agent opgeschoond + 24-uurs wachttijd
                               voor automatische sluiting met checkvraag
- Resultaat Q4-meting        : Opstarttijd 38 sec, Experience Score naar 8,1
```

## Veelvoorkomende fouten

- **Te lange enquêtes versturen**: vragenlijsten met 15 vragen leiden tot enquêtemoeheid en een respons onder de 5 procent; beperk metingen tot 1 tot 3 gerichte vragen.
- **Alleen subjectieve meningen meten zonder technische data**: een lage score zonder telemetrie of ticketanalyse maakt het onmogelijk om de echte oorzaak te vinden.
- **Boeteclausules koppelen aan een nieuwe XLA**: XLA's werken het best als gezamenlijk verbeterinstrument; financiële straffen stimuleren manipulatie in plaats van samenwerking.
- **Geen terugkoppeling geven aan gebruikers**: als medewerkers feedback geven maar nooit horen wat ermee is verbeterd, stopt de bereidheid om mee te werken.

## Controle achteraf

- Controleer of elke XLA-doelstelling zowel een objectieve prestatiemaat als een directe gebruikersmeting bevat.
- Verifieer dat de enquêterespons representatief is (doel: minimaal 20 tot 30 procent respons op micro-metingen) en niet wordt gedomineerd door één afdeling.
- Zorg dat afwijkingen op XLA-indicatoren direct worden vertaald naar concrete verbeteracties in het Continual Improvement Register (CIR).
---
id: ontwerp-event-management-filtering-correlatie
title: ITIL Event Management ontwerpen met filtering en correlatie
category: ontwerp
subcategory: Beheerprocessen
description: Architectuur en regelset voor het classificeren, filteren en correleren van monitoringevents zodat alleen relevante verstoringen automatisch leiden tot incidenttickets.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, ITIL, Monitoring]
tags: [event-management, monitoring, alerting, correlatie, deduplicatie, alert-fatigue, itsm-koppeling, automatisering]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-major-incident-management-proces, ontwerp-capacity-performance-management-proces, ontwerp-availability-management-mtbf-mtbsi, ontwerp-problem-management-known-error-db]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne hybride infrastructuren genereren duizenden statusmeldingen per uur vanuit servers, netwerkapparatuur, cloudplatformen en applicaties. Wanneer elke melding direct een e-mail of incidentticket aanmaakt, ontstaat alert fatigue en missen beheerders echte storingen. Een goed ontworpen ITIL Event Management-proces filtert ruis weg, correleert samenhangende meldingen en koppelt alleen zinvolle gebeurtenissen aan tickets of automatische herstelacties.

## Ontwerpprincipes en afwegingen

ITIL onderscheidt drie typen events: informatief (normale werking, alleen loggen), waarschuwing (naderende drempelwaarde, preventieve actie of lage prioriteit) en uitzondering (dienst verstoord of kritieke drempel overschreden, directe actie). Pas altijd vier bewerkingsstappen toe voordat een event het ITSM-systeem bereikt: normalisatie, deduplicatie, onderhoudsonderdrukking (maintenance window) en topologiecorrelatie.

| Eventtype | Betekenis | Verwerking in event-engine | ITSM-actie |
| --- | --- | --- | --- |
| Informatief | Normale statuswijziging (backup geslaagd, login) | Opslaan in centrale log/SIEM voor audit en trendanalyse | Geen ticket |
| Waarschuwing (Warning) | Drempel nadert limiet (bijv. schijf 85%, hoge latency) | Dedupliceren + wachtijd (bijv. 10 min aanhoudend) | Laag-prioriteit ticket of automatisch opschoonscript |
| Uitzondering (Exception) | Component uitgevallen of kritieke fout (dienst plat) | Correleren op CMDB-relaties (parent-child) | 1 geconsolideerd Prio 1/2 incident + alarmering |

## Aanpak en sjabloon

Koppel de monitoring- en event-engine aan de CMDB of een actuele afhankelijkheidsboom. Als een core-switch of firewall uitvalt, mogen de 40 achterliggende servers geen 40 losse Prio-2-tickets aanmaken; de correlatieregel herkent de parent-uitval en voegt de child-meldingen als context toe aan één hoofdticket. Definieer daarnaast een hysteresis-marge (flapping-bescherming) zodat een korte piek van enkele seconden geen alarm veroorzaakt.

```yaml
event_correlatie_beleid:
  naam: Basisregelset Infrastructuur-naar-ITSM
  onderhoudsvenster_onderdrukking:
    bron: itsm_goedgekeurde_changes
    actie: onderdruk_ticket_log_wel_event
  deduplicatie:
    sleutel: [ci_naam, metric_naam, ernst]
    venster_seconden: 600
    actie: verhoog_teller_in_bestaand_ticket
  flapping_bescherming:
    min_duur_voor_alert_sec: 180
    herstel_bevestiging_sec: 300
  correlatieregels:
    - naam: parent_netwerk_uitval
      als_parent_status: down
      onderdruk_child_alerts: true
      voeg_child_toe_als_notitie: true
  auto_herstel:
    - trigger: service_gestopt_non_kritiek
      actie: herstart_service_max_1x
      maak_ticket_bij_falen: true
      prioriteit_bij_falen: P3
```

## Voorbeeld

Een middelgrote logistieke onderneming met 120 virtuele servers en 14 magazijnlocaties ontving maandelijks 1.850 automatisch aangemaakte monitoringtickets, waarvan 78 procent loos alarm of dubbele meldingen bij korte WAN-haperingen. Na invoering van een event-correlatielaag met parent-child-relaties, 3-minuten flapping-drempels en geautomatiseerde onderhoudsonderdrukking veranderde het beeld drastisch.

```text output
Vergelijking Event Management (gemiddelde per maand)
- Ruwe monitoringevents ontvangen : 48.200
- Geclassificeerd als informatief : 41.900 (alleen gelogd)
- Onderdrukt door onderhoudsvenster:  1.120 (gekoppeld aan RFC-vensters)
- Gefilterd door flapping/dedup   :  4.890
- Gecorreleerde parent-child sets :    185 (i.p.v. 940 losse tickets)
- Automatisch hersteld zonder mens:     62 (bijv. printspooler/logrotatie)
- Definitief aangemaakte tickets  :    128 (daling van 93% t.o.v. 1.850)
- Gemiddelde reactietijd op echte P1/P2-storingen: van 24 min naar 6 min
```

## Veelvoorkomende fouten

- **Standaard leveranciersdrempels ongewijzigd aanzetten**: out-of-the-box monitoring vuurt vaak direct alarm bij 80 procent CPU-piek gedurende 1 minuut, wat bij batchjobs continu ruis geeft.
- **Geen koppeling met goedgekeurde onderhoudsvensters**: tijdens regulier patchen stromen de ticketwachtrijen vol met meldingen van geplande herstarts.
- **Auto-tickets zonder automatische sluiting of herstelcontrole**: als een korte dip vanzelf herstelt maar het ticket open blijft staan, verspillen beheerders tijd aan spookstoringen.
- **Ontbrekende eigenaar per alarmregel**: zonder duidelijke toewijzing van een oplosgroep belanden monitoringtickets op de algemene servicedesk waar niemand ze kan duiden.

## Controle achteraf

- Controleer of minder dan 10 procent van de automatisch gegenereerde tickets achteraf als "loos alarm" of "geen actie nodig" wordt afgesloten.
- Test periodiek een gesimuleerde parent-uitval (bijvoorbeeld een vestigingsrouter) om te verifiëren dat slechts één hoofdticket ontstaat.
- Evalueer elk kwartaal de top-10 meest voorkomende waarschuwingsevents en pas drempels aan of los de onderliggende oorzaak op via Problem Management.
---
id: ontwerp-supplier-management-kwartaalreview
title: Leveranciersmanagement en kwartaalreviews (QBR) inrichten
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader voor het segmenteren van IT-leveranciers en het gestructureerd uitvoeren van Quarterly Business Reviews (QBR) op basis van SLA-, KPI- en risicorapportages.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, ITIL, Governance]
tags: [supplier-management, leveranciersmanagement, qbr, kwartaalreview, sla-rapportage, contractbeheer, kpi, regieorganisatie]
wp: [P2-K1-W2, B1-K3-W1]
related: [ontwerp-service-level-management-xla, ontwerp-beheermodel-bisl-asl-itil-samenhang, ontwerp-continuous-improvement-register-cir, itil4-vier-dimensies-servicemanagement]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vrijwel elke moderne IT-omgeving leunt op externe leveranciers voor cloudhosting, SaaS-applicaties, netwerkverbindingen en werkplekbeheer. Zonder gestructureerd leveranciersmanagement verschuift de regie naar de leverancier, blijven SLA-schendingen onopgemerkt en stapelen verborgen meerkosten zich op. Met een heldere leveranciersindeling en vaste Quarterly Business Reviews (QBR) stuur je aantoonbaar op prestaties, kosten, security en innovatie.

## Ontwerpprincipes en afwegingen

Behandel niet elke leverancier op dezelfde manier. Classificeer leveranciers op basis van bedrijfskritikaliteit en contractwaarde in segmenten (strategisch, tactisch, operationeel, commodity). Stem de overlegfrequentie, rapportagediepte en escalatielijnen af op dat segment, zodat je schaarse regiecapaciteit inzet waar het risico het grootst is.

| Leverancierssegment | Kenmerken | Overlegcadans | Rapportage-eisen |
| --- | --- | --- | --- |
| Strategisch | Kritieke kernketen, hoge vervangingskosten (bijv. ERP, MSP) | Maandelijks operationeel + kwartaal QBR + jaarlijks directie | Volledig SLA/XLA-dashboard, security, roadmap, exitplan |
| Tactisch | Belangrijke ondersteunende diensten (bijv. telefonie, IAM) | Kwartaalreview (QBR) + halfjaarlijkse roadmap | SLA-rapportage, incidenttrends, capaciteit, kosten |
| Operationeel | Standaard diensten met beperkte ketenimpact | Halfjaarlijkse review | Basis SLA-naleving en factuurcontrole |
| Commodity | Eenvoudig vervangbaar (hardware, losse licenties) | Alleen bij contractverlenging of escalatie | Leverbetrouwbaarheid en prijsafspraken |

## Aanpak en sjabloon

Verzamel voorafgaand aan elke QBR niet alleen de rapportage van de leverancier, maar vergelijk deze met eigen meetgegevens uit het ITSM-systeem, monitoring en eindgebruikersfeedback. Gebruik een vaste QBR-agenda met een gewogen leveranciersscorekaart, zodat prestaties over meerdere kwartalen objectief vergelijkbaar blijven.

```text safe
QBR-agenda en scorekaart sjabloon (90 minuten)
------------------------------------------------------------
Deelnemers  : Contracteigenaar, Servicemanager (klant) + Accountmanager,
              Service Delivery Manager (leverancier)
Input       : SLA/KPI-rapportage leverancier + eigen ITSM-meting (5 werkdagen vooraf)

Vaste agenda:
1. Terugblik actielijst vorig kwartaal (10 min)
2. Prestaties op SLA, XLA en incidenttrends (25 min)
   - Beschikbaarheid, op-tijd opgeloste tickets, herhaalincidenten
3. Security, compliance en continuiteit (15 min)
   - Patchstatus, kwetsbaarheden, back-up/restore-testen, certificeringen (ISO/SOC2)
4. Financieel overzicht en capaciteit (15 min)
   - Contractkosten vs. meerwerk, licentiegebruik, groeiprognose
5. Roadmap, innovatie en verbetervoorstellen (15 min)
6. Besluiten, escalaties en nieuwe acties met eigenaar/deadline (10 min)

Scorekaart (gewogen):
- SLA & Kwaliteit (35%) | Security & Compliance (25%)
- Kosten & Voorspelbaarheid (20%) | Samenwerking & Proactiviteit (20%)
```

## Voorbeeld

Een middelgrote zorgorganisatie besteedt het infrastructuur- en werkplekbeheer uit aan een Managed Service Provider (MSP) als strategische leverancier. Na herhaalde klachten over trage wijzigingen en onverklaarbaar meerwerk wordt een gestructureerde QBR met eigen tegenmeting ingevoerd.

```text output
QBR-samenvatting Q2 — Strategische MSP (Infrastructuur & Werkplek)
- Beschikbaarheid kernplatform : 99,92% (norm >= 99,8% -> GROEN)
- Prio-2 incidenten op tijd    : 84% (norm >= 92% -> ROOD)
- Patchcompliance binnen 14d   : 91% (norm >= 98% -> ORANJE)
- Ongepland meerwerk           : EUR 14.200 (overschrijding budget 28%)
- Gewogen QBR-score Q2         : 6,6 / 10 (Q1 was 7,4 -> dalende trend)

Vastgestelde verbeteracties:
1. MSP levert binnen 10 werkdagen herstelplan voor Prio-2 doorlooptijd
   en zet extra 2e-lijns capaciteit in (Eigenaar: SDM leverancier).
2. Meerwerk boven EUR 1.500 voortaan uitsluitend na voorafgaande
   schriftelijke opdrachtbevestiging (Eigenaar: Contracteigenaar klant).
3. Maandelijkse patchrapportage op serverniveau verplicht vanaf juli.
```

## Veelvoorkomende fouten

- **Blind vertrouwen op het rapport van de leverancier**: leveranciers meten soms exclusief "klantwachttijd" of eigen onderhoudsvensters, waardoor de rapportage rooskleuriger oogt dan de werkelijkheid.
- **Alleen praten over problemen uit de afgelopen week**: zonder structurele trendanalyse over het hele kwartaal verzandt de QBR in incidentpolitiek.
- **Security en exit-voorwaarden vergeten in de review**: verlopen ISO-certificaten, achterstallig patchen of ongeteste datamigratie komen pas aan het licht tijdens een crisis of contracteinde.
- **Geen acties met deadlines en opvolging vastleggen**: wanneer afspraken uit de QBR niet worden bewaakt, verliest het overleg zijn gezag.

## Controle achteraf

- Controleer of alle kritieke leveranciers zijn geclassificeerd en voorzien van een aangewezen interne contract- en service-eigenaar.
- Verifieer dat QBR-verslagen, scorekaarten en verbeteracties centraal worden gearchiveerd en input leveren voor contractverlenging of heraanbesteding.
- Toets jaarlijks of de SLA-definities, security-eisen en exit-afspraken nog aansluiten op de huidige bedrijfsrisico's.
---
id: ontwerp-knowledge-centered-service-kcs
title: Knowledge-Centered Service (KCS) ontwerpen voor de servicedesk
category: ontwerp
subcategory: Documentatie
description: Ontwerpaanpak om Knowledge-Centered Service (KCS) in te richten zodat kennisartikelen continu tijdens het oplossen van tickets worden gecreëerd, hergebruikt en verbeterd.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, ITIL, Kennisbeheer]
tags: [kcs, knowledge-management, kennisbank, servicedesk, shift-left, solve-loop, evolve-loop, ticketafhandeling]
wp: [B1-K2-W2, P2-K1-W2]
related: [kennisbank-governance-reviewcyclus, ontwerp-service-desk-selfservice-shift-left-strategie, ontwerp-problem-management-known-error-db, itil-continual-improvement-pdca-model]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel IT-teams wordt documentatie gezien als een aparte taak "voor als er tijd over is", waardoor kennisbanken snel verouderen en kennis in de hoofden van enkele senior medewerkers blijft zitten. Knowledge-Centered Service (KCS) integreert kennisopbouw direct in de dagelijkse ticketafhandeling. Elke opgeloste melding verrijkt de kennisbank, versnelt toekomstige ondersteuning en maakt selfservice voor eindgebruikers mogelijk.

## Ontwerpprincipes en afwegingen

KCS werkt met twee onderling verbonden cycli: de **Solve Loop** (reactief, tijdens elk ticket: zoeken, gebruiken, markeren of aanmaken) en de **Evolve Loop** (periodiek: patronen analyseren, artikelen samenvoegen en content gezond houden). Kennis wordt geschreven in de taal van de gebruiker ("just-in-time, good enough") en pas gepolijst wanneer blijkt dat een artikel daadwerkelijk vaker wordt gebruikt.

| KCS-rol | Verantwoordelijkheid in de kennisbank | Publicatierechten |
| --- | --- | --- |
| KCS Candidate (Starter) | Zoekt eerst in kennisbank, koppelt artikelen en maakt concepten aan | Concept (Work in Progress) — review vereist |
| KCS Contributor | Schrijft en verbetert artikelen direct tijdens ticketafhandeling | Mag intern publiceren voor servicedesk |
| KCS Publisher | Publiceert goedgekeurde artikelen naar het selfserviceportaal | Mag extern publiceren voor eindgebruikers |
| KCS Coach / Domain Expert | Begeleidt collega's, bewaakt artikelkwaliteit (AQI) en analyseert kennishiaten | Volledige redactie-, archiveer- en kwaliteitsrechten |

## Aanpak en sjabloon

Richt in het ITSM-systeem een verplichte maar lichte koppeling in tussen ticket en kennisartikel (Search Early, Search Often). Gebruik een strakke, korte artikelstructuur zodat medewerkers binnen twee minuten een bruikbaar artikel kunnen vastleggen zonder lange handleidingen te hoeven schrijven.

```text safe
KCS-artikel sjabloon (Content Standard)
------------------------------------------------------------
Titel         : [Korte omschrijving in woorden van de gebruiker]
                Bijv. "Outlook vraagt steeds opnieuw om wachtwoord op laptop"
Status        : Concept | Intern | Extern (Selfservice) | Gearchiveerd
Doelgroep     : Eindgebruiker | 1e lijn | 2e lijn
Omgeving      : [Applicatie / OS / Versie, bijv. Windows 11 + Microsoft 365]

Symptoom / Vraag:
- Exacte foutmelding of zichtbaar gedrag zoals de gebruiker het meldt.

Oorzaak (indien bekend):
- Korte duiding in 1-2 zinnen.

Oplossing:
1. [Concrete stap 1]
2. [Concrete stap 2]
3. [Controleer of het probleem is opgelost]

Metadata:
- Gekoppelde tickets: [automatisch bijgehouden]
- Laatst hergebruikt: [datum] | Kwaliteitscheck (AQI): [datum]
```

## Voorbeeld

Een Nederlandse onderwijsinstelling met 350 medewerkers en 4.500 studenten verwerkt 1.200 tickets per maand op een servicedesk van 6 fte. Nieuwe medewerkers hebben ruim drie maanden inwerktijd nodig omdat oplossingen in losse e-mails en chats staan. Na een KCS-implementatie van vier maanden met vier coaches en directe koppeling in het ticketsysteem ontstaan meetbare verbeteringen.

```text output
KCS-resultaten na 4 maanden (servicedesk 6 fte):
- Kennisbank-koppeling op tickets : gestegen van 12% naar 74%
- Zelf aangemaakte/bijgewerkte artikelen: 215 (waarvan 68 extern gepubliceerd)
- First Contact Resolution (FCR)  : gestegen van 58% naar 73%
- Gemiddelde afhandeltijd 1e lijn : gedaald van 16 min naar 10 min
- Inwerktijd nieuwe medewerker    : verkort van 12 weken naar 5 weken
- Selfservice ticketreductie      : -18% op top-10 veelgestelde vragen
```

## Veelvoorkomende fouten

- **Medewerkers belonen op aantal geschreven artikelen**: kwantiteitsdoelen leiden tot dubbele, oppervlakkige artikelen; stuur in plaats daarvan op hergebruik en kwaliteitsscore (AQI).
- **Zware goedkeuringscommissies voor interne artikelen**: als elk intern artikel weken wacht op redactie, verliest KCS zijn snelheid en haken medewerkers af.
- **Kennisbank vullen vóór de start zonder ticketcontext**: vooraf geschreven artikelen sluiten vaak niet aan op echte gebruikersvragen en blijven ongelezen.
- **Geen tijd reserveren voor de Evolve Loop**: zonder periodieke opschoning en trendanalyse ontstaan verouderde duplicaten en blijven onderliggende fouten onopgelost.

## Controle achteraf

- Controleer maandelijks via steekproeven de Article Quality Index (AQI): kloppen titel, symptomen, stappenplan en doelgroep?
- Meet het hergebruikpercentage (percentage tickets opgelost met een bestaand artikel) en het aantal gevonden maar ontbrekende artikelen.
- Verifieer dat artikelen die meer dan 12 maanden niet zijn geraadpleegd automatisch worden voorgedragen voor review of archivering.
---
id: ontwerp-continuous-improvement-register-cir
title: Continual Improvement Register (CIR) opzetten en prioriteren
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerp voor een centraal Continual Improvement Register (CIR) inclusief prioriteringsmodel en ritme om verbeterinitiatieven vanuit het beheerteam structureel te realiseren.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, ITIL, Kwaliteitsmanagement]
tags: [cir, continual-improvement, pdca, prioriteren, beheerteam, kwaliteitsverbetering, backlog, itil4]
wp: [P2-K1-W2, B1-K3-W1]
related: [itil-continual-improvement-pdca-model, incident-review-blameless-postmortem, ontwerp-service-level-management-xla, ontwerp-problem-management-known-error-db]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Goede verbeterideeën ontstaan overal in het IT-beheer: na een postmortem, tijdens een kwartaalreview, uit een gebruikersklacht of bij een beheerder die telkens hetzelfde handmatige werk doet. Zonder centrale plek verdwijnen deze ideeën in notulen, chats en hoofden, terwijl de waan van de dag regeert. Een Continual Improvement Register (CIR) legt verbeterinitiatieven gestructureerd vast, prioriteert ze objectief en borgt daadwerkelijke uitvoering.

## Ontwerpprincipes en afwegingen

Een CIR is geen vrijblijvende wensenlijst, maar een beheerde verbeterbacklog met duidelijke eigenaarschap en meetbare doelen. Beperk het aantal gelijktijdig lopende verbeteringen (Work in Progress-limiet) zodat acties ook echt worden afgerond. Gebruik een eenvoudig, transparant scoringsmodel zoals Impact versus Inspanning (of WSJF/MoSCoW) om emotie en "wie het hardst roept" uit de prioritering te halen.

| Kwadrant (Impact / Inspanning) | Prioriteit | Aanpak in beheerteam | Voorbeeld |
| --- | --- | --- | --- |
| Hoge impact, lage inspanning | Direct (Quick Win) | Binnen 1 tot 2 sprints oppakken | Automatisch ticket-sjabloon voor top-3 meldingen |
| Hoge impact, hoge inspanning | Gepland project | Opdelen in deelstappen, budget/capaciteit reserveren | Invoeren geautomatiseerde onboarding via IAM |
| Lage impact, lage inspanning | Opportunistisch | Meenemen tijdens regulier onderhoud of rustige uren | Opschonen verouderde monitoring-waarschuwingen |
| Lage impact, hoge inspanning | Niet doen (Parkeren) | Formeel afwijzen of parkeren met toelichting | Maatwerkkoppeling voor 2 gebruikers per jaar |

## Aanpak en sjabloon

Richt één centraal CIR in (bijvoorbeeld in het ITSM-systeem, Jira of Azure DevOps) waar elke medewerker een verbeteridee kan indienen. Plan een vaste maandelijkse CIR-sessie van 45 minuten waarin de servicemanager en teamleads nieuwe voorstellen scoren, maximaal 3 tot 5 actieve verbeteringen selecteren en afgeronde acties evalueren op effect.

```text safe
CIR-item sjabloon (Continual Improvement Register)
------------------------------------------------------------
CIR-ID            : CIR-2026-014
Titel             : [Korte actiegerichte titel]
Bron              : Postmortem | QBR | Audit | XLA | Beheerteam | Problem
Probleem / Kans   : [Wat gaat nu mis of kan beter? Inclusief nulmeting]
Gewenst resultaat : [Meetbaar doel, bijv. -40% doorlooptijd of 0 fouten]
Score (1-5)       : Impact: [1-5] | Urgentie/Risico: [1-5] | Inspanning: [1-5]
Prioriteitsscore  : (Impact + Urgentie) / Inspanning
Eigenaar          : [1 verantwoordelijke persoon]
Status            : Nieuw | Geanalyseerd | Goedgekeurd | In uitvoering | Geborgd
Doelkwartaal      : [Q1 / Q2 / Q3 / Q4]
Evaluatie achteraf: [Is het beoogde effect 30 dagen na oplevering behaald?]
```

## Voorbeeld

Een MKB-productiebedrijf met een IT-team van 8 medewerkers kampt met een volle werkvoorraad en merkt dat verbeteracties uit audits en storingen vaak na twee maanden vergeten zijn. Het team richt een CIR in met een vaste reservering van 10 procent van de wekelijkse beheercapaciteit voor verbeterwerk.

```text output
CIR-overzicht Q3 (selectie van actieve en afgeronde items)
- CIR-2026-008 | Bron: Postmortem | Score: 4,5 (Quick Win)
  Actie : Automatische controle op certificaatverloop 30/14/7 dagen vooraf.
  Status: Geborgd — 0 certificaatstoringen in Q3 (was 3 in voorgaande 6 mnd).
- CIR-2026-011 | Bron: Beheerteam | Score: 3,8 (Gepland)
  Actie : PowerShell-script voor standaard aanmaak projectmappen + rechten.
  Status: In uitvoering (70%) — verwachte besparing 6 uur/maand.
- CIR-2026-015 | Bron: XLA-meting | Score: 1,2 (Geparkeerd)
  Actie : Volledige herinrichting intranet-zoekmachine.
  Status: Geparkeerd — te hoge inspanning t.o.v. beperkt aantal klachten.
```

## Veelvoorkomende fouten

- **Geen vaste tijd reserveren voor verbeterwerk**: als verbeteracties "tussendoor" moeten gebeuren, winnen incidenten en projecten altijd.
- **Te veel verbeteringen tegelijk starten**: tien half afgemaakte initiatieven leveren nul waarde op; beperk lopend werk tot maximaal één tot twee acties per teamlid of subteam.
- **Verbeteringen sluiten bij oplevering zonder effectmeting**: een nieuw script of proces is pas geslaagd wanneer de beoogde daling in fouten, tijd of risico daadwerkelijk is aangetoond.
- **Het CIR als managementlijstje gebruiken**: als beheerders en servicedeskmedewerkers geen eigen knelpunten mogen indienen, ontstaat er geen draagvlak.

## Controle achteraf

- Controleer of elk actief CIR-item een concrete nulmeting, een meetbaar streefdoel en één duidelijke eigenaar heeft.
- Verifieer dat de maandelijkse CIR-review daadwerkelijk plaatsvindt en dat verouderde of afgewezen items netjes worden gesloten.
- Rapporteer per kwartaal aan management en team welke afgeronde CIR-items aantoonbaar tijd, kosten of storingen hebben bespaard.
---
id: ontwerp-capacity-performance-management-proces
title: Cyclisch capaciteits- en prestatiemanagement ontwerpen
category: ontwerp
subcategory: Continuiteit
description: Ontwerp voor een cyclisch capaciteits- en prestatiemanagementproces (meten, analyseren, afstemmen en voorspellen) om knelpunten en overdimensionering te voorkomen.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, ITIL, Capaciteitsplanning]
tags: [capaciteitsmanagement, prestatiemanagement, performance, forecasting, baseline, bottleneck, schaalbaarheid, continuiteit]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-availability-management-mtbf-mtbsi, ontwerp-event-management-filtering-correlatie, high-availability-beschikbaarheid-sla-rekenen, ontwerp-continuous-improvement-register-cir]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zowel te weinig als te veel capaciteit kost geld: ondercapaciteit leidt tot trage applicaties, uitval tijdens piekmomenten en noodaankopen, terwijl structurele overcapaciteit zorgt voor onnodige cloud- en hardwarekosten. Met een cyclisch capaciteits- en prestatiemanagementproces stem je middelen (CPU, geheugen, opslag, netwerk en licenties) voortdurend af op de huidige en toekomstige bedrijfsvraag.

## Ontwerpprincipes en afwegingen

Goed capaciteitsmanagement bestaat uit drie lagen die op elkaar aansluiten: **Business Capacity** (groei in gebruikers, transacties, seizoenspieken), **Service Capacity** (responstijden en doorvoer van eindgebruikersdiensten) en **Component Capacity** (belasting van servers, databases, storage en netwerklijnen). Stuur nooit alleen op gemiddelden; een gemiddelde CPU-belasting van 40 procent kan alsnog 100 procent verzadiging verbergen tijdens de ochtendpiek.

| Processtap | Kernvraag | Belangrijkste metingen en input | Output |
| --- | --- | --- | --- |
| 1. Meten (Monitoring) | Hoe presteert de omgeving nu? | P95-responstijd, CPU/RAM-piek, IOPS, bandbreedte, licenties | Actuele baseline en trendgrafieken |
| 2. Analyseren | Waar ontstaan knelpunten of verspilling? | Correlatie tussen belasting, foutpercentages en piekuren | Bottleneck-rapportage en rightsizing-lijst |
| 3. Afstemmen (Tuning) | Kunnen we optimaliseren zonder bij te kopen? | Query-optimalisatie, caching, loadbalancing, VM-rightsizing | Verbeterde prestaties binnen bestaand budget |
| 4. Voorspellen (Forecasting) | Wanneer bereiken we de grens bij groei? | Bedrijfsplannen, seizoenspatronen, 6-12 mnd trendlijn | Capaciteitsplan en investeringsvoorstel |

## Aanpak en sjabloon

Leg per kritieke dienst een heldere prestatiebaseline en vaste drempelwaarden vast voor waarschuwing (bijvoorbeeld 70% structurele piekbelasting) en actie (80% bij N+1-clusters, zodat uitval van één node nog opgevangen kan worden). Koppel capaciteitsplanning aan de begrotingscyclus en grote projecten, zodat nieuwe applicaties of uitbreidingen vooraf worden doorgerekend.

```text safe
Kwartaal-capaciteitsplan sjabloon (per kernplatform)
------------------------------------------------------------
Dienst / Platform   : [Bijv. Virtualisatiecluster + SQL-omgeving]
Business-driver     : [Aantal gebruikers, orders/uur, leerlingaantal]
Huidige baseline    :
  - P95-responstijd : [ms] (norm: < 500 ms)
  - Piekbelasting   : CPU [%] | RAM [%] | Storage [TB / IOPS] | WAN [Mbps]
  - N+1-marge       : [Voldoende / Krap / Onvoldoende bij uitval 1 node]

Groeiprognose (12 maanden):
  - Verwachte groei : [+X% gebruikers / +Y TB data / geplande projecten]
  - Voorspelde grens: [Maand waarin 75% of N+1-drempel wordt bereikt]

Aanbevolen maatregelen:
  1. Tuning / Rightsizing : [Ongebruikte VM's/licenties opschonen]
  2. Uitbreiding / Schaling: [Extra node, storage-tier of autoscale-regel]
  3. Benodigde levertijd  : [Weken voor inkoop + implementatie]
```

## Voorbeeld

Een Nederlandse webwinkel en groothandel in tuinartikelen verwerkt in het voorjaar (maart tot juni) drie keer zoveel orders als in de winter. Vorig jaar liep de ERP-database in april vast tijdens een zonnig weekend. Met een cyclisch capaciteitsproces wordt elk kwartaal een vooruitblik van twaalf maanden opgesteld op basis van orderprognoses en P95-metingen.

```text output
Capaciteitsanalyse Q1 (voorbereiding voorjaarspiek)
- Huidige winterpiek          : 420 orders/uur | DB-CPU P95: 38% | IOPS: 3.200
- Verwachte voorjaarspiek     : 1.350 orders/uur (incl. 15% groei t.o.v. vorig jaar)
- Stresstest-uitkomst         : Bij 950 orders/uur stijgt DB-latency > 1.200 ms
                                door ontbrekende index en trage rapportagequery.
- Maatregel 1 (Tuning)        : Index toegevoegd + rapportages naar read-replica
                                -> capaciteit stijgt naar 1.500 orders/uur.
- Maatregel 2 (Cloud-schaling): Autoscale-regel webservers (min 2, max 6)
                                geactiveerd van 1 maart t/m 30 juni.
- Kostenbesparing             : Geen dure permanente hardware-upgrade nodig;
                                tijdelijke cloudkosten EUR 1.450 voor heel seizoen.
```

## Veelvoorkomende fouten

- **Alleen gemiddelden rapporteren in plaats van P95/P99-pieken**: gebruikers ervaren traagheid tijdens piekuren, ook als het daggemiddelde laag lijkt.
- **N+1-redundantiemarge vergeten in de capaciteitsberekening**: een cluster met drie hosts op 75 procent belasting raakt direct overbelast zodra één host uitvalt voor onderhoud of storing.
- **Businessplannen niet betrekken bij IT-capaciteit**: overnames, nieuwe vestigingen of grote marketingcampagnes verrassen het beheerteam als capaciteitsmanagement puur technisch blijft.
- **Direct hardware of cloudcapaciteit bijkopen zonder tuning**: inefficiënte queries of geheugenlekken verhelpen met grotere servers is duur en verschuift het probleem slechts tijdelijk.

## Controle achteraf

- Controleer of voor alle bedrijfskritieke diensten actuele P95-baselines, drempelwaarden en een 12-maanden prognose beschikbaar zijn.
- Verifieer dat de N+1- of failoversituatie expliciet is meegenomen in de maximale benuttingsgraad.
- Toets elk kwartaal of ongebruikte capaciteit (wees-VM's, overgedimensioneerde cloudinstances, onbenutte licenties) wordt opgeschoond.
---
id: ontwerp-availability-management-mtbf-mtbsi
title: Availability Management ontwerpen met MTBF, MTBSI en ketenberekening
category: ontwerp
subcategory: Continuiteit
description: Ontwerpmethode voor Availability Management met betrouwbaarheidsmetingen (MTBF, MTBSI, MTTR), ketenberekening voor serie- en parallelle componenten en beleid voor onderhoudsvensters.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, ITIL, Continuiteit]
tags: [availability-management, beschikbaarheid, mtbf, mtbsi, mttr, ketenberekening, onderhoudsvenster, redundantie]
wp: [P2-K1-W1, P2-K2-W1]
related: [high-availability-beschikbaarheid-sla-rekenen, ontwerp-capacity-performance-management-proces, ontwerp-major-incident-management-proces, ontwerp-service-level-management-xla]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een beschikbaarheidsbelofte zoals 99,9 procent uptime klinkt eenvoudig, maar is zonder rekenkundige onderbouwing een gok. Availability Management vertaalt bedrijfseisen voor beschikbaarheid naar meetbare ontwerpkeuzes voor redundantie, herstelsnelheid en onderhoudsvensters. Door te sturen op kengetallen als MTBF, MTBSI en MTTR voorkom je zwakke schakels (Single Points of Failure) in kritieke ketens.

## Ontwerpprincipes en afwegingen

Beschikbaarheid hangt niet alleen af van hoe vaak iets stuk gaat, maar ook van hoe snel het wordt hersteld. Daarnaast maakt de architectuur het verschil: componenten in **serie** verlagen de totale ketenbeschikbaarheid (`A_keten = A1 x A2 x ...`), terwijl **parallelle** (redundante) componenten de beschikbaarheid sterk verhogen (`A_parallel = 1 - (1 - A1) x (1 - A2)`).

| Kengetal | Betekenis | Formule / Definitie | Ontwerpsturing |
| --- | --- | --- | --- |
| MTBF (Mean Time Between Failures) | Gemiddelde tijd dat een dienst ongestoord draait | Totale bedrijfstijd / aantal storingen | Verhogen via betere hardware, patchen, Problem Management |
| MTTR (Mean Time To Restore) | Gemiddelde hersteltijd per storing | Totale uitvaltijd / aantal storingen | Verlagen via monitoring, runbooks, failover, MIM |
| MTBSI (Mean Time Between System Incidents) | Gemiddelde tijd van start storing tot start volgende storing | `MTBF + MTTR` | Geeft inzicht in storingsfrequentie voor de business |
| Beschikbaarheid (%) | Aandeel overeengekomen servicetijd dat dienst werkt | `(AST - Downtime) / AST x 100%` | Afstemmen op Agreed Service Time (AST) en onderhoudsvensters |

## Aanpak en sjabloon

Breng eerst de volledige afhankelijkheidsketen van de dienst in kaart, inclusief identiteit (DNS/IAM), netwerk, firewall, applicatieserver, database en stroomvoorziening. Bereken de ketenbeschikbaarheid en spoor direct de zwakste schakel op. Spreek daarnaast expliciet met de business af wat de Agreed Service Time (AST) is (bijvoorbeeld 07:00-22:00 of 24x7) en of geplande onderhoudsvensters buiten de beschikbaarheidsmeting vallen.

```text safe
Ketenberekening & Availability-ontwerpsjabloon
------------------------------------------------------------
1. Definieer Agreed Service Time (AST):
   - Bijv. 24x7 (8.760 uur/jaar) of kantoortijd ma-vr 07:00-19:00 (3.120 uur/jaar)
   - Gepland onderhoudsvenster: bijv. 1e zondag 01:00-05:00 (wel/niet in SLA)

2. Bereken componentbeschikbaarheid:
   - Serie (beide nodig):      A_serie    = A1 x A2
   - Parallel (N+1 redundant): A_parallel = 1 - ((1 - A1) x (1 - A2))

3. Controleer hersteltijd-impact:
   - Beschikbaarheid = MTBF / (MTBF + MTTR)
   - Vuistregel: 99,9% op 24x7 staat max. 8,76 uur downtime per jaar toe.
                 99,95% staat max. 4,38 uur toe; 99,99% max. 52,6 minuten.

4. Identificeer Single Points of Failure (SPOF):
   - Elke schakel in serie met A < doelwaarde vereist redundantie of
     snellere MTTR (bijv. automatische failover i.p.v. handmatige restore).
```

## Voorbeeld

Een middelgroot ziekenhuis ontwerpt de infrastructuur voor een laboratoriumsysteem dat 24x7 beschikbaar moet zijn met een minimale ketenbeschikbaarheid van 99,95 procent (maximaal 4,38 uur uitval per jaar). De keten bestaat uit een internet-/WAN-lijn, firewall, applicatielaag en database.

```text output
Ketenberekening Variant A (enkele WAN-lijn + enkele firewall = SPOF):
- 1x WAN-lijn          : 99,80%
- 1x Firewall          : 99,90%
- 2x App-server (N+1)  : 1 - (0,005 x 0,005) = 99,9975%
- 2x Database (HA)     : 1 - (0,003 x 0,003) = 99,9991%
Totaal Variant A       : 0,998 x 0,999 x 0,999975 x 0,999991 = 99,697%
                         (ca. 26,5 uur uitval/jaar -> DOEL 99,95% NIET GEHAALD)

Ketenberekening Variant B (redundante WAN + HA-firewall toegevoegd):
- 2x WAN (gescheiden)  : 1 - (0,002 x 0,002) = 99,9996%
- 2x Firewall (HA)     : 1 - (0,001 x 0,001) = 99,9999%
- 2x App-server (N+1)  : 99,9975%
- 2x Database (HA)     : 99,9991%
Totaal Variant B       : 99,996% (ca. 21 minuten/jaar -> DOEL GEHAALD)
Onderhoudsbeleid       : Rolling updates zonder onderbreking; kwartaal-failovertest.
```

## Veelvoorkomende fouten

- **Componentbeschikbaarheid aanzien voor ketenbeschikbaarheid**: vier componenten in serie met elk 99,9 procent leveren samen slechts 99,6 procent op, ruim onder de beoogde 99,9 procent.
- **Verborgen gemeenschappelijke afhankelijkheden negeren**: twee "redundante" glasvezellijnen die door dezelfde straatgeul lopen of twee servers op één stroomgroep vallen tegelijk uit.
- **Beschikbaarheid verhogen zonder failover te testen**: een theoretisch HA-cluster waarvan de automatische omschakeling nooit is getest, faalt vaak juist tijdens een echte storing.
- **Onduidelijkheid over onderhoudsvensters in de SLA**: als IT geplande herstarts buiten de meting houdt terwijl gebruikers ze wél als hinderlijk ervaren, ontstaat direct conflict over de cijfers.

## Controle achteraf

- Controleer of de ketenberekening alle ondersteunende diensten (DNS, IAM, certificaatbeheer, netwerk, stroom) meeneemt en geen ongedocumenteerde SPOF bevat.
- Verifieer dat MTBF, MTBSI en MTTR maandelijks worden gemeten en besproken om sluipende betrouwbaarheidsproblemen vroeg te signaleren.
- Plan minimaal halfjaarlijks een gecontroleerde failover- en hersteltest om de werkelijke MTTR te valideren tegen de ontworpen norm.
