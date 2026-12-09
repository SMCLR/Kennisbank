---
id: ontwerp-infrastructure-as-code-state-beheer
title: Infrastructure as Code (IaC) ontwerpen: remote state, locking, modules en omgevingsscheiding
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijnen voor schaalbaar Infrastructure as Code met versleutelde remote state, state locking, herbruikbare modules en strikte omgevingsscheiding.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, DevOps, IaC]
tags: [iac, terraform, opentofu, bicep, remote-state, state-locking, modules, omgevingsscheiding, drift, automatisering]
wp: [P2-K1-W1, P2-K2-W1]
related: [configuratiebaseline-driftbeheer, azure-landingzone-ontwerp, ontwerp-configuration-management-ansible-dsc, ontwerp-branching-strategie-trunk-vs-gitflow]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Infrastructure as Code (IaC) beschrijf je servers, netwerken, firewalls en clouddiensten declaratief in versiebeheerde code. Zodra meerdere beheerders of pipelines samenwerken, bepaalt de inrichting van state-beheer, modulaire opbouw en omgevingsscheiding of wijzigingen voorspelbaar en veilig blijven of juist leiden tot grootschalige uitval door conflicten of onbedoelde vernietiging van productiemiddelen.

## Ontwerpprincipes en afwegingen

Declaratieve IaC-tools zoals Terraform en OpenTofu houden de actuele mapping tussen code en echte resources bij in een state-bestand. Dat bestand bevat vaak gevoelige metadata en vormt een kritieke afhankelijkheid. Kies daarom altijd voor centrale remote state met versleuteling (at rest en in transit), versiegeschiedenis en exclusieve locking, zodat twee gelijktijdige runs elkaar niet overschrijven.

| Ontwerpaspect | Klein team / één omgeving | Groeiend team / meerdere omgevingen | Enterprise / gereguleerde organisatie |
| --- | --- | --- | --- |
| State-opslag | Remote backend (bijv. Blob/S3) met locking | Aparte state per omgeving en domein | Gescheiden backends per subscription/account met RBAC |
| Omgevingsscheiding | Workspaces met aparte `.tfvars` | Aparte mappen per omgeving (`dev`, `acc`, `prod`) | Aparte mappen plus aparte cloud-accounts en eigen credentials |
| Modulestructuur | Lokale modules in dezelfde repository | Centrale interne module-repository met Git-tags | Geversioneerde private module-registry met semver en tests |
| Blast radius | Hoog (één monolithische state) | Gemiddeld (gesplitst in netwerk, data, applicatie) | Laag (kleine state per workload en levenscyclus) |

## Aanpak en sjabloon

Splits grote infrastructuur altijd op langs levenscyclus en verantwoordelijkheid (bijvoorbeeld `01-network`, `02-platform`, `03-workload`). Een wijziging in een webapplicatie mag nooit risico vormen voor de centrale firewall of database. Leg module-versies vast op een exacte tag (`v1.4.2`) in plaats van op `main`, zodat een update eerst gecontroleerd door ontwikkel- en acceptatieomgevingen beweegt.

```text safe
IaC-repositorystructuur en state-ontwerp (sjabloon)
1. Directory-indeling (omgevingsscheiding via mappen):
   infra-live/
     ├── dev/
     │   ├── 01-network/      -> state: dev-network.tfstate
     │   └── 02-app-stack/    -> state: dev-app-stack.tfstate
     ├── acc/
     │   ├── 01-network/      -> state: acc-network.tfstate
     │   └── 02-app-stack/    -> state: acc-app-stack.tfstate
     └── prod/
         ├── 01-network/      -> state: prod-network.tfstate
         └── 02-app-stack/    -> state: prod-app-stack.tfstate

2. Verplichte eisen voor remote state backend:
   - Versleuteling at rest (KMS/CMK of platform-managed) en TLS 1.2+ in transit
   - State locking actief (bijv. Blob lease, DynamoDB of native S3 lockfile)
   - Soft-delete en versioning minimaal 30 dagen voor herstel bij corruptie
   - Geen directe schrijfrechten voor beheerders op prod-state; alleen via CI/CD

3. Module-governance:
   - Elke module bevat: README.md, variables.tf (met validation), outputs.tf
   - Versiebeheer via Semantic Versioning (MAJOR.MINOR.PATCH)
   - Geautomatiseerde plan-controle op elke pull request voor merge
```

## Voorbeeld

Een Nederlandse onderwijsinstelling met 18.000 studenten migreert zijn Azure-omgeving van handmatige portaalwijzigingen naar OpenTofu. Voorheen stond alles in één state-bestand, waardoor een aanpassing aan een testdatabase bijna de productie-VPN-gateway verving. Het nieuwe ontwerp scheidt omgevingen per Azure-subscription en splitst de state per laag.

```text output
IaC-architectuur Onderwijsinstelling (Azure):
- Backends (3 aparte Storage Accounts, één per subscription):
  * stiacstatedev01  -> dev-network.tfstate, dev-studentportal.tfstate
  * stiacstateacc01  -> acc-network.tfstate, acc-studentportal.tfstate
  * stiacstateprod01 -> prod-network.tfstate, prod-studentportal.tfstate
- Beveiliging state-opslag:
  * Private Endpoint actief, publieke netwerktoegang uitgeschakeld
  * Versioning en 90 dagen soft-delete ingeschakeld
  * OIDC Federated Credential vanuit CI/CD (geen statische client secrets)
- Modulegebruik:
  * module "vnet" { source = "git::https://git.intern/iac/mod-vnet.git?ref=v2.3.1" }
- Resultaat bij wijziging:
  * PR op dev/02-app-stack draait 'plan' in 42 seconden
  * Blast radius beperkt tot 14 resources; netwerk- en productiestate blijven onaangeraakt
```

## Veelvoorkomende fouten

- **Eén monolithisch state-bestand gebruiken**: een kleine wijziging duurt minuten om te plannen en vergroot de kans op onbedoelde impact op kritieke kerncomponenten.
- **State-bestanden in Git committen**: naast merge-conflicten lekken zo mogelijk gevoelige attributen (zoals verbindingsreeksen of initiële sleutels) permanent in de Git-historie.
- **Workspaces inzetten voor productie-isolatie zonder aparte credentials**: een typefout in het geselecteerde workspace-commando kan wijzigingen op productie uitvoeren met dezelfde toegangssleutel.
- **Modules pinnen op de `main`-branch**: een breaking change in een gedeelde module breekt direct alle afnemende omgevingen bij de eerstvolgende run.

## Controle achteraf

- Verifieer dat gelijktijdige `apply`-runs door state locking worden geblokkeerd met een duidelijke lock-melding.
- Controleer dat de productie-state uitsluitend beschrijfbaar is door de geautoriseerde deployment-identiteit en dat versioning actief is.
- Beoordeel de `plan`-uitvoer in de pull request op onverwachte `destroy`- of `replace`-acties voordat akkoord wordt gegeven.
- Test periodiek een drift-detectierun (scheduled `plan`) om handmatige wijzigingen buiten IaC om direct te signaleren.
---
id: ontwerp-gitops-architectuur-pull-vs-push
title: GitOps-architectuur ontwerpen: pull-based deployment versus traditionele push-pipelines
category: ontwerp
subcategory: Cloudontwerp
description: Architectuurvergelijking en ontwerpkeuzes voor GitOps met continue reconciliatie via een pull-agent versus traditionele push-gebaseerde CI/CD-pipelines.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, DevOps, Kubernetes]
tags: [gitops, pull-based, push-based, argocd, flux, reconciliatie, drift, kubernetes, declarative, deployment]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-containerplatform-docker-vs-kubernetes-keuze, configuratiebaseline-driftbeheer, veilige-releasepatronen-bluegreen-canary, ontwerp-cicd-pipeline-beveiliging-gates]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij traditionele push-pipelines logt een externe CI/CD-runner in op de productieomgeving om wijzigingen door te voeren. GitOps draait dit model om: Git is de enige bron van waarheid voor de gewenste staat en een agent binnen de doelomgeving trekt wijzigingen actief naar binnen (pull). Een doordacht GitOps-ontwerp verlaagt de aanvalsoppervlakte, voorkomt configuratiedrift en maakt elke uitrol volledig herleidbaar.

## Ontwerpprincipes en afwegingen

GitOps rust op vier kernprincipes: declaratieve beschrijving, versiebeheer en onveranderlijkheid in Git, geautomatiseerde pull door een software-agent en continue reconciliatie. Het verschil tussen push en pull zit vooral in waar de cluster-credentials leven en hoe het systeem omgaat met handmatige afwijkingen op productie.

