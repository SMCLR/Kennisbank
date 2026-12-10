---
id: auto-itsm-topdesk-api-tickets-aanmaken
title: Incidenten en wijzigingen automatisch aanmaken en bijwerken via de TOPdesk REST API
category: automatisering
subcategory: ITSM en API-integraties
description: Incidenten en wijzigingsverzoeken idempotent aanmaken, opzoeken en bijwerken via de TOPdesk REST API met PowerShell en applicatiewachtwoorden.
kind: procedure
platform: PowerShell 7 / Platformonafhankelijk
difficulty: gemiddeld
tech: [PowerShell, TOPdesk API, REST, JSON]
tags: [TOPdesk, ITSM, REST API, incidenten, wijzigingen, PowerShell, automatisering, Basic Auth, idempotentie]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-rest-json, api-paginering-beheerintegraties, auto-itsm-servicenow-jira-api-integratie]
status: practice
errorcodes: []
source: TOPdesk API-documentatie | https://developers.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig incidenten of standaardwijzigingen overtypen vanuit monitoring, e-mail of scripts kost tijd en zorgt voor inconsistente registraties. Door de TOPdesk REST API te gebruiken maak je vanuit PowerShell automatisch tickets aan, voorkom je dubbele meldingen op basis van een extern kenmerk en werk je de voortgang bij zodra een script of herstelactie klaar is.

## Kernonderdelen en opties

TOPdesk gebruikt voor API-koppelingen bij voorkeur een behandelaar-account met een applicatiewachtwoord via HTTP Basic Authentication (`username:app-password` in Base64). Voor incidenten gebruik je `/tas/api/incidents` en voor wijzigingen `/tas/api/operatorChanges`.

| Endpoint / Parameter | Methode | Functie |
| --- | --- | --- |
| `/tas/api/incidents` | `GET` / `POST` | Incidenten ophalen (met `query`-filter) of nieuw incident aanmaken |
| `/tas/api/incidents/number/{nummer}` | `PUT` | Bestaand incident bijwerken op basis van meldingnummer (bijv. `I2612-0042`) |
| `/tas/api/operatorChanges` | `POST` | Nieuwe behandelaarswijziging registreren vanuit een template |
| `externalNumber` | JSON-veld | Unieke referentie uit monitoring of CI/CD om dubbele tickets te voorkomen |
| `action` | JSON-veld | Voegt een voortgangsregel toe aan de actielijst van het incident |
| `processingStatus` | JSON-veld | Werkt de voortgangsstatus bij (bijv. `In behandeling` of `Opgelost`) |

## Stappenplan en voorbeeldscript

Sla de TOPdesk-URL, gebruikersnaam en het applicatiewachtwoord op in omgevingsvariabelen of een geheimenkluis, nooit hardgecodeerd in het script. Controleer eerst of er al een open incident met hetzelfde `externalNumber` bestaat voordat je een nieuw ticket aanmaakt.

```powershell change
$baseUrl  = $env:TOPDESK_BASE_URL       # bijv. https://bedrijf.topdesk.net
$user     = $env:TOPDESK_API_USER       # bijv. svc-automation
$appPass  = $env:TOPDESK_APP_PASSWORD   # Applicatiewachtwoord uit TOPdesk

$pair    = "${user}:${appPass}"
$encoded = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($pair))
$headers = @{
    Authorization = "Basic $encoded"
    Accept        = 'application/json'
    'Content-Type' = 'application/json; charset=utf-8'
}

$externKenmerk = 'MON-SRVSQL01-DISK-C'

# 1. Controleren of er al een open incident bestaat voor dit kenmerk
$query = [uri]::EscapeDataString("externalNumber==$externKenmerk;completed==false")
$bestaand = Invoke-RestMethod -Method Get -Uri "$baseUrl/tas/api/incidents?query=$query" -Headers $headers

if ($bestaand -and $bestaand.Count -gt 0) {
    $nummer = $bestaand[0].number
    $updateBody = @{
        action = "Automatische update ($(Get-Date -Format 'yyyy-MM-dd HH:mm')): schijf C: nog steeds boven 90% bezetting."
    } | ConvertTo-Json -Depth 4

    $result = Invoke-RestMethod -Method Put `
        -Uri "$baseUrl/tas/api/incidents/number/$nummer" `
        -Headers $headers -Body $updateBody
    Write-Output "Bestaand incident bijgewerkt: $($result.number)"
}
else {
    $nieuwBody = @{
        callerLookup     = @{ email = 'monitoring@bedrijf.nl' }
        briefDescription = 'Schijfruimte C: boven 90% op SRVSQL01'
        request          = 'Automatisch gedetecteerd door monitoring. Controleer logbestanden en back-upmap.'
        externalNumber   = $externKenmerk
        category         = @{ name = 'Infrastructuur' }
        subcategory      = @{ name = 'Opslag' }
        impact           = @{ name = 'Afdeling' }
        urgency          = @{ name = 'Hoog' }
        operatorGroup    = @{ name = 'Systeembeheer' }
    } | ConvertTo-Json -Depth 5

    $result = Invoke-RestMethod -Method Post `
        -Uri "$baseUrl/tas/api/incidents" `
        -Headers $headers -Body $nieuwBody
    Write-Output "Nieuw incident aangemaakt: $($result.number)"
}
```

## Voorbeeld

```text output
Nieuw incident aangemaakt: I2612-0418

# Bij een tweede uitvoering met hetzelfde externalNumber:
Bestaand incident bijgewerkt: I2612-0418
```

## Veelvoorkomende fouten

- **HTTP 401 Unauthorized door gewoon wachtwoord**: TOPdesk blokkeert voor moderne API-integraties vaak reguliere behandelaarswachtwoorden. Maak in TOPdesk onder *Mijn instellingen > Applicatiewachtwoorden* een apart applicatiewachtwoord aan.
- **HTTP 400 Bad Request door ongeldige keuzelijstwaarde**: Velden zoals `category`, `impact` of `operatorGroup` moeten exact overeenkomen met de naam in TOPdesk (of via hun `id` worden meegegeven).
- **Dubbele incidenten bij herhaalde alerts**: Zonder zoekopdracht op `externalNumber` en `completed==false` maakt elke monitoring-check een nieuw ticket aan.
- **Ontbrekende UTF-8 tekenset**: Zonder `charset=utf-8` in de `Content-Type`-header raken diakritische tekens (zoals `ë` of `é`) verminkt in de omschrijving.

## Controle achteraf

Verifieer met een alleen-lezen `GET`-aanroep of het incident correct is geregistreerd, de juiste behandelaarsgroep heeft gekregen en bij heruitvoering idempotent blijft.

```powershell safe
$checkUri = "$env:TOPDESK_BASE_URL/tas/api/incidents/number/I2612-0418"
Invoke-RestMethod -Method Get -Uri $checkUri -Headers @{
    Authorization = "Basic $([Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("$($env:TOPDESK_API_USER):$($env:TOPDESK_APP_PASSWORD)")))"
    Accept        = 'application/json'
} | Select-Object number, briefDescription, @{N='Groep';E={$_.operatorGroup.name}}, completed
```

