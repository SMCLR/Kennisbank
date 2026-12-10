---
id: appdb-nodejs-pm2-cluster-processbeheer
title: Node.js-applicaties in productie draaien en herstarten met PM2 in cluster-modus
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je een single-threaded Node.js-applicatie met PM2 in cluster-modus over meerdere CPU-cores schaalt en zonder downtime herstart.
kind: procedure
platform: Linux / Node.js
difficulty: gemiddeld
tech: [Node.js, PM2, Linux, systemd]
tags: [nodejs, pm2, cluster-mode, processbeheer, zero-downtime, reload, ecosystem, applicatiebeheer, linux, productie]
wp: [P2-K1-W3, B1-K3-W1]
related: [webapplicatie-deployment-php-node-python-concept, appdb-nodejs-memory-heap-limit-v8, applicatie-graceful-shutdown-sigterm-containers, applicatie-systemd-service-omgevingsbestanden-env]
status: practice
errorcodes: []
source: PM2 Documentation | https://pm2.keymetrics.io/docs/usage/cluster-mode/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard Node.js-proces gebruikt één event loop en benut daardoor slechts één CPU-core. Met PM2 in `cluster`-modus start je meerdere worker-processen op dezelfde TCP-poort, herstart je gecrashte workers automatisch en voer je updates uit via een zero-downtime `reload`.

## Werking en kernbegrippen

In `fork`-modus draait PM2 één of meer losse instanties zonder gedeelde poortverdeling. In `cluster`-modus gebruikt PM2 de ingebouwde Node.js `cluster`-module: een masterproces luistert op de poort en verdeelt binnenkomende verbindingen round-robin over de workers.

Bij `pm2 reload` start PM2 één voor één nieuwe workers op en stuurt pas een `SIGINT`-signaal naar een oude worker zodra de nieuwe worker gereed is. Voor echte zero-downtime deployments combineer je dit met `wait_ready: true` en `process.send('ready')` in de applicatie, zodat verkeer pas wordt doorgestuurd nadat databaseverbindingen open staan.

| Parameter in `ecosystem.config.js` | Richtwaarde | Effect |
| --- | --- | --- |
| `exec_mode` | `'cluster'` | Activeert poortdeling over meerdere Node.js-workers |
| `instances` | `'max'` of vast getal (bijv. `4`) | Aantal workers; gebruik een vast getal in containers of gedeelde VM's |
| `max_memory_restart` | `'512M'` tot `'1G'` | Herstart een worker automatisch bij overschrijding van de RSS-limiet |
| `wait_ready` | `true` | Wacht op `process.send('ready')` voordat de volgende worker herlaadt |
| `listen_timeout` | `10000` (ms) | Maximale wachttijd op het `ready`-signaal bij opstarten |
| `kill_timeout` | `5000` (ms) | Tijd die een worker krijgt om open requests netjes af te ronden |

## Configuratie en commando's

Definieer de productie-instellingen in een `ecosystem.config.js`-bestand in de applicatiemap in plaats van losse CLI-vlaggen.

```javascript
// /srv/order-api/ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'order-api',
      script: './dist/server.js',
      exec_mode: 'cluster',
      instances: 4,
      max_memory_restart: '768M',
      wait_ready: true,
      listen_timeout: 10000,
      kill_timeout: 5000,
      merge_logs: true,
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    }
  ]
};
```

Start de applicatie met het ecosysteembestand, sla de proceslijst op en genereer een systemd-unit zodat PM2 na een serverreboot automatisch terugkomt.

```bash change
# Applicatie starten in productieprofiel
cd /srv/order-api
pm2 start ecosystem.config.js --env production

# Zero-downtime herladen na een nieuwe release
pm2 reload ecosystem.config.js --env production --update-env

# Proceslijst opslaan en systemd-startup configureren
pm2 save
pm2 startup systemd -u appuser --hp /home/appuser
```

Inspecteer de status, logs en live CPU-/geheugenbelasting met de leescommando's van PM2.

```bash safe
pm2 status
pm2 describe order-api
pm2 logs order-api --lines 50 --nostream
```

## Voorbeeld

Onderstaande uitvoer van `pm2 status` toont vier gezonde cluster-workers die samen de `order-api` bedienen.

```text output
┌────┬──────────────┬─────────────┬─────────┬─────────┬──────────┬────────┬──────┬───────────┬──────────┬──────────┬──────────┐
│ id │ name         │ namespace   │ version │ mode    │ pid      │ uptime │ ↺    │ status    │ cpu      │ mem      │ user     │
├────┼──────────────┼─────────────┼─────────┼─────────┼──────────┼────────┼──────┼───────────┼──────────┼──────────┼──────────┤
│ 0  │ order-api    │ default     │ 2.4.1   │ cluster │ 18412    │ 3d     │ 0    │ online    │ 1.2%     │ 118.4mb  │ appuser  │
│ 1  │ order-api    │ default     │ 2.4.1   │ cluster │ 18419    │ 3d     │ 0    │ online    │ 0.8%     │ 121.0mb  │ appuser  │
│ 2  │ order-api    │ default     │ 2.4.1   │ cluster │ 18426    │ 3d     │ 0    │ online    │ 1.5%     │ 116.9mb  │ appuser  │
│ 3  │ order-api    │ default     │ 2.4.1   │ cluster │ 18433    │ 3d     │ 0    │ online    │ 1.0%     │ 119.2mb  │ appuser  │
└────┴──────────────┴─────────────┴─────────┴─────────┴──────────┴────────┴──────┴───────────┴──────────┴──────────┴──────────┘
```

## Veelvoorkomende fouten

- `instances: 'max'` gebruiken op een VM met 16 vCPU's terwijl de database slechts 50 connecties aankan; elke worker opent zijn eigen connection pool, waardoor de database overbelast raakt.
- In-memory sessies of lokale cronjobs in cluster-modus draaien; elke worker voert de cronjob tegelijk uit en sessies zijn niet gedeeld tussen workers. Verplaats sessies naar Redis en draai achtergrondtaken als apart proces.
- `pm2 restart` gebruiken in plaats van `pm2 reload` tijdens kantoortijden; `restart` stopt alle workers direct en veroorzaakt korte 502-fouten bij de reverse proxy.
- Vergeten `pm2 save` uit te voeren na het toevoegen van een nieuwe app, waardoor de app na een herstart van de server niet automatisch terugkomt.

## Controle achteraf

- Controleer met `pm2 status` dat alle workers op `online` staan, in `cluster`-modus draaien en een laag aantal herstarts (`↺`) hebben.
- Voer een test-reload uit (`pm2 reload order-api`) en controleer in de access logs van Nginx of HAProxy dat er geen `502 Bad Gateway`-meldingen optreden.
- Verifieer met `systemctl status pm2-appuser` dat de systemd-service actief en `enabled` is.

