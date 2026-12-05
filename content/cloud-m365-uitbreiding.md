---
id: entra-id-gebruikers-groepen-graph
title: Microsoft Entra ID: gebruikers en groepen beheren met Microsoft Graph PowerShell
category: windows-server
subcategory: Cloud en Identity
description: Gebruikers en groepen aanmaken, opzoeken, aanpassen en beheren in Microsoft Entra ID met de Microsoft Graph PowerShell SDK.
kind: procedure
platform: Microsoft Entra ID, PowerShell 7
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Graph, PowerShell, Microsoft 365]
tags: [entra id, azure ad, azure active directory, microsoft graph, mggraph, Connect-MgGraph, Get-MgUser, New-MgUser, Update-MgUser, Get-MgGroup, New-MgGroup, New-MgGroupMember, Remove-MgGroupMemberByRef, gebruikers beheren, groepen beheren, cloud identity, upn, userprincipalname, security group, microsoft 365 group, powershell cloud]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [ad-gebruikers-groepen-powershell, m365-licenties-toewijzen, entra-conditional-access-concept, powershell-gebruikers-uit-csv, cia-triad-least-privilege]
rights: Entra ID-rol User Administrator of Groups Administrator (of hoger), met de juiste gedelegeerde Graph-scopes
status: official
errorcodes: []
source: Microsoft Learn - Microsoft Graph PowerShell SDK overview | https://learn.microsoft.com/en-us/powershell/microsoftgraph/overview | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Manage Microsoft Entra users with PowerShell | https://learn.microsoft.com/en-us/microsoft-365/enterprise/manage-user-accounts-and-licenses-with-microsoft-365-powershell | official | niet live gecontroleerd (2026-12)
---
## Doel

Microsoft Entra ID (voorheen Azure Active Directory) is de cloud-identiteitsdienst achter Microsoft 365 en Azure. Waar je in een lokale Active Directory werkt met de module `ActiveDirectory` (`Get-ADUser`, `New-ADUser`), gebruik je in de cloud de **Microsoft Graph PowerShell SDK**. De oudere modules `MSOnline` en `AzureAD` zijn uitgefaseerd en worden niet meer gebruikt in nieuwe scripts.

Met dit artikel kun je veilig verbinding maken met Microsoft Graph, gebruikers en groepen opvragen, nieuwe accounts aanmaken, lidmaatschappen beheren en accounts uitschakelen.

## Verschil met lokale Active Directory en groepstypen

In Entra ID bestaan geen Organizational Units (OU's) en geen klassieke Group Policy Objects (GPO's). Je structureert beheer vooral met **groepen**, **administratieve eenheden (Administrative Units)** en **rollen**.

| Groepstype | Gebruik | E-mailadres / Teams |
| --- | --- | --- |
| Security Group | Rechten, licenties, Conditional Access, Intune-beleid | Nee |
| Microsoft 365 Group | Samenwerking (Teams, SharePoint, gedeelde agenda/mailbox) | Ja |

Daarnaast kies je bij elke groep het lidmaatschapstype:

- **Assigned (Toegewezen)**: je voegt leden handmatig of via een script toe.
- **Dynamic User / Dynamic Device**: Entra ID vult de groep automatisch op basis van een regel (bijvoorbeeld afdeling = `Servicedesk`). Hiervoor is een Microsoft Entra ID P1-licentie (of hoger) nodig.

## Voorbereiding

1. Gebruik bij voorkeur **PowerShell 7** (Windows PowerShell 5.1 werkt ook, maar PowerShell 7 is sneller en beter ondersteund).
2. Installeer alleen de benodigde submodules om installatietijd en geheugen te besparen: `Microsoft.Graph.Users` en `Microsoft.Graph.Groups` (of de volledige module `Microsoft.Graph`).
3. Vraag alleen de rechten (scopes) aan die je echt nodig hebt volgens het *least privilege*-principe.

Module installeren voor de huidige gebruiker (geen lokale administrator nodig):

```powershell change
Install-Module Microsoft.Graph.Users, Microsoft.Graph.Groups -Scope CurrentUser
```

## Commando's

### 1. Verbinden en context controleren

Verbind met gedelegeerde rechten voor gebruikers en groepen. Er opent een aanmeldscherm in de browser.

```powershell safe
Connect-MgGraph -Scopes "User.ReadWrite.All", "Group.ReadWrite.All"
Get-MgContext | Select-Object Account, TenantId, Scopes
```

> [!TIP] Wil je alleen gegevens lezen tijdens een onderzoek? Gebruik dan `"User.Read.All", "Group.Read.All"` zodat je niet per ongeluk iets wijzigt.

### 2. Gebruikers opvragen en filteren

Alle gebruikers met kerngegevens tonen (beperkt tot de eerste 20):

```powershell safe
Get-MgUser -Top 20 -Property Id, DisplayName, UserPrincipalName, Department, AccountEnabled |
    Select-Object DisplayName, UserPrincipalName, Department, AccountEnabled
```

Een specifieke gebruiker opzoeken op UserPrincipalName (UPN) of filteren op afdeling:

```powershell safe
Get-MgUser -UserId "sanne.devries@contoso.nl" -Property Id, DisplayName, UserPrincipalName, UsageLocation, AccountEnabled
Get-MgUser -Filter "department eq 'Servicedesk'" -Property DisplayName, UserPrincipalName
```

Zoeken met `-Search` (bijvoorbeeld op een deel van de naam) vereist de header `-ConsistencyLevel eventual`:

```powershell safe
Get-MgUser -Search '"displayName:Sanne"' -ConsistencyLevel eventual -Property DisplayName, UserPrincipalName
```

### 3. Nieuwe gebruiker aanmaken

Bij het aanmaken van een cloudgebruiker zijn onder andere `DisplayName`, `UserPrincipalName`, `MailNickname`, `AccountEnabled` en `PasswordProfile` verplicht.

```powershell change
$passwordProfile = @{
    Password                      = "Tijdelijk!Wachtwoord2026"
    ForceChangePasswordNextSignIn = $true
}

New-MgUser -DisplayName "Bram Jansen" `
    -UserPrincipalName "bram.jansen@contoso.nl" `
    -MailNickname "bram.jansen" `
    -GivenName "Bram" `
    -Surname "Jansen" `
    -Department "Servicedesk" `
    -UsageLocation "NL" `
    -AccountEnabled:$true `
    -PasswordProfile $passwordProfile
```

> [!WAARSCHUWING] Zet nooit een vast wachtwoord in een gedeeld script of Git-repository. Genereer per gebruiker een sterk tijdelijk wachtwoord en forceer altijd een wachtwoordwijziging bij eerste aanmelding (`ForceChangePasswordNextSignIn = $true`).

### 4. Gebruiker aanpassen of uitschakelen

Bij offboarding schakel je het account uit in plaats van het direct te verwijderen:

```powershell change
Update-MgUser -UserId "bram.jansen@contoso.nl" -AccountEnabled:$false
```

### 5. Beveiligingsgroep aanmaken en leden beheren

Een nieuwe Security Group aanmaken:

```powershell change
New-MgGroup -DisplayName "SG-Servicedesk" `
    -Description "Medewerkers van de IT-servicedesk" `
    -MailEnabled:$false `
    -MailNickname "sg-servicedesk" `
    -SecurityEnabled:$true
```

