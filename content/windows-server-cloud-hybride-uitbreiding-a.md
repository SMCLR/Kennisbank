---
id: entra-id-app-registrations-enterprise-apps
title: Entra ID App Registrations en Enterprise Applications beheren
category: windows-server
subcategory: entra-id
description: Het verschil tussen App Registrations en Enterprise Applications begrijpen en toepassen voor SSO, OAuth2-rechten en veilige app-integratie in Microsoft Entra ID.
kind: concept
platform: Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Graph, PowerShell, OAuth 2.0, SAML]
tags: [entra id, app registration, enterprise application, service principal, application object, oauth2, oidc, saml, single sign-on, api permissions, client secret, certificaat]
wp: [P2-K1-W2, P2-K2-W2, B1-K2-W2]
related: [entra-id-gebruikers-groepen-graph, entra-id-pim-privileged-identity-management, adcs-enterprise-ca-concept-installatie, azure-basisbegrippen-resourcegroepen-vm]
status: official
errorcodes: []
source: Microsoft Learn - Application and service principal objects | https://learn.microsoft.com/entra/identity-platform | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je een SaaS-pakket, interne webapplicatie of automatiseringsscript koppelt aan Microsoft Entra ID voor Single Sign-On (SSO) of API-toegang, kom je twee begrippen tegen in het beheerportaal: **App registrations** en **Enterprise applications**. Je gebruikt dit onderscheid om te bepalen waar je authenticatieprotocollen en geheimen configureert, en waar je gebruikerstoewijzing en Conditional Access afdwingt.

## Architectuur en kernverschillen

Elke gekoppelde applicatie in Entra ID bestaat onder de motorkap uit een blauwdruk (**Application Object**) en een lokale vertegenwoordiging in een tenant (**Service Principal**).

| Kenmerk | App Registration (Application Object) | Enterprise Application (Service Principal) |
| :--- | :--- | :--- |
| **Rol in Entra ID** | Globale blauwdruk en definitie van de app | Lokale instantie van de app binnen jouw tenant |
| **Aantal per app** | Altijd 1 (staat in de home-tenant van de ontwikkelaar) | 1 per tenant die de applicatie gebruikt |
| **Wat stel je hier in?** | Redirect URI's, Client Secrets, certificaten, aangevraagde API-permissions | Gebruikers- en groepstoewijzing, SAML SSO, admin consent, Conditional Access |
| **Typisch gebruik** | Eigen maatwerksoftware, PowerShell/Graph-scripts | SaaS-apps uit de galerij (bijv. Salesforce, Topdesk) en toegangsbeheer |
| **Object-ID in Graph** | `Id` onder `Get-MgApplication` ( plus gedeelde `AppId`) | `Id` onder `Get-MgServicePrincipal` (verwijst naar dezelfde `AppId`) |

> [!VERIFIEER] Voor sommige functies onder Enterprise Applications, zoals automatische SCIM user provisioning en groepsgebaseerde toewijzing, is een Microsoft Entra ID P1- of P2-licentie (of Microsoft 365 Business Premium / E3 / E5) vereist. Controleer altijd welke licentie actief is in de tenant.

### Delegated versus Application Permissions

Bij het toekennen van API-rechten (bijvoorbeeld op Microsoft Graph) kies je tussen twee typen machtigingen:

* **Delegated permissions**: De app handelt namens een ingelogde gebruiker. De effectieve toegang is de doorsnede van wat de gebruiker mag en wat de app mag (bijvoorbeeld `User.Read`).
* **Application permissions**: De app draait zelfstandig op de achtergrond als daemon of gepland script zonder ingelogde gebruiker (bijvoorbeeld `User.Read.All`). Dit vereist altijd **Admin consent** van een gemachtigde beheerder en bij voorkeur authenticatie met een certificaat in plaats van een gedeeld wachtwoord (client secret).

### Registratie en gekoppelde Service Principal aanmaken met Graph PowerShell

