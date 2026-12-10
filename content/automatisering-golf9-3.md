---
id: auto-py-typer-click-moderne-cli
title: Moderne beheer-CLI's bouwen met Typer, Click en Rich
category: automatisering
subcategory: Python
description: Gebruiksvriendelijke beheer-CLI's bouwen in Python met Typer, gekleurde Rich-uitvoer, strikte typevalidatie en shell-autocompletion.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, Typer, Click, Rich]
tags: [Python, Typer, Click, Rich, CLI, autocompletion, subcommando, beheertool, exitcode, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-argparse-subcommandos-beheertool-exitcodes, python-beheertool-packagen-pyproject-pipx, python-type-hints-basis-beheerscripts, auto-py-pydantic-config-validatie]
status: practice
errorcodes: []
source: Typer-documentatie | https://typer.tiangolo.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor complexe beheertaken met meerdere subcommando's, opties en validatieregels wordt `argparse` snel onoverzichtelijk. Met `Typer` (gebouwd bovenop `Click`) definieer je subcommando's en argumenten rechtstreeks via Python type-hints. In combinatie met `Rich` lever je overzichtelijke tabellen, statuskleuren en ingebouwde shell-autocompletion voor Bash, Zsh en PowerShell.

## Kernonderdelen en opties

Typer vertaalt functiesignaturen automatisch naar CLI-argumenten, `--opties`, hulpteksten en foutmeldingen. Voor lage-niveau uitbreidingen of bestaande tools blijft `Click` volledig compatibel.

| Onderdeel | Bibliotheek | Functie in beheer-CLI |
| --- | --- | --- |
| `typer.Typer()` | Typer | Hoofdapplicatie en registratie van subcommando's |
| `Annotated[..., typer.Option()]` | Typer | Definieert opties, omgevingsvariabelen en hulptekst |
| `typer.Exit(code=1)` | Typer | Beëindigt het commando met een duidelijke exitcode |
| `rich.console.Console` | Rich | Schrijft gekleurde statusmeldingen naar stdout of stderr |
| `rich.table.Table` | Rich | Toont gestructureerde inventarisatie- of checkresultaten |
| `--install-completion` | Typer | Installeert tab-aanvulling voor de huidige shell |

## Stappenplan en voorbeeldscript

