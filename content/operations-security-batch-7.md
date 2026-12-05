---
id: bitlocker-herstelkeys-toegang-review
title: BitLocker-herstelkeys veilig opslaan, opvragen en controleren
category: security
subcategory: Endpointbeveiliging
description: Richt opslag en beperkte toegang tot BitLocker-herstelkeys in en behandel een verzoek om een key als gevoelige toegangsactie.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [BitLocker, Microsoft Entra ID, recovery keys]
tags: [BitLocker, recovery key, escrow, herstel, toegangscontrole]
related: [wachtwoordbeleid-laps, windows-security-event-ids-4624-4625, mfa-authenticator-herstel-identiteitscontrole, backup-testen-hersteltest-draaiboek]
status: general
source: Microsoft Learn - BitLocker recovery process | https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-process | official | 2026-12-01
---
## Waarom herstelkeys gevoelig zijn

Een BitLocker-recovery key kan een versleutelde drive ontgrendelen. Behandel haar als een hooggevoelig geheim, met beperkte rollen, logging en een gecontroleerde gebruikersidentiteitscontrole. De opslaglocatie kan Microsoft Entra ID, AD DS, USB of een ander goedgekeurd beheerproces zijn; volg de inrichting van de organisatie.

## Beheer en periodieke review

1. **Bepaal opslagbeleid.** Leg vast waar keys voor verschillende deviceklassen moeten worden opgeslagen en wie toegang krijgt.
2. **Controleer escrowdekking.** Vergelijk beheerde BitLocker-devices met aanwezigheid van recoverymateriaal volgens het endpointbeleid.
3. **Beperk key-lezers.** Review rollen en delegaties periodiek; geef helpdesktoegang alleen waar nodig en houd uitlezing controleerbaar.
4. **Test herstelroute.** Gebruik een gecontroleerde testdevice of oefenprocedure zodat beheer weet hoe identiteit, apparaat-ID en recovery key veilig gekoppeld worden.
5. **Behandel verzoeken als toegangsverlening.** Verifieer aanvrager en device volgens het goedgekeurde proces, beoordeel meldingen van verdachte recovery prompts en registreer reden en uitvoerder.
6. **Beperk verspreiding.** Deel de key alleen via een goedgekeurd afgeschermd kanaal en plaats haar nooit in tickets, chat, logs of screenshots.
7. **Onderzoek onverwacht gebruik.** Controleer oorzaak van recovery, firmware- of bootwijziging en relevante sign-ins/device-events; escaleer bij aanwijzingen voor tampering.

## Na uitlezing

Bevestig of het device weer normaal start en of herstel of rebuild nodig is. Een recovery-event kan legitiem zijn, maar leg de aanleiding vast zodat terugkerende prompts, bootproblemen of ongeautoriseerde wijzigingen herkenbaar worden.

> [!WAARSCHUWING] Een recovery key is niet alleen helpdeskmetadata; zij geeft toegang tot data op het versleutelde volume. Stuur haar nooit naar een onbevestigd telefoonnummer of het account dat juist wordt hersteld.

## Veelvoorkomende fouten

- Keys in dezelfde ticket plaatsen als apparaatdetails en gebruikersinformatie.
- Alle helpdeskmedewerkers permanent toegang geven tot alle keys.
- Escrowaanwezigheid aannemen zonder device-inventaris te vergelijken.
- Een recovery prompt routinematig afhandelen zonder oorzaakonderzoek.

## Controle achteraf

Herstelkeys zijn aanwezig waar beleid dat vereist, uitlezen is beperkt en gelogd, verzoeken zijn geverifieerd en recovery-events hebben een verklaarde oorzaak.

---
id: entra-app-credentials-verval-rotatie
title: Microsoft Entra-appcredentials vóór verloop inventariseren en roteren
category: security
subcategory: Identiteit en toegang
description: Vind certificaten en secrets van applicatieregistraties die verlopen, migreer consumers naar een vervanger en trek oude credentials na validatie in.
kind: procedure
platform: Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, application identity, credentials]
tags: [Entra, app registration, client secret, certificate, credential expiry, rotatie]
related: [entra-enterprise-app-permissies-beoordelen, gelekte-api-sleutel-incidentprocedure, serviceaccounts-eigenaarschap-levenscyclus, tls-certificaatverlenging-levenscyclus]
status: official
source: Microsoft Learn - Recommendation to renew expiring application credentials | https://learn.microsoft.com/en-us/entra/identity/monitoring-health/recommendation-renew-expiring-application-credential | official | 2026-12-01
source: Microsoft Learn - Usage and insights report | https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-usage-insights-report | official | 2026-12-01
---
## Inventarisatie

Een applicatiecredential bewijst de identiteit van een workload. Een verlopen secret of certificaat kan integraties onderbreken; een ongebruikt maar actief geheim kan tegelijk onnodig risico geven. Leg per appregistratie eigenaar, consumers, credentialtype, key ID/thumbprint, vervaldatum, rechten, omgeving en rotatieprocedure vast.

Gebruik Entra-aanbevelingen, usage insights of de goedgekeurde Graph-rapportage om credentials te vinden. De zichtbaarheid en beschikbare aanbevelingen kunnen licentie- en tenantinstellingen vereisen. Vergelijk met de servicecatalogus; verwijder geen credential alleen omdat geen recent gebruik is getoond.

## Rotatieprocedure

1. Identificeer appregistratie, enterprise app/service principal, eigenaar, consumers en aangemelde toepassingen.
2. Bevestig type, verloopdatum en rechten van de huidige credential.
3. Maak of registreer vervangende credential via de goedgekeurde Entra-procedure en bewaar private secretwaarde alleen in de consumer en secrets vault.
4. Migreer consumers gecontroleerd; behoud alleen de minimaal noodzakelijke overlap en leg einddatum vast.
5. Valideer authenticatie via applicatiegedrag en sign-in/auditlogs; controleer dat de nieuwe key ID of thumbprint wordt gebruikt.
6. Trek oude credential in nadat alle consumers succesvol zijn gemigreerd.
7. Werk eigenaar, vervaldatum, monitoring en opvolgdatum bij.

## Ongebruikte credentials

Beoordeel activiteit, deploymentcycli en uitgeschakelde consumers voordat je opruimt. Gebruik de eigenaar en logs om afhankelijkheden te bevestigen. Als credential is verlopen of onverwacht gebruikt, volg incident- en serviceherstelprocedure en onderzoek mogelijk misbruik.

