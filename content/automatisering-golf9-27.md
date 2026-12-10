---
id: auto-ref-bash-vs-powershell-vs-python-keuze
title: De juiste scripttaal kiezen voor een beheertaak: Bash, PowerShell, Python of Ansible
category: automatisering
subcategory: Scripting en automatisering
description: Keuzematrix en praktijkvoorbeelden om per beheertaak de meest geschikte tool te kiezen tussen Bash, PowerShell, Python en Ansible.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Bash, PowerShell, Python, Ansible]
tags: [keuzegids, Bash, PowerShell, Python, Ansible, scripting, automatisering, beheer, idempotentie]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, powershell-basis, python-systeembeheer, ansible-concept-playbook]
status: practice
errorcodes: []
source: GNU Bash Manual / Microsoft Learn / Python Docs / Ansible Docs | https://docs.ansible.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een terugkerende vraag bij systeembeheer is welke taal of tool het best past bij een taak. Een snelle shell-oneliner op één Linux-server vraagt iets anders dan het idempotent configureren van vijftig hosts of het koppelen van twee REST-API's. Met deze keuzegids voorkom je onnodig complexe scripts en kies je direct een onderhoudbare oplossing.

## Kernonderdelen en opties

| Criterium | Bash | PowerShell 7 | Python 3 | Ansible |
| --- | --- | --- | --- | --- |
| **Sterkste domein** | Linux-CLI, pipes, tekstverwerking, systemd | Windows, AD, Exchange, M365, Azure, object-pipeline | API-integraties, dataverwerking, complexe logica | Configuratiebeheer op meerdere hosts tegelijk |
| **Datamodel** | Tekststromen (`stdout`/`stderr`) | Gestructureerde .NET-objecten | Rijke datastructuren (`dict`, `list`, classes) | Declaratieve YAML-taken en inventaris |
| **Idempotentie** | Handmatig programmeren | Handmatig programmeren (of DSC) | Handmatig programmeren | Ingebouwd via modules (`apt`, `template`, `service`) |
| **Startdrempel** | Direct aanwezig op bijna elke Linux-host | Standaard op Windows; installeerbaar op Linux/macOS | Standaard op veel Linux-distro's; vaak `venv` nodig | Vereist control node en SSH/WinRM-toegang |
| **Schaalbaarheid** | Beperkt (best voor 1 host of korte wrappers) | Goed (modules, Pester-tests, remoting) | Zeer goed (packages, typing, `pytest`) | Uitstekend voor tientallen tot duizenden hosts |
| **Wanneer vermijden** | Complexe JSON-logica of Windows-beheer | Minimale Linux-containers zonder .NET | Eenvoudige bestandsoperaties van 3 regels | Eenmalige ad-hoc datamigraties of zware ETL |

## Stappenplan en voorbeeldscript

Dezelfde eenvoudige beheertaak — controleren of een service draait en status tonen — laat goed zien hoe de vier benaderingen van elkaar verschillen.

```bash safe
# Bash: ideaal voor lokale Linux-checks en snelle wrappers
SERVICE="nginx"
if systemctl is-active --quiet "$SERVICE"; then
  printf '%s: actief\n' "$SERVICE"
else
  printf '%s: niet actief\n' "$SERVICE" >&2
  exit 1
fi
```

```powershell safe
# PowerShell: ideaal voor objectgeoriënteerde Windows- en cloudchecks
$service = Get-Service -Name 'W32Time' -ErrorAction Stop
[pscustomobject]@{
    Naam   = $service.Name
    Status = $service.Status
    Start  = $service.StartType
}
```

```python safe
# Python: ideaal wanneer je naast een check ook API-calls, logging of JSON-export nodig hebt
import json
import subprocess

proc = subprocess.run(
    ["systemctl", "is-active", "nginx"],
    capture_output=True,
    text=True,
    check=False,
)
result = {"service": "nginx", "active": proc.returncode == 0, "state": proc.stdout.strip()}
print(json.dumps(result))
```

```yaml
# Ansible: ideaal om dezelfde gewenste staat op veel servers af te dwingen
- name: Zorg dat nginx draait op alle webservers
  hosts: webservers
  become: true
  tasks:
    - name: Start en activeer nginx
      ansible.builtin.service:
        name: nginx
        state: started
        enabled: true
```

## Voorbeeld

```text output
# Bash
nginx: actief

# PowerShell
Naam    Status  Start
W32Time Running Automatic

# Python
{"service": "nginx", "active": true, "state": "active"}
```

## Veelvoorkomende fouten

- **Bash forceren voor complexe JSON of XML**: Tekst parsen met `grep`/`awk`/`sed` breekt bij escapetekens of veranderende opmaak. Gebruik `jq` voor kleine queries of stap direct over op Python of PowerShell.
- **Een imperatief script bouwen voor een hele servergroep**: Een `for host in ...; do ssh ...` lus mist foutafhandeling, parallellisme en idempotentie. Kies Ansible zodra je configuratie over meerdere hosts uitrolt.
- **Python gebruiken zonder `venv` voor externe packages**: Globaal `pip install` uitvoeren kan systeempackages op Linux beschadigen (PEP 668). Gebruik altijd een virtual environment of de standaardbibliotheek.
- **Over-engineeren van een eenmalige taak**: Een volledig Ansible-playbook schrijven voor een eenmalige lokale loganalyse kost onnodig veel tijd; een korte shell-opdracht volstaat daar.

## Controle achteraf

