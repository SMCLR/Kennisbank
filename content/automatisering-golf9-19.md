---
id: auto-test-pester-mocking-ad-cim
title: PowerShell-beheerscripts testen met Pester v5 Mocking zonder live Active Directory
category: automatisering
subcategory: PowerShell
description: PowerShell-scripts voor Active Directory en CIM betrouwbaar en geïsoleerd testen met Pester v5 Mock, Should -Invoke en BeforeAll.
kind: procedure
platform: PowerShell 7 / Windows PowerShell 5.1
difficulty: gemiddeld
tech: [PowerShell, Pester, Active Directory, CIM]
tags: [PowerShell, Pester, Mocking, Should-Invoke, BeforeAll, Active-Directory, CIM, unit-testing, kwaliteitsborging]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-pester-beheerscripts-testen, psscriptanalyzer-powershell-scripts-controleren, auto-test-dry-run-whatif-diff-ontwerp]
status: practice
errorcodes: []
source: Pester v5 Documentatie | https://pester.dev/docs/usage/mocking | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerscripts voor Active Directory en Windows-servers (`Get-ADUser`, `Disable-ADAccount`, `Get-CimInstance`) kun je niet veilig direct tegen productie testen. Bovendien ontbreken RSAT-modules vaak op CI/CD-runners. Met Pester v5 `Mock`, `Should -Invoke` en `BeforeAll` vervang je externe cmdlets door voorspelbare nepantwoorden, zodat je elke beslissing in je script binnen seconden en zonder netwerkverbinding verifieert.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `BeforeAll` | Voert setup één keer uit in de Run-fase | Script dot-sourcen en ontbrekende AD-functies als stub definiëren |
| `Mock` | Vervangt een cmdlet of functie binnen de huidige scope | `Get-ADUser` of `Get-CimInstance` een gecontroleerd object laten teruggeven |
| `-ParameterFilter` | Beperkt een mock tot aanroepen met specifieke parameters | Onderscheid maken tussen een actief en een geblokkeerd account |
| `Should -Invoke` | Controleert of een gemockte opdracht is aangeroepen | Verifiëren dat `Disable-ADAccount` exact 1 keer (of 0 keer) is aangeroepen |
| `-Exactly -Times N` | Dwingt het exacte aantal aanroepen af | Voorkomen dat een wijziging per ongeluk vaker of helemaal niet draait |
| `New-MockObject` | Maakt een nepobject van een .NET-type zonder constructor | AD- of CIM-objecten simuleren als sterke typering vereist is |

## Stappenplan en voorbeeldscript

Zet de te testen logica in een herbruikbare functie (`Disable-InactiveUser.ps1`). Laad het script in het testbestand (`Disable-InactiveUser.Tests.ps1`) altijd binnen `BeforeAll`, omdat Pester v5 bestanden eerst in een Discovery-fase scant en pas daarna in de Run-fase uitvoert.

```powershell safe
# Bestand: Disable-InactiveUser.ps1
function Disable-InactiveUser {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)]
        [string]$SamAccountName,

        [int]$MaxInactiveDays = 90
    )

    $user = Get-ADUser -Identity $SamAccountName -Properties LastLogonDate, Enabled
    if (-not $user.Enabled) {
        return 'AlreadyDisabled'
    }

    $cutoff = (Get-Date).AddDays(-$MaxInactiveDays)
    if ($user.LastLogonDate -lt $cutoff) {
        Disable-ADAccount -Identity $SamAccountName -Confirm:$false
        return 'Disabled'
    }

    return 'Active'
}
```

Definieer in `BeforeAll` lege stub-functies als de ActiveDirectory-module niet op de build-agent staat. Daarna kan Pester die functies gewoon mocken.

```powershell safe
# Bestand: Disable-InactiveUser.Tests.ps1
BeforeAll {
    if (-not (Get-Command -Name Get-ADUser -ErrorAction SilentlyContinue)) {
        function global:Get-ADUser { param($Identity, $Properties) }
    }
    if (-not (Get-Command -Name Disable-ADAccount -ErrorAction SilentlyContinue)) {
        function global:Disable-ADAccount { param($Identity, [switch]$Confirm) }
    }

    . "$PSScriptRoot/Disable-InactiveUser.ps1"
}

Describe 'Disable-InactiveUser' {
    BeforeEach {
        Mock Disable-ADAccount {}
    }

    It 'schakelt een gebruiker uit die langer dan 90 dagen inactief is' {
        Mock Get-ADUser -ParameterFilter { $Identity -eq 'j.jansen' } {
            [PSCustomObject]@{
                SamAccountName = 'j.jansen'
                Enabled        = $true
                LastLogonDate  = (Get-Date).AddDays(-120)
            }
        }

        $result = Disable-InactiveUser -SamAccountName 'j.jansen'

        $result | Should -Be 'Disabled'
        Should -Invoke Disable-ADAccount -Times 1 -Exactly -ParameterFilter {
            $Identity -eq 'j.jansen'
        }
    }

    It 'laat een actieve gebruiker ongemoeid' {
        Mock Get-ADUser {
            [PSCustomObject]@{
                SamAccountName = 'p.bakker'
                Enabled        = $true
                LastLogonDate  = (Get-Date).AddDays(-5)
            }
        }

        $result = Disable-InactiveUser -SamAccountName 'p.bakker'

        $result | Should -Be 'Active'
        Should -Invoke Disable-ADAccount -Times 0 -Exactly
    }
}
```

## Voorbeeld

```text output
Starting discovery in 1 files.
Discovery found 2 tests in 34ms.
Running tests.
[+] C:\Repo\tests\Disable-InactiveUser.Tests.ps1 142ms (58ms|41ms)
Tests completed in 142ms
Tests Passed: 2, Failed: 0, Skipped: 0, Inconclusive: 0, NotRun: 0
```

## Veelvoorkomende fouten

- **Dot-sourcen buiten `BeforeAll`**: In Pester v5 werkt `. "$PSScriptRoot/Script.ps1"` boven aan het bestand niet betrouwbaar door de gescheiden Discovery- en Run-fase. Plaats het laden van scripts altijd in `BeforeAll`.
- **`CommandNotFoundException` op Linux-runners**: `Mock Get-ADUser` faalt als de opdracht helemaal niet bestaat. Maak vooraf een minimale stub-functie met dezelfde parameternamen aan in `BeforeAll`.
- **Verkeerde scope bij `Should -Invoke`**: Als een `Mock` in `BeforeAll` staat, telt Pester aanroepen over meerdere `It`-blokken heen. Plaats mocks die je telt in `BeforeEach` of in het `It`-blok zelf.
- **Module-interne aanroepen vergeten**: Test je een geladen PowerShell-module (`.psm1`), geef dan `-ModuleName MijnModule` mee aan zowel `Mock` als `Should -Invoke`.

## Controle achteraf

Draai de testset met uitgebreide uitvoer en controleer dat het resultaat zonder actieve domeinverbinding groen blijft:

```powershell safe
$config = New-PesterConfiguration
$config.Run.Path = './tests/Disable-InactiveUser.Tests.ps1'
$config.Output.Verbosity = 'Detailed'
$config.Run.Exit = $true
Invoke-Pester -Configuration $config
```

