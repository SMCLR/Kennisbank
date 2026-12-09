---
id: wsrv-entra-phs-pta-adfs-keuze
title: Hybride authenticatie kiezen: Password Hash Sync (PHS), Pass-Through Auth (PTA) of AD FS
category: windows-server
subcategory: Hybride Identity
description: Vergelijk Password Hash Sync, Pass-Through Authentication en AD FS om de juiste hybride aanmeldmethode voor Microsoft Entra ID te kiezen en te controleren.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Microsoft Entra ID, Active Directory, PowerShell]
tags: [entra id, phs, pta, ad fs, password hash sync, pass-through authentication, hybride identity, authenticatie]
wp: [P2-K1-W1, B1-K2-W1]
related: [entra-connect-hybrid-identity-concept, windows-server-entra-cloud-sync-vs-connect-sync, wsrv-entra-seamless-sso-kerberos-rollover, wsrv-entra-connect-staging-mode-failover]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een organisatie on-premises Active Directory koppelt aan Microsoft Entra ID, bepaalt de gekozen authenticatiemethode waar wachtwoorden worden gevalideerd en hoe afhankelijk cloudtoegang is van het eigen datacenter. De drie standaardopties zijn Password Hash Sync (PHS), Pass-Through Authentication (PTA) en federatie via Active Directory Federation Services (AD FS).

Microsoft adviseert voor de meeste omgevingen PHS omdat gebruikers ook bij een on-premises storing kunnen blijven aanmelden bij Microsoft 365 en Entra ID Identity Protection gelekte wachtwoorden direct kan detecteren. PTA en AD FS blijven relevant wanneer streng on-premises wachtwoordbeleid, directe account-uitschakeling of specifieke SAML/smartcard-eisen verplicht zijn.

| Kenmerk | Password Hash Sync (PHS) | Pass-Through Auth (PTA) | Federatie (AD FS) |
| --- | --- | --- | --- |
| Validatie van wachtwoord | In Microsoft Entra ID (hash-van-hash) | On-premises DC via PTA-agent | On-premises AD FS-farm |
| Werkt bij on-premises storing | Ja | Nee (tenzij PHS-back-up actief) | Nee (tenzij PHS-back-up actief) |
| Extra servers nodig | Geen (loopt via Entra Connect/Cloud Sync) | Minimaal 2 PTA-agents voor HA | AD FS-servers + Web Application Proxy |
| Direct on-premises uren/lockout | Nee (vertraagd tot volgende sync) | Ja, direct gevalideerd op DC | Ja, direct gevalideerd op DC |
| Identity Protection (Leaked Credentials) | Ja | Alleen als PHS parallel aanstaat | Alleen als PHS parallel aanstaat |

Combineer bij voorkeur PHS met Seamless SSO of Hybrid Entra Join zodat gebruikers op het bedrijfsnetwerk zonder wachtwoordprompt aanmelden. Kies je toch voor PTA of AD FS, schakel PHS dan altijd in als back-upoptie voor calamiteiten.

## Stappenplan

Controleer eerst op de Entra Connect-server (`SRV-SYNC01`) welke synchronisatie- en authenticatiefuncties momenteel zijn ingeschakeld.

```powershell safe
Import-Module ADSync
Get-ADSyncAADCompanyFeature
Get-ADSyncScheduler | Select-Object SyncCycleEnabled, StagingModeEnabled, NextSyncCycleStartTimeInUTC
```

Controleer vervolgens vanuit Microsoft Graph PowerShell of het geverifieerde domein in Microsoft Entra ID op `Managed` (PHS/PTA) of `Federated` (AD FS) staat ingesteld.

```powershell safe
Connect-MgGraph -Scopes "Domain.Read.All"
Get-MgDomain | Select-Object Id, AuthenticationType, IsDefault, IsVerified
```

Als PTA of AD FS in gebruik is, controleer je de beschikbaarheid van de lokale agents of AD FS-service op de betreffende servers.

```powershell safe
# Controleren op een PTA-agentserver (bijv. SRV-SYNC01 of SRV-PTA01)
Get-Service -Name "AzureADConnectAuthenticationAgent" -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType

# Controleren op een AD FS-server (indien federatie actief is)
Get-Service -Name "adfssrv" -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType
```

Wil je bij een bestaande PTA- of AD FS-inrichting Password Hash Sync als noodvoorziening controleren of activeren, voer dan op de Entra Connect-server de configuratiewizard uit (`Change user sign-in` -> vink `Enable password hash sync` aan) en start daarna een synchronisatiecyclus.

```powershell change admin
Start-ADSyncSyncCycle -PolicyType Delta
```

## Voorbeeld

Onderstaande voorbeelduitvoer op `SRV-SYNC01.contoso.local` laat een omgeving zien met `Managed` domeinauthenticatie en actieve Password Hash Sync.

```text output
PS C:\> Get-ADSyncAADCompanyFeature

PasswordHashSync                  : True
UnifiedGroupWriteback             : False
UserWriteback                     : False
DeviceWriteback                   : False
BypassDirSyncOverridesEnabled     : False

PS C:\> Get-MgDomain | Select-Object Id, AuthenticationType, IsDefault, IsVerified

Id                         AuthenticationType IsDefault IsVerified
--                         ------------------ --------- ----------
contoso.com                Managed            True      True
contoso.onmicrosoft.com    Managed            False     True
```

## Veelvoorkomende fouten

- **Slechts één PTA-agent installeren:** Wanneer de enige PTA-agent tijdens Windows Updates herstart, kunnen alle cloudgebruikers tijdelijk niet aanmelden. Installeer de PTA-agent altijd op minimaal twee aparte member servers.
- **PHS uitschakelen bij AD FS of PTA:** Zonder PHS als back-up valt Microsoft 365-aanmelding stil bij een WAN- of datacenterstoring en verlies je detectie van gelekte wachtwoorden in Entra ID Identity Protection.
- **Verwachten dat AD-aanmelduren werken onder PHS:** Omdat PHS wachtwoorden in de cloud valideert, worden on-premises Logon Hours niet afgedwongen. Gebruik hiervoor Conditional Access of kies voor PTA.
- **Wachtwoordwijziging direct verwachten zonder PHS-interval te kennen:** PHS synchroniseert wachtwoordhashes standaard elke 2 minuten, onafhankelijk van de 30-minutencyclus voor objectattributen.

## Controle achteraf

Verifieer via het Application-eventlog op de Entra Connect-server dat wachtwoordhash-synchronisatie zonder fouten draait (Event ID 656/657) en dat de domeinconfiguratie in Entra ID klopt.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName      = 'Application'
    ProviderName = 'Directory Synchronization'
    Id           = 656, 657
} -MaxEvents 5 | Select-Object TimeCreated, Id, Message
```

Controleer in de uitvoer dat de meest recente gebeurtenissen recente tijdstempels hebben en aangeven dat de password hash synchronization heartbeat is geslaagd.
---
id: wsrv-entra-seamless-sso-kerberos-rollover
title: Entra ID Seamless Single Sign-On (SSO) en rollover van het AZUREADSSOACC-sleutelwachtwoord
category: windows-server
subcategory: Hybride Identity
description: Beheer Microsoft Entra Seamless SSO en voer veilig de periodieke Kerberos-sleutelrollover uit op het computeraccount AZUREADSSOACC.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Microsoft Entra ID, Active Directory, Kerberos, PowerShell]
tags: [seamless sso, azureadssoacc, kerberos, rollover, entra connect, gpo, single sign-on, active directory]
wp: [P2-K1-W2, B1-K2-W2]
related: [wsrv-entra-phs-pta-adfs-keuze, windows-server-hybrid-ad-join-troubleshooting-dsregcmd, entra-connect-hybrid-identity-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft Entra Seamless Single Sign-On (Seamless SSO) meldt gebruikers op domeingekoppelde Windows-werkstations automatisch aan bij cloudapplicaties zodra ze verbonden zijn met het bedrijfsnetwerk. De authenticatie verloopt via een Kerberos-ticket dat wordt uitgegeven voor het speciale Active Directory-computeraccount `AZUREADSSOACC`, dat automatisch wordt aangemaakt bij het inschakelen van Seamless SSO.

Omdat het Kerberos-decryptiewachtwoord van `AZUREADSSOACC` niet automatisch door Active Directory wordt geroteerd, schrijft Microsoft voor om deze sleutel minimaal elke 30 dagen handmatig of gepland te vernieuwen. Een verouderde of gelekte sleutel vormt een beveiligingsrisico, omdat hiermee Kerberos-tickets voor Seamless SSO kunnen worden vervalst.

| Onderdeel | Doel / Locatie | Belangrijk aandachtspunt |
| --- | --- | --- |
| `AZUREADSSOACC` | Computerobject in `CN=Computers` in AD | Nooit verwijderen, verplaatsen of uitschakelen |
| `AzureADSSO.psd1` | `C:\Program Files\Microsoft Azure Active Directory Connect\` | Bevat cmdlets voor status en sleutelrollover |
| Intranetzone-URL | `https://autologon.microsoftazuread-sso.com` | Moet via GPO in de Local Intranet Zone staan |
| `Update-AzureADSSOForest` | Voert Kerberos-sleutelrollover uit | Vereist Domain Admin én Hybrid Identity Admin |

