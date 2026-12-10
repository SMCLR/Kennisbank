---
id: auto-tf-for-each-count-dynamic-blocks
title: Herhaalbare resources in Terraform en OpenTofu met for_each, count en dynamic-blokken
category: automatisering
subcategory: Infrastructure as Code
description: Voorkom index-drift bij herhaalbare cloudresources door for_each, count en dynamic-blokken doelgericht in te zetten in Terraform en OpenTofu.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Terraform, OpenTofu, HCL, Infrastructure as Code]
tags: [Terraform, OpenTofu, for_each, count, dynamic, HCL, index-drift, loops, IaC, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [terraform-iac-concept-basis, auto-tf-data-sources-locals-outputs, auto-tf-import-moved-removed-blocks, terraform-plan-review-drift]
status: practice
errorcodes: []
source: HashiCorp Terraform Language Documentation | https://developer.hashicorp.com/terraform/language/meta-arguments/for_each | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je meerdere vergelijkbare resources zoals subnets, storage-containers of firewallregels beheert, wil je geen losse resourceblokken dupliceren. Gebruik je `count` op een lijst, dan schuiven alle achterliggende indexen op zodra je een element midden in de lijst verwijdert, waardoor Terraform bestaande resources onnodig vernietigt en opnieuw aanmaakt (index-drift). Met `for_each` koppel je elke resource aan een stabiele sleutel en met `dynamic` genereer je herhaalbare geneste blokken binnen één resource.

## Kernonderdelen en opties

| Mechanisme | Sleuteltype in state | Beste toepassing | Risico bij wijziging |
| --- | --- | --- | --- |
| `count` | Numerieke index (`[0]`, `[1]`) | Conditioneel aanmaken (`count = var.enabled ? 1 : 0`) of volledig identieke instanties | Verwijderen uit midden van lijst veroorzaakt index-drift |
| `for_each` | String-sleutel (`["app"]`, `["db"]`) | Unieke, benoemde resources zoals subnets, DNS-records of IAM-rollen | Alleen het gewijzigde of verwijderde element wordt geraakt |
| `dynamic` | Genest blok binnen één resource | Variabele lijst van `ingress`-, `security_rule`- of `ip_rule`-blokken | Verhoogt complexiteit bij diep geneste structuren |
| `toset()` | Conversie van `list(string)` naar `set(string)` | `for_each` voeden vanuit een lijst met unieke waarden | Dubbele waarden worden stilzwijgend samengevoegd |
| `for`-expressie | Transformatie naar `map` | Lijst van objecten omzetten naar `map` met stabiele sleutel | Sleutel moet uniek en al tijdens `plan` bekend zijn |

## Stappenplan en voorbeeldscript

Definieer eerst een gestructureerde variabele als `map(object(...))` voor subnets en een lijst van regels voor een `dynamic`-blok. Gebruik `count` uitsluitend voor een optionele aan/uit-schakelaar.

```hcl
variable "enable_nsg" {
  type        = bool
  default     = true
  description = "Schakelt het aanmaken van de Network Security Group in of uit."
}

variable "subnets" {
  type = map(object({
    address_prefix = string
    service_endpoints = optional(list(string), [])
  }))
  default = {
    app = {
      address_prefix    = "10.20.1.0/24"
      service_endpoints = ["Microsoft.Storage"]
    }
    data = {
      address_prefix    = "10.20.2.0/24"
      service_endpoints = ["Microsoft.Sql"]
    }
  }
}

variable "inbound_rules" {
  type = list(object({
    name     = string
    priority = number
    port     = string
    source   = string
  }))
  default = [
    { name = "allow-https", priority = 100, port = "443", source = "10.0.0.0/8" },
    { name = "allow-ssh", priority = 110, port = "22", source = "10.0.10.0/24" }
  ]
}

resource "azurerm_subnet" "this" {
  for_each = var.subnets

  name                 = "snet-${each.key}"
  resource_group_name  = azurerm_resource_group.net.name
  virtual_network_name = azurerm_virtual_network.net.name
  address_prefixes     = [each.value.address_prefix]
  service_endpoints    = each.value.service_endpoints
}

resource "azurerm_network_security_group" "this" {
  count = var.enable_nsg ? 1 : 0

  name                = "nsg-workload-prod"
  location            = azurerm_resource_group.net.location
  resource_group_name = azurerm_resource_group.net.name

  dynamic "security_rule" {
    for_each = var.inbound_rules
    content {
      name                       = security_rule.value.name
      priority                   = security_rule.value.priority
      direction                  = "Inbound"
      access                     = "Allow"
      protocol                   = "Tcp"
      source_port_range          = "*"
      destination_port_range     = security_rule.value.port
      source_address_prefix      = security_rule.value.source
      destination_address_prefix = "*"
    }
  }
}
```

Valideer de configuratie en bekijk de gegenereerde resource-adressen met een plan.

```bash safe
terraform fmt -check
terraform validate
terraform plan -out=tfplan
```

## Voorbeeld

```text output
Terraform will perform the following actions:

  # azurerm_network_security_group.this[0] will be created
  + resource "azurerm_network_security_group" "this" {
      + name = "nsg-workload-prod"
      + security_rule = [
          + { name = "allow-https", priority = 100, destination_port_range = "443" },
          + { name = "allow-ssh",   priority = 110, destination_port_range = "22"  },
        ]
    }

  # azurerm_subnet.this["app"] will be created
  + resource "azurerm_subnet" "this" {
      + address_prefixes = [ "10.20.1.0/24" ]
      + name             = "snet-app"
    }

  # azurerm_subnet.this["data"] will be created
  + resource "azurerm_subnet" "this" {
      + address_prefixes = [ "10.20.2.0/24" ]
      + name             = "snet-data"
    }

Plan: 3 to add, 0 to change, 0 to destroy.
```

## Veelvoorkomende fouten

- **Onbekende sleutel tijdens `plan`**: `for_each` accepteert geen waarden die pas tijdens `apply` bekend worden (zoals een gegenereerde resource-ID). Gebruik altijd statische sleutels uit variabelen of `locals`.
- **Gevoelige waarden als sleutel**: Een `sensitive`-variabele mag niet als sleutel in `for_each` staan, omdat sleutels leesbaar in de state en plan-uitvoer verschijnen. Splits namen en geheimen in aparte attributen.
- **Onbedoelde vervanging bij overstap van `count` naar `for_each`**: Het wijzigen van `[0]` naar `["app"]` verandert het state-adres. Gebruik een `moved`-blok om de resource zonder hercreatie over te zetten.
- **Overmatig gebruik van `dynamic`**: Gebruik `dynamic` alleen wanneer het aantal geneste blokken echt per omgeving varieert; voor vaste blokken is expliciete HCL veel leesbaarder.

## Controle achteraf

Controleer na `terraform apply` hoe de adressen in de state zijn vastgelegd en simuleer het verwijderen van één subnet om te bevestigen dat het andere subnet ongemoeid blijft.

```bash safe
terraform state list
terraform plan
```

---
id: auto-tf-import-moved-removed-blocks
title: Cloudresources declaratief importeren en herstructureren met import, moved en removed
category: automatisering
subcategory: Infrastructure as Code
description: Breng bestaande cloudresources onder IaC-beheer en refactor modulestructuren zonder destructieve CLI-state-acties met import-, moved- en removed-blokken.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Terraform, OpenTofu, HCL, Infrastructure as Code]
tags: [Terraform, OpenTofu, import, moved, removed, refactoring, state, IaC, cloudbeheer, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [terraform-state-lock-backup-herstel, auto-tf-for-each-count-dynamic-blocks, auto-tf-lifecycle-prevent-destroy-ignore, terraform-plan-review-drift]
status: practice
errorcodes: []
source: HashiCorp Terraform Refactoring & Import Documentation | https://developer.hashicorp.com/terraform/language/import | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In bestaande cloudomgevingen zijn resources vaak handmatig aangemaakt of groeit een Terraform-configuratie uit tot een structuur die je wilt opsplitsen in modules. Klassieke CLI-commando's zoals `terraform import`, `terraform state mv` en `terraform state rm` passen de state direct aan zonder review via een pull request. Met declaratieve `import`-, `moved`- en `removed`-blokken leg je elke state-transitie vast in Git, zodat elk teamlid en elke CI/CD-pipeline de wijziging eerst via `terraform plan` controleert.

## Kernonderdelen en opties

| Bloktype | Minimale versie | Doel | Gedrag bij `apply` |
| --- | --- | --- | --- |
| `import` | Terraform 1.5+ / OpenTofu 1.6+ | Bestaande cloudresource opnemen in state | Koppelt `id` aan `to` en kan optioneel configuratie genereren |
| `moved` | Terraform 1.1+ / OpenTofu 1.6+ | Resource of module hernoemen of verplaatsen | Werkt het state-adres bij zonder cloudresource te vervangen |
| `removed` | Terraform 1.7+ / OpenTofu 1.7+ | Resource uit state loskoppelen | Verwijdert alleen uit state bij `lifecycle { destroy = false }` |
| `-generate-config-out` | Terraform 1.5+ / OpenTofu 1.6+ | HCL-skelet genereren voor `import`-blokken | Schrijft voorgestelde resourceblokken naar een apart `.tf`-bestand |

## Stappenplan en voorbeeldscript

Maak een tijdelijk bestand `refactoring.tf` aan voor de state-transities. In het voorbeeld hieronder importeren we een bestaande Azure Resource Group, verplaatsen we een subnet van een `count`-index naar een `for_each`-sleutel en koppelen we een legacy storage-account los zonder het in Azure te verwijderen.

```hcl
# 1. Bestaande resource declaratief importeren
import {
  to = azurerm_resource_group.legacy_app
  id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg-legacy-app"
}

# 2. Resource verplaatsen van count naar for_each zonder hercreatie
moved {
  from = azurerm_subnet.app[0]
  to   = azurerm_subnet.this["app"]
}

# 3. Resource uit state verwijderen zonder de cloudresource te vernietigen
removed {
  from = azurerm_storage_account.legacy_archive

  lifecycle {
    destroy = false
  }
}
```

Genereer eerst automatisch een HCL-concept voor het `import`-blok (als het resourceblok nog niet bestaat), controleer de gegenereerde code en draai daarna `terraform plan`.

```bash safe
# Optioneel: configuratie genereren voor het import-blok
terraform plan -generate-config-out=generated_import.tf

# Plan controleren nadat generated_import.tf is opgeschoond
terraform plan -out=refactor.tfplan
```

Voer het goedgekeurde plan uit nadat in de uitvoer expliciet staat dat er geen ongewenste destroy-acties plaatsvinden.

```bash change
terraform apply refactor.tfplan
```

## Voorbeeld

```text output
Terraform will perform the following actions:

  # azurerm_resource_group.legacy_app will be imported
    resource "azurerm_resource_group" "legacy_app" {
        id       = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg-legacy-app"
        location = "westeurope"
        name     = "rg-legacy-app"
    }

  # azurerm_subnet.app[0] has moved to azurerm_subnet.this["app"]
    resource "azurerm_subnet" "this" {
        name = "snet-app"
    }

  # azurerm_storage_account.legacy_archive will no longer be managed by Terraform, but will not be destroyed
  # (destroy = false is set in the configuration)
  . resource "azurerm_storage_account" "legacy_archive" {
        name = "stlegacyarchive01"
    }

Plan: 1 to import, 0 to add, 0 to change, 0 to destroy.
```

## Veelvoorkomende fouten

- **Gegenereerde configuratie blind toepassen**: `-generate-config-out` vult ook standaard- en alleen-lezen attributen in die soms botsen bij `apply`. Schoon `generated_import.tf` altijd eerst op voordat je toepast.
- **Resourceblok vergeten te verwijderen bij `removed`**: Wanneer je een `removed`-blok toevoegt maar het oorspronkelijke `resource`-blok laat staan, geeft Terraform een validatiefout. Verwijder het `resource`-blok in dezelfde commit.
- **`moved`-blokken te vroeg verwijderen in gedeelde modules**: Als andere teams nog een oudere state hebben, laat je `moved`-blokken staan totdat alle omgevingen de migratie hebben uitgevoerd.
- **Verkeerd resource-ID-formaat bij `import`**: Elke provider hanteert een eigen ID-opbouw (zoals volledige ARM-ID in Azure of ARN/naam in AWS). Controleer altijd de `Import`-sectie onderaan de providerdocumentatie.

## Controle achteraf

Draai direct na `apply` een extra `terraform plan` om te verifiëren dat er nul openstaande wijzigingen zijn en verwijder eenmalige `import`- en `removed`-blokken in een opvolgende commit.

```bash safe
terraform state list
terraform plan -detailed-exitcode
```

---
id: auto-tf-remote-state-azure-s3-backend
title: Remote Terraform State opzetten in Azure Storage of AWS S3 met encryptie en locking
category: automatisering
subcategory: Infrastructure as Code
description: Configureer een veilige remote backend in Azure Blob Storage of AWS S3 met versiebeheer, server-side encryptie en state-locking voor teamgebruik.
kind: procedure
platform: Azure / AWS / Platformonafhankelijk
difficulty: gemiddeld
tech: [Terraform, OpenTofu, Azure Storage, AWS S3, Infrastructure as Code]
tags: [Terraform, OpenTofu, remote-state, backend, Azure, AWS, S3, locking, encryptie, IaC]
wp: [P2-K1-W2, B1-K2-W1]
related: [terraform-state-lock-backup-herstel, terraform-workspaces-environments-structuur, auto-tf-opentofu-state-encryptie, auto-tf-terragrunt-dry-omgevingen]
status: practice
errorcodes: []
source: HashiCorp Terraform Backend Configuration | https://developer.hashicorp.com/terraform/language/backend | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Lokale `terraform.tfstate`-bestanden op een werkstation bevatten gevoelige infrastructuurgegevens en veroorzaken conflicten zodra meerdere beheerders of CI/CD-pipelines tegelijk wijzigingen uitvoeren. Door de state op te slaan in een remote backend (Azure Storage Account of AWS S3) krijg je centrale opslag, automatische state-locking tegen gelijktijdige schrijfacties, encryptie in rust en herstelbare versies bij fouten.

## Kernonderdelen en opties

| Onderdeel | Azure (`azurerm`) | AWS (`s3`) | Beveiligingsdoel |
| --- | --- | --- | --- |
| Opslaglocatie | Blob Container in Storage Account | Private S3 Bucket met Public Access Block | Centrale, afgeschermde state-opslag |
| State-locking | Ingebouwde Azure Blob Lease | Native S3 lockfile (`use_lockfile = true`) of DynamoDB-tabel | Voorkomt corrupte state bij gelijktijdige runs |
| Encryptie in rust | Azure Storage Service Encryption (SSE) | `encrypt = true` (SSE-S3 of SSE-KMS) | Beschermt state-bestand op schijf |
| Herstelbaarheid | Blob versioning + soft delete | S3 Bucket Versioning | Terugrollen na foutieve state-operatie |
| Authenticatie | Entra ID / OIDC (`use_azuread_auth = true`) | IAM Role / OIDC zonder statische keys | Geen langlevende secrets in code |

## Stappenplan en voorbeeldscript

Maak de backend-opslag eenmalig aan via CLI of een aparte bootstrap-configuratie. Hieronder zie je eerst de aanmaak van een beveiligd Azure Storage Account met versioning.

```bash change
az group create --name rg-tfstate-prod --location westeurope
az storage account create \
  --name sttfstateprod01 \
  --resource-group rg-tfstate-prod \
  --location westeurope \
  --sku Standard_ZRS \
  --min-tls-version TLS1_2 \
  --allow-blob-public-access false

az storage account blob-service-properties update \
  --account-name sttfstateprod01 \
  --resource-group rg-tfstate-prod \
  --enable-versioning true

az storage container create \
  --name tfstate \
  --account-name sttfstateprod01 \
  --auth-mode login
```

Configureer vervolgens het `backend`-blok in `backend.tf`. Kies de variant die bij jouw cloudplatform hoort. Variabelen zijn niet toegestaan in een `backend`-blok; omgevingsspecifieke waarden geef je mee via `-backend-config`.

```hcl
# Optie A: Azure Storage backend met Entra ID-authenticatie
terraform {
  required_version = ">= 1.9.0"

  backend "azurerm" {
    resource_group_name  = "rg-tfstate-prod"
    storage_account_name = "sttfstateprod01"
    container_name       = "tfstate"
    key                  = "network/prod.terraform.tfstate"
    use_azuread_auth     = true
  }
}
```

```hcl
# Optie B: AWS S3 backend met native lockfile en KMS-encryptie
terraform {
  required_version = ">= 1.10.0"

  backend "s3" {
    bucket       = "org-tfstate-prod-eu-west-1"
    key          = "network/prod/terraform.tfstate"
    region       = "eu-west-1"
    encrypt      = true
    kms_key_id   = "alias/terraform-state"
    use_lockfile = true
  }
}
```

Initialiseer de backend en migreer een eventuele bestaande lokale state naar de remote opslag.

```bash change
terraform init -migrate-state
```

## Voorbeeld

```text output
Initializing the backend...
Acquiring state lock. This may take a few moments...
Do you want to copy existing state to the new backend?
  Enter a value: yes

Releasing state lock. This may take a few moments...

Successfully configured the backend "azurerm"! Terraform will automatically
use this backend unless the backend configuration changes.
```

## Veelvoorkomende fouten

- **Variabelen gebruiken in het `backend`-blok**: `bucket = var.state_bucket` mislukt omdat Terraform de backend initialiseert vóórdat variabelen worden geëvalueerd. Gebruik gedeeltelijke configuratie met `-backend-config=prod.tfbackend`.
- **Geen RBAC-rol voor Entra ID-authenticatie**: Met `use_azuread_auth = true` heeft de uitvoerende gebruiker of service principal de rol `Storage Blob Data Contributor` nodig op de container of het storage account.
- **Oude lock blijft hangen na afgebroken CI-job**: Controleer eerst of er echt geen andere pipeline meer draait voordat je `terraform force-unlock <LOCK_ID>` uitvoert.
- **State-bucket zelf beheren in dezelfde state**: Als je de state-opslag in dezelfde configuratie plaatst, kun je bij een fout de backend niet meer reconstrueren. Houd bootstrap-opslag altijd gescheiden.

## Controle achteraf

Verifieer dat het lokale bestand `terraform.tfstate` leeg of verwijderd is en dat de remote state leesbaar en vergrendelbaar is.

```bash safe
terraform state list
az storage blob list --account-name sttfstateprod01 --container-name tfstate --auth-mode login --output table
```

---
id: auto-tf-data-sources-locals-outputs
title: Dynamische lookups met data sources, locals en veilige sensitive outputs
category: automatisering
subcategory: Infrastructure as Code
description: Haal bestaande cloudgegevens op met data sources, centraliseer naamgeving en logica in locals en geef resultaten veilig door via sensitive outputs.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Terraform, OpenTofu, HCL, Infrastructure as Code]
tags: [Terraform, OpenTofu, data-sources, locals, outputs, sensitive, HCL, modules, IaC, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [terraform-iac-concept-basis, auto-tf-for-each-count-dynamic-blocks, auto-tf-lifecycle-prevent-destroy-ignore, auto-tf-test-framework-validatie]
status: practice
errorcodes: []
source: HashiCorp Terraform Language Values & Data Sources | https://developer.hashicorp.com/terraform/language/values | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hardgecodeerde resource-ID's, dubbele naamgevingspatronen en ongefilterde terminaluitvoer maken Terraform-configuraties foutgevoelig en onveilig. Met `data`-blokken lees je actuele cloudobjecten dynamisch uit zonder ze te beheren, met `locals` leg je berekende waarden en standaardtags op één plek vast en met `output`-blokken inclusief `sensitive = true` deel je resultaten gecontroleerd tussen modules en pipelines zonder geheimen in logs te lekken.

## Kernonderdelen en opties

| Constructie | Doel | Bereik | Aandachtspunt |
| --- | --- | --- | --- |
| `data` source | Bestaande resource alleen-lezen opvragen | Huidige module | Moet bestaan op het moment van `plan` |
| `locals` | Tussenberekeningen, naamgeving en samengevoegde tags | Alleen binnen eigen module | Kan niet rechtstreeks via `-var` worden overschreven |
| `output` | Waarden blootstellen aan root-module of caller | Buiten de module en in CLI | Gebruik `description` voor heldere documentatie |
| `sensitive = true` | Maskeert uitvoer in CLI en CI/CD-logs | Alleen weergave/uitvoer | Waarde staat nog steeds in de state; beveilig de state altijd |
| `ephemeral` / `nonsensitive()` | Beperkt weergave of heft markering gericht op | Specifieke expressies | Gebruik `nonsensitive()` nooit op echte geheimen |

## Stappenplan en voorbeeldscript

Combineer in één overzichtelijke configuratie een `data`-lookup voor een bestaand virtueel netwerk en een Key Vault, bereken gestandaardiseerde namen en tags in `locals`, en publiceer een reguliere en een gevoelige `output`.

```hcl
variable "environment" {
  type    = string
  default = "prod"
}

variable "project" {
  type    = string
  default = "orders"
}

# Bestaande gedeelde infrastructuur dynamisch opzoeken
data "azurerm_client_config" "current" {}

data "azurerm_virtual_network" "shared" {
  name                = "vnet-shared-${var.environment}"
  resource_group_name = "rg-network-${var.environment}"
}

data "azurerm_key_vault_secret" "db_password" {
  name         = "orders-db-password"
  key_vault_id = "/subscriptions/${data.azurerm_client_config.current.subscription_id}/resourceGroups/rg-sec-${var.environment}/providers/Microsoft.KeyVault/vaults/kv-sec-${var.environment}"
}

# Centrale naamgeving en gedeelde tags
locals {
  name_prefix = "${var.project}-${var.environment}"
  common_tags = {
    Environment = var.environment
    Project     = var.project
    ManagedBy   = "Terraform"
  }
  vnet_address_space = join(", ", data.azurerm_virtual_network.shared.address_space)
}

output "resource_prefix" {
  description = "Gestandaardiseerde naamgevingsprefix voor workload-resources."
  value       = local.name_prefix
}

output "shared_vnet_id" {
  description = "Resource-ID van het gedeelde virtuele netwerk."
  value       = data.azurerm_virtual_network.shared.id
}

output "db_connection_secret" {
  description = "Geheim uit Key Vault voor downstream configuratie."
  value       = data.azurerm_key_vault_secret.db_password.value
  sensitive   = true
}
```

Inspecteer de berekende waarden na een geslaagde `apply` via `terraform output`.

```bash safe
terraform output
terraform output -raw shared_vnet_id
terraform output -json
```

## Voorbeeld

```text output
db_connection_secret = <sensitive>
resource_prefix = "orders-prod"
shared_vnet_id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg-network-prod/providers/Microsoft.Network/virtualNetworks/vnet-shared-prod"
```

## Veelvoorkomende fouten

- **`sensitive = true` verwarren met state-encryptie**: Het markeren van een output als `sensitive` verbergt alleen de waarde in de terminaluitvoer. In `terraform.tfstate` blijft de waarde leesbaar staan tenzij je remote encryptie of OpenTofu client-side state-encryptie gebruikt.
- **Data source gebruiken voor een resource in dezelfde configuratie**: Verwijs voor resources die je zelf aanmaakt rechtstreeks naar `azurerm_virtual_network.main.id` in plaats van een `data`-blok, anders ontstaat een onnodige afhankelijkheid of faalt de eerste `plan`.
- **Foutmelding `Output refers to sensitive values`**: Zodra een output direct of indirect afhangt van een gevoelig attribuut, eist Terraform expliciet `sensitive = true` op het `output`-blok.
- **Overvolle `locals`-blokken zonder structuur**: Splits grote configuraties op in logische bestanden (bijv. `locals.tf`, `data.tf`, `outputs.tf`) zodat het team direct ziet waar lookups en exports staan.

## Controle achteraf

Controleer met `terraform plan` of alle `data`-lookups zonder fouten worden opgelost en verifieer dat gevoelige outputs gemaskeerd blijven.

```bash safe
terraform validate
terraform plan
terraform output
```

---
id: auto-tf-lifecycle-prevent-destroy-ignore
title: Resource-levenscyclus sturen met create_before_destroy, prevent_destroy en ignore_changes
category: automatisering
subcategory: Infrastructure as Code
description: Voorkom downtime, onbedoelde dataverwijdering en drift-loops door lifecycle-regels gericht toe te passen op kritieke Terraform-resources.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Terraform, OpenTofu, HCL, Infrastructure as Code]
tags: [Terraform, OpenTofu, lifecycle, prevent_destroy, create_before_destroy, ignore_changes, replace_triggered_by, IaC, betrouwbaarheid]
wp: [P2-K1-W2, B1-K2-W2]
related: [terraform-plan-review-drift, auto-tf-import-moved-removed-blocks, auto-tf-test-framework-validatie, terraform-iac-concept-basis]
status: practice
errorcodes: []
source: HashiCorp Terraform Lifecycle Meta-Argument | https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard vervangt Terraform een resource met een niet-aanpasbaar attribuut door eerst het oude object te verwijderen en daarna een nieuw object aan te maken. Bij een productie-database, TLS-certificaat of loadbalancer leidt dat tot dataverlies of een directe storing. Met het `lifecycle`-meta-argument stuur je nauwkeurig de volgorde van vervanging, blokkeer je destructieve plannen en negeer je attributen die door externe systemen (zoals autoscalers of tag-policies) worden beheerd.