Toets je taalkeuze vóór je begint aan de hand van deze vier controlevragen:

```text
1. Draait de taak op 1 host of op een vloot van hosts? (Vloot -> Ansible)
2. Beheer je vooral Windows/AD/M365? (Ja -> PowerShell)
3. Zijn er REST-API's, complexe datastructuren of unittests nodig? (Ja -> Python of PowerShell)
4. Is het een korte Linux-wrapper rond bestaande CLI-tools? (Ja -> Bash)
```

---
id: auto-ref-cron-systemd-calendar-spiekbrief
title: Spiekbriefje voor tijdschema's: cron-expressies en systemd OnCalendar-syntaxis naast elkaar
category: automatisering
subcategory: Bash
description: Direct vergelijkingsoverzicht van veelgebruikte tijdschema's in crontab en systemd OnCalendar, inclusief validatiecommando's.
kind: reference
platform: Linux / Bash
difficulty: beginner
tech: [Cron, systemd, Linux]
tags: [cron, crontab, systemd, OnCalendar, timer, scheduling, tijdschema, Linux, spiekbrief]
wp: [P2-K1-W2, B1-K2-W2]
related: [cron-versus-systemd-timer, bash-scriptbasis, auto-ref-bash-vs-powershell-vs-python-keuze]
status: practice
errorcodes: []
source: systemd.time(7) & crontab(5) manual pages | https://www.freedesktop.org/software/systemd/man/systemd.time.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zowel `cron` als `systemd`-timers worden op Linux gebruikt om back-ups, synchronisaties en gezondheidschecks in te plannen. Hun notatie verschilt echter sterk, waardoor een fout in de velden al snel leidt tot een taak die te vaak of juist nooit draait. Dit spiekbriefje zet de meest gebruikte tijdschema's direct naast elkaar en laat zien hoe je elke expressie vooraf verifieert.

## Kernonderdelen en opties

Cron gebruikt vijf velden (`minuut uur dag-van-maand maand dag-van-week`), terwijl `systemd` de vorm `DagOfWeek Jaar-Maand-Dag Uur:Minuut:Seconde` hanteert.

| Gewenst schema | Cron-expressie | systemd `OnCalendar=` | Toelichting |
| --- | --- | --- | --- |
| Elke minuut | `* * * * *` | `*-*-* *:*:00` | In systemd expliciet `:00` seconden |
| Elke 5 minuten | `*/5 * * * *` | `*-*-* *:00/5:00` | Interval met `/5` op de minuten |
| Elk heel uur | `0 * * * *` | `hourly` (of `*-*-* *:00:00`) | Korte alias in systemd |
| Dagelijks om 02:30 | `30 2 * * *` | `*-*-* 02:30:00` | Standaard nachtelijk venster |
| Werkdagen om 08:00 | `0 8 * * 1-5` | `Mon..Fri *-*-* 08:00:00` | Bereik met `..` in systemd |
| Elke zondag om 03:00 | `0 3 * * 0` | `Sun *-*-* 03:00:00` | Cron accepteert `0` of `7` voor zondag |
| Eerste dag van de maand 00:15 | `15 0 1 * *` | `*-*-01 00:15:00` | Maandelijkse rapportage |
| Laatste dag van de maand 23:00 | Niet standaard in Vixie cron | `*-*-~01 23:00:00` | `~01` betekent laatste dag van de maand |
| Elk kwartaal op dag 1 | `0 4 1 1,4,7,10 *` | `*-01,04,07,10-01 04:00:00` | Komma-gescheiden maanden |
| Bij opstarten (+ vertraging) | `@reboot` | `OnBootSec=2min` | In systemd geen `OnCalendar=`, maar `OnBootSec=` |

## Stappenplan en voorbeeldscript

Gebruik `systemd-analyze calendar` om elke `OnCalendar`-waarde te toetsen voordat je een timer-unit activeert.

```bash safe
# Test een systemd OnCalendar-expressie en toon de komende 5 uitvoermomenten
systemd-analyze calendar --iterations=5 'Mon..Fri *-*-* 08:00:00'

# Test de laatste dag van de maand
systemd-analyze calendar --iterations=4 '*-*-~01 23:00:00'

# Controleer alle actieve timers op het systeem
systemctl list-timers --all
```

Voorbeeld van een volledige `.timer`-unit met spreiding (`RandomizedDelaySec`) en inhaalfunctie (`Persistent=true`) wanneer de server uitstond:

```ini
# /etc/systemd/system/db-backup.timer
[Unit]
Description=Nachtelijke database-backup

[Timer]
OnCalendar=*-*-* 02:30:00
RandomizedDelaySec=10m
Persistent=true

[Install]
WantedBy=timers.target
```

En een veilige crontab-regel met expliciet `PATH` en volledige paden:

```bash safe
# Voorbeeldweergave voor in crontab -e (niet direct als shellcommando uitvoeren)
cat <<'EOF'
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
30 2 * * * /usr/local/bin/db-backup.sh >> /var/log/db-backup.log 2>&1
EOF
```

## Voorbeeld

```text output
  Original form: Mon..Fri *-*-* 08:00:00
Normalized form: Mon..Fri *-*-* 08:00:00
    Next elapse: Thu 2026-12-10 08:00:00 CET
       (in UTC): Thu 2026-12-10 07:00:00 UTC
       From now: 10h left
       Iter. #2: Fri 2026-12-11 08:00:00 CET
       Iter. #3: Mon 2026-12-14 08:00:00 CET
       Iter. #4: Tue 2026-12-15 08:00:00 CET
       Iter. #5: Wed 2026-12-16 08:00:00 CET
```