> [!LET OP] De aangehaalde aanbeveling en rapportage zijn Entra-functionaliteit. Beschikbaarheid kan afhangen van tenantlicenties en rolrechten; gebruik anders een goedgekeurd inventarisatieproces.

## Veelvoorkomende fouten

- Nieuwe secret maken maar vergeten de workloadconfiguratie bij te werken.
- Oude credential intrekken vóór validatie van alle consumers.
- Secretwaarde in een deploymentticket opslaan.
- Geen eigenaar of vervaldatum voor de vervanger registreren.

## Controle achteraf

Alle actieve appcredentials hebben eigenaar en vervalmonitoring, consumers gebruiken de gevalideerde vervanger en oude credentials zijn ingetrokken.

---
id: exchange-mailbox-forwarding-rule-audit
title: Externe mailboxforwarding en verdachte inboxregels onderzoeken
category: security
subcategory: E-mailbeveiliging en incidentrespons
description: Onderzoek onverwachte forwarding of inboxregels op een mailbox en bepaal of sprake is van gebruikersinstelling, beheerwijziging of accountcompromis.
kind: troubleshooting
platform: Exchange Online
difficulty: gemiddeld
tech: [Exchange Online, Microsoft Purview audit, mailbox rules]
tags: [mailbox forwarding, inbox rule, Exchange Online, audit log, account compromise]
related: [phishingincident-procedure, gecompromitteerd-account-afhandelen, emailbeveiliging-spf-dkim-dmarc, security-siem-alert-triage-beslislog]
status: official
source: Microsoft Learn - Identify who modified mailbox rules | https://learn.microsoft.com/en-us/purview/audit-log-identify-mailbox-rules | official | 2026-12-01
---
## Waarom onderzoeken

Een kwaadwillende inboxregel kan berichten verbergen, verwijderen of doorsturen. Externe forwarding kan ook legitiem zijn, dus bepaal wie de regel maakte, wanneer, welk bereik zij heeft en of de gebruiker de wijziging herkent.

## Onderzoek

1. Bevestig mailbox, melder, ontdekkingstijd, betrokken periode en wat er aan berichten ontbreekt of extern is doorgestuurd.
2. Leg huidige inboxregels en mailboxforwarding read-only vast via Exchange beheerconsole of ondersteunde PowerShell-procedure.
3. Zoek Purview auditlogs naar create/update/delete-events en koppel actor, tijd en client/context.
4. Beoordeel sign-ins, MFA-activiteiten, risky sign-in signalen, OAuth-toegang en andere regels rond dezelfde periode.
5. Vraag de accounteigenaar via een vertrouwd kanaal of de wijziging verwacht was; beschouw ontkenning of onbereikbaarheid als escalatiesignaal.
6. Bij waarschijnlijk compromittering: volg het accountincidentproces, beëindig sessies of verwijder regels alleen met goedkeuring en behoud relevante auditinformatie.
7. Controleer na herstel dat forwarding niet elders is ingesteld en bewaak nieuwe regelwijzigingen.

## Impact beoordelen

Bepaal welke mailcategorieën en ontvangers geraakt kunnen zijn, hoe lang de regel actief was en of gevoelige gegevens zijn doorgestuurd. Betrek privacy/juridische rollen wanneer persoonsgegevens of vertrouwelijke informatie geraakt kunnen zijn.

> [!WAARSCHUWING] Verwijder een verdachte regel niet voordat configuratie en auditbewijs veilig zijn vastgelegd, tenzij directe containment nodig is volgens incidentprocedure.

## Veelvoorkomende fouten

- Alleen inboxregels controleren en mailbox-level forwarding missen.
- Een regel verwijderen maar niet onderzoeken wie haar maakte.
- Het wachtwoord wijzigen zonder sessies, MFA-registraties en andere forwardingroutes te controleren.
- Volledige berichtinhoud kopiëren naar een algemeen ticket.

## Controle achteraf

Regelgeschiedenis en actor zijn onderzocht, relevante accounttoegang is beoordeeld, ongeautoriseerde forwarding is gestopt en impact en opvolging zijn vastgelegd.

---
id: edge-browser-extensies-toelaten-review
title: Microsoft Edge-extensies gecontroleerd toelaten en periodiek reviewen
category: security
subcategory: Endpoint- en browserbeveiliging
description: Beheer browserextensies met een gedocumenteerde toelatingslijst, permissionreview, eigenaar en verwijderroute.
kind: procedure
platform: Microsoft Edge beheerd door organisatie
difficulty: gemiddeld
tech: [Microsoft Edge, browser extensions, endpoint management]
tags: [Edge, browser extension, allowlist, blocklist, permissions, browser security]
related: [hardening-checklist-windows-linux, softwarepakket-herkomst-integriteit-controleren, microsoft-defender-asr-regels-uitrol, security-threat-model-wijzigingsreview]
status: general
source: Microsoft Learn - Use group policies to manage Microsoft Edge extensions | https://learn.microsoft.com/en-us/deployedge/microsoft-edge-manage-extensions-policies | official | 2026-12-01
source: Microsoft Learn - ExtensionSettings policy reference | https://learn.microsoft.com/en-us/deployedge/microsoft-edge-browser-policies/extensionsettings | official | 2026-12-01
---
## Risico en beleid

Een browserextensie kan toegang krijgen tot bezochte websites, browsergegevens of lokale functies, afhankelijk van verleende permissions. Behandel een uitbreiding daarom als softwarecomponent met eigenaar, doel, herkomst, updates en exitplan.

## Toelatingsprocedure

1. Vraag een zakelijke eigenaar, gebruiksdoel, leverancier, store/updatebron en benodigde permissies op.
2. Controleer publisher, updatekanaal, privacyverklaring en of een gelijkwaardige goedgekeurde functie al beschikbaar is.
3. Beoordeel gevraagde browser- en sitepermissies tegen daadwerkelijk gebruik; scope site access zo beperkt als de beheermogelijkheden toestaan.
4. Test de extensie op een beperkte pilotgroep en controleer functionaliteit, browserperformance en eventuele datastromen.
5. Laat endpoint- of browserbeheer de extensie via goedgekeurde policy toelaten of blokkeren en communiceer impact aan gebruikers.
6. Leg extension ID, eigenaar, versie/updatebron, goedkeuringsdatum, reviewdatum en verwijdertrigger vast.
7. Review wijzigingen in publisher, permissions, privacy of ondersteuning en trek toelating in wanneer noodzaak vervalt.

## Microsoft Edge-beheer

