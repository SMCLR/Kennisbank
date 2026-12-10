---
id: auto-tf-azure-vnet-subnets-nsg-module
title: Herbruikbare Terraform-module bouwen voor Azure VNet, subnetten en Network Security Groups
category: automatisering
subcategory: Infrastructure as Code
description: Bouw een modulaire en herbruikbare Terraform-configuratie waarmee je Azure Virtual Networks, dynamische subnetten en bijbehorende NSG-regels consistent uitrolt.
kind: procedure
platform: Terraform / Azure
difficulty: gemiddeld
tech: [Terraform, Azure, HCL, AzureRM]
tags: [Terraform, Azure, VNet, subnet, NSG, module, for_each, dynamic, IaC, netwerk]
wp: [P2-K1-W2, B1-K2-W2]
related: [terraform-module-versiebronnen-beheren, terraform-iac-concept-basis, auto-tf-aws-vpc-public-private-nat, auto-tf-multi-region-provider-aliases]
status: practice
errorcodes: []
source: Terraform Registry AzureRM Provider | https://registry.terraform.io/providers/hashicorp/azurerm/latest/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Azure-omgevingen met meerdere landingszones of applicaties leidt het handmatig kopiëren van VNet- en NSG-definities al snel tot afwijkende firewallregels en overlap in adresruimtes. Door één herbruikbare Terraform-module te bouwen met `for_each` en `dynamic`-blokken rol je voor elke omgeving (dev, test, prod) een gestandaardiseerd Virtual Network met subnetten, Network Security Groups en NSG-koppelingen uit.

## Kernonderdelen en opties

| Onderdeel | Resource / Constructie | Functie in de module |
| --- | --- | --- |
| Virtueel netwerk | `azurerm_virtual_network` | Definieert de hoofd-adresruimte (`address_space`) en DNS-servers |
| Dynamische subnetten | `azurerm_subnet` met `for_each` | Maakt per sleutel in een `map(object(...))` een apart subnet aan |
| Beveiligingsgroepen | `azurerm_network_security_group` | Bevat inkomende en uitgaande filterregels per subnet |
| Dynamische regels | `dynamic "security_rule"` | Genereert meerdere NSG-regels vanuit een variabelenlijst zonder code-duplicatie |
| NSG-koppeling | `azurerm_subnet_network_security_group_association` | Koppelt elke NSG expliciet aan het bijbehorende subnet |
| Uitvoerwaarden | `output "subnet_ids"` | Geeft een map van subnetnamen naar resource-ID's terug aan andere modules |

## Stappenplan en voorbeeldscript

Plaats de module in `modules/azure-vnet/` met `variables.tf`, `main.tf` en `outputs.tf`. Definieer eerst de invoervariabelen met strikte types zodat foutieve configuraties al tijdens `terraform validate` worden afgevangen.

```hcl
# modules/azure-vnet/variables.tf
variable "name" {
  type        = string
  description = "Naam van het Azure Virtual Network."
}

variable "location" {
  type        = string
  description = "Azure-regio, bijvoorbeeld westeurope."
}

variable "resource_group_name" {
  type        = string
  description = "Naam van de bestaande Resource Group."
}

variable "address_space" {
  type        = list(string)
  description = "CIDR-blokken voor het VNet."
}

variable "subnets" {
  type = map(object({
    address_prefixes = list(string)
    security_rules = optional(list(object({
      name                       = string
      priority                   = number
      direction                  = string
      access                     = string
      protocol                   = string
      source_port_range          = string
      destination_port_range     = string
      source_address_prefix      = string
      destination_address_prefix = string
    })), [])
  }))
  description = "Map van subnetten inclusief optionele NSG-regels."
}

variable "tags" {
  type    = map(string)
  default = {}
}
```

Implementeer vervolgens het VNet, de subnetten, de NSG's en de koppelingen in `main.tf`, en exporteer de subnet-ID's in `outputs.tf`.

```hcl
# modules/azure-vnet/main.tf
resource "azurerm_virtual_network" "this" {
  name                = var.name
  location            = var.location
  resource_group_name = var.resource_group_name
  address_space       = var.address_space
  tags                = var.tags
}

resource "azurerm_subnet" "this" {
  for_each             = var.subnets
  name                 = each.key
  resource_group_name  = var.resource_group_name
  virtual_network_name = azurerm_virtual_network.this.name
  address_prefixes     = each.value.address_prefixes
}

resource "azurerm_network_security_group" "this" {
  for_each            = var.subnets
  name                = "nsg-${var.name}-${each.key}"
  location            = var.location
  resource_group_name = var.resource_group_name
  tags                = var.tags

  dynamic "security_rule" {
    for_each = each.value.security_rules
    content {
      name                       = security_rule.value.name
      priority                   = security_rule.value.priority
      direction                  = security_rule.value.direction
      access                     = security_rule.value.access
      protocol                   = security_rule.value.protocol
      source_port_range          = security_rule.value.source_port_range
      destination_port_range     = security_rule.value.destination_port_range
      source_address_prefix      = security_rule.value.source_address_prefix
      destination_address_prefix = security_rule.value.destination_address_prefix
    }
  }
}

resource "azurerm_subnet_network_security_group_association" "this" {
  for_each                  = var.subnets
  subnet_id                 = azurerm_subnet.this[each.key].id
  network_security_group_id = azurerm_network_security_group.this[each.key].id
}
```

Roep de module aan vanuit je root-configuratie en plan de uitrol.

```hcl
# main.tf (root)
module "vnet_prod" {
  source              = "./modules/azure-vnet"
  name                = "vnet-prod-weu-01"
  location            = "westeurope"
  resource_group_name = azurerm_resource_group.network.name
  address_space       = ["10.20.0.0/16"]
  tags                = { environment = "prod", owner = "platform-team" }

  subnets = {
    snet-web = {
      address_prefixes = ["10.20.1.0/24"]
      security_rules = [
        {
          name                       = "allow-https-in"
          priority                   = 100
          direction                  = "Inbound"
          access                     = "Allow"
          protocol                   = "Tcp"
          source_port_range          = "*"
          destination_port_range     = "443"
          source_address_prefix      = "Internet"
          destination_address_prefix = "10.20.1.0/24"
        }
      ]
    }
    snet-app = {
      address_prefixes = ["10.20.2.0/24"]
    }
  }
}
```

## Voorbeeld

```text output
Terraform will perform the following actions:

  # module.vnet_prod.azurerm_virtual_network.this will be created
  + resource "azurerm_virtual_network" "this" {
      + address_space       = ["10.20.0.0/16"]
      + location            = "westeurope"
      + name                = "vnet-prod-weu-01"
      + resource_group_name = "rg-network-prod"
    }

  # module.vnet_prod.azurerm_subnet.this["snet-web"] will be created
  # module.vnet_prod.azurerm_subnet.this["snet-app"] will be created
  # module.vnet_prod.azurerm_network_security_group.this["snet-web"] will be created
  # module.vnet_prod.azurerm_subnet_network_security_group_association.this["snet-web"] will be created

Plan: 7 to add, 0 to change, 0 to destroy.
```

## Veelvoorkomende fouten

- **Inline `subnet`-blok combineren met `azurerm_subnet`**: Wie subnetten zowel inline binnen `azurerm_virtual_network` als via aparte `azurerm_subnet`-resources definieert, veroorzaakt bij elke run drift en onbedoelde verwijderingen. Gebruik altijd uitsluitend aparte `azurerm_subnet`-resources.
- **Dubbele NSG-prioriteiten**: Azure staat binnen één richting (`Inbound` of `Outbound`) geen identieke `priority`-waarden (100–4096) toe. Valideer prioriteiten of hanteer vaste stappen van 10 of 100.
- **NSG koppelen op gereserveerde subnetten**: Subnetten zoals `AzureBastionSubnet` of `GatewaySubnet` hebben strikte eisen of ondersteunen geen willekeurige NSG's. Voeg een boolean `create_nsg = optional(bool, true)` toe om NSG's voor speciale subnetten over te slaan.

## Controle achteraf

Voer validatie uit en controleer na `terraform apply` via de Azure CLI of alle subnetten en NSG-koppelingen actief zijn.

