---
id: python-sqlite3-lokale-statusdatabase-scripts
title: SQLite3 in Python als lokale statusdatabase voor beheerscripts
category: automatisering
subcategory: Python
description: Sla uitvoergeschiedenis, hoststatussen en foutmeldingen van beheerscripts betrouwbaar op in een lokale SQLite-database met de ingebouwde sqlite3-module.
kind: script
platform: Linux / Windows
difficulty: gemiddeld
tech: [Python]
tags: [python, sqlite3, database, statusdatabase, sql, automatisering, logging, beheerscript, persistence, parameterized query, transactie]
wp: [P2-K1-W2, B1-K2-W1]
related: [python-systeembeheer, python-venv-pip-requests-json, python-dotenv-omgevingsvariabelen-config, git-basis-versiebeheer-scripts]
status: practice
errorcodes: []
source: Python Docs — sqlite3 | https://docs.python.org/3/library/sqlite3.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Periodieke beheerscripts (zoals back-upcontroles, patchchecks of service-inventarisaties) moeten onthouden wat de vorige run heeft gedaan. Losse CSV- of tekstbestanden raken snel corrupt bij gelijktijdige schrijfacties of herhaalde updates. Met `sqlite3` — standaard aanwezig in Python zonder extra pakketten — bouw je een compacte, transactionele statusdatabase in één lokaal `.db`-bestand.

## Kernconcepten voor statusopslag

| Onderdeel | Functie in beheerscript | Praktische richtlijn |
|---|---|---|
| `sqlite3.connect(pad)` | Opent of maakt het databasebestand aan | Stel `timeout=10` in tegen korte locks |
| `with conn:` | Beheert automatische `COMMIT` en `ROLLBACK` | Gebruik altijd een contextmanager bij schrijfacties |
| `row_factory = sqlite3.Row` | Maakt kolommen per naam toegankelijk (`row["host"]`) | Voorkomt fouten met kolomindexen bij schema-aanpassing |
| Parameterized query (`?`) | Scheidt SQL-structuur van invoerwaarden | Gebruik nooit f-strings in SQL om fouten en injectie te voorkomen |
| `PRAGMA journal_mode=WAL` | Staat gelijktijdig lezen en schrijven toe | Handig wanneer monitoring en scripts dezelfde DB gebruiken |

## Database initialiseren en status wegschrijven

Het onderstaande script maakt de tabel `host_checks` aan als deze nog niet bestaat en werkt per host de laatste status bij via `ON CONFLICT` (upsert).

```python change
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

DB_PATH = Path("status_beheer.db")

def init_db(db_path: Path) -> None:
    with sqlite3.connect(db_path, timeout=10) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS host_checks (
                host TEXT PRIMARY KEY,
                status TEXT NOT NULL,
                melding TEXT NOT NULL,
                laatste_check TEXT NOT NULL
            )
            """
        )

def sla_status_op(db_path: Path, host: str, status: str, melding: str) -> None:
    tijdstip = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with sqlite3.connect(db_path, timeout=10) as conn:
        conn.execute(
            """
            INSERT INTO host_checks (host, status, melding, laatste_check)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(host) DO UPDATE SET
                status = excluded.status,
                melding = excluded.melding,
                laatste_check = excluded.laatste_check
            """,
            (host, status, melding, tijdstip),
        )

if __name__ == "__main__":
    init_db(DB_PATH)
    sla_status_op(DB_PATH, "srv-web01", "OK", "HTTP 200 binnen 85 ms")
    sla_status_op(DB_PATH, "srv-db01", "FOUT", "Timeout op poort 5432")
```

## Statussen veilig uitlezen voor rapportage

Met `sqlite3.Row` en een alleen-lezen URI (`mode=ro`) lees je rapportages uit zonder per ongeluk een nieuw leeg databasebestand aan te maken.

```python safe
import sqlite3
from pathlib import Path

def toon_storingen(db_path: Path) -> None:
    uri = f"file:{db_path.resolve()}?mode=ro"
    with sqlite3.connect(uri, uri=True) as conn:
        conn.row_factory = sqlite3.Row
        rijen = conn.execute(
            "SELECT host, status, melding, laatste_check FROM host_checks WHERE status != ? ORDER BY host",
            ("OK",),
        ).fetchall()
        for rij in rijen:
            print(f"{rij['host']} | {rij['status']} | {rij['melding']} ({rij['laatste_check']})")

if __name__ == "__main__":
    toon_storingen(Path("status_beheer.db"))
```

