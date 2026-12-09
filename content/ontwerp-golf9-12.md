---
id: ontwerp-prince2-scrum-hybride-it-project
title: Hybride projectbesturing ontwerpen met PRINCE2 en Scrum
category: ontwerp
subcategory: Governance en advies
description: Ontwerpaanpak om de faserings- en besturingsstructuur van PRINCE2 effectief te combineren met iteratieve Agile/Scrum-uitvoering in IT-projecten.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance]
tags: [prince2, scrum, agile, hybride-project, stuurgroep, stage-gate, governance, projectbesturing]
wp: [B1-K2-W1, P2-K1-W1]
related: [projectaanpak-waterval-agile-kanban-it-beheer, stakeholderanalyse-it-project, ontwerp-kwaliteitsborging-definition-of-ready, ontwerp-portfolio-management-prioriteren-wsjf]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel Nederlandse organisaties vereisen strakke budget-, risico- en fasebewaking (PRINCE2), terwijl IT-teams hun technische oplevering het liefst iteratief organiseren (Scrum). Een hybride projectontwerp voorkomt dat beide werelden botsen: de stuurgroep behoudt grip op businesscase en mijlpalen via stage-gates, terwijl het uitvoeringsteam per sprint waardevolle, geteste deelresultaten oplevert.

## Ontwerpprincipes en rolverdeling

In een hybride model bestuur je op twee niveaus. Op strategisch en tactisch niveau gebruik je PRINCE2-fasen (stages), toleranties voor tijd en geld, en expliciete go/no-go-momenten. Op operationeel niveau vervangt Scrum het klassieke werkpakket door een geprioriteerde Product Backlog en korte sprints van twee weken. De grootste valkuil is dubbele verslaglegging; zorg dat de Sprint Review direct dient als input voor de voortgangsrapportage aan de stuurgroep.

| Besturingslaag | PRINCE2-element | Scrum-element | Ontwerpafspraak in hybride model |
| --- | --- | --- | --- |
| Besturing | Stuurgroep (Opdrachtgever) | Stakeholders | Beslist per fase (stage-gate) over budget, scope en doorgang |
| Sturing | Projectmanager | Product Owner & Scrum Master | PM bewaakt toleranties, risico's en afhankelijkheden; PO prioriteert backlog |
| Uitvoering | Werkpakket (Work Package) | Sprint Backlog | Een fase bestaat uit 2 tot 4 sprints met een vastgesteld fasedoel |
| Kwaliteit | Productbeschrijving | Definition of Done (DoD) | Kwaliteitseisen uit het PID worden vertaald naar een toetsbare DoD |
| Rapportage | Highlight Report | Sprint Review & Burn-up | Eén gedeeld voortgangsoverzicht na elke sprint voorkomt dubbel werk |

## Aanpak en sjabloon

Leg aan het begin van het project in het Project Initiatie Document (PID) vast welke vrijheidsgraden het Scrum-team heeft. Stel tijd en budget vast als vaste randvoorwaarden per fase, maar maak de detailscope flexibel via MoSCoW-prioritering op de Product Backlog.

```text safe
Sjabloon Hybride Governance-inrichting (PRINCE2 + Scrum)
1. Fasering (Stage-Gates):
   - Fase 1: Initiatie & Architectuur (PID, High-Level Design, backlog v1) -> Go/No-Go 1
   - Fase 2: Realisatie & Pilot (Sprint 1 t/m 4, werkende pilotomgeving)    -> Go/No-Go 2
   - Fase 3: Uitrol & Overdracht (Sprint 5 t/m 7, productie + beheer)       -> Acceptatie
2. Toleranties per fase:
   - Budget: +5% / -10% (escalatie naar stuurgroep bij overschrijding)
   - Tijd: maximaal +1 sprint uitloop per fase
   - Scope: Must-haves 100% verplicht; Should/Could-haves flexibel ruilbaar door PO
3. Overlegstructuur:
   - Dagelijks: Daily Stand-up (team + Scrum Master, 15 min)
   - 2-wekelijks: Sprint Review (demo aan gebruikers & PO) -> input Highlight Report
   - 4-wekelijks of per fase: Stuurgroepoverleg (budget, risico's, uitzonderingen)
4. Escalatiepad:
   - Technisch/scope binnen tolerantie -> Product Owner beslist
   - Overschrijding tijd/geld/Must-have -> Exception Report door PM aan Stuurgroep
```

## Voorbeeld

Een middelgrote gemeente migreert 650 werkplekken en 40 vakapplicaties naar een moderne cloudwerkplek. De directie eist vaste budgetbewaking per kwartaal (PRINCE2), terwijl de applicatieverpakking en Intune-inrichting door onbekende afhankelijkheden iteratief moeten plaatsvinden (Scrum).

```text output
Hybride opzet Gemeente-werkplekmigratie (looptijd 24 weken):
- Fase 1 (4 weken, waterval/PRINCE2):
  Opstellen PID, DPIA, aanbesteding licenties en referentie-architectuur.
  Stage-Gate 1: Stuurgroep geeft vrijgave voor EUR 185.000 realisatiebudget.
- Fase 2 (12 weken, 6 sprints van 2 weken):
  Sprint 1-2: Basis Intune-policies, Conditional Access en 10 kernapplicaties.
  Sprint 3-4: Pilotgroep van 40 medewerkers (Burgerzaken + IT), bijsturen op feedback.
  Sprint 5-6: Overige 30 vakapplicaties en automatische uitrolstraat afronden.
  Stage-Gate 2: Pilot scoort 8,2/10; 2 legacy-apps als Could-have verplaatst naar nazorg.
- Fase 3 (8 weken, 4 sprints):
  Gefaseerde uitrol per afdeling + overdracht naar lijnbeheer.
  Highlight Report na elke even sprint op basis van sprint-velocity en burn-up.
```

## Veelvoorkomende fouten

- **Twee kapiteins op één schip**: de Projectmanager en Product Owner geven tegenstrijdige prioriteiten aan het team omdat hun mandaat niet vooraf is afgebakend.
- **Waterval vermomd als Scrum (Wagile)**: alle detailontwerpen worden maanden vooraf dichtgetimmerd, waardoor het team tijdens sprints niets meer mag aanpassen op basis van voortschrijdend inzicht.
- **Overmatige documentatiedruk**: het team moet naast Jira-tickets en Sprint Reviews ook nog losse PRINCE2-werkpakketformulieren en wekelijkse urenverantwoordingen invullen.
- **Geen scope-flexibiliteit toestaan**: tijd, geld én 100% van de detailscope worden vastgezet, waardoor bij de eerste tegenvaller de kwaliteit of testfase wordt geschrapt.

## Controle achteraf

- Controleer of in het PID expliciet is vastgelegd welke beslissingen de Product Owner zelfstandig mag nemen en wanneer een Exception Report naar de stuurgroep verplicht is.
- Verifieer of elke PRINCE2-fase aansluit op een geheel aantal sprints en eindigt met een demo van werkende, geteste opleveringen.
- Toets of de Definition of Done alle verplichte compliance-, security- en beheereisen uit de PRINCE2-productbeschrijvingen afdekt.
---
id: ontwerp-work-breakdown-structure-wbs-it
title: Work Breakdown Structure en kritieke pad-analyse voor infrastructuurmigraties
category: ontwerp
subcategory: Infrastructuurontwerp
description: Methode om een complexe infrastructuurmigratie op te splitsen in beheersbare werkpakketten (WBS) en via het kritieke pad (CPM) de minimale doorlooptijd en risico's te bepalen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Projectmanagement]
tags: [wbs, kritieke-pad, cpm, planning, afhankelijkheden, migratie, werkpakket, doorlooptijd]
wp: [P2-K1-W1, P2-K1-W2]
related: [planning-schatting-it-project-buffers, ontwerp-prince2-scrum-hybride-it-project, overdracht-project-naar-beheer-service-transition]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Infrastructuurmigraties lopen vaak uit door onzichtbare technische afhankelijkheden, lange levertijden van hardware of vergeten beheertaken zoals monitoring en back-up. Met een Work Breakdown Structure (WBS) breek je het totale eindresultaat op volgens de 100%-regel in concrete, toewijsbare werkpakketten. Vervolgens laat een kritieke pad-analyse (Critical Path Method, CPM) precies zien welke taken geen speling hebben en dus de einddatum direct bepalen.

## WBS-structuur en kritieke pad-begrippen

Een goede WBS is productgericht (wat leveren we op?), niet alleen activiteitgericht. Hanteer als vuistregel de 8/80-regel: een werkpakket op het laagste niveau kost minimaal 8 uur (1 dag) en maximaal 80 uur (2 weken) aan inspanning, zodat je voortgang betrouwbaar kunt meten. Voor het kritieke pad bepaal je per taak de vroegste start/einddatum (ES/EF), de laatste start/einddatum (LS/LF) en de totale speling (`Slack = LS - ES`).

