---
id: auto-sched-systemd-timers-randomized-persistent
title: Robuuste Linux-taken plannen met systemd timers
category: automatisering
subcategory: Scheduling en orchestratie
description: Periodieke Linux-beheertaken betrouwbaar inplannen met systemd timers voorzien van Persistent=true, RandomizedDelaySec en OnFailure-foutmeldingen.
kind: procedure
platform: Linux / systemd
difficulty: gemiddeld
tech: [Linux, systemd, Bash]
tags: [systemd, timer, Persistent, RandomizedDelaySec, OnFailure, scheduling, Linux, journalctl, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [cron-versus-systemd-timer, systemd-run-eenmalige-taak-en-script-testen, auto-sched-cron-monitoring-healthchecks-io]
status: practice
errorcodes: []
source: systemd.timer manpage | https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Klassieke `cron`-jobs missen uitvoeringen zodra een server tijdens het geplande tijdstip uitstaat, en starten op honderden servers tegelijk op exact dezelfde seconde (thundering herd). Met `systemd`-timers los je beide problemen op: gemiste runs worden na een herstart alsnog ingehaald, uitvoeringen worden gespreid met willekeurige vertraging en uitval triggert automatisch een aparte meldingsservice.

## Kernonderdelen en opties

Een `systemd`-timer bestaat altijd uit een `.timer`-unit (het schema) en een bijbehorende `.service`-unit met dezelfde basisnaam (het uit te voeren werk). Alle uitvoer belandt gestructureerd in `journald`.

| Optie | Unit-bestand | Functie | Praktijkvoordeel |
| --- | --- | --- | --- |
| `OnCalendar=` | `.timer` | Kalendergebaseerd schema (bijv. `*-*-* 02:00:00`) | Vervangt cron-syntax met leesbare notatie en tijdzone-ondersteuning |
| `Persistent=true` | `.timer` | Slaat laatste uitvoertijd op onder `/var/lib/systemd/timers/` | Haalt een gemiste taak direct in zodra de host weer opstart |
| `RandomizedDelaySec=` | `.timer` | Voegt per run een willekeurige vertraging toe | Voorkomt piekbelasting op centrale API's of back-upservers |
| `FixedRandomDelay=true` | `.timer` | Houdt de willekeurige offset per host constant | Consistente spreiding over een servervloot |
| `OnFailure=` | `.service` | Start een andere unit bij een non-zero exitcode | Koppelt directe foutmeldingen via e-mail of webhook |
| `Type=oneshot` | `.service` | Wacht tot het script volledig is afgerond | Voorkomt overlappende runs zolang de vorige nog bezig is |

## Stappenplan en voorbeeldscript

Maak eerst een herbruikbare template-unit voor foutmeldingen (`/etc/systemd/system/notify-failure@.service`) en daarna de service- en timer-unit voor een dagelijkse back-upcontrole.

```ini
# /etc/systemd/system/notify-failure@.service
[Unit]
Description=Foutmelding versturen voor gefaalde unit %i

[Service]
Type=oneshot
EnvironmentFile=/etc/default/ops-alerts
ExecStart=/usr/bin/curl -fsS -X POST -H "Content-Type: application/json" \
  -d "{\"text\":\"Unit %i is gefaald op %H\"}" "${ALERT_WEBHOOK_URL}"
```

Maak vervolgens de eigenlijke taakservice en de bijbehorende timer-unit aan.

```ini
# /etc/systemd/system/db-backup-verify.service
[Unit]
Description=Dagelijkse integriteitscontrole van database-back-ups
OnFailure=notify-failure@%n.service

[Service]
Type=oneshot
User=backupops
ExecStart=/usr/local/bin/verify-db-backup.sh
Nice=10
IOSchedulingClass=idle
```

```ini
# /etc/systemd/system/db-backup-verify.timer
[Unit]
Description=Plan dagelijkse database-back-upcontrole met spreiding

[Timer]
OnCalendar=*-*-* 02:30:00
Persistent=true
RandomizedDelaySec=20m
AccuracySec=1m

[Install]
WantedBy=timers.target
```

Herlaad `systemd` en activeer uitsluitend de `.timer`-unit (niet de `.service`-unit).

```bash change
sudo systemctl daemon-reload
sudo systemctl enable --now db-backup-verify.timer
```

## Voorbeeld

```text output
NEXT                        LEFT          LAST                        PASSED       UNIT                   ACTIVATES
Thu 2026-12-10 02:41:17 CET 5h 12min left Wed 2026-12-09 02:34:09 CET 18h ago      db-backup-verify.timer db-backup-verify.service

1 timers listed.
```

## Veelvoorkomende fouten

- **De `.service`-unit in plaats van de `.timer`-unit enablen**: Als je `systemctl enable db-backup-verify.service` uitvoert met een `[Install]`-sectie, start de taak bij elke boot los van het schema. Activeer alleen de `.timer`.
- **Ongeldige `OnCalendar`-expressie**: Een typefout in het schema blokkeert het laden van de timer. Valideer elk schema vooraf met `systemd-analyze calendar "*-*-* 02:30:00"`.
- **Vergeten van `daemon-reload`**: Wijzigingen in `/etc/systemd/system/` worden pas actief na `sudo systemctl daemon-reload`.
- **Geen omgevingsvariabelen in `OnFailure`**: Secrets zoals webhook-URL's horen niet in world-readable unit-bestanden; zet ze in een `EnvironmentFile` met rechten `0600`.

## Controle achteraf

Controleer de kalendersyntax, het actieve overzicht van timers en de logregels van een handmatige testrun.

```bash safe
systemd-analyze calendar --iterations=3 "*-*-* 02:30:00"
systemctl list-timers db-backup-verify.timer --all
sudo systemctl start db-backup-verify.service
journalctl -u db-backup-verify.service -n 30 --no-pager
```

---
id: auto-sched-cron-monitoring-healthchecks-io
title: Stille cron-uitval detecteren met dead-man's-switch monitoring
category: automatisering
subcategory: Scheduling en orchestratie
description: Stille uitval van cronjobs en geplande taken direct detecteren met dead-man's-switch pings naar Healthchecks.io of Uptime Kuma.
kind: procedure
platform: Linux / Bash
difficulty: beginner
tech: [Bash, cron, Healthchecks.io, Uptime Kuma, curl]
tags: [cron, monitoring, healthchecks, uptime-kuma, dead-mans-switch, alerting, curl, betrouwbaarheid]
wp: [P2-K1-W2, B1-K3-W2]
related: [cron-valkuilen-procentteken-dom-dow-cron-d-run-parts, auto-sched-systemd-timers-randomized-persistent, auto-sched-idempotente-wachtrijen-retries]
status: practice
errorcodes: []
source: Healthchecks.io Pinging API Documentation | https://healthchecks.io/docs/http_api/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een geplande taak die een foutmelding gooit valt meestal op, maar een cronjob die helemaal niet meer start (door een gestopte `cron`-daemon, een volle schijf of een per ongeluk verwijderde crontab) blijft vaak wekenlang onopgemerkt. Met een dead-man's-switch verwacht een externe monitor binnen een vast tijdvenster een HTTP-ping; blijft die ping uit, dan gaat automatisch een alarm af.

## Kernonderdelen en opties

Zowel Healthchecks.io als Uptime Kuma (type `Push`) werken volgens hetzelfde principe: je script meldt het startmoment, het eindresultaat en optioneel de exitcode en laatste logregels.

| Onderdeel | Functie | Gebruik in wrapper |
| --- | --- | --- |
| Start-ping (`/start`) | Registreert begintijd van de job | Meet looptijd en detecteert hangende scripts |
| Succes-ping (basis-URL) | Bevestigt foutloze afronding | Reset de countdown-timer bij de monitor |
| Fail-ping (`/fail` of `/<exitcode>`) | Meldt directe fout zonder te wachten op grace time | Snellere alarmering met exacte exitcode |
| Grace period | Extra speling bovenop de verwachte intervaltijd | Voorkomt valse meldingen bij lichte vertraging |
| `--max-time` & `--retry` | Beperkt wachttijd en herhaalt tijdelijke netwerkfouten | Voorkomt dat een monitorstoring het hoofdscript blokkeert |

## Stappenplan en voorbeeldscript

Gebruik een herbruikbaar wrapper-script `/usr/local/bin/run-with-heartbeat.sh` dat elk willekeurig beheerscript omhult met start-, succes- en fout-pings. Lees de unieke ping-URL uit een beveiligd omgevingsbestand zodat tokens niet in de crontab staan.

```bash change
#!/usr/bin/env bash
set -uo pipefail

if [[ $# -lt 2 ]]; then
  echo "Gebruik: $0 <check-naam> <commando> [argumenten...]" >&2
  exit 2
fi

CHECK_NAME="$1"
shift

# Laad URL uit /etc/default/healthchecks (rechten 0600)
# Voorbeeldinhoud: HC_URL_NIGHTLY_BACKUP="https://hc-ping.com/<PING_UUID>"
source /etc/default/healthchecks
VAR_NAME="HC_URL_${CHECK_NAME^^}"
PING_URL="${!VAR_NAME:-}"

if [[ -z "${PING_URL}" ]]; then
  echo "Geen ping-URL gevonden voor ${VAR_NAME}" >&2
  exit 2
fi

LOG_FILE="$(mktemp)"
trap 'rm -f "${LOG_FILE}"' EXIT

# Start-signaal (Healthchecks.io ondersteunt /start; laat dit weg bij Uptime Kuma push)
curl -fsS -m 10 --retry 3 -o /dev/null "${PING_URL}/start" || true

"$@" >"${LOG_FILE}" 2>&1
EXIT_CODE=$?

# Stuur exitcode en laatste 10 KB uitvoer mee bij afronding
tail -c 10240 "${LOG_FILE}" | \
  curl -fsS -m 10 --retry 3 --data-binary @- -o /dev/null "${PING_URL}/${EXIT_CODE}" || true

exit "${EXIT_CODE}"
```

Roep de wrapper aan vanuit `/etc/cron.d/nightly-backup`:

```text
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
15 2 * * * root /usr/local/bin/run-with-heartbeat.sh nightly_backup /usr/local/bin/backup-postgres.sh
```

## Voorbeeld

```text output
[2026-12-09 02:15:01] Start ping verzonden naar https://hc-ping.com/<PING_UUID>/start
[2026-12-09 02:17:44] Commando afgerond met exitcode 0
[2026-12-09 02:17:44] Eindping (status 0, 1428 bytes log) ontvangen door monitor
```

## Veelvoorkomende fouten

- **`set -e` vóór het uitvoeren van het hoofdcommando**: Met `set -e` stopt de wrapper direct als het hoofdscript faalt, waardoor de fail-ping nooit meer wordt verstuurd. Vang `$?` expliciet op zonder `set -e`.
- **Monitor draait op dezelfde server als de cronjob**: Als de hele VM vastloopt of uitvalt, valt ook de lokale Uptime Kuma uit en ontvang je geen enkel alarm. Plaats de monitor altijd op een gescheiden host of externe dienst.
- **Geen `--max-time` op `curl`**: Bij een trage of onbereikbare eindpoint kan `curl` minutenlang blijven hangen en de volgende taakuitvoering ophouden.
- **Onjuiste Uptime Kuma-queryparameters**: Uptime Kuma gebruikt een push-URL zoals `https://status.voorbeeld.nl/api/push/<PUSH_TOKEN>?status=up&msg=OK&ping=120` en ondersteunt geen `/start` of `/<exitcode>` padsegmenten zoals Healthchecks.io.

## Controle achteraf

Test zowel een geslaagde als een opzettelijk gefaalde uitvoering en controleer of de monitor beide statussen en de loguitvoer correct ontvangt.

```bash safe
sudo /usr/local/bin/run-with-heartbeat.sh nightly_backup /bin/true
sudo /usr/local/bin/run-with-heartbeat.sh nightly_backup /bin/false; echo "Exitcode: $?"
```

---
id: auto-sched-rundeck-web-runbooks-beheer
title: Self-service beheerscripts met RBAC en logging via Rundeck
category: automatisering
subcategory: Scheduling en orchestratie
description: Bestaande PowerShell-, Bash- en Ansible-beheerscripts veilig via een webinterface beschikbaar maken met invoervalidatie, RBAC en auditlogging in Rundeck.
kind: procedure
platform: Linux / Web / Platformonafhankelijk
difficulty: gemiddeld
tech: [Rundeck, YAML, SSH, RBAC, Bash]
tags: [rundeck, runbook, self-service, rbac, auditlog, orchestratie, automatisering, scheduling]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-sched-maintenance-window-automatisering, auto-sched-idempotente-wachtrijen-retries, auto-sched-systemd-timers-randomized-persistent]
status: practice
errorcodes: []
source: Rundeck Documentation | https://docs.rundeck.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerscripts staan in veel teams verspreid op laptops of jump-hosts, waardoor collega's van de servicedesk voor routinetaken (zoals een cache legen of een IIS-app-pool herstarten) steeds een senior beheerder moeten vragen. Met Rundeck publiceer je goedgekeurde scripts als gestandaardiseerde web-runbooks met strikte parametervalidatie, rolgebaseerde toegang (RBAC) en volledige uitvoeringslogging.

