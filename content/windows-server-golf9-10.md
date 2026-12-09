---
id: wsrv-azure-arc-update-manager-patching
title: Azure Update Manager inrichten voor geautomatiseerd patchen van on-premises Windows Servers
category: windows-server
subcategory: Azure Hybride & Arc
description: Richt Azure Update Manager in om Windows-updates op on-premises servers met Azure Arc centraal te beoordelen en volgens schema te installeren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Azure Arc, Azure Update Manager]
tags: [azure arc, update manager, patching, maintenance configuration, windows update, hybride beheer, powershell, automatisering]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-arc-hybride-beheer-concept, wsrv-azure-arc-extended-security-updates, windows-server-azure-monitor-log-analytics-agent]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

On-premises Windows Servers vormen samen met Azure VM's vaak een hybride omgeving waarin handmatig patchen foutgevoelig en tijdrovend is. Met Azure Update Manager beheer je beveiligingsupdates en cumulatieve updates vanuit één centraal controlepaneel voor zowel Azure VM's als on-premises servers die zijn gekoppeld via Azure Arc.

In tegenstelling tot het verouderde Azure Automation Update Management vereist Azure Update Manager geen Log Analytics-workspace of Hybrid Runbook Worker meer. De Azure Connected Machine Agent (`himds`) installeert automatisch de Windows-patch-extensie op de server, voert periodieke beoordelingen uit en past onderhoudsconfiguraties (`Maintenance Configurations`) toe binnen het gekozen onderhoudsvenster.

| Onderdeel | Functie | Configuratieplek | Herstartoptie / Scope |
| --- | --- | --- | --- |
| `Azure Connected Machine Agent` | Koppelt on-premises server aan Azure Arc | Lokaal op Windows Server (`himds`) | Vereist uitgaande HTTPS (443) |
| `Periodic Assessment` | Dagelijkse controle op ontbrekende updates | Arc-servereigenschap in Azure | Geen herstart, alleen rapportage |
| `Maintenance Configuration` | Definieert tijdschema, classificaties en herstartbeleid | Azure (`Az.Maintenance`) | `IfRequired`, `Never`, `Always` |
| `Configuration Assignment` | Koppelt onderhoudsschema aan Arc-servers of resourcegroepen | Azure (`Az.Maintenance`) | Scope: `InGuestPatch` |

## Stappenplan

Controleer eerst op de on-premises Windows Server of de Azure Arc-agent verbonden is en of de Windows Update-service beschikbaar is.

```powershell safe
azcmagent show
Get-Service -Name "himds", "wuauserv" | Select-Object Name, Status, StartType
```

Maak op een beheerwerkstation verbinding met Azure en controleer de status van de Arc-server in de juiste resourcegroep.

```powershell safe
Connect-AzAccount
Get-AzConnectedMachine -ResourceGroupName "RG-Hybride-Prod" |
    Select-Object Name, Location, Status, OSName, AgentVersion
```

Maak vervolgens een onderhoudsconfiguratie aan met de module `Az.Maintenance` voor maandelijkse beveiligings- en kritieke updates op de derde zondag van de maand om 02:00 uur.

```powershell change admin
$rg = "RG-Hybride-Prod"
$locatie = "westeurope"

$maintConfig = New-AzMaintenanceConfiguration `
    -ResourceGroupName $rg `
    -Name "MC-WinSrv-Prod-Maandelijks" `
    -Location $locatie `
    -MaintenanceScope "InGuestPatch" `
    -StartDateTime "2026-12-20 02:00" `
    -Duration "03:00" `
    -TimeZone "W. Europe Standard Time" `
    -RecurEvery "1Month Third Sunday" `
    -InstallPatchRebootSetting "IfRequired" `
    -WindowParameterClassificationToInclude @("Critical", "Security") `
    -ExtensionProperty @{ InGuestPatchMode = "User" }
```

Koppel de aangemaakte onderhoudsconfiguratie aan de on-premises Arc-server zodat de geplande patchcyclus actief wordt.

```powershell change admin
$arcMachine = Get-AzConnectedMachine -ResourceGroupName $rg -Name "SRV-APP01"

New-AzConfigurationAssignment `
    -ResourceGroupName $rg `
    -Location $arcMachine.Location `
    -ConfigurationAssignmentName "Assign-MC-SRV-APP01" `
    -MaintenanceConfigurationId $maintConfig.Id `
    -ResourceName $arcMachine.Name `
    -ResourceType "machines" `
    -ProviderName "Microsoft.HybridCompute"
```

## Voorbeeld

Onderstaande uitvoer toont de controle van de lokale Arc-agent op testserver `SRV-APP01.contoso.local` en de bevestiging van de aangemaakte onderhoudstoewijzing.

```text output
PS C:\> azcmagent show
Resource Name                           : SRV-APP01
Resource Group Name                     : RG-Hybride-Prod
Location                                : westeurope
Agent Status                            : Connected
Agent Version                           : 1.46.02815.1820
Last Heartbeat                          : 2026-12-09T15:42:10Z

PS C:\> Get-AzConfigurationAssignment -ResourceGroupName "RG-Hybride-Prod" -ResourceName "SRV-APP01" -ResourceType "machines" -ProviderName "Microsoft.HybridCompute" | Format-List Name, MaintenanceConfigurationId

Name                       : Assign-MC-SRV-APP01
MaintenanceConfigurationId : /subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/RG-Hybride-Prod/providers/Microsoft.Maintenance/maintenanceConfigurations/MC-WinSrv-Prod-Maandelijks
```

## Veelvoorkomende fouten

- **Conflicterende GPO voor Windows Update:** Wanneer een lokale of domein-GPO automatische updates op een eigen schema installeert (`Configure Automatic Updates`), botsen patchmomenten met Azure Update Manager. Zet de GPO op alleen melding of laat Azure Update Manager leidend zijn.
- **Geblokkeerde uitgaande eindpunten naar Microsoft Update:** Als de server achter een proxy of firewall staat zonder toegang tot `*.update.microsoft.com` of WSUS, mislukt de patchbeoordeling met time-outs. Configureer een WSUS-server of sta de vereiste URL's via de proxy toe.
- **Te kort onderhoudsvenster:** Een venster korter dan 2 uur is voor cumulatieve Windows Server-updates en herstarts vaak onvoldoende, waardoor updates de status `Incomplete` krijgen. Houd minimaal 3 uur aan.
- **Arc-agent offline of verouderd:** Als `himds` gestopt is of de agent ouder is dan ondersteund, worden patchopdrachten niet ontvangen. Herstart de service en werk `azcmagent` regelmatig bij.

## Controle achteraf

Controleer in Azure of de onderhoudsconfiguratie correct gekoppeld is en verifieer op de server de recent geïnstalleerde updates.

```powershell safe
Get-AzMaintenanceConfiguration -ResourceGroupName "RG-Hybride-Prod" -Name "MC-WinSrv-Prod-Maandelijks" |
    Select-Object Name, MaintenanceScope, StartDateTime, Duration, RecurEvery

Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, Description, InstalledOn
```

Controleer in de uitvoer dat `MaintenanceScope` op `InGuestPatch` staat, het tijdvenster klopt met het onderhoudsplan en recente KB-nummers zonder fouten op de server zijn geregistreerd.
---
id: wsrv-azure-file-sync-cloud-tiering
title: Azure File Sync met Cloud Tiering configureren op een on-premises Windows File Server
category: windows-server
subcategory: Azure Hybride & Arc
description: Synchroniseer on-premises bestandsshares met Azure Files en bespaar lokale schijfruimte door Cloud Tiering in te schakelen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Azure Files, Azure File Sync]
tags: [azure file sync, cloud tiering, fileserver, storage sync, smb, azure files, powershell, hybride opslag]
wp: [B1-K2-W1, P2-K1-W1]
related: [azure-basisbegrippen-resourcegroepen-vm, azure-backup-recovery-services-vault, windows-server-azure-monitor-log-analytics-agent]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Azure File Sync verander je een on-premises Windows File Server in een snelle lokale cache voor een Azure Files-share. Gebruikers blijven lokaal over SMB werken met lage latentie, terwijl alle bestanden centraal worden gesynchroniseerd naar de cloud en beschikbaar zijn voor meerdere vestigingen of snel herstel bij serveruitval.

Wanneer je Cloud Tiering inschakelt, houdt de file server alleen frequent gebruikte bestanden lokaal op schijf en worden minder gebruikte bestanden automatisch vervangen door kleine NTFS-reparsepoints (stubs). Zodra een gebruiker een getierd bestand opent, haalt Azure File Sync het transparant en direct uit Azure Files terug.

| Begrip | Rol binnen Azure File Sync | Belangrijke instelling |
| --- | --- | --- |
| `Storage Sync Service` | Top-level Azure-resource voor registratie van servers | Regio moet overeenkomen met opslagaccount |
| `Sync Group` | Logische synchronisatietopologie voor één fileshare | Bevat 1 Cloud Endpoint en 1+ Server Endpoints |
| `Cloud Endpoint` | Koppeling naar de Azure Files-share | Ondersteunt Azure Backup-snapshots |
| `Server Endpoint` | Lokale NTFS-map op de Windows File Server | `VolumeFreeSpacePercent` en `TierFilesOlderThanDays` |