## Veelvoorkomende fouten

- **Dag-van-maand én dag-van-week combineren in cron**: `0 9 1-7 * 1` draait in cron als een OF-voorwaarde (zowel elke dag 1-7 als elke maandag), niet als "eerste maandag van de maand". In systemd werkt `Mon *-*-01..07 09:00:00` wél als EN-voorwaarde.
- **Ongeëscapete `%` in crontab**: Cron interpreteert `%` als een nieuwe regel. Gebruik `\%` in commando's zoals `date +\%F`, of verplaats de logica naar een script.
- **Vergeten `daemon-reload` na aanpassen van een timer**: Na het bewerken van `/etc/systemd/system/*.timer` moet je altijd `systemctl daemon-reload` uitvoeren voordat de nieuwe planning ingaat.
- **Zomer- en wintertijd vergeten**: Taken rond 02:00-03:00 in lokale tijdzone kunnen bij tijdovergang worden overgeslagen of dubbel draaien. Plan kritieke taken bij voorkeur in UTC of buiten het 01:00-04:00 venster.

## Controle achteraf

Verifieer na installatie zowel de syntaxis als het eerstvolgende geplande tijdstip:

```bash safe
# Controleer cron-regels van de huidige gebruiker
crontab -l

# Verifieer systemd-unit en timer-status
systemd-analyze verify /etc/systemd/system/db-backup.timer
systemctl status db-backup.timer --no-pager
```

---
id: auto-ref-http-curl-invoke-restmethod-requests
title: HTTP-verzoeken (GET, POST, headers, auth, JSON) in curl, PowerShell Invoke-RestMethod en Python requests
category: automatisering
subcategory: Scripting en automatisering
description: Directe vertaaltabel en uitvoerbare voorbeelden voor REST API-aanroepen met curl, PowerShell Invoke-RestMethod en Python requests.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [curl, PowerShell, Python, REST API]
tags: [HTTP, REST, API, curl, Invoke-RestMethod, Python, requests, JSON, Bearer, authenticatie]
wp: [P2-K1-W2, B1-K2-W2]
related: [curl-in-scripts-betrouwbaar-gebruiken, powershell-basis, python-systeembeheer, auto-ref-bash-vs-powershell-vs-python-keuze]
status: practice
errorcodes: []
source: curl manpage / Microsoft Learn / Python Requests Docs | https://curl.se/docs/manpage.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In automatisering wissel je voortdurend tussen Bash-scripts met `curl`, PowerShell-scripts met `Invoke-RestMethod` en Python-scripts met `requests`. Deze referentie zet de meest gebruikte HTTP-operaties — GET met queryparameters, POST met JSON-body, headers, Bearer-authenticatie en foutafhandeling — direct naast elkaar zodat je snel en foutloos kunt vertalen.

## Kernonderdelen en opties

| Onderdeel | `curl` (Bash) | `Invoke-RestMethod` (PowerShell) | `requests` (Python) |
| --- | --- | --- | --- |
| **HTTP-methode** | `-X POST` (of `--request`) | `-Method Post` | `requests.post(...)` |
| **Custom header** | `-H "Accept: application/json"` | `-Headers @{ Accept = 'application/json' }` | `headers={"Accept": "application/json"}` |
| **Bearer-token** | `-H "Authorization: Bearer $API_TOKEN"` | `-Authentication Bearer -Token $secureToken` (PS 7) of `-Headers` | `headers={"Authorization": f"Bearer {token}"}` |
| **JSON-body versturen** | `--json "$payload"` of `-H "Content-Type: application/json" -d "$payload"` | `-ContentType 'application/json' -Body ($obj \| ConvertTo-Json)` | `json=payload_dict` |
| **Fout bij HTTP 4xx/5xx** | `--fail-with-body` (`-f`) | Standaard een fout (afvangen met `try/catch`) | `resp.raise_for_status()` |
| **Timeout instellen** | `--connect-timeout 5 --max-time 20` | `-TimeoutSec 20` | `timeout=(5, 20)` |
| **JSON-respons parsen** | Pijpen naar `jq` | Automatisch naar `PSCustomObject` | `resp.json()` |

## Stappenplan en voorbeeldscript

Bewaar tokens altijd in een omgevingsvariabele en nooit hardgecodeerd in het script. Hieronder zie je hetzelfde GET- en POST-verzoek in alle drie de tools.

```bash safe
# curl: GET met Bearer-auth en POST met JSON-body (vereist curl >= 7.76 voor --fail-with-body)
: "${API_TOKEN:?Stel eerst API_TOKEN in als omgevingsvariabele}"

# GET-verzoek met queryparameter en jq-parsing
curl -sS --fail-with-body --connect-timeout 5 --max-time 20 \
  -H "Authorization: Bearer ${API_TOKEN}" \
  -H "Accept: application/json" \
  "https://api.voorbeeld.intern/v1/servers?env=prod" | jq '.[].hostname'

# POST-verzoek met veilige JSON-opbouw via jq
PAYLOAD=$(jq -n --arg host "web-03" --arg env "prod" '{hostname: $host, environment: $env}')
curl -sS --fail-with-body --max-time 20 \
  -X POST \
  -H "Authorization: Bearer ${API_TOKEN}" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD" \
  "https://api.voorbeeld.intern/v1/servers"
```