```bash safe
terraform fmt -check -recursive
terraform validate
az network vnet subnet list --resource-group rg-network-prod --vnet-name vnet-prod-weu-01 \
  --query "[].{Subnet:name, Prefix:addressPrefix, NSG:networkSecurityGroup.id}" -o table
```

---
id: auto-tf-aws-vpc-public-private-nat
title: AWS VPC met publieke/privé-subnetten en NAT Gateway opzetten met Terraform-modules
category: automatisering
subcategory: Infrastructure as Code
description: Rol een productieklare AWS VPC uit met publieke en privé-subnetten over meerdere Availability Zones, Internet Gateway en NAT Gateway via de officiële VPC-module.
kind: procedure
platform: Terraform / AWS
difficulty: gemiddeld
tech: [Terraform, AWS, VPC, HCL]
tags: [Terraform, AWS, VPC, NAT Gateway, subnets, Availability Zones, routing, module, IaC, netwerk]
wp: [P2-K1-W2, B1-K2-W2]
related: [terraform-module-versiebronnen-beheren, auto-tf-azure-vnet-subnets-nsg-module, auto-tf-multi-region-provider-aliases, terraform-plan-review-drift]
status: practice
errorcodes: []
source: Terraform Registry AWS VPC Module | https://registry.terraform.io/modules/terraform-aws-modules/vpc/aws/latest | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een veilige AWS-netwerkarchitectuur scheidt publiek bereikbare load balancers van applicatieservers en databases in privé-subnetten die uitsluitend uitgaand internetverkeer via een NAT Gateway nodig hebben. Het handmatig uitschrijven van alle routetabellen, subnetten, Elastic IP's en gateways vereist tientallen losse resources. Met de gecontroleerde community-module `terraform-aws-modules/vpc/aws` zet je deze architectuur in één overzichtelijk blok neer.

## Kernonderdelen en opties