---
id: appdb-nodejs-memory-heap-limit-v8
title: Node.js V8 heap-limiet (--max-old-space-size) en geheugenlekken diagnosticeren
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe je de V8 heap-limiet in Node.js veilig afstemt op de beschikbare RAM en hoe je geheugenlekken opspoort met heap snapshots.
kind: troubleshooting
platform: Linux / Node.js
difficulty: gevorderd
tech: [Node.js, V8, Linux, Chrome DevTools]
tags: [nodejs, v8, heap, max-old-space-size, geheugenlek, memory-leak, heap-snapshot, oom, troubleshooting, diagnostics]
wp: [B1-K3-W2, P2-K1-W3]
related: [appdb-nodejs-pm2-cluster-processbeheer, jvm-dotnet-applicatie-geheugen-troubleshooting, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: Node.js Documentation | https://nodejs.org/api/cli.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Node.js-proces crasht met `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory`, is de V8 Old Space vol. Met `--max-old-space-size` stem je de heap-limiet af op het beschikbare geheugen en met V8 heap snapshots bepaal je of je te maken hebt met te krappe sizing of een echt geheugenlek.

## Werking en kernbegrippen

De V8 JavaScript-engine verdeelt geheugen in onder andere *New Space* (korte objecten) en *Old Space* (langlevende objecten). Daarnaast gebruikt een Node.js-proces geheugen buiten de V8-heap, zoals `Buffer`-allocaties, native C++-addons en threadstacks. Het totale geheugengebruik van het proces (RSS) is daarom altijd hoger dan `heapUsed`.

In containers met een geheugenlimiet berekent Node.js standaard een heap-limiet op basis van het cgroup-geheugen, maar bij meerdere workers of zware `Buffer`-operaties kan de Linux OOM-killer het proces alsnog doden voordat V8 een garbage collection uitvoert. Stel `--max-old-space-size` daarom in op circa 60 tot 75 procent van het beschikbare geheugen per proces.

| Metriek (`process.memoryUsage()`) | Betekenis | Waarop letten bij diagnose |
| --- | --- | --- |
| `rss` | Resident Set Size; totaal fysiek geheugen van het proces | Nadert dit de container- of VM-limiet, dan dreigt een OS OOM-kill |
| `heapTotal` | Totale door V8 gereserveerde heap-ruimte | Groeit mee met de piekbelasting van de applicatie |
| `heapUsed` | Actueel gebruikte V8-heap na garbage collection | Blijvende zaagtand omhoog wijst op een JavaScript-geheugenlek |
| `external` | Geheugen van C++-objecten gekoppeld aan JS-objecten | Sterke groei duidt vaak op niet-vrijgegeven streams of Buffers |
| `arrayBuffers` | Geheugen toegewezen aan `ArrayBuffer` en `Buffer` | Hoog bij grote bestands- of afbeeldingsverwerking in geheugen |

## Configuratie en commando's

Controleer eerst welke V8 heap-limiet Node.js momenteel hanteert op de server of binnen een container.

```bash safe
node -e "const v8 = require('v8'); console.log(Math.round(v8.getHeapStatistics().heap_size_limit / 1024 / 1024) + ' MB');"
```

Stel een expliciete limiet in via de omgevingsvariabele `NODE_OPTIONS` (bijvoorbeeld in een systemd-unit of container-omgeving) en activeer eventueel `--heapsnapshot-signal` om in productie op aanvraag een snapshot te schrijven.

```bash change
# Heap-limiet op 1536 MB zetten en snapshot op SIGUSR2 toestaan
export NODE_OPTIONS="--max-old-space-size=1536 --heapsnapshot-signal=SIGUSR2"
node /srv/order-api/dist/server.js
```

Neem op een draaiend proces twee snapshots met een tussenpoos van enkele minuten onder belasting en vergelijk ze in Chrome DevTools (*Memory* -> *Comparison* -> sorteer op *Size Delta*).

```bash change
# Zoek het PID van de verdachte Node.js-worker
PID=$(pgrep -f "/srv/order-api/dist/server.js" | head -n 1)

# Eerste snapshot genereren in de werkmap van het proces
kill -USR2 "$PID"
```

```bash safe
# Gegenereerde .heapsnapshot-bestanden controleren
ls -lh /srv/order-api/Heap.*.heapsnapshot
```

## Voorbeeld

Wanneer je het proces start met `--trace-gc` of de foutmelding uit de systeemlog uitleest, herken je direct een uitputtende garbage collection vlak voor de crash.

```text output
[19421:0x55a8f1c20000]  842105 ms: Mark-Compact 1518.4 (1552.1) -> 1515.9 (1552.1) MB, 612.4 / 0.0 ms  (average mu = 0.082, current mu = 0.014) allocation failure; scavenge might not succeed
[19421:0x55a8f1c20000]  842748 ms: Mark-Compact 1519.1 (1552.1) -> 1518.8 (1552.1) MB, 638.9 / 0.0 ms  (average mu = 0.041, current mu = 0.005) allocation failure; GC in old space requested

<--- JS stacktrace --->
FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory
```

In deze uitvoer zakt `Mark-Compact` nauwelijks meer terug (`1519.1 -> 1518.8 MB`), terwijl de pauzetijd oploopt boven 600 ms. Dat wijst vrijwel zeker op objecten die vastgehouden worden in een globale cache, map of event listener.

## Veelvoorkomende fouten

- `--max-old-space-size` gelijk zetten aan 100 procent van de containerlimiet; door `Buffer`- en native geheugen overschrijdt de RSS de limiet en grijpt de Linux OOM-killer in zonder stacktrace.
- Alleen de heap-limiet verhogen bij een echt geheugenlek; de crash wordt daarmee slechts uitgesteld en de GC-pauzes worden langer.
- Een heap snapshot trekken op een server met bijna volle schijf of zonder extra RAM-marge; tijdens het schrijven van een snapshot kan het proces tijdelijk blokkeren en extra geheugen gebruiken.
- `NODE_OPTIONS` aanpassen zonder rekening te houden met kindprocessen; elke worker in PM2 cluster-modus krijgt dezelfde `--max-old-space-size`, dus vermenigvuldig de limiet met het aantal workers.

## Controle achteraf

- Verifieer met `v8.getHeapStatistics()` of in de applicatiemetrieken dat de ingestelde `heap_size_limit` overeenkomt met de berekening per worker.
- Controleer in de monitoring dat `heapUsed` na een volledige GC terugzakt naar een stabiele basislijn in plaats van continu te stijgen.
- Verwijder tijdelijke `.heapsnapshot`-bestanden van de productieserver zodra ze veilig zijn overgezet voor analyse, omdat snapshots gevoelige data uit het geheugen kunnen bevatten.

---
id: appdb-python-gunicorn-uvicorn-workers
title: Python WSGI/ASGI-applicaties tunen met Gunicorn, Uvicorn en worker-berekening
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je het aantal workers, threads en timeouts voor Gunicorn en Uvicorn berekent en afstemt voor WSGI- en ASGI-applicaties in productie.
kind: procedure
platform: Linux / Python
difficulty: gemiddeld
tech: [Python, Gunicorn, Uvicorn, WSGI, ASGI]
tags: [python, gunicorn, uvicorn, wsgi, asgi, workers, tuning, fastapi, django, prestaties]
wp: [P2-K1-W3, B1-K3-W2]
related: [nginx-apache-php-fpm-wsgi-applicatieservers, appdb-python-venv-uv-pip-dependencies, webapplicatie-deployment-php-node-python-concept]
status: practice
errorcodes: []
source: Gunicorn Documentation | https://docs.gunicorn.org/en/stable/design.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De ontwikkelserver van Flask, Django of FastAPI is niet geschikt voor productieverkeer. Met Gunicorn (voor synchrone WSGI-apps) of Gunicorn met `UvicornWorker` (voor asynchrone ASGI-apps) verdeel je verzoeken efficiënt over CPU-cores en voorkom je dat trage databasequeries de hele applicatie blokkeren.

## Werking en kernbegrippen

Door de Global Interpreter Lock (GIL) in CPython kan één Python-proces slechts één thread tegelijk Python-bytecode laten uitvoeren. Voor CPU-intensieve of synchrone WSGI-applicaties schaal je daarom met meerdere processen (`--workers`). Voor I/O-zware ASGI-applicaties (zoals FastAPI) handelt één `uvicorn.workers.UvicornWorker` honderden gelijktijdige verbindingen asynchroon af op één event loop, maar gebruik je nog steeds meerdere workers om alle CPU-cores te benutten.

De klassieke vuistregel voor synchrone workers is `(2 * aantal_CPU_cores) + 1`, maar beperk dit aantal altijd op basis van het beschikbare geheugen per worker en het maximale aantal databaseconnecties.

| Gunicorn-optie | Richtwaarde | Toepassing |
| --- | --- | --- |
| `--workers` (`-w`) | `2 * cores + 1` (WSGI) of `cores` (ASGI) | Aantal afzonderlijke worker-processen |
| `--worker-class` (`-k`) | `gthread` (WSGI) of `uvicorn.workers.UvicornWorker` (ASGI) | Kiest tussen threads of async event loop |
| `--threads` | `2` tot `4` (alleen bij `gthread`) | Extra gelijktijdigheid bij wachtende I/O in WSGI |
| `--timeout` | `30` tot `60` (seconden) | Herstart vastgelopen synchrone workers automatisch |
| `--max-requests` | `1000` tot `5000` | Recyclet workers periodiek tegen langzame geheugenlekken |
| `--max-requests-jitter` | `100` tot `500` | Spreidt het recyclen zodat niet alle workers tegelijk herstarten |
| `--graceful-timeout` | `30` (seconden) | Tijd om lopende requests af te maken bij herstart |

## Configuratie en commando's

Plaats de productieconfiguratie in een Python-configuratiebestand (`gunicorn.conf.py`) zodat instellingen versiebeheerd zijn.

```python
# /srv/portal-api/gunicorn.conf.py
import multiprocessing

bind = "127.0.0.1:8000"
workers = min(multiprocessing.cpu_count() * 2 + 1, 8)
worker_class = "uvicorn.workers.UvicornWorker"
timeout = 60
graceful_timeout = 30
keepalive = 5
max_requests = 2000
max_requests_jitter = 250
accesslog = "-"
errorlog = "-"
loglevel = "info"
```

Start een FastAPI-applicatie (ASGI) met dit configuratiebestand of gebruik een expliciete CLI-aanroep voor een synchrone Django-applicatie (WSGI) met threads.

```bash change
# ASGI-applicatie (FastAPI) starten via gunicorn.conf.py
/srv/portal-api/.venv/bin/gunicorn -c /srv/portal-api/gunicorn.conf.py app.main:app

# Alternatief voor synchrone WSGI-applicatie (Django) met gthread
/srv/django-app/.venv/bin/gunicorn \
  --bind 127.0.0.1:8001 \
  --workers 4 \
  --worker-class gthread \
  --threads 4 \
  --timeout 60 \
  --max-requests 2000 \
  --max-requests-jitter 200 \
  myproject.wsgi:application
```

Controleer de actieve worker-processen en hun geheugengebruik (RSS) om te bepalen hoeveel workers veilig op de server passen.

```bash safe
ps -eo pid,ppid,rss,pcpu,cmd --sort=-rss | grep "[g]unicorn"
```

## Voorbeeld

Onderstaande uitvoer toont een gezonde opstart van Gunicorn met vier `UvicornWorker`-processen en hun respectievelijke PID's.

```text output
[2026-12-09 10:14:02 +0100] [24101] [INFO] Starting gunicorn 23.0.0
[2026-12-09 10:14:02 +0100] [24101] [INFO] Listening at: http://127.0.0.1:8000 (24101)
[2026-12-09 10:14:02 +0100] [24101] [INFO] Using worker: uvicorn.workers.UvicornWorker
[2026-12-09 10:14:02 +0100] [24104] [INFO] Booting worker with pid: 24104
[2026-12-09 10:14:02 +0100] [24105] [INFO] Booting worker with pid: 24105
[2026-12-09 10:14:02 +0100] [24106] [INFO] Booting worker with pid: 24106
[2026-12-09 10:14:02 +0100] [24107] [INFO] Booting worker with pid: 24107
[2026-12-09 10:14:03 +0100] [24104] [INFO] Application startup complete.
```

## Veelvoorkomende fouten

- `multiprocessing.cpu_count()` blind gebruiken in een Docker-container zonder bovengrens; binnen containers rapporteert `cpu_count()` het aantal host-cores, waardoor Gunicorn tientallen workers start en direct OOM-crasht.
- Synchrone blokkerende code (zoals `requests.get()` of zware ORM-queries zonder threadpool) uitvoeren binnen een `async def`-endpoint onder Uvicorn, waardoor de volledige event loop van die worker bevriest.
- `--preload` aanzetten terwijl de applicatie bij import al een databaseverbinding of Redis-client opent; na `fork()` delen workers dezelfde file descriptors, wat tot corrupte databaseverbindingen leidt.
- Gunicorn direct op poort 80/443 zonder reverse proxy (zoals Nginx) blootstellen aan internet; trage clients houden dan synchrone workers bezet (slowloris-effect).

## Controle achteraf

- Controleer met `ps` het werkelijke RSS-geheugen per worker en bevestig dat `aantal_workers * gemiddelde_RSS` ruim onder 80 procent van het beschikbare geheugen blijft.
- Voer een graceful reload uit met `kill -HUP <master_pid>` en controleer in de logs dat nieuwe workers opstarten voordat de oude stoppen.
- Controleer de errorlogs op `WORKER TIMEOUT`-meldingen; treden deze regelmatig op, analyseer dan trage queries of externe API-aanroepen.

---
id: appdb-python-venv-uv-pip-dependencies
title: Python-applicatieomgevingen isoleren met venv, pip-compile en uv in productie
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Python-dependencies reproduceerbaar vastlegt en geïsoleerd installeert met venv, pip-compile en uv zonder het systeem-Python te vervuilen.
kind: procedure
platform: Linux / Python
difficulty: gemiddeld
tech: [Python, venv, pip-tools, uv]
tags: [python, venv, virtualenv, uv, pip, pip-compile, dependencies, lockfile, deployment, isolatie]
wp: [P2-K1-W3, P2-K1-W1]
related: [appdb-python-gunicorn-uvicorn-workers, webapplicatie-deployment-php-node-python-concept, applicatie-systemd-service-omgevingsbestanden-env]
status: practice
errorcodes: []
source: Python Packaging User Guide | https://packaging.python.org/en/latest/guides/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne Linux-distributies beschermen hun eigen Python-installatie tegen conflicterende pakketten (PEP 668: `externally-managed-environment`). Door elke applicatie in een eigen virtuele omgeving (`venv`) te plaatsen en alle transitieve dependencies vast te pinnen met `pip-compile` of `uv`, blijven deployments reproduceerbaar en veilig.

## Werking en kernbegrippen

Een los `requirements.txt` met alleen top-level pakketten zoals `fastapi>=0.115` is ongeschikt voor productie: een nieuwe versie van een onderliggende dependency kan een deployment op vrijdagmiddag ongemerkt breken. Daarom scheid je directe vereisten (`requirements.in` of `pyproject.toml`) van het volledig vastgepinde lockbestand (`requirements.txt` met hashes of `uv.lock`).

`uv` is een snelle, in Rust geschreven Python package manager die zowel virtuele omgevingen aanmaakt als `pip-compile`/`pip-sync` en lockfile-beheer vervangt.

| Tool / Bestand | Rol in de deployment-keten | Voordeel in productie |
| --- | --- | --- |
| `python3 -m venv` | Maakt een geïsoleerde `.venv`-map aan | Scheidt applicatiepakketten volledig van OS-pakketten |
| `requirements.in` / `pyproject.toml` | Bevat alleen directe applicatie-dependencies | Houdt het overzicht van bewust gekozen bibliotheken schoon |
| `pip-compile --generate-hashes` | Genereert vastgepinde `requirements.txt` met SHA256-hashes | Voorkomt onverwachte sub-upgrades en supply-chain-manipulatie |
| `uv sync --frozen --no-dev` | Installeert exact `uv.lock` zonder dev-pakketten | Razendsnelle, deterministische builds in CI/CD en productie |

## Configuratie en commando's

### Werkwijze met standaard `venv` en `pip-compile`

Genereer het lockbestand op de build-omgeving en installeer op de productieserver strikt met hash-controle.

```bash change
# Op build-machine: genereer vastgepinde requirements.txt met hashes
pip-compile --generate-hashes --output-file=requirements.txt requirements.in

# Op productieserver: maak een schone venv aan en installeer exact
python3 -m venv /srv/portal-api/.venv
/srv/portal-api/.venv/bin/pip install --upgrade pip
/srv/portal-api/.venv/bin/pip install --require-hashes --no-deps -r /srv/portal-api/requirements.txt
```

### Werkwijze met `uv`

Wanneer het project `pyproject.toml` en `uv.lock` gebruikt, volstaat één commando om de virtuele omgeving synchroon te brengen met het lockbestand.

```bash change
# In de applicatiemap op de productieserver (zonder dev-dependencies)
cd /srv/portal-api
uv sync --frozen --no-dev
```

Controleer na installatie op dependency-conflicten en bekende kwetsbaarheden.

```bash safe
# Controleer of alle geïnstalleerde pakketten compatibel zijn
/srv/portal-api/.venv/bin/pip check

# Toon exacte geïnstalleerde pakketversies
/srv/portal-api/.venv/bin/pip list --format=columns
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe `uv sync --frozen --no-dev` een schone omgeving opbouwt op basis van `uv.lock`, gevolgd door een foutloze `pip check`.

```text output
Using CPython 3.12.7 interpreter at: /usr/bin/python3.12
Creating virtual environment at: .venv
Resolved 28 packages in 4ms
Installed 28 packages in 182ms
 + annotated-types==0.7.0
 + anyio==4.6.2
 + fastapi==0.115.6
 + gunicorn==23.0.0
 + pydantic==2.10.3
 + uvicorn==0.32.1
No broken requirements found.
```

## Veelvoorkomende fouten

- `pip install --break-system-packages` gebruiken op Debian 12+ of Ubuntu 24.04+; hiermee overschrijf je mogelijk systeem-Python-pakketten die tools als `apt` of `cloud-init` nodig hebben.
- Een bestaande `.venv` tussen servers kopiëren; virtuele omgevingen bevatten hardgecodeerde paden en symlinks naar de Python-interpreter. Bouw `.venv` altijd opnieuw op de doelserver of container.
- Alleen `pip install -r requirements.txt` draaien tijdens een update zonder oude pakketten op te ruimen; achtergebleven pakketten kunnen later conflicten geven. Gebruik `uv sync` of bouw bij elke release een schone `.venv`.
- Dev- en testpakketten (zoals `pytest`, `ipython` of `debugpy`) mee-installeren in productie, wat het aanvalsoppervlak onnodig vergroot.

## Controle achteraf

- Controleer met `which` of het volledige pad in de systemd-unit (`/srv/portal-api/.venv/bin/python`) dat de applicatie daadwerkelijk de interpreter uit `.venv` gebruikt en niet `/usr/bin/python3`.
- Voer `/srv/portal-api/.venv/bin/pip check` uit en bevestig de uitvoer `No broken requirements found.`.
- Controleer met `uv pip list` of `pip list` dat er geen ontwikkeltools (`pytest`, `ruff`, `black`) in de productieomgeving aanwezig zijn.

---
id: appdb-java-jvm-gc-g1gc-zgc-tuning
title: Java JVM Garbage Collection (G1GC vs ZGC) monitoren en tunen met GC-logs
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je JVM Garbage Collection met G1GC en ZGC vergelijkt, GC-logs activeert met -Xlog en heap-instellingen afstemt op latency of throughput.
kind: procedure
platform: Java / JVM
difficulty: gevorderd
tech: [Java, JVM, G1GC, ZGC]
tags: [java, jvm, garbage-collection, g1gc, zgc, gc-logs, xlog, heap, latency, tuning]
wp: [B1-K3-W2, P2-K1-W3]
related: [jvm-dotnet-applicatie-geheugen-troubleshooting, appdb-java-jstack-jmap-thread-heapdump, applicatie-java-tomcat-heap-logs-basisbeheer, dotnet-java-runtime-installeren-controleren]
status: practice
errorcodes: []
source: Oracle Java HotSpot VM Garbage Collection Tuning Guide | https://docs.oracle.com/en/java/javase/21/gctuning/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onvoorspelbare Stop-the-World (STW) pauzes in een Java-applicatie leiden tot timeouts bij API-clients en healthchecks die falen. Door GC-logging correct in te schakelen en bewust te kiezen tussen G1GC en Generational ZGC houd je zowel de geheugenvoetafdruk als de reactietijden beheersbaar.

## Werking en kernbegrippen

De Java Virtual Machine (JVM) beheert heap-geheugen automatisch via een Garbage Collector. Vanaf Java 17 en Java 21 zijn twee collectors in productie het meest relevant:

- **G1GC (Garbage-First)**: de standaard collector. Verdeelt de heap in regio's en streeft naar een maximaal pauzedoel (`-XX:MaxGCPauseMillis`, standaard 200 ms). Sterk in balans tussen throughput en latency.
- **ZGC (Z Garbage Collector)**: een concurrent collector die pauzetijden onder 1 ms houdt, zelfs bij heaps van tientallen gigabytes. Vanaf Java 21 ondersteunt ZGC generaties via `-XX:+ZGenerational`, wat het CPU- en geheugenverbruik aanzienlijk verlaagt.

| Eigenschap | G1GC (`-XX:+UseG1GC`) | Generational ZGC (`-XX:+UseZGC -XX:+ZGenerational`) |
| --- | --- | --- |
| Typische pauzetijd | 20 tot 200 ms | Minder dan 1 ms |
| Throughput-overhead | Laag | Iets hoger door concurrent load barriers |
| Minimale aanbevolen heap | 512 MB tot 32 GB | 2 GB tot meerdere TB |
| Beste inzetgebied | Algemene webapps, batch en microservices | Latency-kritische API's en grote heaps |
| Belangrijkste tuning-vlag | `-XX:MaxGCPauseMillis=100` | `-XX:SoftMaxHeapSize=<grootte>` |

## Configuratie en commando's

Stel in productie altijd `-Xms` en `-Xmx` gelijk in (of gebruik `-XX:MaxRAMPercentage` in containers) om dynamisch vergroten van de heap onder belasting te voorkomen. Activeer daarnaast Unified GC Logging (`-Xlog:gc*`) met logrotatie zodat de schijf niet volloopt.

```bash change
# Voorbeeld 1: G1GC met vaste 4 GB heap en roterende GC-logs (Java 17/21)
java \
  -Xms4g -Xmx4g \
  -XX:+UseG1GC \
  -XX:MaxGCPauseMillis=100 \
  -XX:+HeapDumpOnOutOfMemoryError \
  -XX:HeapDumpPath=/var/log/java-app/oom-heap.hprof \
  -Xlog:gc*,safepoint:file=/var/log/java-app/gc.log:time,uptime,level,tags:filecount=5,filesize=20m \
  -jar /srv/java-app/app.jar
```

```bash change
# Voorbeeld 2: Generational ZGC in een container op Java 21
java \
  -XX:InitialRAMPercentage=50.0 \
  -XX:MaxRAMPercentage=70.0 \
  -XX:+UseZGC \
  -XX:+ZGenerational \
  -Xlog:gc*:file=/var/log/java-app/gc.log:time,uptime,level,tags:filecount=5,filesize=20m \
  -jar /srv/java-app/app.jar
```

Controleer op een draaiend Java-proces welke collector en heap-limieten effectief actief zijn met `jcmd` of `jstat`.

```bash safe
# Actieve VM-vlaggen controleren
jcmd <pid> VM.flags

# Realtime GC-statistieken elke 2 seconden (10 metingen)
jstat -gcutil <pid> 2000 10
```

## Voorbeeld

Een regel uit de G1GC-log laat direct zien hoe lang een pauze duurde en hoeveel heap-geheugen is vrijgekomen (`2810M->940M`).

```text output
[2026-12-09T11:05:14.212+0100][1420.118s][info][gc] GC(148) Pause Young (Normal) (G1 Evacuation Pause) 2810M->940M(4096M) 24.812ms
[2026-12-09T11:05:42.905+0100][1448.811s][info][gc] GC(149) Pause Young (Concurrent Start) (G1 Humongous Allocation) 3102M->1120M(4096M) 38.440ms
```

Als `G1 Humongous Allocation` vaak verschijnt, alloceert de applicatie regelmatig objecten groter dan de helft van een G1-regio; het verhogen van `-XX:G1HeapRegionSize` (bijvoorbeeld naar `16m`) kan dit verhelpen.

## Veelvoorkomende fouten

- `-Xmx` gelijk zetten aan het volledige containergeheugen; naast de heap gebruikt de JVM ook Metaspace, Code Cache, thread stacks en direct buffers, wat tot een container OOM-kill (exitcode 137) leidt.
- Oude Java 8 GC-vlaggen zoals `-XX:+PrintGCDetails` of `-XX:+UseConcMarkSweepGC` gebruiken op Java 17/21, waardoor de JVM direct weigert op te starten.
- GC-logging aanzetten zonder `filecount` en `filesize`, waardoor `gc.log` onbeperkt groeit en de `/var/log`-partitie volloopt.
- `-XX:MaxGCPauseMillis` onrealistisch laag zetten (zoals `5` ms bij G1GC), waardoor de collector nauwelijks nog oude regio's opruimt en uiteindelijk in een lange Full GC schiet.

## Controle achteraf

- Bevestig met `jcmd <pid> VM.flags` dat de gewenste collector (`-XX:+UseG1GC` of `-XX:+UseZGC`) en heap-limieten actief zijn.
- Controleer in `/var/log/java-app/gc.log` dat er geen `Full GC`-regels optreden onder normale productiebelasting en dat pauzetijden binnen de SLA blijven.
- Verifieer met `jstat -gcutil <pid> 1000 5` dat de bezetting van Old Generation (`O`) na elke cyclus terugvalt en niet continu tegen 99 procent aan blijft hangen.

---
id: appdb-java-jstack-jmap-thread-heapdump
title: Vastgelopen Java-applicaties analyseren met jstack (thread dump) en jmap (heap dump)
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe je een hangende of geheugenvretende Java-applicatie in productie onderzoekt met thread dumps (jstack/jcmd) en heap dumps (jmap/jcmd).
kind: troubleshooting
platform: Java / JVM
difficulty: gevorderd
tech: [Java, JVM, jstack, jmap, jcmd]
tags: [java, jvm, jstack, jmap, jcmd, thread-dump, heap-dump, deadlock, troubleshooting, oom]
wp: [B1-K3-W2, B1-K3-W1]
related: [appdb-java-jvm-gc-g1gc-zgc-tuning, jvm-dotnet-applicatie-geheugen-troubleshooting, applicatie-java-tomcat-heap-logs-basisbeheer]
status: practice
errorcodes: []
source: Oracle JDK Tools Reference | https://docs.oracle.com/en/java/javase/21/docs/specs/man/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Java-service niet meer reageert op HTTP-verzoeken of richting `OutOfMemoryError` groeit, moet je eerst bewijs veiligstellen voordat je de service herstart. Met `jstack` (of `jcmd Thread.print`) leg je direct vast waarop threads wachten, en met `jmap` (of `jcmd GC.heap_dump`) maak je een heap dump om geheugenlekken offline te analyseren.

## Werking en kernbegrippen

Een **thread dump** is lichtgewicht (enkele tientallen kilobytes) en toont de stacktrace en status van elke JVM-thread op dat exacte moment. Door drie thread dumps met 5 seconden tussenpoos te nemen, zie je het verschil tussen kortstondig werk en een blijvende blokkade (zoals een database-lock of deadlock).

Een **heap dump** (`.hprof`-bestand) schrijft de volledige objectgraaf uit de JVM-heap naar schijf. Met de optie `live` voert de JVM eerst een Full GC uit zodat alleen nog bereikbare objecten worden opgeslagen; dit pauzeert de applicatie wel kortstondig (Stop-the-World).

| Thread-status in dump | Betekenis | Typische oorzaak bij incidenten |
| --- | --- | --- |
| `RUNNABLE` | Thread voert code uit of wacht op CPU/netwerk-I/O | Hoge CPU (oneindige lus) of trage socket-read naar database |
| `BLOCKED` | Thread wacht op een `synchronized` monitor-lock | Lock-contention of Java-deadlock tussen threads |
| `WAITING` | Thread wacht onbeperkt op `Object.wait()` of `LockSupport.park()` | Lege worker-pool of wachtend op een uitgeputte DB-connection-pool |
| `TIMED_WAITING` | Thread wacht met timeout (`sleep`, `poll`, `await`) | Normaal bij idle pool-threads of timeouts naar externe API's |

## Configuratie en commando's

Voer diagnostische JDK-tools altijd uit als **dezelfde OS-gebruiker** waaronder het Java-proces draait (bijvoorbeeld `appuser` of `tomcat`), anders weigert het Attach API-mechanisme verbinding.

```bash safe
# Zoek het PID van het Java-proces
sudo -u appuser jcmd -l

# Maak 3 thread dumps met 5 seconden pauze om blokkades te vergelijken
for i in 1 2 3; do
  sudo -u appuser jstack -l <pid> > "/tmp/threaddump-${i}.txt"
  sleep 5
done

# Alternatief via jcmd (aanbevolen op moderne JDK's)
sudo -u appuser jcmd <pid> Thread.print > /tmp/threaddump-jcmd.txt
```

Controleer bij geheugenproblemen eerst het lichte object-histogram voordat je een volledige heap dump naar schijf schrijft.

```bash safe
# Top 25 klassen naar geheugengebruik (zonder volledige dump)
sudo -u appuser jmap -histo:live <pid> | head -n 30
```

```bash change
# Volledige heap dump wegschrijven (let op voldoende schijfruimte!)
sudo -u appuser jmap -dump:live,format=b,file=/var/tmp/heapdump-$(date +%F-%H%M).hprof <pid>

# Equivalent met jcmd
sudo -u appuser jcmd <pid> GC.heap_dump /var/tmp/heapdump-jcmd.hprof
```

## Voorbeeld

In de uitvoer van `jstack -l` herken je zowel een geblokkeerde thread als een automatische deadlock-detectie onderaan het bestand.

```text output
"http-nio-8080-exec-14" #48 daemon prio=5 os_prio=0 tid=0x00007f4a1c028000 nid=0x51a2 waiting for monitor entry [0x00007f49e83fe000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at com.example.billing.InvoiceService.lockAccount(InvoiceService.java:84)
        - waiting to lock <0x000000071a4c2190> (a com.example.billing.Account)
        - locked <0x000000071a4c2208> (a com.example.billing.Ledger)

Found one Java-level deadlock:
=============================
"http-nio-8080-exec-14":
  waiting to lock monitor 0x00007f4a04008100 (object 0x000000071a4c2190, a com.example.billing.Account),
  which is held by "http-nio-8080-exec-21"
```

## Veelvoorkomende fouten

- `jstack` of `jmap` uitvoeren als `root` op een proces dat als `appuser` draait, met als foutmelding `Unable to open socket file /proc/<pid>/root/tmp/.java_pid...`. Gebruik altijd `sudo -u <appuser>`.
- Een heap dump wegschrijven naar `/tmp` terwijl `/tmp` een kleine `tmpfs`-partitie in RAM is; de server loopt direct vol en crasht. Schrijf dumps naar een schijfpartitie met minimaal `1,5 * Xmx` vrije ruimte.
- Alleen een JRE (zonder JDK-tools) in een container hebben geïnstalleerd waardoor `jstack` en `jmap` ontbreken; als noodoplossing kun je `kill -3 <pid>` sturen zodat de JVM een thread dump naar `stdout` schrijft.
- Een `.hprof`-dump op de server laten staan na analyse; heap dumps bevatten vaak sessietokens, wachtwoorden of persoonsgegevens uit het geheugen.

## Controle achteraf

- Controleer dat de thread dumps niet leeg zijn en zoek met `grep -c "java.lang.Thread.State" /tmp/threaddump-1.txt` en `grep -i "deadlock" /tmp/threaddump-*.txt` naar blokkades.
- Open de `.hprof`-dump offline op een werkstation met Eclipse Memory Analyzer (MAT) of VisualVM om de grootste *Dominator Tree*-objecten vast te stellen.
- Verwijder de tijdelijke dumpbestanden veilig (`rm -f /var/tmp/heapdump-*.hprof /tmp/threaddump-*.txt`) zodra het incidentonderzoek is afgerond.

---
id: appdb-dotnet-diagnostics-counters-dump
title: .NET-applicaties in productie onderzoeken met dotnet-counters, dotnet-trace en dotnet-dump
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je live prestatiemetrieken, CPU-profielen en crashdumps van .NET-applicaties in productie verzamelt met de officiële .NET-diagnosetools.
kind: troubleshooting
platform: .NET / Linux / Windows
difficulty: gevorderd
tech: [.NET, dotnet-counters, dotnet-trace, dotnet-dump]
tags: [dotnet, aspnetcore, dotnet-counters, dotnet-trace, dotnet-dump, diagnostics, troubleshooting, gc, cpu, memory]
wp: [B1-K3-W2, B1-K3-W1]
related: [jvm-dotnet-applicatie-geheugen-troubleshooting, dotnet-java-runtime-installeren-controleren, applicatie-dotnet-kestrel-achter-iis-nginx]
status: practice
errorcodes: []
source: Microsoft .NET Diagnostics Documentation | https://learn.microsoft.com/en-us/dotnet/core/diagnostics/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij hoge CPU-belasting, trage ASP.NET Core-requests of stijgend geheugengebruik in productie heb je geen IDE-debugger beschikbaar. Met de lichtgewicht CLI-tools `dotnet-counters`, `dotnet-trace` en `dotnet-dump` onderzoek je een draaiend .NET-proces op Linux en Windows via de ingebouwde EventPipe-interface zonder de applicatie te herstarten.

## Werking en kernbegrippen

Elke moderne .NET-runtime (.NET 6, 8 en nieuwer) opent een lokale diagnostics-socket (op Linux in `/tmp/dotnet-diagnostic-<pid>-*-socket`). De drie diagnosetools koppelen hierop aan met minimale overhead:

| Tool | Functie | Wanneer inzetten |
| --- | --- | --- |
| `dotnet-counters` | Toont live metrieken (CPU, GC, ThreadPool, Kestrel) | Eerste triage bij traagheid of hoge belasting |
| `dotnet-trace` | Verzamelt EventPipe-traces (`.nettrace` / speedscope) | Opsporen van CPU-hotspots en trage async-aanroepen |
| `dotnet-dump` | Maakt en analyseert een geheugendump zonder debugger | Diagnose van geheugenlekken, deadlocks of crashes |

Belangrijke counters uit `System.Runtime` zijn `ThreadPool Queue Length` (oplopende wachtrij duidt op ThreadPool starvation door `.Result`/`.Wait()`), `% Time in GC since last GC` (boven 10-20 procent duidt op geheugendruk) en `GC Heap Size (MB)`.

## Configuratie en commando's

Installeer de tools eenmalig als globale .NET-tools (of download de losse single-file binaries in minimale containers zonder SDK).

```bash change
dotnet tool install --global dotnet-counters
dotnet tool install --global dotnet-trace
dotnet tool install --global dotnet-dump
export PATH="$PATH:$HOME/.dotnet/tools"
```

Zoek het PID van de .NET-applicatie en monitor live de belangrijkste runtime- en ASP.NET Core-counters.

```bash safe
# Actieve .NET-processen opvragen
dotnet-counters ps

# Live monitoring van runtime- en HTTP-metrieken
dotnet-counters monitor -p <pid> --counters System.Runtime,Microsoft.AspNetCore.Hosting
```

Verzamel bij een CPU-piek een korte trace van 30 seconden (in `speedscope`-formaat voor directe flamegraph-analyse) of maak een geheugendump bij een vermoed geheugenlek.

```bash change
# 30 seconden CPU-profiel opnemen
dotnet-trace collect -p <pid> --duration 00:00:30 --format Speedscope -o /var/tmp/api-cpu.nettrace

# Volledige geheugendump maken en direct interactief openen
dotnet-dump collect -p <pid> -o /var/tmp/api-mem.dmp
```

```bash safe
# In dotnet-dump analyze: top objecttypes op de managed heap bekijken
dotnet-dump analyze /var/tmp/api-mem.dmp -c "dumpheap -stat" -c "clrthreads" -c "exit"
```

## Voorbeeld

Onderstaande uitvoer van `dotnet-counters monitor` toont een duidelijk signaal van ThreadPool starvation en verhoogde GC-druk.

```text output
[System.Runtime]
    % Time in GC since last GC (%)                                 18.4
    Allocation Rate (B / 1 sec)                             42,815,200
    CPU Usage (%)                                                  87.2
    GC Heap Size (MB)                                            1,420
    ThreadPool Completed Work Item Count (Count / 1 sec)           145
    ThreadPool Queue Length                                         64
    ThreadPool Thread Count                                         32
[Microsoft.AspNetCore.Hosting]
    Current Requests                                                78
    Failed Requests                                                  4
    Request Rate (Count / 1 sec)                                   142
```

Een `ThreadPool Queue Length` van `64` samen met een stijgend aantal `Current Requests` wijst vaak op synchrone blokkades in asynchrone code (`Task.Result` of `.GetAwaiter().GetResult()`).

## Veelvoorkomende fouten

- De diagnosetools als een andere gebruiker draaien dan de applicatiegebruiker op Linux; de diagnostics-socket in `/tmp` is alleen leesbaar voor dezelfde UID (of `root`).
- Een container starten met `DOTNET_EnableDiagnostics=0` en later verbaasd zijn dat `dotnet-counters ps` geen processen toont; deze omgevingsvariabele schakelt de EventPipe-socket volledig uit.
- `dotnet-trace` minutenlang laten draaien onder hoge belasting zonder `--duration`, waardoor het `.nettrace`-bestand meerdere gigabytes groot wordt.
- Een dump analyseren met een versie van `dotnet-dump` die ouder is dan de doel-runtime, wat foutmeldingen geeft bij het laden van de DAC (Data Access Component).

## Controle achteraf

- Controleer met `dotnet-counters monitor` na een code- of configuratieaanpassing dat `ThreadPool Queue Length` rond `0` blijft en `% Time in GC` onder de 5 procent zakt.
- Verifieer dat verzamelde `.nettrace`- en `.dmp`-bestanden na overdracht van de productieserver zijn verwijderd om schijfruimte vrij te maken en datalekken te voorkomen.

---
id: appdb-go-applicatie-systemd-pprof
title: Go-services als statische binary uitrollen onder systemd en profilen met pprof
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je een Go-applicatie als losstaande statische binary onder systemd draait en CPU-, geheugen- en goroutine-problemen onderzoekt met pprof.
kind: procedure
platform: Linux / Go
difficulty: gemiddeld
tech: [Go, systemd, pprof, Linux]
tags: [golang, go, systemd, pprof, profiling, statische-binary, deployment, goroutines, cpu, linux]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-systemd-service-omgevingsbestanden-env, applicatie-graceful-shutdown-sigterm-containers, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: Go Documentation (net/http/pprof) | https://pkg.go.dev/net/http/pprof | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Go-applicaties compileren naar één zelfstandige binary zonder externe runtime-afhankelijkheden zoals een JVM of Python-venv. Door de binary met `CGO_ENABLED=0` te bouwen, strak beveiligd onder `systemd` uit te rollen en `net/http/pprof` uitsluitend op `127.0.0.1` bloot te stellen, combineer je eenvoudig beheer met diepgaande productie-diagnostics.

## Werking en kernbegrippen

Met `CGO_ENABLED=0` linkt de Go-compiler niet tegen `glibc` op de build-machine, zodat de binary probleemloos op elke Linux-distributie (inclusief minimale containers) draait. De Go-runtime schaalt automatisch goroutines over beschikbare CPU-cores (`GOMAXPROCS`) en biedt via het standaardpakket `net/http/pprof` realtime CPU-, heap-, mutex- en goroutine-profielen met verwaarloosbare overhead wanneer er niet actief geprofiled wordt.

| `pprof`-endpoint | Wat het meet | Gebruik in productie |
| --- | --- | --- |
| `/debug/pprof/profile?seconds=30` | CPU-sampling over 30 seconden | Opsporen van dure functies en JSON/regex-hotspots |
| `/debug/pprof/heap` | Huidige geheugenallocaties (`inuse_space` / `alloc_space`) | Analyseren van stijgend geheugengebruik en GC-druk |
| `/debug/pprof/goroutine?debug=1` | Aantal en stacktraces van alle actieve goroutines | Detecteren van goroutine-lekken (bijv. vergeten `context.Cancel`) |
| `/debug/pprof/block` | Wachttijd op channels en synchronisatie | Opsporen van channel- of lock-contention |

## Configuratie en commando's

Bouw een kleine, statische Linux-binary zonder debug-symbooltabel-overhead voor de server (`-s -w` verkleint de binary, maar behoudt de functienamen die `pprof` nodig heeft).

```bash change
# Statische Linux x86_64 binary bouwen
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /tmp/billing-svc ./cmd/billing-svc
sudo install -m 0755 -o root -g root /tmp/billing-svc /usr/local/bin/billing-svc
```

Start in de Go-applicatie een aparte, uitsluitend lokale HTTP-server voor `pprof` zodat deze nooit via de publieke API-poort bereikbaar is.

```go
// Fragment in cmd/billing-svc/main.go
import (
	"log"
	"net/http"
	_ "net/http/pprof"
)

func startPprofServer() {
	go func() {
		// Alleen luisteren op localhost, nooit op 0.0.0.0
		if err := http.ListenAndServe("127.0.0.1:6060", nil); err != nil {
			log.Printf("pprof server gestopt: %v", err)
		}
	}()
}
```

Rol de service uit met een geharde systemd-unit waarin geheugengebruik (`GOMEMLIMIT` sinds Go 1.19) en rechten strak zijn begrensd.

```ini change
# /etc/systemd/system/billing-svc.service
[Unit]
Description=Billing Go Service
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=billing
Group=billing
EnvironmentFile=/etc/billing-svc/env
Environment=GOMEMLIMIT=900MiB
ExecStart=/usr/local/bin/billing-svc
Restart=on-failure
RestartSec=3s
TimeoutStopSec=20s
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

Activeer de service en haal bij prestatieonderzoek direct een 30-seconden CPU-profiel of goroutine-overzicht op via `go tool pprof` of `curl`.

```bash change
sudo systemctl daemon-reload
sudo systemctl enable --now billing-svc.service
```

```bash safe
# Aantal actieve goroutines snel bekijken
curl -s "http://127.0.0.1:6060/debug/pprof/goroutine?debug=1" | head -n 20

# Top functies uit een 30-seconden CPU-profiel weergeven
go tool pprof -top "http://127.0.0.1:6060/debug/pprof/profile?seconds=30"
```

## Voorbeeld

De tekstuitvoer van `go tool pprof -top` laat direct zien welke functies de meeste CPU-tijd (`flat` en `cum`) verbruiken.

```text output
Type: cpu
Time: Dec 9, 2026 at 11:40am (CET)
Duration: 30.02s, Total samples = 14.80s (49.30%)
Showing nodes accounting for 11.42s, 77.16% of 14.80s total
      flat  flat%   sum%        cum   cum%
     4.12s 27.84% 27.84%      4.12s 27.84%  encoding/json.(*decodeState).scanWhile
     2.85s 19.26% 47.09%      6.97s 47.09%  encoding/json.(*decodeState).object
     2.40s 16.22% 63.31%      2.40s 16.22%  crypto/sha256.blockAVX2
     2.05s 13.85% 77.16%      2.05s 13.85%  runtime.mallocgc
```

## Veelvoorkomende fouten

- `_ "net/http/pprof"` importeren terwijl de applicatie `http.DefaultServeMux` gebruikt op de publieke poort `0.0.0.0:8080`; hierdoor zijn `/debug/pprof`-endpoints publiek toegankelijk en kunnen aanvallers interne geheugendata of CPU-DoS-profielen opvragen.
- Vergeten een `context.WithTimeout` of `resp.Body.Close()` te gebruiken bij uitgaande HTTP-requests, wat leidt tot duizenden hangende goroutines en een langzaam groeiend geheugenlek.
- `GOMEMLIMIT` niet instellen op een server of container met harde RAM-limiet, waardoor Go bij allocatiepieken boven de cgroup-limiet uitkomt voordat de GC ingrijpt.
- De binary overschrijven met `cp` terwijl de service draait (`Text file busy`); gebruik `install` of een atomaire `mv` gevolgd door `systemctl restart`.

## Controle achteraf

- Verifieer met `ss -tlnp | grep 6060` dat de `pprof`-poort uitsluitend op `127.0.0.1:6060` luistert en niet op `0.0.0.0`.
- Controleer met `systemctl status billing-svc` en `journalctl -u billing-svc -n 30` dat de service schoon start en zonder fouten draait.
- Bevestig met `ldd /usr/local/bin/billing-svc` dat de uitvoer `not a dynamic executable` meldt (volledig statisch gelinkt).

---
id: appdb-php-opcache-jit-prestaties
title: PHP OPcache configureren en monitoren voor hogere snelheid onder PHP-FPM
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je PHP OPcache en optioneel JIT afstemt onder PHP-FPM om herhaalde scriptcompilatie te voorkomen en laadtijden sterk te verlagen.
kind: procedure
platform: Linux / PHP
difficulty: gemiddeld
tech: [PHP, OPcache, PHP-FPM, JIT]
tags: [php, opcache, jit, php-fpm, bytecode, caching, tuning, prestaties, webserver, linux]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-php-fpm-pool-tuning-pm-max-children, nginx-apache-php-fpm-wsgi-applicatieservers, webapplicatie-deployment-php-node-python-concept]
status: practice
errorcodes: []
source: PHP Manual (OPcache) | https://www.php.net/manual/en/book.opcache.php | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder OPcache leest, parst en compileert PHP bij elke HTTP-aanvraag alle `.php`-bestanden opnieuw naar bytecode. Met een goed gedimensioneerde OPcache onder PHP-FPM blijven gecompileerde scripts in gedeeld geheugen staan, waardoor CPU-gebruik en responstijden van WordPress-, Laravel- of Symfony-applicaties drastisch dalen.