## Stappenplan

Controleer eerst op file server `SRV-FS01` dat het doelvolume NTFS is geformatteerd en dat de Azure File Sync-agent is geïnstalleerd.

```powershell safe
Get-Volume -DriveLetter D | Select-Object DriveLetter, FileSystem, Size, SizeRemaining
Get-Service -Name "FileSyncSvc" | Select-Object Name, Status, StartType
```

Maak vanuit een beheersessie met de module `Az.StorageSync` de Storage Sync Service, de Sync Group en het Cloud Endpoint aan.

```powershell change admin
$rg = "RG-Storage-Prod"
$locatie = "westeurope"
$syncService = "SSS-Contoso-WE"
$syncGroup = "SG-Afdelingsdata"
$storageAccount = Get-AzStorageAccount -ResourceGroupName $rg -Name "stcontosofiles01"

New-AzStorageSyncService -ResourceGroupName $rg -Location $locatie -Name $syncService
New-AzStorageSyncGroup -ResourceGroupName $rg -StorageSyncServiceName $syncService -Name $syncGroup

New-AzStorageSyncCloudEndpoint `
    -ResourceGroupName $rg `
    -StorageSyncServiceName $syncService `
    -SyncGroupName $syncGroup `
    -Name "CE-Afdelingsdata" `
    -StorageAccountResourceId $storageAccount.Id `
    -AzureFileShareName "afdelingsdata"
```

Registreer de Windows File Server (uitvoeren op `SRV-FS01` zelf) en maak daarna het Server Endpoint aan met Cloud Tiering ingesteld op 30% vrije schijfruimte en een datumbeleid van 14 dagen.

```powershell change admin
$regServer = Register-AzStorageSyncServer `
    -ResourceGroupName $rg `
    -StorageSyncServiceName $syncService

New-AzStorageSyncServerEndpoint `
    -ResourceGroupName $rg `
    -StorageSyncServiceName $syncService `
    -SyncGroupName $syncGroup `
    -Name "SE-SRV-FS01-Data" `
    -ServerResourceId $regServer.ResourceId `
    -ServerLocalPath "D:\Shares\Afdelingsdata" `
    -CloudTiering `
    -VolumeFreeSpacePercent 30 `
    -TierFilesOlderThanDays 14
```

## Voorbeeld

Onderstaande uitvoer toont de controle van het Server Endpoint en de lokale Cloud Tiering-status op testserver `SRV-FS01.contoso.local`.

```text output
PS C:\> Get-AzStorageSyncServerEndpoint -ResourceGroupName "RG-Storage-Prod" -StorageSyncServiceName "SSS-Contoso-WE" -SyncGroupName "SG-Afdelingsdata" | Select-Object ServerEndpointName, ServerLocalPath, CloudTiering, VolumeFreeSpacePercent, ProvisioningState

ServerEndpointName     : SE-SRV-FS01-Data
ServerLocalPath        : D:\Shares\Afdelingsdata
CloudTiering           : on
VolumeFreeSpacePercent : 30
ProvisioningState      : Succeeded

PS C:\> Get-Volume -DriveLetter D | Select-Object DriveLetter, FileSystem, @{N='VrijGB';E={[math]::Round($_.SizeRemaining/1GB,1)}}

DriveLetter FileSystem VrijGB
----------- ---------- ------
D           NTFS       164.8
```

## Veelvoorkomende fouten

- **Antivirus of back-upagent veroorzaakt massale recalls:** Traditionele back-up- of antivirusscans die volledige bestandsinhoud lezen, downloaden alle getierde bestanden opnieuw. Gebruik Azure File Sync-compatibele software die het `FILE_ATTRIBUTE_OFFLINE`-attribuut respecteert, en maak back-ups bij voorkeur via Azure Backup op de Azure Files-share.
- **Opslagaccount en Storage Sync Service in verschillende regio's:** Een Cloud Endpoint kan alleen worden gekoppeld als het opslagaccount in exact dezelfde Azure-regio staat als de Storage Sync Service.
- **Verkeerde keuze voor het volume (systeempartitie `C:`):** Cloud Tiering wordt niet ondersteund op het systeemvolume (`C:`). Plaats gesynchroniseerde shares altijd op een apart NTFS-datavolume zoals `D:`.
- **Onvoldoende vrije ruimte tijdens initiële synchronisatie:** Wanneer de vrije ruimte onder de ingestelde grens zit vóórdat bestanden naar de cloud zijn geüpload, kan tiering pas starten nadat de eerste upload succesvol is afgerond.

## Controle achteraf

Controleer op de file server de synchronisatiegezondheid en de eventlogs van Azure File Sync om te verifiëren dat upload, download en tiering foutloos verlopen.

```powershell safe
Get-AzStorageSyncServerEndpoint `
    -ResourceGroupName "RG-Storage-Prod" `
    -StorageSyncServiceName "SSS-Contoso-WE" `
    -SyncGroupName "SG-Afdelingsdata" |
    Select-Object ServerEndpointName, SyncStatus

Get-WinEvent -LogName "Microsoft-FileSync-Agent/Telemetry" -MaxEvents 5 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer in `SyncStatus` dat de gezondheid op `Healthy` staat en dat in het Telemetry-logboek geen foutmeldingen rondom upload- of tieringtaken voorkomen.
---
id: wsrv-azure-site-recovery-hyperv-dr
title: Azure Site Recovery (ASR) voor Hyper-V: replicatie, testfailover en herstelplan
category: windows-server
subcategory: Azure Hybride & Arc
description: Beveilig on-premises Hyper-V-VM's tegen calamiteiten door ze naar Azure te repliceren en herstelplannen veilig te testen met Azure Site Recovery.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Hyper-V, Azure Site Recovery]
tags: [azure site recovery, asr, hyper-v, disaster recovery, failover, testfailover, recovery services vault, replicatie]
wp: [B1-K2-W2, P2-K2-W2]
related: [azure-backup-recovery-services-vault, azure-networking-vnet-nsg-peering, wsrv-azure-vpn-gateway-site-to-site-rras]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Azure Site Recovery (ASR) biedt geautomatiseerde Disaster Recovery (DR) voor on-premises Hyper-V-hosts naar Azure. In plaats van een kostbare tweede rekencentrumlocatie te onderhouden, repliceert de Azure Site Recovery Provider op elke Hyper-V-host wijzigingen van virtuele schijven (VHD/VHDX) rechtstreeks naar een Azure-opslagaccount binnen een Recovery Services Vault.

Een betrouwbaar uitwijkplan valt of staat met regelmatig testen zonder verstoring van de productieomgeving. Met een ASR-testfailover start je gerepliceerde VM's op in een geïsoleerd Azure Virtual Network, controleer je de applicatiefunctionaliteit en ruim je de testomgeving daarna met één commando weer op.

| Component / Actie | Doel in ASR voor Hyper-V | Impact op productie |
| --- | --- | --- |
| `Azure Site Recovery Provider` | Agent op de Hyper-V-host die replicatie verzorgt | Geen (draait op achtergrond) |
| `Recovery Services Vault` | Centrale Azure-kluis voor beleid, status en jobs | Geen |
| `Test Failover` | Start kopie van VM's in geïsoleerd test-VNet | Geen onderbreking van productie |
| `Recovery Plan` | Groepeert VM's in opstartvolgorde (bijv. DC, SQL, App) | Geen tijdens definitie |

## Stappenplan

Controleer eerst op de on-premises Hyper-V-host `SRV-HV01` of Hyper-V en de geïnstalleerde ASR-agentservices (`dra` en `vmms`) actief zijn en welke VM's lokaal draaien.

```powershell safe
Get-Service -Name "vmms", "dra" | Select-Object Name, Status, StartType
Get-VM | Select-Object Name, State, Generation, ReplicationState
```

Selecteer op het beheerwerkstation de juiste Recovery Services Vault en vraag de gerepliceerde Hyper-V-items op via `Az.RecoveryServices`.

```powershell safe
$rg = "RG-DR-Prod"
$vault = Get-AzRecoveryServicesVault -ResourceGroupName $rg -Name "RSV-Contoso-DR"
Set-AzRecoveryServicesAsrVaultContext -Vault $vault

$fabric = Get-AzRecoveryServicesAsrFabric | Where-Object { $_.FabricSpecificDetails.InstanceType -eq "HyperVSite" }
$container = Get-AzRecoveryServicesAsrProtectionContainer -Fabric $fabric
$rpi = Get-AzRecoveryServicesAsrReplicationProtectedItem -ProtectionContainer $container
$rpi | Select-Object FriendlyName, ProtectionState, ReplicationHealth
```

Start een niet-verstorende testfailover voor een gerepliceerde VM (`SRV-APP01`) in een geïsoleerd Azure test-VNet om de herstelbaarheid te valideren.

```powershell change admin
$doelItem = $rpi | Where-Object { $_.FriendlyName -eq "SRV-APP01" }
$testVNet = Get-AzVirtualNetwork -ResourceGroupName "RG-DR-Test" -Name "VNet-DR-Isolated"

