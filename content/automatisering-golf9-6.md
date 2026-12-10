---
id: auto-bicep-basis-modules-bicepparam
title: Azure-infrastructuur declaratief uitrollen met Bicep, modules en .bicepparam
category: automatisering
subcategory: Infrastructure as Code
description: Azure-resources herhaalbaar en modulair uitrollen met Azure Bicep, herbruikbare modules en getypeerde .bicepparam-parameterbestanden.
kind: procedure
platform: Azure / Azure CLI
difficulty: gemiddeld
tech: [Azure Bicep, Azure CLI, ARM]
tags: [Bicep, Azure, IaC, modules, bicepparam, ARM, deployment, declaratief, resource-group]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-bicep-what-if-deployment-stacks, terraform-iac-concept-basis, auto-az-cli-jmespath-query-beheer]
status: practice
errorcodes: []
source: Microsoft Learn Azure Bicep-documentatie | https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Azure Bicep is een domeinspecifieke taal (DSL) die direct compileert naar Azure Resource Manager (ARM)-templates. In plaats van foutgevoelige JSON-bestanden of handmatige klikacties in het Azure Portal beschrijf je de gewenste eindsituatie leesbaar en modulair. Met herbruikbare modules en `.bicepparam`-bestanden rol je identieke omgevingen (zoals test en productie) consistent uit vanuit versiebeheer.

## Kernonderdelen en opties

Bicep scheidt infrastructuurdefinities (`.bicep`), herbruikbare bouwblokken (`modules/`) en omgevingsspecifieke waarden (`.bicepparam`). Omdat Bicep geen extern statebestand gebruikt maar de live ARM-toestand vergelijkt, heb je geen aparte state-opslag nodig zoals bij Terraform.

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `param` + decorators | Definieert invoer met validatie (`@allowed`, `@minLength`, `@secure`) | Omgevingsnaam, SKU en geheime waarden afdwingen |
| `resource` | Declareert een Azure-resource met API-versie | Storage Account, VNet, Key Vault of App Service |
| `module` | Roept een los `.bicep`-bestand of registry-module aan | Herbruikbare netwerk-, opslag- of loggingcomponenten |
| `output` | Exporteert waarden naar de aanroeper of CI/CD-pipeline | Resource-ID, FQDN of endpoint doorgeven |
| `.bicepparam` | Getypeerd parameterbestand gekoppeld via `using` | Gescheiden waarden voor `dev.bicepparam` en `prod.bicepparam` |
| `az bicep build` / `lint` | Compileert en controleert syntax en best practices | Lokale en CI/CD-validatie vóór uitrol |

## Stappenplan en voorbeeldscript

Maak eerst een herbruikbare module `modules/storage.bicep` die standaard veilige instellingen (HTTPS-only en TLS 1.2) afdwingt.

```bicep
@minLength(3)
@maxLength(24)
param storageName string

param location string = resourceGroup().location

@allowed([
  'Standard_LRS'
  'Standard_ZRS'
])
param skuName string = 'Standard_LRS'

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageName
  location: location
  sku: {
    name: skuName
  }
  kind: 'StorageV2'
  properties: {
    supportsHttpsTrafficOnly: true
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
  }
}

output storageId string = storage.id
output blobEndpoint string = storage.properties.primaryEndpoints.blob
```

Roep deze module aan vanuit `main.bicep` en koppel omgevingsspecifieke parameters via `prod.bicepparam`.

```bicep
param env string
param location string = resourceGroup().location
param storageSku string = 'Standard_LRS'

var uniqueSuffix = take(uniqueString(resourceGroup().id), 6)
var storageAccountName = toLower('st${env}${uniqueSuffix}')

module appStorage './modules/storage.bicep' = {
  name: 'deploy-storage-${env}'
  params: {
    storageName: storageAccountName
    location: location
    skuName: storageSku
  }
}

output blobUrl string = appStorage.outputs.blobEndpoint
```

```bicep
using './main.bicep'

param env = 'prod'
param location = 'westeurope'
param storageSku = 'Standard_ZRS'
```

Valideer de template lokaal en rol deze daarna uit op een resourcegroep via de Azure CLI.

```bash change
az bicep lint --file main.bicep
az group create --name rg-app-prod --location westeurope
az deployment group create \
  --name deploy-app-prod \
  --resource-group rg-app-prod \
  --parameters prod.bicepparam
```

## Voorbeeld

```text output
{
  "name": "deploy-app-prod",
  "properties": {
    "outputs": {
      "blobUrl": {
        "type": "String",
        "value": "https://stprod4k9x2m.blob.core.windows.net/"
      }
    },
    "provisioningState": "Succeeded"
  }
}
```

## Veelvoorkomende fouten

- **Ongeldige Storage Account-naam**: Namen mogen alleen kleine letters en cijfers bevatten (3–24 tekens) en moeten wereldwijd uniek zijn. Gebruik `toLower()` en `uniqueString(resourceGroup().id)` om naamconflicten te voorkomen.
- **Verouderde Bicep CLI-versie**: Oudere CLI-versies herkennen `.bicepparam` of recente resource-API's niet. Werk Bicep bij met `az bicep upgrade`.
- **Geheimen in `.bicepparam` of `output`**: Zet nooit wachtwoorden of sleutels in gewone parameters of outputs; outputs blijven zichtbaar in de ARM-deploymentgeschiedenis. Gebruik `@secure()` en Key Vault-referenties.
- **Hardcoded locatie**: Wanneer je `westeurope` vast in modules zet, kun je de module niet in andere regio's hergebruiken. Gebruik `resourceGroup().location` als standaardwaarde.

## Controle achteraf

Controleer of de deployment geslaagd is, bekijk de gegenereerde outputs en verifieer dat een herhaalde uitrol idempotent blijft zonder onbedoelde wijzigingen.

```bash safe
az deployment group show \
  --resource-group rg-app-prod \
  --name deploy-app-prod \
  --query '{state:properties.provisioningState, outputs:properties.outputs}'

az storage account list \
  --resource-group rg-app-prod \
  --query '[].{naam:name, tls:minimumTlsVersion, httpsOnly:enableHttpsTrafficOnly}' \
  --output table
```

---
id: auto-bicep-what-if-deployment-stacks
title: Azure-wijzigingen vooraf toetsen met Bicep what-if en Deployment Stacks
category: automatisering
subcategory: Infrastructure as Code
description: Impact van Azure Bicep-wijzigingen vooraf controleren met what-if en de volledige levenscyclus van resources veilig beheren met Azure Deployment Stacks.
kind: procedure
platform: Azure / Azure CLI
difficulty: gevorderd
tech: [Azure Bicep, Azure CLI, Deployment Stacks]
tags: [Bicep, what-if, Deployment Stacks, Azure, IaC, drift, deny-settings, lifecycle, delete]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-bicep-basis-modules-bicepparam, auto-az-cli-jmespath-query-beheer, ci-cd-github-actions-basis]
status: practice
errorcodes: []
source: Microsoft Learn Azure Deployment Stacks-documentatie | https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/deployment-stacks | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard `az deployment group create` voegt resources toe of werkt ze bij, maar ruimt verwijderde resources uit je Bicep-code niet op. Met `what-if` zie je vóór uitrol precies welke resources worden aangemaakt, aangepast of verwijderd. Met Azure Deployment Stacks bundel je resources als één beheereenheid, inclusief automatische opschoning van verweesde resources en `denySettings` tegen ongewenste handmatige wijzigingen.

## Kernonderdelen en opties

Deployment Stacks vervangen de riskante `Complete`-deploymentmodus. Je kiest per stack exact wat er gebeurt wanneer een resource uit de Bicep-template verdwijnt of wanneer de hele stack wordt verwijderd.

