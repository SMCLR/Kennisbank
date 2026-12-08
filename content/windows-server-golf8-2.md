---
id: windows-server-entra-id-dynamic-groups-regels
title: Entra ID Dynamic Groups en lidmaatschapsregels beheren
category: windows-server
subcategory: Cloud en Identity
description: Gebruikers en apparaten automatisch indelen in Microsoft Entra ID-groepen met dynamische lidmaatschapsregels, syntaxis en Microsoft Graph PowerShell.
kind: procedure
platform: Microsoft Entra ID / Intune / Exchange Online / Azure
difficulty: gemiddeld
tech: [Entra ID, PowerShell]
tags: [entra id, dynamic groups, dynamische groepen, membership rules, lidmaatschapsregels, microsoft graph, security group, m365 group, autopilot, group-based licensing, regelbuilder]
wp: [B1-K2-W1, B1-K2-W2]
related: [entra-id-gebruikers-groepen-graph, entra-conditional-access-concept, intune-apparaatbeheer-concept, windows-server-intune-app-protection-policies-byod]
status: practice
errorcodes: []
source: Microsoft Learn Entra / Intune / Azure Documentatie | https://learn.microsoft.com/en-us/entra/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Dynamic Groups** in Microsoft Entra ID worden gebruikers of apparaten automatisch lid gemaakt en weer verwijderd op basis van attribuutregels. Hiermee automatiseer je licentietoewijzing (Group-Based Licensing), Conditional Access-beleid, Intune-configuratieprofielen en Teams-toegang zonder handmatig groepsbeheer.

## Opbouw van lidmaatschapsregels

Een dynamische regel gebruikt de syntaxis `object.attribuut -operator "waarde"`. Je kiest bij het aanmaken tussen **Dynamic User** of **Dynamic Device**; je mag gebruikers- en apparaatattributen niet combineren in één regel.

| Onderdeel | Voorbeeld | Werking |
| :--- | :--- | :--- |
| Gelijk / ongelijk | `(user.department -eq "IT") -and (user.accountEnabled -eq true)` | Alleen actieve gebruikers van afdeling IT |
| Voorvoegsel | `(device.displayName -startsWith "LAP-NL-")` | Apparaten waarvan de naam begint met `LAP-NL-` |
| Lijstcontrole | `(user.country -in ["NL", "BE"])` | Gebruikers in Nederland of België |
| Autopilot Group Tag | `(device.devicePhysicalIds -any (_ -eq "[OrderID]:Finance"))` | Windows Autopilot-apparaten met Group Tag `Finance` |
| Reguliere expressie | `(user.userPrincipalName -match "^svc-.*@contoso\.nl$")` | Serviceaccounts met voorvoegsel `svc-` |

> [!VERIFIEER]
> Voor dynamische groepen is minimaal een **Microsoft Entra ID P1**-licentie vereist voor elke unieke gebruiker die lid is van één of meer dynamische groepen. De menustructuur in `entra.microsoft.com` (`Identity` -> `Groups` -> `All groups` -> `Validate Rules`) kan per tenant-update licht wijzigen.

## Dynamische groep aanmaken met Microsoft Graph PowerShell

Controleer eerst welke attribuutwaarden gebruikers of apparaten daadwerkelijk bezitten voordat je een regel activeert.

```powershell safe
# Verbind met leesrechten om gebruikersattributen te controleren
Connect-MgGraph -Scopes "User.Read.All", "Group.Read.All"

# Controleer afdeling en accountstatus van voorbeeldgebruikers
Get-MgUser -Filter "department eq 'IT'" -Property DisplayName,UserPrincipalName,Department,AccountEnabled |
    Select-Object DisplayName, UserPrincipalName, Department, AccountEnabled
```

Maak daarna een dynamische beveiligingsgroep aan. Zet `MembershipRuleProcessingState` op `On` om de evaluatie direct te starten, of op `Paused` tijdens onderhoud.

```powershell change admin
# Verbind met schrijfrechten voor groepen
Connect-MgGraph -Scopes "Group.ReadWrite.All"

$rule = '(user.department -eq "IT") -and (user.accountEnabled -eq true)'

New-MgGroup `
    -DisplayName "SG-Dyn-Afdeling-IT" `
    -Description "Actieve medewerkers van afdeling IT" `
    -MailEnabled:$false `
    -MailNickname "sg-dyn-afdeling-it" `
    -SecurityEnabled:$true `
    -GroupTypes @("DynamicMembership") `
    -MembershipRule $rule `
    -MembershipRuleProcessingState "On"
```

***

