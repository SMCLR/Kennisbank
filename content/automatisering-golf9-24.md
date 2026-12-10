---
id: auto-cloud-azure-resource-graph-kql
title: Azure-resources inventariseren met Azure Resource Graph (KQL)
category: automatisering
subcategory: Cloud en provisioning
description: Honderden tot duizenden Azure-resources over meerdere subscriptions razendsnel opvragen en rapporteren met Azure Resource Graph en KQL via Azure CLI en PowerShell.
kind: script
platform: Azure / PowerShell 7 / Bash
difficulty: gemiddeld
tech: [Azure, Azure CLI, PowerShell, KQL]
tags: [Azure, Resource Graph, KQL, inventarisatie, cloudbeheer, Az.ResourceGraph, az graph, FinOps, governance, rapportage]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-cloud-finops-unattached-disks-opruimen, auto-cloud-azure-policy-remediation-as-code, bash-jq-json-verwerken-cli, powershell-graph-api-automatisering-basis]
status: practice
errorcodes: []
source: Microsoft Learn Azure Resource Graph-documentatie | https://learn.microsoft.com/en-us/azure/governance/resource-graph/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard ARM-commando's zoals `az vm list` of `Get-AzResource` werken per subscription en worden bij tientallen subscriptions traag door API-throttling. Met **Azure Resource Graph (ARG)** voer je één Kusto Query Language (KQL)-query uit over de centrale resource-index van alle subscriptions waar je leesrechten op hebt. Zo genereer je binnen enkele seconden actuele inventarissen voor auditing, kostenbeheer en patchplanning.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Resources` (tabel) | Bevat alle Azure-resources met eigenschappen en tags | VM's, schijven, netwerken en opslagaccounts opvragen |
| `ResourceContainers` | Bevat subscriptions en resource groups | Subscription-namen koppelen aan `subscriptionId` via `join` |
| `az graph query -q` | Voert een KQL-query uit via de Azure CLI-extensie | Snelle exports naar JSON of CSV in Bash-pipelines |
| `Search-AzGraph` | PowerShell-cmdlet uit module `Az.ResourceGraph` | Objectgerichte rapportages en paginering via `-SkipToken` |
| `--first` / `-First` | Bepaalt paginagrootte (standaard 100, maximaal 1000) | Volledige omgevingen ophalen zonder stille afkapfouten |
| `=~` (operator) | Hoofdletterongevoelige vergelijking in KQL | Betrouwbaar filteren op `type` zoals `microsoft.compute/virtualmachines` |

## Stappenplan en voorbeeldscript

Installeer eerst de Azure CLI-extensie `resource-graph` of de PowerShell-module `Az.ResourceGraph`. Met onderstaand Bash-script haal je alle VM's op met hun actuele energiestatus, SKU en ontbrekende eigenaarstag.

```bash safe
# Eenmalig de extensie installeren (indien nog niet aanwezig)
az extension add --name resource-graph --only-show-errors

# KQL-query uitvoeren over alle toegankelijke subscriptions
KQL_QUERY="
Resources
| where type =~ 'microsoft.compute/virtualmachines'
| extend powerState = tostring(properties.extended.instanceView.powerState.code)
| extend vmSize = tostring(properties.hardwareProfile.vmSize)
| extend ownerTag = tostring(tags['Owner'])
| project name, resourceGroup, location, subscriptionId, vmSize, powerState, ownerTag
| order by subscriptionId asc, name asc
"

az graph query -q "$KQL_QUERY" --first 1000 --output json | jq -r '
  .data[] | [.name, .resourceGroup, .location, .vmSize, .powerState, (.ownerTag // "ONTBREEKT")] | @tsv
'
```

Voor grotere omgevingen met meer dan 1000 resources gebruik je in PowerShell een lus op basis van `SkipToken`, zodat geen enkele resource ontbreekt in je CSV-export.

```powershell safe
# Vereist: Install-Module Az.ResourceGraph -Scope CurrentUser
$query = @"
Resources
| where type =~ 'microsoft.compute/virtualmachines'
| extend powerState = tostring(properties.extended.instanceView.powerState.code)
| extend vmSize = tostring(properties.hardwareProfile.vmSize)
| project name, resourceGroup, location, subscriptionId, vmSize, powerState, owner = tostring(tags['Owner'])
"@

$alleResultaten = [System.Collections.Generic.List[object]]::new()
$skipToken = $null

do {
    $params = @{
        Query = $query
        First = 1000
    }
    if ($skipToken) { $params.SkipToken = $skipToken }

    $respons = Search-AzGraph @params
    if ($respons.Data) { $alleResultaten.AddRange($respons.Data) }
    $skipToken = $respons.SkipToken
} while ($skipToken)

$alleResultaten | Export-Csv -Path './azure-vm-inventaris.csv' -NoTypeInformation -Encoding utf8
Write-Output "Totaal aantal gevonden VM's: $($alleResultaten.Count)"
```

## Voorbeeld

```text output
app-prod-01     rg-prod-weu     westeurope      Standard_D4s_v5 PowerState/running      team-platform
app-test-01     rg-test-weu     westeurope      Standard_B2s    PowerState/deallocated  team-dev
sql-dev-02      rg-dev-weu      westeurope      Standard_D2s_v5 PowerState/running      ONTBREEKT

Totaal aantal gevonden VM's: 142
```

## Veelvoorkomende fouten

- **Stille afkap op 100 resultaten**: Zonder `--first 1000` en paginering via `SkipToken` geeft Azure Resource Graph standaard maar 100 records terug. Bouw altijd paginering in zodra je omgeving kan groeien.
- **Hoofdlettergevoelige `==` op resourcetypes**: Azure slaat resourcetypes soms met verschillende hoofdletters op. Gebruik altijd `=~` in plaats van `==` bij `where type =~ '...'`.
- **Lege `tags`-velden zonder `tostring()`**: Wanneer een tag ontbreekt, levert directe indexering een `null`-waarde of JSON-object op. Gebruik `tostring(tags['Owner'])` en vang lege waarden netjes af.
- **Geen resultaten uit bepaalde subscriptions**: ARG respecteert Azure RBAC. Controleer of je service principal of account minimaal de rol `Reader` heeft op de betreffende Management Group of subscriptions.

## Controle achteraf

Vergelijk het totaal aantal gevonden resources uit je export met een snelle samenvattingsquery in Azure Resource Graph om te controleren of paginering compleet was.

```bash safe
az graph query -q "Resources | where type =~ 'microsoft.compute/virtualmachines' | summarize totaal = count() by tostring(properties.extended.instanceView.powerState.code)" --output table
```

---
id: auto-cloud-azure-policy-remediation-as-code
title: Azure Policy en automatische remediëring beheren als code
category: automatisering
subcategory: Infrastructure as Code
description: Azure Policy-definities, toewijzingen met Managed Identity en automatische remediëringstaken reproduceerbaar uitrollen via versiebeheer en Azure CLI.
kind: procedure
platform: Azure / Bash
difficulty: gevorderd
tech: [Azure, Azure Policy, Azure CLI, JSON]
tags: [Azure, Azure Policy, governance, compliance, remediation, Managed Identity, IaC, Policy as Code, tags, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-cloud-azure-resource-graph-kql, auto-cloud-aws-tagging-compliance-script, terraform-iac-concept-basis, auto-cloud-cross-account-oidc-federation]
status: practice
errorcodes: []
source: Microsoft Learn Azure Policy-documentatie | https://learn.microsoft.com/en-us/azure/governance/policy/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig beleid aanklikken in de Azure Portal leidt tot inconsistenties tussen ontwikkel- en productieomgevingen. Door Azure Policy-definities en toewijzingen als JSON-code in Git te beheren en via een script uit te rollen, dwing je niet alleen standaarden af bij nieuwe resources, maar herstel je bestaande niet-conforme resources ook automatisch met een **remediëringstaak** (`remediation task`).

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `policyRule` (`if` / `then`) | Bepaalt wanneer een resource afwijkt en welk effect volgt | Ontbrekende tags detecteren of regio's beperken |
| Effect `modify` | Voegt tags of eigenschappen toe zonder resource te vervangen | Automatisch een `CostCenter`-tag erven van de resource group |
| `roleDefinitionIds` | Vereiste RBAC-rol voor de Managed Identity van de toewijzing | `Tag Contributor` toekennen voor automatische aanpassingen |
| `--mi-system-assigned` | Koppelt een systeem-beheerde identiteit aan de assignment | Noodzakelijk voor `modify`- en `deployIfNotExists`-effecten |
| `az policy remediation create` | Start herstelactie op bestaande niet-conforme resources | Bestaande omgeving met terugwerkende kracht compliant maken |
| `az policy state trigger-scan` | Forceert een nieuwe compliance-evaluatie | Direct resultaat zien na uitrol of aanpassing |

## Stappenplan en voorbeeldscript

