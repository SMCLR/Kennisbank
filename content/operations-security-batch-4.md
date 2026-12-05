---
id: cryptografische-sleutels-levenscyclus
title: De levenscyclus van cryptografische sleutels beheren
category: security
subcategory: Cryptografie en sleutelbeheer
description: Beheer cryptografische sleutels van inventarisatie en gebruik tot rotatie, compromisafhandeling, herstel en vernietiging.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [cryptografie, KMS, key management]
tags: [cryptografische sleutel, KMS, rotatie, sleutelcompromis, key lifecycle]
related: [pki-certificaten-uitleg, tls-certificaten-openssl, password-hashing-encryptie-symmetrisch-asymmetrisch, powershell-secrets-credentials]
status: general
source: NIST SP 800-57 Part 1 Rev. 5 - Recommendation for Key Management | https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final | official | 2026-12-01
---
## Doel

Versleuteling beschermt gegevens alleen zolang sleutels beschikbaar zijn voor bevoegde toepassingen en ontoegankelijk blijven voor onbevoegden. Sleutelbeheer omvat ook metadata, rollen, herstel, vervanging en bewijs. Een sleutel is niet hetzelfde als een wachtwoord of certificaat; houd het toepassingsdoel en de cryptografische functie expliciet.

## Inventarisatie

Leg voor iedere sleutel of beheerde sleutelgroep ten minste vast:

- eigenaar, vervanger, systeem en verantwoordelijke dienst;
- doel, algoritme/gebruikstype voor zover bekend, omgeving en gegevens die ermee worden beschermd;
- opslag- en toegangsmechanisme, bevoegde rollen en auditbron;
- geldigheids- of gebruiksperiode, rotatiebeleid en afhankelijkheden;
- herstel- of escrowafspraken en de procedure voor intrekken of vernietigen.

Beperk toegang tot sleutelmaterialen zelf; bescherm ook metadata die onthult welke systemen of gegevens ermee samenhangen. Bewaar geen ruwe sleutels in tickets, repositories of operationele logs.

## Gebruik en periodieke review

1. Bevestig dat de sleutel uitsluitend voor het bedoelde doel en de juiste omgeving wordt gebruikt.
2. Controleer toegangsrechten, gebruiksaudit, eigenaar en afhankelijkheden volgens het risicoprofiel.
3. Beoordeel of de gebruikte cryptografische functie en implementatie nog door de organisatie worden ondersteund; laat keuzes over algoritmen en parameters door de cryptografisch verantwoordelijke bepalen.
4. Test herstel volgens een gecontroleerde procedure. Een back-up van een sleutel is alleen bruikbaar als toegang, integriteit en herstelrechten zijn getest.

## Rotatie, compromis en uitfasering

Plan een vervanging met alle consumers: laat de nieuwe sleutel beschikbaar komen, migreer of herverpak gegevens waar nodig, valideer reads en writes, trek de oude sleutel pas in als de afhankelijkheden zijn verwerkt. De benodigde migratie verschilt per gebruikstype; rotatie kan bestaande ciphertext onleesbaar maken als oude sleutels te vroeg verdwijnen.

Bij vermoeden van compromis: beperk toegang, identificeer gebruik en impact, volg het incidentproces, trek de sleutel in of vervang haar volgens het goedgekeurde noodpad en beoordeel welke gegevens opnieuw beschermd moeten worden. Bij uitfasering bevestig je eerst bewaarplicht, herstelbehoefte en afhankelijkheden voordat vernietiging wordt goedgekeurd.

> [!WAARSCHUWING] Een key rotation is niet altijd alleen een nieuwe sleutel genereren. Afhankelijk van het gebruik kunnen versleutelde gegevens, ondertekeningen, certificaten of back-ups blijvend van de oude sleutel afhangen.

## Veelvoorkomende fouten

- Een sleutel verwijderen voordat alle systemen, back-ups en herstelpaden zijn gemigreerd.
- Sleutelmateriaal en sleutelmetadata allebei onbeperkt toegankelijk maken.
- Een certificaat vernieuwen en aannemen dat de onderliggende privésleutel daarmee is vervangen.
- Een sleutelback-up maken zonder hersteltest of gecontroleerde toegang.

## Controle achteraf

Elke actieve sleutel heeft doel, eigenaar en bewaakte toegang; rotatie en compromis zijn vooraf ontworpen en herstel- en intrekkingsroutes zijn aantoonbaar uitvoerbaar.

---
id: opslagmedia-veilig-sanitizen-afvoeren
title: Opslagmedia classificeren, sanitizen en afvoeren
category: security
subcategory: Media en gegevensbescherming
description: Bepaal voor hergebruik, overdracht of afvoer welke gegevens op een opslagmedium staan en welke goedgekeurde sanitization- en verificatiestappen vereist zijn.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [media sanitization, gegevensclassificatie, storage]
tags: [opslagmedia, sanitization, clear, purge, destroy, afvoer, hergebruik]
related: [back-ups-beschermen-tegen-ransomware, bewijs-veiligstellen-forensisch, backup-testen-hersteltest-draaiboek, linux-schijfbeheer-lsblk-df-du]
status: official
source: NIST SP 800-88 Rev. 2 - Guidelines for Media Sanitization | https://csrc.nist.gov/pubs/sp/800/88/r2/final | official | 2026-12-01
---
## Wanneer dit nodig is

Sanitization is bedoeld om toegang tot gegevens op opslagmedia voor een bepaald inspanningsniveau onhaalbaar te maken. Dit geldt niet alleen voor losse harde schijven, maar ook voor andere fysieke en logische opslag, afhankelijk van de architectuur. De juiste methode hangt af van gegevensgevoeligheid, medium, hergebruik binnen of buiten de organisatie, contracten en het geldende beleid.

## Beslis- en uitvoerproces

1. **Identificeer medium en eigenaar.** Leg serienummer of asset-ID, opslagtype, eigenaar, locatie en gewenste vervolgbestemming vast. Neem cloud- of virtuele opslag mee via de verantwoordelijke leverancier en dienstprocedure.
2. **Beoordeel gegevens en bewaarplicht.** Bepaal classificatie, mogelijke kopieën, retentie, legal hold, back-ups en encryptie. Vraag goedkeuring voordat gegevens worden gewist als bewaring of onderzoek kan spelen.
3. **Kies de goedgekeurde uitkomst.** Bepaal of medium intern wordt hergebruikt, extern wordt overgedragen of wordt vernietigd. De organisatie koppelt dit aan een goedgekeurde sanitization-methode en assurance-eis.
4. **Controleer uitvoerbaarheid.** Bevestig dat methode past bij medium en opslagabstracties. Een verwijderactie, formattering of fabrieksreset is niet automatisch voldoende sanitization.
5. **Voer gecontroleerd uit.** Gebruik goedgekeurde tools of een gekwalificeerde verwerker. Houd custody, asset-identiteit, uitvoerder, methode, datum en eventuele toolresultaten bij.
6. **Verifieer en valideer.** Controleer dat de handeling technisch is voltooid en laat een bevoegde rol beoordelen of het resultaat voldoende is voor de gevoeligheid en bestemming.
7. **Sluit de asset af.** Werk assetregistratie en overdrachts- of vernietigingsbewijs bij. Bij een mislukte of onzekere uitkomst: quarantaineer het medium en escaleer; geef het niet vrij voor hergebruik.

## Assurance en bewijs

