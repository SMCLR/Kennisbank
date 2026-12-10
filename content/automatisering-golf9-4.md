---
id: auto-ansible-collections-galaxy-requirements
title: Ansible Collections beheren met requirements.yml en offline bundels
category: automatisering
subcategory: Ansible
description: Ansible Collections reproduceerbaar vastleggen met requirements.yml, installeren via ansible-galaxy en offline uitrollen in afgesloten netwerken.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, Ansible Galaxy, YAML, Linux]
tags: [Ansible, Collections, requirements.yml, ansible-galaxy, FQCN, offline, air-gapped, versiebeheer, dependencies, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-concept-playbook, ansible-roles-templates-jinja2, auto-ansible-molecule-roles-testen, auto-ansible-netwerk-cisco-ios-config]
status: practice
errorcodes: []
source: Ansible Documentation - Using Ansible collections | https://docs.ansible.com/ansible/latest/collections_guide/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sinds Ansible 2.10 zijn de meeste modules, plug-ins en roles verplaatst van `ansible-core` naar losse Ansible Collections (zoals `ansible.posix`, `community.general` en `cisco.ios`). Door afhankelijkheden vast te leggen in een `requirements.yml`-bestand met exacte versienummers blijft elke playbook-uitvoering reproduceerbaar op ontwikkelmachines, CI/CD-runners en afgesloten productieomgevingen zonder internettoegang.

## Kernonderdelen en opties

| Onderdeel / Commando | Functie | Typisch gebruik |
| --- | --- | --- |
| `requirements.yml` | Declaratieve lijst met collections en roles | Versies vastpinnen in Git per project |
| `ansible-galaxy collection install -r` | Installeert collections uit `requirements.yml` | Voorbereiding op controller of CI-runner |
| `-p ./collections` | Doelmap voor lokale project-installatie | Voorkomt versieconflicten tussen projecten |
| `ansible-galaxy collection download` | Downloadt `.tar.gz`-archieven en lokale `requirements.yml` | Voorbereiden van offline (air-gapped) bundel |
| `ansible-galaxy collection list` | Toont geïnstalleerde collections en versies | Audit en foutopsporing van zoekpaden |
| `collections_path` in `ansible.cfg` | Bepaalt zoekvolgorde voor collections | Projectmap voorrang geven op systeempakketten |

Gebruik in playbooks altijd de volledige Fully Qualified Collection Name (FQCN), bijvoorbeeld `ansible.posix.sysctl` in plaats van `sysctl`, zodat Ansible ondubbelzinnig de juiste module laadt.

## Stappenplan en voorbeeldscript

Maak in de projectroot een `requirements.yml` met gepinde versies en stel in `ansible.cfg` een lokaal zoekpad in.

```yaml
# collections/requirements.yml
collections:
  - name: ansible.posix
    version: "1.5.4"
  - name: community.general
    version: ">=9.0.0,<10.0.0"
  - name: community.docker
    version: "3.12.1"
```

```ini
# ansible.cfg
[defaults]
collections_path = ./collections:/usr/share/ansible/collections
```

Installeer de collections lokaal binnen het project voor een verbonden control node:

```bash change
ansible-galaxy collection install -r collections/requirements.yml -p ./collections --force-with-deps
```

Voor een air-gapped omgeving zonder internettoegang download je op een systeem mét internet eerst alle tarballs inclusief afhankelijkheden naar één map, kopieer je die map naar de offline control node en installeer je zonder netwerkverkeer:

```bash safe
# Op een machine met internettoegang: bundel aanmaken
ansible-galaxy collection download -r collections/requirements.yml -p ./offline-bundle
tar -czf ansible-collections-bundle.tar.gz -C ./offline-bundle .
```

```bash change
# Op de offline control node: uitpakken en lokaal installeren
mkdir -p ./offline-bundle
tar -xzf ansible-collections-bundle.tar.gz -C ./offline-bundle
ansible-galaxy collection install -r ./offline-bundle/requirements.yml -p ./collections --offline
```

## Voorbeeld

```text output
# /home/beheer/project/collections/ansible_collections
Collection        Version
----------------- -------
ansible.posix     1.5.4
community.docker  3.12.1
community.general 9.4.0
```

## Veelvoorkomende fouten

- **Verkeerde versie geladen vanuit `~/.ansible/collections`**: Zonder `collections_path = ./collections` in `ansible.cfg` gebruikt Ansible mogelijk een verouderde globale versie in de homedirectory. Controleer de actieve zoekpaden met `ansible-config dump --only-changed`.
- **Ongepinde versies breken productie-runs**: Een `requirements.yml` zonder `version:` haalt automatisch de nieuwste major release op, inclusief breaking changes. Pin altijd een exacte versie of veilige minor-range (`>=9.0.0,<10.0.0`).
- **Vergeten van `--offline` in afgesloten netwerken**: Zonder `--offline` probeert `ansible-galaxy` alsnog contact te maken met `galaxy.ansible.com` om metadata te verifiëren, wat resulteert in een DNS- of timeout-fout.
- **Ontbrekende Python-afhankelijkheden op de target of controller**: Een collection installeren installeert geen Python-bibliotheken zoals `docker` of `jmespath`. Installeer die apart via een `requirements.txt` in dezelfde virtual environment.

## Controle achteraf

Controleer welke versies en paden Ansible daadwerkelijk herkent en verifieer dat de gewenste module via FQCN beschikbaar is:

```bash safe
ansible-galaxy collection list
ansible-doc ansible.posix.sysctl --snippet | head -n 15
```

---
id: auto-ansible-molecule-roles-testen
title: Ansible roles geautomatiseerd testen met Molecule en Testinfra
category: automatisering
subcategory: Ansible
description: Ansible roles geïsoleerd en idempotent testen in tijdelijke Docker-containers met Molecule en Python Testinfra-verificaties.
kind: procedure
platform: Linux / Docker / Ansible
difficulty: gevorderd
tech: [Ansible, Molecule, Docker, Testinfra, Python]
tags: [Ansible, Molecule, Testinfra, Docker, roles, testen, idempotentie, CI/CD, pytest, kwaliteit]
wp: [P2-K1-W2, P2-K2-W1]
related: [ansible-roles-templates-jinja2, ansible-lint-playbook-kwaliteit-check, auto-ansible-collections-galaxy-requirements, ansible-check-diff-wijzigingen-valideren]
status: practice
errorcodes: []
source: Ansible Molecule Documentation | https://ansible.readthedocs.io/projects/molecule/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Ansible role direct op een test- of productie-VM uitproberen is traag en laat restanten achter die vervolgtests vervuilen. Met Molecule draai je een volledige testcyclus in schone Docker-containers: opbouwen, role toepassen, idempotentie controleren (tweede run moet nul wijzigingen geven), valideren met Testinfra en daarna alles automatisch opruimen.

## Kernonderdelen en opties

| Molecule-stap / Onderdeel | Functie | Belangrijk detail |
| --- | --- | --- |
| `molecule create` | Start schone testcontainers volgens `molecule.yml` | Gebruikt `molecule-plugins[docker]` |
| `molecule converge` | Voert `converge.yml` met jouw role uit op de container | Kan herhaald worden tijdens ontwikkelen |
| `molecule idempotence` | Draait `converge.yml` nogmaals en faalt bij `changed > 0` | Bewijst dat taken idempotent zijn |
| `molecule verify` | Voert verificatietests uit (Ansible of Testinfra) | Controleert services, poorten en bestanden |
| `molecule destroy` | Verwijdert de tijdelijke containers en netwerken | Laat de host schoon achter |
| `molecule test` | Voert de volledige keten van `destroy` t/m `destroy` uit | Standaardcommando voor CI/CD-pipelines |

## Stappenplan en voorbeeldscript

Installeer Molecule, de Docker-driver en Testinfra in een Python virtual environment:

```bash change
python3 -m venv .venv
source .venv/bin/activate
pip install ansible-core molecule "molecule-plugins[docker]" pytest-testinfra
```