| Parameter | Waarde / Type | Effect op architectuur en kosten |
| --- | --- | --- |
| `cidr` | `string` (bijv. `10.30.0.0/16`) | Hoofdadresruimte van de VPC |
| `azs` | `list(string)` | Availability Zones waarin subnetten worden verdeeld voor hoge beschikbaarheid |
| `public_subnets` | `list(string)` | Subnetten met directe route (`0.0.0.0/0`) naar de Internet Gateway |
| `private_subnets` | `list(string)` | Subnetten met uitgaande route naar de NAT Gateway; geen publieke IP's |
| `enable_nat_gateway` | `bool` | Maakt Elastic IP('s) en NAT Gateway(s) aan voor uitgaand verkeer vanuit privé-subnetten |
| `single_nat_gateway` | `bool` | `true` bespaart kosten in dev/test (1 NAT GW); `false` plaatst 1 NAT GW per AZ voor HA |
| `enable_dns_hostnames` | `bool` | Schakelt interne AWS DNS-hostnamen in (vereist voor o.a. EKS en PrivateLink) |

## Stappenplan en voorbeeldscript

Pin altijd een specifieke moduleversie en haal de beschikbare Availability Zones dynamisch op met een data source zodat je configuratie regio-onafhankelijk blijft.

```hcl
# providers.tf
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}
```

```hcl
# vpc.tf
data "aws_availability_zones" "available" {
  state = "available"
}

module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 5.13"

  name = "vpc-${var.environment}-main"
  cidr = "10.30.0.0/16"

  azs             = slice(data.aws_availability_zones.available.names, 0, 2)
  public_subnets  = ["10.30.1.0/24", "10.30.2.0/24"]
  private_subnets = ["10.30.11.0/24", "10.30.12.0/24"]

  enable_nat_gateway     = true
  single_nat_gateway     = var.environment != "prod"
  one_nat_gateway_per_az = var.environment == "prod"

  enable_dns_hostnames = true
  enable_dns_support   = true

  public_subnet_tags = {
    Tier = "public"
  }

  private_subnet_tags = {
    Tier = "private"
  }

  tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

output "vpc_id" {
  value = module.vpc.vpc_id
}

output "private_subnet_ids" {
  value = module.vpc.private_subnets
}

output "nat_public_ips" {
  value = module.vpc.nat_public_ips
}
```

Initialiseer de module, bekijk het plan en rol de VPC uit.

```bash change
terraform init
terraform plan -var="environment=prod" -out=vpc.tfplan
terraform apply vpc.tfplan
```

## Voorbeeld

```text output
Apply complete! Resources: 22 added, 0 changed, 0 destroyed.

Outputs:

nat_public_ips = [
  "203.0.113.14",
  "203.0.113.89",
]
private_subnet_ids = [
  "subnet-0a1b2c3d4e5f60001",
  "subnet-0a1b2c3d4e5f60002",
]
vpc_id = "vpc-0987654321abcdef0"
```

## Veelvoorkomende fouten

- **Onverwachte NAT Gateway-kosten in testomgevingen**: Zonder `single_nat_gateway = true` maakt de module standaard een NAT Gateway per AZ aan. Stel `single_nat_gateway = var.environment != "prod"` in om kosten in ontwikkelomgevingen laag te houden.
- **Aantal subnetten komt niet overeen met aantal AZ's**: Als `azs` twee zones bevat maar `private_subnets` drie CIDR-blokken, mislukt het plan of worden subnetten scheef verdeeld. Houd de lengtes gelijk.
- **Overlappende CIDR-blokken met on-premises of peering**: Plan je VPC-CIDR vooraf zodat deze niet botst met bestaande bedrijfsnetwerken of andere VPC's waarmee je later Transit Gateway of VPC Peering wilt opzetten.

## Controle achteraf

Verifieer met de AWS CLI dat de VPC, subnetten en NAT Gateways de status `available` hebben en dat privé-routetabellen naar de NAT Gateway wijzen.

```bash safe
aws ec2 describe-nat-gateways --filter "Name=vpc-id,Values=$(terraform output -raw vpc_id)" \
  --query "NatGateways[].{ID:NatGatewayId,State:State,Subnet:SubnetId}" --output table
aws ec2 describe-route-tables --filters "Name=vpc-id,Values=$(terraform output -raw vpc_id)" \
  --query "RouteTables[].{RT:RouteTableId,Routes:Routes[*].[DestinationCidrBlock,GatewayId,NatGatewayId]}"
```

---
id: auto-tf-proxmox-vm-templates-cloudinit
title: Proxmox VE virtuele machines geautomatiseerd uitrollen vanaf cloud-init templates met Terraform/OpenTofu
category: automatisering
subcategory: Cloud en provisioning
description: Rol reproduceerbare Linux-VM's uit op Proxmox VE door cloud-init templates te klonen met de bpg/proxmox-provider in Terraform of OpenTofu.
kind: procedure
platform: Terraform / OpenTofu / Proxmox VE
difficulty: gemiddeld
tech: [Terraform, OpenTofu, Proxmox VE, cloud-init]
tags: [Terraform, OpenTofu, Proxmox, cloud-init, VM-template, bpg-proxmox, virtualisatie, IaC, QEMU, Linux]
wp: [P2-K1-W2, B1-K2-W2]
related: [cloud-init-cloud-config-schrijven-valideren-diagnose, auto-tf-vsphere-vm-provisioning-clone, terraform-iac-concept-basis, auto-tf-secrets-ephemeral-write-only]
status: practice
errorcodes: []
source: Terraform Registry bpg/proxmox Provider | https://registry.terraform.io/providers/bpg/proxmox/latest/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In on-premises labs en privéclouds op Proxmox VE kost het handmatig aanmaken, installeren en configureren van Linux-VM's veel tijd en levert het inconsistente servers op. Door een voorbereide cloud-init template te klonen met de `bpg/proxmox`-provider in Terraform of OpenTofu rol je binnen enkele seconden VM's uit met vast IP-adres, SSH-sleutels, QEMU Guest Agent en gewenste schijfgrootte.

## Kernonderdelen en opties

| Onderdeel | Blok / Parameter | Functie |
| --- | --- | --- |
| API-authenticatie | `api_token` | Authenticeert veilig via een Proxmox API-token zonder root-wachtwoord |
| Template klonen | `clone { vm_id = 9000 }` | Klonen vanuit een bestaande Proxmox VM-template op dezelfde of gedeelde opslag |
| Guest Agent | `agent { enabled = true }` | Laat Terraform het actuele IP-adres uitlezen en schone shutdowns uitvoeren |
| Cloud-init netwerk | `initialization { ip_config { ipv4 { ... } } }` | Stelt statisch IP-adres, gateway en DNS in tijdens eerste boot |
| Cloud-init gebruiker | `initialization { user_account { ... } }` | Injecteert beheergebruiker en publieke SSH-sleutel |
| Hardware-profiel | `cpu`, `memory`, `disk` | Bepaalt vCPU's, RAM en resize van de gekloonde rootdisk |

## Stappenplan en voorbeeldscript

Configureer eerst de `bpg/proxmox`-provider. Lees het API-token bij voorkeur uit een omgevingsvariabele (`PROXMOX_VE_API_TOKEN`) zodat het niet in Git terechtkomt.

```hcl
# providers.tf
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    proxmox = {
      source  = "bpg/proxmox"
      version = "~> 0.66"
    }
  }
}

provider "proxmox" {
  endpoint = "https://pve01.intern.local:8006/"
  insecure = false
  # Gebruikt automatisch omgevingsvariabele PROXMOX_VE_API_TOKEN
  # Formaat: terraform@pve!iac-token=<SECRET_UUID>
}
```

Definieer vervolgens meerdere VM's via `for_each` op basis van één cloud-init template (bijvoorbeeld VM ID `9000`, Ubuntu 24.04 Cloud Image met `qemu-guest-agent`).

```hcl
# vms.tf
variable "vms" {
  type = map(object({
    vm_id   = number
    cores   = number
    memory  = number
    ip_cidr = string
  }))
  default = {
    web-01 = { vm_id = 201, cores = 2, memory = 2048, ip_cidr = "10.10.20.11/24" }
    web-02 = { vm_id = 202, cores = 2, memory = 2048, ip_cidr = "10.10.20.12/24" }
  }
}

resource "proxmox_virtual_environment_vm" "linux_nodes" {
  for_each  = var.vms
  name      = each.key
  node_name = "pve01"
  vm_id     = each.value.vm_id
  tags      = ["terraform", "ubuntu", "web"]

  clone {
    vm_id = 9000
    full  = true
  }

  agent {
    enabled = true
  }

  cpu {
    cores = each.value.cores
    type  = "x86-64-v2-AES"
  }

  memory {
    dedicated = each.value.memory
  }

  disk {
    datastore_id = "local-lvm"
    interface    = "scsi0"
    size         = 32
    discard      = "on"
  }

  network_device {
    bridge = "vmbr0"
    model  = "virtio"
  }

  initialization {
    datastore_id = "local-lvm"
    ip_config {
      ipv4 {
        address = each.value.ip_cidr
        gateway = "10.10.20.1"
      }
    }
    dns {
      servers = ["10.10.20.2"]
    }
    user_account {
      username = "ansible"
      keys     = [trimspace(file("~/.ssh/id_ed25519.pub"))]
    }
  }
}
```

Exporteer het API-token in je shell en voer de provisioning uit.

```bash change
export PROXMOX_VE_API_TOKEN="terraform@pve!iac-token=<PROXMOX_API_SECRET>"
terraform init
terraform plan -out=pve.tfplan
terraform apply pve.tfplan
```

## Voorbeeld

```text output
proxmox_virtual_environment_vm.linux_nodes["web-01"]: Creating...
proxmox_virtual_environment_vm.linux_nodes["web-02"]: Creating...
proxmox_virtual_environment_vm.linux_nodes["web-01"]: Creation complete after 18s [id=201]
proxmox_virtual_environment_vm.linux_nodes["web-02"]: Creation complete after 19s [id=202]

Apply complete! Resources: 2 added, 0 changed, 0 destroyed.
```

## Veelvoorkomende fouten

- **Time-out bij wachten op QEMU Guest Agent**: Als `qemu-guest-agent` niet in de cloud-init template is geïnstalleerd en ingeschakeld, blijft Terraform minutenlang wachten. Installeer en activeer de agent vooraf in het basisimage of zet `agent { enabled = false }` bij tests.
- **Onvoldoende Proxmox-rechten op API-token**: Vergeet bij het aanmaken van het API-token niet de optie `Privilege Separation` correct in te richten en rechten zoals `VM.Allocate`, `VM.Clone`, `VM.Config.*`, `Datastore.AllocateSpace` en `SDN.Use` toe te kennen.
- **TLS-certificaatfout op zelfondertekend Proxmox-certificaat**: In labs zonder vertrouwde CA faalt de verbinding met `x509: certificate signed by unknown authority`. Installeer een geldig intern certificaat of gebruik alleen in een geïsoleerd lab tijdelijk `insecure = true`.

## Controle achteraf

Controleer via SSH of cloud-init foutloos is afgerond en of het statische IP-adres en de schijfgrootte kloppen.

```bash safe
ssh ansible@10.10.20.11 "cloud-init status --wait && ip -brief addr && lsblk -o NAME,SIZE,MOUNTPOINT"
```

---
id: auto-tf-vsphere-vm-provisioning-clone
title: VMware vSphere VM's klonen en customizen met de Terraform vsphere-provider
category: automatisering
subcategory: Cloud en provisioning
description: Automatiseer het klonen en configureren van Linux- en Windows-VM's in VMware vCenter met de officiële hashicorp/vsphere Terraform-provider.
kind: procedure
platform: Terraform / VMware vSphere
difficulty: gemiddeld
tech: [Terraform, VMware vSphere, vCenter, HCL]
tags: [Terraform, vSphere, VMware, vCenter, VM-clone, customization, template, virtualisatie, IaC, provisioning]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-tf-proxmox-vm-templates-cloudinit, terraform-iac-concept-basis, terraform-state-lock-backup-herstel, auto-tf-secrets-ephemeral-write-only]
status: practice
errorcodes: []
source: Terraform Registry VMware vSphere Provider | https://registry.terraform.io/providers/hashicorp/vsphere/latest/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In enterprise datacenters op VMware vSphere is handmatig uitrollen via de vCenter-webclient foutgevoelig en lastig reproduceerbaar. Met de `hashicorp/vsphere`-provider haal je bestaande vCenter-objecten (datacenter, cluster, datastore, portgroup en VM-template) op via data sources en kloon je nieuwe VM's inclusief gast-OS customization (hostnaam, domein, statisch IP-adres en DNS).

## Kernonderdelen en opties

| Onderdeel | Terraform-blok | Doel |
| --- | --- | --- |
| vCenter-context | `data "vsphere_datacenter"` | Referentiepunt voor alle onderliggende clusters, netwerken en templates |
| Compute-doel | `data "vsphere_compute_cluster"` | Levert het `resource_pool_id` waar de VM op draait |
| Opslag | `data "vsphere_datastore"` | Bepaalt op welke VMFS/vSAN-datastore de virtuele schijven landen |
| Netwerk | `data "vsphere_network"` | Verwijst naar de vSwitch- of Distributed Switch-portgroup |
| Basis-template | `data "vsphere_virtual_machine"` | Leest `guest_id`, `scsi_type` en schijfeigenschappen van de template uit |
| Guest customization | `clone { customize { ... } }` | Past hostnaam, IP-configuratie en DNS aan via VMware Tools |

## Stappenplan en voorbeeldscript

Configureer de provider met omgevingsvariabelen (`VSPHERE_USER`, `VSPHERE_PASSWORD`, `VSPHERE_SERVER`) zodat inloggegevens nooit in code staan.

```hcl
# providers.tf
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    vsphere = {
      source  = "hashicorp/vsphere"
      version = "~> 2.9"
    }
  }
}

provider "vsphere" {
  allow_unverified_ssl = false
}
```

Haal de vCenter-objecten op en definieer de gekloonde VM in `main.tf`.