Bewaar een passende registratie of certificaat van sanitization met uniek asset-ID, methode, uitkomst, afwijkingen, uitvoerder en validatie. Bewijs moet aantonen welk medium is behandeld; een batchverklaring zonder herleidbare assets is onvoldoende voor traceerbaarheid.

> [!LET OP] NIST SP 800-88 Rev. 2 beschrijft een programma en beslisprincipes, maar schrijft niet één universele techniek per medium voor. Volg de actuele organisatieprocedure, mediumfabrikant en toepasselijke standaarden.

## Veelvoorkomende fouten

- Een bestand verwijderen of een volume formatteren en aannemen dat alle onderliggende kopieën weg zijn.
- Een methode kiezen zonder rekening te houden met SSD, virtualisatie, snapshots of cloudopslag.
- Media afvoeren terwijl legal hold, back-upretentie of incidentonderzoek niet is gecontroleerd.
- Geen verificatie- of validatiebewijs aan het asset koppelen.

## Controle achteraf

Medium en bestemming zijn geïdentificeerd, goedgekeurde methode en validatie passen bij de gegevensclassificatie en assetregistratie bevat controleerbaar bewijs.

---
id: incidentrespons-tabletop-oefening
title: Een tabletop-oefening voor incidentrespons voorbereiden en evalueren
category: security
subcategory: Incidentrespons en continuïteit
description: Oefen rollen, communicatie en beslissingen in een gesimuleerd incident zonder productiehandelingen uit te voeren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [incidentrespons, tabletop, crisiscoördinatie]
tags: [tabletop, oefening, incidentrespons, communicatie, lessons learned]
related: [incidentrespons-fasen, phishingincident-procedure, malware-ransomware-incident-procedure, backup-testen-hersteltest-draaiboek]
status: general
source: NIST SP 800-84 - Guide to Test, Training, and Exercise Programs for IT Plans and Capabilities | https://csrc.nist.gov/pubs/sp/800/84/final | official | 2026-12-01
---
## Doel en uitgangspunten

Een tabletop-oefening laat deelnemers een scenario bespreken aan de hand van hun rollen en bestaande plannen. De oefening test besluitvorming, overdracht en communicatie; zij voert geen echte isolatie, accountblokkade of herstelhandeling uit. Voor een technische test is een afzonderlijk goedgekeurd plan nodig.

## Voorbereiden

1. **Kies één leerdoel.** Bijvoorbeeld de eerste escalatie, externe leverancier betrekken, veilige isolatie autoriseren of herstelprioriteiten bepalen.
2. **Kies een begrensd scenario.** Gebruik een plausibele gebeurtenis en leg startconditie, scope en injects vast. Vermijd onnodig echte persoonsgegevens of actieve credentials.
3. **Nodig de relevante rollen uit.** Betrek incidentcoördinatie, service-eigenaar, beheer, security, communicatie en privacy/juridische functies waar passend. Benoem facilitator en notulist.
4. **Leg spelregels vast.** Maak duidelijk dat het fictief is, dat deelnemers realistische procedures bespreken en dat niemand productieacties uitvoert. Wijs aan hoe deelnemers een echte actuele melding melden als die tijdens de oefening ontstaat.
5. **Controleer materiaal en bereikbaarheid.** Gebruik de huidige incidentplannen, contactroutes en escalatiematrix. Markeer documenten die verouderd of niet toegankelijk blijken.

## Uitvoeren

De facilitator introduceert tijdlijn en feiten stapsgewijs. Vraag bij iedere fase: wie neemt de melding aan, wie heeft bevoegdheid tot de beslissing, welke informatie ontbreekt, welke dienst wordt geraakt, hoe wordt de actie vastgelegd en wie ontvangt de update? Laat deelnemers zoeken in hun eigen draaiboek; de facilitator registreert ontbrekende stappen zonder antwoorden voor te zeggen.

## Evalueren en opvolgen

Bespreek wat werkte, waar rolverwarring of vertraging ontstond en welke aannames niet klopten. Maak een actieoverzicht met bevinding, risico, eigenaar, deadline en bewijs van voltooiing. Werk contactlijsten en draaiboeken via wijzigingsbeheer bij. Plan een hertoets wanneer een belangrijke tekortkoming is opgelost.

> [!LET OP] Een geslaagde tabletop bewijst niet dat technische detectie, isolatie of herstelmiddelen werken. Combineer de bespreking waar nodig met een afzonderlijk gecontroleerde technische oefening.

## Veelvoorkomende fouten

- Een oefening gebruiken als beoordelingsmoment voor individuele medewerkers in plaats van voor het proces.
- Te veel scenario's in één sessie behandelen en geen concrete acties vastleggen.
- De oude contactlijst gebruiken en daardoor bereikbaarheid niet testen.
- Bevindingen registreren zonder eigenaar, termijn of hertoets.

## Controle achteraf

Oefendoel, deelnemers, beslissingen, blokkades en concrete verbeteracties zijn vastgelegd; actie-eigenaren en hertoetsmoment zijn toegewezen.

---
id: softwarepakket-herkomst-integriteit-controleren
title: De herkomst en integriteit van softwarepakketten controleren
category: security
subcategory: Software supply chain
description: Controleer vóór installatie of software uit een goedgekeurde bron komt, bij het bedoelde product en de bedoelde versie hoort en een verifieerbare integriteitscontrole heeft.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [software supply chain, code signing, artifact verification]
tags: [softwarepakket, herkomst, integriteit, handtekening, checksum, supply chain]
related: [patchmanagement-procedure, kwetsbaarhedenbevindingen-opvolgen, powershell-authenticode-script-ondertekenen, chocolatey-winget-intune-packaging]
status: general
source: NIST SP 800-218 - Secure Software Development Framework (SSDF) Version 1.1 | https://csrc.nist.gov/pubs/sp/800/218/final | official | 2026-12-01
---
## Doel

Een checksum kan aantonen dat een bestand overeenkomt met een bekende checksum; een digitale handtekening kan daarnaast informatie geven over de ondertekenaar als de trust chain correct wordt gevalideerd. Geen van beide bewijst op zichzelf dat software veilig is of voor jouw omgeving is goedgekeurd. Controleer herkomst, distributiekanaal en changegoedkeuring als samenhangend geheel.

## Intake vóór installatie

1. **Gebruik de goedgekeurde distributiebron.** Leg productnaam, leverancier, versie, platform en download- of repositorybron vast. Vermijd mirror- of bestandsdeelwebsites zonder expliciete goedkeuring.
2. **Controleer metadata via een onafhankelijk vertrouwd kanaal.** Vergelijk hash of handtekening met de officiële documentatie of repository. Een checksum die naast hetzelfde verdachte bestand wordt aangeboden, is geen onafhankelijke verificatie.
3. **Valideer handtekening en certificaatketen.** Controleer dat de handtekening aanwezig en geldig is volgens het platform, dat de verwachte uitgever wordt getoond en dat trust- en tijdvalidatie slagen.
4. **Controleer releasecontext.** Bevestig dat versie, architectuur en bestandstype bij de changeaanvraag passen en dat security- of kwetsbaarheidsbeoordeling is afgerond.
5. **Installeer eerst in de passende testomgeving.** Observeer installatielog, services, netwerkverkeer en applicatiefunctie volgens het uitrolproces.
6. **Bewaar controlebewijs.** Registreer bron, versie, verificatieresultaat, reviewer en deploymentreferentie. Bewaar het pakket alleen volgens retentie- en integriteitsbeleid.

## Als controle faalt