Configureer het scenario onder `roles/nginx_hardened/molecule/default/molecule.yml`. Voor roles die `systemd`-services beheren gebruik je een systemd-geschikte containerimage met `/sys/fs/cgroup` gemount.

```yaml
# roles/nginx_hardened/molecule/default/molecule.yml
dependency:
  name: galaxy
driver:
  name: docker
platforms:
  - name: ubuntu2204
    image: geerlingguy/docker-ubuntu2204-ansible:latest
    pre_build_image: true
    privileged: true
    volumes:
      - /sys/fs/cgroup:/sys/fs/cgroup:rw
    cgroupns_mode: host
    command: /lib/systemd/systemd
provisioner:
  name: ansible
verifier:
  name: testinfra
```

Schrijf `converge.yml` om de role aan te roepen en een Testinfra-bestand om het eindresultaat te verifiëren:

```yaml
# roles/nginx_hardened/molecule/default/converge.yml
- name: Converge nginx_hardened role
  hosts: all
  become: true
  roles:
    - role: nginx_hardened
```

```python safe
# roles/nginx_hardened/molecule/default/tests/test_default.py
def test_nginx_package_installed(host):
    pkg = host.package("nginx")
    assert pkg.is_installed

def test_nginx_service_running_and_enabled(host):
    svc = host.service("nginx")
    assert svc.is_running
    assert svc.is_enabled

def test_nginx_config_and_port(host):
    cfg = host.file("/etc/nginx/nginx.conf")
    assert cfg.exists
    assert cfg.contains("server_tokens off;")
    assert host.socket("tcp://0.0.0.0:80").is_listening
```

Start de volledige testcyclus vanuit de role-directory:

```bash safe
cd roles/nginx_hardened
molecule test
```

## Voorbeeld

```text output
INFO     default scenario test matrix: dependency, cleanup, destroy, syntax, create, prepare, converge, idempotence, side_effect, verify, cleanup, destroy
INFO     Running default > converge
PLAY RECAP *********************************************************************
ubuntu2204                 : ok=6    changed=4    unreachable=0    failed=0
INFO     Running default > idempotence
Idempotence completed successfully.
INFO     Running default > verify
tests/test_default.py ...                                                [100%]
3 passed in 1.42s
INFO     Running default > destroy
```

## Veelvoorkomende fouten

- **Idempotence-fout door `shell` of `command`**: Taken met `ansible.builtin.shell` melden standaard altijd `changed`. Gebruik een idempotente module of voeg `changed_when:` en `creates:` toe.
- **Systemd werkt niet in standaard `ubuntu:22.04`-image**: Standaard basisimages starten geen `systemd` als PID 1, waardoor `ansible.builtin.service` faalt. Gebruik een image met systemd-ondersteuning en `cgroupns_mode: host`.
- **Docker-socket niet bereikbaar in CI/CD**: Op een build-agent moet de gebruiker rechten hebben op `/var/run/docker.sock` (of een Docker-in-Docker service gebruiken).
- **Verkeerde Python-interpreter in container**: Als Python 3 ontbreekt in een minimaal image faalt `converge`. Kies een image met Python 3 of installeer dit via `prepare.yml` met `ansible.builtin.raw`.

## Controle achteraf

Draai bij het debuggen losse stappen zodat de container blijft leven voor inspectie met `molecule login`, en ruim daarna netjes op:

```bash safe
molecule converge
molecule verify
molecule login -h ubuntu2204
```

```bash change
molecule destroy
```

---
id: auto-ansible-delegate-to-run-once
title: Taken op andere hosts of localhost uitvoeren met delegate_to en run_once
category: automatisering
subcategory: Ansible
description: Gerichte acties uitvoeren op een loadbalancer, API-endpoint of control node tijdens een play met delegate_to, run_once en delegate_facts.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, YAML, Linux, HAProxy]
tags: [Ansible, delegate_to, run_once, local_action, delegate_facts, localhost, rolling-update, loadbalancer, orchestration, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-rolling-deployment-serial, ansible-concept-playbook, auto-ansible-block-rescue-always, auto-ansible-facts-custom-fact-d]
status: practice
errorcodes: []
source: Ansible Documentation - Controlling where tasks run: delegation and local actions | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_delegation.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een deployment op webservers moet je vaak acties uitvoeren op een andere machine: een webserver tijdelijk uit een loadbalancer halen, een DNS-record of monitoring-onderhoudsvenster aanroepen vanaf de control node, of één keer een database-migratie draaien voor het hele cluster. Met `delegate_to`, `run_once` en `delegate_facts` stuur je deze coördinatie strak binnen één playbook.

## Kernonderdelen en opties

| Richtlijn | Werking | Praktisch voorbeeld |
| --- | --- | --- |
| `delegate_to: <host>` | Voert de taak uit op `<host>` in plaats van de huidige play-host | Webserver uitschakelen op `lb01.intern` |
| `delegate_to: localhost` | Voert de taak uit op de Ansible control node | API-call naar monitoring of lokaal rapport schrijven |
| `run_once: true` | Voert de taak slechts één keer uit (op de eerste host van de batch) | Database-migratie of eenmalige Slack-melding |
| `delegate_facts: true` | Slaat verzamelde facts op onder de gedelegeerde host i.p.v. de play-host | Facts van `lb01` bijwerken tijdens een web-play |
| `local_action:` | Oudere verkorte notatie voor `delegate_to: localhost` | Vermijden in nieuwe playbooks; `delegate_to: localhost` is duidelijker |
| `become: false` | Voorkomt `sudo` op de control node bij lokale taken | Nodig als de play `become: true` heeft staan |

## Stappenplan en voorbeeldscript

Onderstaand playbook voert een rolling update uit (`serial: 1`) op de groep `webservers`. Per webserver wordt deze eerst op `lb01` in onderhoud gezet via `delegate_to`, vervolgens bijgewerkt, gecontroleerd vanaf `localhost` en daarna weer geactiveerd. De database-migratie draait met `run_once: true` slechts één keer.

```yaml
# playbooks/deploy-web.yml
- name: Rolling deployment met loadbalancer-delegatie
  hosts: webservers
  serial: 1
  become: true

  tasks:
    - name: Database-migratie eenmalig uitvoeren op eerste node
      ansible.builtin.command: /opt/webapp/bin/migrate --apply
      run_once: true
      changed_when: "'Applied' in migrate_result.stdout"
      register: migrate_result

    - name: Node tijdelijk uitschakelen op loadbalancer
      community.general.haproxy:
        state: disabled
        host: "{{ inventory_hostname }}"
        backend: web_backend
        socket: /run/haproxy/admin.sock
      delegate_to: lb01.intern

    - name: Applicatiepakket bijwerken en herstarten
      ansible.builtin.apt:
        name: webapp
        state: latest
        update_cache: true

    - name: Wachten tot health-endpoint 200 OK geeft vanaf control node
      ansible.builtin.uri:
        url: "http://{{ ansible_host | default(inventory_hostname) }}:8080/health"
        status_code: 200
      delegate_to: localhost
      become: false
      retries: 10
      delay: 3
      register: health
      until: health.status == 200

    - name: Node weer activeren op loadbalancer
      community.general.haproxy:
        state: enabled
        host: "{{ inventory_hostname }}"
        backend: web_backend
        socket: /run/haproxy/admin.sock
      delegate_to: lb01.intern
```

Draai het playbook eerst in check-modus of op één testgroep:

```bash safe
ansible-playbook -i inventory/prod.ini playbooks/deploy-web.yml --syntax-check
```

```bash change
ansible-playbook -i inventory/prod.ini playbooks/deploy-web.yml
```

## Voorbeeld