---
id: auto-test-bats-core-bash-unit-tests
title: Bash-functies en CLI-scripts geautomatiseerd testen met bats-core
category: automatisering
subcategory: Bash
description: Bash-scripts en shellfuncties betrouwbaar testen met bats-core, bats-assert, tijdelijke fixtures en PATH-stubs.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, bats-core, bats-assert, Linux]
tags: [Bash, bats-core, bats-assert, bats-support, unit-testing, fixtures, BATS_TEST_TMPDIR, CLI-testen]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-shellcheck-testen-kwaliteit, auto-test-dry-run-whatif-diff-ontwerp]
status: practice
errorcodes: []
source: bats-core Documentatie | https://bats-core.readthedocs.io/en/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Shellscripts falen in productie vaak op subtiele randgevallen zoals spaties in paden, ontbrekende bestanden of afwijkende exitcodes. Met `bats-core` (Bash Automated Testing System) schrijf je herhaalbare unit- en CLI-tests in gewone Bash-syntax, geïsoleerd per test met tijdelijke mappen en gemockte commando's.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `run <commando>` | Voert een commando uit en vangt `$status` en `$output` op | Exitcodes en uitvoer controleren zonder dat de test direct afbreekt |
| `setup()` / `teardown()` | Draait automatisch vóór en ná elke `@test` | Tijdelijke bestanden, stubs en omgevingsvariabelen klaarzetten |
| `$BATS_TEST_TMPDIR` | Unieke tijdelijke map per individuele test | Veilige fixtures aanmaken die Bats zelf weer opruimt |
| `assert_success` / `assert_failure` | Controleert exitcode 0 of ongelijk aan 0 (uit `bats-assert`) | Duidelijke foutmelding bij onverwachte exitcode |
| `assert_output --partial` | Controleert of uitvoer een verwachte tekst bevat | Foutmeldingen en logregels verifiëren |
| `PATH`-stubbing | Tijdelijk nep-commando vooraan in `$PATH` plaatsen | Externe tools zoals `systemctl` of `rsync` simuleren |

## Stappenplan en voorbeeldscript

Structureer je Bash-script zo dat `main` alleen draait wanneer het script direct wordt uitgevoerd. Zo kun je het bestand in Bats veilig inladen met `source` om losse functies te testen, of als geheel aanroepen als CLI-commando.

```bash safe
#!/usr/bin/env bash
# Bestand: scripts/backup_config.sh
set -euo pipefail

validate_source_dir() {
    local dir="$1"
    if [[ ! -d "$dir" ]]; then
        echo "FOUT: bronmap bestaat niet: $dir" >&2
        return 1
    fi
}

backup_config() {
    local src="$1"
    local dst="$2"
    validate_source_dir "$src"
    mkdir -p "$dst"
    tar -czf "${dst}/config-backup.tar.gz" -C "$src" .
    echo "OK: back-up aangemaakt in ${dst}/config-backup.tar.gz"
}

if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    backup_config "$@"
fi
```

Schrijf vervolgens een `.bats`-bestand dat zowel de gelukkige flow als een foutscenario test met tijdelijke fixtures in `$BATS_TEST_TMPDIR`.

```bash safe
#!/usr/bin/env bats
# Bestand: tests/backup_config.bats

setup() {
    load '/usr/lib/bats/bats-support/load'
    load '/usr/lib/bats/bats-assert/load'

    export SRC_DIR="${BATS_TEST_TMPDIR}/etc-app"
    export DST_DIR="${BATS_TEST_TMPDIR}/backups"
    mkdir -p "$SRC_DIR"
    printf 'port=8080\n' > "${SRC_DIR}/app.conf"

    source "${BATS_TEST_DIRNAME}/../scripts/backup_config.sh"
}

@test "maakt een tar.gz-archief aan van een bestaande bronmap" {
    run backup_config "$SRC_DIR" "$DST_DIR"

    assert_success
    assert_output --partial "OK: back-up aangemaakt"
    [ -f "${DST_DIR}/config-backup.tar.gz" ]
}

@test "faalt met exitcode 1 wanneer de bronmap ontbreekt" {
    run backup_config "${BATS_TEST_TMPDIR}/bestaat-niet" "$DST_DIR"

    assert_failure 1
    assert_output --partial "FOUT: bronmap bestaat niet"
}
```

Wil je een extern commando (zoals `systemctl`) mocken, maak dan in `setup()` een uitvoerbaar stub-script aan in `${BATS_TEST_TMPDIR}/bin/systemctl` en zet `export PATH="${BATS_TEST_TMPDIR}/bin:${PATH}"`.

## Voorbeeld

```text output
backup_config.bats
 ✓ maakt een tar.gz-archief aan van een bestaande bronmap
 ✓ faalt met exitcode 1 wanneer de bronmap ontbreekt

2 tests, 0 failures
```

## Veelvoorkomende fouten

- **Script voert direct code uit bij `source`**: Zonder de `BASH_SOURCE[0] == $0`-bewaking start het script meteen tijdens `setup()`. Splits logica altijd op in functies.
- **`set -e` uitschakelen door `run` te vergeten**: Roep je een functie die moet falen rechtstreeks aan zonder `run`, dan stopt de test direct als mislukt in plaats van dat `assert_failure` wordt bereikt.
- **Tijdelijke bestanden achterlaten in `/tmp`**: Gebruik altijd `$BATS_TEST_TMPDIR` in plaats van vaste paden zoals `/tmp/test`, zodat parallelle runs elkaar niet overschrijven.
- **Stdout en stderr door elkaar halen**: `run` combineert standaard stdout en stderr in `$output`. Gebruik `run --separate-stderr` (bats-core >= 1.5) wanneer je foutmeldingen op `$stderr` los wilt controleren.

## Controle achteraf

Voer de volledige testmap uit met uitgebreide TAP- of formatter-uitvoer en controleer het testbestand zelf ook met ShellCheck:

```bash safe
bats --formatter pretty tests/backup_config.bats
shellcheck scripts/backup_config.sh
```

Maak een test ook één keer bewust rood (breek het script tijdelijk) en controleer dat bats de fout meldt; zo weet je dat de test echt iets controleert. ShellCheck vangt syntaxfouten en riskante patronen, bats vangt gedragsfouten: gebruik ze samen, ook in CI.

---
id: auto-test-pytest-responses-mock-apis
title: Python API-beheerscripts testen met pytest, monkeypatch en HTTP-mocking
category: automatisering
subcategory: Python
description: Python-scripts die REST-API's aanroepen snel, deterministisch en zonder live credentials testen met pytest, monkeypatch en responses.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, pytest, responses, respx]
tags: [Python, pytest, monkeypatch, responses, respx, HTTP-mocking, API-beheer, unit-testing]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-pytest-beheerscripts-testen, auto-test-contract-testing-api-scripts, auto-test-chaos-fault-injection-scripts]
status: practice
errorcodes: []
source: pytest Documentatie | https://docs.pytest.org/en/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerscripts in Python communiceren vaak met REST-API's zoals NetBox, GitLab, Azure of ticketing-systemen. Live testen tegen een externe API is traag, kwetsbaar voor netwerkstoringen en riskant voor data. Met `pytest`, `monkeypatch` en `responses` (voor `requests`) of `respx` (voor `httpx`) onderschep je HTTP-verkeer lokaal en verifieer je exact welke headers, payloads en foutafhandeling je script gebruikt.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `monkeypatch.setenv()` | Zet tijdelijk een omgevingsvariabele per test | `API_TOKEN` injecteren zonder echte secrets in code |
| `responses` | Onderschept HTTP-aanroepen van de `requests`-bibliotheek | Statuscodes, JSON-antwoorden en fouten simuleren |
| `respx` | Onderschept synchrone en async aanroepen van `httpx` | Modern alternatief voor projecten op basis van `httpx` |
| `match=[json_params_matcher(...)]` | Controleert of de verzonden JSON-body exact klopt | Voorkomen dat foutieve payloads ongemerkt slagen |
| `pytest.raises(...)` | Controleert of een verwachte exception optreedt | Verifiëren dat 401/404/500 netjes wordt afgehandeld |