| Begrip | Definitie | Betekenis voor de architect/projectleider |
| --- | --- | --- |
| 100%-regel | De WBS omvat 100% van de projectscope, inclusief projectmanagement en testen | Voorkomt verborgen werk zoals firewall-aanvragen, documentatie en nazorg |
| Finish-to-Start (FS) | Taak B kan pas starten als taak A volledig is afgerond | Standaard voor fysieke stappen (bijv. rack bouwen vóór bekabelen) |
| Kritieke pad (CPM) | De langste keten van afhankelijke taken met `speling = 0` | Elke dag vertraging op dit pad schuift de livegang direct op |
| Vrije speling (Float) | Aantal dagen dat een taak mag uitlopen zonder opvolgers te vertragen | Geeft ruimte om schaarse specialisten eerst op kritieke taken in te zetten |

## Aanpak en sjabloon

Werk van boven naar beneden: start bij het migratiedoel, splits op in domeinen (Netwerk, Compute, Security, Data, Beheer) en breek elk domein af tot werkpakketten met één eigenaar en meetbaar resultaat. Koppel daarna doorlooptijden en voorgangers om het kritieke pad te berekenen.

```text safe
Sjabloon WBS + CPM-analyse (Infrastructuurmigratie)
WBS-code | Werkpakket                         | Duur (dg) | Voorganger | Eigenaar
---------|------------------------------------|-----------|------------|----------
1.0      | Voorbereiding & Ontwerp            | -         | -          | Architect
1.1      |   High-Level & Low-Level Design    | 5         | -          | Architect
1.2      |   Hardware & licenties bestellen   | 15        | 1.1        | Inkoop
2.0      | Basis-infrastructuur               | -         | -          | Infra-team
2.1      |   Netwerk & firewall-regels        | 4         | 1.1        | Netwerk
2.2      |   Hypervisor-cluster installeren   | 5         | 1.2, 2.1   | Infra
2.3      |   Back-up & monitoring inrichten   | 3         | 2.2        | Beheer
3.0      | Migratie & Acceptatie              | -         | -          | Project
3.1      |   Testmigratie & rollback-test     | 4         | 2.3        | Infra
3.2      |   Productiemigratie (cutover)      | 2         | 3.1        | Team
3.3      |   Overdracht & decommissie oud     | 3         | 3.2        | Beheer

Rekenregel Kritieke Pad:
- Bereken voorwaarts: EF = ES + Duur (bij meerdere voorgangers: kies hoogste EF)
- Bereken achterwaarts: LS = LF - Duur (bij meerdere opvolgers: kies laagste LS)
- Kritieke taken: alle taken waarvoor (LS - ES) == 0
```

## Voorbeeld

Een regionale zorginstelling vervangt een verouderd on-premises VMware-cluster door een nieuw redundant hypervisor-cluster op twee locaties. De levertijd van de nieuwe servers bedraagt 15 werkdagen na goedkeuring van het Low-Level Design (LLD).

```text output
CPM-doorrekening Clustervervanging (werkdagen):
Taak | Beschrijving                | Duur | Voorg.   | ES | EF | LS | LF | Speling | Kritiek?
-----|-----------------------------|------|----------|----|----|----|----|---------|---------
1.1  | LLD & capaciteitsplan       |  5   | -        |  0 |  5 |  0 |  5 |    0    | JA
1.2  | Levertijd hardware          | 15   | 1.1      |  5 | 20 |  5 | 20 |    0    | JA
2.1  | VLANs & firewall-aanvragen  |  4   | 1.1      |  5 |  9 | 16 | 20 |   11    | nee
2.2  | Cluster bouwen & patchen    |  5   | 1.2, 2.1 | 20 | 25 | 20 | 25 |    0    | JA
2.3  | Back-up & monitoring        |  3   | 2.2      | 25 | 28 | 25 | 28 |    0    | JA
3.1  | Proefmigratie + hersteltest |  4   | 2.3      | 28 | 32 | 28 | 32 |    0    | JA
3.2  | Productiemigratie weekend   |  2   | 3.1      | 32 | 34 | 32 | 34 |    0    | JA

Uitkomst analyse:
- Minimale doorlooptijd: 34 werkdagen (exclusief projectbuffer van 5 dagen).
- Kritieke pad: 1.1 -> 1.2 -> 2.2 -> 2.3 -> 3.1 -> 3.2.
- Stuurmaatregel: hardware alvast pre-configureren bij leverancier (bespaart 2 dagen op 2.2)
  en firewall-wijzigingen (2.1) niet prioriteren boven afronding LLD (1.1).
```

## Veelvoorkomende fouten

- **Levertijden en aanvraagtijden vergeten**: fysieke glasvezel, SSL-certificaten, firewall-changes of serverlevertijden hebben weinig manuren maar domineren vaak het kritieke pad.
- **Doorlooptijd verwarren met inspanning**: een taak van 16 uur werk kan door een parttime specialist of wijzigingskalender (CAB) een doorlooptijd van 10 werkdagen hebben.
- **Alleen het bouwen opnemen in de WBS**: testen, gebruikerscommunicatie, documentatie, decommissie van oude servers en projectmanagement ontbreken, waardoor de 100%-regel wordt geschonden.
- **Resource-conflicten negeren**: twee parallelle taken buiten het kritieke pad zijn aan dezelfde netwerkspecialist toegewezen, waardoor ze in de praktijk alsnog serieel worden uitgevoerd.

## Controle achteraf

- Controleer of elk werkpakket op het laagste WBS-niveau een eenduidig eindresultaat, één verantwoordelijke en een realistische doorlooptijd heeft.
- Verifieer of alle externe afhankelijkheden (leveranciers, CAB-vensters, vergunningen of onderhoudsrampen) als expliciete taken met doorlooptijd zijn opgenomen.
- Beoordeel de top-3 risico's op het kritieke pad en leg een expliciete tijd- of projectbuffer vast vóór de definitieve cutover-datum.
---
id: ontwerp-aanbesteding-gunningscriteria-bpkv
title: Aanbesteding en leveranciersselectie met BPKV opzetten
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader om een IT-aanbesteding of offerte-uitvraag objectief te beoordelen op Beste Prijs-Kwaliteitverhouding (BPKV) met transparante wegings- en gunningscriteria.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance]
tags: [aanbesteding, bpkv, gunningscriteria, leveranciersselectie, programma-van-eisen, wegingsmatrix, inkoop, tco]
wp: [B1-K2-W1, B1-K2-W2]
related: [ontwerp-leveranciersselectie-rfi-rfp-wegingsmatrix, it-leveranciersbeoordeling-matrix, ontwerp-beheercontract-sla-kpi-rapportagestructuur, ontwerp-transition-exit-leverancierswissel]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij de inkoop van managed services, cloudplatformen of complexe IT-systemen leidt kiezen op de laagste prijs bijna altijd tot verborgen meerwerk, matige security of een moeizame beheerrelatie. Met de gunningsmethodiek Beste Prijs-Kwaliteitverhouding (BPKV) weeg je kwaliteit, betrouwbaarheid en duurzaamheid aantoonbaar mee naast de Total Cost of Ownership (TCO). Dit voorkomt willekeur, vergroot de vergelijkbaarheid tussen inschrijvers en maakt het gunningsbesluit juridisch en bestuurlijk verdedigbaar.

## Knock-out eisen versus gunningscriteria