$tfoJob = Start-AzRecoveryServicesAsrTestFailoverJob `
    -ReplicationProtectedItem $doelItem `
    -Direction "PrimaryToRecovery" `
    -AzureVMNetworkId $testVNet.Id

Get-AzRecoveryServicesAsrJob -Job $tfoJob | Select-Object DisplayName, State, StartTime
```

Ruim na succesvolle controle van de test-VM de testfailover direct weer op zodat er geen onnodige Azure-rekenkosten blijven doorlopen.

```powershell change admin
$cleanupJob = Start-AzRecoveryServicesAsrTestFailoverCleanupJob `
    -ReplicationProtectedItem $doelItem `
    -Comment "Kwartaaltest DR geslaagd op SRV-APP01"

Get-AzRecoveryServicesAsrJob -Job $cleanupJob | Select-Object DisplayName, State
```

## Voorbeeld

Onderstaande uitvoer toont een gezonde replicatiestatus in de Recovery Services Vault en de geslaagde uitvoering van een testfailoverjob voor `SRV-APP01`.

```text output
PS C:\> $rpi | Select-Object FriendlyName, ProtectionState, ReplicationHealth

FriendlyName ProtectionState ReplicationHealth
------------ --------------- -----------------
SRV-DC01     Protected       Normal
SRV-SQL01    Protected       Normal
SRV-APP01    Protected       Normal

PS C:\> Get-AzRecoveryServicesAsrJob -Job $tfoJob | Select-Object DisplayName, State, StartTime, EndTime

DisplayName : Test failover
State       : Succeeded
StartTime   : 09-12-2026 14:10:04
EndTime     : 09-12-2026 14:16:48
```

## Veelvoorkomende fouten

- **RDP of WinRM niet ingeschakeld vóór failover:** Als Windows Firewall RDP blokkeert of de VM geen DHCP gebruikt op de netwerkadapter, is de VM na failover in Azure niet bereikbaar. Schakel DHCP en RDP vooraf in op de bron-VM.
- **Testfailover uitgevoerd op het productie-VNet:** Het koppelen van een testfailover aan een VNet dat via VPN met on-premises verbonden is, veroorzaakt IP-conflicten en Active Directory-verstoringen. Gebruik altijd een volledig geïsoleerd test-VNet.
- **Vergeten op te ruimen na testfailover:** Zolang `TestFailoverCleanupJob` niet is uitgevoerd, blijft de test-VM in Azure draaien en kunnen er geen nieuwe herstelpunten of failovers worden gestart.
- **Verouderde Hyper-V Integration Services of ontbrekende DHCP-client:** Oudere Windows Server-VM's zonder bijgewerkte integratieservices starten in Azure soms niet door op de virtuele netwerkadapter.

## Controle achteraf

Verifieer na de opruimactie dat alle gerepliceerde VM's weer de status `Protected` en `Normal` hebben en dat er geen openstaande ASR-jobs of achtergebleven test-VM's bestaan.

```powershell safe
Get-AzRecoveryServicesAsrReplicationProtectedItem -ProtectionContainer $container |
    Select-Object FriendlyName, ProtectionState, ReplicationHealth, ActiveLocation

Get-AzVM -ResourceGroupName "RG-DR-Test" | Select-Object Name, ProvisioningState
```

Controleer dat `ReplicationHealth` op `Normal` staat en dat `Get-AzVM` in de test-resourcegroep geen achtergebleven `-test`-VM's meer teruggeeft.
---
id: wsrv-azure-automanage-machine-configuration
title: Azure Machine Configuration (Guest Configuration) voor compliance-auditing op Windows Server
category: windows-server
subcategory: Azure Hybride & Arc
description: Controleer en handhaaf besturingssysteeminstellingen op Windows Servers met Azure Machine Configuration en PowerShell DSC.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Azure Policy, Desired State Configuration]
tags: [machine configuration, guest configuration, azure policy, dsc, compliance, auditing, windows server, azure arc]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-server-arc-hybride-beheer-concept, azure-rbac-management-groups-locks, windows-server-defender-for-servers-onboarding-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Azure Policy controleer je standaard eigenschappen van Azure-resources, zoals tags of netwerkinstellingen. Om binnenin het Windows Server-besturingssysteem zelf te auditen — bijvoorbeeld op vereiste Windows-services, registerwaarden, lokale groepen of beveiligingsbaselines — gebruik je Azure Machine Configuration (voorheen Guest Configuration).

Machine Configuration werkt op zowel Azure VM's als on-premises Windows Servers via Azure Arc en maakt onder de motorkap gebruik van PowerShell Desired State Configuration (DSC). Je kunt ingebouwde beleidsdefinities toepassen of een eigen configuratiepakket (`.zip`) bouwen, lokaal testen en via Azure Policy uitrollen in de modus `Audit` of `ApplyAndAutoCorrect`.

| Modus (`AssignmentType`) | Gedrag op de Windows Server | Geschikt voor |
| --- | --- | --- |
| `Audit` | Rapporteert alleen compliant of non-compliant naar Azure | Eerste inventarisatie en risicoloze controle |
| `ApplyAndMonitor` | Past configuratie eenmalig toe en rapporteert afwijkingen | Initiële serverinrichting met melding bij drift |
| `ApplyAndAutoCorrect` | Past configuratie toe en herstelt afwijkingen automatisch | Kritieke beveiligingsinstellingen en baselines |

## Stappenplan

Installeer en controleer eerst op je beheerwerkstation de PowerShell-module `GuestConfiguration` en controleer op de doelserver of de Machine Configuration-service draait.

```powershell safe
Get-Module -ListAvailable -Name "GuestConfiguration" | Select-Object Name, Version
Get-Service -Name "GCArcService" -ErrorAction SilentlyContinue | Select-Object Name, Status, StartType
```

Maak op het beheerwerkstation een eenvoudig DSC-configuratiescript aan dat controleert of de service `WinRM` draait, compileer het naar een `.mof`-bestand en verpak het als Machine Configuration-pakket.

```powershell change admin
Configuration ControleerWinRM {
    Import-DscResource -ModuleName "PSDscResources"
    Node "localhost" {
        Service "WinRMService" {
            Name   = "WinRM"
            State  = "Running"
            Ensure = "Present"
        }
    }
}

$werkmap = "C:\MachineConfig\WinRM"
New-Item -Path $werkmap -ItemType Directory -Force | Out-Null
ControleerWinRM -OutputPath "$werkmap\MOF"

New-GuestConfigurationPackage `
    -Name "AuditWinRMRunning" `
    -Configuration "$werkmap\MOF\localhost.mof" `
    -Type "Audit" `
    -Path $werkmap `
    -Force
```

Test het gegenereerde pakket lokaal op een representatieve Windows Server voordat je het publiceert naar Azure Storage en koppelt aan een Azure Policy-definitie.

```powershell safe
Test-GuestConfigurationPackage -Path "C:\MachineConfig\WinRM\AuditWinRMRunning.zip"
```

Genereer na een geslaagde lokale test de bijbehorende Azure Policy-definitie met een publieke of SAS-URI naar het geüploade pakket in Azure Blob Storage.

```powershell change admin
$policyParams = @{
    PolicyId      = (New-Guid).Guid
    ContentUri    = "https://stcontosoconfig01.blob.core.windows.net/packages/AuditWinRMRunning.zip"
    DisplayName   = "Audit dat WinRM-service actief is op Windows Server"
    Description   = "Controleert via Machine Configuration of de WinRM-service draait."
    Path          = "C:\MachineConfig\WinRM\Policies"
    Platform      = "Windows"
    PolicyVersion = "1.0.0"
    Mode          = "Audit"
}

New-GuestConfigurationPolicy @policyParams
```

## Voorbeeld

Onderstaande uitvoer toont een geslaagde lokale validatie met `Test-GuestConfigurationPackage` en het opvragen van de compliance-status van een gekoppelde server in Azure.

```text output
PS C:\> Test-GuestConfigurationPackage -Path "C:\MachineConfig\WinRM\AuditWinRMRunning.zip"

complianceStatus resources
---------------- ---------
            True {@{complianceStatus=True; resourceName=Service; resourceId=[Service]WinRMService}}

PS C:\> Get-AzGuestConfigurationAssignment -ResourceGroupName "RG-Hybride-Prod" -MachineName "SRV-APP01" | Select-Object Name, ComplianceStatus, LastComplianceStatusChecked