## Stappenplan en voorbeeldscript

Lees configuratie en tokens altijd uit omgevingsvariabelen in plaats van ze te hardcoden. Zo kan `monkeypatch` ze per test veilig overschrijven.

```python safe
# Bestand: src/inventory_client.py
import os
import requests


def register_server(base_url: str, hostname: str, role: str) -> dict:
    token = os.environ["API_TOKEN"]
    response = requests.post(
        f"{base_url}/api/v1/servers",
        headers={"Authorization": f"Bearer {token}"},
        json={"hostname": hostname, "role": role},
        timeout=10,
    )
    response.raise_for_status()
    return response.json()
```

Schrijf tests met `pytest` en `responses` die zowel een geslaagde registratie als een autorisatiefout (HTTP 401) controleren, inclusief verificatie van de verzonden header en JSON-payload.

```python safe
# Bestand: tests/test_inventory_client.py
import pytest
import requests
import responses
from responses.matchers import header_matcher, json_params_matcher
from src.inventory_client import register_server


@responses.activate
def test_register_server_success(monkeypatch):
    monkeypatch.setenv("API_TOKEN", "test-token-placeholder")

    responses.add(
        responses.POST,
        "https://api.intern.local/api/v1/servers",
        json={"id": 42, "hostname": "web-01", "status": "created"},
        status=201,
        match=[
            header_matcher({"Authorization": "Bearer test-token-placeholder"}),
            json_params_matcher({"hostname": "web-01", "role": "web"}),
        ],
    )

    result = register_server("https://api.intern.local", "web-01", "web")

    assert result["id"] == 42
    assert len(responses.calls) == 1


@responses.activate
def test_register_server_unauthorized(monkeypatch):
    monkeypatch.setenv("API_TOKEN", "invalid-placeholder")

    responses.add(
        responses.POST,
        "https://api.intern.local/api/v1/servers",
        json={"error": "unauthorized"},
        status=401,
    )

    with pytest.raises(requests.HTTPError):
        register_server("https://api.intern.local", "web-01", "web")
```

Gebruik je `httpx` in plaats van `requests`, dan vervang je `@responses.activate` door `@respx.mock` en `respx.post(...).mock(return_value=httpx.Response(201, json=...))`.

## Voorbeeld

```text output
========================= test session starts ==========================
collected 2 items

tests/test_inventory_client.py::test_register_server_success PASSED
tests/test_inventory_client.py::test_register_server_unauthorized PASSED

========================== 2 passed in 0.14s ===========================
```

## Veelvoorkomende fouten

- **Alleen de response mocken zonder de request te controleren**: Zonder `header_matcher` of `json_params_matcher` slaagt de test zelfs als je script een foutieve body of lege `Authorization`-header verstuurt.
- **Echte netwerkverzoeken laten doorsijpelen**: Zonder `@responses.activate` (of de `responses`-fixture) gaan ongemockte URL's alsnog naar het echte netwerk. `responses` blokkeert standaard elk onbekend verzoek zodra het actief is.
- **Omgevingsvariabelen rechtstreeks via `os.environ[...] = ...` zetten**: Dat lekt tussen tests. Gebruik altijd `monkeypatch.setenv()`, omdat pytest de waarde na elke test automatisch herstelt.
- **`requests` mocken terwijl code `httpx` of `urllib` gebruikt**: `responses` onderschept uitsluitend `requests`. Stem de mocking-bibliotheek altijd af op de HTTP-client.

## Controle achteraf

Draai `pytest` in verbose modus en schakel onverwachte waarschuwingen zichtbaar in:

```bash safe
pytest -v --strict-markers tests/test_inventory_client.py
```

---
id: auto-test-goss-dgoss-server-validatie
title: Server- en containerconfiguratie declaratief testen met Goss en dgoss
category: automatisering
subcategory: Infrastructure as Code
description: Poorten, systemd-services, bestanden, pakketten en HTTP-endpoints op servers en containers snel declaratief valideren met Goss en dgoss.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Goss, dgoss, Docker, Linux]
tags: [Goss, dgoss, servervalidatie, container-testing, YAML, poorten, systemd, infrastructuur-testen]
wp: [B1-K2-W2, P2-K1-W2]
related: [auto-test-inspec-compliance-as-code, auto-test-smoke-test-suite-na-deployment, auto-test-yamllint-jsonlint-hadolint]
status: practice
errorcodes: []
source: Goss Documentatie | https://goss.rocks/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na het uitvoeren van een Ansible-playbook, Packer-build of Docker-build wil je snel bevestigen dat de gewenste staat echt actief is: draait de juiste service, luistert de juiste poort, heeft het configuratiebestand strikte rechten en reageert het health-endpoint? Goss is een enkele Go-binary zonder runtime-afhankelijkheden waarmee je deze systeemstaat declaratief in YAML test.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `goss.yaml` | Declaratieve specificatie van de verwachte serverstaat | Versiebeheerd naast je Ansible-rol of Dockerfile |
| `package` / `service` | Controleert geïnstalleerde pakketten en systemd-status | Verifiëren dat `nginx` aanwezig en `enabled`/`running` is |
| `port` | Controleert luisterende TCP/UDP-poorten en bind-adres | Bevestigen dat poort 443 luistert en geen onbedoelde poort openstaat |
| `file` | Controleert bestaan, eigenaar, rechten en inhoud | Controleren dat sleutels `0600` zijn en configuratie een regel bevat |
| `http` | Voert een HTTP(S)-verzoek uit op statuscode en body | Controleren of `/healthz` HTTP 200 en `ok` teruggeeft |
| `dgoss run` | Wrapper die Goss tijdelijk in een Docker-container injecteert | Container-images testen in CI zonder Goss in het eind-image te bakken |

## Stappenplan en voorbeeldscript

Maak een `goss.yaml` aan met de minimale eisen voor een webserver. Je kunt ook starten vanaf een bestaande referentieserver met `goss autoadd nginx` en het gegenereerde bestand opschonen.

```yaml
# Bestand: goss.yaml
package:
  nginx:
    installed: true

service:
  nginx:
    enabled: true
    running: true

port:
  tcp:80:
    listening: true
    ip:
      - 0.0.0.0

file:
  /etc/nginx/nginx.conf:
    exists: true
    mode: "0644"
    owner: root
    group: root
    contains:
      - "worker_processes"

http:
  http://127.0.0.1:80/healthz:
    status: 200
    timeout: 2000
    body:
      - "ok"
```

Voer de validatie uit op een Linux-server of test een nieuw gebouwd container-image direct via `dgoss`.

```bash safe
# Validatie op een server met leesbare uitvoer
goss -g goss.yaml validate --format documentation

# Validatie van een container-image met dgoss (Goss wordt alleen tijdens de test gemount)
dgoss run -e APP_ENV=test mijn-registry.intern/webapp:1.4.2
```

In CI/CD gebruik je `--format junit` om het testrapport direct door GitLab CI of GitHub Actions te laten inlezen.

## Voorbeeld

```text output
File: /etc/nginx/nginx.conf: exists: matches expectation: [true]
File: /etc/nginx/nginx.conf: mode: matches expectation: ["0644"]
File: /etc/nginx/nginx.conf: owner: matches expectation: ["root"]
File: /etc/nginx/nginx.conf: contains: matches expectation: ["worker_processes"]
Package: nginx: installed: matches expectation: [true]
Port: tcp:80: listening: matches expectation: [true]
Service: nginx: enabled: matches expectation: [true]
Service: nginx: running: matches expectation: [true]
HTTP: http://127.0.0.1:80/healthz: status: matches expectation: [200]

Total Duration: 0.048s
Count: 9, Failed: 0, Skipped: 0
```

