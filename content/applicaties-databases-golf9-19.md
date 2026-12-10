---
id: appdb-devops-flyway-cli-migraties-repair
title: Flyway CLI in de praktijk: versiebeheer-migraties, baseline, checksum-fouten en flyway repair
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je met de Flyway CLI versiebeheer-migraties uitvoert, een bestaande database voorziet van een baseline en checksum-fouten oplost met flyway repair.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Flyway, SQL, PostgreSQL, CI/CD]
tags: [flyway, databasemigraties, baseline, checksum, repair, schema-history, ci-cd, versiebeheer]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-migratietools-flyway-liquibase-concept, database-schemawijzigingen-procedure, appdb-devops-liquibase-changelogs-rollback]
status: practice
errorcodes: []
source: Flyway Documentation | https://documentation.red-gate.com/fd | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Flyway beheer je databasewijzigingen als geordende SQL-scripts in versiebeheer zodat elke OTAP-omgeving exact dezelfde schemaversie draait. In dit artikel pas je `migrate`, `baseline`, `info`, `validate` en `repair` veilig toe in de praktijk.

## Werking en kernbegrippen

Flyway houdt uitgevoerde scripts bij in de tabel `flyway_schema_history`. Voor elk versiebeheer-script (`V1__init.sql`, `V2__add_index.sql`) berekent Flyway een CRC32-checksum. Zodra een reeds toegepast migratiebestand later wordt gewijzigd, weigert Flyway verdere migraties om stille afwijkingen tussen omgevingen te voorkomen.

| Commando | Functie | Wanneer inzetten |
| --- | --- | --- |
| `flyway info` | Toont status van alle migraties (Success, Pending, Failed) | Voor en na elke release ter controle |
| `flyway validate` | Vergelijkt lokale bestanden met checksums in `flyway_schema_history` | In CI/CD vóór uitrol naar acceptatie of productie |
| `flyway baseline` | Markeert een bestaande database als startversie zonder oude scripts uit te voeren | Eenmalig bij adoptie van Flyway op een bestaande database |
| `flyway migrate` | Voert alle openstaande (`Pending`) migraties op volgorde uit | Tijdens deployment of lokaal ontwikkelen |
| `flyway repair` | Verwijdert mislukte vermeldingen en synchroniseert checksums met huidige bestanden | Na een handmatig opgeloste fout of bewuste scriptcorrectie |

## Configuratie en commando's

Plaats de verbindingsgegevens en migratielocatie in `flyway.conf` en geef het wachtwoord bij voorkeur via een omgevingsvariabele (`FLYWAY_PASSWORD`) door in plaats van in platte tekst.

```ini change
# flyway.conf
flyway.url=jdbc:postgresql://db.example.local:5432/orders_db
flyway.user=example_app_user
flyway.locations=filesystem:./sql/migrations
flyway.baselineOnMigrate=false
flyway.validateOnMigrate=true
```

Een bestaande database die al tabellen bevat, voorzie je eerst eenmalig van een baseline op versie 1. Daarna voer je de nieuwe migraties gecontroleerd uit.

```bash safe
# Huidige status en checksums inspecteren zonder wijzigingen
flyway -configFiles=flyway.conf info
flyway -configFiles=flyway.conf validate
```

```bash change
# Eenmalig een bestaande database markeren op versie 1
flyway -configFiles=flyway.conf -baselineVersion=1 -baselineDescription="Initial baseline" baseline

# Openstaande migraties toepassen
flyway -configFiles=flyway.conf migrate

# Na een mislukte migratie of bewuste commentaarwijziging de historie herstellen
flyway -configFiles=flyway.conf repair
```

## Voorbeeld

Wanneer een ontwikkelaar per ongeluk een eerder uitgevoerd migratiescript aanpast, meldt `flyway validate` direct een checksum-afwijking.

```text output
Flyway Community Edition 10.20.0 by Redgate

Database: jdbc:postgresql://db.example.local:5432/orders_db (PostgreSQL 16.4)
ERROR: Validate failed: Migrations have failed validation
Migration checksum mismatch for migration version 2
-> Applied to database : -1482930124
-> Resolved locally    : 984120553
Either revert the changes to the migration, or run repair to update the schema history.
```

Controleer eerst met `git diff` wat er is veranderd. Als alleen witruimte of commentaar is aangepast en de database-inhoud klopt, werk je de checksum bij met `flyway repair`. Als er echte DDL-wijzigingen zijn toegevoegd, draai je die terug in `V2` en maak je een nieuw script `V3__...sql`.

## Veelvoorkomende fouten

- Een reeds op productie uitgevoerd `V`-script aanpassen in plaats van een nieuw versienummer aan te maken, waardoor `validate` faalt op alle omgevingen.
- `flyway repair` blind uitvoeren bij een mislukte migratie op MySQL (waar DDL impliciet commit), zonder eerst de half uitgevoerde tabelwijzigingen op te ruimen.
- `baselineOnMigrate=true` standaard aan laten staan in productie, waardoor een per ongeluk lege of verkeerde database stilletjes een baseline krijgt in plaats van een foutmelding.
- Enkel een onderstrepingsteken (`V2_add_col.sql`) gebruiken in plaats van een dubbel onderstrepingsteken (`V2__add_col.sql`), waardoor Flyway het bestand negeert.

## Controle achteraf

Verifieer na `migrate` of `repair` dat alle migraties op `Success` staan en dat de geschiedenis in de database overeenkomt met Git.

```sql safe
SELECT installed_rank, version, description, checksum, success, installed_on
FROM flyway_schema_history
ORDER BY installed_rank DESC
LIMIT 10;
```

---
id: appdb-devops-liquibase-changelogs-rollback
title: Liquibase XML/YAML changelogs, contexts, labels en gecontroleerde rollbacks uitvoeren
category: applicaties-databases
subcategory: Databasebeheer
description: Beschrijft hoe je Liquibase changelogs opbouwt in YAML of XML, omgevingsspecifieke wijzigingen stuurt met contexts en labels, en veilig terugdraait met rollback-commando's.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Liquibase, YAML, XML, SQL]
tags: [liquibase, changelog, changeset, contexts, labels, rollback, databasemigraties, databasechangelog]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-migratietools-flyway-liquibase-concept, appdb-devops-flyway-cli-migraties-repair, applicatie-versie-rollback-database-migratie-risico]
status: practice
errorcodes: []
source: Liquibase Documentation | https://docs.liquibase.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Liquibase biedt database-onafhankelijke changelogs in YAML, XML, JSON of geannoteerde SQL, inclusief ingebouwde rollback-ondersteuning. Met dit stappenplan organiseer je changesets per omgeving via contexts en labels en test je rollbacks voordat je naar productie uitrolt.

## Werking en kernbegrippen