| Optie / commando | Functie | Typisch gebruik |
| --- | --- | --- |
| `az deployment group what-if` | Simuleert een Bicep-uitrol zonder wijzigingen toe te passen | Pull-request-controles en voorcontrole in productie |
| `--result-format FullResourcePayloads` | Toont gedetailleerde eigenschapswijzigingen in `what-if` | Exacte diff van SKU, tags of netwerkregels inzien |
| `az stack group create` | Maakt of werkt een Deployment Stack op resourcegroepniveau bij | Gecoördineerd levenscyclusbeheer van een applicatiestack |
| `--action-on-unmanage detachAll` | Laat verwijderde resources bestaan maar ontkoppelt ze van de stack | Veilige migratie of bescherming van stateful opslag |
| `--action-on-unmanage deleteResources` | Verwijdert resources die uit de Bicep-template zijn gehaald | Voorkomen van achtergebleven (orphaned) cloudresources |
| `--deny-settings-mode denyWriteAndDelete` | Blokkeert handmatige wijzigingen en verwijdering via Azure | Drift voorkomen in productieomgevingen |

## Stappenplan en voorbeeldscript

Voer eerst een `what-if`-analyse uit tegen de doel-resourcegroep. Gebruik `--no-pretty-print` of standaard kleuruitvoer in pipelines om wijzigingen direct te beoordelen.

```bash safe
az deployment group what-if \
  --resource-group rg-app-prod \
  --parameters prod.bicepparam \
  --exclude-change-types NoChange Ignore
```

Maak daarna een Deployment Stack aan die alle resources in `main.bicep` beheert, handmatige wijzigingen blokkeert (behalve voor de opgegeven beheergroep of deployment-principal) en verweesde resources veilig opschoont.

```bash change
az stack group create \
  --name stack-app-prod \
  --resource-group rg-app-prod \
  --template-file main.bicep \
  --parameters prod.bicepparam \
  --action-on-unmanage deleteResources \
  --deny-settings-mode denyWriteAndDelete \
  --deny-settings-excluded-principals "<OBJECT_ID_ADMIN_GROEP>" \
  --yes
```

Wanneer je later een hele testomgeving wilt afbreken inclusief alle door de stack beheerde resources, gebruik je `az stack group delete`.

```bash change
az stack group delete \
  --name stack-app-test \
  --resource-group rg-app-test \
  --action-on-unmanage deleteAll \
  --yes
```

## Voorbeeld

```text output
Note: The result may contain false positive predictions (noise).
Resource and property changes are indicated with these symbols:
  + Create
  ~ Modify
  - Delete

Scope: /subscriptions/<SUBSCRIPTION_ID>/resourceGroups/rg-app-prod

  ~ Microsoft.Storage/storageAccounts/stprod4k9x2m [2023-05-01]
    ~ sku.name: "Standard_LRS" => "Standard_ZRS"

Resource changes: 1 to modify.
```

## Veelvoorkomende fouten

- **False positives (ruis) in `what-if`**: Sommige Azure Resource Providers geven standaardwaarden of read-only eigenschappen terug die in de template ontbreken. Filter ruis met `--exclude-change-types NoChange Ignore` en beoordeel vooral `+`, `-` en wijzigingen in `sku` of `properties`.
- **Onbedoeld verwijderen van data-resources**: Met `--action-on-unmanage deleteResources` wordt ook een Storage Account of database verwijderd als die uit de template verdwijnt. Kies voor stateful lagen `detachAll` of scheid stateful en stateless stacks.
- **Zichzelf buitensluiten met `denyWriteAndDelete`**: Als je geen `--deny-settings-excluded-principals` of `--deny-settings-excluded-actions` meegeeft, kunnen beheerders zelfs geen noodacties uitvoeren zonder eerst de stack bij te werken.
- **Vergeten dat `what-if` geen stack-verwijderingen voorspelt**: `az deployment group what-if` simuleert een reguliere ARM-deployment en toont geen resources die door `--action-on-unmanage` uit een Deployment Stack worden verwijderd. Controleer `az stack group show` vóór grote opschoningen.

## Controle achteraf

Controleer de status van de Deployment Stack, de beheerde resources en de actieve deny-instellingen.

```bash safe
az stack group show \
  --name stack-app-prod \
  --resource-group rg-app-prod \
  --query '{status:provisioningState, denyMode:denySettings.mode, resources:resources[].id}'

az stack group list \
  --resource-group rg-app-prod \
  --output table
```

---
id: auto-packer-golden-image-linux-windows
title: Geautomatiseerde golden VM-images bouwen met HashiCorp Packer HCL2
category: automatisering
subcategory: Cloud en provisioning
description: Reproduceerbare Linux- en Windows-VM-images voor Azure, AWS, VMware of Hyper-V geautomatiseerd bouwen en patchen met HashiCorp Packer HCL2.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Packer, HCL2, Ansible, Azure]
tags: [Packer, HCL2, golden-image, VM, provisioning, immutable-infrastructure, Azure, VMware, Hyper-V]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-cloud-init-windows-cloudbase-init, ansible-concept-playbook, cloud-init-cloud-config-schrijven-valideren-diagnose]
status: practice
errorcodes: []
source: HashiCorp Packer-documentatie | https://developer.hashicorp.com/packer/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig VM-templates patchen en inrichten leidt tot configuratiedrift en trage uitroltijden. Met HashiCorp Packer bouw je vanuit declaratieve HCL2-code volledig bijgewerkte, geharde golden images voor onder andere Azure, AWS, VMware vSphere en Hyper-V. Nieuwe VM's starten direct vanaf een getest image met minimale opstarttijd.

## Kernonderdelen en opties

Een Packer-configuratie in HCL2 (`*.pkr.hcl`) bestaat uit plugins, één of meer `source`-blokken (doelplatform) en een `build`-blok met provisioners (configuratie) en post-processors (verwerking van artefacten).

| HCL2-blok / commando | Functie | Typisch gebruik |
| --- | --- | --- |
| `packer { required_plugins }` | Declareert externe platform-plugins met versiebeperking | `azure`, `amazon`, `vsphere`, `hyperv`, `ansible` |
| `source "<builder>" "<naam>"` | Definieert basis-image, regio, authenticatie en einddoel | `azure-arm`, `amazon-ebs`, `vsphere-iso`, `hyperv-iso` |
| `provisioner` | Voert installaties en hardening uit op de tijdelijke bouw-VM | `shell`, `powershell`, `ansible`, `windows-restart` |
| `post-processor` | Verwerkt het resultaat na de bouw | `manifest` voor image-ID's vastleggen in CI/CD |
| `packer init .` | Downloadt de vereiste plugins | Eerste stap in lokale workflow en CI-pipeline |
| `packer validate .` | Controleert HCL2-syntax en variabelen | Fouten afvangen vóór kostbare cloud-builds |

## Stappenplan en voorbeeldscript

Maak een bestand `ubuntu-azure.pkr.hcl` dat een Ubuntu 24.04 LTS-image in Azure bouwt, pakketten bijwerkt, een Ansible-playbook draait en het systeem generaliseert met `waagent -deprovision+user`.

