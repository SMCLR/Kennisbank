---
id: proof-of-concept-poc-pilot-opzetten
title: Proof of Concept (PoC) en pilot opzetten en evalueren
category: ontwerp
subcategory: projectvoorbereiding
description: Stappenplan en sjabloon voor het inrichten, uitvoeren en beoordelen van een technische Proof of Concept (PoC) en gecontroleerde gebruikerspilot.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Virtualisatie, Cloud, Active Directory, Netwerkbeheer]
tags: [poc, proof of concept, pilot, proefopstelling, testomgeving, acceptatiecriteria, go-no-go, haalbaarheid, ontwerp, validatie, labomgeving]
wp: [B1-K1-W1, P2-K1-W1]
related: [requirements-verzamelen, otap-straat-ontwikkel-test-acceptatie-productie, technische-risicoanalyse, migratieplan-opstellen]
status: practice
errorcodes: []
source: AXELOS PRINCE2 Projectmethodiek | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je zet een Proof of Concept (PoC) of pilot op wanneer een organisatie een nieuwe technologie, architectuur of leverancier overweegt, maar eerst technisch of functioneel bewijs nodig heeft voordat de definitieve investering en uitrol plaatsvinden. Een PoC voorkomt kostbare ontwerpfouten in productie door aannames vooraf meetbaar te toetsen.

## Verschil tussen PoC, prototype en pilot

In de praktijk worden deze drie fasen vaak door elkaar gehaald, terwijl ze elk een eigen doel, omgeving en doelgroep hebben.

| Kenmerk | Proof of Concept (PoC) | Prototype | Pilot |
| :--- | :--- | :--- | :--- |
| **Hoofdvraag** | Werkt deze techniek haalbaar samen? | Hoe ziet de oplossing eruit? | Werkt dit in de praktijk voor gebruikers? |
| **Omgeving** | Geisoleerd testlab of sandbox | Ontwikkel- of testomgeving | Beperkt deel van productie |
| **Data** | Fictieve of geanonimiseerde testdata | Mock-data | Echte productiedata (gecontroleerd) |
| **Deelnemers** | Alleen IT-engineers en architecten | IT en enkele key-users | Representatieve pilotgroep (bijv. 10-20 man) |
| **Eindresultaat** | Weggooien na testrapport (niet naar prod) | Blauwdruk voor bouw | Doorgroei naar gefaseerde productie-uitrol |

> [!VERIFIEER] Controleer vooraf bij softwareleveranciers de voorwaarden voor evaluatie- of trial-licenties (vaak 30 of 60 dagen geldig). Sommige licenties blokkeren directe omzetting van een trial-installatie naar productie.

## PoC- en pilotsjabloon

Leg vooraf harde kaders vast in een testplan zodat de proef niet eindeloos uitloopt (scope creep).

```yaml safe
poc_plan:
  project: "Vervanging VPN door Zero Trust Network Access (ZTNA)"
  omgeving: "Geisoleerd VLAN 90 (10.20.90.0/24) in contoso.local"
  tijdvak: "2026-11-02 t/m 2026-11-20 (maximaal 3 weken)"
  deelnemers_pilot: "5 beheerders + 10 medewerkers afdeling Finance"
  succescriteria:
    - id: "SC-01"
      eis: "SSO-authenticatie werkt via Entra ID met MFA"
      streefwaarde: "100 procent geslaagde logins zonder dubbele prompt"
    - id: "SC-02"
      eis: "Doorvoersnelheid naar fileserver SRV-FS01 (10.20.10.15)"
      streefwaarde: "Minimaal 80 Mbps gemiddeld en latency onder 35 ms"
    - id: "SC-03"
      eis: "Automatische client-uitrol via Intune of GPO"
      streefwaarde: "Silent install zonder herstart op Windows 11 24H2"
  rollback_plan: "Verwijder ZTNA-agent via script en heractiveer bestaande IPSec-VPN profiel"
```

### Basisisolatie voor een veilige PoC-omgeving