Liquibase beheert uitgevoerde wijzigingen in de tabel `databasechangelog` en voorkomt gelijktijdige uitrol met een lock-rij in `databasechangeloglock`. Elke `changeSet` heeft een unieke combinatie van `id`, `author` en bestandspad. Voor standaard wijzigingen zoals `createTable` of `addColumn` genereert Liquibase automatisch een rollback, maar voor custom SQL of datamigraties definieer je zelf een `rollback`-blok.

| Concept | Doel | Voorbeeld |
| --- | --- | --- |
| `changeSet` | Kleinste atomaire eenheid van wijziging in een changelog | `id: 2026-001`, `author: dba_team` |
| `contextFilter` | Stelt op changeset-niveau in voor welke omgeving het geldt | `contextFilter: "test or acc"` |
| `labels` | Tagt changesets op feature of release; de aanroeper filtert met expressies | `labels: "release-2.4"` |
| `tag` | Markeert een stabiel herstelpunt in `databasechangelog` | `liquibase tag v2.4.0` |
| `rollback` | Draait changesets terug tot een tag, datum of aantal stappen | `liquibase rollback --tag=v2.4.0` |

## Configuratie en commando's

Schrijf een master-changelog in YAML die losse wijzigingsbestanden includeert, en voeg een expliciet rollback-blok toe waar nodig.

```yaml
# db/changelog/001-create-invoices.yaml
databaseChangeLog:
  - changeSet:
      id: 001-create-invoices
      author: dba_team
      labels: release-2.4
      changes:
        - createTable:
            tableName: invoices
            columns:
              - column:
                  name: id
                  type: bigint
                  autoIncrement: true
                  constraints:
                    primaryKey: true
                    nullable: false
              - column:
                  name: customer_email
                  type: varchar(255)
                  constraints:
                    nullable: false
      rollback:
        - dropTable:
            tableName: invoices
  - changeSet:
      id: 002-seed-test-invoice
      author: dba_team
      contextFilter: dev or test
      changes:
        - insert:
            tableName: invoices
            columns:
              - column:
                  name: customer_email
                  value: test.klant@example.com
      rollback:
        - delete:
            tableName: invoices
            where: customer_email = 'test.klant@example.com'
```

Gebruik eerst `update-sql` en `rollback-sql` om de gegenereerde SQL te inspecteren voordat je wijzigingen echt doorvoert.

```bash safe
# Gegenereerde SQL vooraf bekijken zonder uit te voeren
liquibase --changelog-file=db/changelog/001-create-invoices.yaml --contexts=prod update-sql
```

```bash change
# Tag zetten voor de huidige productiestatus
liquibase --changelog-file=db/changelog/001-create-invoices.yaml tag v2.3.9

# Migraties toepassen voor productie (slaat dev/test seed-changeset over)
liquibase --changelog-file=db/changelog/001-create-invoices.yaml --contexts=prod update

# Bij een incident gecontroleerd terugrollen naar de vorige tag
liquibase --changelog-file=db/changelog/001-create-invoices.yaml rollback --tag=v2.3.9
```

## Voorbeeld

Met `liquibase status --verbose` zie je direct welke changesets nog openstaan voor de gekozen context.

```text output
2 changesets have not been applied to example_app_user@jdbc:postgresql://db.example.local:5432/billing_db
     db/changelog/001-create-invoices.yaml::001-create-invoices::dba_team
     db/changelog/001-create-invoices.yaml::002-seed-test-invoice::dba_team
Liquibase command 'status' was executed successfully.
```

Wanneer je daarna `--contexts=prod` meegeeft, wordt alleen `001-create-invoices` toegepast en blijft de testdata uit productie weg.

## Veelvoorkomende fouten

- Een achtergebleven lock in `databasechangeloglock` na een afgebroken CI-job vergeten vrij te geven met `liquibase release-locks`, waardoor volgende deployments blijven hangen.
- `rollback` nooit testen in acceptatie, waardoor bij een productie-incident blijkt dat een custom SQL-changeset geen `rollback`-sectie bevat.
- `contextFilter` en `labels` door elkaar halen: bij `contextFilter` staat de logische expressie in de changeset, bij `labels` geeft de uitvoerder de expressie mee op de CLI.
- Het bestandspad van een changelog hernoemen zonder `logicalFilePath` in te stellen, waardoor Liquibase alle changesets opnieuw probeert uit te voeren.

## Controle achteraf

Controleer de uitgevoerde changesets, tags en lockstatus rechtstreeks in de Liquibase-systeemtabellen.

```sql safe
SELECT id, author, filename, dateexecuted, exectype, tag
FROM databasechangelog
ORDER BY orderexecuted DESC
LIMIT 10;

SELECT id, locked, lockgranted, lockedby
FROM databasechangeloglock;
```

---
id: appdb-devops-alembic-sqlalchemy-migraties
title: Python databasemigraties beheren met Alembic (autogenerate, upgrade, downgrade)
category: applicaties-databases
subcategory: Databasebeheer
description: Toont hoe je in Python-projecten met SQLAlchemy en Alembic automatisch migratiescripts genereert, controleert en uitvoert met upgrade en downgrade.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Alembic, SQLAlchemy, Python, PostgreSQL]
tags: [alembic, sqlalchemy, python, autogenerate, upgrade, downgrade, databasemigraties, orm]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-schemawijzigingen-procedure, appdb-devops-flyway-cli-migraties-repair, appdb-devops-prisma-drizzle-schema-beheer]
status: practice
errorcodes: []
source: Alembic Documentation | https://alembic.sqlalchemy.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Alembic is de standaard migratietool voor Python-applicaties op basis van SQLAlchemy. Je genereert daarmee gecontroleerde revisiescripts op basis van je ORM-modellen en past schemawijzigingen reproduceerbaar toe met `upgrade` en `downgrade`.

## Werking en kernbegrippen

Alembic vergelijkt de `Base.metadata` van je SQLAlchemy-modellen met het actuele databaseschema en schrijft het verschil weg als een Python-revisiebestand onder `alembic/versions/`. De actueel toegepaste revisie staat in de tabel `alembic_version`. Omdat `autogenerate` niet alles kan afleiden (zoals kolomhernoemingen of complexe data-updates), blijft handmatige review van elk gegenereerd script verplicht.

| Commando | Werking | Praktisch aandachtspunt |
| --- | --- | --- |
| `alembic init alembic` | Maakt configuratie (`alembic.ini`) en mapstructuur aan | Koppel daarna `target_metadata` in `alembic/env.py` |
| `alembic revision --autogenerate -m "..."` | Vergelijkt ORM-modellen met database en maakt revisiescript | Controleer altijd op onbedoelde `drop_column` + `add_column` |
| `alembic upgrade head` | Voert alle openstaande migraties uit tot de nieuwste revisie | Gebruik `--sql` om offline SQL te genereren voor DBA-review |
| `alembic downgrade -1` | Draait exact één revisie terug via de `downgrade()`-functie | Test vooraf op een staging-database |
| `alembic heads` | Toont alle actieve takken in de migratiehistorie | Meer dan één head duidt op een Git-mergeconflict tussen migraties |

## Configuratie en commando's

