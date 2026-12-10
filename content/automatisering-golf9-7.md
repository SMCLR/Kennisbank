---
id: auto-gha-matrix-strategy-reusable-workflows
title: Schaalbare GitHub Actions bouwen met strategy.matrix en Reusable Workflows
category: automatisering
subcategory: CI/CD
description: Test- en buildpipelines schalen over meerdere versies en besturingssystemen met strategy.matrix en centrale logica hergebruiken via workflow_call.
kind: procedure
platform: GitHub Actions
difficulty: gemiddeld
tech: [GitHub Actions, YAML, CI/CD]
tags: [GitHub Actions, matrix, strategy, reusable workflows, workflow_call, DRY, parallel, fail-fast, YAML, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [ci-cd-github-actions-basis, auto-gha-environments-approvals-secrets, github-actions-third-party-actions-sha-pinnen, auto-cicd-act-lokaal-workflows-testen]
status: practice
errorcodes: []
source: GitHub Docs — Using a matrix & Reusing workflows | https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/running-variations-of-jobs-in-a-workflow | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een organisatie tientallen repositories beheert of software moet testen op meerdere OS- en runtime-versies, leidt het kopiëren van workflowbestanden snel tot onderhoudsproblemen. Met `strategy.matrix` voer je één jobdefinitie parallel uit over alle gewenste combinaties. Met Reusable Workflows (`on: workflow_call`) centraliseer je standaard build-, lint- en releasepipelines in één repository, zodat teams deze met een paar regels YAML aanroepen.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `strategy.matrix` | Genereert automatisch jobs voor elke combinatie van variabelen | Testen op meerdere Node-, Python- of OS-versies |
| `matrix.include` / `exclude` | Voegt uitzonderingen toe of sluit combinaties uit | Extra vlag meegeven voor één OS of verouderde combinatie overslaan |
| `strategy.fail-fast` | Bepaalt of lopende matrix-jobs stoppen bij de eerste fout (standaard `true`) | Op `false` zetten zodat je alle falende varianten in één run ziet |
| `strategy.max-parallel` | Beperkt het aantal gelijktijdige matrix-jobs | Voorkomen dat self-hosted runners of API-limieten overbelast raken |
| `on: workflow_call` | Maakt een workflow aanroepbaar vanuit andere workflows | Centrale CI-templates met getypeerde `inputs`, `secrets` en `outputs` |
| `secrets: inherit` | Geeft alle secrets van de aanroepende workflow automatisch door | Alleen gebruiken binnen dezelfde vertrouwde organisatie |

## Stappenplan en voorbeeldscript

Maak eerst een herbruikbare workflow aan in `.github/workflows/reusable-ci.yml`. Definieer expliciete `inputs` en minimale `permissions` zodat aanroepende repositories de pipeline veilig kunnen gebruiken.

```yaml
name: Reusable Matrix CI

on:
  workflow_call:
    inputs:
      node-versions:
        description: 'JSON-array met Node.js-versies'
        required: false
        type: string
        default: '["20", "22"]'
      run-e2e:
        description: 'End-to-end tests uitvoeren'
        required: false
        type: boolean
        default: false
    secrets:
      NPM_TOKEN:
        required: false

permissions:
  contents: read

jobs:
  test:
    runs-on: ${{ matrix.os }}
    strategy:
      fail-fast: false
      max-parallel: 4
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: ${{ fromJson(inputs.node-versions) }}
        exclude:
          - os: windows-latest
            node: "20"
        include:
          - os: ubuntu-latest
            node: "22"
            coverage: true
    steps:
      - name: Repository ophalen
        uses: actions/checkout@v4

      - name: Node.js instellen
        uses: actions/setup-node@v4
        with:
          node-version: ${{ matrix.node }}
          cache: npm

      - name: Afhankelijkheden installeren en testen
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
        run: |
          npm ci
          npm test

      - name: E2E-tests uitvoeren indien ingeschakeld
        if: ${{ inputs.run-e2e && matrix.coverage }}
        run: npm run test:e2e
```

Roep deze workflow vervolgens aan vanuit een applicatie-repository in `.github/workflows/ci.yml`. Verwijs bij externe repositories altijd naar een volledige commit-SHA of een vaste release-tag.

```yaml
name: Applicatie CI

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  call-ci:
    uses: organisatie/ci-templates/.github/workflows/reusable-ci.yml@v2.1.0
    with:
      node-versions: '["20", "22"]'
      run-e2e: ${{ github.ref == 'refs/heads/main' }}
    secrets:
      NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
```

## Voorbeeld

```text output
Workflow: Applicatie CI (#142)
├── call-ci / test (ubuntu-latest, 20)     ✓ 1m 12s
├── call-ci / test (ubuntu-latest, 22)     ✓ 1m 48s (coverage + E2E)
└── call-ci / test (windows-latest, 22)    ✓ 2m 05s
Status: 3/3 jobs geslaagd (windows-latest + 20 uitgesloten via exclude)
```

## Veelvoorkomende fouten

- **JSON-typefout bij `fromJson()`**: Een `workflow_call`-input ondersteunt geen direct array-type. Geef de lijst mee als JSON-string met dubbele aanhalingstekens (`'["20", "22"]'`), anders faalt `fromJson()` met een parsefout.
- **Matrix-combinaties overschrijden de limiet**: GitHub Actions staat maximaal 256 jobs per matrix toe. Beperk grote combinaties met `exclude` of splits tests op in aparte workflows.
- **Secrets niet doorgegeven aan herbruikbare workflow**: Zonder expliciete `secrets:`-mapping of `secrets: inherit` zijn secrets in de opgeroepen workflow leeg, wat leidt tot onverklaarbare 401-fouten.
- **Taknaam (`@main`) gebruiken bij externe calls**: Als iemand de centrale template breekt op `main`, falen alle gekoppelde repositories tegelijk. Pin daarom op versie-tags (`@v2.1.0`) of commit-SHA's.

## Controle achteraf

Controleer via de GitHub CLI of alle verwachte matrix-jobs zijn gegenereerd en geslaagd na een push of pull request.

```bash safe
# Laatste workflow-runs en onderliggende matrix-jobs controleren
gh run list --workflow=ci.yml --limit 5
gh run view --job=$(gh run list --workflow=ci.yml --limit 1 --json databaseId --jq '.[0].databaseId') --log-failed
```

---
id: auto-gha-environments-approvals-secrets
title: Productie-deployments beveiligen in GitHub Actions met Environments
category: automatisering
subcategory: CI/CD
description: Releases naar staging en productie gecontroleerd laten verlopen met GitHub Environments, Required Reviewers, deployment branches en Environment Secrets.
kind: procedure
platform: GitHub Actions
difficulty: gemiddeld
tech: [GitHub Actions, OIDC, CI/CD, Security]
tags: [GitHub Actions, Environments, Required Reviewers, Environment Secrets, deployment protection, approvals, wait timer, productie, change management]
wp: [P2-K1-W2, P2-K2-W1]
related: [github-actions-oidc-workload-authenticatie, github-actions-concurrency-deployments, auto-gha-matrix-strategy-reusable-workflows, auto-azdo-yaml-pipelines-templates-gates]
status: practice
errorcodes: []
source: GitHub Docs — Managing environments for deployment | https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder extra beveiligingsregels kan elke wijziging op een feature-branch of een foutieve workflow direct toegang krijgen tot productiesecrets en een ongecontroleerde deployment starten. Met GitHub Actions Environments scheid je omgevingen zoals `staging` en `production`, koppel je secrets uitsluitend aan de bijbehorende omgeving en dwing je handmatige goedkeuring (vierogenprincipe) af voordat een productie-job start.

## Kernonderdelen en opties

| Onderdeel | Functie | Beveiligingswaarde |
| --- | --- | --- |
| `environment:` op jobniveau | Koppelt een job aan een geconfigureerde GitHub Environment | Activeert protection rules en laadt pas na goedkeuring de environment secrets |
| `Required reviewers` | Vereist goedkeuring van 1 tot 6 gebruikers of teams | Voorkomt ongeautoriseerde productie-releases (vierogenprincipe) |
| `Prevent self-review` | Blokkeert dat de indiener zijn eigen deployment goedkeurt | Garandeert functiescheiding bij wijzigingsbeheer |
| `Deployment branches and tags` | Beperkt welke branches of tags mogen deployen (bijv. alleen `main` of `v*`) | Voorkomt dat pull requests productie-secrets kunnen benaderen |
| `Wait timer` | Pauzeert een job X minuten vóór uitvoering (0-43200 min) | Geeft ruimte voor geautomatiseerde rooktests of intrekken van een release |
| `Environment secrets & vars` | Omgevingsspecifieke credentials en configuratiewaarden | Scheidt ontwikkel-, acceptatie- en productiesleutels strikt van elkaar |

## Stappenplan en voorbeeldscript

Configureer eerst de environments (`staging` en `production`) via GitHub Settings > Environments of geautomatiseerd via de GitHub REST API (`gh api`). Schakel op `production` ten minste `Required reviewers` en `Selected branches: main` in.

```bash change
# Environment 'production' aanmaken met branch-beperking en wachttijd via gh CLI
OWNER="organisatie"
REPO="webapplicatie"

gh api --method PUT "repos/${OWNER}/${REPO}/environments/production" \
  -f wait_timer=5 \
  -F prevent_self_review=true \
  -f "deployment_branch_policy[protected_branches]=false" \
  -f "deployment_branch_policy[custom_branch_policies]=true"

# Alleen branch 'main' toestaan voor deployments naar production
gh api --method POST "repos/${OWNER}/${REPO}/environments/production/deployment-branch-policies" \
  -f name="main" \
  -f type="branch"
```

Bouw daarna een release-workflow in `.github/workflows/deploy.yml` met `concurrency` zodat twee deployments naar dezelfde omgeving elkaar niet overlappen.

```yaml
name: Build en Deploy

on:
  push:
    branches: [main]

permissions:
  contents: read
  id-token: write

jobs:
  deploy-staging:
    runs-on: ubuntu-latest
    environment:
      name: staging
      url: https://staging.voorbeeld.nl
    concurrency:
      group: deploy-staging
      cancel-in-progress: false
    steps:
      - uses: actions/checkout@v4
      - name: Deploy naar staging
        env:
          DEPLOY_ENDPOINT: ${{ vars.DEPLOY_ENDPOINT }}
          DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
        run: ./scripts/deploy.sh --env staging

  deploy-production:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://www.voorbeeld.nl
    concurrency:
      group: deploy-production
      cancel-in-progress: false
    steps:
      - uses: actions/checkout@v4
      - name: Deploy naar productie
        env:
          DEPLOY_ENDPOINT: ${{ vars.DEPLOY_ENDPOINT }}
          DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
        run: ./scripts/deploy.sh --env production
```

## Voorbeeld

```text output
Workflow: Build en Deploy (#89)
├── deploy-staging       ✓ Geslaagd (https://staging.voorbeeld.nl)
└── deploy-production    ⏸ Wacht op goedkeuring
    Environment: production
    Reviewers vereist: @team-platform-leads
    Branch-controle: main (toegestaan)
    Wait timer: 5 minuten na goedkeuring
```

## Veelvoorkomende fouten

- **Productiesecrets op repository-niveau opslaan**: Repository-secrets zijn beschikbaar voor elke job zonder environment-check. Verplaats productie-credentials altijd naar de specifieke Environment.
- **`cancel-in-progress: true` bij deployments**: Het halverwege afbreken van een lopende infrastructuur- of database-deployment kan een omgeving in een half-geüpdatete staat achterlaten. Gebruik bij deployments altijd `cancel-in-progress: false`.
- **Vergeten van branch-beperkingen**: Zonder `Deployment branches` kan een pull request met een aangepaste workflow proberen de `production`-environment aan te roepen. Beperk productie altijd tot `main` of beschermde release-tags.
- **Geen OIDC gebruiken waar mogelijk**: Statische `DEPLOY_TOKEN`-secrets verouderen en kunnen lekken. Koppel Environments waar mogelijk aan cloud-OIDC (Azure Federated Credentials of AWS IAM Role) waarbij de subject-claim expliciet `environment:production` controleert.

## Controle achteraf

Verifieer met de GitHub CLI welke beveiligingsregels en secrets aan een environment gekoppeld zijn zonder de waarden van secrets zichtbaar te maken.

```bash safe
# Environment-configuratie en gekoppelde branch-policies controleren
gh api "repos/organisatie/webapplicatie/environments/production" \
  --jq '{name: .name, protection_rules: .protection_rules, policy: .deployment_branch_policy}'

# Lijst met ingestelde secret-namen (alleen metadata, geen waarden)
gh secret list --env production
```

---
id: auto-gha-self-hosted-runners-beveiliging
title: Self-hosted GitHub Actions runners veilig inrichten en beheren
category: automatisering
subcategory: CI/CD
description: Ephemeral self-hosted runners opzetten met netwerkisolatie, minimale OS-rechten en runner-groepen om supply-chain-risico's te beperken.
kind: procedure
platform: GitHub Actions / Linux
difficulty: gevorderd
tech: [GitHub Actions, Linux, systemd, Security]
tags: [self-hosted runner, ephemeral, GitHub Actions, netwerkisolatie, systemd, hardening, runner groups, ARC, security, CI/CD]
wp: [P2-K1-W2, B1-K3-W2]
related: [ci-cd-github-actions-basis, github-actions-cache-trust-boundary, auto-gha-environments-approvals-secrets, auto-gha-matrix-strategy-reusable-workflows]
status: practice
errorcodes: []
source: GitHub Docs — Security hardening & Autoscaling with self-hosted runners | https://docs.github.com/en/actions/hosting-your-own-runners/managing-self-hosted-runners/about-self-hosted-runners | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sommige workloads vereisen toegang tot interne netwerken, specifieke hardware (GPU's), grote lokale caches of strengere dataverblijfseisen dan GitHub-hosted runners bieden. Een slecht ingerichte self-hosted runner vormt echter een groot beveiligingsrisico: als een job persistente wijzigingen achterlaat of onbeperkt toegang heeft tot het bedrijfsnetwerk, kan één kwaadaardige dependency de runner permanent compromitteren. Met ephemeral runners, gescheiden runner-groepen en strikte netwerksegmentatie beperk je de impact drastisch.

## Kernonderdelen en opties

| Onderdeel | Functie | Beveiligingsadvies |
| --- | --- | --- |
| `--ephemeral` vlag | Registreert de runner voor exact één job en verwijdert daarna de registratie | Altijd combineren met een schone VM-snapshot of container (bijv. Kubernetes ARC) |
| Runner Groups | Bepaalt welke repositories of workflows een runner mogen gebruiken | Scheid productie-deploy-runners van algemene build-runners; nooit voor publieke repo's |
| Niet-root serviceaccount | Draait de runner onder een beperkte Linux-gebruiker zonder `sudo` | Voorkomt dat een gecompromitteerde build de host-VM overneemt |
| Egress-firewall | Beperkt uitgaand netwerkverkeer tot GitHub API en vereiste registries | Blokkeert datalekken en ongewenste verbindingen naar interne management-VLAN's |
| `runs-on` labels | Stuurt jobs naar specifieke runners op basis van labels | Gebruik duidelijke labels zoals `[self-hosted, linux, x64, prod-deploy]` |

## Stappenplan en voorbeeldscript

Maak op een toegewijde Linux-VM (bij voorkeur een automatisch herschapen image) een aparte systeemgebruiker aan zonder root- of sudo-rechten en installeer de GitHub Actions runner met `--ephemeral`.

```bash change
# 1. Aparte gebruiker zonder login-shell en werkmap aanmaken
sudo useradd --system --create-home --home-dir /opt/actions-runner --shell /usr/sbin/nologin gha-runner
sudo mkdir -p /opt/actions-runner
sudo chown -R gha-runner:gha-runner /opt/actions-runner

# 2. Runner-pakket downloaden en SHA256-checksum controleren (vervang versie en hash door actuele release)
RUNNER_VER="2.321.0"
cd /opt/actions-runner
sudo -u gha-runner curl -fLo "actions-runner-linux-x64-${RUNNER_VER}.tar.gz" \
  "https://github.com/actions/runner/releases/download/v${RUNNER_VER}/actions-runner-linux-x64-${RUNNER_VER}.tar.gz"

echo "<VERWACHTE_SHA256_HASH>  actions-runner-linux-x64-${RUNNER_VER}.tar.gz" | sha256sum -c -
sudo -u gha-runner tar xzf "actions-runner-linux-x64-${RUNNER_VER}.tar.gz"

# 3. Runner configureren in ephemeral-modus (registratietoken via omgeving ophalen, niet hardcoden)
sudo -u gha-runner ./config.sh \
  --url "https://github.com/organisatie" \
  --token "${RUNNER_REG_TOKEN}" \
  --runnergroup "internal-prod-deploy" \
  --labels "linux,x64,internal-prod" \
  --work "_work" \
  --ephemeral \
  --unattended
```

Start de runner via een geharde `systemd`-unit zodat het besturingssysteem extra kernel-restricties afdwingt en de VM of container na afloop van één job opnieuw wordt opgebouwd.

```ini
[Unit]
Description=GitHub Actions Ephemeral Runner
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=gha-runner
Group=gha-runner
WorkingDirectory=/opt/actions-runner
ExecStart=/opt/actions-runner/run.sh
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/opt/actions-runner
Restart=no

[Install]
WantedBy=multi-user.target
```

## Voorbeeld

```text output
√ Connected to GitHub
Current runner version: '2.321.0'
2026-12-09 14:10:02Z: Listening for Jobs
2026-12-09 14:11:18Z: Running job: deploy-internal-api
2026-12-09 14:12:41Z: Job deploy-internal-api completed with result: Succeeded
2026-12-09 14:12:42Z: Ephemeral runner has finished its job and is exiting.
```

## Veelvoorkomende fouten

- **Self-hosted runners koppelen aan publieke repositories**: Iedereen kan een fork en pull request openen die eigen code op jouw interne runner uitvoert. Gebruik self-hosted runners uitsluitend voor private repositories.
- **Persistente runners hergebruiken zonder opschoning**: Zonder `--ephemeral` en een schone herstart blijven achtergelaten bestanden, omgevingsvariabelen of achtergrondprocessen uit eerdere jobs aanwezig voor de volgende job.
- **Docker-socket (`/var/run/docker.sock`) direct mounten**: Toegang tot de host Docker-socket staat praktisch gelijk aan volledige `root`-toegang op de hostmachine. Gebruik liever rootless containers, Kaniko of geïsoleerde VM's.
- **Statisch registratietoken opslaan in scripts**: Registratietokens verlopen na één uur. Gebruik voor automatische schaling een GitHub App met korte-levensduur-tokens of Actions Runner Controller (ARC) op Kubernetes.

## Controle achteraf

Controleer of de runner als niet-root gebruiker draait, de juiste `systemd`-hardening actief is en de runner zich in de verwachte runner-groep bevindt.

```bash safe
# Service-status en security-score van de systemd-unit controleren
systemctl status github-ephemeral-runner.service --no-pager
systemd-analyze security github-ephemeral-runner.service

# Controleren welke runners actief zijn binnen de organisatie
gh api orgs/organisatie/actions/runners --jq '.runners[] | {name, status, labels: [.labels[].name]}'
```

---
id: auto-gitlab-ci-stages-rules-artifacts
title: GitLab CI/CD-pipelines ontwerpen met stages, rules, needs en artifacts
category: automatisering
subcategory: CI/CD
description: Snelle en betrouwbare GitLab CI/CD-pipelines bouwen met .gitlab-ci.yml, voorwaardelijke rules, DAG-uitvoering via needs en gerichte artifacts.
kind: procedure
platform: GitLab CI/CD
difficulty: gemiddeld
tech: [GitLab CI/CD, YAML, Docker, CI/CD]
tags: [GitLab CI, .gitlab-ci.yml, stages, rules, needs, DAG, artifacts, cache, workflow, pipeline]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-gitlab-ci-templates-includes-components, auto-cicd-semantic-release-changelogs, auto-cicd-sbom-cosign-image-signing, git-branching-merge-pull-request-workflow]
status: practice
errorcodes: []
source: GitLab Docs — CI/CD YAML syntax reference | https://docs.gitlab.com/ee/ci/yaml/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een standaard GitLab-pipeline wacht elke stage totdat alle jobs uit de voorgaande stage zijn afgerond, wat bij grotere projecten tot onnodige wachttijden leidt. Door `stages` te combineren met `needs` (Directed Acyclic Graph) starten vervolgjobs zodra hun directe afhankelijkheid klaar is. Met `rules` stuur je nauwkeurig wanneer een job draait (bijvoorbeeld alleen in Merge Requests of bij gewijzigde mappen), en met `artifacts` geef je build-uitvoer en testrapporten betrouwbaar door.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch verschil |
| --- | --- | --- |
| `stages` | Bepaalt de logische volgorde van fasen (bijv. `lint`, `build`, `test`, `deploy`) | Standaard wachten jobs op de volledige vorige stage |
| `needs` | Maakt directe job-afhankelijkheden (DAG) onafhankelijk van stages | Versnelt pipelines; `needs: []` start een job direct zonder wachten |
| `rules` | Vervangt het verouderde `only`/`except` met flexibele `if`/`changes`/`exists`-regels | Regels worden van boven naar beneden geëvalueerd; eerste match wint |
| `workflow:rules` | Bepaalt of een volledige pipeline überhaupt wordt aangemaakt | Voorkomt dubbele pipelines (branch + merge request tegelijk) |
| `artifacts` | Slaat build-resultaten en rapporten op tussen jobs en voor download | Altijd voorzien van `expire_in` om opslagkosten te beheersen |
| `cache` | Hergebruikt gedownloade dependencies (zoals `node_modules` of `.pip`) | Best-effort versnelling; nooit gebruiken om build-output door te geven |