Koppel een PoC nooit onbeperkt aan het productienetwerk. Richt op de firewall of hypervisor een afgeschermd lab-segment in en test netwerkpaden gecontroleerd vanaf een testserver.

```powershell safe
# Controleer vanuit het PoC-subnet of alleen de toegestane poort op de test-DC bereikbaar is
$Targets = @(
    @{ Host = "SRV-DC01.contoso.local"; IP = "10.20.10.5"; Port = 636; Dienst = "LDAPS" },
    @{ Host = "SRV-FS01.contoso.local"; IP = "10.20.10.15"; Port = 445; Dienst = "SMB" }
)

foreach ($item in $Targets) {
    $Test = Test-NetConnection -ComputerName $item.IP -Port $item.Port -WarningAction SilentlyContinue
    [PSCustomObject]@{
        DoelHost   = $item.Host
        Dienst     = $item.Dienst
        Poort      = $item.Port
        Bereikbaar = $Test.TcpTestSucceeded
        LatencyMs  = $Test.PingReplyDetails.RoundtripTime
    }
}
```

## Voorbeeld

Na afloop van een tweeweekse PoC op `SRV-POC01.contoso.local` (`10.20.90.10`) vat je de meetresultaten samen voor het Go/No-Go-besluit van het management en de Change Advisory Board (CAB).

```text output
=== EVALUATIERAPPORT POC: ZTNA CONNECTOR (SRV-POC01 / 10.20.90.10) ===
Periode          : 02-11-2026 t/m 16-11-2026
Domein           : contoso.local
Geteste clients  : 15 werkplekken (WKS-FIN-01 t/m WKS-FIN-15)

Resultaat per succescriterium:
[GESLAAGD] SC-01 : Entra ID SAML/OIDC login met MFA werkt stabiel (0 storingen op 420 sessies).
[GESLAAGD] SC-02 : Gemiddelde doorvoer naar SRV-FS01 (10.20.10.15) is 112 Mbps, latency 19 ms.
[AANDACHT] SC-03 : Silent MSI-uitrol slaagt, maar vereist firewall-uitzondering op UDP 443.

Eindoordeel      : GO voor pilotfase (50 gebruikers), mits UDP 443 in groepsbeleid is opgenomen.
Actie na PoC     : Lab-VM SRV-POC01 verwijderen en schone productie-appliance uitrollen via RFC.
```

## Veelvoorkomende fouten

- **Een rommelige PoC-omgeving direct promoveren naar productie:** tijdens een PoC worden vaak tijdelijke snelkoppelingen, testaccounts en ruime firewallregels gebruikt. Bouw productie altijd schoon op volgens standaard hardheidseisen.
- **Geen vooraf afgesproken succescriteria:** zonder meetbare eisen verzandt de evaluatie in meningen in plaats van objectieve Go/No-Go-beslissingen.
- **Productiedata met persoonsgegevens gebruiken in een PoC-lab:** dit vormt een direct AVG- en beveiligingsrisico omdat logging, back-up en rechten in een testlab meestal minder streng zijn ingericht.
- **Alleen IT-medewerkers laten testen tijdens een pilot:** technisch vaardige testers omzeilen onbewust onduidelijke schermen waar reguliere eindgebruikers direct op vastlopen.

## Controle achteraf