Een BPKV-ontwerp scheidt strikt tussen **minimumeisen (knock-out)** en **gunningscriteria (wensen)**. Een eis beoordeel je binaire wijze (voldoet wel of niet), zoals ISO 27001-certificering of AVG-verwerking binnen de EER. Een gunningscriterium levert punten of een fictieve korting op waarmee leveranciers zich kunnen onderscheiden. Kies vooraf één rekenmethode (bijvoorbeeld puntensysteem of fictieve korting in euro's) en publiceer de exacte weging en beoordelingsschaal in de uitvraag.

| Element | Functie in aanbesteding | Voorbeeld IT-infrastructuur | Valkuil bij ontwerp |
| --- | --- | --- | --- |
| Uitsluitingsgrond / Geschiktheid | Toetst draagkracht en ervaring van leverancier | Minimaal 2 vergelijkbare referenties > 250 werkplekken | Eisen zo zwaar maken dat geschikte MKB-leveranciers uitvallen |
| Knock-out eis (Programma van Eisen) | Harde ondergrens; niet voldoen = uitsluiting | MFA verplicht op alle beheerportalen; data in EU | Wensen als knock-out formuleren waardoor niemand overblijft |
| Kwaliteitscriterium (BPKV) | Onderscheidend vermogen op aanpak, SLA en innovatie | Transitieaanpak, proactieve monitoring, security-volwassenheid | Vage criteria zonder duidelijke score-omschrijving per punt |
| Prijscriterium (TCO) | Vergelijkt totale kosten over contractduur (3-5 jaar) | Implementatie + maandelijks beheer + licenties + uurtarief meerwerk | Alleen op jaar 1 vergelijken en exit- of meerwerkkosten vergeten |

## Aanpak en sjabloon

Gebruik bij voorkeur een verhouding van 60% tot 70% kwaliteit en 30% tot 40% prijs bij kritieke IT-dienstverlening. Stel een onafhankelijk beoordelingsteam samen (architectuur, security, beheer en inkoop) dat eerst individueel scoort en daarna via een consensusvergadering één gemotiveerde eindscore per criterium vaststelt.

```text safe
Sjabloon BPKV-gunningsmodel (Verhouding 60% Kwaliteit / 40% Prijs)
1. Knock-out checklist (Voldoet / Voldoet niet):
   - ISO 27001 of aantoonbaar gelijkwaardig ISMS aanwezig
   - Dataopslag en beheer volledig binnen de EER (AVG-compliant)
   - Akkoord met verwerkersovereenkomst en exit-clausule
2. Kwaliteitscriteria (maximaal 60 punten):
   - K1. Architectuur, security & continuiteit (20 pt)
   - K2. Beheerorganisatie, SLA & proactieve monitoring (15 pt)
   - K3. Transitieplan & risicobeheersing (15 pt)
   - K4. Samenwerking, rapportage & innovatie (10 pt)
   Scoreschaal per criterium:
   - 0%  = Onvoldoende / niet beantwoord
   - 40% = Matig (beperkt concreet, risico's niet afgedekt)
   - 70% = Goed (voldoet ruim, concreet onderbouwd)
   - 100%= Uitstekend (aantoonbare meerwaarde en bewezen aanpak)
3. Prijscriterium (maximaal 40 punten, TCO over 4 jaar):
   - Formule: Prijsscore = (Laagste TCO / TCO inschrijver) x 40
   - TCO = Eenmalige transitie + (48 x maandfee) + (200 x gewogen uurtarief) + exitkosten
4. Eindscore = Kwaliteitsscore + Prijsscore (hoogste totaal wint)
```

## Voorbeeld

Een onderwijsstichting met 12 scholen besteedt het beheer van de netwerk- en cloudomgeving opnieuw aan voor een looptijd van 4 jaar. Drie leveranciers halen alle knock-out eisen en worden beoordeeld op het 60/40 BPKV-model.

```text output
BPKV-beoordeling Onderwijsstichting (4-jaars TCO):
Criterium (max pt)         | Leverancier A | Leverancier B | Leverancier C
---------------------------|---------------|---------------|--------------
K1 Architectuur/Sec (20)   |     14,0      |     18,0      |     12,0
K2 Beheer & SLA (15)       |     10,5      |     13,5      |      9,0
K3 Transitieplan (15)      |     10,5      |     12,0      |     10,5
K4 Samenwerking (10)       |      7,0      |      8,0      |      6,0
Subtotaal Kwaliteit (60)   |     42,0      |     51,5      |     37,5
---------------------------|---------------|---------------|--------------
4-jaars TCO (EUR)          |   620.000     |   685.000     |   590.000
Prijsscore (40 pt)         |     38,1      |     34,5      |     40,0
---------------------------|---------------|---------------|--------------
Eindscore BPKV (100 pt)    |     80,1      |     86,0      |     77,5

Conclusie:
Leverancier C is het goedkoopst, maar scoort zwak op security en beheervolwassenheid.
Leverancier B wint met 86,0 punten: 16% duurder dan C, maar met een aantoonbaar
sterker SOC, kortere hersteltijden en een realistisch migratieplan buiten lestijden.
```

## Veelvoorkomende fouten

- **Prijs-kwaliteitverhouding scheeftrekken**: bij kleine prijsverschillen kan een te steile prijsformule ervoor zorgen dat kwaliteit alsnog niet doorslaggevend is (controleer dit met een gevoeligheidsanalyse).
- **Wenselijke marketingteksten belonen**: zonder paginalimiet en verplichte concrete voorbeelden wint de leverancier met de beste tekstschrijver in plaats van de beste techniek.
- **Alleen de basisprijs meenemen in de TCO**: leveranciers bieden een lage maandfee aan, maar rekenen extreem hoge uurtarieven voor wijzigingen, projecten of een toekomstige exit.
- **Subjectieve beoordeling zonder motivatie**: scores toekennen zonder schriftelijke onderbouwing leidt bij aanbestedingen direct tot bezwaren of een kort geding.

## Controle achteraf

- Voer vóór publicatie van de uitvraag een gevoeligheidsanalyse uit met 3 fictieve offertes (goedkoop/matig, marktconform/goed, duur/uitstekend) om te toetsen of de rekenformule het gewenste resultaat geeft.
- Controleer of elke eis in het Programma van Eisen eenduidig, objectief toetsbaar en vrij van merkvoorkeur (of voorzien van "of gelijkwaardig") is geformuleerd.
- Verifieer of alle kwaliteitsbeloften uit de winnende offerte integraal als contractbijlage en SLA-verplichting worden opgenomen.
---
id: ontwerp-team-topologies-beheer-devops
title: IT-teamstructuur ontwerpen volgens Team Topologies
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpmodel om IT-beheer- en ontwikkelteams in te richten volgens Team Topologies zodat cognitieve belasting daalt en opleversnelheid stijgt.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, DevOps]
tags: [team-topologies, devops, platform-team, stream-aligned, enabling-team, organisatieontwerp, conway, cognitieve-belasting]
wp: [B1-K2-W1, P2-K1-W1]
related: [beheerorganisatie-lijnenmodel-taakverdeling, service-eigenaarschap-raci-matrix, ontwerp-outsourcing-regieorganisatie-retained, ontwerp-kennismatrix-busfactor-beheerteam]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele functionele silo's (aparte teams voor netwerk, servers, databases, security en applicaties) veroorzaken lange wachtrijen, veel overdrachtsmomenten en onduidelijk eigenaarschap. Team Topologies biedt een praktisch organisatiemodel om IT-teams rondom waardestromen in te richten. Hierdoor past de teamstructuur bij de gewenste systeemarchitectuur (Inverse Conway Maneuver) en blijft de cognitieve belasting per team beheersbaar.

## De vier teamtypen en drie interactiemodi

Team Topologies beperkt de organisatie tot vier fundamentele teamtypen en drie expliciete samenwerkingsvormen. Het uitgangspunt is dat **Stream-aligned teams** end-to-end verantwoordelijk zijn voor een specifieke dienst of applicatieketen, ondersteund door een **Platform team** dat herbruikbare selfservice-infrastructuur levert.