Koppel in `alembic/env.py` de metadata van je SQLAlchemy-modellen en lees de database-URL veilig uit een omgevingsvariabele.

```python
# Fragment in alembic/env.py
import os
from app.models import Base

target_metadata = Base.metadata

database_url = os.environ.get("DATABASE_URL")
if database_url:
    config.set_main_option("sqlalchemy.url", database_url)
```

Genereer daarna een nieuwe revisie, inspecteer het bestand en rol de migratie uit.

```bash safe
# Huidige revisie in de database en eventuele meerdere heads controleren
alembic current
alembic heads
```

```bash change
# Nieuwe migratie genereren op basis van aangepaste SQLAlchemy-modellen
alembic revision --autogenerate -m "add status index to orders"

# Migratie toepassen tot de laatste versie
alembic upgrade head

# Indien nodig één stap terugdraaien
alembic downgrade -1
```

In het gegenereerde revisiebestand controleer je expliciet de functies `upgrade()` en `downgrade()`.

```python
# alembic/versions/20261209_add_status_index.py
from alembic import op
import sqlalchemy as sa

revision = "9f3c2a1b4e7d"
down_revision = "4a8d1e6c9b20"

def upgrade() -> None:
    op.add_column("orders", sa.Column("status", sa.String(length=32), nullable=False, server_default="pending"))
    op.create_index("ix_orders_status", "orders", ["status"], unique=False)

def downgrade() -> None:
    op.drop_index("ix_orders_status", table_name="orders")
    op.drop_column("orders", "status")
```

## Voorbeeld

Bij een correcte uitrol logt Alembic exact welke overgang tussen revisies is uitgevoerd.

```text output
INFO  [alembic.runtime.migration] Context impl PostgresqlImpl.
INFO  [alembic.runtime.migration] Will assume transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade 4a8d1e6c9b20 -> 9f3c2a1b4e7d, add status index to orders
```

## Veelvoorkomende fouten

- Een kolom hernoemen in het SQLAlchemy-model en `autogenerate` blind uitvoeren, waardoor Alembic een `drop_column` en `add_column` genereert met dataverlies in plaats van `op.alter_column(..., new_column_name=...)`.
- Twee feature-branches maken elk een migratie met dezelfde `down_revision`, waardoor `alembic upgrade head` faalt met `Multiple head revisions are present`; los dit op met `alembic merge heads -m "merge migrations"`.
- Nieuwe modelbestanden niet importeren in `env.py`, waardoor `autogenerate` een leeg migratiescript aanmaakt.
- `compare_type=True` vergeten bij het wijzigen van kolomlengtes of datatypes, waardoor Alembic de wijziging niet opmerkt.

## Controle achteraf

Controleer de huidige revisie via de CLI en direct in de database om zeker te weten dat schema en revisietabel synchroon lopen.

```sql safe
SELECT version_num FROM alembic_version;
```

```bash safe
alembic check
```

---
id: appdb-devops-ef-core-migrations-productie
title: Entity Framework Core migraties veilig toepassen in productie met idempotente SQL-scripts
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit waarom Database.Migrate() bij opstarten risicovol is in productie en hoe je Entity Framework Core migraties veilig uitrolt via idempotente SQL-scripts of migration bundles.
kind: procedure
platform: SQL Server
difficulty: gemiddeld
tech: [Entity Framework Core, .NET, SQL Server, CI/CD]
tags: [ef-core, dotnet, migraties, idempotent, sql-script, migration-bundle, productie, orm]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-schemawijzigingen-procedure, applicatie-versie-rollback-database-migratie-risico, appdb-devops-expand-contract-zero-downtime]
status: practice
errorcodes: []
source: Microsoft Learn - EF Core Migrations | https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In .NET-applicaties is `context.Database.Migrate()` handig tijdens lokaal ontwikkelen, maar riskant in productie met meerdere applicatie-instanties en beperkte database-rechten. Met idempotente SQL-scripts of EF Core migration bundles scheid je schemawijzigingen veilig van het opstartproces van de applicatie.

## Werking en kernbegrippen

EF Core registreert uitgevoerde migraties in de tabel `__EFMigrationsHistory`. Wanneer je een idempotent SQL-script genereert, wikkelt EF Core elke migratie in een `IF NOT EXISTS (SELECT * FROM [__EFMigrationsHistory] WHERE [MigrationId] = ...)` controle. Daardoor kan het script veilig meerdere keren worden uitgevoerd zonder dubbele tabel- of kolomfouten.

| Methode | Geschikt voor | Voordelen | Risico's |
| --- | --- | --- | --- |
| `Database.Migrate()` bij opstarten | Alleen lokaal of single-instance dev | Geen losse pipeline-stap nodig | Race conditions bij meerdere pods, applicatie heeft DDL-rechten nodig |
| Idempotent SQL-script (`--idempotent`) | Productie met DBA-review en SQL-tooling | Volledig inzichtelijk vóór uitvoering, herhaalbaar | Vereist `sqlcmd` of vergelijkbare uitvoerder in CI/CD |
| EF Core Migration Bundle (`bundle`) | Geautomatiseerde CI/CD-pipelines | Zelfstandig uitvoerbaar bestand zonder .NET SDK op doelserver | Minder direct leesbaar dan platte SQL zonder vooraf gegenereerd script |

## Configuratie en commando's

Maak lokaal een migratie aan en genereer in de build-pipeline een idempotent SQL-script of een zelfstandige migration bundle.

```bash safe
# Overzicht van alle bekende migraties en hun status
dotnet ef migrations list --project src/OrderService.Data --startup-project src/OrderService.Api
```

```bash change
# Nieuwe migratie aanmaken tijdens ontwikkeling
dotnet ef migrations add AddInvoiceNumber --project src/OrderService.Data --startup-project src/OrderService.Api

# Idempotent SQL-script genereren voor productie-uitrol
dotnet ef migrations script --idempotent --output artifacts/migrations.sql --project src/OrderService.Data --startup-project src/OrderService.Api

# Alternatief: zelfstandige migration bundle bouwen voor CI/CD
dotnet ef migrations bundle --self-contained --output artifacts/efbundle --project src/OrderService.Data --startup-project src/OrderService.Api
```

Voer het gegenereerde script of de bundle tijdens de release-stap uit met een apart deployment-account dat wel DDL-rechten heeft, terwijl de applicatie zelf met minimale DML-rechten blijft draaien.

```bash change
# Uitvoeren van de bundle in de release-pipeline
./artifacts/efbundle --connection "Server=sql.example.local;Database=OrdersDb;User Id=deploy_user;Password=<wachtwoord>;Encrypt=True;"
```

## Voorbeeld

Een fragment uit een door `dotnet ef migrations script --idempotent` gegenereerd T-SQL-script toont de ingebouwde veiligheidscontrole per migratie.

```text output
BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261209101500_AddInvoiceNumber'
)
BEGIN
    ALTER TABLE [Orders] ADD [InvoiceNumber] nvarchar(64) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261209101500_AddInvoiceNumber'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261209101500_AddInvoiceNumber', N'8.0.10');
END;
GO

COMMIT;
GO
```