Met de Microsoft Graph PowerShell SDK maak je eerst de App Registration aan en direct daarna de bijbehorende Service Principal in je eigen tenant:

```powershell change admin
Connect-MgGraph -Scopes "Application.ReadWrite.All"

# 1. Maak het globale Application Object (App Registration) aan
$app = New-MgApplication -DisplayName "Contoso-Urenportaal-Sync" `
    -SignInAudience "AzureADMyOrg"

# 2. Maak de lokale Service Principal (Enterprise Application) aan en dwing toewijzing af
$sp = New-MgServicePrincipal -AppId $app.AppId
Update-MgServicePrincipal -ServicePrincipalId $sp.Id -AppRoleAssignmentRequired:$true
```

Door `-AppRoleAssignmentRequired:$true` in te stellen op de Enterprise Application voorkom je dat willekeurige medewerkers in de tenant kunnen aanmelden bij de applicatie zonder expliciete groeps- of gebruikerstoewijzing.

## Voorbeeld

Op beheerserver `SRV-01.contoso.local` (`10.20.10.5`) controleert een systeembeheerder van `contoso.onmicrosoft.com` hoe de applicatie voor het interne urenportaal in zowel App Registrations als Enterprise Applications geregistreerd staat, inclusief verloopdatum van referenties.

```powershell safe
Get-MgApplication -Filter "displayName eq 'Contoso-Urenportaal-Sync'" |
    Select-Object DisplayName, AppId, Id, SignInAudience
Get-MgServicePrincipal -Filter "displayName eq 'Contoso-Urenportaal-Sync'" |
    Select-Object DisplayName, AppId, Id, AppRoleAssignmentRequired, AccountEnabled
```

```text output
DisplayName              AppId                                Id                                   SignInAudience
-----------              -----                                --                                   --------------
Contoso-Urenportaal-Sync 4a91f210-88b1-4c23-9e12-001122334455 91bc0012-3310-4f88-a100-5566778899aa AzureADMyOrg

DisplayName              AppId                                Id                                   AppRoleAssignmentRequired AccountEnabled
-----------              -----                                --                                   ------------------------- --------------
Contoso-Urenportaal-Sync 4a91f210-88b1-4c23-9e12-001122334455 f771d900-12ab-48c1-8899-bbccddeeff00 True                      True
```

Merk op dat `AppId` (de Client ID) exact gelijk is bij beide objecten, terwijl het interne `Id` (Object ID) verschilt tussen de blauwdruk en de tenant-instantie.

## Veelvoorkomende fouten

* **Object ID en Application (Client) ID door elkaar halen**: In scripts en OAuth2-configuraties vul je bijna altijd de `AppId` (Client ID) in, terwijl Azure RBAC-roltoewijzingen en Graph-beheeracties op rechten juist het `Id` van de **Service Principal** verwachten.
* **Client secrets met lange looptijd zonder monitoring**: Een verlopen client secret legt achtergrondsynchronisaties op bijv. `SRV-01` direct plat; gebruik X.509-certificaten en monitor verloopdatums actief.
* **Overmatig brede Application permissions uitdelen**: Geef nooit `Directory.ReadWrite.All` aan een script dat alleen gebruikers hoeft uit te lezen (`User.Read.All`).
* **Assignment required op Nee laten staan bij interne apps**: Zonder `AppRoleAssignmentRequired` kan elke standaardgebruiker in de tenant een token aanvragen voor de webapplicatie.

## Controle achteraf

Controleer na inrichting of er geen bijna verlopen secrets zijn en welke beheerdersrechten daadwerkelijk op de Service Principal actief zijn:

```powershell safe
$sp = Get-MgServicePrincipal -Filter "displayName eq 'Contoso-Urenportaal-Sync'"
Get-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $sp.Id |
    Select-Object PrincipalDisplayName, ResourceDisplayName, AppRoleId
