---
id: naamgevingsconventies-servers-werkstations-netwerk
title: Naamgevingsconventies voor servers, werkstations en netwerkapparatuur
category: ontwerp
subcategory: standaarden
description: Ontwerp en pas een eenduidige naamgevingsstandaard toe voor servers, werkstations, netwerkcomponenten, VLAN's en service-accounts.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Active Directory, DNS, DHCP, NetBIOS]
tags: [naamgevingsconventie, naming convention, hostname, fqdn, netbios, servernaam, werkstation, switch, active directory, dns, standaardisatie, cmdb]
wp: [B1-K1-W1, P2-K1-W1]
related: [ip-adresplan-sjabloon, vlan-subnetplan-vlsm, documentatiestructuur-kennisbank-beheren, otap-straat-ontwikkel-test-acceptatie-productie]
status: practice
errorcodes: []
source: Microsoft Cloud Adoption Framework Naming | https://learn.microsoft.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vaste naamgevingsconventie voorkomt verwarring bij beheer, monitoring, logging en troubleshooting. Door locatie, omgeving, rol en volgnummer gestructureerd op te nemen in hostnames en objectnamen zie je direct welk systeem een melding veroorzaakt, zonder dat gevoelige informatie (zoals merknaam, exacte OS-versie of gebruikersnaam) op straat ligt.

## Opbouw en overzichtstabel

Houd bij Windows- en Active Directory-omgevingen rekening met de klassieke NetBIOS-limiet van maximaal **15 tekens** voor computernamen (RFC 1123 staat langere DNS-labels toe tot 63 tekens, maar AD knipt de `sAMAccountName` anders af). Gebruik uitsluitend letters (`A-Z`), cijfers (`0-9`) en koppeltekens (`-`).

| Objecttype | Patroon | Voorbeeld | Toelichting |
| :--- | :--- | :--- | :--- |
| Server (VM/fysiek) | `LOC-OMG-ROL-NN` | `AMS-PRD-DC-01` | Vestiging Amsterdam, Productie, Domain Controller 01 (13 tekens) |
| Werkstation / Laptop | `TYPE-SERIE` of `LOC-WS-NNNN` | `LT-9F4K2A1` | Type (`LT`/`PC`) + serienummer of asset-tag (geen persoonsnaam!) |
| Netwerkswitch | `LOC-LAAG-SW-NN` | `AMS-ACC-SW-03` | Access-switch 03 in Amsterdam (of `COR`/`DST` voor core/distributie) |
| Firewall / Router | `LOC-ROL-NN` | `AMS-FW-01` | Primaire firewall op locatie Amsterdam |
| Access Point | `LOC-VERD-AP-NN` | `AMS-V02-AP-04` | Verdieping 2, vierde access point |
| Service-account | `svc-APPLICATIE-ROL` | `svc-veeam-bkp` | Duidelijk herkenbaar in AD voor wachtwoord- en auditbeleid |
| Beheergroep (RBAC) | `GRP-TYPE-BRON-RECHT` | `GRP-FS-Financien-RW` | Fileshare Financiën met lees- en schrijfrechten |

> [!VERIFIEER] Controleer of legacy-applicaties of oudere printers in het netwerk hoofdlettergevoelig omgaan met DNS-records of problemen hebben met koppeltekens voordat je een nieuwe standaard uitrolt.

### Sjabloon naamgevingsbeleid vastleggen

Leg de toegestane afkortingen vast in een centraal referentiebestand zodat collega's geen eigen varianten verzinnen (`DB` versus `SQL` versus `DATA`).

```yaml safe
naamgevingsstandaard:
  domein_intern: corp.contoso.local
  max_lengte_host: 15
  locaties:
    AMS: Hoofdkantoor Amsterdam
    RTD: Nevenvestiging Rotterdam
    AZW: Azure West Europe
  omgevingen:
    PRD: Productie
    ACC: Acceptatie
    TST: Test
    DEV: Ontwikkel
  serverrollen:
    DC: Domain Controller
    FS: Fileserver
    SQL: Databaseserver
    APP: Applicatieserver
    BKP: Back-upserver
```

### Controle van hostnames in Active Directory

Met PowerShell controleer je snel of bestaande computers in Active Directory afwijken van het afgesproken patroon of de 15-tekenlimiet naderen.

