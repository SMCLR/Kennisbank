---
id: azure-networking-vnet-nsg-peering
title: Azure Virtual Network, subnetten, NSG en VNet Peering configureren
category: windows-server
subcategory: cloud-hybride
description: Opzetten van geïsoleerde Azure Virtual Networks met gesegmenteerde subnetten, Network Security Groups en bidirectionele VNet Peering via Azure PowerShell.
kind: procedure
platform: Microsoft Azure
difficulty: gemiddeld
tech: [Microsoft Azure, Azure PowerShell, VNet, NSG]
tags: [azure, vnet, virtual network, subnet, nsg, network security group, vnet peering, firewall, hub-spoke, cidr, netwerksegmentatie, az.network]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [azure-basisbegrippen-resourcegroepen-vm, azure-rbac-management-groups-locks, windows-server-arc-hybride-beheer-concept, dns-server-zones-records]
status: official
errorcodes: []
source: Microsoft Azure Virtual Network Documentation | https://learn.microsoft.com/en-us/azure/virtual-network/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een **Azure Virtual Network (VNet)** vormt de logische netwerkgrens voor cloudresources zoals virtuele machines en private endpoints. Je gebruikt dit stappenplan om IP-adresruimtes (CIDR) te verdelen in subnetten, verkeer te filteren met **Network Security Groups (NSG)** en meerdere VNets op lage latentie te koppelen via **VNet Peering** (bijvoorbeeld in een hub-and-spoke-architectuur).

## Netwerkcomponenten en kenmerken

| Component | Functie in Azure | Belangrijk aandachtspunt |
| :--- | :--- | :--- |
| **Virtual Network (VNet)** | Geïsoleerde IPv4/IPv6-adresruimte binnen één Azure-regio | Adresruimtes mogen niet overlappen met on-premises of gekoppelde VNets |
| **Subnet** | Segment binnen een VNet voor specifieke workloads (web, app, data) | Azure reserveert standaard 5 IP-adressen per subnet (eerste 4 en laatste 1) |
| **Network Security Group (NSG)** | Stateful laag-3/laag-4 pakketfilter op subnet- of NIC-niveau | Regels worden verwerkt op prioriteit (`100` tot `4096`, laagste getal wint) |
| **Service Tags** | Voorgedefinieerde IP-groepen van Microsoft-diensten (bijv. `Storage`, `VirtualNetwork`) | Voorkomt handmatig onderhoud van wisselende publieke Microsoft-IP's |
| **VNet Peering** | Directe routering tussen twee VNets over de Microsoft-backbone | Niet-transitief; vereist aanmaak van een koppeling in **beide** richtingen |

> [!VERIFIEER] Controleer vóór uitrol met de nieuwste `Az.Network`-module of aanvullende opties zoals `Azure Virtual Network Manager` of `GatewayTransit` vereist zijn voor hybride VPN/ExpressRoute-omgevingen.

## Configuratie met Azure PowerShell

Onderstaande commando's maken een hub- en spoke-netwerk aan in `westeurope`, koppelen een NSG met HTTPS- en RDP-filtering aan het spoke-subnet en activeren wederzijdse VNet Peering.

```powershell change admin
$rg = "rg-contoso-net-prd"
$loc = "westeurope"
New-AzResourceGroup -Name $rg -Location $loc

# 1. NSG-regels en NSG aanmaken voor het spoke-subnet
$ruleRdp = New-AzNetworkSecurityRuleConfig -Name "Allow-Mgmt-RDP" -Protocol Tcp `
    -Direction Inbound -Priority 110 -SourceAddressPrefix "10.10.0.0/16" `
    -SourcePortRange * -DestinationAddressPrefix * -DestinationPortRange 3389 -Access Allow

$ruleHttps = New-AzNetworkSecurityRuleConfig -Name "Allow-HTTPS-In" -Protocol Tcp `
    -Direction Inbound -Priority 120 -SourceAddressPrefix Internet `
    -SourcePortRange * -DestinationAddressPrefix * -DestinationPortRange 443 -Access Allow

$nsgSpoke = New-AzNetworkSecurityGroup -Name "nsg-spoke-app" -ResourceGroupName $rg `
    -Location $loc -SecurityRules $ruleRdp, $ruleHttps

