---
id: security-threat-model-wijzigingsreview
title: Een wijziging met een compacte threat model review beoordelen
category: security
subcategory: Ontwerp en risicoanalyse
description: Breng bij een nieuwe dienst of risicovolle wijziging assets, trust boundaries, aanvalsvlakken en passende mitigerende maatregelen in kaart.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [threat modeling, security architecture]
tags: [threat model, trust boundary, aanvalsvlak, risicoanalyse, change review]
related: [owasp-top-10-basis-beheer, zero-trust-netwerksegmentatie-microsegmentatie, security-uitzondering-risicoacceptatie, softwarepakket-herkomst-integriteit-controleren]
status: general
source: OWASP Threat Modeling Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html | official | 2026-12-01
---
## Wanneer toepassen

Een compacte threat model review is nuttig bij nieuwe internetgerichte functies, identity- of netwerkveranderingen, gegevensstromen naar een leverancier, nieuwe beheerinterfaces en andere wijzigingen die trust boundaries veranderen. Het doel is risico's vroeg bespreekbaar maken; het is geen formele penetratietest of garantie dat alle dreigingen zijn gevonden.

## Review uitvoeren

1. **Scope de wijziging.** Noteer systeem, componenten, gebruikers, externe diensten, gevoelige gegevens en wat verandert ten opzichte van de huidige architectuur.
2. **Teken gegevensstromen.** Geef bron, bestemming, protocol, authenticatie en gegevensklasse aan. Markeer waar data een trust boundary passeert.
3. **Identificeer assets en misbruikscenario's.** Vraag hoe vertrouwelijkheid, integriteit en beschikbaarheid kunnen worden aangetast, inclusief misbruik van accounts, API's, beheerfuncties en leveranciers.
4. **Beoordeel bestaande controles.** Koppel dreiging aan concrete controle en eigenaar: authenticatie, autorisatie, validatie, segmentatie, logging, rate limiting, herstel of monitoring.
5. **Prioriteer restrisico.** Noteer kans/impact volgens lokaal risicoproces, aannames en ontbrekende informatie. Wijs acties toe vóór vrijgave of laat een bevoegd persoon restrisico formeel accepteren.
6. **Herhaal bij grote verandering.** Pas model aan wanneer datastroom, leverancier, trustgrens, privilege of deploymentarchitectuur verandert.

## Resultaat

Bewaar een kort diagram, scope, belangrijkste dreigingen, controles, open acties, eigenaars en goedkeuringsbesluit bij de wijziging. Gebruik het resultaat om tests en monitoring te richten. Als de review een bestaande kwetsbaarheid ontdekt, registreer die via het kwetsbaarhedenproces.

> [!LET OP] De gekozen methode en dreigingscategorieën zijn hulpmiddelen. Kies een aanpak die bij de organisatie past en behandel het model als levend document.

## Veelvoorkomende fouten

- Alleen een componentdiagram maken zonder gegevens, grenzen of privilege te bespreken.
- Een dreigingslijst opleveren zonder eigenaar of geplande maatregel.
- Threat modeling gebruiken als vervanging voor code review, test of operationele monitoring.
- Een oude architectuurreview toepassen nadat trust boundaries zijn gewijzigd.

## Controle achteraf

Scope en datastromen zijn zichtbaar, relevante trust boundaries en misbruikscenario's zijn beoordeeld, acties hebben eigenaren en restrisico heeft een expliciet besluit.

---
id: security-edr-sensor-gezondheid-controleren
title: Gezondheid en dekking van endpointdetectiesensoren controleren
category: security
subcategory: Endpointdetectie en respons
description: Controleer of beheerde endpoints daadwerkelijk rapporteren aan het EDR-platform en wijs uitgevallen of verouderde sensoren toe aan herstel.
kind: procedure
platform: Endpoint protection-platforms
difficulty: gemiddeld
tech: [EDR, endpoint management, monitoring]
tags: [EDR, sensor health, endpoint, onboarding, dekking, detectie]
related: [edr-xdr-antivirus-detectie, linux-auditd-beveiligingslogs, microsoft-defender-asr-regels-uitrol, incidentrespons-fasen]
status: general
source: Microsoft Learn - Device inventory field reference (Microsoft Defender for Endpoint) | https://learn.microsoft.com/en-us/defender-endpoint/device-inventory-field-reference | official | 2026-12-01
---
## Doel

Een endpoint dat in een assetlijst staat, kan toch geen actuele detectietelemetrie leveren. Monitor niet alleen of de agent ooit is geïnstalleerd, maar ook of het device recent rapporteert, de sensor gezond is en de verwachte beveiligingsstatus heeft. Statusvelden en herstelstappen verschillen per leverancier.

## Periodieke controle

1. **Bepaal de verwachte populatie.** Vergelijk CMDB/MDM/virtualisatie-inventaris met de endpoints die het EDR-platform ziet. Leg scope, uitzonderingen en eigenaar vast.
2. **Controleer health en recency.** Zoek devices met sensorfout, oude laatste activiteit, onboardingstatus die niet voltooid is of afwijkende platformversie.
3. **Prioriteer op risico.** Geef internetgerichte, beheer- en kritieke systemen voorrang; noteer wie eigenaar is en welke compensatie geldt zolang telemetrie ontbreekt.
4. **Onderzoek de oorzaak.** Controleer netwerk/proxy/firewall, agentstatus, onboardingconfiguratie, OS-ondersteuning, capaciteit en recente wijzigingen volgens de leveranciershandleiding.
5. **Herstel gecontroleerd.** Gebruik goedgekeurde deployment of supportprocedure. Verwijder niet zomaar de sensor of lokale logs op een mogelijk gecompromitteerd device.
6. **Bevestig terugkeer.** Verifieer na herstel dat events en healthstatus binnenkomen, detections normaal werken en inventaris is bijgewerkt.
7. **Escalatie bij onbekende uitval.** Behandel plotselinge uitval op kritieke systemen als mogelijk incident totdat een onschuldige oorzaak is vastgesteld.

## KPI en opvolging

Meet dekking als deel van de verwachte beheerde populatie en rapporteer ontbrekende endpoints met eigenaar, ouderdom, risico en hersteltermijn. Sluit een uitzondering pas wanneer de sensor weer rapporteert of een formeel alternatief is goedgekeurd.

> [!LET OP] De bron beschrijft Microsoft Defender for Endpoint. Gebruik voor andere EDR-platforms hun eigen healthvelden en onboardingdocumentatie; namen en betekenis zijn niet uitwisselbaar.

## Veelvoorkomende fouten

- Alleen naar installatiestatus kijken en niet naar recente telemetry.
- Een offline device als niet-bestaand beschouwen zonder assetvergelijking.
- Een agent opnieuw installeren voordat bewijs op een verdacht endpoint is beoordeeld.
- Geen eigenaar aanwijzen voor devices die structureel buiten beheer vallen.