```text output
PLAY [Rolling deployment met loadbalancer-delegatie] ***************************

TASK [Database-migratie eenmalig uitvoeren op eerste node] *********************
changed: [web01.intern]

TASK [Node tijdelijk uitschakelen op loadbalancer] *****************************
changed: [web01.intern -> lb01.intern]

TASK [Wachten tot health-endpoint 200 OK geeft vanaf control node] *************
ok: [web01.intern -> localhost]

TASK [Node weer activeren op loadbalancer] *************************************
changed: [web01.intern -> lb01.intern]
```

## Veelvoorkomende fouten

- **`become: true` op `localhost` vraagt om sudo-wachtwoord**: Een play-level `become: true` geldt ook voor taken met `delegate_to: localhost`. Zet expliciet `become: false` op lokale taken die geen root-rechten op de control node nodig hebben.
- **`run_once: true` in combinatie met `serial`**: Let op dat `run_once: true` per batch van `serial` draait, niet één keer per hele play. Wil je een taak echt één keer vóór een `serial`-play uitvoeren, zet die dan in een aparte voorafgaande play.
- **Vergeten van `delegate_facts: true`**: Wanneer je `ansible.builtin.setup` of `set_fact` delegeert zonder `delegate_facts: true`, overschrijf je de facts van `web01` met die van `lb01`.
- **Variabelen van de verkeerde host gebruiken**: Binnen een gedelegeerde taak verwijst `inventory_hostname` nog steeds naar de originele play-host (`web01.intern`), niet naar `lb01.intern`. Gebruik `hostvars['lb01.intern']` als je variabelen van het delegatiedoel nodig hebt.

## Controle achteraf

Controleer in de Ansible-uitvoer de pijltjesnotatie (`[web01.intern -> lb01.intern]`) en verifieer op de loadbalancer dat alle backends weer de status `UP` hebben:

```bash safe
ansible lb01.intern -i inventory/prod.ini -b -m ansible.builtin.shell -a "echo 'show stat' | socat stdio /run/haproxy/admin.sock | cut -d, -f1,2,18 | grep web_backend"
```

---
id: auto-ansible-block-rescue-always
title: Foutafhandeling en automatische rollback met block, rescue en always
category: automatisering
subcategory: Ansible
description: Gestructureerde foutafhandeling, automatische rollback en opruimtaken bouwen in Ansible playbooks met block, rescue en always.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, YAML, Linux]
tags: [Ansible, block, rescue, always, rollback, foutafhandeling, error-handling, deployment, idempotentie, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-concept-playbook, ansible-handlers-notify-herstart-alleen-bij-wijziging, auto-ansible-delegate-to-run-once, ansible-rolling-deployment-serial]
status: practice
errorcodes: []
source: Ansible Documentation - Blocks | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_blocks.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard stopt Ansible voor een host zodra één taak faalt, waardoor een server in een half-bijgewerkte staat kan achterblijven (bijvoorbeeld met een kapotte configuratie of gestopte service). Met `block`, `rescue` en `always` groepeer je taken zoals `try / except / finally` in programmeertalen: faalt een stap in `block`, dan herstelt `rescue` de vorige situatie en ruimt `always` tijdelijke bestanden altijd op.

## Kernonderdelen en opties

| Onderdeel | Equivalent | Wanneer uitgevoerd |
| --- | --- | --- |
| `block:` | `try` | Altijd als eerste; voert de gegroepeerde taken sequentieel uit |
| `rescue:` | `except` / `catch` | Alleen als een taak in `block:` de status `failed` krijgt |
| `always:` | `finally` | Altijd, ongeacht of `block:` slaagt of `rescue:` heeft gedraaid |
| `ansible_failed_task` | Foutcontext | Speciale variabele in `rescue:` met naam en module van de gefaalde taak |
| `ansible_failed_result` | Foutdetails | Bevat `msg`, `rc`, `stdout` en `stderr` van de gefaalde taak |
| `meta: flush_handlers` | Directe handler-run | Zorgt dat een `notify`-herstart binnen het `block` valt en gevangen wordt |

## Stappenplan en voorbeeldscript

In dit playbook wordt een nieuwe Nginx-configuratie uitgerold met voorafgaande back-up. Faalt de syntaxiscontrole (`nginx -t`) of het herladen, dan zet `rescue` de back-up terug, herlaadt Nginx en laat het playbook alsnog gecontroleerd falen zodat monitoring of CI/CD de mislukte release opmerkt.

```yaml
# playbooks/update-nginx-safe.yml
- name: Veilige Nginx-configuratie-update met automatische rollback
  hosts: webservers
  become: true
  vars:
    nginx_conf: /etc/nginx/conf.d/app.conf
    backup_conf: /tmp/app.conf.pre-deploy.bak

  tasks:
    - name: Configuratie bijwerken met rollback-beveiliging
      block:
        - name: Huidige configuratie veiligstellen
          ansible.builtin.copy:
            src: "{{ nginx_conf }}"
            dest: "{{ backup_conf }}"
            remote_src: true
            mode: "0644"

        - name: Nieuwe configuratie plaatsen
          ansible.builtin.template:
            src: templates/app.conf.j2
            dest: "{{ nginx_conf }}"
            mode: "0644"

        - name: Nginx-configuratie testen vóór herladen
          ansible.builtin.command: nginx -t
          changed_when: false

        - name: Nginx veilig herladen
          ansible.builtin.systemd:
            name: nginx
            state: reloaded

      rescue:
        - name: Foutmelding loggen
          ansible.builtin.debug:
            msg: "Taak '{{ ansible_failed_task.name }}' faalde: {{ ansible_failed_result.stderr | default(ansible_failed_result.msg) }}"

        - name: Vorige werkende configuratie terugzetten
          ansible.builtin.copy:
            src: "{{ backup_conf }}"
            dest: "{{ nginx_conf }}"
            remote_src: true
            mode: "0644"

        - name: Nginx herladen met herstelde configuratie
          ansible.builtin.systemd:
            name: nginx
            state: reloaded

        - name: Playbook alsnog als mislukt markeren na rollback
          ansible.builtin.fail:
            msg: "Rollback uitgevoerd voor {{ inventory_hostname }}; controleer templates/app.conf.j2."

      always:
        - name: Tijdelijke back-up altijd opruimen
          ansible.builtin.file:
            path: "{{ backup_conf }}"
            state: absent
```

Voer het playbook uit:

```bash change
ansible-playbook -i inventory/prod.ini playbooks/update-nginx-safe.yml
```

## Voorbeeld

```text output
TASK [Nginx-configuratie testen vóór herladen] *********************************
fatal: [web01.intern]: FAILED! => {"changed": false, "rc": 1, "stderr": "nginx: [emerg] unknown directive \"prox_pass\" in /etc/nginx/conf.d/app.conf:12"}

TASK [Foutmelding loggen] ******************************************************
ok: [web01.intern] => {
    "msg": "Taak 'Nginx-configuratie testen vóór herladen' faalde: nginx: [emerg] unknown directive \"prox_pass\""
}

TASK [Vorige werkende configuratie terugzetten] ********************************
changed: [web01.intern]

TASK [Nginx herladen met herstelde configuratie] *******************************
changed: [web01.intern]

TASK [Playbook alsnog als mislukt markeren na rollback] ************************
fatal: [web01.intern]: FAILED! => {"msg": "Rollback uitgevoerd voor web01.intern; controleer templates/app.conf.j2."}

TASK [Tijdelijke back-up altijd opruimen] **************************************
changed: [web01.intern]
```

## Veelvoorkomende fouten

- **Exitcode 0 na een geslaagde `rescue`**: Zodra alle taken in `rescue` slagen, beschouwt Ansible de host als hersteld en eindigt de run met exitcode 0. Voeg aan het einde van `rescue` expliciet `ansible.builtin.fail` toe als een CI/CD-pipeline de fout moet signaleren.
- **Handlers draaien pas na het `block`**: Een mislukte handler die via `notify` is aangeroepen wordt niet gevangen door `rescue`, omdat handlers standaard aan het einde van de play draaien. Gebruik `ansible.builtin.meta: flush_handlers` binnen het `block` of herlaad direct met `ansible.builtin.systemd`.
- **Unreachable-hosts triggeren geen `rescue`**: `rescue` vangt alleen `failed`-taken op, geen SSH-verbindingsfouten (`unreachable`).
- **Tijdelijke bestanden vergeten op te ruimen**: Plaats opruimtaken altijd in `always:`, zodat ze draaien bij zowel een geslaagde deploy als een rollback.

