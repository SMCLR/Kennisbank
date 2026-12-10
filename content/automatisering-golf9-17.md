---
id: auto-dev-justfile-taskfile-vs-makefile
title: Moderne taskrunners (just en Taskfile.yml) voor cross-platform beheertaken
category: automatisering
subcategory: DevOps en ontwikkelaarproductiviteit
description: Gestandaardiseerde project- en beheercommando's cross-platform definiëren en uitvoeren met just (justfile) en Task (Taskfile.yml) als modern alternatief voor Make.
kind: procedure
platform: Platformonafhankelijk (Linux / macOS / Windows)
difficulty: gemiddeld
tech: [just, Taskfile, Make, Bash, PowerShell]
tags: [taskrunner, justfile, Taskfile, Makefile, cross-platform, automatisering, DevOps, CLI]
wp: [P2-K1-W2, B1-K2-W2]
related: [makefiles-taskrunners-beheertaken, auto-dev-mise-asdf-toolversies-vastzetten, auto-dev-devcontainers-gestandaardiseerd, auto-dev-editorconfig-prettier-markdownlint]
status: practice
errorcodes: []
source: just Programmer's Manual & Task Documentation | https://just.systems/man/en/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele `Makefile`-bestanden zijn ontworpen voor het compileren van C-bestanden en veroorzaken in beheerprojecten vaak frustratie door tab-vereisten, `.PHONY`-declaraties en verschillen tussen GNU Make op Linux en Windows. Met moderne taskrunners zoals **just** (`justfile`) en **Task** (`Taskfile.yml`) leg je veelgebruikte Terraform-, Ansible-, Docker- en testcommando's leesbaar en platformonafhankelijk vast in de repository.

## Kernonderdelen en opties

| Kenmerk | `Makefile` (GNU Make) | `justfile` (`just`) | `Taskfile.yml` (`go-task`) |
| --- | --- | --- | --- |
| Bestandsformaat | Make-syntax (tabs verplicht) | Eigen leesbare syntax (spaties toegestaan) | Gestructureerde YAML |
| Doelgerichtheid | Build-afhankelijkheden op bestanden | Pure commandorunner (geen `.PHONY` nodig) | Commandorunner met optionele checksum-caching |
| Cross-platform shell | Afhankelijk van `/bin/sh` | Instelbaar via `set windows-shell` | Ingebouwde POSIX-shell-interpreter (`mvdan/sh`) |
| `.env`-ondersteuning | Handmatig via `include` | Ingebouwd via `set dotenv-load` | Ingebouwd via `dotenv: ['.env']` |
| Parameters & defaults | Beperkt via omgevingsvariabelen | Positionele parameters met standaardwaarden | Variabelen via `vars:` en `CLI_ARGS` |
| Zelfdocumentatie | Handmatige `help`-target nodig | `just --list` toont automatisch comments | `task --list` toont `desc:` velden |

## Stappenplan en voorbeeldscript

Kies binnen een team één standaard per repository. Hieronder staat een cross-platform `justfile` voor een infrastructuurproject met `.env`-ondersteuning en OS-specifieke shellkeuze.

```text
# justfile
set dotenv-load := true
set shell := ["bash", "-euo", "pipefail", "-c"]
set windows-shell := ["pwsh.exe", "-NoLogo", "-Command"]

# Toon alle beschikbare beheertaken
default:
    @just --list

# Valideer Terraform-configuratie voor een omgeving (bijv. just tf-plan prod)
tf-plan env="dev":
    terraform -chdir=infra/{{env}} init -input=false
    terraform -chdir=infra/{{env}} validate
    terraform -chdir=infra/{{env}} plan -out=tfplan

# Voer linters uit op YAML en Markdown
lint:
    yamllint .
    markdownlint "**/*.md"
```

Wil je liever YAML en ingebouwde up-to-date controles (`sources`/`generates`) zodat taken alleen draaien als bronbestanden gewijzigd zijn, gebruik dan `Taskfile.yml`:

```yaml
# Taskfile.yml
version: '3'

dotenv: ['.env']

tasks:
  default:
    desc: Toon alle beschikbare taken
    cmds:
      - task --list

  tf-plan:
    desc: Voer Terraform validate en plan uit voor ENV (standaard dev)
    vars:
      ENV: '{{.ENV | default "dev"}}'
    dir: 'infra/{{.ENV}}'
    cmds:
      - terraform init -input=false
      - terraform validate
      - terraform plan -out=tfplan

  build-docs:
    desc: Genereer statische documentatie alleen bij wijzigingen
    sources:
      - docs/**/*.md
      - mkdocs.yml
    generates:
      - site/index.html
    cmds:
      - mkdocs build --strict
```

Voer taken vervolgens uniform uit op elk werkstation of in CI:

```bash safe
# Overzicht van taken bekijken
just --list
task --list

# Taak met parameter uitvoeren
just tf-plan prod
task tf-plan ENV=prod
```

## Voorbeeld

```text output
$ just --list
Available recipes:
    default        # Toon alle beschikbare beheertaken
    lint           # Voer linters uit op YAML en Markdown
    tf-plan env="dev" # Valideer Terraform-configuratie voor een omgeving (bijv. just tf-plan prod)

$ task --list
task: Available tasks for this project:
* build-docs:   Genereer statische documentatie alleen bij wijzigingen
* default:      Toon alle beschikbare taken
* tf-plan:      Voer Terraform validate en plan uit voor ENV (standaard dev)
```

## Veelvoorkomende fouten

- **Bash-syntax in Windows-recepten**: Wanneer `justfile` op Windows `pwsh.exe` gebruikt maar een recept `export VAR=1` of `rm -rf` bevat, faalt het op Windows. Gebruik platformonafhankelijke CLI-tools of split recepten met `[unix]` en `[windows]` attributen in `just`.
- **Vergeten dat `just` elke regel in een aparte subshell draait**: Een `cd infra/dev` op regel 1 werkt niet door op regel 2. Gebruik `[working-directory: 'infra/dev']`, een shebang-recept (`#!/usr/bin/env bash`), of vlaggen zoals `terraform -chdir=...`.
- **Geheimen in `justfile` of `Taskfile.yml` hardcoden**: Commit nooit tokens in taakdefinities; laad ze uit een genegeerd `.env`-bestand of omgevingsvariabelen uit CI.
- **Task-caching overslaat vereiste stap**: Als `sources` in `Taskfile.yml` niet alle relevante configuratiebestanden omvat, meldt Task ten onrechte `is up to date`. Gebruik `task --force <taak>` tijdens debuggen en vul `sources` volledig aan.

## Controle achteraf

Controleer de syntax van het taakbestand zonder daadwerkelijk wijzigingen door te voeren (dry-run) en test de standaarduitvoer:

```bash safe
just --dry-run tf-plan dev
task --dry tf-plan ENV=dev
```