## Voorbeeld

Na het aanmaken en uitvoeren van `Validate Rules` in het Entra-portaal of het opvragen van de groepsstatus via Graph zie je de actieve regel en de automatisch gekoppelde leden:

```text output
DisplayName                   : SG-Dyn-Afdeling-IT
Id                            : 8a1f3c20-4b91-4d7e-9c12-10f9d2a8e411
GroupTypes                    : {DynamicMembership}
MembershipRule                : (user.department -eq "IT") -and (user.accountEnabled -eq true)
MembershipRuleProcessingState : On

Leden (geëvalueerd na 2 minuten):
- j.devries@contoso.nl   (Department: IT, AccountEnabled: True)
- s.bakker@contoso.nl    (Department: IT, AccountEnabled: True)
Uitgesloten bij Validate Rules:
- oud.stagiair@contoso.nl (Department: IT, AccountEnabled: False -> regel faalt op accountEnabled)
```

## Veelvoorkomende fouten

- **Gebruikers- en apparaatattributen mengen**: `user.department` en `device.deviceOSType` in dezelfde regel geeft een validatiefout; maak aparte Dynamic User- en Dynamic Device-groepen.
- **Geblokkeerde accounts vergeten uit te sluiten**: zonder `(user.accountEnabled -eq true)` blijven uitgeschakelde accounts licenties of toegang vasthouden.
- **Verkeerde operator gebruiken**: `-contains` werkt op deelstrings of collecties maar kan onverwachte matches geven (zoals `IT` in `Kwaliteit`); gebruik `-eq` of `-startsWith` voor exacte filtering.
- **Te snel conclusies trekken**: verwerking van een nieuwe of gewijzigde regel duurt meestal enkele minuten, maar kan bij grote tenants tot 24 uur duren.

## Controle achteraf

Controleer de verwerkingsstatus en het daadwerkelijke ledenbestand nadat de evaluatie is afgerond:

```powershell safe
$grp = Get-MgGroup -Filter "displayName eq 'SG-Dyn-Afdeling-IT'" -Property Id,DisplayName,MembershipRule,MembershipRuleProcessingState
$grp | Format-List DisplayName, MembershipRuleProcessingState, MembershipRule
Get-MgGroupMember -GroupId $grp.Id | ForEach-Object { $_.AdditionalProperties.userPrincipalName }
```

- Test minimaal één verwachte match en één niet-match via **Validate Rules** in het Microsoft Entra admin center.
- Controleer bij Group-Based Licensing op het tabblad **Licenses** of er geen toewijzingsfouten openstaan.

---
id: windows-server-intune-app-protection-policies-byod
title: Intune App Protection Policies (MAM) voor BYOD inrichten
category: windows-server
subcategory: Endpointbeheer
description: Bedrijfsgegevens in Microsoft 365-apps op persoonlijke BYOD-apparaten beveiligen met Intune App Protection Policies, databeperkingen en selective wipe.
kind: procedure
platform: Microsoft Entra ID / Intune / Exchange Online / Azure
difficulty: gemiddeld
tech: [Intune, Entra ID, PowerShell]
tags: [intune, mam, app protection policies, byod, mobile application management, data protection, selective wipe, conditional launch, conditional access, ios, android, bedrijfsgegevens]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [intune-apparaatbeheer-concept, entra-conditional-access-concept, windows-server-entra-id-dynamic-groups-regels, windows-server-exchange-online-transport-rules-mailflow]
status: practice
errorcodes: []
source: Microsoft Learn Entra / Intune / Azure Documentatie | https://learn.microsoft.com/en-us/entra/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Intune App Protection Policies (MAM)** beveilig je bedrijfsdata op app-niveau op onbeheerde privéapparaten (**BYOD**), zonder het volledige toestel in MDM in te schrijven. Medewerkers behouden privacy op hun persoonlijke apps, terwijl zakelijke e-mail en bestanden binnen beheerde Microsoft 365-apps (zoals Outlook, Teams en OneDrive) afgeschermd blijven.

## Kerninstellingen van een App Protection Policy

Een App Protection Policy bestaat uit drie hoofdonderdelen die je apart voor **iOS/iPadOS** en **Android** configureert en koppelt aan een gebruikersgroep.