## Controle achteraf

Test het rollback-pad bewust op een testserver door een syntaxis-fout in het template te plaatsen en daarna te controleren of de productieconfiguratie intact is en `/tmp/app.conf.pre-deploy.bak` verdwenen is:

```bash safe
ansible web01.intern -i inventory/test.ini -b -m ansible.builtin.command -a "nginx -t"
ansible web01.intern -i inventory/test.ini -m ansible.builtin.stat -a "path=/tmp/app.conf.pre-deploy.bak"
```

---
id: auto-ansible-jinja2-filters-tests-loops
title: Geavanceerde Jinja2-filters en datatransformaties in Ansible
category: automatisering
subcategory: Ansible
description: Complexe lijsten en dictionaries omzetten in Ansible-playbooks en templates met map, selectattr, combine, zip en to_nice_yaml.
kind: reference
platform: Linux / Ansible
difficulty: gevorderd
tech: [Ansible, Jinja2, YAML, Python]
tags: [Ansible, Jinja2, filters, map, selectattr, combine, to_nice_yaml, templates, datatransformatie, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-roles-templates-jinja2, ansible-inventory-variabelen-conflicten, auto-ansible-facts-custom-fact-d, ansible-concept-playbook]
status: practice
errorcodes: []
source: Ansible Documentation - Using filters to manipulate data | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_filters.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In grotere Ansible-omgevingen komen variabelen vaak binnen als geneste lijsten en dictionaries vanuit inventory, API's of `register`-uitvoer. In plaats van omslachtige `loop`-constructies of externe Python-scripts te schrijven, transformeer en filter je deze data direct en declaratief met ingebouwde Jinja2- en Ansible-filters.

## Kernonderdelen en opties

| Filter | Werking | Typisch gebruik |
| --- | --- | --- |
| `selectattr('veld', 'equalto', waarde)` | Filtert een lijst met dicts op attribuutwaarde | Alleen actieve gebruikers of open poorten selecteren |
| `rejectattr('veld', 'defined')` | Sluit items uit die aan een test voldoen | Accounts zonder einddatum of uitgeschakelde hosts uitsluiten |
| `map(attribute='veld')` | Haalt één specifiek veld uit elk dict-item | Lijst van alleen gebruikersnamen of IP-adressen bouwen |
| `combine(dict2, recursive=True)` | Voegt twee dictionaries samen (rechts wint) | Standaardinstellingen samenvoegen met host-overrides |
| `to_nice_yaml(indent=2)` | Serialiseert datastructuur naar leesbare YAML | Configuratiebestanden genereren vanuit Ansible-vars |
| `default(waarde, true)` | Valt terug op standaardwaarde bij undefined of leeg | Veilig omgaan met optionele variabelen |
| `list` | Materialiseert een generator tot een echte lijst | Verplicht na `map` of `selectattr` in Ansible |

## Stappenplan en voorbeeldscript

Onderstaand voorbeeld combineert standaardconfiguratie met omgevingsspecifieke overrides via `combine(recursive=True)` en filtert een lijst met applicatieservices om alleen ingeschakelde poorten op te halen.

```yaml
# playbooks/jinja2-transform.yml
- name: Datatransformatie met geavanceerde Jinja2-filters
  hosts: localhost
  connection: local
  gather_facts: false
  vars:
    default_app_cfg:
      logging:
        level: info
        format: json
      timeouts:
        connect: 5
        read: 30
    prod_overrides:
      logging:
        level: warn
      timeouts:
        read: 60
    services:
      - name: api
        port: 8080
        enabled: true
      - name: metrics
        port: 9090
        enabled: true
      - name: debug
        port: 9999
        enabled: false

  tasks:
    - name: Configuratie recursief samenvoegen
      ansible.builtin.set_fact:
        merged_cfg: "{{ default_app_cfg | combine(prod_overrides, recursive=True) }}"

    - name: Poorten van uitsluitend actieve services ophalen
      ansible.builtin.set_fact:
        active_ports: >-
          {{
            services
            | selectattr('enabled', 'equalto', true)
            | map(attribute='port')
            | list
          }}

    - name: Resultaat wegschrijven als nette YAML-configuratie
      ansible.builtin.copy:
        content: "{{ merged_cfg | to_nice_yaml(indent=2) }}"
        dest: /tmp/app-config.yml
        mode: "0644"

    - name: Actieve poorten tonen
      ansible.builtin.debug:
        var: active_ports
```

In een Jinja2-template (`.j2`) gebruik je `{%- ... -%}` om ongewenste lege regels weg te strippen en `loop.last` om trailing komma's te voorkomen:

```text
# templates/upstreams.conf.j2
upstream backend_nodes {
{% for host in groups['webservers'] | sort %}
    server {{ hostvars[host]['ansible_default_ipv4']['address'] }}:8080; # {{ host }}
{% endfor %}
}
```

Test het playbook direct lokaal:

```bash safe
ansible-playbook playbooks/jinja2-transform.yml
```

## Voorbeeld

```text output
TASK [Actieve poorten tonen] ***************************************************
ok: [localhost] => {
    "active_ports": [
        8080,
        9090
    ]
}
```

Inhoud van `/tmp/app-config.yml`:

```text output
logging:
  format: json
  level: warn
timeouts:
  connect: 5
  read: 60
```

## Veelvoorkomende fouten

- **Generator-object in plaats van lijst**: Zonder `| list` aan het einde van een `map`- of `selectattr`-keten krijg je `<generator object ...>` in plaats van de waarden. Sluit ketens altijd af met `| list`.
- **Onvolledige merge bij `combine`**: Zonder `recursive=True` overschrijft `combine` het hele geneste `logging`-blok, waardoor `format: json` verdwijnt. Gebruik `recursive=True` voor geneste dicts en `list_merge='append'` als lijsten samengevoegd moeten worden.
- **`default()` pakt lege strings niet op**: `{{ var | default('fallback') }}` werkt alleen als `var` niet gedefinieerd is. Geef de tweede parameter `true` mee (`default('fallback', true)`) om ook lege strings of `false` op te vangen.
- **Onleesbare oneliners**: Gebruik YAML folded scalars (`>-`) met elke filterstap op een eigen regel zodat de expressie leesbaar en onderhoudbaar blijft in Git-diffs.

## Controle achteraf

Controleer de gegenereerde YAML met `cat` en test complexe Jinja2-expressies snel zonder volledig playbook met `ansible localhost -m debug`:

```bash safe
cat /tmp/app-config.yml
ansible localhost -m ansible.builtin.debug -a "msg={{ [1, 2, 3, 4] | select('even') | list }}"
```

---
id: auto-ansible-facts-custom-fact-d
title: Eigen server-facts toevoegen via /etc/ansible/facts.d en set_fact
category: automatisering
subcategory: Ansible
description: Blijvende servermetadata opslaan in /etc/ansible/facts.d en dynamische runtime-variabelen maken met set_fact voor slimme playbooks.
kind: procedure
platform: Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, Linux, JSON, INI, Bash]
tags: [Ansible, facts, facts.d, ansible_local, set_fact, setup, metadata, inventory, conditioneel, automatisering]
wp: [P2-K1-W2, B1-K2-W1]
related: [ansible-dynamic-inventory-groepen-tags, ansible-inventory-variabelen-conflicten, auto-ansible-jinja2-filters-tests-loops, auto-ansible-mitogen-pipelining-snelheid]
status: practice
errorcodes: []
source: Ansible Documentation - Adding custom facts | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_vars_facts.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard verzamelt Ansible tijdens `gather_facts` technische eigenschappen zoals besturingssysteem, IP-adressen en schijven. Voor productiebeheer wil je echter ook eigen metadata op de server zelf vastleggen — zoals applicatierol, onderhoudsvenster, patchgroep of de actuele versie van een lokaal geïnstalleerde agent. Met `/etc/ansible/facts.d/*.fact` worden deze eigenschappen automatisch ingelezen onder `ansible_local`.