Installeer eerst Typer (inclusief Rich en shellingham via de standaard extra's) in een virtuele omgeving:

```bash change
python3 -m venv .venv
source .venv/bin/activate
pip install "typer>=0.12"
```

Sla onderstaand beheerscript op als `srvctl.py`. Het biedt twee subcommando's: `check` (alleen lezen) en `maintenance` (met `--dry-run` ondersteuning).

```python safe
from pathlib import Path
from typing import Annotated
import socket
import typer
from rich.console import Console
from rich.table import Table

app = typer.Typer(help="Beheer-CLI voor servercontroles en onderhoudsvensters.")
console = Console()
err_console = Console(stderr=True)


@app.command()
def check(
    hosts: Annotated[list[str], typer.Argument(help="Eén of meer hostnamen om te controleren.")],
    port: Annotated[int, typer.Option("--port", "-p", min=1, max=65535, help="TCP-poort.")] = 443,
    timeout: Annotated[float, typer.Option("--timeout", "-t", help="Time-out in seconden.")] = 2.0,
) -> None:
    """Controleer TCP-bereikbaarheid van opgegeven servers."""
    table = Table(title=f"TCP-controle op poort {port}")
    table.add_column("Host", style="cyan")
    table.add_column("Status")

    failures = 0
    for host in hosts:
        try:
            with socket.create_connection((host, port), timeout=timeout):
                table.add_row(host, "[green]BEREIKBAAR[/green]")
        except OSError as exc:
            failures += 1
            table.add_row(host, f"[red]FOUT ({exc.__class__.__name__})[/red]")

    console.print(table)
    if failures > 0:
        err_console.print(f"[bold red]{failures} host(s) niet bereikbaar.[/bold red]")
        raise typer.Exit(code=1)


@app.command()
def maintenance(
    flag_file: Annotated[Path, typer.Option(help="Pad naar het onderhoudsvlagbestand.")],
    enable: Annotated[bool, typer.Option("--enable/--disable", help="Schakel onderhoud in of uit.")] = True,
    dry_run: Annotated[bool, typer.Option("--dry-run", help="Toon actie zonder bestand te wijzigen.")] = False,
) -> None:
    """Beheer een lokaal onderhoudsvlagbestand."""
    actie = "aanmaken" if enable else "verwijderen"
    if dry_run:
        console.print(f"[yellow][DRY-RUN][/yellow] Zou {flag_file} {actie}.")
        return
    if enable:
        flag_file.write_text("maintenance=on\n", encoding="utf-8")
    elif flag_file.exists():
        flag_file.unlink()
    console.print(f"[green]Onderhoudsvlag bijgewerkt:[/green] {flag_file} ({actie}).")


if __name__ == "__main__":
    app()
```

## Voorbeeld

```text output
$ python3 srvctl.py check web01.intern.local db01.intern.local --port 443
      TCP-controle op poort 443
┏━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━┓
┃ Host              ┃ Status     ┃
┡━━━━━━━━━━━━━━━━━━━╇━━━━━━━━━━━━┩
│ web01.intern.local│ BEREIKBAAR │
│ db01.intern.local │ BEREIKBAAR │
└───────────────────┴────────────┘
```

## Veelvoorkomende fouten

- **Foutmeldingen naar stdout schrijven**: Als je fouten met `console.print()` naar stdout stuurt, raken pipelines (`| jq`, cron-e-mails) vervuild. Gebruik altijd een aparte `Console(stderr=True)` voor foutmeldingen.
- **Autocompletion werkt niet op losse `.py`-bestanden**: `--install-completion` werkt betrouwbaar zodra je de CLI als geïnstalleerd commando aanbiedt via `[project.scripts]` in `pyproject.toml` (bijvoorbeeld geïnstalleerd met `pipx`).
- **Kleurcodes in logbestanden**: Bij doorsturen naar een bestand verwijdert Rich ANSI-codes meestal automatisch, maar in CI-omgevingen kan forceren nodig zijn via de omgevingsvariabele `NO_COLOR=1`.
- **Vergeten van exitcodes**: Zonder `raise typer.Exit(code=1)` geeft een afgevangen fout toch exitcode `0` terug, waardoor monitoring of CI/CD denkt dat de taak is geslaagd.

## Controle achteraf

Test de gegenereerde hulptekst, typevalidatie en exitcode in een terminal:

```bash safe
python3 srvctl.py --help
python3 srvctl.py check --help
python3 srvctl.py maintenance --flag-file /tmp/maint.flag --enable --dry-run
echo "Exitcode: $?"
```
---
id: auto-py-httpx-asyncio-parallelle-apis
title: Honderden API-endpoints asynchroon bevragen met asyncio en httpx
category: automatisering
subcategory: Python
description: Groot aantal HTTP API-endpoints snel en gecontroleerd parallel bevragen met Python asyncio, httpx.AsyncClient en Semaphore-throttling.
kind: script
platform: Python 3
difficulty: gevorderd
tech: [Python, asyncio, httpx, REST API]
tags: [Python, asyncio, httpx, Semaphore, async, API, throttling, concurrency, timeouts, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-threadpoolexecutor-parallelle-checks-beheer, python-http-retries-timeouts, auto-py-tenacity-retries-backoff, auto-py-pydantic-config-validatie]
status: practice
errorcodes: []
source: HTTPX-documentatie | https://www.python-httpx.org/async/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je honderden status-endpoints, netwerkapparaten of SaaS-API's sequentieel bevraagt met `requests`, loopt de doorlooptijd op tot minuten. Met `asyncio` en `httpx.AsyncClient` verstuur je aanvragen gelijktijdig op één enkele thread met minimaal geheugengebruik. Een `asyncio.Semaphore` voorkomt dat je doelservers of rate-limits overbelast raakt.

## Kernonderdelen en opties

| Onderdeel | Doel | Aanbevolen instelling |
| --- | --- | --- |
| `httpx.AsyncClient` | Hergebruikt TCP/TLS-verbindingen (connection pooling) | Gebruik als `async with`-contextmanager |
| `httpx.Timeout` | Voorkomt eindeloos hangende sockets | Bijv. `connect=3.0, read=5.0` |
| `httpx.Limits` | Begrenst openstaande verbindingen in de pool | Stem af op Semaphore, bijv. `max_connections=20` |
| `asyncio.Semaphore(n)` | Limiteert het aantal gelijktijdige requests | Start conservatief met `10` tot `25` |
| `asyncio.gather(..., return_exceptions=True)` | Voert alle taken uit zonder bij één fout te stoppen | Verwerk uitzonderingen per endpoint |

## Stappenplan en voorbeeldscript

Installeer `httpx` in je virtuele omgeving:

```bash change
pip install "httpx>=0.27"
```

Onderstaand script (`async_api_audit.py`) bevraagt een lijst endpoints parallel met maximaal 10 gelijktijdige verbindingen en leest een optioneel bearer-token uit de omgevingsvariabele `API_TOKEN`.

```python safe
import asyncio
import os
import time
from dataclasses import dataclass
import httpx


@dataclass
class EndpointResult:
    url: str
    status_code: int | None
    latency_ms: float
    error: str | None = None


async def fetch_one(
    client: httpx.AsyncClient,
    semaphore: asyncio.Semaphore,
    url: str,
) -> EndpointResult:
    async with semaphore:
        start = time.perf_counter()
        try:
            response = await client.get(url)
            elapsed = (time.perf_counter() - start) * 1000
            return EndpointResult(url=url, status_code=response.status_code, latency_ms=round(elapsed, 1))
        except httpx.HTTPError as exc:
            elapsed = (time.perf_counter() - start) * 1000
            return EndpointResult(url=url, status_code=None, latency_ms=round(elapsed, 1), error=str(exc))


async def audit_endpoints(urls: list[str], concurrency: int = 10) -> list[EndpointResult]:
    headers: dict[str, str] = {"Accept": "application/json"}
    token = os.environ.get("API_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    timeout = httpx.Timeout(connect=3.0, read=5.0, write=5.0, pool=5.0)
    limits = httpx.Limits(max_connections=concurrency, max_keepalive_connections=concurrency)
    semaphore = asyncio.Semaphore(concurrency)

    async with httpx.AsyncClient(headers=headers, timeout=timeout, limits=limits, follow_redirects=True) as client:
        tasks = [fetch_one(client, semaphore, url) for url in urls]
        return await asyncio.gather(*tasks)


def main() -> None:
    endpoints = [
        "https://api.intern.local/v1/health",
        "https://auth.intern.local/v1/health",
        "https://inventory.intern.local/v1/health",
    ]
    results = asyncio.run(audit_endpoints(endpoints, concurrency=10))
    for item in results:
        status = str(item.status_code) if item.status_code else f"FOUT ({item.error})"
        print(f"{item.url:45} | {status:15} | {item.latency_ms:6.1f} ms")


if __name__ == "__main__":
    main()
```

## Voorbeeld

```text output
https://api.intern.local/v1/health            | 200             |   42.3 ms
https://auth.intern.local/v1/health           | 200             |   58.7 ms
https://inventory.intern.local/v1/health      | FOUT (timed out)| 3004.1 ms
```

## Veelvoorkomende fouten

- **Nieuwe `AsyncClient` per request aanmaken**: Dit schakelt connection pooling uit, vertraagt TLS-handshakes enorm en kan leiden tot uitputting van lokale poorten (`OSError: Too many open files`). Maak altijd één gedeelde client per run.
- **Geen Semaphore gebruiken bij grote lijsten**: Zonder begrenzing vuurt `asyncio.gather()` duizenden requests tegelijk af, wat direct resulteert in HTTP `429 Too Many Requests` of `PoolTimeout`-fouten.
- **Blokkerende aanroepen in async-functies**: Het aanroepen van `time.sleep()` of synchrone `requests.get()` binnen `async def` blokkeert de volledige event loop. Gebruik altijd `await asyncio.sleep()` en asynchrone clients.
- **Onbegrensde time-outs**: Zonder expliciete `httpx.Timeout` kan een trage firewall één taak onnodig lang vasthouden.

## Controle achteraf

Verifieer dat de throttling werkt en dat foutieve endpoints de overige resultaten niet afbreken:

```bash safe
API_TOKEN="<API_TOKEN>" python3 async_api_audit.py
```

Controleer daarnaast in de API-serverlogs of het aantal gelijktijdige verbindingen de ingestelde `concurrency`-waarde niet overschrijdt.
---
id: auto-py-pydantic-config-validatie
title: Configuratiebestanden en API-responses valideren met Pydantic
category: automatisering
subcategory: Python
description: YAML-, JSON- en omgevingsconfiguraties plus API-responses strikt valideren en typen in Python met Pydantic v2 en pydantic-settings.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, Pydantic, pydantic-settings, YAML]
tags: [Python, Pydantic, pydantic-settings, validatie, configuratie, API, SecretStr, BaseModel, env, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-csv-json-yaml-configuratiebestanden, python-type-hints-basis-beheerscripts, auto-py-typer-click-moderne-cli, auto-py-httpx-asyncio-parallelle-apis]
status: practice
errorcodes: []
source: Pydantic v2-documentatie | https://docs.pydantic.dev/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel beheerscripts crashen pas halverwege een wijziging door een ontbrekende sleutel in een configuratiebestand, een foutief poortnummer of een onverwachte `null`-waarde in een API-antwoord. Met `Pydantic` en `pydantic-settings` valideer je alle invoer direct bij de start volgens een strikt schema (fail-fast) en voorkom je dat gevoelige waarden per ongeluk in logs terechtkomen.

## Kernonderdelen en opties

| Onderdeel | Bibliotheek | Gebruik in automatisering |
| --- | --- | --- |
| `BaseModel` | Pydantic | Valideert gestructureerde data uit JSON, YAML of API-responses |
| `BaseSettings` | pydantic-settings | Laadt instellingen automatisch uit omgevingsvariabelen en `.env` |
| `Field(ge=..., le=...)` | Pydantic | Legt waardebereiken, lengtes of standaardwaarden vast |
| `SecretStr` | Pydantic | Maskeert API-tokens en wachtwoorden bij `print()` en logging |
| `ConfigDict(extra="forbid")` | Pydantic | Weigert onbekende sleutels (vangt typefouten in configbestanden) |
| `ValidationError` | Pydantic | Geeft een gedetailleerde lijst van alle ongeldige velden terug |