- Controleer of alle succescriteria met meetwaarden zijn gedocumenteerd en ondertekend door zowel beheer als de proceseigenaar.
- Verifieer na afloop van een afgewezen of afgeronde PoC dat tijdelijke test-VM's, firewallregels, DNS-records en service-accounts in Active Directory volledig zijn opgeruimd.
---
id: decommissioning-uitfaseren-systemen-checklist
title: Decommissioning en veilig uitfaseren van IT-systemen
category: ontwerp
subcategory: levenscyclusbeheer
description: Praktische procedure en controlelijst voor het gecontroleerd buiten gebruik stellen, archiveren en veilig wissen van servers en applicaties.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Windows Server, Linux, VMware vSphere, Active Directory, Storage]
tags: [decommissioning, uitfaseren, end-of-life, eol, archivering, datavernietiging, scream-test, cmdb, sanering, opschonen, lifecycle]
wp: [B1-K1-W2, B1-K3-W1, P2-K1-W2]
related: [migratieplan-opstellen, backup-herstelprocedure, wijzigingsbeheer-rfc-sjabloon, avg-gdpr-privacy-voor-it-beheer]
status: practice
errorcodes: []
source: NIST SP 800-88 Rev. 1 Media Sanitization | https://csrc.nist.gov | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een server, virtuele machine, netwerkapparaat of applicatie is vervangen of het einde van zijn levensduur (End-of-Life) bereikt, moet deze gecontroleerd worden uitgefaseerd (decommissioning). Een gestructureerde uitfasering voorkomt onverwachte productieverstoringen door vergeten koppelingen, bespaart licentie- en back-upkosten en voorkomt datalekken op afgedankte opslagmedia.

## Fasen van gecontroleerde uitfasering

Schakel een productiesysteem nooit direct uit om het dezelfde dag te verwijderen. Gebruik een gefaseerde aanpak inclusief een gecontroleerde afkoelperiode (vaak een *scream test* genoemd).

| Fase | Actie | Doorlooptijd | Terugvalmogelijkheid |
| :--- | :--- | :--- | :--- |
| **1. Inventarisatie** | Afhankelijkheden, DNS, certificaten, taken en CMDB controleren | Vooraf (RFC) | Volledig in bedrijf |
| **2. Eindarchivering** | Laatste volledige back-up maken en bewaartermijn vastleggen | Dag 0 | Direct herstelbaar |
| **3. Isolatie (Scream test)** | Netwerkadapter ontkoppelen of systeem uitschakelen, niet wissen | 14 tot 30 dagen | Binnen 5 minuten aan te zetten |
| **4. Opschoning infrastructuur** | AD-computerobject, DNS, monitoring, firewallregels en licenties intrekken | Na dag 30 | Herstel vanuit archiefback-up |
| **5. Datavernietiging** | VM-schijven verwijderen of fysieke disks veilig wissen volgens beleid | Afronding | Definitief verwijderd |

> [!VERIFIEER] Wettelijke bewaartermijnen (zoals 7 jaar fiscale bewaarplicht voor financiele administratie of specifieke AVG-verwijdertermijnen) bepalen of data vooraf gearchiveerd moet worden of juist verplicht vernietigd moet worden. Stem dit altijd af met de Functionaris Gegevensbescherming (FG) of systeemeigenaar.

## Controle op verborgen afhankelijkheden

Controleer voordat je een server uitschakelt of er nog actieve netwerksessies, SMB-shares of ingeplande taken draaien waar andere systemen op leunen.

```powershell safe
# Inventariseer actieve verbindingen, open shares en niet-standaard scheduled tasks op Windows Server
Write-Output "--- Actieve inkomende TCP-verbindingen ---"
Get-NetTCPConnection -State Established |
    Where-Object { $_.LocalPort -in 80, 443, 445, 1433, 3389, 5432 } |
    Select-Object LocalAddress, LocalPort, RemoteAddress, OwningProcess

Write-Output "--- Geopende SMB-sessies ---"
Get-SmbSession | Select-Object ClientComputerName, ClientUserName, NumOpens

Write-Output "--- Aangepaste Scheduled Tasks ---"
Get-ScheduledTask | Where-Object { $_.TaskPath -notlike "\Microsoft\*" } |
    Select-Object TaskName, TaskPath, State
```

Op Linux-servers controleer je actieve luisterende poorten, gekoppelde mounts en cronjobs:

```bash safe
# Controleer actieve verbindingen, cronjobs en lopende services voorafgaand aan uitfasering
ss -tulnp
crontab -l
ls -la /etc/cron.d/
systemctl list-units --type=service --state=running
```