Microsoft documenteert policy-opties zoals ExtensionInstallBlocklist en ExtensionInstallAllowlist en een gecombineerde ExtensionSettings-policy. De effectieve policy kan legacy-instellingen overschrijven; controleer de actuele policy precedence en beheermethode voordat je configuratie wijzigt.

> [!LET OP] Deze policy-informatie geldt voor Microsoft Edge. Andere browsers hebben eigen policyvelden en precedence; kopieer IDs of instellingen niet tussen browsers.

## Veelvoorkomende fouten

- Extensies toestaan op naam zonder publisher of extension-ID te valideren.
- Te brede site permissions accepteren omdat de extensie nuttig is.
- Een blokkeerpolicy invoeren zonder te beoordelen of die geïnstalleerde extensies uitschakelt en bedrijfsprocessen raakt.
- Geen reviewdatum instellen voor extensies die gevoelige data verwerken.

## Controle achteraf

Elke toegelaten extensie heeft eigenaar en onderbouwing, permissies passen bij functie, beleid is op pilot getest en ongebruikte/risicovolle extensies kunnen tijdig worden ingetrokken.

---
id: github-actions-third-party-actions-sha-pinnen
title: Derdepartijacties in GitHub Actions op volledige commit-SHA pinnen
category: automatisering
subcategory: CI/CD en supply chain
description: Veranker gebruikte GitHub Actions op een gecontroleerde volledige commit-SHA en beheer updates als reviewed dependencywijzigingen.
kind: procedure
platform: GitHub Actions
difficulty: gevorderd
tech: [GitHub Actions, Git, software supply chain]
tags: [GitHub Actions, third-party action, SHA pinning, supply chain, workflow security]
related: [ci-cd-github-actions-basis, github-actions-oidc-workload-authenticatie, github-actions-artifacts-retentie-beveiliging, softwarepakket-herkomst-integriteit-controleren]
status: official
source: GitHub Docs - Secure use reference | https://docs.github.com/en/actions/reference/security/secure-use | official | 2026-12-01
---
## Waarom pinnen

Een branch- of versiontag kan verplaatst worden. GitHub documenteert een volledige commit-SHA als immutable releaseverwijzing voor actions, zodat een workflow exact de code draait die is gereviewd. Dit elimineert niet elk risico: de gepinde commit zelf kan kwetsbaar zijn en action permissions blijven belangrijk.

## Inventaris en migratie

1. Zoek alle `uses:`-referenties in workflows en herbruikbare workflows.
2. Noteer eigenaar, repository, actionversie, huidige referentie, benodigde permissions en runner-context.
3. Selecteer de volledige commit-SHA uit de officiële actionrepository; controleer dat dit niet een fork of onbekende commit is.
4. Werk de referentie via reviewbare wijziging bij en voeg leesbare commentaar toe met upstreamversietag waar beleid dat toestaat.
5. Test workflowgedrag op een beperkte branch; controleer permissions, artifacts, deployment en error handling.
6. Beheer updates als dependency-upgrade: controleer changelog, security advisories, SHA en verschil, en wijzig de pin via pull request.
7. Overweeg repository/organisatiebeleid dat SHA-pinning vereist en monitor uitzonderingen.

## Beperk rechten

Een gepinde action draait met context en permissions van de workflow. Geef `GITHUB_TOKEN` minimale rechten, beperk secrets en voorkom onnodige privileged workflows op niet-vertrouwde pull requests. Pinnen is geen vervanging voor code- en permissionsreview.

> [!LET OP] Gebruik exact een volledige commit-SHA volgens GitHub policy; tags en korte SHA's zijn geen gelijkwaardige immutable pin.

## Veelvoorkomende fouten

- SHA kopiëren uit een blog of fork in plaats van de officiële actionbron.
- Pinnen maar de workflow `write`-rechten en secrets breed beschikbaar laten.
- Updates nooit reviewen waardoor kwetsbare actionversies permanent blijven staan.
- Een SHA als bewijs zien dat actioncode zelf veilig is.

## Controle achteraf

Workflowreferenties zijn volledig gepind en herleidbaar, permissions zijn minimaal en actionupdates volgen een reviewbaar patchproces.

---
id: ansible-lint-playbook-kwaliteit-check
title: Ansible-playbooks statisch controleren met ansible-lint
category: automatisering
subcategory: Ansible
description: Gebruik ansible-lint en syntaxvalidatie om veelvoorkomende fouten, verouderde patronen en inconsistenties vóór uitvoering te vinden.
kind: procedure
platform: Ansible en ansible-lint
difficulty: gemiddeld
tech: [Ansible, YAML, linting, CI]
tags: [ansible-lint, lint, playbook, syntax-check, CI]
related: [ansible-concept-playbook, ansible-check-diff-wijzigingen-valideren, ansible-inventory-variabelen-conflicten, git-basis-versiebeheer-scripts]
status: official
source: Ansible Lint Documentation - Using ansible-lint | https://docs.ansible.com/projects/lint/usage/ | official | 2026-12-01
---
## Rol van linting

`ansible-lint` controleert playbooks en rollen op gedocumenteerde stijlen en veelvoorkomende problemen. Het bewijst niet dat een playbook functioneel correct is of veilig op productie kan draaien. Houd toolversie, collection dependencies en config consistent tussen lokale ontwikkelomgeving en CI.

## Kwaliteitscontrole

1. Initialiseer de projectomgeving volgens repository-instructies; gebruik niet ongemerkt een andere Ansible- of collectionversie.
2. Voer lint uit op de gewenste playbooks/roles en review elke melding in context.
3. Los echte fouten op; documenteer uitzonderingen met specifieke reden en eigenaar in plaats van brede rule-disable.
4. Voer syntaxcheck uit met de bedoelde inventory en dependencies; syntaxcontrole kan inventory-, role- of collectioncontext nodig hebben.
5. Review wijzigingen in templates, handlers, privilege escalation, `command`-taken en secrets extra.
6. Gebruik check/diff-mode als aanvullende preflight en benoem modules of taken die simulatie niet ondersteunen.
7. Voeg lint en syntaxvalidatie toe aan CI, maar laat deployment nog steeds door review en changebeleid gaan.

## Resultaten beoordelen

Een parser- of syntaxfout blokkeert de run. Een lintwaarschuwing vraagt om beoordeling: niet iedere stijlregel is een productiebug, maar security- en idempotentieproblemen mogen niet worden weggedrukt als cosmetisch. Houd output en artifacts vrij van secrets.