## Kernonderdelen en opties

Rundeck scheidt *wie* een taak mag starten van de SSH-sleutels of credentials waarmee het script op doelservers draait.

| Onderdeel | Functie | Veiligheidsvoordeel |
| --- | --- | --- |
| Job Definition (YAML) | Beschrijft stappen, opties en doelnodes als code | Versiebeheer in Git en reproduceerbare uitrol |
| Job Options (`enforced: true`) | Beperkt gebruikersinvoer tot vaste waarden of regex | Voorkomt command injection en tikfouten |
| Key Storage | Centrale opslag voor SSH-keys en API-tokens | Servicedeskmedewerkers zien nooit de onderliggende secrets |
| ACL Policy (`.aclpolicy`) | Bepaalt per groep welke jobs zichtbaar en uitvoerbaar zijn | Least-privilege toegang per team |
| Node Filter | Selecteert doelservers op tags zoals `env:prod` | Beperkt de blast radius van een runbook |

## Stappenplan en voorbeeldscript

Definieer een job als YAML-bestand (`restart-app-service.yaml`) met een afgedwongen keuzelijst voor de servicenaam en een verplichte ticketreferentie voor auditdoeleinden.

```yaml
- defaultTab: output
  description: Herstart een goedgekeurde applicatieservice op doelnodes met pre- en post-check.
  executionEnabled: true
  group: Operations/Web
  loglevel: INFO
  name: Restart-App-Service
  nodeFilterEditable: false
  nodefilters:
    dispatch:
      excludePrecedence: true
      keepgoing: false
      rankOrder: ascending
      threadcount: 1
    filter: 'tags: web-app'
  options:
    - enforced: true
      name: service_name
      required: true
      values:
        - nginx
        - php8.2-fpm
        - redis-server
    - name: ticket_id
      regex: '^INC[0-9]{6}$'
      required: true
  sequence:
    commands:
      - script: |
          #!/usr/bin/env bash
          set -euo pipefail
          SVC="@option.service_name@"
          TICKET="@option.ticket_id@"
          echo "Ticket ${TICKET}: herstart van ${SVC} op $(hostname)"
          sudo systemctl restart "${SVC}"
          systemctl is-active --quiet "${SVC}"
          echo "Status OK: ${SVC} is actief."
    keepgoing: false
    strategy: node-first
```

Koppel een minimale ACL-policy (`/etc/rundeck/servicedesk.aclpolicy`) zodat de groep `servicedesk` uitsluitend jobs in de groep `Operations/Web` mag lezen en uitvoeren.

```yaml
description: Servicedesk mag alleen goedgekeurde web-runbooks uitvoeren
context:
  project: 'Infrastructuur'
for:
  job:
    - match:
        group: 'Operations/Web'
      allow: [read, run]
  node:
    - match:
        tags: 'web-app'
      allow: [read, run]
by:
  group: servicedesk
```

Importeer de job via de officiële Rundeck CLI (`rd`):

```bash change
export RD_URL="https://rundeck.voorbeeld.nl"
export RD_TOKEN="${RUNDECK_API_TOKEN}"
rd jobs load -p Infrastructuur -f restart-app-service.yaml -F yaml
```

## Voorbeeld

```text output
[2026-12-09 10:14:02] Execution #482 gestart door gebruiker j.vries (groep: servicedesk)
[web-01] Ticket INC045120: herstart van nginx op web-01
[web-01] Status OK: nginx is actief.
[web-02] Ticket INC045120: herstart van nginx op web-02
[web-02] Status OK: nginx is actief.
Execution #482 afgerond met status: succeeded (duur: 4s)
```