Name              ComplianceStatus LastComplianceStatusChecked
----              ---------------- ---------------------------
AuditWinRMRunning Compliant        09-12-2026 15:20:14
```

## Veelvoorkomende fouten

- **Ontbrekende Managed Identity op Azure VM:** Voor Azure VM's vereist Machine Configuration een ingeschakelde System-Assigned Managed Identity en de VM-extensie `AzurePolicyforWindows`. Zonder deze extensie blijft de compliance-status op `Not started`.
- **Pakket niet bereikbaar via HTTPS voor de doelserver:** Wanneer de blobcontainer privé is zonder geldige SAS-token of firewalltoegang, kan de agent het `.zip`-pakket niet downloaden. Controleer de URI en hash.
- **Gebruik van Windows PowerShell 5.1-only DSC-modules:** De moderne Machine Configuration-engine draait op PowerShell 7 in de achtergrond; gebruik bij voorkeur `PSDscResources` in plaats van verouderde ingebouwde modules.
- **Verkeerde `Mode` bij `New-GuestConfigurationPolicy`:** Het kiezen van `ApplyAndAutoCorrect` voor een pakket dat met `-Type Audit` is gebouwd veroorzaakt validatiefouten. Zorg dat pakkettype en beleidsmodus overeenkomen.

## Controle achteraf

Controleer in Azure de actuele Machine Configuration-toewijzingen en de compliance-status voor de betrokken resourcegroep of Arc-server.

```powershell safe
Get-AzGuestConfigurationAssignment -ResourceGroupName "RG-Hybride-Prod" -MachineName "SRV-APP01" |
    Select-Object Name, ComplianceStatus, LastComplianceStatusChecked, AssignmentType
```

Controleer in de uitvoer dat `ComplianceStatus` op `Compliant` staat en dat `LastComplianceStatusChecked` een recente tijdstempel toont (standaard wordt elke 15 minuten geëvalueerd).
---
id: wsrv-azure-vm-windows-server-hibernation-resize
title: Azure Windows Server VM schalen, schijven uitbreiden en Boot Diagnostics gebruiken
category: windows-server
subcategory: Azure Hybride & Arc
description: Pas de grootte van een Azure Windows Server VM aan, breid beheerde schijven online uit en los opstartproblemen op met Boot Diagnostics.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Azure VM, Azure Compute]
tags: [azure vm, vm resize, managed disk, boot diagnostics, windows server, partition, powershell, schalen]
wp: [B1-K2-W1, B1-K2-W2]
related: [azure-basisbegrippen-resourcegroepen-vm, azure-backup-recovery-services-vault, wsrv-azure-bastion-jit-vm-access]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Azure pas je de rekencapaciteit en opslag van een Windows Server VM flexibel aan wanneer de belasting toeneemt. Het wijzigen van de VM-grootte (resizing) naar een krachtiger SKU zoals `Standard_D4s_v5` vereist meestal een korte herstart, terwijl het vergroten van een Managed Disk ook het uitbreiden van de NTFS-partitie binnen Windows Server vereist.

Wanneer een Windows Server VM na een wijziging of update niet meer via RDP bereikbaar is, geeft Boot Diagnostics direct inzicht via schermafbeeldingen van de virtuele console en de seriële console. Zo zie je direct of de server vaststaat op een Windows-update, een blauw scherm (BSOD) of een netwerkfout.

| Beheeractie | Vereist VM-herstart / stop | Actie binnen Windows Server nodig |
| --- | --- | --- |
| `VM-grootte wijzigen (zelfde cluster)` | Korte herstart | Nee |
| `VM-grootte wijzigen (ander hardwarecluster)` | Deallocate (`Stop-AzVM`) | Nee |
| `Managed Disk vergroten (Data Disk)` | Nee (bij ondersteunde SKU's) | Ja (`Resize-Partition`) |
| `Boot Diagnostics (Managed Storage)` | Nee | Nee (direct zichtbaar in Azure) |

## Stappenplan

Controleer eerst de huidige VM-grootte en welke VM-groottes beschikbaar zijn op het huidige hardwarecluster van de VM.

```powershell safe
$rg = "RG-Web-Prod"
$vmNaam = "SRV-WEB01"

Get-AzVM -ResourceGroupName $rg -Name $vmNaam |
    Select-Object Name, Location, @{N='Size';E={$_.HardwareProfile.VmSize}}

Get-AzVMSize -ResourceGroupName $rg -VMName $vmNaam |
    Where-Object { $_.Name -like "Standard_D*s_v5" } |
    Select-Object Name, NumberOfCores, MemoryInMB
```

Schakel Boot Diagnostics met beheerde opslag in (indien nog niet actief) en schaal de VM op naar `Standard_D4s_v5`.

```powershell change admin
$vm = Get-AzVM -ResourceGroupName $rg -Name $vmNaam
Set-AzVMBootDiagnostic -VM $vm -Enable
$vm.HardwareProfile.VmSize = "Standard_D4s_v5"
Update-AzVM -ResourceGroupName $rg -VM $vm
```

Vergroot vervolgens de dataschijf van de VM naar 256 GB in Azure.

```powershell change admin
$diskNaam = "SRV-WEB01-DataDisk01"
$disk = Get-AzDisk -ResourceGroupName $rg -DiskName $diskNaam
$disk.DiskSizeGB = 256
Update-AzDisk -ResourceGroupName $rg -Disk $disk -DiskName $diskNaam
```

Breid daarna binnen Windows Server op `SRV-WEB01` het NTFS-volume op schijf `F:` uit naar de maximaal beschikbare ruimte.

```powershell change admin
Update-HostStorageCache
$maxGrootte = (Get-PartitionSupportedSize -DriveLetter F).SizeMax
Resize-Partition -DriveLetter F -Size $maxGrootte
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van de uitgebreide partitiegrootte binnen `SRV-WEB01` en het downloaden van de Boot Diagnostics-schermafbeelding vanuit Azure.

```text output
PS C:\> Get-Volume -DriveLetter F | Select-Object DriveLetter, FileSystemLabel, @{N='GrootteGB';E={[math]::Round($_.Size/1GB,1)}}, @{N='VrijGB';E={[math]::Round($_.SizeRemaining/1GB,1)}}

DriveLetter FileSystemLabel GrootteGB VrijGB
----------- --------------- --------- ------
F           WebData         256.0     198.4

PS C:\> Get-AzVMBootDiagnosticsData -ResourceGroupName "RG-Web-Prod" -Name "SRV-WEB01" -Windows -LocalPath "C:\Temp\BootDiag"
Saved screenshot to C:\Temp\BootDiag\SRV-WEB01.bmp
```

## Veelvoorkomende fouten

- **Foutmelding `AllocationFailed` bij resizen:** De gewenste SKU is niet beschikbaar op het huidige hardwarecluster. Voer eerst `Stop-AzVM -Force` uit om de VM te dealloceren, wijzig daarna de grootte en start de VM opnieuw.
- **Extra schijfruimte niet zichtbaar in Windows Verkenner:** Het vergroten van de Managed Disk in Azure vergroot alleen de ruwe schijf; zonder `Resize-Partition` of Schijfbeheer blijft de extra ruimte niet-toegewezen (`Unallocated`).
- **Tijdelijke schijf (`D:`) kwijt na wijzigen naar SKU zonder temp disk:** Bij overstap van bijvoorbeeld `D4s_v3` naar `D4s_v5` vervalt de lokale tijdelijke schijf. Zorg dat er geen pagefile-afhankelijkheden of applicatiedata op een tijdelijke schijf staan.
- **Managed Disk verkleinen niet ondersteund:** Azure ondersteunt alleen het vergroten van Managed Disks, niet het verkleinen. Maak bij overdimensionering een nieuwe kleinere schijf aan en kopieer de data over.

## Controle achteraf

Verifieer de nieuwe VM-grootte, de status van Boot Diagnostics en de beschikbare schijfruimte binnen Windows Server.

```powershell safe
Get-AzVM -ResourceGroupName "RG-Web-Prod" -Name "SRV-WEB01" -Status |
    Select-Object Name, @{N='PowerState';E={$_.Statuses[1].DisplayStatus}}

Get-Partition -DriveLetter F | Select-Object DiskNumber, PartitionNumber, DriveLetter, @{N='SizeGB';E={[math]::Round($_.Size/1GB,1)}}
```

Controleer dat de VM op `VM running` staat, het gewenste aantal vCPU's zichtbaar is in Taakbeheer en dat schijf `F:` de volledige 256 GB weergeeft.
---
id: wsrv-azure-bastion-jit-vm-access
title: Veilig RDP-beheer van Azure Windows Servers met Azure Bastion en Just-In-Time (JIT) VM Access
category: windows-server
subcategory: Azure Hybride & Arc
description: Elimineer publieke RDP-poorten door Windows Servers in Azure te beheren via Azure Bastion en tijdelijke Just-In-Time toegang.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Azure Bastion, Microsoft Defender for Cloud]
tags: [azure bastion, jit, just-in-time, rdp, nsg, defender for cloud, beveiliging, windows server]
wp: [B1-K2-W2, P2-K2-W1]
related: [azure-networking-vnet-nsg-peering, windows-server-defender-for-servers-onboarding-concept, wsrv-azure-vm-windows-server-hibernation-resize]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het openstellen van TCP-poort 3389 (RDP) op een publiek IP-adres maakt een Windows Server direct doelwit van brute-force-aanvallen en kwetsbaarheden. Met Azure Bastion maak je via TLS (poort 443) in de browser of via de native RDP-client verbinding met VM's op hun privé-IP-adres, zonder dat de servers zelf een publiek IP-adres nodig hebben.