---
id: auto-dev-devcontainers-gestandaardiseerd
title: Gestandaardiseerde beheeromgevingen leveren met Dev Containers
category: automatisering
subcategory: DevOps en ontwikkelaarproductiviteit
description: Reproduceerbare ontwikkel- en beheercontainers met vooraf geïnstalleerde Terraform-, Ansible- en kubectl-tooling bouwen met devcontainer.json.
kind: procedure
platform: Platformonafhankelijk (Docker / VS Code / Codespaces)
difficulty: gemiddeld
tech: [Dev Containers, Docker, VS Code, Terraform, Ansible]
tags: [devcontainers, devcontainer.json, Docker, VS Code, onboarding, reproduceerbaarheid, IaC, CLI]
wp: [P2-K1-W2, P2-K2-W1]
related: [dockerfile-recepten-voor-beheerders, auto-dev-mise-asdf-toolversies-vastzetten, auto-dev-justfile-taskfile-vs-makefile, auto-dev-editorconfig-prettier-markdownlint]
status: practice
errorcodes: []
source: Development Containers Specification | https://containers.dev/implementors/json_reference/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nieuwe teamleden of beheerders verliezen vaak uren aan het installeren van exact de juiste versies van Terraform, Ansible, `kubectl`, Helm en linters op Windows, macOS of Linux. Met **Dev Containers** (`.devcontainer/devcontainer.json`) leg je de volledige werkruimte, CLI-tools en editor-extensies als code vast in de repository, zodat iedereen binnen enkele minuten in een identieke Linux-container werkt.

## Kernonderdelen en opties

| Onderdeel in `devcontainer.json` | Functie | Praktijkvoorbeeld |
| --- | --- | --- |
| `image` of `build.dockerfile` | Bepaalt het basisimage van de container | `mcr.microsoft.com/devcontainers/base:debian-12` |
| `features` | Modulaire, vooraf gebouwde tool-installaties | Terraform, kubectl, Azure CLI, GitHub CLI |
| `customizations.vscode.extensions` | Installeert vereiste VS Code-extensies automatisch | `hashicorp.terraform`, `redhat.ansible` |
| `mounts` | Koppelt hostmappen zoals SSH-keys of kubeconfig (read-only) | `~/.ssh` of `~/.kube` veilig beschikbaar maken |
| `postCreateCommand` | Draait eenmalig na aanmaken van de container | `ansible-galaxy collection install -r requirements.yml` |
| `remoteUser` | Voert de sessie uit als niet-root gebruiker | `vscode` (voorkomt root-bestanden op de host) |

## Stappenplan en voorbeeldscript

Maak in de root van je repository de map `.devcontainer/` aan en plaats daarin `devcontainer.json`. Gebruik officiële Dev Container Features met vastgezette versies zodat builds voorspelbaar blijven.

```json
{
  "name": "Infra Beheeromgeving",
  "image": "mcr.microsoft.com/devcontainers/base:debian-12",
  "features": {
    "ghcr.io/devcontainers/features/terraform:1": {
      "version": "1.9.8",
      "tflint": "0.53.0"
    },
    "ghcr.io/devcontainers/features/kubectl-helm-minikube:1": {
      "version": "1.31",
      "helm": "3.16",
      "minikube": "none"
    },
    "ghcr.io/devcontainers/features/python:1": {
      "version": "3.12"
    },
    "ghcr.io/devcontainers/features/github-cli:1": {}
  },
  "customizations": {
    "vscode": {
      "extensions": [
        "hashicorp.terraform",
        "redhat.ansible",
        "ms-kubernetes-tools.vscode-kubernetes-tools",
        "editorconfig.editorconfig"
      ],
      "settings": {
        "terminal.integrated.defaultProfile.linux": "bash",
        "editor.formatOnSave": true
      }
    }
  },
  "remoteUser": "vscode",
  "postCreateCommand": "pip install --user ansible-core==2.17.5 yamllint && ansible-galaxy collection install -r requirements.yml"
}
```

Je kunt dezelfde container ook buiten VS Code vanaf de commandline starten en testen met de officiële `@devcontainers/cli`:

```bash change
# Dev Container bouwen en starten vanuit de huidige projectmap
devcontainer up --workspace-folder .

# Een commando binnen de gestarte Dev Container uitvoeren
devcontainer exec --workspace-folder . terraform version
```

## Voorbeeld

```text output
$ devcontainer exec --workspace-folder . bash -c "terraform version && ansible --version | head -n 1 && kubectl version --client"
Terraform v1.9.8
on linux_amd64
ansible [core 2.17.5]
Client Version: v1.31.2
Kustomize Version: v5.4.2
```

## Veelvoorkomende fouten

- **Trage bestands-I/O op Windows**: Wanneer de repository op `C:\` staat in plaats van het WSL2-bestandssysteem (`\\wsl$\...`), worden `git status` en Ansible-runs merkbaar traag. Clone de repository rechtstreeks in WSL2 of gebruik *Clone Repository in Container Volume*.
- **Ongepinde versies (`latest`)**: Features met `"version": "latest"` zorgen ervoor dat een container die vandaag werkt volgende maand breekt door een major upgrade. Leg altijd minor- of patchversies vast.
- **Credentials in het image bakken**: Kopieer nooit `.aws`, `.azure` of `.ssh` via een `COPY`-instructie in een Dockerfile. Gebruik read-only `mounts` of SSH-agent forwarding.
- **Line-ending problemen (CRLF vs LF)**: Scripts die op Windows zijn uitgecheckt met CRLF falen in de Linux-container met `bad interpreter: /bin/bash^M`. Voeg een `.gitattributes`-bestand met `*.sh text eol=lf` toe.

## Controle achteraf

Verifieer binnen de container dat alle vereiste tools op de juiste versie draaien, dat de gebruiker niet `root` is en dat bestanden de juiste eigendomsrechten houden:

```bash safe
whoami
terraform version
ansible --version
kubectl version --client
git status
```

---
id: auto-dev-direnv-automatische-env-per-map
title: Omgevingsvariabelen en cloudprofielen automatisch laden met direnv
category: automatisering
subcategory: DevOps en ontwikkelaarproductiviteit
description: Projectspecifieke omgevingsvariabelen, cloudprofielen en Kubernetes-contexten veilig en automatisch activeren per map met direnv.
kind: procedure
platform: Linux / macOS / WSL2
difficulty: beginner
tech: [direnv, Bash, Zsh, AWS CLI, Kubernetes]
tags: [direnv, envrc, omgevingsvariabelen, AWS_PROFILE, KUBECONFIG, cloudprofiel, shell, beveiliging]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-dotenv-omgevingsvariabelen-config, auto-dev-mise-asdf-toolversies-vastzetten, auto-dev-justfile-taskfile-vs-makefile]
status: practice
errorcodes: []
source: direnv Documentation | https://direnv.net/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerders schakelen voortdurend tussen klantprojecten, test- en productieomgevingen. Handmatig `export AWS_PROFILE=...` of `export KUBECONFIG=...` uitvoeren leidt snel tot gevaarlijke vergissingen waarbij een wijziging in de verkeerde tenant of cluster belandt. Met **direnv** worden omgevingsvariabelen automatisch geladen zodra je een projectmap binnengaat, en direct weer opgeruimd wanneer je de map verlaat.

## Kernonderdelen en opties

| Onderdeel / commando | Functie | Gebruik |
| --- | --- | --- |
| `.envrc` | Shell-bestand per map met variabelen en helpers | Bevat `export`, `PATH_add`, `dotenv`, `layout` |
| `direnv allow` | Keurt een nieuw of gewijzigd `.envrc`-bestand goed | Verplichte beveiligingsstap na elke wijziging |
| `direnv deny` | Trekt goedkeuring in en laadt variabelen uit | Direct deactiveren van een mapconfiguratie |
| `direnv status` | Toont actieve `.envrc`, goedkeuringsstatus en hook | Diagnose bij niet-ladende variabelen |
| `dotenv_if_exists` | Laadt optioneel een lokaal `.env`-bestand | Scheidt deelbare instellingen van lokale geheimen |
| `layout python` | Activeert automatisch een lokale virtualenv (`.direnv/python-...`) | Geen handmatige `source .venv/bin/activate` meer |

## Stappenplan en voorbeeldscript

Installeer `direnv` via je pakketbeheerder en koppel de shell-hook éénmalig in `~/.bashrc` of `~/.zshrc`:

```bash change
# Voor Bash (~/.bashrc)
echo 'eval "$(direnv hook bash)"' >> ~/.bashrc
source ~/.bashrc

