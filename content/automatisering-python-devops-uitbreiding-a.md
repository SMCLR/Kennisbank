---
id: python-csv-json-yaml-configuratiebestanden
title: Python CSV, JSON en YAML verwerken voor beheer en configuratie
category: automatisering
subcategory: python
description: Gestructureerde inventaris- en configuratiebestanden in CSV-, JSON- en YAML-formaat veilig inlezen, valideren en wegschrijven met Python.
kind: script
platform: Platformonafhankelijk
difficulty: beginner
tech: [Python 3, JSON, YAML, CSV, PyYAML]
tags: [python, csv, json, yaml, pyyaml, safe_load, dictreader, configuratiebeheer, parsing, serialisatie, inventaris, automatisering]
wp: [B1-K1-W2, P2-K1-W2]
related: [python-systeembeheer, python-venv-pip-requests-json, python-pytest-beheerscripts-testen, powershell-rest-json]
status: official
errorcodes: []
source: Python Standard Library Documentation | https://docs.python.org/3/library/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Systeem- en netwerkbeheerders wisselen voortdurend gestructureerde data uit tussen tools: gebruikerslijsten uit Active Directory in CSV, API-responses in JSON en playbooks of applicatie-instellingen in YAML. Met de standaardmodules `csv` en `json` en het externe pakket `PyYAML` verwerk je deze bestanden betrouwbaar in Python zonder handmatig tekstregels te splitsen.

## Formaten en Python-modules

| Formaat | Python-module | Inlezen naar dict/list | Wegschrijven | Typisch beheergebruik |
| :--- | :--- | :--- | :--- | :--- |
| CSV | `csv` (standaard) | `csv.DictReader(f, delimiter=';')` | `csv.DictWriter(f, fieldnames=...)` | Gebruikersimport, serverinventaris, lograpportage |
| JSON | `json` (standaard) | `json.load(f)` / `json.loads(s)` | `json.dump(data, f, indent=2)` | REST API-payloads, statusbestanden, cloudconfig |
| YAML | `yaml` (`PyYAML`) | `yaml.safe_load(f)` | `yaml.safe_dump(data, f, sort_keys=False)` | Ansible-variabelen, Docker/netwerk-configuraties |

> [!VERIFIEER] Nederlandse Excel-exporten gebruiken vrijwel altijd een puntkomma (`;`) als scheidingsteken en soms `utf-8-sig` (UTF-8 met BOM). Controleer de bestandsencoding en delimiter voordat je een bulkimport uitvoert.

Installeer `PyYAML` altijd binnen een virtuele omgeving omdat YAML geen onderdeel is van de Python-standaardbibliotheek:

```bash change
python3 -m venv .venv
source .venv/bin/activate
pip install pyyaml
```

Gebruik onderstaand scriptpatroon om een CSV-inventaris om te zetten naar een YAML-configuratiebestand en JSON-auditbestand:

```python change
from pathlib import Path
import csv
import json
import yaml

csv_pad = Path("servers.csv")
yaml_pad = Path("inventory.yaml")
json_pad = Path("audit.json")

servers = []
with csv_pad.open(mode="r", encoding="utf-8-sig", newline="") as f:
    reader = csv.DictReader(f, delimiter=";")
    for rij in reader:
        servers.append({
            "hostname": rij["hostname"].strip(),
            "ip": rij["ip"].strip(),
            "port": int(rij["port"]),
            "enabled": rij["enabled"].strip().lower() == "true",
        })

config = {"domain": "contoso.local", "hosts": servers}

with yaml_pad.open(mode="w", encoding="utf-8") as f:
    yaml.safe_dump(config, f, default_flow_style=False, sort_keys=False)

with json_pad.open(mode="w", encoding="utf-8") as f:
    json.dump(config, f, indent=2)

print(f"Verwerkt: {len(servers)} hosts naar {yaml_pad} en {json_pad}")
```

## Voorbeeld

Stel dat `servers.csv` de volgende regels bevat:

```text safe
hostname;ip;port;enabled
SRV-01;10.20.10.5;443;true
SRV-02;10.20.10.6;8443;false
```

Na uitvoering van het script en controle van het gegenereerde YAML-bestand ziet de uitvoer er als volgt uit:

```text output
Verwerkt: 2 hosts naar inventory.yaml en audit.json
--- Inhoud inventory.yaml ---
domain: contoso.local
hosts:
- hostname: SRV-01
  ip: 10.20.10.5
  port: 443
  enabled: true
- hostname: SRV-02
  ip: 10.20.10.6
  port: 8443
  enabled: false
```

## Veelvoorkomende fouten

- **`yaml.load()` gebruiken in plaats van `yaml.safe_load()`**: `yaml.load()` zonder veilige loader kan willekeurige Python-objecten uitvoeren bij onbetrouwbare invoer; gebruik altijd `yaml.safe_load()` en `yaml.safe_dump()`.
- **Geen `newline=""` meegeven bij CSV op Windows**: zonder `newline=""` in `open()` schrijft `csv.writer` op Windows dubbele lege regels tussen elke datarij.
- **Vergeten dat CSV alles als tekst (`str`) inleest**: getallen zoals poort `443` of booleans zoals `"false"` blijven strings (waarbij `bool("false")` in Python `True` oplevert!) tenzij je ze expliciet converteert.
- **`json.load()` verwarren met `json.loads()`**: de variant met een `s` verwacht een tekststring in het geheugen, terwijl `json.load()` een geopend bestandsobject verwacht.

## Controle achteraf

Valideer vanaf de commandline of het gegenereerde JSON- en YAML-bestand syntactisch geldig is en de verwachte sleutels bevat:

```bash safe
python3 -m json.tool audit.json > /dev/null && echo "JSON OK"
python3 -c "import yaml; d = yaml.safe_load(open('inventory.yaml')); print('YAML OK, hosts:', len(d['hosts']))"
```
---
id: python-paramiko-netmiko-ssh-automatisering
title: SSH-automatisering voor servers en netwerkapparatuur met Paramiko en Netmiko
category: automatisering
subcategory: python
description: Commando's en configuratiewijzigingen geautomatiseerd uitvoeren via SSH op Linux-servers met Paramiko en op switches of routers met Netmiko.
kind: script
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Python 3, SSH, Paramiko, Netmiko]
tags: [python, ssh, paramiko, netmiko, netwerkautomatisering, cisco, linux, cli, switch, router, sftp, beheer]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [python-systeembeheer, python-csv-json-yaml-configuratiebestanden, ansible-concept-playbook, powershell-remoting-invoke-command]
status: general
errorcodes: []
source: Netmiko & Paramiko Documentation | https://ktbyers.github.io/netmiko/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je op tientallen Linux-servers of netwerkswitches informatie wilt opvragen of VLAN- en NTP-instellingen wilt aanpassen, is handmatig inloggen foutgevoelig. `Paramiko` biedt een directe SSHv2- en SFTP-implementatie voor standaard Linux/Unix-servers, terwijl `Netmiko` boven op Paramiko bouwt en specifiek CLI-prompts, paginering (`--More--`) en configuratiemodi van netwerkleveranciers afhandelt.

## Keuze tussen Paramiko en Netmiko

| Eigenschap | Paramiko | Netmiko |
| :--- | :--- | :--- |
| Primair doel | Linux/Unix-servers en SFTP-bestandsoverdracht | Switches, routers en firewalls (Cisco, HP/Aruba, FortiGate, Juniper) |
| Uitvoeringsmodel | Niet-interactief kanaal per `exec_command()` | Interactieve shellsessie met automatische prompt-detectie |
| Paginering (`--More--`) | Niet nodig bij standaard Linux-commando's | Schakelt `terminal length 0` automatisch in bij verbinden |
| Configuratiemodus | Handmatig via `sudo` of configuratiebestanden | Ingebouwd via `send_config_set()` en `save_config()` |
| Authenticatie | SSH-keys (`Ed25519`/`RSA`) of wachtwoord | SSH-keys, wachtwoord en `secret` (enable-wachtwoord) |