---
id: auto-itsm-servicenow-jira-api-integratie
title: Monitoring-alerts en CI/CD-releases geautomatiseerd koppelen aan Jira of ServiceNow tickets
category: automatisering
subcategory: ITSM en API-integraties
description: Webhook-meldingen uit monitoring en CI/CD-pipelines automatisch omzetten in Jira-issues of ServiceNow-wijzigingen via REST API's.
kind: script
platform: Python 3 / Linux / Platformonafhankelijk
difficulty: gemiddeld
tech: [Python, Jira REST API, ServiceNow Table API, Webhooks]
tags: [Jira, ServiceNow, ITSM, CI/CD, monitoring, webhooks, Python, REST API, releasebeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [webhooks-event-driven-automatisering, auto-itsm-topdesk-api-tickets-aanmaken, python-http-checker-webhook-melding-statuscode-latency]
status: practice
errorcodes: []
source: Atlassian Jira Cloud REST API v3 & ServiceNow REST API | https://developer.atlassian.com/cloud/jira/platform/rest/v3/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In DevOps-omgevingen ontstaan storingen in monitoring (zoals Prometheus Alertmanager of Zabbix) en wijzigingen in CI/CD-pipelines (zoals GitHub Actions of GitLab CI). Door deze gebeurtenissen rechtstreeks te koppelen aan Jira of ServiceNow ontstaat een volledig geautomatiseerde audittrail met directe terugkoppeling tussen deploys, alerts en tickets.

## Kernonderdelen en opties

Beide platformen bieden stabiele REST API's met JSON-payloads. In Jira Cloud werk je met Atlassian Document Format (ADF) voor beschrijvingen in API v3; in ServiceNow gebruik je de Table API op tabellen zoals `incident` of `change_request`.

| Platform | Endpoint | Authenticatie | Belangrijkste velden |
| --- | --- | --- | --- |
| Jira Cloud v3 | `POST /rest/api/3/issue` | Basic Auth (`email:api_token`) | `project.key`, `issuetype.name`, `summary`, `labels` |
| Jira Cloud v3 | `POST /rest/api/3/search/jql` | Basic Auth (`email:api_token`) | `jql` om openstaande dubbele issues op te sporen |
| ServiceNow | `POST /api/now/table/change_request` | Basic Auth of OAuth 2.0 Bearer | `short_description`, `type`, `assignment_group`, `u_external_id` |
| ServiceNow | `PATCH /api/now/table/change_request/{sys_id}` | Basic Auth of OAuth 2.0 Bearer | `state`, `work_notes`, `close_notes` |

## Stappenplan en voorbeeldscript

Het onderstaande Python-script verwerkt een CI/CD-release of monitoring-alert en maakt een Jira-issue of een ServiceNow-wijziging aan. Alle geheimen komen uit omgevingsvariabelen.

```python change
import os
import sys
import requests

TIMEOUT = 15


def create_jira_issue(summary: str, detail: str, label: str) -> str:
    base_url = os.environ["JIRA_BASE_URL"].rstrip("/")
    auth = (os.environ["JIRA_EMAIL"], os.environ["JIRA_API_TOKEN"])
    headers = {"Accept": "application/json", "Content-Type": "application/json"}

    # Controleer eerst op een bestaand open issue met hetzelfde label
    jql_payload = {
        "jql": f'project = OPS AND labels = "{label}" AND statusCategory != Done',
        "fields": ["key"],
        "maxResults": 1,
    }
    search = requests.post(
        f"{base_url}/rest/api/3/search/jql",
        json=jql_payload,
        auth=auth,
        headers=headers,
        timeout=TIMEOUT,
    )
    search.raise_for_status()
    issues = search.json().get("issues", [])
    if issues:
        return f"Bestaand Jira-issue gevonden: {issues[0]['key']}"

    payload = {
        "fields": {
            "project": {"key": "OPS"},
            "issuetype": {"name": "Incident"},
            "summary": summary,
            "labels": ["auto-alert", label],
            "description": {
                "type": "doc",
                "version": 1,
                "content": [
                    {
                        "type": "paragraph",
                        "content": [{"type": "text", "text": detail}],
                    }
                ],
            },
        }
    }
    resp = requests.post(
        f"{base_url}/rest/api/3/issue",
        json=payload,
        auth=auth,
        headers=headers,
        timeout=TIMEOUT,
    )
    resp.raise_for_status()
    return f"Nieuw Jira-issue aangemaakt: {resp.json()['key']}"


def create_servicenow_change(summary: str, release_tag: str) -> str:
    instance = os.environ["SNOW_INSTANCE_URL"].rstrip("/")
    token = os.environ["SNOW_OAUTH_TOKEN"]
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    payload = {
        "short_description": summary,
        "description": f"Geautomatiseerde standaardwijziging voor release {release_tag}.",
        "type": "standard",
        "assignment_group": "Platform Engineering",
        "work_notes": f"Pipeline gestart voor tag {release_tag}.",
    }
    resp = requests.post(
        f"{instance}/api/now/table/change_request",
        json=payload,
        headers=headers,
        timeout=TIMEOUT,
    )
    resp.raise_for_status()
    result = resp.json()["result"]
    return f"ServiceNow change aangemaakt: {result['number']} (sys_id={result['sys_id']})"


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "jira"
    if mode == "jira":
        print(create_jira_issue("API-latency > 2s op prod-eu", "P95 latency overschreed drempelwaarde 5 minuten lang.", "alert-api-latency"))
    else:
        print(create_servicenow_change("Deploy web-portal v2.14.0", "v2.14.0"))
```

## Voorbeeld

```text output
Nieuw Jira-issue aangemaakt: OPS-1842
ServiceNow change aangemaakt: CHG0034912 (sys_id=7a9c4b12db8a1010f3a9e1a2ca96194f)
```

## Veelvoorkomende fouten

- **Platte tekst sturen naar Jira API v3**: Het veld `description` accepteert in v3 geen gewone string maar vereist Atlassian Document Format (ADF). Platte tekst levert HTTP 400 op.
- **Ontbrekende rechten op ServiceNow-tabellen**: Het integratieaccount heeft specifieke rollen (zoals `itil` of een op maat gemaakte ACL op `change_request`) nodig; zonder deze rollen retourneert ServiceNow HTTP 403.
- **Geen timeout instellen in `requests`**: Zonder `timeout` kan een hangende ITSM-API een hele CI/CD-runner of webhook-worker blokkeren.
- **Alert-stormen zonder deduplicatie**: Zonder label- of `correlation_id`-controle maakt elke herhaalde webhook een nieuw ticket aan en overspoelt de servicedesk.

## Controle achteraf

Test het script eerst tegen een sandbox-project of dev-instantie en controleer of een tweede aanroep met hetzelfde label geen duplicaat aanmaakt.

```bash safe
python3 sync_itsm.py jira
python3 sync_itsm.py jira
```

---
id: auto-itsm-cmdb-auto-discovery-sync
title: Server- en VM-inventaris vanuit PowerShell/Ansible automatisch synchroniseren met een CMDB
category: automatisering
subcategory: CMDB en inventarisatie
description: Actuele hardware-, OS- en netwerkgegevens van Windows- en Linux-servers geautomatiseerd verzamelen en als Configuration Items naar een CMDB synchroniseren.
kind: procedure
platform: PowerShell 7 / Linux / Ansible
difficulty: gevorderd
tech: [PowerShell, Ansible, CMDB, REST API, JSON]
tags: [CMDB, auto-discovery, Ansible, PowerShell, Configuration Item, inventarisatie, synchronisatie, NetBox, ITSM]
wp: [P2-K1-W2, B1-K2-W1]
related: [powershell-rest-json, api-paginering-beheerintegraties, auto-itsm-topdesk-api-tickets-aanmaken]
status: practice
errorcodes: []
source: Ansible Facts & REST API Documentatie | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_vars_facts.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een handmatig bijgehouden CMDB raakt binnen weken verouderd door nieuwe VM's, RAM-uitbreidingen en OS-upgrades. Door servergegevens periodiek via PowerShell (Windows) en Ansible Facts (Linux) op te halen en op basis van een unieke sleutel (serienummer of UUID) naar de CMDB-API te synchroniseren, blijft de configuratiedatabase betrouwbaar voor impactanalyses en incidentbeheer.

## Kernonderdelen en opties

Een goede CMDB-sync gebruikt altijd een *upsert*-patroon (update als het CI bestaat, anders insert) en raakt alleen geautomatiseerd beheerde velden aan zodat handmatige velden zoals *Eigenaar* of *SLA-niveau* behouden blijven.

| Onderdeel | Bron / Methode | Doel |
| --- | --- | --- |
| `Get-CimInstance` | PowerShell (CIM/WinRM) | Haalt `Win32_ComputerSystem`, `Win32_OperatingSystem` en `Win32_BIOS` op |
| `ansible.builtin.setup` | Ansible Facts (SSH) | Verzamelt CPU, geheugen, distributie, kernel en IP-adressen op Linux |
| Unieke sleutel | BIOS UUID / Serienummer | Voorkomt dubbele CI's wanneer een hostnaam wijzigt |
| `PATCH` vs `POST` | CMDB REST API | Werkt bestaande CI's bij of maakt nieuwe CI's aan |
| Soft-delete / `last_seen` | Tijdstempelveld | Markeert verdwenen VM's als *Niet gezien* in plaats van direct te verwijderen |

## Stappenplan en voorbeeldscript

Hieronder staat eerst een PowerShell-script dat Windows-servers via CIM uitleest en naar een generieke CMDB-API (zoals NetBox, iTop of TOPdesk Asset Management) synchroniseert, gevolgd door een Ansible-playbook voor Linux-hosts.

```powershell change
$servers = @('SRVAPP01.bedrijf.local', 'SRVSQL01.bedrijf.local')
$cmdbUri = "$($env:CMDB_API_URL)/assets"
$headers = @{
    Authorization  = "Bearer $($env:CMDB_API_TOKEN)"
    'Content-Type' = 'application/json'
}

foreach ($server in $servers) {
    try {
        $cs   = Get-CimInstance -ComputerName $server -ClassName Win32_ComputerSystem -ErrorAction Stop
        $os   = Get-CimInstance -ComputerName $server -ClassName Win32_OperatingSystem -ErrorAction Stop
        $bios = Get-CimInstance -ComputerName $server -ClassName Win32_BIOS -ErrorAction Stop

        $payload = @{
            serial_number = $bios.SerialNumber.Trim()
            hostname      = $cs.DNSHostName
            os_name       = $os.Caption
            os_version    = $os.Version
            memory_gb     = [math]::Round($cs.TotalPhysicalMemory / 1GB, 1)
            cpu_count     = $cs.NumberOfLogicalProcessors
            last_seen     = (Get-Date).ToUniversalTime().ToString('o')
        }

        $bestaand = Invoke-RestMethod -Method Get -Uri "$cmdbUri?serial_number=$($payload.serial_number)" -Headers $headers
        $json = $payload | ConvertTo-Json -Depth 3

        if ($bestaand.results -and $bestaand.results.Count -gt 0) {
            $ciId = $bestaand.results[0].id
            Invoke-RestMethod -Method Patch -Uri "$cmdbUri/$ciId" -Headers $headers -Body $json | Out-Null
            Write-Output "Bijgewerkt: $($payload.hostname) (CI #$ciId)"
        }
        else {
            $nieuw = Invoke-RestMethod -Method Post -Uri $cmdbUri -Headers $headers -Body $json
            Write-Output "Aangemaakt: $($payload.hostname) (CI #$($nieuw.id))"
        }
    }
    catch {
        Write-Warning "Fout bij synchroniseren van ${server}: $($_.Exception.Message)"
    }
}
```

Voor Linux-servers verzamel je dezelfde kenmerken met Ansible Facts en stuur je die vanuit de control node naar de CMDB-API.

```yaml
- name: Synchroniseer Linux-servers met CMDB
  hosts: linux_servers
  gather_facts: true
  tasks:
    - name: Stuur server-facts naar CMDB-endpoint
      ansible.builtin.uri:
        url: "{{ lookup('env', 'CMDB_API_URL') }}/assets/upsert"
        method: POST
        headers:
          Authorization: "Bearer {{ lookup('env', 'CMDB_API_TOKEN') }}"
          Content-Type: "application/json"
        body_format: json
        body:
          serial_number: "{{ ansible_product_uuid }}"
          hostname: "{{ ansible_fqdn }}"
          os_name: "{{ ansible_distribution }} {{ ansible_distribution_version }}"
          memory_gb: "{{ (ansible_memtotal_mb / 1024) | round(1) }}"
          cpu_count: "{{ ansible_processor_vcpus }}"
          primary_ip: "{{ ansible_default_ipv4.address }}"
        status_code: [200, 201]
      delegate_to: localhost
```

## Voorbeeld

```text output
Bijgewerkt: SRVAPP01 (CI #1042)
Aangemaakt: SRVSQL01 (CI #1189)
```

## Veelvoorkomende fouten

- **Hostnaam als enige unieke sleutel gebruiken**: Wanneer een VM wordt hernoemd ontstaan dubbele CI's. Koppel altijd op BIOS UUID of hypervisor-ID.
- **Volledige `PUT` in plaats van `PATCH` gebruiken**: Een `PUT` overschrijft vaak alle velden, waardoor handmatig ingevulde gegevens zoals kostenplaats of contractnummer leeg raken.
- **Direct verwijderen bij onbereikbare host**: Een tijdelijk uitgeschakelde server of firewallstoring mag geen CI wissen. Werk een `last_seen`-datum bij en rapporteer verouderde CI's na bijvoorbeeld 30 dagen.
- **API-calls vanaf beheerde servers uitvoeren**: Voer de `uri`-taak in Ansible uit met `delegate_to: localhost`, zodat individuele productieservers geen toegang tot het CMDB-token nodig hebben.

## Controle achteraf

Controleer in de CMDB het aantal bijgewerkte CI's met een recente `last_seen`-waarde en draai een dry-run van het Ansible-playbook in `--check`-modus om de inventaris zonder wijzigingen te testen.

```bash safe
ansible-playbook -i inventory.ini sync-cmdb.yml --check --diff
```

---
id: auto-chatops-slack-teams-slash-commands
title: ChatOps opzetten: statuschecks en goedgekeurde beheeracties starten vanuit Teams of Slack met auditlog
category: automatisering
subcategory: ChatOps
description: Veilige slash-commands en webhook-handlers bouwen in Python voor Slack of Microsoft Teams inclusief handtekeningverificatie, autorisatie en auditlogging.
kind: procedure
platform: Python 3 / Linux / Platformonafhankelijk
difficulty: gevorderd
tech: [Python, FastAPI, Slack API, Microsoft Teams, HMAC]
tags: [ChatOps, Slack, Microsoft Teams, slash-commands, webhook, HMAC, auditlog, FastAPI, autorisatie]
wp: [P2-K1-W2, B1-K3-W2]
related: [webhooks-event-driven-automatisering, auto-itsm-statuspage-incident-api-updates, auto-itsm-servicenow-jira-api-integratie]
status: practice
errorcodes: []
source: Slack API Verifying Requests & FastAPI Documentatie | https://api.slack.com/authentication/verifying-requests-from-slack | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met ChatOps starten beheerders veelvoorkomende statuschecks of vooraf goedgekeurde beheeracties (zoals een service-status opvragen of een cache legen) direct vanuit een gezamenlijk kanaal in Slack of Microsoft Teams. Het hele team ziet direct wie welke actie uitvoert en wat het resultaat is, terwijl elke opdracht wordt geverifieerd en vastgelegd in een gestructureerd auditlog.

## Kernonderdelen en opties

Omdat ChatOps-endpoints bereikbaar zijn via HTTPS, zijn cryptografische handtekeningcontrole, een strikte allowlist van toegestane gebruikers/acties en snelle asynchrone verwerking (binnen 3 seconden reageren op Slack) essentieel.

| Onderdeel | Functie | Beveiligingseis |
| --- | --- | --- |
| `X-Slack-Signature` (HMAC-SHA256) | Bewijst dat het verzoek echt van Slack komt | Controleer timestamp (< 5 min oud) tegen replay-aanvallen |
| Allowlist van opdrachten | Beperkt uitvoerbare acties tot vaste namen | Geef nooit ruwe gebruikersinvoer door aan een shell |
| RBAC / Gebruikerslijst | Controleert of de Slack/Teams-gebruiker bevoegd is | Scheid leesacties (`status`) van wijzigingsacties (`restart`) |
| Gestructureerd auditlog (JSON) | Registreert tijdstip, gebruiker, actie en uitkomst | Schrijf naar centrale SIEM of append-only logbestand |
| `response_url` / achtergrondtaak | Voorkomt 3-seconden timeout bij langere taken | Stuur direct een ontvangstbevestiging en post het resultaat later |

## Stappenplan en voorbeeldscript

Het volgende FastAPI-script ontvangt een Slack slash-command (`/ops status web-api`), valideert de HMAC-SHA256-handtekening, controleert of de gebruiker op de allowlist staat, schrijft een JSON-auditregel en voert alleen vooraf gedefinieerde acties uit.

```python change
import hashlib
import hmac
import json
import os
import time
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Request

app = FastAPI()

SIGNING_SECRET = os.environ["SLACK_SIGNING_SECRET"].encode("utf-8")
ALLOWED_USERS = set(os.environ.get("CHATOPS_ALLOWED_USERS", "U01ADMIN1,U02OPS02").split(","))
AUDIT_LOG_PATH = os.environ.get("CHATOPS_AUDIT_LOG", "/var/log/chatops-audit.jsonl")


def verify_slack_signature(timestamp: str, signature: str, body: bytes) -> bool:
    if not timestamp or not signature:
        return False
    if abs(time.time() - int(timestamp)) > 300:
        return False
    basestring = f"v0:{timestamp}:".encode("utf-8") + body
    expected = "v0=" + hmac.new(SIGNING_SECRET, basestring, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def write_audit(user_id: str, user_name: str, action: str, target: str, status: str) -> None:
    record = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "user_id": user_id,
        "user_name": user_name,
        "action": action,
        "target": target,
        "status": status,
    }
    with open(AUDIT_LOG_PATH, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(record) + "\n")


@app.post("/slack/ops")
async def handle_ops_command(request: Request):
    raw_body = await request.body()
    ts = request.headers.get("X-Slack-Request-Timestamp", "")
    sig = request.headers.get("X-Slack-Signature", "")

    if not verify_slack_signature(ts, sig, raw_body):
        raise HTTPException(status_code=401, detail="Ongeldige handtekening")

    form = await request.form()
    user_id = str(form.get("user_id", ""))
    user_name = str(form.get("user_name", "onbekend"))
    parts = str(form.get("text", "")).strip().split()

    if user_id not in ALLOWED_USERS:
        write_audit(user_id, user_name, " ".join(parts), "-", "denied")
        return {"response_type": "ephemeral", "text": "Geen rechten voor /ops-commando's."}

    if len(parts) != 2 or parts[0] not in {"status", "clear-cache"}:
        return {"response_type": "ephemeral", "text": "Gebruik: /ops <status|clear-cache> <service>"}

    action, target = parts
    if target not in {"web-api", "worker-queue"}:
        return {"response_type": "ephemeral", "text": f"Onbekende of niet-toegestane service: {target}"}

    write_audit(user_id, user_name, action, target, "executed")
    return {
        "response_type": "in_channel",
        "text": f"Actie `{action}` op `{target}` gestart door @{user_name} en vastgelegd in het auditlog.",
    }
```

## Voorbeeld

```text output
# Antwoord in Slack-kanaal:
Actie `status` op `web-api` gestart door @j.devries en vastgelegd in het auditlog.

# Regel in /var/log/chatops-audit.jsonl:
{"timestamp": "2026-12-09T10:14:22.418201+00:00", "user_id": "U01ADMIN1", "user_name": "j.devries", "action": "status", "target": "web-api", "status": "executed"}
```

## Veelvoorkomende fouten

- **Commando-injectie door directe shell-aanroep**: Gebruikersinvoer uit chat mag nooit rechtstreeks in `subprocess.run(..., shell=True)` worden geplakt. Gebruik altijd een vaste allowlist voor zowel actie als doelobject.
- **Slack 3-seconden timeout (`operation_timeout`)**: Duurt een beheeractie langer dan 3 seconden, start deze dan als achtergrondtaak (`BackgroundTasks` in FastAPI) en stuur het eindresultaat naar `response_url`.
- **Geen `hmac.compare_digest` gebruiken**: Een gewone `==`-vergelijking op handtekeningen is gevoelig voor timing-aanvallen; gebruik altijd constant-time vergelijking.
- **Vergeten van Teams/Slack kanaalbeperking**: Beperk destructieve acties niet alleen op gebruiker, maar bij voorkeur ook op een specifiek beheer-kanaal (`channel_id`) of vereis een tweede goedkeuringsknop.

## Controle achteraf

Test het endpoint lokaal met een ongeldige handtekening (moet HTTP 401 opleveren) en controleer of het auditlogbestand gevuld wordt met geldige JSON-regels.

```bash safe
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://127.0.0.1:8000/slack/ops -d "text=status web-api"
tail -n 5 /var/log/chatops-audit.jsonl
```

---
id: auto-itsm-sla-rapportage-automatisch-python
title: Maandelijkse SLA- en incidentrapportages automatisch samenstellen vanuit ITSM-API naar PDF/HTML
category: automatisering
subcategory: Python
description: Incidentgegevens uit een ITSM-API ophalen met Python, SLA-percentages en MTTR berekenen en een maandrapport genereren als HTML en PDF.
kind: script
platform: Python 3 / Linux / Windows
difficulty: gemiddeld
tech: [Python, REST API, Jinja2, WeasyPrint, HTML]
tags: [Python, SLA, rapportage, ITSM, MTTR, Jinja2, PDF, HTML, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [api-paginering-beheerintegraties, powershell-html-rapport-css-mail-genereren, auto-itsm-topdesk-api-tickets-aanmaken]
status: practice
errorcodes: []
source: Jinja2 & WeasyPrint Documentatie | https://doc.courtbouillon.org/weasyprint/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Maandelijkse SLA-rapportages worden vaak handmatig samengesteld door CSV-exports in Excel te bewerken en tabellen naar Word te kopiëren. Met Python haal je de gesloten incidenten direct uit de ITSM-API op, bereken je reproduceerbaar het SLA-nalevingspercentage en de gemiddelde oplostijd (MTTR), en genereer je automatisch een verzendklaar HTML- en PDF-rapport.

## Kernonderdelen en opties

Splits het proces in drie overzichtelijke lagen: gegevens ophalen (inclusief paginering), KPI's berekenen en het rapport renderen via een template.

| Onderdeel | Bibliotheek / Functie | Doel |
| --- | --- | --- |
| Gegevens ophalen | `requests` met paginering | Alle afgeronde incidenten van de afgelopen maand ophalen |
| KPI-berekening | `datetime`, `statistics.mean` | SLA-percentage, MTTR (uren) en top-categorieën berekenen |
| HTML-sjabloon | `jinja2.Template` | Gegevens scheiden van opmaak met automatische HTML-escaping |
| PDF-conversie | `weasyprint.HTML` | HTML-rapport direct omzetten naar drukklare PDF |
| Planning | Cron of GitHub Actions / Task Scheduler | Automatisch draaien op de eerste werkdag van de maand |

## Stappenplan en voorbeeldscript

Installeer vooraf de benodigde pakketten (`pip install requests jinja2 weasyprint`). Het script haalt gepagineerde incidenten op, berekent de SLA-statistieken per prioriteit en schrijft zowel een HTML- als een PDF-bestand weg.

```python change
import os
from collections import Counter
from datetime import datetime
from statistics import mean
import requests
from jinja2 import Environment, BaseLoader, select_autoescape
from weasyprint import HTML

API_URL = os.environ["ITSM_API_URL"].rstrip("/")
API_TOKEN = os.environ["ITSM_API_TOKEN"]
MONTH_LABEL = os.environ.get("REPORT_MONTH", "2026-11")

TEMPLATE_STR = """<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<style>
  body { font-family: Arial, sans-serif; color: #1f2937; margin: 24px; }
  h1 { color: #0f172a; border-bottom: 2px solid #2563eb; padding-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
  th { background-color: #f1f5f9; }
</style>
</head>
<body>
  <h1>Maandelijkse SLA-rapportage ({{ month }})</h1>
  <p>Totaal opgeloste incidenten: <strong>{{ total }}</strong> |
     Binnen SLA: <strong>{{ sla_pct }}%</strong> |
     Gemiddelde oplostijd (MTTR): <strong>{{ mttr_hours }} uur</strong></p>
  <h2>Verdeling per categorie</h2>
  <table>
    <tr><th>Categorie</th><th>Aantal</th></tr>
    {% for cat, count in top_categories %}
    <tr><td>{{ cat }}</td><td>{{ count }}</td></tr>
    {% endfor %}
  </table>
</body>
</html>
"""


def fetch_incidents(month_prefix: str) -> list[dict]:
    headers = {"Authorization": f"Bearer {API_TOKEN}", "Accept": "application/json"}
    items: list[dict] = []
    page = 1
    while True:
        resp = requests.get(
            f"{API_URL}/incidents",
            headers=headers,
            params={"closed_month": month_prefix, "page": page, "page_size": 100},
            timeout=20,
        )
        resp.raise_for_status()
        batch = resp.json().get("items", [])
        if not batch:
            break
        items.extend(batch)
        page += 1
    return items


def build_report(incidents: list[dict], month_label: str) -> None:
    total = len(incidents)
    within_sla = sum(1 for i in incidents if i.get("sla_met") is True)
    sla_pct = round((within_sla / total) * 100, 1) if total else 100.0

    durations_h = []
    for inc in incidents:
        opened = datetime.fromisoformat(inc["opened_at"])
        closed = datetime.fromisoformat(inc["closed_at"])
        durations_h.append((closed - opened).total_seconds() / 3600)

    mttr_hours = round(mean(durations_h), 2) if durations_h else 0.0
    top_categories = Counter(i.get("category", "Onbekend") for i in incidents).most_common(5)

    env = Environment(loader=BaseLoader(), autoescape=select_autoescape(["html"]))
    html_out = env.from_string(TEMPLATE_STR).render(
        month=month_label,
        total=total,
        sla_pct=sla_pct,
        mttr_hours=mttr_hours,
        top_categories=top_categories,
    )

    html_path = f"sla-rapport-{month_label}.html"
    pdf_path = f"sla-rapport-{month_label}.pdf"
    with open(html_path, "w", encoding="utf-8") as fh:
        fh.write(html_out)
    HTML(string=html_out).write_pdf(pdf_path)
    print(f"Rapport gegenereerd: {html_path} en {pdf_path} (SLA: {sla_pct}%, n={total})")


if __name__ == "__main__":
    data = fetch_incidents(MONTH_LABEL)
    build_report(data, MONTH_LABEL)
```

## Voorbeeld

```text output
Rapport gegenereerd: sla-rapport-2026-11.html en sla-rapport-2026-11.pdf (SLA: 96.4%, n=194)
```

## Veelvoorkomende fouten

- **Tijdzoneverschillen bij `fromisoformat`**: Mengt de API lokale tijden en UTC (`Z` of `+00:00`), dan gooit Python een `TypeError` bij aftrekken. Normaliseer alle tijdstempels naar UTC.
- **Alleen de eerste pagina ophalen**: Veel ITSM-API's geven standaard maximaal 50 of 100 records terug. Zonder pagineringslus mis je een groot deel van de maandcijfers.
- **Delen door nul in rustige maanden**: Als `total == 0` faalt `within_sla / total` zonder voorwaarde; vang dit expliciet af.
- **Ontbrekende systeem-bibliotheken voor WeasyPrint**: Op minimale Linux-containers vereist WeasyPrint bibliotheken zoals `libpango` en `libcairo`; installeer deze in het container-image.

## Controle achteraf

Controleer of zowel het HTML- als het PDF-bestand niet leeg zijn en vergelijk het totaalaantal incidenten steekproefsgewijs met het ITSM-dashboard.

```bash safe
ls -lh sla-rapport-2026-11.html sla-rapport-2026-11.pdf
```

---
id: auto-itsm-onboarding-ticket-orchestratie
title: Nieuwe medewerker-aanvraag automatisch vertalen naar AD/Entra-account, groepen, licentie en melding
category: automatisering
subcategory: Bedrijfsproces-automatisering
description: Goedgekeurde HR- of ITSM-aanvragen voor nieuwe medewerkers idempotent omzetten in een Microsoft Entra ID-account, beveiligingsgroepen, licentie en terugkoppeling.
kind: procedure
platform: PowerShell 7 / Microsoft Entra ID
difficulty: gevorderd
tech: [PowerShell, Microsoft Graph, Entra ID, ITSM API]
tags: [onboarding, Entra ID, Microsoft Graph, PowerShell, licenties, groepen, ITSM, orchestratie, IAM]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-itsm-offboarding-toegang-intrekken-script, powershell-active-directory-bulk-onderhoud, auto-itsm-topdesk-api-tickets-aanmaken]
status: practice
errorcodes: []
source: Microsoft Graph PowerShell SDK | https://learn.microsoft.com/en-us/powershell/microsoftgraph/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het handmatig aanmaken van gebruikersaccounts, toewijzen van afdelingsgroepen, koppelen van Microsoft 365-licenties en terugmelden in een ITSM-ticket is tijdrovend en foutgevoelig. Met een geautomatiseerde onboarding-orchestratie vertaal je een goedgekeurd aanvraagticket (JSON vanuit HR of ITSM) reproduceerbaar naar een volledig ingericht Entra ID-account met een auditbare terugkoppeling.

## Kernonderdelen en opties

Gebruik een rolmapping-tabel (afdeling/functie naar groepen en licentie-SKU) in plaats van losse `if`-blokken, zodat nieuwe functies zonder codewijziging kunnen worden toegevoegd.

| Stap | Microsoft Graph Cmdlet | Functie |
| --- | --- | --- |
| Verbinding | `Connect-MgGraph` | Authenticatie via Managed Identity of App Registration met certificaat |
| Bestaand checken | `Get-MgUser -Filter` | Controleert of de UPN al bestaat voor idempotente uitvoering |
| Account aanmaken | `New-MgUser` | Maakt het Entra ID-account aan met `UsageLocation` en tijdelijk wachtwoord |
| Groepen koppelen | `New-MgGroupMember` | Voegt gebruiker toe aan rol- en afdelingsgroepen |
| Licentie toekennen | `Set-MgUserLicense` | Wijst de juiste SKU-ID toe (bijv. Microsoft 365 Business Premium) |
| Terugkoppeling | `Invoke-RestMethod` | Schrijft de aangemaakte UPN en status terug in het ITSM-ticket |

## Stappenplan en voorbeeldscript

Het script leest een goedgekeurde onboarding-aanvraag (bijv. uit een ITSM-webhook of JSON-bestand), controleert of de gebruiker al bestaat, maakt het account aan met een sterk willekeurig eenmalig wachtwoord, wijst groepen en licentie toe en meldt de voortgang terug.

```powershell change
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)]
    [string]$TicketId,
    [Parameter(Mandatory)]
    [string]$Voornaam,
    [Parameter(Mandatory)]
    [string]$Achternaam,
    [Parameter(Mandatory)]
    [ValidateSet('ICT', 'Finance', 'Sales')]
    [string]$Afdeling
)

# Mapping van afdeling naar Entra ID Group-ID's en Licentie SKU-ID
$rolProfielen = @{
    ICT     = @{ Groepen = @('11111111-aaaa-bbbb-cccc-000000000001'); SkuId = 'cbdc14ab-d96c-4c30-b9f4-6ada7cdc1d46' }
    Finance = @{ Groepen = @('11111111-aaaa-bbbb-cccc-000000000002'); SkuId = 'cbdc14ab-d96c-4c30-b9f4-6ada7cdc1d46' }
    Sales   = @{ Groepen = @('11111111-aaaa-bbbb-cccc-000000000003'); SkuId = 'cbdc14ab-d96c-4c30-b9f4-6ada7cdc1d46' }
}

$upn = ("{0}.{1}@bedrijf.nl" -f $Voornaam.ToLower(), $Achternaam.ToLower()) -replace '\s+', ''
$profiel = $rolProfielen[$Afdeling]

# 1. Controleer of gebruiker al bestaat (idempotent)
$bestaand = Get-MgUser -Filter "userPrincipalName eq '$upn'" -ErrorAction SilentlyContinue
if ($null -eq $bestaand) {
    $tempPass = -join ((33..126) | Get-Random -Count 18 | ForEach-Object { [char]$_ })
    $userParams = @{
        AccountEnabled    = $true
        DisplayName       = "$Voornaam $Achternaam"
        GivenName         = $Voornaam
        Surname           = $Achternaam
        Department        = $Afdeling
        UsageLocation     = 'NL'
        MailNickname      = ($upn -split '@')[0]
        UserPrincipalName = $upn
        PasswordProfile   = @{
            Password                      = $tempPass
            ForceChangePasswordNextSignIn = $true
        }
    }
    if ($PSCmdlet.ShouldProcess($upn, 'Nieuw Entra ID-account aanmaken')) {
        $gebruiker = New-MgUser @userParams
        Write-Output "Account aangemaakt: $($gebruiker.UserPrincipalName) ($($gebruiker.Id))"
    }
}
else {
    $gebruiker = $bestaand
    Write-Output "Account bestond al: $($gebruiker.UserPrincipalName) ($($gebruiker.Id))"
}

# 2. Groepen toewijzen
foreach ($groepId in $profiel.Groepen) {
    $leden = Get-MgGroupMember -GroupId $groepId -All
    if ($leden.Id -notcontains $gebruiker.Id -and $PSCmdlet.ShouldProcess($groepId, "Toevoegen $upn")) {
        New-MgGroupMember -GroupId $groepId -DirectoryObjectId $gebruiker.Id
        Write-Output "Toegevoegd aan groep: $groepId"
    }
}

# 3. Licentie toekennen
if ($PSCmdlet.ShouldProcess($upn, "Licentie $($profiel.SkuId) toewijzen")) {
    Set-MgUserLicense -UserId $gebruiker.Id -AddLicenses @(@{ SkuId = $profiel.SkuId }) -RemoveLicenses @() | Out-Null
    Write-Output "Licentie toegewezen aan $upn (Ticket $TicketId)"
}
```

## Voorbeeld

```text output
Account aangemaakt: sanne.bakker@bedrijf.nl (9b4d2e10-7c11-4f8a-91d2-8a4f02c1b301)
Toegevoegd aan groep: 11111111-aaaa-bbbb-cccc-000000000001
Licentie toegewezen aan sanne.bakker@bedrijf.nl (Ticket I2612-0501)
```

## Veelvoorkomende fouten

- **`UsageLocation` vergeten bij `New-MgUser`**: Zonder geldige tweecijferige landcode (zoals `NL`) weigert Microsoft Graph elke licentietoewijzing via `Set-MgUserLicense`.
- **Tijdelijk wachtwoord in het ITSM-ticket loggen**: Schrijf nooit het gegenereerde wachtwoord terug naar het ticket of logbestand; lever dit via een Temporary Access Pass (TAP) of beveiligd kanaal aan de manager.
- **Geen naamconflicten afhandelen**: Bij twee medewerkers met dezelfde voor- en achternaam overschrijft een naïef script mogelijk de verkeerde gebruiker. Gebruik altijd een uniek personeelsnummer (`EmployeeId`) om botsingen te detecteren.
- **Onvoldoende Graph-permissies**: De app-registratie heeft minimaal `User.ReadWrite.All`, `GroupMember.ReadWrite.All` en `Directory.ReadWrite.All` (of specifieke licentierechten) nodig.

## Controle achteraf

Test het script eerst met `-WhatIf` en controleer na een echte uitvoering of de gebruiker, groepslidmaatschappen en licentie actief zijn in Entra ID.

```powershell safe
Get-MgUser -UserId 'sanne.bakker@bedrijf.nl' -Property DisplayName,Department,UsageLocation,AccountEnabled |
    Select-Object DisplayName, Department, UsageLocation, AccountEnabled
Get-MgUserLicenseDetail -UserId 'sanne.bakker@bedrijf.nl' | Select-Object SkuPartNumber
```

---
id: auto-itsm-offboarding-toegang-intrekken-script
title: Geautomatiseerde uitdiensttreding: sessies intrekken, account blokkeren, mailbox omzetten en loggen
category: automatisering
subcategory: Bedrijfsproces-automatisering
description: Volledige offboarding-workflow in PowerShell om een Entra ID-account te blokkeren, actieve tokens in te trekken, de Exchange Online-mailbox om te zetten en alles te loggen.
kind: script
platform: PowerShell 7 / Microsoft 365
difficulty: gevorderd
tech: [PowerShell, Microsoft Graph, Exchange Online, Entra ID]
tags: [offboarding, leaver, Entra ID, Exchange Online, sessies intrekken, shared mailbox, PowerShell, security, auditlog]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-offboarding-leaver-script-rollback, auto-itsm-onboarding-ticket-orchestratie, powershell-active-directory-bulk-onderhoud]
status: practice
errorcodes: []
source: Microsoft Learn Entra ID & Exchange Online PowerShell | https://learn.microsoft.com/en-us/microsoft-365/admin/add-users/remove-former-employee | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een uitdiensttreding (of directe beëindiging) moet de toegang van een vertrekkende medewerker direct, volledig en aantoonbaar worden ingetrokken. Door het blokkeren van het account, intrekken van verversingstokens, omzetten van de mailbox naar een gedeelde mailbox, vrijgeven van licenties en vastleggen in een auditlog te automatiseren voorkom je vergeten stappen en datalekken.