```powershell safe
# Zoek AD-computers waarvan de naam niet voldoet aan het server- of werkstationpatroon
$Patroon = '^((AMS|RTD|AZW)-(PRD|ACC|TST|DEV)-[A-Z]{2,4}-\d{2}|(LT|PC)-[A-Z0-9]{4,10})$'
Get-ADComputer -Filter * -Properties OperatingSystem |
    Where-Object { $_.Name -notmatch $Patroon } |
    Select-Object Name, OperatingSystem, DistinguishedName
```

## Voorbeeld

Hieronder zie je de output van een naamgevingscontrole op het domein `corp.contoso.local` (`10.20.10.0/24`), waarbij drie afwijkende systemen worden opgespoord voor opschoning of hernoeming:

```text output
Name            OperatingSystem                  DistinguishedName
----            ---------------                  -----------------
SRV-01          Windows Server 2022 Standard     CN=SRV-01,OU=Servers,DC=corp,DC=contoso,DC=local
LAPTOP-JAN      Windows 11 Enterprise            CN=LAPTOP-JAN,OU=Workstations,DC=corp,DC=contoso,DC=local
WIN-8K39L1P0Q   Windows Server 2022 Datacenter   CN=WIN-8K39L1P0Q,OU=Staging,DC=corp,DC=contoso,DC=local
```

In dit voorbeeld mist `SRV-01` de locatie en omgeving (`AMS-PRD-APP-01`), bevat `LAPTOP-JAN` een persoonsnaam (AVG- en hergebruikprobleem bij uitdiensttreding) en heeft `WIN-8K39L1P0Q` nog de standaard installatienaam.

## Veelvoorkomende fouten

- **Persoonsnamen of afdelingen in werkstationnamen zetten:** zodra een medewerker wisselt van functie of uit dienst gaat, klopt de hostname niet meer. Gebruik het assetnummer of serienummer.
- **OS-versies opnemen in de servernaam (zoals `W2019-SQL-01`):** na een in-place upgrade of migratie ontstaat verwarring en moeten DNS-aliassen of verbindingsstrings onnodig worden aangepast.
- **De 15-tekengrens van NetBIOS overschrijden:** een naam als `AMSTERDAM-PROD-SQL01` (20 tekens) wordt in Active Directory afgebroken tot `AMSTERDAM-PROD-`, wat tot botsingen leidt bij een tweede node.
- **Underscores (`_`) gebruiken in hostnames:** underscores zijn ongeldig volgens standaard DNS-specificaties voor hostrecords (A/AAAA) en veroorzaken fouten bij TLS-certificaten en webservers.

## Controle achteraf

Voer na het aanmaken of hernoemen van een systeem een DNS- en lengtecontrole uit om te bevestigen dat zowel forward als reverse lookup overeenkomen met het naamgevingsplan:

```powershell safe
$HostNaam = "AMS-PRD-FS-01"
Write-Output "Lengte ($($HostNaam.Length)/15): $($HostNaam.Length -le 15)"
Resolve-DnsName -Name "$HostNaam.corp.contoso.local" -Type A
```