| Beleidsonderdeel | Belangrijke instelling | Aanbevolen BYOD-waarde |
| :--- | :--- | :--- |
| Data protection | Backup org data to iTunes/iCloud of Google | `Block` |
| Data protection | Send org data to other apps | `Policy managed apps` |
| Data protection | Restrict cut, copy, and paste | `Policy managed apps with paste in` |
| Data protection | Encrypt org data | `Require` |
| Access requirements | PIN for access + Biometrics | `Require` (minimaal 6 cijfers) |
| Access requirements | Offline grace period (block / wipe) | `720` min blokkeren / `90` dagen wissen |
| Conditional launch | Jailbroken/rooted devices | `Block access` (optioneel `Wipe data`) |
| Conditional launch | Min OS version | Actuele ondersteunde iOS/Android-versie |

> [!VERIFIEER]
> App Protection Policies vereisen een geschikte licentie (zoals **Microsoft Intune Plan 1**, **Microsoft 365 Business Premium** of **E3/E5**). Op Android moet de gebruiker de app **Intune Company Portal** installeren als broker (zonder in te loggen voor MDM-inschrijving); op iOS vervult **Microsoft Authenticator** deze rol. Menunamen in `intune.microsoft.com` (`Apps` -> `Protection`) kunnen wijzigen.

## Beleid inrichten en Selective Wipe uitvoeren

Volg voor een standaard BYOD-uitrol deze vaste volgorde zodat MAM-beleid ook daadwerkelijk wordt afgedwongen bij aanmelden:

```text safe
1. Intune admin center -> Apps -> Protection -> Create -> iOS/iPadOS (herhaal voor Android).
2. Kies Target to apps on: "All app types" of filter op "Unmanaged" (BYOD).
3. Selecteer de zakelijke apps: Microsoft Outlook, Teams, OneDrive, Edge, Word, Excel.
4. Stel Data protection, Access requirements (PIN) en Conditional launch in.
5. Wijs het beleid toe aan een Entra ID-gebruikersgroep (bijv. SG-BYOD-Gebruikers).
6. Maak in Entra ID een Conditional Access-beleid voor Cloud Apps (Office 365) met
   Grant-controle "Require app protection policy" voor iOS en Android.
```

Vertrekt een medewerker of raakt een privételefoon kwijt, dan voer je een **Selective Wipe** uit. Alleen de zakelijke app-data wordt gewist; privéfoto's en persoonlijke apps blijven intact.

```powershell change admin
# Verbind met Microsoft Graph voor Intune MAM-beheer
Connect-MgGraph -Scopes "DeviceManagementApps.ReadWrite.All", "User.Read.All"

# Zoek de gebruiker en actieve MAM-registraties op
$user = Get-MgUser -Filter "userPrincipalName eq 'm.jansen@contoso.nl'"
$regs = Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/users/$($user.Id)/managedAppRegistrations"
$regs.value | Select-Object id, appIdentifier, deviceName, lastSyncDateTime

# Stuur een Selective Wipe-verzoek naar alle MAM-apps van deze gebruiker (vervang <reg-id>)
$body = @{
    userId = $user.Id
    managedAppRegistrationId = "<reg-id>"
} | ConvertTo-Json

Invoke-MgGraphRequest -Method POST `
    -Uri "https://graph.microsoft.com/v1.0/deviceAppManagement/managedAppRegistrations('<reg-id>')/wipeManagedAppRegistrationsByDeviceTag" `
    -Body $body -ContentType "application/json"
```

***

## Voorbeeld

In Intune (`Apps` -> `Monitor` -> `App protection status`) controleer je of het BYOD-toestel succesvol is ingecheckt en beschermd wordt:

```text output
Gebruiker          : m.jansen@contoso.nl
App                : Microsoft Outlook (iOS)
Apparaatstatus     : Unmanaged (BYOD)
Beleidsnaam        : APP-iOS-BYOD-Standaard
Status             : Checked in (Protected)
Laatste check-in   : 2026-12-06 09:14 UTC
PIN vereist        : Ja (Biometrie toegestaan)
Copy/Paste blokkade: Actief (alleen binnen Policy managed apps)
```

## Veelvoorkomende fouten

- **Company Portal vergeten op Android**: zonder geïnstalleerde Company Portal-app kan Android het MAM-beleid niet toepassen en blijft aanmelden hangen.
- **Geen Conditional Access gekoppeld**: zonder Conditional Access-regel met `Require app protection policy` kan een gebruiker zakelijke mail ook toevoegen aan de standaard Apple Mail- of Gmail-app en het MAM-beleid omzeilen.
- **MDM Wipe verwarren met MAM Selective Wipe**: een volledige MDM-wipe zet het hele toestel terug naar fabrieksinstellingen; op BYOD gebruik je uitsluitend **App selective wipe**.
- **Te strenge app-targetfilters**: als een gebruiker zowel een beheerde zakelijke telefoon als een BYOD-tablet heeft, filter dan op apparaatstatus (`Managed` vs. `Unmanaged`) om conflicterende PIN-regels te voorkomen.