Installeer het pakket niet en schakel het niet uit quarantaine. Bewaar de oorspronkelijke bestandsnaam, bron en hash als onderzoeksinformatie zonder het bestand te verspreiden. Meld een onverwachte handtekening, checksummismatch of afwijkende downloadlocatie aan security en softwarebeheer. Laat de leverancier of het interne pakketteam de juiste release bevestigen via een onafhankelijk contactkanaal.

> [!WAARSCHUWING] Omzeil geen handtekening- of integriteitswaarschuwing om een installatie door te laten gaan. Een valide ondertekening sluit een kwetsbaarheid, kwaadaardige release of verkeerde productkeuze niet uit.

## Veelvoorkomende fouten

- Alleen de bestandsnaam of downloadpagina controleren.
- Een hash berekenen maar niet vergelijken met een betrouwbare referentie.
- Een geldige handtekening behandelen als volledige securitygoedkeuring.
- Een mismatch oplossen door een nieuw bestand van een andere willekeurige mirror te downloaden.

## Controle achteraf

Voor installatie is de bron en releasecontext bevestigd, integriteitsinformatie is onafhankelijk gevalideerd en eventuele afwijkingen zijn gestopt en geëscaleerd.

---
id: terraform-state-lock-backup-herstel
title: Terraform-state veilig vergrendelen, back-uppen en herstellen
category: automatisering
subcategory: Infrastructure as Code
description: Bescherm Terraform-state tegen gelijktijdige schrijvers en gegevensverlies en behandel een achtergebleven lock of herstelactie gecontroleerd.
kind: procedure
platform: Terraform
difficulty: gevorderd
tech: [Terraform, IaC, state backend]
tags: [Terraform, state, backend, lock, backup, herstel]
related: [terraform-iac-concept-basis, git-basis-versiebeheer-scripts, powershell-secrets-credentials, ansible-check-diff-wijzigingen-valideren]
status: official
source: HashiCorp Developer - State Locking | https://developer.hashicorp.com/terraform/language/state/locking | official | 2026-12-01
source: HashiCorp Developer - State | https://developer.hashicorp.com/terraform/language/state | official | 2026-12-01
source: HashiCorp Developer - Recover state from backup | https://developer.hashicorp.com/terraform/cli/state/recover | official | 2026-12-01
---
## Waarom state beschermen

Terraform-state koppelt configuratieresources aan echte infrastructuur en kan gevoelige waarden bevatten. Een backend kan opslag en locking bieden, maar mogelijkheden verschillen per backend. Gebruik gedeelde state niet in een locatie die toegangscontrole, back-up en gelijktijdige bescherming mist.

## Dagelijkse werkwijze

1. **Gebruik de bedoelde workspace en backend.** Controleer repository, omgeving en account voordat je een plan of apply start.
2. **Laat locking actief.** Terraform lockt state bij schrijfoperaties wanneer de backend dit ondersteunt. Schakel locking niet uit om een wachtende run te omzeilen.
3. **Voorkom parallelle schrijvers.** Coördineer applies voor dezelfde state via de CI-pipeline of het teamproces.
4. **Bescherm state als geheim.** Beperk backendtoegang, vermijd commits en gewone artifacts, en behandel lokaal aangemaakte stateback-ups eveneens als gevoelig.
5. **Controleer backendretentie en herstel.** Bevestig dat versiegeschiedenis of back-up volgens beleid bestaat en dat toegang en herstelprocedure getest zijn.

## Een vastgelopen lock beoordelen

Controleer eerst of er nog een actieve apply of backendoperatie loopt. Verzamel workspace/backend, lock-ID, eigenaar, host of pipeline-run en tijdstip. Neem contact op met de uitvoerder en controleer logs voordat je aanneemt dat de lock verweesd is. Force unlock is een uitzonderlijke handeling die state-writes opnieuw mogelijk maakt; gebruik die alleen voor de lock die aantoonbaar bij jouw vastgelopen operatie hoort en volgens de actuele Terraform-procedure.

## State herstellen

1. Stop andere runs die dezelfde state kunnen schrijven.
2. Identificeer de juiste backend, workspace en backupversie; controleer lineage/serial en welke infrastructuurwijzigingen sinds die snapshot plaatsvonden.
3. Bewaar een kopie van de huidige state op een beveiligde locatie voordat een herstelactie wordt overwogen.
4. Volg de HashiCorp-herstelprocedure en laat een tweede beheerder de target en backup beoordelen.
5. Na herstel: inspecteer state en infrastructuur zorgvuldig, voer een plan uit en beoordeel onverwachte create/destroy-acties voordat apply wordt toegestaan.

> [!GEVAAR] `terraform state push` kan de remote state overschrijven. Bewerk state niet handmatig en gebruik geen force-optie zonder aantoonbare backup, vergelijking en goedgekeurd herstelplan.

## Veelvoorkomende fouten

- `-lock=false` gebruiken omdat een andere run langzaam lijkt.
- Een lock verwijderen zonder te controleren of de eigenaar nog actief is.
- Statebestanden of plans in een publiek repository/artifact plaatsen.
- Een backup terugzetten zonder het verschil met actuele infrastructuur te beoordelen.

## Controle achteraf

De state is op de bedoelde backend en workspace beschermd, geen tweede writer is actief, herstelmateriaal blijft vertrouwelijk en de resulterende plan is door een bevoegde reviewer beoordeeld.

---
id: ansible-inventory-variabelen-conflicten
title: Conflicten in Ansible-inventory en variabeleprecedentie oplossen
category: automatisering
subcategory: Ansible
description: Traceer waarom een Ansible-host een onverwachte variabelewaarde krijgt door inventorystructuur, host- en group-vars en overrides systematisch te controleren.
kind: troubleshooting
platform: Ansible
difficulty: gemiddeld
tech: [Ansible, YAML, inventory]
tags: [Ansible, inventory, group_vars, host_vars, variabelen, precedence]
related: [ansible-concept-playbook, ansible-check-diff-wijzigingen-valideren, ansible-vault-geheimen-beheren, git-basis-versiebeheer-scripts]
status: official
source: Ansible Community Documentation - How to build your inventory | https://docs.ansible.com/projects/ansible/latest/inventory_guide/intro_inventory.html | official | 2026-12-01
source: Ansible Community Documentation - Using variables | https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_variables.html | official | 2026-12-01
---
## Symptoom

Een host ontvangt een verkeerde gebruiker, poort, pad of configuratiewaarde doordat meerdere inventorybronnen of variabelen dezelfde naam definiëren. Ansible voegt inventorybronnen samen en past precedence toe; een command-line extra var kan reguliere variabelen overrulen. Geheimen kunnen onbedoeld in debuguitvoer terechtkomen.

## Diagnose

1. Noteer exacte hostnaam, inventorybestanden, playbook, CLI-opties en gebruikte Ansible-configuratie.
2. Zoek in de bronbestanden naar alle definities van de variabelenaam: inventory, `group_vars`, `host_vars`, playbook, role defaults/vars, task vars en `--extra-vars`.
3. Controleer lidmaatschap van groepen en de parent/child-relatie. Een host kan meerdere groepen erven.
4. Inspecteer inventoryresultaten met `ansible-inventory` op een testdoel en bescherm de uitvoer als die geheimen kan bevatten.
5. Vergelijk met de gedocumenteerde precedence voor de gebruikte Ansible-versie en vars plugins.
6. Corrigeer de bron van waarheid, verminder dubbele definities en maak naamgeving expliciet voor omgeving of rol.
7. Test de gekozen waarde op een beperkt doel en voer daarna de playbook-check volgens de deploymentprocedure uit.