```hcl
packer {
  required_version = ">= 1.10.0"
  required_plugins {
    azure = {
      version = ">= 2.1.0"
      source  = "github.com/hashicorp/azure"
    }
    ansible = {
      version = ">= 1.1.0"
      source  = "github.com/hashicorp/ansible"
    }
  }
}

variable "subscription_id" {
  type = string
}

variable "resource_group" {
  type    = string
  default = "rg-images-prod"
}

variable "image_version" {
  type    = string
  default = "2026.12.1"
}

source "azure-arm" "ubuntu_golden" {
  use_azure_cli_auth               = true
  subscription_id                  = var.subscription_id
  managed_image_resource_group_name = var.resource_group
  managed_image_name               = "img-ubuntu2404-${var.image_version}"

  os_type         = "Linux"
  image_publisher = "Canonical"
  image_offer     = "ubuntu-24_04-lts"
  image_sku       = "server"
  location        = "westeurope"
  vm_size         = "Standard_D2s_v3"
}

build {
  sources = ["source.azure-arm.ubuntu_golden"]

  provisioner "shell" {
    execute_command = "chmod +x {{ .Path }}; {{ .Vars }} sudo -E sh '{{ .Path }}'"
    inline = [
      "export DEBIAN_FRONTEND=noninteractive",
      "apt-get update",
      "apt-get upgrade -y",
      "apt-get install -y ca-certificates curl jq"
    ]
  }

  provisioner "ansible" {
    playbook_file = "./playbooks/hardening.yml"
  }

  provisioner "shell" {
    execute_command = "chmod +x {{ .Path }}; {{ .Vars }} sudo -E sh '{{ .Path }}'"
    inline = [
      "/usr/sbin/waagent -force -deprovision+user && export HISTSIZE=0 && sync"
    ]
  }

  post-processor "manifest" {
    output = "packer-manifest.json"
  }
}
```

Initialiseer de plugins, valideer de configuratie en start de image-build met de huidige Azure CLI-sessie.

```bash change
packer init .
packer validate -var "subscription_id=$AZURE_SUBSCRIPTION_ID" .
packer build -var "subscription_id=$AZURE_SUBSCRIPTION_ID" .
```

## Voorbeeld

```text output
azure-arm.ubuntu_golden: output will be in this color.

==> azure-arm.ubuntu_golden: Running builder ...
==> azure-arm.ubuntu_golden: Provisioning with shell script: /tmp/packer-shell12345
==> azure-arm.ubuntu_golden: Provisioning with Ansible...
==> azure-arm.ubuntu_golden: Querying the machine's properties ...
==> azure-arm.ubuntu_golden: Deleting the temporary OS disk ...
Build 'azure-arm.ubuntu_golden' finished after 7 minutes 18 seconds.

==> Builds finished. The artifacts of successful builds are:
--> azure-arm.ubuntu_golden: Azure.ResourceManagement.VMImage:
ManagedImageName: img-ubuntu2404-2026.12.1
ManagedImageLocation: westeurope
```

## Veelvoorkomende fouten

- **Generalisatie vergeten (deprovision / Sysprep)**: Zonder `waagent -deprovision+user` (Linux op Azure), `cloud-init clean` of `Sysprep /generalize /oobe /shutdown` (Windows) bevatten nieuwe VM's dubbele hostnames, SSH-hostkeys of SID's.
- **Interactieve prompts tijdens `apt-get` of Windows Update**: Zonder `DEBIAN_FRONTEND=noninteractive` blijft de Linux-build hangen op een dialoogvenster tot de timeout verloopt.
- **Achtergebleven tijdelijke resources bij afgebroken build**: Als een build handmatig met `Ctrl+C` wordt afgebroken of een netwerkfout optreedt, kunnen tijdelijke Azure-resourcegroepen (`pkr-Resource-Group-*`) of EBS-volumes blijven staan. Controleer en ruim deze op.
- **Geen vaste plugin-versies**: Zonder versiebeperking in `required_plugins` kan een nieuwe plugin-versie onverwacht gedrag introduceren in CI/CD-builds.

## Controle achteraf

Controleer het gegenereerde manifest en verifieer dat het nieuwe managed image in Azure aanwezig is.

```bash safe
jq '.builds[-1] | {naam: .name, artifact: .artifact_id, tijd: .build_time}' packer-manifest.json

az image show \
  --resource-group rg-images-prod \
  --name img-ubuntu2404-2026.12.1 \
  --query '{naam:name, locatie:location, os:storageProfile.osDisk.osType, status:provisioningState}'
```

---
id: auto-pulumi-iac-python-typescript
title: Infrastructure as Code schrijven in Python en TypeScript met Pulumi
category: automatisering
subcategory: Infrastructure as Code
description: Cloudinfrastructuur definiëren, testen en uitrollen in reguliere programmeertalen zoals Python en TypeScript met Pulumi, vergeleken met HCL.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Pulumi, Python, TypeScript, Azure]
tags: [Pulumi, IaC, Python, TypeScript, HCL, stacks, state, cloud-provisioning, automatisering]
wp: [P2-K1-W1, P2-K1-W2]
related: [terraform-iac-concept-basis, auto-bicep-basis-modules-bicepparam, secrets-uit-scripts-houden-keuzehulp]
status: practice
errorcodes: []
source: Pulumi-documentatie | https://www.pulumi.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Pulumi schrijf je Infrastructure as Code in algemene programmeertalen zoals Python, TypeScript, Go of C# in plaats van een domeinspecifieke taal zoals HCL of Bicep. Daardoor profiteer je direct van IDE-autocompletion, typecontrole, lussen, herbruikbare klassen en standaard unit-testframeworks zoals `pytest` of `jest`.

## Kernonderdelen en opties

Net als Terraform gebruikt Pulumi een declaratief state-model: je code beschrijft de gewenste resources, waarna de Pulumi-engine het verschil met de opgeslagen state berekent (`preview`) en uitvoert (`up`).

| Aspect | Pulumi (Python / TypeScript) | Terraform / OpenTofu (HCL) |
| --- | --- | --- |
| Taal | Python, TypeScript, Go, C#, Java, YAML | HCL (domeinspecifieke taal) |
| Hergebruik & abstractie | Klassen, functies, packages (`pip`, `npm`), `ComponentResource` | Modules en variabelen |
| Testen | Standaard unit-tests (`pytest`, `jest`) en Policy as Code | `terraform test` en externe linters |
| State-beheer | Pulumi Cloud, Azure Blob, AWS S3, GCS of lokaal | Remote backend (S3, Azure Storage, Terraform Cloud) |
| Geheimen | Standaard versleuteld in stack-config (`--secret`) | Gevoelige variabelen, maar vaak platte tekst in state zonder encryptie |
| Leercurve | Laag voor software- en Python/TS-engineers | Laag voor infrastructuurbeheerders zonder programmeerachtergrond |

## Stappenplan en voorbeeldscript

Initialiseer een nieuw Python-project met een zelfbeheerde state-backend (of Pulumi Cloud) en definieer een Azure Resource Group en Storage Account in `__main__.py`.

```python safe
import pulumi
from pulumi_azure_native import resources, storage

config = pulumi.Config()
environment = config.require("environment")
location = config.get("location") or "westeurope"

rg = resources.ResourceGroup(
    f"rg-app-{environment}",
    location=location,
    tags={"environment": environment, "managedBy": "pulumi"},
)

account = storage.StorageAccount(
    f"stapp{environment}",
    resource_group_name=rg.name,
    location=rg.location,
    sku=storage.SkuArgs(name=storage.SkuName.STANDARD_LRS),
    kind=storage.Kind.STORAGE_V2,
    enable_https_traffic_only=True,
    minimum_tls_version=storage.MinimumTlsVersion.TLS1_2,
    allow_blob_public_access=False,
)

pulumi.export("resource_group_name", rg.name)
pulumi.export("storage_account_name", account.name)
```

Selecteer een stack (`dev`), stel configuratiewaarden en versleutelde geheimen in, bekijk eerst de preview en rol daarna uit.

```bash change
pulumi stack select dev --create
pulumi config set environment dev
pulumi config set location westeurope
pulumi config set --secret dbPassword "<TIJDELIJK_WACHTWOORD>"

pulumi preview
pulumi up --yes
```

## Voorbeeld

