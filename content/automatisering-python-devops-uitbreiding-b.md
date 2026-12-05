---
id: git-branching-merge-pull-request-workflow
title: Git branching, merge-strategieën en Pull Request-workflow
category: automatisering
subcategory: versiebeheer
description: Behandelt het veilig ontwikkelen en samenvoegen van beheerscripts en IaC-code met feature branches, merge-opties en Pull Requests.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Git, GitHub, GitLab, DevOps]
tags: [git, branch, branching, merge, rebase, fast-forward, squash, pull-request, merge-request, conflict, main, feature-branch]
wp: [B1-K1-W2, P2-K1-W2]
related: [git-basis-versiebeheer-scripts, git-tags-releases-hooks-precommit, ci-cd-github-actions-basis, ansible-concept-playbook]
status: practice
errorcodes: []
source: Pro Git Book - Branching Workflows | https://git-scm.com/book/en/v2 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer meerdere systeembeheerders tegelijk werken aan PowerShell-modules, Ansible-playbooks of Terraform-code, voorkomt een gestructureerde branching- en Pull Request-workflow (PR, in GitLab *Merge Request* genoemd) dat ongeteste wijzigingen direct op de `main`-branch belanden en productieservers verstoren.

## Branching-model en merge-strategieën

Voor beheer- en infrastructuurrepositories volstaat vrijwel altijd een lichtgewicht **GitHub Flow**-model: `main` bevat uitsluitend geteste productiecode en elke wijziging start in een kortlevende tak zoals `feat/dns-script` of `fix/firewall-port`.

| Strategie / Commando | Gedrag in commit-historie | Wanneer gebruiken in IT-beheer |
| :--- | :--- | :--- |
| `git merge --ff-only` | Schuift de branch-wijzer recht vooruit zonder extra merge-commit | Kleine hotfixes op een lokale branch die exact gelijkloopt met `main` |
| `git merge --no-ff` | Maakt altijd een expliciete merge-commit aan | Standaard bij het bundelen van een complete feature zodat de groepering zichtbaar blijft |
| **Squash and merge** | Combineert alle tussenliggende commits uit de PR tot één nette commit op `main` | Ideaal wanneer een feature-branch veel kleine test- of typo-commits bevat |
| `git rebase main` |Plaatst eigen commits opnieuw bovenop de nieuwste `main`-historie | Lokaal bijwerken van je eigen feature-branch vóórdat je een PR indient |

