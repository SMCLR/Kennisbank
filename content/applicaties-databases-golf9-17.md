---
id: appdb-cloud-azure-sql-dtu-vs-vcore
title: Azure SQL Database kiezen en schalen: DTU-model versus vCore en Serverless
category: applicaties-databases
subcategory: Databasebeheer
description: Legt het verschil uit tussen het DTU-model, vCore Provisioned en vCore Serverless in Azure SQL Database en laat zien hoe je een database kiest en schaalt.
kind: reference
platform: Azure SQL Database
difficulty: gemiddeld
tech: [Azure SQL Database, Azure CLI, T-SQL, Serverless]
tags: [azure-sql, dtu, vcore, serverless, schalen, compute-tier, auto-pause, cloud-database]
wp: [P2-K1-W3, B1-K3-W2]
related: [database-backupstrategie-rpo-rto, appdb-cloud-postgresql-flexible-server-azure, appdb-cloud-dms-database-migration-service]
status: practice
errorcodes: []
source: Microsoft Learn Azure SQL Documentation | https://learn.microsoft.com/en-us/azure/azure-sql/database/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het inrichten of opschalen van Azure SQL Database bepaalt het gekozen inkoopmodel zowel de voorspelbaarheid van de prestaties als de maandelijkse kosten. Dit artikel vergelijkt het DTU-model met vCore Provisioned en vCore Serverless en toont hoe je via Azure CLI en T-SQL de juiste capaciteit kiest en bewaakt.

## Werking en kernbegrippen

Azure SQL Database biedt twee inkoopmodellen: **DTU** (Database Transaction Unit) en **vCore** (virtual core). Het DTU-model bundelt CPU, geheugen en I/O in één vaste verhouding, wat eenvoudig is voor kleine tot middelgrote workloads. Het vCore-model scheidt rekenkracht en opslag en geeft controle over hardwaregeneratie, Azure Hybrid Benefit en service tiers zoals General Purpose, Business Critical en Hyperscale.

Binnen vCore General Purpose bestaat naast **Provisioned** ook de **Serverless** compute tier. Serverless schaalt vCores automatisch tussen een onder- en bovengrens op basis van werkelijk verbruik en kan de database na een inactieve periode automatisch pauzeren (`auto-pause`), zodat je alleen voor opslag betaalt.

| Kenmerk | DTU-model | vCore Provisioned | vCore Serverless |
| --- | --- | --- | --- |
| Schaalbaarheid | Vaste bundel CPU, RAM en I/O | Onafhankelijke CPU- en opslagkeuze | Automatisch schalen tussen min/max vCores |
| Pauzeren bij inactiviteit | Niet ondersteund | Niet ondersteund | Ondersteund via `auto-pause-delay` |
| Service tiers | Basic, Standard, Premium | General Purpose, Business Critical, Hyperscale | General Purpose en Hyperscale |
| Kostenmodel | Vast bedrag per uur | Vast bedrag per uur, Hybrid Benefit mogelijk | Per seconde op basis van vCore-verbruik |
| Beste inzet | Eenvoudige, stabiele kleine databases | Constante productieworkloads met hoge SLA | Intermitterende workloads, dev/test, rapportage |

## Configuratie en commando's

Bekijk eerst de huidige service tier en resourceconfiguratie van een bestaande Azure SQL Database via Azure CLI.

```bash safe
az sql db show \
  --resource-group rg-app-prod \
  --server sql-prod-weu-01 \
  --name db-orders \
  --query "{name:name, sku:currentSku, maxSizeBytes:maxSizeBytes, autoPauseDelay:autoPauseDelay}" \
  --output json
```

Schaal de database om van een DTU-profiel (bijvoorbeeld `S2`) naar vCore General Purpose Serverless met 0,5 tot 4 vCores en een auto-pause-vertraging van 60 minuten.

```bash change
az sql db update \
  --resource-group rg-app-prod \
  --server sql-prod-weu-01 \
  --name db-orders \
  --edition GeneralPurpose \
  --family Gen5 \
  --compute-model Serverless \
  --min-capacity 0.5 \
  --capacity 4 \
  --auto-pause-delay 60 \
  --max-size 32GB
```

Voor een constante productieworkload schakel je terug naar Provisioned vCore, zodat er geen opwarmvertraging optreedt na inactiviteit.

```bash change
az sql db update \
  --resource-group rg-app-prod \
  --server sql-prod-weu-01 \
  --name db-orders \
  --edition GeneralPurpose \
  --family Gen5 \
  --compute-model Provisioned \
  --capacity 4
```

Controleer binnen de database via T-SQL het recente CPU-, data-I/O- en log-I/O-verbruik om te bepalen of opschalen of overstappen naar vCore nodig is.

```sql safe
SELECT TOP (10)
    end_time,
    avg_cpu_percent,
    avg_data_io_percent,
    avg_log_write_percent,
    avg_memory_usage_percent
FROM sys.dm_db_resource_stats
ORDER BY end_time DESC;
```

## Voorbeeld

Na het opvragen van de SKU-configuratie toont Azure CLI de actuele vCore Serverless-instellingen.

```text output
{
  "autoPauseDelay": 60,
  "maxSizeBytes": 34359738368,
  "name": "db-orders",
  "sku": {
    "capacity": 4,
    "family": "Gen5",
    "name": "GP_S_Gen5",
    "size": null,
    "tier": "GeneralPurpose"
  }
}
```

De SKU-naam `GP_S_Gen5` bevestigt dat de database draait op General Purpose Serverless met Gen5-hardware en maximaal 4 vCores.

## Veelvoorkomende fouten

- Serverless gebruiken voor een applicatie die elke 5 minuten een healthcheck uitvoert, waardoor `auto-pause` nooit aanslaat en de kosten hoger uitvallen dan bij Provisioned.
- Geen retry-logica in de applicatie opnemen bij een gepauzeerde Serverless-database, waardoor de eerste verbinding na een pauze een login-timeout krijgt tijdens het hervatten.
- Tijdens piekuren schalen zonder rekening te houden met een korte verbindingsonderbreking bij het omzetten van de service tier.
- Alleen naar `avg_cpu_percent` kijken en `avg_log_write_percent` negeren, terwijl log-throttling de werkelijke bottleneck vormt.

## Controle achteraf

Verifieer na de wijziging via T-SQL welke service objective actief is en controleer of de applicatie zonder fouten opnieuw verbindt.

```sql safe
SELECT
    DATABASEPROPERTYEX(DB_NAME(), 'Edition') AS edition,
    DATABASEPROPERTYEX(DB_NAME(), 'ServiceObjective') AS service_objective,
    DATABASEPROPERTYEX(DB_NAME(), 'MaxSizeInBytes') AS max_size_bytes;
```

---
id: appdb-cloud-aws-rds-multi-az-read-replicas
title: AWS RDS Multi-AZ failover versus Read Replicas en Parameter Groups beheren
category: applicaties-databases
subcategory: Databasebeheer
description: Beschrijft het verschil tussen AWS RDS Multi-AZ voor hoge beschikbaarheid en Read Replicas voor leesschaling, inclusief het veilig beheren van DB Parameter Groups.
kind: procedure
platform: AWS RDS
difficulty: gemiddeld
tech: [AWS RDS, AWS CLI, PostgreSQL, MySQL]
tags: [aws-rds, multi-az, read-replica, failover, parameter-group, high-availability, replicatie]
wp: [P2-K1-W3, B1-K3-W2]
related: [database-replicatie-ha-concept, database-read-replicas-rapportagebelasting, appdb-cloud-dms-database-migration-service]
status: practice
errorcodes: []
source: AWS RDS Documentation | https://docs.aws.amazon.com/rds/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In AWS RDS worden Multi-AZ en Read Replicas regelmatig door elkaar gehaald, terwijl ze twee verschillende problemen oplossen. Met Multi-AZ borg je hoge beschikbaarheid met automatische failover, terwijl Read Replicas leesverkeer ontlasten. Daarnaast heb je aangepaste DB Parameter Groups nodig om database-instellingen veilig door te voeren zonder de standaardgroep te blokkeren.