Een read-only voorbeeld om één host te inspecteren:

```bash safe
ansible-inventory -i inventory.yml --host app-test-01
```

Vervang inventory en host door bekende waarden. Gebruik geen `debug`-taak om secrets te tonen. Als mergegedrag van dictionaries een rol speelt, verifieer de effectieve configuratie en documentatie; ga niet uit van een diepe merge.

## Preventie

Definieer waar organisatiebrede, groeps- en hostspecifieke waarden thuishoren. Houd productie- en testinventories gescheiden of maak de context expliciet. Review variabelewijzigingen samen met de geselecteerde hosts en bewaar gevoelige waarden via de goedgekeurde secrets-oplossing.

> [!LET OP] Variabeleprecedentie bevat meerdere niveaus en kan veranderen door gebruikte plugins, CLI-variabelen of playbookconstructies. Raadpleeg de documentatie passend bij de geïnstalleerde Ansible-versie.

## Veelvoorkomende fouten

- Een variabele op meerdere niveaus wijzigen zonder te bepalen welke waarde effectief wint.
- De volgorde van meerdere inventorybronnen negeren.
- `--extra-vars` gebruiken als permanente configuratiebron.
- Volledige inventory-output met secrets naar een gedeeld ticket kopiëren.

## Controle achteraf

De effectieve waarde is herleid tot een bron, conflicten zijn verwijderd of gedocumenteerd, secrets blijven afgeschermd en de hostselectie en playbookrun zijn beperkt gevalideerd.

---
id: python-subprocess-timeout-exitstatus
title: Externe processen in Python begrenzen en fouten afhandelen
category: automatisering
subcategory: Python
description: Start externe processen met expliciete argumenten, een timeout en gecontroleerde verwerking van exitstatus en uitvoer.
kind: procedure
platform: Python
difficulty: gemiddeld
tech: [Python, subprocess, automatisering]
tags: [Python, subprocess, timeout, exitcode, shell injection, procesbeheer]
related: [python-systeembeheer, python-venv-pip-requests-json, exitcodes-foutafhandeling, powershell-foutafhandeling-try-catch]
status: official
source: Python Documentation - subprocess — Subprocess management | https://docs.python.org/3/library/subprocess.html | official | 2026-12-01
---
## Doel

Scripts starten soms een CLI-tool voor een taak die geen Python-API biedt. Een externe opdracht kan blijven hangen, falen of uitvoer bevatten die gevoelige gegevens toont. Gebruik `subprocess.run` met een argumentenlijst, expliciete timeout en voorspelbare foutafhandeling. Vermijd `shell=True` voor waarden die uit gebruikersinvoer of bestanden komen.

## Veilig basispatroon

```python safe
import subprocess

result = subprocess.run(
    ["/usr/bin/true"],
    check=True,
    capture_output=True,
    text=True,
    timeout=30,
)
```

Dit voorbeeld voert een no-op uit. Vervang het programma alleen door een goedgekeurde executable en vaste argumenten. Een `timeout` begrenst de wachttijd en kan een `TimeoutExpired`-exception opleveren; `check=True` geeft een `CalledProcessError` bij een niet-nul exitstatus. Verwerk die exceptions op een plek waar context kan worden vastgelegd en het script een passende exitstatus teruggeeft.

## Productiepatroon

1. **Valideer executable en argumenten.** Gebruik een bekende executable en geef opties als afzonderlijke lijstitems door. Vermijd shell-stringconcatenatie.
2. **Stel grenzen in.** Kies timeout en eventueel werkdirectory op basis van de taak. Bedenk dat beëindigen van het directe proces niet in alle procesbomen automatisch alle children opruimt.
3. **Beperk uitvoer.** Vang stdout/stderr alleen op wanneer omvang beheersbaar is. Log geen tokens, persoonsgegevens of volledige configuratie.
4. **Classificeer fouten.** Behandel timeout, executable ontbreekt, permissiefout en niet-nul exitcode apart; voeg opdrachtcontext toe zonder gevoelige argumentwaarden te publiceren.
5. **Maak retries bewust.** Herhaal alleen als de taak veilig opnieuw uitvoerbaar is en de fout tijdelijk kan zijn. Gebruik begrensde pogingen en backoff.
6. **Test in een geïsoleerde omgeving.** Test normaal resultaat, timeout en foutstatus voordat het script in een scheduler of CI-pipeline wordt gebruikt.

## Veelvoorkomende fouten

- Een volledige shellopdracht samenstellen uit ongevalideerde strings.
- Onbegrensd wachten op een proces dat niet meer reageert.
- `stderr` negeren of alle uitvoer in een algemeen log bewaren.
- De externe opdracht automatisch opnieuw uitvoeren terwijl zij al gedeeltelijke wijzigingen heeft gedaan.

> [!LET OP] De timeout beëindigt een proces zoals beschreven door Python, maar het gedrag van onderliggende processen en de externe tool blijft afhankelijk van platform en processtructuur.

## Controle achteraf

Het proces gebruikt gecontroleerde argumenten, een passende timeout, beperkte uitvoer en duidelijke foutclassificatie; timeout- en retrygedrag is getest voor de echte workload.

---
id: github-actions-artifacts-retentie-beveiliging
title: GitHub Actions-artifacts veilig publiceren en bewaren
category: automatisering
subcategory: CI/CD
description: Beperk welke bestanden workflows als artifacts publiceren, wie ze kan downloaden en hoe lang ze beschikbaar blijven.
kind: procedure
platform: GitHub Actions
difficulty: gemiddeld
tech: [GitHub Actions, CI/CD, artifacts]
tags: [GitHub Actions, artifact, retention, CI, secrets, build output]
related: [ci-cd-github-actions-basis, github-actions-oidc-workload-authenticatie, powershell-secrets-credentials, softwarepakket-herkomst-integriteit-controleren]
status: official
source: GitHub Docs - Store and share data with workflow artifacts | https://docs.github.com/en/actions/using-workflows/storing-workflow-data-as-artifacts | official | 2026-12-01
source: GitHub Docs - Removing workflow artifacts | https://docs.github.com/en/actions/how-tos/manage-workflow-runs/remove-workflow-artifacts | official | 2026-12-01
---
## Wat een artifact is

Een workflow-artifact bewaart bestanden die een job produceert, zoals testresultaten of een buildpakket, zodat andere jobs of bevoegde gebruikers ze later kunnen ophalen. Artifacts zijn niet automatisch een archief, goedgekeurde release of veilige opslag voor secrets. Beschikbaarheid en retentie hangen mede af van repository- en organisatie-instellingen.

## Veilige publicatie

1. **Definieer doel en eigenaar.** Bepaal welke job artifact publiceert, wie die nodig heeft, welke gegevens erin horen en hoe lang ze nodig zijn.
2. **Maak de selectie expliciet.** Upload alleen benodigde bestandspaden. Vermijd werkmappen met `.env`, credentials, private keys, dumpbestanden, debuglogs of lokale configuratie.
3. **Controleer vóór upload.** Scan of inspecteer output op secrets en persoonsgegevens; gebruik een passende uitsluitings- en detectieprocedure.
4. **Beperk leesrechten.** Controleer repository-, workflow- en run-toegang volgens het platformbeleid. Een workflowlog of artifact kan gevoelige details bevatten.
5. **Stel retentie passend in.** Gebruik de kortste periode die build, review of release nodig heeft, binnen organisatiebeleid en platformlimieten.
6. **Gebruik artifacts doelbewust tussen jobs.** Download alleen artifacts van de verwachte workflowrun en valideer naam, versie en herkomst voordat een deployjob ze gebruikt.
7. **Verwijder onbedoelde publicaties.** Verwijder blootgestelde artifacts via de platformprocedure, roteer geheimen die erin stonden en behandel de blootstelling als incident.