Sla de beleidsregels op in `policy-rules-inherit-tag.json`. Dit beleid controleert of een resource een opgegeven tag mist terwijl de bovenliggende resource group die tag wel bezit, en kopieert de waarde automatisch.

```json
{
  "if": {
    "allOf": [
      {
        "field": "[concat('tags[', parameters('tagName'), ']')]",
        "exists": "false"
      },
      {
        "value": "[resourceGroup().tags[parameters('tagName')]]",
        "notEquals": ""
      }
    ]
  },
  "then": {
    "effect": "modify",
    "details": {
      "roleDefinitionIds": [
        "/providers/microsoft.authorization/roleDefinitions/4a9ae827-6dc8-4573-8ac7-8239d42aa03f"
      ],
      "operations": [
        {
          "operation": "addOrReplace",
          "field": "[concat('tags[', parameters('tagName'), ']')]",
          "value": "[resourceGroup().tags[parameters('tagName')]]"
        }
      ]
    }
  }
}
```

Definieer de parameter in `policy-params.json`:

```json
{
  "tagName": {
    "type": "String",
    "metadata": {
      "displayName": "Tagnaam",
      "description": "Naam van de tag die vanaf de resource group wordt overgenomen."
    }
  }
}
```

Rol de definitie, toewijzing, RBAC-koppeling en remediëringstaak vervolgens idempotent uit via Azure CLI.

```bash change
set -euo pipefail

SUBSCRIPTION_ID="<SUBSCRIPTION_ID>"
RG_NAAM="rg-platform-prod"
SCOPE="/subscriptions/${SUBSCRIPTION_ID}/resourceGroups/${RG_NAAM}"
DEF_NAAM="inherit-costcenter-tag-from-rg"
ASSIGN_NAAM="assign-inherit-costcenter"

# 1. Policy-definitie aanmaken of bijwerken
az policy definition create \
  --name "$DEF_NAAM" \
  --display-name "Neem verplichte tag over van Resource Group" \
  --rules ./policy-rules-inherit-tag.json \
  --params ./policy-params.json \
  --mode Indexed \
  --output none

# 2. Policy toewijzen met system-assigned Managed Identity
PRINCIPAL_ID=$(az policy assignment create \
  --name "$ASSIGN_NAAM" \
  --policy "$DEF_NAAM" \
  --scope "$SCOPE" \
  --params '{"tagName": {"value": "CostCenter"}}' \
  --mi-system-assigned \
  --location westeurope \
  --query "identity.principalId" -o tsv)

# 3. Rol Tag Contributor toekennen aan de Managed Identity
az role assignment create \
  --assignee-object-id "$PRINCIPAL_ID" \
  --assignee-principal-type ServicePrincipal \
  --role "Tag Contributor" \
  --scope "$SCOPE" \
  --output none

# 4. Remediëringstaak starten voor bestaande niet-conforme resources
az policy remediation create \
  --name "rem-costcenter-$(date +%Y%m%d%H%M)" \
  --policy-assignment "$ASSIGN_NAAM" \
  --resource-group "$RG_NAAM" \
  --output table
```

## Voorbeeld

```text output
CreatedOn                         Name                       ProvisioningState    ResourceGroup
--------------------------------  -------------------------  -------------------  ----------------
2026-12-09T10:14:22.418201+00:00  rem-costcenter-2026120910  Accepted             rg-platform-prod
```

## Veelvoorkomende fouten

- **Remediëring faalt met `AuthorizationFailed`**: De Managed Identity van de policy assignment heeft niet de rol uit `roleDefinitionIds` op de juiste scope. Controleer met `az role assignment list --assignee <PRINCIPAL_ID>` of de rol actief is.
- **Nieuwe resources krijgen de tag niet direct**: Een `modify`-beleid werkt tijdens creatie, maar na het aanmaken van de roltoewijzing duurt RBAC-propagatie soms enkele minuten voordat de identiteit mag schrijven.
- **Verkeerde `--mode`**: Met `--mode All` worden ook resource groups en sub-resources zonder ondersteuning voor tags geëvalueerd, wat ruis geeft. Gebruik `--mode Indexed` voor tagbeleid.
- **Compliance-status blijft oud tonen**: Azure evalueert beleid periodiek in de achtergrond. Start na een wijziging handmatig een scan met `az policy state trigger-scan`.

## Controle achteraf

Forceer een evaluatiescan en controleer de status van de remediëringstaak en het aantal niet-conforme resources.

```bash safe
az policy remediation list --resource-group rg-platform-prod \
  --query "[].{Naam:name, Status:provisioningState, Geslaagd:deploymentStatus.succeededDeployments, Mislukt:deploymentStatus.failedDeployments}" \
  --output table

az policy state summarize --resource-group rg-platform-prod \
  --query "results.{NietConformResources:nonCompliantResources, NietConformPolicies:nonCompliantPolicies}" \
  --output table
```

---
id: auto-cloud-azure-vm-auto-shutdown-start
title: Azure-VM's automatisch starten en stoppen op schema
category: automatisering
subcategory: Cloud en provisioning
description: Bespaar tot 65% op rekenkosten door ontwikkel- en test-VM's in Azure automatisch te dealloceren buiten werktijd en op basis van tags weer op te starten.
kind: script
platform: Azure / PowerShell 7 / Bash
difficulty: gemiddeld
tech: [Azure, Azure CLI, PowerShell, Azure Automation]
tags: [Azure, VM, auto-shutdown, FinOps, kostenbesparing, Azure Automation, Runbook, deallocate, tags, PowerShell]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-cloud-azure-resource-graph-kql, auto-cloud-finops-unattached-disks-opruimen, auto-cloud-snapshot-backup-retentie-script, secrets-uit-scripts-houden-keuzehulp]
status: practice
errorcodes: []
source: Microsoft Learn Azure VM auto-shutdown & Automation | https://learn.microsoft.com/en-us/azure/automation/automation-solution-vm-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ontwikkel-, test- en acceptatie-VM's draaien vaak 24 uur per dag terwijl teams ze alleen tijdens kantooruren gebruiken. Door VM's buiten werktijd automatisch te **dealloceren** (niet alleen vanuit het OS afsluiten, maar vrijgeven op Azure-niveau) stoppen de uurtarieven voor compute direct. Met ingebouwde auto-shutdown of een tag-gestuurd Azure Automation Runbook automatiseer je zowel het stoppen als het herstarten.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `az vm auto-shutdown` | Stelt native Azure DevTest Labs uitschakelschema in | Snel en zonder extra infrastructuur één VM dagelijks stoppen |
| `Stop-AzVM -Force` | Dealloceert de VM zodat compute-kosten stoppen | Runbook-actie aan het einde van de werkdag |
| `Start-AzVM -NoWait` | Start de VM asynchroon zonder op boot te wachten | Tientallen VM's parallel opstarten om 07:30 |
| `Connect-AzAccount -Identity` | Authenticeert het Runbook zonder wachtwoorden | Veilige uitvoering via System-Assigned Managed Identity |
| Tag `AutoSchedule` | Bepaalt welke VM's onder het schema vallen | Flexibel opt-in/opt-out zonder scriptwijzigingen |
| Rol `Virtual Machine Contributor` | Minimale rechten om VM's te starten en stoppen | Principle of least privilege op resource group-niveau |

## Stappenplan en voorbeeldscript

Voor een snelle uitschakeling zonder Automation Account stel je per VM het ingebouwde schema in via Azure CLI (tijdstip altijd in UTC, bijvoorbeeld `1800` voor 19:00 CET):

```bash change
# Auto-shutdown inschakelen om 18:00 UTC met optionele e-mailmelding
az vm auto-shutdown \
  --resource-group rg-dev-weu \
  --name vm-dev-app01 \
  --time 1800 \
  --email "beheer@voorbeeld.nl" \
  --output table
```

Wil je VM's ook automatisch opstarten en centraal sturen op basis van tags (`AutoSchedule=Kantooruren`), gebruik dan onderstaand PowerShell 7 Runbook in een **Azure Automation Account** met ingeschakelde Managed Identity. Koppel twee Schedules aan hetzelfde Runbook: één met `-Actie Start` (ma-vr 07:30) en één met `-Actie Stop` (ma-vr 19:00).