## Stappenplan en voorbeeldscript

Plaats onderstaand `.gitlab-ci.yml`-bestand in de root van de repository. Let op het `workflow:rules`-blok dat dubbele pipelines voorkomt wanneer een branch ook een open Merge Request heeft.

```yaml
workflow:
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
    - if: $CI_COMMIT_TAG

stages:
  - lint
  - build
  - test
  - deploy

default:
  image: node:22-alpine
  interruptible: true

lint-code:
  stage: lint
  needs: []
  cache:
    key:
      files:
        - package-lock.json
    paths:
      - .npm/
    policy: pull-push
  script:
    - npm ci --cache .npm --prefer-offline
    - npm run lint

build-app:
  stage: build
  needs: []
  cache:
    key:
      files:
        - package-lock.json
    paths:
      - .npm/
    policy: pull
  script:
    - npm ci --cache .npm --prefer-offline
    - npm run build
  artifacts:
    paths:
      - dist/
    expire_in: 1 day

unit-tests:
  stage: test
  needs:
    - job: build-app
      artifacts: true
  script:
    - npm ci --cache .npm --prefer-offline
    - npm run test:ci
  artifacts:
    when: always
    reports:
      junit: reports/junit.xml
    expire_in: 7 days

deploy-production:
  stage: deploy
  needs:
    - job: build-app
      artifacts: true
    - job: unit-tests
      artifacts: false
  environment:
    name: production
    url: https://app.voorbeeld.nl
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
      when: manual
  script:
    - ./scripts/deploy.sh dist/
```