```
---
id: entra-id-pim-privileged-identity-management
title: Privileged Identity Management (PIM) inrichten in Entra ID
category: windows-server
subcategory: entra-id
description: Just-in-Time beheertoegang met goedkeuring, MFA en tijdslimieten inrichten via Microsoft Entra Privileged Identity Management om permanente beheerrechten te beperken.
kind: procedure
platform: Microsoft Entra ID
difficulty: gevorderd
tech: [Microsoft Entra ID, PIM, Microsoft Graph, PowerShell]
tags: [pim, privileged identity management, entra id, just in time, jit, eligible, active assignment, global administrator, least privilege, mfa, rolactivering, audit]
wp: [P2-K1-W2, P2-K2-W2, B1-K3-W1]
related: [entra-id-gebruikers-groepen-graph, entra-id-app-registrations-enterprise-apps, ad-gebruikers-groepen-powershell, azure-basisbegrippen-resourcegroepen-vm]
status: official
errorcodes: []
source: Microsoft Learn - Privileged Identity Management | https://learn.microsoft.com/entra/id-governance/privileged-identity-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Permanente beheerrechten (standing privileges) vormen een groot risico bij phishing of sessiediefstal. Met **Microsoft Entra Privileged Identity Management (PIM)** vervang je permanente roltoewijzingen door **Just-in-Time (JIT)** toegang: beheerders zijn standaard gewone gebruikers en activeren een beheerrol pas tijdelijk wanneer een wijziging of ticket daarom vraagt.

> [!VERIFIEER] Voor het gebruik van Microsoft Entra PIM is een **Microsoft Entra ID P2**-licentie (of Microsoft Entra Suite / Microsoft 365 E5) vereist voor elke beheerder die rollen activeert of goedkeurt. Controleer vooraf de beschikbare P2-licenties in de tenant.

## Kernconcepten en toewijzingstypen

PIM maakt voor Entra-rollen, PIM for Groups en Azure-resources onderscheid tussen twee staten van toewijzing:

| Toewijzingstype | Betekenis in de praktijk | Aanbevolen gebruik |
| :--- | :--- | :--- |
| **Eligible (verkiesbaar)** | De beheerder heeft de rol standaard niet actief, maar mag deze tijdelijk activeren | Standaard voor vrijwel alle beheerrollen (Exchange Admin, Intune Admin, User Admin) |
| **Active (time-bound)** | De rol is direct actief gedurende een vooraf ingestelde periode | Tijdelijke projecten of geautomatiseerde onderhoudsvensters |
| **Active (permanent)** | De rol staat continu aan zonder activeringsstap | Uitsluitend voor 2 break-glass noodaccounts (buiten reguliere MFA/PIM-keten met sterke FIDO2/wachtwoordzin) |

Bij het activeren van een **Eligible** rol dwingt het gekoppelde PIM-beleid (Role Settings) extra controles af, zoals:
* Maximale activeringsduur (bijv. 2 tot 4 uur in plaats van 8 of 24 uur).
* Verplichte **MFA** of een Entra Authentication Context bij activering.
* Verplicht invullen van een reden en ticketnummer (justification / ticket info).
* Goedkeuring door een tweede beheerder of security officer voor zware rollen zoals `Global Administrator` of `Privileged Role Administrator`.

## Stappenplan en Graph PowerShell-configuratie

### 1. Huidige permanente beheerders inventariseren

Controleer eerst wie momenteel actief in een rol zit voordat je permanente rechten omzet naar Eligible. Houd altijd minimaal twee onafhankelijke break-glass accounts buiten PIM om buitensluiting te voorkomen.

### 2. Eligible roltoewijzing aanmaken via Microsoft Graph

Met een sessie als `Privileged Role Administrator` maak je een verkiesbare toewijzing (schedule request) aan voor bijvoorbeeld de rol `Intune Administrator`:

```powershell change admin
Connect-MgGraph -Scopes "RoleEligibilitySchedule.ReadWrite.Directory","RoleManagement.ReadWrite.Directory"