```hcl
# main.tf
data "vsphere_datacenter" "dc" {
  name = "DC-Amsterdam"
}

data "vsphere_datastore" "ds" {
  name          = "vsanDatastore"
  datacenter_id = data.vsphere_datacenter.dc.id
}

data "vsphere_compute_cluster" "cluster" {
  name          = "Cluster-Prod-01"
  datacenter_id = data.vsphere_datacenter.dc.id
}

data "vsphere_network" "vlan_app" {
  name          = "DPortGroup-VLAN120-App"
  datacenter_id = data.vsphere_datacenter.dc.id
}

data "vsphere_virtual_machine" "template" {
  name          = "tmpl-ubuntu-2404-golden"
  datacenter_id = data.vsphere_datacenter.dc.id
}

resource "vsphere_virtual_machine" "app_server" {
  name             = "app-prod-01"
  resource_pool_id = data.vsphere_compute_cluster.cluster.resource_pool_id
  datastore_id     = data.vsphere_datastore.ds.id
  folder           = "Production/AppServers"

  num_cpus = 4
  memory   = 8192
  guest_id = data.vsphere_virtual_machine.template.guest_id
  firmware = data.vsphere_virtual_machine.template.firmware
  scsi_type = data.vsphere_virtual_machine.template.scsi_type

  network_interface {
    network_id   = data.vsphere_network.vlan_app.id
    adapter_type = data.vsphere_virtual_machine.template.network_interface_types[0]
  }

  disk {
    label            = "disk0"
    size             = max(50, data.vsphere_virtual_machine.template.disks[0].size)
    thin_provisioned = data.vsphere_virtual_machine.template.disks[0].thin_provisioned
  }

  clone {
    template_uuid = data.vsphere_virtual_machine.template.id

    customize {
      linux_options {
        host_name = "app-prod-01"
        domain    = "corp.local"
      }

      network_interface {
        ipv4_address = "10.120.0.25"
        ipv4_netmask = 24
      }

      ipv4_gateway    = "10.120.0.1"
      dns_server_list = ["10.120.0.10", "10.120.0.11"]
    }
  }
}
```

Zet de omgevingsvariabelen en voer het plan en de uitrol uit.

```bash change
export VSPHERE_SERVER="vcenter.corp.local"
export VSPHERE_USER="svc-terraform@vsphere.local"
export VSPHERE_PASSWORD="<VSPHERE_SVC_PASSWORD>"

terraform init
terraform plan -out=vsphere.tfplan
terraform apply vsphere.tfplan
```

## Voorbeeld

```text output
vsphere_virtual_machine.app_server: Creating...
vsphere_virtual_machine.app_server: Still creating... [10s elapsed]
vsphere_virtual_machine.app_server: Still creating... [30s elapsed]
vsphere_virtual_machine.app_server: Creation complete after 44s [id=421c8a91-4b22-8f11-901a-005056ab1234]

Apply complete! Resources: 1 added, 0 changed, 0 destroyed.
```

## Veelvoorkomende fouten

- **Guest customization mislukt of hangt**: Op Linux-templates vereist vSphere Guest Customization dat `open-vm-tools` én `perl` (of cloud-init met VMware datasource) in de template aanwezig zijn. Controleer `/var/log/vmware-imc/toolsDeployPkg.log` bij fouten.
- **Disk size kleiner dan de template**: Wanneer `size` in het `disk`-blok kleiner is dan de schijfgrootte van de template, weigert vCenter de kloonactie. Gebruik `max(50, data.vsphere_virtual_machine.template.disks[0].size)` om altijd minimaal de template-grootte aan te houden.
- **Onbedoelde heraanmaak bij wijzigingen in `clone`**: Aanpassingen binnen het `clone`-blok forceren vervanging van de VM. Gebruik waar nodig een `lifecycle { ignore_changes = [clone[0].template_uuid] }` als templates periodiek worden vernieuwd zonder bestaande VM's te herbouwen.

## Controle achteraf

Controleer de aangemaakte VM in Terraform state en verifieer bereikbaarheid en hostnaam op het doel-IP.

```bash safe
terraform state show vsphere_virtual_machine.app_server | grep -E "name|default_ip_address|uuid"
ssh beheer@10.120.0.25 "hostnamectl --static && ip -brief addr"
```

---
id: auto-tf-cloudflare-dns-waf-as-code
title: Publieke DNS-records, SSL-instellingen en WAF-regels als code beheren met Terraform Cloudflare-provider
category: automatisering
subcategory: Infrastructure as Code
description: Beheer publieke DNS-zones, TLS-beveiligingsinstellingen en aangepaste WAF-regels declaratief en controleerbaar met de officiële Cloudflare Terraform-provider.
kind: procedure
platform: Terraform / Cloudflare
difficulty: gemiddeld
tech: [Terraform, Cloudflare, DNS, WAF]
tags: [Terraform, Cloudflare, DNS, WAF, SSL, TLS, ruleset, IaC, security, edge]
wp: [P2-K1-W2, B1-K3-W2]
related: [terraform-plan-review-drift, auto-tf-ci-cd-plan-op-pr-apply-op-main, auto-tf-secrets-ephemeral-write-only, terraform-iac-concept-basis]
status: practice
errorcodes: []
source: Terraform Registry Cloudflare Provider | https://registry.terraform.io/providers/cloudflare/cloudflare/latest/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatige wijzigingen in publieke DNS-records of firewallregels in het Cloudflare-dashboard zijn lastig te auditen en kunnen bij een typefout direct tot downtime leiden. Door DNS-records, SSL/TLS-profielen en WAF-regels als code vast te leggen met de `cloudflare/cloudflare`-provider doorloopt elke wijziging een Pull Request, peer review en `terraform plan` vóór uitrol.

## Kernonderdelen en opties

| Onderdeel | Resource (provider v4) | Functie |
| --- | --- | --- |
| Zone ophalen | `data "cloudflare_zone"` | Haalt de `zone_id` op op basis van domeinnaam |
| DNS-records | `cloudflare_record` | Beheert A-, AAAA-, CNAME-, MX- en TXT-records inclusief `proxied`-status |
| SSL/TLS-instellingen | `cloudflare_zone_settings_override` | Forceert onder andere `ssl = "strict"`, `min_tls_version = "1.2"` en `always_use_https = "on"` |
| Aangepaste WAF-regels | `cloudflare_ruleset` | Definieert moderne Ruleset Engine WAF-regels (`phase = "http_request_firewall_custom"`) |
| Scoped API Token | `CLOUDFLARE_API_TOKEN` | Least-privilege token met uitsluitend rechten op DNS, Zone Settings en Firewall |

## Stappenplan en voorbeeldscript

Configureer de provider zonder hardcoded credentials; de provider leest automatisch `CLOUDFLARE_API_TOKEN` uit de omgeving.

```hcl
# providers.tf
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.40"
    }
  }
}

provider "cloudflare" {}
```

Definieer de DNS-records via een map, schakel strenge TLS-instellingen in en maak een WAF-ruleset aan die toegang tot `/admin` beperkt.

```hcl
# dns_waf.tf
data "cloudflare_zone" "primary" {
  name = "voorbeeldbedrijf.nl"
}

locals {
  dns_records = {
    www = { type = "A", content = "198.51.100.20", proxied = true }
    api = { type = "A", content = "198.51.100.21", proxied = true }
    spf = { type = "TXT", name = "@", content = "v=spf1 include:_spf.google.com -all", proxied = false }
  }
}

resource "cloudflare_record" "records" {
  for_each = local.dns_records
  zone_id  = data.cloudflare_zone.primary.id
  name     = lookup(each.value, "name", each.key)
  type     = each.value.type
  content  = each.value.content
  proxied  = each.value.proxied
  ttl      = each.value.proxied ? 1 : 300
}

resource "cloudflare_zone_settings_override" "security" {
  zone_id = data.cloudflare_zone.primary.id

  settings {
    ssl                      = "strict"
    always_use_https         = "on"
    min_tls_version          = "1.2"
    automatic_https_rewrites = "on"
    brotli                   = "on"
  }
}

resource "cloudflare_ruleset" "waf_custom" {
  zone_id     = data.cloudflare_zone.primary.id
  name        = "default-custom-waf"
  description = "Aangepaste WAF-regels beheerd via Terraform"
  kind        = "zone"
  phase       = "http_request_firewall_custom"

  rules {
    action      = "block"
    expression  = "(http.request.uri.path starts_with \"/admin\" and not ip.src in {203.0.113.0/24})"
    description = "Blokkeer /admin buiten kantoor-IP-reeks"
    enabled     = true
  }
}
```