> [!VERIFIEER] In Git vanaf versie 2.23 kun je `git switch` en `git restore` gebruiken in plaats van het oudere `git checkout`. Op oudere Enterprise Linux-systemen (zoals standaard pakketten op oudere distro's) kan nog een oudere Git-versie staan waarbij alleen `git checkout -b` beschikbaar is.

### Werkwijze van feature-branch tot Pull Request

Maak altijd eerst vanaf een bijgewerkte `main`-branch een nieuwe tak aan en push deze met upstream-tracking (`-u`) naar de centrale server:

```bash change
# Zorg dat lokale main up-to-date is
git switch main
git pull --ff-only origin main

# Start een nieuwe taakgerichte branch
git switch -c feat/backup-retentie-srv01

# Voeg gewijzigde beheerscripts toe en commit met duidelijke boodschap
git add scripts/Invoke-LogCleanup.ps1
git commit -m "feat(backup): verhoog logretentie naar 30 dagen voor SRV-01"

# Push branch naar remote repository voor een Pull Request
git push -u origin feat/backup-retentie-srv01
```

Ontstaat er tijdens een Pull Request een **merge conflict** doordat een collega dezelfde regels heeft aangepast, haal dan eerst `origin/main` binnen en los de conflictmarkers (`<<<<<<<`, `=======`, `>>>>>>>`) handmatig op in je editor:

```bash change
git fetch origin
git merge origin/main
# Pas het bestand met conflict aan, verwijder de markers en test het script
git add scripts/Invoke-LogCleanup.ps1
git commit -m "merge: los conflict op in retentievariabele met main"
git push
```

## Voorbeeld

Een beheerder werkt op zijn beheerwerkstation aan een firewall-playbook voor `SRV-01.contoso.local` (`10.20.10.5`), pusht zijn tak naar een interne Git-server en controleert de branch-status vóór het openen van een Pull Request:

```bash safe
git status -sb
git log --oneline --graph --decorate -n 4
```

```text output
## feat/backup-retentie-srv01...origin/feat/backup-retentie-srv01
* 8f3a12c (HEAD -> feat/backup-retentie-srv01, origin/feat/backup-retentie-srv01) feat(backup): verhoog logretentie naar 30 dagen voor SRV-01
* 4d91e0b (origin/main, origin/HEAD, main) fix(dns): corrigeer forwarder naar 10.20.10.5 op contoso.local
* 1a7c440 docs(readme): voeg onderhoudsvenster SRV-01 toe
* 9c02b18 feat(init): basisstructuur beheer-repository
```

Na goedkeuring door een tweede beheerder (vier-ogenprincipe) en een geslaagde automatische linter-check wordt de PR via de webinterface gemerged en de tijdelijke branch opgeruimd:

```bash change
git switch main
git pull --ff-only origin main
git branch -d feat/backup-retentie-srv01
git fetch --prune
```

## Veelvoorkomende fouten

- **Rechtstreeks committen op `main`:** Zonder branch protection in GitHub of GitLab pushen beheerders soms per ongeluk direct naar `main`. Stel altijd *Branch Protection Rules* in met verplichte review en status-checks.
- **Rebase uitvoeren op een gedeelde branch:** Gebruik `git rebase` nooit op een branch waar ook collega's op werken; dit herschrijft commit-hashes en veroorzaakt dubbele historie bij anderen.
- **Conflictmarkers laten staan in scripts:** Een haastige `git add .` na een merge zonder alle `<<<<<<<`-regels te verwijderen zorgt voor directe syntaxfouten in PowerShell of YAML.
- **Langlevende feature-branches:** Een branch die wekenlang achterloopt op `main` levert grote en foutgevoelige merge-conflicten op. Houd branches klein en taakgericht.

## Controle achteraf

Controleer na het afronden en mergen van het Pull Request of je lokale omgeving schoon is, gelijkloopt met `origin/main` en geen achtergebleven gemergde branches meer bevat:

```bash safe
git status
git branch --merged main
git log -n 2 --stat
```
---
id: git-tags-releases-hooks-precommit
title: Git tags, Semantic Versioning en pre-commit hooks
category: automatisering
subcategory: versiebeheer
description: Legt uit hoe je productieversies van beheercode markeert met geannoteerde Git-tags en fouten vooraf blokkeert met lokale Git hooks en het pre-commit framework.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Git, pre-commit, Python, YAML]
tags: [git, tag, annotated-tag, semver, semantic-versioning, release, git-hooks, pre-commit, linting, secret-scanning, gitleaks]
wp: [B1-K1-W2, B1-K3-W2, P2-K1-W2]
related: [git-basis-versiebeheer-scripts, git-branching-merge-pull-request-workflow, ci-cd-github-actions-basis, python-venv-pip-requests-json]
status: practice
errorcodes: []
source: Git Documentation - Tagging & Hooks / pre-commit | https://git-scm.com/book/en/v2/Git-Basics-Tagging | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In infrastructuur- en scriptbeheer wil je exact kunnen aanwijzen welke versie van een script of playbook op een server draait en kunnen terugvallen op een bewezen release. Met **Git-tags** leg je vaste versienummers vast volgens *Semantic Versioning* (`vMAJOR.MINOR.PATCH`), terwijl **pre-commit hooks** automatisch syntaxfouten en per ongeluk toegevoegde wachtwoorden blokkeren vóórdat er een commit ontstaat.

## Versiebeheer met tags en kwaliteitsbewaking met hooks