## Voorbeeld

Uitvoer van het rapportagescript nadat twee hosts zijn gecontroleerd en één databasehost niet reageert:

```text output
srv-db01 | FOUT | Timeout op poort 5432 (2026-12-06T08:15:02+00:00)
```

## Veelvoorkomende fouten

- **Vergeten te committen:** Zonder `with conn:` of expliciete `conn.commit()` verdwijnen alle `INSERT`- en `UPDATE`-acties zodra het script sluit.
- **`sqlite3.OperationalError: database is locked`:** Twee cronjobs of Scheduled Tasks schrijven tegelijk zonder `WAL`-modus of voldoende `timeout`.
- **SQL opbouwen met f-strings:** Quotes in een foutmelding (zoals `can't connect`) breken de query af; gebruik altijd `?`-placeholders en een tuple.
- **Database op een netwerkshare plaatsen:** SQLite-filelocking is onbetrouwbaar over SMB/NFS; sla het `.db`-bestand lokaal op en maak apart een back-up.

## Controle achteraf

- Draai het schrijfscript tweemaal achter elkaar en controleer dat het aantal rijen voor dezelfde `host` gelijk blijft (idempotente upsert).
- Controleer met `PRAGMA integrity_check;` via Python of `sqlite3` CLI dat het resultaat exact `ok` is.
- Verifieer dat het `.db`-bestand (plus eventuele `-wal`- en `-shm`-bestanden) is opgenomen in `.gitignore` zodat lokale testdata niet in Git terechtkomt.
---
id: python-jinja2-netwerkconfiguraties-genereren
title: Netwerkconfiguraties genereren met Python en Jinja2-templates
category: automatisering
subcategory: Python
description: Genereer consistente switch-, VLAN- en routerconfiguraties uit gestructureerde YAML- of JSON-data met Jinja2-templates in Python.
kind: script
platform: Linux / Windows
difficulty: gemiddeld
tech: [Python]
tags: [python, jinja2, templates, netwerkautomatisering, configuratie, yaml, switch, vlan, rendering, strictundefined, netdevops]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-systeembeheer, python-venv-pip-requests-json, ansible-concept-playbook, git-basis-versiebeheer-scripts]
status: practice
errorcodes: []
source: Python Docs — Standard Library & Packaging | https://docs.python.org/3/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Handmatig switch- of routerconfiguraties kopiëren en aanpassen leidt snel tot typefouten in VLAN-ID's, IP-adressen of trunkpoorten. Door netwerkdata (YAML) te scheiden van de configuratiestructuur (Jinja2-template) genereer je met één Python-script foutloze en reproduceerbare configuratiebestanden voor tientallen apparaten tegelijk.

## Jinja2-syntax voor netwerktemplates

| Syntax | Betekenis | Toepassing in netwerkconfig |
|---|---|---|
| `{{ variabele }}` | Plaatst waarde van een variabele | Hostname, management-IP of VLAN-naam |
| `{% for item in lijst %}` | Herhaalt een blok voor elk element | Aanmaken van VLAN's of switchpoorten |
| `{% if voorwaarde %}` | Voegt regels alleen toe als conditie klopt | Onderscheid tussen access- en trunkpoort |
| `trim_blocks=True` | Verwijdert lege regel na `{% ... %}` | Houdt CLI-configuratie netjes zonder gaten |
| `StrictUndefined` | Stopt direct bij ontbrekende variabele | Voorkomt lege IP- of VLAN-regels in productie |

## Databestand en template opzetten

Sla de apparaatgegevens gestructureerd op in `switch_data.yaml`. Installeer vooraf in een virtual environment de pakketten `jinja2` en `pyyaml`.

```yaml safe
hostname: sw-access-01
mgmt_vlan: 99
mgmt_ip: 10.99.0.11
mgmt_mask: 255.255.255.0
vlans:
  - id: 10
    naam: KANTOOR
  - id: 20
    naam: VOIP
interfaces:
  - naam: GigabitEthernet0/1
    modus: access
    vlan: 10
    omschrijving: Werkplek-A01
  - naam: GigabitEthernet0/24
    modus: trunk
    allowed_vlans: "10,20,99"
    omschrijving: Uplink-Core01
```