### Opschonen na de isolatieperiode

Is er gedurende de afgesproken wachtperiode (bijvoorbeeld 14 of 30 dagen) geen enkele storing gemeld, voer dan pas de definitieve verwijdering uit volgens het goedgekeurde wijzigingsverzoek (RFC).

```text safe
CHECKLIST DEFINITIEVE AFVOER (RFC-2026-0418):
[ ] Laatste snapshot / archiefback-up geverifieerd en leesbaar getest
[ ] Monitoring-host in Zabbix/PRTG uit onderhoud gehaald en verwijderd
[ ] Back-upjob uitgeschakeld (behoud bestaande herstelpunten conform retentiebeleid)
[ ] Statische DNS A-, PTR- en CNAME-records verwijderd
[ ] Active Directory computerobject en gekoppelde service-accounts (gMSA/SPN) gedeactiveerd
[ ] Firewallregels, loadbalancer-pools en VLAN-toewijzingen opgeschoond
[ ] Softwarelicenties (SQL, Windows Server, EDR-agent, back-up-socket) vrijgegeven
[ ] Fysieke schijven gewist (NIST 800-88 Purge/Destroy) met vrijwaringsbewijs
[ ] CMDB-status bijgewerkt naar 'Retired / Uitgefaseerd' met datum en RFC-nummer
```

## Voorbeeld

Uitfaseringslogboek van de verouderde applicatieserver `SRV-APP02.contoso.local` (`10.20.10.42`) na migratie naar `SRV-APP04`.

```text output
=== DECOMMISSIONING RAPPORT: SRV-APP02.contoso.local (10.20.10.42) ===
RFC-nummer       : RFC-2026-0418
Eigenaar         : Afdeling Logistiek
Eindback-up      : BKP-ARCHIVE-SRV-APP02-20261101.vbk (SHA256 geverifieerd, retentie: 1 jaar)

Scream-test fase : Uitgeschakeld op 02-11-2026 18:00, VM-NIC ontkoppeld.
Meldingen        : Op 04-11-2026 faalde nachtscript op SRV-RPT01 (10.20.10.55) naar oude CNAME.
Herstelactie     : Script op SRV-RPT01 aangepast naar SRV-APP04.contoso.local (10.20.10.44).
Definitief gewist: 02-12-2026 — VM verwijderd uit vCenter, AD-object en DNS-ptr opgeschoond.
Licentiewinst    : 1x Veeam-instantie en 1x EDR-endpoint licentie vrijgevallen.
```

## Veelvoorkomende fouten

- **Server direct wissen zonder isolatieperiode:** maandelijkse batchtaken (zoals salarisruns of kwartaalrapportages) vallen vaak pas na enkele weken op wanneer de brondata al onherstelbaar weg is.
- **DNS- en firewallregels laten staan:** achtergebleven firewallregels naar een vrijgekomen IP-adres geven een toekomstige server op datzelfde IP-adres onbedoeld netwerktoegang.
- **Vergeten licenties en cloud-resources:** een uitgeschakelde cloud-VM kost vaak nog steeds geld voor gekoppelde managed disks, publieke IP-adressen en gereserveerde softwarelicenties.
- **Fysieke schijven ongecontroleerd afvoeren:** het enkel formatteren van een schijf wist de data niet; gebruik gecertificeerde wipe-software of fysieke vernietiging met certificaat.

## Controle achteraf