$role = Get-MgDirectoryRoleTemplate | Where-Object DisplayName -eq "Intune Administrator"
$adminUser = Get-MgUser -UserId "admin.jansen@contoso.onmicrosoft.com"

$params = @{
    Action           = "adminAssign"
    Justification    = "Toekenning JIT Intune-beheer conform change CHG-2041"
    RoleDefinitionId = $role.Id
    DirectoryScopeId = "/"
    PrincipalId      = $adminUser.Id
    ScheduleInfo     = @{
        StartDateTime = (Get-Date).ToUniversalTime()
        Expiration    = @{
            Type        = "afterDuration"
            Duration    = "P180D"
        }
    }
}

New-MgRoleManagementDirectoryRoleEligibilityScheduleRequest -BodyParameter $params
```

Na het testen van de PIM-activering verwijder je de oude permanente roltoewijzing van dit account zodat alleen het Eligible recht overblijft.

## Voorbeeld

Vanaf beheerwerkstation `MGT-01.contoso.local` (`10.20.10.25`) controleert de securitybeheerder welke verkiesbare en actieve PIM-sessies momenteel lopen binnen de tenant `contoso.onmicrosoft.com`.

```powershell safe
Get-MgRoleManagementDirectoryRoleAssignmentScheduleInstance -ExpandProperty Principal,RoleDefinition |
    Select-Object @{N="Principal";E={$_.Principal.AdditionalProperties.userPrincipalName}},
                  @{N="Role";E={$_.RoleDefinition.DisplayName}},
                  AssignmentType, EndDateTime
```

```text output
Principal                            Role                   AssignmentType EndDateTime
---------                            ----                   -------------- -----------
bg-admin01@contoso.onmicrosoft.com   Global Administrator   Assigned       
bg-admin02@contoso.onmicrosoft.com   Global Administrator   Assigned       
admin.jansen@contoso.onmicrosoft.com Intune Administrator   Activated      01-12-2026 23:45:12
admin.devries@contoso.onmicrosoft.com Exchange Administrator Activated     02-12-2026 00:30:00
```

Hier zijn alleen de twee break-glass accounts (`bg-admin01` en `bg-admin02`) permanent toegewezen (`Assigned` zonder eindtijd), terwijl reguliere beheerders tijdelijk geactiveerd (`Activated`) zijn met een harde vervaltijd.

## Veelvoorkomende fouten

* **Geen break-glass accounts uitsluiten**: Als alle Global Administrators achter PIM en Conditional Access zitten en er treedt een storing of configuratiefout op, sluit je de hele organisatie buiten.
* **Dagelijks werken met hetzelfde account als waarmee je mail leest**: Koppel Eligible beheerrollen altijd aan een apart beheeraccount (`admin.naam@...`) zonder gekoppelde mailbox of standaard kantoorlicentie.
* **Activeringsduur te ruim instellen**: Een activeringsvenster van 12 of 24 uur doet het voordeel van Just-in-Time vrijwel teniet; hanteer 1 tot 4 uur voor kritieke rollen.
* **Geen periodieke Access Reviews koppelen**: Ook Eligible toewijzingen vervuilen bij functiewisselingen als ze niet elk kwartaal of halfjaar worden herbeoordeeld.

## Controle achteraf

Verifieer na de omzetting dat het reguliere beheeraccount voorkomt in de Eligible-lijst en niet langer als permanente `Assigned` toewijzing geregistreerd staat:

```powershell safe
Get-MgRoleManagementDirectoryRoleEligibilityScheduleInstance -Filter "principalId eq '$($adminUser.Id)'" |
    Select-Object PrincipalId, RoleDefinitionId, StartDateTime, EndDateTime