## Voorbeeld

```text output
Pipeline #4821 (branch: main, trigger: push)
├── lint-code           ✓ 0m 28s  (gestart via needs: [])
├── build-app           ✓ 0m 42s  (artifacts: dist/ geüpload, 14.2 MB)
├── unit-tests          ✓ 0m 35s  (gestart zodra build-app klaar was; 128 tests OK)
└── deploy-production   ▶ Handmatig (wacht op goedkeuring door Maintainer)
Totale doorlooptijd tot testresultaat: 1m 17s
```

## Veelvoorkomende fouten

- **Dubbele pipelines bij Merge Requests**: Als een job `rules` zonder `workflow:rules` gebruikt, maakt GitLab zowel een branch-pipeline als een MR-pipeline aan. Voeg altijd een `workflow:rules`-blok toe.
- **Cache verwarren met artifacts**: Een cache kan leeg zijn of op een andere runner ontbreken. Gebruik `cache` voor externe packages en `artifacts` voor alles wat je zelf bouwt (`dist/`, binaries, rapporten).
- **Vergeten van `artifacts: false` in `needs`**: Standaard downloadt een job de artifacts van alle jobs in `needs`. Zet `artifacts: false` bij testjobs waarvan je geen bestanden nodig hebt om netwerkverkeer en opstarttijd te besparen.
- **Foutieve `rules`-volgorde**: GitLab stopt bij de eerste regel die waar is. Zet specifieke uitsluitingen (`when: never`) altijd boven bredere regels.