```powershell safe
# PowerShell 7: GET en POST met Invoke-RestMethod
if (-not $env:API_TOKEN) { throw 'Stel eerst $env:API_TOKEN in.' }

$headers = @{
    Authorization = "Bearer $($env:API_TOKEN)"
    Accept        = 'application/json'
}

# GET-verzoek
$servers = Invoke-RestMethod -Uri 'https://api.voorbeeld.intern/v1/servers?env=prod' `
    -Method Get -Headers $headers -TimeoutSec 20
$servers.hostname

# POST-verzoek met JSON-body (-Depth voorkomt afgekapt genest object)
$body = @{
    hostname    = 'web-03'
    environment = 'prod'
} | ConvertTo-Json -Depth 5

$aangemaakt = Invoke-RestMethod -Uri 'https://api.voorbeeld.intern/v1/servers' `
    -Method Post -Headers $headers -ContentType 'application/json' -Body $body -TimeoutSec 20
$aangemaakt
```

```python safe
# Python 3: GET en POST met requests.Session voor herbruikbare headers en verbindingen
import os
import requests

token = os.environ["API_TOKEN"]
base_url = "https://api.voorbeeld.intern/v1"

session = requests.Session()
session.headers.update({
    "Authorization": f"Bearer {token}",
    "Accept": "application/json",
})

# GET-verzoek met params-dict (automatische URL-encoding)
resp = session.get(f"{base_url}/servers", params={"env": "prod"}, timeout=(5, 20))
resp.raise_for_status()
for srv in resp.json():
    print(srv["hostname"])

# POST-verzoek (json= zet automatisch Content-Type: application/json)
create_resp = session.post(
    f"{base_url}/servers",
    json={"hostname": "web-03", "environment": "prod"},
    timeout=(5, 20),
)
create_resp.raise_for_status()
print(create_resp.json())
```

## Voorbeeld

```text output
web-01.voorbeeld.intern
web-02.voorbeeld.intern
{"id": 42, "hostname": "web-03", "environment": "prod", "status": "created"}
```

## Veelvoorkomende fouten

- **`curl` geeft exitcode 0 bij HTTP 404 of 500**: Zonder `-f` of `--fail-with-body` beschouwt `curl` een ontvangen foutpagina als een geslaagd verzoek. Voeg dit altijd toe in scripts.
- **Vergeten `-Depth` bij `ConvertTo-Json` in PowerShell**: Standaard serialiseert `ConvertTo-Json` slechts 2 niveaus diep en vervangt diepere objecten door hun typenaam (`System.Collections.Hashtable`). Geef altijd `-Depth 5` of hoger mee bij geneste payloads.
- **`requests` zonder `timeout`**: In Python heeft `requests.get()` standaard géén timeout, waardoor een hangende API een script eindeloos kan blokkeren. Geef altijd `timeout=(connect, read)` op.
- **TLS-verificatie uitschakelen als snelle fix**: Opties zoals `curl -k`, `-SkipCertificateCheck` of `verify=False` verbergen certificaatproblemen en maken het verzoek kwetsbaar voor MITM. Voeg in plaats daarvan het interne CA-certificaat toe via `--cacert` of `REQUESTS_CA_BUNDLE`.

## Controle achteraf

Test het gedrag bij foutcodes en controleer of je client veilig faalt zonder tokens te lekken in logs:

```bash safe
# Verifieer dat curl met --fail-with-body een non-zero exitcode geeft bij HTTP 404
curl -sS --fail-with-body --max-time 10 https://httpbin.org/status/404
echo "Exitcode: $?"
```

---
id: auto-ref-terraform-vs-bicep-vs-ansible
title: Declaratieve provisioning vs configuratiebeheer: Terraform/OpenTofu, Bicep en Ansible naast elkaar
category: automatisering
subcategory: Infrastructure as Code
description: Helder overzicht van de verschillen, sterktes en samenwerking tussen Terraform/OpenTofu, Azure Bicep en Ansible.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Terraform, OpenTofu, Bicep, Ansible]
tags: [IaC, Terraform, OpenTofu, Bicep, Ansible, provisioning, configuratiebeheer, Azure, cloud]
wp: [P2-K1-W2, P2-K1-W1]
related: [terraform-iac-concept-basis, ansible-concept-playbook, auto-ref-bash-vs-powershell-vs-python-keuze]
status: practice
errorcodes: []
source: HashiCorp Terraform / OpenTofu / Microsoft Bicep / Ansible Docs | https://opentofu.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne infrastructuur worden provisioning-tools (Terraform/OpenTofu, Bicep) en configuratiebeheertools (Ansible) vaak door elkaar gehaald. Ze lossen echter verschillende lagen van het automatiseringsprobleem op. Deze referentie verduidelijkt welke tool je voor welke laag inzet en hoe ze elkaar in één pijplijn versterken.

## Kernonderdelen en opties