## Werking en kernbegrippen

PHP-FPM deelt één OPcache-geheugensegment over alle worker-processen binnen dezelfde master-instantie. Wanneer het gereserveerde geheugen (`opcache.memory_consumption`) of het maximum aantal gecachete bestanden (`opcache.max_accelerated_files`) vol raakt, moet OPcache zichzelf resetten (*cache restart*), wat direct zichtbare prestatiedips veroorzaakt.

PHP 8 biedt daarnaast een Just-In-Time compiler (JIT) boven op OPcache (`opcache.jit=tracing`). Voor standaard I/O-gedreven webapplicaties geeft OPcache zelf verreweg de grootste winst; JIT helpt vooral bij CPU-intensieve berekeningen en vereist een aparte `opcache.jit_buffer_size`.

| OPcache-richtlijn | Productierichtwaarde | Effect |
| --- | --- | --- |
| `opcache.enable` | `1` | Schakelt OPcache in voor PHP-FPM |
| `opcache.memory_consumption` | `128` tot `256` (MB) | Gedeeld geheugen voor gecompileerde bytecode |
| `opcache.interned_strings_buffer` | `16` tot `32` (MB) | Gedeelde opslag voor herhaalde strings en klassenamen |
| `opcache.max_accelerated_files` | `10000` tot `20000` | Moet hoger zijn dan het totaal aantal `.php`-bestanden (incl. `vendor/`) |
| `opcache.validate_timestamps` | `0` (met deploy-reload) of `1` | `0` vermijdt schijf-`stat()` per request; vereist FPM-reload na deploy |
| `opcache.revalidate_freq` | `60` (bij `validate_timestamps=1`) | Controleert wijzigingen hooguit eens per 60 seconden |
| `opcache.jit_buffer_size` | `0` (standaard web) of `64M` | Geheugen voor JIT-machinecode; `0` schakelt JIT veilig uit |