## Controle achteraf

- Open Outlook op een test-BYOD-toestel en controleer of de melding verschijnt dat de organisatie de gegevens in deze app beveiligt en een app-PIN vraagt.
- Probeer zakelijke tekst vanuit Outlook te kopiëren naar een persoonlijke notitie-app; dit moet worden geblokkeerd met de melding dat organisatiegegevens hier niet mogen worden geplakt.
- Controleer in `Apps` -> `Monitor` -> `App selective wipe` of een test-wipe de status **Completed** bereikt zodra de app opnieuw wordt geopend.

---
id: windows-server-exchange-online-transport-rules-mailflow
title: Exchange Online Transport Rules en mailflow beheren
category: windows-server
subcategory: Cloud en Identity
description: Inkomend en uitgaand e-mailverkeer in Exchange Online inspecteren, aanpassen of blokkeren met Transport Rules, prioriteiten en Message Trace.
kind: procedure
platform: Microsoft Entra ID / Intune / Exchange Online / Azure
difficulty: gemiddeld
tech: [Exchange Online, PowerShell]
tags: [exchange online, transport rules, mailflow, mail flow rules, exo, external banner, disclaimer, message trace, powershell, exchange admin center, e-mailbeveiliging, bijlagen blokkeren]
wp: [B1-K2-W1, B1-K2-W2]
related: [exchange-online-mailbox-beheer, entra-id-gebruikers-groepen-graph, windows-server-intune-app-protection-policies-byod, windows-server-entra-id-dynamic-groups-regels]
status: practice
errorcodes: []
source: Microsoft Learn Entra / Intune / Azure Documentatie | https://learn.microsoft.com/en-us/entra/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Transport Rules** (Mail Flow Rules) in Exchange Online controleer en bewerk je e-mailberichten tijdens het transport, nog voordat ze in de mailbox belanden of de organisatie verlaten. Veelgebruikte toepassingen zijn het waarschuwen bij externe afzenders, blokkeren van risicovolle bijlagen (`.iso`, `.vbs`, `.js`) en het toevoegen van een verplichte disclaimer.

## Onderdelen en verwerkingsvolgorde

Exchange Online verwerkt actieve regels strikt op volgorde van **Priority** (`0` is de hoogste prioriteit). Zodra een regel met `StopRuleProcessing` overeenkomt, worden lagere regels overgeslagen.

| Onderdeel | PowerShell-parameter | Functie |
| :--- | :--- | :--- |
| Voorwaarde (Condition) | `-FromScope NotInOrganization` | Bepaalt op welke e-mails de regel van toepassing is |
| Actie (Action) | `-RejectMessageReasonText`, `-ApplyHtmlDisclaimerLocation` | Voert blokkade, waarschuwing, omleiding of header-aanpassing uit |
| Uitzondering (Exception) | `-ExceptIfSenderDomainIs` | Sluit vertrouwde afzenders, scanners of SaaS-diensten uit |
| Modus (Mode) | `-Mode Audit` of `-Mode Enforce` | Test eerst zonder impact (`Audit`) voordat je live afdwingt (`Enforce`) |
| Prioriteit | `-Priority 0` + `-StopRuleProcessing $true` | Bepaalt de volgorde en voorkomt dubbele verwerking |

> [!VERIFIEER]
> Voor een eenvoudige externe afzender-tag in Outlook raadt Microsoft tegenwoordig `Set-ExternalInOutlook -Enabled $true` aan in plaats van een HTML-banner via Transport Rules (die digitale handtekeningen en leesbaarheid kan verstoren). Wijzigingen in het Exchange Admin Center (`admin.exchange.microsoft.com` -> `Mail flow` -> `Rules`) kunnen tot 30 minuten duren om volledig actief te worden.

## Transport Rules aanmaken en beheren met PowerShell

Inventariseer eerst bestaande regels en hun prioriteiten om conflicten te voorkomen.

```powershell safe
# Verbind met Exchange Online
Connect-ExchangeOnline -UserPrincipalName beheerder@contoso.nl

# Toon alle bestaande Transport Rules op volgorde van prioriteit
Get-TransportRule |
    Sort-Object Priority |
    Format-Table Priority, Name, State, Mode -AutoSize
```

Maak een nieuwe regel aan die gevaarlijke bijlagen van externe afzenders eerst in `Audit`-modus logt en zet deze na validatie om naar `Enforce`.