Het bijbehorende Jinja2-template (`templates/switch.j2`) vertaalt deze data naar een uniforme CLI-configuratie:

```ini safe
hostname {{ hostname }}
!
{% for vlan in vlans %}
vlan {{ vlan.id }}
 name {{ vlan.naam }}
{% endfor %}
!
interface Vlan{{ mgmt_vlan }}
 ip address {{ mgmt_ip }} {{ mgmt_mask }}
 no shutdown
!
{% for poort in interfaces %}
interface {{ poort.naam }}
 description {{ poort.omschrijving }}
{% if poort.modus == "access" %}
 switchport mode access
 switchport access vlan {{ poort.vlan }}
{% else %}
 switchport mode trunk
 switchport trunk allowed vlan {{ poort.allowed_vlans }}
{% endif %}
 no shutdown
!
{% endfor %}
```

## Configuratie renderen met Python

Het renderscript gebruikt `StrictUndefined` zodat een vergeten sleutel in het YAML-bestand direct een duidelijke `UndefinedError` geeft in plaats van een halve configuratie.

```python change
from pathlib import Path
import yaml
from jinja2 import Environment, FileSystemLoader, StrictUndefined

BASE_DIR = Path(".")
env = Environment(
    loader=FileSystemLoader(BASE_DIR / "templates"),
    undefined=StrictUndefined,
    trim_blocks=True,
    lstrip_blocks=True,
)

data = yaml.safe_load((BASE_DIR / "switch_data.yaml").read_text(encoding="utf-8"))
template = env.get_template("switch.j2")
config_tekst = template.render(**data)

uitvoer_pad = BASE_DIR / "output" / f"{data['hostname']}.cfg"
uitvoer_pad.parent.mkdir(parents=True, exist_ok=True)
uitvoer_pad.write_text(config_tekst, encoding="utf-8")
print(f"Gegenereerd: {uitvoer_pad}")
```

## Voorbeeld

Gegenereerde inhoud van `output/sw-access-01.cfg`:

```text output
hostname sw-access-01
!
vlan 10
 name KANTOOR
vlan 20
 name VOIP
!
interface Vlan99
 ip address 10.99.0.11 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/1
 description Werkplek-A01
 switchport mode access
 switchport access vlan 10
 no shutdown
!
interface GigabitEthernet0/24
 description Uplink-Core01
 switchport mode trunk
 switchport trunk allowed vlan 10,20,99
 no shutdown
!
```

## Veelvoorkomende fouten

- **Stilzwijgend lege velden zonder `StrictUndefined`:** Standaard rendert Jinja2 een ontbrekende variabele als lege string, wat ongeldige regels zoals `switchport access vlan ` oplevert.
- **Ongewenste witregels:** Zonder `trim_blocks=True` en `lstrip_blocks=True` ontstaan extra lege regels rond `{% for %}`- en `{% if %}`-blokken.
- **Typefouten in YAML-inspringing:** Tabs in YAML veroorzaken een `ScannerError`; gebruik altijd 2 spaties per niveau.

## Controle achteraf

- Test bewust met een ontbrekend veld in een kopie van `switch_data.yaml` en controleer dat het script stopt met `jinja2.exceptions.UndefinedError`.
- Vergelijk de nieuwe `.cfg` met de vorige versie via `git diff` voordat je de configuratie op een switch of router toepast.
- Controleer dat wachtwoorden of SNMP-strings niet in het YAML-bestand staan, maar apart via omgevingsvariabelen of een vault worden ingeladen.
---
id: python-dotenv-omgevingsvariabelen-config
title: Omgevingsvariabelen en configuratie beheren met python-dotenv
category: automatisering
subcategory: Python
description: Scheid gevoelige API-sleutels, wachtwoorden en omgevingsinstellingen van broncode met .env-bestanden en python-dotenv.
kind: procedure
platform: Linux / Windows
difficulty: gemiddeld
tech: [Python]
tags: [python, dotenv, python-dotenv, env, omgevingsvariabelen, configuratie, secrets, gitignore, os.environ, beveiliging]
wp: [P2-K1-W2, B1-K2-W1]
related: [python-venv-pip-requests-json, git-basis-versiebeheer-scripts, python-sqlite3-lokale-statusdatabase-scripts, python-systeembeheer]
status: practice
errorcodes: []
source: Python Docs — os.environ | https://docs.python.org/3/library/os.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Hardcoded wachtwoorden, API-tokens en serveradressen in Python-scripts vormen een groot beveiligingsrisico zodra code in Git belandt of tussen test en productie wordt verplaatst. Met `python-dotenv` laad je configuratie tijdens ontwikkeling uit een lokaal `.env`-bestand, terwijl op een productieserver de echte systeem-omgevingsvariabelen automatisch voorrang houden.