# 2. Hub-VNet (10.10.0.0/16) en Spoke-VNet (10.20.0.0/16) aanmaken
$subHub = New-AzVirtualNetworkSubnetConfig -Name "snet-mgmt" -AddressPrefix "10.10.1.0/24"
$vnetHub = New-AzVirtualNetwork -Name "vnet-hub-weu" -ResourceGroupName $rg `
    -Location $loc -AddressPrefix "10.10.0.0/16" -Subnet $subHub

$subApp = New-AzVirtualNetworkSubnetConfig -Name "snet-app" -AddressPrefix "10.20.10.0/24" `
    -NetworkSecurityGroup $nsgSpoke
$vnetSpoke = New-AzVirtualNetwork -Name "vnet-spoke-app-weu" -ResourceGroupName $rg `
    -Location $loc -AddressPrefix "10.20.0.0/16" -Subnet $subApp

# 3. Bidirectionele VNet Peering instellen
Add-AzVirtualNetworkPeering -Name "peer-hub-to-spoke" -VirtualNetwork $vnetHub `
    -RemoteVirtualNetworkId $vnetSpoke.Id -AllowForwardedTraffic
Add-AzVirtualNetworkPeering -Name "peer-spoke-to-hub" -VirtualNetwork $vnetSpoke `
    -RemoteVirtualNetworkId $vnetHub.Id -AllowForwardedTraffic
```

## Voorbeeld

In de omgeving van `contoso.local` draait beheerserver `SRV-01` (`10.10.1.4`) in `vnet-hub-weu` en applicatieserver `SRV-APP-01` (`10.20.10.5`) in `vnet-spoke-app-weu`. Na het leggen van beide peerings controleer je de koppelingsstatus en effectieve routes:

```powershell safe
Get-AzVirtualNetworkPeering -ResourceGroupName "rg-contoso-net-prd" -VirtualNetworkName "vnet-hub-weu" |
    Select-Object Name, PeeringState, PeeringSyncLevel, AllowForwardedTraffic
```

```text output
Name              PeeringState PeeringSyncLevel AllowForwardedTraffic
----              ------------ ---------------- ---------------------
peer-hub-to-spoke Connected    FullyInSync                       True
```

## Veelvoorkomende fouten

- **Overlappende CIDR-blokken**: als zowel on-premises als een VNet `192.168.1.0/24` gebruikt, weigert Azure het aanmaken van VNet Peering of een VPN-koppeling.
- **Slechts één kant van de peering aanmaken**: de `PeeringState` blijft dan op `Initiated` staan en er loopt geen verkeer totdat ook het externe VNet terugkoppelt.
- **Dubbele NSG op zowel subnet als NIC**: verkeer moet door **beide** NSG's worden toegestaan (inbound eerst subnet, dan NIC; outbound eerst NIC, dan subnet), wat foutopsporing onnodig complex maakt.
- **Vergeten dat VNet Peering niet-transitief is**: `Spoke-A` kan niet automatisch met `Spoke-B` praten via `Hub`, tenzij je een Azure Firewall/NVA met User Defined Routes (UDR) in de hub plaatst.

## Controle achteraf

Controleer de effectieve beveiligingsregels en routetabel op de netwerkinterface van `SRV-APP-01` (`nic-srv-app-01`) om zeker te weten dat zowel NSG als peering actief zijn:

```powershell safe
Get-AzEffectiveRouteTable -NetworkInterfaceName "nic-srv-app-01" -ResourceGroupName "rg-contoso-net-prd" |
    Format-Table State, Source, AddressPrefix, NextHopType -AutoSize
Get-AzEffectiveNetworkSecurityGroup -NetworkInterfaceName "nic-srv-app-01" -ResourceGroupName "rg-contoso-net-prd"
```
---
id: azure-rbac-management-groups-locks
title: Azure Governance met Management Groups, RBAC en Resource Locks
category: windows-server
subcategory: cloud-hybride
description: Inrichten van rechtenovererving, least-privilege roltoewijzingen (RBAC) en verwijderbeveiliging via Resource Locks in Microsoft Azure.
kind: procedure
platform: Microsoft Azure
difficulty: gemiddeld
tech: [Microsoft Azure, Azure RBAC, Entra ID, Azure PowerShell]
tags: [azure, rbac, role-based access control, management groups, resource locks, cannotdelete, readonly, governance, least privilege, scope, overerving, entra id]
wp: [B1-K1-W2, B1-K3-W1, P2-K1-W2]
related: [entra-id-gebruikers-groepen-graph, azure-basisbegrippen-resourcegroepen-vm, azure-networking-vnet-nsg-peering, azure-backup-recovery-services-vault]
status: official
errorcodes: []
source: Microsoft Azure Governance and RBAC Documentation | https://learn.microsoft.com/en-us/azure/role-based-access-control/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In zakelijke Azure-omgevingen voorkom je wildgroei en ongeautoriseerde wijzigingen door een strakke hiërarchie aan te brengen. Met **Management Groups** groepeer je meerdere abonnementen, met **Role-Based Access Control (Azure RBAC)** ken je rechten toe volgens het *least privilege*-principe en met **Resource Locks** voorkom je dat kritieke productiecomponenten per ongeluk worden verwijderd of aangepast.