Git ondersteunt twee soorten tags en lokale client-side hooks in de map `.git/hooks/`. Omdat `.git/hooks/` niet mee wordt gesynchroniseerd bij een `git clone`, gebruiken beheerteams meestal het tooltje `pre-commit` met een gedeeld `.pre-commit-config.yaml`-bestand in de repository.

| Onderdeel | Kenmerk | Toepassing in systeembeheer |
| :--- | :--- | :--- |
| **Annotated tag** (`git tag -a`) | Bevat auteur, datum, bericht en optionele GPG-handtekening | Officiële productiereleases van modules en playbooks (bijv. `v1.4.0`) |
| **Lightweight tag** | Alleen een naamwijzer naar een commit zonder metadata | Tijdelijke lokale bladwijzer, niet aanbevolen voor teamreleases |
| **SemVer (`MAJOR.MINOR.PATCH`)** | `2.0.0` = breaking change, `1.3.0` = nieuwe functie, `1.3.1` = bugfix | Voorspelbaar versiebeleid bij aanpassingen aan gedeelde scripts |
| **Pre-commit hook** | Draait lokaal direct bij `git commit` en breekt af bij exitcode ongelijk aan `0` | YAML-validatie, trailing-whitespace check, ShellCheck en secret-detectie |

> [!VERIFIEER] Standaard stuurt een gewone `git push` géén tags mee naar de remote server. Gebruik expliciet `git push origin v1.2.0` voor één specifieke release-tag; wees voorzichtig met `git push --tags` omdat dit ook al je lokale testtags publiceert.

### Geannoteerde release-tag aanmaken en pushen

```bash change
# Maak op de geteste main-branch een geannoteerde tag aan
git switch main
git pull --ff-only origin main
git tag -a v1.2.0 -m "Release v1.2.0: voeg AD-gebruikersrapportage toe voor contoso.local"

# Push uitsluitend deze specifieke tag naar de remote server
git push origin v1.2.0
```

### Pre-commit configuratie instellen

Plaats `.pre-commit-config.yaml` bovenin de Git-repository en activeer de hook eenmalig per werkstation:

```yaml change
# Bestand: .pre-commit-config.yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.6.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-added-large-files
      - id: detect-private-key
```

```bash change
# Installeer de git-hook in .git/hooks/pre-commit en test alle bestanden
pre-commit install
pre-commit run --all-files
```

## Voorbeeld

Een beheerder probeert een aangepaste inventaris voor `SRV-01.contoso.local` (`10.20.10.5`) én per ongeluk een gegenereerde SSH-privésleutel te committen. De pre-commit hook grijpt direct in voordat het geheim in de Git-historie terechtkomt:

```bash change
git add inventory/hosts.yml keys/id_ed25519_srv01
git commit -m "feat(inv): voeg SRV-01 op 10.20.10.5 toe"
```

```text output
trim trailing whitespace.................................................Passed
fix end of files.........................................................Passed
check yaml...............................................................Passed
check for added large files..............................................Passed
detect private key.......................................................Failed
- hook id: detect-private-key
- exit code: 1

Private key found: keys/id_ed25519_srv01
```

De beheerder haalt de sleutel direct uit de staging area met `git restore --staged keys/id_ed25519_srv01`, zet `keys/` in `.gitignore` en rondt daarna veilig de commit en tag `v1.2.1` af.

## Veelvoorkomende fouten

- **Bestaande gepushte tags verplaatsen (`git tag -f`):** Als CI/CD-pipelines of servers al naar `v1.2.0` verwijzen, zorgt het overschrijven van een tag voor verwarring over welke code daadwerkelijk draait. Maak liever `v1.2.1` aan.
- **`pre-commit install` vergeten na een verse `git clone`:** Het YAML-bestand staat wel in de map, maar zonder `pre-commit install` voert Git de controles lokaal niet uit. Draai dezelfde checks daarom óók in je CI-pipeline.
- **Controles omzeilen met `--no-verify`:** Het vlaggetje `git commit --no-verify` slaat alle lokale hooks over; gebruik dit nooit om foutmeldingen van linters of secret-scanners te negeren.

