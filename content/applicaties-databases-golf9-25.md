---
id: appdb-beheer-semver-versiebeheer-upgrades
title: Semantic Versioning (SemVer) en changelog-analyse voor veilige upgrades
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je met Semantic Versioning (SemVer) en gestructureerde changelog-analyse het risico en de impact van applicatie- en library-upgrades vooraf inschat.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [SemVer, npm, Composer, Git]
tags: [semver, semantic-versioning, changelog, upgrades, breaking-changes, versiebeheer, applicatiebeheer, lifecycle]
wp: [B1-K3-W1, P2-K1-W3]
related: [applicatie-software-upgrade-checklist-terugval, applicatie-afhankelijkheden-sbom-updates, appdb-beheer-feature-deprecation-end-of-life]
status: practice
errorcodes: []
source: Semantic Versioning 2.0.0 | https://semver.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Semantic Versioning (SemVer) en een systematische changelog-analyse schat je vooraf in of een applicatie- of bibliotheekupdate veilig kan worden uitgerold of dat code-, configuratie- en databasemigraties nodig zijn. Zo voorkom je onverwachte storingen in productie na een upgrade.

## Werking en kernbegrippen

Een SemVer-versienummer heeft de vorm `MAJOR.MINOR.PATCH` (bijvoorbeeld `4.12.3`), optioneel aangevuld met een pre-release label (`-rc.1`) of buildmetadata (`+20261201`). Elk cijfer geeft een contractuele belofte over achterwaartse compatibiliteit. Een `0.y.z`-versie betekent dat de publieke API nog niet stabiel is en dat elke minor-verhoging brekende wijzigingen kan bevatten.

| Versiedeel | Voorbeeld | Betekenis volgens SemVer | Typische upgrade-actie |
| --- | --- | --- | --- |
| `MAJOR` | `3.8.2 -> 4.0.0` | Incompatibele API- of gedragswijzigingen (breaking changes) | Volledige impactanalyse, testomgeving en migratieplan |
| `MINOR` | `3.8.2 -> 3.9.0` | Nieuwe functionaliteit, achterwaarts compatibel | Changelog en deprecations controleren, rooktest op T/A |
| `PATCH` | `3.8.2 -> 3.8.3` | Achterwaarts compatibele bugfixes en beveiligingspatches | Versneld testen en uitrollen na controle release notes |
| `Pre-release` | `4.0.0-beta.2` | Nog niet productierijp, kan nog wijzigen | Alleen inzetten op ontwikkel- of testomgeving |
| `^` / `~` range | `^2.4.0` / `~2.4.0` | Caret staat minor+patch toe; tilde alleen patch binnen `2.4.x` | Lockfile vastzetten zodat builds reproduceerbaar blijven |

Naast het versienummer is het `CHANGELOG.md` of de release notes-pagina onmisbaar. Let daarbij specifiek op secties met termen als `BREAKING`, `Removed`, `Deprecated`, `Security`, `Migration` en wijzigingen in minimale runtime- of databaseversies.

## Stappenplan en commando's

Inventariseer eerst welke pakketten verouderd zijn en welk type versie-sprong (patch, minor of major) beschikbaar is.

```bash safe
# Overzicht van verouderde pakketten in een Node.js-project
npm outdated

# Overzicht van directe afhankelijkheden in een PHP-project (Composer)
composer outdated --direct
```

Vergelijk voor een interne of open-source applicatie in Git de exacte wijzigingen tussen de huidige tag en de doeltag voordat je het wijzigingsverzoek opstelt.

```bash safe
# Haal tags op en toon alleen commits tussen huidige en nieuwe release
git fetch --tags
git log v3.8.2..v4.0.0 --oneline --no-merges

# Zoek gericht naar breaking changes en migraties in release notes of commits
git log v3.8.2..v4.0.0 --grep="BREAKING" -i --stat
```

Voer voor kleine updates eerst een droge test (dry-run) of lockfile-controle uit op een testbranch.

```bash change
# Controleer zonder directe installatie wat Composer zou aanpassen
composer update --dry-run

# Voer in npm alleen veilige patch/minor-updates uit binnen de lockfile-regels
npm update --dry-run
```

## Voorbeeld

Onderstaande uitvoer van `npm outdated` laat direct zien waar een veilige patch beschikbaar is en waar een major-sprong extra voorbereiding vereist.

```text output
Package          Current   Wanted   Latest  Location
express          4.19.2    4.21.1   5.0.1   node_modules/express
pg               8.11.5    8.13.1   8.13.1  node_modules/pg
dotenv           16.4.5    16.4.7   16.4.7  node_modules/dotenv
```

In dit voorbeeld kun je `dotenv` (`16.4.5 -> 16.4.7`) als laag-risico patch meenemen en `pg` (`8.11.5 -> 8.13.1`) als minor-update testen. Voor `express` (`4.19.2 -> 5.0.1`) is een aparte major-migratie nodig omdat de versie van `4` naar `5` springt.

## Veelvoorkomende fouten

- Blind vertrouwen op SemVer zonder de release notes te lezen: sommige leveranciers voeren per ongeluk brekende wijzigingen door in een minor- of patch-release.
- Lockfiles (`package-lock.json`, `composer.lock`) niet meenemen in versiebeheer, waardoor op productie andere subversies worden geïnstalleerd dan getest op acceptatie.
- Meerdere major-versies tegelijk overslaan (bijvoorbeeld van `2.x` naar `5.x`) in plaats van stap voor stap per major-versie te migreren.
- `0.x`-bibliotheken behandelen als stabiel, terwijl een sprong van `0.8.0` naar `0.9.0` vaak brekende API-wijzigingen bevat.

## Controle achteraf

Controleer na het doorvoeren van de upgrade op de test- en acceptatieomgeving of de geïnstalleerde versies exact overeenkomen met de lockfile en of alle geautomatiseerde tests slagen.

```bash safe
# Verifieer de exact geïnstalleerde versies op basis van de lockfile
npm ls --depth=0
composer show --direct
```