## Scope-hiërarchie, rollen en locks

Rechten en locks erven altijd van boven naar beneden door over vier niveaus: `Management Group` → `Subscription` → `Resource Group` → `Resource`.

| Onderdeel | Type / Voorbeeld | Werking in de praktijk |
| :--- | :--- | :--- |
| **Owner** | Ingebouwde RBAC-rol | Volledige toegang tot resources inclusief het uitdelen van rechten en beheren van locks |
| **Contributor** | Ingebouwde RBAC-rol | Kan resources aanmaken, wijzigen en verwijderen, maar **geen** RBAC-rechten toewijzen |
| **Reader** | Ingebouwde RBAC-rol | Alleen-lezen weergave van configuratie en eigenschappen zonder wijzigingsrechten |
| **Taakspecifieke rol** | Bijv. `Virtual Machine Contributor` | Beperkt beheer tot één resourcetype zonder toegang tot VNet- of opslaginstellingen |
| **CanNotDelete Lock** | Resource Lock (`Delete`) | Gebruikers mogen resources lezen en aanpassen, maar **niet** verwijderen |
| **ReadOnly Lock** | Resource Lock (`ReadOnly`) | Blokkeert zowel verwijderen als elke configuratiewijziging (ook voor Owners!) |

> [!VERIFIEER] Voor het aanmaken van Management Groups onder de `Tenant Root Group` heeft een beheerder mogelijk eerst *Access management for Azure resources* (rol `User Access Administrator`) nodig in Microsoft Entra ID.

## Uitrol via Azure PowerShell

Wijs rechten altijd toe aan **Entra ID-beveiligingsgroepen** in plaats van individuele gebruikersaccounts, en plaats een `CanNotDelete`-lock op productieresourcegroepen.

```powershell change admin
# 1. Management Group aanmaken voor productie-abonnementen
New-AzManagementGroup -GroupId "mg-contoso-prod" -DisplayName "Contoso Productie"

# 2. Entra ID-groep ophalen en VM Contributor toewijzen op Resource Group-scope
$rgScope = (Get-AzResourceGroup -Name "rg-contoso-srv-prd").ResourceId
$adGroup = Get-AzADGroup -DisplayName "GRP-AZ-Serverbeheer"

New-AzRoleAssignment -ObjectId $adGroup.Id `
    -RoleDefinitionName "Virtual Machine Contributor" `
    -Scope $rgScope

# 3. Verwijderbeveiliging (CanNotDelete) op de hele Resource Group zetten
New-AzResourceLock -LockName "lck-prd-no-delete" `
    -LockLevel CanNotDelete `
    -LockNotes "Bescherming productieservers contoso.local tegen per ongeluk verwijderen" `
    -ResourceGroupName "rg-contoso-srv-prd" -Force
```

## Voorbeeld

Beheerder Jan zit in `GRP-AZ-Serverbeheer` en beheert `SRV-01` in `rg-contoso-srv-prd`. Hij mag `SRV-01` herstarten, maar wanneer iemand met verwijderrechten probeert de VM of schijf weg te gooien, grijpt de lock direct in. Je kunt actieve roltoewijzingen en locks als volgt opvragen:

```powershell safe
Get-AzRoleAssignment -ResourceGroupName "rg-contoso-srv-prd" |
    Where-Object { $_.DisplayName -like "GRP-AZ-*" } |
    Select-Object DisplayName, RoleDefinitionName, Scope