Naast de sleutelrollover moet de GPO-instelling voor de Intranetzone op alle werkstations actief zijn; zonder deze vertrouwde URL stuurt de browser geen Kerberos-ticket mee naar Entra ID.

## Stappenplan

Controleer eerst in Active Directory wanneer het wachtwoord van `AZUREADSSOACC` voor het laatst is gewijzigd en welke Service Principal Names (SPN's) eraan gekoppeld zijn.

```powershell safe
Import-Module ActiveDirectory
Get-ADComputer -Identity "AZUREADSSOACC" -Properties PasswordLastSet, Enabled, ServicePrincipalName |
    Select-Object Name, Enabled, PasswordLastSet, ServicePrincipalName
```

Open daarna op de Entra Connect-server (`SRV-SYNC01`) een elevated PowerShell-sessie, importeer de `AzureADSSO`-module en meld je aan met een Entra ID-account met de rol Global Administrator of Hybrid Identity Administrator.

```powershell change admin
Set-Location "C:\Program Files\Microsoft Azure Active Directory Connect"
Import-Module .\AzureADSSO.psd1

# Aanmelden bij Entra ID (opent interactieve loginprompt)
New-AzureADSSOAuthenticationContext

# Huidige Seamless SSO-status per forest ophalen
Get-AzureADSSOStatus | ConvertFrom-Json
```

Voer nu de Kerberos-sleutelrollover uit. Vraag de on-premises Domain Admin-gegevens veilig op via `Get-Credential` zodat er geen wachtwoorden in het script of de geschiedenis terechtkomen.

```powershell change admin
$domainAdminCreds = Get-Credential -UserName "CONTOSO\beheer-ad" -Message "Voer on-premises Domain Admin-gegevens in"
Update-AzureADSSOForest -OnPremCredentials $domainAdminCreds
```

Controleer dat de GPO voor werkstations de URL `https://autologon.microsoftazuread-sso.com` opneemt in `Site to Zone Assignment List` met waarde `1` (Intranet zone).

## Voorbeeld

Onderstaande uitvoer op `SRV-SYNC01.contoso.local` laat zien hoe het `AZUREADSSOACC`-account voor en na de rollover wordt gecontroleerd.

```text output
PS C:\> Get-ADComputer -Identity "AZUREADSSOACC" -Properties PasswordLastSet, Enabled | Format-List Name, Enabled, PasswordLastSet

Name            : AZUREADSSOACC
Enabled         : True
PasswordLastSet : 14-10-2026 09:12:04

PS C:\> Update-AzureADSSOForest -OnPremCredentials $domainAdminCreds
[10:24:11.412] [  1] [INFO ] Updating forest contoso.local...
[10:24:13.805] [  1] [INFO ] Successfully updated Kerberos decryption key for forest contoso.local.

PS C:\> Get-ADComputer -Identity "AZUREADSSOACC" -Properties PasswordLastSet | Format-List Name, PasswordLastSet

Name            : AZUREADSSOACC
PasswordLastSet : 9-12-2026 10:24:13
```

## Veelvoorkomende fouten

- **`AZUREADSSOACC` per ongeluk opgeruimd door stale-computer-scripts:** Automatische opschoonscripts zien dit account soms als inactief werkstation en schakelen het uit of verwijderen het. Sluit `AZUREADSSOACC` altijd uit in opruimscripts en bescherm het tegen per ongeluk verwijderen.
- **Browser vraagt toch om wachtwoord (geen SSO):** De URL `https://autologon.microsoftazuread-sso.com` ontbreekt in de Intranetzone-GPO of de gebruiker werkt buiten het bedrijfsnetwerk zonder zicht op een domeincontroller.
- **Rollover mislukt met toegangsweigering:** `Update-AzureADSSOForest` vereist zowel een on-premises Domain Admin-account als een Entra ID-beheerdersaccount met minimaal de rol Hybrid Identity Administrator.
- **Verkeerde tijdssynchronisatie (Kerberos clock skew):** Een tijdsverschil van meer dan 5 minuten tussen werkstation en domeincontroller breekt Kerberos-ticketvalidatie voor Seamless SSO.

## Controle achteraf

Verifieer in Active Directory dat `PasswordLastSet` van `AZUREADSSOACC` op vandaag staat en controleer op een domeingekoppeld werkstation na aanmelding bij `https://myapps.microsoft.com` of er een Kerberos-ticket voor `HTTP/autologon.microsoftazuread-sso.com` is opgehaald.

```powershell safe
Get-ADComputer -Identity "AZUREADSSOACC" -Properties PasswordLastSet, ProtectedFromAccidentalDeletion |
    Select-Object Name, PasswordLastSet, ProtectedFromAccidentalDeletion
```

```cmd safe
klist | findstr /i "autologon"
```

Controleer in de uitvoer dat `PasswordLastSet` actueel is, `ProtectedFromAccidentalDeletion` op `True` staat en `klist` op het werkstation een geldig ticket voor `autologon.microsoftazuread-sso.com` toont.
---
id: wsrv-entra-conditional-access-basisbeleid
title: Entra ID Conditional Access ontwerpen: MFA, compliant devices en break-glass uitsluiting
category: windows-server
subcategory: Microsoft Entra ID
description: Ontwerp en implementeer een veilig basisbeleid voor Microsoft Entra Conditional Access met MFA, apparaatcompliance en noodaccounts via Microsoft Graph PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Microsoft Entra ID, PowerShell, Microsoft Graph, Windows Server]
tags: [conditional access, mfa, break-glass, compliant device, entra id, microsoft graph, zero trust, security]
wp: [P2-K1-W2, P2-K2-W1]
related: [entra-id-pim-privileged-identity-management, wsrv-entra-audit-signin-logs-graph, m365-tenant-basis-domeinen-licenties]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Conditional Access vormt de beleidskern van Zero Trust in Microsoft Entra ID. Op basis van signalen zoals gebruiker, locatie, applicatie, apparaatstatus en aanmeldrisico bepaalt de engine bij elke aanmelding of toegang wordt toegestaan, geblokkeerd of aanvullende eisen zoals Multifactor Authentication (MFA) of een compliant device afdwingt.

Een foutief geconfigureerd Conditional Access-beleid kan echter alle beheerders tegelijk buitensluiten uit de tenant. Daarom begin je elk nieuw beleid verplicht in de modus `enabledForReportingButNotEnforced` (Report-only) en sluit je altijd een vaste groep met minimaal twee cloud-only break-glass noodaccounts uit van elk blokkerend of beperkend beleid.

| Beleidstype | Doelgroep | Voorwaarde / Grant Control | Aanbevolen startstatus |
| --- | --- | --- | --- |
| CA01 - Blokkeer Legacy Auth | Alle gebruikers (excl. break-glass) | Client apps: Exchange ActiveSync & Other -> Block | Report-only -> Enabled |
| CA02 - MFA voor beheerders | Alle Entra-beheerdersrollen (excl. break-glass) | Alle cloudapps -> Require MFA | Report-only -> Enabled |
| CA03 - MFA voor alle gebruikers | Alle gebruikers (excl. break-glass) | Alle cloudapps -> Require MFA | Report-only -> Enabled |
| CA04 - Compliant of Hybrid Join | Alle gebruikers (excl. break-glass) | Alle cloudapps -> Compliant device OF Hybrid Entra Join | Report-only -> Enabled |

Gebruik altijd een exclusiegroep (bijvoorbeeld `SG-CA-Exclude-BreakGlass`) in plaats van losse gebruikers-ID's per beleid. Zo blijft het beheer overzichtelijk en verklein je de kans dat een noodaccount per ongeluk wordt vergeten.

## Stappenplan

Maak eerst verbinding met Microsoft Graph PowerShell en inventariseer de bestaande Conditional Access-beleidsregels en de Object-ID van de break-glass uitsluitingsgroep.

```powershell safe
Connect-MgGraph -Scopes "Policy.Read.All", "Policy.ReadWrite.ConditionalAccess", "Group.Read.All"

Get-MgIdentityConditionalAccessPolicy |
    Select-Object DisplayName, State, Id

$excludeGroup = Get-MgGroup -Filter "displayName eq 'SG-CA-Exclude-BreakGlass'"
$excludeGroup | Select-Object DisplayName, Id
```

Maak vervolgens een basisbeleid aan dat MFA vereist voor alle gebruikers op alle cloudapplicaties, maar de break-glass groep uitsluit en in Report-only modus start.

```powershell change admin
$excludeGroupId = (Get-MgGroup -Filter "displayName eq 'SG-CA-Exclude-BreakGlass'").Id

$caParams = @{
    displayName = "CA03 - Require MFA for All Users"
    state       = "enabledForReportingButNotEnforced"
    conditions  = @{
        users = @{
            includeUsers  = @("All")
            excludeGroups = @($excludeGroupId)
        }
        applications = @{
            includeApplications = @("All")
        }
        clientAppTypes = @("browser", "mobileAppsAndDesktopClients")
    }
    grantControls = @{
        operator        = "OR"
        builtInControls = @("mfa")
    }
}

New-MgIdentityConditionalAccessPolicy -BodyParameter $caParams
```

Zodra uit de Sign-in Logs (Report-only tabblad) blijkt dat gebruikers en serviceaccounts geen onverwachte blokkades raken, zet je het beleid actief met `Update-MgIdentityConditionalAccessPolicy`.