## Releases en audit

Als een artifact productie-ingang is, leg dan producerende commit, workflow, run, versie en verificatie vast. Artifacts horen niet op zichzelf als bewijs van integriteit te gelden; combineer herkomst en releasegoedkeuring. Stel retentie niet zo kort in dat operationele rollback of audit onbedoeld onmogelijk wordt.

> [!WAARSCHUWING] Bestanden die in een artifact zitten kunnen door bevoegde gebruikers worden gedownload. Verwijdering achteraf maakt eerdere downloads niet ongedaan; trek blootgestelde secrets in en onderzoek bereik.

## Veelvoorkomende fouten

- Een complete repository- of workspace-map uploaden in plaats van een beperkte outputselectie.
- Artifacts gebruiken als langetermijnarchief of geheimenopslag.
- Een deploy uitvoeren vanaf een artifact waarvan workflowrun of commit niet is vastgesteld.
- Retentie verlagen zonder release- en herstelbehoefte te controleren.

## Controle achteraf

Artifactinhoud en eigenaar zijn duidelijk, toegang en retentie zijn beperkt, deploys controleren de herkomst en incidenten rond gelekte artifacts leiden tot credentialrotatie en bereikonderzoek.

---
id: linux-systemd-timer-beheer-diagnose
title: systemd-timers plannen, controleren en diagnosticeren
category: linux
subcategory: Scheduling en automatisering
description: Beheer een systemd-timer als scheduler voor een service-unit en onderzoek waarom een geplande taak niet of onverwacht draait.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [Linux, systemd, timers]
tags: [systemd timer, OnCalendar, scheduling, timer, service]
related: [linux-systemd-unit-aanmaken, linux-systemctl-journalctl, linux-cron-crontab, linux-troubleshooting-logs]
status: official
source: systemd manual - systemd.timer | https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html | official | 2026-12-01
source: systemd manual - systemd.time | https://www.freedesktop.org/software/systemd/man/latest/systemd.time.html | official | 2026-12-01
---
## Relatie tussen timer en service

Een `.timer`-unit activeert een bijbehorende of expliciet opgegeven unit. Calendar-timers gebruiken wandkloktijd; monotonic timers rekenen vanaf een gebeurtenis zoals boot of activatie. De geplande tijd en daadwerkelijke uitvoering kunnen afhangen van `AccuracySec`, persistentie-instellingen, kalenderexpressie en systeemtijd.

## Status bekijken

```bash safe
systemctl list-timers --all
systemctl status rapport.timer rapport.service
journalctl -u rapport.timer -u rapport.service --since today
```

Vervang unitnamen door de lokale units. Controleer **NEXT**, **LAST**, timeractiviteit, bijbehorende service-status en journallogs. De timer kan actief zijn terwijl de service faalt; onderzoek die units afzonderlijk.

## Diagnosepad

1. Bevestig exacte unitnaam, host en verwachte tijdzone.
2. Controleer of de timer is geïnstalleerd en actief en of de service bestaat.
3. Inspecteer `OnCalendar` of monotonic directives en vergelijk die met de bedoelde frequentie. Controleer syntax met de lokaal gedocumenteerde systemd-tooling en versie.
4. Controleer of de service door handmatig starten werkt en of de servicecontext toegang heeft tot bestanden, netwerk en credentials.
5. Lees timer- en servicejournals rond de verwachte starttijd; controleer ook of een vorige service-run nog actief was.
6. Beoordeel `Persistent=` voor calendar-timers en de gevolgen van het uitvoeren van gemiste taken na een uitgeschakelde periode.
7. Pas units aan via change management, laad de configuratie opnieuw volgens lokale procedure en controleer opnieuw de volgende activering en service-uitkomst.

## Beheerafspraken

Documenteer of gemiste runs moeten worden ingehaald, wat gebeurt bij overlap, hoe retries werken en waar uitvoer wordt gelogd. Timerplanning vervangt de noodzaak van idempotente servicecode en monitoring niet.

> [!LET OP] Calendar-timers zijn geen garantie voor exact-seconde-uitvoering. De systemd-documentatie beschrijft timerprecisie en persistentie; toets de ingestelde directives aan de geïnstalleerde versie.

## Veelvoorkomende fouten

- De timer activeren terwijl de service-unit zelf ontbreekt of faalt.
- Een monotonic timer verwarren met een vaste tijd op de klok.
- `Persistent=` inschakelen zonder te beslissen of gemiste uitvoering veilig is.
- Alleen de timerstatus controleren en de taakuitkomst negeren.

## Controle achteraf

Timer en service zijn beide actief/gezond waar verwacht, volgende uitvoering klopt met het schema en de taakuitkomst is in logs of monitoring zichtbaar.

---
id: linux-file-capabilities-audit
title: Linux file capabilities inventariseren en beoordelen
category: linux
subcategory: Beveiliging en rechten
description: Vind uitvoerbare bestanden met toegekende Linux file capabilities en beoordeel of die privilegeverlening nog nodig en beheerst is.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, capabilities, libcap]
tags: [file capabilities, getcap, least privilege, Linux, privilege]
related: [linux-permissies-chmod-chown, linux-gebruikers-groepen-sudo, linux-apparmor-selinux-basis, hardening-checklist-windows-linux]
status: general
source: Linux man-pages - capabilities(7) | https://man7.org/linux/man-pages/man7/capabilities.7.html | official | 2026-12-01
source: Linux man-pages - getcap(8) | https://man7.org/linux/man-pages/man8/getcap.8.html | official | 2026-12-01
---
## Wat file capabilities betekenen

Linux capabilities verdelen een deel van de privileges die traditioneel bij root horen in afzonderlijke rechten. File capabilities kunnen een executable bepaalde privileges geven bij uitvoering. De exacte werking hangt onder meer af van kernel, filesystem, mountopties, user namespace en capability-sets.

## Inventariseren

Gebruik de aanwezige `getcap`-tool op een begrensde, door de organisatie beheerde locatie. Een scan van het hele filesystem kan veel output en I/O opleveren.

```bash safe
getcap -r /usr/bin /usr/sbin 2>/dev/null
```

1. Noteer executablepad en capability-set.
2. Controleer pakket- of configuratie-eigenaar en wijzigingsherkomst.
3. Bevestig via package metadata of leverancierdocumentatie of de toekenning verwacht is.
4. Beoordeel of de executable writable is voor onbevoegde gebruikers, of vervangen kan worden en hoe vaak die wordt uitgevoerd.
5. Vergelijk met baseline en onderzoek nieuwe of onverwachte capabilities.

## Afwijking opvolgen

Verwijder of wijzig geen capability zonder impactanalyse: de applicatie kan afhankelijk zijn van de privilege. Als een toekenning niet nodig is, maak een change met eigenaar, test en herstelplan. Gebruik de lokaal gedocumenteerde `setcap`/pakketprocedure en controleer daarna de effectieve toestand en applicatiefunctie.