## Controle achteraf

Valideer de syntaxis en de volledig uitgewerkte YAML van `.gitlab-ci.yml` met de GitLab CLI (`glab`) voordat je wijzigingen pusht.

```bash safe
# .gitlab-ci.yml lokaal tegen de GitLab CI Lint API valideren
glab ci lint

# Status en jobs van de laatst gestarte pipeline bekijken
glab ci status --live
```

---
id: auto-gitlab-ci-templates-includes-components
title: Herbruikbare GitLab CI-pipelines bouwen met include, extends en Components
category: automatisering
subcategory: CI/CD
description: Gestandaardiseerde GitLab CI/CD-bouwblokken ontwerpen en centraal beheren met hidden jobs, extends, include en versiebeheerde CI/CD Components.
kind: procedure
platform: GitLab CI/CD
difficulty: gevorderd
tech: [GitLab CI/CD, YAML, CI/CD]
tags: [GitLab CI, include, extends, CI/CD Components, templates, spec inputs, DRY, catalogus, automatisering, YAML]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-gitlab-ci-stages-rules-artifacts, auto-gha-matrix-strategy-reusable-workflows, auto-azdo-yaml-pipelines-templates-gates, auto-cicd-sbom-cosign-image-signing]
status: practice
errorcodes: []
source: GitLab Docs — CI/CD Components & Optimize YAML | https://docs.gitlab.com/ee/ci/components/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer meerdere ontwikkelteams ieder hun eigen `.gitlab-ci.yml` onderhouden, raken security-scans, container-builds en deployment-stappen snel uit de pas. GitLab biedt drie mechanismen om pipeline-logica te hergebruiken: lokale templates met `extends`, centrale bestanden via `include`, en moderne CI/CD Components met getypeerde `spec:inputs` en semantische versiebeheer-releases.

## Kernonderdelen en opties

| Onderdeel | Scope | Voordeel |
| --- | --- | --- |
| Hidden jobs (`.template`) + `extends` | Binnen één project of via `include` | Overschrijft alleen specifieke velden en werkt over meerdere bestanden heen (beter dan YAML-anchors) |
| `include:local` / `include:project` | Lokaal of vanuit een andere GitLab-repository | Snel hergebruiken van gedeelde YAML-bestanden met vaste `ref:` |
| `include:component` | Gecatalogiseerde component-repository | Ondersteunt getypeerde `inputs`, automatische validatie en SemVer-releases |
| `spec:inputs` | Bovenaan een componentbestand | Maakt parameters expliciet met `type`, `default` en optionele regex-validatie |
| `!reference [.job, script]` | Specifieke lijst (zoals `script` of `rules`) overnemen | Voegt herbruikbare stappen in zonder een volledig scriptblok te overschrijven |

## Stappenplan en voorbeeldscript

Maak in een centrale component-repository het bestand `templates/docker-build.yml` aan. Let op: GitLab gebruikt in een componentbestand een `spec:`-header voor de invoerparameters, gevolgd door de jobdefinitie.

```yaml
spec:
  inputs:
    stage:
      type: string
      default: build
    image_tag:
      type: string
      default: "$CI_COMMIT_SHORT_SHA"
    dockerfile:
      type: string
      default: "Dockerfile"
    push_latest:
      type: boolean
      default: false
```

Definieer in hetzelfde componentbestand direct onder de scheidingsregel de bijbehorende hidden job en uitvoerende job met `$[[ inputs.* ]]`-interpolatie:

```yaml
.docker-build-base:
  stage: $[[ inputs.stage ]]
  image:
    name: gcr.io/kaniko-project/executor:v1.23.2-debug
    entrypoint: [""]

container-build:
  extends: .docker-build-base
  script:
    - mkdir -p /kaniko/.docker
    - echo "{\"auths\":{\"$CI_REGISTRY\":{\"auth\":\"$(printf "%s:%s" "$CI_REGISTRY_USER" "$CI_REGISTRY_PASSWORD" | base64 | tr -d '\n')\"}}}" > /kaniko/.docker/config.json
    - |
      DESTINATIONS="--destination ${CI_REGISTRY_IMAGE}:$[[ inputs.image_tag ]]"
      if [ "$[[ inputs.push_latest ]]" = "true" ]; then
        DESTINATIONS="${DESTINATIONS} --destination ${CI_REGISTRY_IMAGE}:latest"
      fi
      /kaniko/executor --context "${CI_PROJECT_DIR}" --dockerfile "$[[ inputs.dockerfile ]]" ${DESTINATIONS}
```

Roep het component vervolgens aan vanuit een applicatie-repository in `.gitlab-ci.yml` en breid indien nodig een lokale job uit met `extends`.

```yaml
stages:
  - build
  - verify

include:
  - component: $CI_SERVER_FQDN/platform/ci-components/docker-build@1.4.0
    inputs:
      stage: build
      image_tag: "$CI_COMMIT_SHORT_SHA"
      push_latest: true

.smoke-test-base:
  stage: verify
  image: curlimages/curl:8.11.0
  retry: 2

verify-health:
  extends: .smoke-test-base
  script:
    - curl --fail --silent --show-error "https://staging.voorbeeld.nl/healthz"
```

## Voorbeeld

```text output
Merged CI/CD configuration (glab ci lint --include-jobs):
- Included component: gitlab.voorbeeld.nl/platform/ci-components/docker-build@1.4.0
- Resolved input stage = "build"
- Resolved input push_latest = true
- Jobs in pipeline: container-build (stage: build), verify-health (stage: verify)
Status: Valid
```

## Veelvoorkomende fouten

- **`$[[ inputs.* ]]` verwarren met `$CI_*` variabelen**: `inputs` worden vóór het starten van de pipeline tijdens het parsen van de YAML ingevuld; CI/CD-variabelen pas tijdens runtime op de runner.
- **Arrays gedeeltelijk proberen te mergen met `extends`**: `extends` voegt objecten (hashes) samen, maar vervangt lijsten zoals `script` of `rules` volledig. Gebruik `!reference` als je losse scriptregels wilt combineren.
- **Componenten pinnen op `@~latest` in productie**: Een major-update van het component kan pipelines onverwacht breken. Pin productie-pipelines op een specifieke tag zoals `@1.4.0` of een minor-range zoals `@1.4`.
- **Vergeten van `stage`-afstemming**: Als een component standaard `stage: build` gebruikt maar de aanroepende pipeline die stage niet definieert, mislukt de pipelinevalidatie. Geef `stage` daarom altijd als input mee.

## Controle achteraf

Controleer de samengevoegde (merged) configuratie in de GitLab Pipeline Editor of via `glab` om zeker te weten dat alle inputs en overgeërfde velden correct zijn ingevuld.