---
id: appdb-beheer-cve-advisories-applicatiepatching
title: CVE-advisories beoordelen, prioriteren en applicaties noodpatchen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe je kwetsbaarheidsmeldingen (CVE's) van applicaties en dependencies op context en risico beoordeelt en gestructureerd een noodpatch uitvoert.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [CVE, CVSS, Trivy, npm audit]
tags: [cve, cvss, kwetsbaarheden, patching, noodpatch, security-advisory, sbom, applicatiebeheer]
wp: [B1-K3-W1, B1-K3-W2]
related: [applicatie-afhankelijkheden-sbom-updates, applicatie-update-rollback-procedure, appdb-beheer-semver-versiebeheer-upgrades]
status: practice
errorcodes: []
source: FIRST CVSS v3.1 Specification | https://www.first.org/cvss/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kwetsbaarheidsmeldingen (CVE's) volgen elkaar snel op en niet elke melding met een hoge score vereist dezelfde reactietijd. Met een vaste beoordelings- en noodpatchprocedure prioriteer je echte risico's op basis van bereikbaarheid en impact, en rol je beveiligingsfixes gecontroleerd uit zonder de beschikbaarheid onnodig te schaden.

## Werking en kernbegrippen

Een CVE (Common Vulnerabilities and Exposures) identificeert een specifieke kwetsbaarheid, zoals `CVE-2026-12345`. De ernst wordt vaak uitgedrukt in een CVSS-basisscore (0,0 tot 10,0), maar voor applicatiebeheer is de combinatie met **exploitability** (bijvoorbeeld vermelding in CISA KEV), **netwerkblootstelling** (internet-facing of intern) en **bereikbaarheid in de code** (wordt de kwetsbare functie echt aangeroepen?) doorslaggevend.

| Prioriteit | CVSS / Context | Richtlijn reactietijd | Actie |
| --- | --- | --- | --- |
| Kritiek (Noodpatch) | 9.0–10.0 of actief misbruikt (KEV) op publieke dienst | Binnen 24 uur | Noodwijziging (Emergency Change), directe patch of WAF-mitigatie |
| Hoog | 7.0–8.9 op publieke dienst of met gevoelige data | Binnen 7 dagen | Versnelde release via OTAP-straat |
| Gemiddeld | 4.0–6.9 of alleen intern bereikbaar na authenticatie | Binnen 30 dagen | Meenemen in reguliere patchcyclus |
| Laag / Niet toepasbaar | < 4.0 of kwetsbaar codepad niet aanwezig/actief | Regulier onderhoud of gedocumenteerde uitzondering | Vastleggen in risicoregister met herbeoordelingsdatum |

Als een directe patch niet mogelijk is (bijvoorbeeld omdat de fix alleen in een nieuwe major-versie zit), pas je tijdelijke mitigerende maatregelen toe, zoals een WAF-regel, het uitschakelen van een kwetsbare module of extra netwerksegmentatie.

## Stappenplan en commando's

Scan eerst het project of de containerimage om alle actuele kwetsbaarheden met beschikbare fix-versies in beeld te krijgen.

```bash safe
# Scan een projectmap of lockfile op bekende CVE's met Trivy
trivy fs --severity HIGH,CRITICAL --ignore-unfixed /srv/apps/example-portal

# Scan een containerimage voordat deze naar productie gaat
trivy image --severity HIGH,CRITICAL registry.example.local/apps/portal:2.14.1

# Controleer Node.js-afhankelijkheden op security advisories
npm audit --omit=dev
```

Controleer of de kwetsbare library een directe of transitieve afhankelijkheid is, zodat je weet of je het hoofdpakket moet updaten of een override/resolution nodig hebt.

```bash safe
# Achterhaal via welk pakket een kwetsbare dependency wordt binnengehaald
npm explain axios
composer why symfony/http-foundation
```

Voer tijdens een noodpatch alleen de gerichte beveiligingsupdate door, zonder ongerelateerde feature-wijzigingen mee te nemen, en maak een snapshot of tag voor directe terugval.

```bash change
# Maak een aparte hotfix-branch vanaf de productietag
git checkout -b hotfix/cve-2026-12345 v2.14.1

# Werk specifiek het kwetsbare pakket bij naar de gepatchte versie
npm install axios@1.7.9 --save-exact

# Draai geautomatiseerde tests en herhaal de security-scan
npm test
npm audit --omit=dev
```

## Voorbeeld

De uitvoer van `trivy fs` laat per pakket zien welke versie is geïnstalleerd en vanaf welke versie de CVE is opgelost.

```text output
package-lock.json (npm)
=======================
Total: 2 (HIGH: 1, CRITICAL: 1)

┌─────────┬────────────────┬──────────┬───────────────────┬───────────────┐
│ Library │ Vulnerability  │ Severity │ Installed Version │ Fixed Version │
├─────────┼────────────────┼──────────┼───────────────────┼───────────────┤
│ axios   │ CVE-2026-12345 │ CRITICAL │ 1.7.2             │ 1.7.9         │
│ lodash  │ CVE-2025-98765 │ HIGH     │ 4.17.20           │ 4.17.21       │
└─────────┴────────────────┴──────────┴───────────────────┴───────────────┘
```

Op basis van deze uitvoer krijgt `axios` prioriteit als noodpatch als de applicatie externe HTTP-verzoeken uitvoert op basis van gebruikersinvoer.

## Veelvoorkomende fouten

- `npm audit fix --force` blind uitvoeren op productiecode, wat automatisch major-versies kan verhogen en de applicatie breekt.
- Alleen kijken naar de CVSS-score zonder te controleren of het pakket enkel een `devDependency` is die nooit op productie draait.
- Vergeten om na het patchen van de broncode ook de draaiende containerimages opnieuw te bouwen en te herstarten.
- Geen tijdelijke mitigatie (zoals een reverse-proxy blokkade) instellen wanneer een leverancierspatch nog enkele dagen op zich laat wachten.

## Controle achteraf

Verifieer op de gepatchte omgeving dat de kwetsbare versie volledig is verdwenen uit het artifact en dat de applicatie gezond blijft draaien.

```bash safe
# Controleer of de doel-CVE niet meer voorkomt in de nieuwe build
trivy image --severity HIGH,CRITICAL registry.example.local/apps/portal:2.14.2

# Controleer de gezondheid van de gepatchte applicatie
curl -fsS https://portal.example.local/health
```

---
id: appdb-beheer-feature-deprecation-end-of-life
title: End-of-Life (EOL) van runtimes bijhouden en tijdig uitfaseren
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je de ondersteuningscycli (LTS en EOL) van runtimes zoals PHP, .NET, Java, Node.js en PostgreSQL bewaakt en tijdig migreert voordat beveiligingsupdates stoppen.
kind: procedure
platform: Linux / Windows
difficulty: gemiddeld
tech: [PHP, .NET, Node.js, PostgreSQL]
tags: [eol, end-of-life, lts, deprecation, lifecycle, runtimes, php, nodejs, dotnet, postgresql]
wp: [B1-K3-W1, P2-K2-W1]
related: [licentiebeheer-software-inventaris, applicatie-software-upgrade-checklist-terugval, appdb-beheer-cve-advisories-applicatiepatching]
status: practice
errorcodes: []
source: endoflife.date Documentation | https://endoflife.date/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een runtime of database-engine zijn End-of-Life (EOL) bereikt, verschijnen er geen beveiligingspatches meer. Door ondersteuningscycli centraal bij te houden en 6 tot 12 maanden voor de EOL-datum een uitfaseringsplan te starten, voorkom je spoedmigraties en compliance-bevindingen.

## Werking en kernbegrippen

Leveranciers hanteren verschillende ondersteuningsfases: **Active Support** (nieuwe bugfixes en beveiligingspatches), **Security Support** (uitsluitend beveiligingsupdates) en **End-of-Life (EOL)** (geen ondersteuning meer). Voor bedrijfsapplicaties kies je bij voorkeur voor **LTS-versies** (Long Term Support), omdat deze langer meegaan en minder vaak een volledige migratie vergen.

| Runtime / Engine | Typische cyclus | LTS-beleid | Aandachtspunt bij uitfasering |
| --- | --- | --- | --- |
| PHP | 2 jaar active + 2 jaar security | Geen aparte LTS; jaarlijkse minor-release | Controleer PHP-extensies (`pdo_pgsql`, `intl`) en deprecation warnings |
| .NET | 18 maanden (STS) of 3 jaar (LTS) | Even versienummers (.NET 8, .NET 10) zijn LTS | Controleer NuGet-pakketten en `TargetFramework` in `.csproj` |
| Node.js | 30 maanden voor LTS | Even versienummers (20, 22, 24) worden LTS | Native C++-addons moeten opnieuw gecompileerd worden |
| Java (OpenJDK) | 6 maanden (non-LTS) of 5+ jaar (LTS) | LTS o.a. 17, 21, 25 (afhankelijk van vendor) | Verwijderde JVM-flags en `javax.*` naar `jakarta.*` migraties |
| PostgreSQL | 5 jaar per major-versie | Elke jaarlijkse major-release krijgt 5 jaar | Vereist `pg_upgrade` of logische replicatie bij major-sprong |

## Stappenplan en commando's

Inventariseer periodiek welke runtime- en databaseversies daadwerkelijk actief zijn op alle applicatieservers en containers.

```bash safe
# Verzamel actuele runtimeversies op een Linux-applicatieserver
php -v | head -n 1
node -v
java -version 2>&1 | head -n 1
dotnet --list-runtimes
psql --version
```

Raadpleeg de publieke `endoflife.date` API (of een interne CMDB-export) om geautomatiseerd te controleren welke versies binnen 180 dagen hun EOL-datum bereiken.

```bash safe
# Haal de ondersteuningsdata voor PostgreSQL op in JSON-formaat
curl -fsS https://endoflife.date/api/postgresql.json | jq '.[] | {cycle, eol, lts}'

# Controleer de EOL-status van PHP-versies
curl -fsS https://endoflife.date/api/php.json | jq '.[] | {cycle, support, eol}'
```

Zet op de ontwikkel- en testomgeving deprecation-logging aan, zodat verouderde functies al maanden voor de runtime-upgrade zichtbaar worden in de logs.

```ini change
; Fragment in php.ini op T- en A-omgeving om deprecations vroeg te vangen
error_reporting = E_ALL
log_errors = On
display_errors = Off
error_log = /var/log/php/deprecations.log
```

```bash safe
# Start Node.js op test met zichtbare deprecation-stacktraces
node --trace-deprecation /srv/apps/example-api/server.js
```

## Voorbeeld

Een periodieke controle tegen de EOL-inventaris levert een overzichtelijk signaal op voor het kwartaaloverleg met applicatie-eigenaren.

```text output
Component       Huidige versie  EOL-datum    Resterend    Status
PHP             8.2.24          2026-12-31   22 dagen     ACTIE VEREIST
Node.js         20.18.0         2026-04-30   Verlopen     KRITIEK (EOL)
PostgreSQL      15.8            2027-11-11   337 dagen    Plan Q2 2027
.NET Runtime    8.0.11          2026-11-10   Verlopen     KRITIEK (EOL)
```

In dit voorbeeld moeten Node.js 20 en .NET 8 direct worden geëscaleerd naar een migratietraject, terwijl PHP 8.2 nog voor het einde van het jaar naar een ondersteunde versie (zoals 8.4) moet worden overgezet.

## Veelvoorkomende fouten

- Alleen de applicatiecode inventariseren en vergeten dat de onderliggende container-base-image (bijvoorbeeld Debian 11 of Alpine 3.18) ook een eigen EOL-datum heeft.
- Kiezen voor een niet-LTS-versie (zoals Node.js oneven versies of .NET STS) voor een zakelijke applicatie die jarenlang stabiel moet draaien.
- Deprecation warnings negeren in de logs totdat een major-upgrade de verouderde API definitief verwijdert en de applicatie niet meer start.
- Alleen de productie-runtime upgraden terwijl de build-agent of CI/CD-pipeline nog met een oudere SDK compileert.

## Controle achteraf

Verifieer na de migratie dat de oude runtime niet alleen inactief is, maar ook volledig van de server of uit de containerimage is verwijderd, zodat oude binaries niet per ongeluk worden aangeroepen.

```bash safe
# Controleer of er nog processen draaien onder een oude runtimeversie
ps -ef | grep -E "php|node|java|dotnet" | grep -v grep

# Controleer welke versies via de pakketbeheerder nog geïnstalleerd zijn (Debian/Ubuntu)
dpkg -l | grep -E "php|nodejs|postgresql|dotnet"
```

---
id: appdb-beheer-config-drift-dotenv-secrets
title: Configuratiedrift tussen O, T, A en P voorkomen met schema-validatie
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je configuratieverschillen tussen ontwikkel-, test-, acceptatie- en productieomgevingen voorkomt door omgevingsvariabelen bij applicatiestart tegen een strikt schema te valideren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [dotenv, JSON Schema, Node.js, Docker]
tags: [config-drift, otap, dotenv, environment-variables, secrets, schema-validatie, twelve-factor, applicatiebeheer]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-twelve-factor-app-config-omgeving, applicatie-software-upgrade-checklist-terugval, appdb-beheer-backup-applicatie-state-bestanden]
status: practice
errorcodes: []
source: The Twelve-Factor App — Config | https://12factor.net/config | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Configuratiedrift ontstaat wanneer instellingen in `.env`-bestanden, systemd-units of Kubernetes ConfigMaps tussen O, T, A en P langzaam uit elkaar lopen. Door omgevingsvariabelen bij het opstarten van de applicatie automatisch te valideren tegen een vast schema (fail-fast), voorkom je dat een ontbrekende of foutieve variabele pas uren later tijdens een klantactie tot een crash leidt.