```text output
Previewing update (dev):
     Type                                     Name              Plan
 +   pulumi:pulumi:Stack                      app-infra-dev     create
 +   ├─ azure-native:resources:ResourceGroup  rg-app-dev        create
 +   └─ azure-native:storage:StorageAccount   stappdev          create

Resources:
    + 3 to create

Updating (dev):
Outputs:
    resource_group_name : "rg-app-dev3a8f1c"
    storage_account_name: "stappdev9b2e4d"

Resources:
    + 3 created
Duration: 28s
```

## Veelvoorkomende fouten

- **Synchrone bewerkingen op `Output<T>`-waarden**: Waarden zoals `rg.name` zijn pas bekend tijdens de uitrol. Gebruik `Output.concat()` of `.apply()` in plaats van directe f-strings op een `Output`-object.
- **Automatische naamgeving negeren**: Pulumi voegt standaard een willekeurig achtervoegsel toe aan resourcenamen (auto-naming) om zero-downtime vervanging mogelijk te maken. Als je een exacte naam nodig hebt, geef je expliciet `resource_group_name=` of `account_name=` mee.
- **Onbeheerste complexiteit in code**: Omdat Python en TypeScript alles toelaten, is de verleiding groot om dynamische API-calls of complexe logica in IaC te schrijven. Houd infrastructuurcode declaratief en deterministisch.
- **State-backend vergeten in teams**: De lokale file-backend (`file://~`) is alleen geschikt voor persoonlijke tests. Gebruik in teams een gedeelde backend (zoals `azblob://` of `s3://`) met state-locking.

## Controle achteraf

Controleer de opgeslagen stack-outputs en verifieer met `pulumi refresh --preview-only` dat de werkelijke cloudtoestand overeenkomt met de Pulumi-state.

```bash safe
pulumi stack output
pulumi refresh --preview-only
```

---
id: auto-az-cli-jmespath-query-beheer
title: Azure CLI automatiseren met JMESPath-queries, TSV-uitvoer en Managed Identity
category: automatisering
subcategory: Cloud en provisioning
description: Azure-resources betrouwbaar opvragen en beheren in Bash-scripts met az --query (JMESPath), --output tsv en wachtwoordloze Managed Identity-authenticatie.
kind: script
platform: Azure / Bash
difficulty: gemiddeld
tech: [Azure CLI, JMESPath, Bash, Managed Identity]
tags: [Azure CLI, az, JMESPath, query, tsv, Managed Identity, scripting, automatisering, cloud]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-bicep-basis-modules-bicepparam, bash-jq-json-verwerken-cli, github-actions-oidc-workload-authenticatie]
status: practice
errorcodes: []
source: Microsoft Learn Azure CLI-documentatie | https://learn.microsoft.com/en-us/cli/azure/query-azure-cli | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Azure CLI (`az`) geeft standaard uitgebreide JSON-objecten terug. In beheer- en automatiseringsscripts wil je juist compacte, betrouwbare waarden zonder kwetsbare tekstparsing met `grep` of `awk`. Met ingebouwde JMESPath-expressies (`--query`), tab-gescheiden uitvoer (`--output tsv`) en authenticatie via Managed Identity bouw je veilige scripts zonder opgeslagen wachtwoorden of client secrets.

## Kernonderdelen en opties

JMESPath wordt lokaal door de Azure CLI uitgevoerd op de JSON-respons van de Azure API. In combinatie met `--output tsv` verdwijnen aanhalingstekens, waardoor waarden direct bruikbaar zijn in Bash-variabelen en `while read`-lussen.

| Optie / syntax | Functie | Typisch gebruik |
| --- | --- | --- |
| `--query "[?powerState=='VM running'].name"` | Filtert een lijst op eigenschapswaarde | Alleen draaiende VM's selecteren |
| `--query "[].{naam:name, rg:resourceGroup}"` | Projecteert alleen benodigde velden | Overzichtelijke rapportage of JSON-export |
| `--output tsv` (`-o tsv`) | Uitvoer zonder JSON-aanhalingstekens, gescheiden door tabs | Direct inlezen in Bash-variabelen of lussen |
| `--output none` | Onderdrukt uitvoer bij schrijfacties | Schone logs in geautomatiseerde pipelines |
| `az login --identity` | Authenticeert met een System- of User-Assigned Managed Identity | Wachtwoordloze scripts op Azure VM's of runners |
| `--subscription <ID>` | Dwingt expliciet het doelabonnement af | Voorkomen dat scripts op de verkeerde tenant/subscription draaien |

## Stappenplan en voorbeeldscript

Het onderstaande Bash-script logt in via een Managed Identity (wanneer uitgevoerd op een Azure-host), selecteert een specifiek abonnement en inventariseert alle VM's zonder de verplichte tag `Owner`.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

SUBSCRIPTION_ID="${AZURE_SUBSCRIPTION_ID:?Zet AZURE_SUBSCRIPTION_ID}"

# Inloggen via Managed Identity op een Azure VM of container
# Gebruik --username <CLIENT_ID> bij een User-Assigned Managed Identity
az login --identity --output none
az account set --subscription "$SUBSCRIPTION_ID"

echo "VM's zonder tag 'Owner' in abonnement $SUBSCRIPTION_ID:"

# Filter met JMESPath op ontbrekende tag en geef tab-gescheiden velden terug
az vm list --show-details \
  --query "[?tags.Owner == null].[name, resourceGroup, powerState]" \
  --output tsv | while IFS=$'\t' read -r vm_name rg_name power_state; do
    printf '%-25s %-22s %s\n' "$vm_name" "$rg_name" "$power_state"
done
```

Wil je de gevonden VM's direct voorzien van een standaardtag, dan voer je een gerichte wijzigingsactie uit met `--output none`.

```bash change
az resource tag \
  --ids "$(az vm show -g rg-app-prod -n vm-web-01 --query id -o tsv)" \
  --tags Owner=PlatformTeam \
  --is-incremental \
  --output none