| Eigenschap | Terraform / OpenTofu | Azure Bicep | Ansible |
| --- | --- | --- | --- |
| **Primaire rol** | Infrastructuur provisioning (VM's, netwerken, PaaS, DNS) | Azure-specifieke infrastructuur provisioning | OS- en applicatieconfiguratie, patching, orkestratie |
| **Model** | Declaratief met eigen state-bestand (`terraform.tfstate`) | Declaratief zonder los state-bestand (Azure ARM is de state) | Procedureel/declaratief per taak, agentless via SSH/WinRM |
| **Cloud-bereik** | Multi-cloud en on-premises (Azure, AWS, VMware, Proxmox, Cloudflare) | Alleen Microsoft Azure | Elk OS of netwerkapparaat met SSH, WinRM of API |
| **Taal** | HCL (`.tf`) | Bicep DSL (`.bicep`, compileert naar ARM JSON) | YAML playbooks en rollen |
| **Nieuwe Azure-features** | Soms korte vertraging (afhankelijk van provider) | Dag-0 ondersteuning via ARM-API | Via `azure.azcollection` (niet optimaal voor pure IaC) |
| **Drift-detectie** | Sterk via `plan` tegen remote state | Via `what-if` tegen Azure Resource Manager | Via `--check --diff` tegen live hosts |
| **Licentie / ecosysteem** | Terraform (BSL) / OpenTofu (MPL-2.0 open source) | Open source (MIT), beheerd door Microsoft | Open source (GPLv3), ondersteund door Red Hat |

## Stappenplan en voorbeeldscript

In de praktijk werken deze tools vaak in twee fasen samen: eerst bouwt Terraform/OpenTofu of Bicep de VM en het netwerk, daarna configureert Ansible het besturingssysteem en de applicatie.

```hcl
# Terraform / OpenTofu: resourcegroep en netwerk aanmaken in Azure
resource "azurerm_resource_group" "app" {
  name     = "rg-web-prod"
  location = "westeurope"
}

resource "azurerm_virtual_network" "app" {
  name                = "vnet-web-prod"
  address_space       = ["10.20.0.0/16"]
  location            = azurerm_resource_group.app.location
  resource_group_name = azurerm_resource_group.app.name
}
```

```bicep
// Azure Bicep: identiek VNet binnen een bestaande resourcegroep (geen statefile nodig)
param location string = resourceGroup().location

resource vnet 'Microsoft.Network/virtualNetworks@2024-01-01' = {
  name: 'vnet-web-prod'
  location: location
  properties: {
    addressSpace: {
      addressPrefixes: [
        '10.20.0.0/16'
      ]
    }
  }
}
```

```yaml
# Ansible: nadat de VM door IaC is aangemaakt, configureert Ansible het OS
- name: Configureer webservers na provisioning
  hosts: web_prod
  become: true
  tasks:
    - name: Installeer nginx en ufw
      ansible.builtin.apt:
        name:
          - nginx
          - ufw
        state: present
        update_cache: true

    - name: Sta HTTPS toe in de firewall
      community.general.ufw:
        rule: allow
        port: '443'
        proto: tcp
```

## Voorbeeld

```text output
# Provisioning-controle met OpenTofu/Terraform
Plan: 2 to add, 0 to change, 0 to destroy.

# Provisioning-controle met Azure Bicep
Resource changes: 1 to create.
  + Microsoft.Network/virtualNetworks/vnet-web-prod

# Configuratie-controle met Ansible (--check --diff)
PLAY RECAP *********************************************************************
web-01                     : ok=2    changed=1    unreachable=0    failed=0
```

## Veelvoorkomende fouten

- **Terraform `remote-exec` misbruiken voor uitgebreide OS-configuratie**: Provisioners in Terraform hebben geen goede foutafhandeling en passen niet bij het declaratieve model. Gebruik cloud-init voor basis-bootstrapping en Ansible voor configuratiebeheer.
- **Ansible gebruiken om complexe cloudnetwerken op te bouwen**: Zonder state-bestand weet Ansible niet welke cloudresources verwijderd moeten worden wanneer je ze uit een playbook haalt. Gebruik Terraform/OpenTofu of Bicep voor de levenscyclus van cloudresources.
- **Lokale `terraform.tfstate` in Git committen**: State-bestanden bevatten vaak gevoelige waarden en veroorzaken merge-conflicten in teams. Gebruik altijd een remote backend met locking (zoals Azure Storage Account of S3).
- **Handmatige wijzigingen in de portal naast IaC**: Wie via de Azure Portal regels aanpast, veroorzaakt configuratiedrift die bij de volgende `apply` of deployment onverwacht wordt teruggedraaid.

## Controle achteraf

Voer voor elke laag altijd eerst een dry-run uit voordat je wijzigingen in productie doorvoert:

```bash safe
# OpenTofu / Terraform dry-run
tofu plan -out=tfplan

# Azure Bicep dry-run (what-if)
az deployment group what-if --resource-group rg-web-prod --template-file main.bicep

# Ansible dry-run met diff
ansible-playbook -i inventory.ini site.yml --check --diff
```

---
id: auto-ref-yaml-json-toml-ini-keuzegids
title: Configuratieformaten (YAML, JSON, TOML, INI, .env) kiezen voor eigen scripts en pipelines
category: automatisering
subcategory: Scripting en automatisering
description: Vergelijkingsgids voor YAML, JSON, TOML, INI en .env-bestanden met praktische parser-voorbeelden in Python en PowerShell.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [YAML, JSON, TOML, INI, Python]
tags: [YAML, JSON, TOML, INI, dotenv, configuratie, parsing, pipelines, spiekbrief]
wp: [P2-K1-W2, B1-K2-W2]
related: [yaml-valkuilen-inspringing-quotes-types, python-systeembeheer, powershell-basis]
status: practice
errorcodes: []
source: YAML 1.2 / RFC 8259 / TOML v1.0 Specs | https://toml.io/en/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een script meer dan twee instellingen heeft, wil je die scheiden van de code in een configuratiebestand. De keuze tussen YAML, JSON, TOML, INI en `.env` bepaalt hoe leesbaar het bestand is voor beheerders, of commentaar mogelijk is en hoe streng datatypes worden gevalideerd. Deze gids helpt je per situatie het juiste formaat te kiezen.

## Kernonderdelen en opties

| Formaat | Commentaar | Datatypes & nesting | Leesbaarheid mens | Standaard ondersteuning | Beste toepassing |
| --- | --- | --- | --- | --- | --- |
| **JSON** | Nee | Basis (`string`, `number`, `bool`, `null`, arrays, objecten) | Matig | Overal ingebouwd (`jq`, Python `json`, PowerShell `ConvertFrom-Json`) | API-payloads, machine-gegenereerde config, strikte schema's |
| **YAML** | Ja (`#`) | Zeer rijk, diepe nesting, ankers | Hoog (maar gevoelig voor inspringing) | Python via `PyYAML`, PowerShell via module, native in Ansible/K8s/CI | CI/CD-pipelines, Ansible, Docker Compose, Kubernetes |
| **TOML** | Ja (`#`) | Duidelijk (`string`, `int`, `bool`, datums, tabellen) | Zeer hoog | Python 3.11+ ingebouwd (`tomllib`), Rust/Go-ecosysteem | Configuratie van eigen Python-tools en applicaties |
| **INI** | Ja (`#` of `;`) | Alleen platte tekst in `[secties]` (geen echte lijsten/booleans) | Hoog | Python `configparser`, `systemd`-units | Eenvoudige legacy-configuratie en systemd/Ansible-inventaris |
| **`.env`** | Ja (`#`) | Alleen `KEY=VALUE` strings | Zeer hoog | Shell (`source`), Docker, CI-runners | Omgevingsspecifieke variabelen en lokale secrets (buiten Git!) |

## Stappenplan en voorbeeldscript

Hetzelfde configuratieblok voor een back-upscript in drie veelgebruikte formaten:

```toml
# config.toml: expliciete types, commentaar en geen inspringingsvalkuilen
[backup]
source_dir = "/srv/data"
retention_days = 14
compress = true
exclude = ["*.tmp", "cache/"]
```

```json
{
  "backup": {
    "source_dir": "/srv/data",
    "retention_days": 14,
    "compress": true,
    "exclude": ["*.tmp", "cache/"]
  }
}
```

```yaml
# config.yml: compact en leesbaar, let op exacte inspringing met spaties
backup:
  source_dir: "/srv/data"
  retention_days: 14
  compress: true
  exclude:
    - "*.tmp"
    - "cache/"
```

In Python 3.11+ lees je TOML en JSON zonder externe dependencies met de standaardbibliotheek:

```python safe
import json
import tomllib
from pathlib import Path

# TOML inlezen (binair openen is verplicht voor tomllib.load)
with Path("config.toml").open("rb") as f:
    cfg = tomllib.load(f)

print(cfg["backup"]["source_dir"], cfg["backup"]["retention_days"])

# JSON inlezen
json_cfg = json.loads(Path("config.json").read_text(encoding="utf-8"))
print(json_cfg["backup"]["compress"])
```

## Voorbeeld

```text output
/srv/data 14
True
```

## Veelvoorkomende fouten

- **`.env`-bestanden met wachtwoorden in Git committen**: Zet `.env` altijd in `.gitignore` en lever alleen een `.env.example` met placeholders aan.
- **Tabs mengen met spaties in YAML**: YAML weigert tabs voor inspringing. Configureer je editor op 2 spaties en valideer YAML met `yamllint`.
- **Onverwachte typeconversie in YAML**: Zonder aanhalingstekens worden waarden zoals `no`, `off`, `on` of `0123` door sommige YAML 1.1-parsers geïnterpreteerd als boolean of octaal getal. Zet strings met mogelijke verwarring tussen quotes.
- **INI gebruiken voor geneste structuren**: Wie in INI-bestanden komma-gescheiden lijsten en geneste secties probeert te forceren, bouwt een eigen kwetsbare parser. Stap voor gestructureerde data direct over op TOML of JSON.

## Controle achteraf

Valideer configuratiebestanden automatisch in je editor of CI-pipeline voordat scripts ze inladen:

```bash safe
# JSON-syntaxis controleren met jq
jq empty config.json && echo "JSON geldig"

# TOML-syntaxis controleren met Python 3.11+
python3 -c 'import tomllib; tomllib.load(open("config.toml", "rb")); print("TOML geldig")'

# YAML-syntaxis controleren (indien PyYAML aanwezig is)
python3 -c 'import yaml; yaml.safe_load(open("config.yml", encoding="utf-8")); print("YAML geldig")'
```

---
id: auto-ref-git-commando-spiekbrief-beheer
title: Compacte Git-spiekbrief voor systeembeheerders: dagelijks gebruik, terugdraaien en noodherstel
category: automatisering
subcategory: Git en versiebeheer
description: Praktische Git-referentie voor beheerders met dagelijkse commando's, veilig terugdraaien van wijzigingen en herstel via reflog.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Git, CLI, DevOps]
tags: [Git, versiebeheer, spiekbrief, revert, reset, restore, reflog, stash, branching]
wp: [P2-K1-W2, B1-K2-W2]
related: [git-voor-beheerders-workflow, auto-ref-bash-vs-powershell-vs-python-keuze]
status: practice
errorcodes: []
source: Git Documentation (git-scm.com) | https://git-scm.com/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Systeembeheerders gebruiken Git steeds vaker voor Ansible-playbooks, Terraform-code, PowerShell-modules en configuratiebestanden. Juist onder tijdsdruk bij een incident is het cruciaal om het verschil te kennen tussen veilig terugdraaien (`revert`, `restore`) en geschiedenis herschrijven (`reset --hard`). Deze spiekbrief bundelt de meest gebruikte commando's overzichtelijk per situatie.

## Kernonderdelen en opties

| Situatie | Commando | Veiligheid / impact |
| --- | --- | --- |
| Status en gewijzigde regels bekijken | `git status -sb` / `git diff` | Alleen-lezen |
| Compacte commit-historie tonen | `git log --oneline --graph -n 15` | Alleen-lezen |
| Nieuwe feature-branch aanmaken en wisselen | `git switch -c fix/firewall-regel` | Veilig, nieuwe branch |
| Lokale wijziging in één bestand weggooien | `git restore pad/naar/bestand` | Overschrijft werkmap voor dat bestand |
| Bestand uit staging (index) halen | `git restore --staged pad/naar/bestand` | Behoudt wijzigingen in werkmap |
| Werk tijdelijk parkeren | `git stash push -u -m "wip"` / `git stash pop` | Veilig, slaat ook untracked files op |
| Gepushte commit netjes terugdraaien | `git revert <commit-hash>` | Veilig voor gedeelde branches (maakt nieuwe commit) |
| Laatste lokale (niet-gepushte) commit aanpassen | `git commit --amend` | Alleen gebruiken vóór `git push` |
| Lokale branch terugzetten naar vorige commit | `git reset --soft HEAD~1` (of `--hard`) | `--hard` wist lokale wijzigingen definitief |
| Verloren commit of branch terugvinden | `git reflog` | Alleen-lezen noodredder (standaard 90 dagen bewaard) |

## Stappenplan en voorbeeldscript

Hieronder staan de drie meest voorkomende workflows voor beheerders: dagelijks bijwerken, veilig terugdraaien in productie en noodherstel na een verkeerde reset.

```bash safe
# 1. Dagelijks veilig starten: actuele status en wijzigingen ophalen zonder onverwachte merge-commits
git status -sb
git fetch --prune
git pull --ff-only
git log --oneline -n 5
```

```bash change
# 2. Een foutieve productie-commit veilig ongedaan maken op een gedeelde branch
git switch main
git pull --ff-only
git revert a1b2c3d --no-edit
git push origin main
```

```bash safe
# 3. Noodherstel: zoek de commit-hash van vóór een verkeerde reset of rebase
git reflog -n 10

# Herstel door een nieuwe recovery-branch op die hash aan te maken (risicoloos)
# git switch -c herstel/voor-reset HEAD@{2}
```

## Voorbeeld

```text output
## main...origin/main
 M ansible/roles/nginx/templates/vhost.conf.j2

a1b2c3d (HEAD -> main) Verhoog proxy_read_timeout naar 120s
9f8e7d6 Voeg healthcheck endpoint toe
4c3b2a1 Fix firewallpoort voor monitoring

a1b2c3d HEAD@{0}: reset: moving to HEAD~1
e5f6a7b HEAD@{1}: commit: Testwijziging voor TLS 1.3
```

## Veelvoorkomende fouten

- **`git push --force` op `main`**: Force-pushen herschrijft de gedeelde geschiedenis en bezorgt collega's en CI-pipelines conflicten. Gebruik op gedeelde branches altijd `git revert`, en op persoonlijke feature-branches hooguit `git push --force-with-lease`.
- **`git reset --hard` gebruiken om één bestand te herstellen**: `reset --hard` wist álle niet-gecommitte wijzigingen in de hele repository. Gebruik `git restore <bestand>` om alleen één bestand terug te zetten.
- **Gevoelige data verwijderen met een nieuwe commit**: Een wachtwoord verwijderen in een volgende commit laat het nog steeds in de Git-geschiedenis staan. Roteer het geheim onmiddellijk als het ooit is gepusht.
- **Vergeten dat `git stash` untracked bestanden overslaat**: Zonder `-u` (`--include-untracked`) blijven nieuw aangemaakte bestanden gewoon in de werkmap staan.

## Controle achteraf

Controleer na terugdraaien of herstel altijd de status, de huidige branch en de laatste commits voordat je pusht:

```bash safe
git status -sb
git log --oneline --decorate -n 5
git diff origin/main..HEAD --stat
```

---
id: auto-ref-regex-patronen-bibliotheek-it
title: Kant-en-klare regex-patronen voor IT-beheer (IPv4, MAC, FQDN, ISO-datum, UUID, e-mail, logregels)
category: automatisering
subcategory: Scripting en automatisering
description: Direct bruikbare reguliere expressies voor loganalyse en invoervalidatie, met voorbeelden voor grep, Python en PowerShell.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Regex, grep, Python, PowerShell]
tags: [regex, reguliere expressies, IPv4, MAC-adres, FQDN, UUID, ISO-8601, loganalyse, validatie]
wp: [P2-K1-W2, B1-K2-W2]
related: [regex-reguliere-expressies-beheer, bash-scriptbasis, python-systeembeheer, powershell-basis]
status: practice
errorcodes: []
source: POSIX ERE / PCRE2 / Python re Docs | https://docs.python.org/3/library/re.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij loganalyse, monitoring en invoervalidatie keren dezelfde patronen steeds terug: IPv4-adressen, MAC-adressen, hostnamen, ISO-datums en UUID's. Zelf vanaf nul een regex schrijven kost tijd en leidt snel tot subtiele fouten zoals `999.999.999.999` accepteren als IP-adres. Deze bibliotheek biedt geteste basispatronen die direct inzicht geven in wat ze matchen en waar de grenzen liggen.