---
id: documentatiestructuur-kennisbank-beheren
title: Documentatiestructuur en IT-kennisbank opzetten en beheren
category: ontwerp
subcategory: documentatie
description: Richt een onderhoudbare IT-kennisbank en CMDB-documentatiestructuur in met vaste categorieën, eigenaarschap en periodieke reviewcycli.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Markdown, Git, Wiki, ITIL]
tags: [documentatie, kennisbank, knowledge base, cmdb, runbook, sop, versiebeheer, reviewcyclus, netwerkdocumentatie, beheerdocumentatie, eigenaarschap]
wp: [B1-K1-W3, B1-K3-W1, P2-K1-W3]
related: [runbook-standaardprocedure-sop-sjabloon, naamgevingsconventies-servers-werkstations-netwerk, wijzigingsbeheer-rfc-sjabloon, backup-herstelprocedure]
status: practice
errorcodes: []
source: ITIL 4 Knowledge Management Practice | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder vaste mappenstructuur en eigenaarschap verandert technische documentatie snel in een verzameling verouderde Word-bestanden op verschillende netwerkschijven. Dit artikel beschrijft hoe je een centrale IT-kennisbank opzet waarin architectuurontwerpen, configuraties, standaardprocedures (SOP's) en noodplannen snel vindbaar én actueel blijven.

## Documentatielagen en structuuroverzicht

Splits documentatie strikt naar **doel en lezer**. Een servicedeskmedewerker tijdens een storing zoekt een kort stappenplan (runbook), geen ontwerpdocument van veertig pagina's.

| Categorie | Doelgroep | Inhoud | Reviewfrequentie |
| :--- | :--- | :--- | :--- |
| **01. Architectuur (HLD/LLD)** | Systeem-/netwerkarchitecten | Netwerktopologie, VLAN-/IP-plan, keuzemotivatie, afhankelijkheden | Bij grote wijziging + jaarlijks |
| **02. Configuratie / As-Built** | Tweedelijns en derdelijns beheer | Serverrollen, firewallregels, groepsbeleid (GPO), back-upschema's | Direct bij elke RFC (change) |
| **03. Runbooks & SOP's** | Eerstelijns en tweedelijns beheer | Stapsgewijze instructies voor dagelijkse taken en storingsherstel | Elk halfjaar |
| **04. Herstel & Nood (DRP)** | Crisis- en beheerteam | Uitwijkprocedures, offline contactlijsten, RPO/RTO-prioriteiten | Elk halfjaar + na DR-test |
| **05. Gebruikershandleidingen** | Eindgebruikers | MFA instellen, VPN verbinden, gedeelde mailbox toevoegen | Bij software-updates |

> [!VERIFIEER] Sla wachtwoorden, privésleutels of herstelcodes **nooit** op in de kennisbank of Git-repository. Verwijs in het runbook uitsluitend naar de naam van het item in een gecertificeerde wachtwoordkluis (zoals Keeper, Bitwarden of KeePassXC).

### Stappenplan: kennisbank als Docs-as-Code of Wiki inrichten

1. **Kies één bron van waarheid (Single Source of Truth):** blokkeer oude mappen op de fileserver (alleen-lezen met verwijzing) en werk centraal in één systeem (bijv. BookStack, Confluence, SharePoint of een Git-gebaseerde Markdown-wiki).
2. **Definieer verplichte metadata bovenaan elk artikel:** leg eigenaar, laatste controledatum en gekoppelde systemen vast.
3. **Koppel documentatie aan wijzigingsbeheer (Definition of Done):** een Request for Change (RFC) mag pas worden afgesloten wanneer de As-Built-documentatie is bijgewerkt.

```yaml safe
# Verplicht metadatablok voor elk kennisbankartikel
titel: "Herstarten printspooler en vrijgeven vastgelopen wachtrij"
doc_id: "SOP-PRT-004"
categorie: "03-runbooks"
eigenaar: "Team Werkplekbeheer"
systeem_ci: "AMS-PRD-PRT-01.corp.contoso.local"
laatst_gecontroleerd: "2026-11-15"
review_interval_dagen: 180
geheimen_locatie: "Kluis IT-Beheer -> Map Printservers -> svc-print-admin"
```

### Verouderde artikelen automatisch opsporen

Wanneer je documentatie als Markdown-bestanden in een repository beheert, kun je met een kort script controleren welke artikelen hun reviewdatum hebben overschreden.

```powershell safe
# Controleer Markdown-documenten waarvan de reviewdatum ouder is dan 180 dagen
$GrensDatum = (Get-Date).AddDays(-180)
Get-ChildItem -Path ".\kennisbank" -Filter "*.md" -Recurse | ForEach-Object {
    $Inhoud = Get-Content $_.FullName -Raw
    if ($Inhoud -match 'laatst_gecontroleerd:\s*"(\d{4}-\d{2}-\d{2})"') {
        $CheckDatum = [datetime]::ParseExact($Matches[1], 'yyyy-MM-dd', $null)
        if ($CheckDatum -lt $GrensDatum) {
            [PSCustomObject]@{
                Bestand  = $_.Name
                Gecheckt = $Matches[1]
                Status   = "VEROUDERD (>180d)"
            }
        }
    }
}
```

## Voorbeeld

Uitvoer van de periodieke documentatie-audit op de beheerrepository van `contoso.local`, waarbij verouderde procedures voor de maandelijkse beheersprint naar voren komen:

```text output
Bestand                              Gecheckt   Status
-------                              --------   ------
sop-vpn-certificaat-vernieuwen.md    2026-02-10 VEROUDERD (>180d)
as-built-ams-prd-fw-01.md            2026-04-03 VEROUDERD (>180d)
drp-fileserver-srv-01-herstel.md     2026-01-19 VEROUDERD (>180d)
```

Het beheerteam wijst deze drie documenten toe aan de betreffende systeemeigenaar om te testen op `AMS-PRD-FW-01` (`10.20.10.1`) en `SRV-01` (`10.20.10.5`), waarna `laatst_gecontroleerd` wordt bijgewerkt.

## Veelvoorkomende fouten

- **Screenshots zonder tekstuele commando's of paden:** afbeeldingen zijn niet doorzoekbaar op foutcode of parameter en verouderen direct bij een nieuwe UI-versie.
- **Geen eigenaar per artikel of sectie toewijzen:** als "heel IT" verantwoordelijk is voor het onderhoud, voelt niemand zich aangesproken om verouderde informatie bij te werken.
- **Ontwerp (hoe het bedacht was) en As-Built (hoe het nu draait) door elkaar halen:** wijzigingen na livegang worden dan niet terugverwerkt, waardoor beheerders tijdens een storing op verkeerde IP-adressen zoeken.
- **Nooddocumentatie uitsluitend op de eigen virtuele omgeving hosten:** als de storage of hypervisor uitvalt, kun je niet meer bij het herstelplan van diezelfde hypervisor. Bewaar DR-documentatie altijd ook offline of extern.

## Controle achteraf

Controleer bij oplevering van een nieuw of gewijzigd systeem via een peer-review (vier-ogenprincipe) of een collega zonder voorkennis aan de hand van het artikel zelfstandig de controle- of herstelstap kan uitvoeren:

```bash safe
# Controleer in Git of alle Markdown-bestanden het verplichte eigenaar-veld bevatten
grep -rnL "^eigenaar:" ./kennisbank/
```

---
id: stakeholdermanagement-communicatieplan-it-project
title: Stakeholdermanagement en communicatieplan voor IT-projecten
category: ontwerp
subcategory: projectbeheer
description: Breng belanghebbenden in kaart met een macht-belangmatrix en stel een concreet RACI- en communicatieplan op voor IT-migraties en wijzigingen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITIL, Projectmanagement, RACI]
tags: [stakeholdermanagement, communicatieplan, raci, belanghebbenden, onderhoudsvenster, it-project, migratie, verwachtingsmanagement, escalatie, governance]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W2]
related: [projectaanpak-waterval-agile-kanban-it-beheer, requirements-verzamelen, migratieplan-opstellen, wijzigingsbeheer-rfc-sjabloon]
status: general
errorcodes: []
source: PMI PMBOK Guide Stakeholder Engagement | https://www.pmi.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Technische IT-projecten (zoals een servermigratie, MFA-uitrol of netwerkvervanging) mislukken zelden alleen op techniek, maar vaak op onverwachte downtime, ontbrekend draagvlak of onduidelijke besluitvorming. Met een stakeholderanalyse, RACI-verdeling en communicatieplan stem je verwachtingen vooraf af met directie, beheer, leveranciers en eindgebruikers.