```

## Voorbeeld

```text output
VM's zonder tag 'Owner' in abonnement <SUBSCRIPTION_ID>:
vm-web-01                 rg-app-prod            VM running
vm-batch-02               rg-batch-test          VM deallocated
```

## Veelvoorkomende fouten

- **Verkeerde aanhalingstekens in JMESPath**: Strings binnen een JMESPath-expressie moeten tussen enkele aanhalingstekens (`'VM running'`) staan, terwijl de hele `--query` in Bash tussen dubbele aanhalingstekens staat. Op Windows PowerShell gelden andere escape-regels; gebruik daar vaak `--%` of aparte quotes.
- **JSON-aanhalingstekens in variabelen**: Zonder `-o tsv` geeft `--query id` een waarde mét dubbele quotes terug (`"/subscriptions/..."`), waardoor vervolgcommando's falen.
- **Ontbrekend `IFS=$'\t'` bij `read`**: Als een veld spaties bevat (zoals `VM running`), splitst standaard `read` op spaties in plaats van tabs. Stel altijd `IFS=$'\t'` in bij `--output tsv`.
- **Vergeten `--is-incremental` bij `az resource tag`**: Zonder `--is-incremental` overschrijft `az resource tag` alle bestaande tags op de resource.

## Controle achteraf

Controleer de actieve context (account en abonnement) en bevestig dat de query geldige uitvoer geeft en het script zonder fouten eindigt (`exit 0`).

```bash safe
az account show --query '{naam:name, id:id, gebruiker:user.name, type:user.type}' -o table
az vm show -g rg-app-prod -n vm-web-01 --query 'tags' -o json
```

---
id: auto-aws-cli-profiles-sso-jmespath
title: AWS CLI v2 automatiseren met SSO-profielen, JMESPath, paginatie en STS AssumeRole
category: automatisering
subcategory: Cloud en provisioning
description: AWS CLI v2 veilig gebruiken in multi-account automatisering met IAM Identity Center SSO-profielen, JMESPath-queries, paginatiebeheer en STS AssumeRole.
kind: script
platform: AWS / Bash
difficulty: gemiddeld
tech: [AWS CLI, IAM Identity Center, JMESPath, Bash]
tags: [AWS CLI, SSO, profielen, JMESPath, paginatie, STS, AssumeRole, IAM, scripting]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-az-cli-jmespath-query-beheer, bash-jq-json-verwerken-cli, secrets-uit-scripts-houden-keuzehulp]
status: practice
errorcodes: []
source: AWS CLI v2-documentatie | https://docs.aws.amazon.com/cli/latest/userguide/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Langlevende IAM-access-keys in `~/.aws/credentials` vormen een groot veiligheidsrisico. Met AWS CLI v2 werk je in plaats daarvan met kortlevende SSO-sessies via IAM Identity Center (`aws sso login`) en cross-account rollen via `STS AssumeRole`. In combinatie met `--query`, `--output text` en `--no-cli-pager` draaien je scripts stil, deterministisch en zonder interactieve pauzes.

## Kernonderdelen en opties

AWS CLI v2 ondersteunt benoemde profielen in `~/.aws/config`, automatische client-side paginatie en JMESPath-filtering direct in de CLI.

| Optie / instelling | Functie | Typisch gebruik |
| --- | --- | --- |
| `--profile <naam>` of `AWS_PROFILE` | Kiest het doelaccount en de rol uit `~/.aws/config` | Veilig schakelen tussen `dev`, `test` en `prod` |
| `aws sso login --profile <naam>` | Haalt tijdelijke SSO-credentials op via de browser | Interactieve start van een werksessie zonder statische keys |
| `role_arn` + `source_profile` | Voert automatisch `sts:AssumeRole` uit | Cross-account toegang naar een doelaccount |
| `--no-cli-pager` / `AWS_PAGER=""` | Schakelt de standaard `less`-pager uit | Essentieel zodat scripts niet blokkeren op gebruikersinvoer |
| `--query` + `--output text` | Filtert JSON met JMESPath en geeft platte tab-gescheiden tekst | Direct verwerken in Bash-lussen |
| `--page-size` / `--max-items` | Regelt API-paginatie en maximaal aantal resultaten | Voorkomen van API-throttling bij grote S3- of EC2-lijsten |

## Stappenplan en voorbeeldscript

Configureer een SSO-sessie en een cross-account profiel in `~/.aws/config`.

```ini
[sso-session bedrijf-sso]
sso_start_url = https://d-0000000000.awsapps.com/start
sso_region = eu-west-1
sso_registration_scopes = sso:account:access

[profile platform-beheer]
sso_session = bedrijf-sso
sso_account_id = 111122223333
sso_role_name = PlatformEngineer
region = eu-west-1
output = json

[profile prod-readonly]
role_arn = arn:aws:iam::444455556666:role/AuditReadOnlyRole
source_profile = platform-beheer
region = eu-west-1
```

Gebruik het onderstaande Bash-script om zonder pager alle draaiende EC2-instanties met hun `Name`-tag op te halen, of vraag tijdelijke STS-credentials op voor een losse API-actie.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

export AWS_PAGER=""
PROFILE="${1:-prod-readonly}"

# Controleer of de sessie geldig is; ververs SSO indien nodig
if ! aws sts get-caller-identity --profile "$PROFILE" >/dev/null 2>&1; then
  aws sso login --profile platform-beheer
fi

# Haal alle draaiende EC2-instanties op met server-side filter en JMESPath
aws ec2 describe-instances \
  --profile "$PROFILE" \
  --filters "Name=instance-state-name,Values=running" \
  --page-size 50 \
  --query "Reservations[].Instances[].[InstanceId, InstanceType, PrivateIpAddress, Tags[?Key=='Name']|[0].Value]" \
  --output text | while IFS=$'\t' read -r id type ip name; do
    printf '%-20s %-12s %-16s %s\n' "$id" "$type" "$ip" "${name:-<geen-naam>}"
done
```

## Voorbeeld

```text output
i-0a1b2c3d4e5f67890  t3.medium    10.20.1.14       web-prod-01
i-0987654321fedcba0  t3.small     10.20.1.25       worker-prod-02
```

## Veelvoorkomende fouten

- **Script hangt door de AWS CLI v2 pager**: Zonder `--no-cli-pager` of `export AWS_PAGER=""` opent AWS CLI v2 standaard `less`, waardoor non-interactieve scripts of cronjobs blijven wachten.
- **Alleen `--query` gebruiken bij grote datasets**: `--query` filtert pas nadat AWS alle resultaten over het netwerk heeft teruggestuurd. Combineer altijd eerst server-side `--filters` met client-side `--query`.
- **`--max-items` verwarren met `--page-size`**: `--max-items` kapt het totale aantal teruggegeven items af (waardoor je data kunt missen), terwijl `--page-size` alle items ophaalt in kleinere API-verzoeken per pagina.
- **Verlopen SSO-token halverwege een lange job**: Voor onbeheerde CI/CD-pipelines gebruik je geen interactieve `aws sso login`, maar OIDC federation (`AssumeRoleWithWebIdentity`) of een EC2/ECS Instance Profile.

## Controle achteraf

Verifieer altijd onder welk AWS-account en welke IAM-rol het profiel actief is voordat je wijzigende opdrachten uitvoert.

```bash safe
aws sts get-caller-identity --profile prod-readonly --no-cli-pager
aws configure list --profile prod-readonly
```

---
id: auto-gcloud-cli-configuraties-filters
title: Google Cloud CLI inzetten in scripts met named configurations, filters en formats
category: automatisering
subcategory: Cloud en provisioning
description: Google Cloud-omgevingen betrouwbaar automatiseren met gcloud named configurations, service account impersonation, --filter en --format.
kind: script
platform: Google Cloud / Bash
difficulty: gemiddeld
tech: [gcloud CLI, Google Cloud, Bash]
tags: [gcloud, GCP, Google Cloud, configurations, filter, format, impersonate-service-account, scripting]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-az-cli-jmespath-query-beheer, auto-aws-cli-profiles-sso-jmespath, bash-jq-json-verwerken-cli]
status: practice
errorcodes: []
source: Google Cloud CLI-documentatie | https://cloud.google.com/sdk/gcloud/reference | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Google Cloud Platform (GCP) beheer je vaak meerdere projecten, regio's en accounts naast elkaar. Met `gcloud` named configurations scheid je deze contexten netjes, terwijl `--filter` en `--format` ervoor zorgen dat je exact de gewenste velden zonder extra parsing-tools opvraagt. Met `--impersonate-service-account` voer je scripts uit met minimale rechten zonder JSON-sleutelbestanden te downloaden.

## Kernonderdelen en opties

De `gcloud` CLI ondersteunt een krachtige eigen filter- en formattaal die over vrijwel alle subcommando's (`compute`, `iam`, `storage`, `container`) identiek werkt.

| Optie / commando | Functie | Typisch gebruik |
| --- | --- | --- |
| `gcloud config configurations create <naam>` | Maakt een gescheiden configuratieprofiel aan | Scheiden van `dev-app` en `prod-app` |
| `CLOUDSDK_ACTIVE_CONFIG_NAME` | Selecteert een configuratie alleen voor het huidige proces | Voorkomen dat parallelle scripts elkaars actieve profiel overschrijven |
| `--project <ID>` | Overschrijft expliciet het doelproject voor één commando | Extra beveiliging bij schrijfacties |
| `--impersonate-service-account <MAIL>` | Voert het commando uit als tijdelijke service account | Geen statische JSON-keyfiles nodig |
| `--filter="status=RUNNING AND zone:(europe-west4)"` | Filtert resources op veldwaarden en reguliere expressies | Alleen relevante VM's of schijven selecteren |
| `--format="value(name,zone.basename())"` | Geeft ruwe waarden zonder kopteksten, inclusief transformaties | Direct inlezen in Bash-scripts |

