---
id: appdb-oss-wordpress-hardening-caching
title: WordPress in productie beheren met WP-CLI, Redis object cache en hardening
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je WordPress in productie veilig beheert met strikte bestandsrechten, WP-CLI voor updates, Redis object caching en basis-hardening.
kind: procedure
platform: Linux / PHP / MySQL
difficulty: gemiddeld
tech: [WordPress, WP-CLI, Redis, PHP-FPM]
tags: [wordpress, wp-cli, redis, object-cache, hardening, bestandsrechten, wp-config, php-fpm, applicatiebeheer]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-php-fpm-pool-tuning-pm-max-children, redis-basiscommando-persistentie-rdb-aof, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: WordPress Developer Resources | https://developer.wordpress.org/advanced-administration/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard WordPress-installatie is gericht op gebruiksgemak en laat bestandsbewerking via het dashboard, onbeperkte XML-RPC-verzoeken en herhaalde databasequery's toe. Met strikte bestandsrechten, WP-CLI-beheer, Redis object caching en gerichte `wp-config.php`-instellingen verlaag je de databasebelasting en het aanvalsoppervlak in productie.

## Werking en kernbegrippen

Bij elke paginavergaring voert WordPress tientallen query's uit op `wp_options` en metadata-tabellen. Een persistente object cache in Redis bewaart veelgebruikte PHP-objecten en queryresultaten in het werkgeheugen, waardoor MySQL of MariaDB merkbaar minder belast wordt. Beheer via WP-CLI voorkomt dat PHP-FPM schrijfrechten nodig heeft op core- en pluginbestanden.

| Onderdeel | Aanbevolen productie-instelling | Effect op veiligheid of prestaties |
| --- | --- | --- |
| Bestandsrechten | Mappen `750`, bestanden `640`, `wp-config.php` `600` | Voorkomt ongewenst lezen of overschrijven door andere gebruikers |
| Eigenaarschap | Deploy-gebruiker eigenaar, alleen `wp-content/uploads` schrijfbaar voor `www-data` | Beperkt schade bij een kwetsbare plugin of thema |
| `DISALLOW_FILE_EDIT` | `true` in `wp-config.php` | Schakelt thema- en plugin-editor in het dashboard uit |
| `WP_CACHE` + Redis | Redis object cache drop-in actief | Verlaagt databasequery's per request aanzienlijk |
| `DISABLE_WP_CRON` | `true` met systeem-cron | Voorkomt trage paginaladingen door pseudo-cron bij bezoekers |

## Configuratie en commando's

Stel eerst strakke bestandsrechten in zodat alleen de uploads-map schrijfbaar is voor de webservergebruiker.

```bash change
# Eigenaarschap en basisrechten instellen voor /var/www/wordpress
sudo chown -R wpdeploy:www-data /var/www/wordpress
sudo find /var/www/wordpress -type d -exec chmod 750 {} \;
sudo find /var/www/wordpress -type f -exec chmod 640 {} \;
sudo chmod 600 /var/www/wordpress/wp-config.php
sudo chown -R www-data:www-data /var/www/wordpress/wp-content/uploads
```

Voeg daarna de hardening- en Redis-constanten toe aan `wp-config.php` (boven de regel `/* That's all, stop editing! */`).

```php
define( 'DISALLOW_FILE_EDIT', true );
define( 'DISALLOW_FILE_MODS', true );
define( 'DISABLE_WP_CRON', true );
define( 'WP_CACHE', true );
define( 'WP_REDIS_HOST', '127.0.0.1' );
define( 'WP_REDIS_PORT', 6379 );
define( 'WP_REDIS_DATABASE', 0 );
define( 'WP_REDIS_PREFIX', 'wp_prod_' );
```

Voer updates, database-migraties en Redis-activering gecontroleerd uit met WP-CLI onder het deploy-account.

```bash change
# Core- en pluginupdates uitvoeren en Redis object cache activeren
cd /var/www/wordpress
wp core check-update
wp plugin list --update=available
wp redis enable
wp cache flush
```

Plan tot slot een systeem-cronjob die elke vijf minuten `wp-cron.php` via WP-CLI afhandelt.

```bash change
# Cronregel voor gebruiker www-data (crontab -u www-data -e)
*/5 * * * * /usr/local/bin/wp --path=/var/www/wordpress cron event run --due-now >/dev/null 2>&1
```

## Voorbeeld

Na het inschakelen van de Redis object cache toont `wp redis status` of de drop-in actief is en of de verbinding met Redis werkt.

```text output
Status: Connected
Client: PhpRedis (v6.0.2)
Drop-in: Valid
Disabled: No
Ping: 1
Errors: []
Redis Version: 7.2.5
Multisite: No
Key Prefix: wp_prod_
```

## Veelvoorkomende fouten

- `DISALLOW_FILE_MODS` op `true` zetten en vervolgens verbaasd zijn dat dashboard-updates verdwijnen; gebruik hiervoor voortaan WP-CLI in je onderhoudsvenster.
- De hele map `/var/www/wordpress` eigendom maken van `www-data` met rechten `777`, waardoor een lekke plugin direct core-bestanden kan aanpassen.
- Meerdere WordPress-sites op dezelfde Redis-instantie aansluiten zonder unieke `WP_REDIS_PREFIX` of eigen `WP_REDIS_DATABASE`, wat cache-vervuiling tussen sites veroorzaakt.
- `DISABLE_WP_CRON` inschakelen zonder systeem-cron aan te maken, waardoor geplande berichten en WooCommerce-acties blijven hangen.

## Controle achteraf

Controleer de integriteit van WordPress-corebestanden, de Redis-status en eventuele achterstallige cron-events met WP-CLI.

```bash safe
cd /var/www/wordpress
wp core verify-checksums
wp redis status
wp cron event list --fields=hook,next_run_relative
```