## Controle achteraf

Verifieer of de geannoteerde tag met metadata aanwezig is, op de remote server staat en of de pre-commit hook actief is gekoppeld:

```bash safe
git show v1.2.0 --quiet
git ls-remote --tags origin
ls -la .git/hooks/pre-commit
```
---
id: terraform-workspaces-environments-structuur
title: Terraform omgevingen scheiden met mappenstructuur en workspaces
category: automatisering
subcategory: iac
description: Vergelijkt Terraform CLI workspaces en gescheiden mapstructuren voor het veilig beheren van ontwikkel-, acceptatie- en productieomgevingen (OTAP).
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Terraform, OpenTofu, HCL, DevOps]
tags: [terraform, opentofu, workspaces, environments, otap, dev, staging, prod, tfvars, state, modules, directory-structure]
wp: [P2-K1-W1, P2-K1-W2, B1-K3-W2]
related: [terraform-iac-concept-basis, git-branching-merge-pull-request-workflow, ci-cd-github-actions-basis, ansible-concept-playbook]
status: practice
errorcodes: []
source: HashiCorp Terraform Docs - Workspaces & Directories | https://developer.hashicorp.com/terraform/cli/workspaces | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een OTAP-straat (Ontwikkeling, Test, Acceptatie, Productie) wil je dezelfde infrastructuurblauwdruk hergebruiken zonder het risico dat een testwijziging per ongeluk de productiedatabase of productieserver overschrijft. Terraform biedt hiervoor twee benaderingen: **CLI Workspaces** en **gescheiden omgevingsmappen** die herbruikbare *modules* aanroepen.

## Workspaces versus mappenstructuur per omgeving

Een Terraform CLI workspace maakt binnen dezelfde configuratiemap een extra **state-bestand** aan (bijvoorbeeld onder `terraform.tfstate.d/`), toegankelijk via de ingebouwde variabele `terraform.workspace`. Voor strikt gescheiden productie- en testaccounts raadt HashiCorp echter aparte mappen per omgeving aan.

| Kenmerk | CLI Workspaces (`terraform workspace`) | Mappen per omgeving (`envs/dev`, `envs/prod`) |
| :--- | :--- | :--- |
| **State-opslag** | Zelfde backend-configuratie, aparte state-sleutel per workspace | Volledig eigen backend, eigen credentials en eigen rechten mogelijk |
| **Codeverschillen** | Alle omgevingen delen exact dezelfde `.tf`-bestanden | Productie kan veilig op moduleversie `v1.1.0` blijven terwijl `dev` `v1.2.0` test |
| **Risico op menselijke fout** | Hoger: vergeten te wisselen van workspace raakt verkeerde omgeving | Lager: je voert `terraform apply` bewust uit in de map `envs/dev` |
| **Beste keuze voor** | Tijdelijke feature-testomgevingen met identieke opbouw | Permanente OTAP-omgevingen met eigen netwerken en toegangsrechten |

> [!VERIFIEER] Sinds Terraform 1.6+ wijkt de licentie van HashiCorp Terraform (BSL 1.1) af van de open-source fork OpenTofu (`tofu` CLI). De workspace-commando's en mappenopbouw werken in gangbare versies van zowel `terraform` als `tofu` vrijwel identiek, maar controleer welk hulpmiddel binnen jouw organisatie de standaard is.

### Aanbevolen mappenstructuur met gedeelde modules

Door de daadwerkelijke resource-definities in `modules/` te zetten en per omgeving alleen variabelen en backend-instellingen aan te roepen, voorkom je dubbele code én houd je de state strikt gescheiden:

```text safe
infra-repo/
├── modules/
│   └── linux_vm/
│       ├── main.tf
│       ├── variables.tf
│       └── outputs.tf
└── envs/
    ├── dev/
    │   ├── backend.tf
    │   ├── main.tf
    │   └── terraform.tfvars
    └── prod/
        ├── backend.tf
        ├── main.tf
        └── terraform.tfvars
```