## Stappenplan en voorbeeldscript

Maak een named configuration aan voor de productieomgeving met project, regio en standaard zone.

```bash change
gcloud config configurations create prod-eu
gcloud config set project my-prod-project-01
gcloud config set compute/region europe-west4
gcloud config set compute/zone europe-west4-a
```

Gebruik het onderstaande Bash-script om zonder interactieve prompts (`--quiet`) en via `CLOUDSDK_ACTIVE_CONFIG_NAME` alle draaiende Compute Engine-instanties in `europe-west4` op te vragen, inclusief interne IP-adressen.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

export CLOUDSDK_ACTIVE_CONFIG_NAME="prod-eu"
SA_EMAIL="sa-audit-reader@my-prod-project-01.iam.gserviceaccount.com"

gcloud compute instances list \
  --quiet \
  --impersonate-service-account="$SA_EMAIL" \
  --filter="status=RUNNING AND zone ~ europe-west4" \
  --format="value[separator='\t'](name, zone.basename(), machineType.basename(), networkInterfaces[0].networkIP)" | \
while IFS=$'\t' read -r name zone mtype ip; do
  printf '%-24s %-16s %-16s %s\n' "$name" "$zone" "$mtype" "$ip"
done
```

## Voorbeeld

```text output
app-api-01               europe-west4-a   e2-standard-2    10.164.0.12
app-api-02               europe-west4-b   e2-standard-2    10.164.0.13
```

## Veelvoorkomende fouten

- **Globale `gcloud config configurations activate` in scripts**: Wanneer een script de globale actieve configuratie wijzigt, kunnen andere open terminals of parallelle taken plotseling tegen het verkeerde GCP-project draaien. Gebruik in scripts altijd `CLOUDSDK_ACTIVE_CONFIG_NAME` of `--configuration`.
- **Volledige URL's in plaats van korte namen**: Velden zoals `zone` en `machineType` bevatten standaard volledige API-URL's. Gebruik de ingebouwde transformatie `.basename()` in `--format` om alleen de korte naam terug te krijgen.
- **Interactieve bevestigingen in CI/CD**: Zonder `--quiet` (`-q`) vraagt `gcloud` bij sommige acties om een `Y/n`-bevestiging of stelt het voor ontbrekende API's in te schakelen.
- **Onvoldoende rechten voor impersonation**: Voor `--impersonate-service-account` heeft je eigen account de IAM-rol `roles/iam.serviceAccountTokenCreator` nodig op de doel-service-account.

## Controle achteraf

Controleer welke configuraties bestaan, welk project actief is en of het script zonder foutmeldingen resultaten teruggeeft.

```bash safe
gcloud config configurations list
gcloud config list --configuration=prod-eu
```

---
id: auto-cloud-init-windows-cloudbase-init
title: Windows-VM's automatisch initialiseren bij eerste boot met Cloudbase-Init
category: automatisering
subcategory: Cloud en provisioning
description: Windows Server-VM's bij eerste opstart automatisch voorzien van hostname, netwerk, SSH-sleutels en PowerShell-userdata met Cloudbase-Init.
kind: procedure
platform: Windows Server / Cloud
difficulty: gevorderd
tech: [Cloudbase-Init, Windows Server, PowerShell, Sysprep]
tags: [Cloudbase-Init, cloud-init, Windows, Sysprep, userdata, metadata, provisioning, VM, PowerShell]
wp: [P2-K1-W2, B1-K2-W2]
related: [cloud-init-cloud-config-schrijven-valideren-diagnose, auto-packer-golden-image-linux-windows, auto-vagrant-lokale-testlabs-provisionen]
status: practice
errorcodes: []
source: Cloudbase-Init-documentatie | https://cloudbase-init.readthedocs.io/en/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Waar Linux-VM's standaard `cloud-init` gebruiken voor geautomatiseerde eerste configuratie, biedt Cloudbase-Init dezelfde functionaliteit voor Windows Server op platforms zoals OpenStack, Proxmox (NoCloud/ConfigDrive), VMware, Hyper-V, AWS en Azure. Bij de eerste boot na Sysprep stelt Cloudbase-Init automatisch de computernaam, netwerkinstellingen, schijfuitbreiding, gebruikers en PowerShell-userdata in.

## Kernonderdelen en opties

Cloudbase-Init draait als Windows-service en voert configureerbare plugins uit op basis van metadata en userdata van het virtualisatieplatform.

| Onderdeel / bestand | Functie | Typisch gebruik |
| --- | --- | --- |
| `cloudbase-init.conf` | Hoofdconfiguratie voor normale boots | Metadata-services, gebruikersnaam, logging en pluginvolgorde |
| `cloudbase-init-unattend.conf` | Configuratie tijdens de Sysprep `specialize`-fase | Computernaam en basisnetwerk instellen vóór eerste login |
| `metadata_services` | Bepaalt waar metadata wordt opgehaald | `ConfigDriveService`, `NoCloudMetadataService`, `EC2MetadataService` |
| `plugins` | Volgorde van uit te voeren initialisatiestappen | `SetHostNamePlugin`, `ExtendVolumesPlugin`, `UserDataPlugin` |
| `#ps1_sysnative` | Header in userdata-script | Dwingt uitvoering in 64-bits PowerShell af |
| `Unattend.xml` | Windows-antwoordbestand voor Sysprep | Automatisch doorlopen van OOBE zonder handmatige wizard |

## Stappenplan en voorbeeldscript

Installeer Cloudbase-Init op je Windows Server-template (bijvoorbeeld via een Packer-build) en configureer `C:\Program Files\Cloudbase Solutions\Cloudbase-Init\conf\cloudbase-init.conf` voor Proxmox/OpenStack (`NoCloud` en `ConfigDrive`).

```ini
[DEFAULT]
username=AdminLocal
groups=Administrators
inject_user_password=true
first_logon_behaviour=no
config_drive_raw_hhd=true
config_drive_cdrom=true
config_drive_vfat=true
bsdtar_path=C:\Program Files\Cloudbase Solutions\Cloudbase-Init\bin\bsdtar.exe
mtools_path=C:\Program Files\Cloudbase Solutions\Cloudbase-Init\bin\
verbose=true
debug=true
logdir=C:\Program Files\Cloudbase Solutions\Cloudbase-Init\log\
logfile=cloudbase-init.log
default_log_levels=comtypes=INFO,suds=INFO,iso8601=WARN,requests=WARN
logging_serial_port_settings=
mtu_use_dhcp_config=true
ntp_use_dhcp_config=true
local_scripts_path=C:\Program Files\Cloudbase Solutions\Cloudbase-Init\LocalScripts\
metadata_services=cloudbaseinit.metadata.services.nocloudservice.NoCloudMetadataService,cloudbaseinit.metadata.services.configdrive.ConfigDriveService
plugins=cloudbaseinit.plugins.common.mtu.MTUPlugin,cloudbaseinit.plugins.windows.ntpclient.NTPClientPlugin,cloudbaseinit.plugins.common.sethostname.SetHostNamePlugin,cloudbaseinit.plugins.windows.createuser.CreateUserPlugin,cloudbaseinit.plugins.windows.setuserpassword.SetUserPasswordPlugin,cloudbaseinit.plugins.windows.extendvolumes.ExtendVolumesPlugin,cloudbaseinit.plugins.common.userdata.UserDataPlugin
```

Geef bij het uitrollen van een nieuwe VM een PowerShell-userdata-script mee. De eerste regel `#ps1_sysnative` zorgt ervoor dat Cloudbase-Init het script met 64-bits PowerShell uitvoert.