## Stakeholderanalyse en RACI-overzicht

Deel belanghebbenden eerst in op basis van **invloed (macht)** en **belang (impact op hun werk)**, en koppel daar de juiste rol in een RACI-matrix aan:
- **R (Responsible):** voert de taak daadwerkelijk uit.
- **A (Accountable):** eindverantwoordelijk en keurt goed (altijd **precies één persoon** per regel!).
- **C (Consulted):** geeft vooraf inhoudelijke input (tweerichtingscommunicatie).
- **I (Informed):** wordt achteraf of vooraf op de hoogte gebracht (éénrichtingscommunicatie).

| Activiteit / Besluitpunt | IT-Projectleider | Systeembeheerder | Security Officer (CISO) | Afdelingsmanager | Eindgebruikers |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Opstellen technisch migratieplan | A | R | C | I | - |
| Goedkeuren onderhoudsvenster | R | C | I | A | I |
| Uitvoeren firewall- en serverwijziging | I | R | C | - | - |
| Go/No-Go besluit terugdraaien (rollback) | A | R | C | C | I |
| Nazorg en verwerken eerste storingsmeldingen | A | R | - | I | I |

> [!VERIFIEER] Stem bij onderhoud met impact op persoonsgegevens of externe ketenpartners altijd af of wettelijke of contractuele meldtermijnen gelden (zoals SLA-aankondiging minimaal 5 werkdagen vooraf).