## Kernonderdelen en opties

De volgorde van acties is cruciaal: blokkeer eerst het aanmelden en trek actieve sessies in, zet daarna pas de mailbox om naar `Shared` en verwijder als laatste de licentie (anders wordt de mailbox losgekoppeld).

| Stap | Cmdlet | Effect |
| --- | --- | --- |
| 1. Aanmelden blokkeren | `Update-MgUser -AccountEnabled:$false` | Voorkomt nieuwe logins in Entra ID en gekoppelde SaaS-apps |
| 2. Sessies intrekken | `Revoke-MgUserSignInSession` | Maakt alle bestaande refresh tokens ongeldig op laptops en mobiel |
| 3. Mailbox omzetten | `Set-Mailbox -Type Shared` | Behoudt e-mailarchief zonder dat een gebruikerslicentie nodig is |
| 4. Verbergen in GAL | `Set-Mailbox -HiddenFromAddressListsEnabled $true` | Haalt de vertrokken medewerker uit het globale adresboek |
| 5. Licenties verwijderen | `Set-MgUserLicense -RemoveLicenses` | Geeft betaalde Microsoft 365-licenties direct vrij |
| 6. Auditlog opslaan | `ConvertTo-Json` / `Add-Content` | Bewaart tijdstip, ticketnummer en uitgevoerde stappen voor audits |