> [!LET OP] ansible-lint-regels en defaults veranderen tussen releases. Pin de toolversie en review wijzigingen bij upgrades.

## Veelvoorkomende fouten

- De nieuwste lintversie lokaal gebruiken terwijl CI een andere versie heeft.
- Alle regels uitschakelen om een pipeline groen te krijgen.
- Lintresultaat behandelen als bewijs dat een deployment is getest.
- Syntaxcheck uitvoeren zonder de juiste roles, collections en inventorycontext.

## Controle achteraf

Lint- en syntaxresultaten zijn reproduceerbaar, uitzonderingen zijn beperkt en gereviewd en uitvoeringsveiligheid wordt afzonderlijk gevalideerd.

---
id: terraform-module-versiebronnen-beheren
title: Terraform-modules op herleidbare versies vastzetten
category: automatisering
subcategory: Infrastructure as Code
description: Beheer remote Terraform-modulebronnen met expliciete versie- of commitreferenties en review afhankelijkheidswijzigingen als code.
kind: procedure
platform: Terraform
difficulty: gemiddeld
tech: [Terraform, modules, dependency management]
tags: [Terraform, module, version pinning, source, reproducible build]
related: [terraform-iac-concept-basis, terraform-provider-lockfile-beheren, terraform-plan-review-drift, git-basis-versiebeheer-scripts]
status: general
source: HashiCorp Developer - Module Sources | https://developer.hashicorp.com/terraform/language/modules/sources | official | 2026-12-01
source: HashiCorp Developer - Module Blocks | https://developer.hashicorp.com/terraform/language/block/module | official | 2026-12-01
---
## Waarom moduleversies expliciet maken

Terraform provider lockfiles pinnen geen remote moduleversies. Als een remote modulebron een bewegende referentie gebruikt, kan een volgende `terraform init` andere modulecode ophalen. De exacte versie- of refsyntax hangt af van bronsoort, zoals registry, Git of een interne modulemirror.

## Beheerprocedure

1. Inventariseer moduleblokken, bronlocatie, huidige version/ref, eigenaar en resources die de module beheert.
2. Gebruik voor module registry een expliciete ondersteunde versieconstraint; voor Git-bronnen kies je een vaste tag/commit die door de organisatie wordt beheerd.
3. Review de bron, changelog, releaseintegriteit, securitywijzigingen en breaking changes voordat je een pin bijwerkt.
4. Voer `terraform init` uit in een gecontroleerde branch en review wijzigingen in `.terraform/modules` metadata of planuitvoer waar beschikbaar.
5. Genereer een actueel Terraform plan en controleer onverwachte create/replace/destroy acties.
6. Commit moduleversiewijziging en lock/providerwijzigingen samen met bewijs van planreview.
7. Herhaal periodiek dependency review zodat vaste versies niet kwetsbaar of onbeheerd verouderen.

## Let op

Exacte module pinning maakt builds herhaalbaarder, maar garandeert niet dat modulecode veilig of compatibel is. Houd modules niet permanent vast aan een release zonder security- en lifecycle-review.

> [!LET OP] Terraform lockfile volgt providers, niet remote modules. Raadpleeg de documentatie voor de precieze `source`-syntaxis van jouw modulebron.

## Veelvoorkomende fouten

- `latest` of een bewegende branch gebruiken als productiebron.
- Aannemen dat `.terraform.lock.hcl` moduleversies vastlegt.
- Een commitref accepteren zonder te controleren dat zij uit de bedoelde repository komt.
- Een module-upgrade toepassen zonder plan op juiste workspace/backend.

## Controle achteraf

Elke remote module heeft een herleidbare versie/ref, bron en eigenaar zijn bekend en updates doorlopen securityreview en Terraform planreview.

---
id: python-http-retries-timeouts
title: Tijdouts en begrensde retries voor Python-HTTP-aanroepen ontwerpen
category: automatisering
subcategory: Python en API's
description: Voorkom vastlopende API-scripts en retry-stormen door connectie- en read-timeouts, tijdelijke foutclassificatie en begrensde backoff te kiezen.
kind: procedure
platform: Python en Requests
difficulty: gevorderd
tech: [Python, Requests, HTTP, retry]
tags: [Python, HTTP, timeout, retry, backoff, Retry-After, API]
related: [python-venv-pip-requests-json, api-paginering-beheerintegraties, python-subprocess-timeout-exitstatus, powershell-rest-json]
status: general
source: Requests Documentation - Advanced Usage: Retries | https://requests.readthedocs.io/en/latest/user/advanced/#retries | official | 2026-12-01
---
## Waarom begrenzen

Een HTTP-client zonder timeout kan een worker onbeperkt bezet houden. Een onbeperkte retryloop kan een trage dienst extra belasten. Retries zijn alleen passend voor tijdelijke fouten en idempotente acties of requests met een veilige idempotency key.

## Ontwerp

1. Stel zowel connectie- als read-timeout af op service-SLO en netwerkrealiteit.
2. Bepaal welke methoden en foutstatussen automatisch opnieuw mogen worden geprobeerd; retry geen validatie- of autorisatiefout als tijdelijke storing.
3. Begrens het aantal pogingen en totale verstreken tijd.
4. Gebruik exponetiële backoff met jitter waar de library/configuratie dat ondersteunt, en respecteer serverinstructies zoals `Retry-After` wanneer passend.
5. Vermijd retries voor niet-idempotente POST-mutaties tenzij de API een deduplicatiemechanisme biedt.
6. Log poging, duur, status en correlatie-ID; log geen bearer token of volledige responsebody.
7. Meet retrypercentage en uiteindelijke fouten zodat een retry-systeem niet een incident maskeert.

Requests documenteert retryconfiguratie via `urllib3.util.Retry` en een gemounte `HTTPAdapter`; valideer de exacte constructorparameters tegen de geïnstalleerde Requests/urllib3-versies.

## Foutafhandeling

Na uitputting van retries geef je een gecontroleerde fout terug met context, zonder gevoelige requestdata. Voor bulkverwerking sla je checkpoint en per-item status op, zodat een herstart niet het gehele werk dubbel uitvoert.

> [!LET OP] Retry- en `Retry-After`-gedrag varieert per endpoint en bibliotheekversie. Baseer keuzes op de API-documentatie en test bij rate limiting.

## Veelvoorkomende fouten

- Geen timeout instellen omdat Requests wel “vanzelf” zou afbreken.
- Alle exceptions eindeloos opnieuw proberen.
- Een muterende aanvraag herhalen na een timeout zonder te weten of de server haar al uitvoerde.
- Retrylogica inzetten zonder circuit breaker of monitoring bij langdurige uitval.