## Kernonderdelen en opties

| Mechanisme | Opslag / Levensduur | Geschikt voor |
| --- | --- | --- |
| `/etc/ansible/facts.d/*.fact` (JSON/INI) | Permanent op managed node | Vaste servermetadata (omgeving, eigenaar, SLA-klasse) |
| `/etc/ansible/facts.d/*.fact` (uitvoerbaar script) | Dynamisch berekend tijdens `setup` | Actuele status van eigen services of licenties |
| `ansible.builtin.set_fact` | Alleen tijdens huidige playbook-run | Berekende tussenwaarden binnen een play |
| `set_fact` met `cacheable: true` | Opgeslagen in fact cache (JSON/Redis) | Hergebruik over opeenvolgende playbook-runs |
| `ansible.builtin.setup` met `filter: ansible_local` | Herlaadt alleen lokale custom facts | Direct beschikbaar maken na aanmaken van `.fact`-bestand |

## Stappenplan en voorbeeldscript

Zorg eerst dat de map `/etc/ansible/facts.d` bestaat op de doelservers en plaats een statisch JSON-factbestand én optioneel een uitvoerbaar script dat geldige JSON naar stdout schrijft.

```yaml
# playbooks/deploy-custom-facts.yml
- name: Custom facts uitrollen en direct gebruiken
  hosts: linux_servers
  become: true
  vars:
    server_owner: "team-platform"
    patch_window: "sunday-0200"

  tasks:
    - name: Map voor custom facts aanmaken
      ansible.builtin.file:
        path: /etc/ansible/facts.d
        state: directory
        owner: root
        group: root
        mode: "0755"

    - name: Statisch JSON-factbestand plaatsen
      ansible.builtin.copy:
        dest: /etc/ansible/facts.d/cmdb.fact
        owner: root
        group: root
        mode: "0644"
        content: |
          {
            "owner": "{{ server_owner }}",
            "patch_window": "{{ patch_window }}",
            "tier": "production"
          }

    - name: Dynamisch fact-script plaatsen (uitvoerbaar)
      ansible.builtin.copy:
        dest: /etc/ansible/facts.d/app_status.fact
        owner: root
        group: root
        mode: "0755"
        content: |
          #!/usr/bin/env bash
          set -euo pipefail
          active_conns=$(ss -Htan state established '( sport = :443 )' | wc -l)
          printf '{"https_connections": %d}\n' "$active_conns"

    - name: Alleen lokale custom facts direct herladen
      ansible.builtin.setup:
        filter: ansible_local

    - name: Runtime-fact berekenen op basis van custom facts
      ansible.builtin.set_fact:
        is_busy_prod: "{{ ansible_local.cmdb.tier == 'production' and (ansible_local.app_status.https_connections | int) > 50 }}"

    - name: Waarden tonen
      ansible.builtin.debug:
        msg: "Eigenaar: {{ ansible_local.cmdb.owner }}, druk: {{ is_busy_prod }}"
```

Voer het playbook uit:

```bash change
ansible-playbook -i inventory/prod.ini playbooks/deploy-custom-facts.yml
```

## Voorbeeld

```text output
TASK [Waarden tonen] ***********************************************************
ok: [web01.intern] => {
    "msg": "Eigenaar: team-platform, druk: False"
}
```

Direct opvragen met een ad-hoc commando:

```text output
web01.intern | SUCCESS => {
    "ansible_facts": {
        "ansible_local": {
            "app_status": {
                "https_connections": 12
            },
            "cmdb": {
                "owner": "team-platform",
                "patch_window": "sunday-0200",
                "tier": "production"
            }
        }
    }
}
```

## Veelvoorkomende fouten

- **Bestandsextensie is geen `.fact`**: Ansible negeert bestanden in `/etc/ansible/facts.d/` die eindigen op `.json`, `.ini` of `.sh`. De extensie moet altijd exact `.fact` zijn.
- **Uitvoerbaar script geeft ongeldige JSON of foutmelding op stdout**: Als een uitvoerbaar `.fact`-script waarschuwingen naar stdout stuurt, mislukt het parsen en vult Ansible de sleutel met een foutmelding. Stuur foutmeldingen naar stderr en valideer de JSON-uitvoer lokaal.
- **Custom facts vergeten te herladen na plaatsing**: `gather_facts` draait aan het begin van een play. Als je in dezelfde play een `.fact`-bestand aanmaakt, moet je `ansible.builtin.setup` (met `filter: ansible_local`) aanroepen om het direct te kunnen lezen.
- **Statisch JSON-bestand heeft executable-bit (`0755`)**: Als een gewoon JSON-bestand uitvoerbaar is gemaakt, probeert Ansible het als script te starten, wat faalt met `Exec format error`. Geef statische bestanden altijd `0644` en scripts `0755`.

## Controle achteraf

Controleer met het `setup`-module of alle hosts de verwachte `ansible_local`-structuur teruggeven:

```bash safe
ansible linux_servers -i inventory/prod.ini -m ansible.builtin.setup -a "filter=ansible_local"
```

---
id: auto-ansible-mitogen-pipelining-snelheid
title: Trage Ansible-runs versnellen met pipelining, fact caching en forks
category: automatisering
subcategory: Ansible
description: De doorlooptijd van grote Ansible-runs drastisch verkorten met SSH-pipelining, ControlPersist, fact caching, forks en strategy free.
kind: procedure
platform: Linux / Ansible
difficulty: gevorderd
tech: [Ansible, SSH, Linux, JSON]
tags: [Ansible, performance, pipelining, ControlPersist, forks, fact-caching, strategy, free, snelheid, optimalisatie]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-ansible-facts-custom-fact-d, ansible-concept-playbook, auto-ansible-tags-limit-step-uitvoering, ansible-rolling-deployment-serial]
status: practice
errorcodes: []
source: Ansible Documentation - Ansible Configuration Settings | https://docs.ansible.com/ansible/latest/reference_appendices/config.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard verwerkt Ansible slechts 5 hosts tegelijk (`forks = 5`), opent het per taak meerdere SSH-acties (tijdelijke bestanden kopiëren via SFTP en uitvoeren) en verzamelt het bij elke run opnieuw alle server-facts. Op tientallen of honderden servers loopt een playbook daardoor al snel op tot tientallen minuten. Met gerichte aanpassingen in `ansible.cfg` en de play-strategie halveer of verviervoudig je de uitvoeringstijd zonder externe hack-plug-ins.

## Kernonderdelen en opties

| Instelling | Standaardwaarde | Aanbevolen optimalisatie | Effect |
| --- | --- | --- | --- |
| `forks` | `5` | `25` tot `50` (afhankelijk van CPU/RAM) | Meer hosts parallel verwerken |
| `pipelining` | `False` | `True` | Verstuurt Python-code via stdin over één SSH-sessie zonder SFTP |
| `ssh_args` (`ControlMaster` / `ControlPersist`) | Basis-SSH | `-o ControlMaster=auto -o ControlPersist=60s` | Hergebruikt bestaande TCP/SSH-verbindingen |
| `gathering` + `fact_caching` | `implicit` / `memory` | `smart` + `jsonfile` (TTL 3600s) | Slaat facts op schijf op en slaat onnodig ophalen over |
| `strategy: free` | `linear` | Per play instelbaar | Snelle hosts wachten niet op trage hosts per taak |
| `callbacks_enabled = profile_tasks` | Uit | Aan tijdens meten | Toont exact welke taken de meeste seconden kosten |

## Stappenplan en voorbeeldscript