- Controleer met `nslookup 10.20.10.42` en `nslookup SRV-APP02.contoso.local` dat zowel forward- als reverse-DNS geen records meer teruggeven.
- Verifieer in het monitoringdashboard en back-upoverzicht dat het uitgefaseerde systeem geen valse foutmeldingen ("host unreachable" of "backup failed") meer veroorzaakt.
---
id: leveranciers-exitstrategie-vendor-lock-in
title: Leveranciersexitstrategie en beperken van vendor lock-in
category: ontwerp
subcategory: architectuur
description: Richtlijnen en ontwerpsjabloon om afhankelijkheid van een enkele IT-leverancier (vendor lock-in) te beperken en een uitvoerbare exitstrategie op te stellen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Cloud, SaaS, Containers, Open Standaarden, Storage]
tags: [vendor lock-in, exitstrategie, leveranciersafhankelijkheid, portabiliteit, open standaarden, saas, cloud-exit, nis2, continuiteit, contractbeheer, dataportabiliteit]
wp: [P2-K1-W1, B1-K1-W1]
related: [technische-risicoanalyse, disaster-recovery-plan-bcp-sjabloon, avg-gdpr-privacy-voor-it-beheer, kosten-batenanalyse-businesscase-it-investering]
status: practice
errorcodes: []
source: ISO/IEC 19086 Cloud Computing SLA Framework | https://www.iso.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je stelt een exitstrategie en lock-in-analyse op tijdens de ontwerp- en aanbestedingsfase van cloudplatformen, SaaS-applicaties en managed services. Hiermee voorkom je dat de organisatie technisch of financieel gegijzeld raakt wanneer een leverancier zijn prijzen verhoogt, failliet gaat, overgenomen wordt of niet meer voldoet aan beveiligings- en compliancy-eisen.

## Vormen van vendor lock-in en tegenmaatregelen

Vendor lock-in ontstaat zelden op maar een plek; meestal gaat het om een combinatie van proprietaire techniek, dataformaten en contractvoorwaarden.

| Type lock-in | Praktijkvoorbeeld | Ontwerpmaatregel vooraf |
| :--- | :--- | :--- |
| **Data lock-in** | Export alleen mogelijk als platte PDF of tegen hoge meerprijs | Eis periodieke bulk-export in open formaten (`CSV`, `JSON`, `Parquet`, `SQL`) |
| **Platform / API lock-in** | Gebruik van leveranciersspecifieke serverless- of databasefuncties | Gebruik waar passend standaard `PostgreSQL`, `S3`-compatibele opslag en containers |
| **Identiteits lock-in** | Gebruikers en wachtwoorden zitten lokaal in de SaaS-tool opgeslagen | Koppel authenticatie centraal via open standaarden (`SAML 2.0`, `OIDC`, `SCIM`) |
| **Netwerk / Infra lock-in** | Hoge egress-kosten (kosten voor uitgaand dataverkeer bij migratie) | Bereken egress-kosten vooraf mee en houd een lokale of onafhankelijke back-up aan |
| **Kennis & Contract** | Meerjarige contracten met stilzwijgende verlenging zonder transitiehulp | Leg opzegtermijnen, transitieplicht en broncode/data-escrow contractueel vast |

> [!VERIFIEER] Onder Europese regelgeving zoals de EU Data Act en NIS2 gelden voor cloud- en ICT-dienstverleners steeds strengere eisen rond overstapmogelijkheden, verplichte exitplannen en het afbouwen van overstapkosten. Controleer altijd welke wettelijke kaders op jouw sector van toepassing zijn.

## Technisch sjabloon voor een exitplan

Een goed exitplan beschrijft concreet hoe data, identiteiten en werkprocessen binnen de contractuele opzegtermijn verhuizen naar een alternatief platform.

```yaml safe
exit_strategie:
  dienst: "Cloud CRM SaaS Enterprise"
  kritikaliteit: "Hoog (primair verkoop- en klantproces)"
  opzegtermijn_contract: "90 dagen voor verlengdatum (1 januari)"
  data_omvang: "480 GB database + 2.4 TB klantbijlagen"
  export_specificatie:
    formaat_data: "PostgreSQL dump of UTF-8 CSV inclusief relatiesleutels"
    formaat_bijlagen: "Originele bestandsnamen met JSON-metadata-index"
    export_methode: "Geautomatiseerd via REST API naar eigen S3-bucket op SRV-BKP01"
  identiteit_ontkoppeling:
    idp: "Centraal via Entra ID / OIDC op contoso.local (geen lokale accounts)"
  geschatte_transitie_tijd: "10 weken (4w inrichting, 4w datamigratie + test, 2w parallel)"
  maximale_exit_kosten: "Inclusief in contract, egress-verkeer vrijgesteld bij contracteinde"
```