Stel het scoped API-token in en controleer het plan voordat je wijzigingen toepast.

```bash change
export CLOUDFLARE_API_TOKEN="<CLOUDFLARE_API_TOKEN>"
terraform init
terraform plan -out=cf.tfplan
terraform apply cf.tfplan
```

## Voorbeeld

```text output
Terraform will perform the following actions:

  # cloudflare_record.records["www"] will be created
  # cloudflare_record.records["api"] will be created
  # cloudflare_record.records["spf"] will be created
  # cloudflare_zone_settings_override.security will be created
  # cloudflare_ruleset.waf_custom will be created

Plan: 5 to add, 0 to change, 0 to destroy.
Apply complete! Resources: 5 added, 0 changed, 0 destroyed.
```

## Veelvoorkomende fouten

- **TTL op waarde ongelijk aan `1` bij proxied records**: Cloudflare vereist `ttl = 1` (Auto) zodra `proxied = true`. Gebruik de voorwaardelijke expressie `each.value.proxied ? 1 : 300` om API-fouten te voorkomen.
- **Conflicterende bestaande DNS-records**: Bestaat een record al in Cloudflare buiten Terraform-state, dan faalt `apply` met foutcode `81057` (record already exists). Importeer bestaande records vooraf met `terraform import` of een `import`-blok.
- **Meerdere `cloudflare_ruleset`-resources in dezelfde `phase`**: Per zone en `phase` (zoals `http_request_firewall_custom`) staat Cloudflare maar één entrypoint-ruleset toe. Bundel alle aangepaste WAF-regels binnen één `cloudflare_ruleset`-resource.

## Controle achteraf

Controleer DNS-resolutie, TLS-handshakes en de WAF-blokkering met `dig` en `curl`.

```bash safe
dig +short www.voorbeeldbedrijf.nl A
curl -sI https://www.voorbeeldbedrijf.nl | grep -iE "^HTTP/|cf-ray|strict-transport-security"
curl -s -o /dev/null -w "%{http_code}\n" https://www.voorbeeldbedrijf.nl/admin
```

---
id: auto-tf-github-repos-teams-as-code
title: GitHub-repositories, teams en branch protection declaratief beheren met Terraform
category: automatisering
subcategory: Git en versiebeheer
description: Standaardiseer GitHub-repositories, teamrechten en branch protection-regels over je hele organisatie met de officiële integrations/github Terraform-provider.
kind: procedure
platform: Terraform / GitHub
difficulty: gemiddeld
tech: [Terraform, GitHub, HCL, Git]
tags: [Terraform, GitHub, repository, teams, branch-protection, governance, code-review, IaC, DevOps, security]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-tf-ci-cd-plan-op-pr-apply-op-main, github-actions-oidc-workload-authenticatie, terraform-plan-review-drift, auto-tf-entra-id-groepen-apps-as-code]
status: practice
errorcodes: []
source: Terraform Registry GitHub Provider | https://registry.terraform.io/providers/integrations/github/latest/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In groeiende ontwikkelorganisaties raken repository-instellingen, teampermissies en branch protection-regels snel uit pas wanneer ze handmatig worden aangeklikt. Met de `integrations/github`-provider leg je organisatiebeleid (verplichte code reviews, status checks, verbod op force pushes en least-privilege teamtoegang) als code vast, zodat elke nieuwe repository direct voldoet aan security- en compliance-eisen.

## Kernonderdelen en opties

| Onderdeel | Resource | Belangrijkste instellingen |
| --- | --- | --- |
| Repository | `github_repository` | `visibility`, `allow_merge_commit`, `delete_branch_on_merge`, `vulnerability_alerts` |
| Team | `github_team` | `name`, `privacy = "closed"`, `parent_team_id` |
| Team-koppeling | `github_team_repository` | Koppelt een team met rol `pull`, `triage`, `push`, `maintain` of `admin` |
| Branch protection | `github_branch_protection` | Verplichte PR-reviews, status checks, `enforce_admins`, geen force pushes |
| Authenticatie | GitHub App of `GITHUB_TOKEN` | Bij voorkeur een GitHub App met scoped organisatierechten in plaats van een persoonlijke PAT |

## Stappenplan en voorbeeldscript

Configureer de GitHub-provider voor je organisatie. Gebruik bij productie-automatisering een GitHub App (`app_auth`) of een token via de omgevingsvariabele `GITHUB_TOKEN`.

```hcl
# providers.tf
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    github = {
      source  = "integrations/github"
      version = "~> 6.3"
    }
  }
}

provider "github" {
  owner = "voorbeeld-org"
  # Leest automatisch GITHUB_TOKEN uit de omgeving
}
```

Definieer een team, een set repositories met gestandaardiseerde instellingen en strikte branch protection op `main`.

```hcl
# github_governance.tf
locals {
  repositories = {
    "infra-network" = "Terraform-configuratie voor centrale cloudnetwerken"
    "infra-iam"     = "Beheer van identiteiten en rollen als code"
  }
}

resource "github_team" "platform_engineers" {
  name        = "platform-engineers"
  description = "Platform- en DevOps-engineers met schrijfbevoegdheid op infra-repos"
  privacy     = "closed"
}

resource "github_repository" "infra" {
  for_each               = local.repositories
  name                   = each.key
  description            = each.value
  visibility             = "private"
  has_issues             = true
  has_wiki               = false
  allow_merge_commit     = false
  allow_squash_merge     = true
  allow_rebase_merge     = false
  delete_branch_on_merge = true
  vulnerability_alerts   = true
  auto_init              = true
}

resource "github_team_repository" "platform_access" {
  for_each   = github_repository.infra
  team_id    = github_team.platform_engineers.id
  repository = each.value.name
  permission = "push"
}

resource "github_branch_protection" "main" {
  for_each      = github_repository.infra
  repository_id = each.value.node_id
  pattern       = "main"

  enforce_admins                  = true
  allows_deletions                = false
  allows_force_pushes             = false
  require_conversation_resolution = true

  required_status_checks {
    strict   = true
    contexts = ["terraform-validate", "terraform-plan"]
  }

  required_pull_request_reviews {
    dismiss_stale_reviews           = true
    require_code_owner_reviews      = true
    required_approving_review_count = 1
  }
}
```

Voer het plan uit en pas de configuratie toe.

```bash change
export GITHUB_TOKEN="<GITHUB_ORG_ADMIN_TOKEN>"
terraform init
terraform plan -out=github.tfplan
terraform apply github.tfplan
```

## Voorbeeld

```text output
Terraform will perform the following actions:

  # github_team.platform_engineers will be created
  # github_repository.infra["infra-iam"] will be created
  # github_repository.infra["infra-network"] will be created
  # github_team_repository.platform_access["infra-iam"] will be created
  # github_team_repository.platform_access["infra-network"] will be created
  # github_branch_protection.main["infra-iam"] will be created
  # github_branch_protection.main["infra-network"] will be created

Plan: 7 to add, 0 to change, 0 to destroy.
```

## Veelvoorkomende fouten

- **Branch protection faalt op lege repository**: Zonder initiële commit bestaat de branch `main` niet en weigert de GitHub API de regel. Zet `auto_init = true` op `github_repository` zodat direct een `main`-branch aanwezig is.
- **Onbedoeld verwijderen van repositories bij `terraform destroy`**: Voeg op kritieke repositories `lifecycle { prevent_destroy = true }` en `archive_on_destroy = true` toe zodat een foutieve verwijdering uit Terraform-code nooit direct broncode wist.
- **API rate limiting bij grote organisaties**: Bij honderden repositories loopt een persoonlijke token sneller tegen limieten aan. Gebruik een GitHub App voor hogere limieten en schone auditlogs.

## Controle achteraf

Verifieer met de GitHub CLI (`gh`) dat de repositories, teamrechten en branch protection-regels actief zijn.

```bash safe
gh api repos/voorbeeld-org/infra-network/branches/main/protection \
  --jq '{enforce_admins: .enforce_admins.enabled, reviews: .required_pull_request_reviews.required_approving_review_count, checks: .required_status_checks.contexts}'
```