```
---
id: intune-configuration-profiles-compliance-policies
title: Intune Configuration Profiles en Compliance Policies onderscheiden en inrichten
category: windows-server
subcategory: intune
description: Het functionele onderscheid tussen apparaatconfiguratie en nalevingscontrole in Microsoft Intune toepassen om werkplekken te configureren en toegang te bewaken.
kind: concept
platform: Microsoft Intune / Windows 11
difficulty: gemiddeld
tech: [Microsoft Intune, Windows 11, Microsoft Entra ID, Conditional Access]
tags: [intune, configuration profile, settings catalog, compliance policy, bitlocker, firewall, conditional access, mdm, endpoint security, naleving, apparaatbeheer]
wp: [B1-K1-W2, P2-K1-W2, P2-K2-W2]
related: [intune-apparaatbeheer-concept, intune-windows-autopilot-uitrol-concept, gpo-beheer-powershell, entra-id-gebruikers-groepen-graph]
status: official
errorcodes: []
source: Microsoft Learn - Device configuration and compliance in Intune | https://learn.microsoft.com/mem/intune | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Microsoft Intune worden de inrichting van een werkplek en de beoordeling van de veiligheid streng gescheiden over **Configuration Profiles** en **Compliance Policies**. Beginnende beheerders verwachten vaak dat een Compliance Policy automatisch BitLocker of de firewall aanzet, terwijl die alleen controleert of het apparaat aan de norm voldoet. Je gebruikt beide onderdelen samen met Entra Conditional Access voor Zero Trust-werkplekbeheer.

## Vergelijking van Configuration Profiles en Compliance Policies

| Eigenschap | Configuration Profile (bijv. Settings Catalog) | Compliance Policy (Nalevingsbeleid) |
| :--- | :--- | :--- |
| **Hoofdfunctie** | Dwingt instellingen actief af op het besturingssysteem | Meet en beoordeelt of het apparaat aan eisen voldoet |
| **Cloud-tegenhanger van** | Traditionele Active Directory GPO's | Gezondheidskeuring / NAC-status |
| **Wat gebeurt er bij afwijking?** | Intune past de register- of MDM-CSP-waarde opnieuw toe | Apparaat krijgt status `Noncompliant` na de respijtperiode |
| **Koppeling met toegang** | Blokkeert zelf geen toegang tot M365-data | Levert de `Compliant`-vlag aan Entra Conditional Access |
| **Voorbeelden** | Wi-Fi-profiel pushen, OneDrive Known Folder Move, BitLocker starten | Vereisen dat BitLocker actief is, Secure Boot aan staat en OS-build actueel is |

> [!VERIFIEER] Om op basis van de Intune-compliancestatus daadwerkelijk toegang tot Exchange Online of SharePoint te blokkeren via **Conditional Access** (`Require device to be marked as compliant`), is naast Microsoft Intune ook een **Microsoft Entra ID P1**-licentie vereist.

## Praktische opbouw en respijtperiode (Grace Period)

Een veilige werkplekinrichting voor Windows 11 in Intune volgt altijd deze vaste keten:

1. **Configureren (Settings Catalog / Endpoint Security)**: Maak een Configuration Profile dat bijvoorbeeld stille BitLocker-versleuteling op `C:` start, Microsoft Defender Realtime Protection inschakelt en wachtwoordcomplexiteit afdwingt.
2. **Meten (Compliance Policy)**: Maak een Compliance Policy voor Windows 10 en hoger die exact controleert op BitLocker, Secure Boot, Defender Antivirus en minimale OS-versie.
3. **Acties bij niet-naleving (Actions for noncompliance)**: Stel een realistische respijtperiode in (bijv. 1 of 3 dagen voor minder kritieke updates, of direct `0` dagen voor ontbrekende antivirus). Tijdens deze periode staat het apparaat op `In grace period` voordat het `Noncompliant` wordt.
4. **Afdwingen (Conditional Access)**: Koppel in Entra ID een beleid dat cloud-apps alleen toestaat vanaf apparaten met de status `Compliant`.

### Voorbeeld van een Compliance Policy-payload (Microsoft Graph JSON)

Onder water slaat Intune een Windows-nalevingsbeleid op als een Graph-object van het type `windows10CompliancePolicy`:

```json safe
{
  "@odata.type": "#microsoft.graph.windows10CompliancePolicy",
  "displayName": "WIN11-Compliance-StandaardWerkplek",
  "bitLockerEnabled": true,
  "secureBootEnabled": true,
  "defenderEnabled": true,
  "osMinimumVersion": "10.0.22631.0",
  "scheduledActionsForRule": [
    {
      "ruleName": "PasswordRequired",
      "scheduledActionConfigurations": [
        {
          "actionType": "block",
          "gracePeriodHours": 24
        }
      ]
    }
  ]
}
```

## Voorbeeld

Een systeembeheerder onderzoekt waarom laptop `LT-FIN-014` van een medewerker bij `contoso.local` geen toegang meer krijgt tot Outlook, terwijl laptop `LT-FIN-015` wel door Conditional Access wordt doorgelaten. Via Microsoft Graph PowerShell wordt de actuele Intune-status opgevraagd:

```powershell safe
Connect-MgGraph -Scopes "DeviceManagementManagedDevices.Read.All"
Get-MgDeviceManagementManagedDevice -Filter "startsWith(deviceName,'LT-FIN-')" |
    Select-Object DeviceName, OperatingSystem, OsVersion, ComplianceState, IsEncrypted, LastSyncDateTime