### Periodieke verificatie van data-exporteerbaarheid

Wacht niet tot een conflict met de leverancier om te ontdekken dat de exportfunctie incompleet is. Test elk halfjaar of je een bruikbare en volledige dataset kunt uitlezen en valideren.

```powershell safe
# Controleer of een geexporteerde SaaS-dataset compleet, leesbaar en niet leeg is op de back-upserver
$ExportPad = "D:\SaaS-ExitTest\2026-Q4"
$VerwachteTabellen = @("klanten.csv", "contracten.csv", "tickets.csv", "bijlagen_index.json")

foreach ($Bestand in $VerwachteTabellen) {
    $VolledigPad = Join-Path -Path $ExportPad -ChildPath $Bestand
    if (Test-Path $VolledigPad) {
        $Info = Get-Item $VolledigPad
        $Regels = (Get-Content $VolledigPad | Measure-Object -Line).Lines
        [PSCustomObject]@{
            Bestand   = $Bestand
            GrootteMB = [math]::Round($Info.Length / 1MB, 2)
            Regels    = $Regels
            Status    = if ($Regels -gt 1) { "OK" } else { "FOUT: Leeg bestand" }
        }
    } else {
        Write-Warning "Ontbrekend exportbestand: $Bestand"
    }
}
```

## Voorbeeld

Uitkomst van een jaarlijkse exit-oefening waarbij de IT-afdeling van `contoso.local` de export van het ticketsysteem controleert op opslagserver `SRV-BKP01` (`10.20.10.60`).

```text output
=== JAARLIJKSE EXIT- EN PORTABILITEITSTEST (SRV-BKP01 / 10.20.10.60) ===
Leverancier      : HelpdeskCloud B.V.
Testdatum        : 18-11-2026

Bestand              GrootteMB  Regels  Status
-------              ---------  ------  ------
klanten.csv              14.80   48210  OK
contracten.csv            3.25    9412  OK
tickets.csv             312.40  615890  OK
bijlagen_index.json      28.10  194022  OK

Bevinding        : Relatie tussen tickets.csv en bijlagen_index.json klopt op TicketID.
Aandachtspunt    : API rate-limit van 100 requests/minuut maakt download van 1.8 TB bijlagen traag
                   (geschatte duur: 6 dagen). Start bij echte exit direct op dag 1 van opzegtermijn.
```

## Veelvoorkomende fouten

- **Pas bij opzegging vragen naar exportmogelijkheden:** zodra je opzegt heb je geen onderhandelingspositie meer over maatwerk-exports of consultancytarieven.
- **Alleen tabellen exporteren zonder relaties of bijlagen:** losse CSV-bestanden zonder primaire en vreemde sleutels (foreign keys) zijn bij import in een nieuw pakket onbruikbaar.
- **Overmatige abstractie voor kleine systemen:** proberen om elke clouddienst 100 procent leveranciersonafhankelijk te bouwen maakt de architectuur soms onnodig duur en complex; weeg de kosten van abstractie af tegen het daadwerkelijke lock-in-risico.
- **Vergeten dat de leverancier de data na vertrek moet wissen:** eis na een geslaagde migratie een schriftelijke bevestiging dat alle klantdata en back-ups bij de oude partij zijn vernietigd.

## Controle achteraf