### Sjabloon communicatieplan en onderhoudsaankondiging

Gebruik een gestructureerd communicatieschema zodat elk bericht een duidelijk doel, kanaal, verzendmoment en afzender heeft. Zorg bij gebruikerscommunicatie voor gewone mensentaal zonder onnodig vakjargon.

```yaml safe
communicatieplan:
  project: "Migratie Fileserver SRV-01 naar AMS-PRD-FS-02"
  momenten:
    - fase: "T-10 werkdagen (Vooraankondiging)"
      doelgroep: "Afdelingsmanagers en Key-users"
      kanaal: "E-mail + MS Teams kanaal Kerngebruikers"
      eigenaar: "IT-Projectleider"
      inhoud: "Controle onderhoudsvenster vrijdag 18:00-22:00 en testverzoek acceptatieomgeving"
    - fase: "T-2 werkdagen (Gebruikersinstructie)"
      doelgroep: "Alle medewerkers Contoso"
      kanaal: "Intranetbanner + E-mail"
      eigenaar: "Servicedesk Coördinator"
      inhoud: "Wat verandert er, wanneer bestanden afsluiten, waar melden bij problemen"
    - fase: "T-0 (Start & Eindmelding onderhoud)"
      doelgroep: "IT-Beheer, Servicedesk, Directie"
      kanaal: "Statuspagina + SMS/Teams-beheergroep"
      eigenaar: "Lead Systeembeheerder"
      inhoud: "Start werkzaamheden, Go/No-Go om 20:30 en definitieve gereedmelding"
```

```text safe
Onderwerp: [IT-Onderhoud] Vrijdag 14 november vanaf 18:00 uur: netwerkschijven tijdelijk niet bereikbaar

Beste collega,

Op vrijdag 14 november tussen 18:00 en 22:00 uur verhuist IT-beheer de gedeelde afdelingsmappen (G:- en P:-schijf) naar een nieuwe, snellere server.

Wat betekent dit voor jou?
- Sla uiterlijk om 17:45 uur al je geopende documenten op en sluit ze af.
- Tussen 18:00 en 22:00 uur kun je geen bestanden openen of opslaan op de G:- en P:-schijf.
- E-mail, Teams en internet blijven gewoon werken.
- Maandagochtend log je opnieuw in (of herstart je laptop) zodat de nieuwe koppeling actief wordt.

Vragen of ervaar je maandag een probleem? Neem contact op met de IT-Servicedesk via toestel 4400 of servicedesk@contoso.local (vermeld referentie CHG-2026-114).
```

## Voorbeeld

Tijdens het Go/No-Go-moment van wijziging `CHG-2026-114` op `contoso.local` wordt het communicatielogboek bijgehouden zodat bij een audit of evaluatie exact zichtbaar is wie wanneer is geïnformeerd:

```text output
[2026-11-14 17:45] [INFO]  Herinneringsmelding uitgezet op intranet en Teams (kanaal Algemeen).
[2026-11-14 18:02] [START] Onderhoud gestart op SRV-01 (10.20.10.5) -> AMS-PRD-FS-02 (10.20.10.12). Statuspagina: Onderhoud.
[2026-11-14 20:15] [CHECK] Delta-synchronisatie voltooid en getest door key-user Financiën (S. de Vries: OK).
[2026-11-14 20:30] [GO]    Go-besluit genomen door IT-Projectleider (Accountable). DFS-verwijzing omgezet.
[2026-11-14 21:10] [KLAAR] Onderhoud afgerond binnen venster. Gereedmelding verzonden naar stakeholders en Servicedesk.
```

## Veelvoorkomende fouten

- **Twee personen 'Accountable' (A) maken voor dezelfde taak:** bij twijfel of tijdsdruk wijst men naar elkaar en blijft een kritiek Go/No-Go-besluit liggen.
- **Technisch jargon sturen naar eindgebruikers:** termen als *"DFS-namespace cutover op VLAN 20"* zorgen dat gebruikers het bericht negeren en hun bestanden open laten staan, wat leidt tot dataverlies of bestandsvergrendeling.
- **De eerstelijns servicedesk vergeten te informeren:** op maandagochtend bellen gebruikers met vragen, terwijl de servicedesk niets weet van de wijziging van het weekend ervoor.
- **Alleen communiceren bij start, maar geen afmeldbericht sturen:** stakeholders weten dan niet of het onderhoud geslaagd is of dat een terugdraaiactie (rollback) heeft plaatsgevonden.