Door dit te combineren met Just-In-Time (JIT) VM Access uit Microsoft Defender for Cloud wordt de beheerpoort op de Network Security Group (NSG) standaard geblokkeerd. Een beheerder met de juiste RBAC-rechten vraagt pas op het moment van beheer tijdelijk (bijvoorbeeld 2 uur) toegang aan vanaf een specifiek bron-IP-adres, waarna de NSG-regel automatisch weer vervalt.

| Beveiligingslaag | Bescherming | Vereiste in Azure |
| --- | --- | --- |
| `Azure Bastion` | Geen publiek IP op VM's; verkeer via TLS over poort 443 | Subnet met exacte naam `AzureBastionSubnet` (`/26` of groter) |
| `Just-In-Time (JIT)` | Tijdelijke NSG-toegang voor poort 3389 met auditlogging | Microsoft Defender for Servers Plan 2 |
| `NSG-regels` | Staat RDP alleen toe vanaf `AzureBastionSubnet` of JIT-bron | Gekoppeld aan VM-NIC of subnet |
| `Windows Firewall` | Lokale bescherming op het besturingssysteem | Profiel Domein/Privé actief |

## Stappenplan

Controleer eerst of het doel-VNet al een subnet `AzureBastionSubnet` bevat en of de doel-VM geen publiek IP-adres meer heeft gekoppeld.

```powershell safe
$rg = "RG-Netwerk-Prod"
$vnet = Get-AzVirtualNetwork -ResourceGroupName $rg -Name "VNet-Prod-WE"
$vnet.Subnets | Select-Object Name, AddressPrefix
Get-AzPublicIpAddress -ResourceGroupName $rg | Select-Object Name, IpAddress
```

Maak het vereiste subnet en publieke IP-adres (Standard SKU) aan en implementeer Azure Bastion in het VNet.

```powershell change admin
$locatie = "westeurope"
Add-AzVirtualNetworkSubnetConfig -Name "AzureBastionSubnet" -VirtualNetwork $vnet -AddressPrefix "10.10.250.0/26"
$vnet | Set-AzVirtualNetwork

$pip = New-AzPublicIpAddress `
    -ResourceGroupName $rg `
    -Name "PIP-Bastion-Prod" `
    -Location $locatie `
    -AllocationMethod "Static" `
    -Sku "Standard"

New-AzBastion `
    -ResourceGroupName $rg `
    -Name "BAS-Contoso-Prod" `
    -PublicIpAddressRgName $rg `
    -PublicIpAddressName $pip.Name `
    -VirtualNetworkRgName $rg `
    -VirtualNetworkName $vnet.Name `
    -Sku "Standard"
```

Configureer vervolgens een JIT-beleid voor de Windows Server `SRV-APP01` met maximaal 3 uur toegang op TCP-poort 3389.

```powershell change admin
$vm = Get-AzVM -ResourceGroupName "RG-App-Prod" -Name "SRV-APP01"
$jitPolicy = @(
    @{
        id    = $vm.Id
        ports = @(
            @{
                number                     = 3389
                protocol                   = "TCP"
                allowedSourceAddressPrefix = "*"
                maxRequestAccessDuration   = "PT3H"
            }
        )
    }
)

Set-AzJitNetworkAccessPolicy `
    -Kind "Basic" `
    -Location $locatie `
    -Name "default" `
    -ResourceGroupName "RG-App-Prod" `
    -VirtualMachine $jitPolicy
```

Vraag voor een onderhoudsmoment tijdelijke toegang van 2 uur aan vanaf het `AzureBastionSubnet` (`10.10.250.0/26`).

```powershell change admin
$aanvraag = @(
    @{
        id    = $vm.Id
        ports = @(
            @{
                number                     = 3389
                duration                   = "PT2H"
                allowedSourceAddressPrefix = "10.10.250.0/26"
            }
        )
    }
)

Start-AzJitNetworkAccessPolicy `
    -ResourceGroupName "RG-App-Prod" `
    -Location $locatie `
    -Name "default" `
    -VirtualMachine $aanvraag
```

## Voorbeeld

Onderstaande uitvoer toont de actieve Azure Bastion-instantie en de tijdelijke NSG-regel die door JIT VM Access op de netwerkinterface van `SRV-APP01` is aangemaakt.

```text output
PS C:\> Get-AzBastion -ResourceGroupName "RG-Netwerk-Prod" -Name "BAS-Contoso-Prod" | Select-Object Name, SkuText, ProvisioningState, DnsName

Name             SkuText  ProvisioningState DnsName
----             -------  ----------------- -------
BAS-Contoso-Prod Standard Succeeded         bst-01a2b3c4-5678.bastion.azure.com

PS C:\> Get-AzNetworkSecurityGroup -ResourceGroupName "RG-App-Prod" -Name "NSG-SRV-APP01" | Select-Object -ExpandProperty SecurityRules | Where-Object { $_.Name -like "SecurityCenter-JITRule*" } | Select-Object Name, Priority, Access, SourceAddressPrefix, DestinationPortRange

Name                            Priority Access SourceAddressPrefix DestinationPortRange
----                            -------- ------ ------------------- --------------------
SecurityCenter-JITRule_1049281  100      Allow  10.10.250.0/26      3389
```

## Veelvoorkomende fouten

- **Verkeerde subnetnaam of te klein subnet voor Bastion:** Het subnet moet exact `AzureBastionSubnet` heten en minimaal `/26` groot zijn; bij een andere naam of `/27` weigert Azure de uitrol.
- **Ontbrekende NSG-regels op `AzureBastionSubnet`:** Wanneer je een eigen NSG koppelt aan `AzureBastionSubnet`, moeten vereiste regels zoals `GatewayManager` (443) en `AzureCloud` (443) expliciet worden toegestaan, anders start Bastion niet.
- **JIT-aanvraag met verkeerd bronadres:** Wanneer je via Azure Bastion verbindt, ziet de VM het privé-IP van `AzureBastionSubnet` als bronadres, niet het publieke IP van het beheerwerkstation. Geef daarom het Bastion-subnet op in de JIT-aanvraag.
- **Geblokkeerde RDP-regel in Windows Firewall:** Controleer op de server zelf dat de regel `Remote Desktop - User Mode (TCP-In)` is ingeschakeld voor het actieve netwerkprofiel.

## Controle achteraf

Controleer de actieve JIT-aanvragen in Defender for Cloud en verifieer op de server de lokale firewallregel voor RDP.

```powershell safe
Get-AzJitNetworkAccessPolicy -ResourceGroupName "RG-App-Prod" -Location "westeurope" -Name "default" |
    Select-Object Name, @{N='ActieveAanvragen';E={$_.Requests.Count}}

Get-NetFirewallRule -DisplayGroup "Remote Desktop" |
    Select-Object Name, Enabled, Direction, Action
```

Controleer dat de JIT-aanvraag actief is met een beperkte looptijd en dat er geen permanente NSG-regel bestaat die poort 3389 vanaf `Internet` of `*` toestaat.
---
id: wsrv-azure-private-dns-resolver-hybride
title: Hybride naamresolutie tussen on-premises Windows DNS en Azure Private DNS Resolver
category: windows-server
subcategory: Azure Hybride & Arc
description: Verbind on-premises Windows Server DNS en Azure Private DNS Zones tweerichtingsverkeer zonder eigen DNS-forwarder-VM's te beheren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, DNS, Azure Private DNS Resolver]
tags: [dns, private dns resolver, conditional forwarder, hybride dns, azure networking, private endpoint, powershell, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [azure-networking-vnet-nsg-peering, wsrv-azure-vpn-gateway-site-to-site-rras, azure-basisbegrippen-resourcegroepen-vm]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een hybride omgeving met Azure Private Endpoints (zoals `privatelink.blob.core.windows.net`) en een on-premises Active Directory-domein (`contoso.local`) moeten clients in beide richtingen namen betrouwbaar kunnen opzoeken. Vroeger vereiste dit zelfbeheerde Windows- of Linux-DNS-forwarder-VM's in Azure.

Azure Private DNS Resolver is een volledig beheerde, hoogbeschikbare PaaS-dienst die dit vervangt. Een **Inbound Endpoint** ontvangt doorgestuurde DNS-query's vanaf on-premises Windows DNS-servers om Azure Private DNS Zones op te lossen, terwijl een **Outbound Endpoint** met een Forwarding Ruleset query's voor `contoso.local` vanuit Azure doorstuurt naar on-premises domeincontrollers.

| Component | Richting van DNS-verkeer | Vereiste in netwerk |
| --- | --- | --- |
| `Inbound Endpoint` | On-premises -> Azure Private DNS | Gedelegeerd subnet (`/28` of groter) |
| `Outbound Endpoint` | Azure VNet -> On-premises Windows DNS | Apart gedelegeerd subnet (`/28` of groter) |
| `DNS Forwarding Ruleset` | Regelt welke domeinen naar on-premises gaan | Gekoppeld aan Hub- en Spoke-VNets |
| `Conditional Forwarder` | On-premises Windows DNS -> Inbound Endpoint | Ingericht op `SRV-DC01` (AD-geïntegreerd) |

## Stappenplan

Controleer eerst op het Azure Hub-VNet of er twee vrije subnetten beschikbaar zijn voor delegatie aan `Microsoft.Network/dnsResolvers`.

```powershell safe
$rg = "RG-Netwerk-Prod"
$vnet = Get-AzVirtualNetwork -ResourceGroupName $rg -Name "VNet-Hub-WE"
$vnet.Subnets | Select-Object Name, AddressPrefix
```

Maak de Azure Private DNS Resolver aan samen met een Inbound Endpoint (`10.10.200.4`) en een Outbound Endpoint via de module `Az.DnsResolver`.

```powershell change admin
$locatie = "westeurope"
$resolverNaam = "DNSR-Contoso-WE"

