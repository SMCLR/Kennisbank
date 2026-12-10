---
id: auto-arch-cli-ontwerp-conventies-exitcodes
title: Beheer-CLI's ontwerpen met flags, --json, --quiet en POSIX-exitcodes
category: automatisering
subcategory: Python
description: Gebruiksvriendelijke en scriptbare beheer-CLI's bouwen met voorspelbare flags, gescheiden stdout/stderr, --json, --quiet en consistente POSIX-exitcodes.
kind: procedure
platform: Platformonafhankelijk / Python 3
difficulty: gemiddeld
tech: [Python, CLI, POSIX, JSON]
tags: [CLI, argparse, exitcodes, POSIX, stdout, stderr, json, quiet, scriptarchitectuur, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [exitcodes-foutafhandeling, auto-arch-structured-logging-correlatie-scripts, auto-arch-overdraagbare-scripts-documentatie, veilig-scripten-checklist-idempotentie]
status: practice
errorcodes: []
source: Command Line Interface Guidelines | https://clig.dev/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een beheerscript dat vandaag interactief wordt gedraaid, wordt morgen vaak opgenomen in een CI/CD-pipeline, cronjob of ander script. Wanneer uitvoer, foutmeldingen en exitcodes niet voorspelbaar zijn, breken ketens stilzwijgend of vereisen ze fragiele tekstparsing. Door vaste CLI-conventies toe te passen maak je tools direct geschikt voor zowel mensen als machines.

## Kernonderdelen en opties

| Onderdeel | Conventie | Praktisch effect |
| --- | --- | --- |
| `stdout` vs. `stderr` | Data naar `stdout`, logs en fouten naar `stderr` | Uitvoer blijft schoon bij piping naar `jq` of `grep` |
| `--json` | Machine-leesbare uitvoer op `stdout` | Geen fragiele `awk`/`cut`-parsing nodig in pipelines |
| `--quiet` / `-q` | Onderdrukt voortgangs- en statusmeldingen | Alleen resultaat of foutmelding in cron- en CI-logs |
| `--dry-run` / `-n` | Toont geplande wijzigingen zonder uit te voeren | Veilige voorcontrole vóór productieaanpassingen |
| Exitcode `0` | Succesvol uitgevoerd | Pipeline of aanroepend script gaat door |
| Exitcode `1` | Algemene runtime- of verwerkingsfout | Signaleert een onverwachte storing tijdens uitvoering |
| Exitcode `2` | Ongeldige aanroep, flag of invoerparameter | Onderscheidt gebruikersfouten van systeemstoringen |
| `stdin` (`-`) | Leest invoer via pijplijn als bestandsnaam `-` is | Maakt compositie met andere UNIX-tools mogelijk |

## Stappenplan en voorbeeldscript

Gebruik een standaard argumentparser zoals `argparse` in Python, scheid datastromen strikt en vertaal foutklassen naar vaste POSIX-exitcodes.

```python safe
#!/usr/bin/env python3
"""Voorbeeld van een voorspelbare beheer-CLI met --json, --quiet en POSIX-exitcodes."""
import argparse
import json
import sys
from pathlib import Path


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="cfg-check",
        description="Controleer configuratiebestanden op verplichte sleutels.",
    )
    parser.add_argument(
        "target",
        help="Pad naar JSON-configuratiebestand of '-' voor stdin.",
    )
    parser.add_argument("--json", action="store_true", help="Geef resultaat als JSON op stdout.")
    parser.add_argument("-q", "--quiet", action="store_true", help="Onderdruk informatieve meldingen op stderr.")
    return parser.parse_args(argv)


def log_info(message: str, quiet: bool) -> None:
    if not quiet:
        print(f"INFO: {message}", file=sys.stderr)


def load_config(target: str) -> dict:
    raw = sys.stdin.read() if target == "-" else Path(target).read_text(encoding="utf-8")
    data = json.loads(raw)
    if not isinstance(data, dict):
        raise ValueError("Configuratie moet een JSON-object zijn.")
    return data


def main(argv: list[str]) -> int:
    args = parse_args(argv)
    try:
        log_info(f"Configuratie inlezen uit {args.target}", args.quiet)
        config = load_config(args.target)
    except FileNotFoundError:
        print(f"FOUT: Bestand niet gevonden: {args.target}", file=sys.stderr)
        return 2
    except (json.JSONDecodeError, ValueError) as exc:
        print(f"FOUT: Ongeldige configuratie: {exc}", file=sys.stderr)
        return 2
    except OSError as exc:
        print(f"FOUT: Leesfout op systeem: {exc}", file=sys.stderr)
        return 1

    required = ["environment", "log_level"]
    missing = [key for key in required if key not in config]
    result = {"target": args.target, "valid": len(missing) == 0, "missing_keys": missing}

    if args.json:
        print(json.dumps(result, ensure_ascii=False))
    elif not args.quiet:
        status = "OK" if result["valid"] else f"ONTBREKEND: {', '.join(missing)}"
        print(f"{args.target}: {status}")

    return 0 if result["valid"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
```

## Voorbeeld

```text output
$ echo '{"environment":"prod","log_level":"info"}' | python3 cfg_check.py - --json --quiet
{"target": "-", "valid": true, "missing_keys": []}
$ echo $?
0

$ python3 cfg_check.py /pad/bestaat-niet.json --json
INFO: Configuratie inlezen uit /pad/bestaat-niet.json
FOUT: Bestand niet gevonden: /pad/bestaat-niet.json
$ echo $?
2
```

## Veelvoorkomende fouten

- **Statusregels naar `stdout` schrijven bij `--json`**: Een enkele `print("Bezig...")` op `stdout` maakt de volledige JSON-uitvoer ongeldig voor `jq` of `ConvertFrom-Json`. Schrijf voortgang altijd naar `stderr`.
- **Altijd exitcode `0` teruggeven bij fouten**: Een script dat fouten afvangt en daarna normaal eindigt, laat CI-jobs onterecht groen kleuren. Geef expliciet een code ongelijk aan `0` terug via `sys.exit()`.
- **Interactieve prompts zonder non-interactieve fallback**: Wachten op `input()` hangt in cronjobs of pipelines. Detecteer `sys.stdin.isatty()` of vereis een expliciete flag zoals `--yes`.
- **Kleurcodes afdrukken in pipes**: ANSI-kleurcodes vervuilen logbestanden en parsers. Gebruik alleen kleuren als `sys.stdout.isatty()` waar is en respecteer de omgevingsvariabele `NO_COLOR`.

## Controle achteraf

Test de CLI in zowel een succes- als foutscenario en controleer expliciet de scheiding tussen `stdout`, `stderr` en exitcodes.

```bash safe
echo '{"environment":"prod","log_level":"warning"}' | python3 cfg_check.py - --json 2>/dev/null | jq -e '.valid == true'
echo "Exitcode: $?"
python3 cfg_check.py --help >/dev/null && echo "Help-uitvoer aanwezig"
```
---
id: auto-arch-structured-logging-correlatie-scripts
title: Gestructureerde logging (JSONL) en correlatie-ID's in automatiseringsketens
category: automatisering
subcategory: Python
description: Automatiseringsscripts en ketens doorzoekbaar en traceerbaar maken met JSON Lines-logging en een gedeelde correlatie-ID over deelstappen heen.
kind: procedure
platform: Platformonafhankelijk / Python 3 / Bash
difficulty: gemiddeld
tech: [Python, Bash, JSONL, Logging]
tags: [logging, JSONL, correlatie-id, observability, tracing, structured-logging, automatisering, debugging]
wp: [P2-K1-W2, B1-K3-W2]
related: [python-logging-rotatie-en-redactie, auto-arch-cli-ontwerp-conventies-exitcodes, auto-arch-secret-scanners-redaction-logs, exitcodes-foutafhandeling]
status: practice
errorcodes: []
source: Python Logging Documentation | https://docs.python.org/3/library/logging.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een hoofdscript meerdere subscripten, API-aanroepen en remote taken aanstuurt, wordt platte tekstlogging snel onleesbaar. Met JSON Lines (JSONL: één JSON-object per regel) en een gedeelde `correlation_id` koppel je elke logregel in de hele keten aan dezelfde run en filter je binnen seconden met `jq`, Loki, Elastic of Splunk.

## Kernonderdelen en opties

| Veld / Concept | Voorbeeldwaarde | Doel |
| --- | --- | --- |
| `timestamp` | `2026-12-09T21:15:02Z` | UTC-tijdstempel in ISO-8601 voor eenduidige sortering |
| `level` | `INFO`, `WARNING`, `ERROR` | Ernstniveau voor filtering en alerting |
| `correlation_id` | `run-7c9e6679-7425-40de` | Koppelt hoofdscript en alle kindprocessen aan één run |
| `component` | `sync-users` | Identificeert het script of de deeltaak |
| `event` | `user_updated` | Vaste machine-leesbare gebeurtenisnaam |
| `duration_ms` | `142` | Meet doorlooptijd van trage stappen |
| `CORRELATION_ID` (env) | Doorgegeven via omgeving | Propagatie van parent-script naar child-scripts |

## Stappenplan en voorbeeldscript

Genereer in het startscript een `CORRELATION_ID` als deze nog niet bestaat, geef hem via de procesomgeving door aan subscripts en schrijf alle logregels als geldige JSON-objecten naar `stderr` of een logbestand.

```python safe
#!/usr/bin/env python3
"""Gestructureerde JSONL-logger met automatische correlatie-ID propagatie."""
import json
import os
import subprocess
import sys
import time
import uuid
from datetime import datetime, timezone


def get_correlation_id() -> str:
    cid = os.environ.get("CORRELATION_ID")
    if not cid:
        cid = f"run-{uuid.uuid4()}"
        os.environ["CORRELATION_ID"] = cid
    return cid


def log_event(level: str, component: str, event: str, **fields: object) -> None:
    record = {
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "level": level,
        "correlation_id": get_correlation_id(),
        "component": component,
        "event": event,
        **fields,
    }
    print(json.dumps(record, ensure_ascii=False), file=sys.stderr, flush=True)


def run_step(step_name: str, command: list[str]) -> int:
    start = time.monotonic()
    log_event("INFO", "orchestrator", "step_started", step=step_name)
    proc = subprocess.run(command, env=os.environ.copy(), check=False)
    elapsed_ms = int((time.monotonic() - start) * 1000)
    level = "INFO" if proc.returncode == 0 else "ERROR"
    log_event(
        level,
        "orchestrator",
        "step_finished",
        step=step_name,
        exit_code=proc.returncode,
        duration_ms=elapsed_ms,
    )
    return proc.returncode


if __name__ == "__main__":
    code = run_step("validate_inventory", ["bash", "./scripts/check_inventory.sh"])
    sys.exit(code)
```

In het aangeroepen Bash-subscript gebruik je dezelfde omgevingsvariabele zodat beide lagen exact dezelfde `correlation_id` loggen.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

CORRELATION_ID="${CORRELATION_ID:-run-manual}"

log_json() {
  local level="$1"
  local event="$2"
  local detail="$3"
  jq -cn \
    --arg ts "$(date -u +"%Y-%m-%dT%H:%M:%SZ")" \
    --arg lvl "$level" \
    --arg cid "$CORRELATION_ID" \
    --arg ev "$event" \
    --arg msg "$detail" \
    '{timestamp:$ts, level:$lvl, correlation_id:$cid, component:"check_inventory", event:$ev, detail:$msg}' >&2
}

log_json "INFO" "inventory_checked" "12 hosts gecontroleerd"
```

## Voorbeeld

```text output
{"timestamp":"2026-12-09T21:15:02Z","level":"INFO","correlation_id":"run-7c9e6679-7425-40de-944b-e07fc1f90ae7","component":"orchestrator","event":"step_started","step":"validate_inventory"}
{"timestamp":"2026-12-09T21:15:02Z","level":"INFO","correlation_id":"run-7c9e6679-7425-40de-944b-e07fc1f90ae7","component":"check_inventory","event":"inventory_checked","detail":"12 hosts gecontroleerd"}
{"timestamp":"2026-12-09T21:15:02Z","level":"INFO","correlation_id":"run-7c9e6679-7425-40de-944b-e07fc1f90ae7","component":"orchestrator","event":"step_finished","step":"validate_inventory","exit_code":0,"duration_ms":38}
```

## Veelvoorkomende fouten

- **JSON handmatig opbouwen met stringconcatenatie in Bash**: Aanhalingstekens of newlines in foutmeldingen breken de JSON-syntax. Gebruik altijd `jq -cn --arg` of Python `json.dumps()`.
- **Lokale tijdzone in logs gebruiken**: Zomertijdwissels en servers in verschillende tijdzones maken tijdlijnen onbetrouwbaar. Log altijd in UTC (`Z`).
- **Correlatie-ID overschrijven in subscripts**: Een subscript moet `CORRELATION_ID` alleen aanmaken als de variabele leeg is, anders verbreek je de keten.
- **Gevoelige velden blind meesturen in `**fields`**: Volledige headers of configuratieobjecten kunnen tokens bevatten; filter of redigeer gevoelige sleutels vóór serialisatie.

## Controle achteraf

Valideer dat elke regel in het logbestand geldige JSON is en dat alle stappen dezelfde `correlation_id` delen.

```bash safe
jq -e 'has("timestamp") and has("correlation_id") and has("event")' /var/log/beheer/orchestrator.jsonl >/dev/null
jq -r '.correlation_id' /var/log/beheer/orchestrator.jsonl | sort -u
```
---
id: auto-arch-circuit-breaker-blast-radius
title: Blast radius beperken met circuit breakers en --max-changes
category: automatisering
subcategory: Python
description: Grootschalige schade door foutieve bulk-scripts voorkomen met een maximale wijzigingslimiet (--max-changes), foutdrempels en een automatische circuit breaker.
kind: procedure
platform: Platformonafhankelijk / Python 3
difficulty: gevorderd
tech: [Python, DevOps, Safety, Automation]
tags: [blast-radius, circuit-breaker, max-changes, bulk-scripts, safety, dry-run, automatisering, betrouwbaarheid]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-arch-canary-rollout-beheerscripts, veilig-scripten-checklist-idempotentie, idempotentie-voorbeelden-voor-en-na-scripts, auto-arch-state-files-atomair-checkpointing]
status: practice
errorcodes: []
source: Google SRE Book - Addressing Cascading Failures | https://sre.google/sre-book/addressing-cascading-failures/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een kleine fout in een bronbestand of API-response kan een bulk-script ertoe aanzetten om in enkele seconden honderden gebruikers te blokkeren, firewallregels te verwijderen of servers verkeerd te configureren. Met een ingebouwde blast-radius-limiet (`--max-changes` en `--max-percent`) en een circuit breaker stopt het script automatisch zodra het aantal wijzigingen of fouten een veilige drempel overschrijdt.

## Kernonderdelen en opties

| Beveiligingsmechanisme | Parametervoorbeeld | Bescherming tegen |
| --- | --- | --- |
| Absolute wijzigingslimiet | `--max-changes 25` | Onverwachte massa-aanpassingen door corrupte bronlijst |
| Relatieve wijzigingslimiet | `--max-percent 10` | Lege export die anders 100% van alle accounts verwijdert |
| Foutdrempel (circuit breaker) | `--max-errors 3` | Doorhameren op een kapotte API of netwerkstoring |
| Preflight-evaluatie | Plan eerst berekenen, dan pas uitvoeren | Halverwege vastlopen nadat de helft al is gewijzigd |
| Expliciete override | `--allow-large-change` | Bewuste uitzondering bij geplande grote migraties |

## Stappenplan en voorbeeldscript

Bereken altijd eerst het volledige wijzigingsplan en toets dit tegen de blast-radius-grenzen voordat ook maar één wijziging wordt doorgevoerd. Houd tijdens de uitvoering een foutteller bij die de circuit breaker activeert.

```python change
#!/usr/bin/env python3
"""Bulk-synchronisatie met blast-radius-beveiliging en circuit breaker."""
import argparse
import sys


def compute_planned_changes(desired: set[str], current: set[str]) -> list[tuple[str, str]]:
    to_disable = [("disable", user) for user in sorted(current - desired)]
    to_enable = [("enable", user) for user in sorted(desired - current)]
    return to_disable + to_enable


def apply_change(action: str, user: str) -> None:
    # Vervang door daadwerkelijke API- of directory-aanroep
    if user.startswith("broken-"):
        raise RuntimeError(f"Doelsysteem weigert aanpassing voor {user}")


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Synchroniseer accounts met blast-radius-beveiliging.")
    parser.add_argument("--max-changes", type=int, default=10, help="Maximaal aantal toegestane wijzigingen.")
    parser.add_argument("--max-percent", type=float, default=15.0, help="Maximaal percentage van totaalbestand.")
    parser.add_argument("--max-errors", type=int, default=3, help="Stop direct na dit aantal fouten.")
    parser.add_argument("--dry-run", action="store_true", help="Toon plan zonder wijzigingen uit te voeren.")
    args = parser.parse_args(argv)

    current_users = {f"user-{i:02d}" for i in range(1, 51)}
    desired_users = current_users - {"user-03", "user-07", "user-12"}
    plan = compute_planned_changes(desired_users, current_users)

    change_pct = (len(plan) / max(len(current_users), 1)) * 100.0
    print(f"Gepland: {len(plan)} wijzigingen ({change_pct:.1f}% van {len(current_users)} accounts)")

    if len(plan) > args.max_changes or change_pct > args.max_percent:
        print(
            f"AFGEBROKEN: Blast radius overschreden "
            f"(limiet: max {args.max_changes} of {args.max_percent:.1f}%).",
            file=sys.stderr,
        )
        return 2

    if args.dry_run:
        for action, user in plan:
            print(f"[DRY-RUN] {action}: {user}")
        return 0

    consecutive_errors = 0
    for action, user in plan:
        try:
            apply_change(action, user)
            consecutive_errors = 0
            print(f"OK: {action} {user}")
        except Exception as exc:
            consecutive_errors += 1
            print(f"FOUT ({consecutive_errors}/{args.max_errors}): {exc}", file=sys.stderr)
            if consecutive_errors >= args.max_errors:
                print("CIRCUIT BREAKER GEACTIVEERD: verdere uitvoering gestopt.", file=sys.stderr)
                return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
```

## Voorbeeld

```text output
$ python3 sync_accounts.py --max-changes 2 --dry-run
Gepland: 3 wijzigingen (6.0% van 50 accounts)
AFGEBROKEN: Blast radius overschreden (limiet: max 2 of 15.0%).

$ python3 sync_accounts.py --max-changes 10 --dry-run
Gepland: 3 wijzigingen (6.0% van 50 accounts)
[DRY-RUN] disable: user-03
[DRY-RUN] disable: user-07
[DRY-RUN] disable: user-12
```

## Veelvoorkomende fouten

- **Pas tellen tijdens het wijzigen in plaats van vooraf**: Als een foutieve bronlijst 500 deletes bevat en je stopt pas bij wijziging 26, heb je al 25 accounts ten onrechte verwijderd. Valideer altijd eerst het volledige plan.
- **Alleen een absoluut maximum gebruiken**: `--max-changes 50` beschermt een omgeving met 1000 objecten, maar laat bij een kleine tenant van 40 objecten alsnog 100% verwijderen. Combineer absoluut en procentueel.
- **Lege bronlijst niet apart controleren**: Een API-timeout die `[]` teruggeeft kan door een synchronisatiescript worden gezien als "verwijder alles". Controleer expliciet op een leeg of verdacht klein bronbestand.
- **Geen duidelijke exitcode bij circuit breaker**: Geef altijd een exitcode ongelijk aan `0` terug zodat de scheduler of monitoring direct een melding stuurt.

## Controle achteraf

Test de grenswaarden bewust met `--dry-run` en een te lage limiet om te bevestigen dat de beveiliging daadwerkelijk ingrijpt.

```bash safe
python3 sync_accounts.py --max-changes 1 --dry-run
echo "Verwachte exitcode 2, gekregen: $?"
```
---
id: auto-arch-canary-rollout-beheerscripts
title: Canary-rollout toepassen in beheerscripts voor servervloten
category: automatisering
subcategory: Ansible
description: Configuratiewijzigingen eerst op één canary-host uitvoeren en pas na automatische gezondheidscontrole gecontroleerd uitrollen over de rest van de vloot.
kind: procedure
platform: Linux / Ansible / Bash
difficulty: gevorderd
tech: [Ansible, Bash, Linux, DevOps]
tags: [canary, rollout, ansible, serial, healthcheck, blast-radius, vlootbeheer, betrouwbaarheid]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-arch-circuit-breaker-blast-radius, veilig-scripten-checklist-idempotentie, idempotentie-voorbeelden-voor-en-na-scripts, auto-arch-error-budget-alert-deduplicatie]
status: practice
errorcodes: []
source: Ansible Documentation - Controlling Playbook Execution | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_strategies.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een configuratiewijziging tegelijk op 40 servers uitrollen betekent dat een syntaxfout in een template of een ontbrekende afhankelijkheid de hele dienst in één keer platlegt. Met een canary-rollout pas je de wijziging eerst toe op één representatieve server, controleer je met een automatische healthcheck of de dienst gezond blijft en rol je daarna pas in gecontroleerde batches verder uit.

## Kernonderdelen en opties

| Onderdeel | Ansible / Script-instelling | Functie |
| --- | --- | --- |
| Canary-batch | `serial: [1, "25%", "100%"]` | Start met 1 host, daarna 25%, daarna de rest |
| Stopdrempel | `max_fail_percentage: 0` | Stopt de hele uitrol direct bij de eerste fout |
| Gezondheidscontrole | `ansible.builtin.uri` of `systemd` | Verifieert dat de dienst écht verkeer verwerkt |
| Wachttijd / soak | `retries` + `delay` | Geeft een herstartende daemon tijd om te stabiliseren |
| Rollback-trigger | `block` / `rescue` | Herstelt vorige configuratie als de healthcheck faalt |

## Stappenplan en voorbeeldscript

Gebruik in Ansible een gefaseerde `serial`-lijst in combinatie met `max_fail_percentage: 0` en een verplichte healthcheck na de configuratiewijziging.

```yaml
- name: Gefaseerde canary-uitrol van Nginx-configuratie
  hosts: webservers
  become: true
  serial:
    - 1
    - "25%"
    - "100%"
  max_fail_percentage: 0

  tasks:
    - name: Huidige configuratie veiligstellen voor rollback
      ansible.builtin.copy:
        src: /etc/nginx/conf.d/app.conf
        dest: /etc/nginx/conf.d/app.conf.bak
        remote_src: true
        mode: "0644"

    - name: Nieuwe configuratie uitrollen met validatie en rollback
      block:
        - name: Template plaatsen en direct valideren met nginx -t
          ansible.builtin.template:
            src: templates/app.conf.j2
            dest: /etc/nginx/conf.d/app.conf
            mode: "0644"
            validate: "/usr/sbin/nginx -t -c /etc/nginx/nginx.conf"

        - name: Nginx herladen zonder lopende verbindingen af te breken
          ansible.builtin.systemd:
            name: nginx
            state: reloaded

        - name: Healthcheck uitvoeren op de zojuist bijgewerkte host
          ansible.builtin.uri:
            url: "http://127.0.0.1/healthz"
            status_code: 200
            timeout: 5
          register: health
          retries: 5
          delay: 3
          until: health.status == 200

      rescue:
        - name: Vorige configuratie terugzetten na gefaalde healthcheck
          ansible.builtin.copy:
            src: /etc/nginx/conf.d/app.conf.bak
            dest: /etc/nginx/conf.d/app.conf
            remote_src: true
            mode: "0644"

        - name: Nginx opnieuw herladen met vorige configuratie
          ansible.builtin.systemd:
            name: nginx
            state: reloaded

        - name: Uitrol definitief afbreken zodat volgende batches niet starten
          ansible.builtin.fail:
            msg: "Canary-healthcheck gefaald op {{ inventory_hostname }}; rollback uitgevoerd."
```

## Voorbeeld

```text output
PLAY [Gefaseerde canary-uitrol van Nginx-configuratie] *************************
TASK [Template plaatsen en direct valideren met nginx -t] **********************
changed: [web-01]
TASK [Healthcheck uitvoeren op de zojuist bijgewerkte host] ********************
ok: [web-01]

PLAY [Gefaseerde canary-uitrol van Nginx-configuratie] *************************
TASK [Template plaatsen en direct valideren met nginx -t] **********************
changed: [web-02]
changed: [web-03]
```

## Veelvoorkomende fouten

- **`max_fail_percentage` vergeten in te stellen**: Zonder `max_fail_percentage: 0` gaat Ansible bij een fout op host 1 soms alsnog door met de volgende batch zodra de fout niet op alle hosts optreedt.
- **Alleen processtatus controleren in plaats van functionele healthcheck**: `systemctl is-active nginx` kan `active` tonen terwijl elke HTTP-aanvraag een `502 Bad Gateway` oplevert. Test altijd een echt endpoint.
- **Vergeten expliciet te falen in het `rescue`-blok**: Als een `rescue`-blok slaagt zonder afsluitende `fail`-taak, beschouwt Ansible de host als hersteld en rolt de kapotte wijziging toch verder uit naar de rest van de vloot.
- **Niet-representatieve canary kiezen**: Een testserver zonder echte load of met andere firewallregels ontdekt productieproblemen niet. Kies een echte productiehost in de loadbalancer.

## Controle achteraf

Controleer eerst met `--check --diff` en een beperking op één host wat er wijzigt voordat je de volledige vloot vrijgeeft.

```bash safe
ansible-playbook -i inventory/prod.ini playbooks/nginx-canary.yml --limit web-01 --check --diff
```
---
id: auto-arch-secret-scanners-redaction-logs
title: Wachtwoorden en Bearer-tokens weren uit stdout, stderr en CI-logs
category: automatisering
subcategory: Python
description: Voorkomen dat wachtwoorden, API-sleutels en Authorization-headers per ongeluk lekken naar logbestanden, console-uitvoer of CI/CD-buildlogs via redactiefilters en secret-masking.
kind: procedure
platform: Platformonafhankelijk / Python 3 / CI/CD
difficulty: gemiddeld
tech: [Python, Logging, CI/CD, Security]
tags: [secrets, redaction, logging, masking, bearer-token, beveiliging, ci-cd, devsecops]
wp: [P2-K1-W2, B1-K3-W2]
related: [python-logging-rotatie-en-redactie, secrets-uit-scripts-houden-keuzehulp, script-injectie-en-geheimen-reviewchecklist, auto-arch-structured-logging-correlatie-scripts]
status: practice
errorcodes: []
source: OWASP Logging Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zelfs wanneer geheimen netjes uit een kluis of omgevingsvariabele worden geladen, lekken ze vaak alsnog via debug-logging (`set -x`), HTTP-foutmeldingen, stacktraces of CI-uitvoer. Door een centraal redactiefilter op je logger te plaatsen, debug-tracing rond gevoelige commando's uit te schakelen en CI-masking te activeren voorkom je dat gevoelige waarden in logs belanden.

## Kernonderdelen en opties

| Laag | Maatregel | Wat het voorkomt |
| --- | --- | --- |
| Python `logging.Filter` | Regex-redactie op logbericht en argumenten | Lekken van `Bearer`-tokens, `password=` en API-sleutels |
| Bash-scripts | `set +x` rond commando's met geheimen | Zichtbare wachtwoorden in debug-traces |
| HTTP-clients | Geen volledige request-headers loggen | Lekken van `Authorization` en `Cookie`-headers |
| CI/CD-platform | `::add-mask::` (GitHub) of masked variables (GitLab) | Zichtbare dynamisch opgehaalde tokens in buildlogs |
| Pre-commit / CI-scan | Secret scanner op repo en log-artefacten | Per ongeluk ingecheckte sleutels of dumps |

## Stappenplan en voorbeeldscript

Implementeer een herbruikbaar `logging.Filter` in Python dat zowel bekende patronen (`Bearer ...`, `password=...`) als expliciet geregistreerde runtime-geheimen vervangt door `[REDACTED]`.

```python safe
#!/usr/bin/env python3
"""Python logging-filter dat bekende secret-patronen en bekende waarden redigeert."""
import logging
import os
import re
import sys


class SecretRedactionFilter(logging.Filter):
    PATTERNS = [
        (re.compile(r"(?i)(authorization\s*[:=]\s*bearer\s+)(\S+)"), r"\1[REDACTED]"),
        (re.compile(r"(?i)(password|passwd|secret|api[_-]?key|token)(\s*[:=]\s*)([^\s,;\"']+)"), r"\1\2[REDACTED]"),
    ]

    def __init__(self, exact_secrets: list[str] | None = None) -> None:
        super().__init__()
        self.exact_secrets = [s for s in (exact_secrets or []) if s]

    def _scrub(self, text: str) -> str:
        result = text
        for secret in self.exact_secrets:
            result = result.replace(secret, "[REDACTED]")
        for pattern, replacement in self.PATTERNS:
            result = pattern.sub(replacement, result)
        return result

    def filter(self, record: logging.LogRecord) -> bool:
        message = record.getMessage()
        record.msg = self._scrub(message)
        record.args = ()
        return True


def build_logger() -> logging.Logger:
    logger = logging.getLogger("beheer.api")
    logger.setLevel(logging.INFO)
    handler = logging.StreamHandler(sys.stderr)
    handler.setFormatter(logging.Formatter("%(levelname)s %(name)s: %(message)s"))

    runtime_secrets = [os.environ.get("API_TOKEN", ""), os.environ.get("DB_PASSWORD", "")]
    handler.addFilter(SecretRedactionFilter(exact_secrets=runtime_secrets))
    logger.addHandler(handler)
    return logger


if __name__ == "__main__":
    log = build_logger()
    token = os.environ.get("API_TOKEN", "voorbeeld-sessiewaarde")
    log.info("Aanroep met header Authorization: Bearer %s", token)
    log.warning("Verbinding mislukt voor connectiestring user=svc password=voorbeeld-wachtwoord")
```

Schakel in Bash altijd debug-tracing tijdelijk uit wanneer je met geheimen werkt, en gebruik `curl -K -` via `stdin` zodat tokens niet in `ps aux` verschijnen.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

# Voorkom dat een actieve set -x het token naar stderr schrijft
{ set +x; } 2>/dev/null
: "${API_TOKEN:?Stel API_TOKEN in via de omgeving}"

# Geef de Authorization-header via stdin aan curl in plaats van op de commandline
printf 'header = "Authorization: Bearer %s"\n' "$API_TOKEN" | \
  curl --silent --show-error --fail --config - "https://api.example.internal/v1/health"
```

## Voorbeeld

```text output
INFO beheer.api: Aanroep met header Authorization: Bearer [REDACTED]
WARNING beheer.api: Verbinding mislukt voor connectiestring user=svc password=[REDACTED]
```

## Veelvoorkomende fouten

- **Geheimen als CLI-argument meegeven**: Alles wat op de commandoregel staat (`curl -H "Authorization: Bearer ..."`) is voor andere gebruikers op dezelfde host zichtbaar via `ps aux` of `/proc/<pid>/cmdline`. Gebruik `stdin` of omgevingsvariabelen.
- **Alleen `record.msg` opschonen zonder `record.args`**: Bij `log.info("Token: %s", token)` staat het geheim in `record.args`. Roep eerst `record.getMessage()` aan en maak daarna `record.args = ()`.
- **Exception-tracebacks vergeten**: HTTP-bibliotheken nemen soms de volledige URL met `?api_key=...` op in een foutmelding. Log nooit ongefilterde `exc_info` van externe verzoeken zonder redactie.
- **Vertrouwen op alleen CI-masking**: CI-masking werkt pas op het moment dat de runner de uitvoer vangt en beschermt niet tegen geheimen die naar een lokaal bestand of artefact worden weggeschreven.

## Controle achteraf

Draai een gerichte test met een herkenbare dummywaarde in `API_TOKEN` en verifieer dat de waarde nergens ongefilterd in de uitvoer verschijnt.

```bash safe
API_TOKEN="dummy-test-token-waarde" python3 redact_demo.py 2>&1 | grep -F "dummy-test-token-waarde" \
  && echo "FOUT: geheim gelekt!" || echo "OK: geen ongefilterde geheimen in loguitvoer"
```
---
id: auto-arch-least-privilege-service-principals
title: Minimale rechten toekennen aan automatiseringsaccounts en service principals
category: automatisering
subcategory: Cloud en provisioning
description: Automatiseringsaccounts, scoped tokens en service principals inrichten volgens het principe van least privilege, met korte levensduur en duidelijke scheiding per taak.
kind: procedure
platform: Azure / Linux / CI/CD
difficulty: gemiddeld
tech: [Azure CLI, IAM, OIDC, Security]
tags: [least-privilege, service-principal, rbac, scoped-token, oidc, iam, beveiliging, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [secrets-uit-scripts-houden-keuzehulp, script-injectie-en-geheimen-reviewchecklist, auto-arch-secret-scanners-redaction-logs, auto-arch-overdraagbare-scripts-documentatie]
status: practice
errorcodes: []
source: Microsoft Learn - Azure RBAC Best Practices | https://learn.microsoft.com/en-us/azure/role-based-access-control/best-practices | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een veelvoorkomende shortcut bij automatisering is het aanmaken van één generiek beheeraccount met `Contributor`-, `Owner`- of `Domain Admin`-rechten voor alle scripts. Als één script of pipeline wordt gecompromitteerd, heeft een aanvaller direct toegang tot de hele omgeving. Met dedicated service principals, nauwe scopes en bij voorkeur kortlevende OIDC-tokens beperk je de impact tot exact één taak.

## Kernonderdelen en opties

| Principe | Slechte praktijk | Veilige inrichting |
| --- | --- | --- |
| Accountscheiding | Eén gedeeld `svc-automation`-account | Eén service principal per taak of pipeline |
| Scope | Rechten op hele subscription of tenant | Rechten op één resource group of specifieke opslagaccount |
| Rolkeuze | `Owner` of `Contributor` | Specifieke ingebouwde of custom rol (bijv. `Storage Blob Data Reader`) |
| Authenticatie | Statisch client secret zonder vervaldatum | Workload Identity Federation (OIDC) of kortlevend certificaat |
| Auditability | Gedeeld gebruikersaccount | Unieke identiteit met herleidbare eigenaar in tags/notities |

## Stappenplan en voorbeeldscript

Maak een dedicated service principal aan zonder brede standaardrol, wijs uitsluitend de minimaal benodigde rol op de kleinste scope toe en koppel voor CI/CD een federated credential in plaats van een statisch wachtwoord.

```bash change
#!/usr/bin/env bash
set -euo pipefail

SP_NAME="sp-backup-verify-prod"
SUBSCRIPTION_ID="<SUBSCRIPTION_ID>"
RESOURCE_GROUP="rg-backups-prod"
STORAGE_ACCOUNT="stbackupsprod01"
SCOPE="/subscriptions/${SUBSCRIPTION_ID}/resourceGroups/${RESOURCE_GROUP}/providers/Microsoft.Storage/storageAccounts/${STORAGE_ACCOUNT}"

# 1. Service principal aanmaken zonder automatische roltoewijzing
APP_ID=$(az ad sp create-for-rbac \
  --name "$SP_NAME" \
  --skip-assignment \
  --query "appId" \
  --output tsv)

echo "Aangemaakte App ID: $APP_ID"

# 2. Alleen leesrechten op blob-data binnen dit ene opslagaccount toekennen
az role assignment create \
  --assignee "$APP_ID" \
  --role "Storage Blob Data Reader" \
  --scope "$SCOPE" \
  --output table

# 3. Federated credential koppelen aan één specifieke GitHub-omgeving (geen statisch secret nodig)
az ad app federated-credential create \
  --id "$APP_ID" \
  --parameters '{
    "name": "github-prod-backup-verify",
    "issuer": "https://token.actions.githubusercontent.com",
    "subject": "repo:organisatie/infra-beheer:environment:prod-verify",
    "description": "Kortlevende OIDC-toegang voor dagelijkse back-upverificatie",
    "audiences": ["api://AzureADTokenExchange"]
  }'
```

Definieer waar ingebouwde rollen nog te breed zijn een custom rol met exact de benodigde acties.

```json
{
  "Name": "Backup Status Verifier",
  "IsCustom": true,
  "Description": "Mag alleen back-upstatus en metadata lezen, geen data verwijderen.",
  "Actions": [
    "Microsoft.Storage/storageAccounts/read",
    "Microsoft.Storage/storageAccounts/blobServices/containers/read"
  ],
  "NotActions": [],
  "DataActions": [
    "Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read"
  ],
  "AssignableScopes": [
    "/subscriptions/<SUBSCRIPTION_ID>/resourceGroups/rg-backups-prod"
  ]
}
```

## Voorbeeld

```text output
Aangemaakte App ID: 11111111-2222-3333-4444-555555555555
Principal                             Role                      Scope
------------------------------------  ------------------------  ---------------------------------------------------------------------
11111111-2222-3333-4444-555555555555  Storage Blob Data Reader  /subscriptions/<SUBSCRIPTION_ID>/resourceGroups/rg-backups-prod/...
```

## Veelvoorkomende fouten

- **`--skip-assignment` vergeten bij oudere scripts**: Sommige voorbeelden wijzen standaard `Contributor` op subscription-niveau toe. Controleer altijd achteraf welke rollen daadwerkelijk zijn toegekend.
- **Te ruime OIDC `subject`-claim gebruiken**: Een wildcard op alle branches (`repo:org/repo:*`) laat ook een ongereviewde feature-branch productierechten gebruiken. Beperk de `subject` tot één `environment` of `ref:refs/heads/main`.
- **Vergeten oude service principals op te ruimen**: Uitgefaseerde scripts laten vaak actieve accounts met geldige rechten achter. Koppel elke service principal aan een eigenaar en periodieke review.
- **Control-plane en data-plane door elkaar halen**: De rol `Reader` op een Storage Account geeft geen toegang tot blob-inhoud; gebruik de specifieke data-plane rol (`Storage Blob Data Reader`).

## Controle achteraf

Controleer periodiek alle roltoewijzingen en openstaande credentials van de service principal.

```bash safe
az role assignment list --assignee "$APP_ID" --all --output table
az ad app credential list --id "$APP_ID" --output table
```
---
id: auto-arch-supply-chain-scripts-checksums
title: Externe downloads en installatiescripts verifiëren met SHA-256
category: automatisering
subcategory: Bash
description: Supply-chain-risico's in provisioning- en installatiescripts beperken door versies vast te pinnen en elke download te verifiëren met SHA-256 in plaats van curl | bash.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, curl, sha256sum, Security]
tags: [supply-chain, sha256, checksum, curl, bash, verificatie, provisioning, beveiliging]
wp: [P2-K1-W2, B1-K3-W2]
related: [bash-atomair-schrijven-mktemp-mv, script-injectie-en-geheimen-reviewchecklist, veilig-scripten-checklist-idempotentie, auto-arch-overdraagbare-scripts-documentatie]
status: practice
errorcodes: []
source: GNU Coreutils - sha256sum | https://www.gnu.org/software/coreutils/manual/html_node/sha256sum-invocation.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Commando's zoals `curl -fsSL https://example.com/install.sh | sudo bash` voeren onbekende code direct met rootrechten uit. Bij een gehackte mirror, DNS-kaping of afgebroken verbinding wordt willekeurige of halverwege afgekapte code uitgevoerd. Door een vaste versie te downloaden naar een tijdelijke map, eerst de SHA-256-checksum te controleren en pas daarna te installeren, maak je de uitrol herhaalbaar en bestand tegen manipulatie.

## Kernonderdelen en opties

| Onderdeel | Veilige optie | Reden |
| --- | --- | --- |
| Versiepinning | Exacte release-URL (`v1.7.1`) i.p.v. `latest` | Voorkomt onverwachte breaking changes of stille vervanging |
| `curl`-vlaggen | `--fail --silent --show-error --location --proto '=https' --tlsv1.2` | Stopt bij HTTP-fouten en dwingt HTTPS met TLS 1.2+ af |
| Tijdelijke werkmap | `mktemp -d` met `trap` voor opruimen | Geen vervuiling van `/tmp` en geen voorspelbare bestandsnamen |
| Integriteitscontrole | `sha256sum --check --strict` | Faalt direct bij één bit verschil in het gedownloade bestand |
| Atomaire plaatsing | `install -m 0755` naar doelmap | Zet direct juiste bestandsrechten zonder half geschreven binary |

## Stappenplan en voorbeeldscript

Download de binary naar een afgeschermde tijdelijke map, vergelijk de berekende SHA-256-hash met een vastgepinde hash uit je eigen repository en installeer pas als de verificatie slaagt.

```bash change
#!/usr/bin/env bash
set -euo pipefail

TOOL_NAME="jq"
VERSION="1.7.1"
ARCH="amd64"
DOWNLOAD_URL="https://github.com/jqlang/jq/releases/download/jq-${VERSION}/jq-linux-${ARCH}"
EXPECTED_SHA256="5942c9b0934e510ee61eb3e30273f1b3fe2590df93933a93d7c58b81d19c8ff5"
TARGET_BIN="/usr/local/bin/${TOOL_NAME}"

WORKDIR="$(mktemp -d)"
trap 'rm -rf "$WORKDIR"' EXIT

TMP_FILE="${WORKDIR}/${TOOL_NAME}"

curl \
  --fail \
  --silent \
  --show-error \
  --location \
  --proto '=https' \
  --tlsv1.2 \
  --output "$TMP_FILE" \
  "$DOWNLOAD_URL"

# Verifieer exacte SHA-256-checksum vóór uitvoering of installatie
printf '%s  %s\n' "$EXPECTED_SHA256" "$TMP_FILE" | sha256sum --check --strict -

# Pas na geslaagde verificatie uitvoerbaar plaatsen
sudo install -o root -g root -m 0755 "$TMP_FILE" "$TARGET_BIN"
echo "Geïnstalleerd en geverifieerd: ${TARGET_BIN} (${VERSION})"
```

## Voorbeeld

```text output
/tmp/tmp.8kP2mN4qR1/jq: OK
Geïnstalleerd en geverifieerd: /usr/local/bin/jq (1.7.1)
```

## Veelvoorkomende fouten

- **Checksum van dezelfde onbetrouwbare URL dynamisch ophalen zonder pinning**: Als een aanvaller de server overneemt, vervangt deze zowel de binary als het `SHA256SUMS`-bestand. Pin de verwachte hash in je eigen versiebeheer of verifieer het checksum-bestand met GPG/Cosign.
- **`curl` gebruiken zonder `--fail`**: Bij een HTTP `404` of `502` schrijft `curl` de HTML-foutpagina weg als binary met exitcode `0`. Met `--fail` breekt `curl` direct af.
- **Bestand direct naar `/usr/local/bin` downloaden**: Als de download of checksum faalt, blijft een corrupte of onvertrouwde binary in het `PATH` staan. Gebruik altijd eerst `mktemp -d`.
- **Vergeten twee spaties tussen hash en bestandsnaam**: `sha256sum --check` verwacht standaard twee spaties (of spatie + asterisk) tussen hash en pad.

## Controle achteraf

Controleer na installatie de geplaatste binary, de rechten en de daadwerkelijke versie-uitvoer.

```bash safe
ls -l /usr/local/bin/jq
sha256sum /usr/local/bin/jq
/usr/local/bin/jq --version
```
---
id: auto-arch-state-files-atomair-checkpointing
title: Lange migratiescripts hervatbaar maken met atomaire checkpoint-bestanden
category: automatisering
subcategory: Python
description: Langlopende migratie- en batchscripts betrouwbaar hervatbaar (resumable) maken met een JSON-checkpointbestand, bestandsvergrendeling en atomaire schrijfoperaties.
kind: procedure
platform: Platformonafhankelijk / Python 3
difficulty: gevorderd
tech: [Python, JSON, Filesystem, Reliability]
tags: [checkpointing, state-file, atomair, resumable, migratie, idempotentie, betrouwbaarheid, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [bash-atomair-schrijven-mktemp-mv, idempotentie-voorbeelden-voor-en-na-scripts, veilig-scripten-checklist-idempotentie, auto-arch-circuit-breaker-blast-radius]
status: practice
errorcodes: []
source: Python os.replace Documentation | https://docs.python.org/3/library/os.html#os.replace | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een migratiescript dat 5.000 mailboxen, mappen of DNS-records verwerkt, kan onderweg worden onderbroken door een netwerkstoring, rate-limit of herstart. Zonder state-tracking begint het script opnieuw bij item 1 of laat het een half bijgewerkt statusbestand achter. Met een checkpoint-bestand dat via een tijdelijk bestand en `os.replace()` atomair wordt bijgewerkt, hervat het script veilig op exact het punt waar het stopte.

## Kernonderdelen en opties

| Onderdeel | Implementatie | Doel |
| --- | --- | --- |
| Checkpoint-bestand | JSON-bestand op vaste locatie | Bewaart verwerkte ID's en status per item |
| Atomair schrijven | `tempfile` in zelfde map + `fsync()` + `os.replace()` | Voorkomt een leeg of half geschreven state-bestand bij crash |
| Hervatlogica | Sla items over met status `done` | Idempotente herstart zonder dubbel werk |
| Scheiding van fouten | Status `failed` met foutreden vastleggen | Maakt gericht herproberen van alleen mislukte items mogelijk |
| Lockbestand | Voorkomt twee gelijktijdige runs op dezelfde state | Sluit race conditions tussen cron en handmatige runs uit |

## Stappenplan en voorbeeldscript

Schrijf het state-bestand altijd eerst naar een tijdelijk bestand in **dezelfde directory** als het doelbestand, spoel de buffer weg met `os.fsync()` en vervang het doelbestand atomair met `os.replace()`.

```python change
#!/usr/bin/env python3
"""Hervatbaar migratiescript met atomair bijgewerkt JSON-checkpoint."""
import json
import os
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

STATE_FILE = Path("/var/lib/beheer/migratie-state.json")


def load_state(path: Path) -> dict:
    if not path.exists():
        return {"items": {}}
    return json.loads(path.read_text(encoding="utf-8"))


def save_state_atomic(path: Path, state: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".state-", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(state, handle, indent=2, sort_keys=True)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_name, path)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def migrate_item(item_id: str) -> None:
    # Vervang door daadwerkelijke migratie-actie (moet idempotent zijn)
    if item_id == "tenant-03":
        raise RuntimeError("Tijdelijke HTTP 429 rate-limit")


def main() -> int:
    work_items = ["tenant-01", "tenant-02", "tenant-03", "tenant-04"]
    state = load_state(STATE_FILE)
    failed = 0

    for item_id in work_items:
        current = state["items"].get(item_id, {})
        if current.get("status") == "done":
            print(f"SKIP: {item_id} (reeds voltooid)")
            continue

        try:
            migrate_item(item_id)
            state["items"][item_id] = {
                "status": "done",
                "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
            print(f"DONE: {item_id}")
        except Exception as exc:
            failed += 1
            state["items"][item_id] = {
                "status": "failed",
                "error": str(exc),
                "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
            print(f"FAIL: {item_id} -> {exc}", file=sys.stderr)

        save_state_atomic(STATE_FILE, state)

    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
```

## Voorbeeld

```text output
$ python3 migrate_tenants.py
DONE: tenant-01
DONE: tenant-02
FAIL: tenant-03 -> Tijdelijke HTTP 429 rate-limit
DONE: tenant-04

$ python3 migrate_tenants.py
SKIP: tenant-01 (reeds voltooid)
SKIP: tenant-02 (reeds voltooid)
DONE: tenant-03
SKIP: tenant-04 (reeds voltooid)
```

## Veelvoorkomende fouten

- **Tijdelijk bestand in `/tmp` aanmaken terwijl het state-bestand op `/var/lib` staat**: Als `/tmp` en `/var/lib` op verschillende bestandssystemen staan, faalt `os.replace()` met `EXDEV` (cross-device link). Maak het temp-bestand altijd in `path.parent`.
- **Direct naar het state-bestand openen met `"w"`**: Bij een crash tijdens `json.dump()` blijft een leeg of half bestand achter waardoor de hele voortgang verloren gaat.
- **Checkpoint pas aan het einde van alle items opslaan**: Als het script na item 4.500 crasht, is alle voortgang alsnog kwijt. Schrijf per item of per kleine batch weg.
- **State-bestand zonder actie-idempotentie gebruiken**: Als de migratie-actie slaagt maar het proces crasht vlak vóór `save_state_atomic()`, wordt dat ene item bij hervatting opnieuw uitgevoerd. Zorg dat `migrate_item()` zelf idempotent is.

## Controle achteraf

Inspecteer het checkpoint-bestand en verifieer dat een tweede run geen reeds voltooide items opnieuw uitvoert.

```bash safe
jq '.items | to_entries | map({id: .key, status: .value.status})' /var/lib/beheer/migratie-state.json
```
---
id: auto-arch-error-budget-alert-deduplicatie
title: Alert-moeheid voorkomen in cron- en monitoringscripts met cooldowns
category: automatisering
subcategory: Python
description: Herhaalde foutmeldingen uit eigen cron- en controlescripts dempen met state-tracking, herstelmeldingen (resolve) en instelbare cooldown-intervallen.
kind: procedure
platform: Platformonafhankelijk / Python 3
difficulty: gemiddeld
tech: [Python, Monitoring, Cron, JSON]
tags: [alerting, deduplicatie, cooldown, cron, monitoring, state-tracking, flap-preventie, betrouwbaarheid]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-arch-state-files-atomair-checkpointing, auto-arch-structured-logging-correlatie-scripts, auto-arch-canary-rollout-beheerscripts, exitcodes-foutafhandeling]
status: practice
errorcodes: []
source: Prometheus Alertmanager Concepts | https://prometheus.io/docs/alerting/latest/alertmanager/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een cronscript dat elke 5 minuten een koppeling of schijfruimte controleert en bij elke fout een e-mail of Teams-bericht verstuurt, veroorzaakt tijdens een nachtelijke storing honderden identieke meldingen. Beheerders gaan zulke meldingen negeren (alert-moeheid). Met lokale state-tracking, een drempel voor opeenvolgende fouten en een cooldown-periode stuur je één duidelijke storingsmelding, pas na herhaling een herinnering en automatisch één herstelmelding zodra de check weer groen is.

## Kernonderdelen en opties

| Mechanisme | Instelling | Effect op meldingen |
| --- | --- | --- |
| Foutdrempel | `min_consecutive_failures = 2` | Filtert eenmalige netwerk-hikjes (flapping) weg |
| Deduplicatie | Alert alleen verzenden bij statusovergang `OK -> FAIL` | Voorkomt melding bij elke cron-run |
| Cooldown / herinnering | `cooldown_seconds = 3600` | Stuurt maximaal 1 herinnering per uur zolang storing duurt |
| Herstelmelding | Statusovergang `FAIL -> OK` | Laat team weten dat het probleem voorbij is |
| Check-sleutel | Unieke `check_id` per dienst | Houdt status van meerdere controles gescheiden in één state-file |

## Stappenplan en voorbeeldscript

Bewaar per `check_id` het aantal opeenvolgende fouten, of er al een alert openstaat en het tijdstip van de laatst verzonden notificatie.

```python change
#!/usr/bin/env python3
"""Monitoring-wrapper met flap-preventie, alert-deduplicatie en cooldown."""
import json
import os
import sys
import tempfile
import time
from pathlib import Path

STATE_PATH = Path("/var/lib/beheer/alert-state.json")
MIN_FAILURES = 2
COOLDOWN_SECONDS = 3600


def load_state() -> dict:
    if not STATE_PATH.exists():
        return {}
    return json.loads(STATE_PATH.read_text(encoding="utf-8"))


def save_state(state: dict) -> None:
    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".alert-", suffix=".tmp", dir=STATE_PATH.parent)
    with os.fdopen(fd, "w", encoding="utf-8") as handle:
        json.dump(state, handle, indent=2)
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(tmp_name, STATE_PATH)


def send_notification(severity: str, check_id: str, message: str) -> None:
    # Vervang door webhook-, mail- of ticketing-aanroep
    print(f"NOTIFY [{severity}] {check_id}: {message}")


def evaluate_check(check_id: str, is_ok: bool, detail: str) -> None:
    now = int(time.time())
    state = load_state()
    entry = state.get(check_id, {"failures": 0, "alert_open": False, "last_notified": 0})

    if is_ok:
        if entry["alert_open"]:
            send_notification("RESOLVED", check_id, f"Hersteld: {detail}")
        state[check_id] = {"failures": 0, "alert_open": False, "last_notified": 0}
        save_state(state)
        return

    entry["failures"] += 1
    cooldown_expired = (now - entry["last_notified"]) >= COOLDOWN_SECONDS

    if entry["failures"] >= MIN_FAILURES and (not entry["alert_open"] or cooldown_expired):
        severity = "ALERT" if not entry["alert_open"] else "REMINDER"
        send_notification(severity, check_id, f"{detail} (fout #{entry['failures']})")
        entry["alert_open"] = True
        entry["last_notified"] = now

    state[check_id] = entry
    save_state(state)


if __name__ == "__main__":
    # Gebruik: alert_gate.py <check_id> <ok|fail> <omschrijving>
    if len(sys.argv) < 4:
        print("Gebruik: alert_gate.py <check_id> <ok|fail> <omschrijving>", file=sys.stderr)
        sys.exit(2)
    evaluate_check(sys.argv[1], sys.argv[2].lower() == "ok", sys.argv[3])
```

## Voorbeeld

```text output
$ python3 alert_gate.py db-backup fail "Backup ouder dan 24 uur"
(geen melding: fout #1 onder drempel van 2)

$ python3 alert_gate.py db-backup fail "Backup ouder dan 24 uur"
NOTIFY [ALERT] db-backup: Backup ouder dan 24 uur (fout #2)

$ python3 alert_gate.py db-backup fail "Backup ouder dan 24 uur"
(geen melding: binnen cooldown van 3600s)

$ python3 alert_gate.py db-backup ok "Backup van 02:15 aanwezig"
NOTIFY [RESOLVED] db-backup: Hersteld: Backup van 02:15 aanwezig
```

## Veelvoorkomende fouten

- **Geen herstelmelding sturen**: Zonder `RESOLVED`-melding blijven collega's een probleem onderzoeken dat zichzelf al heeft opgelost.
- **State-bestand in `/tmp` bewaren**: Na een herstart van de server is `/tmp` leeg en verliest het script zijn cooldown-status. Gebruik `/var/lib/<dienst>/`.
- **Cooldown te kort instellen bij nachtelijke batch-checks**: Een cooldown van 10 minuten op een storing die pas tijdens kantooruren wordt opgelost levert alsnog tientallen berichten op. Stem de cooldown af op de afhandeltijd.
- **Stil falen van de check zelf niet bewaken**: Als de cronjob stopt met draaien, komt er ook geen alert. Combineer kritische cronjobs met een heartbeat of dead-man's-switch.

## Controle achteraf

Simuleer de overgangen `fail -> fail -> fail -> ok` en inspecteer het opgeslagen state-bestand om de tellers en timestamps te verifiëren.

```bash safe
cat /var/lib/beheer/alert-state.json | jq .
```
---
id: auto-arch-overdraagbare-scripts-documentatie
title: Scripts overdraagbaar maken met README, voorbeeldconfig en storingsrunbook
category: automatisering
subcategory: Git en versiebeheer
description: Automatiseringsoplossingen duurzaam overdraagbaar maken voor collega's met een vaste mapstructuur, README, voorbeeldconfiguratie, afhankelijkheden en een beknopt storingsrunbook.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Git, Markdown, DevOps, Documentation]
tags: [documentatie, readme, runbook, overdracht, configuratie, onderhoudbaarheid, git, automatisering]
wp: [B1-K2-W1, P2-K1-W1]
related: [script-lifecycle-versie-changelog-documentatie-uitfasering, script-code-review-checklist-template, auto-arch-cli-ontwerp-conventies-exitcodes, auto-arch-least-privilege-service-principals]
status: practice
errorcodes: []
source: The Documentation System (Diataxis) | https://diataxis.fr/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een script dat alleen op de laptop van de maker werkt en nergens uitlegt welke rechten, variabelen of herstelstappen nodig zijn, wordt een risico zodra die collega op vakantie is of een storing om 03:00 uur moet worden opgelost. Met een compacte, vaste projectstructuur en een praktijkgericht storingsrunbook kan elke teamgenoot het script binnen enkele minuten veilig uitvoeren, testen en herstellen.

## Kernonderdelen en opties

| Bestand / Onderdeel | Inhoud | Waarom verplicht |
| --- | --- | --- |
| `README.md` | Doel, eigenaar, schema/trigger, installatie en voorbeeldaanroep | Snelle onboarding zonder eerst alle code te lezen |
| `config.example.env` | Alle vereiste omgevingsvariabelen met veilige placeholders | Voorkomt gokken naar variabelenamen zonder echte geheimen te committen |
| `requirements.txt` / lockfile | Gepinde versies van modules of tools | Voorkomt "werkt alleen op mijn machine"-problemen |
| `RUNBOOK.md` | Bekende fouten, loglocatie, rollback-commando en escalatiepad | Direct handelingsperspectief tijdens incidenten |
| `CHANGELOG.md` | Datum, versie en impact van aanpassingen | Maakt regressies na wijzigingen direct herleidbaar |

## Stappenplan en voorbeeldscript

Richt elke automatiseringsrepository in volgens een vaste basismapstructuur zodat collega's direct weten waar configuratie, tests en runbooks staan.

```text
sync-users/
├── README.md
├── RUNBOOK.md
├── CHANGELOG.md
├── config.example.env
├── requirements.txt
├── bin/
│   └── sync_users.py
└── tests/
    └── test_sync_users.py
```

Neem in `config.example.env` alle vereiste instellingen op zonder echte wachtwoorden of tokens, en voeg `.env` toe aan `.gitignore`.

```ini
# Kopieer naar .env en vul waarden in vanuit de geheimenkluis
API_BASE_URL=https://api.example.internal
API_TOKEN=<HAAL_OP_UIT_SECRET_VAULT>
MAX_CHANGES=25
LOG_LEVEL=INFO
STATE_FILE=/var/lib/beheer/sync-users-state.json
```

Houd `RUNBOOK.md` kort, concreet en direct uitvoerbaar tijdens een storing.

```markdown
# Runbook: sync-users

## Eigenaar en planning
- Team: Platformbeheer
- Trigger: Dagelijks om 06:00 UTC via systemd timer `sync-users.timer`
- Service principal: `sp-sync-users-prod` (rechten: alleen groep-lidmaatschap lezen/schrijven)

## Sneldiagnose
1. Controleer laatste run en exitcode:
   `journalctl -u sync-users.service -n 50 --no-pager`
2. Controleer of de blast-radius-limiet is geraakt (exitcode `2`):
   Draai eerst met `--dry-run` om het volledige wijzigingsplan te inspecteren.

## Herstart en herstel
- Veilig hervatten na opgeloste storing:
  `sudo systemctl start sync-users.service`
- Noodstop bij foutieve bronexport:
  `sudo systemctl disable --now sync-users.timer`
```

## Voorbeeld

```text output
$ git status --short
A  CHANGELOG.md
A  README.md
A  RUNBOOK.md
A  bin/sync_users.py
A  config.example.env
A  requirements.txt
A  tests/test_sync_users.py
```

## Veelvoorkomende fouten

- **Echte `.env` of productieconfiguratie in Git committen**: Zelfs als het bestand later wordt verwijderd, blijft het geheim in de Git-historie staan. Commit uitsluitend `config.example.env` met placeholders.
- **Documentatie zonder uitvoerbare commando's**: Algemene zinnen zoals "herstart de job" helpen niet tijdens een incident. Vermeld exacte servicenamen, paden en `--dry-run`-commando's.
- **Verouderde README na codewijzigingen**: Nieuwe verplichte flags die niet in `README.md` en `config.example.env` staan, veroorzaken fouten bij overdracht. Maak het bijwerken van documentatie onderdeel van de code review.
- **Afhankelijkheden niet vastpinnen**: Een `pip install requests` zonder versie of een ongedocumenteerde systeemtool zoals `jq` breekt op een schone server. Vermeld zowel systeem- als taalafhankelijkheden.

## Controle achteraf

Test de overdraagbaarheid door een collega (of een schone container/VM) het script uitsluitend op basis van `README.md` en `config.example.env` in `--dry-run`-modus te laten opstarten.

```bash safe
test -f README.md && test -f RUNBOOK.md && test -f config.example.env && echo "Basisdocumentatie compleet"
grep -E '^[A-Z0-9_]+=' config.example.env
```