---
id: appdb-oss-nextcloud-beheer-occ-cron
title: Nextcloud beheren met het occ-commando, systeem-cron, Redis-locking en database-indexen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft dagelijks en preventief beheer van Nextcloud met het occ-commando, systeem-cron, Redis file locking en het bijwerken van ontbrekende database-indexen.
kind: procedure
platform: Linux / PHP / PostgreSQL
difficulty: gemiddeld
tech: [Nextcloud, occ, Redis, Cron]
tags: [nextcloud, occ, cron, redis, file-locking, database-indexen, maintenance-mode, memcache, applicatiebeheer]
wp: [P2-K1-W3, B1-K3-W1]
related: [redis-basiscommando-persistentie-rdb-aof, applicatie-php-fpm-pool-tuning-pm-max-children, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: Nextcloud Server Administration Manual | https://docs.nextcloud.com/server/latest/admin_manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder juist ingerichte achtergrondtaken, Redis file locking en up-to-date database-indexen wordt een Nextcloud-omgeving traag en ontstaan er vergrendelingsfouten bij gelijktijdige bestandssynchronisatie. Met `occ`, systeem-cron en Redis houd je Nextcloud stabiel en onderhoudbaar.

## Werking en kernbegrippen

Nextcloud gebruikt het CLI-hulpmiddel `occ` (OwnCloud Console) voor onderhoudstaken die via de webinterface te lang duren of timeouts geven. Door file locking uit de relationele database naar Redis te verplaatsen, voorkom je zware schrijfbelasting op de tabel `oc_file_locks`.

| Component | Aanbevolen configuratie | Doel in productie |
| --- | --- | --- |
| `occ` | Uitvoeren als webservergebruiker (`www-data`) | Voorkomt verkeerde bestandsrechten op cache en logs |
| Systeem-cron | `php -f /var/www/nextcloud/cron.php` elke 5 minuten | Betrouwbare achtergrondtaken zonder browserbezoekers |
| `memcache.local` | `\OC\Memcache\APCu` | Snelle lokale PHP-cache op dezelfde applicatieserver |
| `memcache.locking` | `\OC\Memcache\Redis` | Transactional file locking buiten PostgreSQL of MariaDB |
| `db:add-missing-indices` | Uitvoeren na elke major of minor upgrade | Voegt ontbrekende indexen toe zonder downtime bij upgrade |

## Configuratie en commando's

Configureer lokale cache (APCu) en Redis-locking in `/var/www/nextcloud/config/config.php`.

```php
  'memcache.local' => '\\OC\\Memcache\\APCu',
  'memcache.distributed' => '\\OC\\Memcache\\Redis',
  'memcache.locking' => '\\OC\\Memcache\\Redis',
  'redis' => [
    'host' => '/run/redis/redis-server.sock',
    'port' => 0,
    'dbindex' => 0,
    'timeout' => 1.5,
  ],
  'maintenance_window_start' => 1,
```

Schakel de achtergrondtaken over op systeem-cron en voeg na een update ontbrekende database-indexen en primaire sleutels toe via `occ`.

```bash change
# Cronmodus instellen en database-onderhoud uitvoeren als www-data
sudo -u www-data php /var/www/nextcloud/occ background:cron
sudo -u www-data php /var/www/nextcloud/occ maintenance:mode --on
sudo -u www-data php /var/www/nextcloud/occ db:add-missing-indices
sudo -u www-data php /var/www/nextcloud/occ db:add-missing-primary-keys
sudo -u www-data php /var/www/nextcloud/occ maintenance:repair --include-expensive
sudo -u www-data php /var/www/nextcloud/occ maintenance:mode --off
```

Voeg de periodieke cronjob toe voor gebruiker `www-data` met expliciete geheugenlimiet en APCu CLI-ondersteuning.

```bash change
# Crontab voor www-data (sudo crontab -u www-data -e)
*/5 * * * * php -d memory_limit=512M --define apc.enable_cli=1 -f /var/www/nextcloud/cron.php
```

## Voorbeeld

Wanneer je `occ status` en `occ db:add-missing-indices` uitvoert na een upgrade, rapporteert Nextcloud de status en de toegevoegde indexen.

```text output
  - installed: true
  - version: 30.0.4.1
  - versionstring: 30.0.4
  - edition:
  - maintenance: false
  - needsDbUpgrade: false
Checking indices of the share table.
Adding additional parent index to the share table, this can take some time...
Share table updated successfully.
Done.
```

## Veelvoorkomende fouten

- `occ` uitvoeren als `root` in plaats van `www-data`, waardoor `nextcloud.log` of cachebestanden eigendom van `root` worden en de webapplicatie foutmeldingen geeft.
- `apc.enable_cli=1` vergeten in PHP-CLI of de cronregel, waardoor `cron.php` faalt zodra `memcache.local` op APCu staat.
- De Redis-socket gebruiken zonder dat `www-data` lid is van de groep `redis`, wat direct leidt tot `RedisException: Permission denied`.
- Na een upgrade vergeten `occ db:add-missing-indices` te draaien, waardoor de waarschuwing in het beheeroverzicht blijft staan en bestandsmappen langzaam openen.

## Controle achteraf

Verifieer de installatiestatus, de laatste cron-uitvoering en eventuele openstaande integriteitscontroles via `occ`.

```bash safe
sudo -u www-data php /var/www/nextcloud/occ status
sudo -u www-data php /var/www/nextcloud/occ config:app:get core lastcron
sudo -u www-data php /var/www/nextcloud/occ security:certificates
```

---
id: appdb-oss-gitlab-selfhosted-backup-upgrade
title: Self-hosted GitLab onderhouden met gitlab-ctl, volledige back-ups en veilige upgradepaden
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je een Omnibus GitLab-installatie beheert met gitlab-ctl, consistente back-ups inclusief secrets maakt en upgrades via verplichte tussenstappen uitvoert.
kind: procedure
platform: Linux / GitLab Omnibus
difficulty: gevorderd
tech: [GitLab, gitlab-ctl, gitlab-backup, PostgreSQL]
tags: [gitlab, omnibus, gitlab-ctl, gitlab-backup, gitlab-secrets, upgrade-path, postgresql, back-up, applicatiebeheer]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-software-upgrade-checklist-terugval, applicatie-update-rollback-procedure, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: GitLab Self-Managed Documentation | https://docs.gitlab.com/ee/administration/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een self-hosted GitLab Omnibus-server combineert tientallen services zoals Puma, Sidekiq, Gitaly, PostgreSQL en Redis. Zonder een consistente back-up inclusief `gitlab-secrets.json` en zonder het officiële upgradepad te volgen, loop je bij een upgrade of herstelactie direct risico op onbruikbare CI/CD-variabelen of kapotte databasemigraties.

## Werking en kernbegrippen

De standaardopdracht `gitlab-backup create` maakt een archief van de PostgreSQL-database, Git-repositories, uploads en container registry-data, maar slaat uit veiligheidsoverwegingen bewust geen configuratie- en encryptiesleutels op. Daarnaast vereist GitLab dat je bij grotere versiesprongen langs zogeheten required stops (verplichte tussenversies) upgrade zodat batched background migrations volledig kunnen afronden.

| Onderdeel | Locatie of commando | Waarom essentieel |
| --- | --- | --- |
| Applicatie- en databaack-up | `/var/opt/gitlab/backups/` via `gitlab-backup create` | Bevat database-dump, Git-repositories en uploads |
| Encryptiesleutels | `/etc/gitlab/gitlab-secrets.json` | Nodig om 2FA-geheimen, runner-tokens en CI-variabelen te ontsleutelen |
| Hoofdconfiguratie | `/etc/gitlab/gitlab.rb` | Bevat URL, SMTP, LDAP/OIDC en TLS-instellingen |
| Servicebeheer | `gitlab-ctl status` en `gitlab-ctl reconfigure` | Past wijzigingen uit `gitlab.rb` gecontroleerd toe |
| Achtergrondmigraties | `gitlab-rake gitlab:background_migrations:status` | Moeten 100 procent voltooid zijn voor de volgende tussenversie |

## Configuratie en commando's

Controleer vooraf de gezondheid van alle services en of alle achtergrondmigraties zijn afgerond.

```bash safe
# Service- en migratiestatus controleren voor onderhoud
sudo gitlab-ctl status
sudo gitlab-rake gitlab:check SANITIZE=true
sudo gitlab-rake gitlab:background_migrations:status
```

Maak daarna een volledige back-up van zowel de data als de configuratie- en geheimenbestanden op een externe locatie.

```bash change
# Data-back-up maken en configuratie/secrets apart veiligstellen
sudo gitlab-backup create STRATEGY=copy CRON=1
sudo gitlab-ctl backup-etc --backup-path /mnt/backup/gitlab-etc
```

Voer een upgrade op Debian of Ubuntu altijd uit naar de eerstvolgende verplichte tussenversie in het officiële GitLab-upgradepad, nooit direct meerdere major versies vooruit.

```bash change
# Voorbeeld van een gecontroleerde upgrade naar een specifieke versie
sudo apt-get update
sudo apt-get install gitlab-ce=17.5.5-ce.0
sudo gitlab-ctl reconfigure
sudo gitlab-ctl restart
```

## Voorbeeld

Tijdens het controleren van achtergrondmigraties zie je of alle taken op `finished` staan voordat je door mag naar de volgende release.

```text output
| job_class_name                               | status   | progress |
| -------------------------------------------- | -------- | -------- |
| BackfillProjectNamespaceDetails              | finished | 100.00%  |
| BackfillMergeRequestDiffsProjectId           | finished | 100.00%  |
| DeleteOrphanedCiRunnerMachineRecords         | finished | 100.00%  |
```

## Veelvoorkomende fouten

- Alleen `gitlab-backup create` bewaren en `/etc/gitlab/gitlab-secrets.json` vergeten, waardoor na een restore alle CI/CD-variabelen, 2FA-instellingen en webhooks niet meer ontsleuteld kunnen worden.
- Direct van bijvoorbeeld versie 16.3 naar 17.8 springen zonder de required stops te installeren, wat leidt tot mislukte `db:migrate`-fouten.
- `gitlab-backup create` zonder `STRATEGY=copy` gebruiken op een drukke server, waardoor `tar` faalt met `file changed as we read it`.
- Een back-up proberen terug te zetten op een nieuwere GitLab-versie; een GitLab-back-up mag uitsluitend op exact dezelfde versie en editie worden teruggezet.

## Controle achteraf

Controleer na de upgrade of alle services draaien, de juiste versie actief is en er geen fouten in de applicatiecheck verschijnen.

```bash safe
sudo gitlab-ctl status
sudo gitlab-rake gitlab:env:info
sudo gitlab-rake gitlab:check SANITIZE=true
```

---
id: appdb-oss-grafana-prometheus-datasources
title: Grafana provisionen met YAML-datasources, dashboards en RBAC-mappen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Grafana reproduceerbaar inricht met YAML-provisioning voor Prometheus-datasources, versiebeheerde dashboards en mapgebaseerde RBAC-rechten.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Grafana, Prometheus, YAML, RBAC]
tags: [grafana, prometheus, provisioning, yaml, dashboards, datasources, rbac, monitoring, docker]
wp: [P2-K1-W1, P2-K1-W3]
related: [docker-compose-applicatiestack, api-health-check-monitoring-endpoint, appdb-oss-uptime-kuma-statuspagina]
status: practice
errorcodes: []
source: Grafana Provisioning Documentation | https://grafana.com/docs/grafana/latest/administration/provisioning/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig klikken om datasources en dashboards in Grafana aan te maken maakt je monitoringomgeving kwetsbaar voor configuratiedrift en fouten bij herinstallatie. Met YAML-provisioning leg je datasources, dashboardmappen en basisrechten vast als code in Git.