## Veelvoorkomende fouten

- **Ongevalideerde opties direct in een shell-commando plakken**: Zonder `enforced: true` of een strikte `regex` kan een gebruiker shell-metatekens zoals `;` of `$(...)` invoeren. Valideer elke optie strikt.
- **Brede `sudo`-rechten voor het Rundeck-serviceaccount**: Geef het serviceaccount op doelservers alleen `NOPASSWD`-rechten op exact de benodigde commando's in `/etc/sudoers.d/`, nooit `ALL=(ALL) NOPASSWD: ALL`.
- **Vergeten van `threadcount: 1` bij cluster-herstarts**: Als alle nodes tegelijk herstarten gaat de applicatie offline. Zet `threadcount: 1` en `keepgoing: false` voor een veilige rolling restart.
- **ACL-policy mist application-context**: In Rundeck zijn twee documenten in een `.aclpolicy` nodig (gescheiden binnen Rundeck zelf, of in aparte `.aclpolicy`-bestanden): één voor `context: application` (projectzichtbaarheid) en één voor `context: project`.

## Controle achteraf

Valideer de ACL-policy met de ingebouwde `rd-acl`-tool en controleer de laatste uitvoering via de CLI.

```bash safe
rd-acl test -g servicedesk -p Infrastructuur -j "Operations/Web/Restart-App-Service" -a run
rd executions list -p Infrastructuur -m 5
```

---
id: auto-sched-temporal-prefect-workflows
title: Langlopende, foutbestendige workflows met retries en state
category: automatisering
subcategory: Scheduling en orchestratie
description: Complexe meerstaps-automatiseringen betrouwbaar orkestreren met automatische retries, caching en state-herstel via workflow-engines zoals Prefect en Temporal.
kind: concept
platform: Python 3 / Platformonafhankelijk
difficulty: gevorderd
tech: [Python, Prefect, Temporal, Orchestratie]
tags: [prefect, temporal, workflow, orchestratie, retries, state, durable-execution, python]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-sched-idempotente-wachtrijen-retries, webhooks-event-driven-automatisering, auto-sched-rundeck-web-runbooks-beheer]
status: practice
errorcodes: []
source: Prefect Documentation | https://docs.prefect.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een enkel Python- of Bash-script dat eerst een VM uitrolt, daarna een DNS-record aanmaakt, wacht op een certificaat en tenslotte een CMDB bijwerkt, breekt pijnlijk als stap 3 halverwege faalt. Bij een herstart begint het hele script opnieuw of laat het halve resources achter. Workflow-orchestrators zoals Prefect en Temporal slaan de status van elke stap op, herhalen tijdelijke fouten met backoff en hervatten precies waar de uitvoering stopte.

## Kernonderdelen en opties

Hoewel Prefect (gericht op data- en beheer-pipelines in Python) en Temporal (gericht op *durable execution* voor gedistribueerde microservices) technisch verschillen, delen ze dezelfde kernprincipes voor betrouwbare orchestratie.

| Concept | Prefect | Temporal | Praktische betekenis |
| --- | --- | --- | --- |
| Werkstroom | `@flow` | Workflow-definitie | Coördineert volgorde, vertakkingen en foutafhandeling |
| Losse stap | `@task` | Activity | Geïsoleerde actie met eigen retry- en timeout-beleid |
| State-opslag | Prefect API / database | Event History | Onthoudt welke stappen al geslaagd zijn |
| Retries | `retries=3, retry_delay_seconds=[10, 30, 60]` | `RetryPolicy` met backoff | Vangt tijdelijke API-limieten of netwerkstoringen op |
| Hervatten | Task caching / persistente resultaten | Deterministic replay | Voorkomt dubbel werk na een worker-crash |

## Stappenplan en voorbeeldscript

Het onderstaande Prefect 3-voorbeeld toont een gecontroleerde provisioning-workflow waarin elke taak een eigen retry-beleid heeft en de flow bij falen automatisch de foutstatus logt zonder eerder geslaagde stappen blind over te doen.

```python safe
import os
import httpx
from prefect import flow, task, get_run_logger
from prefect.tasks import exponential_backoff


@task(
    retries=3,
    retry_delay_seconds=exponential_backoff(backoff_factor=10),
    timeout_seconds=30,
)
def haal_server_inventaris_op(api_url: str) -> list[dict]:
    token = os.environ["CMDB_API_TOKEN"]
    headers = {"Authorization": f"Bearer {token}"}
    response = httpx.get(f"{api_url}/servers?status=active", headers=headers, timeout=15)
    response.raise_for_status()
    return response.json()


@task(retries=2, retry_delay_seconds=15)
def controleer_certificaat(host: str) -> dict:
    # Gesimuleerde of echte HTTP/TLS-check per host
    response = httpx.get(f"https://{host}/health", timeout=10)
    return {"host": host, "status_code": response.status_code}


@task(retries=3, retry_delay_seconds=20)
def publiceer_rapport(resultaten: list[dict], webhook_url: str) -> None:
    afwijkingen = [r for r in resultaten if r["status_code"] != 200]
    payload = {"totaal": len(resultaten), "afwijkingen": afwijkingen}
    response = httpx.post(webhook_url, json=payload, timeout=15)
    response.raise_for_status()


@flow(name="dagelijkse-health-orchestratie", log_prints=True)
def dagelijkse_health_workflow(api_url: str, webhook_url: str) -> None:
    logger = get_run_logger()
    servers = haal_server_inventaris_op(api_url)
    logger.info("Aantal actieve servers opgehaald: %d", len(servers))

    # Parallelle uitvoering over alle servers via .map()
    futures = controleer_certificaat.map([s["fqdn"] for s in servers])
    resultaten = [f.result() for f in futures]

    publiceer_rapport(resultaten, webhook_url)


if __name__ == "__main__":
    dagelijkse_health_workflow(
        api_url=os.environ["CMDB_API_URL"],
        webhook_url=os.environ["ALERT_WEBHOOK_URL"],
    )
```

## Voorbeeld

```text output
10:00:01.112 | INFO    | Flow run 'amber-falcon' - Beginning flow run 'dagelijkse-health-orchestratie'
10:00:02.045 | INFO    | Task run 'haal_server_inventaris_op-0' - Finished in state Completed()
10:00:02.050 | INFO    | Flow run 'amber-falcon' - Aantal actieve servers opgehaald: 4
10:00:03.418 | WARNING | Task run 'controleer_certificaat-2' - Attempt 1 failed (ReadTimeout), retrying in 15s
10:00:19.102 | INFO    | Task run 'controleer_certificaat-2' - Finished in state Completed()
10:00:20.011 | INFO    | Task run 'publiceer_rapport-0' - Finished in state Completed()
10:00:20.044 | INFO    | Flow run 'amber-falcon' - Finished in state Completed()
```

## Veelvoorkomende fouten

- **Niet-idempotente taken met retries combineren**: Als een taak een nieuwe VM aanmaakt en de HTTP-respons valt weg, maakt een automatische retry een tweede VM aan. Gebruik altijd idempotente calls of controleer eerst of de resource al bestaat.
- **Niet-deterministische code in Temporal-workflows**: In Temporal mag een workflow-functie zelf geen `datetime.now()`, random waarden of directe netwerkcalls doen; alle externe I/O hoort in een Activity zodat replay altijd hetzelfde pad volgt.
- **Te grote payloads doorgeven tussen taken**: Geef geen gigabytes aan bestanden direct als functieresultaat door; sla grote bestanden op in object storage (zoals S3 of Azure Blob) en geef alleen de URI door.
- **Geen timeouts instellen**: Zonder `timeout_seconds` kan een hangende externe API een worker-slot onbeperkt bezet houden.

## Controle achteraf

Test de workflow lokaal tegen een test-endpoint en controleer in het dashboard of de CLI of alle taakstatussen en retries zijn vastgelegd.

```bash safe
python3 -m py_compile workflow_health.py
prefect flow-run ls --limit 5
```