## Veelvoorkomende fouten

- **`service` testen in een minimale container**: Containers draaien zelden `systemd`. Vervang `service:` in container-tests door `process:` (bijv. `nginx: { running: true }`) en `port:`/`http:`.
- **Race condition bij containerstart in `dgoss`**: Als de applicatie 2 seconden nodig heeft om te starten, faalt de eerste HTTP-check. Gebruik `--retry-timeout 15s --sleep 1s` of `GOSS_WAIT_OPTS="-r 15s -s 1s"`.
- **Verkeerde octale notatie bij `mode`**: Schrijf bestandsrechten altijd als string tussen aanhalingstekens (`"0644"`), anders interpreteert YAML het getal mogelijk verkeerd.
- **Te brede `goss autoadd`-bestanden**: `autoadd` neemt veel details over (zoals exacte versienummers) die bij elke security-patch breken. Beperk `goss.yaml` tot functionele en beveiligingskritische eisen.

## Controle achteraf

Valideer zowel de YAML-syntaxis als een schone testrun met JUnit-uitvoer:

```bash safe
goss -g goss.yaml validate --format junit > goss-report.xml
echo "Exitcode: $?"
```

---
id: auto-test-inspec-compliance-as-code
title: Infrastructuur testen tegen beveiligingsregels met Chef InSpec
category: automatisering
subcategory: Infrastructure as Code
description: Servers en containers agentloos auditen tegen beveiligingsbaselines en CIS-regels met Chef InSpec (Compliance as Code).
kind: procedure
platform: Platformonafhankelijk / Linux
difficulty: gevorderd
tech: [Chef InSpec, Ruby, SSH, Docker]
tags: [InSpec, Compliance-as-Code, CIS-benchmark, hardening, SSH, audit, infrastructuur-testen, beveiliging]
wp: [B1-K2-W2, P2-K2-W1]
related: [auto-test-goss-dgoss-server-validatie, ansible-lint-playbook-kwaliteit-check, script-code-review-checklist-template]
status: practice
errorcodes: []
source: Chef InSpec Documentatie | https://docs.chef.io/inspec/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hardening-playbooks en security-baselines verouderen snel als niemand continu controleert of servers nog aan de eisen voldoen. Met Chef InSpec vertaal je beveiligingsbeleid naar uitvoerbare, leesbare Ruby-profielen (*Compliance as Code*). InSpec werkt agentloos over SSH, WinRM of Docker en levert direct auditeerbare rapporten op.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `inspec.yml` | Metadata van een compliance-profiel | Naam, versie, ondersteunde OS'en en inputs vastleggen |
| `control '<id>'` | Groepeert checks onder één beleidseis | Koppeling naar een CIS-nummer of interne security-eis |
| `impact` | Ernst van een afwijking (`0.0` tot `1.0`) | Prioriteren van kritieke (`>= 0.7`) versus lage bevindingen |
| `describe <resource>` | Voert een inspectie uit op een systeemonderdeel | Ingebouwde resources zoals `sshd_config`, `file`, `package`, `port` |
| `-t ssh://` / `-t docker://` | Doeltransport voor agentloze uitvoering | Remote Linux-servers, Windows (WinRM) of containers testen |
| `--reporter` | Bepaalt het uitvoerformaat | Combinatie van `cli`, `json:audit.json` en `junit:audit.xml` |

## Stappenplan en voorbeeldscript

Maak een nieuw profiel aan met `inspec init profile ssh-baseline` en definieer de metadata in `inspec.yml`.

```yaml
# Bestand: ssh-baseline/inspec.yml
name: ssh-baseline
title: Basisbeveiliging voor OpenSSH op Linux-servers
version: 1.0.0
supports:
  - os-family: linux
```

Leg de concrete beveiligingscontroles vast in `controls/sshd.rb`. De ingebouwde `sshd_config`-resource parseert `/etc/ssh/sshd_config` automatisch, zodat je geen kwetsbare reguliere expressies hoeft te schrijven.

```ruby
# Bestand: ssh-baseline/controls/sshd.rb
control 'ssh-01' do
  impact 1.0
  title 'Root-login via SSH moet uitgeschakeld zijn'
  desc 'Voorkomt directe root-toegang over het netwerk.'

  describe sshd_config do
    its('PermitRootLogin') { should cmp 'no' }
    its('PasswordAuthentication') { should cmp 'no' }
    its('Protocol') { should_not cmp '1' }
  end
end

control 'ssh-02' do
  impact 0.7
  title 'Strikte bestandsrechten op sshd_config'
  desc 'Alleen root mag de SSH-daemonconfiguratie lezen en wijzigen.'

  describe file('/etc/ssh/sshd_config') do
    it { should exist }
    it { should be_owned_by 'root' }
    it { should be_grouped_into 'root' }
    its('mode') { should cmp '0600' }
  end
end
```

Voer het profiel agentloos uit tegen een server via SSH of tegen een draaiende container:

```bash safe
# Tegen een remote Linux-server via SSH-sleutel
inspec exec ssh-baseline -t ssh://audituser@app-01.intern -i ~/.ssh/audit_ed25519 --sudo

# Tegen een lokale Docker-container met CLI- en JSON-rapport
inspec exec ssh-baseline -t docker://webserver-staging --reporter cli json:reports/ssh-audit.json
```

## Voorbeeld

```text output
Profile:   Basisbeveiliging voor OpenSSH op Linux-servers (ssh-baseline)
Version:   1.0.0
Target:    ssh://audituser@app-01.intern:22

  ✔  ssh-01: Root-login via SSH moet uitgeschakeld zijn
     ✔  SSH Configuration PermitRootLogin is expected to cmp == "no"
     ✔  SSH Configuration PasswordAuthentication is expected to cmp == "no"
     ✔  SSH Configuration Protocol is expected not to cmp == "1"
  ✔  ssh-02: Strikte bestandsrechten op sshd_config
     ✔  File /etc/ssh/sshd_config is expected to exist
     ✔  File /etc/ssh/sshd_config is expected to be owned by "root"
     ✔  File /etc/ssh/sshd_config is expected to be grouped into "root"
     ✔  File /etc/ssh/sshd_config mode is expected to cmp == "0600"

Profile Summary: 2 successful controls, 0 control failures, 0 controls skipped
Test Summary: 7 successful, 0 failures, 0 skipped
```

## Veelvoorkomende fouten

- **Onvoldoende rechten op `/etc/ssh/sshd_config`**: Zonder `--sudo` kan een niet-root auditaccount bestanden met mode `0600` niet lezen, waardoor controles onterecht falen of `nil` teruggeven.
- **`eq` gebruiken in plaats van `cmp`**: `eq` is strikt op datatype (string versus integer of octaal getal). Gebruik `cmp` voor leesbare vergelijkingen zoals `its('mode') { should cmp '0600' }`.
- **Verkeerde interpretatie van exitcodes**: InSpec geeft exitcode `100` bij gefaalde controles en `101` wanneer er alleen overgeslagen controles zijn. Houd hier rekening mee in CI/CD-stappen (`--no-distinct-exit` dwingt exitcode `1` af bij fouten).
- **Licentie-acceptatie vergeten in CI**: Op geautomatiseerde runners blokkeert Chef InSpec op een interactieve prompt zonder `--chef-license=accept-silent` (of een open-source alternatief zoals CINC Auditor).

## Controle achteraf

Controleer de syntaxis van het profiel voordat je het tegen productie uitvoert:

```bash safe
inspec check ssh-baseline
```