## Kernonderdelen en opties

De patronen hieronder gebruiken standaard ERE/PCRE-syntaxis. Voeg `^` en `$` toe wanneer je een volledige invoerstring wilt valideren, en gebruik woordgrenzen (`\b`) bij het zoeken in logregels.

| Doel | Regex-patroon | Voorbeeldmatch | Let op |
| --- | --- | --- | --- |
| **IPv4-adres (strikt 0-255)** | `\b(?:(?:25[0-5]\|2[0-4]\d\|1\d\d\|[1-9]?\d)\.){3}(?:25[0-5]\|2[0-4]\d\|1\d\d\|[1-9]?\d)\b` | `192.168.10.254` | Weigert `256.1.1.1` en `999.0.0.1` |
| **MAC-adres (`:` of `-`)** | `\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b` | `00:1A:2B:3C:4D:5E` | Accepteert geen Cisco-formaat (`aabb.ccdd.eeff`) |
| **FQDN / hostnaam** | `\b(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}\b` | `web-01.bedrijf.nl` | Controleert geen DNS-bestaan |
| **ISO-8601 datum (`YYYY-MM-DD`)** | `\b\d{4}-(?:0[1-9]\|1[0-2])-(?:0[1-9]\|[12]\d\|3[01])\b` | `2026-12-09` | Controleert geen schrikkeldagen zoals `2026-02-30` |
| **UUID (v1-v5)** | `\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}\b` | `550e8400-e29b-41d4-a716-446655440000` | Volgt RFC 4122-versie/variantbits |
| **E-mailadres (praktisch)** | `\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b` | `beheer@bedrijf.nl` | Praktisch filter; niet volledig RFC 5322 |
| **Syslog / app-foutregel** | `^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2})\s+(ERROR\|CRITICAL)\s+\[([^\]]+)\]\s+(.*)$` | `2026-12-09 14:02:11 ERROR [auth] Login failed` | Vier capture groups: tijd, niveau, bron, bericht |

