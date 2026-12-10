---
id: auto-net-netmiko-config-backup-switches
title: Netwerkconfiguraties automatisch back-uppen met Python Netmiko
category: automatisering
subcategory: Netwerkautomatisering
description: Running-configuraties van Cisco-switches en Linux-netwerkapparaten geautomatiseerd ophalen, versleuteld verbinden en per datum opslaan met Python en Netmiko.
kind: script
platform: Python 3 / Linux
difficulty: gemiddeld
tech: [Python, Netmiko, SSH, Cisco IOS]
tags: [Netmiko, Python, SSH, netwerkbackup, Cisco, switches, running-config, netwerkautomatisering, crontab]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-paramiko-netmiko-ssh-automatisering, auto-net-nornir-parallel-netwerkbeheer, auto-net-oxidized-rancid-git-backups, git-basis-versiebeheer-scripts]
status: practice
errorcodes: []
source: Netmiko GitHub-documentatie | https://github.com/ktbyers/netmiko | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig inloggen op switches en routers om `show running-config` te kopiëren is foutgevoelig en wordt in de praktijk vaak vergeten. Met Python en de bibliotheek Netmiko leg je gestructureerde SSH-verbindingen met netwerkapparatuur van diverse leveranciers, schakel je automatisch paginering (`terminal length 0`) uit en sla je configuraties reproduceerbaar met datumstempel op.

## Kernonderdelen en opties

Netmiko bouwt voort op Paramiko, maar abstraheert leverancierspecifieke prompts, enable-modus en commando-uitvoer. Door apparaatinventaris en wachtwoorden te scheiden van de programmacode blijft het script veilig en herbruikbaar.

| Onderdeel | Functie | Praktijktoepassing |
| --- | --- | --- |
| `ConnectHandler` | Contextmanager voor SSH-sessies | Opent en sluit de verbinding automatisch via `with` |
| `device_type` | Bepaalt het leveranciersprofiel | Bijv. `cisco_ios`, `arista_eos`, `juniper_junos`, `linux` |
| `send_command()` | Voert één read-only commando uit | Ophalen van `show running-config` of `ip route` |
| `enable()` | Schakelt over naar privileged EXEC | Nodig als het gebruikersaccount niet direct privilege 15 heeft |
| `NetmikoTimeoutException` | Vangt onbereikbare hosts af | Voorkomt dat één uitgevallen switch de hele run afbreekt |
| `NetmikoAuthenticationException` | Vangt inlogfouten af | Logt mislukte authenticatie zonder wachtwoorden te tonen |

## Stappenplan en voorbeeldscript

Installeer eerst Netmiko in een virtuele Python-omgeving en maak een eenvoudig JSON-inventarisbestand zonder wachtwoorden.

```bash change
python3 -m venv /opt/netbackup/venv
/opt/netbackup/venv/bin/pip install --upgrade netmiko
mkdir -p /opt/netbackup/backups
```

Maak daarna het script `/opt/netbackup/backup_configs.py` aan. Credentials worden veilig ingelezen uit omgevingsvariabelen (`NET_USER`, `NET_PASS`, `NET_SECRET`).

```python safe
#!/usr/bin/env python3
"""Automatische back-up van Cisco IOS- en Linux-netwerkconfiguraties met Netmiko."""

from datetime import datetime
import json
import logging
import os
from pathlib import Path
from netmiko import ConnectHandler
from netmiko.exceptions import (
    NetmikoAuthenticationException,
    NetmikoTimeoutException,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)

INVENTORY_FILE = Path("/opt/netbackup/devices.json")
BACKUP_ROOT = Path("/opt/netbackup/backups")

COMMANDS_BY_TYPE = {
    "cisco_ios": "show running-config",
    "cisco_nxos": "show running-config",
    "linux": "ip addr show && ip route show",
}


def backup_device(device: dict, target_dir: Path) -> bool:
    name = device["name"]
    device_type = device["device_type"]
    command = COMMANDS_BY_TYPE.get(device_type, "show running-config")

    conn_params = {
        "device_type": device_type,
        "host": device["host"],
        "username": os.environ["NET_USER"],
        "password": os.environ["NET_PASS"],
        "secret": os.environ.get("NET_SECRET", ""),
        "conn_timeout": 15,
    }

    try:
        with ConnectHandler(**conn_params) as conn:
            if device_type.startswith("cisco_") and conn_params["secret"]:
                conn.enable()
            output = conn.send_command(command, read_timeout=30)

        out_file = target_dir / f"{name}.cfg"
        out_file.write_text(output, encoding="utf-8")
        logging.info("Back-up geslaagd voor %s (%d bytes)", name, len(output))
        return True
    except NetmikoAuthenticationException:
        logging.error("Authenticatie mislukt voor %s (%s)", name, device["host"])
    except NetmikoTimeoutException:
        logging.error("Time-out bij verbinden met %s (%s)", name, device["host"])
    except Exception as exc:
        logging.error("Onverwachte fout bij %s: %s", name, exc)
    return False


def main() -> None:
    datum = datetime.now().strftime("%Y-%m-%d")
    target_dir = BACKUP_ROOT / datum
    target_dir.mkdir(parents=True, exist_ok=True)

    devices = json.loads(INVENTORY_FILE.read_text(encoding="utf-8"))
    geslaagd = sum(backup_device(dev, target_dir) for dev in devices)
    logging.info("Klaar: %d/%d apparaten succesvol geback-upt.", geslaagd, len(devices))


if __name__ == "__main__":
    main()
```

Voer het script handmatig uit of plan het dagelijks in via een systemd-timer of cronjob met een afgeschermd omgevingsbestand (`chmod 600`).

```bash safe
export NET_USER="netbackup"
export NET_PASS="<SERVICE_ACCOUNT_PASSWORD>"
export NET_SECRET="<ENABLE_SECRET>"
/opt/netbackup/venv/bin/python /opt/netbackup/backup_configs.py
```

## Voorbeeld

```text output
2026-12-09 02:00:02,114 [INFO] Back-up geslaagd voor sw-core-01 (14820 bytes)
2026-12-09 02:00:05,482 [INFO] Back-up geslaagd voor sw-access-02 (9412 bytes)
2026-12-09 02:00:06,901 [INFO] Back-up geslaagd voor fw-linux-edge01 (2140 bytes)
2026-12-09 02:00:06,902 [INFO] Klaar: 3/3 apparaten succesvol geback-upt.
```

## Veelvoorkomende fouten

- **Verkeerde `device_type` opgegeven**: Bij bijvoorbeeld `cisco_ios` op een NX-OS-switch herkent Netmiko de prompt niet goed en treedt een `ReadTimeout` op. Controleer altijd het exacte profiel in Netmiko.
- **Ontbrekende enable-rechten**: Als het account in user EXEC (`>`) landt en `conn.enable()` niet wordt aangeroepen, weigert IOS het commando `show running-config`.
- **Verouderde SSH-algoritmen op oude switches**: Oudere Cisco-switches gebruiken soms `diffie-hellman-group14-sha1` of `ssh-rsa`. Schakel zwakke ciphers alleen gericht in via een lokaal SSH-configuratiebestand (`ssh_config_file`) en plan firmware-updates in.
- **Wachtwoorden hardcoded in het script**: Sla credentials nooit op in `.py`- of `.json`-bestanden onder Git. Gebruik omgevingsvariabelen of een secrets manager.

## Controle achteraf

Verifieer dat de configuratiebestanden niet leeg zijn, geen foutmeldingen (`% Invalid input`) bevatten en vergelijk de back-up met de vorige dag.

```bash safe
ls -lh /opt/netbackup/backups/$(date +%Y-%m-%d)/
grep -i "Invalid input" /opt/netbackup/backups/$(date +%Y-%m-%d)/*.cfg || echo "Geen CLI-fouten gevonden"
diff -u /opt/netbackup/backups/$(date -d yesterday +%Y-%m-%d)/sw-core-01.cfg \
        /opt/netbackup/backups/$(date +%Y-%m-%d)/sw-core-01.cfg
```