New-AzDnsResolver `
    -Name $resolverNaam `
    -ResourceGroupName $rg `
    -Location $locatie `
    -VirtualNetworkId $vnet.Id

$inSubnet = Get-AzVirtualNetworkSubnetConfig -Name "snet-dns-inbound" -VirtualNetwork $vnet
$outSubnet = Get-AzVirtualNetworkSubnetConfig -Name "snet-dns-outbound" -VirtualNetwork $vnet

$inConfig = New-AzDnsResolverIPConfigurationObject -PrivateIPAllocationMethod "Dynamic" -SubnetId $inSubnet.Id
New-AzDnsResolverInboundEndpoint `
    -DnsResolverName $resolverNaam `
    -Name "in-ep-we" `
    -ResourceGroupName $rg `
    -Location $locatie `
    -IPConfiguration $inConfig

New-AzDnsResolverOutboundEndpoint `
    -DnsResolverName $resolverNaam `
    -Name "out-ep-we" `
    -ResourceGroupName $rg `
    -Location $locatie `
    -SubnetId $outSubnet.Id
```

Maak een Forwarding Ruleset aan zodat Azure-VM's het on-premises domein `contoso.local.` oplossen via domeincontrollers `192.168.10.10` en `192.168.10.11`.

```powershell change admin
$outEp = Get-AzDnsResolverOutboundEndpoint -DnsResolverName $resolverNaam -Name "out-ep-we" -ResourceGroupName $rg
$ruleset = New-AzDnsForwardingRuleset `
    -Name "FRS-Hybride-Contoso" `
    -ResourceGroupName $rg `
    -Location $locatie `
    -DnsResolverOutboundEndpoint @(@{ Id = $outEp.Id })

$doelDns = @(
    (New-AzDnsResolverTargetDnsServerObject -IPAddress "192.168.10.10" -Port 53),
    (New-AzDnsResolverTargetDnsServerObject -IPAddress "192.168.10.11" -Port 53)
)

New-AzDnsForwardingRulesetForwardingRule `
    -DnsForwardingRulesetName $ruleset.Name `
    -ResourceGroupName $rg `
    -Name "Rule-Contoso-Local" `
    -DomainName "contoso.local." `
    -ForwardingRuleState "Enabled" `
    -TargetDnsServer $doelDns
```

Voeg tot slot op de on-premises Windows DNS-server `SRV-DC01` een AD-geïntegreerde Conditional Forwarder toe voor `privatelink.blob.core.windows.net` richting het Inbound Endpoint IP-adres (`10.10.200.4`).

```powershell change admin
Add-DnsServerConditionalForwarderZone `
    -Name "privatelink.blob.core.windows.net" `
    -MasterServers "10.10.200.4" `
    -ReplicationScope "Forest"
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van het toegewezen IP-adres van het Inbound Endpoint en een geslaagde naamresolutie vanaf `SRV-DC01.contoso.local`.

```text output
PS C:\> Get-AzDnsResolverInboundEndpoint -DnsResolverName "DNSR-Contoso-WE" -ResourceGroupName "RG-Netwerk-Prod" | Select-Object Name, ProvisioningState, @{N='IP';E={$_.IPConfiguration[0].PrivateIPAddress}}

Name     ProvisioningState IP
----     ----------------- --
in-ep-we Succeeded         10.10.200.4

PS C:\> Resolve-DnsName -Name "stcontosofiles01.blob.core.windows.net" -Server "192.168.10.10"

Name                                           Type   TTL   Section    NameHost / IPAddress
----                                           ----   ---   -------    --------------------
stcontosofiles01.blob.core.windows.net         CNAME  60    Answer     stcontosofiles01.privatelink.blob.core.windows.net
stcontosofiles01.privatelink.blob.core.windows A      10    Answer     10.10.20.15
```

## Veelvoorkomende fouten

- **Conditional Forwarder op het verkeerde domein aangemaakt:** Maak de forwarder aan voor `privatelink.blob.core.windows.net` en niet voor het volledige `blob.core.windows.net`, anders breek je de resolutie voor publieke Azure-opslagaccounts zonder Private Endpoint.
- **Ontbrekende afsluitende punt in `DomainName`:** In de Azure Forwarding Rule moet de domeinnaam eindigen op een punt (`contoso.local.`), anders weigert de API de regel.
- **DNS-lus (forwarding loop):** Wanneer Windows DNS alle onbekende query's naar Azure stuurt en Azure dezelfde domeinen weer terugstuurt naar on-premises, ontstaan time-outs. Beperk forwarders altijd tot specifieke zones.
- **Firewall blokkeert UDP/TCP 53 over VPN:** Controleer dat zowel de on-premises firewall als eventuele NSG's op de VPN-route poort 53 (UDP en TCP) tussen `192.168.10.10/11` en het Resolver-subnet toestaan.

## Controle achteraf

Test op zowel de on-premises domeincontroller als een Azure-VM de tweerichtingsnaamresolutie en controleer de status van de Conditional Forwarder.

```powershell safe
Get-DnsServerZone -Name "privatelink.blob.core.windows.net" | Select-Object ZoneName, ZoneType, IsDsIntegrated
Resolve-DnsName -Name "stcontosofiles01.blob.core.windows.net" -Type A
```

Controleer dat het CNAME-record netjes doorverwijst naar het privé-IP-adres binnen het Azure VNet (zoals `10.10.20.15`) in plaats van een publiek Azure-IP-adres.
---
id: wsrv-azure-vpn-gateway-site-to-site-rras
title: Site-to-Site VPN tussen on-premises Windows Server RRAS en Azure VPN Gateway
category: windows-server
subcategory: Azure Hybride & Arc
description: Bouw een versleutelde IKEv2 Site-to-Site VPN-tunnel tussen een on-premises Windows Server met RRAS en een Azure VPN Gateway.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, RRAS, Azure VPN Gateway]
tags: [vpn, site-to-site, rras, azure vpn gateway, ikev2, ipsec, hybride netwerk, powershell]
wp: [B1-K2-W1, P2-K1-W1]
related: [rras-vpn-server-concept-windows, azure-networking-vnet-nsg-peering, wsrv-azure-private-dns-resolver-hybride]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor hybride netwerkconnectiviteit zonder dure ExpressRoute-verbinding is een Site-to-Site (S2S) IPsec-VPN een veelgebruikte oplossing. Wanneer je op locatie geen dedicated hardware-firewall voor VPN gebruikt, kun je Windows Server met Routing and Remote Access Service (RRAS) inzetten als IKEv2-eindpunt richting een Azure VPN Gateway.

De tunnel verbindt het on-premises subnet (`192.168.10.0/24`) veilig met het Azure Virtual Network (`10.10.0.0/16`). Zorg vooraf dat beide adresreeksen elkaar niet overlappen en dat de on-premises firewall UDP-poorten 500 en 4500 (NAT-T) plus ESP (IP-protocol 50) doorlaat naar de RRAS-server.

| Onderdeel | Locatie | Belangrijke parameter |
| --- | --- | --- |
| `GatewaySubnet` | Azure VNet | Exacte naam, minimaal `/27` aanbevolen |
| `Azure VPN Gateway` | Azure | `VpnType RouteBased`, SKU bijv. `VpnGw1` |
| `Local Network Gateway` | Azure | Publiek IP van RRAS + on-premises adresruimte |
| `S2S VPN Interface` | Windows Server RRAS | Protocol `IKEv2`, statische route naar Azure VNet |

## Stappenplan

Controleer eerst op de on-premises server `SRV-RRAS01` de netwerkadapters en of de rol `Routing` al aanwezig is.

```powershell safe
Get-NetIPAddress -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, PrefixLength
Get-WindowsFeature -Name "DirectAccess-VPN", "Routing" | Select-Object Name, InstallState
```

Maak in Azure de Local Network Gateway aan (met het publieke IP-adres van de on-premises locatie, hier fictief `203.0.113.10`) en koppel deze via een Connection aan de bestaande Azure VPN Gateway. Vraag de gedeelde sleutel veilig op via `Read-Host`.

```powershell change admin
$rg = "RG-Netwerk-Prod"
$locatie = "westeurope"
$secKey = Read-Host -Prompt "Voer vooraf gedeelde IPsec-sleutel in" -AsSecureString
$bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secKey)
$psk = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)