## Controle achteraf

Loop vóór de start van het project of wijzigingsvenster deze verificatiechecklist na met de projectleider en servicedesk:

```text safe
[ ] Elke regel in de RACI-matrix bevat exact één 'A' (Accountable) en minimaal één 'R' (Responsible).
[ ] Onderhoudsvenster valt buiten kritieke bedrijfsprocessen (zoals salarisrun of maandafsluiting).
[ ] Servicedesk beschikt over bekende aandachtspunten (Known Issues) en escalatienummer van de uitvoerend beheerder.
[ ] Noodcommunicatiekanaal werkt ook wanneer interne e-mail of het bedrijfsnetwerk tijdelijk platligt.
```

---
id: projectaanpak-waterval-agile-kanban-it-beheer
title: Projectaanpak kiezen in IT-beheer (Waterval, Agile Scrum en Kanban)
category: ontwerp
subcategory: projectbeheer
description: Kies de juiste werkmethode (Waterval, Scrum of Kanban) voor infrastructuurprojecten en combineer gepland projectwerk met dagelijkse verstoringen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Kanban, Scrum, PRINCE2, ITIL]
tags: [waterval, waterfall, agile, scrum, kanban, wip-limiet, projectaanpak, infrastructuur, it-beheer, sprint, backlog, prioritering]
wp: [B1-K2-W1, P2-K2-W1, P2-K2-W2]
related: [stakeholdermanagement-communicatieplan-it-project, migratieplan-opstellen, requirements-verzamelen, technische-risicoanalyse]
status: general
errorcodes: []
source: Agile Practice Guide & Kanban Guide | https://kanban.university | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een IT-beheerteam krijgt gelijktijdig te maken met langlopende infrastructuurprojecten, kleinschalige verbeterwensen én acute storingen. Door bewust te kiezen tussen Waterval, Agile Scrum of Kanban (of een hybride vorm) voorkom je dat projectdeadlines steeds verschuiven door dagelijkse incidenten of dat fysieke bestellingen te laat binnenkomen.

## Vergelijking van methodieken voor IT-infrastructuur

Niet elke methode past bij elk type IT-werk. Het vervangen van core-switches met lange levertijden vraagt om een andere aanpak dan het wekelijks aanscherpen van Intune-beleid of het wegwerken van beheertickets.

| Kenmerk | Waterval (bijv. PRINCE2-stijl) | Agile Scrum | Kanban |
| :--- | :--- | :--- | :--- |
| **Werkwijze** | Volgtijdelijke fasen: Ontwerp -> Bouw -> Test -> Livegang | Vaste iteraties (sprints van 2-4 weken) met deeloplevering | Continue werkstroom met maximale onderhanden-werklimiet (WIP) |
| **Ideaal voor in IT** | Datacenterverhuizing, fysieke netwerkvervanging, bekabeling | Cloud-automatisering (IaC), werkplekinrichting, monitoringbouw | Dagelijks systeembeheer, patching, kleine RFC's en incidenten |
| **Omgaan met wijzigingen** | Lastig en formeel (wijzigingsverzoek op basisplan) | Goed op te vangen bij de start van de volgende sprint | Direct op te pakken zodra er ruimte vrijkomt in de kolom |
| **Grootste valkuil** | Pas laat zichtbaar als aannames in het ontwerp niet kloppen | Sprints lopen vast als teamleden continu gebeld worden voor storingen | Geen harde einddatum zichtbaar zonder aanvullende mijlpalen |

> [!VERIFIEER] Stem met opdrachtgevers en externe leveranciers vooraf af welke rapportagevorm zij verwachten; bij aanbestedingen of hardwarecontracten zijn vaste mijlpalen en opleverdocumenten vaak contractueel verplicht.

### Praktische Kanban-inrichting voor een IT-beheerteam

Voor gecombineerde beheer- en projectteams werkt **Kanban met WIP-limieten** (Work In Progress) en een aparte spoedbaan (*Expedite*) in de praktijk het stabielst, eventueel gecombineerd met een Waterval-mijlpalenplan voor grote migraties. Wijs daarnaast per dag of week één **dienstdoende beheerder (triage/brandweerman)** aan die verstoringen opvangt, zodat collega's ongestoord aan projecttaken kunnen werken.