---
id: auto-net-nornir-parallel-netwerkbeheer
title: Honderden switches parallel bevragen en configureren met Nornir
category: automatisering
subcategory: Netwerkautomatisering
description: Schaalbare parallelle netwerkautomatisering in Python opzetten met Nornir, multithreading, Netmiko-plugins en gestructureerde resultaatverwerking.
kind: procedure
platform: Python 3 / Linux
difficulty: gevorderd
tech: [Python, Nornir, Netmiko, YAML]
tags: [Nornir, Python, multithreading, netwerkautomatisering, Netmiko, switches, inventory, parallel, YAML]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-net-netmiko-config-backup-switches, python-jinja2-netwerkconfiguraties-genereren, auto-net-netbox-api-source-of-truth, python-paramiko-netmiko-ssh-automatisering]
status: practice
errorcodes: []
source: Nornir-documentatie | https://nornir.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een sequentiële Python-lus met Netmiko over 200 switches duurt al snel 15 tot 25 minuten. Nornir is een puur Python-framework voor netwerkautomatisering dat voorraadbeheer (inventory), multithreading (`ThreadedRunner`) en herbruikbare plugins combineert. Hiermee voer je configuratiecontroles en wijzigingen op tientallen of honderden apparaten binnen enkele seconden parallel uit, met volledige controle over foutafhandeling en Python-datastructuren.

## Kernonderdelen en opties

Nornir werkt met een modulaire opzet waarbij kern, runner en plugins los worden geïnstalleerd (`nornir`, `nornir-netmiko`, `nornir-utils`).

| Onderdeel | Functie | Praktijktoepassing |
| --- | --- | --- |
| `config.yaml` | Definieert runner en inventory-plugin | Instellen van `num_workers` (bijv. 20-50 threads) |
| `hosts.yaml` / `groups.yaml` | Beschrijft apparaten en groepsvariabelen | Scheidt regio, rol, `platform` en variabelen |
| `nr.filter()` | Filtert de inventory op attributen | Richt taken alleen op `role="access"` of `site="dc1"` |
| `netmiko_send_command` | Parallel read-only commando via Netmiko | Ophalen van `show version` of `show vlan brief` |
| `netmiko_send_config` | Parallel configuratieregels pushen | Uitrollen van NTP-servers of SNMPv3-instellingen |
| `AggregatedResult` | Verzamelt alle hostresultaten | Onderscheidt geslaagde en gefaalde hosts (`failed_hosts`) |

## Stappenplan en voorbeeldscript

Installeer Nornir en de benodigde plugins in een virtuele omgeving.

```bash change
python3 -m venv /opt/nornir-lab/venv
/opt/nornir-lab/venv/bin/pip install nornir nornir-netmiko nornir-utils
```

Maak de configuratie (`config.yaml`) en inventory-bestanden (`groups.yaml` en `hosts.yaml`) aan. Laat wachtwoorden buiten de YAML-bestanden door ze in Python vanuit omgevingsvariabelen te injecteren.

```yaml
# /opt/nornir-lab/config.yaml
inventory:
  plugin: SimpleInventory
  options:
    host_file: "inventory/hosts.yaml"
    group_file: "inventory/groups.yaml"
    defaults_file: "inventory/defaults.yaml"

runner:
  plugin: threaded
  options:
    num_workers: 25
```

```yaml
# /opt/nornir-lab/inventory/hosts.yaml
sw-acc-01:
  hostname: 10.20.1.11
  platform: cisco_ios
  groups:
    - access_switches
  data:
    site: amsterdam

sw-acc-02:
  hostname: 10.20.1.12
  platform: cisco_ios
  groups:
    - access_switches
  data:
    site: amsterdam
```

Schrijf een Nornir-script dat op alle access-switches in een specifieke locatie NTP-servers controleert en optioneel configureert in dry-run of uitvoeringsmodus.

```python change
#!/usr/bin/env python3
"""Parallelle NTP-configuratie en verificatie op switches met Nornir."""

import os
import sys
from nornir import InitNornir
from nornir_netmiko.tasks import netmiko_send_command, netmiko_send_config
from nornir_utils.plugins.functions import print_result


def deploy_ntp(task, ntp_servers: list[str], apply_changes: bool) -> None:
    if apply_changes:
        commands = [f"ntp server {srv}" for srv in ntp_servers]
        task.run(
            task=netmiko_send_config,
            name="NTP-servers configureren",
            config_commands=commands,
        )
        task.run(
            task=netmiko_send_command,
            name="Configuratie opslaan",
            command_string="write memory",
        )

    task.run(
        task=netmiko_send_command,
        name="NTP-status verifiëren",
        command_string="show ntp associations",
    )


def main() -> None:
    apply_changes = "--apply" in sys.argv
    nr = InitNornir(config_file="config.yaml")

    # Injecteer credentials veilig vanuit omgevingsvariabelen
    nr.inventory.defaults.username = os.environ["NET_USER"]
    nr.inventory.defaults.password = os.environ["NET_PASS"]

    targets = nr.filter(site="amsterdam")
    result = targets.run(
        task=deploy_ntp,
        ntp_servers=["10.20.0.10", "10.20.0.11"],
        apply_changes=apply_changes,
    )

    print_result(result)
    if result.failed_hosts:
        print(f"Gefaald op hosts: {list(result.failed_hosts.keys())}")
        sys.exit(1)


if __name__ == "__main__":
    main()
```

## Voorbeeld

```text output
deploy_ntp**********************************************************************
* sw-acc-01 ** changed : True **************************************************
vvvv deploy_ntp ** changed : False vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv
---- NTP-servers configureren ** changed : True --------------------------------
configure terminal
sw-acc-01(config)#ntp server 10.20.0.10
sw-acc-01(config)#ntp server 10.20.0.11
sw-acc-01(config)#end
---- NTP-status verifiëren ** changed : False ----------------------------------
  address         ref clock       st   when   poll reach  delay  offset   disp
*~10.20.0.10      192.168.100.1    2     18     64   377  1.210   0.114  0.402
* sw-acc-02 ** changed : True **************************************************
```

## Veelvoorkomende fouten

- **Te hoge `num_workers` op een TACACS+/RADIUS-server**: Meer dan 50 gelijktijdige SSH-logins kunnen authenticatieservers of jump-hosts overbelasten. Begin met `num_workers: 20` en schaal gecontroleerd op.
- **Vergeten van `platform` in de inventory**: Zonder het veld `platform` (zoals `cisco_ios` of `arista_eos`) weet `nornir-netmiko` niet welke Netmiko-driver geladen moet worden.
- **Stille fouten negeren**: Nornir gooit bij een hostfout standaard geen uitzondering in de hoofdthread, maar plaatst de host in `result.failed_hosts`. Controleer dit veld altijd expliciet voor een juiste exitcode in CI/CD.
- **Wijzigingen niet opslaan**: `netmiko_send_config` past alleen de `running-config` aan. Zonder `write memory` of `copy running-config startup-config` gaan wijzigingen na een herstart verloren.

## Controle achteraf

Draai het script eerst zonder `--apply` om alleen `show ntp associations` parallel uit te lezen op alle hosts. Controleer daarna de exitcode en het aantal verwerkte hosts.

```bash safe
export NET_USER="netadmin"
export NET_PASS="<SERVICE_ACCOUNT_PASSWORD>"
/opt/nornir-lab/venv/bin/python /opt/nornir-lab/deploy_ntp.py
echo "Exitcode: $?"
```

---
id: auto-net-oxidized-rancid-git-backups
title: Automatische netwerkconfiguratie-back-ups met Git-diffs via Oxidized
category: automatisering
subcategory: Netwerkautomatisering
description: Oxidized inrichten als moderne vervanger van RANCID voor continue configuratie-back-ups naar Git, met automatische diffs en webhook-meldingen bij wijzigingen.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Oxidized, Git, Docker, YAML]
tags: [Oxidized, RANCID, Git, netwerkbackup, configuratiebeheer, diff, webhook, switches, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-net-netmiko-config-backup-switches, auto-net-netbox-api-source-of-truth, git-basis-versiebeheer-scripts, webhooks-event-driven-automatisering]
status: practice
errorcodes: []
source: Oxidized GitHub-documentatie | https://github.com/ytti/oxidized | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Waar RANCID jarenlang de standaard was voor het verzamelen van netwerkconfiguraties, biedt Oxidized een lichtgewicht, modulair alternatief met native Git-opslag, meer dan 130 apparaatmodellen, een REST API en hooks voor meldingen. Elke wijziging in een switch-, router- of firewallconfiguratie wordt automatisch vastgelegd als Git-commit, inclusief exacte diff en tijdstip, wat cruciaal is voor auditing en snelle rollback na een storing.

## Kernonderdelen en opties

Oxidized bestaat uit een polling-engine die op vaste intervallen (bijv. elk uur) of op verzoek via webhook configuraties ophaalt en naar een output-backend schrijft.