> [!VERIFIEER] Controleer de exacte `device_type`-waarde in Netmiko per besturingssysteem van je switch of firewall (bijvoorbeeld `cisco_ios`, `aruba_osswitch` of `linux`). Een verkeerd type veroorzaakt time-outs bij het herkennen van de CLI-prompt.

Installeer `netmiko` in een virtuele omgeving (`paramiko` wordt automatisch meegeïnstalleerd als afhankelijkheid):

```bash change
python3 -m venv .venv
source .venv/bin/activate
pip install netmiko
```

Onderstaand voorbeeld controleert eerst schijfruimte op een Linux-host met `Paramiko` via SSH-key-authenticatie en past daarna met `Netmiko` een NTP-server toe op een switch, zonder wachtwoorden hard in de broncode te zetten:

```python change
import os
import paramiko
from netmiko import ConnectHandler, NetmikoTimeoutException, NetmikoAuthenticationException

# 1. Linux-server uitlezen met Paramiko en host-key-verificatie
ssh = paramiko.SSHClient()
ssh.load_system_host_keys()
ssh.set_missing_host_key_policy(paramiko.RejectPolicy())

ssh.connect(
    hostname="srv-lin-01.contoso.local",
    username="svc_admin",
    key_filename="/home/svc_admin/.ssh/id_ed25519",
    timeout=10,
)
_, stdout, stderr = ssh.exec_command("df -h /var")
print(stdout.read().decode().strip())
ssh.close()

# 2. Netwerkswitch configureren met Netmiko
sw_core = {
    "device_type": "cisco_ios",
    "host": "10.20.10.254",
    "username": os.environ["NET_USER"],
    "password": os.environ["NET_PASS"],
    "timeout": 15,
}

try:
    with ConnectHandler(**sw_core) as conn:
        output = conn.send_config_set(["ntp server 10.20.10.5"])
        conn.save_config()
        ntp_status = conn.send_command("show ntp associations")
        print(ntp_status)
except (NetmikoTimeoutException, NetmikoAuthenticationException) as fout:
    print(f"Verbindingsfout op {sw_core['host']}: {fout}")
```

## Voorbeeld

Wanneer de host-key van `srv-lin-01.contoso.local` in `known_hosts` staat en de omgevingsvariabelen `NET_USER` en `NET_PASS` gezet zijn, geeft het script de volgende uitvoer:

```text output
Filesystem      Size  Used Avail Use% Mounted on
/dev/sda2        40G   12G   26G  32% /var
  address         ref clock       st   when   poll reach  delay  offset   disp
*~10.20.10.5      193.79.237.14    2     14     64   377  1.420   0.112  0.450
```

## Veelvoorkomende fouten

- **`AutoAddPolicy()` in productie gebruiken**: hiermee accepteert Paramiko blindelings onbekende SSH-hostkeys en ben je kwetsbaar voor Man-in-the-Middle-aanvallen; vul eerst `~/.ssh/known_hosts` via `ssh-keyscan` en gebruik `RejectPolicy()`.
- **`Paramiko.exec_command()` gebruiken tegen netwerkswitches**: veel switches weigeren losse exec-kanalen of verliezen context tussen twee commando's zoals `configure terminal` en `interface Gi0/1`.
- **Wachtwoorden hardcoded in het Python-script opslaan**: bewaar inloggegevens nooit in Git, maar lees ze uit omgevingsvariabelen, SSH-keys of een kluis (`getpass` voor interactief gebruik).
- **Vergeten `save_config()` aan te roepen in Netmiko**: wijzigingen via `send_config_set()` staan alleen in de `running-config` en gaan verloren bij een reboot van de switch als ze niet naar `startup-config` zijn weggeschreven.

## Controle achteraf

Controleer met een read-only verificatiescript of een snelle one-liner of de SSH-verbinding sluitend werkt en de configuratie in de `startup-config` aanwezig is:

```bash safe
ssh -o BatchMode=yes svc_admin@srv-lin-01.contoso.local "uptime"
```
---
id: python-pytest-beheerscripts-testen
title: Python-beheerscripts geautomatiseerd testen met pytest en mocking
category: automatisering
subcategory: python
description: Unit-tests schrijven met pytest, tmp_path en unittest.mock om systeembeheerscripts veilig te testen zonder wijzigingen op productieservers.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Python 3, pytest, unittest.mock]
tags: [python, pytest, unittest, mock, monkeypatch, tmp_path, testen, kwaliteitsborging, ci-cd, beheerscripts, assert]
wp: [B1-K1-W2, P2-K1-W3, P2-K2-W2]
related: [python-systeembeheer, python-csv-json-yaml-configuratiebestanden, git-basis-versiebeheer-scripts, ci-cd-github-actions-basis]
status: official
errorcodes: []
source: pytest Documentation | https://docs.pytest.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een fout in een opschoon-, back-up- of provisioningscript kan in enkele seconden verkeerde bestanden verwijderen of onjuiste firewallregels uitrollen. Met `pytest` test je de logica, foutafhandeling en randgevallen van beheerfuncties vooraf op je werkstation of in een CI/CD-pipeline, terwijl externe afhankelijkheden (schijfpaden, API's, SSH-sessies) veilig geïsoleerd blijven.

## Belangrijkste pytest-bouwstenen voor beheerders

| Onderdeel | Functie in beheertests | Praktisch voorbeeld |
| :--- | :--- | :--- |
| `assert expressie` | Controleert of uitkomst overeenkomt met verwachting | `assert parse_vlan("10") == 10` |
| `pytest.raises(Error)` | Verifieert dat ongeldige invoer een fout afvangt | Testen of VLAN `5000` een `ValueError` geeft |
| `tmp_path` fixture | Maakt per test een tijdelijke, geïsoleerde map aan | Logrotatie of CSV-export testen zonder echte mappen te raken |
| `@pytest.mark.parametrize` | Draait dezelfde test met meerdere invoerwaarden | Tien verschillende hostnamen en IP-adressen achter elkaar testen |
| `monkeypatch` / `unittest.mock` | Vervangt externe aanroepen of omgevingsvariabelen | `subprocess.run` of REST API-call simuleren zonder netwerk |

> [!VERIFIEER] Splits beheerscripts altijd in herbruikbare functies en plaats uitvoerbare code onder `if __name__ == "__main__":`. Zonder deze scheiding voert Python het hele script direct uit zodra `pytest` het bestand importeert!

Installeer `pytest` in je ontwikkelomgeving en richt je project overzichtelijk in met een `tests/`-map:

```bash change
python3 -m venv .venv
source .venv/bin/activate
pip install pytest
```

Voorbeeld van een beheermodule `vlan_beheer.py` en bijbehorende testset `tests/test_vlan_beheer.py`:

```python safe
# Bestand: vlan_beheer.py
import subprocess

def valideer_vlan(vlan_tekst: str) -> int:
    vlan_id = int(vlan_tekst)
    if not 1 <= vlan_id <= 4094:
        raise ValueError(f"Ongeldig VLAN-ID: {vlan_id}")
    return vlan_id

def controleer_host_bereikbaar(ip: str) -> bool:
    result = subprocess.run(
        ["ping", "-c", "1", "-W", "1", ip],
        capture_output=True,
        text=True,
        check=False,
    )
    return result.returncode == 0
```