## Werking en kernbegrippen

Volgens het Twelve-Factor-principe blijft de applicatiecode identiek over alle OTAP-omgevingen en verandert uitsluitend de omgevingsspecifieke configuratie (zoals database-URL's, endpoints en timeouts). Om drift te voorkomen gebruik je drie bouwstenen: een `.env.example`-sjabloon in Git zonder geheimen, een geautomatiseerde sleutelvergelijking in CI/CD, en een strikte starttijd-validatie in de applicatie zelf.

| Controlelaag | Moment van controle | Wat wordt afgevangen | Voordeel |
| --- | --- | --- | --- |
| `.env.example` template | Tijdens ontwikkeling / PR | Nieuwe variabelen zonder documentatie | Eén bron van waarheid voor benodigde sleutels |
| Diff-check in CI/CD | Voor deployment | Ontbrekende of overbodige sleutels per OTAP-laag | Detecteert drift voordat de release wordt uitgerold |
| Schema-validatie (fail-fast) | Bij applicatiestart | Verkeerd datatype, lege string, ongeldige URL of poort | Applicatie start niet half-geconfigureerd op |
| Secrets Manager / Vault | Runtime / Deployment | Onversleutelde wachtwoorden in Git of losse bestanden | Centrale rotatie en auditlogging van geheimen |

## Configuratie en commando's

Leg eerst alle vereiste configuratiesleutels zonder echte waarden vast in `.env.example` in versiebeheer.

```ini change
# .env.example (in Git, nooit echte secrets opnemen)
APP_ENV=production
APP_PORT=8080
DATABASE_URL=postgres://example_app_user:<wachtwoord>@db.example.local:5432/appdb
SESSION_TTL_SECONDS=3600
OIDC_ISSUER_URL=https://idp.example.local/realms/corp
LOG_LEVEL=info
```

Vergelijk voor een deployment de aanwezige sleutelnamen (niet de geheime waarden) tussen `.env.example` en het omgevingsbestand op de doelserver.

```bash safe
# Vergelijk alleen de sleutelnamen (vóór het '='-teken) om drift direct te zien
diff -u \
  <(grep -vE '^\s*(#|$)' /srv/apps/portal/.env.example | cut -d= -f1 | sort) \
  <(grep -vE '^\s*(#|$)' /etc/portal/production.env | cut -d= -f1 | sort)
```

Voeg een starttijd-validatie toe in de applicatie (hier getoond met een klein Node.js-script zonder externe afhankelijkheden) zodat de service met een duidelijke foutmelding en non-zero exitcode stopt bij ongeldige configuratie.

```javascript
// config-validate.js — aanroepen bij het starten van de applicatie
const requiredVars = {
  APP_ENV: (v) => ['development', 'test', 'acceptance', 'production'].includes(v),
  APP_PORT: (v) => /^\d+$/.test(v) && Number(v) >= 1024 && Number(v) <= 65535,
  DATABASE_URL: (v) => /^postgres(ql)?:\/\/.+/.test(v),
  SESSION_TTL_SECONDS: (v) => /^\d+$/.test(v) && Number(v) >= 300,
  OIDC_ISSUER_URL: (v) => /^https:\/\/.+/.test(v)
};

const errors = [];
for (const [key, validator] of Object.entries(requiredVars)) {
  const value = process.env[key];
  if (!value || !validator(value)) {
    errors.push(`Ongeldige of ontbrekende variabele: ${key}`);
  }
}

if (errors.length > 0) {
  console.error('Configuratievalidatie mislukt:\n' + errors.join('\n'));
  process.exit(1);
}
```

## Voorbeeld

Wanneer een beheerder na een release vergeet `OIDC_ISSUER_URL` op acceptatie in te vullen of een foutief poortnummer opgeeft, stopt de startprocedure direct en zie je precies wat er ontbreekt zonder dat geheimen in de log verschijnen.

```text output
Configuratievalidatie mislukt:
Ongeldige of ontbrekende variabele: APP_PORT
Ongeldige of ontbrekende variabele: OIDC_ISSUER_URL
```

## Veelvoorkomende fouten

- Echte `.env`-bestanden met wachtwoorden of API-sleutels in Git committen in plaats van `.env.example` te gebruiken en `.env` in `.gitignore` te zetten.
- De waarden van foutieve variabelen mee-loggen in de foutmelding, waardoor databasewachtwoorden of tokens in centrale logsystemen lekken.
- Standaardwaarden (fallbacks) zoals `localhost` of `debug` in productiecode laten staan, waardoor een vergeten variabele stilzwijgend verkeerd gedrag veroorzaakt.
- Handmatige aanpassingen rechtstreeks op de productieserver uitvoeren zonder deze terug te koppelen naar de configuratiebron (Ansible, Helm of Terraform).

## Controle achteraf

Test de validatie op de acceptatieomgeving en controleer of het configuratiebestand strikte bestandsrechten heeft zodat andere systeemgebruikers geen geheimen kunnen meelezen.

```bash safe
# Controleer bestandsrechten van het omgevingsbestand (alleen eigenaar/applicatiegroep mag lezen)
stat -c '%a %U:%G %n' /etc/portal/production.env

# Voer een droge configuratiecontrole uit met het productie-env-bestand
set -a; source /etc/portal/production.env; set +a
node /srv/apps/portal/config-validate.js
```

---
id: appdb-beheer-backup-applicatie-state-bestanden
title: Consistente back-up maken van database, uploads en configuratie
category: applicaties-databases
subcategory: Databasebeheer
description: Beschrijft hoe je een onderling consistente back-up maakt van een volledige applicatie door database, geüploade bestanden en configuratie gecoördineerd veilig te stellen.
kind: procedure
platform: Linux / PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, pg_dump, rsync, tar]
tags: [backup, applicatiestate, consistentie, pg_dump, rsync, uploads, configuratie, disaster-recovery]
wp: [B1-K3-W2, P2-K1-W3]
related: [applicatie-software-upgrade-checklist-terugval, applicatie-update-rollback-procedure, appdb-beheer-onderhoudspagina-503-retry-after]
status: practice
errorcodes: []
source: PostgreSQL Backup and Restore Documentation | https://www.postgresql.org/docs/current/backup.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een webapplicatie bestaat zelden alleen uit een database. Als de database-dump om 02:00 uur wordt gemaakt en de map met geüploade documenten pas om 02:20 uur wordt gekopieerd, ontstaan er verweesde bestanden of kapotte verwijzingen (inconsistentie). Met een gecoördineerde back-upprocedure stel je database, bestanden en configuratie samenhangend veilig zodat een herstel (restore) direct een werkende applicatie oplevert.