## Kernonderdelen en opties

| Lifecycle-argument | Effect | Typisch praktijkvoorbeeld | Belangrijke beperking |
| --- | --- | --- | --- |
| `create_before_destroy` | Maakt eerst vervangende resource aan, verwijdert daarna de oude | Launch templates, TLS-certificaten, web-apps | Vereist unieke naamgeving (bijv. `name_prefix`) om naamconflicten te voorkomen |
| `prevent_destroy` | Laat `plan`/`apply` falen zodra de resource vernietigd zou worden | Productiedatabases, state-buckets, Key Vaults | Beschermt niet als het hele `resource`-blok uit de code wordt verwijderd |
| `ignore_changes` | Negeert verschillen op opgegeven attributen | `tags["LastPatched"]`, `desired_count` van autoscaler | Gebruik geen `all` tenzij een resource volledig extern wordt beheerd |
| `replace_triggered_by` | Dwingt vervanging af als een andere resource of waarde wijzigt | Container opnieuw uitrollen na wijziging van config-hash | Accepteert alleen referenties naar resources of attributen, geen willekeurige expressies |

## Stappenplan en voorbeeldscript

Pas de verschillende `lifecycle`-regels doelgericht toe per type resource: een productiedatabase met `prevent_destroy`, een TLS-certificaat met `create_before_destroy` en een app-service waarbij externe autoscaling- en tag-wijzigingen worden genegeerd.