## Stappenplan en voorbeeldscript

Installeer Pydantic v2, `pydantic-settings` en `PyYAML`:

```bash change
pip install "pydantic>=2.7" "pydantic-settings>=2.2" "pyyaml>=6.0"
```

Maak een validatiemodule `config_loader.py` die zowel een YAML-bestand als omgevingsvariabelen (met prefix `SYNC_`) controleert.

```python safe
from pathlib import Path
from typing import Literal
import yaml
from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field, SecretStr, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict


class TargetHost(BaseModel):
    model_config = ConfigDict(extra="forbid")

    hostname: str = Field(min_length=3)
    port: int = Field(default=443, ge=1, le=65535)
    role: Literal["web", "db", "proxy"]


class SyncConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    api_url: AnyHttpUrl
    timeout_seconds: float = Field(default=5.0, gt=0, le=60)
    targets: list[TargetHost] = Field(min_length=1)


class RuntimeSecrets(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="SYNC_", extra="ignore")

    api_token: SecretStr


def load_config(path: Path) -> tuple[SyncConfig, RuntimeSecrets]:
    raw = yaml.safe_load(path.read_text(encoding="utf-8"))
    config = SyncConfig.model_validate(raw)
    secrets = RuntimeSecrets()
    return config, secrets


if __name__ == "__main__":
    try:
        cfg, sec = load_config(Path("sync.yaml"))
        print(f"Geldige configuratie geladen voor {len(cfg.targets)} targets.")
        print(f"Token gemaskeerd weergegeven: {sec.api_token}")
    except ValidationError as exc:
        print("Configuratie ongeldig:")
        print(exc)
        raise SystemExit(2) from exc
```

Voorbeeld van een geldig `sync.yaml`-bestand:

```yaml
api_url: "https://cmdb.intern.local/api/v2"
timeout_seconds: 10
targets:
  - hostname: "web01.intern.local"
    port: 443
    role: "web"
```

## Voorbeeld

```text output
$ SYNC_API_TOKEN="<API_TOKEN>" python3 config_loader.py
Geldige configuratie geladen voor 1 targets.
Token gemaskeerd weergegeven: **********
```

Bij een typefout in `sync.yaml` (bijvoorbeeld `poort: 443` in plaats van `port`):

```text output
Configuratie ongeldig:
1 validation error for SyncConfig
targets.0.poort
  Extra inputs are not permitted [type=extra_forbidden, input_value=443, input_type=int]
```

## Veelvoorkomende fouten

- **Onbekende velden stilzwijgend negeren**: Standaard negeert Pydantic onbekende sleutels. Bij configuratiebestanden zorgt een typefout (zoals `timout_seconds`) dan ongemerkt voor het gebruik van de standaardwaarde. Stel altijd `extra="forbid"` in voor configuratiemodellen.
- **Geheimen uitpakken in logregels**: Gebruik `.get_secret_value()` uitsluitend op het exacte moment dat je een HTTP-header of client initialiseert, nooit in f-strings voor logging.
- **Pydantic v1 en v2 door elkaar gebruiken**: In v2 is `BaseSettings` verhuisd naar het aparte pakket `pydantic-settings` en gebruik je `model_validate()` in plaats van het verouderde `parse_obj()`.
- **Lege YAML-bestanden**: `yaml.safe_load()` retourneert `None` bij een leeg bestand; geef dit een duidelijke foutmelding of controleer `raw or {}` voordat je valideert.

## Controle achteraf

Test zowel de geldige configuratie als een bewust foutief bestand om te verifiëren dat het script met exitcode `2` stopt voordat er wijzigingen plaatsvinden:

```bash safe
SYNC_API_TOKEN="<API_TOKEN>" python3 config_loader.py
echo "Exitcode: $?"
```
---
id: auto-py-boto3-azure-sdk-cloudbeheer
title: Cloudresources inventariseren en taggen met boto3 en Azure SDK
category: automatisering
subcategory: Python
description: Cloudresources op grote schaal ophalen, filteren en idempotent taggen met AWS boto3-paginators en de Azure SDK voor Python.
kind: script
platform: Python 3
difficulty: gevorderd
tech: [Python, boto3, Azure SDK, AWS, Azure]
tags: [Python, boto3, azure-mgmt-resource, azure-identity, cloud, tagging, paginatie, inventarisatie, FinOps, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [python-systeembeheer, auto-py-pydantic-config-validatie, auto-py-openpyxl-pandas-excel-rapportage, auto-py-structlog-json-logging]
status: practice
errorcodes: []
source: Boto3 & Azure SDK-documentatie | https://boto3.amazonaws.com/v1/documentation/api/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In cloudomgevingen met honderden VM's, schijven en opslagaccounts is handmatig controleren op verplichte tags (zoals `Owner` of `CostCenter`) foutgevoelig. Met `boto3` (AWS) en `azure-mgmt-resource` (Azure) inventariseer je alle resources automatisch via ingebouwde paginatie en breng je ontbrekende tags gecontroleerd en idempotent aan.

## Kernonderdelen en opties

| Onderdeel | Cloud / SDK | Functie |
| --- | --- | --- |
| `client.get_paginator(...)` | AWS (`boto3`) | Haalt automatisch alle pagina's op zonder handmatige `NextToken`-lus |
| `resourcegroupstaggingapi` | AWS (`boto3`) | Inventariseert en tagt resources over meerdere AWS-services tegelijk |
| `DefaultAzureCredential` | Azure (`azure-identity`) | Kiest automatisch Managed Identity, Azure CLI of omgevingsvariabelen |
| `ResourceManagementClient` | Azure (`azure-mgmt-resource`) | Leest alle resources binnen een abonnement met ingebouwde paging |
| `tags.begin_update_at_scope` | Azure (`azure-mgmt-resource`) | Voegt tags samen (`operation="Merge"`) zonder bestaande tags te wissen |

## Stappenplan en voorbeeldscript

Installeer de benodigde SDK's voor jouw cloudplatform:

```bash change
pip install "boto3>=1.34" "azure-identity>=1.16" "azure-mgmt-resource>=23.1"
```

### Voorbeeld 1: AWS-resources zonder verplichte tag vinden en optioneel taggen (`aws_tag_audit.py`)

```python change
import argparse
import boto3


def audit_and_tag_aws(required_tag: str, default_value: str, apply: bool) -> None:
    client = boto3.client("resourcegroupstaggingapi")
    paginator = client.get_paginator("get_resources")

    missing_arns: list[str] = []
    for page in paginator.paginate(ResourcesPerPage=100):
        for resource in page.get("ResourceTagMappingList", []):
            tags = {item["Key"]: item["Value"] for item in resource.get("Tags", [])}
            if required_tag not in tags:
                missing_arns.append(resource["ResourceARN"])

    print(f"Gevonden AWS-resources zonder tag '{required_tag}': {len(missing_arns)}")
    if not apply or not missing_arns:
        return

    # AWS tag_resources accepteert maximaal 20 ARNs per aanroep
    for idx in range(0, len(missing_arns), 20):
        batch = missing_arns[idx : idx + 20]
        response = client.tag_resources(ResourceARNList=batch, Tags={required_tag: default_value})
        failed = response.get("FailedResourcesMap", {})
        if failed:
            print(f"Mislukt in batch {idx // 20 + 1}: {list(failed.keys())}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--tag", default="CostCenter")
    parser.add_argument("--value", default="unassigned")
    parser.add_argument("--apply", action="store_true", help="Pas ontbrekende tags daadwerkelijk toe.")
    args = parser.parse_args()
    audit_and_tag_aws(args.tag, args.value, args.apply)
```

### Voorbeeld 2: Azure-resources inventariseren en veilig samenvoegen (`azure_tag_audit.py`)

```python change
import os
from azure.identity import DefaultAzureCredential
from azure.mgmt.resource import ResourceManagementClient


def audit_azure_tags(subscription_id: str, required_tag: str, default_value: str, apply: bool = False) -> None:
    credential = DefaultAzureCredential()
    client = ResourceManagementClient(credential, subscription_id)

    missing = []
    for resource in client.resources.list():
        tags = resource.tags or {}
        if required_tag not in tags:
            missing.append(resource.id)

    print(f"Azure-resources zonder '{required_tag}': {len(missing)}")
    if not apply:
        return

    for resource_id in missing:
        poller = client.tags.begin_update_at_scope(
            scope=resource_id,
            parameters={"operation": "Merge", "properties": {"tags": {required_tag: default_value}}},
        )
        poller.result()


if __name__ == "__main__":
    sub_id = os.environ["AZURE_SUBSCRIPTION_ID"]
    audit_azure_tags(sub_id, required_tag="CostCenter", default_value="unassigned", apply=False)
```

## Voorbeeld

```text output
$ python3 aws_tag_audit.py --tag CostCenter
Gevonden AWS-resources zonder tag 'CostCenter': 14
```

## Veelvoorkomende fouten

- **Paginatie vergeten**: Zonder `get_paginator()` retourneert AWS standaard maar een deel van de resources (vaak 50 of 100), waardoor je rapport onvolledig is zonder dat er een foutmelding optreedt.
- **Bestaande tags overschrijven in Azure**: Gebruik bij `begin_update_at_scope` altijd `operation: "Merge"`. De waarde `"Replace"` verwijdert alle andere tags op de resource.
- **Hardcoded credentials in scripts**: Sla nooit AWS-sleutels of Azure client secrets op in code. Gebruik IAM-rollen, `AWS_PROFILE` of `DefaultAzureCredential`.
- **Batchlimiet overschrijden bij AWS `tag_resources`**: Deze API accepteert maximaal 20 ARN's per aanroep; splits grotere lijsten altijd op in blokken van 20.

## Controle achteraf

Draai het script eerst in leesmodus (zonder `--apply`) en vergelijk het aantal gevonden resources na het toepassen:

```bash safe
python3 aws_tag_audit.py --tag CostCenter
```

Bij een succesvolle run moet het aantal resources zonder de verplichte tag uitkomen op `0`.
---
id: auto-py-fabric-ansible-runner-remote
title: Remote serverbeheer vanuit Python met Fabric en ansible-runner
category: automatisering
subcategory: Python
description: SSH-commando's, bestandsoverdracht en Ansible-playbooks programmatisch aansturen vanuit Python met Fabric en ansible-runner.
kind: procedure
platform: Python 3 / Linux
difficulty: gevorderd
tech: [Python, Fabric, Paramiko, ansible-runner, SSH]
tags: [Python, Fabric, ansible-runner, SSH, remote, serverbeheer, Ansible, automatisering, Paramiko, Linux]
wp: [P2-K1-W2, P2-K1-W1]
related: [python-systeembeheer, python-threadpoolexecutor-parallelle-checks-beheer, auto-py-structlog-json-logging, auto-py-typer-click-moderne-cli]
status: practice
errorcodes: []
source: Fabric & ansible-runner-documentatie | https://www.fabfile.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms moet een Python-applicatie (zoals een selfservice-portaal, webhook of CI-script) rechtstreeks acties uitvoeren op Linux-servers. Met `Fabric` voer je op een leesbare manier SSH-commando's en bestandsoverdrachten uit zonder `subprocess`-aanroepen naar `ssh`. Voor grotere, idempotente configuratiewijzigingen roep je met `ansible-runner` bestaande Ansible-playbooks aan met gestructureerde uitvoer en exitcodes.

## Kernonderdelen en opties

| Onderdeel | Bibliotheek | Wanneer kiezen? |
| --- | --- | --- |
| `fabric.Connection` | Fabric | Enkelvoudige SSH-sessies, statuschecks en SFTP-uploads |
| `fabric.ThreadingGroup` | Fabric | Gelijktijdig uitvoeren op meerdere hosts |
| `conn.run(..., warn=True)` | Fabric | Voorkomt directe uitzondering bij non-zero exitcode |
| `ansible_runner.run(...)` | ansible-runner | Idempotente configuratie en hergebruik van Ansible-roles |
| `result.status` / `result.stats` | ansible-runner | Programmatisch uitlezen of hosts `ok`, `changed` of `failed` zijn |

## Stappenplan en voorbeeldscript

Installeer Fabric en optioneel `ansible-runner` (plus `ansible-core` als je playbooks lokaal wilt starten):

```bash change
pip install "fabric>=3.2" "ansible-runner>=2.4"
```

### Voorbeeld 1: Status en schijfruimte ophalen via Fabric (`remote_health.py`)

```python safe
from fabric import ThreadingGroup

hosts = ["web01.intern.local", "web02.intern.local"]
connect_kwargs = {"key_filename": "/home/beheer/.ssh/id_ed25519"}

group = ThreadingGroup(*hosts, user="beheer", connect_kwargs=connect_kwargs)
results = group.run("uptime -p && df -h / --output=pcent | tail -n 1", hide=True, warn=True)

for conn, res in results.items():
    if res.ok:
        lijnen = [regel.strip() for regel in res.stdout.splitlines() if regel.strip()]
        print(f"[OK]   {conn.host:20} | {lijnen[0]} | Root-schijf: {lijnen[1]}")
    else:
        print(f"[FOUT] {conn.host:20} | Exitcode {res.exited}: {res.stderr.strip()}")
```

### Voorbeeld 2: Een Ansible-playbook uitvoeren via `ansible-runner` (`run_playbook.py`)

```python change
import ansible_runner


def execute_playbook(private_data_dir: str, playbook: str, limit: str) -> int:
    result = ansible_runner.run(
        private_data_dir=private_data_dir,
        playbook=playbook,
        limit=limit,
        extravars={"maintenance_mode": False},
        quiet=True,
    )
    print(f"Status: {result.status} (rc={result.rc})")
    print(f"Samenvatting: {result.stats}")
    return result.rc


if __name__ == "__main__":
    exit_code = execute_playbook(
        private_data_dir="/opt/automation/ansible_project",
        playbook="patch_nginx.yml",
        limit="webservers",
    )
    raise SystemExit(exit_code)
```

## Voorbeeld

```text output
$ python3 remote_health.py
[OK]   web01.intern.local   | up 14 days, 3 hours | Root-schijf: 42%
[OK]   web02.intern.local   | up 14 days, 3 hours | Root-schijf: 39%

$ python3 run_playbook.py
Status: successful (rc=0)
Samenvatting: {'ok': {'web01.intern.local': 4, 'web02.intern.local': 4}, 'changed': {'web01.intern.local': 1, 'web02.intern.local': 1}, 'failures': {}}
```

## Veelvoorkomende fouten

- **Onbekende SSH host-key blokkeert verbinding**: Paramiko (onder Fabric) weigert standaard hosts die niet in `~/.ssh/known_hosts` staan. Voeg vertrouwde hostkeys vooraf toe met `ssh-keyscan` in plaats van blindelings `AutoAddPolicy` te gebruiken.
- **Interactieve `sudo`-wachtwoordprompt hangt het script**: Gebruik op beheerservers gerichte `NOPASSWD`-regels in `/etc/sudoers.d/` voor specifieke commando's of werk met een `Responder` in Fabric wanneer interactieve invoer onvermijdelijk is.
- **Verkeerde mappenstructuur bij `ansible-runner`**: `ansible-runner` verwacht binnen `private_data_dir` standaard de submappen `project/` (voor playbooks) en `inventory/` (voor hosts). Zonder deze structuur kan het playbook niet gevonden worden.
- **Shell-injectie bij dynamische commando's**: Ontsnap variabelen die je in `conn.run()` plakt altijd met `shlex.quote(waarde)`.

## Controle achteraf

Test de SSH-sleutelverbinding eerst met een ongevaarlijke leesactie en controleer bij `ansible-runner` de artefactmap (`artifacts/<run-id>/stdout`) om de volledige Ansible-uitvoer na te kijken:

```bash safe
python3 remote_health.py
ls -la /opt/automation/ansible_project/artifacts/
```
---
id: auto-py-watchdog-mapmonitoring-events
title: Bestanden en mappen automatisch verwerken met Python watchdog
category: automatisering
subcategory: Python
description: Event-gestuurde mapmonitoring bouwen in Python met watchdog om binnenkomende bestanden direct en veilig te verwerken zonder polling.
kind: script
platform: Python 3
difficulty: gemiddeld
tech: [Python, watchdog, Linux, Windows]
tags: [Python, watchdog, Observer, inotify, mapmonitoring, events, bestandsverwerking, automatisering, FileSystemEventHandler, daemon]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-systeembeheer, auto-py-structlog-json-logging, auto-py-openpyxl-pandas-excel-rapportage, auto-py-pydantic-config-validatie]
status: practice
errorcodes: []
source: Watchdog-documentatie | https://python-watchdog.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Periodiek een map scannen met cron of `while True: time.sleep()` zorgt voor vertraging en onnodige schijf-I/O. Met `watchdog` reageert een Python-proces direct op besturingssysteem-events (`inotify` op Linux, `ReadDirectoryChangesW` op Windows, `FSEvents` op macOS) zodra bestanden worden aangemaakt, verplaatst of gewijzigd.