```python safe
# Bestand: tests/test_vlan_beheer.py
from unittest.mock import patch, MagicMock
import pytest
from vlan_beheer import valideer_vlan, controleer_host_bereikbaar

@pytest.mark.parametrize("invoer,verwacht", [("1", 1), ("20", 20), ("4094", 4094)])
def test_valideer_vlan_geldig(invoer, verwacht):
    assert valideer_vlan(invoer) == verwacht

@pytest.mark.parametrize("ongeldig", ["0", "4095", "-5", "abc"])
def test_valideer_vlan_ongeldig(ongeldig):
    with pytest.raises(ValueError):
        valideer_vlan(ongeldig)

def test_controleer_host_bereikbaar_zonder_echte_ping():
    nep_resultaat = MagicMock(returncode=0)
    with patch("vlan_beheer.subprocess.run", return_value=nep_resultaat) as mock_run:
        assert controleer_host_bereikbaar("10.20.10.5") is True
        mock_run.assert_called_once()
```

## Voorbeeld

Voer de testsuite uitgebreid (`-v`) uit vanuit de hoofdmap van het project:

```bash safe
pytest -v
```

```text output
============================= test session starts ==============================
platform linux -- Python 3.12.3, pytest-8.3.2
collected 8 items

tests/test_vlan_beheer.py::test_valideer_vlan_geldig[1-1] PASSED         [ 12%]
tests/test_vlan_beheer.py::test_valideer_vlan_geldig[20-20] PASSED       [ 25%]
tests/test_vlan_beheer.py::test_valideer_vlan_geldig[4094-4094] PASSED   [ 37%]
tests/test_vlan_beheer.py::test_valideer_vlan_ongeldig[0] PASSED         [ 50%]
tests/test_vlan_beheer.py::test_valideer_vlan_ongeldig[4095] PASSED      [ 62%]
tests/test_vlan_beheer.py::test_valideer_vlan_ongeldig[-5] PASSED        [ 75%]
tests/test_vlan_beheer.py::test_valideer_vlan_ongeldig[abc] PASSED       [ 87%]
tests/test_vlan_beheer.py::test_controleer_host_bereikbaar_zonder_echte_ping PASSED [100%]

============================== 8 passed in 0.06s ===============================
```

## Veelvoorkomende fouten

- **Code op top-level laten staan zonder `if __name__ == "__main__":`**: bij het importeren door `pytest` draait het script dan direct tegen echte mappen of servers.
- **Verkeerde bestandsnaamgeving**: `pytest` ontdekt standaard alleen bestanden die beginnen met `test_` of eindigen op `_test.py` en functies die beginnen met `test_`.
- **Het verkeerde pad mocken met `patch()`**: je moet altijd patchen waar de functie wordt geïmporteerd en aangeroepen (`vlan_beheer.subprocess.run`), niet globaal als de module deze al lokaal heeft ingeladen.
- **Echte productiepaden zoals `/etc` of `C:\Windows` aanspreken in tests**: gebruik altijd de `tmp_path` fixture zodat tests geen administratorrechten nodig hebben en geen restbestanden achterlaten.

## Controle achteraf

Controleer of alle tests gevonden worden zonder ze direct uit te voeren (`--collect-only`) en verifieer dat de exitcode `0` is voor gebruik in CI/CD:

```bash safe
pytest --collect-only -q && pytest -q
```
---
id: ansible-roles-templates-jinja2
title: Ansible roles en dynamische Jinja2-templates opzetten
category: automatisering
subcategory: ansible
description: Herbruikbare serverconfiguraties structureren met Ansible roles, variabelenhiërarchie, handlers en dynamische Jinja2-configuratietemplates.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Ansible, Jinja2, YAML, Linux]
tags: [ansible, roles, jinja2, templates, handlers, ansible-galaxy, defaults, vars, idempotentie, configuratiebeheer, nginx, sshd]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W1]
related: [ansible-concept-playbook, ansible-windows-winrm-beheren, git-basis-versiebeheer-scripts, python-csv-json-yaml-configuratiebestanden]
status: official
errorcodes: []
source: Ansible Documentation - Roles & Templating | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_reuse_roles.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een Ansible-playbook groeit naar honderden regels voor webservers, SSH-hardening en monitoring, wordt één enkel bestand onoverzichtelijk. Met **roles** splits je taken, handlers, standaardvariabelen en bestanden op in een vaste mappenstructuur, en met **Jinja2-templates** (`.j2`) genereer je per server automatisch het juiste configuratiebestand op basis van host- en groepsvariabelen.