Een gebruiker toevoegen aan een groep (Microsoft Graph werkt met object-ID's):

```powershell change
$group = Get-MgGroup -Filter "displayName eq 'SG-Servicedesk'"
$user  = Get-MgUser -UserId "bram.jansen@contoso.nl"

New-MgGroupMember -GroupId $group.Id -DirectoryObjectId $user.Id
```

Leden van een groep opvragen en een lid weer verwijderen:

```powershell safe
Get-MgGroupMember -GroupId $group.Id | ForEach-Object {
    Get-MgUser -UserId $_.Id -Property DisplayName, UserPrincipalName |
        Select-Object DisplayName, UserPrincipalName
}
```

```powershell change
Remove-MgGroupMemberByRef -GroupId $group.Id -DirectoryObjectId $user.Id
```

### 6. Sessie beëindigen

Verbreek de verbinding als je klaar bent, zeker op een gedeelde beheerwerkplek:

```powershell safe
Disconnect-MgGraph
```

> [!VERIFIEER] Cmdlet-parameters en benodigde scopes in de Microsoft Graph PowerShell SDK kunnen per SDK-versie (v1 vs v2) licht afwijken. Controleer bij foutmeldingen de actuele moduleversie met `Get-Module Microsoft.Graph* -ListAvailable` en de Microsoft Learn-documentatie.

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-MgUser` met fictieve accounts binnen `contoso.nl`:

```text output
DisplayName     UserPrincipalName          Department  AccountEnabled
-----------     -----------------          ----------  --------------
Sanne de Vries  sanne.devries@contoso.nl   Servicedesk           True
Bram Jansen     bram.jansen@contoso.nl     Servicedesk           True
Karim El Amrani karim.elamrani@contoso.nl  Beheer                True
```

## Veelvoorkomende fouten

- **`Authorization_RequestDenied` of onvoldoende rechten**: je bent verbonden zonder de juiste scope (bijvoorbeeld alleen `User.Read.All` in plaats van `User.ReadWrite.All`), of jouw Entra ID-account heeft de vereiste beheerdersrol niet (zoals *User Administrator*). Ook kan een Global Administrator eerst toestemming (*admin consent*) moeten geven voor de gevraagde scopes.
- **Oude scripts met `Connect-AzureAD` of `Connect-MsolService` werken niet meer**: vervang deze commando's door de Microsoft Graph PowerShell SDK.
- **Lege eigenschappen bij `Get-MgUser`**: Graph geeft standaard een beperkte set velden terug. Geef extra eigenschappen zoals `Department`, `UsageLocation` of `AccountEnabled` expliciet mee via `-Property`.
- **Fout bij `-Search` of geavanceerde filters**: vergeet `-ConsistencyLevel eventual` niet, anders weigert Graph de query.
- **Hybride omgeving (Entra Connect)**: als een gebruiker vanuit on-premises Active Directory wordt gesynchroniseerd, kun je bepaalde eigenschappen (zoals `AccountEnabled` of `Department`) niet in Entra ID wijzigen, maar moet je dat in de lokale AD doen.

## Controle achteraf

1. Controleer met `Get-MgUser -UserId "bram.jansen@contoso.nl" -Property DisplayName, UserPrincipalName, UsageLocation, AccountEnabled` of het account correct staat ingesteld.
2. Controleer via `Get-MgGroupMember -GroupId $group.Id` of de gebruiker in de juiste beveiligingsgroep zit.
3. Beëindig de sessie met `Disconnect-MgGraph` en controleer met `Get-MgContext` dat er geen actieve sessie meer openstaat.

---
id: m365-licenties-toewijzen
title: Microsoft 365-licenties toewijzen en beheren
category: servicedesk
subcategory: Microsoft 365
description: Microsoft 365-licenties en serviceplannen controleren, toewijzen en intrekken via het Admin Center, groepsgebaseerde licenties en Microsoft Graph PowerShell.
kind: procedure
platform: Microsoft 365, Microsoft Entra ID, PowerShell 7
difficulty: beginner
tech: [Microsoft 365, Microsoft Entra ID, Microsoft Graph, PowerShell]
tags: [microsoft 365, m365, licenties, licenses, sku, skuId, Set-MgUserLicense, Get-MgSubscribedSku, Get-MgUserLicenseDetail, group-based licensing, groepsgebaseerde licenties, UsageLocation, business basic, business standard, e3, e5, servicedesk, onboarding, offboarding, licentie toewijzen, licentie intrekken]
wp: [B1-K1-W1, B1-K3-W1, B1-K3-W2]
related: [entra-id-gebruikers-groepen-graph, exchange-online-mailbox-beheer, licentiebeheer-software-inventaris, intune-apparaatbeheer-concept, cia-triad-least-privilege]
rights: Entra ID-rol License Administrator of User Administrator (of hoger)
status: official
errorcodes: []
source: Microsoft Learn - Assign Microsoft 365 licenses with PowerShell | https://learn.microsoft.com/en-us/microsoft-365/enterprise/assign-licenses-to-user-accounts-with-microsoft-365-powershell | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Group-based licensing in Microsoft Entra ID | https://learn.microsoft.com/en-us/entra/identity/users/licensing-groups-assign | official | niet live gecontroleerd (2026-12)
---
## Doel

Een gebruikersaccount in Microsoft Entra ID kan zonder licentie meestal nog geen Exchange-mailbox, Teams of OneDrive gebruiken. In Microsoft 365 bestaat een **licentie (SKU)** uit een bundel van losse **serviceplannen** (zoals Exchange Online, SharePoint, Teams en Intune). Met deze procedure wijs je licenties gecontroleerd toe, controleer je beschikbare aantallen en trek je licenties veilig in bij uitdiensttreding.

## Toewijzingsmethoden vergeleken

| Methode | Geschikt voor | Voordeel | Nadeel |
| --- | --- | --- | --- |
| Microsoft 365 Admin Center (handmatig) | Incidentele wijzigingen en kleine omgevingen | Snel en visueel voor de servicedesk | Foutgevoelig bij grote aantallen; geen automatische koppeling aan functie |
| Groepsgebaseerde licenties (Entra ID) | Standaardisatie per afdeling of rol | Lid toevoegen/verwijderen regelt licentie automatisch | Vereist Entra ID P1 (of hoger) |
| Microsoft Graph PowerShell | Bulk-acties, onboarding-scripts en rapportage | Herhaalbaar, snel en scriptbaar | Kennis van SKU-ID's en Graph-scopes nodig |

> [!TIP] Werk in grotere organisaties bij voorkeur met **groepsgebaseerde licenties** (bijvoorbeeld groep `LIC-M365-BusinessStandard`). De servicedesk hoeft dan alleen de gebruiker aan de juiste groep toe te voegen.

## Handmatig toewijzen via het Microsoft 365 Admin Center

1. Open `admin.microsoft.com` en meld je aan met een beheeraccount met de rol **License Administrator** of **User Administrator**.
2. Ga naar **Users > Active users** en klik op de gebruiker.
3. Open het tabblad **Licenses and apps**.
4. Controleer of **Select location** (de `UsageLocation`, bijvoorbeeld *Netherlands*) is ingevuld. Zonder locatie kun je geen licentie toewijzen.
5. Vink de gewenste licentie aan. Klap eventueel **Apps** open om losse serviceplannen uit te schakelen.
6. Klik op **Save changes**.

## Commando's via Microsoft Graph PowerShell

### 1. Verbinden en beschikbare licenties (SKU's) opvragen

Verbind met de juiste scopes en bekijk welke SKU's de tenant heeft en hoeveel licenties er nog vrij zijn:

```powershell safe
Connect-MgGraph -Scopes "User.ReadWrite.All", "Organization.Read.All"

Get-MgSubscribedSku | Select-Object SkuPartNumber, SkuId, ConsumedUnits, @{
    Name       = "Enabled"
    Expression = { $_.PrepaidUnits.Enabled }
}, @{
    Name       = "Available"
    Expression = { $_.PrepaidUnits.Enabled - $_.ConsumedUnits }
}
```

### 2. UsageLocation instellen (verplicht voor licentietoewijzing)

Voordat je een licentie toewijst, moet `UsageLocation` op een ISO 3166-1 alpha-2 landcode staan (voor Nederland: `NL`).

```powershell change
Update-MgUser -UserId "bram.jansen@contoso.nl" -UsageLocation "NL"
```

### 3. Licentie toewijzen aan een gebruiker

Haal de `SkuId` op basis van de SKU-naam op en wijs de licentie toe. Vervang `SPB` door de `SkuPartNumber` uit jouw eigen tenant (bijvoorbeeld `SPE_E3`, `SPE_E5` of `O365_BUSINESS_ESSENTIALS`).

```powershell change
$sku = Get-MgSubscribedSku | Where-Object { $_.SkuPartNumber -eq "SPB" }

Set-MgUserLicense -UserId "bram.jansen@contoso.nl" `
    -AddLicenses @(@{ SkuId = $sku.SkuId }) `
    -RemoveLicenses @()
```

### 4. Huidige licenties van een gebruiker controleren

```powershell safe
Get-MgUserLicenseDetail -UserId "bram.jansen@contoso.nl" |
    Select-Object SkuPartNumber, SkuId
```

### 5. Specifiek serviceplan uitschakelen binnen een licentie

Soms mag een gebruiker een onderdeel (zoals Yammer/Viva Engage) niet gebruiken. Je kunt de `ServicePlanId` opvragen en meegeven in `DisabledPlans`:

```powershell safe
($sku.ServicePlans) | Select-Object ServicePlanName, ServicePlanId
```

```powershell change
$disabledPlanId = ($sku.ServicePlans | Where-Object { $_.ServicePlanName -eq "YAMMER_ENTERPRISE" }).ServicePlanId

Set-MgUserLicense -UserId "bram.jansen@contoso.nl" `
    -AddLicenses @(@{
        SkuId         = $sku.SkuId
        DisabledPlans = @($disabledPlanId)
    }) `
    -RemoveLicenses @()
```

### 6. Licentie intrekken (bijvoorbeeld bij offboarding)

```powershell change
Set-MgUserLicense -UserId "bram.jansen@contoso.nl" `
    -AddLicenses @() `
    -RemoveLicenses @($sku.SkuId)
```

> [!WAARSCHUWING] Wanneer je een Exchange Online-licentie van een gebruikersmailbox verwijdert, wordt de mailbox na een bewaartermijn (standaard 30 dagen) definitief verwijderd. Zet de mailbox bij offboarding eerst om naar een **gedeeld postvak** (Shared Mailbox) als de e-mail bewaard moet blijven.

> [!VERIFIEER] De exacte `SkuPartNumber`-namen (zoals `SPB` voor Microsoft 365 Business Premium of `SPE_E3` voor Microsoft 365 E3) en serviceplannamen veranderen soms wanneer Microsoft pakketten hernoemt. Controleer altijd de actuele lijst in jouw tenant met `Get-MgSubscribedSku`.

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-MgSubscribedSku` (fictieve aantallen en GUID's):

```text output
SkuPartNumber            SkuId                                ConsumedUnits Enabled Available
-------------            -----                                ------------- ------- ---------
SPB                      00000000-0000-0000-0000-000000000001            42      50         8
O365_BUSINESS_ESSENTIALS 00000000-0000-0000-0000-000000000002            15      20         5
EXCHANGESTANDARD         00000000-0000-0000-0000-000000000003             4       5         1
```

## Veelvoorkomende fouten

- **Foutmelding dat de locatie ontbreekt (`License cannot be assigned to a user without a usage location specified`)**: stel eerst `UsageLocation` in op `"NL"` (of het juiste land).
- **Geen vrije licenties beschikbaar**: `Available` is `0`. Controleer of er licenties vastzitten bij uitgeschakelde accounts of bestel extra licenties bij via de licentiebeheerder.
- **Conflicterende serviceplannen**: twee licenties bevatten hetzelfde onderdeel (bijvoorbeeld Exchange Online Plan 1 en Plan 2). Schakel het overlappende serviceplan uit of verwijder de oude licentie.
- **Directe wijziging lukt niet bij groepsgebaseerde licenties**: een licentie die via een Entra ID-groep is toegewezen, kun je niet los bij de gebruiker uitschakelen. Verwijder de gebruiker uit de licentiegroep.
- **Gebruiker ziet mailbox of Teams niet direct**: na het toewijzen van een licentie kan provisioning 15 tot 60 minuten duren.

## Controle achteraf

1. Controleer met `Get-MgUserLicenseDetail -UserId "bram.jansen@contoso.nl"` of de juiste SKU aan het account gekoppeld is.
2. Controleer bij nieuwe medewerkers na ongeveer 15–30 minuten of de mailbox is aangemaakt en de gebruiker kan aanmelden op `portal.office.com`.
3. Verbreek de Graph-sessie met `Disconnect-MgGraph` als het beheer klaar is.

---
id: exchange-online-mailbox-beheer
title: Exchange Online: mailboxen, gedeelde postvakken en machtigingen beheren
category: windows-server
subcategory: Cloud en E-mail
description: Gebruikersmailboxen en gedeelde postvakken (Shared Mailboxes) aanmaken, converteren en beheren met FullAccess, SendAs en SendOnBehalf in Exchange Online PowerShell.
kind: procedure
platform: Exchange Online, Microsoft 365, PowerShell 7
difficulty: gemiddeld
tech: [Exchange Online, PowerShell, Microsoft 365]
tags: [exchange online, exo, ExchangeOnlineManagement, Connect-ExchangeOnline, Get-EXOMailbox, Get-EXOMailboxStatistics, Set-Mailbox, New-Mailbox, shared mailbox, gedeeld postvak, FullAccess, SendAs, SendOnBehalf, Add-MailboxPermission, Add-RecipientPermission, auto-mapping, automapping, mailbox converteren, offboarding, out of office, automatisch antwoord]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W2]
related: [m365-licenties-toewijzen, entra-id-gebruikers-groepen-graph, dns-recordtypen-uitleg, phishingincident-procedure, gecompromitteerd-account-afhandelen]
rights: Exchange Administrator-rol (of Recipient Management in Exchange Online)
status: official
errorcodes: []
source: Microsoft Learn - Exchange Online PowerShell | https://learn.microsoft.com/en-us/powershell/exchange/exchange-online-powershell | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Manage permissions for recipients in Exchange Online | https://learn.microsoft.com/en-us/exchange/recipients-in-exchange-online/manage-permissions-for-recipients | official | niet live gecontroleerd (2026-12)
---
## Doel

Exchange Online verzorgt e-mail, agenda's en contactpersonen binnen Microsoft 365. In het dagelijks beheer en bij de servicedesk komen drie taken veel terug: gedeelde postvakken (Shared Mailboxes) inrichten, mailboxmachtigingen instellen en mailboxen van vertrokken medewerkers veilig bewaren. Met de module `ExchangeOnlineManagement` (EXO V3) voer je deze taken snel en nauwkeurig uit.

## Mailboxtypen en machtigingen

### Veelvoorkomende mailboxtypen

| Type | Licentie nodig? | Typisch gebruik |
| --- | --- | --- |
| User Mailbox | Ja | Persoonlijk postvak van een medewerker |
| Shared Mailbox | Nee (tot 50 GB, zonder archief/litigation hold) | Afdelingsmailbox zoals `servicedesk@contoso.nl` of bewaarde oud-medewerker |
| Room / Equipment Mailbox | Nee | Vergaderruimtes en uitleenapparatuur (beamers, auto's) |

### Delegatiemachtigingen

| Machtiging | Wat kan de gebruiker? | Afzender bij versturen |
| --- | --- | --- |
| FullAccess | Mailbox openen, lezen, mappen beheren (geen mail versturen namens) | Niet van toepassing |
| SendAs | Mail versturen precies alsof het gedeelde postvak zelf stuurt | `servicedesk@contoso.nl` |
| SendOnBehalf | Mail versturen namens het postvak | `Sanne de Vries namens Servicedesk` |

## Voorbereiding

Installeer de Exchange Online PowerShell-module (eenmalig per werkplek):

```powershell change
Install-Module ExchangeOnlineManagement -Scope CurrentUser
```

Verbind met Exchange Online (er opent een interactief aanmeldscherm met MFA):

```powershell safe
Connect-ExchangeOnline -UserPrincipalName "beheerder@contoso.nl"
```

## Commando's

### 1. Mailboxen en grootte bekijken

Gebruik de moderne `Get-EXO*`-cmdlets; die zijn sneller en stabieler dan de oudere `Get-Mailbox`-varianten.

```powershell safe
Get-EXOMailbox -Identity "sanne.devries@contoso.nl" |
    Select-Object DisplayName, PrimarySmtpAddress, RecipientTypeDetails

Get-EXOMailboxStatistics -Identity "sanne.devries@contoso.nl" |
    Select-Object DisplayName, ItemCount, TotalItemSize
```

### 2. Gedeeld postvak (Shared Mailbox) aanmaken

```powershell change
New-Mailbox -Shared `
    -Name "Servicedesk" `
    -DisplayName "Servicedesk" `
    -Alias "servicedesk" `
    -PrimarySmtpAddress "servicedesk@contoso.nl"
```

### 3. Machtigingen toekennen en controleren

**FullAccess** toekennen zonder AutoMapping (handig bij grote mailboxen, zodat Outlook niet traag wordt en de gebruiker het postvak desgewenst handmatig of via OWA opent):

```powershell change
Add-MailboxPermission -Identity "servicedesk@contoso.nl" `
    -User "sanne.devries@contoso.nl" `
    -AccessRights FullAccess `
    -InheritanceType All `
    -AutoMapping:$false
```

**SendAs** toekennen:

```powershell change
Add-RecipientPermission -Identity "servicedesk@contoso.nl" `
    -Trustee "sanne.devries@contoso.nl" `
    -AccessRights SendAs `
    -Confirm:$false
```

**SendOnBehalf** toekennen (let op de hashtable-notatie `@{Add=...}` zodat bestaande gemachtigden niet worden overschreven):

```powershell change
Set-Mailbox -Identity "servicedesk@contoso.nl" `
    -GrantSendOnBehalfTo @{ Add = "bram.jansen@contoso.nl" }
```

Bestaande machtigingen controleren:

```powershell safe
Get-EXOMailboxPermission -Identity "servicedesk@contoso.nl" |
    Where-Object { $_.User -notlike "NT AUTHORITY\SELF" } |
    Select-Object User, AccessRights

Get-EXORecipientPermission -Identity "servicedesk@contoso.nl" |
    Where-Object { $_.Trustee -notlike "NT AUTHORITY\SELF" } |
    Select-Object Trustee, AccessRights
```

### 4. Gebruikersmailbox omzetten naar Shared Mailbox (offboarding)

Wanneer een medewerker uit dienst gaat en het postvak tijdelijk bewaard moet blijven:

```powershell change
Set-Mailbox -Identity "bram.jansen@contoso.nl" -Type Shared
```

> [!LET OP] Controleer na het converteren of de mailbox kleiner is dan 50 GB en geen online archief of litigation hold gebruikt voordat je de Exchange-licentie verwijdert. Blokkeer ook het bijbehorende Entra ID-account zodat niemand rechtstreeks op het gedeelde postvak kan aanmelden.

### 5. Automatisch antwoord (Out of Office) instellen

```powershell change
Set-MailboxAutoReplyConfiguration -Identity "bram.jansen@contoso.nl" `
    -AutoReplyState Enabled `
    -InternalMessage "Bram is niet meer werkzaam bij Contoso. Mail servicedesk@contoso.nl." `
    -ExternalMessage "Deze medewerker is niet meer werkzaam bij Contoso. Neem contact op via servicedesk@contoso.nl."
```

### 6. Sessie netjes afsluiten

```powershell safe
Disconnect-ExchangeOnline -Confirm:$false
```

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-EXOMailboxPermission` op een gedeeld postvak:

```text output
User                     AccessRights
----                     ------------
sanne.devries@contoso.nl {FullAccess}
karim.elamrani@contoso.nl {FullAccess}
```

Voorbeelduitvoer van `Get-EXOMailboxStatistics`:

```text output
DisplayName    ItemCount TotalItemSize
-----------    --------- -------------
Sanne de Vries      1482 1.24 GB (1,331,439,861 bytes)
```

## Veelvoorkomende fouten

- **Gebruiker krijgt "Toegang geweigerd" direct na het toekennen van rechten**: wijzigingen in Exchange Online (vooral `SendAs` en `FullAccess`) kunnen 15 tot 60 minuten duren voordat ze in Outlook en Outlook on the Web actief zijn.
- **Outlook loopt vast of wordt traag**: AutoMapping staat standaard op `$true`. Bij gebruikers met veel of grote gedeelde postvakken vertraagt dit de lokale OST-cache. Schakel AutoMapping uit met `-AutoMapping:$false` (verwijder de machtiging eerst met `Remove-MailboxPermission` en voeg deze opnieuw toe).
- **Verzonden mail vanuit een gedeeld postvak belandt in de verkeerde map Verzonden items**: standaard staan verzonden berichten alleen in de persoonlijke map van de afzender. Zet dit aan op het gedeelde postvak met `Set-Mailbox -Identity "servicedesk@contoso.nl" -MessageCopyForSentAsEnabled $true -MessageCopyForSendOnBehalfEnabled $true`.
- **Gedeeld postvak loopt vol op 50 GB**: voor een gedeeld postvak boven de 50 GB (of met In-Place Archive) is een Exchange Online Plan 2-licentie vereist.
- **Te veel open sessies**: sluit altijd af met `Disconnect-ExchangeOnline`, anders kun je tegen de sessielimiet van Exchange Online aanlopen.

## Controle achteraf

1. Controleer met `Get-EXOMailbox -Identity "servicedesk@contoso.nl"` dat `RecipientTypeDetails` op `SharedMailbox` staat.
2. Controleer met `Get-EXOMailboxPermission` en `Get-EXORecipientPermission` dat alleen de bedoelde medewerkers toegang hebben.
3. Laat een gemachtigde gebruiker in Outlook on the Web (`outlook.office.com`) testen of het postvak opent en een testbericht namens het postvak kan worden verzonden.
4. Verbreek de verbinding met `Disconnect-ExchangeOnline -Confirm:$false`.

---
id: intune-apparaatbeheer-concept
title: Microsoft Intune: apparaatbeheer (MDM, MAM, Autopilot en compliance)
category: windows-server
subcategory: Endpointbeheer
description: Conceptuele uitleg van Microsoft Intune: verschil tussen MDM en MAM, klassiek AD/GPO versus modern cloudbeheer, Windows Autopilot, configuratieprofielen, compliance en externe acties.
kind: concept
platform: Microsoft Intune, Windows 10/11, iOS, Android, macOS
difficulty: gemiddeld
tech: [Microsoft Intune, Microsoft Entra ID, Windows Autopilot, MDM, MAM]
tags: [intune, microsoft intune, mdm, mam, endpoint manager, apparaatbeheer, mobile device management, mobile application management, autopilot, windows autopilot, compliance policy, configuration profile, configuratieprofiel, nalevingsbeleid, enrollment, inschrijving, byod, gpo vs intune, entra joined, wipe, retire, dsregcmd]
wp: [B1-K1-W3, B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [entra-id-gebruikers-groepen-graph, entra-conditional-access-concept, m365-licenties-toewijzen, gpo-beheer-powershell, winget-softwarebeheer, patchmanagement-procedure]
rights: Intune Administrator-rol (voor beheer in het Intune admin center)
status: official
errorcodes: []
source: Microsoft Learn - What is Microsoft Intune? | https://learn.microsoft.com/en-us/mem/intune/fundamentals/what-is-intune | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Overview of Windows Autopilot | https://learn.microsoft.com/en-us/autopilot/overview | official | niet live gecontroleerd (2026-12)
---
## Doel

Microsoft Intune is de cloudgebaseerde dienst voor **endpointbeheer** binnen Microsoft 365. Hiermee beheer en beveilig je laptops, desktops, tablets en smartphones (Windows, macOS, iOS en Android) via internet, zonder dat apparaten op het bedrijfsnetwerk of via VPN verbonden hoeven te zijn.

Dit artikel legt de kernconcepten uit zodat je Intune kunt plaatsen naast klassiek beheer met Active Directory en Group Policy (GPO), en verstandige keuzes kunt maken bij inrichting of troubleshooting.

## MDM versus MAM

Intune ondersteunt twee beheermodellen. Vaak combineert een organisatie beide.

| Kenmerk | MDM (Mobile Device Management) | MAM (Mobile Application Management) |
| --- | --- | --- |
| Wat wordt beheerd? | Het volledige apparaat (OS, instellingen, certificaten, apps) | Alleen de zakelijke apps en bedrijfsdata binnen die apps |
| Typisch scenario | Bedrijfsapparaten (zakelijke laptops en telefoons) | BYOD (privételefoons van medewerkers) |
| Inschrijving (Enrollment) | Vereist: apparaat wordt gekoppeld aan Intune | Niet verplicht (MAM-WE: *without enrollment*) |
| Voorbeelden van beleid | BitLocker afdwingen, Wi-Fi-profiel, Windows Update-ringen, apparaat wissen | PIN op Outlook-app, kopiëren/plakken naar privé-apps blokkeren, bedrijfsdata uit app wissen |

## Klassiek AD + GPO versus Entra ID + Intune

| Onderdeel | Klassiek (On-premises AD + GPO) | Modern (Entra ID + Intune) |
| --- | --- | --- |
| Netwerkvereiste | Bedrijfsnetwerk (LAN) of VPN naar domeincontroller | Alleen internetverbinding (HTTPS) |
| Apparaatidentiteit | Active Directory Domain Joined | Microsoft Entra Joined (of Hybrid Entra Joined) |
| Instellingen uitrollen | Group Policy Objects (GPO) | Configuration Profiles / Settings Catalog |
| Software uitrollen | MSI via GPO, SCCM/MECM of scripts | Intune App Management (Win32, Store/winget, M365-apps) |
| OS-installatie / uitrol | Imaging (WDS/MDT met golden image) | Windows Autopilot (bestaande OEM-Windows omvormen) |
| Updates beheren | WSUS | Windows Update for Business (Update Rings) |

## De vijf bouwstenen van Intune

### 1. Enrollment (inschrijving) en Windows Autopilot

Om een apparaat met MDM te beheren, moet het worden ingeschreven (*enrolled*) in Intune.

- **Windows Autopilot** automatiseert de eerste inrichting (*Out-of-Box Experience*, OOBE) van nieuwe Windows-laptops.
- De hardware-identiteit (**hardware hash**) van het apparaat wordt vooraf (vaak door de leverancier) geüpload naar Intune.
- Zodra de medewerker de laptop aanzet en verbinding maakt met internet, herkent Autopilot het apparaat, koppelt het aan Microsoft Entra ID (**Entra Joined**), schrijft het in bij Intune en rolt automatisch apps en instellingen uit.

### 2. Configuration Profiles (configuratieprofielen)

Configuratieprofielen bepalen *hoe* een apparaat staat ingesteld. Met de **Settings Catalog** kies je instellingen per categorie (vergelijkbaar met ADMX-sjablonen bij GPO's), zoals:

- Wi-Fi- en VPN-profielen met certificaten
- BitLocker-schijfversleuteling
- Microsoft Defender Antivirus- en Firewall-instellingen
- Windows Update-ringen (bijvoorbeeld Pilot-ring en Productie-ring)

### 3. Compliance Policies (nalevingsbeleid)

Een Compliance Policy configureert het apparaat *niet* zelf, maar **controleert** of het apparaat aan de beveiligingseisen voldoet en geeft de status `Compliant` of `Non-compliant` terug. Voorbeelden van eisen:

- BitLocker is ingeschakeld
- Minimale OS-versie is geïnstalleerd
- Firewall en antivirus zijn actief
- Apparaat is niet gejailbreakt of geroot

De kracht zit in de koppeling met **Microsoft Entra Conditional Access**: alleen een `Compliant` apparaat krijgt toegang tot bedrijfsmail of SharePoint.

### 4. App Management

Via Intune kun je apps toewijzen aan gebruikers- of apparaatgroepen met drie intenties:

- **Required**: wordt automatisch zonder tussenkomst geïnstalleerd.
- **Available for enrolled devices**: gebruiker kan de app zelf installeren via de **Bedrijfsportal** (*Company Portal*).
- **Uninstall**: verwijdert de app van het apparaat.

### 5. Remote Actions (externe acties)

| Actie | Effect | Wanneer gebruiken? |
| --- | --- | --- |
| Sync | Forceert direct ophalen van nieuw beleid | Na een beleidsaanpassing of bij troubleshooting |
| Retire (Buiten gebruik stellen) | Verwijdert alleen bedrijfsdata, zakelijke apps en Intune-profielen; privédata blijven staan | BYOD-toestel of medewerker die privételefoon niet meer zakelijk gebruikt |
| Wipe (Wissen) | Zet het volledige apparaat terug naar fabrieksinstellingen | Gestolen/verloren bedrijfsapparaat of heruitgifte |

> [!GEVAAR] Voer nooit een **Wipe** uit op een privéapparaat (BYOD): hiermee wis je ook alle persoonlijke foto's en gegevens van de medewerker. Gebruik bij BYOD altijd **Retire** of een MAM-app-wipe.

## Praktische controle op een Windows-client

Op een Windows 10/11-client controleer je met `dsregcmd /status` of het apparaat Entra Joined is en of de MDM-inschrijving (Intune) actief is.

```cmd safe
dsregcmd /status
```

Let vooral op de volgende velden in de uitvoer:
- `AzureAdJoined : YES` (apparaat is gekoppeld aan Entra ID)
- `DomainJoined : NO` (puur cloudbeheer; bij `YES` is het Hybrid Entra Joined)
- `MDMUrl` is gevuld (bijvoorbeeld met `enrollment.manage.microsoft.com`, wat aangeeft dat MDM/Intune actief is)

## Voorbeelduitvoer

Ingedikte voorbeelduitvoer van `dsregcmd /status` op een Entra Joined Windows 11-laptop met Intune:

```text output
+----------------------------------------------------------------------+
| Device State                                                         |
+----------------------------------------------------------------------+

             AzureAdJoined : YES
          EnterpriseJoined : NO
              DomainJoined : NO
                DeviceName : LT-CONTOSO-042

+----------------------------------------------------------------------+
| Tenant Details                                                       |
+----------------------------------------------------------------------+

                TenantName : Contoso B.V.
                  TenantId : 00000000-0000-0000-0000-000000000099
                    MDMUrl : https://enrollment.manage.microsoft.com/enrollmentserver/discovery.svc
```

## Veelvoorkomende fouten

- **Configuration Profile en Compliance Policy door elkaar halen**: een Compliance Policy zet BitLocker niet *aan*; hij meldt alleen dat het apparaat `Non-compliant` is. Je hebt dus zowel een configuratieprofiel (instellen) als een compliance policy (controleren) nodig.
- **Gebruiker heeft geen Intune-licentie**: automatische inschrijving (MDM auto-enrollment) mislukt stilzwijgend als de gebruiker geen licentie met Microsoft Intune Plan 1 (zoals M365 Business Premium, E3 of E5) heeft.
- **Conflicterende profielen**: als twee configuratieprofielen dezelfde instelling verschillend instellen voor dezelfde gebruiker of groep, raakt de instelling in status `Conflict` en wordt deze niet betrouwbaar toegepast.
- **Vergeten om Compliance te koppelen aan Conditional Access**: zonder Conditional Access-regel heeft de status `Non-compliant` alleen een meldende functie en blokkeert het geen toegang.

## Controle achteraf

1. Controleer op de client met `dsregcmd /status` of `AzureAdJoined` op `YES` staat en `MDMUrl` is gevuld.
2. Controleer in het Microsoft Intune admin center (`intune.microsoft.com`) onder **Devices > All devices** of het apparaat zichtbaar is, recent heeft ingecheckt (*Last check-in*) en de status `Compliant` heeft.
3. Controleer onder **Device configuration** en **Managed Apps** of er geen profielen op `Error` of `Conflict` staan.

---
id: entra-conditional-access-concept
title: Microsoft Entra Conditional Access: concept, opbouw en best practices
category: security
subcategory: Identiteit en toegang
description: Hoe Microsoft Entra Conditional Access werkt binnen Zero Trust: signalen, voorwaarden, toegangscontroles, break-glass accounts, report-only modus en veilig uitrollen.
kind: concept
platform: Microsoft Entra ID, Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Entra ID, Conditional Access, MFA, Zero Trust]
tags: [conditional access, voorwaardelijke toegang, entra id, azure ad, zero trust, mfa, multifactor authentication, break-glass, noodaccount, report-only, alleen rapporteren, what if, compliant device, named locations, benoemde locaties, legacy authentication, sessiebeheer, toegangsbeleid, security defaults]
wp: [P2-K2-W1, B1-K2-W1, B1-K2-W2]
related: [mfa-authenticatie, entra-id-gebruikers-groepen-graph, intune-apparaatbeheer-concept, cia-triad-least-privilege, gecompromitteerd-account-afhandelen]
rights: Entra ID-rol Conditional Access Administrator of Security Administrator (of hoger)
status: official
errorcodes: []
source: Microsoft Learn - What is Conditional Access? | https://learn.microsoft.com/en-us/entra/identity/conditional-access/overview | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Plan a Conditional Access deployment | https://learn.microsoft.com/en-us/entra/identity/conditional-access/plan-conditional-access | official | niet live gecontroleerd (2026-12)
---
## Doel

**Microsoft Entra Conditional Access** (voorwaardelijke toegang) is de beleidsengine achter **Zero Trust** in Microsoft 365 en Azure. In plaats van ervan uit te gaan dat een gebruiker op het kantoornetwerk veilig is, beoordeelt Conditional Access bij elke aanmelding de context (*signalen*) en neemt op basis daarvan een beslissing: toestaan, extra controle eisen (zoals MFA of een compliant apparaat) of blokkeren.

## Hoe een beleidsregel werkt: ALS -> DAN

Elke Conditional Access-regel volgt een vaste **ALS -> DAN**-logica:

- **ALS (Assignments & Conditions — de signalen)**: wie meldt zich aan, bij welke app en onder welke omstandigheden?
- **DAN (Access Controls — de beslissing)**: onder welke voorwaarden mag de toegang doorgaan, of wordt deze geblokkeerd?

| Onderdeel | Voorbeelden |
| --- | --- |
| Users / Groups (Wie) | Alle gebruikers, specifieke beveiligingsgroep, beheerdersrollen, gastgebruikers (met uitsluiting van break-glass accounts) |
| Target resources (Wat) | Alle cloud-apps, alleen Exchange Online, Microsoft Admin Portals |
| Conditions (Omstandigheden) | Apparaatplatform (Windows/iOS/Android), Named Locations (kantoor-IP of landen), Client apps (browser vs legacy auth), Sign-in risk / User risk (Entra ID P2) |
| Grant controls (Beslissing) | Block access, Require multifactor authentication (MFA), Require device to be marked as compliant, Require phishing-resistant MFA |
| Session controls (Sessie) | Sign-in frequency (opnieuw aanmelden na X uur), App enforced restrictions (bijv. geen downloads in webmail op onbeheerd apparaat) |

> [!INFO] Als meerdere Conditional Access-regels van toepassing zijn op één aanmelding, worden ze **allemaal** geëvalueerd. De strengste eis wint altijd: zodra één regel uitkomt op **Block**, wordt de toegang geblokkeerd, ongeacht andere regels die toegang toestaan.

## Security Defaults versus Conditional Access

| Kenmerk | Security Defaults | Conditional Access |
| --- | --- | --- |
| Licentievereiste | Inbegrepen bij Microsoft Entra ID Free | Microsoft Entra ID P1 (of P2 voor risico-gebaseerde regels) |
| Instelbaarheid | Aan of uit (vaste basisset van Microsoft) | Volledig maatwerk per groep, app, locatie en apparaat |
| Uitsluitingen (bijv. break-glass) | Niet aanpasbaar | Wel instelbaar |
| Combineren? | Nee: Security Defaults moet **uit** voordat je Conditional Access aanzet | Vervangt Security Defaults |

## Veelgebruikte basisregels (best practices)

| Beleidsregel | Doelgroep | Actie | Reden |
| --- | --- | --- | --- |
| CA01 - Blokkeer legacy authentication | Alle gebruikers (excl. break-glass) | Block bij *Exchange ActiveSync* en *Other clients* | Oudere protocollen (POP/IMAP/SMTP AUTH) ondersteunen geen MFA en zijn populair bij password spraying |
| CA02 - MFA voor alle gebruikers | Alle gebruikers (excl. break-glass) | Require MFA | Beschermt accounts tegen gestolen wachtwoorden |
| CA03 - Extra bescherming beheerders | Beheerdersrollen (excl. break-glass) | Require phishing-resistant MFA (bijv. FIDO2) + korte sessieduur | Beheerdersaccounts hebben de hoogste impact bij misbruik |
| CA04 - Alleen compliant apparaten | Medewerkers op gevoelige apps | Require compliant device (via Intune) | Voorkomt dat bedrijfsdata op onbeheerde privécomputers terechtkomt |

## Veilig uitrollen: break-glass accounts, Report-only en What If

Een verkeerde Conditional Access-regel kan de hele organisatie — inclusief alle beheerders — buitensluiten. Werk daarom altijd volgens deze vier veiligheidsmaatregelen:

1. **Maak twee noodaccounts (break-glass accounts) aan**:
   - Puur cloud-only (`*@tenant.onmicrosoft.com`), niet gekoppeld aan on-premises AD.
   - Voorzien van een zeer sterk wachtwoord en bij voorkeur een aparte phishing-resistente MFA-methode (zoals een FIDO2-sleutel in een kluis).
   - **Sluit de break-glass groep uit** in elke Conditional Access-regel.
   - Stel een melding (alert) in zodat elke aanmelding van een noodaccount direct opvalt.
2. **Start elke nieuwe regel in `Report-only` (Alleen rapporteren)**:
   - De regel blokkeert of vraagt nog niets, maar schrijft bij elke echte aanmelding in de **Entra ID Sign-in logs** wat het resultaat *zou zijn geweest*.
3. **Test met de `What If`-tool**:
   - In het Entra admin center onder **Protection > Conditional Access > Policies > What If** simuleer je een aanmelding (gebruiker, app, IP-adres, platform) en zie je direct welke regels matchen en welke beslissing valt.
4. **Rol gefaseerd uit**:
   - Schakel de regel eerst in voor een kleine **pilotgroep** (bijvoorbeeld IT-beheer), controleer de ervaring en rol daarna uit naar de hele organisatie.

> [!WAARSCHUWING] Verwijder of pas nooit de uitsluiting van je break-glass accounts aan zonder controle. Als MFA of een externe Identity Provider uitvalt, zijn deze accounts de enige manier om nog in de tenant te komen.

## Voorbeeld van een beleidsevaluatie (Sign-in log / What If)

Fictieve weergave van een aanmelding in de Entra ID Sign-in logs (tabblad **Conditional Access**) tijdens een test met `Report-only`:

```text output
Gebruiker         : sanne.devries@contoso.nl
Applicatie        : Office 365 Exchange Online
Client-app        : Browser (Edge op Windows 11)
IP / Locatie      : 198.51.100.24 (Nederland - niet-vertrouwde locatie)
Apparaatstatus    : Entra Joined, Compliant = True

Geëvalueerde regels:
- CA01 - Blokkeer legacy auth       : Not applied (client-app is Browser)
- CA02 - MFA voor alle gebruikers   : Success (MFA voldaan via Authenticator)
- CA04 - Alleen compliant apparaten : Report-only: Success (apparaat is Compliant)
```

## Veelvoorkomende fouten

- **Jezelf buitensluiten**: een regel met `All users` en `Block` of `Require compliant device` direct op `On` zetten zonder een uitgesloten break-glass groep.
- **Security Defaults vergeten uit te schakelen**: zolang Security Defaults actief is, kun je geen Conditional Access-regels inschakelen.
- **Geen naamgevingsconventie gebruiken**: regels met vage namen zoals *Test1* of *MFA nieuw* maken troubleshooting lastig. Gebruik een vaste opbouw zoals `CA01 - Block - Legacy Auth - All Users`.
- **Alleen op IP-adres of land vertrouwen**: een aanvaller kan een VPN in Nederland gebruiken. Locatieblokkades zijn een extra laag, nooit een vervanging voor MFA.
- **Licentie-eisen over het hoofd zien**: gebruikers die onder Conditional Access vallen moeten gedekt zijn door een geschikte licentie (minimaal Entra ID P1; voor *Sign-in risk* en *User risk* is Entra ID P2 vereist).

## Controle achteraf

1. Controleer of bij elke regel de break-glass groep onder **Exclude** staat.
2. Controleer na 24–48 uur in `Report-only` modus de **Sign-in logs** (filter op *Conditional Access*) op onverwachte blokkades, bijvoorbeeld bij serviceaccounts of printers/scanners.
3. Voer een simulatie uit met de **What If**-tool voor zowel een gewone medewerker, een beheerder als een break-glass account.
4. Zet de regel pas op **On** nadat de pilotgroep zonder problemen heeft gewerkt.

---
id: azure-basisbegrippen-resourcegroepen-vm
title: Microsoft Azure: basisbegrippen, resourcegroepen en een VM uitrollen
category: windows-server
subcategory: Cloudinfrastructuur
description: Overzicht van de Azure-hiërarchie (tenant, subscription, resourcegroep), cloudmodellen (IaaS/PaaS/SaaS), netwerkcomponenten en het aanmaken, stoppen en opruimen van een VM met Azure CLI.
kind: concept
platform: Microsoft Azure, Azure CLI
difficulty: beginner
tech: [Microsoft Azure, Azure CLI, IaaS, Virtual Machines]
tags: [azure, microsoft azure, cloud, iaas, paas, saas, tenant, subscription, abonnement, resource group, resourcegroep, regio, region, availability zone, beschikbaarheidszone, vnet, virtual network, nsg, network security group, azure vm, virtuele machine, az cli, az group, az vm, deallocate, kostenbeheer, tags]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [containers-versus-vms, hyperv-vm-aanmaken-powershell, entra-id-gebruikers-groepen-graph, subnetting-cidr, capaciteitsplanning]
rights: Azure RBAC-rol Contributor (of Owner) op het abonnement of de resourcegroep
status: official
errorcodes: []
source: Microsoft Learn - Azure Resource Manager overview | https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/overview | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Create a Linux or Windows VM with Azure CLI | https://learn.microsoft.com/en-us/azure/virtual-machines/windows/quick-create-cli | official | niet live gecontroleerd (2026-12)
---
## Doel

Microsoft Azure is het cloudplatform van Microsoft waarmee je infrastructuur (zoals virtuele machines en netwerken) en platformdiensten (zoals databases en webapps) op aanvraag afneemt en betaalt naar gebruik. Dit artikel geeft een helder overzicht van de kernbegrippen, de structuur van Azure en de basiscommando's met **Azure CLI** (`az`) om veilig een test-VM uit te rollen en weer op te ruimen.

## De hiërarchie in Microsoft Azure

Alle onderdelen in Azure (VM's, netwerken, schijven, opslagaccounts) heten **resources**. Ze worden georganiseerd in vier lagen, gekoppeld aan één **Microsoft Entra ID Tenant** (voor gebruikers en aanmeldingen):

| Laag | Functie | Voorbeeld |
| --- | --- | --- |
| Management Group | Groepeert meerdere abonnementen voor centraal beleid (Azure Policy) | `MG-Productie`, `MG-Test` |
| Subscription (Abonnement) | Facturatie- en toegangsgrens; gekoppeld aan één Entra ID-tenant | `SUB-IT-Lab` |
| Resource Group (Resourcegroep) | Logische container voor resources met dezelfde levenscyclus | `RG-WebLab-Westeurope` |
| Resource | Een concreet cloudonderdeel | `VM-WEB01`, `VNET-Lab`, `NSG-Web` |

> [!TIP] Een resourcegroep heeft een eigen **regio** (voor metadata), maar mag resources uit verschillende regio's bevatten. In de praktijk zet je bij elkaar horende resources in dezelfde regio (voor Nederland meestal `westeurope`, Amsterdam).

## Cloudmodellen kort vergeleken

| Model | Jij beheert | Microsoft beheert | Voorbeeld |
| --- | --- | --- | --- |
| On-premises | Alles (hardware, netwerk, hypervisor, OS, apps, data) | Niets | Eigen Hyper-V- of ESXi-server in de serverruimte |
| IaaS (Infrastructure as a Service) | OS, patches, firewallregels, applicaties, data | Datacenter, fysieke hardware, virtualisatielaag | Azure Virtual Machine, Virtual Network |
| PaaS (Platform as a Service) | Applicatiecode en data | Hardware, OS, updates, runtime | Azure App Service, Azure SQL Database |
| SaaS (Software as a Service) | Gebruikers, instellingen en eigen data | Volledige software en infrastructuur | Microsoft 365 (Exchange Online, Teams, SharePoint) |

## Onderdelen van een Azure VM

Wanneer je een VM in Azure aanmaakt, ontstaan er altijd meerdere gekoppelde resources in de resourcegroep:

- **Virtual Network (VNet) en Subnet**: het eigen virtuele IP-netwerk (bijvoorbeeld `10.10.0.0/16` met subnet `10.10.1.0/24`).
- **Network Interface (NIC)**: de virtuele netwerkkaart van de VM met een privé IP-adres.
- **Network Security Group (NSG)**: stateful firewallregels (inkomend en uitgaand) op het subnet of de NIC.
- **Managed Disk**: de virtuele OS-schijf (en eventuele dataschijven).
- **Public IP (optioneel)**: alleen aanmaken als de VM echt vanaf internet bereikbaar moet zijn; voor beheer in productie gebruik je liever **Azure Bastion** of een VPN in plaats van open RDP/SSH.

## Praktische commando's met Azure CLI

### 1. Aanmelden en actief abonnement controleren

Controleer altijd op welk abonnement je werkt voordat je resources aanmaakt:

```bash safe
az login
az account show --output table
```

### 2. Resourcegroep aanmaken in West Europe

```bash change
az group create --name RG-Lab-VM --location westeurope --tags Omgeving=Lab Eigenaar=Beheer
```

### 3. Virtuele machine aanmaken (Ubuntu-voorbeeld)

Onderstaand commando maakt een kleine test-VM (`Standard_B1s`) met SSH-sleutelauthenticatie aan. Azure maakt automatisch een VNet, subnet, NIC, NSG en OS-disk in dezelfde resourcegroep.

```bash change
az vm create \
  --resource-group RG-Lab-VM \
  --name VM-LAB01 \
  --image Ubuntu2204 \
  --size Standard_B1s \
  --admin-username azureuser \
  --generate-ssh-keys
```

> [!VERIFIEER] Beschikbare VM-groottes (`Standard_B1s`, `Standard_B2s`, enz.) en image-aliassen (`Ubuntu2204`, `Win2022Datacenter`) verschillen per regio en abonnement. Controleer beschikbare groottes in jouw regio met `az vm list-sizes --location westeurope -o table`.

### 4. Status en IP-adressen bekijken

```bash safe
az vm list --resource-group RG-Lab-VM --show-details --output table
```

### 5. VM stoppen zonder doorlopende rekenkosten (`deallocate`)

In Azure is er een belangrijk verschil tussen **Stop** (OS afsluiten) en **Deallocate** (rekenkracht vrijgeven):

- `az vm stop`: de VM staat uit, maar de gereserveerde hardware blijft aan je abonnement gekoppeld — **compute-kosten lopen door**.
- `az vm deallocate`: de VM gaat naar status `VM deallocated` — **geen compute-kosten meer** (alleen opslagkosten voor de schijf blijven doorlopen).

```bash change
az vm deallocate --resource-group RG-Lab-VM --name VM-LAB01
```

VM later weer starten:

```bash change
az vm start --resource-group RG-Lab-VM --name VM-LAB01
```

### 6. Lab volledig opruimen (destructief)

Omdat alle testresources (VM, schijf, NIC, NSG, VNet, Public IP) in dezelfde resourcegroep zitten, ruim je alles in één keer op door de resourcegroep te verwijderen:

```bash danger
az group delete --name RG-Lab-VM --yes --no-wait
```

> [!WAARSCHUWING] `az group delete` verwijdert **alle** resources in de opgegeven resourcegroep definitief. Controleer de naam altijd dubbel voordat je dit uitvoert.

## Voorbeelduitvoer

Voorbeelduitvoer van `az vm list --resource-group RG-Lab-VM --show-details --output table` (fictief publiek IP-adres uit RFC 5737):

```text output
Name      ResourceGroup    PowerState    PublicIps      Fqdns    Location    Zones
--------  ---------------  ------------  -------------  -------  ----------  -------
VM-LAB01  RG-Lab-VM        VM running    203.0.113.45            westeurope
```

## Veelvoorkomende fouten

- **VM alleen vanuit Windows of Linux afsluiten**: de VM krijgt de status `VM stopped` in plaats van `VM deallocated`, waardoor de uurkosten voor CPU/RAM doorlopen. Gebruik altijd **Stop** in het Azure Portal (die deallocateert automatisch) of `az vm deallocate` in de CLI.
- **RDP (3389) of SSH (22) openzetten voor `Any` (`0.0.0.0/0`) in de NSG**: publieke IP-adressen in Azure worden binnen enkele minuten gescand door bots. Beperk de NSG-regel minimaal tot je eigen publieke IP-adres of gebruik Azure Bastion / VPN.
- **Verkeerde subscription actief**: bij meerdere abonnementen (bijvoorbeeld een studenten- en een bedrijfsabonnement) rol je resources onbedoeld op het verkeerde abonnement uit. Controleer vooraf met `az account show` en wissel zo nodig met `az account set --subscription "<naam-of-id>"`.
- **Losse schijven of Public IP's laten staan na verwijderen van een VM**: als je alleen de VM verwijdert en niet de resourcegroep, blijven de Managed Disk en het Public IP vaak bestaan en kosten ze geld. Zet lab-resources daarom altijd in een eigen resourcegroep.

## Controle achteraf

1. Controleer met `az vm list -g RG-Lab-VM -d -o table` of de VM de verwachte `PowerState` (`VM running` of `VM deallocated`) heeft.
2. Controleer in de NSG (via Azure Portal of `az network nsg rule list`) dat beheerpoorten (22/3389) niet wereldwijd openstaan.
3. Controleer na het opruimen van een lab met `az group list -o table` dat `RG-Lab-VM` volledig verdwenen is zodat er geen onverwachte kosten doorlopen.