---
id: auto-tf-entra-id-groepen-apps-as-code
title: Microsoft Entra ID-groepen, app-registraties en Conditional Access beheren met de azuread-provider
category: automatisering
subcategory: Cloud en provisioning
description: Beheer beveiligingsgroepen, Enterprise App-registraties en Conditional Access-beleid in Microsoft Entra ID declaratief met de hashicorp/azuread Terraform-provider.
kind: procedure
platform: Terraform / Microsoft Entra ID
difficulty: gevorderd
tech: [Terraform, Microsoft Entra ID, AzureAD, Microsoft Graph]
tags: [Terraform, Entra-ID, AzureAD, Conditional-Access, app-registratie, beveiligingsgroep, IAM, zero-trust, IaC, security]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-tf-github-repos-teams-as-code, auto-tf-secrets-ephemeral-write-only, terraform-plan-review-drift, terraform-state-lock-backup-herstel]
status: practice
errorcodes: []
source: Terraform Registry AzureAD Provider | https://registry.terraform.io/providers/hashicorp/azuread/latest/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Identiteits- en toegangsbeheer in Microsoft Entra ID vormt de basis van een Zero Trust-architectuur. Handmatige aanpassingen aan Conditional Access-regels of app-registraties kunnen ongemerkt tot lock-outs of te ruime machtigingen leiden. Met de `hashicorp/azuread`-provider (via Microsoft Graph) beheer je groepen, app-registraties en Conditional Access-beleid versiebeheerd, herhaalbaar en eerst veilig in report-only modus.

## Kernonderdelen en opties

| Onderdeel | Resource / Data source | Functie |
| --- | --- | --- |
| Huidige context | `data "azuread_client_config"` | Levert `object_id` en `tenant_id` van de uitvoerende identiteit |
| Beveiligingsgroep | `azuread_group` | Maakt security-enabled groepen aan voor RBAC en beleidsdoelen |
| Groepslidmaatschap | `azuread_group_member` | Koppelt gebruikers of service principals zonder bestaande leden te overschrijven |
| App-registratie | `azuread_application` + `azuread_service_principal` | Registreert een applicatie en bijbehorende Enterprise App in de tenant |
| Conditional Access | `azuread_conditional_access_policy` | Definieert MFA-, apparaat- en locatie-eisen; ondersteunt `enabledForReportingButNotEnforced` |

## Stappenplan en voorbeeldscript

Zorg dat de gebruikte service principal of managed identity de juiste Microsoft Graph-applicatierechten heeft (`Group.ReadWrite.All`, `Application.ReadWrite.All`, `Policy.ReadWrite.ConditionalAccess`) met admin consent.

```hcl
# providers.tf
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    azuread = {
      source  = "hashicorp/azuread"
      version = "~> 3.0"
    }
  }
}

provider "azuread" {
  # Gebruikt Azure CLI-sessie, OIDC of ARM_CLIENT_ID / ARM_TENANT_ID
}
```

Maak een beveiligingsgroep, een break-glass uitsluitingsgroep, een app-registratie en een Conditional Access-beleid aan in report-only modus.

```hcl
# entra_id.tf
data "azuread_client_config" "current" {}

data "azuread_group" "break_glass" {
  display_name     = "SG-BreakGlass-Admins"
  security_enabled = true
}

resource "azuread_group" "platform_admins" {
  display_name     = "SG-Platform-Admins"
  description      = "Beheerders met toegang tot Azure-landingszones"
  security_enabled = true
  owners           = [data.azuread_client_config.current.object_id]
}

resource "azuread_application" "iac_portal" {
  display_name     = "app-iac-portal-prod"
  sign_in_audience = "AzureADMyOrg"
  owners           = [data.azuread_client_config.current.object_id]

  web {
    redirect_uris = ["https://portal.voorbeeldbedrijf.nl/signin-oidc"]
  }
}

resource "azuread_service_principal" "iac_portal" {
  client_id                    = azuread_application.iac_portal.client_id
  app_role_assignment_required = true
  owners                       = [data.azuread_client_config.current.object_id]
}

resource "azuread_conditional_access_policy" "require_mfa_admins" {
  display_name = "CA001 - Require MFA for Platform Admins"
  state        = "enabledForReportingButNotEnforced"

  conditions {
    client_app_types = ["all"]

    applications {
      included_applications = ["All"]
    }

    users {
      included_groups = [azuread_group.platform_admins.object_id]
      excluded_groups = [data.azuread_group.break_glass.object_id]
    }
  }

  grant_controls {
    operator          = "OR"
    built_in_controls = ["mfa"]
  }
}
```

Plan en rol de Entra ID-resources uit. Schakel pas over naar `state = "enabled"` nadat je in de Entra Sign-in logs hebt geverifieerd dat de report-only evaluatie geen onbedoelde blokkades veroorzaakt.

```bash change
terraform init
terraform plan -out=entra.tfplan
terraform apply entra.tfplan
```

## Voorbeeld

```text output
Terraform will perform the following actions:

  # azuread_group.platform_admins will be created
  # azuread_application.iac_portal will be created
  # azuread_service_principal.iac_portal will be created
  # azuread_conditional_access_policy.require_mfa_admins will be created

Plan: 4 to add, 0 to change, 0 to destroy.
Apply complete! Resources: 4 added, 0 changed, 0 destroyed.
```

## Veelvoorkomende fouten

- **Lock-out door ontbrekende break-glass uitsluiting**: Neem bij elk Conditional Access-beleid altijd een bestaande `excluded_groups`-referentie op voor noodaccounts (`SG-BreakGlass-Admins`) en rol nieuw beleid eerst uit met `state = "enabledForReportingButNotEnforced"`.
- **Conflicterende ledenbeheer tussen `members` en `azuread_group_member`**: Gebruik nooit het `members`-attribuut op `azuread_group` tegelijk met losse `azuread_group_member`-resources op dezelfde groep; ze overschrijven elkaar bij elke `apply`.
- **Vertraging in Microsoft Graph-replicatie**: Direct na het aanmaken van een groep of app kan een afhankelijke resource kortstondig een `404 NotFound` geven. De `azuread`-provider vangt veel hiervan af, maar bij complexe ketens kan opnieuw draaien van `terraform apply` nodig zijn.

## Controle achteraf

Controleer via de Azure CLI of de groep, service principal en het Conditional Access-beleid aanwezig zijn in de tenant.

```bash safe
az ad group show --group "SG-Platform-Admins" --query "{Name:displayName,Id:id}" -o table
az ad sp list --display-name "app-iac-portal-prod" --query "[].{Name:displayName,AppId:appId}" -o table
```

---
id: auto-tf-secrets-ephemeral-write-only
title: Gevoelige waarden uit Terraform-state houden met ephemeral resources en externe secret managers
category: automatisering
subcategory: Infrastructure as Code
description: Voorkom dat wachtwoorden, API-tokens en sleutels in plaintext in terraform.tfstate belanden door ephemeral resources, write-only argumenten en externe secret managers te gebruiken.
kind: procedure
platform: Terraform 1.11+
difficulty: gevorderd
tech: [Terraform, AWS Secrets Manager, Azure Key Vault, HCL]
tags: [Terraform, secrets, ephemeral, write-only, state-security, Key-Vault, Secrets-Manager, wachtwoorden, IaC, security]
wp: [P2-K1-W2, B1-K3-W2]
related: [terraform-state-lock-backup-herstel, auto-tf-entra-id-groepen-apps-as-code, auto-tf-ci-cd-plan-op-pr-apply-op-main, terraform-iac-concept-basis]
status: practice
errorcodes: []
source: HashiCorp Terraform Ephemeral Values Documentation | https://developer.hashicorp.com/terraform/language/resources/ephemeral | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een hardnekkig misverstand in Terraform is dat `sensitive = true` geheimen uit de statefile houdt. In werkelijkheid verbergt `sensitive = true` waarden alleen in de CLI-uitvoer, terwijl ze nog steeds in leesbare tekst in `terraform.tfstate` en plan-bestanden worden opgeslagen. Vanaf Terraform 1.10 (ephemeral resources en variabelen) en 1.11 (write-only resource-argumenten) kun je geheimen dynamisch ophalen uit een externe secret manager en doorgeven aan cloudresources zonder dat de geheime waarde ooit in state of plan terechtkomt.