```powershell change admin
# Blokkeer risicovolle bijlagen van buiten de organisatie (eerst testen in Audit-modus)
New-TransportRule -Name "Blokkeer-Risicovolle-Bijlagen-Extern" `
    -FromScope NotInOrganization `
    -AttachmentExtensionMatchesWords @("iso", "vbs", "js", "hta", "scr") `
    -RejectMessageReasonText "Bijlage geblokkeerd wegens bedrijfsbeleid. Neem contact op met IT." `
    -RejectMessageEnhancedStatusCode "5.7.1" `
    -ExceptIfSenderDomainIs @("vertrouwdepartner.nl") `
    -Mode Audit `
    -Priority 0 `
    -StopRuleProcessing $true

# Na controle van Message Trace: regel definitief afdwingen
Set-TransportRule -Identity "Blokkeer-Risicovolle-Bijlagen-Extern" -Mode Enforce
```

***

## Voorbeeld

Met `Get-MessageTrace` en `Get-MessageTraceDetail` controleer je exact of een testbericht door de Transport Rule is geraakt en wat de actie was:

```text output
Received            SenderAddress          RecipientAddress     Status  Subject
--------            -------------          ----------------     ------  -------
2026-12-06 10:22:14 extern@voorbeeld.com   info@contoso.nl      Failed  Factuur bijlage

Event   : Fail
Action  : RejectMessage
Detail  : Matched Transport Rule 'Blokkeer-Risicovolle-Bijlagen-Extern' (Priority: 0).
          550 5.7.1 Bijlage geblokkeerd wegens bedrijfsbeleid. Neem contact op met IT.
```

## Veelvoorkomende fouten

- **Direct op Enforce zetten**: test nieuwe regels altijd eerst in `Audit`-modus en controleer via Message Trace of legitieme zakelijke mail niet wordt geblokkeerd.
- **Verkeerde prioriteit of vergeten uitzonderingen**: een algemene blokkeerregel met prioriteit `0` kan automatische factuur- of monitoringsmails stoppen als je geen `ExceptIfSenderDomainIs` of uitzonderingsgroep opneemt.
- **Mail-loops veroorzaken**: een regel die berichten doorstuurt naar een adres dat via een andere regel weer terugstuurt leidt tot een NDR-fout (`5.4.6 Hop count exceeded`).
- **Te veel of te grote regex-patronen**: complexe reguliere expressies vertragen de mailflow en kunnen de maximale regellimiet overschrijden.

## Controle achteraf

Verstuur een gecontroleerde testmail en verifieer de verwerking via PowerShell:

```powershell safe
$trace = Get-MessageTrace -SenderAddress "extern@voorbeeld.com" -StartDate (Get-Date).AddHours(-2) -EndDate (Get-Date)
$trace | Select-Object Received, SenderAddress, RecipientAddress, Status, Subject
$trace | ForEach-Object {
    Get-MessageTraceDetail -MessageTraceId $_.MessageTraceId -RecipientAddress $_.RecipientAddress |
        Select-Object Date, Event, Action, Detail
}
```

- Controleer in het Exchange Admin Center bij **Reports** -> **Mail flow** -> **Exchange transport rule report** of het aantal hits overeenkomt met de verwachting.

---
id: windows-server-azure-key-vault-secrets-certificaten
title: Azure Key Vault secrets, keys en certificaten beheren
category: windows-server
subcategory: Azure
description: Wachtwoorden, connection strings, cryptografische sleutels en TLS-certificaten veilig opslaan en autoriseren in Azure Key Vault met Azure RBAC en Managed Identity.
kind: procedure
platform: Microsoft Entra ID / Intune / Exchange Online / Azure
difficulty: gevorderd
tech: [Azure, Entra ID, PowerShell]
tags: [azure key vault, secrets, certificaten, keys, rbac, managed identity, soft delete, purge protection, az cli, powershell, geheimenbeheer, encryptie]
wp: [B1-K2-W1, P2-K2-W1]
related: [azure-basisbegrippen-resourcegroepen-vm, entra-id-gebruikers-groepen-graph, windows-server-azure-monitor-log-analytics-agent, entra-conditional-access-concept]
status: practice
errorcodes: []
source: Microsoft Learn Entra / Intune / Azure Documentatie | https://learn.microsoft.com/en-us/entra/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

**Azure Key Vault** biedt centrale, versleutelde opslag voor geheimen (wachtwoorden, API-keys, connection strings), cryptografische sleutels en TLS/SSL-certificaten. Door applicaties en scripts via **Managed Identity** en **Azure RBAC** toegang te geven voorkom je dat gevoelige inloggegevens in code of configuratiebestanden belanden.