| Criterium | Push-pipeline (CI/CD pusht naar doel) | Pull-based GitOps (bijv. Argo CD / Flux) |
| --- | --- | --- |
| Credentials productie | CI/CD-runner heeft admin-toegang tot productie | Alleen de interne agent heeft rechten; CI heeft geen clustertoegang |
| Drift-detectie | Alleen tijdens een nieuwe pipeline-run | Continu (elke paar minuten automatische detectie en self-healing) |
| Netwerkrichting | Inkomende verbinding van CI-server naar productie nodig | Alleen uitgaande verbinding vanaf cluster naar Git en registry |
| Rollback | Pipeline opnieuw draaien of vorig artifact pushen | `git revert` op de configuratierepository volstaat |
| Geschiktheid | VMs, SaaS-configuratie, legacy-systemen zonder agent | Kubernetes-clusters, containerplatforms en cloud-native workloads |

## Aanpak en sjabloon

Scheid bij GitOps altijd de applicatie-repository (broncode en build-pipeline) van de configuratie-repository (Helm-values, Kustomize-overlays of manifests per omgeving). Zo voorkom je oneindige CI-loops en kun je strikte goedkeuringsregels (CODEOWNERS) instellen op productiemanifests zonder ontwikkelaars in hun code-repository te blokkeren.

```yaml
# Voorbeeld GitOps-reconciliatiebeleid (generiek ontwerp-sjabloon)
gitops_design:
  source_of_truth:
    repo: "https://git.intern/platform/cluster-config.git"
    branch: "main"
    verification: "signed-commits-required"
  sync_policy:
    dev:
      mode: "automated"
      prune: true          # Verwijder resources die uit Git zijn gehaald
      self_heal: true      # Herstel handmatige wijzigingen automatisch
    prod:
      mode: "manual-or-gated-pr"
      prune: true
      self_heal: true
      sync_windows:
        - allow: "Mon-Thu 09:00-16:00 Europe/Amsterdam"
  secrets_strategy: "External Secrets Operator -> centrale KMS/Vault (nooit plaintext in Git)"
```

## Voorbeeld

Een Nederlandse zorginstelling beheert drie on-premises Kubernetes-clusters voor patiëntportalen en koppelvlakken. Vanwege NEN 7510 mag de externe cloud-CI/CD-dienst geen directe inkomende firewallopening naar de interne Kubernetes API krijgen. Door een pull-based GitOps-controller in het interne segment te plaatsen, blijft het netwerk dicht voor inkomend verkeer.

```text output
GitOps-stroom Zorginstelling (NEN 7510-compliant):
1. Ontwikkelaar merged PR in repo 'app-patientportaal' -> CI bouwt image met digest sha256:9f3a...
2. CI-pipeline opent automatisch een PR in 'k8s-config-prod' met de nieuwe image-digest
3. Platformbeheerder en applicatie-eigenaar keuren PR goed (2 reviewers vereist)
4. Interne GitOps-agent pollt elke 3 minuten uitgaand via proxy naar Git (poort 443)
5. Agent detecteert nieuwe commit op 'main', valideert GPG-handtekening en past manifests toe
6. Bij handmatige 'kubectl edit' op productie herstelt self-heal de staat binnen 180 seconden
   en stuurt een audit-alert naar het SIEM
```

## Veelvoorkomende fouten

- **Applicatiecode en deployment-manifests in dezelfde branch mengen**: elke aanpassing aan een manifest triggert onnodig een volledige applicatiebuild of leidt tot build-loops.
- **Plaintext geheimen in de GitOps-repository plaatsen**: omdat Git de bron van waarheid is, belanden wachtwoorden en certificaten bij iedereen met leesrechten; gebruik altijd External Secrets of versleutelde secrets (SOPS/Sealed Secrets).
- **`latest`-tags gebruiken in Git-manifests**: de Git-commit verandert niet wanneer het image wijzigt, waardoor de GitOps-agent de update niet opmerkt en rollbacks onbetrouwbaar worden.
- **Self-healing uitschakelen en toch handmatig patchen**: zodra beheerders via `kubectl` aanpassingen doen buiten Git om, vervalt het volledige auditspoor en ontstaan onverklaarbare verschillen tussen acceptatie en productie.

## Controle achteraf

- Controleer of de CI/CD-pipeline geen directe schrijf- of adminrechten meer heeft op het productiecluster.
- Verifieer dat alle container-images in de configuratierepository vastgezet zijn op een onveranderlijke tag of SHA256-digest.
- Test een gecontroleerde drift-situatie op een testomgeving en bevestig dat de agent deze detecteert, rapporteert en herstelt.
- Controleer of een `git revert` binnen de afgesproken hersteltijd leidt tot een volledige terugrol naar de vorige werkende versie.
---
id: ontwerp-cicd-pipeline-beveiliging-gates
title: Veilige CI/CD-pipeline ontwerpen met kwaliteits- en securitygates
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpmodel voor een geharde CI/CD-pipeline met geautomatiseerde SAST-, DAST-, SCA- en secrets-scans, ondertekende artifacts en veilige runner-isolatie.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, DevOps, Security]
tags: [cicd, devsecops, sast, dast, sca, secrets-scanning, sbom, supply-chain, security-gates, pipelines]
wp: [P2-K2-W1, B1-K2-W1]
related: [applicatiegeheimen-lifecycle-architectuur, ontwerp-acceptatiecriteria-definition-of-done-infra, ontwerp-artifact-repository-package-governance, ontwerp-gitops-architectuur-pull-vs-push]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een CI/CD-pipeline heeft vaak verregaande rechten om code te bouwen, packages op te halen en software uit te rollen naar productie. Zonder gerichte beveiligingsmaatregelen wordt de pipeline zelf het aantrekkelijkste aanvalsdoel voor supply-chain-aanvallen. Door kwaliteits- en securitygates structureel in het ontwerp op te nemen, blokkeer je kwetsbare code, gelekte sleutels en onbetrouwbare afhankelijkheden voordat ze productie bereiken.

## Ontwerpprincipes en afwegingen

Securitygates werken het best volgens het principe van "shift left": snelle controles draaien vroeg bij elke commit, terwijl zwaardere dynamische scans draaien op een opgebouwde testomgeving. Bepaal vooraf welke bevindingen de build hard blokkeren (`fail`) en welke alleen een waarschuwing geven (`warn`), zodat teams niet verdrinken in false positives en de gate niet gaan omzeilen.

| Gate-type | Moment in pipeline | Wat wordt gecontroleerd | Aanbevolen blokkeerbeleid |
| --- | --- | --- | --- |
| Secrets-scan | Pre-commit en bij elke push | API-keys, wachtwoorden, private keys in code en historie | Altijd hard blokkeren bij elke treffer |
| SAST (Static) | Pull Request / Build | Onveilige codepatronen (SQLi, XSS, onveilige deserialisatie) | Blokkeren op Critical/High nieuwe bevindingen |
| SCA & Container-scan | Build / Package | Bekende CVE's in bibliotheken, base images en licentierisico's | Blokkeren op Critical/High met beschikbare fix |
| IaC-scan | Pull Request | Misconfiguraties (publieke storage, open firewallpoorten) | Blokkeren op Critical/High beleidsschendingen |
| DAST (Dynamic) | Acceptatie / Preview | Runtime-kwetsbaarheden op de draaiende webapplicatie of API | Blokkeren op Critical; High naar security-triage |

## Aanpak en sjabloon

Beveilig niet alleen de code die door de pipeline stroomt, maar ook de pipeline zelf. Gebruik tijdelijke (ephemeral) build-runners die na elke job worden vernietigd, vervang statische toegangssleutels door kortlopende OIDC-tokens en leg een SBOM (Software Bill of Materials) plus cryptografische handtekening vast bij elk release-artifact.

```text safe
Referentieontwerp beveiligde CI/CD-pipeline (fasering en gates)
Fase 1: Pre-merge (duur < 5 min, snelle feedback)
  - Secrets-scan (diff + commit-historie)            [GATE: 0 toegestaan]
  - Linting, unit-tests en code coverage (>= 80%)    [GATE: verplicht]
  - SAST op gewijzigde bestanden                     [GATE: 0 Critical/High]
  - IaC policy check (OPA/Checkov/Trivy)             [GATE: 0 Critical/High]

Fase 2: Build & Package (op ephemeral runner)
  - Reproduceerbare build met gepinde dependencies (lockfile verplicht)
  - SCA-scan op dependencies + container base image  [GATE: 0 Critical met fix]
  - Genereer SBOM (CycloneDX/SPDX) en onderteken artifact (bijv. Cosign)

Fase 3: Deploy Test/Acceptatie & Verificatie
  - Uitrol via kortlopend OIDC-token (geen statische secrets)
  - DAST-basisscan en rooktesten op draaiende omgeving [GATE: 0 Critical]

Fase 4: Productie-release
  - Alleen toegestaan vanaf beschermde main-branch of getekende release-tag
  - Minimaal 1 onafhankelijke reviewer (4-ogenprincipe) + verificatie artifact-handtekening
```