---
id: auto-sched-azure-functions-powershell-timer
title: Serverless PowerShell-beheertaken in Azure Functions
category: automatisering
subcategory: Cloud en provisioning
description: Periodieke en on-demand PowerShell-beheertaken uitvoeren in Azure Functions met Timer-triggers, Managed Identity en automatische Az-modulebeheer.
kind: procedure
platform: Azure / PowerShell 7
difficulty: gemiddeld
tech: [Azure Functions, PowerShell 7, Azure, Managed Identity]
tags: [azure-functions, powershell, serverless, timer-trigger, managed-identity, ncrontab, cloud, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [geplande-taak-powershell, auto-sched-aws-lambda-eventbridge-beheer, webhooks-event-driven-automatisering]
status: practice
errorcodes: []
source: Microsoft Learn Azure Functions PowerShell Guide | https://learn.microsoft.com/en-us/azure/azure-functions/functions-reference-powershell | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor het dagelijks opschonen van ongebruikte schijven, controleren van verplichte tags of afsluiten van ontwikkel-VM's heb je geen permanente beheerserver nodig. Met Azure Functions op de PowerShell 7-runtime draai je beheerscripts volledig serverless op basis van een schema (Timer-trigger) of webhook (HTTP-trigger), zonder credentials op te slaan dankzij Managed Identity.

## Kernonderdelen en opties

Een PowerShell Function App bestaat uit globale configuratiebestanden (`host.json`, `requirements.psd1`, `profile.ps1`) en per functie een eigen map met `function.json` en `run.ps1`.

| Bestand / Instelling | Functie | Belangrijk aandachtspunt |
| --- | --- | --- |
| `requirements.psd1` | Beheert PowerShell-modules zoals `Az.Accounts` en `Az.Compute` | Houd alleen benodigde submodules over om cold starts te verkorten |
| `profile.ps1` | Draait één keer bij cold start van de worker | Meldt automatisch aan met `Connect-AzAccount -Identity` |
| `function.json` | Definieert de trigger (`timerTrigger` of `httpTrigger`) | Timer gebruikt 6-velds NCRONTAB (inclusief seconden) |
| `WEBSITE_TIME_ZONE` | App-instelling voor lokale tijdzone (bijv. `W. Europe Standard Time`) | Standaard draaien timers in UTC |
| Managed Identity | Identiteit van de Function App in Microsoft Entra ID | Vervangt client secrets en certificaten |

## Stappenplan en voorbeeldscript

Configureer eerst `requirements.psd1` zodat alleen de benodigde modules worden geladen en de opstarttijd laag blijft.

```powershell safe
# requirements.psd1
@{
    'Az.Accounts'  = '3.*'
    'Az.Resources' = '7.*'
    'Az.Compute'   = '8.*'
}
```

Definieer de Timer-trigger in `StopDevVms/function.json` voor elke werkdag om 19:00 uur (`0 0 19 * * 1-5`).

```json
{
  "bindings": [
    {
      "name": "Timer",
      "type": "timerTrigger",
      "direction": "in",
      "schedule": "0 0 19 * * 1-5"
    }
  ]
}
```

Schrijf vervolgens het idempotente beheerscript in `StopDevVms/run.ps1`.

```powershell change
param($Timer)

$ErrorActionPreference = 'Stop'

if ($Timer.IsPastDue) {
    Write-Warning 'Timer loopt achter op schema; taak wordt alsnog uitgevoerd.'
}

$doelTagWaarde = $env:TARGET_ENV_TAG
if ([string]::IsNullOrWhiteSpace($doelTagWaarde)) {
    $doelTagWaarde = 'Dev'
}

Write-Information "Start controle op draaiende VM's met tag Environment=$doelTagWaarde"

$vms = Get-AzVM -Status | Where-Object {
    $_.Tags['Environment'] -eq $doelTagWaarde -and
    $_.PowerState -eq 'VM running'
}

foreach ($vm in $vms) {
    Write-Information "Deallocating VM $($vm.Name) in resourcegroep $($vm.ResourceGroupName)"
    Stop-AzVM -ResourceGroupName $vm.ResourceGroupName -Name $vm.Name -Force -NoWait | Out-Null
}

Write-Information "Controle afgerond. Aantal gestopte VM's: $($vms.Count)"
```

Ken aan de System-Assigned Managed Identity van de Function App uitsluitend de rol `Virtual Machine Contributor` toe op de doel-resourcegroep.

```bash change
az functionapp identity assign --name func-ops-beheer --resource-group rg-ops-prod
PRINCIPAL_ID=$(az functionapp identity show --name func-ops-beheer --resource-group rg-ops-prod --query principalId -o tsv)
SUB_ID=$(az account show --query id -o tsv)

az role assignment create \
  --assignee-object-id "${PRINCIPAL_ID}" \
  --assignee-principal-type ServicePrincipal \
  --role "Virtual Machine Contributor" \
  --scope "/subscriptions/${SUB_ID}/resourceGroups/rg-dev-workloads"
```

## Voorbeeld

```text output
2026-12-09T18:00:00Z [Information] Executing 'Functions.StopDevVms' (Reason='Timer fired at 2026-12-09T18:00:00.0142012+00:00')
2026-12-09T18:00:03Z [Information] Start controle op draaiende VM's met tag Environment=Dev
2026-12-09T18:00:04Z [Information] Deallocating VM vm-dev-web01 in resourcegroep rg-dev-workloads
2026-12-09T18:00:05Z [Information] Controle afgerond. Aantal gestopte VM's: 1
2026-12-09T18:00:05Z [Information] Executed 'Functions.StopDevVms' (Succeeded, Duration=5120ms)
```

## Veelvoorkomende fouten

- **5-velds cron-expressie gebruiken in plaats van 6-velds NCRONTAB**: Azure Functions vereist een extra veld voor seconden aan het begin (`0 0 19 * * 1-5`). Een 5-velds expressie veroorzaakt direct een opstartfout van de functie.
- **De volledige `Az`-module in `requirements.psd1` opnemen**: `'Az' = '12.*'` downloadt tientallen submodules, wat de cold start verlengt en tot timeouts leidt. Laad alleen de benodigde deelmodules.
- **Zonder `-NoWait` stoppen op het Consumption-plan**: Het synchroon dealloceren van meerdere VM's overschrijdt snel de standaardtimeout van 5 minuten op het Consumption-plan. Gebruik `-NoWait` of schakel over op een langere timeout in `host.json`.
- **Vergeten dat standaard UTC geldt**: Zonder `WEBSITE_TIME_ZONE` (of `TZ` op Linux-plans) verschuift het uitvoertijdstip bij zomer- en wintertijd.

## Controle achteraf

Test de Function App lokaal met Azure Functions Core Tools of controleer de recente uitvoeringen via Azure CLI en Application Insights.

```bash safe
az functionapp show --name func-ops-beheer --resource-group rg-ops-prod --query "{state:state, identity:identity.type}"
az functionapp log tail --name func-ops-beheer --resource-group rg-ops-prod
```

---
id: auto-sched-aws-lambda-eventbridge-beheer
title: AWS-beheertaken automatiseren met EventBridge en Lambda
category: automatisering
subcategory: Cloud en provisioning
description: Terugkerende AWS-beheertaken zoals tag-compliance en opschonen van oude EBS-snapshots serverless automatiseren met EventBridge Scheduler en Python Lambda.
kind: procedure
platform: AWS / Python 3
difficulty: gemiddeld
tech: [AWS Lambda, Amazon EventBridge, Python, Boto3, IAM]
tags: [aws, lambda, eventbridge, boto3, snapshots, tagging, serverless, cloudbeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-sched-azure-functions-powershell-timer, auto-sched-idempotente-wachtrijen-retries, webhooks-event-driven-automatisering]
status: practice
errorcodes: []
source: AWS Lambda & EventBridge Documentation | https://docs.aws.amazon.com/eventbridge/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onbeheerde EBS-snapshots en EC2-instances zonder verplichte kostenplaatstag (`CostCenter`) laten cloudkosten geruisloos oplopen. Door Amazon EventBridge (op basis van een schema of een AWS CloudTrail-event) direct een Python Lambda-functie te laten aanroepen, automatiseer je opschoning en compliance-controles met minimale kosten en strikte IAM-rechten.

## Kernonderdelen en opties

EventBridge ondersteunt zowel vaste tijdschema's (`cron` of `rate`) als event-driven regels (bijvoorbeeld direct reageren op `RunInstances`).

| Onderdeel | Functie | Best practice |
| --- | --- | --- |
| EventBridge Schedule / Rule | Triggert Lambda op tijdstip of AWS-API-event | Gebruik `cron(0 3 * * ? *)` voor dagelijkse nachtelijke runs |
| Lambda Execution Role | Bepaalt welke AWS-API's de functie mag aanroepen | Beperk tot exacte acties (`ec2:DescribeSnapshots`, `ec2:DeleteSnapshot`) |
| `DRY_RUN`-omgevingsvariabele | Schakelt veilig tussen rapporteren en echt verwijderen | Test elke nieuwe regel eerst met `DRY_RUN=true` |
| Tag-filter (`AutoCleanup`) | Voorkomt dat handmatige of kritieke snapshots verdwijnen | Verwijder uitsluitend snapshots met expliciete beheertag |
| CloudWatch Logs & DLQ | Logt elke run en vangt mislukte asynchrone events op | Koppel een SQS Dead-Letter Queue bij kritieke beheertaken |

## Stappenplan en voorbeeldscript

Maak een Python 3.12 Lambda-functie (`cleanup_snapshots.py`) die uitsluitend oude EBS-snapshots met tag `AutoCleanup=true` opspoort en buiten de bewaartermijn verwijdert.

```python safe
import os
from datetime import datetime, timedelta, timezone
import boto3
from botocore.exceptions import ClientError

ec2 = boto3.client("ec2")


def lambda_handler(event, context):
    retention_days = int(os.environ.get("RETENTION_DAYS", "30"))
    dry_run = os.environ.get("DRY_RUN", "true").lower() == "true"
    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)

    paginator = ec2.get_paginator("describe_snapshots")
    pages = paginator.paginate(
        OwnerIds=["self"],
        Filters=[{"Name": "tag:AutoCleanup", "Values": ["true"]}],
    )

    kandidaten = []
    verwijderd = []
    overgeslagen = []

    for page in pages:
        for snap in page.get("Snapshots", []):
            if snap["StartTime"] >= cutoff:
                continue
            snap_id = snap["SnapshotId"]
            kandidaten.append(snap_id)

            if dry_run:
                continue

            try:
                ec2.delete_snapshot(SnapshotId=snap_id)
                verwijderd.append(snap_id)
            except ClientError as err:
                # Snapshot is nog gekoppeld aan een actieve AMI
                if err.response["Error"]["Code"] == "InvalidSnapshot.InUse":
                    overgeslagen.append(snap_id)
                else:
                    raise

    resultaat = {
        "dry_run": dry_run,
        "retention_days": retention_days,
        "gevonden": len(kandidaten),
        "verwijderd": len(verwijderd),
        "in_gebruik_overgeslagen": len(overgeslagen),
    }
    print(resultaat)
    return resultaat
```

Koppel een dagelijkse EventBridge-regel en geef EventBridge toestemming om de Lambda-functie aan te roepen:

```bash change
aws events put-rule \
  --name "daily-ebs-snapshot-cleanup" \
  --schedule-expression "cron(0 3 * * ? *)" \
  --state ENABLED

aws lambda add-permission \
  --function-name "ops-ebs-snapshot-cleanup" \
  --statement-id "AllowEventBridgeDailyCleanup" \
  --action "lambda:InvokeFunction" \
  --principal "events.amazonaws.com" \
  --source-arn "arn:aws:events:eu-west-1:123456789012:rule/daily-ebs-snapshot-cleanup"

aws events put-targets \
  --rule "daily-ebs-snapshot-cleanup" \
  --targets '[{"Id":"1","Arn":"arn:aws:lambda:eu-west-1:123456789012:function:ops-ebs-snapshot-cleanup"}]'
```

## Voorbeeld

```text output
START RequestId: 8c1e4a2b-9f31-4d02-a910-001122334455 Version: $LATEST
{'dry_run': True, 'retention_days': 30, 'gevonden': 14, 'verwijderd': 0, 'in_gebruik_overgeslagen': 0}
END RequestId: 8c1e4a2b-9f31-4d02-a910-001122334455
REPORT RequestId: 8c1e4a2b-9f31-4d02-a910-001122334455 Duration: 612.40 ms Billed Duration: 613 ms Memory Size: 128 MB Max Memory Used: 78 MB
```

## Veelvoorkomende fouten

- **`OwnerIds=["self"]` vergeten bij `describe_snapshots`**: Zonder `OwnerIds=["self"]` haalt AWS tienduizenden publieke snapshots op, waardoor de Lambda-functie direct tegen een timeout aanloopt.
- **Geen paginator gebruiken**: Een losse `describe_snapshots()`-aanroep geeft maximaal één pagina terug. Gebruik `get_paginator` zodat alle snapshots betrouwbaar worden verwerkt.
- **Crashing op `InvalidSnapshot.InUse`**: Snapshots die bij een geregistreerde AMI horen kunnen niet worden verwijderd. Vang `InvalidSnapshot.InUse` af zodat de rest van de lijst wel wordt verwerkt.
- **Onjuiste AWS cron-syntax**: EventBridge gebruikt 6 velden waarbij dag-van-de-maand en dag-van-de-week niet allebei `*` mogen zijn; één van beide moet `?` zijn.

## Controle achteraf

Roep de Lambda-functie handmatig aan met `DRY_RUN=true` en controleer het resultaat en de bijbehorende CloudWatch-logs.

```bash safe
aws lambda invoke --function-name "ops-ebs-snapshot-cleanup" --payload '{}' /tmp/response.json
cat /tmp/response.json
aws events list-targets-by-rule --rule "daily-ebs-snapshot-cleanup"
```

---
id: auto-sched-github-actions-cron-beheertaken
title: Periodieke beheertaken en rapportages met GitHub Actions schedule
category: automatisering
subcategory: CI/CD
description: Periodieke linkchecks, certificaatcontroles en opschoontaken geautomatiseerd uitvoeren met GitHub Actions schedule en workflow_dispatch.
kind: procedure
platform: GitHub Actions / Linux
difficulty: beginner
tech: [GitHub Actions, YAML, Bash, CI/CD]
tags: [github-actions, cron, schedule, workflow_dispatch, ci-cd, rapportage, automatisering, opschonen]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-sched-cron-monitoring-healthchecks-io, auto-sched-idempotente-wachtrijen-retries, cron-valkuilen-procentteken-dom-dow-cron-d-run-parts]
status: practice
errorcodes: []
source: GitHub Docs Events that trigger workflows | https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor lichte beheertaken rondom repositories en publieke diensten — zoals het wekelijks controleren van dode links, verlopen TLS-certificaten of verouderde container-tags — hoef je geen eigen cron-server te onderhouden. Met de `schedule`-trigger in GitHub Actions draai je dit soort periodieke checks direct vanuit versiebeheer, inclusief automatische foutrapportage en een handmatige startknop.