| Teamtype | Doel en verantwoordelijkheid | Voorbeeld in Nederlandse IT-organisatie | Gewenste interactiemodus |
| --- | --- | --- | --- |
| Stream-aligned team | Levert en beheert end-to-end één product of businessdomein | Team Klantportaal of Team Zorgadministratie (Dev + Ops) | Hoofdteam; consumeert diensten van Platform team |
| Platform team | Bouwt en beheert interne selfservice-bouwblokken (API's, IaC, CI/CD) | Cloud & Infra Platform Team (Azure Landing Zone, Kubernetes) | X-as-a-Service (laag contact, hoge standaardisatie) |
| Enabling team | Helpt andere teams tijdelijk om nieuwe kennis of tooling te adopteren | Security & DevSecOps Coaching Team of Cloud Enablement | Facilitating (tijdelijke coaching, daarna loslaten) |
| Complicated-subsystem team | Beheert hoogspecialistische componenten die te complex zijn voor elk team | Team Core-Netwerk/OT of Team ERP-koppelingen/IAM-kern | Collaboration (tijdelijk) of X-as-a-Service |

## Aanpak en sjabloon

Start niet met het hertekenen van het organogram, maar breng eerst de belangrijkste waardestromen (businessdiensten) en hun onderlinge afhankelijkheden in kaart. Meet daarna waar teams vastlopen op wachttijden of overbelasting door te veel verschillende technologieën.

```text safe
Sjabloon Team Topologies Ontwerpkaart (per team invullen)
Teamnaam             : Platform Team Cloud & Infra
Teamtype             : Platform team (6 FTE)
Missie               : Biedt veilige, gestandaardiseerde cloud- en CI/CD-bouwblokken
                       zodat stream-aligned teams zelfstandig kunnen deployen.
Afgebakende diensten : - Landing Zone & netwerkconnectiviteit (Terraform-modules)
                       - Centrale logging, monitoring & alerting (observability)
                       - Container-platform & geautomatiseerde backup-policies
Interactiecontracten : - Met Stream-aligned teams: X-as-a-Service via selfservice-catalogus
                       - Met Security Enabling team: Collaboration (2 sprints) voor
                         implementatie van geautomatiseerde policy-as-code controles
Cognitieve grens     : Maximaal 3 kernplatformen; geen directe eindgebruikerssupport
KPI / Succesmaat     : Zelfservice-adoptie > 80%, doorlooptijd omgeving < 1 uur
```

## Voorbeeld

Een middelgrote logistieke dienstverlener (450 medewerkers, 28 FTE IT) had vier aparte beheersilo's (Servicedesk, Systeembeheer, Applicatiebeheer, Development). Elke release duurde drie weken door overdrachten en fouten in configuratie. De organisatie herontwerpt de structuur naar Team Topologies.

```text output
Nieuwe teamindeling Logistieke Dienstverlener (28 FTE):
1. Stream-aligned Team 'Warehouse & Transport' (7 FTE):
   - End-to-end verantwoordelijk voor WMS, TMS en chauffeurs-app (bouw + 2e/3e lijn).
2. Stream-aligned Team 'Klant & Facturatie' (6 FTE):
   - End-to-end verantwoordelijk voor klantportaal, EDI-koppelingen en ERP-integratie.
3. Platform Team 'Werkplek & Cloud Infra' (8 FTE):
   - Levert standaard VM/container-templates, Azure AD/Entra, netwerk en monitoring
     als selfservice (X-as-a-Service) aan de stream-aligned teams + werkplekbeheer.
4. Enabling Team 'Security & Automatisering' (3 FTE):
   - Coacht de teams 6 maanden op CI/CD-pipelines, IaC en baseline hardening.
5. Servicedesk (4 FTE):
   - Blijft centraal 1e-lijns aanspreekpunt voor eindgebruikers met duidelijke
     escalatieroutes naar de twee stream-aligned teams en het platform team.

Resultaat na 2 kwartalen:
- Aantal overdrachten per release gedaald van 6 naar 1.
- Gemiddelde doorlooptijd infrastructuuraanvraag gedaald van 9 werkdagen naar 2 uur.
```

## Veelvoorkomende fouten

- **Het oude infrateam alleen hernoemen naar 'Platform team'**: zonder selfservice-producten, documentatie en automatisering blijft het een klassiek ticket-team met lange wachttijden.
- **Enabling teams gebruiken als extra handjes**: als het Enabling team operationeel werk overneemt in plaats van kennis over te dragen, verdwijnt het leereffect en ontstaat een nieuwe bottleneck.
- **Te veel kleine teams maken in een kleine IT-afdeling**: bij minder dan 15 FTE werkt een volledige uitsplitsing vaak averechts; kies dan voor één breed platformteam en één of twee waardestroomteams.
- **Interactiemodi permanent op 'Collaboration' laten staan**: intensieve samenwerking kost veel overlegtijd en hoort tijdelijk te zijn, totdat een dienst als X-as-a-Service kan worden afgenomen.

## Controle achteraf

- Controleer of elk team een heldere Team API (diensten, communicatiekanalen, werktijden en grenzen) heeft gepubliceerd.
- Verifieer of de cognitieve belasting per team realistisch is door het aantal beheerde systemen, technologieën en incidentstromen per team te inventariseren.
- Toets na één kwartaal of de afhankelijkheden tussen teams daadwerkelijk zijn afgenomen en stel de interactiemodi bij waar nodig.
---
id: ontwerp-outsourcing-regieorganisatie-retained
title: Regieorganisatie ontwerpen bij uitbesteding van IT-beheer
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader voor een Retained IT-organisatie waarmee een uitbestedende organisatie grip houdt op kosten, security, architectuur en leveranciersprestaties.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance]
tags: [outsourcing, regieorganisatie, retained-it, leveranciersmanagement, demand-supply, governance, sla, contractbeheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [ontwerp-beheercontract-sla-kpi-rapportagestructuur, service-eigenaarschap-raci-matrix, ontwerp-transition-exit-leverancierswissel, it-leveranciersbeoordeling-matrix]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties die hun infrastructuur- of werkplekbeheer uitbesteden, maken vaak de fout om alle interne IT-kennis af te bouwen. Je kunt uitvoering uitbesteden, maar eindverantwoordelijkheid voor continuïteit, informatiebeveiliging en businessaansluiting nooit. Een goed ontworpen regieorganisatie (Retained IT) borgt de vertaling van bedrijfsvraag naar leverancierssturing (Demand-Supply) en voorkomt dat de organisatie afhankelijk of stuurloos wordt.

## Kernfuncties van een regieorganisatie

De omvang van een regieorganisatie bedraagt in de praktijk meestal 5% tot 10% van het totale uitbestede IT-budget (of minimaal enkele benoemde rollen bij MKB). Splits de regie op drie niveaus: strategisch (koers en contract), tactisch (service, architectuur en security) en operationeel (dagelijkse afstemming over incidenten en wijzigingen).

| Regierol (Retained IT) | Hoofdtaak | Mag NIET worden uitbesteed omdat... |
| --- | --- | --- |
| IT-manager / Contracteigenaar | Strategische koers, budget, contract- en relatiemanagement | Commerciële belangen van leverancier wijken af van opdrachtgever |
| Enterprise / Solution Architect | Referentie-architectuur, koppelvlakken en roadmap bewaken | Voorkomt vendor lock-in en ongewenste eigen keuzes door leverancier |
| Information Security Officer (CISO/ISO) | Risicobeleid, audits, AVG-compliance en incidentregie | Organisatie blijft wettelijk verwerkingsverantwoordelijke (AVG/NIS2) |
| Service Delivery Manager (Demand) | SLA-bewaking, escalaties, change-goedkeuring en klanttevredenheid | Leverancier mag niet zijn eigen slager zijn bij SLA-rapportages |
| Informatiemanager / Product Owner | Vertalen van businessbehoeften naar functionele eisen en budget | Alleen de interne organisatie kent de primaire bedrijfsprocessen |

## Aanpak en sjabloon

Leg de scheiding van verantwoordelijkheden vast in een Demand-Supply RACI-matrix en koppel deze aan een vaste overlegkalender (Governance Cadence). Zorg dat de regieorganisatie toegang houdt tot onafhankelijke meetdata (zoals eigen monitoring of onbewerkte ticketexports) om SLA-rapportages te kunnen verifiëren.

```text safe
Sjabloon Governance- en Regiestructuur (Retained IT)
1. Strategisch niveau (Kwartaal / Halfjaar):
   - Overleg : Strategic Board (Directie opdrachtgever + Directie leverancier)
   - Agenda  : Jaarplan, innovatie, benchmark kosten, contractaanpassingen, exit-readiness
2. Tactisch niveau (Maandelijks):
   - Overleg : Tactisch Service Overleg (SDM opdrachtgever + SDM leverancier + Architect/ISO)
   - Agenda  : SLA/KPI-rapportage, trendanalyse incidenten, RFC-roadmap, security-bevindingen
3. Operationeel niveau (Wekelijks):
   - Overleg : Operationeel Beheeroverleg & CAB (Beheercoördinator + Teamlead leverancier)
   - Agenda  : Openstaande P1/P2-incidenten, probleembeheer, goedkeuring wijzigingen (CAB)
4. Onafhankelijke borging door Retained IT:
   - Eigenaarschap behouden over: domeinnamen, cloud-tenant root/break-glass accounts,
     CMDB-overzicht, architectuurdocumentatie en licentiecontracten (waar mogelijk).
```

## Voorbeeld

Een Nederlandse woningcorporatie (180 medewerkers) besteedt het volledige werkplek-, netwerk- en cloudbeheer uit aan een Managed Service Provider (MSP). De interne IT-afdeling van 7 FTE wordt omgevormd naar een regieorganisatie van 3,5 FTE.

```text output
Inrichting Regieorganisatie Woningcorporatie (3,5 FTE):
- 0,5 FTE IT-manager (Contracteigenaar & budgetverantwoordelijke)
- 1,0 FTE Informatiemanager / Architect (Roadmaps, koppelingen ERP/DMS, RFC-toetsing)
- 1,0 FTE Service Delivery & Contractbeheerder (Maandelijkse SLA-toets, factuurcontrole, CAB)
- 0,5 FTE Information Security Officer (Kwartaalaudit op hardening, MFA, logging & pentests)
- 0,5 FTE Key-user coördinator (Adoptie, communicatie en toetsing gebruikerservaring)

Contractuele randvoorwaarden afgedwongen bij MSP:
- Break-glass Global Admin accounts en DNS-beheer blijven op naam van de corporatie.
- Maandelijkse SLA-rapportage bevat ruwe ticketdata uit ITSM-systeem voor steekproefcontrole.
- Elke architectuurwijziging vereist schriftelijke goedkeuring van de interne architect.
```

## Veelvoorkomende fouten

- **De regieorganisatie 'wegbezuinigen'**: denken dat uitbesteden betekent dat interne IT-rollen niet meer nodig zijn, met als gevolg stijgende meerwerkrekeningen en kwaliteitsverlies.
- **Micromanagement op de werkvloer van de leverancier**: als de interne regisseur direct engineers van de leverancier aanstuurt, vervalt de resultaatsverplichting van de MSP.
- **Geen eigen toegang tot kritieke assets**: de leverancier registreert domeinnamen, cloud-tenants of certificaten op eigen naam, wat bij een conflict of exit tot gijzeling leidt.
- **Alleen sturen op groene SLA-vinkjes (Watermeloen-effect)**: alle responstijden staan op groen, maar eindgebruikers zijn ontevreden omdat tickets te snel worden gesloten of heropend.

## Controle achteraf

- Controleer of alle vijf kernfuncties (contract, architectuur, security, service delivery en business-demand) expliciet aan een interne rol zijn toegewezen.
- Verifieer of kritieke eigendomsrechten (tenants, domeinnamen, broncode, back-upsleutels) juridisch en technisch bij de eigen organisatie liggen.
- Toets tijdens het eerste kwartaaloverleg of de regieorganisatie de maandelijkse SLA-rapportage en facturen onafhankelijk kan controleren op basis van ruwe data.
---
id: ontwerp-transition-exit-leverancierswissel
title: Transitie- en exitplan ontwerpen voor een leverancierswissel
category: ontwerp
subcategory: Continuiteit
description: Gestructureerd ontwerp voor de overgang van een oude naar een nieuwe IT-beheerleverancier met minimale uitval, volledige kennisoverdracht en juridische borging.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Continuiteit, Governance]
tags: [transitieplan, exitplan, leverancierswissel, outsourcing, migratie, kennisoverdracht, continuiteit, contract]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-outsourcing-regieorganisatie-retained, ontwerp-beheercontract-sla-kpi-rapportagestructuur, overdracht-project-naar-beheer-service-transition, ontwerp-aanbesteding-gunningscriteria-bpkv]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het wisselen van IT-beheerleverancier is een van de risicovolste momenten in de levenscyclus van een IT-omgeving. De vertrekkende leverancier heeft minder prikkel om extra inspanning te leveren, terwijl de nieuwe leverancier de omgeving nog niet doorgrondt. Een goed ontworpen transitie- en exitplan dwingt een gecontroleerde, verifieerbare overdracht af zonder dataverlies, beveiligingsgaten of verstoring van de bedrijfsvoering.