```powershell change
#ps1_sysnative
$ErrorActionPreference = 'Stop'

# OpenSSH Server installeren en starten
Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0
Set-Service -Name sshd -StartupType Automatic
Start-Service -Name sshd

# Firewallregel controleren voor SSH
if (-not (Get-NetFirewallRule -Name 'OpenSSH-Server-In-TCP' -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -Name 'OpenSSH-Server-In-TCP' -DisplayName 'OpenSSH Server (sshd)' `
        -Enabled True -Direction Inbound -Protocol TCP -Action Allow -LocalPort 22
}
```

Generaliseer de referentie-VM als laatste stap met Sysprep en het Cloudbase-Init `Unattend.xml`-bestand, waarna de VM afsluit en als template kan worden opgeslagen.

```powershell change
& "$env:SystemRoot\System32\Sysprep\Sysprep.exe" /generalize /oobe /shutdown `
  /unattend:"C:\Program Files\Cloudbase Solutions\Cloudbase-Init\conf\Unattend.xml"
```

## Voorbeeld

```text output
2026-12-09 10:14:22.410 INFO cloudbaseinit.init [-] Executing plugin 'SetHostNamePlugin'
2026-12-09 10:14:22.985 INFO cloudbaseinit.init [-] Executing plugin 'ExtendVolumesPlugin'
2026-12-09 10:14:24.120 INFO cloudbaseinit.init [-] Executing plugin 'UserDataPlugin'
2026-12-09 10:14:38.640 INFO cloudbaseinit.init [-] Plugins execution done
```

## Veelvoorkomende fouten

- **Userdata wordt genegeerd**: Cloudbase-Init herkent PowerShell-scripts alleen wanneer de allereerste regel exact `#ps1_sysnative` of `#ps1_x86` is, zonder UTF-8 BOM of voorloopspaties.
- **Verkeerde `metadata_services`-volgorde**: Staat een niet-bereikbare metadata-service bovenaan (zoals HTTP-metadata op een geïsoleerd netwerk), dan vertraagt elke boot door herhaalde timeouts. Beperk de lijst tot de gebruikte platforms.
- **Plugins worden opnieuw uitgevoerd na reboot**: Cloudbase-Init slaat uitgevoerde plugins op in het Windows-register (`HKLM:\SOFTWARE\Cloudbase Solutions\Cloudbase-Init\<instance_id>\Plugins`). Controleer de logbestanden als een plugin blijft herhalen door een foutcode.
- **Sysprep faalt door Windows Store-apps**: Geïnstalleerde Appx-pakketten voor een specifieke gebruiker kunnen Sysprep blokkeren. Controleer `C:\Windows\System32\Sysprep\Panther\setuperr.log` bij fouten.

## Controle achteraf

Controleer na de eerste boot van een gekloonde VM de Cloudbase-Init-log, de computernaam en of het userdata-script succesvol is uitgevoerd.

```powershell safe
Get-Content 'C:\Program Files\Cloudbase Solutions\Cloudbase-Init\log\cloudbase-init.log' -Tail 30
hostname
Get-Service -Name cloudbase-init, sshd | Format-Table Name, Status, StartType
```

---
id: auto-vagrant-lokale-testlabs-provisionen
title: Reproduceerbare lokale multi-VM testlabs bouwen met Vagrant en Ansible
category: automatisering
subcategory: Cloud en provisioning
description: Multi-VM ontwikkelaars- en testomgevingen lokaal en herhaalbaar opbouwen met een declaratieve Vagrantfile, VirtualBox of Hyper-V en Ansible-provisioning.
kind: procedure
platform: Linux / Windows / Vagrant
difficulty: gemiddeld
tech: [Vagrant, VirtualBox, Hyper-V, Ansible]
tags: [Vagrant, Vagrantfile, testlab, multi-VM, VirtualBox, Hyper-V, Ansible, provisioning, lokaal]
wp: [B1-K2-W2, P2-K1-W2]
related: [ansible-concept-playbook, auto-packer-golden-image-linux-windows, auto-cloud-init-windows-cloudbase-init]
status: practice
errorcodes: []
source: HashiCorp Vagrant-documentatie | https://developer.hashicorp.com/vagrant/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je Ansible-playbooks, firewallregels of clusterconfiguraties op productie loslaat, wil je ze veilig en snel lokaal testen. Met HashiCorp Vagrant beschrijf je een compleet multi-VM testlab (bijvoorbeeld een webserver en een databaseserver in een privénetwerk) in één `Vagrantfile`. Met één commando bouw je de hele omgeving schoon op, test je je automatisering en breek je alles weer af.

## Kernonderdelen en opties

Vagrant abstraheert de onderliggende hypervisor (provider) en koppelt automatisch SSH-toegang, gedeelde mappen en provisioners zoals shell-scripts of Ansible.

| Onderdeel / commando | Functie | Typisch gebruik |
| --- | --- | --- |
| `Vagrantfile` | Ruby-gebaseerde configuratie van VM's, netwerk en provisioners | Versiebeheerde labdefinitie in Git |
| `config.vm.box` | Basis-image (box) voor de VM | Bijvoorbeeld `generic/ubuntu2404` of `almalinux/9` |
| `config.vm.define` | Definieert meerdere VM's in één bestand | Multi-tier lab (`web01`, `db01`) |
| `config.vm.network "private_network"` | Koppelt VM's aan een geïsoleerd host-only netwerk | Vaste IP-adressen voor onderlinge communicatie |
| `config.vm.provision "ansible"` | Draait een Ansible-playbook direct na boot | Idempotente configuratie testen |
| `vagrant up` / `vagrant provision` / `vagrant destroy -f` | Start, herconfigureert of verwijdert het lab | Snelle testcyclus van een paar minuten |

## Stappenplan en voorbeeldscript

Maak een `Vagrantfile` voor een multi-VM testlab met één webserver en één databaseserver op VirtualBox, voorzien van Ansible-provisioning (via `ansible_local` zodat het zowel op Linux als Windows-hosts zonder lokale Ansible-installatie werkt).

```ruby
Vagrant.configure("2") do |config|
  config.vm.box = "generic/ubuntu2404"
  config.vm.box_check_update = false

  servers = [
    { name: "web01", ip: "192.168.56.11", mem: 1024, cpus: 1, group: "webservers" },
    { name: "db01",  ip: "192.168.56.12", mem: 1024, cpus: 1, group: "databases" }
  ]

  servers.each do |srv|
    config.vm.define srv[:name] do |node|
      node.vm.hostname = "#{srv[:name]}.lab.local"
      node.vm.network "private_network", ip: srv[:ip]

      node.vm.provider "virtualbox" do |vb|
        vb.name = "lab-#{srv[:name]}"
        vb.memory = srv[:mem]
        vb.cpus = srv[:cpus]
      end

      node.vm.provider "hyperv" do |hv|
        hv.vmname = "lab-#{srv[:name]}"
        hv.memory = srv[:mem]
        hv.cpus = srv[:cpus]
      end

      node.vm.provision "ansible_local" do |ansible|
        ansible.playbook = "playbooks/site.yml"
        ansible.groups = {
          srv[:group] => [srv[:name]]
        }
      end
    end
  end
end
```

Valideer de `Vagrantfile`, start beide VM's en voer daarna een losse her-provisioning uit om idempotentie van het Ansible-playbook te controleren.

```bash change
vagrant validate
vagrant up --provider=virtualbox
vagrant provision web01
```

## Voorbeeld