## Configuratie en commando's

Tel eerst hoeveel PHP-bestanden de applicatie bevat (inclusief `vendor/`) zodat `opcache.max_accelerated_files` ruim voldoende is.

```bash safe
find /var/www/app -type f -name "*.php" | wc -l
```

Maak een eigen drop-in configuratiebestand aan voor PHP-FPM (voorbeeld voor PHP 8.3 op Debian/Ubuntu).

```ini change
; /etc/php/8.3/fpm/conf.d/99-opcache-prod.ini
opcache.enable=1
opcache.enable_cli=0
opcache.memory_consumption=256
opcache.interned_strings_buffer=32
opcache.max_accelerated_files=20000
opcache.validate_timestamps=0
opcache.save_comments=1
opcache.jit=tracing
opcache.jit_buffer_size=0
```

Test de configuratie en herlaad PHP-FPM zonder lopende verbindingen af te breken.

```bash change
sudo php-fpm8.3 -t
sudo systemctl reload php8.3-fpm
```

Inspecteer de actieve OPcache-instellingen via de FPM-configuratie of via een lokaal statusscript (nooit publiek op internet plaatsen) of `cachetool`.

```bash safe
# Controleer of de OPcache-extensie en configuratie geladen zijn
php-fpm8.3 -i | grep -E "opcache\.(enable|memory_consumption|max_accelerated_files|validate_timestamps|jit_buffer_size)"

# Met cachetool (indien geïnstalleerd) live FPM OPcache-status opvragen via de socket
cachetool opcache:status --fcgi=/run/php/php8.3-fpm.sock
```