## Fasering van exit en transitie

Behandel de overgang als twee spiegelbeeldige stromen die onder één regisseur vallen: de **Exit** (uittreden oude leverancier, beëindigen toegangen, vernietigen data) en de **Transitie** (intrede nieuwe leverancier, opbouwen monitoring, overnemen beheer). Zorg dat de nieuwe leverancier pas de volledige SLA-verantwoordelijkheid overneemt na een gezamenlijke Due Diligence en een afgebakende hypercare-periode.

| Fase | Kernactiviteiten | Verantwoordelijke | Harde oplevering (Gate) |
| --- | --- | --- | --- |
| 1. Voorbereiding & Due Diligence | Inventariseren CMDB, licenties, contracten, openstaande tickets en schaduw-IT | Regieorganisatie + Nieuw | Gevalideerde asset- en documentatielijst |
| 2. Kennisoverdracht & Opbouw | Shadowing-sessies, inrichten nieuwe monitoring/back-up, testen herstel | Oud + Nieuw | Geteste back-up/restore en nieuwe runbooks |
| 3. Cutover (Beheerovername) | Overzetten admin-toegangen, omzetten servicedesk/telefoon, intrekken oude rechten | Regieorganisatie + Nieuw | Go/No-Go en ingetrokken accounts oude MSP |
| 4. Hypercare & Decommissie | Verhoogde bezetting (2-4 weken), afhandelen restpunten, bewijs datavernietiging | Nieuw + Oud | Getekend certificaat datavernietiging & eindafrekening |

## Aanpak en sjabloon

Leg een exit-clausule idealiter al vast bij het sluiten van het oorspronkelijke contract. Gebruik tijdens de daadwerkelijke wissel een strikte checklist per technisch domein, zodat geen enkel certificaat, geplande taak of service-account wordt vergeten.

```text safe
Sjabloon Exit- en Transitiechecklist (Leverancierswissel)
1. Toegang & Identity (Kritiek):
   [ ] Volledige lijst van alle admin-, service- en break-glass accounts
   [ ] Alle VPN-tunnels, RMM-agents en federatie-koppelingen oude MSP in kaart
   [ ] Wachtwoordrotatie en intrekken API-keys/tokens direct na cutover gepland
2. Data, Back-up & Documentatie:
   [ ] Actuele CMDB, netwerkdiagrammen, firewall-configuraties en licentiesleutels
   [ ] Export van openstaande incidenten, problems en bekende fouten (KEDB)
   [ ] Onafhankelijke back-up van volledige omgeving gemaakt vóór cutover
3. Juridisch & Commercieel:
   [ ] Overdracht domeinnamen, SSL-certificaten en cloud-subscriptions (CSP-transfer)
   [ ] Schriftelijke bevestiging datavernietiging (incl. oude back-ups) binnen 30 dagen
   [ ] Laatste factuur pas betaalbaar na afronding alle exit-verplichtingen
4. Acceptatie & Go-Live:
   [ ] Proefmelding servicedesk + P1-escalatie succesvol getest bij nieuwe leverancier
   [ ] Freeze-periode (geen niet-urgente changes) 2 weken rondom cutover
```

## Voorbeeld

Een middelgroot accountantskantoor (220 medewerkers) wisselt van MSP voor het beheer van Microsoft 365, Azure-servers en het kantoornetwerk op vier vestigingen. De opzegtermijn bedraagt zes maanden, waarvan de laatste drie maanden worden ingezet voor een gecontroleerde transitie.

```text output
Transitieplanning Accountantskantoor (12 weken):
- Week 1-3 (Due Diligence):
  Nieuwe MSP voert technische scan uit; ontdekt 14 ongedocumenteerde firewall-regels
  en 3 lokale back-upjobs die buiten de oude SLA vielen.
- Week 4-7 (Parallelle opbouw):
  Nieuwe MSP richt eigen monitoring in (read-only), bouwt runbooks op en neemt
  via 6 shadowing-sessies kennis over van applicatiekoppelingen.
- Week 8-9 (Proef & Freeze):
  Change freeze actief. CSP-licentieoverdracht uitgevoerd zonder downtime.
  Test-restore van boekhoudserver succesvol uitgevoerd op nieuwe back-upkluis.
- Week 10 (Cutover-weekend):
  Vrijdag 18:00: oude RMM-agents verwijderd, oude MSP-accounts geblokkeerd,
  alle service-accountwachtwoorden en MFA-tokens geroteerd.
  Maandag 08:00: nieuwe servicedesk live met 2 extra engineers op locatie (hypercare).
- Week 11-12 (Afronding):
  Oude MSP levert getekend certificaat datavernietiging aan; eindafrekening vrijgegeven.
```

## Veelvoorkomende fouten

- **Geen onafhankelijke back-up maken vóór de overdracht**: als de relatie tijdens de exit verzuurt of er gaat iets mis bij de migratie, ontbreekt een veilige terugvaloptie.
- **Oude toegangen en RMM-agents vergeten op te ruimen**: weken na de wissel hebben beheerders van de oude leverancier nog steeds ongemerkt admin-toegang via vergeten service-accounts of management-VLAN's.
- **Te laat starten met de transitie**: een complexe beheeroverdracht kost realistisch 3 tot 6 maanden; starten in de laatste vier weken leidt gegarandeerd tot incidenten.
- **Overdracht van openstaande problemen vergeten**: de nieuwe leverancier neemt alleen de servers over, maar niet de historie van terugkerende storingen en tijdelijke workarounds.

## Controle achteraf

- Voer binnen 48 uur na cutover een onafhankelijke audit uit op alle gebruikers-, admin- en service-accounts om te bevestigen dat de oude leverancier geen enkele toegang meer heeft.
- Controleer of het getekende certificaat van datavernietiging (inclusief eventuele off-site back-ups en logs) is ontvangen en gearchiveerd voor AVG-verantwoording.
- Evalueer na de hypercare-periode (bijvoorbeeld na 30 dagen) de openstaande restpunten met de nieuwe leverancier en stel het reguliere SLA-regime officieel in werking.
---
id: ontwerp-adoptie-verandermanagement-adkar
title: Gebruikersadoptie en verandermanagement met ADKAR ontwerpen
category: ontwerp
subcategory: Governance en advies
description: Praktische aanpak om het ADKAR-model voor verandermanagement en gebruikersadoptie direct te verweven in een technisch IT-uitrolplan.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Verandermanagement]
tags: [adkar, adoptie, verandermanagement, uitrolplan, communicatie, training, key-users, gebruikerstevredenheid]
wp: [B1-K2-W1, P2-K1-W2]
related: [stakeholderanalyse-it-project, overdracht-project-naar-beheer-service-transition, ontwerp-prince2-scrum-hybride-it-project]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een technisch foutloze IT-migratie kan alsnog mislukken als medewerkers de nieuwe werkwijze niet begrijpen, niet accepteren of omzeilen via schaduw-IT. Door gebruikersadoptie en verandermanagement volgens het ADKAR-model (Awareness, Desire, Knowledge, Ability, Reinforcement) vanaf het begin op te nemen in het technische uitrolplan, verlaag je de druk op de servicedesk en realiseer je de beoogde baten van de investering.

## De vijf fasen van ADKAR vertaald naar IT-uitrol