## Standaardmappenstructuur van een Ansible role

| Map in `roles/webserver/` | Doel | Opmerking over prioriteit en werking |
| :--- | :--- | :--- |
| `defaults/main.yaml` | Standaardvariabelen voor de role | Laagste prioriteit; makkelijk te overschrijven in `group_vars` of `host_vars` |
| `tasks/main.yaml` | Hoofdlijst met uit te voeren taken | Wordt automatisch uitgevoerd wanneer de role wordt aangeroepen |
| `handlers/main.yaml` | Acties bij wijzigingen (`notify`) | Draait pas aan het einde van het play en alleen bij status `changed` |
| `templates/` | Dynamische `.j2` Jinja2-sjablonen | Verwerkt via `ansible.builtin.template` met variabelen, `if` en `for` |
| `files/` | Statische bestanden zonder variabelen | Gekopieerd 1-op-1 via `ansible.builtin.copy` |
| `vars/main.yaml` | Interne rolevariabelen | Zeer hoge prioriteit; moeilijker te overschrijven vanuit de inventory |

> [!VERIFIEER] Gebruik in moderne Ansible-versies altijd Fully Qualified Collection Names (FQCN) zoals `ansible.builtin.template` en `ansible.builtin.service` in plaats van korte modulenamen om naamconflicten tussen collections te voorkomen.

Maak een nieuwe role-skeletstructuur aan met `ansible-galaxy`:

```bash change
mkdir -p roles
ansible-galaxy role init roles/nginx_vhost
```

Vul vervolgens `defaults/main.yaml`, de Jinja2-template `templates/vhost.conf.j2`, `tasks/main.yaml` en `handlers/main.yaml` in:

```yaml change
# roles/nginx_vhost/defaults/main.yaml
http_port: 8080
server_domain: app.contoso.local
upstream_servers:
  - 10.20.10.5
  - 10.20.10.6
```

```text change
# {{ ansible_managed }}
upstream backend_pool {
{% for backend in upstream_servers %}
    server {{ backend }}:8000;
{% endfor %}
}

server {
    listen {{ http_port }};
    server_name {{ server_domain }};
    # Host: {{ inventory_hostname }}
    location / {
        proxy_pass http://backend_pool;
    }
}
```

```yaml change
# roles/nginx_vhost/tasks/main.yaml
- name: Installeer Nginx pakket
  ansible.builtin.package:
    name: nginx
    state: present

- name: Plaats vhost configuratie vanuit Jinja2 template
  ansible.builtin.template:
    src: vhost.conf.j2
    dest: /etc/nginx/conf.d/app.conf
    owner: root
    group: root
    mode: "0644"
    validate: "nginx -t -c /etc/nginx/nginx.conf"
  notify: Reload nginx

# roles/nginx_vhost/handlers/main.yaml (apart bestand!)
# - name: Reload nginx
#   ansible.builtin.service:
#     name: nginx
#     state: reloaded
```

## Voorbeeld

Roep de role aan vanuit `site.yaml` en draai eerst een veilige dry-run met `--check --diff` tegen `srv-web-01.contoso.local`:

```bash safe
ansible-playbook -i inventory.ini site.yaml --check --diff
```

```text output
PLAY [Configureer webservers] **************************************************

TASK [nginx_vhost : Plaats vhost configuratie vanuit Jinja2 template] **********
--- before
+++ after: /home/admin/.ansible/tmp/vhost.conf.j2
@@ -0,0 +1,13 @@
+# Ansible managed
+upstream backend_pool {
+    server 10.20.10.5:8000;
+    server 10.20.10.6:8000;
+}
+
+server {
+    listen 8080;
+    server_name app.contoso.local;
+    # Host: srv-web-01.contoso.local
+    location / {
+        proxy_pass http://backend_pool;
+    }
+}
changed: [srv-web-01.contoso.local]

RUNNING HANDLER [nginx_vhost : Reload nginx] ***********************************
changed: [srv-web-01.contoso.local]

PLAY RECAP *********************************************************************
srv-web-01.contoso.local   : ok=3    changed=2    unreachable=0    failed=0
```