## Kernonderdelen en opties

| Onderdeel | Functie | Aandachtspunt |
| --- | --- | --- |
| `Observer` | Luistert naar native OS-bestandssysteemevents | Gebruik `PollingObserver` bij netwerkshares (NFS/SMB) |
| `FileSystemEventHandler` | Basisklasse met callbacks (`on_created`, `on_moved`) | Overschrijf alleen de benodigde events |
| `on_closed` (Linux) | Vuurt pas wanneer een schrijver het bestand sluit | Voorkomt lezen van half-geschreven bestanden op Linux |
| `recursive=True` | Monitort ook alle onderliggende submappen | Let op `fs.inotify.max_user_watches` bij grote boomstructuren |
| Atomische verplaatsing | Bestanden uploaden als `.tmp` en hernoemen naar `.csv` | Beste patroon tegen race conditions op elk OS |

## Stappenplan en voorbeeldscript

Installeer `watchdog`:

```bash change
pip install "watchdog>=4.0"
```

Onderstaand script (`inbox_watcher.py`) bewaakt een inkomende map, negeert tijdelijke `.tmp`-bestanden en verwerkt uitsluitend voltooide `.csv`-bestanden door ze na controle naar `processed/` te verplaatsen.

```python change
import shutil
import time
from pathlib import Path
from watchdog.events import FileSystemEvent, FileSystemEventHandler
from watchdog.observers import Observer


def wait_until_stable(path: Path, checks: int = 3, interval: float = 0.5) -> bool:
    """Wacht tot de bestandsgrootte niet meer verandert."""
    last_size = -1
    for _ in range(checks):
        if not path.exists():
            return False
        size = path.stat().st_size
        if size == last_size and size > 0:
            return True
        last_size = size
        time.sleep(interval)
    return path.exists()


class CsvInboxHandler(FileSystemEventHandler):
    def __init__(self, processed_dir: Path) -> None:
        self.processed_dir = processed_dir
        self.processed_dir.mkdir(parents=True, exist_ok=True)

    def _handle_path(self, raw_path: str) -> None:
        path = Path(raw_path)
        if path.suffix.lower() != ".csv" or path.name.startswith("."):
            return
        if not wait_until_stable(path):
            print(f"[WAARSCHUWING] Bestand verdwenen of leeg: {path.name}")
            return

        regels = len(path.read_text(encoding="utf-8").splitlines())
        doel = self.processed_dir / path.name
        shutil.move(str(path), str(doel))
        print(f"[VERWERKT] {path.name} ({regels} regels) -> {doel}")

    def on_created(self, event: FileSystemEvent) -> None:
        if not event.is_directory:
            self._handle_path(str(event.src_path))

    def on_moved(self, event: FileSystemEvent) -> None:
        if not event.is_directory:
            self._handle_path(str(event.dest_path))


def main() -> None:
    inbox = Path("/srv/dropzone/inbox")
    processed = Path("/srv/dropzone/processed")
    inbox.mkdir(parents=True, exist_ok=True)

    observer = Observer()
    observer.schedule(CsvInboxHandler(processed), str(inbox), recursive=False)
    observer.start()
    print(f"Mapmonitoring actief op {inbox} (Ctrl+C om te stoppen)...")
    try:
        while observer.is_alive():
            observer.join(timeout=1.0)
    except KeyboardInterrupt:
        observer.stop()
    observer.join()


if __name__ == "__main__":
    main()
```

## Voorbeeld

```text output
$ python3 inbox_watcher.py
Mapmonitoring actief op /srv/dropzone/inbox (Ctrl+C om te stoppen)...
[VERWERKT] export_20261209.csv (148 regels) -> /srv/dropzone/processed/export_20261209.csv
```

## Veelvoorkomende fouten

- **Bestand lezen terwijl het nog wordt geschreven**: `on_created` vuurt zodra het bestand wordt aangemaakt (0 bytes), niet wanneer de upload klaar is. Gebruik bij voorkeur het `.tmp`-naar-`.csv` hernoempatroon (`on_moved`) of een stabiliteitscontrole.
- **Geen events op SMB- of NFS-netwerkshares**: Native `inotify` ontvangt geen wijzigingen van externe clients op een netwerkshare. Gebruik in dat geval `from watchdog.observers.polling import PollingObserver`.
- **Inotify-limiet bereikt op Linux**: Bij `recursive=True` op mappen met duizenden submappen treedt `OSError: [Errno 28] inotify watch limit reached` op. Verhoog dan `fs.inotify.max_user_watches` via `sysctl`.
- **Langdurige verwerking in de event-callback**: Zware taken direct in `on_created` blokkeren de event-thread. Zet bestandsnamen bij hoge volumes in een `queue.Queue` en verwerk ze met worker-threads.

## Controle achteraf

Test de watcher door een tijdelijk bestand atomisch in de inbox te plaatsen en controleer of het verplaatst is naar `processed/`:

```bash safe
printf "host,status\nweb01,ok\n" > /srv/dropzone/inbox/test.tmp
mv /srv/dropzone/inbox/test.tmp /srv/dropzone/inbox/test.csv
ls -la /srv/dropzone/processed/test.csv
```
---
id: auto-py-openpyxl-pandas-excel-rapportage
title: Geautomatiseerde Excel- en CSV-rapportages bouwen met openpyxl en pandas
category: automatisering
subcategory: Python
description: Gestructureerde CSV-exports aggregeren en omzetten naar opgemaakte Excel-rapportages met automatische kolombreedtes en voorwaardelijke opmaak via pandas en openpyxl.
kind: script
platform: Python 3
difficulty: gemiddeld
tech: [Python, openpyxl, pandas, Excel, CSV]
tags: [Python, openpyxl, pandas, Excel, xlsx, CSV, rapportage, automatisering, opmaak, beheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-csv-json-yaml-configuratiebestanden, auto-py-boto3-azure-sdk-cloudbeheer, auto-py-watchdog-mapmonitoring-events, python-systeembeheer]
status: practice
errorcodes: []
source: OpenPyXL-documentatie | https://openpyxl.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Management, security-officers en auditors vragen vaak om maandelijkse overzichten (zoals patchstatus, licentiegebruik of cloudkosten) in Excel-formaat. Met `pandas` of de standaard `csv`-module aggregeer en filter je ruwe exportbestanden, waarna `openpyxl` zorgt voor meerdere tabbladen, vaste kopregels, autofilters en leesbare kolombreedtes.

## Kernonderdelen en opties

| Onderdeel | Bibliotheek | Doel in rapportage |
| --- | --- | --- |
| `pd.read_csv()` / `groupby()` | pandas | Snel filteren, groeperen en samenvatten van grote datasets |
| `pd.ExcelWriter(..., engine="openpyxl")` | pandas + openpyxl | Schrijft meerdere DataFrames naar afzonderlijke tabbladen |
| `ws.freeze_panes = "A2"` | openpyxl | Zet de kopregel vast tijdens het scrollen |
| `ws.auto_filter.ref = ws.dimensions` | openpyxl | Voegt direct een Excel-autofilter toe op de volledige tabel |
| `Font` / `PatternFill` | openpyxl.styles | Markeert kopregels of afwijkende statuswaarden visueel |

## Stappenplan en voorbeeldscript

Installeer `pandas` en `openpyxl`:

```bash change
pip install "pandas>=2.2" "openpyxl>=3.1"
```

Onderstaand script (`build_patch_report.py`) leest een CSV met serverstatussen, maakt een samenvatting per omgeving en genereert een opgemaakt Excel-bestand `patch_rapport.xlsx`.

```python change
from pathlib import Path
import pandas as pd
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter


def style_worksheet(ws) -> None:
    header_fill = PatternFill(start_color="1F4E78", end_color="1F4E78", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)
    warn_fill = PatternFill(start_color="FCE4D6", end_color="FCE4D6", fill_type="solid")

    for cell in ws[1]:
        cell.fill = header_fill
        cell.font = header_font

    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions

    for row in ws.iter_rows(min_row=2):
        for cell in row:
            if str(cell.value).upper() == "ACTIE VEREIST":
                cell.fill = warn_fill

    for col_idx, column_cells in enumerate(ws.columns, start=1):
        max_len = max(len(str(c.value or "")) for c in column_cells)
        ws.column_dimensions[get_column_letter(col_idx)].width = min(max_len + 4, 50)


def generate_report(input_csv: Path, output_xlsx: Path) -> None:
    df = pd.read_csv(input_csv)
    df["status"] = df["pending_updates"].apply(lambda n: "ACTIE VEREIST" if n > 0 else "OK")

    summary = (
        df.groupby("environment", as_index=False)
        .agg(servers=("hostname", "count"), openstaande_updates=("pending_updates", "sum"))
    )

    with pd.ExcelWriter(output_xlsx, engine="openpyxl") as writer:
        summary.to_excel(writer, sheet_name="Samenvatting", index=False)
        df.to_excel(writer, sheet_name="Details", index=False)

        for sheet_name in ("Samenvatting", "Details"):
            style_worksheet(writer.sheets[sheet_name])

    print(f"Rapport gegenereerd: {output_xlsx} ({len(df)} servers)")


if __name__ == "__main__":
    generate_report(Path("servers.csv"), Path("patch_rapport.xlsx"))
```

## Voorbeeld

Invoerbestand `servers.csv`:

```text output
hostname,environment,pending_updates
web01.intern.local,Productie,0
db01.intern.local,Productie,4
app01.intern.local,Acceptatie,2
```

Uitvoer van het script:

```text output
$ python3 build_patch_report.py
Rapport gegenereerd: patch_rapport.xlsx (3 servers)
```

## Veelvoorkomende fouten

- **Excel-formule-injectie (CSV/XLSX injection)**: Als een extern veld begint met `=`, `+`, `-` of `@`, kan Excel dit als formule uitvoeren. Prefix onbetrouwbare tekstvelden met een apostrof (`'`) of filter ze vooraf.
- **Voorloopnullen verdwijnen bij inlezen**: Asset-nummers of kostenplaatsen zoals `00412` worden door `pandas` standaard als integer `412` gelezen. Geef `dtype={"asset_id": str}` mee aan `pd.read_csv()`.
- **Geheugenproblemen bij zeer grote exports**: Voor honderdduizenden rijen verbruikt standaard `openpyxl` veel RAM. Gebruik dan `Workbook(write_only=True)` voor streaming zonder volledige celopmaak in geheugen.
- **Nederlandse puntkomma-CSV's**: Exports uit Nederlandstalige Excel gebruiken `;` als scheidingsteken. Geef dan `sep=";"` en `encoding="utf-8-sig"` mee aan `pd.read_csv()`.

## Controle achteraf

Controleer programmatisch of het gegenereerde `.xlsx`-bestand valide is, de juiste tabbladen bevat en het verwachte aantal rijen heeft:

```bash safe
python3 -c "import openpyxl; wb=openpyxl.load_workbook('patch_rapport.xlsx'); print(wb.sheetnames, wb['Details'].max_row)"
```
---
id: auto-py-tenacity-retries-backoff
title: Betrouwbare retries met jitter en exponentiële backoff met tenacity
category: automatisering
subcategory: Python
description: Tijdelijke netwerk- en API-storingen gecontroleerd opvangen in Python met tenacity, exponentiële backoff, willekeurige jitter en gerichte retry-condities.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, tenacity, httpx, REST API]
tags: [Python, tenacity, retry, backoff, jitter, veerkracht, API, timeouts, foutafhandeling, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-http-retries-timeouts, auto-py-httpx-asyncio-parallelle-apis, auto-py-structlog-json-logging, python-pytest-beheerscripts-testen]
status: practice
errorcodes: []
source: Tenacity-documentatie | https://tenacity.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In netwerk- en cloudautomatisering treden geregeld korte, tijdelijke fouten op: een API geeft HTTP `429 Too Many Requests`, een loadbalancer reset een verbinding of een DNS-lookup vertraagt kort. Zonder retries faalt je hele pipeline; met een naïeve vaste wachttijd veroorzaak je een *thundering herd*. Met `tenacity` voeg je declaratief retries toe met exponentiële backoff en jitter, uitsluitend voor tijdelijke fouten.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktijkadvies |
| --- | --- | --- |
| `@retry(...)` | Decorator rond functies die opnieuw geprobeerd mogen worden | Alleen gebruiken op idempotente acties (zoals `GET`, `PUT`) |
| `stop_after_attempt(n)` | Stopt na maximaal `n` pogingen | Meestal `3` tot `5` pogingen |
| `wait_random_exponential(...)` | Exponentiële backoff met willekeurige jitter | Voorkomt gesynchroniseerde piekbelasting |
| `retry_if_exception_type(...)` | Herhaalt alleen bij specifieke tijdelijke uitzonderingen | Herhaal nooit op HTTP `400`, `401`, `403` of `404` |
| `before_sleep_log(...)` | Logt elke wachtpauze en oorzaak | Maakt vertragingen direct zichtbaar in monitoring |
| `reraise=True` | Gooit de oorspronkelijke uitzondering door na falen | Voorkomt onduidelijke `RetryError`-wrappers |