```powershell change
param(
    [Parameter(Mandatory)]
    [ValidateSet('Start', 'Stop')]
    [string]$Actie,

    [string]$TagNaam = 'AutoSchedule',
    [string]$TagWaarde = 'Kantooruren',

    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

# Wachtwoordloos aanmelden met de Managed Identity van het Automation Account
Connect-AzAccount -Identity | Out-Null

$vms = Get-AzVM -Status | Where-Object {
    $_.Tags -and $_.Tags[$TagNaam] -eq $TagWaarde
}

Write-Output "Gevonden VM's met $TagNaam=$TagWaarde : $($vms.Count)"

foreach ($vm in $vms) {
    $status = $vm.PowerState
    if ($Actie -eq 'Stop' -and $status -eq 'VM running') {
        if ($DryRun) {
            Write-Output "[DRY-RUN] Zou stoppen (dealloceren): $($vm.Name) ($($vm.ResourceGroupName))"
        } else {
            Write-Output "Dealloceren van $($vm.Name)..."
            Stop-AzVM -ResourceGroupName $vm.ResourceGroupName -Name $vm.Name -Force -NoWait | Out-Null
        }
    }
    elseif ($Actie -eq 'Start' -and $status -eq 'VM deallocated') {
        if ($DryRun) {
            Write-Output "[DRY-RUN] Zou starten: $($vm.Name) ($($vm.ResourceGroupName))"
        } else {
            Write-Output "Starten van $($vm.Name)..."
            Start-AzVM -ResourceGroupName $vm.ResourceGroupName -Name $vm.Name -NoWait | Out-Null
        }
    }
    else {
        Write-Output "Overgeslagen: $($vm.Name) heeft al status '$status'."
    }
}
```

## Voorbeeld

```text output
Gevonden VM's met AutoSchedule=Kantooruren : 3
Dealloceren van vm-dev-app01...
Dealloceren van vm-test-api02...
Overgeslagen: vm-dev-db01 heeft al status 'VM deallocated'.
```

## Veelvoorkomende fouten

- **VM gestopt vanuit het OS in plaats van gedealloceerd**: Een `shutdown /s` binnen Windows of Linux zet de VM op `VM stopped`, maar Azure blijft rekenkosten factureren. Gebruik altijd `Stop-AzVM` of `az vm deallocate`.
- **Verwarring tussen UTC en lokale tijd**: `az vm auto-shutdown --time` verwacht UTC. In de zomertijd (CEST, UTC+2) wijkt dit een uur extra af ten opzichte van wintertijd (CET, UTC+1); gebruik in Azure Automation Schedules expliciet de tijdzone `Europe/Amsterdam`.
- **Dynamisch publiek IP-adres wijzigt na herstart**: Na deallocatie vervalt een dynamisch publiek IP-adres. Gebruik een Static Public IP of werk bij voorkeur met privé-IP's en Azure Bastion of VPN.
- **Runbook-timeout bij veel VM's**: Zonder `-NoWait` wacht het script per VM enkele minuten op voltooiing. Met `-NoWait` start of stopt het Runbook alle VM's binnen seconden.

## Controle achteraf

Controleer de actuele energiestatus van alle getagde VM's direct na de geplande uitvoering.

```bash safe
az vm list -d --query "[?tags.AutoSchedule=='Kantooruren'].{Naam:name, RG:resourceGroup, Status:powerState}" --output table
```

---
id: auto-cloud-aws-ssm-run-command-patching
title: EC2-servers beheren en patchen met AWS Systems Manager (SSM)
category: automatisering
subcategory: Cloud en provisioning
description: Linux- en Windows-servers in AWS en on-premises veilig patchen en opdrachten uitvoeren zonder open SSH- of RDP-poorten via AWS Systems Manager.
kind: procedure
platform: AWS / Bash
difficulty: gemiddeld
tech: [AWS, AWS CLI, AWS Systems Manager, Linux]
tags: [AWS, SSM, Systems Manager, EC2, patching, Run Command, Patch Manager, beveiliging, zero-trust, automatisering]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-cloud-aws-tagging-compliance-script, auto-cloud-snapshot-backup-retentie-script, bash-jq-json-verwerken-cli, secrets-uit-scripts-houden-keuzehulp]
status: practice
errorcodes: []
source: AWS Systems Manager User Guide | https://docs.aws.amazon.com/systems-manager/latest/userguide/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Openstaande SSH- (poort 22) en RDP-poorten (poort 3389) vormen een groot aanvalsoppervlak en vereisen beheer van SSH-sleutels of bastion hosts. Met **AWS Systems Manager (SSM)** communiceert de lichtgewicht SSM Agent uitgaand via HTTPS (poort 443) met het AWS-control plane. Hierdoor kun je veilig ad-hoc scripts uitvoeren en geautomatiseerde patchrondes draaien op tientallen EC2-instances tegelijk, volledig gelogd in CloudTrail en IAM-gestuurd.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `AmazonSSMManagedInstanceCore` | AWS Managed IAM Policy voor de instance profile | Vereiste basisrechten zodat de SSM Agent zich kan registreren |
| `AWS-RunShellScript` | SSM-document voor Bash-commando's op Linux | Snelle diagnostiek of configuratiechecks zonder SSH |
| `AWS-RunPatchBaseline` | SSM-document voor scannen en installeren van OS-patches | Gestandaardiseerd patchen per `PatchGroup`-tag |
| `--targets "Key=tag:..."` | Richt opdrachten op groepen instances via tags | Schaalbaar patchen zonder hardcoded instance-ID's |
| `--max-concurrency` / `--max-errors` | Beperkt gelijktijdige uitvoering en stopt bij fouten | Veilige gefaseerde uitrol in productie (`25%` / `1`) |
| `list-command-invocations` | Haalt uitvoer en status per instance op | Controle en auditrapportage na uitvoering |

## Stappenplan en voorbeeldscript

Controleer eerst welke instances online en bereikbaar zijn via SSM. Daarna voer je eerst een niet-destructieve patchscan (`Operation=Scan`) uit op alle servers met de tag `PatchGroup=Linux-Prod`, en pas na controle een gefaseerde installatie.

```bash safe
# 1. Controleer verbonden SSM-instances en agentstatus
aws ssm describe-instance-information \
  --query "InstanceInformationList[*].{ID:InstanceId, Naam:ComputerName, OS:PlatformName, Status:PingStatus, Agent:AgentVersion}" \
  --output table

# 2. Veilige patch-scan uitvoeren (installeert nog niets)
CMD_ID=$(aws ssm send-command \
  --document-name "AWS-RunPatchBaseline" \
  --targets "Key=tag:PatchGroup,Values=Linux-Prod" \
  --parameters 'Operation=Scan' \
  --comment "Maandelijkse pre-patch compliance scan" \
  --query "Command.CommandId" \
  --output text)

echo "Scan gestart met CommandId: $CMD_ID"
```

Wanneer de scan klopt en het onderhoudsvenster open is, start je de gefaseerde patch-installatie met `MaxConcurrency` en `MaxErrors`, zodat maximaal 25% van de vloot tegelijk wordt bijgewerkt en het proces stopt bij een fout.

```bash change
set -euo pipefail

CMD_ID=$(aws ssm send-command \
  --document-name "AWS-RunPatchBaseline" \
  --targets "Key=tag:PatchGroup,Values=Linux-Prod" \
  --parameters 'Operation=Install,RebootOption=RebootIfNeeded' \
  --max-concurrency "25%" \
  --max-errors "1" \
  --timeout-seconds 1800 \
  --comment "Geplande patchronde Linux-Prod" \
  --query "Command.CommandId" \
  --output text)

echo "Patch-installatie gestart: $CMD_ID"

# Wachten tot alle targets zijn afgerond (polling met korte tussenpozen)
while true; do
  STATUS=$(aws ssm list-commands \
    --command-id "$CMD_ID" \
    --query "Commands[0].Status" \
    --output text)
  echo "Huidige status: $STATUS"
  [[ "$STATUS" =~ ^(Success|Failed|Cancelled|TimedOut)$ ]] && break
  sleep 15
done

aws ssm list-command-invocations \
  --command-id "$CMD_ID" \
  --details \
  --query "CommandInvocations[*].{Instance:InstanceId, Status:Status, Samenvatting:CommandPlugins[0].Output}" \
  --output table
```

## Voorbeeld

```text output
---------------------------------------------------------------------------
|                       DescribeInstanceInformation                       |
+-------------+-----------------+---------+-------------------+-----------+
|    Agent    |       ID        |  Naam   |        OS         |  Status   |
+-------------+-----------------+---------+-------------------+-----------+
|  3.3.1230.0 |  i-0a1b2c3d4e5f | web-01  |  Ubuntu           |  Online   |
|  3.3.1230.0 |  i-0f9e8d7c6b5a | web-02  |  Ubuntu           |  Online   |
+-------------+-----------------+---------+-------------------+-----------+

Patch-installatie gestart: 8b4d7a12-3f90-4c6e-91ab-091234abcdef
Huidige status: InProgress
Huidige status: Success
```

## Veelvoorkomende fouten