## Stappenplan en voorbeeldscript

Verbind vooraf met zowel Microsoft Graph (`Connect-MgGraph`) als Exchange Online (`Connect-ExchangeOnline`). Gebruik `SupportsShouldProcess` zodat het script altijd eerst veilig met `-WhatIf` getest kan worden.

```powershell change
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)]
    [string]$UserPrincipalName,
    [Parameter(Mandatory)]
    [string]$TicketId,
    [string]$LogPad = 'C:\Beheer\Logs\offboarding-audit.jsonl'
)

$stappen = [System.Collections.Generic.List[string]]::new()
$gebruiker = Get-MgUser -UserId $UserPrincipalName -Property Id,DisplayName,AccountEnabled -ErrorAction Stop

# 1. Account blokkeren
if ($PSCmdlet.ShouldProcess($UserPrincipalName, 'Account blokkeren')) {
    Update-MgUser -UserId $gebruiker.Id -AccountEnabled:$false
    $stappen.Add('AccountDisabled')
}

# 2. Actieve aanmeldsessies intrekken
if ($PSCmdlet.ShouldProcess($UserPrincipalName, 'Alle aanmeldsessies intrekken')) {
    Revoke-MgUserSignInSession -UserId $gebruiker.Id | Out-Null
    $stappen.Add('SessionsRevoked')
}

# 3. Mailbox omzetten naar Shared en verbergen uit adresboek
$mailbox = Get-Mailbox -Identity $UserPrincipalName -ErrorAction SilentlyContinue
if ($mailbox -and $PSCmdlet.ShouldProcess($UserPrincipalName, 'Mailbox omzetten naar Shared')) {
    Set-Mailbox -Identity $UserPrincipalName -Type Shared -HiddenFromAddressListsEnabled $true
    $stappen.Add('MailboxConvertedToShared')
}

# 4. Toegewezen licenties verwijderen (alleen na omzetten mailbox)
$licenties = (Get-MgUserLicenseDetail -UserId $gebruiker.Id).SkuId
if ($licenties -and $PSCmdlet.ShouldProcess($UserPrincipalName, "Verwijderen van $($licenties.Count) licentie(s)")) {
    Set-MgUserLicense -UserId $gebruiker.Id -AddLicenses @() -RemoveLicenses $licenties | Out-Null
    $stappen.Add("LicensesRemoved:$($licenties.Count)")
}

# 5. Auditregel wegschrijven
$auditEntry = [ordered]@{
    timestamp = (Get-Date).ToUniversalTime().ToString('o')
    ticket    = $TicketId
    upn       = $UserPrincipalName
    operator  = $env:USERNAME
    actions   = $stappen
}
if (-not $WhatIfPreference) {
    $auditEntry | ConvertTo-Json -Compress | Add-Content -Path $LogPad -Encoding utf8
}
Write-Output "Offboarding afgerond voor $UserPrincipalName ($($stappen -join ', '))"
```