## Veelvoorkomende fouten

- **Overschrijfbare standaardwaarden in `vars/main.yaml` zetten**: variabelen in `vars/` overschrijven `group_vars` en `host_vars`; zet aanpasbare standaardwaarden daarom altijd in `defaults/main.yaml`.
- **`ansible.builtin.copy` gebruiken voor een `.j2`-bestand**: `copy` kopieert het bestand letterlijk inclusief `{{ variabelen }}` zonder Jinja2 te renderen, waardoor de doelservice crasht bij herladen.
- **Naam in `notify` komt niet exact overeen met de handlernaam**: hoofdletterverschillen tussen `notify` en `- name:` in `handlers/main.yaml` zorgen dat Ansible faalt of de service niet herlaadt.
- **Geen configuratievalidatie vóór service-reload**: als een gerenderde template een syntaxisfout bevat, breekt een herstart de dienst; gebruik waar mogelijk de `validate:`-parameter of een pre-reload checktaak.

## Controle achteraf

Controleer eerst de playbooksyntaxis en voer het playbook daarna een tweede keer uit om idempotentie te bewijzen (`changed=0`):

```bash safe
ansible-playbook -i inventory.ini site.yaml --syntax-check
ansible-playbook -i inventory.ini site.yaml
```
---
id: ansible-windows-winrm-beheren
title: Windows Server op afstand beheren met Ansible en WinRM
category: automatisering
subcategory: ansible
description: Ansible control node koppelen aan Windows Server via WinRM over HTTPS met Kerberos of NTLM voor geautomatiseerd pakket-, service- en functiebeheer.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Ansible, Windows Server, WinRM, PowerShell, pywinrm]
tags: [ansible, windows-server, winrm, https, 5986, pywinrm, kerberos, ntlm, ansible-windows, configuratiebeheer, powershell]
wp: [B1-K2-W2, B1-K3-W1, P2-K1-W2]
related: [ansible-concept-playbook, ansible-roles-templates-jinja2, powershell-remoting-invoke-command, powershell-secrets-credentials]
status: official
errorcodes: []
source: Ansible Windows Guide | https://docs.ansible.com/ansible/latest/os_guide/intro_windows.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hoewel de Ansible control node op Linux draait, kun je er net zo goed Windows Server 2022 en 2025 mee configureren zonder extra agent te installeren. Ansible maakt hiervoor verbinding via **Windows Remote Management (WinRM)** of PowerShell Remoting op poort `5986` (HTTPS) en voert op de achtergrond PowerShell-gebaseerde modules uit uit de collectie `ansible.windows`.

## Vereisten en verbindingsparameters

| Onderdeel | Waar instellen | Aanbevolen waarde | Toelichting |
| :--- | :--- | :--- | :--- |
| `pywinrm` | Linux control node (`pip`) | `pywinrm[kerberos]` of `pywinrm[credssp]` | Python-bibliotheek waarmee Ansible het WinRM-protocol spreekt |
| `ansible.windows` | Linux control node (`galaxy`) | Laatste stabiele collectie | Bevat kerntaken zoals `win_ping`, `win_service`, `win_feature` |
| WinRM HTTPS-listener | Windows doelserver | TCP-poort `5986` met geldig TLS-certificaat | Versleutelt verkeer; vermijd onversleutelde HTTP op poort `5985` |
| `ansible_winrm_transport` | Ansible `group_vars` | `kerberos` (domein) of `ntlm` / `credssp` | Kerberos heeft de voorkeur binnen Active Directory (`contoso.local`) |

> [!VERIFIEER] In moderne omgevingen ondersteunt Windows Server naast WinRM ook de ingebouwde OpenSSH Server (`ansible_connection: ssh` met `ansible_shell_type: powershell`). Controleer in het teambeleid of WinRM over `5986` of OpenSSH over `22` de standaard is.