```hcl
resource "azurerm_postgresql_flexible_server" "prod" {
  name                = "psql-orders-prod"
  resource_group_name = azurerm_resource_group.app.name
  location            = azurerm_resource_group.app.location
  version             = "16"
  sku_name            = "GP_Standard_D2s_v3"
  storage_mb          = 65536

  lifecycle {
    prevent_destroy = true
    ignore_changes = [
      zone,
      high_availability[0].standby_availability_zone,
    ]
  }
}

resource "aws_acm_certificate" "public" {
  domain_name       = "api.voorbeeld.nl"
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "azurerm_linux_web_app" "api" {
  name                = "app-orders-prod"
  resource_group_name = azurerm_resource_group.app.name
  location            = azurerm_resource_group.app.location
  service_plan_id     = azurerm_service_plan.prod.id

  site_config {
    always_on = true
  }

  lifecycle {
    ignore_changes = [
      tags["LastSecurityScan"],
      app_settings["RUNTIME_BUILD_ID"],
    ]
    replace_triggered_by = [
      terraform_data.app_release_trigger
    ]
  }
}

resource "terraform_data" "app_release_trigger" {
  input = var.release_version
}
```

Test het effect van `prevent_destroy` veilig via `terraform plan` voordat je wijzigingen in productie uitvoert.