- **Instance verschijnt niet in `describe-instance-information`**: Controleer drie zaken: (1) de IAM Instance Profile bevat `AmazonSSMManagedInstanceCore`, (2) de SSM Agent draait op het OS, en (3) het subnet heeft uitgaande HTTPS-toegang (NAT Gateway of VPC Interface Endpoints voor `ssm`, `ssmmessages` en `ec2messages`).
- **Onverwachte herstart van applicatieservers**: De standaardoptie `RebootIfNeeded` herstart servers na kernelupdates. Gebruik `RebootOption=NoReboot` als je herstarts apart wilt coördineren binnen een Auto Scaling Group of onderhoudsvenster.
- **Te grote uitvoer wordt afgekapt**: SSM Run Command kapt console-uitvoer af rond 24.000 tekens. Stuur volledige logs naar een S3-bucket met `--output-s3-bucket-name` of naar CloudWatch Logs.
- **Geen matches op `PatchGroup`**: Tag-keys en -waarden zijn hoofdlettergevoelig in AWS; `patchgroup` matcht niet op `PatchGroup`.

## Controle achteraf

Vraag de actuele patch-compliance van alle beheerde instances op via SSM Patch Manager.

```bash safe
aws ssm describe-instance-patch-states \
  --instance-ids i-0a1b2c3d4e5f i-0f9e8d7c6b5a \
  --query "InstancePatchStates[*].{ID:InstanceId, Geinstalleerd:InstalledCount, Ontbrekend:MissingCount, Mislukt:FailedCount, LaatsteScan:OperationEndTime}" \
  --output table
```

---
id: auto-cloud-aws-tagging-compliance-script
title: Verplichte kostentags op AWS-resources controleren met Python
category: automatisering
subcategory: Cloud en provisioning
description: Automatisch alle getagde AWS-resources per regio controleren op verplichte FinOps-tags zoals Owner, CostCenter en Environment met Python en boto3.
kind: script
platform: AWS / Python 3
difficulty: gemiddeld
tech: [AWS, Python, boto3, AWS CLI]
tags: [AWS, tagging, FinOps, compliance, boto3, Python, Resource Groups Tagging API, kostenallocatie, rapportage, governance]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-cloud-azure-policy-remediation-as-code, auto-cloud-finops-unattached-disks-opruimen, auto-cloud-aws-ssm-run-command-patching, secrets-uit-scripts-houden-keuzehulp]
status: practice
errorcodes: []
source: AWS Resource Groups Tagging API & Boto3-documentatie | https://boto3.amazonaws.com/v1/documentation/api/latest/reference/services/resourcegroupstaggingapi.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder consistente kostentags is een AWS-factuur nauwelijks toe te wijzen aan teams, klanten of omgevingen. In plaats van per AWS-dienst (EC2, RDS, S3, Lambda) een apart script te schrijven, gebruik je de **AWS Resource Groups Tagging API**. Met één Python-script op basis van `boto3` controleer je alle relevante resources in één keer op verplichte tags en schrijf je afwijkingen direct weg naar een CSV-rapport voor opvolging.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `resourcegroupstaggingapi` | Centrale AWS-API om tags van diverse diensten op te vragen | Eén script voor EC2, EBS, RDS, S3, Lambda en ECS |
| `get_paginator("get_resources")` | Verwerkt automatisch alle resultaatpagina's | Voorkomt missende resources bij honderden objecten |
| `ResourceTypeFilters` | Beperkt de scan tot specifieke resourcetypes | Focussen op kostenintensieve resources (`ec2:instance`, `rds:db`) |
| `REQUIRED_TAGS` | Lijst met verplichte tagnamen en geldige waarden | Controleren op `Owner`, `CostCenter` en `Environment` |
| IAM-actie `tag:GetResources` | Enige benodigde leesmachtiging voor de audit | Veilig uitvoerbaar met een read-only auditrol |
| Exitcode `1` bij afwijkingen | Laat een CI/CD-pipeline of cron-taak falen op fouten | Geautomatiseerde melding via Slack, Teams of GitHub Actions |

## Stappenplan en voorbeeldscript

Zorg dat `boto3` is geïnstalleerd (`pip install boto3`) en dat je AWS-sessie actief is via `aws sso login` of een IAM-rol (gebruik geen vaste access keys in code). Sla onderstaand script op als `check_aws_tags.py`.

```python safe
import csv
import os
import sys
import boto3
from botocore.exceptions import ClientError

REGION = os.environ.get("AWS_REGION", "eu-west-1")
REQUIRED_TAGS = ("Owner", "CostCenter", "Environment")
ALLOWED_ENVS = {"dev", "test", "acc", "prod"}
OUTPUT_CSV = "aws-tag-compliance.csv"


def controleer_tags(region: str) -> list[dict]:
    client = boto3.client("resourcegroupstaggingapi", region_name=region)
    paginator = client.get_paginator("get_resources")
    afwijkingen = []

    try:
        for page in paginator.paginate(
            ResourceTypeFilters=["ec2:instance", "ec2:volume", "rds:db", "s3"]
        ):
            for resource in page.get("ResourceTagMappingList", []):
                arn = resource["ResourceARN"]
                tags = {t["Key"]: t["Value"].strip() for t in resource.get("Tags", [])}

                ontbrekend = [k for k in REQUIRED_TAGS if not tags.get(k)]
                ongeldig = []
                env_waarde = tags.get("Environment", "").lower()
                if env_waarde and env_waarde not in ALLOWED_ENVS:
                    ongeldig.append(f"Environment={tags['Environment']}")

                if ontbrekend or ongeldig:
                    afwijkingen.append({
                        "Region": region,
                        "ResourceARN": arn,
                        "OntbrekendeTags": ";".join(ontbrekend),
                        "OngeldigeWaarden": ";".join(ongeldig),
                    })
    except ClientError as exc:
        print(f"AWS API-fout in regio {region}: {exc}", file=sys.stderr)
        sys.exit(2)

    return afwijkingen


def main() -> None:
    resultaten = controleer_tags(REGION)
    with open(OUTPUT_CSV, "w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(
            fh,
            fieldnames=["Region", "ResourceARN", "OntbrekendeTags", "OngeldigeWaarden"],
        )
        writer.writeheader()
        writer.writerows(resultaten)

    print(f"Scan voltooid voor {REGION}. Aantal niet-conforme resources: {len(resultaten)}")
    if resultaten:
        print(f"Details opgeslagen in {OUTPUT_CSV}")
        sys.exit(1)


if __name__ == "__main__":
    main()
```

Voer het script uit vanaf de opdrachtregel:

```bash safe
AWS_REGION=eu-west-1 python3 check_aws_tags.py
```

## Voorbeeld

```text output
Scan voltooid voor eu-west-1. Aantal niet-conforme resources: 2
Details opgeslagen in aws-tag-compliance.csv
```

Inhoud van `aws-tag-compliance.csv`:

```text output
Region,ResourceARN,OntbrekendeTags,OngeldigeWaarden
eu-west-1,arn:aws:ec2:eu-west-1:123456789012:instance/i-0a1b2c3d4e5f,CostCenter,
eu-west-1,arn:aws:rds:eu-west-1:123456789012:db:app-db-01,,Environment=staging
```

## Veelvoorkomende fouten

- **Resources zonder enige tag worden gemist**: De Resource Groups Tagging API toont sommige oudere resourcetypes pas zodra ze ooit minimaal één tag hebben gehad. Combineer voor 100% dekking op EC2/EBS met `aws ec2 describe-instances` of AWS Config-regels (`required-tags`).
- **Vergeten van globale diensten zoals S3 en IAM**: S3-buckets zijn globaal maar hun metadata en tags kunnen per regio of in `us-east-1` opduiken. Scan altijd over alle gebruikte regio's in je organisatie.
- **Hoofdletterverschillen in tagnamen**: `owner` en `Owner` zijn voor AWS twee verschillende tags. Normaliseer alleen bij analyse als je dat bewust wilt toestaan, maar rapporteer afwijkende schrijfwijzen zodat AWS Cost Explorer geen dubbele kostenposten toont.
- **Geen `tag:GetResources`-rechten**: Zonder deze machtiging retourneert boto3 een `AccessDeniedException`. Voeg `tag:GetResources` toe aan de gebruikte IAM-rol.

## Controle achteraf

Verifieer een gevonden afwijking direct via de AWS CLI nadat het team de ontbrekende tag heeft toegevoegd, en draai het script opnieuw om te bevestigen dat de exitcode `0` is.

```bash safe
aws resourcegroupstaggingapi get-resources \
  --region eu-west-1 \
  --resource-arn-list "arn:aws:ec2:eu-west-1:123456789012:instance/i-0a1b2c3d4e5f" \
  --query "ResourceTagMappingList[0].Tags" \
  --output table
```