## Werking en kernbegrippen

Een **Multi-AZ DB-instantie** onderhoudt een synchrone standby-replica in een andere Availability Zone. Applicaties kunnen niet direct op deze standby lezen; bij een storing of gepland onderhoud schakelt RDS automatisch het DNS-record van het endpoint om naar de standby. Een **Read Replica** gebruikt asynchrone replicatie en krijgt een eigen endpoint, geschikt voor rapportages, zoekopdrachten of cross-region disaster recovery.

Omdat de standaard DB Parameter Group in AWS RDS niet bewerkbaar is, maak je altijd een eigen parameter group aan. Parameters met `ApplyMethod` op `immediate` werken direct (dynamisch), terwijl `pending-reboot` pas actief wordt na een herstart van de instantie.

| Eigenschap | Multi-AZ DB Instance | Read Replica |
| --- | --- | --- |
| Replicatietype | Synchroon | Asynchroon |
| Leesverkeer op replica | Nee (alleen failover-standby) | Ja, via eigen DNS-endpoint |
| Automatische failover | Ja, met behoud van zelfde endpoint | Nee, handmatige promotie vereist |
| Cross-region ondersteuning | Nee (binnen één regio) | Ja, ook in andere AWS-regio |
| Doel | Hoge beschikbaarheid (HA) en RPO = 0 | Leesschaling en rapportage-ontlasting |

## Configuratie en commando's

Schakel Multi-AZ in op een bestaande RDS-instantie en maak daarna een Read Replica aan voor rapportageverkeer.

```bash change
aws rds modify-db-instance \
  --db-instance-identifier prod-pg-01 \
  --multi-az \
  --apply-immediately

aws rds create-db-instance-read-replica \
  --db-instance-identifier prod-pg-01-ro \
  --source-db-instance-identifier prod-pg-01 \
  --db-instance-class db.m6i.large \
  --no-publicly-accessible
```

Maak een eigen DB Parameter Group aan voor PostgreSQL 16, pas twee parameters aan (één dynamisch en één statisch) en koppel deze aan de primaire instantie.

```bash change
aws rds create-db-parameter-group \
  --db-parameter-group-name prod-pg16-custom \
  --db-parameter-group-family postgres16 \
  --description "Aangepaste productieparameters voor PostgreSQL 16"

aws rds modify-db-parameter-group \
  --db-parameter-group-name prod-pg16-custom \
  --parameters \
    "ParameterName=log_min_duration_statement,ParameterValue=500,ApplyMethod=immediate" \
    "ParameterName=max_connections,ParameterValue=300,ApplyMethod=pending-reboot"

aws rds modify-db-instance \
  --db-instance-identifier prod-pg-01 \
  --db-parameter-group-name prod-pg16-custom \
  --apply-immediately
```

Voer een geplande herstart met geforceerde failover uit tijdens een onderhoudsvenster om statische parameters te activeren en de Multi-AZ-failover te testen.

```bash change
aws rds reboot-db-instance \
  --db-instance-identifier prod-pg-01 \
  --force-failover
```

## Voorbeeld

Controleer na het wijzigen de status van Multi-AZ, de gekoppelde parameter group en eventuele openstaande herstarts.

```bash safe
aws rds describe-db-instances \
  --db-instance-identifier prod-pg-01 \
  --query "DBInstances[0].{MultiAZ:MultiAZ,AZ:AvailabilityZone,SecondaryAZ:SecondaryAvailabilityZone,ParamGroups:DBParameterGroups}" \
  --output json
```

```text output
{
  "AZ": "eu-west-1b",
  "MultiAZ": true,
  "ParamGroups": [
    {
      "DBParameterGroupName": "prod-pg16-custom",
      "ParameterApplyStatus": "in-sync"
    }
  ],
  "SecondaryAZ": "eu-west-1a"
}
```

De status `in-sync` bevestigt dat alle parameters uit `prod-pg16-custom` actief zijn, en de primaire instantie draait na de failover in `eu-west-1b`.

## Veelvoorkomende fouten

- `--apply-immediately` gebruiken op een productie-instantie bij een wijziging die een herstart of korte freeze triggert, in plaats van het onderhoudsvenster af te wachten.
- De nieuwe Parameter Group wel koppelen aan de primaire instantie, maar vergeten die ook aan de Read Replica te koppelen, waardoor afwijkend gedrag ontstaat.
- Replicatievertraging (`ReplicaLag`) op een Read Replica niet monitoren, waardoor rapportages verouderde data tonen na zware batch-updates.
- Applicaties met agressieve DNS-caching (zoals oudere JVM-instellingen) die na een Multi-AZ-failover blijven verbinden met het oude IP-adres.

## Controle achteraf

Controleer de status van zowel de primaire instantie als de Read Replica en verifieer in CloudWatch of `ReplicaLag` laag en stabiel blijft.

```bash safe
aws rds describe-db-instances \
  --db-instance-identifier prod-pg-01-ro \
  --query "DBInstances[0].{Status:DBInstanceStatus,Endpoint:Endpoint.Address,ReadReplicaSource:ReadReplicaSourceDBInstanceIdentifier}" \
  --output table
```

---
id: appdb-cloud-postgresql-flexible-server-azure
title: Azure Database for PostgreSQL Flexible Server: HA, back-ups en VNet-integratie
category: applicaties-databases
subcategory: PostgreSQL
description: Laat zien hoe je Azure Database for PostgreSQL Flexible Server inricht met Zone-Redundant High Availability, geautomatiseerde back-ups en private VNet-integratie.
kind: procedure
platform: Azure / PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, Azure CLI, Azure VNet, TLS]
tags: [azure-postgresql, flexible-server, high-availability, vnet-integratie, private-dns, pitr, backups]
wp: [P2-K1-W3, B1-K2-W2]
related: [postgresql-psql-basis, database-backupstrategie-rpo-rto, database-connection-tls-sslmode-verify-full]
status: practice
errorcodes: []
source: Microsoft Learn Azure Database for PostgreSQL | https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Azure Database for PostgreSQL Flexible Server vervangt het oudere Single Server-model en biedt fijnmazige controle over onderhoudsvensters, hoge beschikbaarheid en netwerkisolatie. In dit artikel richt je een productiewaardige server in met zone-redundante HA, Point-in-Time Recovery (PITR) en private toegang via een gedelegeerd subnet in een Azure VNet.

## Werking en kernbegrippen

Bij **VNet-integratie (Private Access)** krijgt de PostgreSQL-server uitsluitend een privé-IP-adres binnen een gedelegeerd subnet en een gekoppelde Private DNS Zone (`.private.postgres.database.azure.com`). Publieke toegang vanaf internet is volledig uitgeschakeld. Voor hoge beschikbaarheid biedt Flexible Server **ZoneRedundant** HA (standby in een andere Availability Zone) en **SameZone** HA (standby in dezelfde zone).

Back-ups worden automatisch gemaakt en opgeslagen met een instelbare bewaartermijn van 7 tot 35 dagen, met ondersteuning voor geo-redundante opslag (`--geo-redundant-backup Enabled`) voor herstel in een gepaarde regio.

| Onderdeel | Aanbevolen productie-instelling | Doel |
| --- | --- | --- |
| Netwerkmodel | Private Access (VNet-integratie) | Geen publieke blootstelling op poort 5432 |
| High Availability | `ZoneRedundant` | Automatische failover bij uitval van een Availability Zone |
| Back-upretentie | `14` tot `35` dagen + Geo-redundant | Point-in-Time Recovery (PITR) en regio-herstel |
| TLS-afdwinging | `require_secure_transport = ON` | Versleutelde clientverbindingen afdwingen |
| Compute SKU | General Purpose (`Standard_D4ds_v4` of hoger) | Balans tussen CPU, geheugen en IOPS |

## Configuratie en commando's

Maak een gedelegeerd subnet aan binnen een bestaand VNet en rol vervolgens de PostgreSQL Flexible Server uit met Zone-Redundant HA en geo-redundante back-ups.