## Werking en kernbegrippen

Bij een gecombineerde applicatie-state moet de relatie tussen database-records (bijvoorbeeld een rij in de tabel `documents` met pad `/uploads/2026/factuur-42.pdf`) en de fysieke bestanden op schijf kloppen. Dat bereik je op twee manieren: door tijdens een kort onderhoudsvenster de applicatie in alleen-lezen of onderhoudsmodus te zetten, of door een **filesystem snapshot** (LVM/ZFS) te combineren met een transactionele database-dump (`pg_dump`).

| Onderdeel | Inhoud | Aanbevolen back-upmethode | Consistentie-eis |
| --- | --- | --- | --- |
| Database | Tabellen, indexen, transacties | `pg_dump -Fc` of `pg_basebackup` | Transactioneel consistent (snapshot) |
| Geüploade bestanden | PDF's, afbeeldingen, bijlagen | `rsync` vanaf LVM-snapshot of tijdens freeze | Gesynchroniseerd met database-tijdstip |
| Applicatieconfiguratie | `.env`, Nginx/systemd-config, certificaten | `tar` met versleuteling (bijv. GPG/Age) | Gekoppeld aan de draaiende applicatieversie |
| Applicatie-artifact | Release-tag of containerimage-digest | Vastleggen in `manifest.txt` | Reproduceerbaar vanuit registry/Git |

## Stappenplan en commando's

Maak een back-upmap met een duidelijke tijdstempel en leg eerst de draaiende applicatieversie vast in een manifestbestand.

```bash change
# Stel datum en doelmap in
STAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_DIR="/var/backups/portal/${STAMP}"
mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

# Leg metadata vast (versie, host, tijdstip)
cat <<EOF > "${BACKUP_DIR}/manifest.txt"
timestamp=${STAMP}
hostname=$(hostname -f)
app_version=$(cat /srv/apps/portal/VERSION)
EOF
```

Zet indien mogelijk de applicatie kort in onderhoudsmodus (of maak eerst een LVM-snapshot van de upload-schijf) en maak vervolgens direct de database-dump, de bestandsarchivering en de configuratiekopie.

```bash change
# 1. Transactioneel consistente PostgreSQL-dump in custom-formaat
pg_dump -h db.example.local -U backup_user -Fc -f "${BACKUP_DIR}/portal.dump" portaldb

# 2. Kopieer geüploade bestanden met behoud van rechten en tijdstempels
rsync -a --delete /var/lib/portal/uploads/ "${BACKUP_DIR}/uploads/"

# 3. Archiveer configuratie (zonder tijdelijke cache- of logbestanden)
tar -czf "${BACKUP_DIR}/config.tar.gz" /etc/portal /etc/nginx/sites-available/portal.conf

# 4. Bereken SHA-256 checksums voor integriteitscontrole
(cd "${BACKUP_DIR}" && sha256sum portal.dump config.tar.gz manifest.txt > SHA256SUMS)
```

Verstuur de back-up daarna naar een externe opslaglocatie buiten de server (3-2-1-regel) zodat een servercrash niet zowel de productieomgeving als de back-up wist.

```bash change
# Synchroniseer de voltooide back-upset naar de externe back-upserver
rsync -az "${BACKUP_DIR}" backup@backup.example.local:/srv/backups/portal/
```

## Voorbeeld

Een geslaagde integriteitscontrole op de back-upmap toont dat alle onderdelen compleet en onbeschadigd zijn weggeschreven.

```text output
portal.dump: OK
config.tar.gz: OK
manifest.txt: OK
```

## Veelvoorkomende fouten

- Alleen de database back-uppen en vergeten dat gebruikersbestanden in `/var/lib/...` of een aparte object-storage bucket staan.
- Configuratiebestanden met wachtwoorden onversleuteld opslaan op een gedeelde netwerkschijf met brede leesrechten.
- `pg_dump` uitvoeren zonder de exitcode te controleren, waardoor een lege of afgebroken dump van 0 bytes onopgemerkt blijft.
- Nooit een daadwerkelijke hersteltest (restore drill) uitvoeren op een aparte testomgeving, waardoor corrupte dumps of ontbrekende permissies pas tijdens een echte calamiteit aan het licht komen.

## Controle achteraf

Verifieer direct na de back-up of het archief leesbaar is door de inhoudsopgave van `portal.dump` op te vragen en de checksums te controleren.

```bash safe
# Controleer de SHA-256 checksums in de back-upmap
(cd "${BACKUP_DIR}" && sha256sum -c SHA256SUMS)

# Controleer of de PostgreSQL-dump geldig en leesbaar is met pg_restore
pg_restore --list "${BACKUP_DIR}/portal.dump" | head -n 20
```

---
id: appdb-beheer-onderhoudspagina-503-retry-after
title: Onderhoudspagina met HTTP 503 en Retry-After schakelen in Nginx en IIS
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je tijdens applicatie-upgrades een nette onderhoudspagina serveert met HTTP-statuscode 503 en een Retry-After-header in Nginx en IIS, met uitzondering voor beheerders.
kind: procedure
platform: Linux / Windows
difficulty: gemiddeld
tech: [Nginx, IIS, HTTP 503, URL Rewrite]
tags: [onderhoudspagina, maintenance-mode, http-503, retry-after, nginx, iis, upgrades, webservers]
wp: [B1-K3-W1, P2-K1-W3]
related: [applicatie-software-upgrade-checklist-terugval, appdb-beheer-backup-applicatie-state-bestanden, applicatie-update-rollback-procedure]
status: practice
errorcodes: []
source: MDN Web Docs — HTTP 503 Service Unavailable | https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/503 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je tijdens een upgrade of databasemigratie de applicatie stopt zonder onderhoudspagina, zien gebruikers lelijke `502 Bad Gateway`-fouten en kunnen zoekmachines of API-clients foutief cachen of stoppen met proberen. Door een onderhoudspagina met HTTP-status `503 Service Unavailable` en de header `Retry-After` te schakelen, informeer je zowel eindgebruikers als geautomatiseerde clients netjes over het tijdelijke onderhoud.