> [!WAARSCHUWING] Een capability kan een kwetsbare executable extra systeemimpact geven. Behandel onbekende toekenningen als securitybevinding, maar verwijder ze pas na identificatie van de software en de gevolgen.

## Veelvoorkomende fouten

- Alleen setuid/setgid-bestanden controleren en file capabilities missen.
- Een capabilitynaam interpreteren zonder de exacte bevoegdheid in `capabilities(7)` te lezen.
- De hele filesystemboom herhaaldelijk scannen op een druk systeem.
- Een distro-pakketbestand aanpassen buiten package management en die wijziging bij update verliezen.

## Controle achteraf

Capability-inventaris is herleidbaar, onverwachte toekenningen zijn aan een eigenaar toegewezen en wijzigingen zijn via package- of changebeheer gevalideerd.

---
id: linux-systemd-service-sandboxing
title: systemd-services met sandboxingrichtlijnen afschermen
category: linux
subcategory: Beveiliging en diensten
description: Beperk de filesystem- en privilegeomgeving van een systemd-service stapsgewijs en test welke onderdelen van de applicatie daardoor worden geraakt.
kind: procedure
platform: Linux met systemd
difficulty: gevorderd
tech: [Linux, systemd, service hardening]
tags: [systemd, sandboxing, ProtectSystem, PrivateTmp, NoNewPrivileges, hardening]
related: [linux-systemd-unit-aanmaken, linux-systemd-timer-beheer-diagnose, linux-gebruikers-groepen-sudo, linux-apparmor-selinux-basis]
status: general
source: systemd manual - systemd.exec | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | official | 2026-12-01
---
## Doel en aanpak

systemd biedt unit-instellingen die processen kunnen afschermen van delen van het filesystem of privilegeverhoging kunnen voorkomen. Welke instellingen beschikbaar zijn en wat ze blokkeren hangt af van systemd-versie, kernel en service. Pas sandboxing gefaseerd toe op een testhost; een strengere instelling kan een legitieme schrijf-, device- of netwerkbehoefte breken.

## Beoordeling vooraf

1. Inventariseer service-user, executable, data directories, sockets, devices, writable paths en child-processes.
2. Lees de effectieve unit en alle drop-ins; leg huidige waarden en package-defaults vast.
3. Bepaal welke risico's moeten worden beperkt en koppel elke instelling aan een concrete servicegrens.
4. Begin met een beperkte set relevante directives uit de geïnstalleerde systemd-documentatie.
5. Test normale werking, restart, upgrade, logrotate of data-writepatronen en foutscenario's.
6. Rol gefaseerd uit en bewaak `systemctl status` en journalmeldingen op permissie- of namespacefouten.

Voorbeelden van directives die in systemd zijn gedocumenteerd zijn `NoNewPrivileges=`, `PrivateTmp=` en `ProtectSystem=`. Hun precieze betekenis en mogelijke combinaties moeten in de actuele `systemd.exec`-handleiding worden nagelezen. `ProtectSystem=strict` kan bijvoorbeeld schrijfgedrag beïnvloeden; voeg uitsluitend benodigde write paths toe volgens de documentatie en change-review.

## Herstel bij regressie

Gebruik de vorige versie van de drop-in of unit als herstelpunt. Herstel alleen de instelling die de regressie veroorzaakt, herlaad de unit volgens de lokale procedure en start de service gecontroleerd opnieuw. Controleer daarna servicegezondheid en logs. Houd een rollback niet permanent als bypass; documenteer alternatief en vervolgactie.

> [!LET OP] Sandboxinstellingen beperken de unitprocessen zelf. Ze vervangen geen aparte Unix-gebruiker, filesystemrechten, MAC-beleid, patching of netwerkbeleid.

## Veelvoorkomende fouten

- Een verzameling directives kopiëren zonder te weten welke directories de service schrijft.
- Een unitdrop-in aanpassen zonder effectieve configuratie en versie te controleren.
- De service als root blijven draaien terwijl alleen sandboxing wordt toegevoegd.
- Regressies als reden zien om alle bescherming uit te schakelen in plaats van de benodigde grens te bepalen.

## Controle achteraf

De service draait met een gedocumenteerde, geteste sandbox; noodzakelijke writes zijn expliciet begrensd en rollback, logs en functionele controles zijn beschikbaar.

---
id: linux-boot-rescue-fstab-herstel
title: Een Linux-bootprobleem vanuit rescue- of emergency-modus onderzoeken
category: linux
subcategory: Boot en herstel
description: Gebruik systemd rescue- of emergency-context om een bootprobleem zoals een foutieve mountconfiguratie veilig te onderzoeken en gecontroleerd te herstellen.
kind: troubleshooting
platform: Linux met systemd
difficulty: gevorderd
tech: [Linux, systemd, boot recovery]
tags: [rescue mode, emergency mode, boot, fstab, herstel]
related: [linux-mount-fstab, linux-diagnosepad-service-start-niet, linux-systemctl-journalctl, backup-herstelprocedure]
status: general
source: systemd manual - systemd.special | https://www.freedesktop.org/software/systemd/man/latest/systemd.special.html | official | 2026-12-01
---
## Rescue en emergency onderscheiden

`rescue.target` brengt een basale single-useromgeving met systeemmounts en minimale services. `emergency.target` is nog beperkter en biedt niet dezelfde mounts of basisservices. Toegang tot bootloader, console en rootomgeving verschilt per distributie en beveiligingsconfiguratie.

## Veilige diagnose

1. **Leg de fout vast.** Fotografeer of noteer de exacte bootmelding, host, recente wijzigingen en impact. Bevestig consoletoegang en changebevoegdheid.
2. **Kies de minst beperkte werkende herstelomgeving.** Volg de distributiedocumentatie voor recovery en authenticatie; wijzig bootparameters niet zonder toegangs- en impactcontrole.
3. **Controleer logs en mounts.** Identificeer welke unit of mount faalt, welk device/UUID wordt verwacht en of het device beschikbaar is. Vergelijk met hardware-/storage-status.
4. **Inspecteer de beheerde configuratie.** Controleer recente wijzigingen aan `/etc/fstab`, unitbestanden of kernelparameters. Bewaar de huidige configuratie voordat je iets aanpast.
5. **Herstel één aangetoonde fout.** Corrigeer uitsluitend de bedoelde entry via een console en changeprocedure; gebruik geen brede zoek/vervangactie.
6. **Valideer vóór reboot.** Laat de configuratie controleren met de beschikbare lokale hulpmiddelen en bevestig dat devices en afhankelijkheden kloppen.
7. **Herstart gecontroleerd.** Zorg dat consoletoegang en herstelpad beschikbaar blijven. Na boot controleer je mounts, services en logs op de oorspronkelijke fout.

## Stopcriteria

Stop en escaleer als de root filesystem niet veilig schrijfbaar is, storage ontbreekt of fouten geeft, UUID's niet overeenkomen, de wijziging onduidelijk is of herstel data kan overschrijven. Herstel geen filesystem op een gemount volume met een generieke instructie; de geschikte tool en procedure hangen af van het filesystem en de toestand.

> [!GEVAAR] Een foutieve device- of filesystemreparatie kan data beschadigen. Maak geen willekeurige wijziging in `fstab` en formatteer of forceer geen mount als onderdeel van bootdiagnose.

## Veelvoorkomende fouten