```bash change
az network vnet subnet create \
  --resource-group rg-db-prod \
  --vnet-name vnet-prod-weu \
  --name snet-pg-flexible \
  --address-prefixes 10.20.4.0/26 \
  --delegations Microsoft.DBforPostgreSQL/flexibleServers

az postgres flexible-server create \
  --resource-group rg-db-prod \
  --name pg-prod-weu-01 \
  --location westeurope \
  --version 16 \
  --tier GeneralPurpose \
  --sku-name Standard_D4ds_v4 \
  --storage-size 128 \
  --high-availability ZoneRedundant \
  --zone 1 \
  --standby-zone 2 \
  --backup-retention 14 \
  --geo-redundant-backup Enabled \
  --vnet vnet-prod-weu \
  --subnet snet-pg-flexible \
  --private-dns-zone pg-prod-weu-01.private.postgres.database.azure.com \
  --admin-user pgadmin_prod \
  --admin-password "<sterk-wachtwoord>"
```

Stel serverparameters in zodat TLS verplicht blijft en trage queries gelogd worden.

```bash change
az postgres flexible-server parameter set \
  --resource-group rg-db-prod \
  --server-name pg-prod-weu-01 \
  --name require_secure_transport \
  --value ON

az postgres flexible-server parameter set \
  --resource-group rg-db-prod \
  --server-name pg-prod-weu-01 \
  --name log_min_duration_statement \
  --value 1000
```

Voer indien nodig een Point-in-Time Restore uit naar een nieuwe server om data te herstellen zonder de productieserver te overschrijven.

```bash change
az postgres flexible-server restore \
  --resource-group rg-db-prod \
  --name pg-prod-weu-01-restore \
  --source-server pg-prod-weu-01 \
  --restore-time "2026-12-09T10:15:00Z"
```

## Voorbeeld

Controleer na het uitrollen de status van HA, netwerkconfiguratie en back-upinstellingen met `az postgres flexible-server show`.

```bash safe
az postgres flexible-server show \
  --resource-group rg-db-prod \
  --name pg-prod-weu-01 \
  --query "{fqdn:fullyQualifiedDomainName, haState:highAvailability.state, mode:highAvailability.mode, backupDays:backup.backupRetentionDays, geoBackup:backup.geoRedundantBackup}" \
  --output json
```

```text output
{
  "backupDays": 14,
  "fqdn": "pg-prod-weu-01.postgres.database.azure.com",
  "geoBackup": "Enabled",
  "haState": "Healthy",
  "mode": "ZoneRedundant"
}
```

De waarde `haState: "Healthy"` bevestigt dat de synchrone standby-instantie in zone 2 actief is en gereed staat voor failover.

## Veelvoorkomende fouten

- Een te klein subnet kiezen (bijvoorbeeld `/29`), waardoor uitbreiding, failover of extra servers geen IP-adressen meer kunnen toewijzen; gebruik minimaal een `/27` of `/26`.
- De Private DNS Zone niet koppelen aan het VNet van de applicatieservers, waardoor de FQDN niet wordt omgezet naar het privé-IP-adres.
- Geo-redundante back-ups achteraf willen inschakelen; deze instelling moet bij het aanmaken van de server worden gekozen.
- Proberen te verbinden vanaf een lokale werkplek zonder VPN, ExpressRoute of bastion-host terwijl Private Access actief is.

## Controle achteraf

Test de versleutelde verbinding vanaf een VM of container binnen hetzelfde VNet met `psql` en verifieer TLS.

```bash safe
psql "host=pg-prod-weu-01.postgres.database.azure.com port=5432 dbname=postgres user=pgadmin_prod sslmode=verify-full" \
  -c "SELECT version(), ssl_is_used();"
```

---
id: appdb-cloud-cosmosdb-partition-key-ru
title: Azure Cosmos DB partition keys, Request Units (RU/s) en consistentieniveaus beheren
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe je in Azure Cosmos DB een schaalbare partition key kiest, Request Units (RU/s) beheert en het juiste consistentieniveau selecteert.
kind: concept
platform: Azure Cosmos DB
difficulty: gevorderd
tech: [Azure Cosmos DB, Azure CLI, NoSQL, JSON]
tags: [cosmosdb, partition-key, request-units, ru, hot-partition, consistentie, autoscale, nosql]
wp: [P2-K1-W3, B1-K3-W2]
related: [nosql-redis-mongodb-concepten, appdb-cloud-dynamodb-gsi-lsi-capacity, appdb-cloud-firestore-security-rules-indexen]
status: practice
errorcodes: []
source: Microsoft Learn Azure Cosmos DB Documentation | https://learn.microsoft.com/en-us/azure/cosmos-db/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Prestatieproblemen en onverwachte kosten in Azure Cosmos DB ontstaan bijna altijd door een slecht gekozen partition key of te ruim ingekochte Request Units (RU/s). Dit artikel legt uit hoe logische en fysieke partities werken, hoe je RU/s optimaliseert en welk consistentieniveau past bij jouw applicatie.

## Werking en kernbegrippen

Cosmos DB verdeelt documenten op basis van de **partition key** over logische partities (maximaal 20 GB per logische partitie), die door het platform automatisch worden ondergebracht op fysieke partities. Een goede partition key heeft een hoge kardinaliteit en spreidt lees- en schrijfbewerkingen gelijkmatig. Komt een groot deel van het verkeer op één sleutelwaarde terecht, dan ontstaat een **hot partition** met `429 Too Many Requests`-fouten.

Elke databaseoperatie verbruikt **Request Units (RU)**, een genormaliseerde maat voor CPU, geheugen en IOPS. Een point read van een 1 KB-document kost circa 1 RU, terwijl cross-partition queries veel meer RU's verbruiken. Daarnaast biedt Cosmos DB vijf consistentieniveaus die een afweging maken tussen latentie, beschikbaarheid en data-actualiteit.

| Consistentieniveau | Garantie | Latentie en RU-kosten | Typisch gebruik |
| --- | --- | --- | --- |
| `Strong` | Altijd de meest recente gecommitte schrijfactie | Hoogste latentie, dubbele lees-RU's | Financiële transacties binnen één regio |
| `BoundedStaleness` | Maximale achterstand in versies of tijd | Hoger dan Session, voorspelbaar | Voorraadbeheer, multi-region rapportage |
| `Session` (standaard) | Read-your-writes binnen dezelfde sessie | Lage latentie, lage kosten | Veruit de meeste web- en mobiele apps |
| `ConsistentPrefix` | Leest nooit data uit volgorde | Zeer laag | Tijdlijnen, reacties, audit-feeds |
| `Eventual` | Geen volgordegarantie, convergeert uiteindelijk | Laagste latentie en kosten | Tellers, likes, niet-kritische telemetrie |

## Configuratie en commando's

Maak een Cosmos DB-container aan met een hiërarchische partition key (`/tenantId` en `/orderId`) en Autoscale-throughput (tussen 400 en 4000 RU/s) om zowel multi-tenant-isolatie als de 20 GB-limiet per logische partitie te omzeilen.

```bash change
az cosmosdb sql container create \
  --resource-group rg-cosmos-prod \
  --account-name cosmos-orders-weu \
  --database-name OrdersDB \
  --name Orders \
  --partition-key-path "/tenantId" "/orderId" \
  --partition-key-version 2 \
  --max-throughput 4000
```

Controleer de huidige throughput-instellingen en het consistentieniveau van het Cosmos DB-account.

```bash safe
az cosmosdb sql container throughput show \
  --resource-group rg-cosmos-prod \
  --account-name cosmos-orders-weu \
  --database-name OrdersDB \
  --name Orders \
  --output json

az cosmosdb show \
  --resource-group rg-cosmos-prod \
  --name cosmos-orders-weu \
  --query "consistencyPolicy" \
  --output json
```

Schrijf queries die altijd op de partition key filteren, zodat Cosmos DB ze naar één fysieke partitie kan routeren.

```sql safe
SELECT c.id, c.status, c.totalAmount
FROM c
WHERE c.tenantId = 'tenant-1042'
  AND c.status = 'SHIPPED';
```

## Voorbeeld