```yaml safe
kanban_bord_it_beheer:
  team_omvang: 4
  dienstdoend_incidenten: "Roterend per dag (1 beheerder)"
  zwembanen:
    - naam: "Spoed / P1-Storing (Expedite)"
      wip_limiet: 1
      regel: "Alleen bij productie-uitval; gaat boven al het reguliere werk"
    - naam: "Gepland Beheer & Projecttaken"
      kolommen:
        Backlog: "Geprioriteerd op risico en bedrijfsimpact (geen limiet)"
        Klaar_voor_start: "Max 8 kaarten (acceptatiecriteria en RFC compleet)"
        Onderhanden: "Max 4 kaarten (1 taak tegelijk per beheerder!)"
        Wacht_op_derden: "Max 5 kaarten (leverancier, goedkeuring of levertijd)"
        Peer_review_en_test: "Max 3 kaarten (vier-ogenprincipe + documentatiecheck)"
        Gereed: "Afgerond en gecontroleerd"
```

## Voorbeeld

Overzicht van een ochtend-standup (15 minuten) van het systeembeheerteam bij `contoso.local`, waarbij een lopende migratie op `SRV-01` (`10.20.10.5`) wordt bewaakt naast regulier beheer:

```text output
=== KANBAN BORD STATUS - TEAM INFRA CONTOSO (WIP Onderhanden: 3/4) ===

[SPOED / P1]        (0/1) : (geen actieve grote storingen)
[ONDERHANDEN]       (3/4) :
  - [PRJ-12] Testomgeving VLAN 30 opzetten op AMS-ACC-SW-01 (10.20.30.2) [Beheerder A]
  - [CHG-88] Veeam back-upjob uitbreiden voor AMS-PRD-SQL-01 (10.20.10.25) [Beheerder B]
  - [INC-402] Dagdienst eerstelijns escalaties & certificaten [Beheerder C - Brandweerdienst]
[WACHT OP DERDEN]   (2/5) :
  - [PRJ-09] Levering glasvezeltransceivers voor SRV-01 migratie (verwacht: donderdag)
  - [CHG-85] Goedkeuring afdelingshoofd voor onderhoudsvenster corp.contoso.local
[PEER REVIEW/TEST]  (2/3) :
  - [PRJ-11] Firewallregels AMS-PRD-FW-01 gecontroleerd, wacht op As-Built update [Beheerder D]
```

Doordat `Beheerder D` eerst de openstaande review van `PRJ-11` afrondt in plaats van een vijfde taak in *Onderhanden* te trekken, stroomt werk daadwerkelijk door naar *Gereed*.

## Veelvoorkomende fouten

- **Geen WIP-limiet instellen ("alles tegelijk oppakken"):** als vier beheerders samen twintig taken half open hebben staan, duurt elke taak weken langer door continu schakelen (context switching).
- **Scrum invoeren zonder afscherming van ad-hoc verstoringen:** als 60% van de week opgaat aan onverwachte telefoontjes en P2-meldingen, haalt het team geen enkele sprintbelofte en ontstaat frustratie.
- **Fysieke afhankelijkheden behandelen alsof het software is:** een glasvezelaansluiting of serverbestelling met acht weken levertijd kun je niet pas in een sprint van twee weken bedenken; plan die mijlpalen vooruit (hybride aanpak).
- **Kolom 'Wacht op derden' als vergeetput gebruiken:** kaartjes die wachten op een leverancier of gebruiker moeten vaste opvolgmomenten hebben, anders blijven ze maanden hangen.

## Controle achteraf

Evalueer na twee tot vier weken werken met de gekozen aanpak of de doorlooptijd (*Lead Time*) daadwerkelijk verbetert en controleer wekelijks op geblokkeerde kaarten:

```text safe
[ ] Geen enkele beheerder heeft meer dan één actieve projecttaak tegelijk in 'Onderhanden'.
[ ] Dagelijkse incidenten worden opgevangen door de ingeroosterde dienstdoende beheerder.
[ ] Kaarten in 'Wacht op derden' hebben allemaal een eigenaar én een uiterste rappeldatum.
[ ] Grote hardware- of migratieafhankelijkheden hebben vooraf vastgelegde bestel- en Go/No-Go-data.
```