Pas `ansible.cfg` aan in het project om SSH-pipelining, multiplexing, hogere `forks`, fact caching en timing-profielen in te schakelen:

```ini
# ansible.cfg
[defaults]
inventory = ./inventory/prod.ini
forks = 30
gathering = smart
fact_caching = jsonfile
fact_caching_connection = /tmp/ansible_fact_cache
fact_caching_timeout = 3600
callbacks_enabled = ansible.posix.profile_tasks
stdout_callback = ansible.builtin.default

[ssh_connection]
pipelining = True
ssh_args = -o ControlMaster=auto -o ControlPersist=120s -o PreferredAuthentications=publickey
control_path_dir = ~/.ansible/cp
```

Voor grote inventarissen waarbij hosts onafhankelijk van elkaar mogen doorlopen (zonder synchronisatie per taak) stel je `strategy: free` in op play-niveau en schakel je `gather_facts: false` uit als het playbook geen facts nodig heeft:

```yaml
# playbooks/fast-patch-check.yml
- name: Snelle beveiligingscontrole op hele vloot
  hosts: linux_servers
  strategy: free
  gather_facts: false
  become: true

  tasks:
    - name: Controleren of herstart vereist is
      ansible.builtin.stat:
        path: /var/run/reboot-required
      register: reboot_flag

    - name: Status melden als herstart nodig is
      ansible.builtin.debug:
        msg: "{{ inventory_hostname }} vereist herstart"
      when: reboot_flag.stat.exists
```

Meet het tijdsverschil vóór en ná de wijzigingen met `profile_tasks`:

```bash safe
ansible-playbook playbooks/fast-patch-check.yml
```

## Voorbeeld

```text output
PLAY RECAP *********************************************************************
web01.intern               : ok=2    changed=0    unreachable=0    failed=0
web02.intern               : ok=2    changed=0    unreachable=0    failed=0
... (40 hosts totaal)

Playbook run took 0 days, 0 hours, 0 minutes, 8 seconds
===============================================================================
Controleren of herstart vereist is -------------------------------------- 4.82s
Status melden als herstart nodig is ------------------------------------- 0.64s
```

## Veelvoorkomende fouten

- **`pipelining = True` faalt met `sudo: sorry, you must have a tty`**: Op oudere RHEL/CentOS-systemen staat `Defaults requiretty` in `/etc/sudoers`. Verwijder die regel op doelservers voordat je `pipelining` aanzet.
- **Verouderde facts door te lange `fact_caching_timeout`**: Als een schijf of IP-adres net gewijzigd is, leest Ansible nog oude waarden uit de cache. Gebruik `ansible-playbook --flush-cache` wanneer je actuele facts wilt afdwingen.
- **`strategy: free` combineren met `run_once` of onderlinge afhankelijkheden**: Bij `strategy: free` lopen hosts uit de pas; gebruik voor afhankelijke deployments (`serial` met loadbalancer) altijd de standaard `linear`-strategie.
- **Overbelaste control node door te hoge `forks`**: Meer dan `50` forks op een kleine VM met 2 vCPU's veroorzaakt juist CPU-contention en hogere latency. Verhoog `forks` stapsgewijs en meet telkens met `profile_tasks`.

## Controle achteraf

Verifieer dat Ansible alle geoptimaliseerde instellingen daadwerkelijk uit jouw `ansible.cfg` laadt en controleer of de fact-cachebestanden worden aangemaakt:

```bash safe
ansible-config dump --only-changed
ls -lh /tmp/ansible_fact_cache
```

---
id: auto-ansible-awx-semaphore-web-ui
title: Ansible-playbooks centraal plannen en met RBAC uitvoeren via Semaphore UI of AWX
category: automatisering
subcategory: Ansible
description: Centrale webinterface, rolgebaseerde toegang (RBAC), versleutelde credentials en geplande playbook-runs inrichten met Semaphore UI of AWX.
kind: concept
platform: Linux / Docker / Kubernetes
difficulty: gemiddeld
tech: [Ansible, Semaphore UI, AWX, Docker, RBAC]
tags: [Ansible, AWX, Semaphore, web-ui, RBAC, scheduling, audit-log, credentials, Git, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [ansible-vault-geheimen-beheren, ansible-concept-playbook, auto-ansible-collections-galaxy-requirements, ansible-check-diff-wijzigingen-valideren]
status: practice
errorcodes: []
source: Ansible Semaphore Documentation | https://docs.semaphoreui.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra meerdere beheerders Ansible-playbooks vanaf hun eigen laptop draaien, verlies je overzicht: wie heeft welk playbook wanneer uitgevoerd, met welke Git-versie en met welke SSH-sleutels? Een centrale orchestration-UI zoals **Semaphore UI** of **AWX** lost dit op met één bron van waarheid vanuit Git, versleutelde credential-opslag, rolgebaseerde toegang (RBAC), taakplanning (schedules) en volledige audit-logs.

## Kernonderdelen en opties

| Criterium | Semaphore UI | AWX (upstream van AAP) |
| --- | --- | --- |
| Architectuur & footprint | Lichtgewicht Go-binary of enkele Docker-container (~100 MB RAM) | Kubernetes-operator met meerdere pods (min. 4 vCPU, 8 GB RAM) |
| Doelgroep | MKB, kleine tot middelgrote beheerteams | Grotere organisaties met Kubernetes-expertise |
| Git & Vault-integratie | Directe Git-sync, SSH-keys en Vault-wachtwoorden in key store | Projects, Execution Environments (containers) en externe Vaults |
| RBAC & Goedkeuring | Projectrollen (Owner, Manager, Task Runner, Guest) | Fijnmazige RBAC, Workflow Approvals en Surveys |
| API & Webhooks | REST API, cron-schedules en Telegram/Slack/Teams-meldingen | Uitgebreide REST API, webhooks en dynamische inventories |

Kernbegrippen in beide platformen zijn **Key Store / Credentials** (geheimen worden nooit in plaintext getoond), **Inventory**, **Repository** (Git-bron), **Environment** (extra variabelen) en **Task Template** (herbruikbare knop waarmee een servicedesk- of beheermedewerker veilig één specifiek playbook mag starten).

## Stappenplan en voorbeeldscript

Voor een snelle, onderhoudsarme productie-opzet zet je Semaphore UI op met Docker Compose en een PostgreSQL-database. Sla gevoelige waarden op in een afgeschermd `.env`-bestand (`chmod 600 .env`) buiten Git.

```yaml
# docker-compose.yml voor Semaphore UI
services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: semaphore
      POSTGRES_PASSWORD: "${SEMAPHORE_DB_PASS}"
      POSTGRES_DB: semaphore
    volumes:
      - semaphore_pgdata:/var/lib/postgresql/data

  semaphore:
    image: semaphoreui/semaphore:latest
    restart: unless-stopped
    depends_on:
      - postgres
    ports:
      - "127.0.0.1:3000:3000"
    environment:
      SEMAPHORE_DB_DIALECT: postgres
      SEMAPHORE_DB_HOST: postgres
      SEMAPHORE_DB_PORT: 5432
      SEMAPHORE_DB_USER: semaphore
      SEMAPHORE_DB_PASS: "${SEMAPHORE_DB_PASS}"
      SEMAPHORE_DB_NAME: semaphore
      SEMAPHORE_ADMIN: admin
      SEMAPHORE_ADMIN_NAME: "Beheer Admin"
      SEMAPHORE_ADMIN_EMAIL: "beheer@voorbeeld.nl"
      SEMAPHORE_ADMIN_PASSWORD: "${SEMAPHORE_ADMIN_PASS}"
      SEMAPHORE_ACCESS_KEY_ENCRYPTION: "${SEMAPHORE_ENC_KEY}"
      TZ: "Europe/Amsterdam"
    volumes:
      - semaphore_tmp:/tmp/semaphore

volumes:
  semaphore_pgdata:
  semaphore_tmp:
```

Genereer eerst een cryptografisch sterke encryptiesleutel voor `SEMAPHORE_ENC_KEY` en start de stack:

```bash safe
# Encryptiesleutel genereren voor .env (32 bytes base64)
head -c 32 /dev/urandom | base64
```

```bash change
docker compose up -d
```

Daarna richt je in de webinterface (achter een TLS reverse proxy zoals Nginx of Caddy) de volgende volgorde in:
1. **Key Store**: voeg de deploy-SSH-sleutel (voor Git), de beheer-SSH-sleutel (voor servers) en eventueel het Ansible Vault-wachtwoord toe.
2. **Repositories**: koppel de Git-repository met playbooks en `collections/requirements.yml`.
3. **Inventory & Environment**: wijs het inventory-bestand en de JSON-variabelen aan.
4. **Task Templates & Schedules**: maak per beheertaak een template aan (bijvoorbeeld *Patching Testgroep* met `--check`-optie) en ken de rol *Task Runner* toe aan teamleden die de taak mogen uitvoeren zonder het playbook te kunnen wijzigen.

## Voorbeeld

```text output
NAME                  IMAGE                          STATUS          PORTS
infra-postgres-1      postgres:16-alpine             Up 2 minutes    5432/tcp
infra-semaphore-1     semaphoreui/semaphore:latest   Up 2 minutes    127.0.0.1:3000->3000/tcp
```

## Veelvoorkomende fouten

- **Poort 3000 direct op `0.0.0.0` zonder HTTPS**: Publiceer Semaphore altijd op `127.0.0.1:3000` achter een reverse proxy met TLS-certificaat, zodat sessiecookies en logins nooit onversleuteld over het netwerk gaan.
- **Vergeten back-up van `SEMAPHORE_ACCESS_KEY_ENCRYPTION`**: Verlies je deze encryptiesleutel bij een herinstallatie, dan zijn alle opgeslagen SSH-keys en Vault-wachtwoorden in de PostgreSQL-database niet meer te ontsleutelen.
- **Ontbrekende Ansible Collections in de container**: Zorg dat `collections/requirements.yml` in je Git-repository staat; Semaphore installeert deze automatisch vóór een run, of bouw een eigen Execution Environment-image voor offline gebruik.
- **Te brede rechten (iedereen Owner)**: Geef servicedesk- of juniorbeheerders uitsluitend de rol *Task Runner* met vooraf gedefinieerde templates en Survey-invoervelden om ongewenste inventory-aanpassingen te voorkomen.

## Controle achteraf

Controleer of de webservice gezond reageert en of de databaseverbinding actief is:

```bash safe
docker compose ps
curl -fsS http://127.0.0.1:3000/api/ping
```

---
id: auto-ansible-netwerk-cisco-ios-config
title: Netwerkapparatuur (Cisco IOS) automatiseren met cisco.ios
category: automatisering
subcategory: Netwerkautomatisering
description: Cisco IOS-switches en routers idempotent configureren, back-uppen en uitlezen via network_cli met cisco.ios.ios_config en ios_command.
kind: procedure
platform: Cisco IOS / Linux / Ansible
difficulty: gemiddeld
tech: [Ansible, Cisco IOS, SSH, YAML]
tags: [Ansible, netwerkautomatisering, Cisco, IOS, ios_config, ios_command, network_cli, configuratie, backup, switch]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-ansible-collections-galaxy-requirements, ansible-check-diff-wijzigingen-valideren, ansible-vault-geheimen-beheren, auto-ansible-block-rescue-always]
status: practice
errorcodes: []
source: Ansible Documentation - cisco.ios collection | https://docs.ansible.com/ansible/latest/collections/cisco/ios/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkapparatuur zoals Cisco IOS-switches en routers draait geen Python, waardoor standaard Linux-modules niet werken. Via de verbinding `ansible.netcommon.network_cli` en de officiële collection `cisco.ios` voert Ansible de modules lokaal op de control node uit en stuurt alleen de benodigde CLI-commando's over SSH. Zo maak je geautomatiseerde back-ups, controleer je configuraties en rol je NTP-, VLAN- of SNMP-instellingen consistent uit over tientallen switches.