De uitvoer van `throughput show` toont dat Autoscale actief is en automatisch schaalt tussen 10 procent en 100 procent van de ingestelde bovengrens.

```text output
{
  "resource": {
    "autoscaleSettings": {
      "maxThroughput": 4000
    },
    "minimumThroughput": "400",
    "throughput": 400
  }
}
```

Bij lage belasting betaal je voor 400 RU/s; bij een piek schaalt de container direct zonder handmatige tussenkomst op tot 4000 RU/s.

## Veelvoorkomende fouten

- Een partition key met lage kardinaliteit kiezen (zoals `status` of `country`), waardoor een paar fysieke partities alle belasting krijgen en `429`-fouten optreden.
- De partition key achteraf willen wijzigen; een partition key is onveranderlijk en vereist migratie naar een nieuwe container.
- Standaard elk veld automatisch indexeren bij schrijfintensieve containers, wat de schrijf-RU's flink verhoogt zonder dat die velden ooit doorzocht worden.
- `Strong` consistency kiezen voor een wereldwijd gerepliceerde applicatie, waardoor schrijflatentie sterk oploopt door synchrone replicatie over regio's.

## Controle achteraf

Controleer in Azure Monitor of via de response header `x-ms-request-charge` hoeveel RU's de meest gebruikte queries verbruiken en of `NormalizedRUConsumption` onder de 80 procent blijft.

```bash safe
az monitor metrics list \
  --resource "/subscriptions/<subscription-id>/resourceGroups/rg-cosmos-prod/providers/Microsoft.DocumentDB/databaseAccounts/cosmos-orders-weu" \
  --metric "NormalizedRUConsumption" \
  --interval PT5M \
  --output table
```

---
id: appdb-cloud-dynamodb-gsi-lsi-capacity
title: Amazon DynamoDB: partition/sort keys, GSI, on-demand versus provisioned capacity
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe je in Amazon DynamoDB tabellen ontwerpt met partition en sort keys, Global Secondary Indexes inzet en kiest tussen On-Demand en Provisioned capacity.
kind: reference
platform: AWS DynamoDB
difficulty: gemiddeld
tech: [Amazon DynamoDB, AWS CLI, NoSQL, JSON]
tags: [dynamodb, partition-key, sort-key, gsi, lsi, on-demand, provisioned, rcu, wcu]
wp: [P2-K1-W3, B1-K3-W2]
related: [nosql-redis-mongodb-concepten, appdb-cloud-cosmosdb-partition-key-ru, appdb-cloud-firestore-security-rules-indexen]
status: practice
errorcodes: []
source: AWS DynamoDB Developer Guide | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Amazon DynamoDB levert constante milliseconden-latentie op elke schaal, maar alleen wanneer het tabelontwerp aansluit op de querypatronen van de applicatie. Dit artikel behandelt het ontwerp van primaire sleutels, het verschil tussen GSI en LSI en de keuze tussen On-Demand en Provisioned capacity.

## Werking en kernbegrippen

Elke DynamoDB-tabel heeft een **Partition Key** (hash key) en optioneel een **Sort Key** (range key). Samen vormen ze een samengestelde primaire sleutel waarmee je items per entiteit kunt groeperen en met `Query` op een bereik (`BEGINS_WITH`, `BETWEEN`) kunt ophalen zonder een kostbare volledige `Scan`.

Voor alternatieve toegangspatronen gebruik je secundaire indexen. Een **Global Secondary Index (GSI)** mag een volledig eigen partition en sort key hebben, kan achteraf worden aangemaakt en repliceert asynchroon (eventual consistency). Een **Local Secondary Index (LSI)** deelt altijd de partition key van de basistabel, moet bij het aanmaken van de tabel worden gedefinieerd en ondersteunt sterk consistente leesacties.

| Capaciteitsmodus | Verrekening | Voordelen | Aandachtspunten |
| --- | --- | --- | --- |
| `PAY_PER_REQUEST` (On-Demand) | Per gelezen/geschreven request unit | Geen capaciteitsplanning, vangt pieken direct op | Duurder bij stabiele, voorspelbare hoge belasting |
| `PROVISIONED` | Vast aantal RCU en WCU per seconde | Goedkoper bij stabiel verkeer, te combineren met Auto Scaling | Kans op `ProvisionedThroughputExceededException` bij plotselinge pieken |

## Configuratie en commando's

Maak een DynamoDB-tabel aan voor klantorders met `customer_id` als partition key, `order_date#order_id` als sort key, een GSI op `status` en On-Demand capaciteit.

```bash change
aws dynamodb create-table \
  --table-name prod-orders \
  --attribute-definitions \
    AttributeName=customer_id,AttributeType=S \
    AttributeName=order_key,AttributeType=S \
    AttributeName=status,AttributeType=S \
    AttributeName=updated_at,AttributeType=S \
  --key-schema \
    AttributeName=customer_id,KeyType=HASH \
    AttributeName=order_key,KeyType=RANGE \
  --global-secondary-indexes '[
    {
      "IndexName": "gsi-status-updated",
      "KeySchema": [
        {"AttributeName": "status", "KeyType": "HASH"},
        {"AttributeName": "updated_at", "KeyType": "RANGE"}
      ],
      "Projection": {"ProjectionType": "INCLUDE", "NonKeyAttributes": ["total_amount"]}
    }
  ]' \
  --billing-mode PAY_PER_REQUEST
```

Voer een gerichte query uit op de GSI en vraag met `--return-consumed-capacity` direct het verbruik op.

```bash safe
aws dynamodb query \
  --table-name prod-orders \
  --index-name gsi-status-updated \
  --key-condition-expression "#s = :statusVal AND updated_at >= :since" \
  --expression-attribute-names '{"#s": "status"}' \
  --expression-attribute-values '{
    ":statusVal": {"S": "PENDING"},
    ":since": {"S": "2026-12-01T00:00:00Z"}
  }' \
  --return-consumed-capacity TOTAL
```

Schakel een volwassen tabel met voorspelbaar verkeer om naar Provisioned capacity.

```bash change
aws dynamodb update-table \
  --table-name prod-orders \
  --billing-mode PROVISIONED \
  --provisioned-throughput ReadCapacityUnits=50,WriteCapacityUnits=25 \
  --global-secondary-index-updates '[
    {
      "Update": {
        "IndexName": "gsi-status-updated",
        "ProvisionedThroughput": {"ReadCapacityUnits": 25, "WriteCapacityUnits": 25}
      }
    }
  ]'
```

## Voorbeeld

De query op de GSI geeft de gevonden items terug inclusief het exacte capaciteitsverbruik in `ConsumedCapacity`.

```text output
{
  "Items": [
    {
      "customer_id": {"S": "cust-8821"},
      "order_key": {"S": "2026-12-09#ord-4410"},
      "status": {"S": "PENDING"},
      "updated_at": {"S": "2026-12-09T09:12:00Z"},
      "total_amount": {"N": "149.95"}
    }
  ],
  "Count": 1,
  "ScannedCount": 1,
  "ConsumedCapacity": {
    "TableName": "prod-orders",
    "CapacityUnits": 0.5
  }
}
```

Omdat `Count` gelijk is aan `ScannedCount` en de query via de GSI loopt, kostte de opvraging slechts 0,5 RCU.

## Veelvoorkomende fouten