$lng = New-AzLocalNetworkGateway `
    -Name "LNG-Contoso-OnPrem" `
    -ResourceGroupName $rg `
    -Location $locatie `
    -GatewayIpAddress "203.0.113.10" `
    -AddressPrefix @("192.168.10.0/24")

$vng = Get-AzVirtualNetworkGateway -ResourceGroupName $rg -Name "VNG-Contoso-WE"

New-AzVirtualNetworkGatewayConnection `
    -Name "CONN-OnPrem-naar-Azure" `
    -ResourceGroupName $rg `
    -Location $locatie `
    -VirtualNetworkGateway1 $vng `
    -LocalNetworkGateway2 $lng `
    -ConnectionType "IPsec" `
    -SharedKey $psk
```

Installeer op `SRV-RRAS01` de RRAS-rol (indien nog niet aanwezig), maak de IKEv2 Site-to-Site interface aan richting het publieke IP van de Azure VPN Gateway (`198.51.100.25`) en breng de verbinding tot stand.

```powershell change admin
Install-WindowsFeature -Name "DirectAccess-VPN", "Routing" -IncludeManagementTools

Add-VpnS2SInterface `
    -Name "Azure-WE-S2S" `
    -Destination "198.51.100.25" `
    -Protocol "IKEv2" `
    -AuthenticationMethod "PSKOnly" `
    -SharedSecret $psk `
    -IPv4Subnet @("10.10.0.0/16:10") `
    -Persistent

Connect-VpnS2SInterface -Name "Azure-WE-S2S"
```

## Voorbeeld

Onderstaande uitvoer toont de actieve S2S-interface op `SRV-RRAS01` en de verbonden status van de Azure VPN Gateway Connection.

```text output
PS C:\> Get-VpnS2SInterface -Name "Azure-WE-S2S" | Select-Object Name, Destination, ConnectionState, Protocol

Name         Destination   ConnectionState Protocol
----         -----------   --------------- --------
Azure-WE-S2S 198.51.100.25 Connected       IKEv2

PS C:\> Get-AzVirtualNetworkGatewayConnection -ResourceGroupName "RG-Netwerk-Prod" -Name "CONN-OnPrem-naar-Azure" | Select-Object Name, ConnectionStatus, IngressBytesTransferred, EgressBytesTransferred

Name                   ConnectionStatus IngressBytesTransferred EgressBytesTransferred
----                   ---------------- ----------------------- ----------------------
CONN-OnPrem-naar-Azure Connected        482190                  519440
```

## Veelvoorkomende fouten

- **Overlappende IP-adresreeksen:** Wanneer zowel on-premises als het Azure VNet hetzelfde subnet gebruiken (bijvoorbeeld `192.168.1.0/24`), komt verkeer niet over de tunnel heen. Plan unieke RFC1918-reeksen vooraf.
- **Verbinding blijft op `Connecting` door firewall of NAT:** Controleer dat de perimeterfirewall UDP 500 en UDP 4500 toestaat naar het publieke IP van de Azure VPN Gateway en dat de vooraf gedeelde sleutel aan beide kanten exact identiek is.
- **Geen route terug op on-premises clients:** Clients in `192.168.10.0/24` weten alleen hoe ze `10.10.0.0/16` bereiken als de standaardgateway een statische route naar `SRV-RRAS01` heeft of als `SRV-RRAS01` zelf de router is.
- **PolicyBased gateway gekozen in Azure:** Gebruik altijd `RouteBased` in Azure; `PolicyBased` ondersteunt geen IKEv2 met moderne RRAS-configuraties en heeft strenge beperkingen op het aantal tunnels.

## Controle achteraf

Controleer de verbindingsstatus en verkeerstellers op zowel Windows Server RRAS als de Azure VPN Gateway, en test bereikbaarheid naar een privé-IP in Azure.

```powershell safe
Get-VpnS2SInterfaceStatistics -Name "Azure-WE-S2S"
Test-NetConnection -ComputerName "10.10.10.4" -Port 443
```

Controleer dat `ConnectionState` op `Connected` staat, zowel ontvangen als verzonden bytes oplopen en `TcpTestSucceeded` op `True` uitkomt.
---
id: wsrv-azure-arc-extended-security-updates
title: Extended Security Updates (ESU) voor oudere Windows Server-versies beheren via Azure Arc
category: windows-server
subcategory: Azure Hybride & Arc
description: Activeer en beheer maandelijkse Extended Security Updates (ESU) zonder MAK-sleutels voor oudere Windows Servers via Azure Arc.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Azure Arc, ESU]
tags: [azure arc, esu, extended security updates, licentiebeheer, windows server 2012 r2, patching, compliance, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-arc-hybride-beheer-concept, wsrv-azure-arc-update-manager-patching, wsrv-azure-migrate-server-assessment]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een legacy-applicatie nog tijdelijk draait op een end-of-life Windows Server-versie (zoals Windows Server 2012 R2) tijdens een migratietraject naar Windows Server 2022 of 2025, ontvangt het systeem geen reguliere beveiligingsupdates meer. Via Azure Arc kun je Extended Security Updates (ESU) flexibel per maand afnemen zonder handmatig MAK-sleutels op elke server in te voeren.

De Azure Connected Machine Agent koppelt de server aan een ESU-licentieresource in Azure en activeert de benodigde licentietoken op het besturingssysteem. Zodra de workload is gemigreerd en de oude server wordt uitgefaseerd, ontkoppel je de licentie direct zodat de maandelijkse facturatie stopt.

| Eigenschap | Traditionele MAK-sleutel | ESU via Azure Arc |
| --- | --- | --- |
| `Facturatie` | Jaarcontract vooraf | Maandelijks opzegbaar (pay-as-you-go) |
| `Activering` | Handmatig via `slmgr.vbs /ipk` | Geautomatiseerd via `azcmagent` |
| `Overzicht & audit` | Lokaal per server of VAMT | Centraal in Azure Portal en PowerShell |
| `Patch-integratie` | Alleen WSUS / handmatig | Direct te combineren met Azure Update Manager |

## Stappenplan

Controleer eerst op de on-premises legacy-server of de Azure Arc-agent verbonden is en inspecteer de huidige licentie- en activeringsstatus.

```powershell safe
azcmagent show
cscript //nologo C:\Windows\System32\slmgr.vbs /dlv
```

Maak op het beheerwerkstation met `Az.ConnectedMachine` een ESU-licentieresource aan in Azure voor de juiste editie (`Standard` of `Datacenter`) en het aantal fysieke of virtuele cores (minimaal 8 vCores voor virtuele machines, minimaal 16 cores voor fysieke hosts).

```powershell change admin
$rg = "RG-Legacy-ESU"
$locatie = "westeurope"

$esuLicentie = New-AzConnectedLicense `
    -Name "ESU-Win2012R2-Std-01" `
    -ResourceGroupName $rg `
    -Location $locatie `
    -LicenseType "ESU" `
    -LicenseDetailState "Activated" `
    -LicenseDetailTarget "Windows Server 2012 R2" `
    -LicenseDetailEdition "Standard" `
    -LicenseDetailType "vCore" `
    -LicenseDetailProcessor 8
```

Koppel het ESU-licentieprofiel aan de specifieke Azure Arc-server zodat de agent de ESU-gerechtigdheid op het besturingssysteem activeert.

```powershell change admin
New-AzConnectedLicenseProfile `
    -MachineName "SRV-LEG01" `
    -ResourceGroupName $rg `
    -Location $locatie `
    -EsuProfileAssignedLicense $esuLicentie.Id
```

## Voorbeeld

Onderstaande uitvoer toont de aangemaakte ESU-licentie in Azure en de bevestiging dat de licentie actief gekoppeld is aan testserver `SRV-LEG01`.

```text output
PS C:\> Get-AzConnectedLicense -ResourceGroupName "RG-Legacy-ESU" | Select-Object Name, LicenseType, @{N='State';E={$_.LicenseDetailState}}, @{N='Edition';E={$_.LicenseDetailEdition}}, @{N='Cores';E={$_.LicenseDetailProcessor}}

Name                 LicenseType State     Edition  Cores
----                 ----------- -----     -------  -----
ESU-Win2012R2-Std-01 ESU         Activated Standard 8

PS C:\> Get-AzConnectedLicenseProfile -MachineName "SRV-LEG01" -ResourceGroupName "RG-Legacy-ESU" | Select-Object Name, EsuProfileLicenseAssignmentState, EsuProfileServerType