## Controle achteraf

De verwachte endpoints zijn vergeleken met actuele sensorstatus, gaten zijn geprioriteerd en toegewezen en herstelde devices leveren weer controleerbare telemetry.

---
id: security-siem-alert-triage-beslislog
title: Een SIEM-alert triëren en de eerste beslissing vastleggen
category: security
subcategory: Detectie en incidentrespons
description: Valideer een securityalert met broncontext, tijdlijn en impact en leg vast waarom het signaal wordt gesloten, geëscaleerd of als incident wordt behandeld.
kind: procedure
platform: SIEM- en detectieplatformonafhankelijk
difficulty: gemiddeld
tech: [SIEM, incidentrespons, loganalyse]
tags: [SIEM, alert triage, false positive, incident, bewijs, escalatie]
related: [logbeheer-siem-concept, incidentrespons-fasen, windows-security-event-ids-4624-4625, linux-auditd-beveiligingslogs]
status: general
source: NIST SP 800-61 Rev. 3 - Incident Response Recommendations | https://csrc.nist.gov/pubs/sp/800/61/r3/final | official | 2026-12-01
---
## Eerste beoordeling

Een SIEM-alert is een detectiesignaal, geen bewezen incident en geen bewijs dat een activiteit onschuldig is. Werk volgens de triageprioriteit en dienstdoende procedure. Houd zoekacties read-only totdat containment is goedgekeurd.

1. **Leg alertmetadata vast.** Noteer alert-ID, detectieregel, ernst, bron, eventtijd versus ingestietijd, betrokken account/device/IP en meldroute.
2. **Valideer bronkwaliteit.** Controleer of de logbron gezond is, timestamps kloppen en velden juist zijn geparsed. Een foutieve tijd of mapping kan een onjuist verhaal opleveren.
3. **Bouw een beperkte tijdlijn.** Zoek in relevante authenticatie-, endpoint-, netwerk- en applicatiebronnen rond het event. Beperk queryscope en bewaak gevoelige data.
4. **Vergelijk met normale context.** Bevestig eigenaar, changevenster, dienst, bekende automation en verwachte locatie/apparaat zonder afwijkingen automatisch goed te keuren.
5. **Bepaal impact en vervolg.** Noteer mogelijke rechten, gegevens en diensten die geraakt zijn. Escaleer onmiddellijk bij actieve misbruiksignalen, privilegegebruik, laterale beweging of onduidelijke omvang.
6. **Leg besluit en bewijs vast.** Registreer welke bronnen zijn bekeken, wat overeenkwam of afweek, onzekerheden, beslisser en volgende actie.

## Besluituitkomsten

- **Incident/escalatie:** volg het incidentplan en behoud bewijs. Voer geen isolatie of accountblokkade uit buiten de bevoegdheid.
- **Legitieme activiteit:** documenteer de onderbouwing; pas de detectieregel alleen via gecontroleerd tuningproces aan.
- **Onbeslist:** wijs eigenaar en onderzoekstermijn toe. Sluit niet om alleen de wachtrij te verkleinen.

> [!WAARSCHUWING] Een brede allowlist op IP, gebruikersnaam of proces kan echte aanvallen verbergen. Tune op bewezen context en laat een onafhankelijke reviewer de reikwijdte beoordelen.

## Veelvoorkomende fouten

- Alert ernst verwarren met incidentimpact.
- Een gebeurtenis beoordelen met maar één logbron.
- Een false positive verklaren zonder tijdlijn of eigenaar te registreren.
- Een detectieregel aanpassen voordat de incidentstatus is bepaald.

## Controle achteraf

De alert heeft een reproduceerbare context, een benoemde besluituitkomst, bewijsreferenties en een eigenaar voor escalatie of detectieverbetering.

---
id: security-incident-nazorg-verbeteracties
title: Incidentnazorg omzetten in meetbare beveiligingsverbeteringen
category: security
subcategory: Incidentrespons en continuïteit
description: Leg na herstel oorzaak, impact en responslessen vast en wijs verbeteracties toe zonder bewijs of gevoelige gegevens onnodig te verspreiden.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [incident management, root cause analysis, security governance]
tags: [incidentnazorg, postmortem, lessons learned, verbeteractie, root cause]
related: [incidentrespons-fasen, incidentrespons-tabletop-oefening, malware-ransomware-incident-procedure, backup-testen-hersteltest-draaiboek]
status: general
source: NIST SP 800-61 Rev. 3 - Incident Response Recommendations | https://csrc.nist.gov/pubs/sp/800/61/r3/final | official | 2026-12-01
---
## Doel en timing

Voer nazorg uit nadat de directe dreiging is ingeperkt en de dienst voldoende stabiel is. Stel haar niet uit tot alle juridische of technische details bekend zijn: leg onbekenden vast en werk ze bij. Houd de bespreking gericht op proces en systeem, niet op schuld.

## Evaluatie

1. **Maak een tijdlijn.** Verzamel detectie, escalatie, besluiten, containment, herstel en communicatie met bronverwijzingen.
2. **Beoordeel impact.** Noteer getroffen systemen, gegevens, gebruikers, beschikbaarheid, mogelijke vertrouwelijkheid/integriteit en onzekerheden.
3. **Onderzoek oorzaken en factoren.** Scheid directe trigger, onderliggende zwakte, detectiegat, procesprobleem en omstandigheden die impact beperkten.
4. **Evalueer respons.** Waren rollen, contactroutes, bevoegdheden, logs, back-ups, leveranciers en herstelmiddelen beschikbaar en effectief?
5. **Formuleer acties.** Maak elke actie toetsbaar met eigenaar, prioriteit, deadline, afhankelijkheid en bewijs van voltooiing. Verbind acties aan risico's, niet aan algemene slogans.
6. **Beheer risicoacceptatie.** Als een actie niet uitvoerbaar is, leg restrisico, compenserende controle, besluitbevoegde rol en vervaldatum vast.
7. **Toets verbeteringen.** Verwerk lessons learned in runbooks, detecties, training en hersteltests. Plan hertoets of tabletop om te bevestigen dat de wijziging werkt.

## Dossier en communicatie

Beperk incidentdossier tot bevoegde deelnemers en volg privacy-, bewijs- en bewaarbeleid. Deel een operationele samenvatting met relevante teams, maar verspreid geen credentials, persoonsgegevens of kwetsbare technische details breder dan noodzakelijk.

> [!LET OP] Een incident kan privacy-, contractuele of wettelijke opvolging vereisen. Laat die beoordeling door de aangewezen privacy- en juridische rollen uitvoeren.

## Veelvoorkomende fouten

- Alleen de technische trigger documenteren en procesoorzaken vergeten.
- Acties noteren zonder eigenaar, deadline of succescriterium.
- Een lessons-learned-document als vervanging voor wijzigingen en hertoets zien.
- De analyse gebruiken om individuele schuld toe te wijzen, waardoor meldingen worden ontmoedigd.