## Veelvoorkomende fouten

- `Database.Migrate()` in `Program.cs` laten staan op Kubernetes met meerdere replica's, waardoor twee pods tegelijk dezelfde migratie starten en deadlock- of object-already-exists-fouten veroorzaken.
- Een SQL-script genereren zonder `--idempotent`, waardoor een herstart van de release-pipeline faalt op reeds toegepaste migraties.
- De `ModelSnapshot.cs` handmatig weggooien of niet meecommitten in Git, waardoor volgende migraties het volledige schema opnieuw proberen aan te maken.
- Het applicatie-account lid maken van `db_owner` in productie in plaats van een gescheiden deployment-account te gebruiken.

## Controle achteraf

Controleer na het uitvoeren van het script of de bundle welke migraties geregistreerd staan in `__EFMigrationsHistory`.

```sql safe
SELECT TOP (10) MigrationId, ProductVersion
FROM dbo.__EFMigrationsHistory
ORDER BY MigrationId DESC;
```

---
id: appdb-devops-prisma-drizzle-schema-beheer
title: Node.js/TypeScript schemasynchronisatie en migraties met Prisma Migrate en Drizzle Kit
category: applicaties-databases
subcategory: Databasebeheer
description: Vergelijkt schema-first migraties met Prisma Migrate en TypeScript-first migraties met Drizzle Kit en laat zien welke commando's veilig zijn in ontwikkeling versus productie.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Prisma, Drizzle ORM, TypeScript, PostgreSQL]
tags: [prisma, drizzle, drizzle-kit, typescript, nodejs, databasemigraties, schema-beheer, orm]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-schemawijzigingen-procedure, appdb-devops-alembic-sqlalchemy-migraties, appdb-devops-schema-diff-drift-detectie]
status: practice
errorcodes: []
source: Prisma & Drizzle Documentation | https://www.prisma.io/docs/orm/prisma-migrate | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne Node.js- en TypeScript-applicaties beheren teams hun databaseschema vaak met Prisma Migrate of Drizzle Kit. Dit artikel laat zien hoe je het verschil tussen ontwikkel- en productiecommando's strikt bewaakt zodat je geen dataverlies veroorzaakt bij uitrol.

## Werking en kernbegrippen

Prisma gebruikt een eigen schemataal (`prisma/schema.prisma`) en slaat migratiehistorie op in `_prisma_migrations`. Drizzle ORM definieert tabellen direct in TypeScript (`src/db/schema.ts`), waarna `drizzle-kit` SQL-migratiebestanden en metadata in een `drizzle/`-map genereert en bijhoudt in `__drizzle_migrations`.

| Actie | Prisma Migrate | Drizzle Kit | Geschikt voor productie |
| --- | --- | --- | --- |
| Prototype-sync zonder historie | `npx prisma db push` | `npx drizzle-kit push` | Nee, alleen lokaal/dev |
| Migratiebestand genereren | `npx prisma migrate dev --name ...` | `npx drizzle-kit generate` | Alleen lokaal (commit naar Git) |
| Migraties uitrollen in CI/CD | `npx prisma migrate deploy` | `npx drizzle-kit migrate` | Ja, past alleen gecommitte SQL toe |
| Status controleren | `npx prisma migrate status` | `npx drizzle-kit check` | Ja, veilig en read-only |

## Configuratie en commando's

Bij Prisma definieer je het model in `prisma/schema.prisma`, maak je lokaal een migratie aan en rol je in productie uitsluitend uit met `migrate deploy`.

```bash safe
# Controleren of er openstaande of afwijkende migraties zijn
npx prisma migrate status
```

```bash change
# Lokaal: SQL-migratie aanmaken en toepassen (nooit in productie gebruiken)
npx prisma migrate dev --name add_customer_phone

# Productie / CI/CD: alleen bestaande migraties uit Git toepassen
npx prisma migrate deploy
```

Bij Drizzle Kit leg je de schemapaden vast in `drizzle.config.ts` en scheid je genereren en uitvoeren in twee stappen.

```typescript
// drizzle.config.ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

```bash change
# Lokaal: SQL-migratiebestand genereren op basis van schema.ts
npx drizzle-kit generate --name add_customer_phone

# Productie / CI/CD: gegenereerde migraties uitvoeren
npx drizzle-kit migrate
```

## Voorbeeld

`npx prisma migrate deploy` toont helder welke migraties nieuw worden toegepast en blokkeert wanneer een eerdere migratie in foutstatus staat.

```text output
Environment variables loaded from .env
Prisma schema loaded from prisma/schema.prisma
Datasource "db": PostgreSQL database "shop_db", schema "public" at "db.example.local:5432"

12 migrations found in prisma/migrations

Applying migration `20261209110500_add_customer_phone`

The following migration(s) have been applied:

migrations/
  └─ 20261209110500_add_customer_phone/
    └─ migration.sql