```bash safe
terraform plan
```

## Voorbeeld

```text output
Planning failed. Terraform encountered an error while generating this plan.

Error: Instance cannot be destroyed

  on main.tf line 1:
   1: resource "azurerm_postgresql_flexible_server" "prod" {

Resource azurerm_postgresql_flexible_server.prod has lifecycle.prevent_destroy
set, but the plan calls for this resource to be destroyed. To avoid this error
and continue with the plan, either disable lifecycle.prevent_destroy or reduce
the scope of the plan using the -target option.
```

## Veelvoorkomende fouten

- **Naamconflict bij `create_before_destroy`**: Als een resource een vaste, globaal unieke naam heeft (zoals een S3-bucket of Azure Storage Account), mislukt het aanmaken van de nieuwe instantie voordat de oude weg is. Gebruik `name_prefix` of een suffix op basis van `random_id`.
- **Schijnveiligheid door `prevent_destroy`**: `prevent_destroy` blokkeert alleen plannen zolang het resourceblok in de HCL-code staat. Combineer dit altijd met cloud-native resource locks (zoals Azure Management Locks of AWS Deletion Protection).
- **Te brede `ignore_changes = all`**: Hierdoor detecteert Terraform geen enkele configuratiewijziging meer op die resource, inclusief beveiligingsinstellingen. Beperk de lijst tot de exacte attributen die extern wijzigen.
- **Variabelen gebruiken in `prevent_destroy`**: `prevent_destroy` verwacht een statische boolean (`true` of `false`) en accepteert geen variabele zoals `var.is_prod`.

## Controle achteraf

Controleer na het aanpassen van `lifecycle`-regels of `terraform plan` geen onbedoelde drift of vervangingen meer toont.

```bash safe
terraform validate
terraform plan -detailed-exitcode
```