| Onderdeel | Functie | Praktijktoepassing |
| --- | --- | --- |
| `source` | Bepaalt waar de apparatenlijst vandaan komt | `csv`, `http` (bijv. NetBox API) of `sql` |
| `output` | Bepaalt de opslaglocatie van back-ups | `git` of `gitcrypt` met automatische push naar remote |
| `interval` | Polling-frequentie in seconden | Standaard `3600` (elk uur); korter bij kritieke core-nodes |
| `hooks` | Triggert acties bij specifieke events | `post_store` voor `git push` of Slack/Teams-webhook |
| `model_map` | Koppelt eigen namen aan Oxidized-modellen | Bijv. `cisco-ios` mappen op `ios` |
| `oxidized-web` | Optionele webinterface en REST API | Handmatig diffs bekijken of een node direct triggeren |

## Stappenplan en voorbeeldscript

Maak een configuratiemap aan voor Oxidized en configureer `~/.config/oxidized/config` met CSV als bron, Git als opslag en een `post_store`-hook die wijzigingen direct naar een centrale Git-repository pusht.

```bash change
mkdir -p /srv/oxidized/config /srv/oxidized/git-repo
git init --bare /srv/oxidized/git-repo/network-configs.git
```

Maak `/srv/oxidized/config/config` aan:

```yaml
# /srv/oxidized/config/config
username: netbackup
password: "<SERVICE_ACCOUNT_PASSWORD>"
model: ios
resolve_dns: true
interval: 3600
use_syslog: true
debug: false
threads: 15
timeout: 20
retries: 3
prompt: !ruby/regexp /^([\w.@-]+[#>]\s?)$/

vars:
  remove_secret: true

input:
  default: ssh
  ssh:
    secure: false

output:
  default: git
  git:
    user: Oxidized Backup
    email: oxidized@example.local
    repo: "/home/oxidized/.config/oxidized/output/network-configs.git"

source:
  default: csv
  csv:
    file: "/home/oxidized/.config/oxidized/router.db"
    delimiter: !ruby/regexp /:/
    map:
      name: 0
      model: 1
      ip: 2
      group: 3
    gpg: false

hooks:
  push_to_remote:
    type: githubrepo
    events: [post_store]
    remote_repo: git@git.example.local:netops/network-configs.git
    privatekey: /home/oxidized/.ssh/id_ed25519
```

Vul het apparatenbestand `/srv/oxidized/config/router.db`:

```text
sw-core-01:ios:10.10.0.1:core
sw-dist-01:nxos:10.10.0.2:distribution
fw-edge-01:fortios:10.10.0.254:firewall
```

Start Oxidized via Docker Compose zodat upgrades en rechten geïsoleerd blijven:

```yaml
# /srv/oxidized/docker-compose.yml
services:
  oxidized:
    image: oxidized/oxidized:latest
    container_name: oxidized
    restart: unless-stopped
    volumes:
      - /srv/oxidized/config:/home/oxidized/.config/oxidized
      - /srv/oxidized/git-repo:/home/oxidized/.config/oxidized/output
    environment:
      - CONFIG_RELOAD_INTERVAL=600
```

```bash change
cd /srv/oxidized
docker compose up -d
```

## Voorbeeld

```text output
commit 8f31c9a2d4e0b1f7c8a9e2b3d4f5a6c7e8d9f0a1
Author: Oxidized Backup <oxidized@example.local>
Date:   Wed Dec 9 14:01:12 2026 +0100

    update core/sw-core-01

diff --git a/core/sw-core-01 b/core/sw-core-01
--- a/core/sw-core-01
+++ b/core/sw-core-01
@@ -112,6 +112,7 @@ interface GigabitEthernet1/0/14
  description Uplink-ServerRack-B
  switchport mode trunk
+ switchport trunk allowed vlan 10,20,30,40
  spanning-tree portfast trunk
```

## Veelvoorkomende fouten

- **Bestandsrechten op de configuratiemap**: De container draait onder UID/GID `30000` (`oxidized`). Als `/srv/oxidized/config` eigendom is van `root` zonder schrijfrechten, kan Oxidized geen Git-commits of pid-bestanden wegschrijven.
- **Dynamische velden veroorzaken valse diffs**: Sommige firewalls tonen uptimes of dynamische certificaten in de configuratie-uitvoer. Schakel `remove_secret: true` in en gebruik het juiste Oxidized-model zodat ruisregels worden weggefilterd.
- **SSH-hostkey-fouten bij remote Git-push**: Als `known_hosts` niet vooraf is gevuld voor `git.example.local`, faalt de `post_store`-hook stilzwijgend. Voeg de hostkey toe via `ssh-keyscan`.
- **Verkeerde scheidingstekens in `router.db`**: Dubbele punten in een wachtwoord of beschrijving breken het standaard `:`-scheidingsteken. Gebruik dan een andere delimiter of schakel over naar de NetBox HTTP-bron.

## Controle achteraf

Controleer de containerlogs en bekijk de meest recente commits en diffs rechtstreeks in de lokale bare Git-repository.

```bash safe
docker logs --tail 30 oxidized
git --git-dir=/srv/oxidized/git-repo/network-configs.git log -n 5 --stat
git --git-dir=/srv/oxidized/git-repo/network-configs.git show HEAD
```