```bash safe
# Samengevoegde YAML controleren inclusief opgehaalde components en includes
glab ci lint --include-jobs
```

---
id: auto-azdo-yaml-pipelines-templates-gates
title: Azure DevOps multi-stage YAML-pipelines opzetten met templates en gates
category: automatisering
subcategory: CI/CD
description: Gestructureerde Azure Pipelines bouwen met stages, herbruikbare YAML-templates, Workload Identity Service Connections en Environment Approvals.
kind: procedure
platform: Azure DevOps
difficulty: gemiddeld
tech: [Azure DevOps, Azure Pipelines, YAML, Azure]
tags: [Azure DevOps, YAML pipelines, templates, Service Connections, Workload Identity, Environments, Approvals, gates, deployment job, CI/CD]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-gha-environments-approvals-secrets, auto-gitlab-ci-templates-includes-components, github-actions-oidc-workload-authenticatie, auto-cicd-semantic-release-changelogs]
status: practice
errorcodes: []
source: Microsoft Learn — Azure Pipelines YAML schema & Templates | https://learn.microsoft.com/en-us/azure/devops/pipelines/process/templates | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Klassieke UI-pipelines in Azure DevOps zijn lastig te reviewen en te versiebeheren. Met multi-stage YAML-pipelines leg je build, test en deployment volledig vast in Git. Door herbruikbare templates te combineren met Azure DevOps Environments, Workload Identity Federation Service Connections en goedkeuringsgates (Approvals & Checks) voorkom je dat code zonder review of buiten onderhoudsvensters naar productie gaat.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktische toepassing |
| --- | --- | --- |
| `stages` / `deployment` job | Verdeelt de pipeline in opeenvolgende fasen met omgevingskoppeling | Koppelt `environment: production` en ondersteunt `runOnce`, `rolling` of `canary` |
| `template:` + `parameters:` | Herbruikbare stage-, job- of step-templates in YAML | Centrale deployment-logica met getypeerde parameters (`string`, `boolean`, `object`) |
| `extends:` template | Dwingt een verplichte basisstructuur af (compliance) | Verplicht security-scans vóór elke deployment via Required Template checks |
| Service Connection (WIF) | Authenticeert veilig tegen Azure via OIDC zonder client secrets | Geen verlopende geheimen meer; machtigingen beperken per pipeline |
| Approvals & Checks | Handmatige goedkeuring, branch-controle en business hours op Environments | Vierogenprincipe en blokkeren van deployments vanaf feature-branches |

## Stappenplan en voorbeeldscript

Maak eerst een herbruikbare deployment-template in `templates/deploy-stage.yml` met strikte parametervalidatie.

```yaml
parameters:
  - name: environmentName
    type: string
  - name: serviceConnection
    type: string
  - name: webAppName
    type: string
  - name: artifactName
    type: string
    default: 'drop'

stages:
  - stage: Deploy_${{ parameters.environmentName }}
    displayName: 'Deploy naar ${{ parameters.environmentName }}'
    jobs:
      - deployment: DeployWebApp
        displayName: 'Web App uitrollen'
        pool:
          vmImage: 'ubuntu-latest'
        environment: ${{ parameters.environmentName }}
        strategy:
          runOnce:
            deploy:
              steps:
                - task: AzureWebApp@1
                  displayName: 'Deploy naar Azure App Service'
                  inputs:
                    azureSubscription: ${{ parameters.serviceConnection }}
                    appType: 'webAppLinux'
                    appName: ${{ parameters.webAppName }}
                    package: '$(Pipeline.Workspace)/${{ parameters.artifactName }}/*.zip'
```

Gebruik deze template in `azure-pipelines.yml` zodat Build, Staging en Productie in één overzichtelijke pipeline staan.

```yaml
trigger:
  branches:
    include:
      - main

pr:
  branches:
    include:
      - main

variables:
  buildConfiguration: 'Release'

stages:
  - stage: Build
    displayName: 'Build en Test'
    jobs:
      - job: BuildJob
        pool:
          vmImage: 'ubuntu-latest'
        steps:
          - task: DotNetCoreCLI@2
            displayName: 'Build en unit tests'
            inputs:
              command: 'test'
              projects: '**/*.Tests.csproj'
              arguments: '--configuration $(buildConfiguration) --collect:"XPlat Code Coverage"'

          - task: DotNetCoreCLI@2
            displayName: 'Publish artefact'
            inputs:
              command: 'publish'
              publishWebProjects: true
              arguments: '--configuration $(buildConfiguration) --output $(Build.ArtifactStagingDirectory)'
              zipAfterPublish: true

          - publish: '$(Build.ArtifactStagingDirectory)'
            artifact: 'drop'

  - template: templates/deploy-stage.yml
    parameters:
      environmentName: 'staging'
      serviceConnection: 'sc-azure-staging-wif'
      webAppName: 'app-portal-stg'

  - template: templates/deploy-stage.yml
    parameters:
      environmentName: 'production'
      serviceConnection: 'sc-azure-prod-wif'
      webAppName: 'app-portal-prd'
```

## Voorbeeld

```text output
Pipeline run #20261209.3 (branch: main)
├── Build (Build en Test)              ✓ 1m 44s (artifact 'drop' gepubliceerd)
├── Deploy_staging                     ✓ 0m 58s (AzureWebApp@1 geslaagd)
└── Deploy_production                  ⏸ Checks in behandeling
    ├── Branch control: refs/heads/main ✓
    ├── Approvals: wacht op 1 goedkeuring uit groep 'Release-Approvers'
    └── Service Connection 'sc-azure-prod-wif': geautoriseerd
```

## Veelvoorkomende fouten

- **Normale `job:` gebruiken in plaats van `deployment:`**: Alleen een `deployment`-job ondersteunt `environment:` en activeert de gekoppelde Approvals & Checks.
- **Compile-time (`${{ }}`) en runtime (`$( )`) expressies door elkaar halen**: `parameters` worden tijdens het compileren van de YAML uitgevouwen met `${{ parameters.naam }}`. Runtime-variabelen zoals `$(Build.ArtifactStagingDirectory)` kun je niet gebruiken in template-paden of `parameters`-keuzes.
- **Service Connection openzetten voor alle pipelines**: Vink "Grant access permission to all pipelines" uit bij productie-Service Connections en autoriseer alleen goedgekeurde release-pipelines.
- **Vergeten van artifact-download in `deployment`-jobs**: Een `deployment`-job downloadt automatisch het `current`-artifact naar `$(Pipeline.Workspace)/<artifactName>`. Een losse `DownloadPipelineArtifact@2`-stap toevoegen is meestal overbodig en vertraagt de job.

## Controle achteraf

Controleer via de Azure CLI met de `azure-devops`-extensie of de pipeline geldig is en welke recente runs zijn uitgevoerd.

```bash safe
# Pipeline-runs en status opvragen via Azure CLI
az pipelines runs list \
  --organization https://dev.azure.com/organisatie \
  --project WebPlatform \
  --top 5 \
  --output table

# Controleren of een specifieke Service Connection op Workload Identity Federation staat
az devops service-endpoint list \
  --organization https://dev.azure.com/organisatie \
  --project WebPlatform \
  --query "[].{Name:name, Type:type, Scheme:authorization.scheme}" \
  --output table
```