```powershell change admin
$policy = Get-MgIdentityConditionalAccessPolicy -Filter "displayName eq 'CA03 - Require MFA for All Users'"
Update-MgIdentityConditionalAccessPolicy -ConditionalAccessPolicyId $policy.Id -State "enabled"
```

## Voorbeeld

Onderstaande uitvoer toont het overzicht van beleidsregels op de beheerwerkplek nadat het basisbeleid in Report-only modus is aangemaakt.

```text output
PS C:\> Get-MgIdentityConditionalAccessPolicy | Select-Object DisplayName, State

DisplayName                                       State
-----------                                       -----
CA01 - Block Legacy Authentication                enabled
CA02 - Require MFA for Admins                     enabled
CA03 - Require MFA for All Users                  enabledForReportingButNotEnforced
CA04 - Require Compliant or Hybrid Joined Device  enabledForReportingButNotEnforced
```

## Veelvoorkomende fouten

- **Geen break-glass uitsluiting bij nieuw beleid:** Bij een MFA-storing of verkeerde netwerklocatie sluit je ook Global Administrators buiten. Houd minimaal twee cloud-only `*.onmicrosoft.com` noodaccounts buiten Conditional Access en beveilig deze met FIDO2-sleutels in een fysieke kluis.
- **Security Defaults en Conditional Access tegelijk willen gebruiken:** Security Defaults moeten uitgeschakeld zijn voordat je eigen Conditional Access-beleidsregels actief zet.
- **Beleid direct op `enabled` zetten zonder Report-only fase:** Serviceaccounts of niet-beheerde apparaten van externe partners kunnen direct geblokkeerd raken. Draai nieuw beleid altijd minimaal enkele dagen in Report-only.
- **Vergeten van `All` bij uitzonderingen voor gasten of serviceaccounts:** Controleer vooraf of niet-interactieve aanmeldingen (zoals scripts met gebruikersnaam/wachtwoord) geraakt worden door MFA-eisen en migreer deze naar Managed Identities of App Registrations.

## Controle achteraf

Controleer via Microsoft Graph dat alle actieve beleidsregels de break-glass groep uitsluiten en bekijk de huidige status van elk beleid.

```powershell safe
Get-MgIdentityConditionalAccessPolicy | ForEach-Object {
    [PSCustomObject]@{
        Name          = $_.DisplayName
        State         = $_.State
        ExcludeGroups = ($_.Conditions.Users.ExcludeGroups -join ", ")
        Controls      = ($_.GrantControls.BuiltInControls -join ", ")
    }
} | Format-Table -AutoSize
```

Controleer in de uitvoer dat elke actieve regel de verwachte `ExcludeGroups`-GUID bevat en dat er geen ongewenste blokkades optreden in de Entra ID Sign-in Logs.
---
id: wsrv-entra-sspr-password-writeback
title: Self-Service Password Reset (SSPR) met Password Writeback naar on-premises AD configureren
category: windows-server
subcategory: Hybride Identity
description: Richt Self-Service Password Reset met Password Writeback in zodat wachtwoordwijzigingen uit Microsoft Entra ID direct terugschrijven naar on-premises Active Directory.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Microsoft Entra ID, Active Directory, PowerShell]
tags: [sspr, password writeback, entra connect, active directory, wachtwoordbeheer, adsyncconfig, hybride identity, mfa]
wp: [B1-K2-W1, P2-K1-W2]
related: [entra-connect-hybrid-identity-concept, wsrv-entra-phs-pta-adfs-keuze, wsrv-entra-connect-health-monitoring]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Self-Service Password Reset (SSPR) kunnen gebruikers zelf een vergeten wachtwoord opnieuw instellen of hun account ontgrendelen via `https://passwordreset.microsoftonline.com` zonder tussenkomst van de servicedesk. In een hybride omgeving werkt dit pas volledig wanneer Password Writeback actief is, zodat het nieuwe wachtwoord vanuit Microsoft Entra ID direct wordt teruggeschreven naar het on-premises Active Directory-account.

Voor Password Writeback heeft het Active Directory Connector-account van Entra Connect (meestal `MSOL_<hex>`) specifieke gedelegeerde rechten nodig in Active Directory, waaronder `Reset password`, `Change password` en schrijfrechten op `lockoutTime` en `pwdLastSet`. Daarnaast worden on-premises wachtwoordcomplexiteitsregels en wachtwoordgeschiedenis direct tijdens de reset afgedwongen.

| Onderdeel | Vereiste | Controlelocatie |
| --- | --- | --- |
| Licentie | Microsoft Entra ID P1 of P2 (of M365 Business Premium) | Entra admin center -> Licenses |
| Entra Connect | Password Writeback aangevinkt in configuratiewizard | Entra Connect wizard / `PasswordResetService` |
| AD-machtigingen | Gedelegeerde rechten voor `MSOL_*` connectoraccount | `Set-ADSyncPasswordWritebackPermissions` |
| Netwerkverkeer | Uitgaand HTTPS (TCP 443) vanaf `SRV-SYNC01` naar Service Bus | Firewall / proxy zonder TLS-inspectie |

Zorg er altijd voor dat beheerdersaccounts (leden van Domain Admins of andere beschermde AD-groepen met `AdminCount=1`) niet afhankelijk zijn van SSPR voor terugschrijven; Active Directory blokkeert wijzigingen via `AdminSDHolder` op deze accounts tenzij expliciet anders ingericht, en dat is ook bewust zo ontworpen voor beveiliging.

## Stappenplan

Achterhaal eerst op de Entra Connect-server (`SRV-SYNC01`) de naam van het Active Directory Connector-account dat door Entra Connect wordt gebruikt.

```powershell safe
Import-Module ADSync
$adConnector = Get-ADSyncConnector | Where-Object { $_.Type -eq "AD" }
$adConnector | Select-Object Name, Type
$adConnector.ConnectivityParameters | Where-Object { $_.Name -match "User|Forest" } |
    Select-Object Name, Value
```

Ken daarna met de officiële Microsoft-module `AdSyncConfig.psm1` de benodigde Password Writeback-machtigingen toe op het domein of op de specifieke gebruikers-OU. Voer dit uit met een Domain Admin-account.

```powershell change admin
Import-Module "C:\Program Files\Microsoft Azure Active Directory Connect\AdSyncConfig\AdSyncConfig.psm1"

# Machtigingen toekennen op het volledige domein of op een specifieke OU
Set-ADSyncPasswordWritebackPermissions `
    -ADConnectorAccountName "MSOL_a1b2c3d4e5" `
    -ADConnectorAccountDomain "contoso.local" `
    -ADObjectDN "OU=Gebruikers,DC=contoso,DC=local"
```

Schakel vervolgens in de Entra Connect-configuratiewizard onder `Customize synchronization options` -> `Optional features` de optie **Password writeback** in. Activeer daarna in het Microsoft Entra admin center onder **Protection -> Password reset -> On-premises integration** de opties **Enable password write back for synced users** en **Allow users to unlock accounts without resetting their password**.

Controleer of de `ADSync`-service draait en herstart deze indien nodig na het aanpassen van de rechten.

```powershell change admin
Restart-Service -Name "ADSync"
Get-Service -Name "ADSync" | Select-Object Name, Status, StartType
```

## Voorbeeld

Onderstaande uitvoer op `SRV-SYNC01.contoso.local` toont het toekennen van de rechten en de succesvolle opstartmelding van de Password Writeback-listener in het Application-logboek.

```text output
PS C:\> Set-ADSyncPasswordWritebackPermissions -ADConnectorAccountName "MSOL_a1b2c3d4e5" -ADConnectorAccountDomain "contoso.local" -ADObjectDN "OU=Gebruikers,DC=contoso,DC=local"
Successfully configured Password Writeback permissions on OU=Gebruikers,DC=contoso,DC=local.

PS C:\> Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='PasswordResetService'} -MaxEvents 2 | Format-List TimeCreated, Id, Message

TimeCreated : 9-12-2026 11:05:18
Id          : 31000
Message     : Password writeback service is in a healthy state. Listening for password reset requests.
```

## Veelvoorkomende fouten

- **Foutcode `SSPR_0029` of `Access is denied` bij wachtwoordreset:** Het `MSOL_*`-account mist rechten op de betreffende OU of de gebruiker heeft `AdminCount=1` waardoor overerving van rechten is uitgeschakeld. Herstel de rechten met `Set-ADSyncPasswordWritebackPermissions` of schakel overerving in voor reguliere gebruikers.
- **Minimale wachtwoordleeftijd blokkeert reset niet, maar wel wachtwoordwijziging:** Let op dat on-premises Fine-Grained Password Policies (FGPP) en domeinwachtwoordbeleid direct door de DC worden gecontroleerd bij een SSPR-actie; een te simpel wachtwoord wordt geweigerd.
- **SSL/TLS-inspectie op de firewall breekt verbinding:** Password Writeback gebruikt uitgaande Azure Service Bus-verbindingen op TCP 443. Sluit `*.servicebus.windows.net` uit van SSL-decryptie op de proxy.
- **Gebruiker is niet geregistreerd voor SSPR-methoden:** Zorg voor gecombineerde registratie (MFA + SSPR) zodat gebruikers hun Microsoft Authenticator of telefoonnummer al bij eerste aanmelding instellen.

## Controle achteraf

Test SSPR met een regulier testaccount (geen Domain Admin) in een incognito-browser op `https://passwordreset.microsoftonline.com` en controleer daarna het Application-eventlog op `SRV-SYNC01` en het `PasswordLastSet`-attribuut in Active Directory.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName      = 'Application'
    ProviderName = 'PasswordResetService'
} -MaxEvents 5 | Select-Object TimeCreated, Id, LevelDisplayName, Message