## Werking en kernbegrippen

Bij het starten leest Grafana automatisch YAML-bestanden uit `/etc/grafana/provisioning/` (in Docker doorgaans gemount als read-only volume). Provisioned datasources en dashboards kunnen worden vergrendeld tegen handmatige wijzigingen via de UI (`editable: false`), terwijl mappen gebruikt worden om teams gescheiden lees- of schrijfrechten (RBAC) te geven.

| Provisioning-onderdeel | Standaardpad in Grafana | Functie |
| --- | --- | --- |
| Datasources | `/etc/grafana/provisioning/datasources/*.yaml` | Koppelt Prometheus, Loki of PostgreSQL automatisch |
| Dashboard-providers | `/etc/grafana/provisioning/dashboards/*.yaml` | Wijst mappen met JSON-dashboards toe aan UI-mappen |
| JSON-dashboards | `/var/lib/grafana/dashboards/<team>/*.json` | Versiebeheerde dashboarddefinities |
| Mappen en RBAC | `folder` + teampermissies | Scheidt beheer- en leesrechten per applicatieteam |
| `allowUiUpdates` | `false` in productie | Voorkomt dat handmatige UI-edits buiten Git om blijven bestaan |

## Configuratie en commando's

Definieer eerst een Prometheus-datasource met vaste UID zodat alle dashboards onafhankelijk van de omgeving naar dezelfde bron verwijzen.

```yaml
# /etc/grafana/provisioning/datasources/prometheus.yaml
apiVersion: 1

datasources:
  - name: Prometheus-Prod
    uid: prometheus-prod
    type: prometheus
    access: proxy
    url: http://prometheus:9090
    isDefault: true
    editable: false
    jsonData:
      httpMethod: POST
      timeInterval: 15s
```

Maak vervolgens een dashboard-provider aan die JSON-bestanden per teammap inleest en automatisch een bijbehorende map in Grafana aanmaakt.

```yaml
# /etc/grafana/provisioning/dashboards/providers.yaml
apiVersion: 1

providers:
  - name: 'Platform-Infrastructuur'
    orgId: 1
    folder: 'Infrastructuur'
    folderUid: 'infra-folder'
    type: file
    disableDeletion: true
    allowUiUpdates: false
    updateIntervalSeconds: 60
    options:
      path: /var/lib/grafana/dashboards/infra
      foldersFromFilesStructure: false
```

Mount de provisioning-bestanden read-only in Docker Compose en beperk anonieme toegang via omgevingsvariabelen.

```yaml
services:
  grafana:
    image: grafana/grafana:11.3.0
    restart: unless-stopped
    environment:
      GF_SECURITY_ADMIN_USER: admin
      GF_SECURITY_ADMIN_PASSWORD: <sterk-beheerderswachtwoord>
      GF_USERS_ALLOW_SIGN_UP: "false"
      GF_AUTH_ANONYMOUS_ENABLED: "false"
    volumes:
      - grafana_data:/var/lib/grafana
      - ./provisioning:/etc/grafana/provisioning:ro
      - ./dashboards:/var/lib/grafana/dashboards:ro
```

## Voorbeeld

Na het starten van Grafana bevestigen de logs dat de YAML-datasource en dashboard-provider zonder fouten zijn ingelezen.