---
id: auto-cicd-semantic-release-changelogs
title: Automatisch SemVer, Git-tags en changelogs genereren met semantic-release
category: automatisering
subcategory: CI/CD
description: Volledig geautomatiseerd versienummers verhogen, changelogs bijwerken en releases publiceren op basis van Conventional Commits in CI/CD.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [semantic-release, Git, Conventional Commits, CI/CD]
tags: [semantic-release, SemVer, Conventional Commits, CHANGELOG.md, Git tags, automatische releases, CI/CD, GitHub Actions, versiebeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [git-tags-releases-hooks-precommit, git-branching-merge-pull-request-workflow, auto-gha-matrix-strategy-reusable-workflows, auto-gitlab-ci-stages-rules-artifacts]
status: practice
errorcodes: []
source: semantic-release Documentation | https://semantic-release.gitbook.io/semantic-release/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig versienummers ophogen, `CHANGELOG.md` bijwerken en Git-tags aanmaken kost tijd en leidt vaak tot vergeten releases of inconsistente nummering. Met `semantic-release` en de afspraak Conventional Commits bepaalt je CI/CD-pipeline automatisch of een merge op `main` een `patch`-, `minor`- of `major`-release is, genereert het de release notes en publiceert het direct de tag en GitHub/GitLab Release.

## Kernonderdelen en opties

| Commit-prefix | SemVer-impact | Voorbeeld |
| --- | --- | --- |
| `fix:` | Patch (`1.2.3` -> `1.2.4`) | `fix(auth): verlopen OIDC-token vernieuwen` |
| `feat:` | Minor (`1.2.3` -> `1.3.0`) | `feat(api): paginering toevoegen aan /users` |
| `feat!:` of `BREAKING CHANGE:` | Major (`1.2.3` -> `2.0.0`) | `feat(config)!: oud INI-formaat verwijderd` |
| `chore:`, `docs:`, `refactor:`, `ci:` | Geen nieuwe release | `ci: Node-versie bijwerken naar 22` |
| `--dry-run` | Simuleert versieberekening zonder te pushen | Veilig testen in pull requests of lokaal |

## Stappenplan en voorbeeldscript

Installeer `semantic-release` en de benodigde plugins als devDependencies in het project en maak `.releaserc.json` aan in de root van de repository.

```bash change
# Pakketten installeren voor geautomatiseerde releases en changelog-generatie
npm install --save-dev \
  semantic-release \
  @semantic-release/changelog \
  @semantic-release/git \
  @semantic-release/github
```

Configureer `.releaserc.json` zodat commits worden geanalyseerd, `CHANGELOG.md` wordt bijgewerkt en een GitHub Release wordt aangemaakt.

```json
{
  "branches": ["main"],
  "plugins": [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
    [
      "@semantic-release/changelog",
      {
        "changelogFile": "CHANGELOG.md"
      }
    ],
    [
      "@semantic-release/git",
      {
        "assets": ["CHANGELOG.md", "package.json", "package-lock.json"],
        "message": "chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}"
      }
    ],
    "@semantic-release/github"
  ]
}
```

Voeg een release-job toe in `.github/workflows/release.yml`. Let op `fetch-depth: 0` bij `actions/checkout`, omdat `semantic-release` de volledige Git-historie en eerdere tags nodig heeft.

```yaml
name: Release

on:
  push:
    branches: [main]

permissions:
  contents: write
  issues: write
  pull-requests: write

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - name: Volledige Git-historie ophalen
        uses: actions/checkout@v4
        with:
          fetch-depth: 0
          persist-credentials: false

      - name: Node.js instellen
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Afhankelijkheden installeren
        run: npm ci

      - name: Semantic Release uitvoeren
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: npx semantic-release
```

## Voorbeeld

```text output
[14:32:05] [semantic-release] › ℹ  Found git tag v1.4.2 associated with version 1.4.2 on branch main
[14:32:06] [semantic-release] › ℹ  Found 3 commits since last release
[14:32:06] [semantic-release] › ℹ  Analysis of 3 commits complete: minor release
[14:32:06] [semantic-release] › ℹ  The next release version is 1.5.0
[14:32:08] [semantic-release] › ✔  Published release 1.5.0 on default channel
```

## Veelvoorkomende fouten

- **Shallow clone (`fetch-depth: 1`)**: De standaardinstelling van `actions/checkout` haalt maar één commit op zonder oudere tags. Hierdoor denkt `semantic-release` dat elke run de eerste release (`1.0.0`) is. Zet altijd `fetch-depth: 0`.
- **Branch protection blokkeert `@semantic-release/git`**: Als `main` vereist dat elke wijziging via een Pull Request gaat, mag `GITHUB_TOKEN` de bijgewerkte `CHANGELOG.md` niet direct terugpushen. Gebruik een GitHub App-token met bypass-rechten of laat `@semantic-release/git` weg en publiceer alleen GitHub Releases.
- **Oneindige CI-lus**: Zonder `[skip ci]` in de commit-message van de release-commit triggert de geautomatiseerde commit opnieuw de workflow.
- **Inconsistente commit-berichten door ontwikkelaars**: Als teams geen Conventional Commits gebruiken, worden er geen releases aangemaakt. Dwing de conventie af met `commitlint` in een pre-commit hook of als PR-check op de Pull Request-titel bij squash-merges.

## Controle achteraf

Voer een dry-run uit om te controleren welke versie berekend wordt zonder daadwerkelijk tags aan te maken of te pushen.

```bash safe
# Dry-run uitvoeren om de berekende versie en release notes te inspecteren
npx semantic-release --dry-run --no-ci

# Nieuw aangemaakte tags en laatste release-commit controleren
git fetch --tags
git tag --sort=-v:refname | head -n 5
```

---
id: auto-cicd-renovate-dependabot-updates
title: Afhankelijkheden automatisch bijwerken met Renovate of Dependabot
category: automatisering
subcategory: CI/CD
description: Softwarepakketten, Docker base images, GitHub Actions en Terraform-providers geautomatiseerd up-to-date houden met Renovate of Dependabot zonder PR-overlast.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Renovate, Dependabot, Docker, Terraform]
tags: [Renovate, Dependabot, dependency updates, supply chain, Docker base image, Terraform providers, automerge, CVE, patch management, CI/CD]
wp: [P2-K1-W2, B1-K3-W2]
related: [github-actions-third-party-actions-sha-pinnen, dockerfile-recepten-voor-beheerders, auto-cicd-sbom-cosign-image-signing, auto-gha-matrix-strategy-reusable-workflows]
status: practice
errorcodes: []
source: Renovate Docs & GitHub Dependabot Docs | https://docs.renovatebot.com/configuration-options/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verouderde dependencies, Docker base images en Terraform-providers zijn een van de meest voorkomende oorzaken van kwetsbaarheden (CVE's). Handmatig bijhouden schaalt niet over meerdere repositories. Met Renovate of GitHub Dependabot worden automatisch Pull Requests geopend zodra nieuwe versies beschikbaar zijn. Door updates slim te groeperen en tijdschema's in te stellen houd je de achterstand laag zonder dat teams overspoeld raken door losse PR's.

## Kernonderdelen en opties

| Criterium | GitHub Dependabot | Renovate |
| --- | --- | --- |
| Platformondersteuning | Alleen GitHub | GitHub, GitLab, Azure DevOps, Bitbucket |
| Ondersteunde ecosystemen | npm, pip, Docker, GitHub Actions, Terraform, NuGet, enz. | 90+ managers incl. Helm, Ansible, regex custom managers |
| Groeperen van updates | Via `groups` in `.github/dependabot.yml` | Zeer flexibel met `packageRules`, regex en presets |
| Automerge | Vereist extra GitHub Actions-workflow | Ingebouwd (`"automerge": true`) na geslaagde CI-checks |
| Dependency Dashboard | Niet standaard | Ingebouwd GitHub/GitLab Issue met overzicht en checkboxes |
| Digest-pinnen (Docker/Actions) | Beperkt | Volledige ondersteuning voor SHA- en digest-pinning |

## Stappenplan en voorbeeldscript

Voor teams op GitHub die snel willen starten zonder extra tooling is `.github/dependabot.yml` voldoende. Groepeer patch- en minor-updates zodat je één overzichtelijke PR per week krijgt.

```yaml
version: 2
updates:
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
      day: "monday"
      time: "07:00"
      timezone: "Europe/Amsterdam"
    groups:
      actions-minor-patch:
        update-types: ["minor", "patch"]

  - package-ecosystem: "docker"
    directory: "/"
    schedule:
      interval: "weekly"
      day: "monday"

  - package-ecosystem: "terraform"
    directory: "/infra"
    schedule:
      interval: "weekly"
      day: "monday"
    open-pull-requests-limit: 5
```