---
id: auto-cloud-storage-lifecycle-rules-iac
title: Storage lifecycle-regels voor Azure Blob en AWS S3 als IaC
category: automatisering
subcategory: Infrastructure as Code
description: Oude logbestanden, exports en back-ups automatisch verplaatsen naar goedkopere opslaglagen en verwijderen via Terraform lifecycle-regels in Azure en AWS.
kind: procedure
platform: Platformonafhankelijk / Terraform
difficulty: gemiddeld
tech: [Terraform, Azure, AWS, HCL]
tags: [Terraform, IaC, Azure Blob Storage, AWS S3, lifecycle, archivering, FinOps, retentie, kostenbesparing, opslag]
wp: [P2-K1-W2, P2-K2-W1]
related: [terraform-iac-concept-basis, terraform-plan-review-drift, auto-cloud-finops-unattached-disks-opruimen, auto-cloud-infracost-pr-kostenraming]
status: practice
errorcodes: []
source: Terraform Registry azurerm & aws providers | https://registry.terraform.io/providers/hashicorp/azurerm/latest/docs/resources/storage_management_policy | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Logbestanden, database-exports en applicatie-artefacten groeien vaak ongemerkt uit tot terabytes in dure Hot- of Standard-opslag. Met **lifecycle management policies** in Terraform leg je declaratief vast dat objecten na bijvoorbeeld 30 dagen naar Cool/Infrequent Access gaan, na 90 dagen naar Archive/Glacier en na 365 dagen definitief worden verwijderd. Omdat de regels in Git staan, zijn bewaartermijnen altijd herleidbaar en identiek over alle omgevingen.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `azurerm_storage_management_policy` | Beheert lifecycle-regels voor een Azure Storage Account | Automatische tiering en opschoning van Azure Block Blobs |
| `aws_s3_bucket_lifecycle_configuration` | Beheert lifecycle-regels voor een AWS S3-bucket | Overgang naar `STANDARD_IA`, `GLACIER` en vervaltermijn |
| `prefix_match` / `filter.prefix` | Beperkt een regel tot specifieke containers of mappen | Alleen `logs/` of `exports/` opschonen, niet `static/` |
| `abort_incomplete_multipart_upload` | Ruimt afgebroken S3-uploads automatisch op | Voorkomt verborgen opslagkosten door mislukte grote uploads |
| `noncurrent_version_expiration` | Verwijdert oude objectversies bij bucket versioning | Beperkt opslaggroei zonder versioning uit te schakelen |
| `terraform plan` | Toont vooraf welke lifecycle-regels wijzigen | Veilige review vóór uitrol op productie-opslag |

## Stappenplan en voorbeeldscript

Voor **Azure Blob Storage** koppel je één `azurerm_storage_management_policy` aan een Storage Account. Onderstaande regel verplaatst blobs in container `logs` na 30 dagen naar Cool, na 90 dagen naar Archive en verwijdert ze na 365 dagen.

```hcl
resource "azurerm_storage_management_policy" "logs_retentie" {
  storage_account_id = azurerm_storage_account.platform.id

  rule {
    name    = "logs-tiering-en-opschoning"
    enabled = true

    filters {
      prefix_match = ["logs/"]
      blob_types   = ["blockBlob"]
    }

    actions {
      base_blob {
        tier_to_cool_after_days_since_modification_greater_than    = 30
        tier_to_archive_after_days_since_modification_greater_than = 90
        delete_after_days_since_modification_greater_than          = 365
      }
      snapshot {
        delete_after_days_since_creation_greater_than = 90
      }
    }
  }
}
```

Voor **AWS S3** definieer je een vergelijkbare configuratie met `aws_s3_bucket_lifecycle_configuration`, inclusief opschoning van onvoltooide multipart uploads na 7 dagen.

```hcl
resource "aws_s3_bucket_lifecycle_configuration" "logs_retentie" {
  bucket = aws_s3_bucket.platform_logs.id

  rule {
    id     = "logs-tiering-en-opschoning"
    status = "Enabled"

    filter {
      prefix = "logs/"
    }

    transition {
      days          = 30
      storage_class = "STANDARD_IA"
    }

    transition {
      days          = 90
      storage_class = "GLACIER"
    }

    expiration {
      days = 365
    }

    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}
```

Valideer en plan de wijziging voordat je deze uitrolt:

```bash safe
terraform fmt -check
terraform validate
terraform plan -out=tfplan
```

## Voorbeeld

```text output
Terraform will perform the following actions:

  # azurerm_storage_management_policy.logs_retentie will be created
  + resource "azurerm_storage_management_policy" "logs_retentie" {
      + id                 = (known after apply)
      + storage_account_id = "/subscriptions/<SUBSCRIPTION_ID>/resourceGroups/rg-prod/providers/Microsoft.Storage/storageAccounts/stplatformprod01"

      + rule {
          + enabled = true
          + name    = "logs-tiering-en-opschoning"
        }
    }

Plan: 1 to add, 0 to change, 0 to destroy.
```

## Veelvoorkomende fouten

- **Hoge vroegtijdige verwijderingskosten bij Archive/Glacier**: Zowel Azure Archive (180 dagen minimum) als AWS S3 Glacier Flexible Retrieval (90 dagen minimum) rekenen een boete als objecten eerder worden verwijderd. Zorg dat `delete`/`expiration` altijd ruimschoots boven de minimale bewaarduur van de gekozen opslaglaag ligt.
- **Vergeten van `filter {}` in AWS S3**: Sinds AWS provider v4 is een `filter`-blok verplicht per regel; een leeg blok `filter {}` past de regel toe op de gehele bucket.
- **Kleine bestanden naar `STANDARD_IA` verplaatsen**: AWS S3 rekent voor `STANDARD_IA` een minimumfacturatie van 128 KB per object. Verplaats duizenden kleine JSON-logjes eerst als gecomprimeerde bundels (`.gz`) of gebruik `object_size_greater_than = 131072`.
- **Overschrijven van handmatige regels**: Een Storage Account of S3-bucket heeft maar één actieve lifecycle-configuratie. Beheer alle regels samen in Terraform zodat handmatige portal-regels niet onverwacht verdwijnen.

## Controle achteraf

Verifieer na `terraform apply` via de cloud-CLI dat de lifecycle-regels daadwerkelijk actief zijn op het opslagaccount of de S3-bucket.

```bash safe
# Controle in Azure
az storage account management-policy show \
  --account-name stplatformprod01 \
  --resource-group rg-prod \
  --query "policy.rules[].{Naam:name, Actief:enabled, Prefix:definition.filters.prefixMatch}" \
  --output table

# Controle in AWS
aws s3api get-bucket-lifecycle-configuration \
  --bucket platform-logs-prod \
  --query "Rules[].{ID:ID, Status:Status, Prefix:Filter.Prefix, VervaltNaDagen:Expiration.Days}" \
  --output table
```

---
id: auto-cloud-finops-unattached-disks-opruimen
title: Ongekoppelde schijven en ongebruikte IP's opsporen via script
category: automatisering
subcategory: Cloud en provisioning
description: Maandelijkse cloudverspilling tegengaan door ongekoppelde managed disks, EBS-volumes en ongebruikte publieke IP-adressen geautomatiseerd op te sporen en te rapporteren.
kind: script
platform: Azure / AWS / Bash
difficulty: beginner
tech: [Azure CLI, AWS CLI, Bash, FinOps]
tags: [FinOps, kostenbesparing, Azure, AWS, managed disks, EBS, Elastic IP, Public IP, opruimen, rapportage]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-cloud-azure-resource-graph-kql, auto-cloud-azure-vm-auto-shutdown-start, auto-cloud-aws-tagging-compliance-script, bash-jq-json-verwerken-cli]
status: practice
errorcodes: []
source: Microsoft Learn & AWS FinOps-documentatie | https://learn.microsoft.com/en-us/azure/cost-management-billing/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een VM wordt verwijderd, blijven de gekoppelde OS-schijf, dataschijven en het publieke IP-adres vaak achter als "weesresources" (*orphaned resources*). Zowel Azure als AWS blijven deze schijven en gereserveerde publieke IPv4-adressen elke maand volledig doorbelasten. Met een vast auditscript spoor je deze verspilling wekelijks op, markeer je kandidaten met een datumtag en verwijder je ze pas veilig na controle.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `diskState=='Unattached'` (Azure) | Filtert Managed Disks zonder gekoppelde VM | Opsporen van achtergebleven Premium/Standard SSD's |
| `ipConfiguration==null` (Azure) | Filtert Public IP's zonder NIC of Load Balancer | Opsporen van ongebruikte publieke IPv4-adressen |
| `status=available` (AWS EBS) | Filtert EBS-volumes die aan geen enkele EC2 hangen | Opsporen van achtergebleven `gp3`-/`io2`-volumes |
| `AssociationId==null` (AWS EIP) | Filtert Elastic IP's zonder koppeling | Direct besparen op het AWS IPv4-uurtarief |
| Quarantaine-tag `CleanupCandidate` | Markeert resources vóór daadwerkelijke verwijdering | Voorkomt dataverlies bij tijdelijk ontkoppelde schijven |
| `--output json` + `jq` | Produceert machine-leesbare rapporten | Automatische samenvatting van totale verspilde GB's |