## Controle achteraf

Impact en tijdlijn zijn gedocumenteerd, oorzaken en responsbeperkingen zijn benoemd, verbeteracties hebben eigenaar en toetsbaar resultaat en rest-risico is formeel geaccepteerd of opgelost.

---
id: github-actions-concurrency-deployments
title: Gelijktijdige GitHub Actions-deployments gecontroleerd begrenzen
category: automatisering
subcategory: CI/CD
description: Gebruik concurrencygroepen om concurrerende deployments naar dezelfde omgeving te voorkomen en bepaal bewust wat met lopende en wachtende runs gebeurt.
kind: procedure
platform: GitHub Actions
difficulty: gemiddeld
tech: [GitHub Actions, CI/CD, deployment]
tags: [GitHub Actions, concurrency, deployment, cancel-in-progress, workflow]
related: [ci-cd-github-actions-basis, github-actions-oidc-workload-authenticatie, github-actions-cache-trust-boundary, ansible-rolling-deployment-serial]
status: official
source: GitHub Docs - Control the concurrency of workflows and jobs | https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency | official | 2026-12-01
---
## Probleem

Meerdere workflowruns kunnen standaard gelijktijdig draaien. Twee deployments naar dezelfde omgeving kunnen elkaars wijzigingen overschrijven of tijdens migratie verschillende versies introduceren. GitHub concurrency kan runs binnen een concurrency group begrenzen, maar de exacte queue- en cancellationsemantiek moet bij de gewenste releasevolgorde passen.

## Ontwerp

1. Bepaal de resource die exclusief moet zijn: productieomgeving, account, database of gedeelde deploymenttarget.
2. Kies een concurrency group die alle workflows omvat die dezelfde target wijzigen; een groep per workflow kan een andere workflow niet automatisch coördineren.
3. Beslis of een lopende run mag worden geannuleerd. Een deployment die niet veilig kan worden afgebroken hoort niet blind `cancel-in-progress` te gebruiken.
4. Beoordeel wat met pending runs gebeurt; standaardgedrag kan een eerdere wachtende run vervangen. Dit kan bij snelle commits invloed hebben op welke versie uiteindelijk wordt uitgerold.
5. Test met twee runs op een niet-productieomgeving en bevestig startvolgorde, cancellation, status en rollbackgedrag.
6. Leg deployment-eigenaar en handmatige herstelroute vast.

Een workflow kan bijvoorbeeld `concurrency` op workflow- of jobniveau definiëren. Voeg de configuratie pas toe na beoordeling van de platformsyntaxis en gewenste cancellationlogica.

## Beheer

Gebruik concurrency niet als enige releasegoedkeuring of lock voor resources buiten de scope van GitHub. Combineer haar met protected environments, versiecontrole en deployment-healthchecks waar passend.

> [!LET OP] GitHub beschrijft concurrency-groepen en pending-run gedrag in platformdocumentatie die kan veranderen. Bevestig de actuele semantiek voordat je een kritieke productieflow aanpast.

## Veelvoorkomende fouten

- Concurrencygroep per workflow gebruiken terwijl meerdere workflows dezelfde dienst deployen.
- Een lopende database- of infra-migratie laten annuleren zonder herstelprocedure.
- Aannemen dat alle commits in FIFO-volgorde worden uitgerold.
- Concurrency verwarren met een globale lock voor externe pipelines.

## Controle achteraf

Runs voor dezelfde target concurreren niet ongecontroleerd, cancellation en pending gedrag zijn getest en iedere deployment wordt met commit en omgeving herleid.

---
id: terraform-provider-lockfile-beheren
title: Terraform-providerselecties vastleggen met de dependency lock file
category: automatisering
subcategory: Infrastructure as Code
description: Gebruik het Terraform-providerlockbestand om providerselecties en checksums te reviewen en consistente providerinstallatie tussen runs te ondersteunen.
kind: procedure
platform: Terraform 0.14 en later
difficulty: gemiddeld
tech: [Terraform, provider plugins, dependency management]
tags: [Terraform, provider, lockfile, checksum, supply chain, init]
related: [terraform-iac-concept-basis, terraform-state-lock-backup-herstel, terraform-plan-review-drift, softwarepakket-herkomst-integriteit-controleren]
status: official
source: HashiCorp Developer - Dependency Lock File | https://developer.hashicorp.com/terraform/language/files/dependency-lock | official | 2026-12-01
source: HashiCorp Developer - terraform providers lock | https://developer.hashicorp.com/terraform/cli/commands/providers/lock | official | 2026-12-01
---
## Wat wordt vastgelegd

Terraform's `.terraform.lock.hcl` bewaart providerselecties en checksums voor de root module. Terraform gebruikt dit bestand om standaard dezelfde providerselectie opnieuw te installeren en downloads tegen vastgelegde checksums te controleren. Het bestand lockt niet automatisch remote moduleversies; pin die modules apart volgens je versiebeleid.

## Beheerprocedure

1. Controleer dat elke `required_providers`-definitie een bron en passende versieconstraint bevat.
2. Voer `terraform init` uit in een gecontroleerde werkdirectory en review wijzigingen in `.terraform.lock.hcl`.
3. Commit het lockbestand samen met de configuratie via code review; wijzig het niet handmatig.
4. Voor multi-platform teams: controleer dat checksums voor gebruikte platforms beschikbaar zijn; gebruik de door HashiCorp gedocumenteerde `terraform providers lock`-procedure als dat nodig is.
5. Bij providerupgrade: wijzig bewust de constraint of gebruik de upgradeworkflow, review versie, checksums en changelog en voer plan/test uit.
6. Behandel onverwachte checksum- of signingwijzigingen als supply-chainbevinding; controleer herkomst voordat je de lockfile accepteert.

## Lockfile en modules

De provider lockfile volgt providers, maar niet remote moduleversieselecties. Kies voor modules een expliciete bron en versieconstraint of referentie passend bij de repositoryprocedure, en review wijzigingen aan modules als code.

> [!LET OP] Lockfilebeschikbaarheid en gedrag zijn afhankelijk van Terraform-versie; HashiCorp beschrijft de feature vanaf Terraform 0.14.

## Veelvoorkomende fouten

- `.terraform.lock.hcl` niet in versiebeheer opnemen.
- `terraform init -upgrade` routinematig draaien zonder providerreview.
- Aannemen dat het lockbestand ook modules, binaries of state beschermt.
- Een checksumwijziging accepteren zonder de providerbron en release te verifiëren.

## Controle achteraf

Providerbron, constraint, geselecteerde versie en checksums zijn reviewbaar, lockfile is versiebeheerd en upgrades hebben een gecontroleerd test- en planresultaat.