## Stappenplan en voorbeeldscript

Gebruik bij voorkeur `grep -E` of `grep -P` in Linux, `re.compile()` in Python en `-match` / `Select-String` in PowerShell.

```bash safe
# Linux (GNU grep met PCRE -P): unieke IPv4-adressen uit een logbestand halen
grep -oP '\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b' /var/log/auth.log \
  | sort -u
```

```python safe
# Python 3: logregels parsen en IPv4-adres valideren (gebruik altijd raw strings r"...")
import re

LOG_RE = re.compile(
    r"^(?P<ts>\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2})\s+"
    r"(?P<level>ERROR|CRITICAL)\s+\[(?P<source>[^\]]+)\]\s+(?P<msg>.*)$"
)
IPV4_RE = re.compile(
    r"^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$"
)

line = "2026-12-09 14:02:11 ERROR [auth] Failed login from 10.20.30.40"
match = LOG_RE.match(line)
if match:
    print(match.groupdict())

print("10.20.30.40 geldig:", bool(IPV4_RE.match("10.20.30.40")))
print("999.1.1.1 geldig:", bool(IPV4_RE.match("999.1.1.1")))
```

```powershell safe
# PowerShell: MAC-adressen uit een logbestand filteren
$macPattern = '\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b'
Select-String -Path 'C:\Logs\dhcp.log' -Pattern $macPattern -AllMatches |
    ForEach-Object { $_.Matches.Value } |
    Sort-Object -Unique
```