```text output
logger=provisioning.datasources t=2026-12-09T09:10:12.411Z level=info msg="inserting datasource from configuration" name=Prometheus-Prod uid=prometheus-prod
logger=provisioning.dashboard t=2026-12-09T09:10:12.488Z level=info msg="starting to provision dashboards"
logger=provisioning.dashboard t=2026-12-09T09:10:12.603Z level=info msg="finished to provision dashboards"
```

## Veelvoorkomende fouten

- Geen vaste `uid` opgeven bij de Prometheus-datasource, waardoor geïmporteerde JSON-dashboards na een herinstallatie de fout `Datasource not found` tonen.
- `GF_SECURITY_ADMIN_PASSWORD` als hardcoded waarde in een publieke Git-repository plaatsen in plaats van via een `.env`-bestand of secret manager.
- Provisioned dashboards in een map plaatsen zonder leesrechten voor de rol `Viewer` of het juiste team, waardoor ontwikkelaars een lege map zien.
- Een verouderd YAML-bestand verwijderen zonder een `deleteDatasources`-blok toe te voegen, waardoor oude datasources in de Grafana-database blijven hangen.

## Controle achteraf

Controleer de status van Grafana, de geprovisionde datasources en de toegankelijkheid via de HTTP-API.

```bash safe
curl -s http://127.0.0.1:3000/api/health
curl -s -u admin:<sterk-beheerderswachtwoord> http://127.0.0.1:3000/api/datasources | jq '.[].name'
docker compose logs --tail=50 grafana | grep provisioning
```

---
id: appdb-oss-keycloak-backup-realm-export
title: Keycloak realms, clients en gebruikers exporteren, back-uppen en veilig upgraden
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe je Keycloak-configuratie en database consistent back-upt met kc.sh export en pg_dump, en hoe je veilig een versie-upgrade uitvoert.
kind: procedure
platform: Linux / Docker / PostgreSQL
difficulty: gevorderd
tech: [Keycloak, kc.sh, PostgreSQL, OIDC]
tags: [keycloak, realm-export, kc.sh, postgresql, pg_dump, back-up, upgrade, oidc, sso, iam]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-software-upgrade-checklist-terugval, applicatie-update-rollback-procedure, appdb-oss-bookstack-wiki-kennisbank-beheer]
status: practice
errorcodes: []
source: Keycloak Server Administration Guide | https://www.keycloak.org/server/importExport | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Keycloak fungeert als centrale identiteitsprovider (SSO) voor gekoppelde bedrijfsapplicaties. Een mislukte upgrade of foutieve realm-wijziging blokkeert aanmeldingen in het hele landschap. Met een combinatie van databaseback-ups (`pg_dump`) en JSON-realm-exports (`kc.sh export`) borg je zowel snel herstel als leesbare configuratieback-ups.

## Werking en kernbegrippen

Een `pg_dump` van de Keycloak-database is de primaire, volledige back-up voor productieherstel inclusief wachtwoordhashes, actieve consents en events. De opdracht `kc.sh export` levert daarnaast een JSON-export op die geschikt is voor versiebeheer, audits of het overzetten van een realm (clients, rollen, authenticatieflows) naar een testomgeving.

| Back-upmethode | Wat wordt opgeslagen | Beperking of aandachtspunt |
| --- | --- | --- |
| `pg_dump` (custom format) | Volledige database inclusief hashes, sessies en keys | Gebonden aan dezelfde Keycloak-versie bij restore |
| `kc.sh export --users skip` | Realm-instellingen, clients, rollen en flows zonder gebruikers | Ideaal voor Git en DTAP-overdracht |
| `kc.sh export --users different_files` | Realm en gebruikers verspreid over kleinere JSON-bestanden | Voorkomt geheugenproblemen bij duizenden gebruikers |
| Export tijdens draaiende instantie | Niet ondersteund op dezelfde poort/database-lock | Voer export bij voorkeur uit tijdens onderhoud of tegen een kopie |

## Configuratie en commando's

Maak voorafgaand aan elke upgrade altijd eerst een volledige PostgreSQL-back-up in custom format.

```bash change
# Volledige PostgreSQL-back-up van de Keycloak-database
pg_dump -h 127.0.0.1 -U keycloak_backup -d keycloak -Fc -f /mnt/backup/keycloak-$(date +%F).dump
```

Exporteer vervolgens een specifieke realm naar een map zonder gebruikersdata voor configuratiebeheer, of met gebruikers in aparte bestanden voor migraties.

```bash change
# Realm-export uitvoeren via een tijdelijke Keycloak-container tegen dezelfde configuratie
docker compose stop keycloak
docker compose run --rm \
  -v /mnt/backup/kc-export:/opt/keycloak/data/export \
  keycloak export \
  --dir /opt/keycloak/data/export \
  --realm bedrijfs-sso \
  --users different_files \
  --users-per-file 500
```

Voer een upgrade uit door de image-tag in `compose.yaml` stap voor stap (per major release) op te hogen en de automatische Liquibase-databasemigratie in de logs te volgen.

```bash change
# Nieuwe Keycloak-versie starten en migratielogs volgen
docker compose pull keycloak
docker compose up -d keycloak
docker compose logs -f keycloak
```

## Voorbeeld

Een geslaagde `kc.sh export` schrijft de realm-definitie en gebruikersbestanden weg en sluit af met een bevestiging.

```text output
2026-12-09 20:05:11,204 INFO  [org.keycloak.exportimport.dir.DirExportProvider] (main) Exporting realm 'bedrijfs-sso' into directory /opt/keycloak/data/export
2026-12-09 20:05:13,891 INFO  [org.keycloak.services] (main) KC-SERVICES0033: Full model export requested
2026-12-09 20:05:14,412 INFO  [org.keycloak.exportimport.ExportImportManager] (main) Export finished successfully
```

## Veelvoorkomende fouten

- Vertrouwen op alleen de exportknop in de Keycloak Admin Console; die slaat standaard geen gebruikers en geen client secrets op.
- `kc.sh export` met `--users same_file` uitvoeren op een realm met tienduizenden gebruikers, wat leidt tot een `OutOfMemoryError` in de JVM.
- De nieuwe Keycloak-container starten zonder voorafgaande `pg_dump`; als Liquibase de database al heeft gemigreerd kun je niet meer terug naar de vorige containerversie zonder database-restore.
- Geëxporteerde JSON-bestanden met client secrets onversleuteld op een gedeelde schijf of in Git laten staan.

## Controle achteraf

Controleer na het starten van Keycloak de health-endpoints, de OIDC discovery-URL en een testaanmelding met een niet-beheerderaccount.

```bash safe
curl -s http://127.0.0.1:9000/health/ready
curl -s https://sso.example.org/realms/bedrijfs-sso/.well-known/openid-configuration | jq '.issuer'
```