## Werking en kernbegrippen

Een onderhoudspagina moet nooit statuscode `200 OK` teruggeven, omdat browsers, proxies en zoekmachines de onderhoudstekst dan als geldige pagina cachen of indexeren. Status `503` vertelt clients dat de dienst tijdelijk niet beschikbaar is. De header `Retry-After` geeft aan na hoeveel seconden (bijvoorbeeld `1800`) of op welk UTC-tijdstip de client het opnieuw kan proberen.

| Onderdeel | Aanbevolen waarde | Reden |
| --- | --- | --- |
| HTTP-statuscode | `503 Service Unavailable` | Voorkomt indexering en verkeerde caching van de onderhoudspagina |
| `Retry-After` | `1800` (seconden) of HTTP-datum | Laat API-clients en crawlers netjes wachten |
| `Cache-Control` | `no-store, no-cache, must-revalidate` | Voorkomt dat browsers de onderhoudspagina blijven tonen na herstel |
| Beheer-allowlist | Kantoor- of VPN-IP-adres | Laat beheerders de upgrade rooktesten voordat publiek verkeer terugkomt |
| Trigger-mechanisme | Vlagbestand (bijv. `maintenance.flag`) | Schakelen in één seconde zonder configuratiebestanden te herschrijven |

## Configuratie en commando's

In Nginx gebruik je een vlagbestand en een `geo`-blok voor het beheer-IP, zodat je onderhoud met één `touch`-commando in- en uitschakelt.

```nginx change
# Fragment in /etc/nginx/conf.d/maintenance-allowlist.conf
geo $is_admin_ip {
    default 0;
    198.51.100.10/32 1;   # Beheer-VPN
}
```

```nginx change
# Fragment in het server-blok van /etc/nginx/sites-available/portal.conf
server {
    listen 443 ssl;
    server_name portal.example.local;

    set $maintenance 0;
    if (-f /var/www/portal/maintenance.flag) {
        set $maintenance 1;
    }
    if ($is_admin_ip = 1) {
        set $maintenance 0;
    }

    error_page 503 @maintenance;

    location / {
        if ($maintenance = 1) {
            return 503;
        }
        proxy_pass http://127.0.0.1:8080;
    }

    location @maintenance {
        root /var/www/maintenance;
        add_header Retry-After 1800 always;
        add_header Cache-Control "no-store, no-cache, must-revalidate" always;
        rewrite ^(.*)$ /maintenance.html break;
    }
}
```

Schakel in Nginx de onderhoudsmodus in en uit zonder de webserver te herstarten.

```bash change
# Onderhoudsmodus inschakelen
touch /var/www/portal/maintenance.flag

# Onderhoudsmodus uitschakelen na geslaagde rooktest
rm -f /var/www/portal/maintenance.flag
```

In IIS (met de URL Rewrite-module) kun je een vergelijkbare regel in `web.config` opnemen die actief wordt zodra `app_offline.flag` bestaat en verkeer van buiten het beheer-IP met status 503 naar de onderhoudspagina stuurt.

```xml change
<!-- Fragment in web.config onder <system.webServer> -->
<rewrite>
  <rules>
    <rule name="MaintenanceMode" stopProcessing="true">
      <match url=".*" />
      <conditions logicalGrouping="MatchAll">
        <add input="{DOCUMENT_ROOT}\app_offline.flag" matchType="IsFile" />
        <add input="{REMOTE_ADDR}" pattern="^198\.51\.100\.10$" negate="true" />
        <add input="{REQUEST_URI}" pattern="^/maintenance\.html$" negate="true" />
      </conditions>
      <action type="CustomResponse" statusCode="503" statusReason="Service Unavailable" statusDescription="Gepland onderhoud actief" />
    </rule>
  </rules>
</rewrite>
<httpProtocol>
  <customHeaders>
    <add name="Retry-After" value="1800" />
  </customHeaders>
</httpProtocol>
```

## Voorbeeld

Met `curl -i` vanaf een extern test-IP controleer je of de juiste statuscode en headers worden meegestuurd.

```text output
HTTP/1.1 503 Service Unavailable
Server: nginx
Date: Wed, 09 Dec 2026 21:00:05 GMT
Content-Type: text/html; charset=utf-8
Retry-After: 1800
Cache-Control: no-store, no-cache, must-revalidate
```

## Veelvoorkomende fouten

- De onderhoudspagina via een `302`-redirect naar `/onderhoud.html` sturen die vervolgens `200 OK` teruggeeft, waardoor API-clients en monitoring denken dat de site normaal werkt.
- De `always`-vlag bij `add_header` in Nginx vergeten; zonder `always` voegt Nginx headers standaard niet toe aan 503-responses.
- Externe afbeeldingen of stylesheets op de onderhoudspagina laten verwijzen naar de geblokkeerde applicatie zelf, waardoor de pagina kapot laadt (gebruik inline CSS).
- Vergeten om na het onderhoud de vlag weg te halen of de `Retry-After`-header in IIS weer te verwijderen.

## Controle achteraf

Test zowel vanaf een regulier client-IP (moet 503 krijgen) als vanaf het beheer-IP (moet 200 krijgen), en controleer na het opheffen van het onderhoud dat regulier verkeer direct weer `200 OK` ontvangt.

```bash safe
# Controleer HTTP-statuscode en headers vanaf een testclient
curl -sS -D - -o /dev/null https://portal.example.local/ | grep -iE "^HTTP/|Retry-After|Cache-Control"

# Controleer Nginx-configuratiesyntax na aanpassingen
nginx -t
```

---
id: appdb-beheer-sessie-invalidatie-wachtwoordwijziging
title: Actieve sessies en refresh tokens intrekken bij wachtwoordreset of uitdiensttreding
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe je bij een wachtwoordreset, accountcompromittering of uitdiensttreding direct alle actieve sessies en refresh tokens intrekt in Redis, SQL-databases en JWT-architectuur.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Redis, PostgreSQL, JWT, OAuth2]
tags: [sessiebeheer, sessie-invalidatie, refresh-tokens, jwt, wachtwoordreset, offboarding, redis, security]
wp: [B1-K3-W2, P2-K1-W3]
related: [applicatie-jwt-refresh-tokens-sessiebeheer, oauth2-oidc-jwt-authenticatie-applicaties, appdb-beheer-single-sign-on-oidc-troubleshooting]
status: practice
errorcodes: []
source: OWASP Session Management Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een wachtwoordwijziging of het blokkeren van een account bij uitdiensttreding heeft weinig zin als een eerder gestolen sessiecookie of langlopend refresh token nog dagen geldig blijft. Door actieve sessies en refresh tokens centraal te registreren en direct in te trekken, beëindig je ongewenste toegang binnen seconden op alle apparaten.

## Werking en kernbegrippen

Hoe snel je een sessie kunt intrekken hangt af van het gekozen sessiemodel. Bij server-side sessies (in Redis of een SQL-tabel) verwijdert het weggooien van de sessie-entry de toegang onmiddellijk. Bij stateless JWT access tokens is het token cryptografisch geldig tot de `exp`-claim verloopt; daarom combineer je korte access tokens (5–15 minuten) met server-side opgeslagen **refresh tokens** en optioneel een `token_version` of revocation-lijst.

| Sessiemechanisme | Direct in te trekken? | Intrekmechanisme | Aanbevolen levensduur |
| --- | --- | --- | --- |
| Server-side sessie (Redis) | Ja, onmiddellijk | Verwijder sessiesleutels op gebruikers-ID | 8–24 uur (idle timeout 30 min) |
| Refresh token (SQL/Redis) | Ja, onmiddellijk | Markeer `revoked_at = NOW()` of verwijder rij | 7–30 dagen met rotatie |
| Stateless JWT access token | Alleen via versiecheck of denylist | Korte TTL + `token_version` vergelijking | 5–15 minuten |
| SSO-sessie (OIDC/IdP) | Ja, via IdP-admin of back-channel logout | Revoke sessions in IdP + lokale sessies wissen | Volgens centraal IAM-beleid |