---
id: auto-net-netbox-api-source-of-truth
title: NetBox inzetten als Network Source of Truth via REST API en Ansible
category: automatisering
subcategory: Netwerkautomatisering
description: Apparaten, IP-adressen en VLANs geautomatiseerd bevragen via de NetBox REST API en direct koppelen aan Ansible als dynamische inventory.
kind: procedure
platform: Python 3 / Ansible / Linux
difficulty: gevorderd
tech: [NetBox, Ansible, Python, REST API]
tags: [NetBox, IPAM, DCIM, Source-of-Truth, Ansible, dynamic-inventory, REST-API, netwerkautomatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [ansible-dynamic-inventory-groepen-tags, python-jinja2-netwerkconfiguraties-genereren, auto-net-nornir-parallel-netwerkbeheer, python-http-retries-timeouts]
status: practice
errorcodes: []
source: NetBox-documentatie | https://netboxlabs.com/docs/netbox/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Losse spreadsheets en statische `hosts.ini`-bestanden raken snel verouderd zodra switches worden vervangen of subnets worden uitgebreid. Met NetBox als centrale Network Source of Truth (IPAM en DCIM) leg je de gewenste netwerkstatus op één plek vast. Via de NetBox REST API en de officiële Ansible-plugin `netbox.netbox.nb_inventory` lezen automatiseringstools automatisch de actuele apparaten, rollen, locaties en primaire IP-adressen uit.

## Kernonderdelen en opties

De NetBox-koppeling werkt op basis van API-tokens met fijnmazige rechten (bij voorkeur read-only voor inventory-runs) en filters op status (`active`).

| Onderdeel | Functie | Praktijktoepassing |
| --- | --- | --- |
| `/api/dcim/devices/` | REST-endpoint voor fysieke apparaten | Opvragen van switches, routers, platform en primaire IP |
| `/api/ipam/prefixes/` | REST-endpoint voor IP-bereiken | Automatisch het eerstvolgende vrije IP-adres aanvragen |
| `netbox.netbox.nb_inventory` | Ansible dynamic inventory-plugin | Bouwt groepen op basis van `sites`, `device_roles` en `tags` |
| `query_filters` | Filtert objecten aan de serverzijde | Alleen apparaten met `status: active` ophalen |
| `compose` | Mapt NetBox-velden naar Ansible-variabelen | Koppelt `ansible_network_os` aan `platform.slug` |
| `pynetbox` | Officiële Python-client voor NetBox | Snel CRUD-acties scripten zonder handmatige paginering |

## Stappenplan en voorbeeldscript

Installeer de Ansible NetBox-collectie en de Python-bibliotheken `pynetbox` en `requests`.

```bash change
ansible-galaxy collection install netbox.netbox
python3 -m pip install pynetbox requests
```

Maak een Ansible dynamic inventory-bestand `netbox_inventory.yml` aan. Let op: de bestandsnaam moet eindigen op `netbox.yml` of `netbox_inventory.yml` (of expliciet geactiveerd zijn in `ansible.cfg`).

```yaml
# netbox_inventory.yml
plugin: netbox.netbox.nb_inventory
api_endpoint: https://netbox.example.local
token: "{{ lookup('env', 'NETBOX_TOKEN') }}"
validate_certs: true
config_context: true

query_filters:
  - status: active
  - has_primary_ip: "true"

group_by:
  - sites
  - device_roles
  - platforms
  - tags

compose:
  ansible_network_os: platform.slug
```

Schrijf daarnaast een compact Python-script dat via de NetBox REST API alle actieve switches per locatie ophaalt, bijvoorbeeld voor rapportage of configuratiegeneratie.

```python safe
#!/usr/bin/env python3
"""Actieve netwerkapparaten ophalen uit NetBox via de REST API."""

import os
import requests

NETBOX_URL = os.environ["NETBOX_URL"].rstrip("/")
NETBOX_TOKEN = os.environ["NETBOX_TOKEN"]

headers = {
    "Authorization": f"Token {NETBOX_TOKEN}",
    "Accept": "application/json",
}

params = {
    "status": "active",
    "role": "access-switch",
    "limit": 100,
}

response = requests.get(
    f"{NETBOX_URL}/api/dcim/devices/",
    headers=headers,
    params=params,
    timeout=15,
)
response.raise_for_status()
data = response.json()

for device in data["results"]:
    primary_ip = (device.get("primary_ip4") or {}).get("address", "geen-ip")
    site = device["site"]["slug"]
    print(f"{device['name']:<20} {site:<12} {primary_ip}")
```

## Voorbeeld

```text output
sw-ams-acc-01        amsterdam    10.20.1.11/24
sw-ams-acc-02        amsterdam    10.20.1.12/24
sw-rtm-acc-01        rotterdam    10.30.1.11/24

@all:
  |--@device_roles_access_switch:
  |  |--sw-ams-acc-01
  |  |--sw-ams-acc-02
  |  |--sw-rtm-acc-01
  |--@sites_amsterdam:
  |  |--sw-ams-acc-01
  |  |--sw-ams-acc-02
```

## Veelvoorkomende fouten

- **Apparaat verschijnt niet in Ansible**: Zonder ingevuld `Primary IPv4` (of `IPv6`) op het apparaat in NetBox heeft Ansible geen `ansible_host` en wordt de host overgeslagen wanneer `has_primary_ip: "true"` actief is.
- **Paginering vergeten bij grote omgevingen**: De NetBox API retourneert standaard maximaal 50 objecten per aanroep. Volg het veld `next` in de JSON-respons of gebruik `pynetbox`, dat paginering automatisch afhandelt.
- **Geen plugin-activatie in `ansible.cfg`**: Als `enable_plugins = netbox.netbox.nb_inventory` ontbreekt onder `[inventory]`, herkent `ansible-inventory` het YAML-bestand soms als gewone statische inventory.
- **Te ruime rechten op het API-token**: Schakel bij het aanmaken van het NetBox-token `Write enabled` uit voor read-only inventory- en monitoringscripts.

## Controle achteraf

Test de dynamische inventory met `ansible-inventory` voordat je playbooks uitvoert en controleer de hostvariabelen van één apparaat.

```bash safe
export NETBOX_URL="https://netbox.example.local"
export NETBOX_TOKEN="<NETBOX_READONLY_TOKEN>"
ansible-inventory -i netbox_inventory.yml --graph
ansible-inventory -i netbox_inventory.yml --host sw-ams-acc-01
```

---
id: auto-k8s-kubectl-jsonpath-custom-columns
title: Kubernetes-clusters efficiënt scripten met kubectl, jsonpath en jq
category: automatisering
subcategory: Kubernetes
description: Gestructureerde gegevens uit Kubernetes-resources filteren en verwerken in scripts met kubectl -o jsonpath, custom-columns en jq.
kind: reference
platform: Linux / Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, jq, Bash]
tags: [Kubernetes, kubectl, jsonpath, custom-columns, jq, Bash, troubleshooting, clusters, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-jq-json-verwerken-cli, auto-k8s-argocd-gitops-sync-automatisering, auto-mon-prometheus-alertmanager-webhooks]
status: practice
errorcodes: []
source: Kubernetes-documentatie | https://kubernetes.io/docs/reference/kubectl/jsonpath/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De standaard tabeluitvoer van `kubectl get pods` is bedoeld voor mensen, maar ongeschikt voor betrouwbare automatisering met `awk` of `grep` omdat kolombreedtes en aantallen kunnen veranderen. Met `-o custom-columns`, `-o jsonpath` en `-o json | jq` haal je exacte velden zoals container-images, herstarttellers, node-toewijzingen en resource-limieten op in een stabiel, machineleesbaar formaat.

## Kernonderdelen en opties

Kies het uitvoerformaat op basis van de complexiteit van je filter of rapportage.

| Uitvoeroptie | Sterkte | Typisch gebruik |
| --- | --- | --- |
| `-o custom-columns=...` | Snelle eigen tabel zonder externe tools | Rapportage van pod, node, image en status |
| `-o jsonpath='...'` | Ingebouwd in `kubectl`, geen `jq` nodig | Exact één waarde ophalen voor een shell-variabele |
| `-o json \| jq` | Volledige filter-, reken- en sorteerkracht | Complexe condities (bijv. pods zonder memory-limit) |
| `-o name` | Geeft alleen `type/naam` terug | Piping naar `xargs` voor bulkacties |
| `--field-selector` | Filtert server-side op status of node | Snel alleen `status.phase!=Running` opvragen |
| `-l key=value` | Filtert op Kubernetes-labels | Gericht één applicatie of omgeving selecteren |

## Stappenplan en voorbeeldscript

Gebruik `custom-columns` voor overzichtelijke overzichten en `jsonpath` wanneer een Bash-script direct een lijst met waarden nodig heeft.

```bash safe
# Overzicht van alle pods, hun node, status en gebruikte container-images
kubectl get pods -A -o custom-columns=\
NAMESPACE:.metadata.namespace,\
POD:.metadata.name,\
NODE:.spec.nodeName,\
STATUS:.status.phase,\
IMAGES:.spec.containers[*].image

# Alle nodes met hun interne IP-adres en Kubernetes-versie ophalen via jsonpath
kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.addresses[?(@.type=="InternalIP")].address}{"\t"}{.status.nodeInfo.kubeletVersion}{"\n"}{end}'
```

Voor geavanceerde controles — zoals het opsporen van containers in productie zonder ingestelde `memory`-limiet of met veel herstarts — combineer je `kubectl -o json` met `jq`.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

NAMESPACE="${1:-production}"

echo "=== Containers zonder memory limit in namespace: ${NAMESPACE} ==="
kubectl get pods -n "${NAMESPACE}" -o json | jq -r '
  .items[] |
  .metadata.name as $pod |
  .spec.containers[] |
  select(.resources.limits.memory == null) |
  [$pod, .name, .image] | @tsv
'