### Gebruik van CLI Workspaces en `.tfvars`

Werk je voor snelle lab- of testomgevingen toch met CLI workspaces, koppel dan altijd een expliciet variabelenbestand mee aan `plan` en `apply`:

```bash change
# Maak een nieuwe workspace 'acc' aan en controleer de actieve selectie
terraform workspace new acc
terraform workspace list

# Draai een plan met de bijbehorende omgevingsvariabelen
terraform plan -var-file="acc.tfvars" -out=acc.tfplan
terraform apply "acc.tfplan"
```

In je HCL-configuratie kun je namen en schaalgroottes dynamisch afleiden van `terraform.workspace`, zodat resources elkaar nooit in naamgeving raken:

```text change
# Fragment uit main.tf bij gebruik van CLI workspaces
locals {
  vm_hostname = "srv-app-${terraform.workspace}-01.contoso.local"
  vm_ram_mb   = terraform.workspace == "prod" ? 8192 : 2048
}
```

## Voorbeeld

Een beheerder controleert op zijn werkstation eerst in welke workspace hij staat voordat hij een geheugenwijziging plant voor de acceptatieomgeving (`10.20.20.5` in `contoso.local`):

```bash safe
terraform workspace show
terraform plan -var-file="acc.tfvars"
```

```text output
acc

Terraform used the selected providers to generate the following execution plan.
Resource actions are indicated with the following symbols:
  ~ update in-place

Terraform will perform the following actions:

  # vsphere_virtual_machine.app_server will be updated in-place
  ~ resource "vsphere_virtual_machine" "app_server" {
        id     = "421a8b10-9c01-contoso-acc-01"
        name   = "SRV-ACC-01.contoso.local"
      ~ memory = 2048 -> 4096
        # (14 unchanged attributes hidden)
    }

Plan: 0 to add, 1 to change, 0 to destroy.
```

## Veelvoorkomende fouten

- **De `default`-workspace voor productie gebruiken:** Wie na een verse checkout vergeet van workspace te wisselen, staat standaard in `default`. Gebruik `default` bij voorkeur helemaal niet voor echte infrastructuur.
- **Verkeerde `.tfvars` meegeven aan een workspace:** In workspace `prod` staan maar per ongeluk `-var-file="dev.tfvars"` meegeven schaalt productieservers direct terug naar ontwikkelformaat.
- **`terraform.tfstate` of `*.tfvars` met wachtwoorden committen:** State-bestanden bevatten vaak platte-tekst geheimen. Zet state op een versleutelde remote backend met state-locking en voeg `.terraform/` en lokale state toe aan `.gitignore`.

## Controle achteraf

Controleer altijd zowel de actieve map als de actieve workspace en verifieer dat de beheerde resources in de state overeenkomen met de bedoelde omgeving:

```bash safe
pwd
terraform workspace list
terraform state list
```
---
id: webhooks-event-driven-automatisering
title: Webhooks en event-driven automatisering in IT-beheer
category: automatisering
subcategory: devops
description: Verklaart hoe HTTP-webhooks realtime beheertaken activeren op basis van gebeurtenissen en hoe je payloads veilig valideert met HMAC-handtekeningen.
kind: concept
platform: Linux / Windows
difficulty: gemiddeld
tech: [HTTP, Python, JSON, REST, HMAC]
tags: [webhook, event-driven, http-post, json-payload, hmac, sha256, signature, polling, alertmanager, chatops, idempotentie]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-rest-json, python-venv-pip-requests-json, ci-cd-github-actions-basis, powershell-secrets-credentials]
status: general
errorcodes: []
source: GitHub Docs - Validating Webhook Deliveries (HMAC) | https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In plaats van elke minuut met een cronjob of Scheduled Task aan een API te vragen of er iets is veranderd (*polling*), stuurt een bronsysteem bij **event-driven automatisering** zelf direct een HTTP `POST`-verzoek (een **webhook**) zodra een gebeurtenis optreedt. Denk aan een monitoring-alert dat automatisch een ticket aanmaakt, een ChatOps-melding in Teams/Mattermost plaatst of een herstelplaybook start.