# Voor Zsh (~/.zshrc)
# echo 'eval "$(direnv hook zsh)"' >> ~/.zshrc
```

Maak daarna in je projectmap een `.envrc` aan. Zet algemene, niet-gevoelige projectinstellingen in `.envrc` en laad lokale secrets uit een door Git genegeerd `.env.local`-bestand:

```bash change
cat <<'EOF' > .envrc
# Cloud- en Kubernetes-context voor deze projectmap
export AWS_PROFILE="klant-a-staging"
export AWS_REGION="eu-central-1"
export KUBECONFIG="$PWD/.kube/staging.yaml"
export TF_VAR_environment="staging"

# Projectspecifieke scripts toevoegen aan PATH
PATH_add bin

# Lokale geheimen alleen laden als het bestand bestaat
dotenv_if_exists .env.local
EOF

# Voeg .env.local toe aan .gitignore zodat secrets nooit worden gecommit
grep -qxF '.env.local' .gitignore 2>/dev/null || echo '.env.local' >> .gitignore

# Keur het .envrc-bestand expliciet goed
direnv allow .
```

## Voorbeeld

```text output
$ cd ~/projecten/klant-a-infra
direnv: loading ~/projecten/klant-a-infra/.envrc
direnv: export +AWS_PROFILE +AWS_REGION +KUBECONFIG +TF_VAR_environment ~PATH

$ echo "$AWS_PROFILE | $TF_VAR_environment"
klant-a-staging | staging

$ cd ..
direnv: unloading
```

## Veelvoorkomende fouten

- **`.envrc` blokkeert zonder goedkeuring**: De melding `direnv: error .envrc is blocked` is bewust beveiligingsgedrag tegen kwaadaardige repositories. Controleer altijd eerst de inhoud van `.envrc` voordat je `direnv allow` uitvoert.
- **Geheimen rechtstreeks in een gecommitte `.envrc`**: Sla nooit API-sleutels of wachtwoorden op in `.envrc` als dat bestand in Git staat. Gebruik `dotenv_if_exists .env.local` of haal geheimen op via een secret manager CLI.
- **Hook te laat of dubbel geladen in shellprofiel**: Plaats `eval "$(direnv hook bash)"` onderaan `~/.bashrc`, ná eventuele `PATH`-aanpassingen, anders kunnen paden overschreven worden.
- **Verwachten dat `direnv` ook in cronjobs of CI-scripts werkt**: `direnv` haakt in op de interactieve shell-prompt. Gebruik in niet-interactieve scripts expliciet `direnv exec /pad/naar/project <commando>`.

## Controle achteraf

Controleer met `direnv status` of het juiste bestand is geladen en test het betreden en verlaten van de map:

```bash safe
direnv status
cd .. && echo "Buiten map: ${AWS_PROFILE:-leeg}"
cd - >/dev/null && echo "In map: ${AWS_PROFILE:-leeg}"
```

---
id: auto-dev-mise-asdf-toolversies-vastzetten
title: Exacte versies van CLI-tools per repository vastleggen met mise
category: automatisering
subcategory: DevOps en ontwikkelaarproductiviteit
description: Consistente versies van Terraform, Python, Node.js en kubectl per project automatisch installeren en activeren met mise.toml.
kind: procedure
platform: Linux / macOS / WSL2
difficulty: gemiddeld
tech: [mise, Terraform, Python, Node.js, kubectl]
tags: [mise, asdf, versiebeheer, mise.toml, tool-versions, Terraform, Python, reproduceerbaarheid]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-dev-direnv-automatische-env-per-map, auto-dev-devcontainers-gestandaardiseerd, auto-dev-justfile-taskfile-vs-makefile]
status: practice
errorcodes: []
source: mise-en-place Documentation | https://mise.jdx.dev/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een infrastructuurteam draait de ene repository op Terraform 1.6 en Python 3.11, terwijl een nieuwer project Terraform 1.9 en Node.js 22 vereist. Zonder centrale toolmanager ontstaan onverklaarbare state-fouten en afwijkende linter-uitkomsten. Met **mise** (de snelle, in Rust geschreven opvolger van `asdf` die ook `.tool-versions` ondersteunt) leg je alle vereiste runtime- en CLI-versies vast in `mise.toml`, zowel voor lokale werkstations als voor CI-pipelines.

## Kernonderdelen en opties

| Onderdeel / commando | Functie | Praktijkvoorbeeld |
| --- | --- | --- |
| `mise.toml` | Declaratieve configuratie van tools, env-vars en taken | Vastleggen van `terraform`, `python`, `kubectl`, `node` |
| `mise use <tool>@<ver>` | Installeert tool en schrijft versie weg in `mise.toml` | `mise use terraform@1.9.8` |
| `mise install` | Installeert alle in `mise.toml` vastgelegde tools | Onboarding van nieuwe beheerder of CI-runner |
| `mise doctor` | Controleert PATH, shims en shell-activatie | Snelle diagnose bij versieconflicten |
| `mise exec -- <cmd>` | Voert commando uit met exacte projecttools zonder shell-hook | Gebruik in CI/CD-scripts of cronjobs |
| `.tool-versions` | Compatibiliteitsbestand uit het `asdf`-ecosysteem | Wordt door `mise` automatisch herkend |

## Stappenplan en voorbeeldscript

Activeer `mise` eenmalig in je shellprofiel (bijvoorbeeld `~/.bashrc`):

```bash change
echo 'eval "$(mise activate bash)"' >> ~/.bashrc
source ~/.bashrc
```

Maak daarna een `mise.toml` in de root van je repository met exact gepinde toolversies en optionele omgevingsvariabelen:

```toml
# mise.toml
[tools]
terraform = "1.9.8"
kubectl = "1.31.2"
helm = "3.16.2"
python = "3.12.7"
node = "22.11.0"
just = "1.36.0"

[env]
_.python.venv = { path = ".venv", create = true }
TF_IN_AUTOMATION = "true"
```

Installeer alle opgegeven versies in één commando en controleer welke binaries actief zijn:

```bash change
# Configuratie vertrouwen (eenmalig per nieuw project)
mise trust

# Alle vastgelegde tools installeren
mise install

# Actieve versies binnen deze map tonen
mise current
```

## Voorbeeld

```text output
$ mise install
mise terraform@1.9.8 ✓ installed
mise kubectl@1.31.2 ✓ installed
mise helm@3.16.2 ✓ installed
mise python@3.12.7 ✓ installed
mise node@22.11.0 ✓ installed
mise just@1.36.0 ✓ installed