## Kernonderdelen en opties

Een goed ontworpen scheduled workflow combineert een niet-ronde cron-tijd (om drukte op GitHub-runners te vermijden) met minimale rechten en gelijktijdigheidsbeperking.

| YAML-sleutel | Functie | Praktijkadvies |
| --- | --- | --- |
| `on.schedule.cron` | 5-velds POSIX cron-schema in UTC | Kies een willekeurige minuut zoals `17 6 * * 1` in plaats van `0 0 * * *` |
| `on.workflow_dispatch` | Maakt handmatig starten via UI of CLI mogelijk | Onmisbaar voor testen zonder te wachten op het schema |
| `permissions` | Beperkt de rechten van `GITHUB_TOKEN` | Zet expliciet op `contents: read` (plus `issues: write` indien nodig) |
| `concurrency` | Voorkomt dat twee runs tegelijk draaien | Gebruik een vaste groep met `cancel-in-progress: false` |
| `timeout-minutes` | Begrenst maximale looptijd van een job | Voorkomt urenlange verbruikte runner-minuten bij hangende checks |

## Stappenplan en voorbeeldscript

Plaats onderstaand workflow-bestand in `.github/workflows/wekelijkse-endpoint-check.yml` op de standaardbranch (`main`). De workflow controleert kritieke eindpoints op HTTP-status en TLS-verloopdatum en uploadt een rapport als artifact.