Get-ADUser -Identity "t.testgebruiker" -Properties PasswordLastSet, LockedOut |
    Select-Object SamAccountName, PasswordLastSet, LockedOut
```

Controleer in de uitvoer dat Event ID `31000` of een geslaagde resetmelding (Event ID `31001`) aanwezig is en dat `PasswordLastSet` in Active Directory direct overeenkomt met het tijdstip van de cloudreset.
---
id: wsrv-entra-connect-staging-mode-failover
title: Entra Connect Staging Server inrichten en gecontroleerd omschakelen bij storing
category: windows-server
subcategory: Hybride Identity
description: Richt een Microsoft Entra Connect-server in Staging Mode in en voer een veilige failover uit wanneer de primaire synchronisatieserver uitvalt.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Microsoft Entra ID, PowerShell, Active Directory]
tags: [entra connect, staging mode, failover, disaster recovery, adsync, synchronisatie, high availability, hybride identity]
wp: [B1-K2-W2, P2-K2-W2]
related: [entra-connect-hybrid-identity-concept, windows-server-azure-ad-connect-sync-filtering, wsrv-entra-connect-health-monitoring, windows-server-entra-cloud-sync-vs-connect-sync]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft Entra Connect ondersteunt geen actief-actief clustering op dezelfde tenant. Om toch hoge beschikbaarheid te garanderen bij hardwarefalen, onderhoud of upgrades, richt je een tweede server in **Staging Mode** in. Een staging-server importeert en verwerkt alle wijzigingen uit Active Directory en Microsoft Entra ID lokaal in zijn eigen database, maar exporteert niets naar de cloud en voert geen Password Hash Sync of Password Writeback uit.

Met een goed ingerichte staging-server kun je binnen enkele minuten gecontroleerd omschakelen (failover) zonder een volledige nieuwe installatie of urenlange herinrichting van aangepaste synchronisatieregels. Bovendien gebruik je de staging-server om nieuwe Entra Connect-versies of aangepaste sync-regels veilig te testen voordat ze in productie gaan.

| Serverrol | Import & Sync | Export naar Entra ID | Password Hash Sync / Writeback |
| --- | --- | --- | --- |
| Primaire server (`SRV-SYNC01`) | Actief | Actief | Actief (indien ingeschakeld) |
| Staging server (`SRV-SYNC02`) | Actief | Geblokkeerd (Staging Mode) | Geblokkeerd (Staging Mode) |

Exporteer altijd de configuratie van de primaire server als JSON-profiel voordat je de staging-server installeert. Zo voorkom je afwijkingen in OU-filtering, attribuutselectie en aangepaste synchronisatieregels tussen beide servers.

## Stappenplan

Exporteer eerst op de primaire server (`SRV-SYNC01`) de volledige synchronisatieconfiguratie en controleer de huidige status van de scheduler.

```powershell safe
Import-Module ADSync
Get-ADSyncScheduler | Select-Object SyncCycleEnabled, StagingModeEnabled, NextSyncCycleStartTimeInUTC
Get-ADSyncConnectorRunStatus
```

```powershell change admin
$exportPad = "C:\Backups\EntraConnect\Config-SRV-SYNC01"
New-Item -Path $exportPad -ItemType Directory -Force | Out-Null
Get-ADSyncServerConfiguration -Path $exportPad
```

Kopieer de geëxporteerde JSON-bestanden naar de secundaire server (`SRV-SYNC02`), installeer daar dezelfde versie van Microsoft Entra Connect, kies **Import synchronization settings** en vink op de laatste stap **Enable staging mode** aan.

Wanneer je gecontroleerd wilt omschakelen naar `SRV-SYNC02` (bijvoorbeeld bij onderhoud of een storing van `SRV-SYNC01`), voer je de volgende volgorde strikt uit:

1. **Op `SRV-SYNC01` (indien nog bereikbaar):** schakel eerst de synchronisatiecyclus uit en zet `SRV-SYNC01` via de Entra Connect-configuratiewizard (`Configure staging mode`) in Staging Mode, of zet de server uit bij een volledige storing.
2. **Op `SRV-SYNC02`:** controleer dat er geen oude synchronisatietaak meer loopt en schakel Staging Mode uit via de Entra Connect-configuratiewizard (`Configure staging mode` -> vinkje uit).
3. Start op de nieuwe actieve server (`SRV-SYNC02`) direct een volledige of delta-synchronisatie.

```powershell change admin
# Op SRV-SYNC01 (indien nog bereikbaar) voordat je de wizard draait
Set-ADSyncScheduler -SyncCycleEnabled $false

# Op SRV-SYNC02 nadat Staging Mode via de wizard is uitgeschakeld
Set-ADSyncScheduler -SyncCycleEnabled $true
Start-ADSyncSyncCycle -PolicyType Delta
```

## Voorbeeld

Onderstaande voorbeelduitvoer op `SRV-SYNC02.contoso.local` laat het resultaat zien direct nadat Staging Mode via de configuratiewizard is uitgeschakeld en de eerste delta-synchronisatie is gestart.

```text output
PS C:\> Get-ADSyncScheduler | Select-Object SyncCycleEnabled, StagingModeEnabled, CustomizedSyncCycleInterval

SyncCycleEnabled StagingModeEnabled CustomizedSyncCycleInterval
---------------- ------------------ ---------------------------
            True              False 00:30:00

PS C:\> Start-ADSyncSyncCycle -PolicyType Delta

Result
------
Success
```

## Veelvoorkomende fouten

- **Twee actieve Entra Connect-servers tegelijk:** Als `SRV-SYNC01` na een storing weer opstart terwijl `SRV-SYNC02` al actief is, proberen beide servers tegelijk naar Entra ID te exporteren. Dit veroorzaakt conflicten en exportfouten. Schakel `SRV-SYNC01` direct over naar Staging Mode of ontkoppel het netwerk totdat de rol is aangepast.
- **Verschil in aangepaste synchronisatieregels:** Wijzigingen die na installatie op `SRV-SYNC01` zijn gemaakt worden niet automatisch gekopieerd naar `SRV-SYNC02`. Exporteer configuratiewijzigingen structureel en pas ze op beide servers toe.
- **Vergeten van Password Writeback- of PTA-agents bij failover:** Zorg dat de nieuwe actieve server dezelfde netwerktoegang (TCP 443) en dezelfde AD-rechten voor het `MSOL_*`-connectoraccount heeft, anders stopt SSPR Password Writeback na de failover.
- **Staging-server met verouderde versie:** Houd de Entra Connect-versie op de staging-server altijd gelijk aan of één stap nieuwer dan de primaire server.

## Controle achteraf

Controleer op beide servers de Staging Mode-status en verifieer in het Application-logboek of de Synchronization Service Manager op `SRV-SYNC02` dat de export naar Microsoft Entra ID succesvol is afgerond.

```powershell safe
Import-Module ADSync
Get-ADSyncScheduler | Select-Object SyncCycleEnabled, StagingModeEnabled, NextSyncCycleStartTimeInUTC
Get-ADSyncGlobalSettingsParameter | Where-Object { $_.Name -eq "Microsoft.Synchronize.StagingMode" }
```

Controleer in de uitvoer dat `StagingModeEnabled` op `SRV-SYNC02` op `False` staat (en op `SRV-SYNC01` op `True` zodra die weer online is) en dat in Microsoft Entra Connect Health geen synchronisatieachterstand wordt gemeld.
---
id: wsrv-entra-connect-health-monitoring
title: Entra Connect Health voor AD DS en Sync: synchronisatiefouten en alerts opvolgen
category: windows-server
subcategory: Hybride Identity
description: Controleer de status van Microsoft Entra Connect Health-agents voor AD DS en Sync en los veelvoorkomende synchronisatiefouten gestructureerd op.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Microsoft Entra ID, Active Directory, PowerShell]
tags: [entra connect health, adsync, synchronisatiefouten, monitoring, alerts, csexport, active directory, troubleshooting]
wp: [B1-K2-W2, P2-K2-W2]
related: [wsrv-entra-connect-staging-mode-failover, windows-server-azure-ad-connect-sync-filtering, entra-connect-hybrid-identity-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft Entra Connect Health geeft vanuit het Microsoft Entra admin center centraal inzicht in de gezondheid van on-premises domeincontrollers (AD DS), AD FS-servers en de Entra Connect Sync-server. Wanneer een synchronisatiecyclus stopt, dubbele attributen (`AttributeValueMustBeUnique`) ontstaan of een domeincontroller replicatieproblemen heeft, genereert Connect Health direct een alert en e-mailmelding.

De Connect Health Sync-agent wordt automatisch meegeïnstalleerd met Entra Connect, terwijl de AD DS-agent los op elke domeincontroller wordt geplaatst. Wanneer alerts uitblijven of synchronisatiefouten zich opstapelen, controleer je zowel de lokale agentservices en uitgaande HTTPS-connectiviteit als de exacte exportfouten in de Connector Space.

| Onderdeel | Windows-services | Diagnosecommando / Tool |
| --- | --- | --- |
| Connect Health Sync Agent | `AdHealthSyncMonitor`, `AdHealthSyncInsights`, `AdHealthSyncUpdater` | `Test-AzureAdConnectHealthConnectivity -Role Sync` |
| Connect Health AD DS Agent | `AdHealthADDSMonitor`, `AdHealthADDSInsights`, `AdHealthADDSUpdater` | `Test-AzureAdConnectHealthConnectivity -Role ADDS` |
| Sync Export Errors | `ADSync` | `csexport.exe` + `CSExportAnalyzer.exe` |
| Eventlog-bron | Application Log | `Directory Synchronization` en `ADSync` |

Zorg dat elke domeincontroller in het forest de AD DS-agent draait en dat e-mailnotificaties in het Entra admin center onder **Entra Connect -> Connect Health -> Notification settings** naar een beheerdistributielijst gaan.

## Stappenplan

Controleer eerst op de Entra Connect-server (`SRV-SYNC01`) of op een domeincontroller (`SRV-DC01`) of alle Connect Health-services actief zijn.

```powershell safe
# Op de Entra Connect-server (SRV-SYNC01)
Get-Service -Name "AdHealthSync*", "ADSync" -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType

# Op een domeincontroller (SRV-DC01)
Get-Service -Name "AdHealthADDS*" -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType
```

Test daarna met de officiële diagnostische module of de server alle vereiste Microsoft Entra Connect Health-eindpunten over TCP 443 zonder blokkade bereikt.

```powershell safe
Import-Module "C:\Program Files\Azure Ad Connect Health Sync Agent\Tools\AdHealthSync.psm1" -ErrorAction SilentlyContinue
Test-AzureAdConnectHealthConnectivity -Role Sync
```

Als Connect Health synchronisatiefouten rapporteert (zoals `Duplicate Attribute` of `InvalidSoftMatch`), controleer dan eerst de foutmeldingen in het Application-logboek en exporteer openstaande exportfouten uit de Entra ID-connector naar een leesbare CSV.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName      = 'Application'
    ProviderName = 'ADSync', 'Directory Synchronization'
    Level        = 2, 3
} -MaxEvents 10 | Select-Object TimeCreated, ProviderName, Id, Message
```

```cmd admin
cd /d "C:\Program Files\Microsoft Azure AD Sync\Bin"
csexport.exe "contoso.onmicrosoft.com - AAD" "C:\Temp\export-errors.xml" /f:x
CSExportAnalyzer.exe "C:\Temp\export-errors.xml" > "C:\Temp\export-errors.csv"
```

Open `C:\Temp\export-errors.csv` of bekijk de objecten in de **Synchronization Service Manager** (`miisclient.exe`) om het conflicterende `UserPrincipalName` of `proxyAddresses`-attribuut in Active Directory te corrigeren en start daarna een delta-sync.

```powershell change admin
Import-Module ADSync
Start-ADSyncSyncCycle -PolicyType Delta
```

## Voorbeeld

Onderstaande uitvoer op `SRV-SYNC01.contoso.local` laat de servicecontrole en een geslaagde connectiviteitstest van de Connect Health Sync-agent zien.

```text output
PS C:\> Get-Service -Name "AdHealthSync*", "ADSync" | Select-Object Name, Status, StartType

Name                 Status  StartType
----                 ------  ---------
AdHealthSyncInsights Running Automatic
AdHealthSyncMonitor  Running Automatic
AdHealthSyncUpdater  Running Automatic
ADSync               Running Automatic

PS C:\> Test-AzureAdConnectHealthConnectivity -Role Sync
Checking connectivity to endpoint: https://management.azure.com ... Success
Checking connectivity to endpoint: https://policykeyservice.dc.ad.msft.net ... Success
Checking connectivity to endpoint: https://contoso-health.servicebus.windows.net ... Success
All connectivity checks passed.
```

## Veelvoorkomende fouten

- **Alert `Health Service data is not up to date`:** De Connect Health-agent kan de Azure Service Bus-eindpunten niet bereiken door een proxy zonder systeemproxy-configuratie of TLS-inspectie. Controleer met `Test-AzureAdConnectHealthConnectivity` en stel indien nodig `Set-AzureAdConnectHealthProxySettings` in.
- **`AttributeValueMustBeUnique` bij dubbele `proxyAddresses` of `UserPrincipalName`:** Twee on-premises gebruikers of groepen delen hetzelfde SMTP-adres. Zoek het dubbele adres op in AD met `Get-ADObject -Filter "proxyAddresses -like '*naam@contoso.com*'"` en corrigeer het dubbele object.
- **Sync gestopt door `Export Deletion Threshold` (Event ID 6900/6956):** Wanneer meer dan 500 objecten tegelijk verwijderd dreigen te worden, pauzeert Entra Connect de export uit voorzorg. Onderzoek eerst de oorzaak (bijv. een uitgevinkte OU) voordat je de drempel tijdelijk uitschakelt.
- **Vergeten licentie voor Connect Health:** Entra Connect Health voor AD DS en AD FS vereist minimaal een Microsoft Entra ID P1-licentie in de tenant; zonder licentie blijven de dashboards leeg.

## Controle achteraf

Controleer na het oplossen van de fouten dat de laatste synchronisatiecyclus zonder fouten is afgerond en dat de Connect Health-services actief blijven zonder recente foutmeldingen in het eventlog.

```powershell safe
Get-ADSyncScheduler | Select-Object SyncCycleEnabled, StagingModeEnabled, NextSyncCycleStartTimeInUTC
Get-ADSyncConnectorRunStatus
```

Controleer in de uitvoer dat `Get-ADSyncConnectorRunStatus` leeg is (geen vastgelopen run) en verifieer in het Microsoft Entra admin center onder **Connect Health -> Sync errors** dat het aantal openstaande fouten naar nul zakt.
---
id: wsrv-entra-kerberos-cloud-trust-fido2
title: Cloud Kerberos Trust inrichten voor Windows Hello for Business en FIDO2 op on-premises shares
category: windows-server
subcategory: Hybride Identity
description: Configureer Microsoft Entra Kerberos Cloud Trust zodat gebruikers met Windows Hello for Business of FIDO2-sleutels direct toegang krijgen tot on-premises SMB-shares en servers.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Microsoft Entra ID, Kerberos, PowerShell, Active Directory]
tags: [cloud kerberos trust, windows hello for business, fido2, passwordless, smb, active directory, entra id, kerberos]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-hybrid-ad-join-troubleshooting-dsregcmd, wsrv-entra-seamless-sso-kerberos-rollover, wsrv-entra-conditional-access-basisbeleid]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer gebruikers wachtwoordloos aanmelden met Windows Hello for Business (WHfB) of een FIDO2-beveiligingssleutel op een Microsoft Entra Joined of Hybrid Entra Joined Windows-werkstation, hebben ze standaard geen on-premises Kerberos Ticket-Granting Ticket (TGT) voor toegang tot lokale fileservers (`\\SRV-FS01\Data`) of intranetapplicaties. Met **Microsoft Entra Kerberos (Cloud Kerberos Trust)** verhelpt je dit zonder een complexe on-premises PKI of certificaatuitgifte op domeincontrollers te hoeven beheren.

Bij het inrichten van Cloud Kerberos Trust wordt in Active Directory een lichtgewicht Read-Only Domain Controller (RODC)-serverobject met de naam `AzureADKerberos` en een bijbehorend `krbtgt_AzureAD`-account aangemaakt. Microsoft Entra ID geeft vervolgens gedeeltelijke Kerberos-TGT's uit, die door een lokale domeincontroller worden omgewisseld voor een volledig on-premises Kerberos-ticket.

| Onderdeel | Functie | Vereiste |
| --- | --- | --- |
| `AzureADHybridAuthenticationManagement` | PowerShell-module voor inrichting Cloud Kerberos | Installeren op beheerstation met RSAT/AD-toegang |
| `AzureADKerberos` (RODC-object) | Vertegenwoordigt Entra Kerberos in on-premises AD | Automatisch aangemaakt in OU `Domain Controllers` |
| Clientbeleid (`UseCloudTrustForOnPremAuth`) | Activeert Cloud Kerberos Trust op Windows-clients | Via Intune Settings Catalog of Group Policy |
| Ondersteunde OS-versies | Windows 10 21H2+ / Windows 11 en Server 2016+ DC's | Lijnzicht naar een DC bij toegang tot on-premises bron |

Cloud Kerberos Trust is de aanbevolen methode voor nieuwe wachtwoordloze implementaties, omdat het in minuten is in te richten en zowel Windows Hello for Business als FIDO2-beveiligingssleutels ondersteunt.

## Stappenplan

Installeer eerst de officiële PowerShell-module `AzureADHybridAuthenticationManagement` op een domeingekoppelde beheerserver (bijvoorbeeld `SRV-MGMT01`) en vraag de on-premises Domain Admin-gegevens veilig op.

```powershell change admin
Install-Module -Name AzureADHybridAuthenticationManagement -Force
Import-Module AzureADHybridAuthenticationManagement

$onPremCred = Get-Credential -UserName "CONTOSO\beheer-ad" -Message "Voer on-premises Domain Admin-gegevens in"
```

Maak nu het Microsoft Entra Kerberos-serverobject aan in Active Directory en koppel dit aan de Microsoft Entra-tenant. Het opgegeven `UserPrincipalName` moet een Entra ID-account met de rol Global Administrator of Hybrid Identity Administrator zijn.