All migrations have been successfully applied.
```

## Veelvoorkomende fouten

- `prisma migrate dev` of `drizzle-kit push` uitvoeren in een productiepipeline, wat kan leiden tot interactieve prompts, een volledige databasereset of onomkeerbare `DROP`-statements.
- De map `prisma/migrations` of `drizzle/meta` opnemen in `.gitignore`, waardoor CI/CD de historie mist en migraties niet reproduceerbaar zijn.
- Een mislukte Prisma-migratie handmatig in de database repareren zonder daarna `npx prisma migrate resolve --applied <naam>` of `--rolled-back <naam>` uit te voeren.
- Vergeten om na een schemaverandering `npx prisma generate` uit te voeren tijdens de build, waardoor de TypeScript-client verouderde types gebruikt.

## Controle achteraf

Controleer de migratietabel in PostgreSQL om te bevestigen dat de nieuwste migratie zonder fouten is geregistreerd.

```sql safe
-- Voor Prisma
SELECT migration_name, finished_at, applied_steps_count
FROM _prisma_migrations
ORDER BY started_at DESC
LIMIT 5;
```

---
id: appdb-devops-expand-contract-zero-downtime
title: Het Expand-and-Contract patroon voor zero-downtime kolomhernoemingen en schemawijzigingen
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je met het Expand-and-Contract patroon brekende databasewijzigingen zoals kolomhernoemingen doorvoert zonder downtime tijdens rolling updates of blue-green deployments.
kind: concept
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, SQL, Zero-Downtime, Database DevOps]
tags: [expand-contract, zero-downtime, dual-write, backfill, schemawijziging, blue-green, backward-compatibility, migraties]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-blue-green-canary-database-compatibiliteit, applicatie-versie-rollback-database-migratie-risico, database-schemawijzigingen-procedure]
status: practice
errorcodes: []
source: PostgreSQL Documentation | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een directe `ALTER TABLE ... RENAME COLUMN` of `DROP COLUMN` breekt direct alle draaiende applicatie-instanties die nog de oude versie draaien. Met het Expand-and-Contract patroon splits je een brekende schemawijziging op in kleine, achterwaarts compatibele stappen zodat je zonder onderhoudsvenster kunt uitrollen.

## Werking en kernbegrippen

Tijdens een rolling update of blue-green deployment praten versie N en versie N+1 van de applicatie tijdelijk tegelijk tegen dezelfde database. Het Expand-and-Contract patroon (ook wel Parallel Change genoemd) zorgt ervoor dat het databaseschema in elke tussenstap zowel de oude als de nieuwe applicatie ondersteunt.

| Fase | Databasewijziging | Applicatiegedrag | Rollback-veiligheid |
| --- | --- | --- | --- |
| 1. Expand | Nieuwe kolom toevoegen (nullable) + eventueel trigger | Schrijft naar oud en nieuw (dual-write), leest nog uit oud | Volledig veilig |
| 2. Backfill | Bestaande rijen in kleine batches kopiëren van oud naar nieuw | Blijft dual-write uitvoeren | Volledig veilig |
| 3. Switch | Constraint `NOT NULL` toevoegen via `NOT VALID` + `VALIDATE` | Schakelt lezen over naar nieuwe kolom, schrijft naar beide | Veilig zolang dual-write actief blijft |
| 4. Contract | Oude kolom en trigger verwijderen | Gebruikt uitsluitend de nieuwe kolom | Pas uitvoeren na stabiele periode |

## Stappenplan

Stel dat kolom `fullname` in tabel `customers` zonder downtime moet worden hernoemd naar `display_name`.

```sql admin
-- Fase 1 (Expand): nieuwe kolom toevoegen zonder lange table lock
ALTER TABLE customers ADD COLUMN display_name varchar(200);
```

Rol daarna applicatieversie N+1 uit die bij `INSERT` en `UPDATE` zowel `fullname` als `display_name` vult (dual-write), of gebruik tijdelijk een lichte `BEFORE INSERT OR UPDATE` trigger als meerdere applicaties schrijven. Vul vervolgens historische rijen in kleine batches om lange locks en WAL-pieken te voorkomen.

```sql admin
-- Fase 2 (Backfill): herhaal per batch van 5.000 rijen tot 0 rijen geraakt worden
UPDATE customers
SET display_name = fullname
WHERE id IN (
  SELECT id
  FROM customers
  WHERE display_name IS NULL
  LIMIT 5000
);
```

Zodra alle rijen gevuld zijn en de applicatie leest uit `display_name`, voeg je de `NOT NULL`-garantie toe zonder een lange `ACCESS EXCLUSIVE` lock tijdens de tabelscan.

```sql admin
-- Fase 3 (Switch): check constraint eerst NOT VALID, daarna valideren met lichte lock
ALTER TABLE customers
  ADD CONSTRAINT chk_customers_display_name_not_null
  CHECK (display_name IS NOT NULL) NOT VALID;

ALTER TABLE customers
  VALIDATE CONSTRAINT chk_customers_display_name_not_null;
```

Pas nadat alle oude applicatie-instanties zijn gestopt en een rollback naar versie N niet meer nodig is, ruim je de oude kolom op.

```sql admin
-- Fase 4 (Contract): oude kolom definitief verwijderen
ALTER TABLE customers DROP COLUMN fullname;
```

## Voorbeeld

Tijdens de backfill controleer je na elke batch hoeveel rijen nog leeg zijn, zodat je de voortgang en belasting bewaakt.

```text output
UPDATE 5000
 remaining_nulls
-----------------
           15000
(1 row)

UPDATE 5000
 remaining_nulls
-----------------
           10000
(1 row)
```

## Veelvoorkomende fouten

- Een `UPDATE customers SET display_name = fullname;` in één grote transactie uitvoeren op miljoenen rijen, wat leidt tot tabel-bloat, replicatievertraging en lock-wachttijden.
- De Contract-fase (`DROP COLUMN`) in dezelfde release uitvoeren als de Expand-fase, waardoor lopende pods direct SQL-fouten (`column does not exist`) geven.
- Een directe `ALTER TABLE ... ALTER COLUMN display_name SET NOT NULL` gebruiken op een grote tabel zonder vooraf gevalideerde `CHECK`-constraint, wat schrijfverkeer blokkeert.
- Vergeten om ook rapportagequeries, views of ETL-jobs over te zetten naar de nieuwe kolomnaam voordat de oude kolom verdwijnt.

## Controle achteraf

Controleer vóór de Contract-fase of er nog lege waarden bestaan en of er nog actieve queries verwijzen naar de oude kolom.

```sql safe
SELECT count(*) AS remaining_nulls
FROM customers
WHERE display_name IS NULL;

SELECT query, calls
FROM pg_stat_statements
WHERE query ILIKE '%fullname%'
ORDER BY calls DESC
LIMIT 5;
```

---
id: appdb-devops-testcontainers-integratietests
title: Realistische database-integratietests draaien in CI/CD met Testcontainers
category: applicaties-databases
subcategory: Applicatiebeheer
description: Laat zien hoe je met Testcontainers tijdens integratietests automatisch een tijdelijke echte databasecontainer start, migraties uitvoert en na afloop netjes opruimt.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Testcontainers, Docker, PostgreSQL, CI/CD]
tags: [testcontainers, integratietests, docker, ci-cd, postgresql, testautomatisering, ephemeral-database, devops]
wp: [P2-K1-W3, B1-K3-W1]
related: [docker-compose-applicatiestack, appdb-devops-seeding-testdata-faker-scripts, appdb-devops-flyway-cli-migraties-repair]
status: practice
errorcodes: []
source: Testcontainers Documentation | https://testcontainers.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In-memory databases zoals SQLite of H2 wijken op SQL-dialect, transacties, JSONB-operatoren en locking sterk af van productie. Met Testcontainers start je vanuit je testsuite automatisch een echte PostgreSQL-, MySQL- of SQL Server-container op een vrije poort, waardoor je migraties en queries realistisch test.

## Werking en kernbegrippen

Testcontainers stuurt via de Docker-socket een tijdelijke container aan op een willekeurige lokale poort en wacht tot de database daadwerkelijk verbindingen accepteert (wait strategy). Een hulpcontainer genaamd Ryuk ruimt na afloop van de testrun alle gestarte containers en netwerken automatisch op, zelfs als een test crasht.

| Eigenschap | In-memory mock (SQLite/H2) | Gedeelde testdatabase | Testcontainers |
| --- | --- | --- | --- |
| SQL-compatibiliteit met productie | Laag (mist dialectspecifieke functies) | Hoog | Hoog (identieke image-versie) |
| Isolatie tussen parallelle testruns | Hoog | Laag (tests vervuilen elkaar) | Hoog (elke run eigen container) |
| Opstarttijd | Milliseconden | Geen opstarttijd | Enkele seconden (sneller met image-cache) |
| Vereiste infrastructuur | Geen | Beheerde testserver | Docker daemon in lokaal/CI |

## Configuratie en commando's

In Python (`pytest` met `testcontainers[postgres]`) start je één databasecontainer per testsessie, voer je direct je migraties uit en draai je elke test in een schone transactie.

```python
# tests/conftest.py
import pytest
import psycopg
from testcontainers.postgres import PostgresContainer