```yaml
name: Wekelijkse endpoint- en certificaatcontrole

on:
  schedule:
    # Elke maandag om 06:17 UTC
    - cron: '17 6 * * 1'
  workflow_dispatch:
    inputs:
      min_days_valid:
        description: 'Minimaal aantal geldige dagen voor TLS-certificaten'
        required: false
        default: '21'

permissions:
  contents: read

concurrency:
  group: wekelijkse-endpoint-check
  cancel-in-progress: false

jobs:
  check-endpoints:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Repository uitchecken
        uses: actions/checkout@v4

      - name: Endpoints en TLS-certificaten controleren
        env:
          MIN_DAYS: ${{ github.event.inputs.min_days_valid || '21' }}
        run: |
          set -euo pipefail
          mkdir -p reports
          REPORT="reports/status-$(date -u +%Y%m%d).txt"
          FAILED=0

          for HOST in "www.voorbeeld.nl" "api.voorbeeld.nl" "status.voorbeeld.nl"; do
            HTTP_CODE=$(curl -sS -o /dev/null -w "%{http_code}" --max-time 10 "https://${HOST}/" || echo "000")
            EXPIRY=$(echo | openssl s_client -servername "${HOST}" -connect "${HOST}:443" 2>/dev/null \
              | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2 || echo "")

            if [[ -z "${EXPIRY}" ]]; then
              echo "FAIL ${HOST}: geen TLS-certificaat ontvangen (HTTP ${HTTP_CODE})" | tee -a "${REPORT}"
              FAILED=1
              continue
            fi

            EXP_EPOCH=$(date -u -d "${EXPIRY}" +%s)
            NOW_EPOCH=$(date -u +%s)
            DAYS_LEFT=$(( (EXP_EPOCH - NOW_EPOCH) / 86400 ))

            if [[ "${HTTP_CODE}" -ge 200 && "${HTTP_CODE}" -lt 400 && "${DAYS_LEFT}" -ge "${MIN_DAYS}" ]]; then
              echo "OK   ${HOST}: HTTP ${HTTP_CODE}, certificaat nog ${DAYS_LEFT} dagen geldig" | tee -a "${REPORT}"
            else
              echo "FAIL ${HOST}: HTTP ${HTTP_CODE}, certificaat nog ${DAYS_LEFT} dagen geldig" | tee -a "${REPORT}"
              FAILED=1
            fi
          done

          exit "${FAILED}"

      - name: Rapport opslaan als artifact
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: endpoint-rapport
          path: reports/
          retention-days: 30
```

## Voorbeeld

```text output
OK   www.voorbeeld.nl: HTTP 200, certificaat nog 64 dagen geldig
OK   api.voorbeeld.nl: HTTP 200, certificaat nog 48 dagen geldig
FAIL status.voorbeeld.nl: HTTP 200, certificaat nog 12 dagen geldig
Error: Process completed with exit code 1.
```

## Veelvoorkomende fouten

- **Scheduled workflows op een feature-branch testen**: GitHub Actions voert `schedule`-triggers uitsluitend uit vanaf de standaardbranch (`main`). Op een feature-branch draait de cron nooit.
- **Automatische uitschakeling na 60 dagen inactiviteit**: In publieke repositories zet GitHub scheduled workflows automatisch uit als er 60 dagen geen commits zijn geweest.
- **Verwachten van exacte starttijden**: Bij hoge belasting op GitHub-runners kan een `schedule`-run 5 tot 20 minuten later starten dan het cron-tijdstip. Gebruik het daarom niet voor tijdskritische jobs op de seconde.
- **Vergeten van `if: always()` bij rapport-upload**: Zonder `if: always()` wordt het foutenrapport niet geüpload op het moment dat de check-stap met exitcode 1 faalt.

## Controle achteraf

Start de workflow direct handmatig via de GitHub CLI (`gh`) en controleer de status en het gegenereerde artifact.

```bash safe
gh workflow run wekelijkse-endpoint-check.yml -f min_days_valid=21
gh run list --workflow=wekelijkse-endpoint-check.yml --limit 5
```