Get-AzResourceLock -ResourceGroupName "rg-contoso-srv-prd" |
    Select-Object Name, @{N="Level";E={$_.Properties.level}}, ResourceGroupName
```

```text output
DisplayName         RoleDefinitionName          Scope
-----------         ------------------          -----
GRP-AZ-Serverbeheer Virtual Machine Contributor /subscriptions/00000000-1111-2222-3333-444444444444/resourceGroups/rg-contoso-srv-prd

Name              Level        ResourceGroupName
----              -----        -----------------
lck-prd-no-delete CanNotDelete rg-contoso-srv-prd
```

## Veelvoorkomende fouten

- **`ReadOnly`-lock op een resourcegroep met actieve VM's of Storage Accounts**: VM's kunnen niet meer starten of stoppen omdat dit intern een `POST`-actie op de compute-provider triggert, en applicaties die keys opvragen via `listKeys` lopen vast.
- **Direct `Owner` uitdelen op abonnementsniveau**: hiermee omzeil je functiescheiding en kan een beheerder eigenmachtig RBAC-regels en Resource Locks verwijderen.
- **Individuele gebruikers koppelen in plaats van groepen**: bij uitdiensttreding of functiewissel blijven losse `RoleAssignments` achter als *Unknown identity* in de RBAC-tabel.
- **Verwarren van Entra ID-rollen met Azure RBAC-rollen**: een `Global Administrator` in Entra ID ziet standaard niet automatisch alle Azure-abonnementen zonder elevatie.

## Controle achteraf

Controleer op de productiegroep wie wél rechten heeft om locks of rechten aan te passen (`Owner` of `User Access Administrator`) en valideer dat het lock-niveau exact op `CanNotDelete` staat:

```powershell safe
Get-AzRoleAssignment -ResourceGroupName "rg-contoso-srv-prd" |
    Where-Object { $_.RoleDefinitionName -in @("Owner", "User Access Administrator") } |
    Format-Table DisplayName, SignInName, RoleDefinitionName, Scope -AutoSize
```
---
id: azure-backup-recovery-services-vault
title: Azure Backup en Recovery Services Vault inrichten en testen
category: windows-server
subcategory: cloud-hybride
description: Configureren van een Recovery Services Vault met opslagredundantie, retentiebeleid en herstelprocedures voor Azure VM's en hybride Windows Servers.
kind: procedure
platform: Microsoft Azure / Windows Server 2022/2025
difficulty: gemiddeld
tech: [Microsoft Azure, Azure Backup, Recovery Services Vault, Azure PowerShell]
tags: [azure backup, recovery services vault, rsv, lrs, grs, zrs, mars agent, snapshot, retentie, restore, soft delete, disaster recovery, bcdr]
wp: [B1-K2-W1, B1-K3-W1, P2-K2-W1]
related: [windows-server-backup-wbadmin, azure-basisbegrippen-resourcegroepen-vm, azure-rbac-management-groups-locks, windows-server-arc-hybride-beheer-concept]
status: official
errorcodes: []
source: Microsoft Azure Backup Documentation | https://learn.microsoft.com/en-us/azure/backup/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Azure Backup** en een **Recovery Services Vault (RSV)** stel je zowel native Azure Virtual Machines als on-premises Windows Servers veilig in de cloud, losgekoppeld van het lokale productienetwerk. Dit beschermt tegen hardwarefalen, beheerfouten en ransomware dankzij ingebouwde **Soft Delete** en optionele onveranderbare kluizen (*Immutable Vaults*).

## Kluisopties en back-upmethoden

| Eigenschap / Methode | Beschrijving | Toepassing |
| :--- | :--- | :--- |
| **LRS** (*Locally Redundant*) | 3 kopieën binnen één datacenter in de primaire regio | Laagste kosten; geschikt voor niet-kritieke test/dev-workloads |
| **ZRS** (*Zone-Redundant*) | Synchrone spreiding over 3 Availability Zones in dezelfde regio | Bescherming tegen uitval van een volledig datacenter binnen de regio |
| **GRS** (*Geo-Redundant*) | Replicatie naar een gekoppelde secundaire regio (bijv. West → North Europe) | Standaardkeuze voor productie en *Cross-Region Restore* |
| **Azure VM Backup** | Agentless extensie maakt applicatieconsistente VSS-snapshots en kopieert naar de kluis | Volledige Azure-VM's, losse schijven of individuele bestanden (*File Recovery*) |
| **MARS-agent** | *Microsoft Azure Recovery Services*-agent geïnstalleerd op Windows Server | Bestanden, mappen en *System State* van on-premises servers (zoals `SRV-01`) |

> [!VERIFIEER] De opslagredundantie (`LRS`, `ZRS`, `GRS`) van een Recovery Services Vault kan **niet** meer vrij worden gewijzigd zodra het eerste back-upitem in de kluis is geregistreerd. Stel deze direct na aanmaak van de kluis in!

## Vault en VM-back-up inrichten via PowerShell

Onderstaande stappen maken een kluis aan met Geo-Redundant opslag, controleren Soft Delete en koppelen een Azure VM (`vm-srv-01`) aan het standaard dagelijkse back-upbeleid.

```powershell change admin
$rg = "rg-contoso-bkp-prd"
$loc = "westeurope"
New-AzResourceGroup -Name $rg -Location $loc