## Overzicht van configuratiebestanden en prioriteit

| Bestand / bron | In Git committen? | Doel |
|---|---|---|
| `.env` | Nee (altijd in `.gitignore`) | Lokale geheimen en testinstellingen van de beheerder |
| `.env.example` | Ja | Sjabloon met alle vereiste sleutelnamen zonder echte waarden |
| OS-omgevingsvariabelen | N.v.t. | Productiewaarden via systemd, Docker, CI/CD of Windows Task Scheduler |
| `override=False` (standaard) | N.v.t. | Systeemvariabelen winnen altijd van `.env` |

## Stap 1 — Sjabloon, .env en .gitignore inrichten

Maak eerst `.env.example` aan voor collega's en documentatie, en voeg `.env` direct toe aan `.gitignore`.

```ini safe
# .env.example — kopieer naar .env en vul echte waarden in
API_BASE_URL=https://monitoring.intern.local/api
API_TOKEN=vervang-door-eigen-token
REQUEST_TIMEOUT=10
VERIFY_TLS=true
```

Een lokaal `.env`-bestand gebruikt dezelfde sleutel-waardeparen maar blijft strikt op het eigen werkstation of de beheerserver:

```ini change
API_BASE_URL=https://monitoring.test.local/api
API_TOKEN=tok_test_9f8a7b6c5d4e
REQUEST_TIMEOUT=5
VERIFY_TLS=true
```

## Stap 2 — Veilig inlezen en valideren in Python

Installeer `python-dotenv` in je virtual environment (`pip install python-dotenv`). Valideer verplichte variabelen direct bij de start van het script zodat een ontbrekende waarde niet pas halverwege een beheeractie faalt.

```python safe
import os
import sys
from dotenv import load_dotenv

# Laadt .env alleen voor variabelen die nog niet in het OS staan
load_dotenv(override=False)

def vereiste_env(naam: str) -> str:
    waarde = os.getenv(naam)
    if not waarde:
        print(f"Fout: verplichte omgevingsvariabele '{naam}' ontbreekt.", file=sys.stderr)
        sys.exit(1)
    return waarde

def lees_config() -> dict:
    api_url = vereiste_env("API_BASE_URL")
    api_token = vereiste_env("API_TOKEN")
    timeout = int(os.getenv("REQUEST_TIMEOUT", "10"))
    verify_tls = os.getenv("VERIFY_TLS", "true").lower() in ("1", "true", "yes")
    return {
        "api_url": api_url,
        "api_token_lengte": len(api_token),
        "timeout": timeout,
        "verify_tls": verify_tls,
    }

if __name__ == "__main__":
    cfg = lees_config()
    print(f"Config geladen: url={cfg['api_url']}, timeout={cfg['timeout']}s, tls={cfg['verify_tls']}")
```

## Voorbeeld

Uitvoer wanneer alle variabelen aanwezig zijn, gevolgd door een run waarbij `API_TOKEN` ontbreekt:

```text output
Config geladen: url=https://monitoring.test.local/api, timeout=5s, tls=True

Fout: verplichte omgevingsvariabele 'API_TOKEN' ontbreekt.
```

## Veelvoorkomende fouten