```powershell change admin
Set-AzureADKerberosServer `
    -Domain "contoso.local" `
    -UserPrincipalName "admin@contoso.com" `
    -DomainCredential $onPremCred
```

Configureer daarna op de Windows-werkstations het beleid **Use cloud trust for on-premises authentication** via Microsoft Intune (Endpoint security -> Account protection / Settings Catalog) of via Group Policy (`Computer Configuration -> Administrative Templates -> Windows Components -> Windows Hello for Business -> Use cloud trust for on-premises authentication = Enabled`).

Controleer op een domeincontroller of het nieuwe `AzureADKerberos`-object correct in Active Directory is gerepliceerd.

```powershell safe
Import-Module ActiveDirectory
Get-ADComputer -Identity "AzureADKerberos" -Properties Enabled, Description, DistinguishedName |
    Select-Object Name, Enabled, DistinguishedName
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont het opvragen van de geconfigureerde Cloud Kerberos-server op `SRV-MGMT01` en de ticketcontrole op een Windows 11-werkstation na wachtwoordloze aanmelding.

```text output
PS C:\> Get-AzureADKerberosServer -Domain "contoso.local" -UserPrincipalName "admin@contoso.com"

DomainName          : contoso.local
CloudKeyId          : 7b4e1190-2a14-4d88-9c31-0f12a8e4c901
LastUpdated         : 9-12-2026 12:10:44
KeyVersionNumber    : 1

C:\> klist cloud_debug
Cloud Kerberos Debug info:
    Cloud TGT present: YES
    Cloud TGT domain:  CONTOSO.LOCAL
    OnPrem TGT present: YES
```

## Veelvoorkomende fouten

- **Toegang tot SMB-share blijft om wachtwoord vragen voor beheerdersaccounts:** Gebruikers die lid zijn van gevoelige groepen (zoals Domain Admins of Enterprise Admins) worden standaard geblokkeerd door de `Denied RODC Password Replication Group`. Gebruik reguliere gebruikersaccounts voor Cloud Kerberos Trust en voeg nooit Domain Admins toe aan de toegestane groep.
- **Vergeten van de clientpolicy `UseCloudTrustForOnPremAuth`:** Alleen het aanmaken van het AD-object is niet genoeg; zonder de Intune- of GPO-instelling vraagt Windows Hello for Business geen gedeeltelijke cloud-TGT op.
- **Geen on-premises DC bereikbaar vanaf het werkstation:** Voor de omwisseling van de gedeeltelijke cloud-TGT naar een volledig Kerberos-ticket moet het werkstation (eventueel via VPN) een lokale domeincontroller kunnen bereiken over TCP/UDP 88.
- **Gebruiker is een cloud-only account zonder AD-koppeling:** Cloud Kerberos Trust werkt alleen voor hybride gebruikers die vanuit on-premises Active Directory naar Microsoft Entra ID zijn gesynchroniseerd.

## Controle achteraf

Controleer op een testwerkstation na aanmelding met Windows Hello for Business of FIDO2 zowel de `dsregcmd`-status als de opgehaalde Kerberos-tickets en test de toegang tot een netwerkshare (`\\SRV-FS01\Data`).

```cmd safe
dsregcmd /status | findstr /i "AzureAdJoined DomainJoined AzureAdPrt OnPremTgt"
klist cloud_debug
```

Controleer in de uitvoer dat `AzureAdPrt` op `YES` staat, `OnPremTgt` (of `Cloud TGT present` in `klist cloud_debug`) op `YES` staat en dat `dir \\SRV-FS01\Data` zonder wachtwoordprompt slaagt.
---
id: wsrv-entra-b2b-gasttoegang-access-reviews
title: Entra ID B2B-gasttoegang beheren met External Collaboration Settings en Access Reviews
category: windows-server
subcategory: Microsoft Entra ID
description: Beperk wie externe B2B-gastgebruikers mag uitnodigen in Microsoft Entra ID en richt geautomatiseerde Access Reviews in om verlopen gasttoegang op te ruimen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Microsoft Entra ID, PowerShell, Microsoft Graph, Microsoft 365]
tags: [entra id, b2b, gastgebruikers, access reviews, external collaboration, governance, microsoft graph, security]
wp: [P2-K1-W2, P2-K2-W1]
related: [entra-id-gebruikers-groepen-graph, wsrv-entra-conditional-access-basisbeleid, entra-id-pim-privileged-identity-management]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Via Microsoft Entra External ID (B2B-samenwerking) werken externe partners en leveranciers met hun eigen account samen in Microsoft Teams, SharePoint en bedrijfsapplicaties zonder dat je aparte on-premises AD-accounts hoeft aan te maken. Zonder duidelijke governance stapelen inactieve gastaccounts zich echter snel op, waardoor ex-leveranciers ongemerkt toegang houden tot vertrouwelijke documenten.

Met **External Collaboration Settings** bepaal je vooraf welke interne rollen gasten mogen uitnodigen en hoe beperkt de leesrechten van een gastgebruiker in de directory zijn. Met **Access Reviews** (onderdeel van Microsoft Entra ID Governance / P2) laat je groeps- of applicatie-eigenaren periodiek bevestigen of elke gast nog toegang nodig heeft, waarbij niet-bevestigde gasten automatisch worden verwijderd.

| Instelling | Standaardwaarde | Aanbevolen instelling | Effect |
| --- | --- | --- | --- |
| `AllowInvitesFrom` | `everyone` | `adminsAndGuestInviters` | Alleen beheerders en Guest Inviters kunnen gasten uitnodigen |
| `GuestUserRoleId` | Beperkte gasttoegang | Meest restrictief (`2af84b1e-32c8-42b7-82bc-daa82404023b`) | Gasten zien geen andere gebruikers of groepslidmaatschappen |
| Access Review-frequentie | Geen | Elk kwartaal (`quarterly`) | Eigenaar beoordeelt actief of gasttoegang behouden blijft |
| Actie bij geen reactie | Geen wijziging | `removeAccess` (auto-apply) | Verlopen gasttoegang wordt automatisch ingetrokken |

Combineer B2B-governance altijd met een Conditional Access-beleid dat MFA afdwingt voor gastgebruikers (of via Cross-tenant access settings de MFA-claim van vertrouwde partnertenants accepteert).

## Stappenplan

Maak eerst verbinding met Microsoft Graph PowerShell en controleer de huidige External Collaboration Settings en alle bestaande gastaccounts in de tenant.

```powershell safe
Connect-MgGraph -Scopes "Policy.ReadWrite.Authorization", "User.Read.All", "AccessReview.ReadWrite.All"

Get-MgPolicyAuthorizationPolicy |
    Select-Object DisplayName, AllowInvitesFrom, GuestUserRoleId

Get-MgUser -Filter "userType eq 'Guest'" -Property DisplayName, UserPrincipalName, ExternalUserState, CreatedDateTime |
    Select-Object DisplayName, UserPrincipalName, ExternalUserState, CreatedDateTime
```

Beperk vervolgens via Graph PowerShell het uitnodigen van gasten tot beheerders en gebruikers met de rol **Guest Inviter**, en zet de directory-rechten van gasten op het meest restrictieve niveau.

```powershell change admin
Update-MgPolicyAuthorizationPolicy `
    -AllowInvitesFrom "adminsAndGuestInviters" `
    -GuestUserRoleId "2af84b1e-32c8-42b7-82bc-daa82404023b"
```

Maak daarna een kwartaal-Access Review aan voor alle gastgebruikers in een specifieke samenwerkingsgroep (bijvoorbeeld `M365-Project-PartnerX`). Groepseigenaren ontvangen een e-mail om toegang te beoordelen; bij geen reactie wordt de toegang automatisch ingetrokken.

```powershell change admin
$group = Get-MgGroup -Filter "displayName eq 'M365-Project-PartnerX'"

$reviewParams = @{
    displayName = "Kwartaalreview Gasten - M365-Project-PartnerX"
    descriptionForAdmins = "Automatische kwartaalcontrole op B2B-gastgebruikers"
    descriptionForReviewers = "Beoordeel of deze externe gebruiker nog toegang nodig heeft tot Project PartnerX."
    scope = @{
        "@odata.type" = "#microsoft.graph.accessReviewQueryScope"
        query         = "/groups/$($group.Id)/members/microsoft.graph.user/?`$filter=(userType eq 'Guest')"
        queryType     = "MicrosoftGraph"
    }
    reviewers = @(
        @{
            query     = "/groups/$($group.Id)/owners"
            queryType = "MicrosoftGraph"
        }
    )
    settings = @{
        mailNotificationsEnabled        = $true
        reminderNotificationsEnabled    = $true
        justificationRequiredOnApproval = $true
        defaultDecisionEnabled          = $true
        defaultDecision                 = "Deny"
        instanceDurationInDays          = 14
        autoApplyDecisionsEnabled       = $true
        recommendationsEnabled          = $true
        recurrence = @{
            pattern = @{
                type     = "absoluteMonthly"
                interval = 3
            }
            range = @{
                type      = "noEnd"
                startDate = (Get-Date).ToString("yyyy-MM-dd")
            }
        }
    }
}