---
id: appdb-oss-harbor-private-container-registry
title: Harbor inrichten als eigen container registry met Trivy-scanning en retentieregels
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Harbor configureert als interne OCI container registry met TLS, automatische Trivy-kwetsbaarheidsscans, retentiebeleid en garbage collection.
kind: procedure
platform: Linux / Docker
difficulty: gevorderd
tech: [Harbor, Trivy, Docker, OCI Registry]
tags: [harbor, container-registry, trivy, vulnerability-scanning, retentie, garbage-collection, docker, oci, devsecops]
wp: [P2-K1-W1, P2-K1-W3]
related: [docker-compose-applicatiestack, applicatie-logs-onderhoud-updates, appdb-oss-gitlab-selfhosted-backup-upgrade]
status: practice
errorcodes: []
source: Harbor Documentation | https://goharbor.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door containerimages in een eigen Harbor-registry te hosten voorkom je afhankelijkheid van externe rate limits (zoals Docker Hub) en houd je controle over toegang en kwetsbaarheden. Met Trivy-scanning, tag-retentieregels en periodieke garbage collection blijft de registry zowel veilig als beheersbaar in schijfgebruik.

## Werking en kernbegrippen

Harbor bestaat uit een set containers (core, registry, jobservice, PostgreSQL, Redis en Trivy) die worden gegenereerd vanuit één centraal configuratiebestand `harbor.yml`. Verwijderde tags maken niet direct schijfruimte vrij: pas tijdens garbage collection ruimt Harbor niet-gerefereerde image-lagen (blobs) daadwerkelijk op.

| Onderdeel | Aanbevolen instelling | Doel |
| --- | --- | --- |
| `harbor.yml` | HTTPS met geldig certificaat + `trivy` ingeschakeld | Versleuteld image-verkeer en automatische CVE-scans |
| Projectinstelling `Scan on push` | Ingeschakeld per productieproject | Scant elk nieuw gepusht image direct met Trivy |
| Deployment security | `Prevent vulnerable images from running` vanaf `High` | Blokkeert pulls van images met kritieke CVE's |
| Tag Retention | Bijvoorbeeld laatste 10 tags per repository bewaren | Voorkomt onbeperkte groei door CI/CD-builds |
| Garbage Collection | Wekelijks ingepland buiten kantoortijden | Geeft schijfruimte van verwijderde blobs vrij |

## Configuratie en commando's

Pas `harbor.yml` aan met de eigen hostnaam, TLS-certificaten en een sterk beheerders- en databasewachtwoord.

```yaml
# Fragment uit harbor.yml
hostname: registry.example.internal

https:
  port: 443
  certificate: /etc/harbor/certs/registry.crt
  private_key: /etc/harbor/certs/registry.key

harbor_admin_password: <sterk-harbor-wachtwoord>

database:
  password: <sterk-db-wachtwoord>
  max_idle_conns: 100
  max_open_conns: 900

data_volume: /data/harbor

trivy:
  ignore_unfixed: false
  skip_update: false
  offline_scan: false
```

Installeer of herconfigureer Harbor met ingeschakelde Trivy-scanner via het officiële installatiescript.

```bash change
# Harbor uitrollen met Trivy-ondersteuning
cd /opt/harbor
sudo ./prepare --with-trivy
sudo ./install.sh --with-trivy
```

Test vervolgens het aanmelden, taggen en pushen van een image naar een aangemaakt project in Harbor.

```bash change
# Aanmelden met een robot-account en een testimage pushen
docker login registry.example.internal -u 'robot$ci-pipeline'
docker tag alpine:3.20 registry.example.internal/platform/alpine:3.20
docker push registry.example.internal/platform/alpine:3.20
```

## Voorbeeld

Na het starten controleer je via de Harbor API of alle onderliggende componenten, inclusief Trivy en de database, gezond zijn.

```text output
{
  "status": "healthy",
  "components": [
    {"name": "core", "status": "healthy"},
    {"name": "database", "status": "healthy"},
    {"name": "jobservice", "status": "healthy"},
    {"name": "portal", "status": "healthy"},
    {"name": "redis", "status": "healthy"},
    {"name": "registry", "status": "healthy"},
    {"name": "trivy", "status": "healthy"}
  ]
}
```

## Veelvoorkomende fouten

- Alleen tag-retentieregels instellen zonder garbage collection in te plannen, waardoor de schijf op `/data/harbor` alsnog volledig volloopt.
- Zelf-ondertekende certificaten gebruiken zonder het CA-certificaat op elke Docker-client te plaatsen onder `/etc/docker/certs.d/registry.example.internal/ca.crt`, wat `x509: certificate signed by unknown authority` geeft.
- Het persoonlijke admin-account in CI/CD-pipelines gebruiken in plaats van een projectgebonden robot-account met minimale push/pull-rechten.
- `harbor.yml` aanpassen zonder `./prepare` en `docker compose up -d` opnieuw uit te voeren, waardoor de wijziging niet actief wordt.

## Controle achteraf

Controleer de Harbor-gezondheidsstatus, de schijfruimte op het datavolume en of Trivy een eerste scanrapport heeft aangemaakt.

```bash safe
curl -s https://registry.example.internal/api/v2.0/health | jq .
df -h /data/harbor
docker compose -f /opt/harbor/docker-compose.yml ps
```

---
id: appdb-oss-matomo-privacy-analytics
title: Matomo web-analytics self-hosten met AVG-vriendelijke instellingen en cron-archivering
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Matomo on-premise inricht met IP-anonimisering, cookie-loze tracking, dataretentie en achtergrond-archivering via cron.
kind: procedure
platform: Linux / PHP / MariaDB
difficulty: gemiddeld
tech: [Matomo, MariaDB, Cron, PHP]
tags: [matomo, analytics, avg, privacy, cron, archivering, mariadb, php, self-hosted]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-php-fpm-pool-tuning-pm-max-children, applicatie-logs-onderhoud-updates, appdb-oss-wordpress-hardening-caching]
status: practice
errorcodes: []
source: Matomo On-Premise Documentation | https://matomo.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een self-hosted Matomo-instantie houd je bezoekersstatistieken in eigen beheer zonder gegevens te delen met externe advertentieplatformen. Door privacy-instellingen strak te configureren en rapportarchivering naar een systeem-cron te verplaatsen, voldoe je beter aan de AVG en blijft het dashboard snel bij groeiend verkeer.

## Werking en kernbegrippen

Standaard berekent Matomo rapporten op het moment dat een gebruiker het dashboard opent (browser-triggered archiving). Bij meer dan enkele honderden bezoeken per dag veroorzaakt dit PHP-timeouts en hoge MariaDB-belasting. Met `core:archive` via cron worden rapporten periodiek op de achtergrond voorberekend, terwijl ruwe bezoekerslogs na een gekozen termijn automatisch worden opgeschoond.