- **`.env` per ongeluk meegenomen in een commit:** Als `.env` eenmaal in Git staat, is het geheim gelekt. Roteer het token direct, verwijder het bestand uit de index met `git rm --cached .env` en controleer `.gitignore`.
- **Vergeten types om te zetten:** `os.getenv()` geeft altijd een `str` terug. Een check zoals `if os.getenv("VERIFY_TLS"):` is ook bij `"false"` waar, omdat een niet-lege string altijd truthy is.
- **Verkeerde werkmap bij geplande taken:** Cron of Windows Task Scheduler start vaak vanuit een andere map waardoor `load_dotenv()` het `.env`-bestand niet vindt; geef bij twijfel een expliciet pad mee via `Path(__file__).resolve().parent / ".env"`.
- **Geheimen loggen:** Print nooit `os.environ` of het volledige `API_TOKEN` in stdout of logbestanden.

## Controle achteraf

- Controleer met `git status --ignored` dat `.env` onder genegeerde bestanden staat en `.env.example` wel wordt gevolgd.
- Test dat een OS-omgevingsvariabele voorrang krijgt op `.env` door het script eenmalig met een afwijkende `REQUEST_TIMEOUT` te starten.
- Controleer op Linux de bestandsrechten van `.env` (`chmod 600 .env`) zodat alleen de eigenaar geheimen kan lezen.
---
id: ansible-handlers-idempotentie-changed-when
title: Ansible handlers, idempotentie en changed_when goed inzetten
category: automatisering
subcategory: Configuratiebeheer
description: Voorkom onnodige serviceherstarts en maak playbooks echt idempotent met handlers, notify, changed_when en failed_when.
kind: reference
platform: Linux / Windows
difficulty: gevorderd
tech: [Ansible, YAML]
tags: [ansible, handlers, notify, idempotentie, changed_when, failed_when, flush_handlers, playbook, yaml, configuratiebeheer, check mode]
wp: [P2-K1-W2, B1-K2-W1, B1-K2-W2]
related: [ansible-concept-playbook, ansible-dynamic-inventory-groepen-tags, git-basis-versiebeheer-scripts, python-jinja2-netwerkconfiguraties-genereren]
status: practice
errorcodes: []
source: Ansible Docs — Handlers & Error Handling | https://docs.ansible.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een goed Ansible-playbook is **idempotent**: twee keer achter elkaar uitvoeren levert bij de tweede run `changed=0` op en veroorzaakt geen onnodige downtime. Standaard rapporteren modules zoals `ansible.builtin.command` en `ansible.builtin.shell` echter altijd `changed`. Met `handlers`, `notify`, `changed_when` en `failed_when` stuur je exact wanneer een taak als gewijzigd telt en wanneer een service mag herstarten.

## Kernmechanismen in overzicht

| Mechanisme | Werking | Typisch gebruik |
|---|---|---|
| `notify` + `handlers` | Draait een handler maximaal 1 keer aan het eind van de play, alleen bij `changed` | `nginx` of `sshd` pas herladen na echte configwijziging |
| `listen` | Koppelt één `notify`-naam aan meerdere handlers tegelijk | Meerdere gerelateerde services herladen na certificaatupdate |
| `meta: flush_handlers` | Voert gemelde handlers direct tussentijds uit | Service herstarten voordat een volgende taak een HTTP-check doet |
| `changed_when` | Bepaalt zelf wanneer een taak status `changed` krijgt | Read-only commando's op `changed_when: false` zetten |
| `failed_when` | Bepaalt wanneer een taak als mislukt geldt | Specifieke exitcodes of fouttekst afvangen bij CLI-tools |

## Playbook met handlers en idempotente checks

Het volgende playbook valideert eerst een Nginx-configuratie, herlaadt de service uitsluitend bij een echte wijziging en test pas na `flush_handlers` of de webserver gezond antwoordt.

```yaml change
- name: Nginx idempotent configureren en controleren
  hosts: webservers
  become: true

  tasks:
    - name: Deploy Nginx virtualhost-configuratie
      ansible.builtin.template:
        src: templates/app.conf.j2
        dest: /etc/nginx/sites-available/app.conf
        owner: root
        group: root
        mode: "0644"
        validate: "nginx -t -c /etc/nginx/nginx.conf"
      notify: Herlaad nginx

    - name: Voer gemelde handlers direct uit voor de healthcheck
      ansible.builtin.meta: flush_handlers

    - name: Controleer actieve Nginx-configuratie (alleen-lezen)
      ansible.builtin.command: nginx -T
      register: nginx_dump
      changed_when: false
      failed_when: "'server_name app.intern.local' not in nginx_dump.stdout"

  handlers:
    - name: Herlaad nginx
      ansible.builtin.systemd:
        name: nginx
        state: reloaded
```