New-MgIdentityGovernanceAccessReviewDefinition -BodyParameter $reviewParams
```

## Voorbeeld

Onderstaande uitvoer toont de aangescherpte autorisatie-instellingen en de actieve Access Review-definities in de tenant.

```text output
PS C:\> Get-MgPolicyAuthorizationPolicy | Select-Object AllowInvitesFrom, GuestUserRoleId

AllowInvitesFrom       GuestUserRoleId
----------------       ---------------
adminsAndGuestInviters 2af84b1e-32c8-42b7-82bc-daa82404023b

PS C:\> Get-MgIdentityGovernanceAccessReviewDefinition | Select-Object DisplayName, Status

DisplayName                                   Status
-----------                                   ------
Kwartaalreview Gasten - M365-Project-PartnerX InProgress
```

## Veelvoorkomende fouten

- **Groep heeft geen eigenaar (owner) bij Access Review:** Als een Microsoft 365-groep geen eigenaar heeft, kan niemand de review uitvoeren en vervalt bij `defaultDecision = Deny` de toegang van alle gasten. Stel altijd `fallbackReviewers` in op een beheergroep of controleer vooraf de groepseigenaren.
- **Ontbrekende Entra ID P2 / Governance-licentie:** Het aanmaken van Access Reviews via PowerShell of het portaal mislukt met een autorisatiefout als de tenant geen Microsoft Entra ID P2- of Entra ID Governance-licenties bezit.
- **Gasten uitnodigen geblokkeerd terwijl Teams-eigenaren dat wel nodig hebben:** Als teams zelfstandig met vaste partners moeten samenwerken, combineer `adminsAndGuestInviters` dan met Entitlement Management (Access Packages) zodat externe aanvragen via een gecontroleerde goedkeuringsflow lopen.
- **Openstaande `PendingAcceptance`-uitnodigingen nooit opruimen:** Gasten die hun uitnodiging nooit hebben geaccepteerd blijven wel als object in de directory staan. Ruim oude `PendingAcceptance`-accounts periodiek op.

## Controle achteraf

Controleer dat de autorisatiepolicy is toegepast, dat de Access Review actief is en welke gasten nog op `PendingAcceptance` staan.

```powershell safe
Get-MgPolicyAuthorizationPolicy | Select-Object AllowInvitesFrom, GuestUserRoleId
Get-MgIdentityGovernanceAccessReviewDefinition | Select-Object DisplayName, Status, Id
Get-MgUser -Filter "userType eq 'Guest' and externalUserState eq 'PendingAcceptance'" |
    Select-Object DisplayName, UserPrincipalName, CreatedDateTime
```

Controleer in de uitvoer dat `AllowInvitesFrom` op `adminsAndGuestInviters` staat en dat de nieuwe Access Review de status `InProgress` of `Initializing` toont.
---
id: wsrv-entra-group-writeback-cloud-sync
title: Entra ID Group Writeback configureren voor hybride beveiligings- en M365-groepen
category: windows-server
subcategory: Hybride Identity
description: Schrijf cloudbeveiligingsgroepen en Microsoft 365-groepen vanuit Microsoft Entra ID terug naar on-premises Active Directory met Entra Cloud Sync of Entra Connect.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Microsoft Entra ID, Active Directory, PowerShell]
tags: [group writeback, entra cloud sync, entra connect, active directory, m365 groepen, security groups, hybride identity, ou]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-entra-cloud-sync-vs-connect-sync, windows-server-entra-id-dynamic-groups-regels, entra-id-gebruikers-groepen-graph]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel hybride organisaties worden groepen steeds vaker centraal beheerd in Microsoft Entra ID (bijvoorbeeld via Dynamic Groups, Access Packages of Privileged Identity Management), maar hebben on-premises fileservers, applicaties of Exchange-servers diezelfde groepen nog nodig in Active Directory. Met **Group Writeback** schrijf je cloudgroepen automatisch terug als Active Directory-groepen in een aangewezen Organizational Unit (OU).

Let bij het ontwerp op het verschil tussen de twee engines: Microsoft heeft de oude Entra Connect Group Writeback V2 voor beveiligingsgroepen vervangen door **Microsoft Entra Cloud Sync (Group provisioning to Active Directory)**. Gebruik Entra Cloud Sync voor het terugschrijven van cloud-beveiligingsgroepen naar AD, terwijl Entra Connect Group Writeback nog wordt gebruikt voor Microsoft 365-groepen in hybride Exchange-scenario's.

| Scenario | Aanbevolen methode | Doeltype in Active Directory | Vereiste machtigingen op doel-OU |
| --- | --- | --- | --- |
| Cloud Security Groups naar AD | Entra Cloud Sync (Group provisioning to AD) | Universal Security Group | Rechten voor `provAgentgMSA$` op doel-OU |
| Microsoft 365-groepen (Exchange Hybrid) | Entra Connect (Group Writeback) | Universal Distribution Group | Rechten voor `MSOL_*`-account via `AdSyncConfig` |
| Role-assignable Entra-groepen | Niet ondersteund voor writeback | N.v.t. | Uitgesloten uit beveiligingsoogpunt |

Maak altijd een aparte, lege OU aan in Active Directory (bijvoorbeeld `OU=CloudGroups,DC=contoso,DC=local`) voor teruggeschreven groepen en sluit deze OU uit van inkomende synchronisatie in Entra Connect als je onnodige synclussen wilt voorkomen.

## Stappenplan

Maak eerst in Active Directory op `SRV-DC01` een toegewijde OU aan voor teruggeschreven cloudgroepen en voorkom per ongeluk verwijderen.

```powershell change admin
Import-Module ActiveDirectory
New-ADOrganizationalUnit `
    -Name "CloudGroups" `
    -Path "DC=contoso,DC=local" `
    -Description "Teruggeschreven beveiligings- en M365-groepen uit Microsoft Entra ID" `
    -ProtectedFromAccidentalDeletion $true
```

Voor **Entra Connect Group Writeback** (Microsoft 365-groepen) ken je op `SRV-SYNC01` de vereiste OU-rechten toe aan het `MSOL_*`-connectoraccount met de module `AdSyncConfig.psm1`.

```powershell change admin
Import-Module "C:\Program Files\Microsoft Azure Active Directory Connect\AdSyncConfig\AdSyncConfig.psm1"

Set-ADSyncUnifiedGroupWritebackPermissions `
    -ADConnectorAccountName "MSOL_a1b2c3d4e5" `
    -ADConnectorAccountDomain "contoso.local" `
    -ADObjectDN "OU=CloudGroups,DC=contoso,DC=local"
```

Voor **Entra Cloud Sync (Group provisioning to Active Directory)** installeer je de Microsoft Entra Provisioning Agent op een member server (die draait onder het gMSA-account `provAgentgMSA$`) en geef je dat gMSA-account in Active Directory gedelegeerde rechten (`Create/Delete Group objects`, `Read/Write all properties`) op `OU=CloudGroups,DC=contoso,DC=local`. Daarna configureer je in het Microsoft Entra admin center onder **Entra Connect -> Cloud sync -> New configuration -> Provision Microsoft Entra ID to Active Directory** de gewenste doel-OU en selecteer je de cloudgroepen in de scoping filters.

Controleer via Microsoft Graph PowerShell welke cloud-beveiligingsgroepen geschikt zijn voor writeback (niet al gesynchroniseerd vanaf on-premises en niet role-assignable).

```powershell safe
Connect-MgGraph -Scopes "Group.Read.All"
Get-MgGroup -Filter "securityEnabled eq true" -Property DisplayName, Id, OnPremisesSyncEnabled, IsAssignableToRole |
    Where-Object { $_.OnPremisesSyncEnabled -ne $true -and $_.IsAssignableToRole -ne $true } |
    Select-Object DisplayName, Id
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` toont de succesvol teruggeschreven cloudgroepen in de OU `OU=CloudGroups,DC=contoso,DC=local`.

```text output
PS C:\> Get-ADGroup -SearchBase "OU=CloudGroups,DC=contoso,DC=local" -Filter * -Properties GroupCategory, GroupScope, Description | Format-Table Name, GroupCategory, GroupScope, Description -AutoSize

Name                        GroupCategory GroupScope Description
----                        ------------- ---------- -----------
SG-Cloud-Fileshare-Finance  Security      Universal  Teruggeschreven via Entra Cloud Sync
SG-Cloud-VPN-Gebruikers     Security      Universal  Teruggeschreven via Entra Cloud Sync
```

## Veelvoorkomende fouten

- **Onvoldoende OU-rechten voor `provAgentgMSA$` of `MSOL_*`:** De provisioning-logs in Entra ID tonen `Insufficient access rights to perform the operation`. Controleer dat het juiste serviceaccount schrijfrechten op de doel-OU en onderliggende groepsobjecten heeft.
- **Role-assignable groepen proberen terug te schrijven:** Groepen waarbij `IsAssignableToRole` op `True` staat worden bewust geblokkeerd voor Group Writeback om privilege escalation tussen cloud en AD te voorkomen.
- **Leden van teruggeschreven groep verschijnen niet in AD:** Alleen gebruikers die zelf ook hybride gesynchroniseerd zijn (met een bestaand AD-account) kunnen als lid van de teruggeschreven AD-groep worden toegevoegd; cloud-only gebruikers of B2B-gasten worden overgeslagen.
- **Te lange groepsnaam voor `sAMAccountName`:** Active Directory beperkt `sAMAccountName` van groepen tot 64 tekens (en oudere tools tot 20 tekens). Houd cloud-groepsnamen kort en eenduidig.