| Instelling | Aanbevolen waarde | Effect op privacy of prestaties |
| --- | --- | --- |
| IP-anonimisering | Minimaal 2 of 3 bytes maskeren | Beperkt herleidbaarheid van bezoekers onder de AVG |
| `disableCookies` | Ingeschakeld in trackingcode | Maakt cookie-loze meting mogelijk voor basisstatistieken |
| `enable_browser_archiving_triggering` | `0` in `config.ini.php` | Voorkomt zware berekeningen tijdens dashboardbezoek |
| Log-opschoning | Ruwe logs verwijderen na 180 dagen | Houdt database compact en beperkt bewaartermijn |
| `force_ssl` | `1` in `config.ini.php` | Dwingt HTTPS af voor dashboard en tracking-requests |

## Configuratie en commando's

Schakel browser-archivering uit en dwing HTTPS af in `/var/www/matomo/config/config.ini.php`.

```ini change
; Fragment in /var/www/matomo/config/config.ini.php
[General]
force_ssl = 1
enable_browser_archiving_triggering = 0
time_before_today_archive_considered_outdated = 900
trusted_hosts[] = "analytics.example.org"
```

Pas het JavaScript-trackingsnippet op de website aan voor privacyvriendelijke meting zonder trackingcookies.

```javascript
var _paq = window._paq = window._paq || [];
_paq.push(['disableCookies']);
_paq.push(['trackPageView']);
_paq.push(['enableLinkTracking']);
```

Configureer een uurlijkse cronjob voor gebruiker `www-data` om rapporten voor te berekenen en log de uitvoer naar een eigen logbestand.

```bash change
# Crontab voor www-data (sudo crontab -u www-data -e)
5 * * * * /usr/bin/php /var/www/matomo/console core:archive --url=https://analytics.example.org/ >> /var/log/matomo/archive.log 2>&1
```

Test de archivering direct eenmalig handmatig via de CLI om te verifiëren dat PHP-CLI genoeg geheugen heeft en de URL bereikbaar is.

```bash change
sudo -u www-data /usr/bin/php -d memory_limit=1024M /var/www/matomo/console core:archive --url=https://analytics.example.org/
```

## Voorbeeld

Een geslaagde `core:archive`-run toont per website hoeveel periodes zijn gearchiveerd en sluit af zonder fouten.

```text output
INFO [2026-12-09 10:05:01] ---------------------------
INFO [2026-12-09 10:05:01] INIT
INFO [2026-12-09 10:05:01] Running Matomo 5.1.2 as Super User
INFO [2026-12-09 10:05:02] Archived website id 1, period = day, 0 segments, Time elapsed: 0.482s
INFO [2026-12-09 10:05:03] Archived website id 1, period = week, 0 segments, Time elapsed: 0.311s
INFO [2026-12-09 10:05:03] Done archiving!
INFO [2026-12-09 10:05:03] Total API requests: 4
INFO [2026-12-09 10:05:03] Total time: 2.14 seconds
```

## Veelvoorkomende fouten

- `trusted_hosts[]` vergeten of verkeerd instellen achter een reverse proxy, waardoor zowel de webinterface als `core:archive` wordt geweigerd.
- De cronjob als `root` uitvoeren in plaats van `www-data`, waardoor bestanden in `tmp/cache` onleesbaar worden voor PHP-FPM.
- De ruwe bezoekerslogs nooit automatisch laten opschonen, waardoor de tabellen `matomo_log_visit` en `matomo_log_link_visit_action` uitgroeien tot tientallen gigabytes.
- Geolocation op basis van het volledige IP-adres ingeschakeld laten terwijl je beleidsmatig pas ná anonimisering wilt lokaliseren; stel in Matomo expliciet in dat anonimisering vóór verwerking plaatsvindt.

## Controle achteraf

Draai de ingebouwde systeemcheck van Matomo en controleer of het laatste archiveringslog geen foutmeldingen bevat.

```bash safe
sudo -u www-data /usr/bin/php /var/www/matomo/console diagnostics:run
tail -n 20 /var/log/matomo/archive.log
```