---
id: auto-test-yamllint-jsonlint-hadolint
title: Configuratiebestanden, Dockerfiles en workflows automatisch linten
category: automatisering
subcategory: CI/CD
description: Syntaxis- en best-practicefouten in YAML, JSON, Dockerfiles en GitHub Actions vroegtijdig onderscheppen met yamllint, jq, hadolint en actionlint.
kind: procedure
platform: Platformonafhankelijk / CI
difficulty: beginner
tech: [yamllint, hadolint, actionlint, jq]
tags: [yamllint, hadolint, actionlint, json, linting, CI-CD, pre-commit, kwaliteitsborging]
wp: [P2-K1-W2, B1-K2-W1]
related: [bash-shellcheck-testen-kwaliteit, ansible-lint-playbook-kwaliteit-check, script-code-review-checklist-template]
status: practice
errorcodes: []
source: yamllint Documentatie | https://yamllint.readthedocs.io/en/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een enkele verkeerde inspringing in YAML, een vergeten komma in JSON of een onveilige `FROM :latest` in een Dockerfile zorgt vaak pas tijdens een trage deployment voor uitval. Door statische linters (`yamllint`, `jq`, `hadolint` en `actionlint`) lokaal en in CI te draaien, vang je deze fouten binnen seconden af voordat code wordt gemerged.

## Kernonderdelen en opties

| Tool | Doelbestanden | Belangrijkste controles |
| --- | --- | --- |
| `yamllint` | `.yml`, `.yaml` (Ansible, Compose, K8s) | Inspringing, dubbele sleutels, trailing spaces, waarheidsconventies (`true`/`false`) |
| `jq empty` | `.json` (configuraties, policies, schemas) | Strikte JSON-syntaxis zonder uitvoer te vervuilen |
| `hadolint` | `Dockerfile*` | Pinning van versies, layer-optimalisatie, ShellCheck op `RUN`-commando's |
| `actionlint` | `.github/workflows/*.yml` | Geldigheid van expressions `${{ ... }}`, runner-labels, action-inputs en bash-stappen |

## Stappenplan en voorbeeldscript

Leg projectbrede YAML-regels vast in `.yamllint.yml` zodat elke ontwikkelaar en CI-runner exact dezelfde standaarden hanteert.

```yaml
# Bestand: .yamllint.yml
extends: default

rules:
  line-length:
    max: 120
    level: warning
  document-start: disable
  truthy:
    allowed-values: ["true", "false"]
    check-keys: false
```

Bundel alle linters in één snel controlerend script (`scripts/lint-config.sh`) dat je zowel lokaal als in een pull-request-pipeline uitvoert.

```bash safe
#!/usr/bin/env bash
# Bestand: scripts/lint-config.sh
set -euo pipefail

echo "==> YAML controleren met yamllint"
yamllint --strict .

echo "==> JSON controleren met jq"
while IFS= read -r -d '' json_file; do
    jq empty "$json_file"
done < <(find . -type f -name '*.json' -not -path './.git/*' -print0)

echo "==> Dockerfiles controleren met hadolint"
while IFS= read -r -d '' dockerfile; do
    hadolint "$dockerfile"
done < <(find . -type f -name 'Dockerfile*' -not -path './.git/*' -print0)

if [[ -d ".github/workflows" ]]; then
    echo "==> GitHub Actions controleren met actionlint"
    actionlint
fi

echo "Alle configuratiecontroles geslaagd."
```

Moet je in een Dockerfile bewust van één regel afwijken (bijvoorbeeld een niet-gepinde OS-package), onderdruk dan alleen die regel met een inline opmerking zoals `# hadolint ignore=DL3008` in plaats van de hele linter uit te zetten.

## Voorbeeld

```text output
==> YAML controleren met yamllint
==> JSON controleren met jq
==> Dockerfiles controleren met hadolint
./Dockerfile:4 DL3008 warning: Pin versions in apt get install. Instead of `apt-get install <package>` use `apt-get install <package>=<version>`
==> GitHub Actions controleren met actionlint
Alle configuratiecontroles geslaagd.
```

## Veelvoorkomende fouten

- **Waarschuwingen stilzwijgend negeren**: Zonder `--strict` geeft `yamllint` bij waarschuwingen toch exitcode `0`. Gebruik `--strict` in CI of stel kritieke regels expliciet in op `level: error`.
- **Helm- of Jinja2-templates meelinten met `yamllint`**: Bestanden met `{{ variabelen }}` zijn geen geldige pure YAML. Sluit template-mappen uit via `ignore:` in `.yamllint.yml`.
- **On-sleutels in GitHub Actions als boolean**: In YAML 1.1 wordt `on:` soms als boolean gezien. Zet `check-keys: false` onder `truthy:` in `.yamllint.yml` om valse meldingen te voorkomen.
- **Verschillende linterversies lokaal en in CI**: Pin linterversies in een container-image of `.pre-commit-config.yaml`, zodat lokale resultaten overeenkomen met de CI-pipeline.

## Controle achteraf

Draai het lintscript lokaal en controleer dat de exitcode `0` is voordat je commit:

```bash safe
bash scripts/lint-config.sh
echo "Exitcode: $?"
```

---
id: auto-test-smoke-test-suite-na-deployment
title: Een snelle post-deployment smoke test suite bouwen voor HTTP, DNS, TLS en database
category: automatisering
subcategory: CI/CD
description: Direct na een deployment binnen enkele seconden DNS, HTTP-health, TLS-certificaatgeldigheid en databasebereikbaarheid verifiëren in Bash.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, curl, OpenSSL, DNS]
tags: [smoke-test, deployment, HTTP, DNS, TLS, certificaat, database, CI-CD, healthcheck]
wp: [B1-K2-W2, P2-K1-W2]
related: [auto-test-goss-dgoss-server-validatie, auto-test-bats-core-bash-unit-tests, auto-test-chaos-fault-injection-scripts]
status: practice
errorcodes: []
source: curl Documentatie | https://curl.se/docs/manpage.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een geslaagde deployment in een pipeline betekent alleen dat de uitrolcommando's zijn uitgevoerd, niet dat de dienst voor gebruikers echt bereikbaar is. Een snelle *smoke test suite* controleert direct na elke release de kritieke keten (DNS, TLS-certificaat, HTTP-health en database) en breekt de uitrol met een duidelijke exitcode af zodra een onderdeel faalt.

## Kernonderdelen en opties

| Controle | Tool / commando | Wat wordt geverifieerd |
| --- | --- | --- |
| DNS-resolutie | `getent ahosts <host>` | Domeinnaam vertaalt naar minimaal één IP-adres |
| TLS-geldigheid | `openssl s_client` + `openssl x509 -checkend` | Certificaat is geldig en verloopt niet binnen X dagen |
| HTTP-health | `curl -fsS --max-time 5` | Endpoint geeft HTTP 2xx terug en bevat verwachte statusstring |
| Database-ping | `pg_isready` (of `nc -zw3`) | Database accepteert verbindingen op het verwachte adres en poort |
| Foutteller | Exitcode ongelijk aan 0 bij >= 1 fout | Pipeline stopt of start automatisch een rollback |

## Stappenplan en voorbeeldscript

Houd een smoke test kort (idealiter onder de 15 seconden) en vrij van destructieve acties. Gebruik strikte timeouts op elk netwerkcommando, zodat een hangende dienst de pipeline niet minutenlang blokkeert.