### Stap 1: Control node (Linux) voorbereiden

Installeer de Python WinRM-client en de benodigde Windows-collectie:

```bash change
python3 -m pip install "pywinrm>=0.4.3"
ansible-galaxy collection install ansible.windows
```

### Stap 2: HTTPS WinRM-listener controleren of aanmaken op Windows Server

Controleer op de Windows-doelserver of er al een HTTPS-listener op poort `5986` actief is met een servercertificaat uit de interne PKI, of maak deze aan en open de firewallregel:

```powershell change admin
$cert = Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.Subject -like "*$env:COMPUTERNAME*" } |
    Select-Object -First 1

New-Item -Path WSMan:\localhost\Listener -Transport HTTPS -Address * -CertificateThumbPrint $cert.Thumbprint -Force
Enable-PSRemoting -Force
New-NetFirewallRule -Name "Ansible-WinRM-HTTPS" -DisplayName "WinRM HTTPS (5986)" -Protocol TCP -LocalPort 5986 -Action Allow
```

### Stap 3: Inventory en playbook configureren

Configureer de groepsvariabelen (wachtwoorden versleuteld via `ansible-vault`) en een basisplaybook:

```yaml change
# group_vars/windows_servers.yaml
ansible_connection: winrm
ansible_port: 5986
ansible_winrm_scheme: https
ansible_winrm_transport: ntlm
ansible_winrm_server_cert_validation: validate
ansible_user: CONTOSO\svc_ansible
ansible_password: "{{ vault_win_password }}"
```

```yaml change
# win_iis_setup.yaml
- name: Beheer Windows Server basisrollen en services
  hosts: windows_servers
  tasks:
    - name: Installeer IIS Web-Server feature
      ansible.windows.win_feature:
        name: Web-Server
        state: present
      register: iis_install

    - name: Herstart Windows Server indien vereist door feature-installatie
      ansible.windows.win_reboot:
      when: iis_install.reboot_required

    - name: Zorg dat Windows Time service automatisch start en draait
      ansible.windows.win_service:
        name: W32Time
        start_mode: auto
        state: started
```

## Voorbeeld

Test eerst de bereikbaarheid met `ansible.windows.win_ping` en voer daarna het playbook uit tegen `SRV-WIN-01.contoso.local` (`10.20.10.15`):

```bash safe
ansible windows_servers -i inventory.ini -m ansible.windows.win_ping --ask-vault-pass
```

```text output
Vault password:
SRV-WIN-01.contoso.local | SUCCESS => {
    "changed": false,
    "ping": "pong"
}
```

## Veelvoorkomende fouten

- **`ansible.builtin.ping` gebruiken op een Windows-host**: de standaard `ping`-module verwacht Python op de doelserver en faalt op een standaard Windows Server; gebruik altijd `ansible.windows.win_ping`.
- **`ansible_winrm_server_cert_validation: ignore` laten staan in productie**: bij zelfondertekende labcertificaten wordt dit vaak tijdelijk gezet, maar in productie schakelt dit certificaatcontrole uit; installeer het interne Root CA-certificaat op de Linux control node.
- **Double-hop authenticatiefout bij netwerkshares**: met `ntlm` mag de doelserver geen doorverbinding maken naar een UNC-pad zoals `\\SRV-FS-01\Software`; gebruik daarvoor `kerberos` met delegatie, `credssp` of `become: true` met `become_method: runas`.
- **Poort `5985` (HTTP) openzetten over het netwerk**: schakel `AllowUnencrypted` nooit in; dwing altijd HTTPS af op TCP-poort `5986`.

## Controle achteraf

Verifieer vanaf de Linux control node dat poort `5986` bereikbaar is en de `W32Time`- en `W3SVC`-services op de Windows-host de status `running` hebben:

```bash safe
ansible windows_servers -i inventory.ini -m ansible.windows.win_service_info -a "name=W3SVC" --ask-vault-pass
```