## Polling versus Webhooks en beveiliging

Omdat een webhook-ontvanger (listener) een bereikbaar HTTP(S)-eindpunt aanbiedt, moet je altijd verifiëren dat het bericht echt van de vertrouwde afzender komt en dat dubbele afleveringen geen schade aanrichten.

| Aspect | Periodiek pollen (Pull) | Webhooks / Event-driven (Push) |
| :--- | :--- | :--- |
| **Reactietijd** | Vertraagd tot het volgende poll-interval (bijv. 5 minuten) | Vrijwel direct (binnen milliseconden tot seconden) |
| **Netwerk- en API-belasting** | Veel loze aanvragen wanneer er niets verandert | Alleen netwerkverkeer bij een daadwerkelijke gebeurtenis |
| **Netwerkrichting** | Uitgaand vanaf de beheerserver (makkelijk door firewalls) | Inkomend naar het webhook-eindpunt (vereist TLS en strikte filtering) |
| **Authenticatie** | API-token meesturen in de eigen uitgaande header | **HMAC-SHA256 handtekening** controleren op de ruwe request-body |

> [!VERIFIEER] Elke leverancier gebruikt een eigen HTTP-header voor de HMAC-handtekening, zoals `X-Hub-Signature-256` (GitHub/Gitea), `X-Gitlab-Token` (gedeeld token bij GitLab) of aangepaste Bearer-headers in Prometheus Alertmanager. Controleer altijd de documentatie van het bronsysteem op exacte headernaam en hash-prefix (`sha256=`).

### HMAC-validatie en snelle afhandeling in Python

Een betrouwbare webhook-ontvanger controleert eerst met `hmac.compare_digest` (beschermd tegen timing-aanvallen) de cryptografische handtekening op de **onbewerkte bytes** van de payload, geeft snel HTTP `200` of `202 Accepted` terug en voert zware taken asynchroon én **idempotent** uit:

```python safe
# Fragment: veilige HMAC-SHA256 verificatie van een inkomende webhook-body
import hashlib
import hmac

def verify_webhook_signature(raw_body: bytes, secret: str, signature_header: str) -> bool:
    if not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = "sha256=" + hmac.new(
        secret.encode("utf-8"),
        msg=raw_body,
        digestmod=hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature_header)
```

### Lokaal testen van een webhook-ontvanger met curl

Tijdens ontwikkeling op een intern beheernetwerk kun je een gesigneerde test-payload sturen naar je lokale listener:

```bash safe
# Bereken test-HMAC en stuur JSON-event naar lokale webhook-service
PAYLOAD='{"event":"disk_high","host":"SRV-01.contoso.local","ip":"10.20.10.5","usage_pct":92}'
SIG="sha256=$(printf '%s' "$PAYLOAD" | openssl dgst -sha256 -hmac 'GeheimWachtwoord123!' | awk '{print $2}')"

curl -i -sS -X POST https://automation.contoso.local:8443/webhooks/alerts \
  -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: $SIG" \
  -d "$PAYLOAD"
```

## Voorbeeld

Het monitoringsysteem op `10.20.10.5` stuurt bovenstaande melding voor `SRV-01.contoso.local` naar de interne webhook-ontvanger op `automation.contoso.local`. De service valideert de HMAC-header en plaatst de opschoontaak in een wachtrij:

```text output
HTTP/1.1 202 Accepted
Date: Tue, 01 Dec 2026 22:10:14 GMT
Content-Type: application/json
Content-Length: 91

{"status":"queued","event_id":"evt-9042","target":"SRV-01.contoso.local","action":"cleanup"}
```

## Veelvoorkomende fouten