## Voorbeeld

Een Nederlandse gemeente ontwikkelt een nieuw digitaal loket voor vergunningaanvragen onder BIO-richtlijnen. De security officer eist aantoonbare controle op kwetsbaarheden en leveringsketenbeveiliging zonder dat ontwikkelaars dagen moeten wachten op handmatige penetratietesten voor elke kleine wijziging.

```text output
Pipeline-run PR #418 (Gemeente Digitaal Loket - Release 2.4.0):
[PASS] Secrets-scan    : 0 geheimen aangetroffen (duur: 8s)
[PASS] Unit & Coverage : 312 testen geslaagd, dekking 84,2% (eis: >= 80%)
[PASS] SAST            : 0 Critical, 0 High, 2 Medium (gelogd in backlog)
[FAIL] SCA Container   : 1 Critical CVE-2025-XXXX in openssl-lib (fix beschikbaar in base image 3.21.2)
-> Build geblokkeerd bij Fase 2; merge-knop vergrendeld.

Na update base image naar 3.21.2 (commit a7c41d):
[PASS] SCA Container   : 0 Critical, 0 High
[PASS] SBOM & Signing  : sbom-2.4.0.cdx.json opgeslagen; image ondertekend via OIDC
[PASS] DAST Acceptatie : 0 Critical/High bevindingen; security headers conform BIO
-> Vrijgegeven voor productie-goedkeuring door Product Owner / Release Manager.
```

## Veelvoorkomende fouten

- **Ontwikkelaars rechten geven om pipeline-definities zonder review aan te passen**: een kwaadwillende of gehaaste gebruiker kan een securitygate tijdelijk uitschakelen en direct naar productie mergen.
- **Statische admin-tokens opslaan als CI-variabelen op organisatieniveau**: elke repository of gecompromitteerde dependency tijdens de build kan die sleutels uitlezen.
- **Alle historische bevindingen direct hard laten blokkeren**: teams raken verlamd door honderden oude meldingen; gebruik liever een baseline en blokkeer streng op nieuwe bevindingen terwijl je de schuld gefaseerd afbouwt.
- **Persistent gedeelde build-runners gebruiken**: restbestanden, caches of tokens van project A kunnen per ongeluk of bewust worden uitgelezen door een build van project B.

## Controle achteraf

- Controleer dat branch protection de statuschecks van alle verplichte securitygates afdwingt voordat een pull request gemerged kan worden.
- Verifieer dat externe actions, plugins en build-images vastgezet zijn op een volledige commit-SHA of digest in plaats van een bewegende tag.
- Bevestig dat de productieomgeving uitsluitend ondertekende artifacts uit de geautoriseerde registry accepteert.
- Voer een proef uit met een dummy-secret (nepwaarde die door de scanner herkend wordt) om te testen of de secrets-gate daadwerkelijk blokkeert.
---
id: ontwerp-immutable-infrastructure-golden-images
title: Immutable infrastructure en geautomatiseerde golden-image-pipelines ontwerpen
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpaanpak voor onveranderlijke infrastructuur met geautomatiseerde golden-image-pipelines, hardening-baselines en gecontroleerde vervanging zonder in-place patching.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, DevOps, Infrastructuur]
tags: [immutable-infrastructure, golden-image, packer, image-builder, hardening, cis-benchmark, patching, drift, vm-images, lifecycle]
wp: [P2-K1-W1, P2-K2-W1]
related: [configuratiebaseline-driftbeheer, ontwerp-configuration-management-ansible-dsc, veilige-releasepatronen-bluegreen-canary, ontwerp-artifact-repository-package-governance]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele servers worden jarenlang in-place gepatcht en handmatig aangepast, waardoor ze veranderen in unieke "snowflake-servers" die nauwelijks reproduceerbaar zijn. Met immutable infrastructure wijzig je draaiende servers niet meer: elke patch, hardening-aanpassing of runtime-update levert via een geautomatiseerde pipeline een nieuw golden image op, waarna oude instanties gecontroleerd worden vervangen.

## Ontwerpprincipes en afwegingen

Immutable infrastructure elimineert configuratiedrift en maakt opschalen en herstellen razendsnel, omdat een nieuwe server direct gehard en geverifieerd opstart. Wel vraagt het om strikte scheiding tussen stateless compute en stateful data (databases, bestandsshares, logs), want het vervangen van een instantie mag nooit leiden tot dataverlies.

| Kenmerk | Mutable (in-place beheer) | Immutable (golden images) |
| --- | --- | --- |
| Patchen en updates | Pakketten updaten op draaiende servers | Nieuw image bouwen, testen en oude instanties vervangen |
| Configuratiedrift | Hoog risico over tijd door handmatige acties | Vrijwel nul; SSH/RDP-toegang is op productie standaard dicht |
| Rollback bij fout | Lastig (pakketdowngrades falen vaak) | Eenvoudig terugschakelen naar vorige image-versie |
| Bouw- en ontwerpinspanning | Laag bij start, hoog beheer op lange termijn | Hogere initiële opzet (pipeline + data-scheiding), laag onderhoud |
| Geschikt voor | Legacy monolieten met lokale state en licentiebinding | Web/API-nodes, Kubernetes-nodes, VDI-hosts, autoscaling-groepen |

## Aanpak en sjabloon

Bouw golden images gelaagd op: een basis-OS-image met CIS-hardening en monitoring-agents (beheerd door het platformteam), waarop applicatieteams eventueel specifieke runtimes toevoegen. Gebruik tools zoals HashiCorp Packer of Azure/AWS Image Builder en sluit elk gebouwd image af met geautomatiseerde compliance-tests voordat het de status `approved` krijgt.

```text safe
Geautomatiseerde Golden-Image-Pipeline (ontwerpsjabloon)
1. Trigger:
   - Wekelijks schema (Patch Tuesday + 24u) of directe trigger bij Critical CVE
   - Git-wijziging in hardening-script of agent-versie

2. Build-fase (Packer / Image Builder):
   - Start vanuit officieel geverifieerd vendor base image (bijv. Ubuntu LTS / Windows Server)
   - Installeer OS-updates en beveiligingspatches
   - Pas hardening-baseline toe (CIS Level 1, firewall, auditd/EventLog, geen default accounts)
   - Installeer standaard agents (monitoring, EDR, log-forwarder) zonder machine-specifieke ID's

3. Validatie- en opschoonfase:
   - Draai compliance-scan (bijv. InSpec / Goss / OpenSCAP) -> eis: >= 95% pass, 0 Critical
   - Verwijder tijdelijke bestanden, SSH host keys en build-credentials (sysprep / cloud-init clean)

4. Publicatie & Lifecycle:
   - Publiceer naar centrale Image Gallery met semver-tag (bijv. ubuntu-2404-hardened-2026.12.1)
   - Markeer images ouder dan 60 dagen als 'deprecated' en blokkeer nieuwe uitrol erop
```

## Voorbeeld

Een middelgrote Nederlandse logistieke dienstverlener draait 40 Linux-applicatieservers in twee datacenters op VMware en Azure. Voorheen kostte maandelijks patchen twee weekenden en bleven drie servers achter vanwege pakketconflicten. Met een geautomatiseerde Packer-pipeline worden nu elke maand nieuwe golden images gebouwd en via rolling replacement uitgerold.

```text output
Golden-Image-run 'linux-base-2026.12.01':
- Bronimage           : Ubuntu 24.04 LTS (official marketplace, digest geverifieerd)
- Toegepaste lagen    : OS-security-patches (19 pakketten), CIS L1 Ansible-rol,
                        EDR-agent 7.14, node_exporter 1.8
- Validatieresultaat  : OpenSCAP score 97,4% (drempel 95%), Goss 48/48 checks geslaagd
- Opschoning          : cloud-init clean uitgevoerd, tijdelijke build-VM verwijderd
- Distributie         : Gekopieerd naar VMware Content Library + Azure Compute Gallery
- Uitrolstrategie     : Rolling replacement via IaC (batch van 20%, healthcheck op /healthz)
- Hersteltijd bij fout: Terugval op 'linux-base-2026.11.02' binnen 6 minuten
```

## Veelvoorkomende fouten