ADKAR beschrijft de vijf opeenvolgende stappen die elk individu doorloopt bij een verandering. De kernregel is dat je geen stap mag overslaan: een training geven (Knowledge) aan medewerkers die nog niet begrijpen waarom het oude systeem verdwijnt (Awareness) werkt averechts.

| ADKAR-fase | Doel bij de eindgebruiker | Concrete IT-ontwerpmaatregel | Meetindicator |
| --- | --- | --- | --- |
| **A**wareness | Begrijpt *waarom* de verandering nodig is | Heldere boodschap vanuit directie/teamleider (niet alleen IT) | % medewerkers dat aankondiging en reden kent |
| **D**esire | Wil meewerken aan de nieuwe werkwijze | Betrekken van ambassadeurs/key-users; wegnemen van ergernissen | Deelname aan pilot en feedbacksessies |
| **K**nowledge | Weet *hoe* de nieuwe tool of werkwijze werkt | Korte video's (2 min), 1-pagina handleiding, gerichte workshops | Deelname training / bekeken instructies |
| **A**bility | Kan het zelfstandig toepassen in dagelijks werk | Floorwalking bij livegang, oefenomgeving, snelle 1e-lijns hulp | Daling van 'hoe-werkt-dit'-tickets na week 2 |
| **R**einforcement | Blijft duurzaam op de nieuwe manier werken | Oude werkwijze uitschakelen, succesverhalen delen, opfrissessies | Gebruiksstatistieken (bijv. > 85% actieve adoptie) |

## Aanpak en sjabloon

Koppel elke technische mijlpaal in het uitrolplan aan een bijbehorende adoptie-activiteit. Bouw een netwerk van **key-users (ambassadeurs)** op uit elke afdeling: zij testen vroeg mee, spreken de taal van hun collega's en vangen na livegang de eerste praktische vragen op.

```text safe
Sjabloon Geïntegreerd Adoptie- en Uitrolplan (ADKAR)
T - 6 weken (Awareness):
- Sponsorcommunicatie: waarom migreren we? (focus op werkplezier, veiligheid en gemak)
- Werven van 1 key-user per 15 tot 25 medewerkers
T - 4 weken (Desire):
- Kick-off met key-users en start pilotgroep (vroege feedback verwerken in techniek)
- Veelgestelde vragen (FAQ) publiceren gericht op echte zorgen van medewerkers
T - 2 weken (Knowledge):
- Uitrol korte instructiekaarten (max 1 A4) en 3 micro-video's op intranet
- Optionele inloop-demo's van 20 minuten per afdeling
T = 0 Go-Live (Ability):
- Floorwalkers (key-users + IT) aanwezig op de werkvloer en via chatkanaal
- Extra capaciteit op servicedesk gedurende eerste 5 werkdagen
T + 4 weken (Reinforcement):
- Oude schijven/systemen eerst read-only zetten, daarna uitschakelen
- Adoptiemeting (gebruikscijfers + korte enquête) en gerichte opfrisactie per team
```

## Voorbeeld

Een ziekenhuisafdeling en ondersteunende diensten (350 medewerkers) stappen over van traditionele netwerkschijven (H- en G-schijf) en lokale e-mailbijlagen naar samenwerken in SharePoint en Microsoft Teams met verplichte datalabeling.

```text output
ADKAR-uitvoering Overstap naar Samenwerken in de Cloud:
- Awareness: Bestuurder licht in teamoverleggen toe dat het delen van gevoelige
  documenten via losse e-mailbijlagen risico's geeft voor patiëntprivacy en versiebeheer.
- Desire: 18 key-users uit verpleging, HR en financiën richten samen de nieuwe
  mappenstructuur in; medewerkers zien dat zoeken naar documenten 3x sneller gaat.
- Knowledge: 3 praktijkgerichte instructievideo's ('Document delen', 'Versie herstellen',
  'Vertrouwelijk label kiezen') + 15 minuten oefenen tijdens werkoverleg.
- Ability: Bij livegang lopen 4 floorwalkers twee dagen mee op de afdelingen.
  Servicedesk gebruikt vooraf opgestelde standaardantwoorden voor top-10 vragen.
- Reinforcement: Na 3 weken gaan oude netwerkschijven op read-only.
  Na 6 weken werkt 91% van de medewerkers actief in de nieuwe omgeving;
  aantal verstuurde interne e-mailbijlagen is met 74% gedaald.
```

## Veelvoorkomende fouten

- **Alleen een mail sturen een dag voor livegang**: medewerkers lezen technische IT-mails nauwelijks en worden overvallen op het moment dat ze druk zijn met hun eigen werk.
- **Trainingen te vroeg of te generiek aanbieden**: een algemene klassikale cursus van drie uur, zes weken voor livegang, is tegen de uitrol volledig vergeten.
- **De oude omgeving eindeloos in de lucht houden**: zonder een duidelijke uitfaseerdatum (Reinforcement) vallen medewerkers bij de eerste drempel direct terug op de oude werkwijze.
- **Lijnmanagers buitenspel zetten**: als afdelingshoofden zelf de nieuwe werkwijze niet gebruiken of geen tijd geven om te oefenen, stagneert de adoptie op die afdeling.

## Controle achteraf

- Controleer of voor elke van de vijf ADKAR-fasen minimaal één concrete actie en verantwoordelijke is opgenomen in het projectplan.
- Meet twee en zes weken na livegang zowel het daadwerkelijke systeemgebruik (telemetrie) als de gebruikerstevredenheid via een korte pulse-meting.
- Verifieer of oude systemen of netwerkschijven volgens planning op read-only zijn gezet en daarna zijn uitgeschakeld om terugval te voorkomen.
---
id: ontwerp-portfolio-management-prioriteren-wsjf
title: IT-projectportfolio prioriteren met WSJF en capaciteitsgrenzen
category: ontwerp
subcategory: Governance en advies
description: Methode om concurrerende IT-projecten en infrastructuurinitiatieven objectief te rangschikken met Weighted Shortest Job First (WSJF) binnen realistische teamcapaciteit.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance]
tags: [portfoliomanagement, wsjf, prioritering, cost-of-delay, capaciteit, wip-limiet, roadmap, besluitvorming]
wp: [B1-K2-W1, P2-K1-W1]
related: [ontwerp-prince2-scrum-hybride-it-project, stakeholderanalyse-it-project, planning-schatting-it-project-buffers]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In bijna elke IT-organisatie is de vraag naar projecten, vernieuwingen en securitymaatregelen veel groter dan de beschikbare beheer- en bouwcapaciteit. Zonder objectieve prioritering wint degene die het hardst roept, starten teams te veel projecten tegelijk en komt niets op tijd af. Met Weighted Shortest Job First (WSJF) combineer je economische waarde, urgentie en doorlooptijd tot een transparante volgorde, gekoppeld aan harde capaciteitsgrenzen (WIP-limieten).

## De WSJF-formule en schaalverdeling

WSJF berekent de prioriteit door de **Cost of Delay (CoD)** te delen door de **Job Size** (geschatte omvang/doorlooptijd): `WSJF = Cost of Delay / Job Size`. Alle factoren worden relatief gescoord met de aangepaste Fibonacci-reeks (`1, 2, 3, 5, 8, 13, 20`) per kolom, waarbij altijd minstens één initiatief een `1` krijgt als ankerpunt. Zo voorkom je dat elk project overal de hoogste score krijgt.

| Component | Onderdeel van | Vraag bij het scoren | Voorbeeld hoge score (13 of 20) |
| --- | --- | --- | --- |
| Businesswaarde (BV) | Cost of Delay | Hoeveel waarde, omzet of efficiëntie levert dit op? | Directe kostenbesparing of verplichte kernfunctionaliteit |
| Tijdkritikaliteit (TC) | Cost of Delay | Hoe snel daalt de waarde of stijgt de schade bij uitstel? | Harde wettelijke deadline (NIS2) of aflopend datacentercontract |
| Risicoreductie / Enablement (RR) | Cost of Delay | Welk groot risico lost dit op of welk ander werk maakt het mogelijk? | Vervangen end-of-life firewall of basis voor cloudmigratie |
| Job Size (JS) | Noemer | Hoeveel doorlooptijd en schaarse capaciteit kost het geheel? | Groot meerjarig ERP-traject met veel afhankelijkheden |

## Aanpak en sjabloon

Organiseer elk kwartaal een portfolioreview met business- en IT-management. Scoor de initiatieven gezamenlijk per kolom (eerst alle Businesswaarden vergelijken, dan alle Tijdkritikaliteiten, enzovoort). Koppel de uitkomst daarna aan een strikte capaciteitsgrens: reserveer vooraf capaciteit voor regulier beheer (Run) en plan voor de resterende projectcapaciteit (Change) alleen projecten in tot maximaal 80% bezetting.