## Controle achteraf

Verifieer op een domeincontroller dat de teruggeschreven groepen en hun hybride leden correct in Active Directory staan en controleer op `SRV-SYNC01` (bij Entra Connect) of `UnifiedGroupWriteback` actief is.

```powershell safe
Get-ADGroup -SearchBase "OU=CloudGroups,DC=contoso,DC=local" -Filter * |
    ForEach-Object {
        [PSCustomObject]@{
            GroupName   = $_.Name
            Scope       = $_.GroupScope
            MemberCount = (Get-ADGroupMember -Identity $_).Count
        }
    } | Format-Table -AutoSize
```

Controleer in de uitvoer dat de verwachte cloudgroepen als `Universal`-groepen aanwezig zijn en dat `MemberCount` overeenkomt met het aantal hybride gebruikers in de brongroep in Microsoft Entra ID.
---
id: wsrv-entra-audit-signin-logs-graph
title: Entra ID Sign-in Logs en Audit Logs opvragen en filteren met Microsoft Graph PowerShell
category: windows-server
subcategory: Microsoft Entra ID
description: Raadpleeg, filter en exporteer Microsoft Entra ID Sign-in Logs en Directory Audit Logs met Microsoft Graph PowerShell voor incidentonderzoek en compliance.
kind: command
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Microsoft Entra ID, PowerShell, Microsoft Graph, Windows Server]
tags: [entra id, sign-in logs, audit logs, microsoft graph, troubleshooting, security, logging, incident response]
wp: [B1-K2-W2, P2-K2-W2]
related: [wsrv-entra-conditional-access-basisbeleid, entra-id-pim-privileged-identity-management, entra-id-app-registrations-enterprise-apps]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een geblokkeerde aanmelding, een verdachte roltoekenning of een beveiligingsincident vormen de **Sign-in Logs** en **Directory Audit Logs** in Microsoft Entra ID de belangrijkste bewijsbron. Via het webportaal kost het filteren over grote hoeveelheden regels vaak veel tijd, terwijl je met de PowerShell-module `Microsoft.Graph.Reports` direct op foutcodes, gebruikers, tijdsvensters en beheeracties filtert en uitvoer exporteert naar CSV voor verdere analyse.

Sign-in Logs tonen wie wanneer, vanaf welk IP-adres, met welke applicatie en met welk Conditional Access-resultaat heeft geprobeerd aan te melden. Directory Audit Logs registreren wijzigingen in de tenant zelf, zoals het aanmaken van gebruikers, het toekennen van beheerdersrollen of het aanpassen van Conditional Access-beleid.

| Cmdlet | Logbron | Typisch gebruik | Belangrijke OData-filters |
| --- | --- | --- | --- |
| `Get-MgAuditLogSignIn` | Sign-in Logs | Mislukte aanmeldingen, CA-blokkades, MFA-problemen | `status/errorCode ne 0`, `userPrincipalName eq '...'`, `createdDateTime ge ...` |
| `Get-MgAuditLogDirectoryAudit` | Directory Audit Logs | Rolwijzigingen, app-registraties, beleidsaanpassingen | `category eq 'RoleManagement'`, `activityDisplayName eq '...'` |
| `Export-Csv` | Lokale uitvoer | Bewijsmateriaal voor incidentrapportage of SIEM | `-NoTypeInformation -Encoding UTF8` |

Houd rekening met de standaard bewaartermijn in Microsoft Entra ID: 7 dagen bij Entra ID Free en 30 dagen bij Entra ID P1/P2. Voor langere retentie stuur je beide logstromen via Diagnostic Settings door naar een Log Analytics-werkruimte of Storage Account.

## Stappenplan

Maak eerst read-only verbinding met Microsoft Graph PowerShell met de minimaal vereiste machtigingen (`AuditLog.Read.All` en `Directory.Read.All`).

```powershell safe
Connect-MgGraph -Scopes "AuditLog.Read.All", "Directory.Read.All"
```

Vraag de laatste 25 mislukte aanmeldingen op (waarbij `status/errorCode` ongelijk is aan `0`) en toon gebruiker, applicatie, IP-adres, foutcode en reden.

```powershell safe
Get-MgAuditLogSignIn -Filter "status/errorCode ne 0" -Top 25 |
    Select-Object CreatedDateTime,
        UserPrincipalName,
        AppDisplayName,
        IpAddress,
        @{Name='ErrorCode';Expression={$_.Status.ErrorCode}},
        @{Name='FailureReason';Expression={$_.Status.FailureReason}},
        ConditionalAccessStatus |
    Format-Table -AutoSize
```

Filter vervolgens gericht op een specifieke gebruiker binnen de afgelopen 24 uur en exporteer het resultaat naar een CSV-bestand voor incidentdocumentatie.

```powershell safe
$startTijd = (Get-Date).ToUniversalTime().AddHours(-24).ToString("yyyy-MM-ddTHH:mm:ssZ")
$filter = "userPrincipalName eq 'j.jansen@contoso.com' and createdDateTime ge $startTijd"

$signIns = Get-MgAuditLogSignIn -Filter $filter -Top 50 |
    Select-Object CreatedDateTime,
        UserPrincipalName,
        AppDisplayName,
        IpAddress,
        @{Name='ErrorCode';Expression={$_.Status.ErrorCode}},
        @{Name='FailureReason';Expression={$_.Status.FailureReason}}

New-Item -Path "C:\Logs" -ItemType Directory -Force | Out-Null
$signIns | Export-Csv -Path "C:\Logs\EntraSignIns-j.jansen.csv" -NoTypeInformation -Encoding UTF8
```

Raadpleeg tot slot de Directory Audit Logs om recente wijzigingen in beheerdersrollen of Conditional Access-beleid te controleren.

```powershell safe
Get-MgAuditLogDirectoryAudit -Filter "category eq 'RoleManagement' or category eq 'Policy'" -Top 20 |
    Select-Object ActivityDateTime,
        Category,
        ActivityDisplayName,
        Result,
        @{Name='InitiatedBy';Expression={$_.InitiatedBy.User.UserPrincipalName}} |
    Format-Table -AutoSize
```

## Voorbeeld

Onderstaande uitvoer toont mislukte aanmeldingen inclusief veelvoorkomende Entra-foutcodes (`53003` voor Conditional Access-blokkade en `50126` voor ongeldig wachtwoord) en een recente roltoekenning.

```text output
PS C:\> Get-MgAuditLogSignIn -Filter "status/errorCode ne 0" -Top 3 | Select-Object CreatedDateTime, UserPrincipalName, AppDisplayName, IpAddress, @{N='ErrorCode';E={$_.Status.ErrorCode}}

CreatedDateTime     UserPrincipalName    AppDisplayName           IpAddress     ErrorCode
---------------     -----------------    --------------           ---------     ---------
9-12-2026 13:42:11  j.jansen@contoso.com Office365 Shell WCSS     203.0.113.45      53003
9-12-2026 13:38:04  m.bakker@contoso.com Microsoft Teams          198.51.100.12     50126
9-12-2026 13:21:55  j.jansen@contoso.com Azure Portal             203.0.113.45      50074

PS C:\> Get-MgAuditLogDirectoryAudit -Filter "category eq 'RoleManagement'" -Top 2 | Select-Object ActivityDateTime, ActivityDisplayName, Result

ActivityDateTime    ActivityDisplayName  Result
----------------    -------------------  ------
9-12-2026 12:15:09  Add member to role   success
9-12-2026 11:04:32  Remove member from role success
```

## Veelvoorkomende fouten

- **Fout `Authorization_RequestDenied` of `B2C/P1 license required` bij `Get-MgAuditLogSignIn`:** Het opvragen van Sign-in Logs via Microsoft Graph vereist naast de scope `AuditLog.Read.All` ook minimaal een Microsoft Entra ID P1-licentie in de tenant en een rol zoals Security Reader, Global Reader of Reports Reader.
- **Verkeerde datumnotatie in OData-filter:** Graph API vereist ISO 8601 UTC-notatie (`yyyy-MM-ddTHH:mm:ssZ`). Lokale Nederlandse datumnotaties (`9-12-2026`) geven direct een `BadRequest`-fout.
- **Vergeten van `-Top` op grote tenants:** Zonder `-Top` of tijdsfilter haalt `-All` potentieel honderdduizenden logregels op, wat leidt tot Graph API throttling (`HTTP 429`). Filter altijd eerst op `createdDateTime`.
- **Onvolledige context bij `InitiatedBy`:** Wanneer een wijziging door een applicatie of service principal is uitgevoerd, is `$_.InitiatedBy.User.UserPrincipalName` leeg; controleer in dat geval `$_.InitiatedBy.App.DisplayName`.

## Controle achteraf

Controleer dat het geëxporteerde CSV-bestand niet leeg is en verbreek daarna de Graph-sessie zodat er geen onnodige open beheersessie achterblijft.

```powershell safe
Import-Csv -Path "C:\Logs\EntraSignIns-j.jansen.csv" | Measure-Object | Select-Object Count
Get-MgContext | Select-Object Account, TenantId, Scopes
Disconnect-MgGraph
```

Controleer in de uitvoer dat `Count` het verwachte aantal geëxporteerde regels toont en dat `Disconnect-MgGraph` de actieve sessie netjes afsluit.