- **Machine-specifieke gegevens in het image bakken**: als hostnamen, EDR-agent-ID's, certificaten of statische IP-adressen in het golden image belanden, veroorzaken gekloonde servers identiteitsconflicten.
- **Lokale opslag gebruiken voor permanente data of logs**: bij vervanging van de VM gaan klantbestanden of auditlogs verloren; stuur logs altijd direct door naar een centrale logserver en sla data extern op.
- **Tientallen applicatiespecifieke golden images bijhouden**: zonder gelaagdheid ontstaat "image sprawl" waarbij het platformteam tientallen bijna identieke images moet onderhouden.
- **Oude kwetsbare images in de gallery laten staan zonder vervaldatum**: autoscalers of verouderde IaC-templates kunnen ongemerkt een half jaar oud, ongepatcht image blijven starten.

## Controle achteraf

- Controleer of directe beheertoegang (SSH/RDP) op productie-instanties standaard is uitgeschakeld of alleen tijdelijk via een break-glass-procedure beschikbaar is.
- Verifieer dat een nieuw gestarte instantie vanuit het golden image binnen de afgesproken opstarttijd zonder handmatige nabewerking gezond meldt bij de load balancer.
- Controleer dat het golden image geen hardgecodeerde wachtwoorden, API-keys of build-artefacten bevat.
- Bevestig dat een lifecycle-beleid automatisch waarschuwt zodra draaiende instanties ouder zijn dan de maximaal toegestane levensduur (bijvoorbeeld 30 of 45 dagen).
---
id: ontwerp-internal-developer-platform-idp
title: Internal Developer Platform (IDP) en golden paths ontwerpen voor zelfbediening
category: ontwerp
subcategory: Architectuur
description: Ontwerpkader voor een Internal Developer Platform met golden paths, guardrails en zelfbediening om cognitieve belasting bij ontwikkelteams te verlagen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Platform Engineering, DevOps]
tags: [idp, platform-engineering, golden-paths, self-service, developer-portal, backstage, guardrails, dx, catalogus, templates]
wp: [P2-K1-W1, P2-K1-W2]
related: [azure-landingzone-ontwerp, ontwerp-documentatie-as-code-markdown-git-review, ontwerp-infrastructure-as-code-state-beheer, ontwerp-dora-metrics-leverprestaties-meten]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne IT-organisaties moeten ontwikkelteams niet alleen software schrijven, maar ook cloudnetwerken, CI/CD-pipelines, monitoring, IAM-rollen en compliance-eisen begrijpen. Die hoge cognitieve belasting vertraagt levering en leidt tot inconsistente oplossingen. Een Internal Developer Platform (IDP) biedt teams gestandaardiseerde zelfbediening via "golden paths", zodat de veilige en goedgekeurde route tegelijk de snelste route is.

## Ontwerpprincipes en afwegingen

Een goed IDP is een intern product met ontwikkelteams als klanten, geen verplicht loket dat teams afremt. Ontwerp op basis van "paved roads" (golden paths) met ingebouwde guardrails: teams kunnen binnen minuten een conforme service, database of pipeline aanmaken, maar houden voor uitzonderlijke cases een gedocumenteerde ontsnappingsroute (escape hatch) met expliciete architectuurreview.

| Platform-rijpheid | Werkwijze voor teams | Kenmerkende architectuur | Effect op levering |
| --- | --- | --- | --- |
| Niveau 1: Ticket-ops | Handmatige aanvragen via ITSM-tickets | Losse scripts en handmatige cloudconfiguratie | Hoge wachttijd (dagen tot weken), veel overdrachten |
| Niveau 2: Herbruikbare templates | Teams kopiëren IaC- en CI-templates uit Git | Centrale template-repo, zelf aanpassen en draaien | Sneller, maar onderhoud en drift bij upgrades blijft bij teams |
| Niveau 3: Self-service IDP | Aanmaken via portal/CLI met geversioneerde golden paths | Service-catalogus, IaC-orchestratie, automatische guardrails | Minuten tot productie-klaar skelet, compliance by default |
| Niveau 4: Geïntegreerd ecosysteem | Volledige levenscyclus (dag 0 tot dag 2) via platform | Scorecards, kosteninzicht, automatische upgrades en observability | Hoge ontwikkelsnelheid, lage uitval en lage beheerlast |

## Aanpak en sjabloon

Begin een IDP nooit met het bouwen van een compleet eigen portaal voor alle mogelijke use-cases. Identificeer de 2 of 3 meest voorkomende patronen (zoals een standaard API-service of een data-pipeline) en ontwerp daarvoor een "thinnest viable platform" (TVP) met duidelijke verantwoordelijkheidsgrenzen tussen platformteam en applicatieteam.

```text safe
Ontwerpsjabloon Golden Path in een IDP (voorbeeld: Standaard Web-API)
1. Invoer door ontwikkelaar (via Developer Portal of CLI):
   - Servicenaam, eigenaarsteam, kostenplaats, databehoefte (geen / PostgreSQL)
   - Classificatiegegevens (Intern / Vertrouwelijk)

2. Wat het platform automatisch aanmaakt (binnen 10 minuten):
   - Git-repository vanuit goedgekeurde template + branch protection
   - CI/CD-pipeline inclusief SAST, SCA, secrets-scan en SBOM
   - Cloud-omgeving (dev/acc/prod) via geversioneerde IaC-modules
   - Standaard monitoring-dashboard, log-koppeling en alarmering
   - Registratie in de centrale service-catalogus inclusief eigenaar en runbook-link

3. Guardrails (automatisch afgedwongen, niet uitschakelbaar):
   - Verplichte TLS, versleuteling at rest en verplichte kosten-tags
   - Budget-alert op teamniveau en automatische uitschakeling van dev buiten werktijd

4. Verantwoordelijkheidsverdeling:
   - Platformteam : onderhouden golden path, base images, cluster, security-guardrails
   - Productteam  : applicatiecode, domeinlogica, functionele testen, on-call voor eigen service
```

## Voorbeeld

Een Nederlandse verzekeraar met 12 autonome ontwikkelteams merkt dat elk team gemiddeld drie weken bezig is om een nieuwe microservice veilig en compliant in productie te krijgen. Het platformteam richt een IDP in (op basis van een interne developer portal gekoppeld aan Terraform-modules en GitOps) met twee golden paths: `dotnet-api` en `python-worker`.

```text output
Resultaat na 6 maanden IDP-invoering (Verzekeraar, 12 teams):
- Onboarding nieuwe service: van 15 werkdagen teruggebracht naar 25 minuten
- Adoptiegraad golden paths: 9 van de 12 teams gebruiken standaard templates (75%)
- Compliance-scorecards    : 100% van nieuwe services voldoet direct aan logging-,
                             tagging- en security-eisen (voorheen 62% bij audit)
- Uitzondering (escape hatch): 1 ML-team kreeg gedocumenteerde uitzondering voor
                             GPU-cluster met eigen architectuurakkoord
- Feedbacklus              : Maandelijkse gebruikerssessie + interne NPS-meting (+42)
```

## Veelvoorkomende fouten

- **Een "ivory tower"-platform bouwen zonder ontwikkelaars te betrekken**: het platform lost problemen op die het platformteam denkt te zien, waarna teams het omzeilen.
- **Alleen een mooie portal-UI bouwen zonder onderliggende automatisering**: als een knop in het portaal stiekem nog een handmatig ticket aanmaakt voor beheer, levert het geen echte versnelling op.
- **Alles verplichten zonder escape hatch**: innovatieve of afwijkende workloads lopen vast in te rigide abstracties, wat leidt tot schaduw-IT.
- **Dag-2-beheer vergeten**: een golden path dat alleen een nieuwe service kan aanmaken (dag 0), maar geen veilige manier biedt om onderliggende modules of pipelines later bij te werken, creëert nieuwe technische schuld.

## Controle achteraf