```bash safe
#!/usr/bin/env bash
# Bestand: scripts/smoke-test.sh
set -uo pipefail

TARGET_HOST="${1:?Gebruik: $0 <hostname> [db_host] [db_port]}"
DB_HOST="${2:-}"
DB_PORT="${3:-5432}"
MIN_CERT_SECONDS=$((14 * 86400))
FAILURES=0

pass() { printf '[OK]   %s\n' "$1"; }
fail() { printf '[FAIL] %s\n' "$1" >&2; FAILURES=$((FAILURES + 1)); }

# 1. DNS-resolutie
if getent ahosts "$TARGET_HOST" >/dev/null 2>&1; then
    pass "DNS resolutie voor ${TARGET_HOST}"
else
    fail "DNS resolutie mislukt voor ${TARGET_HOST}"
fi

# 2. TLS-certificaat minimaal 14 dagen geldig
if echo | openssl s_client -servername "$TARGET_HOST" -connect "${TARGET_HOST}:443" 2>/dev/null \
    | openssl x509 -noout -checkend "$MIN_CERT_SECONDS" >/dev/null 2>&1; then
    pass "TLS-certificaat geldig (> 14 dagen) voor ${TARGET_HOST}"
else
    fail "TLS-certificaat ongeldig of verloopt binnen 14 dagen voor ${TARGET_HOST}"
fi

# 3. HTTP health-endpoint
BODY=$(curl -fsS --max-time 5 "https://${TARGET_HOST}/healthz" 2>/dev/null || true)
if [[ "$BODY" == *"ok"* ]]; then
    pass "HTTP healthcheck https://${TARGET_HOST}/healthz"
else
    fail "HTTP healthcheck mislukt op https://${TARGET_HOST}/healthz"
fi

# 4. Optionele databasebereikbaarheid
if [[ -n "$DB_HOST" ]]; then
    if command -v pg_isready >/dev/null 2>&1; then
        if pg_isready -h "$DB_HOST" -p "$DB_PORT" -t 3 >/dev/null 2>&1; then
            pass "PostgreSQL bereikbaar op ${DB_HOST}:${DB_PORT}"
        else
            fail "PostgreSQL niet bereikbaar op ${DB_HOST}:${DB_PORT}"
        fi
    elif nc -zw3 "$DB_HOST" "$DB_PORT" >/dev/null 2>&1; then
        pass "TCP-poort bereikbaar op ${DB_HOST}:${DB_PORT}"
    else
        fail "TCP-poort niet bereikbaar op ${DB_HOST}:${DB_PORT}"
    fi
fi

if (( FAILURES > 0 )); then
    printf 'Smoke test mislukt met %d fout(en).\n' "$FAILURES" >&2
    exit 1
fi
printf 'Alle smoke tests geslaagd.\n'
```

## Voorbeeld

```text output
[OK]   DNS resolutie voor portal.intern.example
[OK]   TLS-certificaat geldig (> 14 dagen) voor portal.intern.example
[OK]   HTTP healthcheck https://portal.intern.example/healthz
[OK]   PostgreSQL bereikbaar op db-01.intern.example:5432
Alle smoke tests geslaagd.
```

## Veelvoorkomende fouten

- **`set -e` combineren met een foutteller**: Met `set -e` stopt het script al bij de eerste fout, waardoor je niet ziet of ook TLS of de database stuk is. Laat `set -e` bewust weg en verzamel alle fouten via `FAILURES`.
- **`curl` zonder `-f` (fail)**: Zonder `-f` geeft `curl` bij HTTP 500 of 404 alsnog exitcode `0`. Gebruik altijd `-fsS` plus controle op de inhoud.
- **`-servername` vergeten bij `openssl s_client`**: Achter een reverse proxy met SNI krijg je zonder `-servername` vaak het standaardcertificaat terug in plaats van het certificaat van jouw domein.
- **Geen opstartwachttijd na uitrol**: Roep de smoke test pas aan nadat de container of service gezond is gemeld, of voeg een korte retry-lus (bijv. 3 pogingen met 5 seconden pauze) toe.

## Controle achteraf

Test het script eerst tegen een bekende foutieve host om te verifiëren dat de exitcode daadwerkelijk `1` is:

```bash safe
bash scripts/smoke-test.sh bestaat-niet.invalid || echo "Fout correct gedetecteerd (exitcode $?)"
```

---
id: auto-test-contract-testing-api-scripts
title: API-wijzigingen vroegtijdig opsporen met JSON Schema-validatie in tests
category: automatisering
subcategory: Python
description: Voorkomen dat onverwachte wijzigingen in externe API's beheerscripts breken door API-antwoorden en fixtures te valideren met JSON Schema.
kind: procedure
platform: Python 3
difficulty: gevorderd
tech: [Python, JSON Schema, pytest, jsonschema]
tags: [contract-testing, JSON-Schema, jsonschema, API-beheer, pytest, regressietest, kwaliteitsborging]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-test-pytest-responses-mock-apis, python-pytest-beheerscripts-testen, script-code-review-checklist-template]
status: practice
errorcodes: []
source: JSON Schema Documentatie | https://json-schema.org/understanding-json-schema/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Unit tests met vaste mocks slagen zelfs wanneer een externe API een veldnaam verandert (bijvoorbeeld `ip_address` naar `primary_ip`) of een veld plots `null` teruggeeft. Door het verwachte datamodel vast te leggen in een JSON Schema en zowel je test-fixtures als periodieke staging-antwoorden daartegen te valideren, ontdek je contractbreuken voordat een nachtelijk beheerscript faalt.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `$schema` (Draft 2020-12) | Legt de gebruikte JSON Schema-specificatie vast | Consistente validatie tussen tools en Python-versies |
| `required` | Verplichte velden in een JSON-object | Direct falen als een cruciaal veld verdwijnt |
| `type` | Verwacht datatype (`string`, `integer`, `array`, `["string", "null"]`) | Voorkomen van `TypeError` of `AttributeError` in scripts |
| `additionalProperties` | Bepaalt of onbekende velden zijn toegestaan | Meestal `true` laten bij externe API's om niet te breken op nieuwe velden |
| `Draft202012Validator` | Python-validator uit het `jsonschema`-pakket | Alle schemafouten tegelijk verzamelen in plaats van te stoppen bij de eerste |

## Stappenplan en voorbeeldscript

Definieer in `schemas/server_item.schema.json` uitsluitend de velden en typen waarop jouw beheerscript daadwerkelijk vertrouwt (*consumer-driven contract*).

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "ServerInventoryItem",
  "type": "object",
  "required": ["id", "hostname", "primary_ip", "tags"],
  "additionalProperties": true,
  "properties": {
    "id": { "type": "integer", "minimum": 1 },
    "hostname": { "type": "string", "minLength": 1 },
    "primary_ip": { "type": ["string", "null"] },
    "tags": {
      "type": "array",
      "items": { "type": "string" }
    }
  }
}
```

Valideer in `pytest` zowel je lokale mock-fixtures als (optioneel via een omgevingsvariabele in een nachtelijke job) een echt antwoord van de staging-API tegen hetzelfde schema.

```python safe
# Bestand: tests/test_api_contract.py
import json
import os
from pathlib import Path
import pytest
import requests
from jsonschema import Draft202012Validator

SCHEMA_PATH = Path(__file__).parent.parent / "schemas" / "server_item.schema.json"
FIXTURE_PATH = Path(__file__).parent / "fixtures" / "server_sample.json"


def load_validator() -> Draft202012Validator:
    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema)


def test_local_fixture_matches_contract():
    validator = load_validator()
    payload = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
    errors = [e.message for e in validator.iter_errors(payload)]
    assert not errors, f"Fixture wijkt af van schema: {errors}"