$ mise current
helm 3.16.2
just 1.36.0
kubectl 1.31.2
node 22.11.0
python 3.12.7
terraform 1.9.8
```

## Veelvoorkomende fouten

- **Systeemversie blijft actief ondanks `mise install`**: Controleer met `which terraform` of het pad onder `~/.local/share/mise/installs/...` valt. Als `/usr/bin/terraform` eerder in `$PATH` staat, ontbreekt `mise activate` in je shellprofiel.
- **`mise.toml` wordt genegeerd wegens ontbrekende trust**: Net als bij `direnv` vereist `mise` dat je een nieuw configuratiebestand eerst vertrouwt met `mise trust` voordat `[env]`-secties worden uitgevoerd.
- **Onduidelijke versieranges zoals `latest` of `1`**: Het vastleggen van `terraform = "1"` kan ongemerkt een minor upgrade veroorzaken. Pin altijd tot op patchniveau (`1.9.8`) voor infrastructuurtools.
- **GitHub API rate limits in CI**: Bij het downloaden van veel tools via GitHub Releases op gedeelde runners kun je tegen rate limits aanlopen. Geef in CI een `GITHUB_TOKEN` (via `${{ secrets.GITHUB_TOKEN }}`) door aan `mise install`.

## Controle achteraf

Draai `mise doctor` en verifieer dat elke tool exact uit de `mise`-installatiemap komt:

```bash safe
mise doctor
mise which terraform
terraform version
python --version
```

---
id: auto-dev-editorconfig-prettier-markdownlint
title: Consistente opmaak afdwingen met EditorConfig, Prettier en linters
category: automatisering
subcategory: DevOps en ontwikkelaarproductiviteit
description: Inspringing, regeleinden en opmaak van YAML, JSON, Markdown en shellscripts automatisch uniform houden met EditorConfig, Prettier, yamllint en markdownlint.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [EditorConfig, Prettier, yamllint, markdownlint, pre-commit]
tags: [EditorConfig, Prettier, yamllint, markdownlint, formatting, linting, YAML, Markdown]
wp: [P2-K1-W2, B1-K2-W2]
related: [git-tags-releases-hooks-precommit, powershell-scriptbeheer-team-git-module-review, auto-dev-justfile-taskfile-vs-makefile, auto-dev-docs-mkdocs-docusaurus-ci-publicatie]
status: practice
errorcodes: []
source: EditorConfig & Prettier Documentation | https://editorconfig.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In teams waar beheerders werken met VS Code, Vim, Nano of JetBrains ontstaan snel rommelige Git-diffs door gemengde tabs en spaties, CRLF-regeleinden of afwijkende YAML-inspringing. Door **EditorConfig** te combineren met geautomatiseerde formatters en linters (**Prettier**, **yamllint**, **markdownlint**) voorkom je opmaakdiscussies in pull requests en vang je syntaxfouten in YAML en configuratiebestanden vroeg af.

## Kernonderdelen en opties

| Tool / bestand | Doel | Bereik |
| --- | --- | --- |
| `.editorconfig` | Basisregels voor inspringing, charset en regeleinde direct in de editor | Alle tekstbestanden in de repo |
| `.prettierrc.json` | Automatische, deterministische opmaak zonder discussie | JSON, YAML, Markdown |
| `.yamllint.yml` | Controleert YAML-structuur, dubbele keys en inspringing | Ansible, Kubernetes, CI-pipelines |
| `.markdownlint.json` | Handhaaft consistente koppen, lijsten en codeblokken | README's, runbooks, docs |
| `pre-commit` / CI-check | Voert controle automatisch uit vóór commit en bij elke PR | Voorkomt niet-geformatteerde merges |

## Stappenplan en voorbeeldscript

Plaats een `.editorconfig` in de root van de repository zodat elke gangbare editor direct dezelfde basisregels hanteert:

```ini
# .editorconfig
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 2

[*.{py,ps1}]
indent_size = 4

[Makefile]
indent_style = tab

[*.md]
trim_trailing_whitespace = false
```

Voeg configuratie toe voor Prettier (`.prettierrc.json`) en `yamllint` (`.yamllint.yml`) die niet met elkaar botsen:

```json
{
  "printWidth": 100,
  "tabWidth": 2,
  "singleQuote": true,
  "trailingComma": "es5",
  "endOfLine": "lf"
}
```

```yaml
# .yamllint.yml
extends: default

rules:
  line-length:
    max: 120
    level: warning
  document-start: disable
  truthy:
    allowed-values: ['true', 'false', 'on', 'off']
```

Voer de controles lokaal of in een CI-stap uit in alleen-lezen modus (`--check`), zodat een pipeline faalt wanneer een bestand niet aan de standaard voldoet:

```bash safe
# Opmaak controleren zonder bestanden te wijzigen (CI-modus)
npx --yes prettier --check "**/*.{json,yml,yaml,md}"
yamllint -c .yamllint.yml .
npx --yes markdownlint-cli2 "**/*.md"
```

Om bestanden lokaal automatisch te herstellen gebruik je `--write`:

```bash change
npx --yes prettier --write "**/*.{json,yml,yaml,md}"
```

## Voorbeeld

```text output
$ npx --yes prettier --check "**/*.{json,yml,yaml,md}"
Checking formatting...
All matched files use Prettier code style!

$ yamllint -c .yamllint.yml .
./playbooks/deploy.yml
  14:9      error    duplication of key "become" in mapping  (key-duplicates)