```text safe
Sjabloon WSJF-prioritering en Capaciteitstoets
1. Formule:
   Cost of Delay (CoD) = Businesswaarde (BV) + Tijdkritikaliteit (TC) + Risicoreductie (RR)
   WSJF-score          = CoD / Job Size (JS)
   Schaal per kolom    : 1, 2, 3, 5, 8, 13, 20 (relatief t.o.v. andere projecten)

2. Capaciteitsbegroting kwartaal (voorbeeld team van 10 FTE):
   - Totaal beschikbaar (13 weken x 10 FTE) : 130 FTE-weken
   - Verlof, ziekte, training (15%)         : -20 FTE-weken -> 110 netto
   - Regulier beheer & incidenten (Run 50%) : -55 FTE-weken ->  55 beschikbaar voor projecten
   - Buffer voor onvoorzien (20% van Change): -11 FTE-weken ->  44 FTE-weken te plannen

3. Beslisregel (WIP-limiet):
   - Trek een harde streep zodra de som van projectinspanningen 44 FTE-weken bereikt.
   - Projecten onder de streep starten NIET totdat een lopend project volledig is afgerond.
```

## Voorbeeld

Een middelgrote zorginstelling heeft voor het komende kwartaal 40 FTE-weken aan projectcapaciteit beschikbaar en moet kiezen uit vijf grote IT-initiatieven.

```text output
WSJF-scoretabel Kwartaal 2 (schaal 1-20):
Initiatief                     | BV | TC | RR | CoD | JS | WSJF | Inspanning | Besluit
-------------------------------|----|----|----|-----|----|------|------------|---------
1. MFA & PAM op beheeraccounts |  5 | 13 | 20 |  38 |  3 | 12,7 | 10 FTE-wk  | START (#1)
2. Vervangen EoL core-switches |  3 | 13 | 13 |  29 |  5 |  5,8 | 14 FTE-wk  | START (#2)
3. Selfservice wachtwoordreset |  8 |  2 |  3 |  13 |  2 |  6,5 |  6 FTE-wk  | START (#3)
4. Migratie Intranet naar Cloud|  8 |  3 |  2 |  13 |  5 |  2,6 | 12 FTE-wk  | WACHTLIJST
5. Nieuw HR-systeem koppelen   | 13 |  5 |  3 |  21 | 13 |  1,6 | 28 FTE-wk  | OPSPLITSEN

Analyse & Capaciteitstoets:
- Geselecteerd: Initiatief 1 (10) + 3 (6) + 2 (14) = 30 FTE-weken (binnen limiet van 40).
- Initiatief 4 (12 wk) past nét niet meer binnen de 40 weken -> schuift naar Q3.
- Initiatief 5 scoort laag door grote omvang (JS=13); advies om op te splitsen in een
  kleinere fase 1 (MVP) zodat de WSJF-score stijgt.
```

## Veelvoorkomende fouten

- **Cijferinflatie door per project te scoren**: als je alle kolommen voor project A invult en daarna voor project B, krijgt bijna elk project hoge scores; scoor altijd kolom voor kolom relatief.
- **Grote projecten nooit opsplitsen**: een megaproject met `Job Size = 20` verliest altijd op WSJF, terwijl een slim opgesplitste eerste fase met directe waarde wel hoog scoort.
- **100% van de bruto capaciteit volplannen**: zonder aftrek van regulier beheer, verlof en verstoringen loopt het hele portfolio direct vast door context-switching.
- **Technische schuld en security vergeten**: als alleen Businesswaarde meetelt, komen infrastructuurvernieuwing en patching nooit bovenaan; de kolom Risicoreductie (RR) borgt juist dit werk.

## Controle achteraf

- Controleer of in elke WSJF-kolom minstens één initiatief op de ankerwaarde `1` staat zodat de relatieve schaal zuiver blijft.
- Verifieer of de som van alle gestarte projecten onder de netto beschikbare projectcapaciteit (inclusief beheer- en bufferpercentage) blijft.
- Communiceer de volledige lijst — inclusief de initiatieven die *niet* starten dit kwartaal — transparant naar alle stakeholders.
---
id: ontwerp-kwaliteitsborging-definition-of-ready
title: Definition of Ready en Definition of Done voor infrastructuur-stories
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerprichtlijn en checklist om met een strakke Definition of Ready (DoR) en Definition of Done (DoD) herwerk en beheerincidenten bij infrastructuurwijzigingen te voorkomen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, DevOps, Beheer]
tags: [definition-of-ready, definition-of-done, kwaliteitsborging, infrastructuur, agile, backlog, acceptatiecriteria, iac]
wp: [P2-K1-W2, P2-K2-W1]
related: [ontwerp-acceptatiecriteria-definition-of-done-infra, ontwerp-prince2-scrum-hybride-it-project, overdracht-project-naar-beheer-service-transition]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Infrastructuurteams verliezen veel tijd aan onduidelijke aanvragen ("regel even een nieuwe server") en aan opleveringen die technisch wel werken maar niet gedocumenteerd, geback-upt of gemonitord zijn. Een **Definition of Ready (DoR)** fungeert als kwaliteitspoort aan de voorkant (wanneer mag een taak de sprint of uitvoering in?), terwijl de **Definition of Done (DoD)** de kwaliteitspoort aan de achterkant vormt (wanneer is een oplevering écht klaar voor productie en beheer?).

## Verschil tussen DoR, Acceptatiecriteria en DoD

Hoewel de drie begrippen elkaar aanvullen, hebben ze elk een eigen functie. De DoR en DoD gelden generiek voor *alle* infrastructuur-stories van het team, terwijl acceptatiecriteria specifiek per ticket of story worden geschreven.

| Kwaliteitspoort | Moment van toetsing | Geldt voor | Kernvraag |
| --- | --- | --- | --- |
| Definition of Ready (DoR) | Vóór start sprint / uitvoering (Refinement) | Alle stories op de backlog | Hebben we alle info, toegangen en randvoorwaarden om zonder blokkades te bouwen? |
| Acceptatiecriteria | Tijdens bouw en sprint-demo | Eén specifieke user story / RFC | Voldoet deze specifieke wijziging aan de gevraagde werking? |
| Definition of Done (DoD) | Vóór afronden story / livegang | Alle opgeleverde infra-componenten | Is het veilig, getest, gedocumenteerd, geback-upt en overdraagbaar aan beheer? |

## Aanpak en sjabloon

Houd zowel de DoR als de DoD compact (maximaal 7 tot 9 toetsbare punten) zodat het team ze daadwerkelijk gebruikt tijdens elke refinement en review. Verwerk de checklist direct in het ticketsjabloon (Jira, Azure DevOps of TOPdesk).

```text safe
Sjabloon DoR & DoD voor Infrastructuur-stories
=== Definition of Ready (DoR) ===
[ ] Doel en businesswaarde zijn helder; opdrachtgever/aanvrager is bekend
[ ] Technische specificaties zijn compleet (VLAN, sizing, firewall-poorten, DNS-naam)
[ ] Security- en privacyclassificatie (BIV) is bepaald; geen openstaande bezwaren ISO
[ ] Externe afhankelijkheden (licenties, leveranciers, CAB-venster) zijn ingepland
[ ] Acceptatiecriteria en terugvalscenario (rollback) zijn concreet beschreven
[ ] Omvang is klein genoeg om binnen één sprint (max 5 werkdagen) af te ronden

=== Definition of Done (DoD) ===
[ ] Configuratie vastgelegd als code (IaC) of via goedgekeurde standaardtemplate
[ ] Peer-review uitgevoerd door een tweede engineer (4-ogenprincipe)
[ ] Hardening-baseline en verplichte security-patches toegepast en geverifieerd
[ ] Monitoring, alerting en centrale logging zijn actief en getest
[ ] Back-upbeleid is gekoppeld en minimaal één test-restore is geslaagd
[ ] CMDB, netwerkdocumentatie en beheer-runbook zijn bijgewerkt
[ ] Acceptatiecriteria zijn aantoonbaar gedemonstreerd en geaccordeerd
```

## Voorbeeld

Een gemeentelijk platformteam ontvangt een aanvraag voor een nieuwe Linux-applicatieserver voor een vergunningenportaal. Zonder DoR zou het team direct een VM aanmaken en dagen verliezen op ontbrekende firewall-aanvragen en onduidelijke schijfruimte.

```text output
Toetsing Story INFRA-412 ("Inrichten productieserver Vergunningenportaal"):

1. Refinement-toets (DoR):
   - Specificaties: 4 vCPU, 16 GB RAM, 200 GB SSD, VLAN 42 (DMZ-App) -> OK
   - Security: BIV = 2/3/2 (persoonsgegevens), TLS 1.3 verplicht -> OK
   - Afhankelijkheid: extern SSL-certificaat ontbreekt nog -> BLOKKADE
   Actie: Story blijft in refinement totdat certificaataanvraag is goedgekeurd.

2. Oplevertoets na Sprint 14 (DoD):
   - Terraform-code gemerged na peer-review door collega -> OK
   - CIS Level 1 Linux-hardening gescand (score 96%, 0 kritieke bevindingen) -> OK
   - Zabbix-agent + syslog naar SIEM actief en testalert ontvangen -> OK
   - Dagelijkse snapshot + off-site back-up actief; test-restore in 11 min geslaagd -> OK
   - CMDB-CI aangemaakt met applicatie-eigenaar en SLA-niveau -> OK
   Resultaat: Story INFRA-412 officieel op 'Done' en overgedragen aan beheer.
```