# 1. Recovery Services Vault aanmaken en direct op GeoRedundant zetten
$vault = New-AzRecoveryServicesVault -Name "rsv-contoso-weu-01" `
    -ResourceGroupName $rg -Location $loc
Set-AzRecoveryServicesBackupProperty -Vault $vault -BackupStorageRedundancy GeoRedundant

# 2. Kluiscontext instellen en Soft Delete verifiëren/inschakelen
Set-AzRecoveryServicesVaultContext -Vault $vault
Set-AzRecoveryServicesVaultProperty -VaultId $vault.ID -SoftDeleteFeatureState Enable

# 3. Standaardbeleid ophalen en back-up inschakelen voor Azure VM in productiegroep
$pol = Get-AzRecoveryServicesBackupProtectionPolicy -Name "DefaultPolicy" -VaultId $vault.ID
Enable-AzRecoveryServicesBackupProtection -ResourceGroupName "rg-contoso-srv-prd" `
    -Name "vm-srv-01" -Policy $pol -VaultId $vault.ID

# 4. Direct een eerste ad-hoc back-up starten (retentie 30 dagen)
$container = Get-AzRecoveryServicesBackupContainer -ContainerType AzureVM `
    -FriendlyName "vm-srv-01" -VaultId $vault.ID
$item = Get-AzRecoveryServicesBackupItem -Container $container `
    -WorkloadType AzureVM -VaultId $vault.ID
Backup-AzRecoveryServicesBackupItem -Item $item -VaultId $vault.ID `
    -ExpiryDateTimeUTC (Get-Date).ToUniversalTime().AddDays(30)
```

## Voorbeeld

Voor server `vm-srv-01` (`10.20.10.5`, lid van `contoso.local`) controleert de beheerder of de eerste back-uptaak geslaagd is en er een geldig herstelpunt klaarstaat:

```powershell safe
$vault = Get-AzRecoveryServicesVault -Name "rsv-contoso-weu-01" -ResourceGroupName "rg-contoso-bkp-prd"
Get-AzRecoveryServicesBackupJob -VaultId $vault.ID -From (Get-Date).AddHours(-24) |
    Select-Object WorkloadName, Operation, Status, Duration
```

```text output
WorkloadName Operation      Status    Duration
------------ ---------      ------    --------
vm-srv-01    ConfigureBackup Completed 00:00:41
vm-srv-01    Backup          Completed 00:14:22
```

## Veelvoorkomende fouten

- **Opslagredundantie vergeten aan te passen vóór registratie**: Azure zet nieuwe kluizen standaard op `GeoRedundant` (hogere GB-prijs) of een gekozen standaard; achteraf terugschakelen naar `LocallyRedundant` vereist een nieuwe kluis en herregistratie.
- **VM en Recovery Services Vault in verschillende Azure-regio's plaatsen**: voor native Azure VM Backup moet de kluis in exact dezelfde regio staan als de te beschermen VM (`westeurope` bij `westeurope`).
- **MARS-agent vergeten van wachtwoordzin (*Passphrase*) te voorzien in een wachtwoordkluis**: zonder de bij installatie gegenereerde passphrase zijn versleutelde on-premises back-ups van `SRV-01` bij een calamiteit onleesbaar.
- **Geen periodieke test-restore uitvoeren**: een status `Completed` garandeert geen werkende applicatie; test herstel door periodiek naar een geïsoleerd test-subnet te restoren.