echo ""
echo "=== Containers met meer dan 3 herstarts ==="
kubectl get pods -n "${NAMESPACE}" -o json | jq -r '
  .items[] |
  .metadata.name as $pod |
  (.status.containerStatuses // [])[] |
  select(.restartCount > 3) |
  [$pod, .name, (.restartCount | tostring), (.lastState.terminated.reason // "Onbekend")] | @tsv
'
```

## Voorbeeld

```text output
=== Containers zonder memory limit in namespace: production ===
worker-mail-6d9f8c7b4-xk2p9	mailer	registry.example.local/mail-worker:2.4.1

=== Containers met meer dan 3 herstarts ===
api-orders-5c8b7f9d2-lm8q4	orders	7	OOMKilled
```

## Veelvoorkomende fouten

- **Ontbrekende `// []` in `jq` bij lege arrays**: Een pod in status `Pending` heeft soms nog geen veld `.status.containerStatuses`. Zonder `(.status.containerStatuses // [])[]` stopt `jq` met `Cannot iterate over null`.
- **Dubbele aanhalingstekens in Bash rond `jsonpath`**: Bash interpreteert `$` en soms escape-tekens binnen dubbele quotes. Zet een `jsonpath`-expressie daarom altijd tussen enkele aanhalingstekens (`'...'`).
- **Vergeten van `range` bij lijsten**: Op een lijst (`kubectl get pods`) zit elk object onder `.items[*]`. Zonder `{range .items[*]}` en `{end}` verschijnen alle velden achter elkaar op één regel zonder regeleinde.
- **Client-side filteren op grote clusters**: Op clusters met duizenden pods is `kubectl get pods -A -o json` traag. Beperk de API-respons eerst met `-n <namespace>`, `-l <label>` of `--field-selector`.

## Controle achteraf

Verifieer dat je script schoon eindigt (`exit 0`) ook wanneer er geen afwijkingen worden gevonden, en test tegen een namespace met zowel gezonde als gestopte pods.

```bash safe
bash -n ./k8s-audit.sh
./k8s-audit.sh production
echo "Exitcode: $?"
```

---
id: auto-k8s-argocd-gitops-sync-automatisering
title: Declaratieve Kubernetes-deployments automatiseren met Argo CD
category: automatisering
subcategory: Kubernetes
description: GitOps-deployments opzetten met Argo CD Applications en ApplicationSets voor automatische synchronisatie, drift-detectie en gecontroleerde rollbacks.
kind: procedure
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Argo CD, Kubernetes, GitOps, YAML]
tags: [ArgoCD, GitOps, Kubernetes, ApplicationSet, CI-CD, declarative, syncPolicy, selfHeal, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-k8s-kubectl-jsonpath-custom-columns, git-basis-versiebeheer-scripts, auto-docker-compose-auto-update-watchtower]
status: practice
errorcodes: []
source: Argo CD-documentatie | https://argo-cd.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij traditionele CI/CD-pipelines pusht een buildserver wijzigingen met `kubectl apply` naar het cluster, wat brede clusterrechten buiten het cluster vereist en configuratiedrift onopgemerkt laat. Met Argo CD draai je dat om naar pull-based GitOps: Git is de enige bron van waarheid en Argo CD vergelijkt continu de gewenste status in Git met de actuele status in Kubernetes. Handmatige wijzigingen op het cluster worden direct gesignaleerd of automatisch teruggedraaid.

## Kernonderdelen en opties

Voor één applicatie volstaat een `Application`-manifest; voor tientallen microservices of meerdere omgevingen gebruik je een `ApplicationSet` met generators.

| Onderdeel | Functie | Praktijktoepassing |
| --- | --- | --- |
| `Application` | Koppelt één Git-pad aan één doelcluster/namespace | Standaard bouwsteen voor Kustomize-, Helm- of YAML-apps |
| `ApplicationSet` | Genereert automatisch meerdere `Application`-objecten | Uitrollen over `dev`/`test`/`prod` via Git-mappen of lijst |
| `syncPolicy.automated.prune` | Verwijdert resources die uit Git zijn weggehaald | Voorkomt verweesde Services of ConfigMaps in het cluster |
| `syncPolicy.automated.selfHeal` | Herstelt handmatige wijzigingen op het cluster | Handhaaft Git als enige bron van waarheid |
| `syncOptions: [CreateNamespace=true]` | Maakt de doel-namespace automatisch aan | Voorkomt sync-fouten bij nieuwe applicaties |
| `ignoreDifferences` | Negeert velden die een andere controller beheert | Bijv. `spec.replicas` wanneer HPA actief is |

## Stappenplan en voorbeeldscript

Definieer eerst een enkelvoudige `Application` voor een Kustomize-overlay in Git, inclusief `prune`, `selfHeal` en automatische retry bij tijdelijke API-fouten.

```yaml
# argocd/apps/webapp-prod.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: webapp-prod
  namespace: argocd
  finalizers:
    - resources-finalizer.argocd.argoproj.io
spec:
  project: default
  source:
    repoURL: https://git.example.local/platform/k8s-gitops.git
    targetRevision: main
    path: apps/webapp/overlays/prod
  destination:
    server: https://kubernetes.default.svc
    namespace: webapp-prod
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
      - ServerSideApply=true
    retry:
      limit: 5
      backoff:
        duration: 10s
        factor: 2
        maxDuration: 3m
```

Wanneer je meerdere omgevingen of diensten op dezelfde manier wilt beheren, gebruik je een `ApplicationSet` met een Git-directory-generator. Elke nieuwe map onder `apps/services/*` wordt dan automatisch gedeployed.

```yaml
# argocd/applicationsets/platform-services.yaml
apiVersion: argoproj.io/v1alpha1
kind: ApplicationSet
metadata:
  name: platform-services
  namespace: argocd
spec:
  generators:
    - git:
        repoURL: https://git.example.local/platform/k8s-gitops.git
        revision: main
        directories:
          - path: apps/services/*
  template:
    metadata:
      name: "{{path.basename}}"
    spec:
      project: default
      source:
        repoURL: https://git.example.local/platform/k8s-gitops.git
        targetRevision: main
        path: "{{path}}"
      destination:
        server: https://kubernetes.default.svc
        namespace: "{{path.basename}}"
      syncPolicy:
        automated:
          prune: true
          selfHeal: true
        syncOptions:
          - CreateNamespace=true
```

Pas het manifest toe op het cluster en forceer indien nodig een directe synchronisatie via de Argo CD CLI:

```bash change
kubectl apply -f argocd/apps/webapp-prod.yaml
argocd app sync webapp-prod --prune
```

## Voorbeeld

```text output
TIMESTAMP                  GROUP        KIND        NAMESPACE    NAME         STATUS  HEALTH   HOOK  MESSAGE
2026-12-09T14:22:01+01:00  apps         Deployment  webapp-prod  webapp       Synced  Healthy        deployment.apps/webapp configured
2026-12-09T14:22:01+01:00               Service     webapp-prod  webapp-svc   Synced  Healthy        service/webapp-svc unchanged
Name:               argocd/webapp-prod
Health Status:      Healthy
Sync Status:        Synced to main (a4c89e1)
```

## Veelvoorkomende fouten

- **Conflict tussen `selfHeal` en HorizontalPodAutoscaler (HPA)**: Als `spec.replicas` in Git staat én een HPA het aantal pods schaalt, blijft Argo CD de deployment voortdurend terugzetten. Laat `replicas` weg uit het Git-manifest of configureer `ignoreDifferences`.
- **Onbedoeld verwijderen van productie-resources via `prune`**: Een foutieve verplaatsing van mappen in Git kan bij `prune: true` direct Deployments of PVC's verwijderen. Bescherm kritieke PVC's met de annotatie `argocd.argoproj.io/sync-options: Prune=false`.
- **Applicatie blijft `OutOfSync` door standaardvelden**: Kubernetes vult sommige velden server-side aan. Gebruik `ServerSideApply=true` of controleer via `argocd app diff webapp-prod` welk veld afwijkt.
- **Ontbrekende `finalizers` bij opruimen**: Zonder `resources-finalizer.argocd.argoproj.io` verwijdert `kubectl delete application` alleen het Argo CD-object, terwijl alle onderliggende pods en services achterblijven.

## Controle achteraf

Controleer de synchronisatie- en gezondheidsstatus van alle applicaties en verifieer dat er geen onverwachte diffs openstaan.

```bash safe
argocd app list
argocd app diff webapp-prod
kubectl get applications,applicationsets -n argocd
```

---
id: auto-docker-compose-auto-update-watchtower
title: Container-updates gecontroleerd automatiseren met Renovate, Watchtower of Diun
category: automatisering
subcategory: Containerautomatisering
description: Docker Compose-images veilig en reproduceerbaar bijwerken door de aanpak van Renovate met CI/CD te vergelijken met Watchtower en Diun.
kind: concept
platform: Linux / Docker
difficulty: gemiddeld
tech: [Docker Compose, Renovate, Diun, Watchtower]
tags: [Docker, Docker-Compose, Renovate, Watchtower, Diun, container-updates, CI-CD, security, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [docker-compose-healthcheck-startvolgorde, dockerfile-recepten-voor-beheerders, auto-k8s-argocd-gitops-sync-automatisering, webhooks-event-driven-automatisering]
status: practice
errorcodes: []
source: Renovate-documentatie | https://docs.renovatebot.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verouderde container-images bevatten vaak bekende kwetsbaarheden (CVE's), maar ongecontroleerde automatische updates in productie kunnen door breaking changes diensten offline halen. In deze referentie vergelijk je twee gangbare patronen: declaratieve, reviewbare updates via **Renovate + Git/CI** versus directe runtime-tooling zoals **Watchtower** en **Diun** (Docker Image Update Notifier).

## Kernonderdelen en opties

De juiste keuze hangt af van de kritikaliteit van de omgeving. Voor productieomgevingen is Git-gestuurd updaten via Renovate de standaard; voor thuislabs of niet-kritieke ontwikkelhosts zijn Diun of gelabelde Watchtower-runs bruikbaar.

| Aanpak / Tool | Werking | Sterkte | Risico |
| --- | --- | --- | --- |
| **Renovate + CI/CD** | Opent automatisch Pull Requests bij nieuwe image-tags of digests | Volledige changelog, versiepinning, tests en rollback via Git | Vereist Git-workflow en CI-deployment |
| **Diun** | Controleert registries op nieuwe digests en stuurt meldingen | Geen onverwachte herstarts; ideaal voor gecontroleerde actie | Voert zelf geen update uit |
| **Watchtower** | Pollt registries en herstart containers automatisch | Zeer eenvoudig op te zetten voor losse hosts | Kans op uitval bij major updates of DB-migraties |
| **Image digest pinning** | Gebruikt `image:1.27@sha256:...` in Compose | 100% reproduceerbare builds, immuun voor tag-mutaties | Zonder automatisering lastig handmatig bij te houden |

## Stappenplan en voorbeeldscript

Voor een gecontroleerde productieworkflow pin je eerst versies in `docker-compose.yml` (nooit `:latest`) en voeg je een `renovate.json` toe aan je repository. Renovate groepeert patch-updates en laat major-updates wachten op handmatige goedkeuring.

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": [
    "config:recommended",
    "docker:pinDigests"
  ],
  "schedule": [
    "before 06:00 on monday"
  ],
  "packageRules": [
    {
      "matchDatasources": ["docker"],
      "matchUpdateTypes": ["minor", "patch", "digest"],
      "groupName": "docker-non-major-updates",
      "automerge": false
    },
    {
      "matchDatasources": ["docker"],
      "matchUpdateTypes": ["major"],
      "labels": ["major-update", "manual-review"]
    }
  ]
}
```

Wil je op een losse Linux-host wél automatisch meldingen ontvangen zonder containers ongevraagd te herstarten, gebruik dan **Diun** met labels in Docker Compose. Wanneer je toch Watchtower gebruikt op een testomgeving, beperk die dan altijd met `--label-enable` en sluit databases uit.

```yaml
# docker-compose.diun.yml
services:
  diun:
    image: crazymax/diun:4.28
    container_name: diun
    restart: unless-stopped
    volumes:
      - /srv/diun/data:/data
      - /var/run/docker.sock:/var/run/docker.sock:ro
    environment:
      - TZ=Europe/Amsterdam
      - DIUN_WATCH_SCHEDULE=0 6 * * *
      - DIUN_PROVIDERS_DOCKER=true
      - DIUN_PROVIDERS_DOCKER_WATCHBYDEFAULT=false
      - DIUN_NOTIF_WEBHOOK_ENDPOINT=https://hooks.example.local/diun
      - DIUN_NOTIF_WEBHOOK_METHOD=POST

  caddy:
    image: caddy:2.8.4-alpine
    restart: unless-stopped
    labels:
      - "diun.enable=true"
      - "diun.watch_repo=true"
      - "diun.include_tags=^2\\.8\\.[0-9]+-alpine$"
```

Na het goedkeuren van een Renovate-PR of Diun-melding rol je de update veilig uit op de host:

```bash change
cd /srv/apps/reverse-proxy
git pull --ff-only
docker compose pull
docker compose up -d --remove-orphans
docker image prune -f --filter "until=168h"
```

## Voorbeeld

```text output
[+] Pulling 1/1
 ✔ caddy Pulled                                                            3.4s
[+] Running 1/1
 ✔ Container reverse-proxy-caddy-1  Started                                0.8s
Total reclaimed space: 142.6MB
```

## Veelvoorkomende fouten

- **`:latest`-tags gebruiken in combinatie met Watchtower**: Een major upgrade (bijvoorbeeld PostgreSQL 16 naar 17) start dan automatisch met een incompatibele datadirectory, waardoor de database niet meer opstart. Pin altijd minimaal op `major.minor` (zoals `postgres:16.6-alpine`).
- **Docker-socket met schrijfrechten delen aan monitoringtools**: Diun heeft alleen leesrechten nodig; mount de socket daarom altijd read-only (`:ro`) om het aanvalsoppervlak te verkleinen.
- **Docker Hub rate limits raken**: Een te korte polling-interval (bijv. elke 5 minuten) put anonieme pull-limieten snel uit. Plan controles één keer per dag of week en gebruik een authenticatie-account of pull-through cache.
- **Geen healthcheck na herstart**: Zonder `healthcheck` in `docker-compose.yml` meldt `docker compose up -d` succes zodra het proces start, ook al crasht de applicatie enkele seconden later.

## Controle achteraf

Controleer na elke uitrol de actuele image-digests, de health-status van de containers en eventuele fouten in de logs.

```bash safe
docker compose ps
docker inspect --format '{{.Name}} -> {{.Config.Image}} ({{.State.Health.Status}})' $(docker compose ps -q)
docker compose logs --tail 25 --no-color
```

---
id: auto-mon-prometheus-alertmanager-webhooks
title: Alerts vanuit Alertmanager omzetten in tickets of chatberichten via webhooks
category: automatisering
subcategory: Monitoring en alerting
description: Prometheus Alertmanager-alerts via een beveiligde Python webhook-ontvanger routeren naar Microsoft Teams, Slack of een ticketsysteem.
kind: script
platform: Linux / Python 3
difficulty: gemiddeld
tech: [Prometheus, Alertmanager, Python, Webhooks]
tags: [Prometheus, Alertmanager, webhooks, alerting, Teams, Slack, ticketing, Python, monitoring, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [webhooks-event-driven-automatisering, python-http-retries-timeouts, auto-mon-zabbix-api-hosts-automatisch, auto-n8n-selfhosted-it-workflow-orchestratie]
status: practice
errorcodes: []
source: Prometheus Alertmanager-documentatie | https://prometheus.io/docs/alerting/latest/configuration/#webhook_config | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard e-mailalerts verdwijnen snel in drukke mailboxen en missen directe koppeling met het incidentproces. Alertmanager kan gegroepeerde en gededupliceerde alerts als gestructureerde JSON-payload versturen naar een webhook-endpoint. Met een kleine webhook-bridge vertaal je die payload naar een leesbaar Teams- of Slack-bericht of open je automatisch een incidentticket in bijvoorbeeld TOPdesk, Jira of ServiceNow — inclusief automatische sluiting zodra de status `resolved` binnenkomt.

## Kernonderdelen en opties

Door routering en groepering in `alertmanager.yml` te regelen voorkom je alert-storms bij een netwerk- of serverstoring.

| Onderdeel | Functie | Praktijktoepassing |
| --- | --- | --- |
| `group_by` | Groepeert verwante alerts in één melding | Bijv. `['alertname', 'cluster', 'severity']` |
| `group_wait` / `group_interval` | Wacht kort om extra alerts te bundelen | Voorkomt 50 losse tickets bij één switch-uitval |
| `send_resolved: true` | Stuurt ook een webhook bij herstel | Sluit tickets of stuurt een groene herstelmelding |
| `http_config.authorization` | Stuurt een Bearer-token mee | Beveiligt de webhook-ontvanger tegen ongeautoriseerde POSTs |
| `fingerprint` | Unieke hash per alert-instantie | Gebruik als deduplicatiesleutel om dubbele tickets te voorkomen |
| `max_alerts` | Beperkt aantal alerts per webhook-call | Houdt chatberichten en API-payloads binnen limieten |

## Stappenplan en voorbeeldscript

Configureer eerst een receiver en route in `/etc/alertmanager/alertmanager.yml`:

```yaml
# /etc/alertmanager/alertmanager.yml
route:
  receiver: webhook-bridge
  group_by: ["alertname", "severity", "instance"]
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  routes:
    - matchers:
        - severity="critical"
      receiver: webhook-bridge

receivers:
  - name: webhook-bridge
    webhook_configs:
      - url: "http://127.0.0.1:9099/alert"
        send_resolved: true
        max_alerts: 10
        http_config:
          authorization:
            type: Bearer
            credentials_file: /etc/alertmanager/webhook.token
```

Schrijf vervolgens een lichtgewicht Python-ontvanger (met `flask` en `requests`) die het Bearer-token valideert, de Alertmanager-JSON verwerkt en doorstuurt naar een chat- of ticket-API.

```python safe
#!/usr/bin/env python3
"""Webhook-bridge die Prometheus Alertmanager-payloads doorstuurt naar chat/ticketing."""

import hmac
import logging
import os
from flask import Flask, abort, jsonify, request
import requests

app = Flask(__name__)
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

EXPECTED_TOKEN = os.environ["WEBHOOK_AUTH_TOKEN"]
CHAT_WEBHOOK_URL = os.environ["CHAT_WEBHOOK_URL"]


def verify_bearer_token(auth_header: str) -> bool:
    prefix = "Bearer "
    if not auth_header.startswith(prefix):
        return False
    provided = auth_header[len(prefix):]
    return hmac.compare_digest(provided, EXPECTED_TOKEN)


@app.post("/alert")
def handle_alert():
    if not verify_bearer_token(request.headers.get("Authorization", "")):
        abort(401)

    payload = request.get_json(silent=True) or {}
    alerts = payload.get("alerts", [])
    forwarded = 0

    for alert in alerts:
        status = alert.get("status", "unknown").upper()
        labels = alert.get("labels", {})
        annotations = alert.get("annotations", {})

        title = f"[{status}] {labels.get('alertname', 'Alert')} ({labels.get('severity', 'info')})"
        summary = annotations.get("summary", "Geen samenvatting beschikbaar")
        instance = labels.get("instance", "onbekend")
        fingerprint = alert.get("fingerprint", "n/a")

        message = {
            "text": f"{title}\nHost: {instance}\nDetails: {summary}\nID: {fingerprint}"
        }
        resp = requests.post(CHAT_WEBHOOK_URL, json=message, timeout=10)
        resp.raise_for_status()
        forwarded += 1

    logging.info("Verwerkt: %d alerts doorgestuurd", forwarded)
    return jsonify({"status": "ok", "forwarded": forwarded}), 200


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=9099)
```

Herlaad Alertmanager nadat je de configuratie hebt gecontroleerd met `amtool`:

```bash change
amtool check-config /etc/alertmanager/alertmanager.yml
systemctl reload alertmanager
```

## Voorbeeld

```text output
Checking '/etc/alertmanager/alertmanager.yml'  SUCCESS
Found:
 - global config
 - route
 - 0 inhibit rules
 - 1 receivers
 - 0 templates