## Stappenplan en voorbeeldscript

Installeer `tenacity` en `httpx`:

```bash change
pip install "tenacity>=8.3" "httpx>=0.27"
```

Onderstaand script (`resilient_api.py`) definieert een eigen `TransientAPIError` zodat alleen netwerkfouten, HTTP `429` en `5xx`-statuscodes opnieuw worden geprobeerd.

```python safe
import logging
import os
import httpx
from tenacity import (
    before_sleep_log,
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_random_exponential,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("api_client")


class TransientAPIError(Exception):
    """Tijdelijke fout die veilig opnieuw geprobeerd mag worden."""


@retry(
    stop=stop_after_attempt(4),
    wait=wait_random_exponential(multiplier=1, min=1, max=15),
    retry=retry_if_exception_type((httpx.TransportError, TransientAPIError)),
    before_sleep=before_sleep_log(logger, logging.WARNING),
    reraise=True,
)
def fetch_inventory(url: str) -> dict:
    headers = {"Authorization": f"Bearer {os.environ.get('API_TOKEN', '')}"}
    with httpx.Client(timeout=5.0) as client:
        response = client.get(url, headers=headers)

    if response.status_code in (429, 500, 502, 503, 504):
        raise TransientAPIError(f"Tijdelijke HTTP-status {response.status_code}")

    # Permanente fouten zoals 401/403/404 direct laten falen zonder retry
    response.raise_for_status()
    return response.json()


if __name__ == "__main__":
    data = fetch_inventory("https://cmdb.intern.local/api/v1/assets")
    print(f"Aantal ontvangen assets: {len(data.get('items', []))}")
```

## Voorbeeld

```text output
2026-12-09 21:40:01,112 WARNING Retrying __main__.fetch_inventory in 1.42 seconds as it raised TransientAPIError: Tijdelijke HTTP-status 503.
2026-12-09 21:40:02,689 WARNING Retrying __main__.fetch_inventory in 2.87 seconds as it raised TransientAPIError: Tijdelijke HTTP-status 503.
Aantal ontvangen assets: 42
```

## Veelvoorkomende fouten

- **Retries op niet-idempotente `POST`-aanroepen**: Als een `POST /orders` of `POST /tickets` wél aankomt maar de verbinding wegvalt vóór het antwoord, maakt een retry een dubbele resource aan. Gebruik dan eerst een `Idempotency-Key`-header.
- **Permanente fouten zoals `401 Unauthorized` herhalen**: Dit vertraagt je script onnodig en kan bij een foutief wachtwoord of token zelfs leiden tot account-lockout. Filter altijd expliciet op tijdelijke statuscodes.
- **Geen jitter gebruiken**: Met vaste `wait_exponential()` proberen honderd parallelle workers exact op dezelfde seconde opnieuw, waardoor de doelserver opnieuw omvalt.
- **Trage unit-tests door echte wachttijden**: In `pytest` kun je de wachttijd van een tenacity-functie uitschakelen via `fetch_inventory.retry.sleep = lambda _: None` zodat tests in milliseconden draaien.

## Controle achteraf

Test de retry-logica met een mock-endpoint of een lokaal testscript dat twee keer HTTP `503` teruggeeft en daarna `200`, en verifieer dat `401` direct zonder tweede poging afbreekt:

```bash safe
python3 -c "import resilient_api; print(resilient_api.fetch_inventory.retry.statistics)"
```
---
id: auto-py-structlog-json-logging
title: Machine-leesbare JSON-logging met contextvelden opzetten met structlog
category: automatisering
subcategory: Python
description: Gestructureerde JSON-logs met vaste contextvelden en automatische redactie van gevoelige data inrichten in Python-scripts met structlog.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, structlog, JSON, SIEM]
tags: [Python, structlog, logging, JSON, observability, contextvars, SIEM, redactie, monitoring, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [python-logging-rotatie-en-redactie, auto-py-tenacity-retries-backoff, auto-py-boto3-azure-sdk-cloudbeheer, auto-py-fabric-ansible-runner-remote]
status: practice
errorcodes: []
source: structlog-documentatie | https://www.structlog.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Platte tekstlogs zoals `2026-12-09 ERROR Fout op server web01` zijn lastig betrouwbaar te doorzoeken in Grafana Loki, Elastic of Azure Monitor. Met `structlog` schrijf je consistente JSON-regels waarin elk attribuut (`host`, `run_id`, `duration_ms`) een eigen veld krijgt. Op een interactieve terminal schakelt `structlog` desgewenst automatisch over naar gekleurde, mensvriendelijke weergave.

## Kernonderdelen en opties

| Onderdeel | Functie | Voordeel in beheer |
| --- | --- | --- |
| `structlog.configure(...)` | Definieert de verwerkingsketen (processors) | Eén centrale plek voor tijdstempels, redactie en opmaak |
| `TimeStamper(fmt="iso", utc=True)` | Voegt UTC ISO-8601 tijdstempel toe | Voorkomt tijdzonefouten tussen servers |
| `merge_contextvars` | Voegt gebonden contextvelden toe aan elke logregel | Correleer alle acties met één `run_id` of `ticket_id` |
| `JSONRenderer()` | Serialiseert logevents naar valide JSON | Direct doorzoekbaar in SIEM en log-aggregators |
| `ConsoleRenderer()` | Gekleurde uitvoer wanneer `sys.stderr.isatty()` waar is | Prettig tijdens lokaal ontwikkelen en debuggen |

## Stappenplan en voorbeeldscript

Installeer `structlog`:

```bash change
pip install "structlog>=24.1"
```

Maak een herbruikbare logging-module `logging_setup.py` met automatische redactie van sleutelwoorden zoals `password` en `token`.

```python safe
import sys
import uuid
import structlog

SENSITIVE_KEYS = {"password", "token", "secret", "api_key", "authorization"}


def redact_sensitive(_, __, event_dict: dict) -> dict:
    for key in list(event_dict.keys()):
        if any(term in key.lower() for term in SENSITIVE_KEYS):
            event_dict[key] = "***REDACTED***"
    return event_dict


def configure_logging(force_json: bool = False) -> None:
    use_json = force_json or not sys.stderr.isatty()
    renderer = structlog.processors.JSONRenderer() if use_json else structlog.dev.ConsoleRenderer()

    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso", utc=True),
            redact_sensitive,
            structlog.processors.format_exc_info,
            renderer,
        ],
        logger_factory=structlog.PrintLoggerFactory(file=sys.stderr),
        cache_logger_on_first_use=True,
    )


if __name__ == "__main__":
    configure_logging(force_json=True)
    log = structlog.get_logger()

    structlog.contextvars.clear_contextvars()
    structlog.contextvars.bind_contextvars(run_id=str(uuid.uuid4())[:8], job="cert_audit")

    log.info("controle_gestart", host="web01.intern.local", api_token="<API_TOKEN>")
    log.warning("certificaat_verloopt_bijna", host="web01.intern.local", days_left=12)
```

## Voorbeeld

```text output
{"run_id": "a9c4e12f", "job": "cert_audit", "host": "web01.intern.local", "api_token": "***REDACTED***", "event": "controle_gestart", "level": "info", "timestamp": "2026-12-09T21:45:00.128401Z"}
{"run_id": "a9c4e12f", "job": "cert_audit", "host": "web01.intern.local", "days_left": 12, "event": "certificaat_verloopt_bijna", "level": "warning", "timestamp": "2026-12-09T21:45:00.129014Z"}
```

## Veelvoorkomende fouten

- **Logs naar stdout schrijven terwijl stdout ook data levert**: Als een script JSON-resultaten naar stdout schrijft én logs naar stdout stuurt, breekt elke vervolgstap (`| jq`). Stuur logs via `PrintLoggerFactory(file=sys.stderr)` altijd naar `stderr`.
- **Contextvars niet opschonen tussen taken**: In langlopende workers of async-taken blijven gebonden velden uit een vorige taak hangen als je `clear_contextvars()` vergeet.
- **Dynamische tekst in het `event`-veld plakken**: Schrijf `log.info("backup_voltooid", host=host, bytes=size)` in plaats van `log.info(f"Backup op {host} voltooid")`, zodat dashboards kunnen groeperen op `event`.
- **Niet-serialiseerbare objecten loggen**: Een `Path`- of `datetime`-object zonder converter kan `TypeError` geven bij `JSONRenderer`. Geef `JSONRenderer(default=str)` mee als vangnet.

## Controle achteraf

Valideer dat elke uitvoerregel geldige JSON is en dat gevoelige velden gemaskeerd zijn:

```bash safe
python3 logging_setup.py 2>&1 | python3 -m json.tool --json-lines
```
---
id: auto-py-pre-commit-ruff-mypy-pipeline
title: Kwaliteitsborging voor Python-automatisering met ruff, mypy, pytest en pre-commit
category: automatisering
subcategory: Python
description: Automatische linting, formatting, statische typecontrole en unit-tests afdwingen op Python-beheerscripts via ruff, mypy, pytest en pre-commit.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, Ruff, mypy, pytest, pre-commit]
tags: [Python, ruff, mypy, pytest, pre-commit, linting, CI/CD, kwaliteitsborging, typechecking, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-code-stijl-pep8-ruff-flake8, python-pytest-beheerscripts-testen, python-type-hints-basis-beheerscripts, python-beheertool-packagen-pyproject-pipx]
status: practice
errorcodes: []
source: Ruff & pre-commit-documentatie | https://docs.astral.sh/ruff/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerscripts groeien vaak uit tot bedrijfskritische tools die door meerdere engineers worden onderhouden. Door `ruff` (snelle linter en formatter), `mypy` (statische typecontrole) en `pytest` (geautomatiseerde tests) te bundelen in `pyproject.toml` en `pre-commit`, vang je syntaxfouten, typefouten, ongebruikte imports en gelekte geheimen al vóór een Git-commit of pull request af.

## Kernonderdelen en opties

| Tool | Taak in de pipeline | Vervangt / vult aan |
| --- | --- | --- |
| `ruff check` | Controleert stijl, bugs, security-patronen (`S`) en imports (`I`) | Vervangt Flake8, isort en veel Pylint-regels |
| `ruff format` | Formatteert code deterministisch | Compatibel met Black, maar aanzienlijk sneller |
| `mypy` | Controleert type-hints zonder code uit te voeren | Vangt `None`-fouten en verkeerde argumenttypes af |
| `pytest` | Draait unit-tests met mocks voor API's en bestandssysteem | Verifieert logica zonder productie te raken |
| `pre-commit` | Draait hooks automatisch bij `git commit` en in CI | Garandeert identieke controles lokaal en in CI/CD |

## Stappenplan en voorbeeldscript

Installeer de ontwikkeltools in je virtuele omgeving:

```bash change
pip install "ruff>=0.6" "mypy>=1.11" "pytest>=8.2" "pre-commit>=3.8"
```

### Stap 1: Centrale configuratie in `pyproject.toml`

```toml
[tool.ruff]
line-length = 100
target-version = "py311"

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "S"]
ignore = ["S101"]

[tool.mypy]
python_version = "3.11"
warn_return_any = true
warn_unused_configs = true
disallow_untyped_defs = true

[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = "-ra -q"
```

### Stap 2: Lokale Git-hooks in `.pre-commit-config.yaml`

```yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.6.0
    hooks:
      - id: check-yaml
      - id: end-of-file-fixer
      - id: trailing-whitespace
      - id: detect-private-key

  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.6.4
    hooks:
      - id: ruff
        args: [--fix]
      - id: ruff-format

  - repo: https://github.com/pre-commit/mirrors-mypy
    rev: v1.11.2
    hooks:
      - id: mypy
        additional_dependencies: ["types-PyYAML"]
```

Activeer de hooks in de repository en draai een volledige controle:

```bash change
pre-commit install
pre-commit run --all-files
```

## Voorbeeld

```text output
$ pre-commit run --all-files
check yaml...............................................................Passed
fix end of files.........................................................Passed
trim trailing whitespace.................................................Passed
detect private key.......................................................Passed
ruff.....................................................................Passed
ruff-format..............................................................Passed
mypy.....................................................................Passed

$ pytest
....                                                                     [100%]
4 passed in 0.18s
```

## Veelvoorkomende fouten

- **Ontbrekende type-stubs bij `mypy`**: Bibliotheken zoals `PyYAML` of `requests` vereisen aparte stub-pakketten (`types-PyYAML`, `types-requests`) onder `additional_dependencies` in `.pre-commit-config.yaml`.
- **Ruff-beveiligingsregel `S101` blokkeert `pytest`**: Regel `S101` waarschuwt tegen `assert` in productiecode, maar `pytest` gebruikt `assert` juist voor testen. Negeer `S101` in `pyproject.toml` of schakel deze uit via `[tool.ruff.lint.per-file-ignores]` voor `"tests/*.py"`.
- **Hooks overslaan zonder CI-vangnet**: Een ontwikkelaar kan lokaal `git commit --no-verify` gebruiken. Draai daarom exact dezelfde `ruff`, `mypy` en `pytest` commando's altijd als verplichte check in GitHub Actions of GitLab CI.
- **Versieverschillen tussen lokaal en CI**: Pin versies in `requirements-dev.txt` (of `pyproject.toml`) en `.pre-commit-config.yaml` zodat een update niet onverwacht alle pull requests blokkeert.

## Controle achteraf

Voer de volledige kwaliteitscontrole achter elkaar uit om te verifiëren dat alle stappen met exitcode `0` slagen:

```bash safe
ruff check . && ruff format --check . && mypy . && pytest
```