## Veelvoorkomende fouten

- **De DoR misbruiken als bureaucratische muur**: als een team elke kleine onduidelijkheid afwijst in plaats van samen met de aanvrager in 10 minuten aan te vullen, ontstaat vertraging en frustratie.
- **Een 'papieren' DoD die nooit wordt gecontroleerd**: op papier staat dat back-ups en documentatie verplicht zijn, maar onder tijdsdruk worden stories toch op 'Done' gezet met een losse opmerking "doen we volgende sprint".
- **Geen terugvalplan opnemen bij infrastructuurwijzigingen**: bij een mislukte netwerk- of serverwijziging blijkt achteraf dat niemand heeft bedacht hoe de oude situatie snel hersteld kan worden.
- **De DoD nooit actualiseren**: na grote incidenten of nieuwe beveiligingseisen (zoals NIS2) moet het team de DoD aanscherpen zodat dezelfde fout structureel wordt voorkomen.

## Controle achteraf

- Controleer tijdens elke Sprint Retrospective of er stories zijn geblokkeerd door ontbrekende informatie en scherpt zo nodig de DoR aan.
- Voer maandelijks een steekproef uit op drie afgeronde infrastructuur-stories om te verifiëren of alle DoD-punten (monitoring, back-up, CMDB) aantoonbaar zijn uitgevoerd.
- Zorg dat nieuwe teamleden en externe inhuurkrachten de DoR en DoD standaard ontvangen tijdens hun onboarding.
---
id: ontwerp-kennismatrix-busfactor-beheerteam
title: Kennismatrix en busfactor-analyse voor een IT-beheerteam
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpmethode om kennisconcentratie en uitvalrisico's (busfactor) in een IT-beheerteam zichtbaar te maken en gericht op te lossen met een opleidings- en borgingsplan.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Beheer, Continuiteit]
tags: [kennismatrix, busfactor, continuiteit, beheerteam, spof, kennisborging, opleiding, risicobeheer]
wp: [P2-K1-W1, B1-K3-W1]
related: [beheerorganisatie-lijnenmodel-taakverdeling, ontwerp-team-topologies-beheer-devops, service-eigenaarschap-raci-matrix]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel IT-beheerteams rust kritieke kennis over firewalls, back-upsystemen, Active Directory of legacy-applicaties bij één onmisbare specialist. Valt die persoon uit door ziekte, vakantie of vertrek, dan ligt het beheer stil. Met een kennismatrix en een busfactor-analyse maak je menselijke Single Points of Failure (SPOF's) objectief zichtbaar en vertaal je deze naar een concreet plan voor documentatie, kruisbestuiving en opleiding.

## Kennisniveaus en busfactor-definitie

De **busfactor** (of loterijfactor) geeft aan hoeveel teamleden minimaal kunnen uitvallen voordat een systeem niet meer zelfstandig beheerd of hersteld kan worden. Voor bedrijfskritische systemen is een busfactor van minimaal `2` (beter `3`) vereist. Gebruik een vaste vierpuntsschaal voor de kennismatrix zodat beoordelingen niet vrijblijvend zijn.

| Niveau | Omschrijving | Telt mee voor busfactor? | Beoogde inzetbaarheid |
| --- | --- | --- | --- |
| **0** | Geen kennis | Nee | Kan systeem niet aanraken zonder begeleiding |
| **1** | Basis / Gebruikerskennis | Nee | Kan status controleren en simpele standaardtaken uitvoeren via runbook |
| **2** | Zelfstandig beheerder | **Ja** | Kan regulier beheer, updates, storingen en herstel zelfstandig uitvoeren |
| **3** | Expert / Architect | **Ja** | Kan complexe incidenten oplossen, ontwerpen maken en collega's opleiden |

## Aanpak en sjabloon

Inventariseer eerst de 10 tot 20 belangrijkste technische domeinen en kritieke applicaties. Laat teamleden zichzelf én elkaar scoren op niveau 0 tot 3, en toets een score van `2` of `3` met een concrete vraag: *kan deze persoon vannacht om 03:00 uur een P1-storing op dit systeem zelfstandig oplossen?* Bereken daarna per rij de busfactor (aantal medewerkers met niveau 2 of 3) en prioriteer de rode risico's.

```text safe
Sjabloon Kennismatrix & Busfactor-actieplan
1. Classificeer elk systeem op bedrijfskritikaliteit:
   - Hoog (P1)   : Minimaal busfactor 3 vereist (of 2 + SLA-contract met externe partner)
   - Midden (P2) : Minimaal busfactor 2 vereist
   - Laag (P3)   : Busfactor 1 acceptabel mits gedocumenteerd runbook aanwezig is

2. Verbetermaatregelen bij busfactor = 1 (SPOF):
   - Korte termijn (0-4 wk) : Runbook schrijven + wachtwoorden/toegangen in centrale kluis
   - Middellange termijn    : Pair-beheer (collega voert wijziging uit, expert kijkt mee)
   - Lange termijn          : Formele training/certificering of uitfaseren legacy-systeem

3. Governance:
   - Actualiseer de kennismatrix halfjaarlijks (gekoppeld aan opleidingsbudget & voortgang)
   - Plan bewust onderhouds- en incidentdiensten in bij niveau-1/2 collega's om kennis warm te houden
```

## Voorbeeld

Een middelgroot productiebedrijf heeft een intern infrastructuurteam van 5 beheerders (Anna, Bram, Chantal, Daan en Eva). Na het onverwachte vertrek van een oud-collega stelt de teamleider een kennismatrix op voor de zes belangrijkste kerndomeinen.

```text output
Kennismatrix Infrateam (0=Geen, 1=Basis, 2=Zelfstandig, 3=Expert):
Domein / Systeem       | Kritiek | Anna | Bram | Chantal | Daan | Eva | Busfactor | Status
-----------------------|---------|------|------|---------|------|-----|-----------|--------
Active Directory/Entra | Hoog    |  3   |  2   |    2    |  1   |  1  |     3     | GROEN
Core-Netwerk/Firewall  | Hoog    |  1   |  3   |    1    |  0   |  0  |     1     | ROOD!
VMware / Hypervisor    | Hoog    |  2   |  2   |    1    |  2   |  0  |     3     | GROEN
Back-up & Herstel      | Hoog    |  1   |  1   |    3    |  1   |  1  |     1     | ROOD!
Intune Werkplekbeheer  | Midden  |  0   |  1   |    2    |  3   |  2  |     3     | GROEN
Legacy ERP-koppeling   | Hoog    |  3   |  0   |    0    |  0   |  0  |     1     | ROOD!

Gericht actieplan (Q1-Q2):
1. Core-Netwerk (Bram = SPOF): Daan volgt firewall-training en doet 3 maanden pair-beheer
   met Bram; nood-runbook voor VPN en routing binnen 3 weken getest.
2. Back-up (Chantal = SPOF): Eva en Anna voeren komende 4 maandelijkse restore-testen uit
   onder begeleiding van Chantal om niveau 2 te bereiken.
3. Legacy ERP (Anna = SPOF): Geen interne dubbeling meer opbouwen; beheer tijdelijk borgen
   via strippenkaart bij externe leverancier tot vervanging in Q4.
```

## Veelvoorkomende fouten

- **Kennisniveau overschatten**: een beheerder die ooit een cursus heeft gevolgd maar al een jaar niet in het systeem heeft gewerkt, krijgt onterecht niveau 2 in de matrix.
- **Alleen focussen op opleiding zonder praktijkervaring**: na een training zakt kennis binnen enkele maanden weg als de collega geen echte wijzigingen en incidenten op het systeem mag uitvoeren.
- **De kennismatrix gebruiken als afrekeninstrument**: als medewerkers bang zijn voor lage cijfers, gaan ze zichzelf te hoog inschalen en verliest de analyse haar betrouwbaarheid.
- **Documentatie en toegangen vergeten**: een busfactor van 2 werkt niet als alleen de expert de MFA-token, lokale admin-sleutel of het up-to-date netwerkschema bezit.

## Controle achteraf

- Controleer of alle systemen met bedrijfskritikaliteit `Hoog` een busfactor van minimaal 2 (bij voorkeur 3) hebben, of een expliciet goedgekeurd beheercontract als achtervang.
- Verifieer door een praktische oefening (bijvoorbeeld een restore-test of firewall-wijziging) dat de aangewezen back-upbeheerder de taak daadwerkelijk zelfstandig zonder de expert kan uitvoeren.
- Agendeer een halfjaarlijkse herijking van de kennismatrix en koppel de rode risico's direct aan het jaarlijkse opleidings- en capaciteitsplan.