- `Scan` gebruiken met een `FilterExpression` in productie; DynamoDB leest eerst de hele tabel en filtert pas achteraf, wat veel RCU's kost.
- Een GSI met `ProjectionType: ALL` aanmaken terwijl maar twee velden nodig zijn, wat opslagkosten en schrijfkosten onnodig verdubbelt.
- Bij Provisioned capacity de WCU van de GSI lager zetten dan de schrijfsnelheid van de basistabel, waardoor GSI-throttling de schrijfacties op de basistabel afremt.
- Een LSI gebruiken op een tabel waar één partition key meer dan 10 GB aan items kan bevatten (de harde limiet per item collection bij LSI's).

## Controle achteraf

Controleer de tabelstatus, het billing-mode-type en de status van elke GSI via `describe-table`.

```bash safe
aws dynamodb describe-table \
  --table-name prod-orders \
  --query "Table.{Status:TableStatus,BillingMode:BillingModeSummary.BillingMode,GSIs:GlobalSecondaryIndexes[].{Name:IndexName,Status:IndexStatus}}" \
  --output json
```

---
id: appdb-cloud-firestore-security-rules-indexen
title: Google Cloud Firestore datamodellering, samengestelde indexen en Security Rules
category: applicaties-databases
subcategory: NoSQL
description: Legt uit hoe je documenten en subcollecties modelleert in Google Cloud Firestore, samengestelde indexen beheert en toegang afdwingt met Security Rules.
kind: procedure
platform: Google Cloud / Firestore
difficulty: gemiddeld
tech: [Google Cloud Firestore, Firebase CLI, JSON, Security Rules]
tags: [firestore, nosql, security-rules, samengestelde-index, subcollecties, datamodellering, gcp]
wp: [P2-K1-W3, B1-K2-W2]
related: [nosql-redis-mongodb-concepten, appdb-cloud-cosmosdb-partition-key-ru, appdb-cloud-dynamodb-gsi-lsi-capacity]
status: practice
errorcodes: []
source: Google Cloud Firestore Documentation | https://cloud.google.com/firestore/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Google Cloud Firestore bepalen het datamodel, de indexen en de Security Rules direct of een applicatie snel, betaalbaar en veilig blijft bij groeiend gebruik. Dit artikel behandelt het verschil tussen geneste objecten en subcollecties, het declaratief beheren van samengestelde indexen en het schrijven van strikte Security Rules.

## Werking en kernbegrippen

Firestore slaat gegevens op als documenten (maximaal 1 MiB per document) binnen collecties. Omdat leesoperaties per document worden afgerekend en Firestore altijd hele documenten ophaalt, is de keuze tussen **inbedden** (maps/arrays in het document) en **subcollecties** cruciaal. Gegevens die onbegrensd groeien, zoals reacties of auditregels, horen in een subcollectie.

Voor simpele gelijkheidsfilters maakt Firestore automatisch single-field-indexen aan. Zodra je filters combineert met een ongelijkheid (`>`, `<`) of sortering (`orderBy`) op een ander veld, is een **samengestelde index (composite index)** vereist. Toegang vanuit web- en mobiele clients wordt rechtstreeks in de database afgedwongen via **Firestore Security Rules** op basis van `request.auth` en `resource.data`.

| Modellering / Onderdeel | Gebruik wanneer | Limiet of aandachtspunt |
| --- | --- | --- |
| Ingebed object (map) | Vaste, kleine metadata die altijd samen gelezen wordt | Maximale documentgrootte is 1 MiB |
| Subcollectie | Onbegrensde lijsten (orders, berichten, logs) | Aparte query nodig; voorkomt documentgroei |
| Root-collectie met referentie | Data die over meerdere entiteiten heen gezocht moet worden | Vereist extra query of gecontroleerde denormalisatie |
| Samengestelde index | Combinatie van meerdere `where`- en `orderBy`-clausules | Verhoogt opslag en schrijfkosten per geïndexeerd veld |

## Configuratie en commando's

Definieer samengestelde indexen versiebeheerd in `firestore.indexes.json`, bijvoorbeeld om openstaande tickets per team op aanmaakdatum te sorteren.

```json
{
  "indexes": [
    {
      "collectionGroup": "tickets",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "teamId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

Schrijf strikte Security Rules in `firestore.rules` waarbij gebruikers alleen documenten van hun eigen organisatie mogen lezen en alleen eigen tickets mogen aanmaken met verplichte velden.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }

    function belongsToOrg(orgId) {
      return isSignedIn() && request.auth.token.orgId == orgId;
    }

    match /organizations/{orgId}/tickets/{ticketId} {
      allow read: if belongsToOrg(orgId);
      allow create: if belongsToOrg(orgId)
        && request.resource.data.keys().hasAll(['title', 'status', 'createdAt', 'ownerUid'])
        && request.resource.data.ownerUid == request.auth.uid
        && request.resource.data.status == 'open';
      allow update: if belongsToOrg(orgId)
        && resource.data.ownerUid == request.auth.uid;
      allow delete: if false;
    }
  }
}
```

Rol de indexen en Security Rules gecontroleerd uit met de Firebase CLI of bekijk bestaande indexen met `gcloud`.

```bash change
firebase deploy --only firestore:rules,firestore:indexes
```

```bash safe
gcloud firestore indexes composite list --database="(default)"
```

## Voorbeeld

Na het uitrollen bevestigt `gcloud firestore indexes composite list` dat de samengestelde index actief is.

```text output
NAME: projects/app-prod-eu/databases/(default)/collectionGroups/tickets/indexes/CICAgNjQpoEK
STATE: READY
QUERY_SCOPE: COLLECTION
FIELDS:
- fieldPath: teamId
  order: ASCENDING
- fieldPath: status
  order: ASCENDING
- fieldPath: createdAt
  order: DESCENDING
```

De status `READY` geeft aan dat de query zonder `FAILED_PRECONDITION`-fout kan draaien.

## Veelvoorkomende fouten

- Tijdelijke testregels zoals `allow read, write: if true;` in productie laten staan, waardoor iedereen zonder authenticatie de hele database kan uitlezen of wissen.
- Vergeten dat Security Rules geen filters zijn: een clientquery moet dezelfde voorwaarden bevatten als de regel (bijvoorbeeld `where('ownerUid', '==', uid)`), anders weigert Firestore de hele query.
- Onbegrensde arrays in één document opslaan, waardoor de limiet van 1 MiB of de schrijf-limiet van 1 schrijfactie per seconde op een hot document wordt overschreden.
- Handmatig indexen aanklikken in de console zonder `firestore.indexes.json` bij te werken, waardoor de volgende deployment die indexen weer verwijdert.

## Controle achteraf

Test de Security Rules lokaal met de Firestore Emulator Suite voordat je uitrolt en controleer de actieve indexen in de productieomgeving.

```bash safe
firebase emulators:exec --only firestore "npm test"
```

---
id: appdb-cloud-bigquery-partitioning-clustering
title: Google BigQuery kosten en prestaties optimaliseren met partitioning en clustering
category: applicaties-databases
subcategory: Databasebeheer
description: Laat zien hoe je in Google BigQuery gescande bytes en querykosten drastisch verlaagt door tabellen slim te partitioneren en te clusteren.
kind: procedure
platform: Google BigQuery
difficulty: gemiddeld
tech: [Google BigQuery, SQL, bq CLI, Data Warehouse]
tags: [bigquery, partitioning, clustering, kostenoptimalisatie, data-warehouse, sql, gcp, analytics]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-cloud-snowflake-warehouses-time-travel, database-read-replicas-rapportagebelasting]
status: practice
errorcodes: []
source: Google Cloud BigQuery Documentation | https://cloud.google.com/bigquery/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het on-demand prijsmodel van Google BigQuery betaal je per terabyte aan gescande gegevens. Een enkele onbegrensde `SELECT *` op een grote gebeurtenistabel kan onnodig veel kosten veroorzaken. Met partitioning en clustering beperk je het aantal gelezen blokken, verlaag je de kosten en versnel je analytische queries aanzienlijk.

## Werking en kernbegrippen

BigQuery slaat tabellen kolomgeoriënteerd op. **Partitioning** verdeelt een tabel fysiek in segmenten, meestal op een datum- of tijdstempelkolom (`DATE`, `TIMESTAMP`) of een integerbereik. Filtert een query op de partitiekolom, dan slaat BigQuery alle overige partities over (partition pruning). Met `require_partition_filter = TRUE` dwing je af dat gebruikers altijd op de partitiekolom filteren.

**Clustering** sorteert de gegevens binnen elke partitie op maximaal vier gekozen kolommen (zoals `country`, `event_type`, `customer_id`). BigQuery gebruikt blokmetadata om alleen relevante blokken binnen een partitie te lezen (block pruning).