@pytest.mark.skipif(not os.getenv("STAGING_API_URL"), reason="Geen staging-URL ingesteld")
def test_staging_api_matches_contract():
    validator = load_validator()
    url = f"{os.environ['STAGING_API_URL']}/api/v1/servers/1"
    headers = {"Authorization": f"Bearer {os.environ['STAGING_API_TOKEN']}"}

    response = requests.get(url, headers=headers, timeout=10)
    response.raise_for_status()
    errors = [e.message for e in validator.iter_errors(response.json())]
    assert not errors, f"Staging-API wijkt af van contract: {errors}"
```

## Voorbeeld

```text output
========================= test session starts ==========================
collected 2 items

tests/test_api_contract.py::test_local_fixture_matches_contract PASSED
tests/test_api_contract.py::test_staging_api_matches_contract PASSED

========================== 2 passed in 0.41s ===========================
```

## Veelvoorkomende fouten

- **`additionalProperties: false` bij externe API's**: Zodra een leverancier een onschuldig nieuw veld toevoegt, breken al je tests. Sta extra velden toe en valideer alleen de velden die je script gebruikt.
- **Schema zelf niet valideren**: Een typefout in het schema (zoals `"types"` in plaats van `"type"`) wordt stilzwijgend genegeerd als je `check_schema(schema)` niet aanroept.
- **Alleen lokale fixtures testen**: Fixtures raken verouderd. Plan een periodieke (bijvoorbeeld nachtelijke) CI-job die de contracttest tegen een acceptatie- of staging-API draait.
- **Nullable velden vergeten**: Als een API voor een niet-toegewezen IP-adres `null` teruggeeft, faalt `"type": "string"`. Gebruik `"type": ["string", "null"]` waar leegte legitiem is.

## Controle achteraf

Draai de lokale contracttest direct en controleer met een bewust aangepaste fixture of schemafouten helder worden gerapporteerd:

```bash safe
pytest -v tests/test_api_contract.py
```

---
id: auto-test-dry-run-whatif-diff-ontwerp
title: Een betrouwbare --dry-run, -WhatIf en diff-uitvoer ontwerpen voor beheerscripts
category: automatisering
subcategory: PowerShell
description: Beheerscripts in PowerShell, Bash en Python veilig voorspelbaar maken met een gescheiden plan-en-apply-ontwerp, -WhatIf, --dry-run en unified diff.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [PowerShell, Bash, Python, CLI]
tags: [dry-run, WhatIf, ShouldProcess, diff, idempotentie, beheerscript, veilige-uitvoering, kwaliteitsborging]
wp: [P2-K1-W2, P2-K1-W1]
related: [powershell-shouldprocess-wijzigingen-veilig-uitvoeren, auto-test-pester-mocking-ad-cim, auto-test-bats-core-bash-unit-tests]
status: practice
errorcodes: []
source: Microsoft Learn ShouldProcess Documentatie | https://learn.microsoft.com/en-us/powershell/scripting/learn/deep-dives/everything-about-shouldprocess | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een beheerscript dat zonder voorvertoning bestanden overschrijft, firewallregels aanpast of accounts verwijdert, vormt een hoog risico bij wijzigingen in productie. Door elk script te ontwerpen met een betrouwbare `--dry-run` (of `-WhatIf` in PowerShell) en een duidelijke diff-uitvoer, kun je exact controleren wat er gaat veranderen voordat er ook maar één byte wordt gewijzigd.

## Kernonderdelen en opties

| Ontwerpprincipe | PowerShell | Bash / Python | Voordeel |
| --- | --- | --- | --- |
| Ingebouwde simulatievlag | `[CmdletBinding(SupportsShouldProcess)]` + `-WhatIf` | `--dry-run` (CLI-flag via `getopts`/`argparse`) | Consistente bediening voor beheerders en CI |
| Plan en Apply scheiden | Eerst gewenste inhoud berekenen, daarna `ShouldProcess()` | Gewenste tekst genereren in geheugen, pas daarna schrijven | Dry-run test exact dezelfde berekening als de echte run |
| Unified diff tonen | Verschilregels loggen vóór schrijven | `diff -u` (Bash) of `difflib.unified_diff` (Python) | Direct zichtbaar welke regels wijzigen |
| Geen verborgen bijwerkingen | Alleen lees-cmdlets buiten `ShouldProcess` | Geen `mkdir`, `rm` of API-`POST` in dry-run | Gegarandeerd veilig uit te voeren op productie |

## Stappenplan en voorbeeldscript

In PowerShell gebruik je `SupportsShouldProcess` en `$PSCmdlet.ShouldProcess($doel, $actie)`. Bereken de nieuwe inhoud eerst volledig, vergelijk die met de huidige staat en voer pas in het `if`-blok de wijziging uit.

```powershell change
function Set-AppSetting {
    [CmdletBinding(SupportsShouldProcess)]
    param(
        [Parameter(Mandatory)]
        [string]$Path,

        [Parameter(Mandatory)]
        [string]$Key,

        [Parameter(Mandatory)]
        [string]$Value
    )

    $currentLines = if (Test-Path $Path) { Get-Content -Path $Path } else { @() }
    $updated = $false
    $newLines = foreach ($line in $currentLines) {
        if ($line -match "^$([regex]::Escape($Key))=") {
            $updated = $true
            "$Key=$Value"
        } else {
            $line
        }
    }
    if (-not $updated) { $newLines += "$Key=$Value" }

    if (($currentLines -join "`n") -eq ($newLines -join "`n")) {
        Write-Verbose "Geen wijziging nodig in $Path"
        return
    }

    if ($PSCmdlet.ShouldProcess($Path, "Instelling '$Key' bijwerken naar '$Value'")) {
        Set-Content -Path $Path -Value $newLines -Encoding utf8
    }
}
```

In Python combineer je `argparse` (`--dry-run`) met `difflib.unified_diff` om vooraf exact de bestandsdiff te tonen.

```python safe
# Bestand: update_config.py
import argparse
import difflib
from pathlib import Path


def apply_content(path: Path, new_text: str, dry_run: bool) -> bool:
    old_text = path.read_text(encoding="utf-8") if path.exists() else ""
    if old_text == new_text:
        print(f"Geen wijziging nodig voor {path}")
        return False

    diff = difflib.unified_diff(
        old_text.splitlines(keepends=True),
        new_text.splitlines(keepends=True),
        fromfile=f"{path} (huidig)",
        tofile=f"{path} (nieuw)",
    )
    print("".join(diff))

    if dry_run:
        print(f"[DRY-RUN] {path} is niet gewijzigd.")
        return True

    path.write_text(new_text, encoding="utf-8")
    print(f"[AANGEPAST] {path} bijgewerkt.")
    return True


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("path", type=Path)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    apply_content(args.path, "log_level=warning\n", args.dry_run)
```

## Voorbeeld

```text output
--- /etc/app/service.conf (huidig)
+++ /etc/app/service.conf (nieuw)
@@ -1 +1 @@
-log_level=debug
+log_level=warning