## Voorbeeld

Een gezonde OPcache-status toont een hitrate boven 99 procent, ruim vrij geheugen en `0` restarts wegens vol geheugen (*OOM restarts*).

```text output
+----------------------+------------------+
| Name                 | Value            |
+----------------------+------------------+
| Enabled              | Yes              |
| Cache full           | No               |
| Restart pending      | No               |
| Memory used          | 114.62 MiB       |
| Memory free          | 141.38 MiB       |
| Wasted percentage    | 0.42%            |
| Num cached scripts   | 4812             |
| Hits                 | 1842910          |
| Misses               | 4815             |
| Oom restarts         | 0                |
| Hash restarts        | 0                |
| Opcache hit rate     | 99.74%           |
+----------------------+------------------+
```

## Veelvoorkomende fouten

- `opcache.validate_timestamps=0` aanzetten zonder `systemctl reload php8.3-fpm` in het deployment-script op te nemen; na een release blijft PHP dan oude code uit het geheugen uitvoeren.
- `opcache.save_comments=0` instellen bij Laravel, Symfony of Doctrine; deze frameworks gebruiken docblock-annotaties of attributen, waardoor de applicatie onverwacht stukloopt.
- `php -i` (CLI) gebruiken om de OPcache-instellingen van PHP-FPM te controleren; CLI gebruikt `/etc/php/8.3/cli/` en heeft standaard een andere configuratie dan `/etc/php/8.3/fpm/`.
- `opcache.max_accelerated_files` te laag laten staan (bijvoorbeeld 4000 bij een groot framework met 9000 bestanden in `vendor/`), waardoor `Hash restarts` oplopen en de hitrate inzakt.