## Objecttypen en RBAC-rollen

Microsoft adviseert het **Azure RBAC**-toegangsmodel in plaats van de oudere *Vault Access Policies*, zodat rechten granulair per rol en eventueel per specifiek secret worden beheerd.

| Object / Rol | Doel en bereik | Typisch gebruik |
| :--- | :--- | :--- |
| **Secret** | Versleutelde tekst tot 25 KB | SQL connection string, API-token, servicewachtwoord |
| **Key** | Cryptografische RSA/EC-sleutel (software of HSM) | Schijfversleuteling (ADE), token-ondertekening |
| **Certificate** | X.509-certificaat inclusief levenscyclus en verlenging | HTTPS/TLS voor App Service, Application Gateway |
| `Key Vault Secrets User` | Alleen-lezen op secret-waarden (data plane) | Managed Identity van een VM of webapplicatie |
| `Key Vault Secrets Officer` | Aanmaken, bijwerken en verwijderen van secrets | Beheerder of automatiseringspipeline |
| `Key Vault Certificates Officer` | Beheren en importeren van certificaten | Infrastructuur- of securitybeheerder |

> [!VERIFIEER]
> **Soft Delete** staat standaard aan (bewaartermijn 7 tot 90 dagen) zodat per ongeluk verwijderde vaults of secrets herstelbaar zijn. **Purge Protection** voorkomt definitief wissen tijdens die bewaartermijn, maar kan na inschakelen niet meer worden uitgeschakeld. Kies de SKU **Premium** alleen wanneer HSM-beschermde sleutels (FIPS 140-2/3) vereist zijn.

## Key Vault en secrets beheren met PowerShell en Azure CLI

Maak een nieuwe Key Vault aan met RBAC-autorisatie en Purge Protection, wijs jezelf een data-plane rol toe en sla een secret op met een vervaldatum.

```powershell change admin
# Meld aan op Azure en selecteer het juiste abonnement
Connect-AzAccount

# Maak Key Vault aan met RBAC en Purge Protection (naam moet wereldwijd uniek zijn)
New-AzKeyVault -VaultName "kv-prod-infra-01" `
    -ResourceGroupName "rg-prod-security" `
    -Location "westeurope" `
    -Sku Standard `
    -EnableRbacAuthorization `
    -EnablePurgeProtection `
    -SoftDeleteRetentionInDays 90

# Sla een secret op met een einddatum voor periodieke rotatie
$secretValue = ConvertTo-SecureString "VervangDoorSterkWachtwoord!" -AsPlainText -Force
$expires = (Get-Date).AddMonths(6)

Set-AzKeyVaultSecret -VaultName "kv-prod-infra-01" `
    -Name "Sql-App-ConnectionString" `
    -SecretValue $secretValue `
    -Expires $expires
```

Met Azure CLI controleer je veilig de metadata (versie, status en vervaldatum) van secrets en certificaten zonder de geheime inhoud op het scherm te tonen.

```bash safe
# Overzicht van alle secrets en hun vervaldatum (zonder waarden te tonen)
az keyvault secret list --vault-name kv-prod-infra-01 \
  --query "[].{Naam:name, Actief:attributes.enabled, Verloopt:attributes.expires}" \
  --output table

# Overzicht van certificaten in dezelfde Key Vault
az keyvault certificate list --vault-name kv-prod-infra-01 \
  --query "[].{Certificaat:name, Actief:attributes.enabled, Verloopt:attributes.expires}" \
  --output table
```

***

## Voorbeeld

Uitvoer van het metadata-overzicht waarmee je tijdig bijna verlopen secrets en certificaten opspoort:

```text output
Naam                      Actief    Verloopt
------------------------  --------  -------------------------
Sql-App-ConnectionString  True      2027-06-06T09:30:00+00:00
Backup-Api-Token          True      2027-01-15T00:00:00+00:00