## Wanneer gebruik je changed_when bij eigen commando's?

Gebruik `command` of `shell` alleen als er geen dedicated Ansible-module bestaat. Koppel `changed_when` dan aan de uitvoer of exitcode van het commando:

```yaml safe
- name: Werk firewall-regels alleen bij indien nodig
  ansible.builtin.command: /usr/local/bin/sync-rules.sh
  register: sync_result
  changed_when: "'UPDATED' in sync_result.stdout"
  failed_when: sync_result.rc not in [0, 2]
```

## Voorbeeld

Verschil tussen eerste en tweede run van hetzelfde playbook op `srv-web01`:

```text output
# Eerste run (configuratie aangepast)
PLAY RECAP *********************************************************************
srv-web01                  : ok=4    changed=2    unreachable=0    failed=0

# Tweede run (idempotent: geen wijziging, geen reload)
PLAY RECAP *********************************************************************
srv-web01                  : ok=3    changed=0    unreachable=0    failed=0
```

## Veelvoorkomende fouten

- **Handler wordt niet uitgevoerd na fout in latere taak:** Als een taak ná `notify` faalt, slaat Ansible handlers standaard over. Gebruik `meta: flush_handlers` direct na de wijziging of `--force-handlers` bij herstelacties.
- **Taaknaam en `notify`-naam komen niet exact overeen:** Een kleine spelfout of verschil in hoofdletters zorgt voor `The requested handler was not found`.
- **`state: restarted` in plaats van `state: reloaded`:** Een volledige herstart verbreekt actieve sessies; gebruik `reloaded` wanneer de daemon een graceful reload ondersteunt.
- **Vergeten `changed_when: false` op diagnosecommando's:** Hierdoor rapporteert het playbook elke run valse wijzigingen en verliezen rapportages in CI/CD hun waarde.

## Controle achteraf

- Draai het playbook tweemaal achter elkaar zonder tussentijdse aanpassing en controleer dat `changed=0` en `failed=0` in de tweede `PLAY RECAP` staan.
- Test vooraf met `--check --diff` om te zien welke regels zouden wijzigen zonder direct iets op productie te overschrijven.
- Controleer met `systemctl status nginx` het tijdstip van de laatste reload om te bevestigen dat de service bij de tweede run niet is herladen.
---
id: ansible-dynamic-inventory-groepen-tags
title: Ansible dynamic inventory met groepen, tags en filters
category: automatisering
subcategory: Configuratiebeheer
description: Haal beheerde servers automatisch op uit een CMDB, hypervisor of script met een dynamic inventory en groepeer hosts op basis van tags.
kind: procedure
platform: Linux / Windows
difficulty: gevorderd
tech: [Ansible, YAML]
tags: [ansible, dynamic inventory, inventory plugin, groepen, tags, keyed_groups, ansible-inventory, limit, automatisering, configuratiebeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-concept-playbook, ansible-handlers-idempotentie-changed-when, python-systeembeheer, python-dotenv-omgevingsvariabelen-config]
status: practice
errorcodes: []
source: Ansible Docs — Working with dynamic inventory | https://docs.ansible.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

In groeiende omgevingen met VM's, containers of cloudinstanties raakt een statisch `hosts.ini`-bestand snel verouderd: nieuwe servers worden vergeten en verwijderde servers veroorzaken verbindingsfouten. Een **dynamic inventory** vraagt de actuele lijst met hosts en tags direct op bij een bron (zoals een CMDB, hypervisor-API of Python-script) en verdeelt hosts automatisch in Ansible-groepen.

## Vergelijking van inventory-vormen

| Vorm | Voordeel | Wanneer inzetten |
|---|---|---|
| Statische inventory (`hosts.ini` / `.yml`) | Eenvoudig, geen API-afhankelijkheid | Klein lab of vaste netwerkapparaten |
| Inventory plugin (`*.yml`) | Ondersteunt caching, `keyed_groups` en `compose` | Cloud (AWS/Azure), VMware, Proxmox of NetBox |
| Dynamic inventory script (`.py`) | Volledige vrijheid bij eigen CMDB of CSV/SQLite | Maatwerkbronnen zonder bestaande Ansible-plugin |