---
id: auto-tf-opentofu-state-encryptie
title: OpenTofu gebruiken met native client-side state-encryptie
category: automatisering
subcategory: Infrastructure as Code
description: Migreer naar OpenTofu als open-source Terraform-alternatief en versleutel state- en planbestanden client-side met native state-encryptie.
kind: procedure
platform: Linux / Windows / macOS
difficulty: gevorderd
tech: [OpenTofu, Terraform, HCL, AES-GCM, KMS]
tags: [OpenTofu, Terraform, state-encryptie, PBKDF2, KMS, AES-GCM, security, open-source, IaC, automatisering]
wp: [P2-K1-W2, B1-K2-W1]
related: [auto-tf-remote-state-azure-s3-backend, terraform-state-lock-backup-herstel, terraform-provider-lockfile-beheren, auto-tf-terragrunt-dry-omgevingen]
status: practice
errorcodes: []
source: OpenTofu State Encryption Documentation | https://opentofu.org/docs/language/state/encryption/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

OpenTofu is de Linux Foundation open-source fork van Terraform en ondersteunt standaard HCL-configuraties en providers. Een belangrijk verschil is dat OpenTofu vanaf versie 1.7 native client-side state- en plan-encryptie biedt. Daarmee worden gevoelige waarden in `terraform.tfstate` en opgeslagen planbestanden al op de client versleuteld vóórdat ze naar een remote backend (zoals S3 of Azure Storage) worden geschreven, zodat opslagbeheerders de inhoud niet in platte tekst kunnen lezen.

## Kernonderdelen en opties

| Onderdeel | Functie | Beschikbare opties | Advies voor productie |
| --- | --- | --- | --- |
| `key_provider` | Levert de hoofdsleutel voor versleuteling | `pbkdf2`, `aws_kms`, `gcp_kms`, `openbao` | Gebruik in productie bij voorkeur een cloud-KMS met sleutelrotatie |
| `method` | Bepaalt het encryptie-algoritme | `aes_gcm` (256-bit) | Standaard en aanbevolen authentiserende encryptie |
| `state` | Encryptiebeleid voor state-bestanden | `method`, `enforced`, `fallback` | Zet `enforced = true` nadat de migratie klaar is |
| `plan` | Encryptiebeleid voor opgeslagen `.tfplan`-bestanden | `method`, `enforced`, `fallback` | Voorkomt lekkage van geheimen in CI/CD-artefacten |
| `fallback` | Maakt migratie vanuit onversleutelde state mogelijk | `unencrypted` of oude `method` | Verwijder `fallback` zodra alle states versleuteld zijn |

## Stappenplan en voorbeeldscript

Gebruik bij een overstap van een bestaande onversleutelde state tijdelijk een `fallback`-blok met `unencrypted`. Lever de passphrase nooit hardgecodeerd in Git aan, maar via een omgevingsvariabele zoals `TF_VAR_state_passphrase` (of gebruik een KMS-sleutel).

```hcl
variable "state_passphrase" {
  type        = string
  sensitive   = true
  description = "Minimaal 16 tekens lange passphrase voor PBKDF2-sleutelafleiding."
}

terraform {
  required_version = ">= 1.7.0"

  encryption {
    key_provider "pbkdf2" "state_key" {
      passphrase = var.state_passphrase
    }

    method "aes_gcm" "default" {
      keys = key_provider.pbkdf2.state_key
    }

    method "unencrypted" "migrate" {}

    state {
      method   = method.aes_gcm.default
      enforced = false

      fallback {
        method = method.unencrypted.migrate
      }
    }

    plan {
      method   = method.aes_gcm.default
      enforced = true
    }
  }
}
```

Stel de passphrase in via een omgevingsvariabele en voer `tofu init` en `tofu apply` uit om de bestaande state versleuteld weg te schrijven.

```bash change
export TF_VAR_state_passphrase="<STERKE_PASSPHRASE_MIN_16_TEKENS>"
tofu version
tofu init
tofu plan -out=encrypted.tfplan
tofu apply encrypted.tfplan
```

Verwijder na de eerste geslaagde `apply` het `fallback`-blok en `method "unencrypted" "migrate"`, en zet `enforced = true` onder `state` zodat onversleutelde states voortaan worden geweigerd.

## Voorbeeld

```text output
OpenTofu v1.8.8
on linux_amd64

Initializing the backend...
Initializing provider plugins...
OpenTofu has been successfully initialized!

Apply complete! Resources: 0 added, 0 changed, 0 destroyed.

# Inhoud van het state-bestand na client-side encryptie (ingekort):
{
  "serial": 4,
  "meta": {
    "key_provider.pbkdf2.state_key": {
      "salt": "k9J2...==",
      "iterations": 600000,
      "hash_function": "sha512"
    }
  },
  "encrypted_data": "8xP3m...",
  "encryption_version": "v0"
}
```

## Veelvoorkomende fouten

- **Passphrase verliezen zonder back-up**: Zonder de exacte passphrase of KMS-sleutel is de state onherstelbaar. Sla de sleutel altijd op in een beheerde secret store (Key Vault, Secrets Manager) met toegangscontrole.
- **Direct `enforced = true` zonder `fallback` bij bestaande state**: OpenTofu weigert dan de bestaande onversleutelde state in te lezen. Gebruik eerst een migratiestap met `fallback`.
- **Terraform CLI gebruiken op een met OpenTofu versleutelde state**: Standaard Terraform ondersteunt OpenTofu's `encryption`-blok niet en kan de versleutelde state niet lezen. Leg in de teamdocumentatie en CI/CD vast dat `tofu` verplicht is.
- **Te korte passphrase bij `pbkdf2`**: OpenTofu weigert passphrases korter dan 16 tekens om zwakke sleutelafleiding te voorkomen.

## Controle achteraf

Controleer dat de state daadwerkelijk versleuteld is opgeslagen (met het veld `encrypted_data` en zonder platte resource-attributen) en dat `tofu state list` met de juiste omgevingsvariabele foutloos werkt.

```bash safe
tofu state list
tofu plan -detailed-exitcode
```