- Emergency shell verwarren met een normale multi-useromgeving.
- Deviceletters gebruiken zonder UUID of assetcontext te controleren.
- Een mountregel uitschakelen zonder afhankelijkheden en applicatie-impact te beoordelen.
- Herhaald herstarten zonder de onderliggende fout of configuratiewijziging te onderzoeken.

## Controle achteraf

De bootfout is aan een specifieke unit of resource gekoppeld, de correctie is beperkt en gevalideerd, de host start normaal en mounts en services zijn na boot gecontroleerd.

---
id: sql-server-deadlock-graph-analyseren
title: SQL Server-deadlockgraphs analyseren en structureel oplossen
category: applicaties-databases
subcategory: SQL Server
description: Lees de processen, resources en lockrelaties in een SQL Server-deadlockgraph en werk met de applicatie-eigenaar aan een structurele correctie.
kind: troubleshooting
platform: Microsoft SQL Server
difficulty: gevorderd
tech: [SQL Server, deadlock, Extended Events]
tags: [SQL Server, deadlock, deadlock graph, lock, victim, Extended Events]
related: [sql-transacties-indexen, sql-explain-query-performance, postgresql-blokkerende-sessies-diagnose, sql-server-agent-jobs-foutdiagnose]
status: official
source: Microsoft Learn - Deadlocks guide | https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-deadlocks-guide?view=sql-server-ver17 | official | 2026-12-01
source: Microsoft Learn - Analyze deadlocks with SQL Server Profiler | https://learn.microsoft.com/en-us/sql/tools/sql-server-profiler/analyze-deadlocks-with-sql-server-profiler?view=sql-server-ver17 | official | 2026-12-01
---
## Deadlock of langdurige blokkade

Een deadlock is een cyclus waarin transacties elkaars locks nodig hebben. SQL Server kiest een victim-transactie en beëindigt die om de cyclus op te lossen. Dit verschilt van een sessie die alleen lang op een andere sessie wacht; een deadlockgraph toont de betrokken processen, resources en lockrelaties.

## Graph vastleggen en lezen

Gebruik de door SQL Server ondersteunde Extended Events- of SSMS-weergave en volg lokaal beleid voor het opslaan van diagnostische data. Controleer:

- tijdstip, database, applicatie en clientcontext van betrokken processen;
- SQL-instructies, transactievolgorde en lockmodus;
- resource die door iedere transactie wordt vastgehouden en aangevraagd;
- welke transactie victim werd en hoe de applicatie de fout afhandelde;
- of meerdere graphs hetzelfde patroon en dezelfde codepaden tonen.

Behandel querytekst, login en parameters als mogelijk gevoelige data. Beperk toegang tot graphbestanden en tickets.

## Structureel oplossen

1. Correleer herhaalde graphs met deployment, querylatentie en workloadtijdstip.
2. Bespreek met applicatie-eigenaar of code dezelfde tabellen of resources in een wisselende volgorde aanraakt.
3. Beoordeel of kortere transacties, consequente toegangvolgorde, passende indexen of beperktere batchgrootte het aangetoonde patroon verminderen.
4. Zorg dat de applicatie deadlockvictim-fouten op een gecontroleerde manier kan behandelen. Retry alleen als de transactie veilig opnieuw kan worden uitgevoerd.
5. Test wijziging onder representatieve gelijktijdigheid en monitor of de graphfrequentie en gebruikersimpact afnemen.

Deadlock priority of query hints kunnen gedrag beïnvloeden, maar verwijderen niet noodzakelijk de oorzaak. Wijzig zulke instellingen alleen na analyse en change review.

> [!LET OP] Een deadlock victim selecteren en een transactie terugrollen is onderdeel van servergedrag; de gekozen victim is niet automatisch de query die de structurele fout veroorzaakt.

## Veelvoorkomende fouten

- Deadlocks en gewone lock waits met dezelfde maatregel behandelen.
- Alleen victim-query aanpassen terwijl de tegengestelde transactieroute onbegrepen blijft.
- Retry toevoegen voor een niet-idempotente transactie.
- Een deadlockgraph met gevoelige queryparameters onbeperkt verspreiden.

## Controle achteraf

De terugkerende resourcecyclus is verklaard, applicatie- en databasewijzigingen zijn getest en monitoring toont of deadlocks en retries binnen de afgesproken grenzen blijven.

---
id: mysql-replica-status-diagnose
title: MySQL-replicatie-IO en SQL-threadstatus diagnosticeren
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Beoordeel de ontvangende en toepassende replicatielagen op een MySQL-replica en onderzoek fouten zonder de replicatietopologie te wijzigen.
kind: troubleshooting
platform: MySQL 8.0
difficulty: gevorderd
tech: [MySQL, replication, binary log]
tags: [MySQL, replica, replication, SHOW REPLICA STATUS, lag, SQL thread]
related: [mysql-mariadb-installatie-beheer-cli, database-replicatie-ha-concept, sql-backup-restore, postgresql-replicatielag-monitoren]
status: official
source: MySQL 8.0 Reference Manual - Checking Replication Status | https://dev.mysql.com/doc/refman/8.0/en/replication-administration-status.html | official | 2026-12-01
source: MySQL 8.0 Reference Manual - SHOW REPLICA STATUS | https://dev.mysql.com/doc/refman/8.0/en/show-replica-status.html | official | 2026-12-01
---
## Status uitlezen

MySQL-replicatie bestaat uit een thread die wijzigingen ontvangt en een thread die ze toepast. De precieze kolommen en termen hangen af van de MySQL-versie en replicatiemodus. Voor MySQL 8.0.22 en later is `SHOW REPLICA STATUS` de actuele statement; `SHOW SLAVE STATUS` is vanaf die versie deprecated.

```sql safe
SHOW REPLICA STATUS\G
```

Controleer de bronhost en poort, IO- en SQL-threadstatus, laatst ontvangen en toegepaste events, relay-loggegevens, foutvelden, tijdstempels en beschikbare lagindicatoren. Bewaar output beperkt; replication credentials of hostinformatie kunnen gevoelig zijn.

## Diagnosepad

1. Bevestig dat je op de bedoelde replica en versie werkt en identificeer primaire en replica-eigenaar.
2. Controleer of zowel ontvangst als toepassen actief zijn. Een lopende thread alleen bewijst niet dat de replica bij is.
3. Lees het eerste relevante foutveld en correleer het tijdstip met serverlogs, netwerk, diskruimte, credentials en schemawijzigingen.
4. Onderscheid netwerk/ontvangstproblemen van apply-problemen. Controleer of relay-logactiviteit doorgaat en of een event vastloopt.
5. Vergelijk achterstand over meerdere meetmomenten en beoordeel gevolgen voor applicatie-readers en failoverbeleid.
6. Escaleer voordat threads worden gestopt, posities worden aangepast, relay logs worden verwijderd of een replica opnieuw wordt gebouwd.
7. Na een goedgekeurde correctie: bevestig dat beide processen voortgang tonen en vergelijk data-integriteit volgens de lokale procedure.

## Veelvoorkomende fouten

- Eén lagwaarde als gegarandeerde catch-upduur behandelen.
- `Seconds_Behind_Source` als enige gezondheidsindicator gebruiken.
- Een replicatiethread herstarten zonder de foutoorzaak en huidige positie te bewaren.
- Een replica promoveren zonder te bevestigen welke wijzigingen nog niet zijn toegepast.

> [!WAARSCHUWING] Verander replication coordinates, source-informatie of logs niet als snelle diagnose. Een onjuiste positionering kan events overslaan of dubbel toepassen.

## Controle achteraf