- **HMAC berekenen over al geparseerde JSON:** Wanneer je JSON eerst inlaadt en opnieuw serialiseert, veranderen spaties of sleutelvolgorde waardoor de SHA-256 hash niet meer klopt. Valideer altijd op de ruwe HTTP-body (`raw_body`).
- **Geen idempotentie inbouwen:** Veel webhook-zenders sturen dezelfde melding opnieuw (*retry*) bij een korte netwerktimeout. Gebruik een unieke `event_id` of controleer eerst de actuele serverstatus zodat een VM niet twee keer achter elkaar wordt herstart.
- **Zware scripts synchroon tijdens het HTTP-verzoek draaien:** Duurt een beheerscript 45 seconden terwijl de afzender na 10 seconden een timeout hanteert, dan markeert de zender de webhook als mislukt en stuurt hij hem nógmaals.
- **Onversleuteld HTTP gebruiken:** Verstuur webhooks altijd over HTTPS (TLS) zodat payloads met hostnamen, IP-adressen of tokens niet onderweg zijn mee te lezen.

## Controle achteraf

Test zowel een geldig verzoek (verwacht HTTP `200`/`202`) als een verzoek met een foute handtekening (moet strikt met HTTP `401` of `403` worden geweigerd) en controleer de verwerkingslog op de automatiseringsserver:

```bash safe
curl -o /dev/null -s -w "%{http_code}\n" -X POST https://automation.contoso.local:8443/webhooks/alerts \
  -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: sha256=0000ongeldig" \
  -d '{"event":"test"}'
```
---
id: makefiles-taskrunners-beheertaken
title: Makefiles en taskrunners voor gestandaardiseerde beheertaken
category: automatisering
subcategory: scripting
description: Laat zien hoe GNU Make als uniforme taskrunner dient om lint-, test-, validatie- en uitrolcommando's in beheerprojecten reproduceerbaar te bundelen.
kind: template
platform: Linux / Windows
difficulty: beginner
tech: [GNU Make, Bash, Ansible, Terraform]
tags: [makefile, gnu-make, taskrunner, phony, targets, automatisering, linting, ci-cd, devops, standaardisatie, invoke, just]
wp: [B1-K1-W2, P2-K1-W2]
related: [bash-scriptbasis, ci-cd-github-actions-basis, ansible-concept-playbook, terraform-iac-concept-basis]
status: practice
errorcodes: []
source: GNU Make Manual | https://www.gnu.org/software/make/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een beheerrepository met Ansible, Terraform en Python-hulpprogramma's onthoudt niemand alle losse vlaggen voor linters, dry-runs en tests. Met een `Makefile` in de hoofdmap leg je korte, zelfdocumenterende opdrachten vast (zoals `make lint`, `make check` en `make deploy-acc`) die zowel lokaal door beheerders als in een CI/CD-pipeline exact hetzelfde werken.

## Opbouw van een Makefile voor systeembeheer

GNU `make` is oorspronkelijk ontworpen om broncode alleen opnieuw te compileren als bestanden zijn gewijzigd. Bij systeembeheer gebruik je **phony targets** (`.PHONY`): doelen die geen bestandsnaam voorstellen, maar altijd een reeks beheercommando's uitvoeren.

| Onderdeel in `Makefile` | Functie | Praktijkadvies |
| :--- | :--- | :--- |
| `.PHONY: lint test` | Vertelt `make` dat `lint` en `test` acties zijn, ook als er toevallig een map `test/` bestaat | Declareer élke taaknaam expliciet als `.PHONY` |
| `.DEFAULT_GOAL := help` | Bepaalt welk target draait als iemand alleen `make` intypt | Laat standaard een veilig `help`-overzicht tonen, nooit een `deploy`! |
| **Tab-inspringing** | Elke commandoregel onder een target **moet** starten met een echte `TAB` (`\t`) | Stel je code-editor voor `Makefile` in op echte tabs in plaats van spaties |
| `@echo "..."` | Het `@`-teken onderdrukt het dubbel afdrukken van de commandoregel zelf | Handig bij nette statusmeldingen en help-overzichten |