---
id: appdb-oss-bookstack-wiki-kennisbank-beheer
title: Interne documentatiewiki (BookStack) hosten, koppelen aan SSO en back-uppen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je een interne kennisbank met BookStack in Docker host, koppelt aan een OIDC-identiteitsprovider en consistent back-upt.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [BookStack, OIDC, MariaDB, Docker Compose]
tags: [bookstack, wiki, kennisbank, sso, oidc, keycloak, docker-compose, mariadb, back-up]
wp: [P2-K1-W1, B1-K3-W1]
related: [docker-compose-applicatiestack, appdb-oss-keycloak-backup-realm-export, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: BookStack Documentation | https://www.bookstackapp.com/docs/admin/oidc-auth/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een interne kennisbank zoals BookStack (of als alternatief Wiki.js) centraliseert runbooks, netwerkschema's en beheerprocedures. Door de wiki te koppelen aan OpenID Connect (OIDC) voor Single Sign-On en zowel de database als geüploade bijlagen geautomatiseerd te back-uppen, blijft documentatie veilig en herstelbaar bij een storing.

## Werking en kernbegrippen

BookStack slaat paginateksten, gebruikers en rechten op in MariaDB of MySQL, terwijl afbeeldingen, PDF-bijlagen en thema-aanpassingen op het bestandssysteem staan (`public/uploads` en `storage/uploads`). Een complete back-up omvat daarom altijd beide lagen plus de `APP_KEY` uit de configuratie.

| Onderdeel | Locatie of instelling | Functie |
| --- | --- | --- |
| Applicatieconfiguratie | Omgevingsvariabelen of `.env` | Bevat `APP_URL`, `APP_KEY`, database- en OIDC-gegevens |
| Database | MariaDB-container (`bookstack_db`) | Slaat boeken, hoofdstukken, pagina's en revisiehistorie op |
| Bestanden en media | Volume `/config/www/uploads` | Bevat screenshots, diagrammen en bijlagen |
| OIDC-koppeling | `AUTH_METHOD=oidc` | Centrale aanmelding via Keycloak, Entra ID of Authentik |
| Groepssynchronisatie | `OIDC_USER_TO_GROUPS=true` | Koppelt SSO-groepen automatisch aan BookStack-rollen |

## Configuratie en commando's

Richt BookStack en MariaDB in met een `compose.yaml`-bestand en koppel OIDC via omgevingsvariabelen.

```yaml
services:
  bookstack:
    image: lscr.io/linuxserver/bookstack:24.10.2
    restart: unless-stopped
    environment:
      PUID: 1000
      PGID: 1000
      TZ: Europe/Amsterdam
      APP_URL: https://wiki.example.internal
      APP_KEY: base64:<gegenereerde-app-key>
      DB_HOST: bookstack_db
      DB_PORT: 3306
      DB_DATABASE: bookstackapp
      DB_USERNAME: bookstack
      DB_PASSWORD: <sterk-db-wachtwoord>
      AUTH_METHOD: oidc
      AUTH_AUTO_INITIATE: "false"
      OIDC_NAME: Bedrijfs-SSO
      OIDC_DISPLAY_NAME_CLAIMS: name
      OIDC_CLIENT_ID: bookstack-wiki
      OIDC_CLIENT_SECRET: <oidc-client-secret>
      OIDC_ISSUER: https://sso.example.org/realms/bedrijfs-sso
      OIDC_ISSUER_DISCOVER: "true"
      OIDC_USER_TO_GROUPS: "true"
      OIDC_GROUPS_CLAIM: groups
    volumes:
      - /srv/bookstack/config:/config
    depends_on:
      - bookstack_db

  bookstack_db:
    image: mariadb:11.4
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: <sterk-root-wachtwoord>
      MYSQL_DATABASE: bookstackapp
      MYSQL_USER: bookstack
      MYSQL_PASSWORD: <sterk-db-wachtwoord>
    volumes:
      - /srv/bookstack/db:/var/lib/mysql
```

Maak een dagelijkse, consistente back-up van zowel de MariaDB-database als de uploads en configuratie.

```bash change
# Database en uploads veiligstellen naar /mnt/backup/bookstack
BACKUP_DIR="/mnt/backup/bookstack/$(date +%F)"
mkdir -p "$BACKUP_DIR"

docker compose exec -T bookstack_db mariadb-dump \
  --single-transaction -u bookstack -p'<sterk-db-wachtwoord>' bookstackapp \
  | gzip > "$BACKUP_DIR/bookstack-db.sql.gz"

tar -czf "$BACKUP_DIR/bookstack-uploads.tar.gz" -C /srv/bookstack/config www/uploads
```

## Voorbeeld

Na het uitvoeren van het back-upscript controleer je de grootte en geldigheid van het archief en de database-dump.

```text output
-rw-r----- 1 root root 1842910 Dec  9 02:15 /mnt/backup/bookstack/2026-12-09/bookstack-db.sql.gz
-rw-r----- 1 root root 42918442 Dec  9 02:15 /mnt/backup/bookstack/2026-12-09/bookstack-uploads.tar.gz
gzip: /mnt/backup/bookstack/2026-12-09/bookstack-db.sql.gz: OK
```

## Veelvoorkomende fouten

- `AUTH_AUTO_INITIATE=true` aanzetten voordat OIDC volledig is getest; bij een foutieve redirect-URI sluit je jezelf buiten de normale aanmeldpagina.
- De `APP_URL` later wijzigen (bijvoorbeeld van HTTP naar HTTPS) zonder de bestaande afbeeldingslinks in de database bij te werken met `php artisan bookstack:update-url`.
- Alleen de database back-uppen en `/config/www/uploads` vergeten, waardoor alle diagrammen en bijlagen na herstel ontbreken.
- De redirect-URI in de identiteitsprovider niet exact laten eindigen op `/oidc/callback`, wat een `invalid_redirect_uri`-fout geeft.

## Controle achteraf

Controleer de draaiende containers, de bereikbaarheid van de loginpagina en de geldigheid van de laatste back-upbestanden.

```bash safe
docker compose ps
curl -sI https://wiki.example.internal/login | head -n 5
gzip -t /mnt/backup/bookstack/$(date +%F)/bookstack-db.sql.gz && echo "DB-backup OK"
```

---
id: appdb-oss-uptime-kuma-statuspagina
title: Applicatie- en certificaatmonitoring met publieke statuspagina opzetten via Uptime Kuma
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Uptime Kuma in Docker inricht om HTTP-endpoints, poorten en TLS-certificaten te monitoren en een overzichtelijke statuspagina te publiceren.
kind: procedure
platform: Linux / Docker
difficulty: beginner
tech: [Uptime Kuma, Docker, TLS, Monitoring]
tags: [uptime-kuma, monitoring, statuspagina, tls-certificaat, beschikbaarheid, alerting, docker, healthcheck]
wp: [B1-K3-W1, B1-K3-W2]
related: [api-health-check-monitoring-endpoint, docker-compose-applicatiestack, appdb-oss-grafana-prometheus-datasources]
status: practice
errorcodes: []
source: Uptime Kuma Wiki | https://github.com/louislam/uptime-kuma/wiki | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een uitgevallen webapplicatie of een verlopen TLS-certificaat wil je ontdekken voordat gebruikers bellen. Met Uptime Kuma zet je snel lichtgewicht beschikbaarheidsmonitoring, certificaatwaarschuwingen en een publieke of interne statuspagina op.

## Werking en kernbegrippen

Uptime Kuma draait als één container met een ingebouwde SQLite-database onder `/app/data`. Het ondersteunt actieve controles (HTTP(S), keyword-check, TCP-poort, DNS, ping) én passieve push-monitoren waarmee cronjobs of back-upscripts een heartbeat kunnen sturen.

| Monitortype | Typische toepassing | Aanbevolen drempelwaarde |
| --- | --- | --- |
| `HTTP(s) - Keyword` | Controleren van `/health` of loginpagina op verwachte tekst | Interval `60s`, retries `2` |
| `Certificate Expiry Notification` | Waarschuwen voor bijna verlopen TLS-certificaten | Melding op `21`, `14` en `7` dagen vooraf |
| `TCP Port` | Bereikbaarheid van PostgreSQL, Redis of SMTP-poort testen | Interval `60s`, alleen intern netwerk |
| `Push` | Controleren of nachtelijke back-up of cronjob heeft gedraaid | Heartbeat-interval gelijk aan cron-interval plus marge |
| `Status Page` | Communicatie met eindgebruikers tijdens storingen of onderhoud | Alleen relevante publieke services tonen |

## Configuratie en commando's

Deploy Uptime Kuma op een eigen host of in een los netwerksegment (buiten het te monitoren applicatiecluster) via Docker Compose.

```yaml
services:
  uptime-kuma:
    image: louislam/uptime-kuma:1.23.15
    container_name: uptime-kuma
    restart: unless-stopped
    ports:
      - "127.0.0.1:3001:3001"
    volumes:
      - /srv/uptime-kuma/data:/app/data
    environment:
      TZ: Europe/Amsterdam
```

Start de container en maak een dagelijkse, veilige SQLite-back-up zonder databasecorruptie door de SQLite `.backup`-functie of een korte stop te gebruiken.

```bash change
# Uptime Kuma starten
docker compose up -d

# Consistente SQLite-back-up maken van kuma.db
sqlite3 /srv/uptime-kuma/data/kuma.db ".backup '/mnt/backup/uptime-kuma-$(date +%F).db'"
```

Gebruik voor geplande taken (zoals een nachtelijke back-up) de Push-monitor URL zodat een gemiste run automatisch een melding triggert.

```bash change
# Heartbeat versturen aan het einde van een back-upscript
curl -fsS -m 10 "https://status.example.org/api/push/<push-token>?status=up&msg=Backup-OK&ping="
```

## Voorbeeld

Wanneer je Uptime Kuma achter een reverse proxy (zoals Nginx) publiceert, controleer je of de WebSocket-upgrade en de publieke statuspagina correct reageren.

```text output
HTTP/2 200
content-type: text/html; charset=utf-8
server: nginx
x-frame-options: SAMEORIGIN
```

## Veelvoorkomende fouten

- Uptime Kuma op exact dezelfde server hosten als de enige applicatie die wordt gemonitord; als die server uitvalt krijg je geen melding en is ook de statuspagina onbereikbaar.
- Een reverse proxy configureren zonder WebSocket-headers (`Upgrade` en `Connection`), waardoor het Uptime Kuma-dashboard blijft hangen op een laadscherm.
- `retries` op `0` laten staan bij een interval van 20 seconden, wat bij een korte netwerkhik direct valse alarmen veroorzaakt.
- Interne hostnamen of management-URL's zichtbaar maken op een publieke statuspagina door een monitor direct te tonen zonder beschrijvende schuilnaam.

## Controle achteraf

Controleer of de container gezond is, of de SQLite-back-up leesbaar is en of een testnotificatie (bijvoorbeeld via e-mail, Teams of Webhook) daadwerkelijk aankomt.

```bash safe
docker compose ps
sqlite3 /mnt/backup/uptime-kuma-$(date +%F).db "PRAGMA integrity_check;"
curl -sI http://127.0.0.1:3001/status/publiek | head -n 5
```

---
id: appdb-oss-metabase-bi-read-replica
title: Metabase BI-tool veilig koppelen aan een read-only database-replica voor zelfbedieningsrapportages
category: applicaties-databases
subcategory: Databasebeheer
description: Beschrijft hoe je Metabase inricht met een eigen applicatiedatabase en veilig koppelt aan een PostgreSQL read-replica met een read-only rol en query-timeouts.
kind: procedure
platform: Linux / Docker / PostgreSQL
difficulty: gemiddeld
tech: [Metabase, PostgreSQL, Read Replica, Docker]
tags: [metabase, bi, rapportage, read-replica, postgresql, read-only, statement_timeout, least-privilege, docker]
wp: [P2-K1-W3, P2-K2-W1]
related: [database-read-replicas-rapportagebelasting, docker-compose-applicatiestack, applicatie-logs-onderhoud-updates]
status: practice
errorcodes: []
source: Metabase Documentation | https://www.metabase.com/docs/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer analisten en managers zelf rapportages bouwen op de primaire productiedatabase, kunnen zware `GROUP BY`- en `JOIN`-query's transacties van de hoofdapplicatie vertragen. Door Metabase te koppelen aan een PostgreSQL read-replica met een aparte read-only rol en strikte `statement_timeout`, bied je zelfbedienings-BI zonder productierisico.

## Werking en kernbegrippen

Metabase gebruikt twee gescheiden databaseverbindingen: een eigen **applicatiedatabase** (voor opgeslagen vragen, dashboards en gebruikersrechten — in productie PostgreSQL of MySQL in plaats van de standaard H2-database) en één of meer **databronnen** waarover rapportages draaien. Op de databron beperk je de Metabase-gebruiker tot uitsluitend `SELECT` op goedgekeurde schema's of views.

| Beveiligingslaag | Configuratie | Doel |
| --- | --- | --- |
| Eigen applicatiedatabase | `MB_DB_TYPE=postgres` | Voorkomt dataverlies en corruptie van standaard H2-bestand |
| Read-replica als bron | Verbinding naar replica-endpoint | Houdt zware leesbelasting weg bij de primaire OLTP-node |
| Read-only DB-rol | Alleen `USAGE` + `SELECT` op rapportageschema | Sluit wijzigingen en toegang tot gevoelige tabellen uit |
| `statement_timeout` | Bijvoorbeeld `60s` op rolniveau | Breekt weggelopen ad-hoc query's automatisch af |
| TLS-verbinding | `sslmode=verify-full` of `require` | Versleutelt rapportagedata tussen Metabase en database |

## Configuratie en commando's

Maak op de primaire PostgreSQL-server (zodat de rol meerepliceert naar de read-replica) een specifieke read-only gebruiker aan met een vaste query-timeout en toegang tot alleen het rapportageschema.

```sql admin
-- Read-only rapportagerol aanmaken (repliceert naar de read-replica)
CREATE ROLE metabase_ro LOGIN PASSWORD '<sterk-ro-wachtwoord>';

-- Limiet op maximale queryduur en standaard read-only transacties
ALTER ROLE metabase_ro SET statement_timeout = '60s';
ALTER ROLE metabase_ro SET default_transaction_read_only = on;

-- Minimale rechten op uitsluitend het schema 'reporting'
GRANT CONNECT ON DATABASE app_prod TO metabase_ro;
GRANT USAGE ON SCHEMA reporting TO metabase_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA reporting TO metabase_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA reporting
  GRANT SELECT ON TABLES TO metabase_ro;
```

Start Metabase via Docker Compose met een externe PostgreSQL-applicatiedatabase en een vaste encryptiesleutel (`MB_ENCRYPTION_SECRET_KEY`) voor opgeslagen databasegegevens.

```yaml
services:
  metabase:
    image: metabase/metabase:v0.51.4
    restart: unless-stopped
    ports:
      - "127.0.0.1:3000:3000"
    environment:
      MB_DB_TYPE: postgres
      MB_DB_DBNAME: metabase_app
      MB_DB_PORT: 5432
      MB_DB_USER: metabase_app_user
      MB_DB_PASS: <sterk-appdb-wachtwoord>
      MB_DB_HOST: metabase_db
      MB_ENCRYPTION_SECRET_KEY: <minimaal-16-tekens-geheime-sleutel>
      JAVA_OPTS: "-Xmx2g"
```

## Voorbeeld

Test vanaf de Metabase-host met `psql` of de rol `metabase_ro` op de read-replica wel rapportageviews mag lezen, maar geen schrijfacties of toegang tot gevoelige tabellen heeft.

```text output
ERROR:  cannot execute CREATE TABLE in a read-only transaction
ERROR:  permission denied for schema auth_private
 reporting_orders_monthly | 14820
```

## Veelvoorkomende fouten

- Metabase in productie laten draaien op de ingebouwde H2-database, waardoor bij een upgrade of crash alle dashboards en vragen verloren kunnen gaan.
- Het applicatie-account met schrijf- en superuserrechten hergebruiken in Metabase, waardoor een foutieve SQL-query in de native query-editor productiedata kan wijzigen of gevoelige persoonsgegevens kan inzien.
- Geen `statement_timeout` instellen op de rapportagerol, waardoor een enkele complexe join de read-replica langdurig overbelast of replicatievertraging (`max_standby_streaming_delay`) veroorzaakt.
- `MB_ENCRYPTION_SECRET_KEY` niet vastleggen in de back-up of secret manager, waardoor opgeslagen bronverbindingen na een herinstallatie niet meer ontsleuteld kunnen worden.

## Controle achteraf

Verifieer de rolinstellingen in PostgreSQL en controleer of het Metabase health-endpoint `ok` teruggeeft.

```sql safe
SELECT rolname, rolconfig
FROM pg_roles
WHERE rolname = 'metabase_ro';
```

```bash safe
curl -s http://127.0.0.1:3000/api/health
```