- Controleer bij elk nieuw IT-contract of dataportabiliteit, open authenticatie (`SAML`/`OIDC`), transitie-ondersteuning en datavernietiging na contracteinde expliciet zijn vastgelegd.
- Voer minimaal eenmaal per jaar een steekproefimport uit met de geexporteerde data in een testdatabase om te bewijzen dat het formaat volledig en herstelbaar is.
---
id: kosten-batenanalyse-businesscase-it-investering
title: Kosten-batenanalyse, TCO en businesscase voor IT-investeringen
category: ontwerp
subcategory: projectvoorbereiding
description: Praktische methode en rekensjabloon om CAPEX, OPEX, Total Cost of Ownership (TCO) en terugverdientijd op te stellen voor een IT-ontwerpvoorstel.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Cloud, Virtualisatie, Storage, Netwerkbeheer, Licentiebeheer]
tags: [businesscase, kosten-batenanalyse, tco, total cost of ownership, capex, opex, roi, terugverdientijd, investeringsvoorstel, ontwerp, budgettering]
wp: [B1-K1-W1, P2-K1-W1]
related: [capaciteitsplanning, requirements-verzamelen, leveranciers-exitstrategie-vendor-lock-in, high-availability-beschikbaarheid-sla-rekenen]
status: general
errorcodes: []
source: Gartner IT Glossary Total Cost of Ownership (TCO) | https://www.gartner.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een technisch sterk ontwerp wordt door het management pas goedgekeurd als de financiele en organisatorische meerwaarde duidelijk is onderbouwd. Met een kosten-batenanalyse (businesscase) vergelijk je investeringsopties — zoals on-premises vervanging versus cloudmigratie of niets doen — op basis van de volledige levensduurkosten (*Total Cost of Ownership*, meestal gerekend over 3 of 5 jaar).

## Kernbegrippen in een IT-businesscase

Alleen naar de aanschafprijs van een server of maandlicentie kijken geeft een vertekend beeld. Neem altijd zowel eenmalige als terugkerende kosten en verborgen beheeruren mee.

| Begrip | Betekenis | IT-praktijkvoorbeelden |
| :--- | :--- | :--- |
| **CAPEX** (Capital Expenditure) | Eenmalige kapitaalinvestering (afschrijving over meerdere jaren) | Aanschaf fysieke hypervisors, SAN-storage, switches, eenmalige projectmigratie |
| **OPEX** (Operational Expenditure) | Terugkerende operationele kosten per maand of jaar | SaaS/Azure-abonnementen, supportcontracten, stroom/koeling, jaarlijkse licenties |
| **TCO** (Total Cost of Ownership) | Totale som van CAPEX + alle OPEX + beheer gedurende de looptijd | Totale kosten over 5 jaar inclusief installatie, beheer, back-up en uitfasering |
| **Kwantitatieve baten** | Direct in euro's uit te drukken besparing of opbrengst | Minder stroomverbruik, vervallen oude licenties, minder uren verstoring/downtime |
| **Kwalitatieve baten** | Niet direct in geld uitgedrukte maar cruciale voordelen | Betere beveiliging (MFA/encryptie), voldoen aan AVG/NIS2, hogere klanttevredenheid |

> [!VERIFIEER] Afschrijvingstermijnen, interne uurtarieven en btw-aftrekbaarheid verschillen per organisatie (bijvoorbeeld commercieel bedrijf versus overheid of onderwijsinstelling). Vraag bij de financiele afdeling altijd de gehanteerde afschrijvingsperiode op (doorgaans 3 tot 5 jaar voor serverhardware).

## TCO- en terugverdientijd doorrekenen

Met een eenvoudig PowerShell-rekenmodel kun je twee ontwerpvarianten objectief over een looptijd van 5 jaar naast elkaar zetten en fouten in handmatige tabellen voorkomen.