## Controle achteraf

Vraag de beschikbare herstelpunten (*Recovery Points*) van de afgelopen 7 dagen op en controleer of applicatieconsistentie (`AppConsistent`) is bereikt:

```powershell safe
$vault = Get-AzRecoveryServicesVault -Name "rsv-contoso-weu-01" -ResourceGroupName "rg-contoso-bkp-prd"
$container = Get-AzRecoveryServicesBackupContainer -ContainerType AzureVM -FriendlyName "vm-srv-01" -VaultId $vault.ID
$item = Get-AzRecoveryServicesBackupItem -Container $container -WorkloadType AzureVM -VaultId $vault.ID
Get-AzRecoveryServicesBackupRecoveryPoint -Item $item -StartDate (Get-Date).AddDays(-7) -EndDate (Get-Date) -VaultId $vault.ID |
    Select-Object RecoveryPointTime, RecoveryPointType, RecoveryPointId
```
---
id: windows-server-arc-hybride-beheer-concept
title: Hybride serverbeheer met Azure Arc-enabled Servers
category: windows-server
subcategory: cloud-hybride
description: Architectuur, werking en onboarding van on-premises Windows Servers naar Azure Resource Manager via de Azure Connected Machine Agent (azcmagent).
kind: concept
platform: Windows Server 2022/2025 / Microsoft Azure
difficulty: gemiddeld
tech: [Azure Arc, Windows Server, PowerShell, Azure Update Manager]
tags: [azure arc, hybride cloud, azcmagent, connected machine agent, update manager, azure policy, log analytics, ama, on-premises, windows server, governance]
wp: [B1-K1-W1, P2-K1-W1, P2-K2-W1]
related: [azure-basisbegrippen-resourcegroepen-vm, azure-rbac-management-groups-locks, wsus-installeren-configureren, azure-backup-recovery-services-vault]
status: official
errorcodes: []
source: Azure Arc-enabled Servers Documentation | https://learn.microsoft.com/en-us/azure/azure-arc/servers/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke server kan of mag direct naar de public cloud verhuizen (bijvoorbeeld vanwege lokale hardwarekoppelingen, latentie of datasoevereiniteit). Met **Azure Arc-enabled servers** projecteer je fysieke en virtuele Windows- en Linux-servers die on-premises (Hyper-V, VMware) of in een andere cloud draaien als volwaardige resources in **Azure Resource Manager (ARM)**. Hierdoor beheer je tags, RBAC, updates en monitoring vanuit één centraal controlepaneel.

## Architectuur en mogelijkheden

Zodra de **Azure Connected Machine Agent** op een lokale server draait, krijgt de machine een eigen **Managed Identity** in Entra ID en een Azure Resource-ID (`Microsoft.HybridCompute/machines`). Alle communicatie verloopt uitsluitend **uitgaand over HTTPS (TCP 443)**; er hoeven geen inkomende firewallpoorten naar het bedrijfsnetwerk geopend te worden.

| Onderdeel / Dienst | Functie voor de on-premises server | Licentie-indicatie |
| :--- | :--- | :--- |
| **Connected Machine Agent (`azcmagent`)** | Onderhoudt heartbeat (elke 5 min), identiteit en extensiebeheer via HTTPS/443 | Gratis basisregistratie, tags, RBAC en inventarisatie |
| **Azure Monitor Agent (AMA)** | Stuurt Windows Event Logs en prestatiegegevens door naar een Log Analytics Workspace | Verbruikskosten op basis van data-ingestie (GB/dag) |
| **Azure Update Manager** | Centraal patchen en onderhoudsvensters plannen als cloudalternatief voor WSUS | Aanvullende kosten per Arc-server (tenzij gedekt door Software Assurance / Pay-as-you-go) |
| **Machine Configuration** | Controleert en handhaaft OS-instellingen via Azure Policy en PowerShell DSC | Aanvullende kosten bij actief afdwingen (audit/remediate) buiten basisbeleid |
| **Windows Admin Center in Azure** | Beheer van rollen, services, register en PowerShell rechtstreeks vanuit het Azure-portaal | Onderdeel van hybride beheer (vereist specifieke Arc-extensie en RBAC-rol) |