```

## Veelvoorkomende fouten

- **Conflicten tussen Prettier en `yamllint`**: Prettier breekt regels standaard af op 80 tekens, terwijl `yamllint` standaard waarschuwt bij 80 en document-start (`---`) verwacht. Stem `printWidth` en `line-length` expliciet op elkaar af.
- **GitHub Actions `on:` triggert `yamllint` truthy-fout**: In YAML 1.1 wordt `on` gezien als boolean. Voeg `'on'` en `'off'` toe aan `allowed-values` onder `truthy` in `.yamllint.yml`.
- **`.editorconfig` werkt niet in VS Code**: VS Code heeft de extensie *EditorConfig for VS Code* nodig om `.editorconfig` volledig te respecteren. Voeg deze extensie toe aan `.vscode/extensions.json` of `devcontainer.json`.
- **Grote eenmalige herformattering vertroebelt `git blame`**: Voer een eerste opschoning altijd uit in één aparte commit en registreer die commit-hash in `.git-blame-ignore-revs`.

## Controle achteraf

Test dat zowel een opzettelijk verkeerd ingesprongen YAML-bestand wordt opgemerkt als dat een schone run exitcode `0` oplevert:

```bash safe
yamllint -c .yamllint.yml .
echo "Exitcode yamllint: $?"
npx --yes prettier --check "**/*.{json,yml,yaml}"
echo "Exitcode prettier: $?"
```

---
id: auto-dev-tmux-scripts-beheersessies
title: Meerdere serversessies en logstreams automatiseren met tmux
category: automatisering
subcategory: DevOps en ontwikkelaarproductiviteit
description: Persistente beheersessies met meerdere vensters, gesplitste panes en SSH-verbindingen idempotent opstarten via Bash-scripts en tmux.
kind: script
platform: Linux / macOS / WSL2
difficulty: gemiddeld
tech: [tmux, Bash, SSH, Linux]
tags: [tmux, terminal-multiplexer, SSH, logstreams, sessiebeheer, Bash, beheer, incidentrespons]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-dev-fzf-ripgrep-fd-cli-versnelling, auto-dev-justfile-taskfile-vs-makefile, auto-dev-direnv-automatische-env-per-map]
status: practice
errorcodes: []
source: tmux Manual Page | https://man.openbsd.org/tmux | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij onderhoudsvensters, deployments of storingen heb je vaak tegelijkertijd logstreams, monitoring en meerdere SSH-sessies nodig. Als een SSH-verbinding wegvalt, gaan losse terminalprocessen verloren. Met **tmux** blijven sessies op de achtergrond doorlopen en kun je via een idempotent script met één commando een complete beheerindeling (vensters en panes) opbouwen of opnieuw koppelen.

## Kernonderdelen en opties

| Commando / optie | Functie | Praktijkgebruik |
| --- | --- | --- |
| `tmux has-session -t <naam>` | Controleert of een sessie al bestaat (exitcode 0 of 1) | Maakt opstartscripts idempotent |
| `tmux new-session -d -s <naam>` | Start een nieuwe sessie op de achtergrond (detached) | Opbouwen van indeling vóór `attach` |
| `tmux new-window -t <sessie> -n <naam>` | Voegt een benoemd venster (tab) toe | Scheiden van bijv. `logs`, `deploy`, `monitor` |
| `tmux split-window -h` / `-v` | Splitst het actieve venster horizontaal of verticaal | Twee logstreams of servers naast elkaar |
| `tmux send-keys -t <doel> "<cmd>" C-m` | Stuurt een commando + Enter naar een specifieke pane | Automatisch `journalctl -f` of `ssh` starten |
| `tmux set-window-option synchronize-panes on` | Stuurt toetsaanslagen tegelijk naar alle panes | Identieke read-only checks op meerdere nodes |

## Stappenplan en voorbeeldscript

Sla onderstaand script op als `ops-session.sh` en maak het uitvoerbaar (`chmod +x ops-session.sh`). Het script controleert eerst of de sessie `prod-ops` al bestaat; zo ja, dan koppelt het direct opnieuw aan zonder dubbele vensters te openen.

```bash change
#!/usr/bin/env bash
set -euo pipefail

SESSION="prod-ops"

# Bestaat de sessie al? Dan direct opnieuw koppelen
if tmux has-session -t "$SESSION" 2>/dev/null; then
    exec tmux attach-session -t "$SESSION"
fi

# 1. Nieuw hoofdvenster 'logs' aanmaken in detached modus
tmux new-session -d -s "$SESSION" -n "logs"
tmux send-keys -t "$SESSION:logs.0" "ssh web01.example.internal 'journalctl -u nginx -f'" C-m

# Horizontaal splitsen voor de tweede webserver
tmux split-window -h -t "$SESSION:logs"
tmux send-keys -t "$SESSION:logs.1" "ssh web02.example.internal 'journalctl -u nginx -f'" C-m
tmux select-layout -t "$SESSION:logs" even-horizontal

# 2. Tweede venster 'cluster' voor Kubernetes-status en lokale shell
tmux new-window -t "$SESSION" -n "cluster"
tmux send-keys -t "$SESSION:cluster.0" "kubectl get pods -A --watch" C-m
tmux split-window -v -t "$SESSION:cluster"
tmux send-keys -t "$SESSION:cluster.1" "cd ~/infra && git status" C-m

# Focus op venster 'logs' en koppelen aan de sessie
tmux select-window -t "$SESSION:logs"
exec tmux attach-session -t "$SESSION"
```

Handige basisinstellingen in `~/.tmux.conf` voor soepel dagelijks beheer:

```text
# ~/.tmux.conf
set -g mouse on
set -g history-limit 50000
set -g base-index 1
setw -g pane-base-index 1
set -g status-interval 5
```

## Voorbeeld

```text output
$ tmux list-sessions
prod-ops: 2 windows (created Wed Dec  9 21:40:12 2026) (attached)

$ tmux list-windows -t prod-ops
0: logs* (2 panes) [160x45] [layout bb5e,160x45,0,0{80x45,0,0,0,79x45,81,0,1}]
1: cluster- (2 panes) [160x45] [layout 8a31,160x45,0,0[160x22,0,0,2,160x22,0,23,3]]
```

## Veelvoorkomende fouten

- **Indexering 0 vs 1 bij `base-index`**: Als `~/.tmux.conf` `pane-base-index 1` instelt, bestaat pane `.0` niet meer en faalt `send-keys -t "$SESSION:logs.0"`. Gebruik consequente indexering of sla het unieke pane-ID op via `pane_id=$(tmux split-window -P -F '#{pane_id}' ...)`.
- **Vergeten dat `synchronize-panes` nog aanstaat**: Een destructief commando (zoals `reboot` of `rm`) met gesynchroniseerde panes raakt direct alle servers tegelijk. Toon de synchronisatiestatus opvallend in de tmux-statusbalk en schakel deze na een check direct weer uit.
- **Geneste tmux-sessies**: Als je lokaal in tmux zit en via SSH op een server nog een tmux-sessie opent, onderschept de lokale tmux standaard `Ctrl+b`. Stuur `Ctrl+b` twee keer naar de externe sessie, of geef externe sessies een andere prefix.
- **Te kleine scrollback-buffer**: De standaard `history-limit` van 2000 regels is te krap voor drukke logstreams. Verhoog deze in `~/.tmux.conf` naar bijvoorbeeld `50000`.

## Controle achteraf

Controleer vanuit een tweede terminal dat de sessie en alle vensters actief zijn en dat loskoppelen (`Ctrl+b` gevolgd door `d`) de processen in leven houdt:

```bash safe
tmux list-sessions
tmux list-panes -s -t prod-ops -F "#{window_name}.#{pane_index}: #{pane_current_command}"
```

---
id: auto-dev-fzf-ripgrep-fd-cli-versnelling
title: Sneller zoeken in logs, repos en configs met ripgrep, fd en fzf
category: automatisering
subcategory: DevOps en ontwikkelaarproductiviteit
description: Bestanden, configuraties en logregels razendsnel doorzoeken en interactief selecteren met ripgrep (rg), fd en fzf op de commandline en in scripts.
kind: reference
platform: Platformonafhankelijk (Linux / macOS / Windows)
difficulty: beginner
tech: [ripgrep, fd, fzf, Bash, PowerShell]
tags: [ripgrep, rg, fd, fzf, CLI, zoeken, logs, productiviteit, shell]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-dev-tmux-scripts-beheersessies, auto-dev-direnv-automatische-env-per-map, auto-dev-justfile-taskfile-vs-makefile]
status: practice
errorcodes: []
source: ripgrep, fd & fzf Official Repositories | https://github.com/BurntSushi/ripgrep | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele tools zoals `grep -rn` en `find` doorzoeken standaard ook `.git/`-, `node_modules/`- en `.terraform/`-mappen, waardoor ze traag zijn en veel ruis opleveren. De moderne combinatie **ripgrep (`rg`)**, **fd** en **fzf** respecteert automatisch `.gitignore`, werkt razendsnel parallel over meerdere CPU-cores en maakt interactieve selectie in zowel dagelijks beheer als Bash-scripts mogelijk.

## Kernonderdelen en opties

| Tool | Vervangt | Belangrijkste voordeel | Veelgebruikte vlaggen |
| --- | --- | --- | --- |
| `rg` (ripgrep) | `grep -rn` | Respecteert `.gitignore`, zeer hoge snelheid | `-t yaml`, `-g '*.tf'`, `-n`, `--hidden`, `-l` |
| `fd` | `find` | Eenvoudige syntax, slimme hoofdlettergevoeligheid | `-e tf`, `-t f` (files), `-H` (hidden), `-x` (exec) |
| `fzf` | handmatig kopiëren/plakken | Fuzzy-filter voor willekeurige `stdin`-lijsten | `--preview`, `--multi`, `--prompt`, `--height 40%` |

## Stappenplan en voorbeeldscript

Gebruik `rg` en `fd` direct voor snelle, gerichte zoekacties in infrastructuur-repositories en logmappen:

```bash safe
# Zoek naar 'instance_type' alleen in Terraform-bestanden
rg -g '*.tf' 'instance_type' infra/