## Stappenplan en voorbeeldscript

Gebruik onderstaand read-only rapportagescript voor **Azure** om alle ongekoppelde schijven en losse publieke IP-adressen in de actieve subscription overzichtelijk in beeld te brengen, inclusief de totale opslagcapaciteit.

```bash safe
set -euo pipefail

echo "=== Azure: Ongekoppelde Managed Disks ==="
az disk list \
  --query "[?diskState=='Unattached'].{Naam:name, ResourceGroup:resourceGroup, GrootteGB:diskSizeGb, SKU:sku.name, Locatie:location}" \
  --output table

TOTAAL_GB=$(az disk list --query "[?diskState=='Unattached'].diskSizeGb" -o json | jq 'add // 0')
echo "Totaal ongekoppelde schijfruimte: ${TOTAAL_GB} GB"

echo ""
echo "=== Azure: Ongekoppelde Public IP-adressen ==="
az network public-ip list \
  --query "[?ipConfiguration==null].{Naam:name, ResourceGroup:resourceGroup, IP:ipAddress, SKU:sku.name, Locatie:location}" \
  --output table
```

Voor **AWS** gebruik je een vergelijkbaar script per regio voor losse EBS-volumes en ongebruikte Elastic IP's:

```bash safe
set -euo pipefail
REGIO="${AWS_REGION:-eu-west-1}"

echo "=== AWS (${REGIO}): Ongekoppelde EBS-volumes ==="
aws ec2 describe-volumes \
  --region "$REGIO" \
  --filters "Name=status,Values=available" \
  --query "Volumes[*].{VolumeId:VolumeId, GrootteGB:Size, Type:VolumeType, Aangemaakt:CreateTime}" \
  --output table

echo ""
echo "=== AWS (${REGIO}): Ongekoppelde Elastic IP-adressen ==="
aws ec2 describe-addresses \
  --region "$REGIO" \
  --query "Addresses[?AssociationId==null].{AllocId:AllocationId, PublicIp:PublicIp}" \
  --output table
```

Verwijder gevonden schijven nooit blindelings in dezelfde run. Markeer ze eerst met een tag (`CleanupCandidate=<DATUM>`) zodat eigenaren bijvoorbeeld 14 dagen de tijd hebben om bezwaar te maken of een snapshot te bewaren.

```bash change
# Voorbeeld: een geverifieerde ongekoppelde Azure-schijf eerst markeren vóór latere opschoning
DATUM=$(date +%Y-%m-%d)
az disk update \
  --resource-group rg-dev-weu \
  --name disk-old-app01-data \
  --set tags.CleanupCandidate="$DATUM" \
  --output none

echo "Schijf gemarkeerd met CleanupCandidate=${DATUM}"
```

## Voorbeeld

```text output
=== Azure: Ongekoppelde Managed Disks ===
Naam                  ResourceGroup    GrootteGB  SKU             Locatie
--------------------  ---------------  ---------  --------------  ----------
disk-old-app01-data   rg-dev-weu       256        Premium_LRS     westeurope
disk-test-sql-log     rg-test-weu      128        StandardSSD_LRS westeurope
Totaal ongekoppelde schijfruimte: 384 GB

=== Azure: Ongekoppelde Public IP-adressen ===
Naam             ResourceGroup    IP              SKU       Locatie
---------------  ---------------  --------------  --------  ----------
pip-temp-bastion rg-dev-weu       20.105.40.12    Standard  westeurope
```

## Veelvoorkomende fouten

- **Tijdelijk ontkoppelde schijven direct verwijderen**: Soms ontkoppelt een beheerder een schijf voor herstel of gebruikt AKS/Kubernetes een Persistent Volume Claim die tijdelijk niet gekoppeld is. Controleer altijd de `managedBy`-status, Kubernetes-tags (`kubernetes.io-created-for-pvc-name`) en de leeftijd van de schijf.
- **Alleen één subscription of regio scannen**: De meeste verspilling verstopt zich in oude sandbox-subscriptions of vergeten testregio's. Itereer over alle actieve subscriptions (`az account list`) of gebruik Azure Resource Graph.
- **Vergeten van snapshots bij verwijdering**: Als je voor de zekerheid een snapshot maakt voordat je een dure Premium SSD verwijdert, vergeet dan niet een vervaldatum-tag mee te geven zodat snapshots niet voor altijd blijven liggen.
- **IPv4-kosten onderschatten**: Zowel Azure als AWS rekenen voor elk toegewezen publiek IPv4-adres, ook wanneer het niet aan een draaiende VM hangt.

## Controle achteraf

Draai het rapportagescript opnieuw na het opruimen van goedgekeurde weesresources en bevestig dat het totaal aantal ongekoppelde GB's en IP's is gedaald naar nul (of alleen bewust geparkeerde uitzonderingen bevat).

```bash safe
az disk list --query "[?diskState=='Unattached'] | length(@)" -o tsv
```

---
id: auto-cloud-snapshot-backup-retentie-script
title: Geautomatiseerde VM-schijfsnapshots met tag-gebaseerde retentie
category: automatisering
subcategory: Cloud en provisioning
description: Incrementele Azure-schijfsnapshots aanmaken voor getagde VM's en verlopen snapshots automatisch opruimen op basis van een retentietag met PowerShell.
kind: script
platform: Azure / PowerShell 7
difficulty: gemiddeld
tech: [Azure, PowerShell, Az.Compute]
tags: [Azure, snapshot, back-up, retentie, PowerShell, Az.Compute, tags, automatisering, schijven, herstel]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-cloud-azure-vm-auto-shutdown-start, auto-cloud-finops-unattached-disks-opruimen, auto-cloud-azure-resource-graph-kql, secrets-uit-scripts-houden-keuzehulp]
status: practice
errorcodes: []
source: Microsoft Learn Az.Compute Snapshot-documentatie | https://learn.microsoft.com/en-us/powershell/module/az.compute/new-azsnapshot | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorafgaand aan grote wijzigingen, applicatie-upgrades of voor lichtgewicht ontwikkelomgevingen wil je snel incrementele schijfsnapshots maken zonder zware back-upkluizen te configureren. Zonder automatisch opschoonmechanisme stapelen snapshots zich echter maandenlang op. Met een PowerShell-script op basis van `Az.Compute` maak je incrementele snapshots voor alle schijven met de tag `SnapshotRetentieDagen` en ruim je verlopen snapshots veilig op met ondersteuning voor `-WhatIf`.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `New-AzSnapshotConfig -Incremental` | Configureert een incrementele snapshot (alleen delta's) | Lage opslagkosten vergeleken met volledige snapshots |
| `New-AzSnapshot` | Maakt de snapshot aan in de opgegeven resource group | Automatisch aanmaken per OS- of dataschijf |
| Tag `SnapshotRetentieDagen` | Stelt op de bronschijf het aantal bewaardagen in | Bijvoorbeeld `7` voor test en `14` voor acceptatie |
| Tag `Vervaldatum` (`yyyy-MM-dd`) | Slaat de uiterste bewaardatum op de snapshot zelf op | Simpele en betrouwbare retentiecontrole zonder rekenfouten |
| `SupportsShouldProcess` (`-WhatIf`) | Simuleert aanmaken en verwijderen zonder wijzigingen | Veilig testen voordat het script in een geplande taak draait |
| `Remove-AzSnapshot -Force` | Verwijdert verlopen snapshots zonder interactieve prompt | Onbeheerde uitvoering in Azure Automation of CI/CD |

## Stappenplan en voorbeeldscript

Sla onderstaand script op als `Invoke-AzSnapshotRetentie.ps1`. Het script doorzoekt alle Managed Disks met de tag `SnapshotRetentieDagen`, maakt een incrementele snapshot met de tag `BeheerdDoor=SnapshotScript` en `Vervaldatum`, en verwijdert daarna uitsluitend snapshots die door dit script zijn aangemaakt en waarvan de vervaldatum is verstreken.