- Meet de werkelijke doorlooptijd van "nieuw idee naar eerste werkende deployment in acceptatie" met een echt ontwikkelteam.
- Controleer of de adoptiegraad van de golden paths vrijwillig groeit doordat ze merkbaar tijd besparen.
- Verifieer dat elke via het IDP aangemaakte service automatisch een eigenaar, kostenplaats en basis-observability in de catalogus heeft.
- Bevestig dat het platformteam beschikt over een gedocumenteerd proces om updates in golden paths veilig uit te rollen naar bestaande services.
---
id: ontwerp-artifact-repository-package-governance
title: Interne artifact- en container-registry ontwerpen met caching, scanning en retentie
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpsjabloon voor een interne artifact- en container-registry met proxy-caching, kwetsbaarheidsscanning, promotieflows en opslagretentie.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, DevOps, Security]
tags: [artifact-repository, container-registry, supply-chain, proxy-cache, retentie, scanning, npm, nuget, oci, governance]
wp: [P2-K2-W1, B1-K2-W1]
related: [ontwerp-cicd-pipeline-beveiliging-gates, ontwerp-immutable-infrastructure-golden-images, ontwerp-containerplatform-docker-vs-kubernetes-keuze, applicatiegeheimen-lifecycle-architectuur]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Softwarebuilds en containerplatforms leunen zwaar op externe pakketbronnen zoals Docker Hub, npm, PyPI, Maven en NuGet. Direct afhankelijk zijn van publieke registries brengt grote risico's mee: rate limits, uitval van externe bronnen, verwijderde pakketten en supply-chain-aanvallen zoals dependency confusion. Een goed ontworpen interne artifact- en container-registry vormt de gecontroleerde toegangspoort voor alle binaire bouwblokken.

## Ontwerpprincipes en afwegingen

De kern van een robuust registry-ontwerp is het scheiden van repositories per doel en vertrouwensniveau: **hosted** (eigen gebouwde packages), **proxy/cache** (gecontroleerde kopie van publieke bronnen) en **virtual/group** (één uniform eindpunt voor ontwikkelaars en pipelines). Combineer dit met onveranderlijke (immutable) tags voor releases en duidelijke retentieregels om ongecontroleerde opslaggroei te voorkomen.

| Repository-type | Doel | Tag-beleid | Retentie- en opschoonbeleid |
| --- | --- | --- | --- |
| Proxy / Pull-through cache | Cachen van publieke packages en base images | Alleen-lezen mirror van upstream | Ongebruikte cache-items > 90 dagen opruimen |
| Hosted Staging / Dev | Tussentijdse builds per branch of pull request | Versienummer met commit-SHA / build-ID | Maximaal 14 tot 30 dagen bewaren |
| Hosted Release / Prod | Geverifieerde en gescande release-artifacts | Strikt immutable (overschrijven geblokkeerd) | Minimaal 12 maanden of zolang actief in productie |
| Quarantine / Ingress | Nieuwe externe pakketten in afwachting van scan | Niet toegankelijk voor productie-pipelines | Automatisch blokkeren bij malware of Critical CVE |

## Aanpak en sjabloon

Richt een promotiemodel in: een artifact wordt één keer gebouwd ("build once, deploy anywhere"), opgeslagen in `staging`, automatisch gescand en pas na geslaagde tests gepromoveerd (gekopieerd met behoud van digest) naar `release`. Blokkeer daarnaast uitgaand internetverkeer vanaf build-runners en productienodes naar publieke registries, zodat alle downloads verplicht via de interne proxy lopen.

```yaml
# Ontwerpsjabloon Artifact & Container Registry Governance
registry_architecture:
  endpoints:
    container_proxy: "registry.intern/docker-proxy/*"
    container_staging: "registry.intern/apps-staging/*"
    container_release: "registry.intern/apps-release/*"
  security_controls:
    immutable_tags: true               # Alleen op release-repositories
    block_dependency_confusion: true   # Interne namespaces (@org/*) nooit naar upstream routen
    vulnerability_scanning:
      on_push: true
      scheduled_rescan: "daily"        # Vangt nieuw ontdekte CVE's in bestaande images
      block_pull_on_critical: true     # Alleen voor staging; op prod alert + grace period
    signing: "Cosign / Notary v2 verplicht voor promotie naar apps-release"
  retention_policy:
    staging_max_age_days: 21
    staging_keep_min_count: 5
    release_keep_in_use: true          # Nooit verwijderen zolang digest op cluster draait
    garbage_collection: "wekelijks zondag 03:00 (read-only venster of online GC)"
```

## Voorbeeld

Een Nederlands softwarebedrijf (MKB, 65 medewerkers) merkt dat builds regelmatig falen door Docker Hub rate limits en dat de opslagkosten van hun cloud-registry binnen een jaar verviervoudigd zijn door tienduizenden oude feature-branch-images. Ze herontwerpen de registry met pull-through caching, promotie en geautomatiseerde opschoning.

```text output
Effect herontwerp Registry (MKB-softwarehuis):
- Netwerkbeleid      : Uitgaand verkeer naar registry-1.docker.io geblokkeerd op runners;
                       verplicht via interne Harbor/ACR pull-through cache
- Namespace-bescherming: Prefix '@bedrijf/' uitsluitend lokaal opgelost (geen upstream fallback)
- Opslagreductie     : Van 1,8 TB terug naar 340 GB na invoeren retentie (21 dagen staging)
- Build-snelheid     : Gemiddelde container-pull tijd gedaald van 48s naar 9s door lokale cache
- Security-winst     : Dagelijkse rescan ontdekte 2 kritieke CVE's in een 3 maanden oud
                       productie-image; team kreeg automatisch een ticket voor rebuild
```

## Veelvoorkomende fouten

- **Dependency confusion mogelijk laten**: als de virtuele repository voor interne pakketnamen terugvalt op publieke bronnen, kan een aanvaller een hoger versienummer op een publieke registry plaatsen dat automatisch wordt binnengehaald.
- **Geen retentie en garbage collection inrichten**: container-layers stapelen zich ongemerkt op tot schijven volraken of cloudrekeningen exploderen.
- **Alleen scannen bij push en nooit opnieuw scannen**: een image dat vandaag schoon is, kan morgen een kritieke CVE bevatten; periodieke rescans op opgeslagen images zijn noodzakelijk.
- **Hard blokkeren van `pull` op productie bij nieuwe CVE's zonder uitzondering**: als een draaiende productie-pod opnieuw moet starten of opschalen tijdens een storing, kan een harde pull-blokkade een acute productie-uitval veroorzaken.

## Controle achteraf

- Controleer dat build-runners en productieservers geen directe verbinding meer kunnen maken met publieke registries buiten de interne proxy om.
- Test of het overschrijven van een bestaande release-tag (bijvoorbeeld `v1.2.0`) door de registry wordt geweigerd.
- Verifieer dat de automatische retentietaak geen images verwijdert die op dit moment nog actief zijn in productie of nodig zijn voor een rollback.
- Controleer of de geplande dagelijkse kwetsbaarheidsscan draait en bevindingen routeert naar het juiste eigenaarsteam.
---
id: ontwerp-configuration-management-ansible-dsc
title: Configuration Management (Ansible/DSC) combineren met IaC zonder overlap
category: ontwerp
subcategory: Infrastructuurontwerp
description: Architectuurrichtlijnen om provisioning met Infrastructure as Code (Terraform/Bicep) schoon te scheiden van OS-configuratie met Ansible of PowerShell DSC.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, DevOps, Automatisering]
tags: [ansible, powershell-dsc, terraform, bicep, iac, configuration-management, provisioning, idempotentie, hybide-cloud, automatisering]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-infrastructure-as-code-state-beheer, configuratiebaseline-driftbeheer, ontwerp-immutable-infrastructure-golden-images, otap-straat-ontwikkel-test-acceptatie-productie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel organisaties groeien Infrastructure as Code (Terraform, OpenTofu, Bicep) en Configuration Management (Ansible, PowerShell DSC) door elkaar heen. Zodra beide tools aan dezelfde instellingen sleutelen, ontstaan conflicten, onvoorspelbare runs en onduidelijk eigenaarschap. Een heldere scheidslijn tussen provisioning (de infrastructuurlaag) en configuratie (binnen het besturingssysteem) houdt automatisering onderhoudbaar en idempotent.

## Ontwerpprincipes en afwegingen

De gouden regel is **scheiding van verantwoordelijkheden**: IaC beheert de levenscyclus van cloud- en virtualisatieresources (VMs, netwerken, schijven, firewallregels, load balancers), terwijl Configuration Management de gewenste staat *binnen* het besturingssysteem verzorgt (pakketten, services, hardening-instellingen, applicatieconfiguratie). Vermijd het aanroepen van lange configuratiescripts via IaC-provisioners (`remote-exec`), omdat foutafhandeling en herstartbaarheid dan slecht zijn.