2026-12-09 15:10:04,312 [INFO] Verwerkt: 1 alerts doorgestuurd
{"forwarded":1,"status":"ok"}
```

## Veelvoorkomende fouten

- **Geen deduplicatie bij `repeat_interval`**: Alertmanager stuurt een actieve alert na `repeat_interval` opnieuw. Gebruik de `fingerprint` van de alert om in het ticketsysteem te controleren of er al een open incident bestaat in plaats van elke 4 uur een nieuw ticket te openen.
- **Ontbrekende authenticatie op de webhook-poort**: Bind de bridge altijd aan `127.0.0.1` (of achter een TLS reverse proxy) en valideer een Bearer-token met `hmac.compare_digest` tegen timing-aanvallen.
- **Alertmanager-retries lopen vast door trage downstream-API**: Als het ticketsysteem langzaam reageert, krijgt Alertmanager een time-out en blijft het dezelfde alert herhalen. Zet strikte timeouts (`timeout=10`) en geef snel HTTP 200/202 terug zodra het bericht in een lokale wachtrij staat.
- **Ontbrekende `annotations.summary` in alert-regels**: Gebruik altijd `.get("summary", ...)` met een fallback zodat één slordig gedefinieerde Prometheus-regel geen `KeyError` veroorzaakt.

## Controle achteraf

Simuleer een test-alert direct richting de webhook-bridge met `curl` en controleer dat zowel ongeldige tokens (HTTP 401) als geldige payloads (HTTP 200) juist worden afgehandeld.

```bash safe
# Test zonder token (moet 401 teruggeven)
curl -s -o /dev/null -w "Zonder token HTTP: %{http_code}\n" -X POST http://127.0.0.1:9099/alert