| Techniek | Beste keuze voor kolommen | Limieten en kenmerken | Voordeel |
| --- | --- | --- | --- |
| Time-unit partitioning | `event_timestamp`, `order_date` | Maximaal 10.000 partities per tabel | Voorspelbare kostenraming vóór uitvoering (dry run) |
| Integer-range partitioning | Numerieke ID-bereiken | Vast start-, eind- en intervalbereik | Alternatief wanneer geen datumkolom aanwezig is |
| Clustering | Kolommen met hoge filter- of groeperingsfrequentie | Maximaal 4 kolommen; volgorde is belangrijk | Fijnmazige pruning binnen partities en snellere `GROUP BY` |

## Configuratie en commando's

Maak een gepartitioneerde en geclusterde tabel aan waarin een partitiefilter verplicht is en oude partities na 365 dagen automatisch verlopen.

```sql admin
CREATE TABLE analytics_prod.web_events (
  event_id STRING,
  event_timestamp TIMESTAMP,
  tenant_id STRING,
  event_type STRING,
  country STRING,
  payload_bytes INT64
)
PARTITION BY DATE(event_timestamp)
CLUSTER BY tenant_id, event_type, country
OPTIONS (
  require_partition_filter = TRUE,
  partition_expiration_days = 365,
  description = 'Gepartitioneerde en geclusterde webevents voor rapportage'
);
```

Controleer met een dry run via de `bq` CLI hoeveel bytes een query zou scannen voordat je hem uitvoert.

```bash safe
bq query \
  --use_legacy_sql=false \
  --dry_run \
  "SELECT event_type, COUNT(*) AS total_events
   FROM analytics_prod.web_events
   WHERE event_timestamp >= TIMESTAMP('2026-12-01')
     AND event_timestamp < TIMESTAMP('2026-12-08')
     AND tenant_id = 'tenant-42'
   GROUP BY event_type"
```

Selecteer altijd alleen de benodigde kolommen in plaats van `SELECT *`, omdat BigQuery per geraadpleegde kolom rekent.

```sql safe
SELECT
  DATE(event_timestamp) AS event_day,
  event_type,
  COUNT(*) AS events_count
FROM analytics_prod.web_events
WHERE event_timestamp >= TIMESTAMP('2026-12-01')
  AND event_timestamp < TIMESTAMP('2026-12-08')
  AND tenant_id = 'tenant-42'
GROUP BY event_day, event_type
ORDER BY event_day DESC;
```

## Voorbeeld

De dry run via de `bq` CLI laat direct zien hoeveel gegevens de query daadwerkelijk verwerkt dankzij partition pruning.

```text output
Query successfully validated. Assuming the tables are not modified, running this query will process 184523104 bytes of data.
```

In plaats van honderden gigabytes voor de hele tabel verwerkt deze query slechts circa 176 MB.

## Veelvoorkomende fouten

- Een functie toepassen op de partitiekolom in de `WHERE`-clausule, zoals `WHERE FORMAT_TIMESTAMP('%Y-%m', event_timestamp) = '2026-12'`, waardoor partition pruning niet werkt.
- `SELECT *` gebruiken met `LIMIT 100`; in BigQuery vermindert `LIMIT` het aantal gescande bytes niet.
- De minst gefilterde kolom als eerste in `CLUSTER BY` zetten, terwijl de meest selectieve en meest gebruikte filterkolom vooraan hoort te staan.
- Zeer kleine tabellen (onder 1 GB) overmatig partitioneren, wat metadata-overhead oplevert zonder merkbaar kostenvoordeel.

## Controle achteraf

Inspecteer de metadata van partities en het verbruik van recente jobs via `INFORMATION_SCHEMA` om te verifiëren of clustering en partitioning het gewenste effect hebben.

```sql safe
SELECT
  job_id,
  user_email,
  ROUND(total_bytes_billed / POW(1024, 3), 3) AS gb_billed,
  total_slot_ms
FROM `region-eu`.INFORMATION_SCHEMA.JOBS_BY_PROJECT
WHERE creation_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 24 HOUR)
  AND job_type = 'QUERY'
ORDER BY total_bytes_billed DESC
LIMIT 10;
```

---
id: appdb-cloud-snowflake-warehouses-time-travel
title: Snowflake virtual warehouses, Time Travel en zero-copy cloning in de praktijk
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je in Snowflake compute-kosten beheerst met virtual warehouses, gegevens herstelt met Time Travel en direct testomgevingen maakt met zero-copy cloning.
kind: procedure
platform: Snowflake
difficulty: gemiddeld
tech: [Snowflake, SQL, Data Warehouse, Cloud]
tags: [snowflake, virtual-warehouse, time-travel, zero-copy-cloning, auto-suspend, data-warehouse, analytics]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-cloud-bigquery-partitioning-clustering, database-backupstrategie-rpo-rto]
status: practice
errorcodes: []
source: Snowflake Documentation | https://docs.snowflake.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snowflake scheidt opslag en rekenkracht volledig van elkaar. Door virtual warehouses slim te dimensioneren, Time Travel gericht in te zetten en zero-copy cloning te gebruiken voor test- en acceptatieomgevingen voorkom je verspilling van credits en verkort je herstel- en ontwikkeltijden drastisch.

## Werking en kernbegrippen

Een **Virtual Warehouse** is een onafhankelijk rekencluster (van `X-Small` tot `6X-Large`) dat queries en ETL-taken uitvoert zonder andere warehouses te blokkeren. Met `AUTO_SUSPEND` en `AUTO_RESUME` betaal je alleen credits wanneer er daadwerkelijk queries lopen.

**Time Travel** bewaart historische versies van gewijzigde of verwijderde data (standaard 1 dag, en tot 90 dagen op Enterprise Edition), zodat je tabellen of hele schema's kunt terugdraaien met `AT` of `UNDROP`. **Zero-copy cloning** maakt in enkele seconden een schrijfbare kopie van een database, schema of tabel zonder fysieke data te dupliceren; pas wanneer de kloon afwijkende micro-partities schrijft, ontstaan extra opslagkosten.

| Functie | Standaardinstelling | Praktisch voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| Virtual Warehouse `AUTO_SUSPEND` | `600` seconden (aanbevolen: `60`) | Stopt creditverbruik zodra queries klaar zijn | Korte suspend verliest lokale SSD-cache sneller |
| Multi-cluster Warehouse | Uitgeschakeld (Enterprise) | Voorkomt wachtrijen bij veel gelijktijdige BI-gebruikers | Stel een redelijke `MAX_CLUSTER_COUNT` in |
| Time Travel (`DATA_RETENTION_TIME_IN_DAYS`) | `1` dag (max `90` op Enterprise) | Direct herstel van foutieve `DELETE` of `DROP` | Verhoogt opslagkosten bij tabellen met veel mutaties |
| Zero-copy Cloning | Direct beschikbaar | Instant dev/test-kopie zonder dubbele opslag | Rechten op de kloon worden niet automatisch overgenomen |

## Configuratie en commando's

Maak een apart virtual warehouse aan voor BI-rapportages met automatische pauzering na 60 seconden en een resource monitor om onverwachte kosten af te kappen.

```sql admin
CREATE OR REPLACE WAREHOUSE wh_bi_reporting
  WITH
    WAREHOUSE_SIZE = 'SMALL'
    AUTO_SUSPEND = 60
    AUTO_RESUME = TRUE
    INITIALLY_SUSPENDED = TRUE
    COMMENT = 'Dedicated warehouse voor BI-dashboards';

ALTER TABLE analytics_prod.public.fact_orders
  SET DATA_RETENTION_TIME_IN_DAYS = 14;
```

Herstel per ongeluk verwijderde rijen met Time Travel of maak een zero-copy kloon van het productieschema op een specifiek tijdstip voor een veilig testscenario.

```sql admin
-- Per ongeluk gedropte tabel terugzetten
UNDROP TABLE analytics_prod.public.fact_orders;

-- Zero-copy kloon aanmaken van de toestand van 15 minuten geleden
CREATE OR REPLACE SCHEMA analytics_test.orders_clone
  CLONE analytics_prod.public
  AT (OFFSET => -60 * 15);
```