## Voorbeeld

```text output
Offboarding afgerond voor pieter.jansen@bedrijf.nl (AccountDisabled, SessionsRevoked, MailboxConvertedToShared, LicensesRemoved:2)
```

## Veelvoorkomende fouten

- **Licentie verwijderen vóór mailbox-conversie**: Zodra de Exchange Online-licentie wordt verwijderd voordat de mailbox `Shared` is, komt de mailbox in een soft-deleted staat terecht. Wacht altijd tot `Set-Mailbox -Type Shared` geslaagd is.
- **Mailbox groter dan 50 GB**: Een gedeelde mailbox zonder licentie ondersteunt maximaal 50 GB (zonder online archief). Controleer vooraf de mailboxgrootte met `Get-MailboxStatistics` voordat je de licentie weghaalt.
- **Alleen wachtwoord wijzigen zonder sessies in te trekken**: Bestaande OAuth-sessies op mobiele apps kunnen nog geruime tijd doorwerken zonder `Revoke-MgUserSignInSession`.
- **Hybride Active Directory vergeten**: Wordt de gebruiker gesynchroniseerd vanuit on-premises AD via Entra Connect, blokkeer het account dan ook (en primair) in on-premises AD met `Disable-ADAccount`, anders overschrijft de volgende sync de blokkade.