| Laag / Taak | IaC (Terraform / Bicep) | Config Management (Ansible / DSC) | Golden Image (Packer) |
| --- | --- | --- | --- |
| VM, VNet, subnet, NSG, load balancer | Primair eigenaar | Niet doen (veroorzaakt state-drift) | Niet van toepassing |
| Basis OS-hardening en standaard agents | Alleen image-referentie selecteren | Optioneel bij mutable servers | Voorkeur (vooraf ingebakken) |
| Applicatiespecifieke OS-configuratie | Niet doen | Primair eigenaar (idempotente rollen) | Alleen als configuratie statisch is |
| Dynamische inventarisatie (IP's/tags) | Publiceert tags en metadata | Leest dynamische inventory uit cloud/hypervisor | Niet van toepassing |
| Periodieke drift-correctie op OS | Niet geschikt | Primair eigenaar (pull/scheduled run) | Via periodieke vervanging |

## Aanpak en sjabloon

Koppel beide werelden losjes via **cloud-tags en dynamische inventory** in plaats van hardgecodeerde IP-lijsten of directe `remote-exec`-aanroepen. IaC maakt de machine aan met gestandaardiseerde tags (zoals `role=appserver`, `env=prod`), waarna de configuratiemanager die tags uitleest om automatisch de juiste rollen of DSC-configuraties toe te passen.

```text safe
Koppelingspatroon IaC + Configuration Management (losjes gekoppeld)
Stap 1: Provisioning (Terraform / OpenTofu / Bicep)
  - Maakt VM, netwerkinterface, schijven en Managed Identity aan
  - Zet verplichte metadata-tags:
      env  = "prod"
      role = "iis-web"
      os   = "windows-2025"
  - Voert uitsluitend minimale bootstrap uit (cloud-init / VM extension voor agent-registratie)

Stap 2: Overdracht (geen hardgecodeerde hosts-bestanden)
  - Dynamische inventory-plugin (bijv. azure_rm / vmware_vm_inventory) leest VMs op basis van tags
  - Of pull-agent (Azure Machine Configuration / Ansible Pull) haalt eigen rol op via tag 'role'

Stap 3: Configuratie & Dag-2-beheer (Ansible / PowerShell DSC)
  - Past rol 'iis-web' idempotent toe (herhaaldelijk draaien geeft 0 wijzigingen als staat klopt)
  - Voert dagelijkse compliance-check uit en rapporteert drift naar centraal dashboard
```

## Voorbeeld

Een Nederlandse zorgorganisatie met een hybride omgeving (VMware on-premises en Azure) beheert 85 Windows- en Linux-servers voor EPD-koppelingen en administratieve applicaties. Voorheen draaide Terraform PowerShell-scripts via `remote-exec`, wat bij netwerkonderbrekingen halve installaties achterliet. Het herontwerp scheidt de lagen strikt.

```text output
Herontwerp Hybride Automatisering (Zorgorganisatie):
- Laag 1 (Terraform):
  * Beheert 85 VMs, NSG's, Storage Accounts en Key Vaults
  * Alle remote-exec provisioners verwijderd (plan/apply-tijd gedaald van 19 naar 3 min)
  * Elke VM krijgt tags: { env: "acc", os: "linux", role: "hl7-broker" }
- Laag 2 (Ansible voor Linux / PowerShell DSC voor Windows):
  * Ansible Automation Platform gebruikt dynamische inventory op tag 'role'
  * Playbook 'hl7-broker' configureert firewalld, certificaten en systemd-service
  * Windows-servers halen DSC-baseline op via Azure Machine Configuration (elke 15 min)
- Governance:
  * Regel in code-review: Ansible mag geen cloud-resources aanmaken; Terraform wijzigt
    geen configuratiebestanden binnen /etc of C:\ProgramData
```

## Veelvoorkomende fouten

- **IaC-provisioners (`local-exec`/`remote-exec`) gebruiken voor volledige serverconfiguratie**: bij een mislukte scriptstap blijft de resource in een "tainted" staat achter en moet soms de hele VM vernietigd worden om opnieuw te proberen.
- **Beide tools dezelfde firewall of netwerkinstelling laten beheren**: IaC herstelt de NSG-regel terwijl een Ansible-playbook die weer overschrijft, wat leidt tot een eindeloze pingpong van wijzigingen.
- **Niet-idempotente shell-commando's in playbooks verstoppen**: commando's zoals `echo "regel" >> /etc/config` voegen bij elke run dubbele regels toe en breken de voorspelbaarheid van Configuration Management.
- **Handmatige hosts-bestanden bijhouden naast IaC**: zodra een VM opnieuw wordt aangemaakt met een nieuw IP-adres, faalt de configuratierun of raakt een verkeerde server geconfigureerd.

## Controle achteraf

- Draai een configuratierun (Ansible/DSC) twee keer achter elkaar op dezelfde server en controleer dat de tweede run exact `0 changed` rapporteert (idempotentie).
- Verifieer via een code-audit dat IaC-repositories geen complexe OS-configuratiescripts bevatten en dat CM-playbooks geen cloudinfrastructuur aanmaken.
- Controleer dat een nieuw door IaC aangemaakte VM automatisch binnen de afgesproken tijd in de dynamische inventory verschijnt.
- Bevestig dat credentials voor Ansible/DSC veilig uit een centrale kluis komen en niet als platte tekst in inventory- of variabelenbestanden staan.
---
id: ontwerp-branching-strategie-trunk-vs-gitflow
title: Git branching-strategie kiezen voor infrastructuur- en applicatieteams
category: ontwerp
subcategory: Beheerprocessen
description: Besliskader voor het kiezen en inrichten van een passende Git branching-strategie (Trunk-Based Development versus GitFlow) voor applicatie- en infrastructuurcode.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, DevOps, Git]
tags: [git, branching, trunk-based, gitflow, pull-request, feature-flags, release-management, merge-conflicten, ci-cd, samenwerking]
wp: [P2-K2-W1, B1-K3-W1]
related: [ontwerp-documentatie-as-code-markdown-git-review, ontwerp-ephemeral-environments-pr-previews, ontwerp-cicd-pipeline-beveiliging-gates, itil-release-deployment-management]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De gekozen Git branching-strategie bepaalt direct hoe snel teams wijzigingen kunnen integreren, hoe vaak merge-conflicten ontstaan en hoe overzichtelijk het releaseproces blijft. Een verkeerde strategie voor het type team of product — bijvoorbeeld zwaar GitFlow voor een continu uitrollende cloud-API of onbeschermde trunk-commits zonder tests — veroorzaakt vertraging, regressies en onduidelijkheid over wat er daadwerkelijk op productie draait.

## Ontwerpprincipes en afwegingen

Kies altijd de eenvoudigste branching-strategie die past bij het release-ritme en het aantal parallel ondersteunde productieversies. Voor SaaS-applicaties, microservices en Infrastructure as Code is Trunk-Based Development (TBD) met kortlevende feature-branches vrijwel altijd superieur, omdat integratie continu plaatsvindt. GitFlow past vooral wanneer een organisatie meerdere oudere versies parallel moet onderhouden (zoals on-premises pakketsoftware).

| Criterium | Trunk-Based Development (TBD) | GitHub Flow / Environment-branches | GitFlow (`main`, `develop`, `release/*`, `hotfix/*`) |
| --- | --- | --- | --- |
| Levensduur feature-branch | Zeer kort (< 1 tot 2 dagen) | Kort tot middellang (dagen) | Lang (vaak weken) |
| Risico op merge-conflicten | Zeer laag | Laag tot gemiddeld | Hoog (vooral bij terugmergen `release`/`hotfix`) |
| Ondersteuning meerdere versies | Alleen met release-tags of korte release-branch | Beperkt (gericht op één productieversie) | Hoog (geschikt voor versie 1.x, 2.x en 3.x naast elkaar) |
| Vereiste testautomatisering | Hoog (sterke CI en vaak feature flags nodig) | Gemiddeld tot hoog | Lager mogelijk, maar duurder door handmatige regressie |
| Geschikt voor IaC / Cloud | Uitstekend (met mappen per omgeving) | Goed, maar pas op voor langlevende env-branches | Af te raden (veroorzaakt ernstige state- en config-drift) |

## Aanpak en sjabloon

Leg de gekozen strategie vast in branch-protection-regels op het Git-platform, zodat afspraken technisch worden afgedwongen. Gebruik voor infrastructuurcode liever Trunk-Based Development waarbij `main` de gewenste staat van alle omgevingen in aparte mappen bevat (`dev/`, `acc/`, `prod/`), in plaats van langlevende branches per omgeving (`dev`-branch, `prod`-branch) die onvermijdelijk uit elkaar groeien.

```text safe
Ontwerpsjabloon Trunk-Based Development met kortlevende branches
1. Branch-structuur:
   - main               : altijd deployable, beschermd, geen directe pushes toegestaan
   - feat/<ticket>-kort : kortlevende branch (maximaal 2 werkdagen), klein en gefocust
   - fix/<ticket>-kort  : bugfix of spoedherstel via dezelfde review-route

2. Verplichte Branch Protection op 'main':
   - Pull Request verplicht met minimaal 1 goedkeuring (CODEOWNERS voor kritieke paden)
   - Verplichte statuschecks groen (lint, unit-tests, security-scan / terraform plan)
   - Squash-merge of lineaire historie (voorkomt rommelige merge-commits)
   - Automatisch verwijderen van feature-branch direct na merge

3. Omgaan met onvoltooide functionaliteit:
   - Gebruik feature flags (applicaties) of aparte omgevingsmappen (IaC)
   - Merge kleine, veilige stappen dagelijks in plaats van één mega-PR na drie weken
```