Inspecteer het historische verschil met Time Travel voordat je gegevens terugzet.

```sql safe
SELECT COUNT(*) AS rows_before_delete
FROM analytics_prod.public.fact_orders
AT (OFFSET => -60 * 15);
```

## Voorbeeld

Controleer de status en instellingen van je virtual warehouses via `SHOW WAREHOUSES`.

```sql safe
SHOW WAREHOUSES LIKE 'WH_BI_REPORTING';
```

```text output
name            | state     | type     | size  | auto_suspend | auto_resume | running | queued
----------------+-----------+----------+-------+--------------+-------------+---------+-------
WH_BI_REPORTING | SUSPENDED | STANDARD | SMALL | 60           | true        | 0       | 0
```

Het warehouse staat netjes op `SUSPENDED` zonder wachtende queries (`queued = 0`) en verbruikt op dit moment geen credits.

## Veelvoorkomende fouten

- `AUTO_SUSPEND` uitschakelen (`NULL`) of op enkele uren laten staan op een ontwikkelwarehouse, waardoor continu credits worden verbruikt.
- Één groot warehouse delen tussen zware ETL-loads en interactieve dashboards, waardoor gebruikers last krijgen van wachtrijen.
- `DATA_RETENTION_TIME_IN_DAYS` op 90 dagen zetten voor tijdelijke staging-tabellen die dagelijks worden overschreven; gebruik voor staging liever `TRANSIENT` tabellen met 0 of 1 dag retentie.
- Vergeten om na een zero-copy clone de juiste `GRANT`-rechten op het gekloonde schema toe te kennen voor ontwikkelaars of testaccounts.

## Controle achteraf

Controleer het creditverbruik per warehouse over de afgelopen zeven dagen via `ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY`.

```sql safe
SELECT
  warehouse_name,
  ROUND(SUM(credits_used), 2) AS total_credits_7d
FROM SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY
WHERE start_time >= DATEADD(day, -7, CURRENT_TIMESTAMP())
GROUP BY warehouse_name
ORDER BY total_credits_7d DESC;
```

---
id: appdb-cloud-managed-redis-elasticache-azure
title: Managed Redis (Azure Cache for Redis / AWS ElastiCache): clustering, TLS en failover
category: applicaties-databases
subcategory: NoSQL
description: Behandelt het veilig en hoogbeschikbaar inrichten van managed Redis op Azure Cache for Redis en AWS ElastiCache met clustering, TLS-versleuteling en failover.
kind: procedure
platform: Azure / AWS / Redis
difficulty: gemiddeld
tech: [Redis, Azure Cache for Redis, AWS ElastiCache, TLS]
tags: [redis, managed-redis, elasticache, azure-cache-for-redis, clustering, tls, failover, caching]
wp: [P2-K1-W3, B1-K2-W2]
related: [nosql-redis-mongodb-concepten, redis-sentinel-cluster-high-availability-concept, database-connection-tls-sslmode-verify-full]
status: practice
errorcodes: []
source: AWS ElastiCache & Microsoft Learn Azure Cache for Redis | https://docs.aws.amazon.com/elasticache/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Managed Redis-diensten zoals Azure Cache for Redis en AWS ElastiCache nemen patching, replicatie en failover uit handen, maar vragen nog steeds om de juiste architectuurkeuzes voor clustering, geheugenbeheer en TLS. Dit artikel laat zien hoe je een hoogbeschikbare, versleutelde Redis-omgeving uitrolt en test.

## Werking en kernbegrippen