## Controle achteraf

- Controleer dat `Oom restarts` en `Hash restarts` na enkele uren productiebelasting op `0` blijven staan.
- Bevestig dat `Opcache hit rate` boven de 99 procent ligt en `Memory free` voldoende marge overhoudt.
- Test een deployment-cyclus met `systemctl reload php8.3-fpm` en verifieer dat gewijzigde PHP-code direct zichtbaar wordt zonder foutmeldingen.

---
id: appdb-ruby-puma-rails-productiebeheer
title: Ruby on Rails-applicaties hosten en schalen met Puma workers en threads
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Puma als applicatieserver voor Ruby on Rails in productie configureert met workers, threads, preload_app en zero-downtime restarts.
kind: procedure
platform: Linux / Ruby
difficulty: gemiddeld
tech: [Ruby, Ruby on Rails, Puma, systemd]
tags: [ruby, rails, puma, workers, threads, concurrency, phased-restart, applicatieserver, tuning, productie]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-systemd-service-omgevingsbestanden-env, applicatie-graceful-shutdown-sigterm-containers, nginx-apache-php-fpm-wsgi-applicatieservers]
status: practice
errorcodes: []
source: Puma Documentation | https://github.com/puma/puma | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Puma is de standaard multithreaded applicatieserver voor Ruby on Rails. Door het aantal Puma-workers (processen) en threads per worker goed af te stemmen op CPU-cores, geheugen en de ActiveRecord database-connection-pool, behaal je hoge doorvoer zonder dat Ruby's Global VM Lock (GVL) of databaseconnecties een knelpunt vormen.