## Stap 1 — Groepen opbouwen met een inventory plugin (constructed)

Met de ingebouwde plugin `ansible.builtin.constructed` (of via een bronplugin met `keyed_groups`) bouw je dynamisch groepen op uit hostvariabelen of tags. Sla dit op als `inventory/02_groepen.yml`.

```yaml safe
plugin: ansible.builtin.constructed
strict: false
keyed_groups:
  - key: tags.omgeving | default('onbekend')
    prefix: env
    separator: "_"
  - key: tags.rol | default('algemeen')
    prefix: rol
    separator: "_"
groups:
  patch_venster_za: "'prod' in (tags.omgeving | default('')) and (tags.auto_patch | default(false))"
compose:
  ansible_host: ip_mgmt | default(inventory_hostname)
```

Activeer plugins in `ansible.cfg` zodat Ansible zowel statische bronnen als plugins uit de map `inventory/` inleest:

```ini safe
[defaults]
inventory = ./inventory

[inventory]
enable_plugins = host_list, script, auto, yaml, ini, constructed
```

## Stap 2 — Eigen dynamic inventory script in Python

Wanneer je hosts uit een eigen bron (zoals een lokale API of database) haalt, verwacht Ansible dat een uitvoerbaar script bij `--list` een JSON-structuur met `_meta.hostvars` teruggeeft.

```python safe
#!/usr/bin/env python3
import json
import sys

def bouw_inventory() -> dict:
    return {
        "env_prod": {"hosts": ["srv-web01", "srv-db01"]},
        "env_test": {"hosts": ["srv-web-t01"]},
        "rol_web": {"hosts": ["srv-web01", "srv-web-t01"]},
        "_meta": {
            "hostvars": {
                "srv-web01": {"ansible_host": "10.20.1.11", "tags": {"omgeving": "prod", "rol": "web"}},
                "srv-db01": {"ansible_host": "10.20.1.21", "tags": {"omgeving": "prod", "rol": "db"}},
                "srv-web-t01": {"ansible_host": "10.20.9.11", "tags": {"omgeving": "test", "rol": "web"}},
            }
        },
    }

if __name__ == "__main__":
    if "--list" in sys.argv:
        print(json.dumps(bouw_inventory(), indent=2))
    elif "--host" in sys.argv:
        print(json.dumps({}))
```

## Voorbeeld

Controle van de opgebouwde boomstructuur met `ansible-inventory -i inventory/ --graph` en gericht uitvoeren op één combinatie van tags met `--limit "env_prod:&rol_web"`:

```text output
@all:
  |--@ungrouped:
  |--@env_prod:
  |  |--srv-web01
  |  |--srv-db01
  |--@env_test:
  |  |--srv-web-t01
  |--@rol_web:
  |  |--srv-web01
  |  |--srv-web-t01
```

## Veelvoorkomende fouten

- **Script niet uitvoerbaar of Windows-regeleinden (`CRLF`):** Op Linux faalt een Python-inventoryscript als `chmod +x` ontbreekt of als de shebang (`#!/usr/bin/env python3`) eindigt op `\r\n`.
- **Ongewenste tekens in tagnamen:** Spaties of koppeltekens in tags worden door Ansible omgezet naar underscores (`_`); gebruik `ansible-inventory --graph` om de exacte groepsnaam te controleren.
- **`_meta.hostvars` weglaten:** Zonder `_meta` roept Ansible het script apart aan met `--host` voor elke afzonderlijke server, wat bij grote omgevingen extreem traag wordt.
- **Vergeten een filter te testen:** Zonder `--list-hosts` kun je met een fout patroon in `--limit` per ongeluk te veel hosts raken.

## Controle achteraf

- Controleer de volledige groepsindeling met `ansible-inventory -i inventory/ --graph --vars` voordat je een playbook draait.
- Test elk doelwitfilter vooraf met `ansible-playbook site.yml --limit "env_prod:&rol_web" --list-hosts` zodat je exact ziet welke servers worden geraakt.
- Verifieer dat API-sleutels voor de inventorybron via omgevingsvariabelen worden ingelezen en niet hardcoded in het pluginbestand of Python-script staan.