In een **clustered** Redis-configuratie worden de 16.384 hash slots verdeeld over meerdere shards (primary + replica's). Dit verhoogt zowel de beschikbare geheugencapaciteit als de verwerkingssnelheid. Voor hoge beschikbaarheid draaien de replica's in aparte Availability Zones zodat bij uitval van een primary automatisch een failover plaatsvindt.

Voor beveiliging schakel je **TLS in-transit** altijd in (poort 6380 in Azure, poort 6379 met TLS in ElastiCache) en schakel je niet-versleutelde poorten uit. Daarnaast bepaalt de `maxmemory-policy` (zoals `volatile-lru` of `allkeys-lru`) hoe Redis omgaat met een vol geheugen.

| Instelling | Azure Cache for Redis | AWS ElastiCache for Redis | Aanbeveling productie |
| --- | --- | --- | --- |
| TLS in-transit | Standaard poort `6380` (`--enable-non-ssl-port false`) | `--transit-encryption-enabled` | Altijd verplicht, minimaal TLS 1.2 |
| Clustering | Premium / Enterprise tier (`--shard-count`) | `--num-node-groups` (Cluster Mode Enabled) | Inzetten bij > 10-20 GB of hoge doorvoer |
| Hoge beschikbaarheid | Zone-redundant replica's | Multi-AZ met `--automatic-failover-enabled` | Minimaal 1 replica per shard in andere AZ |
| Netwerktoegang | Private Endpoint of VNet-injectie | Subnet Group binnen private VPC-subnets | Geen publieke toegang toestaan |

## Configuratie en commando's

Rol een zone-redundante Azure Cache for Redis Premium-instantie uit met 2 shards, TLS 1.2 en zonder niet-versleutelde poort.

```bash change
az redis create \
  --resource-group rg-cache-prod \
  --name redis-app-prod-weu \
  --location westeurope \
  --sku Premium \
  --vm-size P1 \
  --shard-count 2 \
  --replicas-per-master 1 \
  --zones 1 2 \
  --minimum-tls-version 1.2 \
  --enable-non-ssl-port false \
  --redis-configuration '{"maxmemory-policy":"volatile-lru"}'
```

Maak op AWS een ElastiCache replication group aan in Cluster Mode Enabled met Multi-AZ, automatische failover en TLS-versleuteling.

```bash change
aws elasticache create-replication-group \
  --replication-group-id prod-redis-cluster \
  --replication-group-description "Productie Redis cluster met TLS en Multi-AZ" \
  --engine redis \
  --cache-node-type cache.r6g.large \
  --num-node-groups 2 \
  --replicas-per-node-group 1 \
  --automatic-failover-enabled \
  --multi-az-enabled \
  --transit-encryption-enabled \
  --at-rest-encryption-enabled \
  --cache-subnet-group-name prod-private-cache-subnets \
  --security-group-ids sg-0123456789abcdef0
```

Test een failover op AWS ElastiCache gecontroleerd tijdens een acceptatietest om te verifiëren dat de applicatie zonder crashes herverbindt.

```bash change
aws elasticache test-failover \
  --replication-group-id prod-redis-cluster \
  --node-group-id 0001
```

## Voorbeeld

Verbind vanaf een applicatieserver in hetzelfde private netwerk met `redis-cli` via TLS in cluster-modus en controleer de shard-verdeling.

```bash safe
redis-cli -h redis-app-prod-weu.redis.cache.windows.net -p 6380 --tls -c -a "<access-key>" CLUSTER INFO
```

```text output
cluster_state:ok
cluster_slots_assigned:16384
cluster_slots_ok:16384
cluster_slots_pfail:0
cluster_slots_fail:0
cluster_known_nodes:4
cluster_size:2
```

`cluster_state:ok` en `cluster_slots_ok:16384` bevestigen dat beide shards gezond zijn en alle hash slots actief bediend worden.

## Veelvoorkomende fouten

- Een Redis-client gebruiken zonder cluster-ondersteuning tegen een geclusterde instantie, wat leidt tot `MOVED`-foutmeldingen.
- Multi-key operaties (`MGET`, Lua-scripts of transacties) uitvoeren op sleutels zonder gemeenschappelijke hash tag (zoals `{order:100}:items`), wat in cluster-modus een `CROSSSLOT`-fout geeft.
- `maxmemory-policy` op `noeviction` laten staan voor een pure cache, waardoor schrijfacties direct falen met `OOM` zodra het geheugen vol raakt.
- Verbindingen per HTTP-request opnieuw openen in plaats van connection pooling of een gedeelde multiplexed client te gebruiken, wat tot hoge CPU-pieken op de Redis-server leidt.

## Controle achteraf

Controleer de geheugenbezetting, het aantal verbonden clients en de replicatiestatus via `INFO memory` en `INFO replication`.

```bash safe
redis-cli -h redis-app-prod-weu.redis.cache.windows.net -p 6380 --tls -a "<access-key>" INFO replication
```

---
id: appdb-cloud-dms-database-migration-service
title: On-premises databases naar de cloud migreren met AWS DMS of Azure Database Migration Service
category: applicaties-databases
subcategory: Databasebeheer
description: Beschrijft hoe je on-premises databases met minimale downtime naar de cloud migreert met AWS DMS of Azure DMS via Full Load en Change Data Capture (CDC).
kind: procedure
platform: AWS DMS / Azure DMS
difficulty: gevorderd
tech: [AWS DMS, Azure DMS, CDC, PostgreSQL, SQL Server]
tags: [database-migratie, aws-dms, azure-dms, cdc, full-load, downtime, cloud-migratie, replicatie]
wp: [P2-K1-W3, B1-K3-W1]
related: [database-migratie-checklist, database-backupstrategie-rpo-rto, appdb-cloud-aws-rds-multi-az-read-replicas, appdb-cloud-azure-sql-dtu-vs-vcore]
status: practice
errorcodes: []
source: AWS DMS & Microsoft Learn Azure DMS Documentation | https://docs.aws.amazon.com/dms/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een klassieke dump-and-restore-migratie veroorzaakt bij grote on-premises databases vaak urenlange downtime. Met managed migratiediensten zoals AWS Database Migration Service (AWS DMS) of Azure Database Migration Service (Azure DMS) voer je eerst een initiële lading uit en repliceer je daarna lopende wijzigingen via Change Data Capture (CDC), zodat de uiteindelijke cutover slechts enkele minuten duurt.

## Werking en kernbegrippen

Een online migratie bestaat uit twee fasen: **Full Load** (het kopiëren van bestaande tabellen naar de doeldatabase) en **CDC** (het continu overzetten van `INSERT`-, `UPDATE`- en `DELETE`-mutaties uit het transactielogboek van de brondatabase). Voor een homogene migratie (bijvoorbeeld PostgreSQL naar PostgreSQL) blijft het schema gelijk; bij een heterogene migratie (bijvoorbeeld SQL Server naar PostgreSQL) converteer je het schema vooraf met een tool zoals AWS Schema Conversion Tool (SCT).

Let op dat DMS primair tabeldata en primaire sleutels overzet. Secundaire indexen, triggers, stored procedures en sequences moet je vooraf of tijdens de cutover apart aanmaken en synchroniseren.

| Migratiefase | Actie op bron en doel | Downtime | Belangrijkste controle |
| --- | --- | --- | --- |
| Voorbereiding | Schema aanmaken op doel, CDC/logical replication aanzetten op bron | Geen | Netwerkconnectiviteit (VPN/ExpressRoute) en rechten testen |
| Full Load | Bulk-kopie van alle tabellen door replicatie-instantie | Geen | Tabeltellingen en foutenlogboek controleren |
| CDC-replicatie | Continu bijwerken van mutaties uit WAL of transactielog | Geen | Replicatielag (`CDCLatencyTarget`) nadert 0 seconden |
| Cutover | Bron read-only zetten, laatste CDC-events afwachten, sequences bijwerken | Enkele minuten | Rij-aantallen, checksums en applicatie-smoketest |

## Configuratie en commando's

Schakel op een on-premises PostgreSQL-brondatabase logische replicatie in zodat DMS of Azure DMS wijzigingen uit de WAL kan uitlezen.

```ini change
# Fragment in postgresql.conf op de brondatabase
wal_level = logical
max_replication_slots = 10
max_wal_senders = 10
```

Test in AWS DMS eerst de verbinding met zowel het bron- als het doel-endpoint en start daarna een `full-load-and-cdc`-migratietask.

```bash safe
aws dms test-connection \
  --replication-instance-arn "arn:aws:dms:eu-west-1:123456789012:rep:PROD-MIG-01" \
  --endpoint-arn "arn:aws:dms:eu-west-1:123456789012:endpoint:SRC-ONPREM-PG"

aws dms test-connection \
  --replication-instance-arn "arn:aws:dms:eu-west-1:123456789012:rep:PROD-MIG-01" \
  --endpoint-arn "arn:aws:dms:eu-west-1:123456789012:endpoint:TGT-RDS-PG"
```

```bash change
aws dms create-replication-task \
  --replication-task-identifier migrate-orders-pg-online \
  --source-endpoint-arn "arn:aws:dms:eu-west-1:123456789012:endpoint:SRC-ONPREM-PG" \
  --target-endpoint-arn "arn:aws:dms:eu-west-1:123456789012:endpoint:TGT-RDS-PG" \
  --replication-instance-arn "arn:aws:dms:eu-west-1:123456789012:rep:PROD-MIG-01" \
  --migration-type full-load-and-cdc \
  --table-mappings '{"rules":[{"rule-type":"selection","rule-id":"1","rule-name":"include-public","object-locator":{"schema-name":"public","table-name":"%"},"rule-action":"include"}]}'

aws dms start-replication-task \
  --replication-task-arn "arn:aws:dms:eu-west-1:123456789012:task:MIGRATE-ORDERS-PG" \
  --start-replication-task-type start-replication
```

In Azure DMS controleer je de voortgang van een lopende migratietask via de Azure CLI.

```bash safe
az dms project task show \
  --resource-group rg-mig-prod \
  --service-name dms-prod-weu \
  --project-name proj-sql-to-azure \
  --name task-orders-online \
  --expand output \
  --output json
```

## Voorbeeld

Tijdens de replicatiefase toont `aws dms describe-table-statistics` per tabel of de Full Load is voltooid en hoeveel CDC-mutaties zijn verwerkt.

```bash safe
aws dms describe-table-statistics \
  --replication-task-arn "arn:aws:dms:eu-west-1:123456789012:task:MIGRATE-ORDERS-PG" \
  --query "TableStatistics[].{Table:TableName,State:TableState,FullLoadRows:FullLoadRows,Inserts:Inserts,Updates:Updates,Validation:ValidationState}" \
  --output table
```

```text output
--------------------------------------------------------------------------------
|                            DescribeTableStatistics                           |
+--------------+-----------+---------------+---------+---------+---------------+
| FullLoadRows |  Inserts  |     State     |  Table  | Updates |  Validation   |
+--------------+-----------+---------------+---------+---------+---------------+
|  12450890    |  4821     | Table completed | orders | 1930    | Validated     |
|  342100      |  115      | Table completed | users  | 44      | Validated     |
+--------------+-----------+---------------+---------+---------+---------------+
```

Beide tabellen staan op `Table completed` met `Validation: Validated`, wat betekent dat de doeldatabase synchroon loopt en klaar is voor de cutover.

## Veelvoorkomende fouten

- Foreign keys en triggers op de doeldatabase actief laten tijdens de Full Load, wat leidt tot constraint-fouten en extreem trage laadsnelheden.
- Vergeten om na de cutover alle `SEQUENCE`-waarden op de doeldatabase bij te werken naar `MAX(id) + 1`, waardoor nieuwe inserts direct falen met duplicate key-fouten.
- Tabellen zonder primaire sleutel proberen te repliceren met CDC, waardoor updates en deletes niet betrouwbaar worden overgezet.
- Een te kleine replicatie-instantie of onvoldoende schijfruimte voor transactielog-buffering kiezen, waardoor CDC vastloopt tijdens grote batch-updates op de bron.

## Controle achteraf

Vergelijk tijdens de cutover (nadat de brondatabase op read-only staat en de CDC-lag op 0 staat) de rij-aantallen en controleer de actuele sequence-waarden op de doeldatabase.

```sql safe
SELECT schemaname, relname, n_live_tup
FROM pg_stat_user_tables
ORDER BY n_live_tup DESC;

SELECT sequencename, last_value
FROM pg_sequences
WHERE schemaname = 'public';
```