---
id: powershell-parallel-throttlelimiet
title: PowerShell-parallelwerk begrenzen met ThrottleLimit
category: automatisering
subcategory: PowerShell
description: Voer parallelle PowerShell-verwerking uit met een expliciete limiet en foutregistratie zodat externe systemen niet onbeheerst worden belast.
kind: procedure
platform: PowerShell 7 en later
difficulty: gemiddeld
tech: [PowerShell, parallel processing, throttling]
tags: [PowerShell, ForEach-Object, Parallel, ThrottleLimit, concurrency]
related: [powershell-pipeline-objects-select-where, powershell-remoting-invoke-command, powershell-foutafhandeling-try-catch, github-actions-concurrency-deployments]
status: official
source: Microsoft Learn - ForEach-Object | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/foreach-object?view=powershell-7.5 | official | 2026-12-01
---
## Wanneer paralleliseren

Parallelle verwerking kan onafhankelijke taken versnellen, maar verhoogt gelijktijdige verbindingen, CPU, geheugen en belasting voor API's, domeincontrollers of databasebackends. Gebruik het alleen wanneer volgorde niet vereist is en failures per item kunnen worden afgehandeld.

## Veilige werkwijze

1. Meet eerst de seriële uitvoering en bepaal waar de bottleneck zit.
2. Identificeer afhankelijkheden en bepaal of items veilig onafhankelijk kunnen draaien.
3. Begin met een kleine expliciete `-ThrottleLimit` passend bij de doelservice; de documentatie vermeldt een standaardwaarde, maar jouw grens moet op workload en platformlimieten zijn gebaseerd.
4. Gebruik waar nodig `-AsJob` alleen als je ook jobaantal, resultaten en lifecycle beheert; throttle limit geldt per parallelle `ForEach-Object`-instantie en is geen globale limiet voor alle jobs.
5. Verwerk success/failure per item, registreer duur en retry-redenen en gebruik bounded retries.
6. Test bij een beperkt aantal hosts/items en monitor targetlatency, throttling, timeouts en incomplete output.

Voorbeeldpatroon voor een testdataset:

```powershell safe
1..5 | ForEach-Object -Parallel {
    "Item $_ verwerkt"
} -ThrottleLimit 2
```

Dit voorbeeld schrijft alleen console-uitvoer. Vervang de body pas door echte beheeracties nadat je thread-/runspacegedrag, gedeelde variabelen, credentials en foutafhandeling hebt ontworpen.

## Fout- en retrygedrag

Een falend item mag niet stil uit de resultaten verdwijnen. Koppel output aan input-ID, leg exception en status vast zonder secretwaarden en laat de totale jobstatus aangeven of gedeeltelijke fouten bestaan. Een retry kan ongewenste dubbele wijzigingen veroorzaken als de bewerking niet idempotent is.

> [!LET OP] `ForEach-Object -Parallel` is beschikbaar vanaf PowerShell 7.0. Windows PowerShell 5.1 ondersteunt dit patroon niet.

## Veelvoorkomende fouten

- Een hoge throttlewaarde instellen zonder capaciteit van de target te kennen.
- Aannemen dat throttle één limiet over meerdere jobs of scripts is.
- Variabelen of sessies tussen parallelle runspaces delen zonder gedrag te controleren.
- Een hele batch opnieuw uitvoeren terwijl slechts enkele items faalden.

## Controle achteraf

Parallelisme heeft een expliciete limiet, fouten zijn aan individuele items gekoppeld en targetservice en output blijven gezond onder representatieve belasting.

---
id: python-logging-rotatie-en-redactie
title: Python-logbestanden begrenzen en gevoelige waarden redigeren
category: automatisering
subcategory: Python
description: Houd Python-logbestanden beheersbaar en bruikbaar door rotatie, duidelijke context en redactie van secrets en persoonsgegevens te ontwerpen.
kind: procedure
platform: Python
difficulty: gemiddeld
tech: [Python, logging, operations]
tags: [Python logging, logrotatie, RotatingFileHandler, secrets, persoonsgegevens]
related: [python-systeembeheer, powershell-logging-transcript-functies, logbeheer-siem-concept, centrale-logbron-onboarding-validatie]
status: official
source: Python Documentation - Logging Cookbook | https://docs.python.org/3/howto/logging-cookbook.html | official | 2026-12-01
---
## Ontwerp

Een beheerscript moet kunnen uitleggen wat het deed, voor welke resource en met welk resultaat. Tegelijk mogen logs niet onbeperkt groeien of credentials bevatten. Kies logbestemming, retentie, toegang en rotatie als onderdeel van deployment; laat centrale logforwarding niet botsen met lokale bestandsrotatie.

## Procedure

1. Gebruik de standaard `logging`-module in plaats van losse `print`-regels voor operationele gebeurtenissen.
2. Kies logniveaus die onderscheid maken tussen diagnose en fout; vermijd volledige request/response payloads als die persoonsgegevens of tokens kunnen bevatten.
3. Voeg context toe die helpt te correleren, zoals run-ID, resource-ID en stap, maar gebruik geen wachtwoorden of private keys.
4. Gebruik een passende handler. Python documenteert `RotatingFileHandler` voor rotatie op bestandsgrootte met een aantal backups; andere handlers passen bij andere deploymentmodellen.
5. Stem `maxBytes` en `backupCount` af op volume, retentie en beschikbare opslag. Controleer permissies en wie de logs kan lezen.
6. Test rotatie, schijfvol gedrag, procesrestart en centrale ingestie in de daadwerkelijke omgeving.
7. Leg redactie en retentie vast; valideer periodiek dat logs niet onverwacht gevoelige gegevens bevatten.

## Operationele aandachtspunten

Als meerdere processen naar hetzelfde bestand schrijven, controleer de loggingdocumentatie en kies een ondersteunde aggregatie- of centralisatieoplossing. Neem niet aan dat een standaard file handler veilig multi-process roteren coördineert. Logformaten en tijdzones moeten overeenkomen met de centrale loggingstrategie.

> [!WAARSCHUWING] Logs kunnen toegangstokens, persoonsgegevens of query-inhoud bevatten. Beperk inhoud en toegang vóórdat logs naar CI of een SIEM worden verzonden.

## Veelvoorkomende fouten

- Rotatie instellen zonder retentie of maximaal opslaggebruik te bepalen.
- Een logbestand lokaal beschermen maar onbeperkte kopieën in CI bewaren.
- Secrets in exception context of URL queryparameters loggen.
- Meerdere processen dezelfde file laten roteren zonder concurrencygedrag te valideren.

## Controle achteraf

Logs zijn bruikbaar voor diagnose, gevoelige waarden zijn gemaskeerd, rotatie en opslaglimiet zijn getest en toegangs- en bewaarbeleid zijn duidelijk.