## Voorbeeld

```text output
{'ts': '2026-12-09 14:02:11', 'level': 'ERROR', 'source': 'auth', 'msg': 'Failed login from 10.20.30.40'}
10.20.30.40 geldig: True
999.1.1.1 geldig: False
```

## Veelvoorkomende fouten

- **Vergeten van ankers (`^` en `$`) bij validatie**: Zonder ankers accepteert een IPv4-regex ook `"test 10.0.0.1 extra"` als geldig. Gebruik bij volledige veldvalidatie altijd `^...$` (of `re.fullmatch()` in Python).
- **Punt (`.`) niet escapen**: Een losse `.` matcht elk willekeurig teken, waardoor `10.0.0.1` ook `10a0b0c1` matcht. Escape letterlijke punten altijd als `\.`.
- **Regex gebruiken waar een echte parser beter is**: Voor IPv4/IPv6-validatie, datums of JSON zijn ingebouwde parsers zoals Python's `ipaddress.ip_address()` en `datetime.date.fromisoformat()` betrouwbaarder dan complexe regexen.
- **Verschil tussen BRE, ERE en PCRE negeren**: `\d` en `(?:...)` werken in Python, PowerShell en `grep -P`, maar níet in standaard `grep` of `grep -E` op macOS/BSD. Gebruik `[0-9]` als je portabele POSIX-regex nodig hebt.

## Controle achteraf

Test elk patroon altijd met zowel geldige voorbeelden als bewuste randgevallen (zoals `256.0.0.1`, lege strings en tekst rondom de match):

```python safe
import re

ipv4 = re.compile(r"^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$")
tests = [("0.0.0.0", True), ("255.255.255.255", True), ("256.0.0.1", False), ("10.0.0.1 ", False)]
for value, expected in tests:
    assert bool(ipv4.fullmatch(value)) is expected, f"Fout bij {value}"
print("Alle regex-tests geslaagd")
```