---
id: auto-sched-windows-event-triggered-powershell
title: PowerShell-beheerscript automatisch starten bij Windows Event ID's
category: automatisering
subcategory: PowerShell
description: Direct en zonder continue polling een PowerShell-beheerscript laten starten bij specifieke Windows Event Log-gebeurtenissen met XPath-subscriptions in Task Scheduler.
kind: procedure
platform: Windows Server / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows Task Scheduler, Windows Event Log, XPath]
tags: [windows, event-log, task-scheduler, powershell, xpath, event-driven, schtasks, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [geplande-taak-starten-bij-event-schtasks-onevent, geplande-taak-powershell, cron-versus-windows-taakplanner-vergelijking]
status: practice
errorcodes: []
source: Microsoft Learn Task Scheduler EventTrigger | https://learn.microsoft.com/en-us/windows/win32/taskschd/eventtrigger | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een periodiek script dat elke minuut het Windows Event Log doorzoekt op foutmeldingen verbruikt onnodig CPU en reageert altijd met vertraging. Door Windows Task Scheduler met een `EventTrigger` (CIM-klasse `MSFT_TaskEventTrigger`) direct op een XPath-filter te laten abonneren, start je PowerShell-script onmiddellijk zodra een specifiek Event ID optreedt — bijvoorbeeld wanneer een kritieke service onverwacht stopt (System Event ID 7034) of een account wordt vergrendeld (Security Event ID 4740).

## Kernonderdelen en opties

Met PowerShell en de ingebouwde CIM-klasse `MSFT_TaskEventTrigger` bouw je event-triggered taken volledig als reproduceerbare code, inclusief het meegeven van event-velden (`ValueQueries`) aan je script.

| Onderdeel | Functie | Voorbeeldwaarde |
| --- | --- | --- |
| `MSFT_TaskEventTrigger` | CIM-trigger die luistert op Windows Event Log | Gekoppeld aan `Register-ScheduledTask` |
| `Subscription` (XPath) | Filtert exact op lognaam, provider en Event ID | `*[System[(EventID=7034)]]` |
| `ValueQueries` | Extraheert velden uit het event XML-bericht | `ServiceName` uit `EventData/Data[@Name='param1']` |
| `MultipleInstances` | Bepaalt gedrag bij meerdere events kort na elkaar | `Queue` of `Parallel` voorkomt gemiste events |
| `ExecutionTimeLimit` | Begrenst hoe lang het reactiescript mag lopen | Bijv. `PT5M` (5 minuten) |

## Stappenplan en voorbeeldscript

Maak eerst het reactiescript `C:\Beheer\Scripts\On-ServiceCrash.ps1` dat de gecrashte servicenaam ontvangt, logt en een waarschuwing verstuurt.

```powershell change
param(
    [Parameter(Mandatory)]
    [string]$ServiceName,

    [Parameter(Mandatory)]
    [string]$EventRecordId
)

$ErrorActionPreference = 'Stop'
$logPad = 'C:\Beheer\Logs\service-crash-events.log'
$tijdstip = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'

$svc = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
$status = if ($svc) { $svc.Status } else { 'Onbekend' }

$regel = "$tijdstip | RecordID=$EventRecordId | Service=$ServiceName | HuidigeStatus=$status"
Add-Content -Path $logPad -Value $regel -Encoding UTF8

# Optionele webhook-melding via omgevingsvariabele op systeemniveau
if ($env:OPS_ALERT_WEBHOOK) {
    $body = @{
        host      = $env:COMPUTERNAME
        service   = $ServiceName
        status    = "$status"
        record_id = $EventRecordId
    } | ConvertTo-Json -Compress

    Invoke-RestMethod -Uri $env:OPS_ALERT_WEBHOOK -Method Post -ContentType 'application/json' -Body $body | Out-Null
}
```

Registreer vervolgens de event-triggered geplande taak in PowerShell met een XPath-subscription op System Event ID 7034 (service onverwacht beëindigd):

```powershell change
$triggerClass = Get-CimClass -ClassName MSFT_TaskEventTrigger -Namespace Root/Microsoft/Windows/TaskScheduler
$trigger = New-CimInstance -CimClass $triggerClass -ClientOnly
$trigger.Enabled = $true
$trigger.Subscription = @"
<QueryList>
  <Query Id="0" Path="System">
    <Select Path="System">*[System[Provider[@Name='Service Control Manager'] and (EventID=7034)]]</Select>
  </Query>
</QueryList>
"@

# Koppel event-velden aan taakvariabelen
$valueQueries = [System.Collections.Generic.List[CimInstance]]::new()
$nvClass = Get-CimClass -ClassName MSFT_TaskNamedValue -Namespace Root/Microsoft/Windows/TaskScheduler

$q1 = New-CimInstance -CimClass $nvClass -ClientOnly -Property @{
    Name  = 'ServiceName'
    Value = 'Event/EventData/Data[@Name="param1"]'
}
$q2 = New-CimInstance -CimClass $nvClass -ClientOnly -Property @{
    Name  = 'EventRecordId'
    Value = 'Event/System/EventRecordID'
}
$valueQueries.Add($q1)
$valueQueries.Add($q2)
$trigger.ValueQueries = $valueQueries.ToArray()

$action = New-ScheduledTaskAction -Execute 'pwsh.exe' -Argument (
    '-NoProfile -NonInteractive -ExecutionPolicy Bypass ' +
    '-File "C:\Beheer\Scripts\On-ServiceCrash.ps1" ' +
    '-ServiceName "$(ServiceName)" -EventRecordId "$(EventRecordId)"'
)

$principal = New-ScheduledTaskPrincipal -UserId 'NT AUTHORITY\SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$settings = New-ScheduledTaskSettingsSet -MultipleInstances Queue -ExecutionTimeLimit (New-TimeSpan -Minutes 5)

Register-ScheduledTask -TaskName 'Alert-On-ServiceCrash-7034' `
    -TaskPath '\Beheer\' `
    -Trigger $trigger `
    -Action $action `
    -Principal $principal `
    -Settings $settings `
    -Force
```

## Voorbeeld

```text output
2026-12-09 14:22:08 | RecordID=184920 | Service=Spooler | HuidigeStatus=Stopped
```

## Veelvoorkomende fouten

- **`MultipleInstances` op standaard (`IgnoreNew`) laten staan**: Als twee services binnen dezelfde seconde crashen, negeert Task Scheduler het tweede event volledig. Stel altijd `-MultipleInstances Queue` of `Parallel` in.
- **Onveilige aanhalingstekens bij `$(ServiceName)`**: Geef variabelen uit `ValueQueries` altijd tussen dubbele aanhalingstekens door en valideer de waarde in het PowerShell-script, zodat spaties in servicenamen geen argumentfouten geven.
- **Taak draait in gebruikerscontext zonder "Run whether user is logged on or not"**: Gebruik `NT AUTHORITY\SYSTEM` of een gMSA-serviceaccount zodat de taak ook zonder interactieve sessie werkt.
- **Verkeerde `Data[@Name=...]` in `ValueQueries`**: Inspecteer altijd eerst de XML-weergave van een echt event in Event Viewer om de exacte attribuutnaam (zoals `param1` of `TargetUserName`) te verifiëren.

## Controle achteraf

Controleer de geregistreerde taak, bekijk de triggerdefinitie en verifieer de meest recente uitvoeringsstatus.

```powershell safe
Get-ScheduledTask -TaskPath '\Beheer\' -TaskName 'Alert-On-ServiceCrash-7034' |
    Get-ScheduledTaskInfo |
    Select-Object TaskName, LastRunTime, LastTaskResult, NumberOfMissedRuns
```

---
id: auto-sched-idempotente-wachtrijen-retries
title: Idempotente jobs ontwerpen bij dubbele triggers en retries
category: automatisering
subcategory: Scheduling en orchestratie
description: Waarom geautomatiseerde jobs en event-handlers bestand moeten zijn tegen dubbele bezorging en halve uitvoering, en hoe je idempotentie praktisch afdwingt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Python, Bash, SQL, Message Queues, REST API]
tags: [idempotentie, retries, wachtrij, deduplicatie, locking, flock, betrouwbaarheid, event-driven]
wp: [P2-K1-W2, P2-K2-W1]
related: [idempotentie-voorbeelden-voor-en-na-scripts, auto-sched-temporal-prefect-workflows, webhooks-event-driven-automatisering]
status: practice
errorcodes: []
source: AWS Builders Library Making retries safe with idempotent APIs | https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-apis/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne schedulers, webhooks en berichtwachtrijen (zoals SQS, RabbitMQ of EventBridge) geldt bijna altijd *at-least-once delivery*: een trigger kan door een netwerk-timeout of herstart twee keer worden afgeleverd, of een job crasht precies halverwege. Zonder idempotentie leidt een retry tot dubbele gebruikersaccounts, dubbele facturen of corrupte bestanden. Een idempotente job levert bij één keer uitvoeren exact dezelfde eindtoestand op als bij vijf keer uitvoeren.

## Kernonderdelen en opties

Idempotentie bereik je niet met één vlaggetje, maar door bewust ontwerp op drie niveaus: uitsluiten van gelijktijdige runs, controleren van de gewenste eindstaat en registreren van verwerkte sleutels.

| Techniek | Wat het oplost | Praktijkvoorbeeld |
| --- | --- | --- |
| Idempotency Key | Voorkomt dubbele verwerking van hetzelfde event | Unieke `event_id` opslaan in database met `UNIQUE`-constraint |
| Desired-state check | Voorkomt fouten of duplicaten bij heruitvoering | `CREATE TABLE IF NOT EXISTS`, `mkdir -p`, of eerst `GET` vóór `POST` |
| Lockfile (`flock`) | Voorkomt overlappende cron-runs op dezelfde host | `flock -n /var/lock/sync.lock` stopt direct als vorige run nog draait |
| Exponential backoff + jitter | Voorkomt overbelasting bij tijdelijke storingen | Wachttijd `2^n + random` tussen retries |
| Dead-Letter Queue (DLQ) | Voorkomt oneindige retry-loops bij permanente fouten | Na 5 pogingen bericht apart zetten voor analyse |

## Stappenplan en voorbeeldscript

Op Linux voorkom je overlappende cron- of timer-runs met `flock`. Het volgende Bash-patroon garandeert dat een synchronisatietaak nooit twee keer tegelijk draait:

```bash change
#!/usr/bin/env bash
set -euo pipefail

LOCK_FILE="/var/lock/inventory-sync.lock"
exec 9>"${LOCK_FILE}"

if ! flock -n 9; then
  echo "Synchronisatie draait al (lock actief op ${LOCK_FILE}); nieuwe run overgeslagen."
  exit 0
fi

# Idempotente actie: rsync synchroniseert alleen verschillen naar de doelmap
rsync -a --delete /srv/data/export/ /mnt/archive/export/
echo "Synchronisatie veilig afgerond."
```

Voor event-driven workers in Python gebruik je een idempotency-tabel (hier met SQLite als lichtgewicht voorbeeld) zodat een dubbel bezorgd event met dezelfde `event_id` veilig wordt overgeslagen:

```python safe
import sqlite3
from contextlib import closing


def init_db(db_path: str) -> None:
    with closing(sqlite3.connect(db_path)) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS verwerkte_events (
                event_id TEXT PRIMARY KEY,
                verwerkt_op TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.commit()


def verwerk_event_idempotent(db_path: str, event_id: str, actie_fn) -> str:
    with closing(sqlite3.connect(db_path)) as conn:
        cursor = conn.cursor()
        # Claim de event_id atomair; als hij al bestaat, sla over
        cursor.execute(
            "INSERT OR IGNORE INTO verwerkte_events (event_id) VALUES (?)",
            (event_id,),
        )
        if cursor.rowcount == 0:
            return f"Overgeslagen: event {event_id} is al verwerkt."

        try:
            actie_fn()
            conn.commit()
            return f"Verwerkt: event {event_id} succesvol afgerond."
        except Exception:
            # Bij een fout rollen we de claim terug zodat een retry wel mag draaien
            conn.rollback()
            raise
```

## Voorbeeld

```text output
Verwerkt: event evt-20261209-0041 succesvol afgerond.
Overgeslagen: event evt-20261209-0041 is al verwerkt.
```

## Veelvoorkomende fouten

- **Handmatig `touch /tmp/job.lock` gebruiken in plaats van `flock`**: Als een script crasht of met `kill -9` wordt gestopt, blijft een handmatig lockbestand achter en start de job nooit meer. Een kernel-lock via `flock` wordt door het OS automatisch vrijgegeven zodra het proces eindigt.
- **Event markeren als verwerkt ná de externe API-call zonder transactie**: Crasht het proces tussen de API-call en de database-update, dan voert een retry de API-call alsnog dubbel uit. Stuur waar mogelijk ook een `Idempotency-Key`-header mee naar de externe API.
- **Oneindige retries op 4xx-clientfouten**: Een HTTP `400 Bad Request` of `403 Forbidden` slaagt na 100 pogingen nog steeds niet. Herhaal alleen tijdelijke fouten (`429`, `5xx`, timeouts).
- **Gebruik van niet-atomische bestandsbewerkingen**: Overschrijf configuratiebestanden niet rechtstreeks terwijl een andere dienst ze leest; schrijf naar een tijdelijk bestand in dezelfde map en verplaats atomair met `mv`.

## Controle achteraf

Simuleer een dubbele uitvoering en controleer dat de tweede run geen fout gooit en geen dubbele mutaties aanbrengt.

```bash safe
python3 -c '
import tempfile, os
from worker import init_db, verwerk_event_idempotent
db = os.path.join(tempfile.gettempdir(), "idem_test.db")
init_db(db)
print(verwerk_event_idempotent(db, "evt-1", lambda: None))
print(verwerk_event_idempotent(db, "evt-1", lambda: None))
'
```

---
id: auto-sched-maintenance-window-automatisering
title: Geautomatiseerde onderhoudsvensters van silence tot verificatie
category: automatisering
subcategory: Scheduling en orchestratie
description: Een volledig onderhoudsvenster automatisch orkestreren: monitoring-alerts op silence zetten, veilig patchen, services verifiëren en een samenvatting versturen.
kind: procedure
platform: Linux / Bash
difficulty: gevorderd
tech: [Bash, Prometheus Alertmanager, Ansible, curl, jq]
tags: [maintenance-window, alertmanager, silence, patchen, automatisering, runbook, verificatie, orchestratie]
wp: [P2-K1-W2, B1-K2-W1]
related: [auto-sched-rundeck-web-runbooks-beheer, auto-sched-systemd-timers-randomized-persistent, auto-sched-idempotente-wachtrijen-retries]
status: practice
errorcodes: []
source: Prometheus Alertmanager API v2 Documentation | https://prometheus.io/docs/alerting/latest/alertmanager/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatige patchrondes midden in de nacht leiden regelmatig tot valse PagerDuty- of Teams-meldingen, vergeten herstarts of onopgemerkte regressies. Door het volledige onderhoudsvenster als één geautomatiseerde keten te orkestreren — eerst een tijdgebonden silence in Alertmanager aanmaken, daarna gecontroleerd patchen en herstarten, vervolgens een healthcheck draaien en tot slot de silence opheffen met een eindrapport — blijft onderhoud voorspelbaar, stil voor de storingsdienst en volledig controleerbaar.

## Kernonderdelen en opties

Een veilig geautomatiseerd onderhoudsvenster werkt met strikte fasen en een automatische opruiming via `trap`, zodat een silence niet onnodig blijft hangen maar bij een echte fout wel zichtbaar wordt gerapporteerd.

| Fase | Actie | Veiligheidsmechanisme |
| --- | --- | --- |
| 1. Pre-flight check | Controleert bereikbaarheid, schijfruimte en clusterstatus | Breekt direct af vóór er wijzigingen plaatsvinden |
| 2. Monitoring silence | Maakt via API v2 een tijdgebonden silence (bijv. 45 min) | Verloopt automatisch als het script onverwacht afbreekt |
| 3. Patchen & herstart | Voert updates en eventuele reboot gecontroleerd uit | Per node (`serial: 1`) zodat het cluster beschikbaar blijft |
| 4. Post-check | Controleert HTTP-healthcheck en kritieke `systemd`-services | Bepaalt eindoordeel (geslaagd of escaleren) |
| 5. Afronding & melding | Verwijdert silence bij succes en stuurt samenvatting | Bij falen blijft zichtbaarheid voor de beheerder gewaarborgd |

## Stappenplan en voorbeeldscript

Het onderstaande Bash-orchestratiescript (`run-maintenance-window.sh`) koppelt de Alertmanager API v2 aan een Ansible-patchplaybook en een verplichte eindcontrole.

```bash change
#!/usr/bin/env bash
set -euo pipefail

HOST_TARGET="${1:?Gebruik: $0 <hostname>}"
ALERTMANAGER_URL="${ALERTMANAGER_URL:?Zet ALERTMANAGER_URL}"
WEBHOOK_URL="${OPS_NOTIFY_WEBHOOK:?Zet OPS_NOTIFY_WEBHOOK}"
DURATION_MIN="${DURATION_MIN:-45}"

START_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
END_TIME="$(date -u -d "+${DURATION_MIN} minutes" +%Y-%m-%dT%H:%M:%SZ)"
SILENCE_ID=""

notify_ops() {
  local status="$1"
  local message="$2"
  curl -fsS -m 10 -X POST -H "Content-Type: application/json" \
    -d "{\"host\":\"${HOST_TARGET}\",\"status\":\"${status}\",\"message\":\"${message}\"}" \
    "${WEBHOOK_URL}" >/dev/null || true
}

cleanup_on_error() {
  notify_ops "FAILED" "Onderhoud op ${HOST_TARGET} mislukt; controleer logs (silence ${SILENCE_ID:-geen} actief tot ${END_TIME})."
}
trap cleanup_on_error ERR

echo "[1/4] Silence aanmaken in Alertmanager voor ${HOST_TARGET} (${DURATION_MIN} min)..."
SILENCE_PAYLOAD=$(jq -n \
  --arg host "${HOST_TARGET}" \
  --arg start "${START_TIME}" \
  --arg end "${END_TIME}" \
  '{
    matchers: [{name: "instance", value: ($host + ".*"), isRegex: true}],
    startsAt: $start,
    endsAt: $end,
    createdBy: "maintenance-automation",
    comment: "Gepland onderhoudsvenster"
  }')

SILENCE_ID=$(curl -fsS -m 10 -X POST -H "Content-Type: application/json" \
  -d "${SILENCE_PAYLOAD}" \
  "${ALERTMANAGER_URL}/api/v2/silences" | jq -r '.silenceID')

echo "Silence aangemaakt: ${SILENCE_ID}"

echo "[2/4] Patches uitrollen via Ansible..."
ansible-playbook -i inventory/prod.ini playbooks/patch-and-reboot.yml --limit "${HOST_TARGET}"

echo "[3/4] Healthcheck uitvoeren na onderhoud..."
curl -fsS -m 15 "https://${HOST_TARGET}/health" >/dev/null

echo "[4/4] Silence opheffen en succesmelding versturen..."
curl -fsS -m 10 -X DELETE "${ALERTMANAGER_URL}/api/v2/silence/${SILENCE_ID}" >/dev/null
notify_ops "OK" "Onderhoud op ${HOST_TARGET} geslaagd; healthcheck OK en silence opgeheven."
echo "Onderhoudsvenster op ${HOST_TARGET} succesvol afgerond."
```

## Voorbeeld

```text output
[1/4] Silence aanmaken in Alertmanager voor app-prod-01.intern (45 min)...
Silence aangemaakt: 4b7d2c10-6e81-4f90-b2a1-998877665544
[2/4] Patches uitrollen via Ansible...
PLAY RECAP *********************************************************************
app-prod-01.intern         : ok=7    changed=2    unreachable=0    failed=0
[3/4] Healthcheck uitvoeren na onderhoud...
[4/4] Silence opheffen en succesmelding versturen...
Onderhoudsvenster op app-prod-01.intern succesvol afgerond.
```

## Veelvoorkomende fouten

- **Een silence zonder eindtijd of veel te lange duur aanmaken**: Als een silence 24 uur openstaat en het script breekt af, mis je echte storingen na het venster. Houd de eindtijd strak gelijk aan het geplande venster (bijv. 45 minuten).
- **Silence direct opheffen terwijl het systeem nog kapot is**: Als je de `DELETE`-call in een algemene `EXIT`-trap zet zonder onderscheid tussen succes en falen, gaat de telefoon direct af voordat de meldingspipeline klaar is of mis je context. Hef de silence bij voorkeur alleen automatisch op na een geslaagde healthcheck, en stuur bij falen direct een expliciete escalatiemelding.
- **Verkeerde matcher-naam in Alertmanager**: Als Prometheus het label `instance` gebruikt inclusief poortnummer (`app-prod-01.intern:9100`), matcht een exacte string zonder `isRegex: true` geen enkele alert.
- **Geen pre-flight check op beschikbare schijfruimte**: Een volle `/boot`- of `/var`-partitie halverwege `apt upgrade` of `dnf update` laat een server onopstartbaar achter. Controleer vrije ruimte altijd als eerste stap in het playbook.

## Controle achteraf

Verifieer dat er geen actieve silences meer openstaan voor de gepatchte host en controleer de status van alle kritieke services.

```bash safe
curl -fsS "${ALERTMANAGER_URL}/api/v2/silences" | jq '.[] | select(.status.state=="active") | {id, comment, endsAt}'
ansible "${HOST_TARGET}" -i inventory/prod.ini -m shell -a "uptime && systemctl --failed --no-pager"
```