## Kernonderdelen en opties

| Onderdeel / Module | Functie | Belangrijk kenmerk |
| --- | --- | --- |
| `ansible_connection: ansible.netcommon.network_cli` | Persistente SSH-CLI-sessie voor netwerkapparaten | Geen Python nodig op de switch of router |
| `ansible_network_os: cisco.ios.ios` | Vertelt Ansible welke CLI-dialectparser gebruikt wordt | Verplicht voor `cisco.ios`-modules |
| `cisco.ios.ios_command` | Voert `show`-commando's uit (read-only) | Ondersteunt `wait_for` voor directe validatie |
| `cisco.ios.ios_config` | Past configuratieregels idempotent aan | Ondersteunt `parents:`, `backup: true` en `save_when: modified` |
| `cisco.ios.ios_vlans` / `ios_l2_interfaces` | Resource-modules met gestructureerde YAML | Declaratieve state (`merged`, `replaced`, `overridden`) |
| `gather_facts: false` | Slaat Linux-factverzameling over | Verplicht bij netwerkapparaten; gebruik `cisco.ios.ios_facts` |

## Stappenplan en voorbeeldscript

Installeer eerst de benodigde collections op de control node:

```bash change
ansible-galaxy collection install cisco.ios ansible.netcommon
```

Definieer de netwerkgroep en verbindingsvariabelen in de inventory. Sla `ansible_password` en `ansible_become_password` altijd versleuteld op in Ansible Vault.

```ini
# inventory/network.ini
[cisco_switches]
sw-core-01 ansible_host=10.20.0.11
sw-acc-01  ansible_host=10.20.0.21

[cisco_switches:vars]
ansible_connection=ansible.netcommon.network_cli
ansible_network_os=cisco.ios.ios
ansible_user=netadmin
ansible_become=true
ansible_become_method=enable
```

Schrijf een playbook dat eerst een back-up van de `running-config` maakt, daarna NTP en een access-interface idempotent configureert en de configuratie alleen opslaat naar `startup-config` als er iets gewijzigd is:

```yaml
# playbooks/cisco-ios-baseline.yml
- name: Cisco IOS baseline configuratie en back-up
  hosts: cisco_switches
  gather_facts: false

  tasks:
    - name: Huidige running-config back-uppen naar control node
      cisco.ios.ios_config:
        backup: true
        backup_options:
          dir_path: ./backups/network
          filename: "{{ inventory_hostname }}.cfg"

    - name: Globale NTP-servers en domeinnaam configureren
      cisco.ios.ios_config:
        lines:
          - ip domain name intern.voorbeeld.nl
          - ntp server 10.20.0.10 prefer
          - ntp server 10.20.0.12
        save_when: modified

    - name: Access-poort configureren binnen interface-context
      cisco.ios.ios_config:
        parents: interface GigabitEthernet1/0/10
        lines:
          - description Werkplek-Kantoor-A
          - switchport mode access
          - switchport access vlan 20
          - spanning-tree portfast
        save_when: modified

    - name: NTP-synchronisatie en VLAN-status uitlezen
      cisco.ios.ios_command:
        commands:
          - show ntp status
          - show vlan brief
      register: ios_checks

    - name: Uitvoer van show ntp status tonen
      ansible.builtin.debug:
        var: ios_checks.stdout_lines[0]
```

Test eerst veilig met `--check --diff` voordat je wijzigingen op productie-switches doorvoert:

```bash safe
ansible-playbook -i inventory/network.ini playbooks/cisco-ios-baseline.yml --ask-vault-pass --check --diff
```

```bash change
ansible-playbook -i inventory/network.ini playbooks/cisco-ios-baseline.yml --ask-vault-pass
```

## Voorbeeld