```powershell change
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)]
    [string]$SnapshotResourceGroup,

    [string]$RetentieTag = 'SnapshotRetentieDagen'
)

$ErrorActionPreference = 'Stop'
$vandaag = (Get-Date).Date
$tijdstempel = Get-Date -Format 'yyyyMMdd-HHmm'

# 1. Incrementele snapshots aanmaken voor getagde schijven
$schijven = Get-AzDisk | Where-Object {
    $_.Tags -and $_.Tags.ContainsKey($RetentieTag)
}

foreach ($schijf in $schijven) {
    $retentieDagen = 0
    if (-not [int]::TryParse($schijf.Tags[$RetentieTag], [ref]$retentieDagen) -or $retentieDagen -lt 1) {
        Write-Warning "Ongeldige retentiewaarde op schijf $($schijf.Name); overgeslagen."
        continue
    }

    $vervaldatum = $vandaag.AddDays($retentieDagen).ToString('yyyy-MM-dd')
    $snapNaam = "snap-$($schijf.Name)-$tijdstempel"
    if ($snapNaam.Length -gt 80) {
        $snapNaam = $snapNaam.Substring(0, 80)
    }

    $snapTags = @{
        BeheerdDoor = 'SnapshotScript'
        BronSchijf  = $schijf.Name
        Vervaldatum = $vervaldatum
    }

    if ($PSCmdlet.ShouldProcess($snapNaam, "Incrementele snapshot aanmaken (vervalt op $vervaldatum)")) {
        $config = New-AzSnapshotConfig `
            -SourceUri $schijf.Id `
            -Location $schijf.Location `
            -CreateOption Copy `
            -Incremental `
            -Tag $snapTags

        New-AzSnapshot `
            -Snapshot $config `
            -SnapshotName $snapNaam `
            -ResourceGroupName $SnapshotResourceGroup | Out-Null

        Write-Output "Aangemaakt: $snapNaam (vervalt op $vervaldatum)"
    }
}

# 2. Verlopen snapshots veilig opruimen
$bestaandeSnapshots = Get-AzSnapshot -ResourceGroupName $SnapshotResourceGroup | Where-Object {
    $_.Tags -and $_.Tags['BeheerdDoor'] -eq 'SnapshotScript' -and $_.Tags.ContainsKey('Vervaldatum')
}

foreach ($snap in $bestaandeSnapshots) {
    $verval = [datetime]::MinValue
    if ([datetime]::TryParseExact($snap.Tags['Vervaldatum'], 'yyyy-MM-dd', $null, 'None', [ref]$verval)) {
        if ($verval -lt $vandaag) {
            if ($PSCmdlet.ShouldProcess($snap.Name, "Verlopen snapshot verwijderen (vervallen op $($snap.Tags['Vervaldatum']))")) {
                Remove-AzSnapshot -ResourceGroupName $SnapshotResourceGroup -SnapshotName $snap.Name -Force | Out-Null
                Write-Output "Verwijderd: $($snap.Name)"
            }
        }
    }
}
```

Test het script eerst altijd in simulatiemodus:

```powershell safe
./Invoke-AzSnapshotRetentie.ps1 -SnapshotResourceGroup 'rg-snapshots-weu' -WhatIf
```

## Voorbeeld

```text output
What if: Performing the operation "Incrementele snapshot aanmaken (vervalt op 2026-12-16)" on target "snap-disk-app01-os-20261209-2200".
What if: Performing the operation "Verlopen snapshot verwijderen (vervallen op 2026-12-08)" on target "snap-disk-app01-os-20261201-2200".
```

## Veelvoorkomende fouten

- **Crash-consistent vs. applicatie-consistent**: Een schijfsnapshot op een draaiende databaseserver is alleen crash-consistent. Gebruik voor SQL Server, PostgreSQL of Active Directory in productie liever Azure Backup (met VSS/pre-post scripts) of native database-dumps.
- **Snapshotnaam langer dan 80 tekens**: Azure weigert snapshotnamen boven de 80 tekens. Kort de naam altijd gecontroleerd in zoals in het voorbeeldscript.
- **Handmatige snapshots per ongeluk verwijderen**: Filter bij het opruimen altijd strikt op een eigen eigendomstag zoals `BeheerdDoor=SnapshotScript`, zodat handmatig gemaakte noodsnapshots onaangeroerd blijven.
- **Vergeten van `-Incremental`**: Zonder de schakelaar `-Incremental` maakt Azure een volledige kopie van de gehele schijfgrootte, waardoor opslagkosten snel oplopen.

## Controle achteraf

Controleer de aangemaakte snapshots, hun type (`Incremental`) en hun vervaldatum in de snapshot-resource group.

```powershell safe
Get-AzSnapshot -ResourceGroupName 'rg-snapshots-weu' |
    Select-Object Name, Incremental, DiskSizeGB, @{N='Vervaldatum';E={$_.Tags['Vervaldatum']}} |
    Format-Table -AutoSize
```

---
id: auto-cloud-cross-account-oidc-federation
title: Wachtwoordloze CI/CD naar Azure, AWS en GCP met OIDC
category: automatisering
subcategory: CI/CD
description: Statische cloud-sleutels uit CI/CD-pipelines elimineren door kortlevende OIDC-tokens via Workload Identity Federation in te richten voor Azure, AWS en GCP.
kind: procedure
platform: Platformonafhankelijk / GitHub Actions
difficulty: gevorderd
tech: [GitHub Actions, OIDC, Azure, AWS, GCP]
tags: [OIDC, Workload Identity Federation, CI/CD, GitHub Actions, Azure, AWS, GCP, beveiliging, wachtwoordloos, DevSecOps]
wp: [P2-K1-W2, P2-K2-W1]
related: [github-actions-oidc-workload-authenticatie, secrets-uit-scripts-houden-keuzehulp, ci-cd-github-actions-basis, auto-cloud-infracost-pr-kostenraming]
status: practice
errorcodes: []
source: GitHub Docs OpenID Connect in cloud providers | https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/about-security-hardening-with-openid-connect | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Langlevende client secrets, AWS Access Keys en GCP JSON service-accountbestanden in CI/CD-secrets zijn een groot beveiligingsrisico en vereisen periodieke rotatie. Met **OpenID Connect (OIDC) Workload Identity Federation** geeft de CI/CD-runner (zoals GitHub Actions) een cryptografisch ondertekend, kortlevend JWT-token af dat de cloudprovider direct vertrouwt. De pipeline wisselt dit token in voor tijdelijke cloud-credentials zonder dat er ooit een statisch wachtwoord wordt opgeslagen.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `permissions: id-token: write` | Geeft de GitHub Actions-job recht om een OIDC-token op te vragen | Verplichte instelling in elke workflow die OIDC gebruikt |
| `sub`-claim (`repo:org/repo:environment:prod`) | Identificeert exact welke repo, branch of omgeving mag aanmelden | Voorkomt dat een feature-branch toegang krijgt tot productie |
| AWS IAM OIDC Provider + Trust Policy | Koppelt `token.actions.githubusercontent.com` aan een IAM Role | Wachtwoordloze `AssumeRoleWithWebIdentity` voor AWS |
| Azure Federated Identity Credential | Koppelt OIDC `subject` aan een App Registration of Managed Identity | Wachtwoordloze `azure/login@v2` zonder client secret |
| GCP Workload Identity Pool & Provider | Vertaalt GitHub OIDC-claims naar een GCP Service Account | Wachtwoordloze `google-github-actions/auth@v2` zonder JSON-key |
| GitHub Environment (`production`) | Dwingt goedkeuring (reviewers) af vóór uitgifte van het token | Extra beveiligingslaag rond productie-deployments |

## Stappenplan en voorbeeldscript

Richt eerst de vertrouwensrelatie (*trust*) in bij de cloudprovider. Onderstaand voorbeeld maakt een **Federated Credential** aan op een bestaande Azure App Registration, strikt beperkt tot de GitHub Environment `production` van één repository.

```bash change
# Azure: Federated Credential koppelen aan bestaande App Registration
APP_OBJECT_ID="<AZURE_APP_OBJECT_ID>"

az ad app federated-credential create \
  --id "$APP_OBJECT_ID" \
  --parameters '{
    "name": "github-prod-deploy",
    "issuer": "https://token.actions.githubusercontent.com",
    "subject": "repo:mijn-org/infra-platform:environment:production",
    "description": "GitHub Actions OIDC voor productie-omgeving",
    "audiences": ["api://AzureADTokenExchange"]
  }'
```

Voor **AWS** vertrouwt de IAM Role (via het trust policy) alleen tokens van jouw repository en omgeving:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<AWS_ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:mijn-org/infra-platform:environment:production"
        }
      }
    }
  ]
}
```

In `.github/workflows/multi-cloud-oidc.yml` meld je vervolgens wachtwoordloos aan bij Azure, AWS en GCP met alleen niet-geheime ID's uit repository-variabelen (`vars.*`):

```yaml
name: Multi-cloud OIDC verificatie

on:
  workflow_dispatch:

permissions:
  id-token: write
  contents: read

jobs:
  verify-cloud-access:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - name: Inloggen op Azure via OIDC
        uses: azure/login@v2
        with:
          client-id: ${{ vars.AZURE_CLIENT_ID }}
          tenant-id: ${{ vars.AZURE_TENANT_ID }}
          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}

      - name: Azure-identiteit controleren
        run: az account show --query "{Naam:name, Tenant:tenantId}" -o table

      - name: Inloggen op AWS via OIDC
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::${{ vars.AWS_ACCOUNT_ID }}:role/github-prod-deploy
          aws-region: eu-west-1

      - name: AWS-identiteit controleren
        run: aws sts get-caller-identity

      - name: Inloggen op GCP via OIDC
        uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: projects/${{ vars.GCP_PROJECT_NUMBER }}/locations/global/workloadIdentityPools/github-pool/providers/github-provider
          service_account: deploy-sa@${{ vars.GCP_PROJECT_ID }}.iam.gserviceaccount.com

      - name: GCP-identiteit controleren
        run: gcloud auth list --filter=status:ACTIVE --format="value(account)"