## Kernonderdelen en opties

| Mechanisme | Terraform-versie | Opgeslagen in `terraform.tfstate`? | Typisch gebruik |
| --- | --- | --- | --- |
| `sensitive = true` | Alle moderne versies | **Ja** (alleen gemaskeerd in CLI) | Voorkomen dat waarden in CI-logs verschijnen |
| `variable { ephemeral = true }` | `>= 1.10` | **Nee** | Tijdelijke sessietokens of invoerwachtwoorden |
| `ephemeral "<type>"` | `>= 1.10` | **Nee** | Geheimen ophalen uit AWS Secrets Manager, Azure Key Vault of Vault |
| Write-only argument (`*_wo`) | `>= 1.11` | **Nee** | Wachtwoorden naar bijv. `aws_db_instance.password_wo` schrijven |
| Versieteller (`*_wo_version`) | `>= 1.11` | Ja (alleen het versienummer) | Rotatie van een write-only wachtwoord afdwingen bij ophoging |

## Stappenplan en voorbeeldscript

Gebruik een `ephemeral`-blok om een databasewachtwoord rechtstreeks uit AWS Secrets Manager te lezen en wijs dit toe aan het write-only argument `password_wo` van een RDS-instantie. Omdat Terraform de waarde van `password_wo` niet opslaat, gebruik je `password_wo_version` om gecontroleerde wachtwoordrotatie aan te sturen.

```hcl
# providers.tf
terraform {
  required_version = ">= 1.11.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.90"
    }
  }
}

provider "aws" {
  region = "eu-west-1"
}
```

```hcl
# database_secrets.tf
variable "db_password_version" {
  type        = number
  default     = 1
  description = "Verhoog dit nummer om het databasewachtwoord te roteren."
}

ephemeral "aws_secretsmanager_secret_version" "db_master" {
  secret_id = "prod/rds/appdb-master-password"
}

resource "aws_db_instance" "app_db" {
  identifier          = "appdb-prod-01"
  engine              = "postgres"
  engine_version      = "16.4"
  instance_class      = "db.t4g.medium"
  allocated_storage   = 50
  username            = "dbadmin"
  password_wo         = ephemeral.aws_secretsmanager_secret_version.db_master.secret_string
  password_wo_version = var.db_password_version

  db_subnet_group_name   = "sng-prod-private"
  skip_final_snapshot    = false
  final_snapshot_identifier = "appdb-prod-01-final"
}
```

Voor providerconfiguraties die kortstondige credentials vereisen (zoals een database- of Kubernetes-provider) kun je eveneens een `ephemeral`-resource gebruiken zodat het token na de Terraform-run direct wordt gesloten en nergens op schijf achterblijft.

```bash change
terraform init
terraform plan -out=db.tfplan
terraform apply db.tfplan
```

## Voorbeeld

```text output
  # aws_db_instance.app_db will be created
  + resource "aws_db_instance" "app_db" {
      + allocated_storage   = 50
      + engine              = "postgres"
      + identifier          = "appdb-prod-01"
      + password_wo         = (write-only attribute)
      + password_wo_version = 1
      + username            = "dbadmin"
    }

Plan: 1 to add, 0 to change, 0 to destroy.
```

## Veelvoorkomende fouten

- **Ephemeral waarde gebruiken in een gewoon resource-attribuut**: Terraform blokkeert het koppelen van een `ephemeral`-waarde aan een regulier attribuut zoals `password = ephemeral...`, omdat dit de waarde alsnog in state zou schrijven. Gebruik het bijbehorende `*_wo`-attribuut of controleer of de providerversie write-only ondersteunt.
- **Wachtwoordrotatie werkt niet na aanpassing in Secrets Manager**: Omdat `password_wo` niet in state staat, detecteert Terraform geen drift wanneer het geheim in AWS Secrets Manager verandert. Verhoog `password_wo_version` (bijvoorbeeld van `1` naar `2`) om de update af te dwingen.
- **Remote state alsnog onversleuteld laten**: Zelfs met ephemeral secrets bevat `terraform.tfstate` gevoelige metadata (IP's, ARN's, configuraties). Versleutel de remote backend (S3 + KMS of Azure Storage + RBAC) altijd en beperk leesrechten streng.

## Controle achteraf

Inspecteer het state-object na `terraform apply` om te bevestigen dat het wachtwoord niet is opgeslagen in `terraform.tfstate`.

```bash safe
terraform state show aws_db_instance.app_db | grep -i password
terraform state pull | grep -i "password_wo"
```

---
id: auto-tf-multi-region-provider-aliases
title: Meerdere cloudregio's of accounts aansturen in één configuratie met Terraform provider aliases
category: automatisering
subcategory: Infrastructure as Code
description: Gebruik Terraform provider aliases en module provider-mapping om resources gecontroleerd over meerdere cloudregio's, subscriptions of accounts uit te rollen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Terraform, AWS, Azure, HCL]
tags: [Terraform, provider-alias, multi-region, multi-account, disaster-recovery, modules, configuration_aliases, AWS, IaC, architectuur]
wp: [P2-K1-W2, B1-K2-W2]
related: [terraform-module-versiebronnen-beheren, auto-tf-aws-vpc-public-private-nat, auto-tf-azure-vnet-subnets-nsg-module, terraform-workspaces-environments-structuur]
status: practice
errorcodes: []
source: HashiCorp Terraform Provider Meta-Argument | https://developer.hashicorp.com/terraform/language/providers/configuration#alias-multiple-provider-configurations | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor disaster recovery, cross-region back-upreplicatie, peering tussen cloudaccounts of het plaatsen van ACM-certificaten in `us-east-1` voor CloudFront moet één Terraform-configuratie resources in meerdere regio's of accounts kunnen aanmaken. Met provider `alias`-blokken en expliciete `providers`-mapping richting child-modules voorkom je dat je configuraties onnodig moet opsplitsen, terwijl je exact zicht houdt op waar elke resource landt.

## Kernonderdelen en opties

| Onderdeel | HCL-syntaxis | Werking |
| --- | --- | --- |
| Standaardprovider | `provider "aws" { region = "eu-west-1" }` | Wordt automatisch gebruikt door resources zonder `provider`-meta-argument |
| Benoemde alias | `provider "aws" { alias = "dr", region = "eu-central-1" }` | Extra instantie voor een tweede regio, account (`assume_role`) of Azure-subscription |
| Resource-koppeling | `provider = aws.dr` | Wijst een specifieke resource of data source toe aan de alias |
| Module-declaratie | `configuration_aliases = [aws.dr]` | Verplicht in `required_providers` van een child-module die meerdere aliases verwacht |
| Module-aanroep | `providers = { aws = aws, aws.dr = aws.dr }` | Geeft geconfigureerde providers vanuit de root-module door aan de child-module |

## Stappenplan en voorbeeldscript

Definieer in de root-module een standaardprovider voor de primaire regio (`eu-west-1`) en een alias `dr` voor de uitwijkregio (`eu-central-1`), inclusief optionele cross-account `assume_role`.

```hcl
# providers.tf (root)
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.70"
    }
  }
}

provider "aws" {
  region = "eu-west-1"
}

provider "aws" {
  alias  = "dr"
  region = "eu-central-1"
}
```

Declareer in een herbruikbare child-module (`modules/s3-replicated-bucket/versions.tf`) de benodigde provider-alias zonder daar een eigen `provider {}`-blok op te nemen.

```hcl
# modules/s3-replicated-bucket/versions.tf
terraform {
  required_providers {
    aws = {
      source                = "hashicorp/aws"
      version               = ">= 5.0"
      configuration_aliases = [aws.dr]
    }
  }
}
```

Gebruik beide providers in de child-module om zowel de primaire bucket als de uitwijkbucket aan te maken.

```hcl
# modules/s3-replicated-bucket/main.tf
resource "aws_s3_bucket" "primary" {
  bucket = "${var.bucket_prefix}-primary-eu-west-1"
}

resource "aws_s3_bucket" "replica" {
  provider = aws.dr
  bucket   = "${var.bucket_prefix}-replica-eu-central-1"
}
```