```text output
TASK [Globale NTP-servers en domeinnaam configureren] **************************
--- before
+++ after
@@ -12,0 +13,2 @@
+ntp server 10.20.0.10 prefer
+ntp server 10.20.0.12
changed: [sw-acc-01]

TASK [Uitvoer van show ntp status tonen] ***************************************
ok: [sw-acc-01] => {
    "ios_checks.stdout_lines[0]": [
        "Clock is synchronized, stratum 3, reference is 10.20.0.10"
    ]
}
```

## Veelvoorkomende fouten

- **Vergeten van `gather_facts: false`**: Zonder deze instelling probeert Ansible standaard Python-facts te verzamelen op de switch, wat direct mislukt. Gebruik eventueel expliciet `cisco.ios.ios_facts`.
- **Verouderde SSH-algoritmen op oudere switches**: Oudere IOS-versies bieden soms alleen `ssh-rsa` of oudere key-exchange algoritmen aan. Configureer waar nodig een specifieke `ProxyCommand` of `ansible_ssh_common_args` voor die legacy-groep in plaats van globaal de SSH-beveiliging te verlagen.
- **Ontbrekende `parents:` bij interface- of router-subcommando's**: Zonder `parents: interface GigabitEthernet1/0/10` stuurt `ios_config` de regels in globale configuratiemodus, wat een syntaxfout oplevert.
- **Wijzigingen niet opgeslagen na herstart**: Zonder `save_when: modified` (of `changed`) blijven aanpassingen alleen in de `running-config` staan en gaan ze verloren bij een stroomuitval of reload.

## Controle achteraf

Controleer dat de back-upbestanden lokaal op de control node zijn aangemaakt en verifieer dat een tweede run nul wijzigingen (`changed=0`) oplevert:

```bash safe
ls -lh ./backups/network/
ansible-playbook -i inventory/network.ini playbooks/cisco-ios-baseline.yml --ask-vault-pass --check
```

---
id: auto-ansible-tags-limit-step-uitvoering
title: Gericht en veilig playbooks draaien met --tags, --limit en --start-at-task
category: automatisering
subcategory: Ansible
description: Selectief specifieke taken of hosts uitvoeren en veilig hervatten na een fout met --tags, --skip-tags, --limit en --start-at-task.
kind: procedure
platform: Linux / Ansible
difficulty: beginner
tech: [Ansible, YAML, Linux]
tags: [Ansible, tags, skip-tags, limit, start-at-task, step, list-tasks, list-hosts, veiligheid, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [ansible-check-diff-wijzigingen-valideren, ansible-concept-playbook, auto-ansible-block-rescue-always, auto-ansible-mitogen-pipelining-snelheid]
status: practice
errorcodes: []
source: Ansible Documentation - Tags | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_tags.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een volledig server-playbook bevat vaak tientallen taken voor pakketten, firewallregels, certificaten en applicatieconfiguratie. Als je alleen een kleine firewall-aanpassing op één server wilt uitrollen, is het onnodig en risicovol om het hele playbook op alle hosts te draaien. Met `--tags`, `--skip-tags`, `--limit`, `--start-at-task` en `--step` bepaal je exact wélke taken op wélke hosts draaien, en controleer je dat vooraf met `--list-hosts` en `--list-tasks`.

## Kernonderdelen en opties

| CLI-vlag / Tag | Werking | Praktisch gebruik |
| --- | --- | --- |
| `--tags "nginx,tls"` | Voert alleen taken uit met een van deze tags | Alleen webserver- en certificaattaken draaien |
| `--skip-tags "reboot"` | Slaat taken met deze tag over | Patching draaien zonder directe herstart |
| `--limit "web01.intern"` | Beperkt uitvoering tot opgegeven hosts of groepen | Canary-uitrol op één host vóór de hele groep |
| `--limit @playbook.retry` | Draait alleen op hosts die bij de vorige run faalden | Snel herstellen na een gedeeltelijke storing |
| `--start-at-task "<naam>"` | Begint uitvoering vanaf een specifieke taaknaam | Hervatten na een opgeloste fout halverwege |
| `--step` | Vraagt per taak interactief om bevestiging (`y/n/c`) | Extra veiligheid bij risicovolle handmatige runs |
| `tags: [always]` / `[never]` | Speciale ingebouwde tags in YAML | Taken die altijd moeten draaien (zoals facts/vars) of alleen op verzoek |

## Stappenplan en voorbeeldscript

Voorzie taken of roles in het playbook van duidelijke, consistente tags. Gebruik `always` voor taken die variabelen of voorwaarden laden die andere getagde taken nodig hebben, en `never` voor destructieve of zeldzame acties zoals een herstart of reset.

```yaml
# playbooks/site-web.yml
- name: Webserver-beheer met duidelijke tags
  hosts: webservers
  become: true

  tasks:
    - name: Omgevingsvariabelen laden
      ansible.builtin.include_vars:
        file: "vars/{{ env_name | default('prod') }}.yml"
      tags:
        - always

    - name: Nginx installeren
      ansible.builtin.apt:
        name: nginx
        state: present
      tags:
        - packages
        - nginx

    - name: Firewallpoort 443 openen
      community.general.ufw:
        rule: allow
        port: "443"
        proto: tcp
      tags:
        - firewall

    - name: Server herstarten (alleen op expliciet verzoek)
      ansible.builtin.reboot:
        reboot_timeout: 300
      tags:
        - never
        - reboot
```

Controleer vóór elke gerichte productie-uitvoering eerst met `--list-hosts` en `--list-tasks` welke hosts en taken geraakt worden:

```bash safe
# Controleren welke hosts en taken geselecteerd zijn zonder iets te wijzigen
ansible-playbook -i inventory/prod.ini playbooks/site-web.yml --limit "web01.intern" --tags "firewall" --list-hosts --list-tasks
```

Voer daarna de gerichte run uit, eerst eventueel met `--check --diff` of interactief met `--step`:

```bash change
# Alleen firewall-taken op één specifieke host uitvoeren
ansible-playbook -i inventory/prod.ini playbooks/site-web.yml --limit "web01.intern" --tags "firewall"

# Alles uitvoeren behalve pakketupdates, vanaf een specifieke taak
ansible-playbook -i inventory/prod.ini playbooks/site-web.yml --skip-tags "packages" --start-at-task "Firewallpoort 443 openen"

# Interactief stap voor stap bevestigen
ansible-playbook -i inventory/prod.ini playbooks/site-web.yml --limit "web01.intern" --step
```

## Voorbeeld

```text output
playbook: playbooks/site-web.yml

  play #1 (webservers): Webserver-beheer met duidelijke tags    TAGS: []
    pattern: ['webservers']
    hosts (1):
      web01.intern
    tasks:
      Omgevingsvariabelen laden TAGS: [always]
      Firewallpoort 443 openen  TAGS: [firewall]
```

## Veelvoorkomende fouten

- **Ontbrekende variabelen bij gebruik van `--tags`**: Als een `set_fact`- of `include_vars`-taak geen `tags: [always]` heeft, wordt die overgeslagen bij `--tags firewall` en falen latere taken met `undefined variable`.
- **Onbedoeld legen van hostvars bij `--limit`**: Wanneer een template `hostvars[host]` van een andere groep (zoals `databases`) uitleest, zijn die facts niet verzameld als je die groep met `--limit` uitsluit. Gebruik fact caching of neem de benodigde groep mee in `--limit`.
- **Verkeerde aanhalingstekens bij `--limit` met uitroepteken**: Een patroon zoals `--limit 'webservers:!web01.intern'` (alle webservers behalve `web01`) moet in enkele aanhalingstekens in Bash staan, anders interpreteert de shell `!` als history expansion.
- **Taak met `never`-tag wordt niet gedraaid ondanks `--tags all`**: Dat is bewust gedrag; een taak met `tags: [never, reboot]` draait alleen wanneer je expliciet `--tags reboot` meegeeft.

## Controle achteraf

Lijst alle beschikbare tags in een playbook op zodat teamleden exact weten welke waarden geldig zijn:

```bash safe
ansible-playbook -i inventory/prod.ini playbooks/site-web.yml --list-tags
```