```

## Voorbeeld

```text output
Naam              Tenant
----------------  ------------------------------------
sub-platform-prod 11111111-2222-3333-4444-555555555555

{
    "UserId": "AROAEXAMPLE1234567890:GitHubActions",
    "Account": "123456789012",
    "Arn": "arn:aws:sts::123456789012:assumed-role/github-prod-deploy/GitHubActions"
}

deploy-sa@platform-prod-01.iam.gserviceaccount.com
```

## Veelvoorkomende fouten

- **Foutmelding `AADSTS70021` of `Not authorized to perform sts:AssumeRoleWithWebIdentity`**: De `subject`-claim in de cloudconfiguratie komt niet exact overeen met de workflow-context. Zodra een job `environment: production` gebruikt, verandert de `sub`-claim van `ref:refs/heads/main` naar `environment:production`.
- **Te ruime wildcard in AWS Trust Policy**: Een voorwaarde zoals `repo:mijn-org/*` geeft elke repository en elke pull request binnen de organisatie toegang tot de rol. Beperk de `sub`-claim altijd tot specifieke repositories én branches of environments.
- **Vergeten van `permissions: id-token: write`**: Zonder deze expliciete permissie weigert GitHub Actions een OIDC-token uit te geven aan de cloud-login-actie.
- **Oude statische keys blijven bestaan**: Verwijder oude `AWS_SECRET_ACCESS_KEY`, Azure client secrets en GCP JSON-sleutels zodra OIDC is geverifieerd, anders blijft het oude risico bestaan.

## Controle achteraf

Controleer in Azure, AWS en GCP dat er geen actieve statische sleutels meer aan de deploy-identiteit gekoppeld zijn.

```bash safe
# Azure: controleer dat er geen actieve wachtwoorden (client secrets) bestaan
az ad app credential list --id "<AZURE_APP_OBJECT_ID>" --output table

# AWS: controleer dat het trust policy alleen de beoogde OIDC-provider bevat
aws iam get-role --role-name github-prod-deploy --query "Role.AssumeRolePolicyDocument" --output json
```

---
id: auto-cloud-infracost-pr-kostenraming
title: Terraform cloudkosten automatisch tonen in Pull Requests met Infracost
category: automatisering
subcategory: CI/CD
description: Voorkom onverwachte cloudrekeningen door bij elke Pull Request automatisch het maandelijkse kostenverschil van Terraform-wijzigingen te berekenen en te plaatsen met Infracost.
kind: procedure
platform: Platformonafhankelijk / GitHub Actions
difficulty: gemiddeld
tech: [Infracost, Terraform, GitHub Actions, FinOps]
tags: [Infracost, Terraform, FinOps, Pull Request, CI/CD, GitHub Actions, kostenraming, IaC, cloudkosten, shift-left]
wp: [P2-K1-W2, P2-K2-W1]
related: [terraform-iac-concept-basis, terraform-plan-review-drift, ci-cd-github-actions-basis, auto-cloud-storage-lifecycle-rules-iac]
status: practice
errorcodes: []
source: Infracost-documentatie | https://www.infracost.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kostenverrassingen in de cloud ontstaan vaak al tijdens codeontwikkeling, bijvoorbeeld wanneer een engineer per ongeluk een `Standard_E16s_v5`-VM of een `db.r6g.4xlarge`-database in Terraform kiest. Met **Infracost** verschuif je kostenbewustzijn naar voren (*Shift-Left FinOps*): lokaal én automatisch in elke Pull Request berekent Infracost het verwachte maandbedrag vóórdat `terraform apply` wordt uitgevoerd.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `infracost breakdown` | Berekent de volledige maandkosten van een Terraform-map | Nulmeting (`infracost-base.json`) van de `main`-branch maken |
| `infracost diff` | Vergelijkt huidige branch met een basisbestand | Exacte kostenstijging of -besparing van een PR berekenen |
| `infracost comment github` | Plaatst of werkt één samenvattende PR-commentaar bij | Overzichtelijke kostentabel direct in de GitHub Pull Request |
| `--behavior update` | Werkt een bestaande PR-comment bij in plaats van spammen | Schone PR-tijdlijn bij meerdere commits |
| `infracost-usage.yml` | Specificeert geschat verbruik (GB uitgaand verkeer, API-calls) | Realistische raming voor gebruiksafhankelijke diensten (S3, NAT) |
| `INFRACOST_API_KEY` | Authenticeert tegen de Infracost Cloud Pricing API | Opslaan als GitHub Actions Secret (nooit in Git zetten) |

## Stappenplan en voorbeeldscript

Lokaal kun je de kostenraming direct testen nadat je Infracost hebt geïnstalleerd en aangemeld (`infracost auth login` of via omgevingsvariabele `INFRACOST_API_KEY`).

```bash safe
# Volledige maandelijkse kostenraming van de huidige Terraform-map
infracost breakdown --path ./infra/prod --format table

# Kostenverschil vergelijken met een eerder opgeslagen basisbestand
infracost diff \
  --path ./infra/prod \
  --compare-to infracost-base.json \
  --format table
```

Voeg daarna `.github/workflows/infracost-pr.yml` toe aan je repository. De workflow berekent eerst de kosten van de doelbranch (`base`), daarna het verschil met de PR-branch en plaatst automatisch een overzichtelijke tabel in de Pull Request.

```yaml
name: Infracost PR-kostenraming

on:
  pull_request:
    paths:
      - 'infra/**'

permissions:
  contents: read
  pull-requests: write

jobs:
  infracost:
    name: Bereken Terraform kostenimpact
    runs-on: ubuntu-latest
    env:
      INFRACOST_API_KEY: ${{ secrets.INFRACOST_API_KEY }}
    steps:
      - name: Infracost installeren
        uses: infracost/actions/setup@v3
        with:
          api-key: ${{ secrets.INFRACOST_API_KEY }}

      - name: Doelbranch (base) uitchecken
        uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.base.ref }}

      - name: Basis-kostenraming genereren
        run: |
          infracost breakdown --path=infra/prod \
            --format=json \
            --out-file=/tmp/infracost-base.json

      - name: Pull Request-branch uitchecken
        uses: actions/checkout@v4

      - name: Kostenverschil berekenen
        run: |
          infracost diff --path=infra/prod \
            --compare-to=/tmp/infracost-base.json \
            --format=json \
            --out-file=/tmp/infracost-diff.json

      - name: Kostenraming in Pull Request plaatsen
        run: |
          infracost comment github \
            --path=/tmp/infracost-diff.json \
            --repo="${{ github.repository }}" \
            --pull-request="${{ github.event.pull_request.number }}" \
            --github-token="${{ secrets.GITHUB_TOKEN }}" \
            --behavior=update
```

## Voorbeeld

```text output
Project: infra/prod

+ azurerm_linux_virtual_machine.app
  +$140.16

    + Instance usage (pay as you go, Standard_D4s_v5)
      +$140.16

~ azurerm_managed_disk.data
  +$19.71 ($19.71 -> $39.42)

    ~ Storage (P10 -> P15, LRS)
      +$19.71

Monthly cost change for infra/prod
Amount:  +$159.87 ($412.50 -> $572.37)
Percent: +39%
```

## Veelvoorkomende fouten

- **PR-comment faalt met `403 Resource not accessible by integration`**: De workflow mist `permissions: pull-requests: write`. Voeg deze machtiging expliciet toe op workflow- of jobniveau.
- **Gebruiksafhankelijke resources tonen `$0.00`**: Voor diensten zoals AWS Lambda, S3-verkeer of Azure NAT Gateway data-overdracht weet Terraform het maandelijkse verbruik niet. Gebruik een `infracost-usage.yml` en geef die mee via `--usage-file`.
- **Gevoelige waarden via Terraform-variabelen**: Infracost analyseert HCL-code zonder cloud-credentials nodig te hebben. Gebruik `--terraform-var-file=prod.tfvars` alleen met niet-geheime variabelenbestanden.
- **Verkeerde valuta in rapportage**: Standaard rapporteert Infracost in USD. Stel indien gewenst `infracost configure set currency EUR` in voor eurobedragen.

## Controle achteraf

Open een test-Pull Request waarin je een VM-SKU of schijfgrootte aanpast onder `infra/` en controleer of de GitHub Actions-job groen eindigt en precies één bijgewerkte kostenraming als commentaar in de PR verschijnt.

```bash safe
# Lokale configuratie en API-verbinding controleren
infracost --version
infracost configure get currency
```