> [!VERIFIEER] Controleer de actuele Microsoft-licentievoorwaarden voor Windows Server 2022/2025 met *Software Assurance* of *Windows Server Pay-as-you-go via Azure Arc*: veel beheerdiensten (zoals Azure Update Manager en Change Tracking) zijn bij actieve SA zonder meerprijs inbegrepen, maar los gefactureerd zonder SA.

## Onboarding van een Windows Server

Op de lokale server (bijvoorbeeld `SRV-01.contoso.local`) installeer je eerst de Connected Machine Agent en koppel je deze met een **Service Principal** (geschikt voor grootschalige uitrol) of interactieve apparaatlogin aan een specifieke resourcegroep.

```powershell change admin
# Uitvoeren als Administrator op de on-premises Windows Server (SRV-01)
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# 1. Installatiescript downloaden en Connected Machine Agent installeren
Invoke-WebRequest -Uri "https://aka.ms/AzureConnectedMachineAgent" -OutFile "$env:TEMP\install_windows_azcmagent.ps1"
& "$env:TEMP\install_windows_azcmagent.ps1"

# 2. Server onboarden naar Azure Arc met een onboarding Service Principal
$spAppId = "11111111-2222-3333-4444-555555555555"
$spSecret = Read-Host -Prompt "Voer Service Principal Secret in" -AsSecureString
$plainSecret = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($spSecret)
)

& "$env:ProgramW6432\AzureConnectedMachineAgent\azcmagent.exe" connect `
    --service-principal-id $spAppId `
    --service-principal-secret $plainSecret `
    --tenant-id "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" `
    --subscription-id "00000000-1111-2222-3333-444444444444" `
    --resource-group "rg-contoso-arc-prd" `
    --location "westeurope" `
    --tags "Omgeving=Productie,Locatie=Vestiging-Utrecht"
```

## Voorbeeld

Op fileserver `SRV-01` (`10.20.10.5` in `contoso.local`) vraagt de systeembeheerder lokaal de verbindingsstatus, hartslag en bijbehorende Azure-resourcegegevens op via `azcmagent show`:

```powershell safe
& "$env:ProgramW6432\AzureConnectedMachineAgent\azcmagent.exe" show
```

```text output
Resource Name                           : SRV-01
Resource Group Name                     : rg-contoso-arc-prd
Subscription ID                         : 00000000-1111-2222-3333-444444444444
Location                                : westeurope
Agent Status                            : Connected
Agent Last Heartbeat                    : 2026-12-01T22:10:14Z
Agent Version                           : 1.46.02815.1812
HTTPS Proxy                             : Not Configured
Service Status
  himds                                 : running
  gcad                                  : running
  extd                                  : running
```

## Veelvoorkomende fouten

- **Azure Arc installeren op een native Azure Virtual Machine**: een Azure-VM heeft al een eigen Azure VM Agent; het handmatig installeren van `azcmagent` veroorzaakt conflicten met Managed Identities en extensies.
- **SSL-inspectie (TLS-decryptie) op de bedrijfsproxy**: de agent gebruikt certificaatvalidatie naar `*.his.arc.azure.com` en `*.guestconfiguration.azure.com`; onderschepping door een firewall breekt de onboarding met TLS-fouten.
- **Te ruime rechten op de onboarding Service Principal**: geef de Service Principal uitsluitend de rol `Azure Connected Machine Onboarding` op de doel-resourcegroep, nooit `Contributor` op het hele abonnement (dit account kan geen bestaande servers verwijderen).
- **Klonen van een gouden VM-image ná `azcmagent connect`**: klonen dupliceert het unieke machine-ID en certificaat, waardoor meerdere servers elkaar in Azure overschrijven; installeer alleen het pakket in het image en draai `connect` pas na sysprep.

## Controle achteraf

Test op `SRV-01` of alle vereiste Microsoft-eindpunten bereikbaar zijn over TCP 443 en controleer in Azure of de machine de status `Connected` heeft:

```powershell safe
& "$env:ProgramW6432\AzureConnectedMachineAgent\azcmagent.exe" check --location "westeurope"
```