## Controle achteraf

Verifieer direct dat aanmelden geblokkeerd is, geen betaalde licenties meer zijn gekoppeld en de mailbox het type `SharedMailbox` heeft.

```powershell safe
Get-MgUser -UserId 'pieter.jansen@bedrijf.nl' -Property AccountEnabled | Select-Object UserPrincipalName, AccountEnabled
Get-Mailbox -Identity 'pieter.jansen@bedrijf.nl' | Select-Object UserPrincipalName, RecipientTypeDetails, HiddenFromAddressListsEnabled
```

---
id: auto-itsm-wachtwoord-verloop-notificatie-bot
title: Proactieve herinneringen sturen aan gebruikers vóór wachtwoord- of certificaatverloop
category: automatisering
subcategory: PowerShell
description: Dagelijks verlopen of bijna verlopen Active Directory-wachtwoorden en Entra ID app-secrets/certificaten detecteren en proactief een melding versturen.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Active Directory, Microsoft Graph, Webhooks, SMTP]
tags: [wachtwoordverloop, certificaten, app-secret, notificatie, Active Directory, Entra ID, PowerShell, proactief beheer]
wp: [P2-K1-W2, B1-K2-W1]
related: [powershell-active-directory-bulk-onderhoud, webhooks-event-driven-automatisering, powershell-html-rapport-css-mail-genereren]
status: practice
errorcodes: []
source: Microsoft Learn ActiveDirectory Module & Graph Applications | https://learn.microsoft.com/en-us/powershell/module/activedirectory/get-aduser | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verlopen gebruikerswachtwoorden leiden op maandagochtend tot een piek aan servicedesktickets, terwijl een verlopen client secret of certificaat van een Entra ID App Registration complete integraties plotseling laat uitvallen. Een dagelijkse notificatiebot controleert beide bronnen en waarschuwt gebruikers of beheerders op vaste drempeldagen (bijvoorbeeld 30, 14 en 3 dagen vooraf).

## Kernonderdelen en opties

Door alleen op exacte drempeldagen te melden voorkom je meldingsmoeheid (spam), terwijl elke betrokkene toch tijdig actie onderneemt.