[DRY-RUN] /etc/app/service.conf is niet gewijzigd.
```

## Veelvoorkomende fouten

- **Andere code uitvoeren in dry-run dan bij echt uitvoeren**: Als dry-run slechts `echo "zou iets doen"` print zonder invoer te valideren of het resultaat te berekenen, geeft de simulatie schijnzekerheid.
- **Zij-effecten buiten de dry-run-bewaking**: Voorbereidende acties zoals `mkdir -p`, het aanmaken van back-ups of het openen van een schrijftoken horen niet in dry-run thuis.
- **Vergeten `-WhatIf` door te geven of te respecteren**: In PowerShell geven ingebouwde cmdlets zoals `Set-Content` automatisch gehoor aan `$WhatIfPreference`, maar directe .NET-aanroepen zoals `[System.IO.File]::WriteAllText()` niet. Wikkel .NET-aanroepen altijd in `$PSCmdlet.ShouldProcess(...)`.
- **Secrets afdrukken in de diff**: Maskeer wachtwoorden, tokens en sleutels voordat je een diff naar stdout of CI-logs schrijft.

## Controle achteraf

Test in je geautomatiseerde testset altijd expliciet dat `--dry-run` / `-WhatIf` de bestandsinhoud en tijdstempel ongewijzigd laat:

```powershell safe
Set-AppSetting -Path './app.conf' -Key 'LogLevel' -Value 'Warning' -WhatIf
```

---
id: auto-test-chaos-fault-injection-scripts
title: Foutafhandeling van automatiseringsscripts testen met fault injection
category: automatisering
subcategory: Python
description: De veerkracht van eigen automatiseringsscripts bewust testen door timeouts, HTTP 429/500-fouten en een volle schijf te simuleren in pytest.
kind: procedure
platform: Python 3 / Linux
difficulty: gevorderd
tech: [Python, pytest, requests, Linux]
tags: [fault-injection, chaos-testing, retry, rate-limiting, timeout, HTTP-429, foutafhandeling, veerkracht]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-test-pytest-responses-mock-apis, auto-test-smoke-test-suite-na-deployment, python-pytest-beheerscripts-testen]
status: practice
errorcodes: []
source: pytest Monkeypatch Documentatie | https://docs.pytest.org/en/stable/how-to/monkeypatch.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De meeste automatiseringsscripts werken probleemloos zolang alle netwerken, API's en schijven beschikbaar zijn. Juist bij storingen — zoals een API-timeout, rate-limiting (HTTP 429), een tijdelijke HTTP 503 of een volle schijf (`ENOSPC`) — blijkt of een script netjes opnieuw probeert, schoon afbreekt en geen halve bestanden achterlaat. Met *fault injection* in `pytest` dwing je deze foutscenario's gericht af.

## Kernonderdelen en opties

| Gesimuleerde fout | Injectiemethode in pytest | Gewenst scriptgedrag |
| --- | --- | --- |
| HTTP 429 (`Retry-After`) | `responses.add(..., status=429, headers={"Retry-After": "2"})` | Wachten volgens header en opnieuw proberen |
| HTTP 500 / 503 | Meerdere `responses.add`-regels achter elkaar (eerst 503, dan 200) | Exponentiële backoff en slagen bij herstel |
| Netwerk-timeout | `responses.add(..., body=requests.exceptions.Timeout())` | Beperkt aantal pogingen en duidelijke foutmelding |
| Volle schijf (`ENOSPC`) | `monkeypatch.setattr` die `OSError(errno.ENOSPC, ...)` gooit | Geen half geschreven doelbestand achterlaten (atomisch schrijven) |
| Snelle retry-tests | `monkeypatch.setattr(time, "sleep", sleeps.append)` | Wachttijden controleren zonder echte vertraging in de testrun |

## Stappenplan en voorbeeldscript

Implementeer een API-downloadfunctie met retry-logica voor HTTP 429/500/timeouts en atomisch schrijven naar schijf (eerst naar een tijdelijk bestand, pas bij succes hernoemen).

```python safe
# Bestand: src/resilient_sync.py
import time
from pathlib import Path
import requests


def fetch_with_retry(url: str, max_attempts: int = 3) -> dict:
    for attempt in range(1, max_attempts + 1):
        try:
            resp = requests.get(url, timeout=5)
            if resp.status_code == 429:
                wait = int(resp.headers.get("Retry-After", attempt))
                time.sleep(wait)
                continue
            if resp.status_code >= 500:
                time.sleep(attempt)
                continue
            resp.raise_for_status()
            return resp.json()
        except requests.exceptions.Timeout:
            if attempt == max_attempts:
                raise
            time.sleep(attempt)
    raise RuntimeError(f"Mislukt na {max_attempts} pogingen voor {url}")


def write_atomic(target: Path, content: str) -> None:
    tmp = target.with_suffix(target.suffix + ".tmp")
    try:
        tmp.write_text(content, encoding="utf-8")
        tmp.replace(target)
    except OSError:
        if tmp.exists():
            tmp.unlink()
        raise
```

Test elk faalscenario afzonderlijk in `pytest`. Door `time.sleep` te vervangen door een lijst (`sleeps.append`) controleer je exact de berekende wachttijden terwijl de test in milliseconden afrondt.

```python safe
# Bestand: tests/test_fault_injection.py
import errno
import time
from pathlib import Path
import pytest
import requests
import responses
from src.resilient_sync import fetch_with_retry, write_atomic


@responses.activate
def test_retries_on_429_and_503_then_succeeds(monkeypatch):
    sleeps = []
    monkeypatch.setattr(time, "sleep", sleeps.append)

    url = "https://api.intern.local/status"
    responses.add(responses.GET, url, status=429, headers={"Retry-After": "4"})
    responses.add(responses.GET, url, status=503)
    responses.add(responses.GET, url, json={"state": "healthy"}, status=200)

    data = fetch_with_retry(url, max_attempts=3)

    assert data == {"state": "healthy"}
    assert sleeps == [4, 2]


@responses.activate
def test_raises_after_repeated_timeouts(monkeypatch):
    monkeypatch.setattr(time, "sleep", lambda _: None)
    url = "https://api.intern.local/slow"
    for _ in range(3):
        responses.add(responses.GET, url, body=requests.exceptions.Timeout("read timeout"))

    with pytest.raises(requests.exceptions.Timeout):
        fetch_with_retry(url, max_attempts=3)


def test_write_atomic_cleans_up_on_disk_full(tmp_path, monkeypatch):
    target = tmp_path / "state.json"
    target.write_text('{"old": true}', encoding="utf-8")

    def fail_disk_full(self, *args, **kwargs):
        raise OSError(errno.ENOSPC, "No space left on device")

    monkeypatch.setattr(Path, "write_text", fail_disk_full)

    with pytest.raises(OSError) as exc_info:
        write_atomic(target, '{"new": true}')

    assert exc_info.value.errno == errno.ENOSPC
    assert target.read_text(encoding="utf-8") == '{"old": true}'
    assert not (tmp_path / "state.json.tmp").exists()
```

## Voorbeeld

```text output
========================= test session starts ==========================
collected 3 items

tests/test_fault_injection.py::test_retries_on_429_and_503_then_succeeds PASSED
tests/test_fault_injection.py::test_raises_after_repeated_timeouts PASSED
tests/test_fault_injection.py::test_write_atomic_cleans_up_on_disk_full PASSED

========================== 3 passed in 0.09s ===========================
```

## Veelvoorkomende fouten

- **Retries op niet-idempotente `POST`-verzoeken**: Een timeout bij een `POST` betekent niet dat de server de actie niet heeft uitgevoerd. Herhaal alleen veilige `GET`/`PUT`-aanroepen of gebruik een `Idempotency-Key`-header.
- **Oneindige retry-lus zonder maximum**: Zonder `max_attempts` blijft een script bij een langdurige storing eeuwig hangen en blokkeert het opvolgende cronjobs.
- **Rechtstreeks over het doelbestand heen schrijven**: Als de schijf halverwege vol raakt, blijft een corrupt bestand van 0 bytes achter. Schrijf altijd eerst naar een `.tmp`-bestand in dezelfde map en gebruik `replace()`.
- **HTTP 400/401/404 opnieuw proberen**: Clientfouten lossen zichzelf niet op door te wachten; breek daarbij direct af en log de oorzaak.

## Controle achteraf

Voer de fault-injection-tests uit en controleer dat de volledige suite binnen één seconde slaagt:

```bash safe
pytest -v --durations=5 tests/test_fault_injection.py
```