# Zoek fouten in logs (ook in verborgen/genegeerde mappen met --no-ignore)
rg --no-ignore -n 'ERROR|CRITICAL' /var/log/myapp/

# Vind alle YAML-bestanden die de laatste 7 dagen zijn gewijzigd
fd -e yml -e yaml --changed-within 7d .
```

Combineer `fd`, `rg` en `fzf` in herbruikbare shellfuncties (bijvoorbeeld in `~/.bashrc`) om interactief Kubernetes-pods of configuratiebestanden te kiezen met live preview:

```bash safe
# Interactief een Terraform- of YAML-bestand kiezen en openen in $EDITOR
fedit() {
    local bestand
    bestand=$(fd -t f -e tf -e yml -e yaml | fzf --height 50% --preview 'head -n 40 {}')
    if [[ -n "${bestand:-}" ]]; then
        "${EDITOR:-vi}" "$bestand"
    fi
}

# Interactief een Kubernetes-pod kiezen en logs streamen
klogs() {
    local ns="${1:-default}"
    local pod
    pod=$(kubectl get pods -n "$ns" --no-headers -o custom-columns=':metadata.name' \
        | fzf --prompt="Pod ($ns)> " --height 40%)
    if [[ -n "${pod:-}" ]]; then
        kubectl logs -n "$ns" "$pod" --tail=100 -f
    fi
}
```

Stel `fzf` standaard in om `fd` te gebruiken in plaats van `find`, zodat `Ctrl+T` in de terminal direct `.gitignore` respecteert:

```bash change
export FZF_DEFAULT_COMMAND='fd --type f --strip-cwd-prefix --hidden --exclude .git'
```

## Voorbeeld

```text output
$ rg -g '*.tf' -n 'instance_type' infra/
infra/prod/compute.tf:18:  instance_type = "t3.medium"
infra/staging/compute.tf:14:  instance_type = "t3.small"

$ fd -e tf infra/
infra/prod/compute.tf
infra/prod/network.tf
infra/staging/compute.tf
```

## Veelvoorkomende fouten

- **Geen resultaten in logmappen door `.gitignore`**: Zowel `rg` als `fd` slaan standaard verborgen bestanden en paden uit `.gitignore` over. Gebruik `rg --no-ignore --hidden` of `fd -HI` wanneer je zoekt in `logs/`, `.env`-bestanden of `.github/workflows/`.
- **Naamconflict op Debian/Ubuntu (`fdfind`)**: Op Debian en Ubuntu heet het pakket `fd-find` en het commando `fdfind`. Maak een symlink aan (`ln -s "$(which fdfind)" ~/.local/bin/fd`) zodat scripts cross-platform `fd` kunnen aanroepen.
- **Foutmelding bij annuleren van `fzf` onder `set -euo pipefail`**: Als een gebruiker op `Esc` drukt in `fzf`, geeft het proces exitcode `130` terug waardoor een strict script stopt. Vang dit op met `|| true` en controleer of de variabele leeg is.
- **Onveilige commando-injectie in `--preview`**: Plaats `{}` in `fzf --preview` zonder extra dubbele quotes eromheen; `fzf` quoteert `{}` zelf veilig tegen spaties en speciale tekens.

## Controle achteraf

Verifieer dat alle drie de binaries in `$PATH` staan en dat de zoekresultaten in een Git-repository `.git/` netjes uitsluiten:

```bash safe
rg --version | head -n 1
fd --version
fzf --version
fd --type f | grep -c '^.git/' || true
```

---
id: auto-dev-cookiecutter-copier-projecttemplates
title: Projecttemplates voor IaC en scripts genereren met Copier
category: automatisering
subcategory: DevOps en ontwikkelaarproductiviteit
description: Nieuwe Terraform-modules, Ansible-roles en automatiseringsprojecten gestandaardiseerd genereren en bijwerken met Copier.
kind: procedure
platform: Platformonafhankelijk (Python 3)
difficulty: gemiddeld
tech: [Copier, Cookiecutter, Jinja2, Git, Python]
tags: [Copier, Cookiecutter, scaffolding, templates, Jinja2, Terraform, Ansible, standaardisatie]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-scriptbeheer-team-git-module-review, auto-dev-editorconfig-prettier-markdownlint, auto-dev-justfile-taskfile-vs-makefile, script-lifecycle-versie-changelog-documentatie-uitfasering]
status: practice
errorcodes: []
source: Copier Documentation | https://copier.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer teams nieuwe Terraform-modules, Ansible-roles of Python-beheerscripts starten door oude projecten te kopiëren, blijven verouderde CI-workflows, hardcoded namen en ontbrekende linters rondzingen. Met **Copier** (de moderne opvolger van Cookiecutter) genereer je nieuwe repositories vanuit één centrale Git-template en kun je latere template-verbeteringen via `copier update` gestructureerd doorvoeren naar bestaande projecten.

## Kernonderdelen en opties

| Onderdeel | Cookiecutter | Copier |
| --- | --- | --- |
| Configuratiebestand | `cookiecutter.json` | `copier.yml` (YAML met types, validatie en voorwaarden) |
| Template-engine | Jinja2 | Jinja2 |
| Bestaande projecten updaten | Niet ingebouwd (handmatig) | Ingebouwd via `copier update` en `.copier-answers.yml` |
| Versiebeheer van template | Branch of tag | Git-tags met semantische versieherkenning |
| Post-generatie taken | Python-hooks (`hooks/post_gen_project.py`) | `_tasks:` lijst rechtstreeks in `copier.yml` |

## Stappenplan en voorbeeldscript

Maak een aparte Git-repository voor je template (bijvoorbeeld `terraform-module-template`) met een `copier.yml` in de root en een submap `template/` voor de bestanden die gekopieerd worden:

```yaml
# copier.yml
_subdirectory: template
_min_copier_version: "9.0.0"

module_name:
  type: str
  help: Naam van de Terraform-module (kleine letters en koppeltekens)
  validator: "{% if not (module_name | regex_search('^[a-z0-9-]+$')) %}Gebruik alleen a-z, 0-9 en -{% endif %}"

cloud_provider:
  type: str
  choices:
    - azure
    - aws
  default: azure

owner_team:
  type: str
  default: platform-engineering

_tasks:
  - "git init -b main"
  - "terraform fmt -recursive"