## Werking en kernbegrippen

Net als CPython heeft MRI Ruby een Global VM Lock (GVL): binnen één Ruby-proces voert slechts één thread tegelijk Ruby-code uit, terwijl andere threads tijdens database- of netwerk-I/O wel parallel kunnen wachten. Puma combineert daarom **clustered mode** (meerdere `workers` om alle CPU-cores te benutten) met **multithreading** (`threads` per worker om I/O-wachttijd op te vangen).

Met `preload_app!` laadt het masterproces Rails eenmalig in het geheugen voordat workers worden geforkt, wat dankzij Linux Copy-on-Write (CoW) geheugen bespaart. Let op: bij `preload_app!` moeten geopende database- en Redis-verbindingen vóór het forken worden gesloten en in elke worker opnieuw worden geopend.

| Instelling in `config/puma.rb` | Richtwaarde | Aandachtspunt |
| --- | --- | --- |
| `workers` (`WEB_CONCURRENCY`) | Aantal CPU-cores (bijv. `2` tot `4`) | Elke worker verbruikt een eigen hoeveelheid RAM (vaak 250-500 MB) |
| `threads` (`RAILS_MAX_THREADS`) | `3` tot `5` (min en max gelijk) | Te veel threads verhoogt GVL-contention en latente reactietijden |
| `pool` in `config/database.yml` | Minimaal gelijk aan `RAILS_MAX_THREADS` | Totaal DB-connecties = `workers * threads` |
| `preload_app!` | Aan (bij vaste restart) of uit (bij phased restart) | Niet compatibel met `phased-restart` (`SIGUSR1`) |
| `worker_timeout` | `60` (seconden) | Herstart vastgelopen workers die geen heartbeat meer sturen |