## Controle achteraf

Connectie- en read-timeouts zijn ingesteld, retries zijn begrensd en alleen veilig herhaalbare fouten worden geprobeerd; totale uitvoering blijft binnen budget.

---
id: linux-sudoers-syntax-validatie
title: Sudoers-wijzigingen valideren vóór activering
category: linux
subcategory: Gebruikers en privilegebeheer
description: Review een beperkte sudoers-wijziging en valideer syntax met visudo voordat de configuratie in gebruik wordt genomen.
kind: procedure
platform: Linux met sudo
difficulty: gemiddeld
tech: [Linux, sudo, sudoers]
tags: [sudoers, visudo, least privilege, syntax check, privilege]
related: [linux-gebruikers-groepen-sudo, cia-triad-least-privilege, tijdelijke-verhoogde-rechten-goedkeuren, linux-systemd-unit-aanmaken]
status: official
source: Linux man-pages - visudo(8) | https://man7.org/linux/man-pages/man8/visudo.8.html | official | 2026-12-01
---
## Waarom validatie nodig is

Een syntaxfout in sudoers kan beheertoegang blokkeren. `visudo` vergrendelt bestanden tijdens bewerken en kan syntax controleren. De exacte locatie van hoofdconfiguratie en include directories hangt af van distributie.

## Wijzigingsprocedure

1. Leg gebruiker/groep, benodigde commando's, scope, reden, eigenaar en vervaldatum van tijdelijke toegang vast.
2. Gebruik de distributieconventie voor drop-ins, bijvoorbeeld een bestand in de goedgekeurde include directory; wijzig niet onnodig het hoofdconfiguratiebestand.
3. Maak de regel zo specifiek mogelijk naar host, gebruiker, run-as identiteit en toegestane commando's; voorkom brede `NOPASSWD: ALL`-toekenning.
4. Valideer bestaande en nieuwe configuratie via `visudo -c` met de juiste configlocatie indien niet standaard.
5. Laat een tweede beheerder het daadwerkelijke privilege-effect reviewen, niet alleen de syntax.
6. Test toegang met een beperkte proefgebruiker of gecontroleerde sessie en bevestig dat bestaande beheerpad blijft werken.
7. Plan verwijdering voor tijdelijke rechten en controleer periodiek de effectieve sudoers-configuratie.

```bash safe admin
sudo visudo -c
```

Deze controle valideert de standaard sudoers-configuratie. Raadpleeg lokale manpage als custom configpad of distro drop-ins worden gebruikt.

## Herstel

Houd open beheerconsole of gecontroleerde recoveryroute aan totdat validatie slaagt. Bij fout herstel de vorige beheerde versie vanuit change record; voer geen ad-hoc permissieve regel in om toegang terug te krijgen.

> [!WAARSCHUWING] Een syntaxcorrecte regel kan nog steeds veel te ruime privilege geven. Review scope en effect apart van parsercontrole.

## Veelvoorkomende fouten

- Bestand direct met teksteditor wijzigen zonder `visudo`-validatie.
- Include-bestand met onjuiste permissies of naam plaatsen.
- Brede wildcards of commandoalias gebruiken zonder impactreview.
- Privileged access tijdelijk geven zonder vervaldatum of hercontrole.

## Controle achteraf

Syntax is gevalideerd, wijziging is least privilege gereviewd, een herstelpad bleef beschikbaar en tijdelijke grants zijn ingetrokken of gepland.

---
id: linux-logrotate-configuratie-diagnose
title: logrotate-regels onderzoeken en rotatie-uitval herstellen
category: linux
subcategory: Logging en opslag
description: Onderzoek waarom een logbestand niet roteert of onbedoeld groeit door configuratie, scheduler, permissies en applicatiegedrag te controleren.
kind: troubleshooting
platform: Linux met logrotate
difficulty: gemiddeld
tech: [Linux, logrotate, logging]
tags: [logrotate, log rotation, disk usage, logs, scheduler]
related: [linux-systemd-journal-opslagbeheer, linux-troubleshooting-logs, linux-diagnosepad-disk-full, applicatie-logs-onderhoud-updates]
status: official
source: Linux man-pages - logrotate(8) | https://man7.org/linux/man-pages/man8/logrotate.8.html | official | 2026-12-01
source: Linux man-pages - logrotate.conf(5) | https://man7.org/linux/man-pages/man5/logrotate.conf.5.html | official | 2026-12-01
---
## Symptoom

Een logbestand groeit, is leeg na een rotatie terwijl de applicatie blijft schrijven naar een oude filehandle, of oude logbestanden blijven bestaan. `logrotate` kan door cron, systemd timer of een distributiespecifieke scheduler worden gestart. Controleer eerst welke route op deze host geldt.

## Diagnose

```bash safe admin
logrotate -d /etc/logrotate.conf
```

Debugmodus toont wat logrotate zou doen zonder wijzigingen aan te brengen; lees lokale manpage voordat je flags combineert. Controleer daarna:

1. Schedulerstatus en logs rond het verwachte uitvoertijdstip.
2. Hoofdconfiguratie en include bestanden; controleer glob, order en of meerdere regels hetzelfde bestand verwerken.
3. Bestandseigenaar, groep, mode en directorypermissies.
4. Logrotate state file, laatste rotatietijd en drempel `size`, `daily`, `weekly` of andere configuratie.
5. Of applicatie log na rotatie opnieuw opent of een gedocumenteerde `postrotate`actie nodig heeft.
6. Of compressie, retentie en vrije ruimte passen bij logvolume en bewaarbeleid.

## Herstel

Corrigeer één configprobleem via change management en valideer opnieuw in debugmodus. Voer een geforceerde rotatie pas uit nadat exacte targets, retentie en impact zijn gecontroleerd; dit kan bestanden verplaatsen/comprimeren en applicatiesignalen uitvoeren. Controleer na geplande run dat applicatie naar het nieuwe bestand schrijft en retentie klopt.

> [!WAARSCHUWING] `logrotate -f` kan logs onmiddellijk roteren, ook buiten de normale drempel. Gebruik dit niet als algemene diagnose op productie.

## Veelvoorkomende fouten

- Aannemen dat iedere Linux-host logrotate via dezelfde scheduler start.
- `copytruncate` gebruiken zonder dataverlies- en racecondities te beoordelen.
- Debugmodus verwarren met een echte rotatietest.
- Oude logs verwijderen om ruimte te maken voordat retentie en incidentbewaarplicht zijn gecontroleerd.