## Voorbeeld

Een middelgrote Nederlandse gemeente heeft zowel een platformteam (IaC voor Azure) als een leverancier die een on-premises registratiepakket onderhoudt. Voorheen gebruikten beide teams GitFlow met aparte branches voor `ontwikkel`, `test`, `acceptatie` en `productie`. Bij het platformteam leidde dit maandelijks tot merge-conflicten en ontbrekende firewallregels.

```text output
Nieuwe branching-keuze per team (Gemeente):
1. Platformteam (Azure IaC & Kubernetes-config):
   - Overstap van GitFlow naar Trunk-Based Development op 'main'
   - Omgevingen gescheiden via mappen (/dev, /acc, /prod) + CODEOWNERS op /prod
   - Gemiddelde PR-doorlooptijd: van 4,5 dagen gedaald naar 6 uur
   - Merge-conflicten op IaC-configuratie: met 85% afgenomen

2. Applicatieteam (Lokaal geïnstalleerd desktop/server-pakket met jaarlijkse releases):
   - Behoudt vereenvoudigde release-branches (release/v4.2, release/v4.3)
   - Reden: ketenpartners draaien twee versies parallel en vereisen gerichte security-patches
```

## Veelvoorkomende fouten

- **Langlevende omgevingsbranches (`dev`, `acc`, `prod`) gebruiken voor IaC**: wijzigingen worden ge-cherry-picked tussen branches, waardoor acceptatie en productie ongemerkt structureel van elkaar gaan afwijken.
- **Trunk-Based Development invoeren zonder betrouwbare geautomatiseerde tests**: zonder snelle CI-validatie raakt de `main`-branch voortdurend defect en blokkeren ontwikkelaars elkaar.
- **Enorme pull requests van duizenden regels aanbieden**: reviewers klikken door vermoeidheid blind op "Approve" ("LGTM"), waardoor fouten en kwetsbaarheden ongezien in `main` belanden.
- **Spoedwijzigingen (hotfixes) rechtstreeks op productie of zonder PR pushen**: de tijdelijke oplossing wordt later overschreven bij de volgende reguliere release, waardoor dezelfde storing terugkeert.

## Controle achteraf

- Controleer of directe pushes en force-pushes op `main` technisch geblokkeerd zijn voor alle gebruikers, inclusief beheerders.
- Meet de gemiddelde levensduur en omvang van pull requests over de afgelopen 30 dagen (streefwaarde bij TBD: < 2 dagen open en < 400 gewijzigde regels).
- Verifieer dat oude, gemergde branches automatisch worden opgeruimd zodat de repository overzichtelijk blijft.
- Controleer of het hotfix-proces is gedocumenteerd en getest zonder de verplichte securitychecks uit te schakelen.
---
id: ontwerp-ephemeral-environments-pr-previews
title: Tijdelijke testomgevingen (ephemeral environments) per pull request ontwerpen
category: ontwerp
subcategory: Cloudontwerp
description: Ontwerpsjabloon voor geautomatiseerde, kortlevende testomgevingen per pull request met strikte isolatie, synthetische testdata en kostenbeheersing.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, DevOps, Cloud]
tags: [ephemeral-environments, pr-previews, otap, testen, kostenbeheer, finops, kubernetes, namespaces, preview-url, automatisering]
wp: [P2-K1-W1, P2-K2-W1]
related: [otap-straat-ontwikkel-test-acceptatie-productie, ontwerp-branching-strategie-trunk-vs-gitflow, ontwerp-infrastructure-as-code-state-beheer, ontwerp-acceptatiecriteria-definition-of-done-infra]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In traditionele OTAP-straten delen meerdere ontwikkelaars en testers één gezamenlijke testomgeving. Dat leidt tot wachtrijen ("wie staat er nu op Test?"), vervuilde testdata en wijzigingen die elkaar onbedoeld verstoren. Met tijdelijke testomgevingen (ephemeral environments) krijgt elke pull request automatisch zijn eigen geïsoleerde preview-omgeving die direct na het sluiten of mergen weer volledig wordt afgebroken.

## Ontwerpprincipes en afwegingen

Een effectieve ephemeral environment is snel op te starten (bij voorkeur binnen 3 tot 5 minuten), volledig geïsoleerd van andere previews en goedkoop in gebruik. Kies daarom voor lichte isolatie (zoals een eigen Kubernetes-namespace of cloud-resourcegroup) en deel zware, trage basiscomponenten (zoals een centrale container-registry of gedeelde ingress-controller) waar dat veilig kan.