Certificaat               Actief    Verloopt
------------------------  --------  -------------------------
tls-portal-contoso-nl     True      2027-03-20T23:59:59+00:00
```

## Veelvoorkomende fouten

- **Geen toegang ondanks Owner- of Contributor-rol**: abonnementrollen beheren alleen de *management plane*; voor het lezen of schrijven van secrets heb je expliciet een Key Vault data-plane RBAC-rol nodig (zoals `Key Vault Secrets Officer`).
- **Naamconflict na verwijderen**: door Soft Delete blijft de naam van een verwijderde Key Vault gereserveerd totdat de bewaartermijn verloopt of een purge plaatsvindt (indien Purge Protection uit staat).
- **Secrets in scripts of logs printen**: vermijd `Write-Host` op ontsleutelde waarden en gebruik waar mogelijk **Managed Identity** in plaats van een Service Principal met client secret.
- **Firewall blokkeert Azure-diensten**: schakel bij netwerkbeperkingen de optie *Allow trusted Microsoft services to bypass this firewall* in als Azure Backup of App Service de vault moet benaderen.

## Controle achteraf

Verifieer de beveiligingsinstellingen van de vault en test of alleen geautoriseerde identiteiten het secret kunnen ophalen:

```powershell safe
Get-AzKeyVault -VaultName "kv-prod-infra-01" |
    Select-Object VaultName, EnableRbacAuthorization, EnableSoftDelete, SoftDeleteRetentionInDays, EnablePurgeProtection

Get-AzKeyVaultSecret -VaultName "kv-prod-infra-01" -Name "Sql-App-ConnectionString" |
    Select-Object Name, Enabled, Created, Expires
```

- Controleer onder **Diagnostic settings** of `AuditEvent`-logs worden doorgestuurd naar een Log Analytics Workspace voor controle op ongeautoriseerde toegangspogingen.

---
id: windows-server-azure-monitor-log-analytics-agent
title: Azure Monitor, Log Analytics en Azure Monitor Agent (AMA) inrichten
category: windows-server
subcategory: Azure
description: Windows Event Logs en prestatiemetingen centraal verzamelen in een Log Analytics Workspace met de Azure Monitor Agent, Data Collection Rules en KQL.
kind: procedure
platform: Microsoft Entra ID / Intune / Exchange Online / Azure
difficulty: gevorderd
tech: [Azure, PowerShell]
tags: [azure monitor, log analytics, workspace, ama, azure monitor agent, dcr, data collection rule, kql, windows event log, azure arc, monitoring, alerting]
wp: [B1-K2-W2, P2-K2-W1]
related: [azure-basisbegrippen-resourcegroepen-vm, windows-server-azure-key-vault-secrets-certificaten, windows-server-entra-id-dynamic-groups-regels, entra-id-gebruikers-groepen-graph]
status: practice
errorcodes: []
source: Microsoft Learn Entra / Intune / Azure Documentatie | https://learn.microsoft.com/en-us/entra/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Azure Monitor** en een **Log Analytics Workspace** verzamel, analyseer en alarmeer je centraal op Windows Event Logs, beveiligingsgebeurtenissen en prestatiemetingen van zowel Azure VM's als on-premises Windows Servers (via Azure Arc). De moderne **Azure Monitor Agent (AMA)** werkt samen met **Data Collection Rules (DCR)** zodat je per servergroep nauwkeurig bepaalt welke data wordt ingestuurd.

## Architectuur van Azure Monitor met AMA

In tegenstelling tot de verouderde MMA-agent gebruikt AMA geen gedeelde workspace-sleutel meer, maar de **Managed Identity** van de server en gecentraliseerde verzamelregels.

| Component | Functie | Belangrijk detail |
| :--- | :--- | :--- |
| **Log Analytics Workspace** | Centrale opslag- en query-omgeving | Gegevens worden doorzocht met Kusto Query Language (KQL) |
| **Azure Monitor Agent (AMA)** | Agent op de Windows Server (`AzureMonitorWindowsAgent`) | Vervangt de oude MMA/OMS-agent |
| **Data Collection Rule (DCR)** | Definieert bronnen (Event Logs, Perf Counters) en bestemming | Eén DCR is koppelbaar aan meerdere servers |
| **Managed Identity** | Identiteit waarmee de VM zich authenticeert bij Azure Monitor | Vereist voor veilige communicatie zonder statische keys |
| **Alert Rule** | Proactieve waarschuwing op KQL-resultaat of metric | Kan mail, Teams-bericht of webhook sturen via Action Group |

> [!VERIFIEER]
> De klassieke **Log Analytics Agent (MMA/OMS)** is per augustus 2024 uitgefaseerd; gebruik voor nieuwe en bestaande servers altijd **Azure Monitor Agent (AMA)** met Data Collection Rules. Voor on-premises Windows Servers is eerst een koppeling via **Azure Arc-enabled Servers** vereist. Let op de kosten per opgenomen GB (ingestion) en het gekozen tabelplan (*Analytics* vs. *Basic*).

## AMA installeren, DCR koppelen en logs bevragen met KQL

Installeer de AMA-extensie op een Azure Windows Server VM (met ingeschakelde System-Assigned Managed Identity) en koppel een bestaande Data Collection Rule.

```powershell change admin
# Zorg dat System-Assigned Managed Identity actief is op de VM
Update-AzVM -ResourceGroupName "rg-prod-infra" `
    -VM (Get-AzVM -ResourceGroupName "rg-prod-infra" -Name "vm-win-app01") `
    -IdentityType SystemAssigned