```

Plaats in `template/` bestanden met `.jinja`-extensie (Copier verwijdert `.jinja` automatisch bij het genereren), inclusief `{{ _copier_conf.answers_file }}.jinja` om latere updates mogelijk te maken:

```text
# template/README.md.jinja
# terraform-{{ cloud_provider }}-{{ module_name }}

Beheerd door: **{{ owner_team }}**

## Gebruik

~~~hcl
module "{{ module_name | replace('-', '_') }}" {
  source = "git::https://git.example.internal/modules/terraform-{{ cloud_provider }}-{{ module_name }}.git?ref=v1.0.0"
}
~~~
```

```yaml
# template/{{ _copier_conf.answers_file }}.jinja
# Wijzig dit bestand niet handmatig; wordt beheerd door Copier
{{ _copier_answers | to_nice_yaml }}
```

Genereer vervolgens een nieuwe module vanaf de template-repository of voer later een template-update uit:

```bash change
# Nieuw project genereren vanuit een getagde template-versie
copier copy --vcs-ref v1.0.0 https://git.example.internal/templates/terraform-module-template.git ./terraform-azure-vnet

# Later een bestaand project bijwerken naar een nieuwere template-versie (bijv. v1.2.0)
cd ./terraform-azure-vnet
copier update
```

## Voorbeeld

```text output
$ copier copy --vcs-ref v1.0.0 ./terraform-module-template ./terraform-azure-vnet
🎤 Naam van de Terraform-module (kleine letters en koppeltekens)
   vnet
🎤 cloud_provider
   azure
🎤 owner_team
   platform-engineering

Copying from template version 1.0.0
    create  .copier-answers.yml
    create  .editorconfig
    create  README.md
    create  main.tf
    create  variables.tf
    create  outputs.tf
```

## Veelvoorkomende fouten

- **`.copier-answers.yml` vergeten op te nemen in de template**: Zonder dit antwoordenbestand weet `copier update` niet met welke parameters en versie het project is gegenereerd. Neem `{{ _copier_conf.answers_file }}.jinja` altijd op in `template/`.
- **Jinja2-syntax botst met GitHub Actions (`${{ ... }}`) of Ansible (`{{ ... }}`)**: Wanneer je template YAML-bestanden voor CI of Ansible bevat, probeert Copier die expressies te verwerken. Omsluit ze met `{% raw %}...{% endraw %}` of geef alleen bestanden die gerenderd moeten worden de extensie `.jinja`.
- **`_tasks` uitvoeren zonder `--trust`**: Zodra een template shellcommando's in `_tasks` bevat, weigert Copier uitvoering uit veiligheidsoverwegingen tenzij je expliciet `--trust` meegeeft.
- **Geen Git-tags op de template-repo**: `copier update` werkt het betrouwbaarst met semantische Git-tags (`v1.0.0`, `v1.1.0`) zodat 3-way merges zuiver berekend worden.

## Controle achteraf

Test de template geautomatiseerd in CI met `--defaults` en `--data` (niet-interactief), en valideer de gegenereerde code direct:

```bash safe
copier copy --defaults --data module_name=test-vnet --data cloud_provider=azure ./terraform-module-template /tmp/test-vnet
ls -la /tmp/test-vnet
cat /tmp/test-vnet/.copier-answers.yml
```

---
id: auto-dev-changelog-release-please-automatisch
title: Geautomatiseerde releases en changelogs met Release Please en git-cliff
category: automatisering
subcategory: CI/CD
description: Semantische versienummers, Git-tags en gestructureerde release notes volledig automatisch genereren op basis van Conventional Commits.
kind: procedure
platform: Platformonafhankelijk (GitHub Actions / GitLab CI)
difficulty: gemiddeld
tech: [Release Please, git-cliff, Conventional Commits, GitHub Actions, Git]
tags: [changelog, release-please, git-cliff, SemVer, Conventional-Commits, CI/CD, releases, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [script-lifecycle-versie-changelog-documentatie-uitfasering, git-tags-releases-hooks-precommit, ci-cd-github-actions-basis, auto-dev-docs-mkdocs-docusaurus-ci-publicatie]
status: practice
errorcodes: []
source: Release Please & git-cliff Documentation | https://github.com/googleapis/release-please | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig `CHANGELOG.md` bijwerken, versienummers ophogen en Git-tags aanmaken kost tijd en wordt bij spoedfixes vaak vergeten. Door commits volgens **Conventional Commits** (`feat:`, `fix:`, `feat!:`) te schrijven en **Release Please** of **git-cliff** in te zetten, worden SemVer-versiebump, changelog en GitHub/GitLab Release volledig automatisch en foutloos gegenereerd.

## Kernonderdelen en opties

| Onderdeel | Release Please | git-cliff |
| --- | --- | --- |
| Werkwijze | Opent automatisch een Release PR die bij elke merge op `main` wordt bijgewerkt | CLI-tool die direct uit Git-historie `CHANGELOG.md` en volgende versie berekent |
| Ondersteunde platformen | Primair GitHub (Actions) | Platformonafhankelijk (GitLab CI, Azure DevOps, GitHub, lokaal) |
| Configuratie | `release-please-config.json` + `.release-please-manifest.json` | `cliff.toml` |
| Versiebepaling | `fix:` -> patch, `feat:` -> minor, `BREAKING CHANGE` / `!:` -> major | Zelfde SemVer-regels via `--bump` |
| Aanpasbaarheid opmaak | Standaard categorieën configureerbaar in JSON | Volledige controle via Tera-templates |

## Stappenplan en voorbeeldscript

Voor GitHub-repositories is **Release Please** ideaal omdat de beheerder via een automatische Release PR nog één keer de gegenereerde release notes kan controleren vóór publicatie. Plaats eerst de configuratiebestanden in de root:

```json
{
  "packages": {
    ".": {
      "release-type": "simple",
      "changelog-path": "CHANGELOG.md",
      "bump-minor-pre-major": true,
      "changelog-sections": [
        { "type": "feat", "section": "Nieuwe functionaliteit" },
        { "type": "fix", "section": "Bugfixes" },
        { "type": "docs", "section": "Documentatie", "hidden": false },
        { "type": "chore", "section": "Onderhoud", "hidden": true }
      ]
    }
  }
}
```

```json
{
  ".": "1.2.0"
}
```

Voeg daarna `.github/workflows/release-please.yml` toe:

```yaml
name: Release Please

on:
  push:
    branches:
      - main

permissions:
  contents: write
  pull-requests: write

jobs:
  release-please:
    runs-on: ubuntu-latest
    steps:
      - uses: googleapis/release-please-action@v4
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
```

Werk je op GitLab CI, Azure DevOps of wil je changelogs ook lokaal kunnen genereren, gebruik dan **git-cliff**:

```bash safe
# Volgende SemVer-versie berekenen op basis van commits sinds laatste tag
git-cliff --bumped-version

# Voorbeeld van nieuwe release notes tonen zonder bestand te overschrijven
git-cliff --unreleased --bump
```

```bash change
# CHANGELOG.md bijwerken voor de nieuwe tag
git-cliff --bump -o CHANGELOG.md
```

## Voorbeeld

```text output
$ git-cliff --unreleased --bump
## [1.3.0] - 2026-12-09