# Test met geldig token en voorbeeldsignaal
curl -s -X POST http://127.0.0.1:9099/alert \
  -H "Authorization: Bearer ${WEBHOOK_AUTH_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"alerts":[{"status":"firing","fingerprint":"abc123","labels":{"alertname":"HostHighCpu","severity":"warning","instance":"srv-web-01"},"annotations":{"summary":"CPU boven 90% gedurende 5m"}}]}'
```

---
id: auto-mon-zabbix-api-hosts-automatisch
title: Hosts, hostgroups en templates automatisch registreren via de Zabbix API
category: automatisering
subcategory: Monitoring en alerting
description: Servers en netwerkapparaten idempotent toevoegen en bijwerken in Zabbix via de JSON-RPC API met Python en Bearer-tokenauthenticatie.
kind: script
platform: Python 3 / Linux
difficulty: gemiddeld
tech: [Zabbix, Python, JSON-RPC, REST API]
tags: [Zabbix, JSON-RPC, API, Python, monitoring, hosts, templates, idempotent, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-http-retries-timeouts, auto-net-netbox-api-source-of-truth, auto-mon-prometheus-alertmanager-webhooks, auto-n8n-selfhosted-it-workflow-orchestratie]
status: practice
errorcodes: []
source: Zabbix API-documentatie | https://www.zabbix.com/documentation/current/en/manual/api | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nieuwe VM's en switches handmatig aanklikken in de Zabbix-webinterface leidt tot vergeten hosts, inconsistente naamgeving en ontbrekende templates. Via de Zabbix JSON-RPC API (`api_jsonrpc.php`) koppel je server-provisioning of je CMDB/NetBox direct aan monitoring. Door eerst met `host.get` te controleren of een host al bestaat, maak je het script volledig idempotent.

## Kernonderdelen en opties

Sinds Zabbix 6.4/7.0 wordt authenticatie via een HTTP `Authorization: Bearer <API_TOKEN>` header aanbevolen in plaats van het oude `auth`-veld in de JSON-body.

| JSON-RPC Methode | Functie | Praktijktoepassing |
| --- | --- | --- |
| `hostgroup.get` | Zoekt het `groupid` van een hostgroep | Voorkomt hardcoded ID's die per Zabbix-omgeving verschillen |
| `template.get` | Zoekt het `templateid` op technische naam | Koppelt bijv. `Linux by Zabbix agent` of `Cisco IOS by SNMP` |
| `host.get` | Controleert of de host al bestaat | Maakt het script idempotent (aanmaken of bijwerken) |
| `host.create` | Registreert een nieuwe host met interfaces | Stelt IP, poort (`10050`), groepen, templates en tags in |
| `host.update` | Past groepen, templates of tags aan | Houdt bestaande hosts synchroon met de CMDB |
| `apiinfo.version` | Geeft de Zabbix-versie terug (zonder auth) | Snelle connectiviteitscontrole vóór de echte run |

## Stappenplan en voorbeeldscript

Maak in Zabbix onder **Users -> API tokens** een token aan voor een service-account met alleen de benodigde rechten op de doel-hostgroepen. Sla het script `register_zabbix_host.py` op:

```python change
#!/usr/bin/env python3
"""Idempotent registreren van een Linux-host in Zabbix 7.x via JSON-RPC API."""

import os
import sys
import requests

ZABBIX_URL = os.environ["ZABBIX_API_URL"]  # bijv. https://zabbix.example.local/api_jsonrpc.php
ZABBIX_TOKEN = os.environ["ZABBIX_API_TOKEN"]


def zbx_call(method: str, params: dict, req_id: int = 1) -> dict | list:
    headers = {
        "Content-Type": "application/json-rpc",
        "Authorization": f"Bearer {ZABBIX_TOKEN}",
    }
    payload = {
        "jsonrpc": "2.0",
        "method": method,
        "params": params,
        "id": req_id,
    }
    resp = requests.post(ZABBIX_URL, json=payload, headers=headers, timeout=15)
    resp.raise_for_status()
    body = resp.json()
    if "error" in body:
        raise RuntimeError(f"Zabbix API-fout in {method}: {body['error']}")
    return body["result"]


def ensure_host(hostname: str, ip_address: str, group_name: str, template_name: str) -> None:
    groups = zbx_call("hostgroup.get", {"filter": {"name": [group_name]}})
    if not groups:
        raise ValueError(f"Hostgroup niet gevonden: {group_name}")
    group_id = groups[0]["groupid"]

    templates = zbx_call("template.get", {"filter": {"host": [template_name]}})
    if not templates:
        raise ValueError(f"Template niet gevonden: {template_name}")
    template_id = templates[0]["templateid"]

    existing = zbx_call("host.get", {"filter": {"host": [hostname]}})
    if existing:
        host_id = existing[0]["hostid"]
        zbx_call(
            "host.update",
            {
                "hostid": host_id,
                "groups": [{"groupid": group_id}],
                "templates": [{"templateid": template_id}],
            },
        )
        print(f"Host bijgewerkt: {hostname} (hostid={host_id})")
        return

    created = zbx_call(
        "host.create",
        {
            "host": hostname,
            "name": hostname,
            "interfaces": [
                {
                    "type": 1,  # 1 = Zabbix agent, 2 = SNMP
                    "main": 1,
                    "useip": 1,
                    "ip": ip_address,
                    "dns": "",
                    "port": "10050",
                }
            ],
            "groups": [{"groupid": group_id}],
            "templates": [{"templateid": template_id}],
            "tags": [{"tag": "managed_by", "value": "automation"}],
        },
    )
    print(f"Host aangemaakt: {hostname} (hostid={created['hostids'][0]})")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Gebruik: register_zabbix_host.py <hostname> <ip-adres>")
        sys.exit(2)
    ensure_host(
        hostname=sys.argv[1],
        ip_address=sys.argv[2],
        group_name="Linux servers",
        template_name="Linux by Zabbix agent",
    )