Koppel vanuit de root-module beide providers expliciet aan de module-aanroep.

```hcl
# main.tf (root)
module "backup_storage" {
  source        = "./modules/s3-replicated-bucket"
  bucket_prefix = "bedrijf-prod-backups"

  providers = {
    aws    = aws
    aws.dr = aws.dr
  }
}
```

## Voorbeeld

```text output
Terraform will perform the following actions:

  # module.backup_storage.aws_s3_bucket.primary will be created
  + resource "aws_s3_bucket" "primary" {
      + bucket = "bedrijf-prod-backups-primary-eu-west-1"
      + region = "eu-west-1"
    }

  # module.backup_storage.aws_s3_bucket.replica will be created
  + resource "aws_s3_bucket" "replica" {
      + bucket = "bedrijf-prod-backups-replica-eu-central-1"
      + region = "eu-central-1"
    }

Plan: 2 to add, 0 to change, 0 to destroy.
```

## Veelvoorkomende fouten

- **`provider {}`-blok plaatsen binnen een child-module**: Een child-module met een eigen `provider`-blok blokkeert `for_each`, `count` en `depends_on` op het `module`-blok en maakt de module lastig herbruikbaar. Definieer `provider`-blokken altijd uitsluitend in de root-module.
- **Dynamisch kiezen van `provider` via variabelen**: Terraform vereist statische provider-referenties (`provider = aws.dr`) vóór grafiekevaluatie; expressies zoals `provider = var.use_dr ? aws.dr : aws` zijn niet toegestaan.
- **Vergeten om `configuration_aliases` op te nemen**: Zonder `configuration_aliases = [aws.dr]` in de child-module geeft `terraform validate` een waarschuwing of fout over een niet-gedeclareerde providerconfiguratie.

## Controle achteraf

Valideer de provider-graph met `terraform providers` en controleer of elke resource aan de juiste provider-instantie gekoppeld is.

```bash safe
terraform validate
terraform providers
terraform state list
```

---
id: auto-tf-ci-cd-plan-op-pr-apply-op-main
title: Terraform Pull Request-workflow: automatisch plan als PR-comment en apply na merge en goedkeuring
category: automatisering
subcategory: CI/CD
description: Richt een veilige GitOps-pipeline in GitHub Actions in die automatisch terraform plan op elke Pull Request plaatst en pas na merge en handmatige goedkeuring terraform apply uitvoert.
kind: procedure
platform: GitHub Actions / Terraform
difficulty: gevorderd
tech: [Terraform, GitHub Actions, OIDC, YAML]
tags: [Terraform, CI/CD, GitHub-Actions, Pull-Request, GitOps, OIDC, plan, apply, environment-approval, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [github-actions-oidc-workload-authenticatie, terraform-plan-review-drift, terraform-state-lock-backup-herstel, auto-tf-github-repos-teams-as-code]
status: practice
errorcodes: []
source: HashiCorp Learn Automate Terraform with GitHub Actions | https://developer.hashicorp.com/terraform/tutorials/automation/github-actions | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer engineers lokaal vanaf hun laptop `terraform apply` draaien, ontbreekt vaak peer review, raakt de statefile geblokkeerd door verschillende Terraform-versies en zijn er krachtige lokale cloudcredentials nodig. Met een Pull Request-workflow in GitHub Actions wordt elk infrastructuurvoorstel automatisch geformatteerd, gevalideerd en gepland als comment op de PR. Pas na code review, merge naar `main` en een verplichte Environment-goedkeuring rolt de pipeline de wijziging met kortstondige OIDC-credentials uit.

## Kernonderdelen en opties

| Onderdeel | GitHub Actions-instelling | Beveiligings- en beheerdoel |
| --- | --- | --- |
| Trigger-scheiding | `pull_request` vs. `push` op `main` | PR's draaien uitsluitend read-only `plan`; `apply` draait nooit vanaf feature-branches |
| OIDC-authenticatie | `permissions: id-token: write` | Geen langlevende cloud-secrets opslaan in GitHub Secrets |
| Concurrency-slot | `concurrency: { group: tf-prod, cancel-in-progress: false }` | Voorkomt gelijktijdige runs op dezelfde state zonder een lopende `apply` af te breken |
| PR-feedback | `actions/github-script@v7` | Plaatst de samengevatte `terraform plan`-uitvoer direct in de Pull Request |
| Productiepoort | `environment: production` | Vereist expliciete handmatige goedkeuring door aangewezen reviewers vóór `apply` |

## Stappenplan en voorbeeldscript

Sla de workflow op als `.github/workflows/terraform.yml`. Zorg dat je in GitHub onder **Settings > Environments** een omgeving `production` hebt aangemaakt met minstens één vereiste reviewer en een branch-restrictie op `main`.

```yaml
# .github/workflows/terraform.yml
name: Terraform Plan & Apply

on:
  pull_request:
    branches: [main]
    paths: ["infra/**"]
  push:
    branches: [main]
    paths: ["infra/**"]

permissions:
  contents: read
  pull-requests: write
  id-token: write

concurrency:
  group: terraform-prod-state
  cancel-in-progress: false

defaults:
  run:
    working-directory: infra

jobs:
  plan:
    name: Terraform Validate & Plan
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Authenticeren bij AWS via OIDC
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.AWS_TERRAFORM_ROLE_ARN }}
          aws-region: eu-west-1

      - name: Installeer Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.9.8

      - name: Controleer opmaak
        id: fmt
        run: terraform fmt -check -recursive

      - name: Initialiseer backend
        id: init
        run: terraform init -input=false

      - name: Valideer configuratie
        id: validate
        run: terraform validate -no-color

      - name: Genereer Terraform Plan
        id: plan
        run: terraform plan -no-color -input=false -out=tfplan
        continue-on-error: true

      - name: Plaats plan als PR-comment
        if: github.event_name == 'pull_request'
        uses: actions/github-script@v7
        env:
          PLAN_OUT: ${{ steps.plan.outputs.stdout }}
        with:
          script: |
            const body = [
              `#### Terraform Format: \`${{ steps.fmt.outcome }}\``,
              `#### Terraform Validate: \`${{ steps.validate.outcome }}\``,
              `#### Terraform Plan: \`${{ steps.plan.outcome }}\``,
              '<details><summary>Toon Plan</summary>\n\n```hcl',
              process.env.PLAN_OUT.slice(0, 60000),
              '```\n</details>'
            ].join('\n');
            await github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body
            });

      - name: Stop bij mislukt plan
        if: steps.plan.outcome == 'failure'
        run: exit 1

  apply:
    name: Terraform Apply (Production)
    needs: plan
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest
    environment: production
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Authenticeren bij AWS via OIDC
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.AWS_TERRAFORM_ROLE_ARN }}
          aws-region: eu-west-1

      - name: Installeer Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.9.8

      - name: Initialiseer en pas toe
        run: |
          terraform init -input=false
          terraform apply -auto-approve -input=false
```

## Voorbeeld

```text output
#### Terraform Format: `success`
#### Terraform Validate: `success`
#### Terraform Plan: `success`
<details><summary>Toon Plan</summary>

Plan: 2 to add, 1 to change, 0 to destroy.
</details>
```

## Veelvoorkomende fouten

- **`cancel-in-progress: true` gebruiken bij `apply`-jobs**: Het tussentijds afbreken van een lopende `terraform apply` laat een vergrendelde state (`LockID`) en half-aangemaakte resources achter. Zet `cancel-in-progress: false` altijd uit voor Terraform-workflows.
- **Onveilige `pull_request_target`-trigger gebruiken**: `pull_request_target` draait met schrijfrechten en secrets op code uit forks. Gebruik standaard `pull_request` en voer nooit `apply` uit op een PR.
- **Te lange PR-comment breekt GitHub API**: GitHub-comments hebben een limiet van 65.536 tekens. Kort de uitvoer in met `.slice(0, 60000)` of upload het volledige plan als workflow-artifact.

## Controle achteraf

Open een test-PR met een kleine tag-wijziging in `infra/` en controleer de status checks, de gegenereerde PR-comment en het goedkeuringsverzoek in GitHub Actions.

```bash safe
gh pr checks --watch
gh run list --workflow=terraform.yml --limit 5
```