Name    EsuProfileLicenseAssignmentState EsuProfileServerType
----    -------------------------------- --------------------
default Assigned                         Standard
```

## Veelvoorkomende fouten

- **Te weinig cores opgegeven in de licentie:** Microsoft hanteert een minimum van 8 vCores voor virtuele machines en 16 fysieke cores voor bare-metal hosts. Bij een lager aantal weigert Azure de licentieaanmaak of blijft compliance rood.
- **Ontbrekende Servicing Stack Update (SSU) op de oude server:** Oudere Windows Server-installaties zonder de laatste SSU en SHA-2-ondersteuning herkennen de ESU-updates niet, zelfs als de Arc-licentie actief is. Installeer eerst de meest recente SSU.
- **Vergeten licentie te ontkoppelen na migratie:** Wanneer een oude server wordt uitgezet maar het Arc-object en de ESU-koppeling blijven bestaan, lopen de maandelijkse kosten door. Verwijder het licentieprofiel zodra de server is uitgefaseerd.
- **Onjuiste Windows-editie geselecteerd:** Een Standard-ESU-licentie kan niet worden toegewezen aan een server met Windows Server Datacenter; controleer de editie vooraf via `Get-CimInstance Win32_OperatingSystem`.

## Controle achteraf

Controleer in Azure de toewijzingsstatus van het licentieprofiel en verifieer op de server dat de Arc-agent de licentie ziet en dat updates weer beschikbaar zijn.

```powershell safe
Get-AzConnectedLicenseProfile -MachineName "SRV-LEG01" -ResourceGroupName "RG-Legacy-ESU" |
    Select-Object EsuProfileLicenseAssignmentState, EsuProfileEsuEligibility, EsuProfileEsuKeyState

Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, InstalledOn
```

Controleer dat `EsuProfileLicenseAssignmentState` op `Assigned` staat en dat `EsuProfileEsuKeyState` op `Active` staat voordat je de volgende patchronde in Azure Update Manager start.
---
id: wsrv-azure-migrate-server-assessment
title: On-premises Windows Servers inventariseren en beoordelen met Azure Migrate
category: windows-server
subcategory: Azure Hybride & Arc
description: Breng on-premises Windows Servers in kaart met Azure Migrate en bereken geschikte Azure VM-groottes en verwachte cloudkosten.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Azure Migrate, Hyper-V]
tags: [azure migrate, assessment, inventarisatie, cloudmigratie, hyper-v, kostenberekening, windows server, powershell]
wp: [B1-K2-W1, P2-K2-W2]
related: [azure-basisbegrippen-resourcegroepen-vm, wsrv-azure-arc-extended-security-updates, wsrv-azure-vm-windows-server-hibernation-resize]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een succesvolle migratie van on-premises Windows Servers naar Azure begint met een betrouwbare inventarisatie. Azure Migrate verzamelt via een lichtgewicht lokale appliance (uitgerold op Hyper-V, VMware of fysieke servers) prestatiemetingen zoals CPU-belasting, geheugengebruik, schijf-IOPS en netwerkafhankelijkheden zonder agents op elke gastserver te hoeven installeren.

Op basis van deze meetgegevens maakt Azure Migrate een **Assessment** aan. Daarbij vergelijk je een *As-on-premises*-berekening met een *Performance-based*-advies, zodat overgedimensioneerde on-premises servers in Azure direct op de juiste, voordeligere VM-SKU worden ingeschaald (right-sizing).

| Assessment-type | Berekeningsmethode | Voordeel |
| --- | --- | --- |
| `As-on-premises` | Kiest Azure VM op basis van toegewezen vCPU en RAM | Snel resultaat zonder lange meetperiode |
| `Performance-based` | Kiest Azure VM op basis van gemeten 95e percentiel belasting | Realistische right-sizing en lagere kosten |
| `Dependency Analysis` | Brengt TCP-verbindingen tussen servers in kaart | Voorkomt vergeten applicatiekoppelingen |
| `Azure Hybrid Benefit` | Verrekent bestaande Windows Server Software Assurance | Bespaart aanzienlijk op VM-uurtarief |

## Stappenplan

Controleer eerst op de Hyper-V-host `SRV-HV01` die door de Azure Migrate Appliance wordt uitgelezen of WinRM actief is en of de firewall poort 5985/5986 toestaat vanuit het appliance-subnet.

```powershell safe
Get-Service -Name "WinRM" | Select-Object Name, Status, StartType
Get-NetFirewallRule -DisplayGroup "Windows Remote Management" | Select-Object Name, Enabled, Profile
Get-VM | Select-Object Name, State, ProcessorCount, @{N='MemGB';E={[math]::Round($_.MemoryAssigned/1GB,1)}}
```

Schakel WinRM in op de Hyper-V-host (indien nog niet geconfigureerd) zodat de Azure Migrate Appliance agentloos metingen kan ophalen.

```powershell change admin
Enable-PSRemoting -Force
Test-WSMan -ComputerName "localhost"
```

Vraag na de initiële discovery vanuit een beheersessie met de module `Az.Migrate` de ontdekte servers in het Azure Migrate-project op en groepeer de relevante productieservers.

```powershell safe
$rg = "RG-Migratie-Prod"
$project = "MIG-Contoso-WE"

Get-AzMigrateDiscoveredServer -ResourceGroupName $rg -ProjectName $project |
    Select-Object DisplayName, OperatingSystemType, NumberOfCore, MemoryInMb
```

Maak een servergroep en een performance-based assessment aan in de regio `WestEurope` met een prestatiehistorie van één week en het 95e percentiel.

```powershell change admin
$servers = Get-AzMigrateDiscoveredServer -ResourceGroupName $rg -ProjectName $project |
    Where-Object { $_.DisplayName -in @("SRV-APP01", "SRV-SQL01", "SRV-WEB01") }

New-AzMigrateGroup `
    -ResourceGroupName $rg `
    -ProjectName $project `
    -Name "GRP-WebApp-Golf1" `
    -MachineId ($servers.Id)

New-AzMigrateAssessment `
    -ResourceGroupName $rg `
    -ProjectName $project `
    -GroupName "GRP-WebApp-Golf1" `
    -AssessmentName "ASM-WebApp-Golf1-Perf" `
    -AzureLocation "WestEurope" `
    -SizingCriterion "PerformanceBased" `
    -TimeRange "Week" `
    -Percentile "Percentile95" `
    -AzureHybridUseBenefit "Yes" `
    -Currency "EUR"
```

## Voorbeeld

Onderstaande uitvoer toont het overzicht van ontdekte Windows Servers en de samenvatting van het aangemaakte Azure Migrate Assessment.

```text output
PS C:\> Get-AzMigrateDiscoveredServer -ResourceGroupName "RG-Migratie-Prod" -ProjectName "MIG-Contoso-WE" | Select-Object DisplayName, OperatingSystemType, NumberOfCore, MemoryInMb

DisplayName OperatingSystemType NumberOfCore MemoryInMb
----------- ------------------- ------------ ----------
SRV-APP01   Windows             4            16384
SRV-SQL01   Windows             8            32768
SRV-WEB01   Windows             4            8192

PS C:\> Get-AzMigrateAssessment -ResourceGroupName "RG-Migratie-Prod" -ProjectName "MIG-Contoso-WE" -GroupName "GRP-WebApp-Golf1" -AssessmentName "ASM-WebApp-Golf1-Perf" | Select-Object Name, Status, ConfidenceRatingInPercentage, MonthlyComputeCost, MonthlyStorageCost

Name                  Status  ConfidenceRatingInPercentage MonthlyComputeCost MonthlyStorageCost
----                  ------  ---------------------------- ------------------ ------------------
ASM-WebApp-Golf1-Perf Created 80                           412.60             148.35
```

## Veelvoorkomende fouten

- **Lage `ConfidenceRatingInPercentage` (1 of 2 sterren):** Als het assessment al binnen enkele uren na het starten van de appliance wordt gedraaid, ontbreken voldoende prestatiemetingen. Laat de appliance minimaal 7 tot 14 dagen draaien voor betrouwbaar advies.
- **Ontbrekende rechten op de Hyper-V-host of gast-VM's:** Voor agentloze software-inventarisatie en afhankelijkheidsanalyse heeft het appliance-account lokale beheerdersrechten en WinRM-toegang nodig; zonder dit worden alleen basis-VM-specificaties gelezen.
- **Vergeten Azure Hybrid Benefit uit te schakelen zonder Software Assurance:** Het aanzetten van `-AzureHybridUseBenefit "Yes"` verlaagt de geschatte maandkosten aanzienlijk, maar is licentietechnisch alleen toegestaan als je geldige Software Assurance of een Windows Server-abonnement bezit.
- **Geen rekening gehouden met verouderde OS-versies of schijftypes:** Servers met niet-ondersteunde bootconfiguraties of schijven groter dan 4 TB (voor standaard OS-schijven) krijgen de status `Ready with conditions` of `Not ready`; los deze aandachtspunten op vóór de replicatiefase.

## Controle achteraf

Controleer de gereedheidsstatus (`Suitability`) en de aanbevolen Azure VM-groottes per server in het aangemaakte assessment.

```powershell safe
Get-AzMigrateAssessmentMachine `
    -ResourceGroupName "RG-Migratie-Prod" `
    -ProjectName "MIG-Contoso-WE" `
    -GroupName "GRP-WebApp-Golf1" `
    -AssessmentName "ASM-WebApp-Golf1-Perf" |
    Select-Object DisplayName, Suitability, RecommendedSize, MonthlyComputeCostForRecommendedSize
```

Controleer dat elke Windows Server op `Suitable` of `ConditionallySuitable` staat en dat de voorgestelde `RecommendedSize` logisch aansluit bij de werkelijke belasting van de applicatie.