---
id: auto-tf-terragrunt-dry-omgevingen
title: Multi-environment IaC zonder duplicatie met Terragrunt
category: automatisering
subcategory: Infrastructure as Code
description: Elimineer dubbele backend- en providerconfiguraties over dev, test en prod met een hiërarchische Terragrunt-structuur en dependency-beheer.
kind: procedure
platform: Linux / Windows / macOS
difficulty: gevorderd
tech: [Terragrunt, Terraform, OpenTofu, HCL]
tags: [Terragrunt, Terraform, OpenTofu, DRY, multi-environment, backend, dependencies, IaC, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [terraform-workspaces-environments-structuur, auto-tf-remote-state-azure-s3-backend, terraform-module-versiebronnen-beheren, auto-tf-opentofu-state-encryptie]
status: practice
errorcodes: []
source: Gruntwork Terragrunt Documentation | https://terragrunt.gruntwork.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je dezelfde Terraform-modules uitrolt over `dev`, `test` en `prod` (en meerdere regio's), kopieer je al snel tientallen identieke `backend.tf`- en `provider.tf`-bestanden. Een kleine wijziging in de providerversie of state-configuratie moet dan overal handmatig worden doorgevoerd. Terragrunt fungeert als dunne wrapper rond Terraform of OpenTofu en genereert backends, providers en module-afhankelijkheden centraal vanuit één bovenliggend `root.hcl`-bestand (Don't Repeat Yourself).

## Kernonderdelen en opties

| Terragrunt-onderdeel | Functie | Voordeel |
| --- | --- | --- |
| `remote_state` | Genereert `backend.tf` automatisch op basis van mapstructuur | Elke stack krijgt automatisch een unieke state-key zonder kopieerfouten |
| `generate` | Schrijft gedeelde `.tf`-bestanden (zoals `provider.tf`) | Provider- en versiebeleid op één centrale plek |
| `include "root"` | Erft configuratie van de bovenliggende `root.hcl` | Houdt omgevingsbestanden minimaal en leesbaar |
| `dependency` | Leest outputs uit een andere Terragrunt-stack | Bepaalt automatisch de juiste uitvoervolgorde bij `run-all` |
| `mock_outputs` | Levert tijdelijke waarden tijdens `plan` of `validate` | Voorkomt fouten wanneer de afhankelijke stack nog niet is uitgerold |

## Stappenplan en voorbeeldscript

Gebruik een overzichtelijke mappenstructuur waarbij omgeving en component direct de state-key bepalen:

```text
live/
  root.hcl
  dev/
    env.hcl
    network/terragrunt.hcl
    app/terragrunt.hcl
  prod/
    env.hcl
    network/terragrunt.hcl
    app/terragrunt.hcl
```

Definieer in `live/root.hcl` de centrale remote-state- en providergeneratie met `path_relative_to_include()` zodat elke map automatisch een eigen state-pad krijgt.

```hcl
# live/root.hcl
locals {
  env_vars = read_terragrunt_config(find_in_parent_folders("env.hcl"))
  env      = local.env_vars.locals.environment
  region   = local.env_vars.locals.aws_region
}

remote_state {
  backend = "s3"
  generate = {
    path      = "backend.tf"
    if_exists = "overwrite_terragrunt"
  }
  config = {
    bucket       = "org-tfstate-${local.env}"
    key          = "${path_relative_to_include()}/terraform.tfstate"
    region       = local.region
    encrypt      = true
    use_lockfile = true
  }
}

generate "provider" {
  path      = "provider.tf"
  if_exists = "overwrite_terragrunt"
  contents  = <<EOF
provider "aws" {
  region = "${local.region}"
  default_tags {
    tags = {
      Environment = "${local.env}"
      ManagedBy   = "Terragrunt"
    }
  }
}
EOF
}
```

Verwijs in `live/prod/app/terragrunt.hcl` naar de gedeelde module en koppel de uitvoer van de `network`-stack via `dependency`.

```hcl
# live/prod/app/terragrunt.hcl
include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "git::https://github.com/organisatie/tf-modules.git//modules/web-app?ref=v2.4.0"
}

dependency "network" {
  config_path = "../network"
  mock_outputs = {
    subnet_ids = ["subnet-00000000"]
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

inputs = {
  app_name   = "orders-api"
  subnet_ids = dependency.network.outputs.subnet_ids
}
```

Voer een plan uit op één component of op de volledige productie-omgeving in afhankelijkheidsvolgorde.

```bash safe
# Enkele component plannen
cd live/prod/app
terragrunt plan

# Alle stacks in prod in de juiste volgorde plannen
cd live/prod
terragrunt run-all plan
```

## Voorbeeld

```text output
INFO[0000] The stack at /repo/live/prod will be processed in the following order for command plan:
Group 1
- Module /repo/live/prod/network

Group 2
- Module /repo/live/prod/app

Plan: 2 to add, 0 to change, 0 to destroy.
```

## Veelvoorkomende fouten

- **Ontbrekende `mock_outputs` bij nieuwe omgevingen**: Zonder `mock_outputs` faalt `terragrunt run-all plan` op de `app`-stack omdat de `network`-stack nog geen state heeft. Beperk mocks met `mock_outputs_allowed_terraform_commands` tot `validate` en `plan`.
- **Ongecontroleerde `run-all apply` in productie**: Een brede `run-all apply` kan wijzigingen over meerdere kritieke stacks tegelijk uitrollen. Gebruik in productie bij voorkeur per-stack plannen of expliciete goedkeuringsstappen in CI/CD.
- **Handmatig `backend.tf` in de module laten staan**: Als een module al een `backend`-blok bevat, botst dit met de gegenereerde `backend.tf` van Terragrunt. Laat modules altijd backend-vrij.
- **Geen versiepin op `terraform.source`**: Gebruik altijd `?ref=v2.4.0` of een commit-SHA in plaats van `main`, zodat `prod` niet onverwacht een nieuwe moduleversie binnenhaalt.

## Controle achteraf

Controleer met `terragrunt render-json` of de samengevoegde configuratie exact de verwachte state-key en inputs oplevert.

```bash safe
cd live/prod/app
terragrunt validate
terragrunt render-json --terragrunt-json-out rendered.json
```

---
id: auto-tf-tflint-checkov-tfsec-security
title: Terraform-code statisch scannen op fouten en security-risico's met tflint en Checkov
category: automatisering
subcategory: Infrastructure as Code
description: Detecteer ongeldige cloud-SKU's, afgeschreven syntax en onveilige cloudconfiguraties vóór deployment met tflint en Checkov in lokale checks en CI/CD.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Terraform, tflint, Checkov, GitHub Actions, Infrastructure as Code]
tags: [Terraform, tflint, Checkov, security, SAST, linting, compliance, CI/CD, IaC, automatisering]
wp: [P2-K1-W2, B1-K2-W1]
related: [ci-cd-github-actions-basis, auto-tf-test-framework-validatie, auto-tf-drift-detection-geplande-plan, terraform-plan-review-drift]
status: practice
errorcodes: []
source: TFLint & Checkov Documentation | https://github.com/terraform-linters/tflint | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`terraform validate` controleert alleen of HCL syntactisch geldig is, maar merkt niet op dat een AWS-instantietype niet bestaat, dat een S3-bucket publiek toegankelijk is of dat encryptie ontbreekt. Door statische analyse met `tflint` (provider-specifieke lintregels) te combineren met `Checkov` (security- en compliance-controles op basis van CIS-benchmarks) vang je fouten en misconfiguraties al tijdens het pull request af, nog voordat er één cloudresource wordt aangemaakt.

## Kernonderdelen en opties

| Tool / instelling | Focusgebied | Belangrijke vlag of configuratie | Wanneer inzetten |
| --- | --- | --- | --- |
| `tflint` | Provider-specifieke fouten, ongebruikte variabelen, naamgeving | `.tflint.hcl` met `plugin "azurerm"` of `plugin "aws"` | Lokaal via pre-commit en in elke PR-pipeline |
| `checkov` | Security-misconfiguraties (encryptie, IAM, netwerk, logging) | `-d . --framework terraform` of `-f tfplan.json` | PR-controle op broncode en op gegenereerd plan |
| `checkov:skip` | Gerichte uitzondering met verplichte motivatie | `# checkov:skip=CKV_AZURE_33: Logging via centrale hub` | Alleen bij gedocumenteerde, goedgekeurde uitzondering |
| `soft-fail` / `hard-fail` | Bepaalt of een bevinding de pipeline blokkeert | `--soft-fail` tijdens invoering, daarna standaard blokkerend | Gefaseerde uitrol op bestaande repositories |

## Stappenplan en voorbeeldscript

Maak een `.tflint.hcl`-bestand in de root van je repository om standaardregels en een cloudprovider-plugin (hier Azure) te activeren.

```hcl
# .tflint.hcl
plugin "terraform" {
  enabled = true
  preset  = "recommended"
}

plugin "azurerm" {
  enabled = true
  version = "0.27.0"
  source  = "github.com/terraform-linters/tflint-ruleset-azurerm"
}

rule "terraform_unused_declarations" {
  enabled = true
}

rule "terraform_documented_variables" {
  enabled = true
}
```

Initialiseer de `tflint`-plugins en voer zowel `tflint` als `checkov` uit op de configuratie.

```bash safe
# TFLint plugins ophalen en alle submappen scannen
tflint --init
tflint --recursive

# Checkov uitvoeren op de huidige Terraform-map
checkov -d . --framework terraform --compact --quiet
```

Neem beide scanners op in een GitHub Actions-workflow zodat elk pull request automatisch wordt getoetst.

```yaml
name: IaC Static Analysis
on:
  pull_request:
    paths:
      - "**/*.tf"
      - ".tflint.hcl"

jobs:
  lint-and-security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Installeer en draai TFLint
        uses: terraform-linters/setup-tflint@v4
        with:
          tflint_version: v0.55.0

      - name: TFLint controle
        run: |
          tflint --init
          tflint --recursive --format compact

      - name: Checkov security scan
        uses: bridgecrewio/checkov-action@v12
        with:
          directory: .
          framework: terraform
          compact: true
          quiet: true
```

## Voorbeeld

```text output
1 issue(s) found:
variables.tf:12:1: Warning - variable "legacy_tag" is declared but not used (terraform_unused_declarations)

terraform scan results:
Passed checks: 14, Failed checks: 1, Skipped checks: 0

Check: CKV_AZURE_59: "Ensure that Storage accounts disallow public access"
	FAILED for resource: azurerm_storage_account.logs
	File: /storage.tf:1-12
```

## Veelvoorkomende fouten

- **`tflint --init` vergeten in CI/CD**: Zonder `--init` zijn de geconfigureerde provider-plugins niet gedownload en meldt `tflint` een fout. Roep `tflint --init` altijd aan vóór `tflint --recursive`.
- **Alleen `.tf`-bestanden scannen bij dynamische variabelen**: Checkov kan waarden uit `.tfvars` of externe modules soms pas volledig beoordelen op een JSON-plan. Exporteer voor kritieke omgevingen `terraform show -json tfplan > tfplan.json` en scan dat bestand met `checkov -f tfplan.json`.
- **Uitzonderingen zonder reden toevoegen**: Een `checkov:skip` zonder onderbouwing ondermijnt de auditwaarde. Verplicht in code reviews een korte verklaring achter de dubbele punt.
- **Verouderde `tfsec`-acties blijven gebruiken**: `tfsec` is grotendeels opgegaan in Trivy (`trivy config .`). Kies bewust voor Checkov of Trivy naast `tflint` zodat je actieve regelsets krijgt.

## Controle achteraf

Los alle gemelde waarschuwingen op en bevestig dat zowel `tflint` als `checkov` met exitcode `0` eindigen.

```bash safe
tflint --recursive
checkov -d . --framework terraform --compact --quiet
```

---
id: auto-tf-test-framework-validatie
title: Terraform-modules geautomatiseerd testen met terraform test en preconditions
category: automatisering
subcategory: Infrastructure as Code
description: Test Terraform- en OpenTofu-modules geautomatiseerd met .tftest.hcl-bestanden, mock_provider en precondition/postcondition-controles.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Terraform, OpenTofu, HCL, Infrastructure as Code]
tags: [Terraform, OpenTofu, terraform-test, tftest, precondition, postcondition, validation, mock_provider, modules, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-tf-tflint-checkov-tfsec-security, auto-tf-data-sources-locals-outputs, terraform-module-versiebronnen-beheren, ci-cd-github-actions-basis]
status: practice
errorcodes: []
source: HashiCorp Terraform Tests Documentation | https://developer.hashicorp.com/terraform/language/tests | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Herbruikbare Terraform-modules worden vaak door meerdere teams gebruikt; een fout in een variabele-expressie of resource-attribuut kan direct tientallen omgevingen raken. Met `variable` `validation`-, `precondition`- en `postcondition`-blokken bouw je directe vangnetten in de module zelf, en met het ingebouwde `terraform test`-framework (`.tftest.hcl`) verifieer je automatisch zowel snelle plan-tests (met `mock_provider`) als volledige integratietests in CI/CD.