## Controle achteraf

De scheduler draait, configuratie matcht de juiste logs, applicatie schrijft na rotatie door en retentie/volumegebruik zijn opnieuw gecontroleerd.

---
id: linux-smartctl-selftest-planning
title: SMART-schijfzelftests plannen en resultaten beoordelen
category: linux
subcategory: Opslag en hardware
description: Plan korte en uitgebreide SMART-tests via een beheerde onderhoudsprocedure en correleer resultaten met device health en storage-events.
kind: procedure
platform: Linux met smartmontools
difficulty: gemiddeld
tech: [Linux, SMART, smartmontools]
tags: [SMART, smartctl, self-test, disk health, maintenance]
related: [linux-smartctl-schijfgezondheid-diagnose, linux-schijfbeheer-lsblk-df-du, linux-mdadm-degraded-array-diagnose, backup-testen-hersteltest-draaiboek]
status: general
source: smartmontools manual - smartctl(8) | https://www.smartmontools.org/browser/trunk/smartmontools/smartctl.8.in | official | 2026-12-01
---
## Doel

SMART self-tests kunnen aanvullende diagnostische informatie geven over een storage device. Beschikbaarheid en betekenis zijn afhankelijk van drive, controller, transportlaag, firmware en virtualisatie. Een geslaagde zelftest garandeert niet dat een schijf probleemloos blijft functioneren.

## Voorbereiden

1. Identificeer device, serial, controller, arrayrol en eigenaar; controleer dat de gekozen target echt de juiste drive is.
2. Lees `smartctl` capabilities en eerdere testresultaten read-only.
3. Kies kort/extended testtype en onderhoudsvenster volgens fabrikant- en opslagbeheeradvies.
4. Controleer workload, redundantie, back-up en monitoring. Vermijd tegelijk meerdere zware tests op één storage-array zonder impactreview.
5. Plan hoe de teststatus en voltooiing worden gemonitord; noteer test starttijd en device-ID.

## Uitvoeren en beoordelen

Start test via de passende `smartctl`-procedure voor dit device en geef het tijd om af te ronden. Lees daarna self-test log en attributen; beoordeel fouten samen met kernel I/O errors, RAIDstatus en trendhistorie. Een pending sector, uncorrectable error of mislukte test vraagt om storage-eigenaar en backupbeoordeling.

Vervang een device niet op één ruwe attributewaarde zonder model-/leverancierscontext, maar stel vervanging ook niet uit bij herhaalde mediumerrors. Na vervanging: bevestig rebuildstatus en voer gecontroleerde functionele en backupchecks uit.

> [!LET OP] Sommige controllers verbergen SMART of presenteren virtuele waarden. Bevestig ondersteuning met hardware-/hypervisordocumentatie.

## Veelvoorkomende fouten

- Een extended test starten tijdens drukke productie zonder performance-impact te beoordelen.
- Device verwarren doordat `/dev/sdX`-naam veranderde.
- Geslaagde self-test als volledige healthcertificering behandelen.
- RAID rebuild combineren met meerdere tests zonder storage review.

## Controle achteraf

Device-identiteit en testresultaat zijn opgeslagen, errors zijn met controller/kernel/RAIDcontext beoordeeld en eventuele vervangingsactie heeft eigenaar en herstelroute.

---
id: linux-systemd-oomd-drukdiagnose
title: systemd-oomd-besluiten en memory pressure diagnosticeren
category: linux
subcategory: Geheugenbeheer en systemd
description: Onderzoek of systemd-oomd een cgroup beëindigde wegens memory pressure en onderscheid dit van een kernel OOM-kill.
kind: troubleshooting
platform: Linux met systemd-oomd en cgroup v2
difficulty: gevorderd
tech: [Linux, systemd-oomd, cgroup v2]
tags: [systemd-oomd, memory pressure, OOM, cgroup, service]
related: [linux-swap-geheugen-oom, linux-cgroup-v2-geheugenlimiet-diagnose, linux-systemd-coredump-onderzoek, linux-systemctl-journalctl]
status: general
source: systemd manual - systemd-oomd.service | https://www.freedesktop.org/software/systemd/man/latest/systemd-oomd.service.html | official | 2026-12-01
source: systemd manual - systemd.resource-control | https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html | official | 2026-12-01
---
## systemd-oomd versus kernel OOM

`systemd-oomd` is een userspace service die cgroup v2 pressureinformatie kan gebruiken om een cgroup te beëindigen voordat de host volledig vastloopt. Een kernel OOM-kill is een ander mechanisme. Dezelfde dienst kan signalen tonen van beide routes; bepaal eerst wie de beëindiging uitvoerde.

## Diagnosepad

1. Noteer service/container, host, tijdstip, impact en recente deployment of workloadpiek.
2. Lees journalmeldingen van `systemd-oomd` en kerneljournal rond de beëindiging.
3. Bevestig of systemd-oomd actief en geconfigureerd is, en of host cgroup v2 gebruikt.
4. Inspecteer de workload-cgroup en bijbehorende `ManagedOOM*` instellingen/resource policies volgens lokale documentatie.
5. Vergelijk memory pressure, swap, hostvrij geheugen, workloadpiek en cgrouplimieten.
6. Controleer of andere services op dezelfde host of slice geraakt zijn.
7. Beoordeel of oorzaak een memory leak, limiet, workloadpolicy of ondercapaciteit is voordat je thresholds of protections wijzigt.

## Maatregelen

Herstel workloadcode, schaal capaciteit of wijzig een resourcepolicy alleen na impactreview. Zet OOM-protectie niet globaal uit als snelle workaround: dit kan de hele host laten vastlopen. Test in een niet-productieomgeving en monitor dezelfde drukindicatoren na wijziging.

> [!LET OP] systemd-oomd-beschikbaarheid en directives hangen af van systemd-versie en cgroupconfiguratie. Volg de handleiding voor de geïnstalleerde versie.

## Veelvoorkomende fouten

- Kernel-OOM en systemd-oomd aan hetzelfde mechanisme toeschrijven.
- Een OOM-kill uitsluitend oplossen door memorylimiet te verhogen.
- OOM-protectie uitschakelen zonder hostrisico te beoordelen.
- Cgroupmetingen op hostniveau generaliseren zonder de juiste slice te vinden.

## Controle achteraf

Killmechanisme en cgroup zijn geïdentificeerd, pressuretrend is beoordeeld en workload blijft binnen beleid zonder hostbrede memory-uitputting.