@pytest.fixture(scope="session")
def pg_url():
    with PostgresContainer("postgres:16-alpine") as postgres:
        url = postgres.get_connection_url().replace("postgresql+psycopg2://", "postgresql://")
        with psycopg.connect(url, autocommit=True) as conn:
            conn.execute("""
                CREATE TABLE orders (
                    id SERIAL PRIMARY KEY,
                    status TEXT NOT NULL,
                    total_cents INTEGER NOT NULL
                );
            """)
        yield url

def test_insert_and_query_order(pg_url):
    with psycopg.connect(pg_url) as conn:
        conn.execute("INSERT INTO orders (status, total_cents) VALUES ('paid', 4995)")
        row = conn.execute("SELECT status, total_cents FROM orders WHERE status = 'paid'").fetchone()
        assert row == ("paid", 4995)
```

Voer de integratietests lokaal of in een CI-runner met Docker-ondersteuning uit.

```bash safe
# Controleren of de Docker daemon bereikbaar is voor Testcontainers
docker info --format '{{.ServerVersion}}'

# Pytest draaien met duidelijke uitvoer
pytest -v tests/test_orders.py
```

Voor snellere PostgreSQL-testcontainers kun je in een CI-omgeving zonder duurzaamheidseis `fsync=off` meegeven als containercommando, omdat testdata na de run toch wordt weggegooid.

## Voorbeeld

Tijdens het draaien van de testsuite zie je dat Testcontainers het image ophaalt, de container start, de test uitvoert en de container direct weer verwijdert.

```text output
collected 1 item

tests/test_orders.py::test_insert_and_query_order Pulling image postgres:16-alpine
Container started: 8c2a4d19f0ab (mapped port 55412 -> 5432)
PASSED                                                                   [100%]

============================== 1 passed in 3.84s ===============================
```

## Veelvoorkomende fouten

- Voor elke individuele testcase een nieuwe databasecontainer starten in plaats van één container per testsessie (`scope="session"`), waardoor de testsuite minutenlang duurt.
- Een zwevende tag zoals `postgres:latest` gebruiken in plaats van de exacte productieversie (`postgres:16.4-alpine`), waardoor tests onverwacht breken na een major release.
- In GitLab CI of GitHub Actions vergeten de Docker-service of socket beschikbaar te stellen, met foutmelding `Could not find a valid Docker environment`.
- Hardcoded poort `5432` gebruiken in testcode in plaats van de dynamisch toegewezen poort op te vragen via `get_connection_url()`.

## Controle achteraf

Controleer na het afronden van de testsuite dat Ryuk alle tijdelijke testcontainers netjes heeft opgeruimd.

```bash safe
docker ps -a --filter "label=org.testcontainers=true"
```

---
id: appdb-devops-pgbench-sysbench-loadtest
title: Database-belastingstests uitvoeren met pgbench (PostgreSQL) en sysbench (MySQL)
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je realistische belastingstests uitvoert met pgbench voor PostgreSQL en sysbench voor MySQL/MariaDB om doorvoer (TPS) en latentie objectief te meten.
kind: procedure
platform: PostgreSQL
difficulty: gevorderd
tech: [pgbench, sysbench, PostgreSQL, MySQL]
tags: [pgbench, sysbench, loadtest, benchmark, tps, latentie, postgresql, mysql]
wp: [B1-K3-W2, P2-K1-W3]
related: [postgresql-psql-basis, mysql-mariadb-installatie-beheer-cli, appdb-devops-testcontainers-integratietests]
status: practice
errorcodes: []
source: PostgreSQL pgbench Documentation | https://www.postgresql.org/docs/current/pgbench.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je databaseparameters aanpast, hardware opschaalt of een nieuwe major versie uitrolt, wil je het effect op transacties per seconde (TPS) en latentie objectief meten. Met `pgbench` voor PostgreSQL en `sysbench` voor MySQL/MariaDB simuleer je reproduceerbare OLTP-belasting.

## Werking en kernbegrippen

Beide tools werken in drie fasen: voorbereiden van testtabellen (`prepare` / `-i`), uitvoeren van de belastingstest met een instelbaar aantal gelijktijdige verbindingen (`clients`/`threads`), en opruimen (`cleanup`). Voor een eerlijke meting moet de dataset bij voorkeur groter zijn dan `shared_buffers` of `innodb_buffer_pool_size`, tenzij je bewust een volledig in-memory profiel test.

| Parameter | `pgbench` (PostgreSQL) | `sysbench` (MySQL/MariaDB) | Betekenis |
| --- | --- | --- | --- |
| Datasetgrootte | `-s 50` (50 × 100.000 rijen) | `--tables=10 --table-size=100000` | Bepaalt schijf- en geheugenbeslag |
| Gelijktijdigheid | `-c 32 -j 4` (32 clients, 4 threads) | `--threads=32` | Aantal gelijktijdige databaseverbindingen |
| Testduur | `-T 120` (120 seconden) | `--time=120` | Lang genoeg om checkpoints en cache-opwarming te meten |
| Alleen-lezen profiel | `-S` (SELECT-only) | `oltp_read_only` | Test leesprestaties zonder schrijf-locks |
| Gemengd OLTP-profiel | Standaard (TPC-B-achtig) | `oltp_read_write` | Test combinatie van reads, updates en commits |

## Configuratie en commando's

Draai belastingstests altijd op een losse benchmark-database op een acceptatie- of testomgeving, nooit op een actieve productiedatabase.

```bash change
# PostgreSQL: testdatabase aanmaken en vullen met schaalfactor 50 (~750 MB)
createdb -h db-test.example.local -U example_app_user bench_db
pgbench -h db-test.example.local -U example_app_user -i -s 50 bench_db

# PostgreSQL: 120 seconden testen met 32 clients, 4 threads en voortgang per 10s
pgbench -h db-test.example.local -U example_app_user -c 32 -j 4 -T 120 -P 10 bench_db
```

Voor MySQL of MariaDB gebruik je de ingebouwde Lua-scripts van `sysbench` met `prepare`, `run` en `cleanup`.

```bash change
# MySQL/MariaDB: 10 tabellen met elk 100.000 rijen voorbereiden
sysbench oltp_read_write \
  --mysql-host=db-test.example.local \
  --mysql-user=example_app_user \
  --mysql-password=<wachtwoord> \
  --mysql-db=bench_db \
  --tables=10 --table-size=100000 prepare

# Belastingstest uitvoeren met 32 threads gedurende 120 seconden
sysbench oltp_read_write \
  --mysql-host=db-test.example.local \
  --mysql-user=example_app_user \
  --mysql-password=<wachtwoord> \
  --mysql-db=bench_db \
  --tables=10 --table-size=100000 \
  --threads=32 --time=120 --report-interval=10 run