### Nieuwe functionaliteit
- Ondersteuning voor Azure Workload Identity in deploy-script (#42)

### Bugfixes
- Voorkom dubbele SSH-keys bij herhaalde Ansible-run (#45)
```

## Veelvoorkomende fouten

- **Squash-merges zonder Conventional Commit-titel**: Als een PR op `main` wordt samengevoegd met een titel als *Update script* in plaats van `fix: corrigeer timeout bij API-call`, ziet Release Please geen release-waardige wijziging. Dwing PR-titels af met een CI-check.
- **Vervolgworkflows triggeren niet bij `GITHUB_TOKEN`**: Een release of PR aangemaakt met de standaard `GITHUB_TOKEN` triggert bewust geen andere GitHub Actions-workflows (om lussen te voorkomen). Gebruik een GitHub App-token of maak vervolgstappen direct afhankelijk van `outputs.release_created == 'true'`.
- **Handmatige tags buiten het manifest om**: Als iemand handmatig `git tag v1.4.0` pusht zonder `.release-please-manifest.json` bij te werken, raakt Release Please uit sync. Laat tags uitsluitend door de pipeline aanmaken.
- **Te veel ruis in de changelog**: Zonder `hidden: true` voor `chore`, `ci` en `style` raakt `CHANGELOG.md` onleesbaar voor gebruikers. Filter interne commits bewust weg.

## Controle achteraf

Controleer na het mergen van een `feat:`- of `fix:`-commit of de Release PR correct is aangemaakt, of test met `git-cliff` lokaal of alle recente commits in de juiste categorie vallen:

```bash safe
git log --oneline -n 10
git-cliff --unreleased --bump --strip header
```

---
id: auto-dev-docs-mkdocs-docusaurus-ci-publicatie
title: Technische documentatie valideren en publiceren via CI en Pages
category: automatisering
subcategory: CI/CD
description: Runbooks, architectuurdocumentatie en scriptreferenties als Docs-as-Code bouwen, streng valideren en automatisch publiceren naar GitHub Pages of GitLab Pages.
kind: procedure
platform: Platformonafhankelijk (GitHub Actions / GitLab CI)
difficulty: gemiddeld
tech: [MkDocs, Material for MkDocs, GitHub Actions, GitLab CI, Markdown]
tags: [Docs-as-Code, MkDocs, GitHub-Pages, GitLab-Pages, documentatie, CI/CD, Markdown, runbooks]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-dev-editorconfig-prettier-markdownlint, ci-cd-github-actions-basis, script-lifecycle-versie-changelog-documentatie-uitfasering, auto-dev-changelog-release-please-automatisch]
status: practice
errorcodes: []
source: MkDocs & Material for MkDocs Documentation | https://www.mkdocs.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Losse Word-bestanden op een netwerkschijf of verouderde wiki-pagina's lopen vrijwel altijd achter op de werkelijke infrastructuur. Met een **Docs-as-Code**-aanpak op basis van **MkDocs** (of Docusaurus) staat documentatie in Markdown naast de code in Git, wordt elke pull request automatisch gecontroleerd op dode interne links en wordt de statische site na merge direct gepubliceerd via GitHub Pages of GitLab Pages.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch voordeel |
| --- | --- | --- |
| `mkdocs.yml` | Centrale configuratie voor thema, navigatie en plugins | Eenduidige structuur en zoekfunctie |
| `mkdocs serve` | Lokale live-reload server op `http://127.0.0.1:8000` | Direct resultaat zien tijdens het schrijven |
| `mkdocs build --strict` | Faalt de build bij waarschuwingen of gebroken interne links | Voorkomt kapotte documentatie in productie |
| `actions/deploy-pages` | Officiële GitHub Actions-publicatie zonder aparte `gh-pages`-branch | Schone Git-historie en OIDC-authenticatie |
| `.gitlab-ci.yml` (`pages`-job) | Publiceert map `public/` automatisch naar GitLab Pages | Werkt direct op self-hosted GitLab-instanties |

## Stappenplan en voorbeeldscript

Maak een minimale `mkdocs.yml` in de root van je repository met het populaire Material-thema:

```yaml
# mkdocs.yml
site_name: Platform Runbooks & Beheer
site_description: Technische documentatie voor infrastructuur en automatisering
theme:
  name: material
  language: nl
  features:
    - navigation.sections
    - content.code.copy
    - search.suggest

nav:
  - Overzicht: index.md
  - Runbooks:
      - Incidentrespons: runbooks/incidentrespons.md
      - Back-up en herstel: runbooks/backup-herstel.md
```

Leg de vereiste Python-pakketten gepind vast in `requirements-docs.txt`:

```text
mkdocs==1.6.1
mkdocs-material==9.5.44
```

Configureer `.github/workflows/docs.yml` zodat pull requests streng worden gevalideerd en merges naar `main` automatisch publiceren naar GitHub Pages:

```yaml
name: Documentatie bouwen en publiceren

on:
  pull_request:
    paths:
      - 'docs/**'
      - 'mkdocs.yml'
      - 'requirements-docs.txt'
  push:
    branches:
      - main

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
          cache: 'pip'
          cache-dependency-path: requirements-docs.txt
      - run: pip install -r requirements-docs.txt
      - run: mkdocs build --strict --site-dir site
      - uses: actions/upload-pages-artifact@v3
        if: github.ref == 'refs/heads/main'
        with:
          path: site

  deploy:
    if: github.ref == 'refs/heads/main'
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Gebruik je GitLab Pages, dan volstaat een `pages`-job die naar `public/` bouwt:

```yaml
pages:
  image: python:3.12-slim
  script:
    - pip install -r requirements-docs.txt
    - mkdocs build --strict --site-dir public
  artifacts:
    paths:
      - public
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
```

## Voorbeeld

```text output
$ mkdocs build --strict --site-dir site
INFO    -  Cleaning site directory
INFO    -  Building documentation to directory: /workspace/site
INFO    -  Documentation built in 0.84 seconds

$ ls -1 site/
404.html
assets
index.html
runbooks
search
sitemap.xml
```

## Veelvoorkomende fouten

- **Vergeten `--strict` mee te geven in CI**: Zonder `--strict` geeft MkDocs slechts een waarschuwing bij een verbroken interne link en slaagt de build toch. Voeg altijd `--strict` toe aan de CI-stap.
- **GitHub Pages staat nog op *Deploy from a branch***: Voor `actions/deploy-pages` moet onder *Settings -> Pages -> Source* de optie **GitHub Actions** zijn geselecteerd, anders faalt de deploy-stap met een rechtenfout.
- **Afbeeldingen of bestanden buiten `docs/` niet gevonden**: MkDocs verwerkt uitsluitend bestanden binnen `docs_dir` (standaard `docs/`). Verplaats diagrammen en bijlagen naar `docs/assets/` en verwijs met relatieve paden.
- **Ongepinde pakketversies in CI**: `pip install mkdocs-material` zonder versienummer kan onverwacht breken bij een nieuwe major release. Pin altijd exacte versies in `requirements-docs.txt`.

## Controle achteraf

Test de documentatie lokaal met de strenge build en controleer of de statische HTML-bestanden foutloos worden aangemaakt:

```bash safe
pip install -r requirements-docs.txt
mkdocs build --strict --site-dir /tmp/docs-test
test -f /tmp/docs-test/index.html && echo "Build geslaagd"
```