## Configuratie en commando's

Bewaar bij Redis-sessies een set per gebruiker (`user_sessions:<user_id>`) zodat je alle sessies van één gebruiker direct kunt terugvinden en verwijderen zonder de volledige Redis-instantie te scannen.

```bash change
# Bekijk actieve sessie-ID's van gebruiker 4821 in Redis
redis-cli -h redis.example.local SMEMBERS user_sessions:4821

# Trek alle sessies van gebruiker 4821 direct in (voorbeeld met xargs)
redis-cli -h redis.example.local SMEMBERS user_sessions:4821 \
  | xargs -r -I{} redis-cli -h redis.example.local DEL "sess:{}"

# Ruim de index-set van de gebruiker op
redis-cli -h redis.example.local DEL user_sessions:4821
```

Trek in PostgreSQL tegelijkertijd alle actieve refresh tokens van de gebruiker in en verhoog `token_version` binnen één transactie bij een wachtwoordreset of offboarding.

```sql admin
BEGIN;

-- Verhoog token_version zodat ook lopende tokens bij validatie geweigerd worden
UPDATE app_users
SET token_version = token_version + 1,
    password_changed_at = NOW()
WHERE id = 4821;

-- Trek alle nog geldige refresh tokens van deze gebruiker in
UPDATE oauth_refresh_tokens
SET revoked_at = NOW(),
    revoked_reason = 'password_reset_or_offboarding'
WHERE user_id = 4821
  AND revoked_at IS NULL;

COMMIT;
```

Zorg dat de applicatie bij het controleren van gevoelige acties (of bij elk verzoek wanneer een cache-lookup wordt gedaan) de `ver`-claim in het JWT vergelijkt met `token_version` van de gebruiker, en bij een wachtwoordreset altijd een nieuw sessie-ID uitgeeft voor de huidige browser.

## Voorbeeld

Na het uitvoeren van de SQL-transactie en Redis-opruiming laat de controlequery zien dat er geen geldige refresh tokens meer openstaan voor het account.

```text output
BEGIN
UPDATE 1
UPDATE 3
COMMIT

 user_id | active_refresh_tokens | token_version
---------+-----------------------+---------------
    4821 |                     0 |             4
```

De drie eerder uitgegeven refresh tokens (laptop, mobiel en tablet) zijn direct ingetrokken en een verzoek met een oud token krijgt `HTTP 401 Unauthorized`.

## Veelvoorkomende fouten

- Alleen de sessie van het huidige apparaat uitloggen bij een wachtwoordwijziging, terwijl een aanvaller op een tweede apparaat ingelogd blijft.
- JWT access tokens een geldigheidsduur van 24 uur of langer geven zonder revocation-controle, waardoor een uitdiensttreder de rest van de dag toegang houdt.
- Bij gebruik van SSO (Entra ID, Keycloak) alleen de lokale applicatiesessie wissen en vergeten de centrale IdP-sessie in te trekken, waardoor de browser stilzwijgend opnieuw inlogt.
- `KEYS sess:*` gebruiken op een grote productie-Redis om gebruikerssessies te zoeken, wat Redis blokkeert; gebruik altijd een aparte index-set per gebruiker of `SCAN`.

## Controle achteraf

Verifieer dat zowel de database als Redis geen actieve tokens meer bevatten voor de gebruiker en test dat een oud refresh token wordt geweigerd.

```sql safe
SELECT user_id,
       COUNT(*) FILTER (WHERE revoked_at IS NULL AND expires_at > NOW()) AS active_refresh_tokens
FROM oauth_refresh_tokens
WHERE user_id = 4821
GROUP BY user_id;
```

```bash safe
# Controleer dat de gebruikersset in Redis leeg is
redis-cli -h redis.example.local SCARD user_sessions:4821
```

---
id: appdb-beheer-single-sign-on-oidc-troubleshooting
title: Veelvoorkomende SSO- en OIDC-fouten gericht analyseren en oplossen
category: applicaties-databases
subcategory: API en Integratie
description: Biedt een praktisch diagnosepad voor het oplossen van veelvoorkomende OpenID Connect (OIDC) SSO-fouten zoals redirect_uri mismatch, klokafwijking, JWKS-fouten en ontbrekende claims.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [OIDC, OAuth2, JWT, NTP]
tags: [sso, oidc, oauth2, redirect-uri, clock-skew, claims, jwt, troubleshooting]
wp: [B1-K2-W2, B1-K3-W2]
related: [oauth2-oidc-jwt-authenticatie-applicaties, applicatie-saml-metadata-certificaat-vernieuwen, applicatie-troubleshooting-diagnosepad]
status: practice
errorcodes: []
source: OpenID Connect Core 1.0 Specification | https://openid.net/specs/openid-connect-core-1_0.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Single Sign-On (SSO) via OpenID Connect (OIDC) bespaart wachtwoordbeheer, maar kleine configuratieverschillen tussen de applicatie (Relying Party) en de Identity Provider (IdP) blokkeren direct alle aanmeldingen. Met deze troubleshooting-gids herleid je de meest voorkomende OIDC-foutmeldingen snel tot de exacte oorzaak.

## Werking en kernbegrippen

Bij de OIDC Authorization Code Flow stuurt de applicatie de gebruiker met `client_id`, `redirect_uri`, `scope` en `state` naar de IdP. Na aanmelding keert de browser terug met een `code`, die de applicatie-backend direct bij het token-endpoint van de IdP omwisselt voor een `id_token` (JWT) en `access_token`. De applicatie valideert vervolgens de handtekening via de JWKS-sleutels, de `iss` (issuer), de `aud` (audience) en de tijdclaims (`iat`, `nbf`, `exp`).

| Foutmelding / Symptoom | Waarschijnlijke oorzaak | Snelle controle |
| --- | --- | --- |
| `invalid_redirect_uri` / `redirect_uri_mismatch` | HTTP i.p.v. HTTPS achter reverse proxy, of trailing slash verschil | Vergelijk exacte URL in autorisatieverzoek met IdP-registratie |
| `Token used before issued` / `jwt not active` | Klokafwijking (clock skew) tussen applicatieserver en IdP | Controleer NTP/chrony op de applicatieserver |
| `invalid_client` | Verlopen `client_secret` of verkeerde auth-methode (`basic` vs `post`) | Controleer secret-vervaldatum en token-endpoint auth method |
| Gebruiker ingelogd maar geen rollen/e-mail | Ontbrekende `scope` (`email`, `groups`) of claim-mapping in IdP | Decodeer het `id_token` en inspecteer payload-claims |
| `invalid_signature` / JWKS error | IdP heeft signing key geroteerd maar applicatie cachet oude JWKS | Controleer bereikbaarheid van `jwks_uri` en herstart/ververs cache |

## Stappenplan en commando's

Controleer eerst of de applicatieserver het OIDC discovery-document en de JWKS-sleutels van de IdP zonder TLS- of proxyfouten kan bereiken.

```bash safe
# Haal het OIDC discovery-document op en controleer issuer en endpoints
curl -fsS https://idp.example.local/realms/corp/.well-known/openid-configuration \
  | jq '{issuer, authorization_endpoint, token_endpoint, jwks_uri, scopes_supported}'
```

Controleer op de applicatieserver of de systeemklok synchroon loopt via NTP, omdat een afwijking van enkele minuten al leidt tot afgewezen JWT's.

```bash safe
# Controleer tijdsynchronisatie op Linux (systemd-timesyncd of chrony)
timedatectl status
chronyc tracking
```

Decodeer een test-`id_token` (alleen header en payload, zonder het geheime token te plakken op externe websites) om `iss`, `aud`, `exp`, `nbf` en rollen/claims lokaal te inspecteren.