# Testtabellen opruimen na afloop
sysbench oltp_read_write \
  --mysql-host=db-test.example.local \
  --mysql-user=example_app_user \
  --mysql-password=<wachtwoord> \
  --mysql-db=bench_db \
  --tables=10 cleanup
```

## Voorbeeld

De samenvatting van `pgbench` toont naast gemiddelde latentie vooral de TPS-waarde en eventuele verbindingsopbouwtijd.

```text output
pgbench (16.4)
transaction type: <builtin: TPC-B (sort of)>
scaling factor: 50
query mode: simple
number of clients: 32
number of threads: 4
duration: 120 s
number of transactions actually processed: 412890
number of failed transactions: 0 (0.000%)
latency average = 9.298 ms
latency stddev = 4.112 ms
initial connection time = 42.185 ms
tps = 3440.751204 (without initial connection time)
```

Let niet alleen op het gemiddelde: een lage gemiddelde latentie met een hoge standaardafwijking (`stddev`) of hoge p95/p99-latentie in `sysbench` wijst vaak op checkpoint-pieken of lock-contention.

## Veelvoorkomende fouten

- Een te korte testduur kiezen (bijvoorbeeld 10 seconden), waardoor alle data in RAM blijft en je checkpoints of InnoDB-flushing volledig mist.
- `pgbench` of `sysbench` op dezelfde server starten als de database met te veel threads, waardoor de benchmark-tool zelf CPU wegkaapt van de database.
- De standaard `pgbench` TPC-B-workload gebruiken als enige maatstaf voor een leesintensieve applicatie; gebruik voor eigen queries `-f custom_query.sql`.
- Meerdere configuratieparameters tegelijk aanpassen tussen twee runs, waardoor je niet weet welke wijziging de prestatiewinst of -daling veroorzaakte.

## Controle achteraf

Verifieer tijdens en direct na de run de database-statistieken en ruim de tijdelijke benchmark-database weer op.

```sql safe
-- PostgreSQL: cache-hitratio en deadlocks controleren in bench_db
SELECT datname, blks_hit, blks_read, deadlocks, xact_commit, xact_rollback
FROM pg_stat_database
WHERE datname = 'bench_db';
```

---
id: appdb-devops-schema-diff-drift-detectie
title: Schema-drift tussen OTAP-omgevingen opsporen met pg_dump --schema-only, mysqldiff of Atlas
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je ongewenste schemaverschillen (schema-drift) tussen ontwikkeling, acceptatie en productie opspoort met pg_dump, mysqldump en Atlas.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [PostgreSQL, MySQL, Atlas, Diff]
tags: [schema-drift, schema-diff, pg_dump, mysqldump, atlas, otap, databasebeheer, audit]
wp: [B1-K3-W1, B1-K3-W2]
related: [postgresql-psql-basis, mysql-mariadb-installatie-beheer-cli, database-schemawijzigingen-procedure]
status: practice
errorcodes: []
source: Atlas Schema Inspection Documentation | https://atlasgo.io/declarative/inspect | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer iemand tijdens een incident handmatig een index toevoegt of een kolomtype aanpast in productie zonder migratiescript, ontstaat schema-drift. Dat veroorzaakt later onverwachte deployment-fouten of prestatieverschillen tussen acceptatie en productie. Met schema-diff-tools spoor je deze afwijkingen snel en gestructureerd op.

## Werking en kernbegrippen

Schema-drift detectie vergelijkt de structuur (tabellen, kolommen, constraints, indexen, triggers) van twee databases zonder gebruikersdata te exporteren. Eenvoudige tekst-diffs op basis van `pg_dump --schema-only` of `mysqldump --no-data` werken overal zonder extra software, terwijl een gespecialiseerde tool zoals Atlas (`atlas schema diff`) semantische SQL-verschillen herkent en ruis zoals commentaar of kolomvolgorde negeert.

| Aanpak | Ondersteunde engines | Voordeel | Beperking |
| --- | --- | --- | --- |
| `pg_dump --schema-only` + `diff` | PostgreSQL | Standaard aanwezig, geen extra installatie | Gevoelig voor volgorde, eigenaars en commentaar |
| `mysqldump --no-data` + `diff` | MySQL / MariaDB | Standaard aanwezig, eenvoudig te scripten | `AUTO_INCREMENT`-tellers vervuilen de diff zonder filter |
| `atlas schema diff` | PostgreSQL, MySQL, MariaDB, SQLite, SQL Server | Semantische vergelijking en directe DDL-suggesties | Vereist installatie van Atlas CLI |

## Stappenplan

Voor PostgreSQL exporteer je van beide omgevingen uitsluitend de structuur zonder eigendoms- en rechtenregels (`--no-owner --no-privileges`), zodat je echte schemaverschillen ziet.

```bash safe
# PostgreSQL schema van acceptatie en productie exporteren
pg_dump --schema-only --no-owner --no-privileges \
  -h db-acc.example.local -U audit_ro orders_db > acc_schema.sql

pg_dump --schema-only --no-owner --no-privileges \
  -h db-prod.example.local -U audit_ro orders_db > prod_schema.sql

# Verschillen overzichtelijk tonen
diff -u acc_schema.sql prod_schema.sql
```

Voor MySQL of MariaDB exporteer je met `--no-data` en strip je de veranderlijke `AUTO_INCREMENT`-waarde uit de uitvoer voordat je vergelijkt.

```bash safe
# MySQL/MariaDB structuurexport zonder data en zonder AUTO_INCREMENT-ruis
mysqldump --no-data --routines --triggers --skip-comments \
  -h db-acc.example.local -u audit_ro -p orders_db \
  | sed 's/ AUTO_INCREMENT=[0-9]*//g' > acc_mysql.sql

mysqldump --no-data --routines --triggers --skip-comments \
  -h db-prod.example.local -u audit_ro -p orders_db \
  | sed 's/ AUTO_INCREMENT=[0-9]*//g' > prod_mysql.sql

diff -u acc_mysql.sql prod_mysql.sql
```

Met Atlas voer je een directe semantische vergelijking uit tussen twee databases en krijg je meteen het exacte DDL-verschil te zien.

```bash safe
# Semantische schema-diff tussen acceptatie en productie via Atlas
atlas schema diff \
  --from "postgres://audit_ro:<wachtwoord>@db-acc.example.local:5432/orders_db?sslmode=require" \
  --to "postgres://audit_ro:<wachtwoord>@db-prod.example.local:5432/orders_db?sslmode=require" \
  --dev-url "docker://postgres/16/dev"