```powershell safe
# Bereken en vergelijk 5-jaars TCO voor Optie A (On-Prem vernieuwen) en Optie B (Cloud IaaS/PaaS)
$Jaren = 5

$Opties = @(
    [PSCustomObject]@{
        Scenario            = "Optie A: On-Premises Cluster (2x Host)"
        CapexEenmalig       = 28000   # Hardware + initiële installatie
        OpexPerJaar         = 6400    # Support, VMware/Windows licenties, stroom
        BeheerUrenPerJaar   = 80      # Patching hardware, firmware, datacenterbezoek
        UurtariefIntern     = 75
    },
    [PSCustomObject]@{
        Scenario            = "Optie B: Managed Cloud Omgeving"
        CapexEenmalig       = 6500    # Migratieproject en inrichting landing zone
        OpexPerJaar         = 13800   # Compute, storage, back-up en egress
        BeheerUrenPerJaar   = 35      # Alleen OS/applicatiebeheer en kostenbewaking
        UurtariefIntern     = 75
    }
)

foreach ($Optie in $Opties) {
    $BeheerJaar = $Optie.BeheerUrenPerJaar * $Optie.UurtariefIntern
    $TotaleOpex = ($Optie.OpexPerJaar + $BeheerJaar) * $Jaren
    $Tco5Jaar   = $Optie.CapexEenmalig + $TotaleOpex
    [PSCustomObject]@{
        Scenario        = $Optie.Scenario
        CAPEX           = $Optie.CapexEenmalig
        JaarlijkseLast  = $Optie.OpexPerJaar + $BeheerJaar
        TCO_5_Jaar      = $Tco5Jaar
        GemiddeldPerMnd = [math]::Round($Tco5Jaar / ($Jaren * 12), 0)
    }
}
```

## Voorbeeld

Samenvatting uit de businesscase voor de vervanging van het verouderde virtualisatiecluster `SRV-HV01` en `SRV-HV02` binnen `contoso.local` (berekend over 60 maanden).

```text output
=== BUSINESSCASE SAMENVATTING: VERVANGING CLUSTER CONTOSO.LOCAL ===
Huidige situatie (nuloptie):
- Servers SRV-HV01 (10.20.10.2) en SRV-HV02 (10.20.10.3) lopen uit hardware-support per 01-03-2027.
- Verlengde oud-hardware support kost EUR 9.500/jaar met verhoogd uitvalrisico (geen 4-uurs SLA).

Vergelijking 5-jaars TCO:
Scenario                                CAPEX  JaarlijkseLast  TCO_5_Jaar  GemiddeldPerMnd
--------                                -----  --------------  ----------  ---------------
Optie A: On-Premises Cluster (2x Host)  28000           12400       90000             1500
Optie B: Managed Cloud Omgeving          6500           16425       88625             1477

Advies           : Kies Optie B indien flexibiliteit en lagere initiële investering (CAPEX) leidend zijn,
                   of Optie A wanneer voorspelbare maandlasten en lokale data-opslag zwaarder wegen.
Risicobuffer     : Houd 10 procent onvoorzien aan op migratie-uren en extra cloud-opslag (ca. EUR 2.500).
```

## Veelvoorkomende fouten

- **De nuloptie ("niets doen") weglaten:** zonder nuloptie ziet de directie alleen nieuwe uitgaven, en niet de oplopende kosten en uitvalrisico's van het door blijven draaien op verouderde systemen.
- **Verborgen migratie- en trainingskosten vergeten:** de nieuwe omgeving kan op papier goedkoper zijn, maar een migratieproject, dataconversie en bijscholing van beheerders kosten substantieel budget.
- **Cloudkosten onderschatten op alleen CPU en RAM:** kosten voor back-upopslag, snapshots, VPN-gateways, log-analyse en uitgaand netwerkverkeer (egress) vormen vaak 25 tot 40 procent van de werkelijke cloudrekening.
- **Onrealistische besparingen op personeel inboeken:** twee uur tijdwinst per week voor een beheerder levert zelden direct loonbesparing op, maar wel ruimte voor achterstallig onderhoud en beveiligingsverbetering.

## Controle achteraf

- Controleer of in het voorstel minimaal drie scenario's staan: niets doen (nuloptie), minimale vervanging en de aanbevolen doelarchitectuur.
- Evalueer zes maanden na livegang (in een nacalculatie) of het werkelijke licentie- en cloudverbruik overeenkomt met de aannames uit de goedgekeurde businesscase.