```text output
Vagrantfile validated successfully.
Bringing machine 'web01' up with 'virtualbox' provider...
Bringing machine 'db01' up with 'virtualbox' provider...
==> web01: Machine booted and ready!
==> web01: Configuring and enabling network interfaces...
==> web01: Running provisioner: ansible_local...
PLAY RECAP *********************************************************************
web01                      : ok=6    changed=3    unreachable=0    failed=0
```

## Veelvoorkomende fouten

- **VirtualBox-conflict met Hyper-V op Windows**: Wanneer Hyper-V of WSL2 actief is op Windows, draait VirtualBox vaak traag of met fouten. Kies op Windows-hosts met Hyper-V bij voorkeur `--provider=hyperv` (in een Administrator-shell) met een box die Hyper-V ondersteunt.
- **Host-only IP-bereik geblokkeerd in VirtualBox 7**: VirtualBox staat standaard alleen het bereik `192.168.56.0/21` toe tenzij je `/etc/vbox/networks.conf` aanpast. Gebruik `192.168.56.x` om foutmeldingen te voorkomen.
- **Ansible ontbreekt op een Windows-host**: De standaard `ansible`-provisioner vereist Ansible op de host. Gebruik `ansible_local` zodat Vagrant Ansible automatisch in de Linux-guest uitvoert.
- **Vergeten lab op te ruimen**: Draaiende test-VM's blijven geheugen en schijfruimte innemen. Gebruik `vagrant halt` om te pauzeren of `vagrant destroy -f` om volledig op te ruimen.

## Controle achteraf

Controleer de status van alle VM's, test de onderlinge netwerkverbinding en verifieer dat een tweede `vagrant provision` geen onverwachte wijzigingen (`changed=0`) oplevert.

```bash safe
vagrant status
vagrant ssh web01 -c "ping -c 2 192.168.56.12 && hostname -f"
```

---
id: auto-crossplane-kubernetes-infra-beheer
title: Cloudresources declaratief beheren vanuit Kubernetes met Crossplane
category: automatisering
subcategory: Infrastructure as Code
description: Cloudinfrastructuur zoals databases en opslag declaratief aanmaken, afdwingen en continu synchroniseren via Kubernetes-API's met Crossplane.
kind: procedure
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Crossplane, Kubernetes, YAML, GitOps]
tags: [Crossplane, Kubernetes, IaC, XRD, Composition, ProviderConfig, reconciliation, control-plane, cloud]
wp: [P2-K1-W2, P2-K2-W1]
related: [terraform-iac-concept-basis, auto-bicep-basis-modules-bicepparam, auto-pulumi-iac-python-typescript]
status: practice
errorcodes: []
source: Crossplane-documentatie | https://docs.crossplane.io/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele IaC-tools zoals Terraform of Bicep draaien periodiek vanuit een CI/CD-pipeline; tussentijdse handmatige wijzigingen in de cloud blijven onopgemerkt tot de volgende run. Crossplane breidt Kubernetes uit tot een universele control plane die cloudresources (Azure, AWS, GCP) als Kubernetes-objecten beheert en via een continue reconciliation-loop automatisch herstelt bij drift. Daarnaast kunnen platformteams eigen vereenvoudigde API's (XRD's) aanbieden aan ontwikkelteams.

## Kernonderdelen en opties

Crossplane installeert Custom Resource Definitions (CRD's) voor cloudproviders en laat je daarbovenop gestandaardiseerde bouwblokken (Compositions) definiëren.

| Crossplane-concept | Functie | Typisch gebruik |
| --- | --- | --- |
| `Provider` | Installeert controllers en CRD's voor een cloud (bijv. `provider-azure-storage`) | Koppeling met Azure, AWS of GCP API's |
| `ProviderConfig` | Koppelt authenticatie (Secret of Workload Identity) aan een Provider | Toegang tot een specifiek cloudaccount of subscription |
| `Managed Resource (MR)` | Directe 1-op-1 representatie van een cloudresource in YAML | `Account` (Azure Storage) of `Bucket` (AWS S3) |
| `CompositeResourceDefinition (XRD)` | Definieert een eigen vereenvoudigd API-schema | Bijvoorbeeld `XAppStorage` met alleen `location` en `tier` |
| `Composition` | Vertaalt een XRD naar één of meer geharde Managed Resources | Standaard encryptie, tags en private endpoints afdwingen |
| `deletionPolicy` | Bepaalt of `kubectl delete` ook de echte cloudresource verwijdert | `Delete` voor test, `Orphan` om productiedata te beschermen |

## Stappenplan en voorbeeldscript

Installeer Crossplane via Helm in de namespace `crossplane-system`.

```bash change
helm repo add crossplane-stable https://charts.crossplane.io/stable
helm repo update
helm upgrade --install crossplane crossplane-stable/crossplane \
  --namespace crossplane-system \
  --create-namespace \
  --wait
```

Installeer de Upbound Azure Storage-provider en koppel een `ProviderConfig` (gebruik bij voorkeur Workload Identity of een Kubernetes Secret dat uit een externe secret store komt).

```yaml
apiVersion: pkg.crossplane.io/v1
kind: Provider
metadata:
  name: provider-azure-storage
spec:
  package: xpkg.upbound.io/upbound/provider-azure-storage:v1.7.0
```

```yaml
apiVersion: azure.upbound.io/v1beta1
kind: ProviderConfig
metadata:
  name: default
spec:
  credentials:
    source: Secret
    secretRef:
      namespace: crossplane-system
      name: azure-secret
      key: creds
```

Declareer vervolgens een Azure Storage Account als Managed Resource. Zet `deletionPolicy: Orphan` wanneer je wilt voorkomen dat een onbedoelde `kubectl delete` direct productiedata wist.

```yaml
apiVersion: storage.azure.upbound.io/v1beta1
kind: Account
metadata:
  name: stcrossplaneprod01
spec:
  deletionPolicy: Orphan
  forProvider:
    resourceGroupName: rg-app-prod
    location: westeurope
    accountTier: Standard
    accountReplicationType: ZRS
    minTlsVersion: TLS1_2
    allowNestedItemsToBePublic: false
  providerConfigRef:
    name: default
```

Pas de manifesten toe met `kubectl apply`.

```bash change
kubectl apply -f provider-azure-storage.yaml
kubectl apply -f provider-config.yaml
kubectl apply -f storage-account.yaml
```

## Voorbeeld

```text output
NAME                 SYNCED   READY   EXTERNAL-NAME        AGE
stcrossplaneprod01   True     True    stcrossplaneprod01   2m14s
```

## Veelvoorkomende fouten

- **`SYNCED=False` door ontbrekende rechten of foutieve `ProviderConfig`**: Bekijk de exacte foutmelding via `kubectl describe account stcrossplaneprod01`; vaak mist de Service Principal of Workload Identity de vereiste RBAC-rol op de doel-resourcegroep.
- **Te veel CRD's door monolithische providers**: Installeer geen complete all-in-one cloudprovider als je alleen opslag of databases beheert. Gebruik familie-specifieke providers (`provider-azure-storage`, `provider-aws-s3`) om de belasting op de Kubernetes API-server laag te houden.
- **Onbedoeld verwijderen van cloudresources**: De standaard `deletionPolicy` is `Delete`. Zet voor stateful productie-resources expliciet `deletionPolicy: Orphan` of gebruik een `Usage`-resource om verwijdervolgorde af te dwingen.
- **Handmatige wijzigingen in de cloudportal**: Omdat Crossplane continu synchroniseert, worden handmatige wijzigingen in Azure of AWS automatisch teruggedraaid. Voer wijzigingen altijd door via Git en Kubernetes-manifesten.

## Controle achteraf

Controleer of zowel de Crossplane-provider als de aangemaakte Managed Resource de status `SYNCED=True` en `READY=True` hebben.

```bash safe
kubectl get providers
kubectl get managed
kubectl describe account stcrossplaneprod01
```