```

```text output
DeviceName OperatingSystem OsVersion     ComplianceState IsEncrypted LastSyncDateTime
---------- --------------- ---------     --------------- ----------- ----------------
LT-FIN-014 Windows         10.0.22621.38 Noncompliant    True        01-12-2026 22:10:04
LT-FIN-015 Windows         10.0.22631.44 Compliant       True        01-12-2026 22:41:19
```

Uit de uitvoer blijkt direct dat `LT-FIN-014` wel versleuteld is (`IsEncrypted = True`), maar nog op build `10.0.22621.38` draait en daardoor onder de geëiste `osMinimumVersion` (`10.0.22631.0`) valt. Zodra Windows Update via Windows Update for Business is bijgewerkt en het apparaat synchroniseert, verandert de status naar `Compliant`.

## Veelvoorkomende fouten

* **Wel een Compliance Policy aanmaken, maar geen Configuration Profile**: Als je BitLocker verplicht stelt in Compliance zonder een Endpoint Security Disk Encryption-profiel uit te rollen, worden nieuwe laptops vanzelf `Noncompliant`.
* **Moderne Settings Catalog en oude Administrative Templates mengen**: Dezelfde instelling in twee verschillende profielen veroorzaakt een `Conflict`-status in Intune, waardoor geen van beide waarden betrouwbaar wordt toegepast.
* **Apparaten zonder toegewezen Compliance Policy**: Let op de tenantbrede Intune-instelling *Mark devices with no compliance policy assigned as*: als deze op `Compliant` blijft staan, glippen vergeten groepen onbedoeld door Conditional Access heen; zet deze standaard op `Not compliant`.
* **Direct 0 uur respijtperiode op OS-buildnummers**: Na het verhogen van `osMinimumVersion` sluit je direct thuiswerkers buiten nog vóór hun laptop de nieuwste cumulatieve update heeft geïnstalleerd.

## Controle achteraf

Forceer op een bijgewerkte Windows-client lokaal een MDM-synchronisatie of voer vanuit Graph een externe sync uit en controleer daarna of `ComplianceState` op `Compliant` springt:

```powershell change admin
$dev = Get-MgDeviceManagementManagedDevice -Filter "deviceName eq 'LT-FIN-014'"
Sync-MgDeviceManagementManagedDevice -ManagedDeviceId $dev.Id
```
---
id: intune-windows-autopilot-uitrol-concept
title: Windows Autopilot zero-touch werkplekuitrol in Microsoft Intune
category: windows-server
subcategory: intune
description: De werking, onderdelen en uitrolstappen van Windows Autopilot begrijpen om nieuwe Windows-werkplekken zonder lokaal golden image bedrijfsklaar uit te rollen.
kind: concept
platform: Microsoft Intune / Windows 11
difficulty: gemiddeld
tech: [Windows Autopilot, Microsoft Intune, Microsoft Entra ID, Windows 11]
tags: [autopilot, windows autopilot, oobe, hardware hash, deployment profile, enrollment status page, esp, zero touch, mdm, intune, entra join, dynamische groep]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [intune-apparaatbeheer-concept, intune-configuration-profiles-compliance-policies, entra-id-gebruikers-groepen-graph, dhcp-scope-beheren]
status: official
errorcodes: []
source: Microsoft Learn - Windows Autopilot overview | https://learn.microsoft.com/autopilot/overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele werkplekuitrol met WDS, MDT of dikke systeembestanden (golden images) kost veel onderhoud aan drivers en installatie-images. Met **Windows Autopilot** transformeer je de standaard fabrieksinstallatie van een nieuwe Windows 11-laptop tijdens de **Out-of-Box Experience (OOBE)** via internet direct naar een volledig beheerde en beveiligde bedrijfswerkplek in Microsoft Entra ID en Intune.

> [!VERIFIEER] Windows Autopilot vereist Windows 10/11 Pro, Enterprise of Education, plus licenties voor zowel **Microsoft Intune** als **Microsoft Entra ID P1** (voor automatische MDM-enrollment bij Entra Join), zoals inbegrepen in Microsoft 365 Business Premium, E3 of E5. Daarnaast hanteert Microsoft naast klassieke Autopilot ook **Windows Autopilot device preparation**; controleer welk profieltype in jullie omgeving standaard is.

## Onderdelen en uitrolfasen van Windows Autopilot

Een klassieke Autopilot-uitrol rust op vier samenwerkende bouwstenen:

| Onderdeel | Functie tijdens de uitrol | Praktijkdetail |
| :--- | :--- | :--- |
| **Hardware Hash (4K HH)** | Unieke vingerafdruk van moederbord, TPM en serienummer | Wordt door de leverancier (OEM/reseller) of handmatig via CSV in de tenant geregistreerd |
| **Dynamische Entra-groep** | Groepeert geregistreerde Autopilot-apparaten automatisch | Gebruikt bijv. een regel op `devicePhysicalIds` (`ZTDID`) of een `OrderID` (Group Tag) |
| **Deployment Profile** | Bepaalt het OOBE-gedrag, naamgevingspatroon en join-type | Kiest tussen User-Driven of Self-Deploying, verbergt EULA/privacyvragen en zet account op Standard User |
| **Enrollment Status Page (ESP)** | Houdt de gebruiker op een voortgangsscherm tot kern-apps en policies klaar zijn | Voorkomt dat een medewerker inlogt op een bureaublad zonder BitLocker, VPN of Office |

### Keuze tussen Entra Join en Hybrid Entra Join

Voor nieuwe laptops adviseren Microsoft en moderne werkplekstandaarden vrijwel altijd **Microsoft Entra Joined** (cloud-native). **Hybrid Entra Join** tijdens Autopilot vereist dat het apparaat zicht heeft op een on-premises Domain Controller (bijv. `DC-01.contoso.local` via kantoor-LAN of Always-On VPN) voor een Offline Domain Join-blob, wat aanzienlijk foutgevoeliger is bij thuislevering.

## Hardware-hash lokaal uitlezen voor test- en labomgevingen

Bij grootschalige inkoop uploadt de hardwareleverancier de hashes direct naar jullie tenant. Voor een testlaptop of VM verzamel je de hardware-hash lokaal vanuit de OOBE (`Shift + F10` en dan `powershell`) met het officiële script `Get-WindowsAutopilotInfo`:

```powershell change admin
# Tijdelijk uitvoerbeleid aanpassen voor deze sessie en script ophalen
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
Install-Script -Name Get-WindowsAutopilotInfo -Force