Voor organisaties die ook GitLab, Azure DevOps, digest-pinning of geavanceerde `automerge`-regels gebruiken, biedt `renovate.json` veel meer controle.

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": [
    "config:recommended",
    "helpers:pinGitHubActionDigests"
  ],
  "timezone": "Europe/Amsterdam",
  "schedule": ["before 08:00 on monday"],
  "prConcurrentLimit": 5,
  "dependencyDashboard": true,
  "packageRules": [
    {
      "description": "Groepeer en automerge minor/patch updates voor Docker en npm na geslaagde CI",
      "matchManagers": ["dockerfile", "npm"],
      "matchUpdateTypes": ["minor", "patch", "digest"],
      "groupName": "non-major-dependencies",
      "automerge": true,
      "minimumReleaseAge": "3 days"
    },
    {
      "description": "Major updates altijd handmatig beoordelen",
      "matchUpdateTypes": ["major"],
      "automerge": false,
      "labels": ["dependencies", "breaking-check"]
    },
    {
      "description": "Terraform providers groeperen",
      "matchManagers": ["terraform"],
      "groupName": "terraform-providers"
    }
  ]
}
```

## Voorbeeld

```text output
Renovate Dependency Dashboard (Issue #45)
Awaiting Schedule:
- [ ] chore(deps): update non-major-dependencies (5 packages: node:22-alpine digest, express 4.21.2)
Open Pull Requests:
- [x] PR #48: chore(deps): update terraform-providers (azurerm 4.12.0 -> 4.14.0) [CI: Passed]
- [ ] PR #49: feat(deps)!: update major dependency eslint (8.57.0 -> 9.16.0) [Label: breaking-check]
```

## Veelvoorkomende fouten

- **Geen `minimumReleaseAge` instellen bij `automerge`**: Als een kwaadaardige of defecte package-versie net is gepubliceerd, voorkomt een wachttijd van 3 dagen dat deze direct automatisch wordt gemerged voordat de community het pakket terugtrekt.
- **PR-storm zonder `groups` of `prConcurrentLimit`**: Zonder groepering opent de bot tientallen losse PR's tegelijk, waardoor CI-runners vollopen en ontwikkelaars notificaties gaan negeren.
- **Automerge inschakelen zonder goede CI-tests**: Automerge is alleen veilig als unit-tests, linters en build-checks verplicht zijn via branch protection rules.
- **Vergeten van privé-registries**: Voor interne npm-, PyPI- of container-registries moeten de juiste `hostRules` (Renovate) of `registries` (Dependabot) met read-only credentials worden geconfigureerd.

## Controle achteraf

Valideer de JSON-configuratie van Renovate lokaal met de officiële validator voordat je de wijziging samenvoegt.

```bash safe
# Renovate-configuratie lokaal valideren op syntaxis en ongeldige opties
npx --yes --package renovate -- renovate-config-validator renovate.json
```

---
id: auto-cicd-sbom-cosign-image-signing
title: Container-images ondertekenen met Cosign en SBOM's genereren met Syft
category: automatisering
subcategory: CI/CD
description: Supply-chain-beveiliging in CI/CD inrichten door voor elke container-image een SBOM met Syft te genereren en images keyless te ondertekenen met Cosign.
kind: procedure
platform: Linux / CI/CD
difficulty: gevorderd
tech: [Cosign, Syft, Sigstore, Docker]
tags: [Cosign, Syft, SBOM, Sigstore, OIDC, keyless signing, attestation, supply chain, container security, CI/CD]
wp: [P2-K1-W2, B1-K3-W2]
related: [dockerfile-recepten-voor-beheerders, github-actions-oidc-workload-authenticatie, auto-cicd-renovate-dependabot-updates, auto-gha-environments-approvals-secrets]
status: practice
errorcodes: []
source: Sigstore Cosign & Anchore Syft Docs | https://docs.sigstore.dev/cosign/signing/overview/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een container-tag zoals `:latest` of `:1.4.0` biedt op zichzelf geen cryptografisch bewijs dat een image echt door jouw CI/CD-pipeline is gebouwd en niet achteraf is aangepast. Bovendien vereisen moderne security-richtlijnen (zoals NIS2 en CRA) inzicht in alle softwarecomponenten binnen een container. Met Syft genereer je een Software Bill of Materials (SBOM in SPDX- of CycloneDX-formaat) en met Sigstore Cosign onderteken je zowel het image (op basis van de onveranderlijke SHA256-digest) als de SBOM-attestation zonder langlopende privésleutels te hoeven beheren.

## Kernonderdelen en opties

| Onderdeel | Functie | Belangrijk detail |
| --- | --- | --- |
| `syft` | Scant een container-image en genereert een SBOM | Ondersteunt `spdx-json` en `cyclonedx-json` als internationale standaarden |
| `cosign sign` | Ondertekent een image-digest cryptografisch en slaat de handtekening op in de OCI-registry | Altijd ondertekenen op `@sha256:...`, nooit alleen op een veranderlijke tag |
| `cosign attest` | Koppelt een ondertekende SBOM of provenance-verklaring aan het image | Verifieerbaar door admission controllers (zoals Kyverno of OPA Gatekeeper) |
| Keyless signing (OIDC) | Gebruikt het kortlevende OIDC-token van GitHub/GitLab + Fulcio CA en Rekor-log | Geen statische privésleutel nodig; logt metadata in het publieke Rekor-transparantielog |
| `cosign verify` | Controleert handtekening, issuer en repository-identiteit vóór deployment | Vereist `--certificate-identity-regexp` en `--certificate-oidc-issuer` |

## Stappenplan en voorbeeldscript

Voeg onderstaande workflow toe in `.github/workflows/build-sign-image.yml`. Zorg dat `id-token: write` en `packages: write` zijn ingesteld zodat Cosign via OIDC kan ondertekenen en naar GitHub Container Registry (`ghcr.io`) kan schrijven.

```yaml
name: Build, SBOM en Sign Container

on:
  push:
    branches: [main]

permissions:
  contents: read
  packages: write
  id-token: write

jobs:
  build-and-sign:
    runs-on: ubuntu-latest
    steps:
      - name: Repository ophalen
        uses: actions/checkout@v4

      - name: Inloggen op GHCR
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Container-image bouwen en pushen
        id: build
        uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: ghcr.io/${{ github.repository }}:${{ github.sha }}

      - name: Cosign installeren
        uses: sigstore/cosign-installer@v3

      - name: Syft installeren en SBOM genereren
        uses: anchore/sbom-action@v0
        with:
          image: ghcr.io/${{ github.repository }}@${{ steps.build.outputs.digest }}
          format: spdx-json
          output-file: sbom.spdx.json

      - name: Image keyless ondertekenen met Cosign
        env:
          IMAGE_REF: ghcr.io/${{ github.repository }}@${{ steps.build.outputs.digest }}
        run: |
          cosign sign --yes "${IMAGE_REF}"
          cosign attest --yes \
            --predicate sbom.spdx.json \
            --type spdxjson \
            "${IMAGE_REF}"
```

## Voorbeeld

```text output
Generating ephemeral keys...
Retrieving signed certificate...
Successfully verified SCT...
tlog entry created with index: 148920311
Pushing signature to: ghcr.io/organisatie/api-service
Pushing attestation to: ghcr.io/organisatie/api-service
```

## Veelvoorkomende fouten

- **Ondertekenen op tag in plaats van digest**: Een tag zoals `:main` kan later naar een ander image wijzen. Gebruik altijd `image@sha256:<digest>` uit de uitvoer van de build-stap.
- **Vergeten van `id-token: write` permission**: Zonder OIDC-rechten kan Cosign geen kortlevend certificaat ophalen bij Fulcio en mislukt keyless signing direct.
- **Publiek transparantielog vergeten bij geheime interne namen**: Standaard keyless signing met het publieke Sigstore-netwerk registreert de repository-URL en workflow-naam in het openbare Rekor-log. Gebruik voor strikt vertrouwelijke interne omgevingen een eigen Sigstore-instantie of een KMS-sleutel (zoals Azure Key Vault of AWS KMS via `cosign sign --key azurekms://...`).
- **Wel ondertekenen, maar niet verifiëren bij deployment**: Een handtekening heeft pas beveiligingswaarde als je cluster (bijv. via Kyverno) of deploy-script daadwerkelijk `cosign verify` afdwingt voordat een container mag starten.

## Controle achteraf

Verifieer de handtekening en de gekoppelde SBOM-attestation vanaf je werkstation of vanuit de deployment-pipeline.

```bash safe
# Handtekening van het image cryptografisch controleren
cosign verify \
  --certificate-identity-regexp "^https://github\.com/organisatie/api-service/\.github/workflows/build-sign-image\.yml@refs/heads/main$" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  "ghcr.io/organisatie/api-service@sha256:<IMAGE_DIGEST>"

# Gekoppelde SPDX-SBOM attestation verifiëren en pakketnamen inspecteren
cosign verify-attestation \
  --type spdxjson \
  --certificate-identity-regexp "^https://github\.com/organisatie/api-service/\.github/workflows/build-sign-image\.yml@refs/heads/main$" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  "ghcr.io/organisatie/api-service@sha256:<IMAGE_DIGEST>" | jq -r '.payload | @base64d | fromjson | .predicate.packages[].name' | head -n 10
```

---
id: auto-cicd-act-lokaal-workflows-testen
title: GitHub Actions-workflows lokaal testen en debuggen met act
category: automatisering
subcategory: CI/CD
description: GitHub Actions-workflows lokaal uitvoeren in Docker-containers met nektos/act om YAML-fouten en scripts snel te testen zonder commit-spam.
kind: procedure
platform: Docker / GitHub Actions
difficulty: beginner
tech: [act, GitHub Actions, Docker, CI/CD]
tags: [act, nektos, GitHub Actions, lokaal testen, Docker, debugging, workflow, CI/CD, secrets, matrix]
wp: [P2-K1-W2, B1-K2-W2]
related: [ci-cd-github-actions-basis, auto-gha-matrix-strategy-reusable-workflows, auto-gha-environments-approvals-secrets, dockerfile-recepten-voor-beheerders]
status: practice
errorcodes: []
source: nektos/act Documentation | https://nektosact.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het debuggen van een nieuwe GitHub Actions-workflow door telkens kleine wijzigingen te committen en te pushen ("fix ci", "fix ci 2") vervuilt de Git-historie en kost veel wachttijd. Met `act` (`nektos/act`) voer je `.github/workflows/*.yml` lokaal uit in Docker-containers. Je test triggers, matrix-combinaties, scripts en omgevingsvariabelen direct op je eigen werkstation voordat je code naar GitHub pusht.

## Kernonderdelen en opties

| Optie / Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `act -l` (`--list`) | Toont alle beschikbare workflows en jobs zonder ze uit te voeren | Snel controleren of YAML geldig is en welke job-ID's bestaan |
| `act -j <job>` | Voert één specifieke job uit | Gericht één lint- of testjob debuggen |
| `act pull_request` | Simuleert een specifiek GitHub-event (`push`, `pull_request`, `workflow_dispatch`) | Controleren of `if:`-condities en triggers kloppen |
| `-P ubuntu-latest=<image>` | Koppelt een GitHub-runnerlabel aan een Docker-image | Kiezen tussen lichtgewicht `medium` of uitgebreide `full` runner-images |
| `--secret-file .secrets` | Laadt lokale testsecrets vanuit een `.env`-stijl bestand | Secrets veilig meegeven (voeg `.secrets` altijd toe aan `.gitignore`) |
| `--matrix os:ubuntu-latest` | Beperkt een matrix-run tot één specifieke combinatie | Voorkomt dat lokaal alle matrix-varianten tegelijk starten |

## Stappenplan en voorbeeldscript

Installeer `act` op een werkstation met een draaiende Docker Engine (Docker Desktop, Rancher Desktop of Colima) en leg een standaard runner-mapping vast in `.actrc` zodat je die niet bij elk commando hoeft te herhalen.

```powershell change
# act installeren op Windows via winget (op macOS: brew install act)
winget install nektos.act
```

Maak in de projectroot of je homedirectory een `.actrc`-bestand aan en zorg dat eventuele lokale testbestanden uitgesloten zijn in `.gitignore`.

```text
-P ubuntu-latest=catthehacker/ubuntu:act-22.04
--container-architecture linux/amd64
```

Simuleer vervolgens een workflow lokaal met een event-payload en een lokaal secrets-bestand (gebruik uitsluitend testwaarden, nooit productie-credentials).

```bash safe
# 1. Alle jobs en bijbehorende triggers opsommen
act -l

# 2. Specifieke job uitvoeren met een gesimuleerd pull_request-event
act pull_request -j test --matrix node:22

# 3. Workflow testen met lokaal .secrets-bestand en dry-run (-n) vooraf
act push -j build --secret-file .secrets -n
act push -j build --secret-file .secrets
```

Wil je een `workflow_dispatch`-event met inputs testen, geef dan een klein JSON-bestand mee via `-e event.json`:

```json
{
  "inputs": {
    "environment": "staging",
    "run_e2e": "true"
  }
}
```

```bash safe
# workflow_dispatch lokaal aanroepen met eigen JSON-payload
act workflow_dispatch -e event.json -j deploy-staging
```

## Voorbeeld

```text output
Stage  Job ID  Job name          Workflow name  Workflow file  Events
0      lint    Code linting      Applicatie CI  ci.yml         push,pull_request
0      test    Unit tests        Applicatie CI  ci.yml         push,pull_request

[Applicatie CI/test] 🚀  Start image=catthehacker/ubuntu:act-22.04
[Applicatie CI/test]   🐳  docker run image=catthehacker/ubuntu:act-22.04
[Applicatie CI/test] ⭐ Run Main Repository ophalen
[Applicatie CI/test]   ✅  Success - Main Repository ophalen
[Applicatie CI/test] ⭐ Run Main Afhankelijkheden installeren en testen
[Applicatie CI/test]   | > vitest run (42 passed)
[Applicatie CI/test]   ✅  Success - Main Afhankelijkheden installeren en testen
[Applicatie CI/test] 🏁  Job succeeded
```

## Veelvoorkomende fouten

- **Verwachten dat `act` 100% identiek is aan GitHub-hosted runners**: Functies die afhankelijk zijn van de GitHub-backend — zoals OIDC (`id-token: write`), Environment Approvals, `GITHUB_TOKEN`-rechten of `windows-latest`/`macos-latest` runners — werken niet of slechts beperkt in `act`. Gebruik `if: ${{ !env.ACT }}` om stappen over te slaan die alleen op GitHub zelf kunnen draaien.
- **Micro-image mist basisgereedschap**: Het kleinste `node:16-buster-slim`-image mist tools zoals `jq`, `curl` of `python3`. Gebruik voor realistische Linux-runs `catthehacker/ubuntu:act-22.04` (medium).
- **`.secrets` per ongeluk committen**: Controleer altijd met `git status` of `.secrets` in `.gitignore` staat voordat je een commit maakt.
- **ARM64-compatibiliteitsfouten op Apple Silicon**: Sommige Actions downloaden `amd64`-binaries. Voeg `--container-architecture linux/amd64` toe aan `.actrc` als een stap faalt met `exec format error`.

## Controle achteraf

Controleer na het lokaal testen of er geen tijdelijke testbestanden of achtergebleven Docker-containers op je systeem staan.

```bash safe
# Controleren dat .secrets niet door Git wordt gevolgd
git check-ignore -v .secrets

# Eventuele gestopte act-containers controleren en opruimen
docker ps -a --filter "name=act-"
```