---
id: linux-systemd-coredump-onderzoek
title: Linux-core dumps verzamelen en veilig onderzoeken
category: linux
subcategory: Procesdiagnose en logging
description: Gebruik systemd-coredump metadata om een procescrash te onderzoeken en behandel core-dumpinhoud als potentieel gevoelige data.
kind: troubleshooting
platform: Linux met systemd-coredump
difficulty: gevorderd
tech: [Linux, systemd-coredump, coredumpctl]
tags: [core dump, coredumpctl, crash, debugging, privacy]
related: [linux-processen-ps-top-kill, linux-systemctl-journalctl, linux-troubleshooting-logs, bewijs-veiligstellen-forensisch]
status: official
source: systemd manual - coredumpctl | https://www.freedesktop.org/software/systemd/man/latest/coredumpctl.html | official | 2026-12-01
source: systemd manual - systemd-coredump | https://www.freedesktop.org/software/systemd/man/latest/systemd-coredump.html | official | 2026-12-01
---
## Eerst metadata bekijken

Core dumps kunnen geheugeninhoud van het proces bevatten, waaronder gebruikersdata, tokens of andere secrets. Beperk toegang en bewaar ze niet langer dan incident-, support- of retentiebeleid vereist.

```bash safe
coredumpctl list
coredumpctl info
```

Controleer executable, PID, user, timestamp, signaal, dumpstatus en of de core nog toegankelijk is. Een ontbrekende dump kan zijn verwijderd, niet opgeslagen of afgekapt; metadata alleen bewijst dus niet dat er een volledig dumpbestand is.

## Diagnosepad

1. Correleer crashmoment met applicatielogs, deployment, resourcegebruik en kernelmeldingen.
2. Bevestig binaryversie, symbolen/debuginformatie, package-eigenaar en reproduceerbaarheid.
3. Laat applicatie- of platformeigenaar bepalen of dumpinhoud nodig is voor debug of forensisch onderzoek.
4. Exporteer of debug de dump alleen in een afgeschermde omgeving met passende toegangsrechten. Gebruik debugger en argumenten zoals systemd documenteert.
5. Beperk kopieën, encryptie en retentie; registreer wie de dump heeft bekeken of overgedragen.
6. Bij herhaalde crashes: vergelijk stack, tijdlijn en resourcecondities en verzamel reproduceerbare bewijsstukken zonder gevoelige memorydata breed te delen.

## Beheer van opslag

systemd-coredump kent configuratie voor opslag, maximale verwerking en retentie. Controleer de effectieve lokale configuratie en beschikbare opslag voordat je wijzigingen toepast. Schakel core-dumps niet algemeen uit voordat je diagnostiek- en incidentbehoefte hebt beoordeeld.

> [!WAARSCHUWING] Een core dump is een momentopname van procesgeheugen. Behandel die als gevoelige productiegegevens en gebruik geen openbare bugtracker of chat voor ruwe dumps.

## Veelvoorkomende fouten

- Alleen de crashsignaalnaam bekijken en applicatielogs negeren.
- Een dump als ongevaarlijk beschouwen omdat het geen configuratiebestand is.
- Dump verwijderen voordat incidentonderzoek of support de inhoud heeft beoordeeld.
- `coredumpctl debug` gebruiken op een productiehost zonder te bepalen waar de debugger wordt gestart.

## Controle achteraf

Crashcontext is aan logs en binary gekoppeld, dumpdata is beschermd, herstel-/debugactie heeft eigenaar en retentie van gevoelige dumps is gecontroleerd.

---
id: linux-luks-keyslot-rotatie
title: LUKS-keyslots gecontroleerd beheren en vervangen
category: linux
subcategory: Schijfversleuteling
description: Beheer LUKS-keyslots met een inventaris, geteste hersteltoegang en een gecontroleerde volgorde voor toevoegen en intrekken van credentials.
kind: procedure
platform: Linux met cryptsetup/LUKS
difficulty: gevorderd
tech: [Linux, LUKS, cryptsetup]
tags: [LUKS, keyslot, cryptsetup, disk encryption, recovery key]
related: [linux-mount-fstab, cryptografische-sleutels-levenscyclus, linux-schijfbeheer-lsblk-df-du, backup-testen-hersteltest-draaiboek]
status: general
source: cryptsetup documentation - cryptsetup FAQ | https://gitlab.com/cryptsetup/cryptsetup/-/wikis/FrequentlyAskedQuestions | official | 2026-12-01
source: Linux man-pages - cryptsetup(8) | https://man7.org/linux/man-pages/man8/cryptsetup.8.html | official | 2026-12-01
---
## Keyslot versus volume key

Een LUKS-keyslot bevat credentialmateriaal dat toegang tot de volume key mogelijk maakt; het is niet hetzelfde als de versleutelde data of een back-up daarvan. Het verwijderen van een slot kan een beheerder buitensluiten als geen andere werkende credential beschikbaar is. LUKS-versie, headerstatus, keyslotconfiguratie en cryptsetup-versie beïnvloeden de juiste procedure.

## Voorbereiden

1. Identificeer exact block device, filesystem, host, LUKS-type en eigenaar. Gebruik stabiele device-identiteit en assetregistratie.
2. Controleer changegoedkeuring, retentie en herstelimpact. Leg vast wie geautoriseerd is om credentials te wijzigen.
3. Bevestig dat ten minste één andere bevoegde credential daadwerkelijk werkt en dat header-/metadataherstel volgens lokaal beleid beschikbaar is.
4. Plan onderhoudsvenster en consoletoegang; controleer dat boot- of mountconfiguratie na wijziging de juiste credential gebruikt.

## Wijzigingsvolgorde

Voer de wijziging uit met de officiële `cryptsetup`-procedure passend bij de geïnstalleerde versie. Voeg eerst de nieuwe credential/keyslot toe, valideer ontgrendeling in een gecontroleerde test waar mogelijk en verwijder pas daarna een oude credential die niet langer vertrouwd is. Houd de credential buiten tickets, shellgeschiedenis, logs en onbeveiligde bestanden.

Controleer na iedere stap status en keyslotinformatie read-only. Bij onverwachte output, foutmelding of verkeerde device-identiteit: stop en voer geen verdere slotmutatie uit. Escaleer naar Linux/storage-eigenaar.

## Compromis of vertrek

Beoordeel of het intrekken van één keyslot volstaat of dat er risico bestaat op blootstelling van header/back-up, hostkeybestand of recovery secret. Werk boot automation, break-glass toegang en escrowregistratie gecontroleerd bij. Test volledige reboot/mount op een representatieve herstelroute.

> [!GEVAAR] `luksKillSlot` of een vergelijkbare slotverwijderactie kan data permanent ontoegankelijk maken als je de verkeerde slot of device kiest. Dit artikel geeft bewust geen generiek muterend commando.

## Veelvoorkomende fouten

- Eerst de oude credential verwijderen en pas daarna de nieuwe testen.
- Een keyslotnummer uit een andere host of verouderde notitie gebruiken.
- LUKS-headerback-up onbeveiligd bewaren.
- Aannemen dat encrypted volume vanzelf kan worden ontsloten na een reboot.