## Kernonderdelen en opties

| Testmechanisme | Uitvoermoment | Doel | Cloud-credentials nodig? |
| --- | --- | --- | --- |
| `validation` in `variable` | Bij het inlezen van variabelen | Ongeldige invoer (zoals foute omgevingsnaam of CIDR) direct afwijzen | Nee |
| `precondition` in `lifecycle` | Vóór aanmaken of wijzigen van resource | Aannames over invoer of `data`-sources controleren | Afhankelijk van `data`-source |
| `postcondition` in `lifecycle` | Na aanmaken of wijzigen van resource | Verifiëren dat de echte cloudresource aan eisen voldoet | Ja (bij `apply`) |
| `run` met `command = plan` | Tijdens `terraform test` | Snelle unit-test op berekende namen, tags en foutgevallen | Nee (met `mock_provider`) |
| `run` met `command = apply` | Tijdens `terraform test` | Echte integratietest inclusief automatische `destroy` achteraf | Ja |

## Stappenplan en voorbeeldscript

Voeg eerst invoervalidatie en een `precondition` toe in de module (`main.tf`), zodat ongeldige configuraties altijd met een duidelijke foutmelding stoppen.

```hcl
# variables.tf
variable "environment" {
  type        = string
  description = "Doelomgeving voor de storage-module."

  validation {
    condition     = contains(["dev", "test", "prod"], var.environment)
    error_message = "environment moet dev, test of prod zijn."
  }
}

variable "enable_https_only" {
  type    = bool
  default = true
}

# main.tf
resource "azurerm_storage_account" "this" {
  name                     = "stapp${var.environment}01"
  resource_group_name      = var.resource_group_name
  location                 = var.location
  account_tier             = "Standard"
  account_replication_type = var.environment == "prod" ? "ZRS" : "LRS"
  https_traffic_only_enabled = var.enable_https_only

  lifecycle {
    precondition {
      condition     = var.environment != "prod" || var.enable_https_only == true
      error_message = "In prod moet https_traffic_only_enabled altijd true zijn."
    }
  }
}
```

Schrijf vervolgens een unit-test in `tests/storage_unit.tftest.hcl` die met `mock_provider` zonder echte cloudtoegang controleert of `prod` automatisch `ZRS`-replicatie kiest en of een ongeldige omgeving correct wordt geweigerd.

```hcl
# tests/storage_unit.tftest.hcl
mock_provider "azurerm" {}

variables {
  resource_group_name = "rg-test-unit"
  location            = "westeurope"
}

run "prod_gebruikt_zrs_replicatie" {
  command = plan

  variables {
    environment       = "prod"
    enable_https_only = true
  }

  assert {
    condition     = azurerm_storage_account.this.account_replication_type == "ZRS"
    error_message = "Productie-storage moet ZRS-replicatie gebruiken."
  }
}

run "ongeldige_omgeving_wordt_geweigerd" {
  command = plan

  variables {
    environment = "staging"
  }

  expect_failures = [
    var.environment,
  ]
}
```

Voer de testsuite uit vanuit de root van de module.

```bash safe
terraform init -backend=false
terraform test -verbose
```

## Voorbeeld

```text output
tests/storage_unit.tftest.hcl... in progress
  run "prod_gebruikt_zrs_replicatie"... pass
  run "ongeldige_omgeving_wordt_geweigerd"... pass
tests/storage_unit.tftest.hcl... tearing down
tests/storage_unit.tftest.hcl... pass

Success! 2 passed, 0 failed.
```

## Veelvoorkomende fouten