# Exporteer hardware-hash met een Group Tag voor dynamische groepering
Get-WindowsAutopilotInfo -OutputFile "C:\AutopilotHWID.csv" -GroupTag "NL-Kantoor"
```

Het resulterende CSV-bestand upload je in het Microsoft Intune admin center onder **Devices > Enrollment > Windows > Windows Autopilot > Devices** (of rechtstreeks met de parameter `-Online` in een testomgeving). Voor de bijbehorende dynamische apparaatgroep in Entra ID gebruik je een lidmaatschapsregel op basis van de Group Tag:

```text safe
(device.devicePhysicalIds -any (_ -eq "[OrderID]:NL-Kantoor"))
```

## Voorbeeld

De IT-afdeling van `contoso.local` controleert vanaf beheerstation `MGT-01` (`10.20.10.25`) of drie nieuw geleverde laptops door de leverancier zijn aangemeld in de Autopilot-service en of er al een Deployment Profile aan gekoppeld is (`Assigned`):

```powershell safe
Connect-MgGraph -Scopes "DeviceManagementServiceConfig.Read.All"
Get-MgDeviceManagementWindowsAutopilotDeviceIdentity |
    Select-Object SerialNumber, Model, GroupTag, DeploymentProfileAssignmentStatus
```

```text output
SerialNumber Model             GroupTag   DeploymentProfileAssignmentStatus
------------ -----             --------   ---------------------------------
PF49X101     ThinkPad T14 Gen5 NL-Kantoor assignedUnkownSyncState
PF49X102     ThinkPad T14 Gen5 NL-Kantoor assignedInSync
PF49X103     ThinkPad T14 Gen5 NL-Kiosk   notAssigned
```

Uit dit overzicht ziet de beheerder direct dat serienummer `PF49X102` klaarstaat voor verzending naar de medewerker (`assignedInSync`), terwijl voor `PF49X103` met Group Tag `NL-Kiosk` nog geen passend Autopilot Deployment Profile aan de dynamische groep `NL-Kiosk` is gekoppeld.

## Veelvoorkomende fouten

* **Te veel zware Win32-apps als blokkerend op de ESP zetten**: Zet alleen essentiële beveiligings- en basispakketten (zoals beheeragent, VPN en Microsoft 365 Apps) als blokkerend op de Enrollment Status Page, anders loopt de uitrol tegen een ESP-timeout (bijv. na 60 minuten) aan.
* **Win32- en Line-of-Business (MSI) apps door elkaar mixen tijdens Autopilot**: Het tegelijk uitrollen van losse LOB-MSI's en `.intunewin` Win32-apps veroorzaakt een vergrendeling in `msiexec`, waardoor de ESP blijft hangen; verpak ook MSI's altijd als `.intunewin` (Win32 app).
* **Laptop al opstarten tot op het bureaublad vóórdat het profiel `Assigned` is**: Autopilot haalt het profiel op bij de eerste internetverbinding in OOBE; als het profiel nog op `Not assigned` stond, doorloopt Windows de consumenten-OOBE.
* **TPM 2.0 ontbreekt in virtuele testmachines**: Self-Deploying mode en TPM-attestation mislukken direct op een VM zonder geactiveerde virtuele TPM 2.0.

## Controle achteraf

Controleer op een zojuist uitgerolde werkplek met `dsregcmd /status` of de machine succesvol gekoppeld is aan zowel Microsoft Entra ID als de Intune MDM-omgeving:

```powershell safe
dsregcmd /status | Select-String "AzureAdJoined","DomainJoined","MdmUrl"
```