```

## Voorbeeld

Atlas rapporteert alleen daadwerkelijke structurele afwijkingen als geldige SQL-statements.

```text output
-- Modify "orders" table
ALTER TABLE "public"."orders" ALTER COLUMN "reference_code" TYPE character varying(64);
-- Create index "idx_orders_created_at" to table: "orders"
CREATE INDEX "idx_orders_created_at" ON "public"."orders" ("created_at");
```

Hieruit blijkt direct dat productie een extra index en een bredere kolom `reference_code` heeft die nog niet in acceptatie (en waarschijnlijk niet in Git) staan.

## Veelvoorkomende fouten

- Vergelijken met twee verschillende versies van `pg_dump` of `mysqldump`, waardoor opmaakverschillen honderden valse meldingen opleveren.
- De gevonden afwijking handmatig terugdraaien op productie in plaats van de legitieme hotfix als nieuwe, idempotente migratie (`CREATE INDEX IF NOT EXISTS`) vast te leggen in versiebeheer.
- Een account met schrijfrechten gebruiken voor een periodieke drift-check in CI/CD in plaats van een read-only audit-account.
- Views, triggers of opgeslagen routines vergeten mee te nemen bij `mysqldump` (zonder `--routines --triggers`).

## Controle achteraf

Draai na het rechtzetten van de drift via een formele migratie dezelfde vergelijking nogmaals. Bij volledige synchronisatie geeft `diff` lege uitvoer met exitcode `0`, en meldt `atlas schema diff`: `Schemas are synced, no changes to be made.`

```bash safe
diff -u acc_schema.sql prod_schema.sql && echo "Geen schema-drift gedetecteerd"
```

---
id: appdb-devops-seeding-testdata-faker-scripts
title: Reproduceerbare testdata genereren en anonimiseren met seed-scripts en Faker
category: applicaties-databases
subcategory: Databasebeheer
description: Toont hoe je met deterministische seed-scripts en Python Faker realistische, AVG-veilige testdata genereert zonder echte persoonsgegevens uit productie te kopiëren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Faker, Python, SQL, PostgreSQL]
tags: [seeding, testdata, faker, anonimiseren, avg, reproduceerbaar, database-testing, sql]
wp: [B1-K3-W1, P2-K1-W3]
related: [database-testomgeving-maskeren-persoonsgegevens, appdb-devops-testcontainers-integratietests, postgresql-psql-basis]
status: practice
errorcodes: []
source: Faker Documentation | https://faker.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het kopiëren van een productiedatabase naar ontwikkeling of test is onder de AVG risicovol vanwege echte persoonsgegevens. Met een deterministisch seed-script op basis van Faker bouw je in seconden realistische, herhaalbare testdata op met Nederlandse namen, adressen en orderpatronen.

## Werking en kernbegrippen

Door een vaste beginwaarde (`seed`) in te stellen in zowel Faker als Python's `random`-module, genereert het script op elke machine en in elke CI-run exact dezelfde dataset. Voor hoge snelheid schrijf je records niet één voor één weg, maar gebundeld via `COPY` of batch-inserts met `ON CONFLICT DO NOTHING` zodat het script idempotent blijft.

| Techniek | Doel | Voordeel |
| --- | --- | --- |
| `Faker.seed(42)` + `random.seed(42)` | Deterministische generatie | Bugs en testcases zijn exact reproduceerbaar |
| `Faker("nl_NL")` | Lokalisatie voor Nederland | Realistische postcodes, straatnamen en telefoonnummers |
| `ON CONFLICT DO NOTHING` | Idempotent seeden | Script kan veilig opnieuw draaien zonder dubbele sleutels |
| `@example.test` domein voor e-mail | Voorkomen van echte mailverzending | Testmails kunnen nooit per ongeluk echte klanten bereiken |

## Configuratie en commando's

Installeer `faker` en `psycopg` in een virtuele Python-omgeving en maak een herbruikbaar seed-script `scripts/seed_test_db.py`.

```python
# scripts/seed_test_db.py
import os
import random
import psycopg
from faker import Faker

SEED = 202612
Faker.seed(SEED)
random.seed(SEED)
fake = Faker("nl_NL")

def main() -> None:
    db_url = os.environ["TEST_DATABASE_URL"]
    customers = []
    for idx in range(1, 501):
        email = f"klant.{idx}@example.test"
        customers.append((idx, fake.name(), email, fake.city(), fake.postcode()))

    with psycopg.connect(db_url) as conn:
        with conn.cursor() as cur:
            cur.executemany(
                """
                INSERT INTO customers (id, full_name, email, city, postal_code)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (id) DO NOTHING
                """,
                customers,
            )
        conn.commit()
    print(f"Seeding afgerond: {len(customers)} testklanten verwerkt met seed {SEED}.")

if __name__ == "__main__":
    main()
```

Voer het script gecontroleerd uit tegen uitsluitend de test- of ontwikkeldatabase en bouw een beveiliging in die uitvoering tegen productie blokkeert.

```bash change
# Uitvoeren tegen de lokale of acceptatie-testdatabase
export TEST_DATABASE_URL="postgresql://example_app_user:<wachtwoord>@db-test.example.local:5432/orders_test"
python3 scripts/seed_test_db.py
```

Voor bestaande tabellen in een gekopieerde testdatabase kun je kolommen met gevoelige gegevens ook direct in SQL overschrijven met synthetische waarden.

```sql admin
-- Bestaande persoonsgegevens in een testdatabase direct anonimiseren
UPDATE customers
SET
  full_name = 'Testgebruiker ' || id,
  email = 'anon.' || id || '@example.test',
  phone = '06-0000' || lpad((id % 10000)::text, 4, '0');
```

## Voorbeeld

Na het draaien van het seed-script bevestigt de uitvoer het aantal rijen en de gebruikte seed.

```text output
Seeding afgerond: 500 testklanten verwerkt met seed 202612.
```

Wanneer een collega hetzelfde script draait, krijgt klant `id = 1` exact dezelfde gegenereerde naam, stad en postcode, wat foutrapporten veel makkelijker reproduceerbaar maakt.

## Veelvoorkomende fouten

- `fake.email()` zonder domeinbeperking gebruiken op een testomgeving met een actieve SMTP-relay, waardoor testmails naar echte externe domeinen vertrekken; gebruik altijd gereserveerde RFC 2606-domeinen zoals `@example.test`.
- Alleen 10 testrijen aanmaken, waardoor query-plannen in test altijd een `Seq Scan` kiezen en ontbrekende indexen pas in productie zichtbaar worden.
- Vergeten om de PostgreSQL-sequence bij te werken (`SELECT setval(pg_get_serial_sequence('customers', 'id'), MAX(id)) FROM customers;`) na het invoegen van expliciete ID's, waardoor nieuwe inserts uit de applicatie falen met een duplicate key error.
- Geen omgevingsbeveiliging inbouwen in het seed-script, waardoor het per ongeluk met een productie-URL kan worden gestart.

## Controle achteraf

Controleer het aantal gegenereerde rijen, de verdeling van gegevens en verifieer dat geen enkel e-mailadres buiten `@example.test` valt.

```sql safe
SELECT
  count(*) AS total_customers,
  count(*) FILTER (WHERE email NOT LIKE '%@example.test') AS non_test_emails
FROM customers;
```