## Configuratie en commando's

Stel `config/puma.rb` in via omgevingsvariabelen zodat je per omgeving kunt schalen zonder codewijzigingen.

```ruby
# /srv/shop-rails/current/config/puma.rb
max_threads_count = ENV.fetch("RAILS_MAX_THREADS") { 5 }.to_i
min_threads_count = ENV.fetch("RAILS_MIN_THREADS") { max_threads_count }.to_i
threads min_threads_count, max_threads_count

workers ENV.fetch("WEB_CONCURRENCY") { 2 }.to_i
port ENV.fetch("PORT") { 3000 }
environment ENV.fetch("RAILS_ENV") { "production" }
worker_timeout 60

preload_app!

before_fork do
  ActiveRecord::Base.connection_pool.disconnect! if defined?(ActiveRecord)
end

on_worker_boot do
  ActiveRecord::Base.establish_connection if defined?(ActiveRecord)
end
```

Beheer Puma via een systemd-service en gebruik `pumactl` (of signalen) voor statuscontrole en nette herstarts.

```ini change
# /etc/systemd/system/shop-rails-puma.service
[Unit]
Description=Shop Rails Puma Application Server
After=network.target postgresql.service

[Service]
Type=simple
User=deploy
WorkingDirectory=/srv/shop-rails/current
EnvironmentFile=/etc/shop-rails/env
ExecStart=/srv/shop-rails/shared/bin/bundle exec puma -C /srv/shop-rails/current/config/puma.rb
ExecReload=/bin/kill -USR2 $MAINPID
Restart=always
RestartSec=3s
TimeoutStopSec=30s

[Install]
WantedBy=multi-user.target
```

Start de service en controleer de actieve workers en geheugenverdeling.

```bash change
sudo systemctl daemon-reload
sudo systemctl enable --now shop-rails-puma.service

# Graceful restart na een release
sudo systemctl reload shop-rails-puma.service
```

```bash safe
# Master en worker-processen inclusief RSS-geheugen bekijken
ps -eo pid,ppid,rss,pcpu,cmd --sort=-rss | grep "[p]uma"
```

## Voorbeeld

In de Puma-log zie je tijdens het opstarten het aantal workers, de thread-range per worker en de geconfigureerde poort.

```text output
[31204] Puma starting in cluster mode...
[31204] * Puma version: 6.4.3 ("The Eagle of Durango")
[31204] * Ruby version: ruby 3.3.6 (2024-11-05 revision 75015d4c1f) [x86_64-linux]
[31204] *  Min threads: 5
[31204] *  Max threads: 5
[31204] *  Environment: production
[31204] *   Master PID: 31204
[31204] *      Workers: 4
[31204] *     Restarts: (✔) hot (✖) phased
[31204] * Preloading application
[31204] * Listening on http://127.0.0.1:3000
[31204] Use Ctrl-C to stop
[31204] - Worker 0 (PID: 31218) booted in 0.02s, phase: 0
[31204] - Worker 1 (PID: 31222) booted in 0.02s, phase: 0
[31204] - Worker 2 (PID: 31226) booted in 0.02s, phase: 0
[31204] - Worker 3 (PID: 31230) booted in 0.02s, phase: 0
```

## Veelvoorkomende fouten

- `RAILS_MAX_THREADS` verhogen naar 8 terwijl `pool` in `config/database.yml` op 5 blijft staan; dit veroorzaakt onder belasting `ActiveRecord::ConnectionTimeoutError`.
- `preload_app!` combineren met een phased restart (`SIGUSR1` of `pumactl phased-restart`); Puma staat phased restarts niet toe bij preloading (`(✖) phased`). Gebruik dan een hot restart (`SIGUSR2`) of schakel `preload_app!` uit.
- Database- of Redis-verbindingen niet sluiten in `before_fork`, waardoor workers dezelfde TCP-socket delen en onverklaarbare SSL- of protocolfouten met PostgreSQL optreden.
- `RAILS_MAX_THREADS` extreem hoog zetten (zoals 16 of 32); door de Ruby GVL stijgt de p95-latency sterk omdat threads elkaar verdringen om CPU-tijd.

## Controle achteraf

- Controleer met `ps` dat het verwachte aantal Puma-workers actief is en dat het totale geheugengebruik binnen de serverlimiet past.
- Controleer in PostgreSQL (`pg_stat_activity`) dat het aantal geopende applicatieconnecties overeenkomt met hooguit `workers * RAILS_MAX_THREADS`.
- Verifieer met `journalctl -u shop-rails-puma -n 50` dat een `systemctl reload` foutloos verloopt en geen actieve requests afbreekt.