- **Verwachten dat `mock_provider` echte cloudvalidatie uitvoert**: `mock_provider` genereert dummy-waarden en test geen provider-API-limieten (zoals al bezette storage-namen). Combineer snelle unit-tests met periodieke `command = apply`-integratietests in een sandbox-account.
- **`expect_failures` zonder expliciete referentie**: Geef in `expect_failures` het exacte blok op (zoals `var.environment` of `azurerm_storage_account.this`), anders slaagt de test onterecht door een totaal andere fout.
- **Testbestanden met verkeerde extensie**: `terraform test` herkent alleen bestanden die eindigen op `.tftest.hcl` of `.tftest.json` (in de root of in de map `tests/`).
- **Restresources na afgebroken integratietest**: Hoewel `terraform test` na `command = apply` automatisch opruimt, kunnen bij een harde CI-timeout toch resources achterblijven. Draai integratietests altijd in een afgescheiden test-subscription met automatische opschoonpolicy.

## Controle achteraf

Draai de volledige testsuite in de CI-pipeline en verifieer dat zowel positieve als negatieve (`expect_failures`) scenario's slagen.

```bash safe
terraform fmt -check -recursive
terraform validate
terraform test
```

---
id: auto-tf-drift-detection-geplande-plan
title: Geautomatiseerde IaC drift-detectie met terraform plan -detailed-exitcode in CI/CD
category: automatisering
subcategory: Infrastructure as Code
description: Detecteer handmatige wijzigingen in cloudomgevingen automatisch via een geplande CI/CD-workflow met terraform plan -detailed-exitcode en meldingen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Terraform, OpenTofu, GitHub Actions, CI/CD]
tags: [Terraform, OpenTofu, drift-detection, detailed-exitcode, CI/CD, GitHub-Actions, monitoring, compliance, IaC, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [terraform-plan-review-drift, ci-cd-github-actions-basis, auto-tf-tflint-checkov-tfsec-security, auto-tf-lifecycle-prevent-destroy-ignore]
status: practice
errorcodes: []
source: HashiCorp Terraform Plan Command Documentation | https://developer.hashicorp.com/terraform/cli/commands/plan | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zelfs met strikte IaC-procedures ontstaan er in de praktijk handmatige wijzigingen via de cloudportal, nood-hotfixes of externe beleidsregels. Zonder geautomatiseerde controle ontdek je die configuratiedrift pas weken later tijdens een reguliere deployment, met onverwachte downtime of overschreven noodfixes als gevolg. Met een geplande CI/CD-job die `terraform plan -detailed-exitcode` uitvoert (alleen-lezen, zonder `apply`) signaleer je drift elke ochtend direct en veilig.

## Kernonderdelen en opties

| Exitcode / optie | Betekenis | Gewenste actie in CI/CD |
| --- | --- | --- |
| Exitcode `0` | Plan geslaagd, geen verschillen tussen code en werkelijkheid | Workflow slaagt stilzwijgend (geen drift) |
| Exitcode `1` | Fout opgetreden (authenticatie, syntax, state-lock of API-fout) | Pipeline laten falen en beheerteam waarschuwen |
| Exitcode `2` | Plan geslaagd, maar er zijn verschillen (drift) gedetecteerd | Issue aanmaken of webhook/Slack-melding sturen met plan-samenvatting |
| `-input=false -no-color` | Voorkomt interactieve prompts en ANSI-kleurcodes | Schone, leesbare logbestanden voor issues en meldingen |
| `-lock=false` (optioneel) | Voorkomt blokkade van actieve deployments (alleen bij read-only check) | Gebruik standaard mét lock, of `-lock-timeout=5m` om races te vermijden |

## Stappenplan en voorbeeldscript

Maak een geplande GitHub Actions-workflow (`.github/workflows/terraform-drift.yml`) aan die elke werkdag om 07:00 UTC draait met een alleen-lezen cloudrol (OIDC) en de exitcode van `terraform plan` expliciet afhandelt.

```yaml
name: Terraform Drift Detection
on:
  schedule:
    - cron: "0 7 * * 1-5"
  workflow_dispatch:

permissions:
  id-token: write
  contents: read
  issues: write

jobs:
  drift-check:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: infra/prod
    steps:
      - uses: actions/checkout@v4

      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.9.8
          terraform_wrapper: false

      - name: Azure OIDC login (alleen-lezen rol voor drift-check)
        uses: azure/login@v2
        with:
          client-id: ${{ secrets.AZURE_CLIENT_ID }}
          tenant-id: ${{ secrets.AZURE_TENANT_ID }}
          subscription-id: ${{ secrets.AZURE_SUBSCRIPTION_ID }}

      - name: Terraform Init
        run: terraform init -input=false

      - name: Controleer op configuratiedrift
        id: plan
        run: |
          set +e
          terraform plan -detailed-exitcode -input=false -no-color -lock-timeout=5m > plan_output.txt 2>&1
          EXIT_CODE=$?
          set -e
          echo "exitcode=$EXIT_CODE" >> "$GITHUB_OUTPUT"
          cat plan_output.txt
          if [ "$EXIT_CODE" -eq 1 ]; then
            echo "Terraform plan mislukt met foutcode 1."
            exit 1
          fi

      - name: Open GitHub Issue bij gedetecteerde drift
        if: steps.plan.outputs.exitcode == '2'
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          gh issue create \
            --title "IaC drift gedetecteerd in infra/prod" \
            --label "iac-drift" \
            --body "Geplande drift-check vond verschillen tussen Git en de live omgeving. Controleer de workflow-run: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}"
```

Let op `terraform_wrapper: false` bij `hashicorp/setup-terraform`: zonder deze instelling onderschept het wrapper-script de oorspronkelijke exitcode `2` of wijzigt het de standaarduitvoer.

## Voorbeeld

```text output
azurerm_network_security_group.this: Refreshing state...
azurerm_subnet.this["app"]: Refreshing state...

Note: Objects have changed outside of Terraform

Terraform detected the following changes made outside of Terraform since the
last "terraform apply" which may have affected this plan:

  # azurerm_network_security_group.this has changed
  ~ resource "azurerm_network_security_group" "this" {
      ~ security_rule = [
          + { name = "temp-debug-rdp", priority = 120, destination_port_range = "3389" }
        ]
    }

Plan: 0 to add, 1 to change, 0 to destroy.
exitcode=2
```

## Veelvoorkomende fouten

- **Automatisch `terraform apply` draaien bij drift**: Blind terugdraaien kan een legitieme nood-hotfix ongedaan maken. Drift-detectie moet altijd eerst melden zodat een engineer beslist of de code wordt bijgewerkt of de cloudwijziging wordt teruggedraaid.
- **Ruwe `plan_output.txt` direct in een publiek issue of chatkanaal plakken**: Plan-uitvoer kan interne IP-adressen, resource-namen of gevoelige metadata bevatten. Verwijs in de melding naar de beveiligde CI-run in plaats van de volledige log te kopiëren.
- **Te brede rechten op de drift-check-identiteit**: Gebruik voor de geplande check een aparte rol met alleen leesrechten op de cloudresources en schrijfrechten op de state-lock (of gebruik `-lock=false` als de state strikt read-only moet blijven).
- **Vergeten van `set +e` rond `terraform plan -detailed-exitcode`**: Omdat Bash in GitHub Actions standaard met `set -e` draait, breekt de stap bij exitcode `2` direct af voordat je de melding kunt versturen.

## Controle achteraf

Start de workflow eenmalig handmatig via `workflow_dispatch` om te verifiëren dat exitcode `0` groen eindigt en test met een onschuldige tag-wijziging in een testomgeving of exitcode `2` correct een melding aanmaakt.

```bash safe
terraform plan -detailed-exitcode -input=false -no-color
echo $?
```