| Controledoel | Bron / Cmdlet | Belangrijkste eigenschap |
| --- | --- | --- |
| AD-gebruikerswachtwoorden | `Get-ADUser` (RSAT) | `msDS-UserPasswordExpiryTimeComputed` (berekende verloopdatum incl. PSO's) |
| Entra ID App Secrets | `Get-MgApplication` | `PasswordCredentials.EndDateTime` |
| Entra ID Certificaten | `Get-MgApplication` | `KeyCredentials.EndDateTime` |
| Drempeldagen | Array `@(30, 14, 7, 3, 1)` | Voorkomt dagelijkse dubbele herinneringen |
| Meldingskanaal | Teams/Slack webhook of Graph Mail | Persoonlijke mail voor gebruikers, beheer-kanaal voor app-secrets |

## Stappenplan en voorbeeldscript

Het eerste deel controleert bijna verlopen AD-wachtwoorden via het berekende attribuut `msDS-UserPasswordExpiryTimeComputed` (houdt automatisch rekening met Fine-Grained Password Policies). Het tweede deel controleert bijna verlopen Entra ID app-secrets en stuurt een samenvatting naar een webhook.

```powershell safe
$drempelDagen = @(14, 7, 3, 1)
$nu = Get-Date

# 1. Active Directory wachtwoorden die bijna verlopen
$adGebruikers = Get-ADUser -Filter { Enabled -eq $true -and PasswordNeverExpires -eq $false } `
    -Properties DisplayName, EmailAddress, 'msDS-UserPasswordExpiryTimeComputed'

$wachtwoordMeldingen = foreach ($u in $adGebruikers) {
    $rawExpiry = $u.'msDS-UserPasswordExpiryTimeComputed'
    if (-not $rawExpiry -or $rawExpiry -eq 0 -or $rawExpiry -eq [Int64]::MaxValue) { continue }

    $verloopDatum = [DateTime]::FromFileTime($rawExpiry)
    $dagenOver = [math]::Ceiling(($verloopDatum - $nu).TotalDays)

    if ($drempelDagen -contains $dagenOver) {
        [PSCustomObject]@{
            Type       = 'AD-Wachtwoord'
            Naam       = $u.DisplayName
            Contact    = $u.EmailAddress
            DagenOver  = $dagenOver
            VerlooptOp = $verloopDatum.ToString('yyyy-MM-dd')
        }
    }
}

# 2. Entra ID App Registration secrets/certificaten die binnen 30 dagen verlopen
$appMeldingen = foreach ($app in (Get-MgApplication -All)) {
    foreach ($cred in ($app.PasswordCredentials + $app.KeyCredentials)) {
        if (-not $cred.EndDateTime) { continue }
        $dagenOver = [math]::Ceiling(($cred.EndDateTime - $nu).TotalDays)
        if ($dagenOver -in @(30, 14, 7, 3, 1)) {
            [PSCustomObject]@{
                Type       = 'Entra-AppCredential'
                Naam       = "$($app.DisplayName) ($($cred.DisplayName))"
                Contact    = 'platform-beheer@bedrijf.nl'
                DagenOver  = $dagenOver
                VerlooptOp = $cred.EndDateTime.ToString('yyyy-MM-dd')
            }
        }
    }
}

$alleMeldingen = @($wachtwoordMeldingen) + @($appMeldingen)
$alleMeldingen | Format-Table -AutoSize
```

Verstuur de verzamelde meldingen voor beheerders daarna via een webhook-URL uit een omgevingsvariabele.

```powershell change
if ($appMeldingen.Count -gt 0 -and $env:ALERT_WEBHOOK_URL) {
    $regels = $appMeldingen | ForEach-Object { "- $($_.Naam): verloopt over $($_.DagenOver) dag(en) ($($_.VerlooptOp))" }
    $body = @{
        text = "Waarschuwing: Entra ID credentials verlopen binnenkort:`n" + ($regels -join "`n")
    } | ConvertTo-Json -Depth 3

    Invoke-RestMethod -Method Post -Uri $env:ALERT_WEBHOOK_URL -ContentType 'application/json' -Body $body | Out-Null
    Write-Output "Webhook-melding verstuurd voor $($appMeldingen.Count) app-credential(s)."
}
```

## Voorbeeld

```text output
Type                Naam                                    Contact                    DagenOver VerlooptOp
AD-Wachtwoord       Lotte Vermeer                           lotte.vermeer@bedrijf.nl           7 2026-12-16
Entra-AppCredential TOPdesk-Sync (prod-secret-2025)         platform-beheer@bedrijf.nl        14 2026-12-23

Webhook-melding verstuurd voor 1 app-credential(s).
```

## Veelvoorkomende fouten

- **Handmatig optellen van `PasswordLastSet` + domeinbeleid**: Dit negeert Fine-Grained Password Policies (PSO's). Gebruik altijd `msDS-UserPasswordExpiryTimeComputed`.
- **Exception op `[Int64]::MaxValue` bij `FromFileTime`**: Accounts zonder verloopdatum geven soms `9223372036854775807` terug; filter deze waarde eerst uit voordat je `[DateTime]::FromFileTime()` aanroept.
- **Geen actie voor reeds verlopen secrets**: Voeg naast drempeldagen eventueel een wekelijkse rapportage toe voor secrets met `$dagenOver -le 0` zodat vergeten integraties opgeruimd worden.
- **Phishing-gevoelige e-mailtekst**: Zet in wachtwoordherinneringen nooit een directe link naar een externe loginpagina; instrueer gebruikers om via het bekende bedrijfsportaal of `Ctrl+Alt+Del` te wijzigen.

## Controle achteraf

Draai het eerste (alleen-lezen) script handmatig op een test-OU en controleer of het berekende aantal dagen overeenkomt met `net user <account> /domain`.

```powershell safe
Get-ADUser -Identity 'lvermeer' -Properties 'msDS-UserPasswordExpiryTimeComputed' |
    Select-Object SamAccountName, @{N='VerlooptOp';E={[DateTime]::FromFileTime($_.'msDS-UserPasswordExpiryTimeComputed')}}
```

---
id: auto-itsm-knowledge-base-linkchecker-ci
title: Interne documentatie en kennisbanken automatisch controleren op kapotte links en verouderde artikelen
category: automatisering
subcategory: CI/CD
description: Markdown-kennisbanken en runbooks automatisch in CI/CD controleren op dode URL's, gebroken interne verwijzingen en artikelen zonder recente reviewdatum.
kind: procedure
platform: Linux / GitHub Actions / Python 3
difficulty: beginner
tech: [GitHub Actions, Python, Lychee, Markdown, CI/CD]
tags: [kennisbank, documentatie, linkchecker, CI/CD, GitHub Actions, lychee, Markdown, veroudering, kwaliteitsbewaking]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-http-checker-webhook-melding-statuscode-latency, automatisering-roi-berekenen-tijdwinst, auto-itsm-sla-rapportage-automatisch-python]
status: practice
errorcodes: []
source: Lychee Link Checker & GitHub Actions Documentatie | https://lychee.cli.rs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Interne runbooks en kennisbankartikelen verliezen snel hun waarde zodra leveranciersdocumentatie verhuist (HTTP 404) of procedures maandenlang niet meer zijn gecontroleerd. Door een geautomatiseerde linkchecker en versheidscontrole op te nemen in een geplande CI/CD-pipeline spoor je kapotte verwijzingen en verouderde artikelen op voordat beheerders er tijdens een storing tegenaan lopen.

## Kernonderdelen en opties

Combineer een snelle linkchecker (zoals `lychee`) voor zowel interne paden als externe HTTP(S)-links met een lichtgewicht Python-script dat frontmatter-datums (`last_reviewed`) valideert.

| Controle | Tool / Script | Wat wordt gedetecteerd |
| --- | --- | --- |
| Externe & interne links | `lychee` CLI | HTTP 404/410, verlopen TLS-certificaten en dode relatieve paden |
| Uitsluitingsregels | `.lycheeignore` | Voorkomt valse meldingen op interne hostnamen of `localhost` |
| Versheidscontrole | Python-script op frontmatter | Artikelen waarvan `last_reviewed` ouder is dan 180 dagen |
| Pipeline-trigger | `schedule` (cron) + `pull_request` | Blokkeert kapotte links in PR's en controleert wekelijks alle docs |

## Stappenplan en voorbeeldscript

Maak een Python-script `scripts/check_staleness.py` dat controleert of Markdown-artikelen een `last_reviewed`-datum hebben die niet ouder is dan 180 dagen.

```python safe
import re
import sys
from datetime import date, timedelta
from pathlib import Path

DOCS_DIR = Path("docs")
MAX_AGE_DAYS = 180
cutoff = date.today() - timedelta(days=MAX_AGE_DAYS)
stale_files: list[str] = []

for md_file in sorted(DOCS_DIR.rglob("*.md")):
    content = md_file.read_text(encoding="utf-8")
    match = re.search(r"^last_reviewed:\s*(\d{4}-\d{2}-\d{2})\s*$", content, re.MULTILINE)
    if not match:
        stale_files.append(f"{md_file}: veld 'last_reviewed' ontbreekt")
        continue
    reviewed = date.fromisoformat(match.group(1))
    if reviewed < cutoff:
        stale_files.append(f"{md_file}: laatst gecontroleerd op {reviewed} (> {MAX_AGE_DAYS} dagen)")

if stale_files:
    print("Verouderde of onvolledige documentatie gevonden:")
    for item in stale_files:
        print(f" - {item}")
    sys.exit(1)

print(f"Alle documenten in {DOCS_DIR} zijn binnen {MAX_AGE_DAYS} dagen gecontroleerd.")
```

Koppel vervolgens zowel `lychee` als het versheidsscript in een GitHub Actions-workflow (`.github/workflows/docs-quality.yml`).

```yaml
name: Kennisbank Kwaliteitscontrole

on:
  pull_request:
    paths:
      - "docs/**"
  schedule:
    - cron: "0 6 * * 1"
  workflow_dispatch:

jobs:
  check-docs:
    runs-on: ubuntu-latest
    steps:
      - name: Repository ophalen
        uses: actions/checkout@v4

      - name: Kapotte links controleren met lychee
        uses: lycheeverse/lychee-action@v2
        with:
          args: --verbose --no-progress --max-retries 2 --accept 200,204,429 './docs/**/*.md'
          fail: true

      - name: Controleren op verouderde artikelen
        run: python3 scripts/check_staleness.py
```

## Voorbeeld

```text output
🔍 48 Total (in 3s) ✅ 46 OK 🚫 2 Errors
Errors in docs/netwerk/vpn-setup.md
[404] https://vendor.example.com/oud-pad | Network error: Not Found

Verouderde of onvolledige documentatie gevonden:
 - docs/backup/hersteltest.md: laatst gecontroleerd op 2026-04-12 (> 180 dagen)
```

## Veelvoorkomende fouten

- **Valse positieven door rate-limiting (HTTP 429) of botbescherming**: Sommige leverancierssites blokkeren geautomatiseerde requests. Voeg `--accept 200,204,429` toe of plaats specifieke domeinen in `.lycheeignore`.
- **Intranet-URL's vanaf publieke GitHub-runners controleren**: Een cloudrunner kan geen interne `*.corp.local`-links bereiken. Sluit interne domeinen uit op publieke runners of gebruik een self-hosted runner.
- **Te strenge falende build op oude documentatie**: Begin bij een grote bestaande kennisbank met `continue-on-error: true` op de versheidscheck en maak automatisch een wekelijks GitHub-issue of Jira-ticket aan om achterstanden weg te werken.
- **Vergeten relatieve ankers (`#kopje`)**: Test ook interne paden zodat hernoemde bestanden niet stilletjes dode verwijzingen achterlaten.

## Controle achteraf

Voer beide controles lokaal uit voordat je de workflow in de hoofdbranch opneemt.

```bash safe
lychee --no-progress './docs/**/*.md'
python3 scripts/check_staleness.py
```

---
id: auto-itsm-statuspage-incident-api-updates
title: Publieke of interne statuspagina automatisch bijwerken vanuit monitoring of incident-workflows
category: automatisering
subcategory: ITSM en API-integraties
description: Componentstatussen en incidentupdates op een statuspagina (zoals Atlassian Statuspage of Cachet) automatisch bijwerken vanuit monitoring of een incident-workflow.
kind: procedure
platform: Python 3 / Platformonafhankelijk
difficulty: gemiddeld
tech: [Python, Statuspage API, REST, Webhooks]
tags: [statuspagina, Statuspage, incidentcommunicatie, monitoring, REST API, Python, webhooks, ITSM, beschikbaarheid]
wp: [P2-K1-W2, B1-K3-W2]
related: [webhooks-event-driven-automatisering, python-http-checker-webhook-melding-statuscode-latency, auto-chatops-slack-teams-slash-commands]
status: practice
errorcodes: []
source: Atlassian Statuspage REST API Documentatie | https://developer.statuspage.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een ernstige storing zijn beheerders bezig met herstel, terwijl gebruikers en de servicedesk behoefte hebben aan actuele statusinformatie. Door je statuspagina via de REST API te koppelen aan monitoring of een goedgekeurde incident-workflow worden componentstatussen en incidentmeldingen direct, consistent en foutloos bijgewerkt.

## Kernonderdelen en opties

Werk bij voorkeur met twee niveaus: automatische statusupdates voor interne statuspagina's op basis van monitoring, en een korte bevestigingsstap (bijvoorbeeld via ChatOps of een P1-ticket) voordat een publieke statuspagina op `major_outage` wordt gezet.

| API-onderdeel | Endpoint (Statuspage v1) | Mogelijke waarden / Functie |
| --- | --- | --- |
| Component bijwerken | `PATCH /v1/pages/{page_id}/components/{id}` | `operational`, `degraded_performance`, `partial_outage`, `major_outage` |
| Incident aanmaken | `POST /v1/pages/{page_id}/incidents` | Status `investigating`, `identified`, `monitoring`, `resolved` |
| Incident updaten | `PATCH /v1/pages/{page_id}/incidents/{id}` | Voegt tijdslijn-update toe en zet componenten terug op `operational` |
| Authenticatie | Header `Authorization: OAuth <API_KEY>` | API-sleutel opgeslagen in omgevingsvariabele of geheimenkluis |
| Rate limit | HTTP `429 Too Many Requests` | Voorkom flappende updates door een drempeltijd (bijv. 3 mislukte checks) |

## Stappenplan en voorbeeldscript

Het onderstaande Python-script werkt een component bij en opent of sluit een bijbehorend incident op Atlassian Statuspage. Gebruik de functie `open_incident` bij een bevestigde storing en `resolve_incident` zodra de herstelcheck slaagt.

```python change
import os
import sys
import requests

BASE_URL = "https://api.statuspage.io/v1"
PAGE_ID = os.environ["STATUSPAGE_PAGE_ID"]
API_KEY = os.environ["STATUSPAGE_API_KEY"]
COMPONENT_ID = os.environ["STATUSPAGE_COMPONENT_ID"]

HEADERS = {
    "Authorization": f"OAuth {API_KEY}",
    "Content-Type": "application/json",
}


def open_incident(name: str, message: str, component_status: str = "partial_outage") -> str:
    payload = {
        "incident": {
            "name": name,
            "status": "investigating",
            "impact_override": "minor",
            "body": message,
            "component_ids": [COMPONENT_ID],
            "components": {COMPONENT_ID: component_status},
            "deliver_notifications": True,
        }
    }
    resp = requests.post(
        f"{BASE_URL}/pages/{PAGE_ID}/incidents",
        headers=HEADERS,
        json=payload,
        timeout=15,
    )
    resp.raise_for_status()
    incident = resp.json()
    return f"Incident geopend: {incident['id']} ({incident['status']})"


def resolve_incident(incident_id: str, message: str) -> str:
    payload = {
        "incident": {
            "status": "resolved",
            "body": message,
            "components": {COMPONENT_ID: "operational"},
            "deliver_notifications": True,
        }
    }
    resp = requests.patch(
        f"{BASE_URL}/pages/{PAGE_ID}/incidents/{incident_id}",
        headers=HEADERS,
        json=payload,
        timeout=15,
    )
    resp.raise_for_status()
    incident = resp.json()
    return f"Incident opgelost: {incident['id']} ({incident['status']})"


if __name__ == "__main__":
    action = sys.argv[1] if len(sys.argv) > 1 else "open"
    if action == "open":
        print(open_incident(
            "Vertraging op klantportaal",
            "We onderzoeken verhoogde responstijden op het klantportaal. Een update volgt binnen 30 minuten.",
        ))
    elif action == "resolve" and len(sys.argv) == 3:
        print(resolve_incident(
            sys.argv[2],
            "De oorzaak is verholpen en alle responstijden zijn weer normaal.",
        ))
    else:
        print("Gebruik: python3 statuspage_update.py open | resolve <incident_id>")
        sys.exit(2)
```

## Voorbeeld

```text output
Incident geopend: 9k2m4p8q1r7s (investigating)
Incident opgelost: 9k2m4p8q1r7s (resolved)
```

## Veelvoorkomende fouten

- **Flappende statuspagina door losse netwerkdip**: Koppel nooit één enkele mislukte ping rechtstreeks aan een publieke statuspagina. Vereis minimaal meerdere opeenvolgende fouten (bijv. 3 minuten `for: 3m` in Alertmanager) of een menselijke goedkeuring.
- **Component vergeten terug te zetten op `operational`**: Alleen het incident op `resolved` zetten zonder `components: {COMPONENT_ID: "operational"}` laat het component vaak op oranje of rood staan.
- **Technische stacktraces naar eindgebruikers sturen**: Filter rauwe monitoring-uitvoer en gebruik vooraf geschreven, begrijpelijke Nederlandstalige sjabloonmeldingen.
- **Ongewenste abonneemails tijdens testen**: Zet `deliver_notifications: False` bij testincidenten of gebruik een aparte staging-statuspagina.

## Controle achteraf

Haal na het uitvoeren de actuele lijst met onopgeloste incidenten op via een alleen-lezen `GET`-aanroep om te verifiëren dat de statuspagina weer volledig op groen staat.

```bash safe
curl -s -H "Authorization: OAuth ${STATUSPAGE_API_KEY}" \
  "https://api.statuspage.io/v1/pages/${STATUSPAGE_PAGE_ID}/incidents/unresolved"
```