## Controle achteraf

De juiste volume-identiteit is bevestigd, een bevoegde credential is getest, ongewenste toegang is ingetrokken, boot/herstel werkt en header- en credentialregistratie zijn veilig bijgewerkt.

---
id: linux-ext-filesystem-fouten-fsck-herstel
title: Filesystemfouten beoordelen vóór een fsck-herstelactie
category: linux
subcategory: Opslag en bestanden
description: Koppel filesystemmeldingen aan het juiste device en bereid een veilige fsck-controle voor zonder een gemount filesystem blind te repareren.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, filesystem, fsck]
tags: [fsck, filesystem corruption, ext4, storage, herstel]
related: [linux-schijfbeheer-lsblk-df-du, linux-mount-fstab, linux-diagnosepad-disk-full, linux-boot-rescue-fstab-herstel]
status: general
source: Linux man-pages - fsck(8) | https://man7.org/linux/man-pages/man8/fsck.8.html | official | 2026-12-01
---
## Symptomen en risico

Kernel- of filesystemmeldingen kunnen wijzen op I/O-problemen, onverwachte shutdown, storagefouten of metadata-inconsistentie. `fsck` is een front-end; het concrete checkerprogramma en herstelgedrag verschillen per filesystem. Controleer altijd de specifieke filesystemdocumentatie.

## Voorbereiding

1. Leg foutmelding, tijdstip, device, mountpoint, filesystemtype en recente storage-/kernelwijzigingen vast.
2. Controleer hardware- of hypervisor-events en device health voordat je filesystemreparatie start.
3. Identificeer het juiste device met mount- en block-device-inventaris; gebruik geen veranderlijke deviceletter zonder bevestiging.
4. Bevestig back-upstatus en impact van downtime. Maak waar passend een storagekopie of back-up volgens herstelbeleid.
5. Plan onderhoudsvenster en console-/rescue-toegang. Bepaal of het filesystem veilig unmounted kan worden.

## Herstel voorbereiden

Een filesystemchecker mag niet blind op een gemount filesystem worden uitgevoerd. De manpage beschrijft dat `fsck -M` gemounte filesystems overslaat wanneer samen met `-A` gebruikt, maar dit is geen algemene garantie voor iedere checker of reparatiemodus. Volg de instructies voor het precieze filesystem en de distributie.

Als herstel noodzakelijk is, stop afhankelijke services gecontroleerd, unmount het juiste volume volgens lokale procedure en voer de passende checker alleen uit met expliciete goedkeuring. Beoordeel voorgestelde reparaties, leg uitkomst vast en mount pas na succesvolle controle terug. Controleer daarna data en applicatiefunctionaliteit.

## Stopcriteria

Stop bij onbekend device, actieve schrijvers, I/O errors die blijven oplopen, vermoeden van fysieke diskfailure, versleuteld volume zonder getest herstelpad of kritieke gegevens zonder bruikbare back-up. Repareer niet door herhaaldelijk force flags toe te voegen.

> [!GEVAAR] Een filesystemreparatie kan directory- of bestandsmetadata wijzigen en data verplaatsen of verliezen. Gebruik geen generieke `fsck -y`-aanpak voor een productievolume.

## Veelvoorkomende fouten

- `fsck` uitvoeren op de root of een gemount bestandssysteem vanuit de normale runtime.
- Het checkerprogramma voor ext4 aannemen bij XFS, Btrfs of andere filesystems.
- Hardwarefouten negeren en dezelfde reparatie herhalen.
- Reparatie starten zonder goede backup- of snapshotbeoordeling.

## Controle achteraf

De oorzaak is beoordeeld, juiste filesystemchecker is offline volgens lokale handleiding toegepast, herstelresultaat is vastgelegd en applicatie- en back-upstatus zijn gecontroleerd.

---
id: linux-apparmor-profiel-denial-diagnose
title: AppArmor-profielweigeringen onderzoeken zonder beleid te verzwakken
category: linux
subcategory: Mandatory Access Control
description: Onderzoek AppArmor-denialmeldingen, koppel ze aan een proces en pas profielen alleen aan voor bewezen legitieme toegang.
kind: troubleshooting
platform: Linux met AppArmor
difficulty: gevorderd
tech: [Linux, AppArmor, MAC]
tags: [AppArmor, denial, profile, audit, security]
related: [linux-apparmor-selinux-basis, linux-selinux-avc-diagnosepad, linux-auditd-beveiligingslogs, linux-systemd-service-sandboxing]
status: general
source: Ubuntu Server Guide - AppArmor | https://documentation.ubuntu.com/server/how-to/security/apparmor/ | official | 2026-12-01
---
## Denial beoordelen

AppArmor past profielgebaseerde Mandatory Access Control toe. Een denial kan een ontbrekende legitieme capability betekenen, maar ook tonen dat een proces een onverwachte resource probeerde te openen. Maak het profiel niet direct permissive of disable het niet voordat de oorzaak bekend is.

1. Leg tijd, executable, profiel, operatie, pad/object en service-impact vast uit de relevante kernel/auditlogs.
2. Bevestig dat het proces en pad bij de verwachte package- en serviceversie horen.
3. Correlleer met service-log, configuratiewijziging, gebruikersactie en deployment.
4. Herhaal de minimale legitieme workflow in testomgeving wanneer dat veilig kan en kijk of denial reproduceert.
5. Controleer of pad, symlink, runtime directory of package-update het gedrag veranderde.
6. Laat de profielbeheerder beoordelen of een beperkte regel nodig is; wijzig geen wildcardrechten als een specifiek pad volstaat.
7. Test profiel laden en complete applicatiefunctie met de wijziging, en controleer dat onverwachte toegang geblokkeerd blijft.

## Regels beheren

Gebruik distro- en package-eigen profielbeheer. Lokale overrides moeten versioned, reviewbaar en herkenbaar blijven. Houd rekening met automatische profielupdates en zorg dat een lokale wijziging niet ongemerkt verdwijnt.

> [!WAARSCHUWING] Een te ruime regel kan het veiligheidsdoel van AppArmor tenietdoen. Gebruik audit- of complain-informatie als diagnosehulp, niet als blijvende permissieve configuratie.

## Veelvoorkomende fouten

- Een denial als bewijs zien dat het profiel fout is zonder procescontext te controleren.
- Een volledig profiel in complain mode laten staan na troubleshoot.
- Paden met brede wildcards toestaan om één specifieke fout te verhelpen.
- Profiel wijzigen op productie zonder test van package-updates en serviceherstart.

## Controle achteraf

Denial is aan verwachte activiteit gekoppeld, profielwijziging is minimaal en gereviewd en zowel gewenste werking als blokkering van onverwachte toegang zijn getest.