```

Voer het script uit met omgevingsvariabelen:

```bash change
export ZABBIX_API_URL="https://zabbix.example.local/api_jsonrpc.php"
export ZABBIX_API_TOKEN="<ZABBIX_API_TOKEN>"
python3 register_zabbix_host.py srv-app-04 10.40.2.14
```

## Voorbeeld

```text output
Host aangemaakt: srv-app-04 (hostid=10642)
```

Bij een tweede uitvoering op dezelfde host blijft de actie veilig en zonder foutmelding:

```text output
Host bijgewerkt: srv-app-04 (hostid=10642)
```

## Veelvoorkomende fouten

- **Foutieve `Authorization`-methode in Zabbix 7.0+**: In nieuwere Zabbix-versies is het oude `auth`-veld in de JSON-body verwijderd. Gebruik altijd de HTTP-header `Authorization: Bearer <TOKEN>`.
- **Verwarring tussen `host` (technische naam) en `name` (zichtbare naam)**: `template.get` met `filter.host` zoekt op de technische templatenaam. Gebruik je een afwijkende weergavenaam, dan retourneert de API een lege lijst.
- **Overschrijven van bestaande groepen bij `host.update`**: Het veld `groups` in `host.update` vervangt de volledige lijst met groepen op de host. Wil je extra groepen behouden, lees ze dan eerst uit met `selectHostGroups` en voeg ze samen.
- **Ontbrekende `details` bij SNMP-interfaces**: Kies je `type: 2` (SNMP), dan vereist Zabbix een extra `details`-object met onder andere `version`, `bulk` en SNMPv3-velden of `community`.

## Controle achteraf

Vraag de aangemaakte host en de gekoppelde templates terug via een read-only API-call met `curl` en `jq`.

```bash safe
curl -s -X POST "${ZABBIX_API_URL}" \
  -H "Content-Type: application/json-rpc" \
  -H "Authorization: Bearer ${ZABBIX_API_TOKEN}" \
  -d '{"jsonrpc":"2.0","method":"host.get","params":{"filter":{"host":["srv-app-04"]},"selectParentTemplates":["name"],"selectInterfaces":["ip","port"]},"id":1}' | jq '.result'
```

---
id: auto-n8n-selfhosted-it-workflow-orchestratie
title: IT-beheerprocessen visueel automatiseren met self-hosted n8n
category: automatisering
subcategory: Workflow-orchestratie
description: Self-hosted n8n opzetten met Docker Compose en PostgreSQL voor veilige IT-workflows zoals alert-verrijking, onboarding en API-koppelingen.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [n8n, Docker Compose, PostgreSQL, Webhooks]
tags: [n8n, workflow, orchestratie, webhooks, Docker-Compose, IT-automatisering, onboarding, API, self-hosted]
wp: [P2-K1-W2, P2-K2-W1]
related: [webhooks-event-driven-automatisering, auto-mon-prometheus-alertmanager-webhooks, auto-mon-zabbix-api-hosts-automatisch, docker-compose-healthcheck-startvolgorde]
status: practice
errorcodes: []
source: n8n-documentatie | https://docs.n8n.io/hosting/installation/docker/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel IT-processen — zoals het verrijken van een monitoring-alert met CMDB-data, het aanmaken van een Jira-ticket en het sturen van een Teams-bericht, of het orkestreren van een nieuwe-medewerker-onboarding — koppelen drie tot vijf verschillende API's aan elkaar. Met self-hosted **n8n** bouw je deze koppelingen visueel met kant-en-klare nodes, aangevuld met eigen JavaScript/Python-code waar nodig, terwijl alle data en credentials binnen je eigen infrastructuur blijven.

## Kernonderdelen en opties

Voor betrouwbaar productiegebruik draai je n8n met PostgreSQL als backend, een vaste encryptiesleutel voor opgeslagen credentials en een reverse proxy met TLS.

| Onderdeel | Functie | Praktijktoepassing |
| --- | --- | --- |
| `N8N_ENCRYPTION_KEY` | Versleutelt opgeslagen API-keys en wachtwoorden | Vastleggen in `.env` en meenemen in je beveiligde back-up |
| `WEBHOOK_URL` | Publieke/interne basis-URL voor inkomende triggers | Zorgt dat gegenereerde webhook-URL's kloppen achter een proxy |
| **Webhook-node** | Ontvangt HTTP POST-events van Zabbix/Alertmanager | Start event-driven workflows met Header- of Basic-auth |
| **HTTP Request-node** | Koppelt elke REST- of GraphQL-API | Ondersteunt retries, paginering en OAuth2/Bearer-auth |
| **IF / Switch-node** | Routeert op basis van status of ernst | Bijv. `critical` naar PagerDuty en `warning` alleen naar Teams |
| **Error Workflow** | Centrale foutafhandeling bij mislukte runs | Stuurt direct een melding naar het beheerteam als een flow faalt |

## Stappenplan en voorbeeldscript

Maak een projectmap aan met een afgeschermd `.env`-bestand (`chmod 600`) en start n8n samen met PostgreSQL via Docker Compose.

```bash change
mkdir -p /srv/n8n
cat <<'EOF' > /srv/n8n/.env
POSTGRES_USER=n8n
POSTGRES_PASSWORD=<DB_PASSWORD>
POSTGRES_DB=n8n
N8N_ENCRYPTION_KEY=<RANDOM_32_CHAR_SECRET>
N8N_HOST=n8n.example.local
WEBHOOK_URL=https://n8n.example.local/
GENERIC_TIMEZONE=Europe/Amsterdam
EOF
chmod 600 /srv/n8n/.env
```

Maak `/srv/n8n/docker-compose.yml` aan met een healthcheck op PostgreSQL zodat n8n pas start wanneer de database klaar is:

```yaml
# /srv/n8n/docker-compose.yml
services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    env_file: .env
    volumes:
      - pg_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 5

  n8n:
    image: docker.n8n.io/n8nio/n8n:1.72.1
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    env_file: .env
    environment:
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_PORT=5432
      - DB_POSTGRESDB_DATABASE=${POSTGRES_DB}
      - DB_POSTGRESDB_USER=${POSTGRES_USER}
      - DB_POSTGRESDB_PASSWORD=${POSTGRES_PASSWORD}
      - N8N_PROTOCOL=https
      - N8N_PORT=5678
      - EXECUTIONS_DATA_PRUNE=true
      - EXECUTIONS_DATA_MAX_AGE=168
    ports:
      - "127.0.0.1:5678:5678"
    volumes:
      - n8n_data:/home/node/.n8n

volumes:
  pg_data:
  n8n_data:
```

Start de stack en exporteer workflows periodiek naar Git via de ingebouwde n8n CLI voor versiebeheer:

```bash change
cd /srv/n8n
docker compose up -d
docker compose exec -T n8n n8n export:workflow --all --output=/home/node/.n8n/workflows-backup.json
```

## Voorbeeld

```text output
[+] Running 2/2
 ✔ Container n8n-postgres-1  Healthy                                       5.4s
 ✔ Container n8n-n8n-1       Started                                       6.1s
Successfully exported 4 workflows to /home/node/.n8n/workflows-backup.json.
```

## Veelvoorkomende fouten

- **Verlies van `N8N_ENCRYPTION_KEY` bij herstel**: Zonder exact dezelfde encryptiesleutel zijn alle opgeslagen credentials in de PostgreSQL-database na een restore onleesbaar. Sla de sleutel los op in een wachtwoordkluis.
- **Database groeit vol door uitvoeringslogs**: Bij workflows die elke minuut draaien vult de tabel `execution_entity` snel gigabytes. Schakel altijd `EXECUTIONS_DATA_PRUNE=true` en `EXECUTIONS_DATA_MAX_AGE` in.
- **Webhook-endpoints zonder authenticatie openstellen**: Configureer op elke Webhook-node minimaal Header Auth (een geheim token) en stel n8n niet rechtstreeks zonder TLS-proxy bloot aan internet.
- **Geen versiebeheer op workflows**: Wijzigingen in de web-UI hebben standaard geen Git-historie. Exporteer workflows regelmatig met `n8n export:workflow` naar een Git-repository.

## Controle achteraf

Controleer de health-endpoint van n8n, de status van beide containers en test of een geactiveerde webhook-trigger reageert met de verwachte HTTP-statuscode.

```bash safe
docker compose -f /srv/n8n/docker-compose.yml ps
curl -s http://127.0.0.1:5678/healthz
echo ""
```