| Ontwerpkeuze | Volledig geïsoleerd (eigen cluster/DB-server) | Gedeeld platform + eigen namespace/schema |
| --- | --- | --- |
| Opstarttijd per PR | Langzaam (15 tot 30 minuten) | Snel (2 tot 5 minuten) |
| Cloudkosten | Hoog (eigen compute en managed DB per PR) | Laag (resource quota's op gedeeld dev-cluster) |
| Isolatieniveau | Maximaal (ook infrastructuurwijzigingen testbaar) | Hoog op applicatieniveau (eigen URL, pods, DB-schema) |
| Geschikt voor | Platform- en IaC-wijzigingen met hoge impact | Webapplicaties, API's, frontend- en ketentesten |

## Aanpak en sjabloon

Richt altijd zowel het **aanmaakpad** als een waterdicht **opruimpad** (garbage collection) in. Naast de automatische trigger bij `pull_request: closed` hoort er een dagelijkse opruimtaak (TTL-reaper) te draaien die vergeten omgevingen ouder dan bijvoorbeeld 72 uur automatisch verwijdert. Gebruik bovendien nooit ongeanonimiseerde productiedata in tijdelijke omgevingen.

```yaml
# Ontwerpsjabloon Ephemeral Environment per Pull Request
ephemeral_env_design:
  naming_convention: "pr-<pr_number>"
  preview_url: "https://pr-<pr_number>.preview.intern.voorbeeld.nl"
  lifecycle:
    create_on: "pull_request opened / synchronize (optioneel label: 'preview')"
    update_on: "nieuwe commit op PR-branch"
    destroy_on:
      - "pull_request merged of closed"
      - "TTL-reaper: inactief > 72 uur"
      - "Nachtelijke pauze: schaal naar 0 pods tussen 19:00 en 07:00"
  isolation_and_limits:
    namespace_quota: { cpu: "2 cores", memory: "4Gi", max_pods: 10 }
    network_policy: "default-deny tussen PR-namespaces onderling"
    data_seeding: "Synthetische seed-dataset (< 50 MB), 0 persoonsgegevens (AVG)"
  access_control:
    authentication: "SSO / VPN verplicht (geen publiek indexeerbare preview-URL's)"
```

## Voorbeeld

Een Nederlandse e-commerce-organisatie (MKB) heeft drie scrumteams die werken aan één webshop en klantportaal. Product Owners moesten voorheen dagen wachten tot een feature op de gezamenlijke Acceptatie-omgeving stond om visueel akkoord te geven. Met PR-previews op het ontwikkel-Kubernetes-cluster krijgt elke PR nu binnen vier minuten een eigen beveiligde preview-URL.

```text output
PR #842 (Checkout-kortingscode aanpassing) - Preview Lifecycle:
10:12:04 - PR geopend -> CI bouwt image 'webshop:pr-842-b19e2a'
10:14:22 - Namespace 'pr-842' + tijdelijke PostgreSQL-container met seed-data gestart
10:15:10 - Bot plaatst reactie in PR:
           "Preview gereed: https://pr-842.preview.intern.winkel.nl (toegang via Entra SSO)"
10:15:40 - Geautomatiseerde end-to-end rooktest (Playwright) slaagt: 14/14 scenario's
11:05:00 - Product Owner test de kortingscode live en keurt PR goed
11:12:15 - PR gemerged -> opruimjob verwijdert namespace 'pr-842' en DNS-record
Totale cloudkosten van deze preview-omgeving: € 0,14
```

## Veelvoorkomende fouten

- **Alleen opruimen bij een geslaagde merge**: als een pull request wordt gesloten zonder merge of als de opruimjob faalt, blijven "zombie-omgevingen" maandenlang ongemerkt cloudkosten maken.
- **Preview-omgevingen publiek bereikbaar maken zonder authenticatie**: zoekmachines indexeren testpagina's of aanvallers misbruiken onafgewerkte endpoints en kwetsbare testcode.
- **Echte productiedata kopiëren naar elke PR-omgeving**: dit is vrijwel altijd in strijd met de AVG, vertraagt de opstarttijd enorm en vergroot het datalekrisico bij elke tijdelijke omgeving.
- **Geen resource-limieten of quota's instellen**: tien tegelijk openstaande pull requests kunnen het gedeelde ontwikkelcluster volledig uitputten, waardoor alle teams stilvallen.

## Controle achteraf

- Test zowel het aanmaken als het volledig afbreken van een PR-omgeving (inclusief DNS-records, TLS-certificaten, volumes en databaseschema's) bij zowel merge als sluiten.
- Controleer dat de TTL-opruimtaak aantoonbaar wees-omgevingen detecteert en verwijdert.
- Verifieer dat een preview-URL vanaf het publieke internet zonder VPN of SSO een `401/403`-melding teruggeeft.
- Monitor de maandelijkse cloudkosten van alle `pr-*`-resources via een aparte kosten-tag (`cost-center: ephemeral-pr`).
---
id: ontwerp-dora-metrics-leverprestaties-meten
title: DORA-metrieken inrichten voor continu verbeteren van IT-leverprestaties
category: ontwerp
subcategory: Governance en advies
description: Praktisch ontwerpkader om de vier DORA-metrieken (Deployment Frequency, Lead Time, CFR en MTTR) betrouwbaar te meten zonder perverse prikkels.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, DevOps, Governance]
tags: [dora, metrieken, deployment-frequency, lead-time, cfr, mttr, devops, continu-verbeteren, kpi, waardestroom]
wp: [P2-K1-W2, B1-K3-W1]
related: [itil-release-deployment-management, veilige-releasepatronen-bluegreen-canary, ontwerp-internal-developer-platform-idp, ontwerp-acceptatiecriteria-definition-of-done-infra]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel IT-organisaties investeren in CI/CD, cloud en automatisering, maar sturen nog steeds op output-cijfers zoals aantallen gesloten tickets of gewerkte uren. De vier DORA-metrieken (DevOps Research and Assessment) bieden een wetenschappelijk onderbouwd raamwerk dat snelheid én stabiliteit in balans meet. Met een goed meetontwerp spoor je echte knelpunten in het leverproces op en stuur je feitelijk op continue verbetering.

## Ontwerpprincipes en afwegingen

De kracht van DORA zit in de combinatie van twee snelheidsmetrieken (Deployment Frequency en Lead Time for Changes) en twee stabiliteitsmetrieken (Change Failure Rate en Failed Deployment Recovery Time / MTTR). Meet ze altijd gezamenlijk: sneller uitrollen ten koste van stabiliteit valt direct op via een stijgende Change Failure Rate. Gebruik DORA uitsluitend voor verbetering op team- en waardestroomniveau, nooit als individuele beoordelingsnorm.

| DORA-metriek | Definitie | Richtwaarde Gemiddeld | Richtwaarde Hoog / Elite | Primaire databron |
| --- | --- | --- | --- | --- |
| Deployment Frequency (DF) | Hoe vaak succesvolle releases naar productie gaan | 1x per week tot 1x per maand | Dagelijks tot meerdere keren per dag | CI/CD-deployment-events |
| Lead Time for Changes (LT) | Tijd van eerste commit tot draaiend in productie | 1 week tot 1 maand | Minder dan 1 dag (Elite: < 1 uur) | Git-commits + CI/CD-timestamps |
| Change Failure Rate (CFR) | Percentage productiereleases dat een incident of rollback veroorzaakt | 15% tot 30% | 0% tot 15% (streef < 5%) | CI/CD + ITSM-incidenten/rollbacks |
| Recovery Time (MTTR) | Tijd om een productiestoring na een foutieve wijziging te herstellen | 1 dag tot 1 week | Minder dan 1 dag (Elite: < 1 uur) | Monitoring/alerting + ITSM-oplostijd |

## Aanpak en sjabloon

Automatiseer de dataverzameling rechtstreeks vanuit bestaande systemen (Git, CI/CD-pipeline en ITSM/incidentbeheer) in plaats van handmatige spreadsheets. Handmatige registratie kost tijd, is foutgevoelig en nodigt uit tot verfraaien van cijfers. Koppel elke productiedeployment aan een uniek release-ID of commit-SHA, zodat incidenten eenduidig aan een wijziging kunnen worden gerelateerd.

```text safe
Ontwerpsjabloon Geautomatiseerde DORA-meetketen
1. Event-bronnen (geautomatiseerd verzameld via webhooks/API):
   - Git-platform     : timestamp van eerste commit op branch + merge-timestamp
   - CI/CD / GitOps   : timestamp van geslaagde 'deploy-prod' + release-tag + servicenaam
   - Incident/ITSM    : incident met vlag 'caused_by_change=true' + gekoppeld release-ID
                        + timestamp detectie en timestamp herstel

2. Rekenregels (per team/service, voortschrijdend gemiddelde over 30 en 90 dagen):
   - DF   = Aantal geslaagde prod-deployments / periode
   - LT   = Mediaan van (t_deploy_prod - t_eerste_commit)  [mediaan voorkomt scheef beeld door uitschieters]
   - CFR  = (Aantal deployments met incident of rollback / totaal aantal deployments) x 100%
   - MTTR = Mediaan van (t_hersteld - t_gedetecteerd) voor P1/P2-storingen

3. Governance-afspraken tegen gaming (Goodhart's Law):
   - Geen onderlinge ranglijsten (leaderboards) tussen teams met verschillende context
   - Trends per kwartaal bespreken in de team-retrospective voor procesverbetering
   - Combineer met werkdruk-/tevredenheidssignaal (geen snelheid afdwingen via overwerk)
```

## Voorbeeld

Een Nederlandse onderwijsinstelling meet voor het eerst de DORA-metrieken voor het team dat het studentenportaal beheert. De cijfers maken direct zichtbaar waar de echte vertraging zit: niet bij het programmeren, maar bij een handmatige tweewekelijkse CAB-vergadering en trage regressietesten.

```text output
DORA-nulmeting vs. meting na 2 kwartalen (Studentenportaal):
Metriek              | Nulmeting (Q1)     | Na verbetering (Q3) | Genomen maatregel
---------------------+--------------------+---------------------+----------------------------------
Deployment Frequency | 1x per 3 weken     | 3x per week         | Standaardchanges geautomatiseerd
Lead Time (mediaan)  | 16 dagen           | 1,4 dagen           | Kleinere PR's + automatische tests
Change Failure Rate  | 22%                | 6%                  | Canary-uitrol + rooktesten
Recovery Time (MTTR) | 5,5 uur            | 28 minuten          | Gestandaardiseerde GitOps-rollback

Belangrijkste inzicht:
- 78% van de oorspronkelijke Lead Time bestond uit wachttijd op handmatige goedkeuring
  en gedeelde testomgevingen, niet uit ontwikkeltijd.
```

## Veelvoorkomende fouten

- **DORA gebruiken als prestatiedoel voor individuele medewerkers of teamranglijsten**: zodra een metriek een target wordt, gaan teams cijfers manipuleren (bijvoorbeeld lege deployments doen voor hogere DF of incidenten niet meer als change-gerelateerd registreren).
- **Gemiddelden gebruiken in plaats van de mediaan voor Lead Time en MTTR**: één langlopende branch van drie maanden vertekent het gemiddelde van vijftig snelle wijzigingen volledig.
- **Alleen op snelheid sturen zonder stabiliteit mee te wegen**: teams schrappen test- en securitygates om sneller uit te rollen, waarna het aantal productiestoringen sterk stijgt.
- **Complexe maatwerk-dashboards bouwen voordat de definities kloppen**: als team A "incident" anders definieert dan team B, ontstaan eindeloze discussies over de cijfers in plaats van over echte knelpunten.

## Controle achteraf

- Controleer of alle vier de DORA-metrieken automatisch worden opgebouwd uit brongegevens zonder handmatige tussenkomst.
- Verifieer dat elk team dezelfde heldere definitie hanteert voor wat geldt als een "productiedeployment" en een "mislukte wijziging".
- Beoordeel tijdens een retrospective of de cijfers daadwerkelijk leiden tot concrete procesverbeteringen (zoals kortere wachttijden of betere rollbacks).
- Controleer dat de metrieken op team- of waardestroomniveau worden gepresenteerd en niet herleidbaar zijn tot individuele beoordelingsscores.