---
id: sql-server-backup-encryptie-certificaatbeheer
title: SQL Server-back-upversleuteling en encryptorcertificaat herstelbaar beheren
category: applicaties-databases
subcategory: SQL Server
description: Beheer encryptorcertificaat en privésleutel voor SQL Server-back-ups zodat versleutelde backups ook op een andere instantie herstelbaar blijven.
kind: procedure
platform: Microsoft SQL Server
difficulty: gevorderd
tech: [SQL Server, backup encryption, certificates]
tags: [SQL Server, backup encryption, certificate, restore, sleutelbeheer]
related: [sql-backup-restore, backup-herstelprocedure, backup-testen-hersteltest-draaiboek, cryptografische-sleutels-levenscyclus]
status: official
source: Microsoft Learn - Backup encryption | https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/backup-encryption?view=sql-server-ver17 | official | 2026-12-01
source: Microsoft Learn - Back up a Database Master Key | https://learn.microsoft.com/en-us/sql/relational-databases/security/encryption/back-up-a-database-master-key?view=sql-server-ver17 | official | 2026-12-01
---
## Encryptor is onderdeel van herstelketen

Een versleutelde SQL Server-back-up vereist bij restore de certificate of asymmetric key waarmee die backup is versleuteld. Als de sleutel niet beschikbaar is, kan het backupbestand onbruikbaar zijn. Bewaar encryptor en private key beschermd en gescheiden van het backupbestand volgens sleutel- en DR-beleid.

## Beheerprocedure

1. Leg database, backupjobs, encryptiealgoritme, encryptoridentiteit, thumbprint, owners en restore-instanties vast.
2. Bevestig dat certificate/private key backup beschikbaar is op een beveiligde, toegankelijke herstelroute; beperk toegang.
3. Neem encryptorbeheer op in offsite/DR-plannen en zorg dat credentials en wachtwoorden niet bij het backupbestand zelf worden opgeslagen.
4. Test periodiek restore op een geïsoleerde andere instance met alleen de materialen die in een echt herstel beschikbaar zouden zijn.
5. Documenteer het herstelresultaat en de gebruikte encryptoridentiteit zonder secrets of private keys in tickets te plakken.
6. Plan certificatevervanging zorgvuldig; bewaak welke historische backupsets nog de oude encryptor nodig hebben.

## Bij verlies of compromis

Als een encryptor verloren is en geen bruikbare beveiligde kopie bestaat, escaleer direct naar DBA, security en continuïteitsverantwoordelijke; verlies van restoremogelijkheid kan permanent zijn. Bij compromis: beoordeel blootstelling, trek toegang gecontroleerd in en plan nieuwe encryptie voor toekomstige back-ups. Historische backups blijven afhankelijk van hun oorspronkelijke encryptor.

> [!GEVAAR] Verwijder of wijzig de encryptor niet voordat alle backupretentie- en restoreverplichtingen zijn getest. Een verlopen certificaat kan anders herstel van oudere backups blokkeren.

## Veelvoorkomende fouten

- Alleen de databaseback-up bewaren maar niet het encryptorcertificaat met private key.
- Encryptor en backup op dezelfde failure domain bewaren.
- Een hersteltest uitvoeren op dezelfde instantie zonder de DR-route te valideren.
- Een certificaat vernieuwen en aannemen dat historische backups automatisch de nieuwe fingerprint gebruiken.

## Controle achteraf

Backupbestanden en encryptor zijn op gescheiden beveiligde locaties beschikbaar, restore op alternatieve instance is getest en rotatiebeleid houdt rekening met historische sets.

---
id: postgresql-replication-slot-wal-retentie
title: PostgreSQL-replication slots bewaken op WAL-retentie en risico
category: applicaties-databases
subcategory: PostgreSQL
description: Identificeer actieve en inactieve replication slots die WAL vasthouden en beoordeel schijf- en consumerimpact voordat instellingen wijzigen.
kind: troubleshooting
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, replication slots, WAL]
tags: [PostgreSQL, replication slot, WAL retention, restart_lsn, disk pressure]
related: [postgresql-replicatielag-monitoren, postgresql-wal-archivering-healthcheck, database-replicatie-ha-concept, linux-schijfbeheer-lsblk-df-du]
status: official
source: PostgreSQL Documentation - Replication Configuration | https://www.postgresql.org/docs/current/runtime-config-replication.html | official | 2026-12-01
source: PostgreSQL Documentation - pg_replication_slots | https://www.postgresql.org/docs/current/view-pg-replication-slots.html | official | 2026-12-01
---
## Waarom slots ruimte vasthouden

Replication slots kunnen WAL-bestanden bewaren die een replica of logical decoding consumer nog nodig heeft. Een inactieve of achterlopende consumer kan daardoor de `pg_wal`-opslag laten groeien. Een slot verwijderen kan de consumer onbruikbaar maken als benodigde WAL vervolgens wordt verwijderd.

## Status inspecteren

```sql safe
SELECT slot_name, slot_type, active, restart_lsn, confirmed_flush_lsn,
       wal_status, safe_wal_size, inactive_since
FROM pg_replication_slots
ORDER BY active, slot_name;
```

Beschikbaarheid van kolommen verschilt per PostgreSQL-versie; gebruik de documentatie voor de serverversie en pas query aan als een veld ontbreekt. Combineer de resultaten met filesystemgebruik, huidige WAL-positie, replica-/consumerstatus en logs.

## Diagnose en opvolging

1. Identificeer slot-eigenaar, toepassing, consumer, type en beoogde retentie.
2. Controleer of de consumer actief is en voortgang boekt; bepaal of dit fysieke replicatie, logical decoding of een externe subscriber is.
3. Meet herhaaldelijk `restart_lsn` en WAL-directorygroei; één snapshot zegt niet hoe snel het volume volloopt.
4. Beoordeel beschikbare opslag en service-impact; stel incidenturgentie vast vóór het volume vol raakt.
5. Herstel consumer/netwerk/credentials of schaal opslag via de passende changeprocedure.
6. Verwijder een slot alleen wanneer eigenaar bevestigt dat consumer is beëindigd en herstelimpact bekend is.
7. Beoordeel in de juiste versie of slotretentielimieten passen bij RPO/replicatieherstel; configuratiewijzigingen kunnen WAL-behoud en consumerherstel beïnvloeden.

## Stopcriteria

Escalatie is nodig bij onbekende slot-eigenaar, snel oplopend WAL, onbruikbare slotstatus of een primaire host met bijna volle opslag. Verwijder geen slot om alleen ruimte terug te winnen voordat herstelbaarheid is beoordeeld.

> [!GEVAAR] Het verwijderen of ongeldig maken van een slot kan vereiste WAL-voortgang verliezen en een replica of decoder dwingen opnieuw te synchroniseren.

## Controle achteraf

Elke slot heeft een eigenaar en purpose, consumer boekt voortgang of is gecontroleerd beëindigd, WAL-retentie is binnen capaciteit en alerts waarschuwen vóór opslaguitputting.