```bash safe
# Decodeer de JWT-payload lokaal vanuit een omgevingsvariabele (zonder externe tools)
echo "$TEST_ID_TOKEN" | cut -d. -f2 | tr '_-' '/+' | base64 -d 2>/dev/null | jq .
```

Als de applicatie achter Nginx staat en `http://` in plaats van `https://` doorgeeft als `redirect_uri`, zorg dan dat de proxy de juiste `X-Forwarded-Proto`-header meestuurt en dat de applicatie deze vertrouwt.

```nginx change
# Fragment in Nginx reverse proxy voor correcte OIDC redirect_uri opbouw
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

## Voorbeeld

De lokale decodering van de JWT-payload laat direct zien dat de `groups`-claim ontbreekt en dat de `aud`-claim afwijkt van wat de applicatie verwacht.

```text output
{
  "iss": "https://idp.example.local/realms/corp",
  "sub": "9f8c2a1b-44de-4e1a-b22c-112233445566",
  "aud": "portal-prod-old",
  "exp": 1796853600,
  "iat": 1796850000,
  "email": "j.jansen@example.local"
}
```

In dit voorbeeld mist de verwachte `roles`- of `groups`-claim en staat `aud` op `portal-prod-old` in plaats van `portal-prod`. Na het aanpassen van de client-scope en audience-mapper in de IdP werkt het inloggen direct.

## Veelvoorkomende fouten

- Productie-JWT's plakken in publieke online JWT-decoders, waarmee gevoelige gebruikersclaims en nog geldige tokens naar derden lekken.
- Een `redirect_uri` met wildcard gebruiken of vergeten dat `https://app.example.local/callback` en `https://app.example.local/callback/` voor OIDC twee verschillende URI's zijn.
- De `state`- en `nonce`-cookie laten verdwijnen door een verkeerde `SameSite=Strict`-instelling, waardoor de terugkeer vanaf de IdP faalt met een CSRF/state-fout (gebruik `SameSite=Lax`).
- Vergeten dat interne firewalls het verkeer van de applicatie-backend naar het `token_endpoint` blokkeren, terwijl de browser van de gebruiker de IdP wel kan bereiken.

## Controle achteraf

Doorloop na de aanpassing een volledige aanmelding in een nieuw incognitovenster en verifieer in de applicatielogs dat zowel de token-uitwisseling als de claim-mapping foutloos slagen.

```bash safe
# Controleer recente OIDC-gerelateerde logregels na een testaanmelding
journalctl -u portal.service --since "5 minutes ago" | grep -iE "oidc|oauth|jwt|callback|login"
```

---
id: appdb-beheer-applicatie-performance-profiling
title: Bottleneck-analyse in 3-laags webapplicaties: frontend, API, netwerk of database
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je bij trage webapplicaties systematisch meet in welke laag (frontend, netwerk, API/applicatieserver of database) de vertraging ontstaat voordat je gaat optimaliseren.
kind: troubleshooting
platform: Linux / Platformonafhankelijk
difficulty: gevorderd
tech: [curl, PostgreSQL, DevTools, Nginx]
tags: [performance, profiling, bottleneck, latency, ttfb, pg_stat_statements, 3-laags, troubleshooting]
wp: [B1-K2-W2, B1-K3-W2]
related: [applicatie-troubleshooting-diagnosepad, appdb-beheer-vendor-support-reproductie-bundel, appdb-beheer-single-sign-on-oidc-troubleshooting]
status: practice
errorcodes: []
source: PostgreSQL Documentation — pg_stat_statements | https://www.postgresql.org/docs/current/pgstatstatements.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer gebruikers melden dat een applicatie "traag" is, leidt gissen vaak tot onnodige hardware-upgrades of verkeerde indexen. Met een gestructureerde bottleneck-analyse over alle lagen van een 3-laags webapplicatie splits je de totale laadtijd op in meetbare delen: browser/frontend, netwerk, reverse proxy/API en database.

## Werking en kernbegrippen

Een enkel gebruikersverzoek doorloopt achtereenvolgens DNS-resolutie, TCP/TLS-handshake, reverse proxy, applicatiecode (API), een of meer databasequeries, en ten slotte het downloaden en renderen in de browser. Door op elke grens de responstijd te meten (met name **TTFB**: Time To First Byte en `upstream_response_time`), isoleer je binnen enkele minuten welke laag de meeste milliseconden verbruikt.

| Laag | Belangrijkste metriek | Meetinstrument | Typische oorzaak van vertraging |
| --- | --- | --- | --- |
| Frontend / Browser | DOMContentLoaded, LCP, JS-execution | Browser DevTools (Network & Performance) | Grote ongecomprimeerde bundels, render-blocking scripts |
| Netwerk / TLS | `time_namelookup`, `time_connect`, `time_appconnect` | `curl -w`, `mtr` | Trage DNS, ontbrekende keep-alive, packet loss |
| Proxy / API-laag | `request_time` vs `upstream_response_time` | Nginx access log, APM / app-logs | Te weinig workers, N+1-aanroepen, trage externe API |
| Database | `mean_exec_time`, `total_exec_time`, locks | `pg_stat_statements`, `EXPLAIN (ANALYZE, BUFFERS)` | Ontbrekende index, sequential scan, lock-wachtrij |

## Stappenplan en commando's

Meet eerst met `curl` de exacte netwerk- en server-timing (inclusief TTFB) op een traag endpoint om netwerkvertraging van serververwerking te scheiden.

```bash safe
# Splits de responstijd op in DNS, TCP, TLS, TTFB en totaal
curl -sS -o /dev/null -w \
  "dns=%{time_namelookup}s tcp=%{time_connect}s tls=%{time_appconnect}s ttfb=%{time_starttransfer}s total=%{time_total}s http=%{http_code}\n" \
  https://portal.example.local/api/v1/orders
```

Voeg in Nginx een logformaat toe met `$request_time` en `$upstream_response_time` om te zien of vertraging in de proxy of in de achterliggende applicatie zit.

```nginx change
# Fragment in /etc/nginx/nginx.conf binnen http { ... }
log_format timing '$remote_addr "$request" status=$status '
                  'req_time=$request_time upstream_time=$upstream_response_time '
                  'bytes=$body_bytes_sent';

access_log /var/log/nginx/portal-timing.log timing;
```

Als `upstream_response_time` hoog is, controleer je in PostgreSQL met `pg_stat_statements` en `pg_stat_activity` of trage queries of lock-wachtrijen de oorzaak zijn.

```sql safe
-- Top 10 queries op totale uitvoertijd (vereist extensie pg_stat_statements)
SELECT calls,
       ROUND(total_exec_time::numeric, 1) AS total_ms,
       ROUND(mean_exec_time::numeric, 1) AS mean_ms,
       rows,
       LEFT(query, 90) AS query_snippet
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;

-- Controleer op actief geblokkeerde queries (lock waits)
SELECT pid, state, wait_event_type, wait_event,
       NOW() - query_start AS duration,
       LEFT(query, 80) AS query_snippet
FROM pg_stat_activity
WHERE state != 'idle'
ORDER BY duration DESC;
```

## Voorbeeld

De gecombineerde meting laat direct zien waar het knelpunt zit: DNS en TLS zijn snel, maar TTFB bedraagt ruim 2,8 seconden en wordt veroorzaakt door één veelvuldig aangeroepen query.

```text output
dns=0.004s tcp=0.012s tls=0.029s ttfb=2.842s total=2.851s http=200

 calls | total_ms  | mean_ms | rows  | query_snippet
-------+-----------+---------+-------+-----------------------------------------------------
 14820 | 1842900.4 |   124.4 | 14820 | SELECT * FROM order_items WHERE order_id = $1
```

In dit geval is het netwerk gezond (`0.029s`), maar voert de API per bestelling een aparte query uit (N+1-patroon) of ontbreekt er een index op `order_items(order_id)`.

## Veelvoorkomende fouten