> [!VERIFIEER] Op Linux en macOS is `make` standaard of via `build-essential` direct beschikbaar. Op Windows-werkstations zonder WSL kun je `make` installeren via `winget` (`GnuWin32.Make` of `ezwinports.make`), of kiezen voor een moderne cross-platform taskrunner zoals `just` of PowerShell `Invoke-Build`.

### Sjabloon: veilige Makefile voor een IaC-repository

Let erop dat de ingesprongen regels onder elk target met een echte **TAB** beginnen en dat `SHELL` met strikte foutafhandeling draait:

```text change
# Bestand: Makefile (gebruik echte TABs voor ingesprongen regels!)
SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := help

ENV ?= acc
INVENTORY := inventories/$(ENV)/hosts.ini

.PHONY: help lint check deploy

help: ## Toon alle beschikbare beheertaken
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-14s %s\n", $$1, $$2}'

lint: ## Controleer YAML, Bash en Ansible op syntax- en stijlfouten
	yamllint .
	ansible-lint playbooks/site.yml

check: lint ## Voer eerst lint uit en draai daarna een veilige Ansible dry-run
	ansible-playbook -i $(INVENTORY) playbooks/site.yml --check --diff

deploy: check ## Rol wijzigingen pas uit na een geslaagde lint + dry-run
	ansible-playbook -i $(INVENTORY) playbooks/site.yml
```

Met `ENV ?= acc` krijgt de variabele standaard de veilige waarde `acc`, maar een beheerder kan deze bij aanroep overschrijven via `make check ENV=prod`.

## Voorbeeld

Een beheerder op een Linux-beheerstation bekijkt eerst de beschikbare taken met `make` en draait daarna een veilige controle-run voor `SRV-01.contoso.local` (`10.20.10.5`) in de acceptatie-inventaris:

```bash safe
make
make check ENV=acc
```

```text output
  help           Toon alle beschikbare beheertaken
  lint           Controleer YAML, Bash en Ansible op syntax- en stijlfouten
  check          Voer eerst lint uit en draai daarna een veilige Ansible dry-run
  deploy         Rol wijzigingen pas uit na een geslaagde lint + dry-run
yamllint .
ansible-lint playbooks/site.yml
Passed: 0 failure(s), 0 warning(s) on 6 files.
ansible-playbook -i inventories/acc/hosts.ini playbooks/site.yml --check --diff

PLAY [Basisconfiguratie Linux servers contoso.local] ***************************

TASK [chrony : Stel interne NTP-server 10.20.10.5 in op SRV-01] ****************
changed: [SRV-01.contoso.local]

PLAY RECAP *********************************************************************
SRV-01.contoso.local       : ok=4    changed=1    unreachable=0    failed=0
```

## Veelvoorkomende fouten

- **Spaties in plaats van een TAB gebruiken:** Een editor die een tab automatisch omzet in 4 spaties veroorzaakt direct de klassieke foutmelding `Makefile:14: *** missing separator. Stop.`.
- **`.PHONY` vergeten bij veelvoorkomende mapnamen:** Heb je een map `scripts/` of `test/` in je project en geen `.PHONY: test`, dan meldt GNU Make `make: 'test' is up to date.` en voert het geen enkele test uit.
- **Variabelen niet dubbel escapen voor Bash of `awk`:** Omdat `make` zelf `$VAR` evalueert, moet je voor shell- of `awk`-variabelen binnen een Makefile een dubbele dollar schrijven (`$$1` of `$$HOSTNAME`).
- **Destructieve actie als bovenste target zetten:** Als er geen `.DEFAULT_GOAL` staat, voert een kale `make`-opdracht automatisch het allereerste target in het bestand uit. Zet `help` daarom altijd bovenaan.

## Controle achteraf

Controleer met een dry-run (`make -n`) exact welke shellcommando's `make` zou uitvoeren zonder dat er daadwerkelijk iets op een server wordt aangepast:

```bash safe
make -n deploy ENV=prod
```