---
id: mongodb-mongodump-consistent-backup
title: MongoDB replica set back-uppen met gecontroleerde consistentie
category: applicaties-databases
subcategory: MongoDB
description: Maak met MongoDB Database Tools een replica set dump met passende oplogstrategie en valideer herstel los van productie.
kind: procedure
platform: MongoDB Database Tools
difficulty: gevorderd
tech: [MongoDB, mongodump, mongorestore, oplog]
tags: [MongoDB, mongodump, backup, oplog, replica set, restore]
related: [nosql-redis-mongodb-concepten, mongodb-replica-set-status-diagnose, backup-testen-hersteltest-draaiboek, sql-backup-restore]
status: official
source: MongoDB Database Tools - mongodump | https://www.mongodb.com/docs/database-tools/mongodump/ | official | 2026-12-01
source: MongoDB Manual - Back Up and Restore with MongoDB Tools | https://www.mongodb.com/docs/manual/tutorial/backup-and-restore-tools/ | official | 2026-12-01
---
## Consistentie begrijpen

Een dump van een draaiende MongoDB replica set kan wijzigingen tegenkomen terwijl zij wordt gemaakt. MongoDB Database Tools documenteert `mongodump --oplog` om oplogentries tijdens de dump mee te nemen zodat herstel een momentopname kan representeren. Dit vereist een geschikte replica set dump en heeft beperkingen; sharded clusters, DDL, cross-shard transactions en balanceractiviteit vragen specifieke aandacht.

## Procedure

1. Leg cluster, replica set/shardtopologie, databasegrootte, gewenste RPO/RTO en benodigde users/roles vast.
2. Kies een dumpstrategie die bij de topologie past; valideer of applicatie writes of DDL tijdelijk moeten worden beperkt.
3. Bescherm connection credentials met een goedgekeurde secretbron; zet geen wachtwoorden in shellgeschiedenis, processlijsten of logs.
4. Gebruik Database Tools-versie passend bij de MongoDB server en documenteer versie en parameters.
5. Bewaar dump en eventuele oplogdata beveiligd, controleer volledigheid, bestandsgrootte en exitstatus.
6. Voer een restore uit in een geïsoleerde omgeving met gedocumenteerde herstelprocedure; controleer collections, indexes, users en applicatiegedrag.
7. Leg backupvenster, clusterpositie, retentie, encryptie en testresultaat vast.

## Beperkingen en herstel

Zonder oplog kan een dump tijdens writes geen enkel consistent tijdstip representeren. `--oplog` kan falen wanneer bepaalde writes/DDL plaatsvinden, en is niet geschikt voor elke gefilterde of sharded dump. Volg actuele MongoDB-documentatie en gebruik voor managed services de providerbackupfunctie waar Database Tools niet de passende optie is.

> [!WAARSCHUWING] Een geslaagde `mongodump` is geen bewijs dat restore slaagt. Verifieer herstel en consistentie met de echte topologie en houd dumpbestanden vertrouwelijk.

## Veelvoorkomende fouten

- `--oplog` gebruiken bij een gefilterde dump waarvoor deze combinatie niet is toegestaan.
- Sharded writes/DDL/balancer niet controleren tijdens de dump.
- Alleen een secondary gebruiken zonder replica lag en read consistency te beoordelen.
- Connection string met geheimen opnemen in operationele logs.

## Controle achteraf

Dump is topologieconform, oplogstrategie en beperkingen zijn vastgelegd, backup is veilig opgeslagen en restoretest bevestigt data- en applicatieherstel.

---
id: mysql-innodb-deadlock-diagnose
title: MySQL InnoDB-deadlocks analyseren en transacties robuuster maken
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Bekijk InnoDB-deadlockdetails en identificeer transactievolgorde, locks en indexen voordat je retries of querywijzigingen invoert.
kind: troubleshooting
platform: MySQL 8.0
difficulty: gevorderd
tech: [MySQL, InnoDB, transactions]
tags: [MySQL, InnoDB, deadlock, SHOW ENGINE INNODB STATUS, retry]
related: [mysql-mariadb-installatie-beheer-cli, sql-transacties-indexen, sql-server-deadlock-graph-analyseren, database-connection-pool-uitputting-diagnose]
status: official
source: MySQL 8.0 Reference Manual - Deadlocks in InnoDB | https://dev.mysql.com/doc/refman/8.0/en/innodb-deadlocks.html | official | 2026-12-01
source: MySQL 8.0 Reference Manual - How to Minimize and Handle Deadlocks | https://dev.mysql.com/doc/refman/8.0/en/innodb-deadlocks-handling.html | official | 2026-12-01
---
## Deadlockcontext

InnoDB detecteert deadlocks en rolt bij ingeschakelde detectie één transactie terug als victim. De applicatie moet rekening houden met die rollback en alleen veilig herhaalbare transacties opnieuw uitvoeren. Deadlocks kunnen ontstaan door meerdere lockende indexrecords, ook wanneer statements weinig rijen lijken te raken.

## Informatie verzamelen

```sql safe
SHOW ENGINE INNODB STATUS;
```

Bekijk onder de output de meest recente deadlocksectie. Let op statement, transacties, locktype, index/resource en welke transactie victim werd. Dit toont de laatste deadlock; bij veel gebeurtenissen kan aanvullende logging nodig zijn. Behandel query- en parameterinhoud als potentieel gevoelig.

## Analyse en maatregelen

1. Leg fouttijd, applicatieversie, database/instance, affected endpoint en retrygedrag vast.
2. Vergelijk deadlockinformatie met applicatie- en databasebelasting en identificeer de betrokken codepaden.
3. Controleer of transacties dezelfde tabellen of rijen in verschillende volgorde benaderen.
4. Beoordeel transactieduur, batchgrootte, indexen bij locking reads/updates en onnodige locks.
5. Maak waar mogelijk de toegangvolgorde consistent en transacties korter; test onder concurrerende workload.
6. Voeg retry alleen toe met begrensde pogingen, backoff en garantie dat gedeeltelijke side effects niet dubbel plaatsvinden.
7. Zet tijdelijke deadlock logging na diagnose terug volgens beleid; behandel error logs als gevoelige data.

## Veelvoorkomende fouten

- Deadlock en lock wait timeout als identieke fout behandelen.
- Retry toevoegen aan een niet-idempotente businessactie.
- `LOCK TABLES` invoeren als eerste oplossing en daarmee concurrency sterk beperken.
- De meest recente deadlock gebruiken als volledige historie.

> [!LET OP] `SHOW ENGINE INNODB STATUS` toont de meest recente deadlock. Voor herhaalde incidenten zijn eventlogs of gecontroleerde uitgebreide logging nodig.

## Controle achteraf

Deadlockpatroon en victim zijn begrepen, structurele aanpassing is getest, retrybeleid is veilig en frequentie en gebruikersimpact zijn gemonitord.