---
id: sql-server-availability-group-failover-diagnose
title: SQL Server Always On Availability Group-failover diagnosticeren
category: applicaties-databases
subcategory: SQL Server Always On
description: Correlleer een onverwachte Availability Group-failover met cluster-, SQL Server- en health-eventlogs voordat automatische failoverinstellingen worden aangepast.
kind: troubleshooting
platform: SQL Server Always On Availability Groups
difficulty: gevorderd
tech: [SQL Server, Always On, WSFC]
tags: [Always On, Availability Group, failover, WSFC, lease timeout, health check]
related: [database-replicatie-ha-concept, sql-server-agent-jobs-foutdiagnose, postgresql-replicatielag-monitoren, sql-server-transactielog-backup-pitr]
status: official
source: Microsoft Learn - Troubleshoot failover of Always On Availability Groups | https://learn.microsoft.com/en-us/troubleshoot/sql/database-engine/availability-groups/troubleshooting-availability-group-failover | official | 2026-12-01
---
## Eerste analyse

Een Availability Group-failover kan worden veroorzaakt door clusterhealth, SQL Server-service-uitval, lease timeout, health-check timeout of SQL health. Een failover toont dat een health policy is getriggerd, niet automatisch dat de nieuwe primary alle clientpaden en databases volledig gezond heeft.

## Diagnoseprocedure

1. Leg failovertijd, oude en nieuwe primary, getroffen databases, applicatie-impact en clusterleden vast.
2. Bouw een tijdlijn uit Windows Cluster log, SQL Server error log, Always On health/Extended Events en applicatielogs.
3. Onderzoek cluster events zoals quorumverlies, netwerkpad/heartbeat en resource failures.
4. Controleer SQL Server service status, lease/health-check timeout, CPU/memory/storagedruk en SQL diagnostic events.
5. Vergelijk met workload, scheduled jobs, maintenance, host/VM-onderhoud en recente SQL/clusterwijzigingen.
6. Bevestig replica synchronization, database status, listener/DNS, routing en applicatieconnection recovery.
7. Escaleer vóór wijziging van health timeout, failure condition policy of failover mode; pas instellingen niet aan om een alarm stil te krijgen.

## Na failover

Controleer welke replica primary werd, of databases toegankelijk zijn en of log/data-loss risico past bij commit mode en huidige synchronization state. Bepaal met DBA of en wanneer failback verstandig is; automatisch terugschakelen kan een tweede verstoring veroorzaken.

> [!WAARSCHUWING] Een clusterlog kan infrastructuur- en accountdetails bevatten. Bewaar en deel diagnostische logs via het beveiligde beheerproces.

## Veelvoorkomende fouten

- Alleen SQL error log bekijken en het clusterlog missen.
- Failoverinstellingen verruimen zonder oorzaak van timeout te begrijpen.
- Listener bereikbaar achten op basis van database-engine status alleen.
- Direct failback starten zonder replica en applicatieherstel te valideren.

## Controle achteraf

Health-event en clustercontext zijn aan een oorzaak gekoppeld, actuele primary en synchronisatie zijn bevestigd en wijzigingen aan automatische failover volgen formele review.

---
id: postgresql-logical-replication-subscription-health
title: PostgreSQL-logical-replicatiesubscriptions controleren
category: applicaties-databases
subcategory: PostgreSQL
description: Onderzoek apply workers, subscriptionstatus en voortgang van PostgreSQL logical replication voordat je workers of subscriptions wijzigt.
kind: troubleshooting
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, logical replication, pg_stat_subscription]
tags: [PostgreSQL, logical replication, subscription, apply worker, replication]
related: [postgresql-replicatielag-monitoren, postgresql-replication-slot-wal-retentie, postgresql-rollen-rechten-pg-hba, database-replicatie-ha-concept]
status: official
source: PostgreSQL Documentation - Monitoring Logical Replication | https://www.postgresql.org/docs/current/logical-replication-monitoring.html | official | 2026-12-01
source: PostgreSQL Documentation - The Cumulative Statistics System | https://www.postgresql.org/docs/current/monitoring-stats.html | official | 2026-12-01
---
## Wat de subscriber toont

`pg_stat_subscription` bevat rijen voor subscription workers. Een enabled subscription kan tijdelijk nul rijen tonen als worker is gecrasht of disabled; table synchronization of parallel apply kan extra workers opleveren. Interpreteer aantallen daarom in context.

```sql safe
SELECT subid, subname, pid, relid, received_lsn,
       latest_end_lsn, latest_end_time
FROM pg_stat_subscription
ORDER BY subname, relid;
```

Beschikbare kolommen verschillen per PostgreSQL-versie; controleer views voor de serverversie voordat je query gebruikt.

## Diagnosepad

1. Bevestig publisher/subscriber, subscription, tabellen, eigenaar, versie en verwacht replicatiemodel.
2. Controleer of subscription enabled is en of apply worker(s) actief zijn.
3. Vergelijk ontvangen/afgespeelde LSN en timestamps over meerdere metingen.
4. Controleer subscriber- en publisherlogs, slotstatus, netwerk, privileges, schema mismatch en conflict/errors.
5. Bevestig dat benodigde publication tables en schema's bestaan en dat replication role de vereiste rechten heeft.
6. Beoordeel WAL-retentie en diskgebruik; verwijder of vervang geen slot zonder consumer-eigenaar.
7. Na herstel: controleer dat workers actief zijn, achterstand afneemt en data-inhoud volgens applicatiecheck overeenkomt.

## Wijzigingen en herstel

Het wijzigen van subscription, slot, publication of workerconfiguratie kan eventverwerking onderbreken of data opnieuw synchroniseren. Gebruik DBA changeproces en leg huidige toestand en herstelplan vast voordat je `ALTER SUBSCRIPTION`, disable/enable of slotacties uitvoert.

> [!WAARSCHUWING] Verwijder geen replication slot om WAL-ruimte te winnen voordat je subscriber-herstelroute en benodigde LSN hebt bevestigd.

## Veelvoorkomende fouten

- Nul workers als bewijs zien dat subscription data niet kan publiceren.
- Alleen timestamps gebruiken zonder LSN of workerstatus te vergelijken.
- Conflicten oplossen door subscription opnieuw te initialiseren zonder dataverliesreview.
- Schemawijziging uitvoeren op publisher zonder subscribercompatibiliteit te controleren.

## Controle achteraf