- Alleen naar gemiddelde responstijden kijken in plaats van het 95e of 99e percentiel (p95/p99), waardoor incidentele pieken van 10 seconden verborgen blijven.
- Direct extra CPU of RAM toewijzen terwijl een database-lock of een synchrone externe API-aanroep de echte bottleneck vormt.
- Een query eenmalig testen met een warme cache zonder `EXPLAIN (ANALYZE, BUFFERS)` te bekijken.
- Frontend-traagheid (zoals een 8 MB JavaScript-bundel) verwarren met backend-traagheid door geen TTFB te meten.

## Controle achteraf

Herhaal na het doorvoeren van een optimalisatie (zoals een index of query-aanpassing) exact dezelfde `curl`-meting en vergelijk de p95-waarden in de Nginx-timinglog.

```bash safe
# Bekijk de 10 traagste recente verzoeken in de Nginx-timinglog
awk '{print $NF, $(NF-1), $2, $3}' /var/log/nginx/portal-timing.log | sort -r | head -n 10
```

---
id: appdb-beheer-vendor-support-reproductie-bundel
title: Complete supportbundel voor leveranciers samenstellen en anonimiseren
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe je bij een applicatiestoring een volledige, geanonimiseerde supportbundel met versies, logs, HAR-bestand en reproductiestappen aanlevert voor snelle leveranciersondersteuning.
kind: procedure
platform: Linux / Platformonafhankelijk
difficulty: beginner
tech: [HAR, sed, tar, curl]
tags: [vendor-support, supportbundel, har-bestand, logs, anonimiseren, reproductie, incidentbeheer, troubleshooting]
wp: [B1-K2-W2, B1-K3-W1]
related: [applicatie-troubleshooting-diagnosepad, appdb-beheer-applicatie-performance-profiling, licentiebeheer-software-inventaris]
status: practice
errorcodes: []
source: W3C HTTP Archive (HAR) 1.2 Specification | https://w3c.github.io/web-performance/specs/HAR/Overview.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Supporttickets bij softwareleveranciers lopen vaak dagen vertraging op door heen-en-weer vragen naar versienummers, tijdstempels en logfragmenten. Door in één keer een complete en geanonimiseerde supportbundel aan te leveren, kan een tweedelijns- of derdelijnsspecialist het probleem direct reproduceren en analyseren zonder dat gevoelige bedrijfsgegevens of tokens uitlekken.

## Werking en kernbegrippen

Een goede supportbundel bevat uitsluitend relevante diagnose-informatie rond het exacte tijdstip van de fout (bij voorkeur met een UTC-tijdstempel en `request_id` of `correlation_id`). Voor browserproblemen is een **HAR-bestand** (HTTP Archive) waardevol omdat het alle HTTP-verzoeken, headers, statuscodes en timings vastlegt. Let op: een HAR-bestand bevat standaard ook sessiecookies en `Authorization`-headers en moet daarom altijd opgeschoond worden voordat je het verzendt.

| Onderdeel in bundel | Doel | Verplichte anonimisering |
| --- | --- | --- |
| `summary.md` | Verwacht vs. werkelijk gedrag, exacte stappen, UTC-tijdstip | Geen persoonsgegevens van klanten, gebruik testaccount |
| `versions.txt` | Applicatie-, runtime-, OS- en databaseversie | Interne hostnamen en IP-reeksen desgewenst maskeren |
| `app-logs.txt` | Logregels rond het incident (bijv. ±5 minuten) | Maskeer wachtwoorden, tokens, e-mailadressen en BSN's |
| `network.har` | Volledige HTTP-trace uit Browser DevTools | Verwijder `Cookie`, `Set-Cookie` en `Authorization` headers |
| `config-sanitized.txt` | Relevante instellingen zonder geheimen | Vervang alle secrets door `<REDACTED>` |

## Stappenplan en commando's

Maak een tijdelijke werkmap aan en verzamel versie-informatie en een gericht tijdvenster uit de applicatielogs.

```bash change
# Maak een geïsoleerde map voor het supportticket
BUNDLE_DIR="/tmp/support-INC-2026-4102"
mkdir -p "${BUNDLE_DIR}"
chmod 700 "${BUNDLE_DIR}"

# Verzamel exacte versie- en omgevingsinformatie
{
  echo "Timestamp UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "App version:   $(cat /srv/apps/portal/VERSION)"
  echo "OS:            $(grep PRETTY_NAME /etc/os-release | cut -d= -f2)"
  echo "Runtime:       $(node -v 2>/dev/null || php -v 2>/dev/null | head -n 1)"
  echo "Database:      $(psql --version 2>/dev/null || echo 'n.v.t.')"
} > "${BUNDLE_DIR}/versions.txt"

# Exporteer alleen logregels rond het incidenttijdstip
journalctl -u portal.service --since "2026-12-09 14:10:00" --until "2026-12-09 14:25:00" \
  > "${BUNDLE_DIR}/app-logs-raw.txt"
```

Anonimiseer gevoelige waarden in de logs en in het geëxporteerde HAR-bestand voordat je het archief inpakt.

```bash change
# Maskeer Bearer-tokens, wachtwoordparameters en e-mailadressen in de logexport
sed -E \
  -e 's/(Authorization:[[:space:]]*Bearer[[:space:]]+)[^[:space:]]+/\1<REDACTED>/gi' \
  -e 's/(password|passwd|secret|token|api_key)=([^&[:space:]"]+)/\1=<REDACTED>/gi' \
  -e 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/<EMAIL_REDACTED>/g' \
  "${BUNDLE_DIR}/app-logs-raw.txt" > "${BUNDLE_DIR}/app-logs.txt"

rm -f "${BUNDLE_DIR}/app-logs-raw.txt"

# Verwijder gevoelige headers en cookies uit een HAR-bestand met jq
jq 'walk(if type == "object" and has("name") and (.name | test("^(authorization|cookie|set-cookie|x-api-key)$"; "i")) then .value = "<REDACTED>" else . end)' \
  network-raw.har > "${BUNDLE_DIR}/network.har"
```

Pak de gecontroleerde bestanden in een archief met een duidelijke ticketnaam.

```bash change
tar -czf "/tmp/support-INC-2026-4102.tar.gz" -C /tmp "support-INC-2026-4102"
```

## Voorbeeld

Een duidelijke `summary.md` in de supportbundel geeft de leverancier direct alle context om zonder extra vragen te starten.

```text output
Ticket: INC-2026-4102
Omgeving: Acceptatie (App v4.6.2, PostgreSQL 16.4, Nginx 1.24)
Tijdstip (UTC): 2026-12-09T14:17:42Z
Correlation-ID: req-8a4f2c91

Reproductiestappen:
1. Log in met testaccount (rol: Facturatiebeheer).
2. Open Facturen -> Exporteer naar CSV voor periode 2026-01 t/m 2026-12.
3. Klik op 'Download'.

Verwacht gedrag: CSV-bestand wordt binnen 5 seconden gedownload (HTTP 200).
Werkelijk gedrag: Verzoek faalt na 30 seconden met HTTP 500 (zie app-logs.txt regel 118).
```

## Veelvoorkomende fouten

- Een onbewerkt HAR-bestand uit Chrome of Edge opsturen waarin nog een actieve sessiecookie of OAuth Bearer-token staat.
- Alleen een screenshot van een generieke foutmelding ("Er ging iets mis") meesturen zonder tijdstip, correlatie-ID of backend-stacktrace.
- Gigabytes aan volledige logbestanden van de hele week meesturen in plaats van een gericht tijdvenster rond de reproductie.
- Vergeten om na het versturen van het ticket de tijdelijke map onder `/tmp` weer veilig op te ruimen.

## Controle achteraf

Doorzoek de volledige bundel vóór verzending op achtergebleven tokens, cookies of klantgegevens en verwijder de tijdelijke werkmap na upload.

```bash safe
# Controleer of er nog gevoelige termen of tokens in de bundel staan
grep -rnEi "Bearer |Cookie:|password=|BEGIN PRIVATE KEY" "${BUNDLE_DIR}"

# Controleer de inhoud van het uiteindelijke archief
tar -tzvf "/tmp/support-INC-2026-4102.tar.gz"
```