# Installeer de Azure Monitor Agent-extensie voor Windows
Set-AzVMExtension -ResourceGroupName "rg-prod-infra" `
    -VMName "vm-win-app01" `
    -Location "westeurope" `
    -Name "AzureMonitorWindowsAgent" `
    -Publisher "Microsoft.Azure.Monitor" `
    -Type "AzureMonitorWindowsAgent" `
    -TypeHandlerVersion "1.0" `
    -EnableAutomaticUpgrade $true

# Koppel de Data Collection Rule (DCR) aan de VM
$vm = Get-AzVM -ResourceGroupName "rg-prod-infra" -Name "vm-win-app01"
$dcr = Get-AzDataCollectionRule -ResourceGroupName "rg-prod-monitoring" -Name "dcr-win-events-prod"

New-AzDataCollectionRuleAssociation -AssociationName "assoc-win-app01" `
    -ResourceUri $vm.Id `
    -DataCollectionRuleId $dcr.Id
```

Gebruik daarna **KQL** in het tabblad **Logs** van je Log Analytics Workspace om de verbinding (`Heartbeat`) en kritieke Windows-fouten (`Event`) te controleren:

```text safe
// Controleer of servers actief hartslagen sturen (laatste 15 minuten)
Heartbeat
| where TimeGenerated > ago(15m)
| summarize LaatsteHeartbeat = max(TimeGenerated) by Computer, Category, Version
| order by LaatsteHeartbeat desc

// Zoek kritieke fouten en waarschuwingen in het System- en Application-logboek
Event
| where TimeGenerated > ago(24h)
| where EventLevelName in ("Error", "Critical")
| summarize Aantal = count() by Computer, EventLog, Source, EventID
| order by Aantal desc
```

***

## Voorbeeld

Resultaat van de KQL-queries in de Log Analytics Workspace nadat AMA en de DCR actief zijn:

```text output
[Heartbeat - laatste 15 minuten]
Computer        Category             Version     LaatsteHeartbeat
--------------  -------------------  ----------  -------------------------
vm-win-app01    Azure Monitor Agent  1.28.0.0    2026-12-06T11:04:12Z
srv-onprem-dc1  Azure Monitor Agent  1.28.0.0    2026-12-06T11:03:58Z

[Event - fouten afgelopen 24 uur]
Computer        EventLog     Source                        EventID  Aantal
--------------  -----------  ----------------------------  -------  ------
vm-win-app01    System       Service Control Manager       7031     2
srv-onprem-dc1  Application  NTDS General                  1003     1
```

## Veelvoorkomende fouten

- **AMA geïnstalleerd maar geen logs zichtbaar**: zonder gekoppelde **Data Collection Rule (DCR)** stuurt AMA alleen een heartbeat en geen Event Logs of performance counters.
- **Managed Identity ontbreekt**: zonder System- of User-Assigned Managed Identity op de Azure VM kan AMA geen token ophalen en faalt de gegevensoverdracht.
- **Onverwacht hoge kosten door te brede DCR**: het verzamelen van alle `Information`-events uit `Security` of korte 10-seconden performance-intervallen op tientallen servers jaagt de datavolumes snel omhoog; filter met XPath in de DCR op relevante Event ID's.
- **Uitgaande firewall blokkeert on-premises server**: Azure Arc en AMA vereisen uitgaand HTTPS-verkeer (`TCP 443`) naar de Azure Monitor- en ingestion-endpoints.

## Controle achteraf

Controleer de status van de VM-extensie en de gekoppelde DCR via PowerShell:

```powershell safe
Get-AzVMExtension -ResourceGroupName "rg-prod-infra" `
    -VMName "vm-win-app01" `
    -Name "AzureMonitorWindowsAgent" |
    Select-Object Name, ProvisioningState, TypeHandlerVersion

Get-AzDataCollectionRuleAssociation -ResourceUri (Get-AzVM -ResourceGroupName "rg-prod-infra" -Name "vm-win-app01").Id |
    Select-Object Name, DataCollectionRuleId
```

- Verifieer in Log Analytics dat `Heartbeat` een tijdstip van minder dan 5 minuten geleden toont en dat test-events uit het Windows Event Log binnen enkele minuten verschijnen.