Subscription en workers hebben verwachte status, LSN-voortgang herstelt, slotretentie is beheerst en inhoudelijke controle bevestigt correcte replicatie.

---
id: redis-memory-eviction-capaciteit-diagnose
title: Redis-geheugengebruik en evictiongedrag diagnosticeren
category: applicaties-databases
subcategory: Redis
description: Onderzoek Redis memory pressure, maxmemory en eviction policy voordat je limieten of dataretentie aanpast.
kind: troubleshooting
platform: Redis
difficulty: gemiddeld
tech: [Redis, memory management, eviction]
tags: [Redis, maxmemory, eviction, OOM, memory, cache]
related: [nosql-redis-mongodb-concepten, linux-swap-geheugen-oom, linux-cgroup-v2-geheugenlimiet-diagnose, database-connection-pool-uitputting-diagnose]
status: official
source: Redis Documentation - Memory optimization | https://redis.io/docs/latest/management/optimization/memory-optimization/ | official | 2026-12-01
source: Redis Documentation - Redis administration | https://redis.io/docs/latest/operate/oss_and_stack/management/admin/ | official | 2026-12-01
---
## Symptomen

Redis kan OOM-errors teruggeven, keys evicten of hostmemory laten oplopen. `maxmemory` en `maxmemory-policy` bepalen hoe de instantie met limietdruk omgaat. RSS kan hoger blijven dan logical dataset memory doordat allocator geheugen niet direct aan het OS teruggeeft; een hoge RSS is dus niet automatisch een leak.

## Diagnose

1. Leg instance, deploymenttype, Redis-versie, workload, clientfouten en tijdstip vast.
2. Controleer gebruikte memory, RSS, fragmentation, `maxmemory`, `maxmemory-policy`, eviction counters en rejected writes met goedgekeurde monitoring of read-only INFO.
3. Vergelijk instance-data met host/container memory limit, fork/persistence-operaties, replication buffers en workloadpieken.
4. Bevestig of Redis cache, queue, session store of primaire datastore is; eviction kan verschillende gevolgen hebben.
5. Controleer key cardinality/TTL-trends en grote objecten via veilige tooling; vermijd zware productiecommando's zonder impactreview.
6. Beoordeel of fout is cachebeleid, datasetgroei, allocatorfragmentatie, limiet of onderdimensionering.

## Maatregelen

Kies eviction policy volgens datagebruik en applicatiegedrag; `noeviction` kan writes laten falen bij limiet terwijl eviction policies keys verwijderen. Pas `maxmemory` alleen aan na hostreserve-, persistence- en failoverreview. Test representatieve piek en monitor eviction, errors, latency en hostpressure.

> [!WAARSCHUWING] Een andere eviction policy kan data verwijderen waar applicaties op rekenen. Behandel een Redis-dataset niet automatisch als wegwerp-cache.

## Veelvoorkomende fouten

- `maxmemory` gelijkstellen aan totale hostcapaciteit zonder overhead of persistence buffers.
- RSS-fragmentatie als directe datasetlekdiagnose zien.
- Eviction policy wijzigen zonder dataretentie-impact te beoordelen.
- Memoryprobleem oplossen met alleen restart, waardoor trend en bewijs verdwijnen.

## Controle achteraf

Memory trend en policy passen bij workload en datastorefunctie, host heeft voldoende reserve en writes, eviction en latency blijven binnen afgesproken grenzen.

---
id: mysql-innodb-buffer-pool-monitoren
title: MySQL InnoDB-bufferpoolgebruik en cachegedrag beoordelen
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Analyseer InnoDB-bufferpoolstatus en I/O-trends voordat je geheugeninstellingen of servercapaciteit wijzigt.
kind: troubleshooting
platform: MySQL 8.4
difficulty: gevorderd
tech: [MySQL, InnoDB, buffer pool]
tags: [MySQL, InnoDB, buffer pool, memory, cache, database performance]
related: [mysql-mariadb-installatie-beheer-cli, sql-explain-query-performance, linux-cgroup-v2-geheugenlimiet-diagnose, redis-memory-eviction-capaciteit-diagnose]
status: official
source: MySQL 8.4 Reference Manual - InnoDB INFORMATION_SCHEMA Buffer Pool Tables | https://dev.mysql.com/doc/refman/8.4/en/innodb-information-schema-buffer-pool-tables.html | official | 2026-12-01
---
## Bufferpool begrijpen

InnoDB-bufferpool houdt data pages in memory om disk I/O te verminderen. Grootte en effect hangen af van dataset, concurrerende processen, containerlimieten en workload. Een hoge hit ratio alleen bewijst niet dat queryperformance goed is; latency en workloadcontext zijn nodig.

## Metingen

Gebruik performance schema, statusvariabelen of de door MySQL gedocumenteerde `INNODB_BUFFER_POOL_STATS`-tabel die beschikbaar is in de gebruikte versie. Verzamel over een representatief tijdvenster:

- bufferpoolgrootte en data/dirty pages;
- reads en pages read/written;
- wait- en I/O-latency;
- query throughput, query latency en checkpoint/flushgedrag;
- OS/container memory, swap en andere MySQL componenten.

De MySQL-documentatie noemt `INNODB_BUFFER_POOL_STATS` als een statusbron. Controleer privileges en schema voor serverversie voordat je query's of dashboards schrijft.

## Diagnose en tuning

1. Bepaal of de klacht latency, disk throughput, memory pressure of queryregressie is.
2. Correlleer bufferpooltrends met query workload, indexgebruik, datasetgroei en disk metrics.
3. Controleer of bufferpooltuning ten koste gaat van connection buffers, sort/join buffers, OS cache of andere services.
4. Test één geheugenwijziging in een representatieve omgeving en meet dezelfde workload.
5. Plan productieaanpassing via changebeheer, met voldoende OS-headroom en herstelwaarde.

## Veelvoorkomende fouten

- Bufferpool instellen op vrijwel alle RAM zonder overige processen mee te nemen.
- Een lage hitratio zonder query- en I/O-context als enige oorzaak behandelen.
- Een korte meetperiode gebruiken die geen warm-up of piek omvat.
- Server restart inzetten als permanente oplossing voor onjuist geheugenbeheer.

> [!LET OP] De genoemde tabellen zijn MySQL 8.4-specifiek. MariaDB en oudere MySQL-versies kunnen andere metrics of namen bieden.

## Controle achteraf

Bufferpool-, OS- en querymetrics zijn samen beoordeeld, tuning is getest en geheugenreserve plus latency blijven stabiel tijdens representatieve workload.