Ontvangst en apply zijn aantoonbaar voortgeschreden, de oorzaakanalyse is bewaard en applicatiegebruik van de replica past bij de gemeten achterstand en het failoverbeleid.

---
id: sqlite-online-backup-herstel
title: Een actieve SQLite-database consistent online back-uppen
category: applicaties-databases
subcategory: SQLite
description: Maak een consistente kopie van een gebruikte SQLite-database met een ondersteunde online backupmethode en valideer het herstel los van productie.
kind: procedure
platform: SQLite
difficulty: gemiddeld
tech: [SQLite, backup, WAL]
tags: [SQLite, online backup, WAL, backup API, hersteltest]
related: [sqlite-basis-cli-beheer, sql-backup-restore, backup-testen-hersteltest-draaiboek, database-schemawijzigingen-procedure]
status: official
source: SQLite Documentation - Online Backup API | https://www.sqlite.org/backup.html | official | 2026-12-01
source: SQLite Documentation - Write-Ahead Logging | https://www.sqlite.org/wal.html | official | 2026-12-01
---
## Waarom een actieve database anders is

Een SQLite-database kan in gebruik zijn terwijl clients lezen of schrijven. In WAL mode kunnen wijzigingen ook in een `-wal`-bestand staan voordat ze in het hoofdbestand zijn opgenomen. Een gewone kopie van alleen het hoofdbestand tijdens activiteit kan daardoor onvolledig zijn. SQLite biedt een Online Backup API; er zijn ook andere gedocumenteerde methoden, afhankelijk van versie en toepassing.

## Procedure

1. **Identificeer database en eigenaar.** Noteer bestandspad, SQLite-versie, journal mode, schrijvers, omvang, opslaglocatie en hersteldoel.
2. **Kies een ondersteunde kopieermethode.** Gebruik de SQLite Online Backup API, de gedocumenteerde `VACUUM INTO`-methode of een application-consistent snapshotprocedure die past bij de workload. Volg de officiële SQLite-documentatie.
3. **Maak de kopie op een beveiligde locatie.** Controleer vrije ruimte, permissies en dat doelbestand niet het actieve productiebestand overschrijft.
4. **Controleer resultaat.** Bevestig dat de backupbewerking succesvol voltooid is, het bestand leesbaar is en de verwachte databaseobjecten aanwezig zijn.
5. **Voer een hersteltest uit.** Open de kopie in een geïsoleerde locatie, voer passende consistentie- en applicatiecontroles uit en meet herstelduur.
6. **Beheer retentie en toegang.** Behandel backupbestanden als productiedata; bescherm ze met dezelfde of passende classificatie, retentie en toegangscontrole.

## Herstel en beperkingen

Herstel naar een aparte bestandslocatie en laat de applicatie-eigenaar controleren voordat productie wordt omgeschakeld. Een bestandssnapshot kan consistent zijn als de gebruikte methode en storageprocedure dat garanderen; neem dat niet aan voor een generieke kopie. Zorg dat benodigde journal/WAL-informatie en ondersteunende bestanden op de door SQLite voorgeschreven manier worden meegenomen.

> [!WAARSCHUWING] Kopieer niet blind alleen het `.db`-bestand terwijl clients schrijven. Kies een SQLite-bewuste backupmethode en valideer het herstel voordat je op de kopie vertrouwt.

## Veelvoorkomende fouten

- De databasefile live kopiëren en WAL/journal-status negeren.
- Backupbestand op hetzelfde volume bewaren zonder risico- en retentiebeoordeling.
- Een succesvolle kopie behandelen als bewijs dat applicatieherstel werkt.
- De backup in productie terugzetten zonder de doelnaam en actieve verbindingen te controleren.

## Controle achteraf

De kopie is via een ondersteunde methode gemaakt, consistentie en applicatieherstel zijn getest en backupbestand en retentie zijn beveiligd.

---
id: sql-server-query-store-regressieonderzoek
title: Query Store gebruiken om SQL Server-queryregressies te onderzoeken
category: applicaties-databases
subcategory: SQL Server
description: Vergelijk queryplannen en runtime-statistieken in Query Store om een regressie aan een tijdstip en planwijziging te koppelen.
kind: troubleshooting
platform: SQL Server 2016 en later
difficulty: gevorderd
tech: [SQL Server, Query Store, query performance]
tags: [Query Store, SQL Server, queryregressie, execution plan, performance]
related: [sql-explain-query-performance, sql-transacties-indexen, sql-server-tempdb-capaciteit-diagnose, sql-server-deadlock-graph-analyseren]
status: official
source: Microsoft Learn - Monitor performance by using the Query Store | https://learn.microsoft.com/en-us/sql/relational-databases/performance/monitoring-performance-by-using-the-query-store?view=sql-server-ver17 | official | 2026-12-01
---
## Wanneer Query Store helpt

Query Store bewaart voor ondersteunde SQL Server-versies query's, planinformatie en runtime-statistieken over tijd. Daarmee kun je prestaties voor en na een wijziging vergelijken en zien of een andere planselectie samenviel met de regressie. De feature moet voor de database beschikbaar en passend geconfigureerd zijn; controleer retentie en opslagbelasting.

## Regressie onderzoeken

1. **Bevestig database en tijdvenster.** Noteer query- of applicatie-identificatie, start van de regressie, workload en recente releases of databasewijzigingen.
2. **Controleer Query Store-status.** Bevestig of Query Store actief is, data verzamelt en voldoende historische data voor het relevante tijdvak bevat.
3. **Vergelijk queryprestaties.** Zoek queries met verslechterde duur, CPU, reads, executions of waits in het tijdvenster. Vergelijk individuele runtime-distributies en totale workloadimpact.
4. **Vergelijk plannen.** Controleer of er een planwijziging is en inspecteer verschil in access paths, cardinality en operatoren. Een planwijziging alleen bewijst geen oorzaak.
5. **Correlleer met andere signalen.** Bekijk schema- en indexwijzigingen, statistieken, parameterpatronen, resource pressure, waits en applicatieversies.
6. **Kies een structurele oplossing.** Test query, index, statistieken of applicatieaanpassing op representatieve data. Plan forcing kan een tijdelijk herstelmiddel zijn wanneer de oorzaak onderbouwd is; documenteer evaluatie en verwijdering ervan.
7. **Monitor na wijziging.** Vergelijk dezelfde metrics en controleer dat andere parameters en queries niet verslechteren.

## Beheer

Query Store kan opslag gebruiken en bevat querytekst en planinformatie. Stel retentie, capture mode en cleanup af op de operationele behoefte. Gebruik geen plan forcing zonder eigenaar, tijdsgebonden review en alternatieve oplossing.

> [!LET OP] Query Store legt niet ieder statement of workloadtype op identieke wijze vast. Microsoft documenteert beperkingen en toepasselijke SQL Server-versies; controleer die voordat je een ontbrekende query als bewijs van afwezigheid interpreteert.

## Veelvoorkomende fouten

- Alleen gemiddelde duur bekijken en frequentie of totale belasting negeren.
- De eerste planwijziging forceren zonder query- en workloadreview.
- Een historisch venster onderzoeken waarin Query Store geen bruikbare gegevens heeft.
- Querytekst met persoonsgegevens of geheimen onnodig exporteren.

## Controle achteraf

De regressie is aan een tijdvenster en plan/workload gekoppeld, de maatregel is getest en latere Query Store-statistieken bevestigen herstel zonder nieuwe regressies.
