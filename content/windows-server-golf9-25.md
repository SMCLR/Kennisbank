---
id: wsrv-ad-gpo-loopback-merge-vs-replace
title: GPO User Group Policy Loopback Processing Mode: Merge versus Replace in RDS-omgevingen
category: windows-server
subcategory: Group Policy
description: Configureer en controleer User Group Policy Loopback Processing Mode in Merge- of Replace-modus voor consistente gebruikersinstellingen op RDS- en kioskservers.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Group Policy, Active Directory, Remote Desktop Services]
tags: [gpo, loopback processing, merge, replace, rds, remote desktop services, group policy, gpresult, set-gpregistryvalue, active directory]
wp: [B1-K2-W1, P2-K1-W1]
related: [gpo-troubleshooting-loopback-wmi-filters, wsrv-ad-sysvol-netlogon-rechten-herstellen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard past Active Directory de User Configuration-instellingen toe uit GPO's die gekoppeld zijn aan de OU van het gebruikersaccount. Op gedeelde systemen zoals Remote Desktop Session Hosts (RDSH) of kiosk-pc's wil je juist dat gebruikersbeleid afhankelijk is van de computer waarop iemand aanmeldt, ongeacht in welke OU de gebruiker staat. Met **Configure user Group Policy loopback processing mode** dwing je af dat gebruikersinstellingen uit GPO's op de computer-OU worden verwerkt.

Loopback Processing kent twee standen: **Merge** en **Replace**. De keuze bepaalt of de reguliere gebruikers-GPO's nog meedoen of volledig worden genegeerd tijdens een sessie op de doelserver.

| Modus | Registerwaarde `UserPolicyMode` | Verwerkingsvolgorde gebruikersbeleid | Typisch gebruik |
| --- | --- | --- | --- |
| Uitgeschakeld (standaard) | Niet aanwezig | Alleen GPO's van gebruikers-OU | Reguliere kantoorwerkstations |
| `Replace` | `1` (DWORD) | Alleen GPO's van computer-OU; gebruikers-OU wordt overgeslagen | Kiosk-pc's, streng afgeschermde RDS-sessies |
| `Merge` | `2` (DWORD) | Eerst gebruikers-OU, daarna computer-OU (computer-OU wint bij conflict) | RDS-servers met behoud van eigen map- of printerbeleid |

De instelling zelf is een **Computer Configuration**-beleidsregel (`Computer Configuration > Policies > Administrative Templates > System > Group Policy`) en moet dus worden gekoppeld aan de OU waarin de computerobjecten (zoals RDSH-servers) staan.

## Stappenplan

Controleer eerst welke GPO's aan de RDS-computer-OU zijn gekoppeld en of loopback al is ingesteld.

```powershell safe
Import-Module GroupPolicy
Get-GPInheritance -Target "OU=RDS-Servers,OU=Servers,DC=contoso,DC=local" |
    Select-Object -ExpandProperty GpoLinks |
    Select-Object DisplayName, Enabled, Enforced, Order
```

Maak een nieuwe GPO aan (of kies een bestaande RDS-GPO), stel Loopback Processing in op `Replace` (`1`) of `Merge` (`2`) via `Set-GPRegistryValue` en koppel de GPO aan de RDS-OU.

```powershell change admin
$gpoNaam = "RDS-Loopback-Beleid"
$rdsOu   = "OU=RDS-Servers,OU=Servers,DC=contoso,DC=local"

New-GPO -Name $gpoNaam -Comment "Loopback processing voor RDS Session Hosts"
New-GPLink -Name $gpoNaam -Target $rdsOu -LinkEnabled Yes

# 1 = Replace, 2 = Merge
Set-GPRegistryValue -Name $gpoNaam `
    -Key "HKLM\SOFTWARE\Policies\Microsoft\Windows\System" `
    -ValueName "UserPolicyMode" `
    -Type DWord `
    -Value 2
```

Zorg dat `Authenticated Users` (of de relevante beveiligingsgroep plus `Domain Computers`) leesrechten (`GpoRead`) op de GPO behoudt, zodat zowel het computeraccount als de aangemelde gebruiker het beleid kan uitlezen. Werk het beleid op de RDS-server daarna bij.

```cmd admin
gpupdate /force
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van de geconfigureerde loopback-registerwaarde en de controle van het resulterende beleid op testserver `SRV-RDS01.contoso.local`.

```text output
PS C:\> Get-GPRegistryValue -Name "RDS-Loopback-Beleid" -Key "HKLM\SOFTWARE\Policies\Microsoft\Windows\System"

KeyPath     : SOFTWARE\Policies\Microsoft\Windows\System
FullKeyPath : HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Windows\System
Hive        : LocalMachine
PolicyState : Set
Value       : 2
Type        : DWord
ValueName   : UserPolicyMode
HasValue    : True

C:\> gpresult /r /scope:user
INFO: The user "CONTOSO\j.devries" does not have RSoP data.
Applied Group Policy Objects
-----------------------------
    Gebruikers-Standaard-DriveMappings
    RDS-Loopback-Beleid
```

## Veelvoorkomende fouten

- **GPO gekoppeld aan de gebruikers-OU in plaats van de computer-OU:** Loopback Processing is een computerinstelling en werkt alleen als de GPO op de OU van het computerobject wordt toegepast.
- **Security Filtering zonder computeraccount:** Als `Authenticated Users` wordt verwijderd en vervangen door een gebruikersgroep zonder `Domain Computers` (met minimaal Read-rechten), kan de server de computerinstelling niet ophalen.
- **Gebruikersinstellingen ontbreken in `Replace`-modus:** In `Replace`-modus worden alle gebruikers-GPO's van de gebruikers-OU overgeslagen; essentiële instellingen zoals schijfverbindingen of OneDrive-beleid moet je dan expliciet aan de RDS-OU koppelen of kiezen voor `Merge`.
- **Langere aanmeldtijd door `Merge`:** Omdat Windows in `Merge`-modus zowel de gebruikers-OU als de computer-OU evalueert, vertraagt een groot aantal WMI-filters of GPP-regels het aanmelden merkbaar.

## Controle achteraf

Controleer op de RDS-server in het register of de loopback-modus actief is en genereer een volledig RSoP-rapport voor een testgebruiker.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\System" -Name "UserPolicyMode" -ErrorAction SilentlyContinue
```

```cmd safe
gpresult /h C:\Temp\rds-rsop.html /f
```

Verifieer dat `UserPolicyMode` overeenkomt met de gekozen stand (`1` voor Replace, `2` voor Merge) en open `C:\Temp\rds-rsop.html` om te controleren dat onder *User Details > Applied GPOs* de juiste gebruikers-GPO's in de verwachte volgorde zijn toegepast.
---
id: wsrv-ad-ou-bescherming-tegen-verwijderen
title: Protect Object from Accidental Deletion in bulk beheren met PowerShell
category: windows-server
subcategory: Active Directory
description: Schakel ProtectedFromAccidentalDeletion in bulk in of uit op Organizational Units en AD-objecten en controleer de onderliggende ACL-beveiliging.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Active Directory]
tags: [active directory, organizational unit, accidental deletion, protectedfromaccidentaldeletion, set-adobject, get-adorganizationalunit, powershell, acl, bulk beheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [ad-gebruikers-groepen-powershell, ad-recycle-bin-objecten-herstellen, wsrv-ad-deleted-objects-reanimatie-attributen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een per ongeluk verwijderde Organizational Unit (OU) kan tientallen gebruikers, computers en gekoppelde GPO's in één keer uit Active Directory verwijderen. De eigenschap **Protect object from accidental deletion** (`ProtectedFromAccidentalDeletion`) voorkomt dit door op het AD-object en het bovenliggende object expliciete `Deny`-machtigingen voor `Everyone` op `Delete`, `DeleteTree` en `DeleteChild` toe te voegen.

Hoewel de ADUC-console deze bescherming standaard aanvinkt bij nieuwe OU's, ontbreekt het vinkje vaak op oudere OU's, door scripts aangemaakte containers of kritieke groepen en serviceaccounts. Met PowerShell spoor je onbeschermde OU's snel op en zet je de beveiliging in bulk aan — of juist gecontroleerd uit voordat je een lege OU wilt opruimen.

| Cmdlet | Doel | Parameter / Eigenschap |
| --- | --- | --- |
| `Get-ADOrganizationalUnit` | Alle OU's en hun beschermingsstatus opvragen | `-Properties ProtectedFromAccidentalDeletion` |
| `Set-ADObject` | Bescherming inschakelen of uitschakelen op elk AD-object | `-ProtectedFromAccidentalDeletion $true \| $false` |
| `Get-ADObject` | Ook gebruikers, groepen of containers controleren | `-Filter * -Properties ProtectedFromAccidentalDeletion` |
| `Get-Acl` (met `AD:`-drive) | Onderliggende `Deny`-ACE voor `Everyone` inspecteren | `(Get-Acl "AD:\<DN>").Access` |

Omdat `Deny`-rechten in Windows altijd voorrang hebben op `Allow`-rechten, kunnen zelfs leden van `Domain Admins` een beschermde OU niet zomaar verwijderen zonder de bescherming eerst bewust uit te schakelen.

## Stappenplan

Inventariseer eerst welke OU's in het domein momenteel **niet** beschermd zijn tegen onbedoeld verwijderen.

```powershell safe
Import-Module ActiveDirectory

Get-ADOrganizationalUnit -Filter * -Properties ProtectedFromAccidentalDeletion |
    Where-Object { -not $_.ProtectedFromAccidentalDeletion } |
    Select-Object Name, DistinguishedName, ProtectedFromAccidentalDeletion
```

Schakel de bescherming daarna in bulk in voor alle onbeschermde OU's. Gebruik `-WhatIf` om eerst een veilige proefrun te draaien voordat je wijzigingen doorvoert.

```powershell change admin
# Proefrun zonder wijzigingen
Get-ADOrganizationalUnit -Filter * -Properties ProtectedFromAccidentalDeletion |
    Where-Object { -not $_.ProtectedFromAccidentalDeletion } |
    Set-ADObject -ProtectedFromAccidentalDeletion $true -WhatIf

# Daadwerkelijk inschakelen
Get-ADOrganizationalUnit -Filter * -Properties ProtectedFromAccidentalDeletion |
    Where-Object { -not $_.ProtectedFromAccidentalDeletion } |
    Set-ADObject -ProtectedFromAccidentalDeletion $true
```

Moet je een uitgefaseerde OU-structuur gecontroleerd verwijderen, schakel de bescherming dan gericht uit voor alleen die tak voordat je `Remove-ADOrganizationalUnit` gebruikt.

```powershell danger admin
$ouPad = "OU=Oud-Project,OU=Projecten,DC=contoso,DC=local"

Get-ADOrganizationalUnit -SearchBase $ouPad -Filter * -Properties ProtectedFromAccidentalDeletion |
    Set-ADObject -ProtectedFromAccidentalDeletion $false

# Controleer dat de OU leeg is voordat je verwijdert
Remove-ADOrganizationalUnit -Identity $ouPad -Confirm:$true
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` toont twee onbeschermde OU's en de verificatie van de toegevoegde `Deny`-ACE nadat de beveiliging is geactiveerd.

```text output
PS C:\> Get-ADOrganizationalUnit -Filter * -Properties ProtectedFromAccidentalDeletion |
>> Where-Object { -not $_.ProtectedFromAccidentalDeletion } |
>> Select-Object Name, DistinguishedName, ProtectedFromAccidentalDeletion

Name         DistinguishedName                                     ProtectedFromAccidentalDeletion
----         -----------------                                     -------------------------------
Test-Afdeling OU=Test-Afdeling,DC=contoso,DC=local                                           False
Oud-Project   OU=Oud-Project,OU=Projecten,DC=contoso,DC=local                                False

PS C:\> (Get-Acl "AD:\OU=Test-Afdeling,DC=contoso,DC=local").Access |
>> Where-Object { $_.AccessControlType -eq "Deny" } |
>> Select-Object IdentityReference, ActiveDirectoryRights, AccessControlType

IdentityReference ActiveDirectoryRights AccessControlType
----------------- --------------------- -----------------
Everyone          Delete, DeleteTree                 Deny
```

## Veelvoorkomende fouten

- **Verplaatsen van een beschermde OU mislukt met Access Denied:** Het verplaatsen van een OU (`Move-ADObject`) vereist intern een delete-operatie op de oude locatie. Schakel `ProtectedFromAccidentalDeletion` tijdelijk uit, verplaats de OU en schakel de bescherming direct weer in.
- **Gebruik van `Set-ADOrganizationalUnit` zonder aandacht voor andere objecttypen:** `Set-ADOrganizationalUnit` werkt alleen op OU's, terwijl `Set-ADObject` uniform werkt op OU's, groepen, computers en gebruikers.
- **Verwijderen van niet-lege OU met `-Recursive`:** Het combineren van uitschakelen van bescherming met `Remove-ADOrganizationalUnit -Recursive` verwijdert zonder waarschuwing alle onderliggende accounts en servers. Controleer de inhoud altijd vooraf met `Get-ADObject -SearchBase`.
- **Verwarring met AD Recycle Bin:** `ProtectedFromAccidentalDeletion` is een preventieve maatregel; schakel daarnaast altijd de AD Recycle Bin in voor herstel na incidenten.

## Controle achteraf

Controleer dat er geen onbeschermde OU's meer in het domein aanwezig zijn.

```powershell safe
$onbeschermd = Get-ADOrganizationalUnit -Filter * -Properties ProtectedFromAccidentalDeletion |
    Where-Object { -not $_.ProtectedFromAccidentalDeletion }

"Aantal onbeschermde OU's: $($onbeschermd.Count)"
```

De teller moet uitkomen op `0` (of alleen de bewust uitgezonderde opruim-OU bevatten).
---
id: wsrv-ad-upn-suffix-toevoegen-m365
title: Alternatieve UPN-suffixen toevoegen in AD en gebruikers-UPN's in bulk aanpassen
category: windows-server
subcategory: Active Directory
description: Voeg een publiek routeerbaar UPN-suffix toe aan Active Directory en werk gebruikers-UPN's veilig in bulk bij ter voorbereiding op Microsoft 365 en Entra Connect.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, Microsoft Entra ID]
tags: [upn, upn suffix, active directory, set-adforest, set-aduser, entra connect, microsoft 365, hybrid identity, powershell]
wp: [B1-K2-W1, P2-K1-W2]
related: [entra-connect-hybrid-identity-concept, ad-gebruikers-groepen-powershell, wsrv-ad-csvde-ldifde-bulk-export-import]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel oudere Active Directory-omgevingen gebruiken een intern, niet-routeerbaar domein zoals `contoso.local`. Wanneer je gebruikers wilt synchroniseren met Microsoft Entra ID (voorheen Azure AD) via Microsoft Entra Connect, krijgen accounts met een `.local`-suffix automatisch het standaard `.onmicrosoft.com`-domein toegewezen. Dat leidt tot verwarring bij gebruikers omdat hun aanmeldnaam dan afwijkt van hun e-mailadres.

Door een alternatief, geverifieerd publiek UPN-suffix (zoals `contoso.nl`) toe te voegen aan het AD-forest en de `UserPrincipalName` van gebruikers aan te passen, kunnen medewerkers met één eenduidige aanmeldnaam inloggen op zowel on-premises Windows als Microsoft 365.

| Stap | Actie | Cmdlet / Tool |
| --- | --- | --- |
| 1. Suffix inventariseren | Huidige alternatieve UPN-suffixen opvragen | `(Get-ADForest).UPNSuffixes` |
| 2. Suffix toevoegen | Publiek domein toevoegen op forest-niveau | `Set-ADForest -UPNSuffixes @{Add="..."}` |
| 3. Impact analyseren | Gebruikers met oud suffix en mogelijke duplicaten opsporen | `Get-ADUser` |
| 4. Bulk bijwerken | UPN-suffix omzetten naar nieuw domein | `Set-ADUser -UserPrincipalName` |

Het toevoegen van een UPN-suffix wijzigt de DNS-naam of NetBIOS-naam van het Active Directory-domein niet; het biedt alleen een extra domeindeel voor de `userPrincipalName`-eigenschap van gebruikersaccounts.

## Stappenplan

Controleer eerst welke UPN-suffixen al in het forest bestaan en welke gebruikers binnen de doel-OU nog een `.local`-suffix gebruiken.

```powershell safe
Import-Module ActiveDirectory

# Huidige UPN-suffixen opvragen
(Get-ADForest).UPNSuffixes

# Gebruikers in de doel-OU met het oude suffix inventariseren
$ou = "OU=Gebruikers,DC=contoso,DC=local"
Get-ADUser -SearchBase $ou -Filter "UserPrincipalName -like '*@contoso.local'" -Properties mail |
    Select-Object SamAccountName, UserPrincipalName, mail
```

Voeg daarna het nieuwe UPN-suffix toe op forest-niveau (hiervoor zijn Enterprise Admins-rechten vereist). Dit is het PowerShell-equivalent van *Active Directory Domains and Trusts > Properties > UPN Suffixes*.

```powershell change admin
Set-ADForest -Identity "contoso.local" -UPNSuffixes @{Add="contoso.nl"}
```

Pas vervolgens de `UserPrincipalName` in bulk aan. Test eerst met `-WhatIf` en controleer dat je een back-up van de huidige UPN's wegschrijft naar CSV.

```powershell change admin
$ou         = "OU=Gebruikers,DC=contoso,DC=local"
$oudSuffix  = "contoso.local"
$nieuwSuffix = "contoso.nl"

$gebruikers = Get-ADUser -SearchBase $ou -Filter "UserPrincipalName -like '*@$oudSuffix'"

# Back-up maken voor eventuele rollback
$gebruikers | Select-Object DistinguishedName, SamAccountName, UserPrincipalName |
    Export-Csv -Path "C:\Temp\UPN-Backup.csv" -NoTypeInformation -Encoding UTF8

# Bulk wijzigen (verwijder -WhatIf na controle)
foreach ($user in $gebruikers) {
    $nieuweUpn = $user.UserPrincipalName -replace "@$([regex]::Escape($oudSuffix))$", "@$nieuwSuffix"
    Set-ADUser -Identity $user.DistinguishedName -UserPrincipalName $nieuweUpn -WhatIf
}
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` toont het toevoegen van `contoso.nl` en de gecontroleerde uitkomst voor twee gebruikersaccounts.

```text output
PS C:\> Set-ADForest -Identity "contoso.local" -UPNSuffixes @{Add="contoso.nl"}
PS C:\> (Get-ADForest).UPNSuffixes
contoso.nl

PS C:\> Get-ADUser -SearchBase "OU=Gebruikers,DC=contoso,DC=local" -Filter * |
>> Select-Object SamAccountName, UserPrincipalName

SamAccountName UserPrincipalName
-------------- -----------------
j.devries      j.devries@contoso.nl
s.bakker       s.bakker@contoso.nl
```

## Veelvoorkomende fouten

- **Dubbele UPN's in het forest:** Active Directory vereist dat elke `UserPrincipalName` uniek is binnen het hele forest. Controleer vooraf op conflicten, zeker als je het `mail`-attribuut overneemt als UPN.
- **Gebruikers zonder ingestelde UPN:** Accounts waarbij `UserPrincipalName` leeg (`$null`) is worden niet geraakt door het filter `-like '*@contoso.local'`. Controleer apart met `-Filter "UserPrincipalName -notlike '*'"`.
- **Vergeten van opgeslagen aanmeldgegevens bij gebruikers:** Bestaande RDP-snelkoppelingen, mobiele e-mailprofielen of Outlook-sessies kunnen opnieuw om aanmelding vragen zodra de UPN in Entra ID wordt bijgewerkt. Communiceer de wijziging vooraf.
- **Onvoldoende rechten bij `Set-ADForest`:** Het aanpassen van forest-UPN-suffixen vereist lidmaatschap van `Enterprise Admins`, niet alleen `Domain Admins`.

## Controle achteraf

Controleer na uitvoering of er nog actieve gebruikers in de doel-OU staan met het oude `.local`-suffix en verifieer dat het nieuwe suffix op het forest zichtbaar is.

```powershell safe
(Get-ADForest).UPNSuffixes

Get-ADUser -SearchBase "OU=Gebruikers,DC=contoso,DC=local" `
    -Filter "Enabled -eq `$true -and UserPrincipalName -like '*@contoso.local'" |
    Select-Object SamAccountName, UserPrincipalName
```

De tweede opdracht moet geen resultaten meer teruggeven. Draai bij een hybride omgeving vervolgens een delta-synchronisatie op de Entra Connect-server en controleer de gewijzigde UPN's in het Microsoft Entra-beheercentrum.
---
id: wsrv-ad-password-never-expires-audit
title: Accounts met PasswordNeverExpires opsporen en rapporteren in Active Directory
category: windows-server
subcategory: Active Directory
description: Spoor gebruikersaccounts met PasswordNeverExpires of PasswordNotRequired op in Active Directory, exporteer een auditrapport en herstel onveilige instellingen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Active Directory]
tags: [active directory, passwordneverexpires, wachtwoordbeleid, audit, search-adaccount, get-aduser, security, powershell, rapportage]
wp: [B1-K2-W2, P2-K2-W2]
related: [ad-verouderde-accounts-computers-opruimen, wsrv-ad-service-accounts-inventariseren, ad-gmsa-gebruik-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Accounts waarbij de vlag `PasswordNeverExpires` actief is, omzeilen de maximale wachtwoordleeftijd uit het domeinwachtwoordbeleid en uit Fine-Grained Password Policies. In de praktijk blijft deze optie vaak onbedoeld aanstaan op beheerdersaccounts, tijdelijke projectaccounts of oude serviceaccounts met zwakke, jarenlang ongewijzigde wachtwoorden.

Met een periodieke PowerShell-audit breng je alle actieve accounts met `PasswordNeverExpires` (en het nog riskantere `PasswordNotRequired`) in kaart, inclusief `PasswordLastSet` en `LastLogonDate`. Zo maak je gericht onderscheid tussen legitieme serviceaccounts (die je idealiter migreert naar gMSA) en gewone gebruikersaccounts waarop je de vlag direct kunt uitzetten.

| Attribuut / Vlag | Betekenis | Risico |
| --- | --- | --- |
| `PasswordNeverExpires` | Wachtwoord verloopt nooit door het domeinbeleid | Oude of gelekte wachtwoorden blijven onbeperkt geldig |
| `PasswordNotRequired` | Account mag een leeg wachtwoord hebben (UAC-vlag `PASSWD_NOTREQD`) | Omzeilt complexiteits- en lengte-eisen bij wachtwoordinstelling |
| `PasswordLastSet` | Datum waarop het wachtwoord laatst is gewijzigd | Toont direct hoe lang een wachtwoord al ongewijzigd is |
| `LastLogonDate` | Gerepliceerde laatste aanmelddatum (nauwkeurig tot ca. 14 dagen) | Helpt bepalen of het account nog actief wordt gebruikt |

Gebruik de audituitvoer ook als onderbouwing bij beveiligingsaudits en bij het opruimen van overmatige rechten in groepen zoals `Domain Admins`.

## Stappenplan

Haal eerst alle ingeschakelde gebruikersaccounts met `PasswordNeverExpires` op en controleer direct of er accounts zijn met `PasswordNotRequired`.

```powershell safe
Import-Module ActiveDirectory

# Actieve gebruikers met niet-verlopend wachtwoord
$rapport = Get-ADUser -Filter "Enabled -eq `$true -and PasswordNeverExpires -eq `$true" `
    -Properties PasswordNeverExpires, PasswordNotRequired, PasswordLastSet, LastLogonDate, Description |
    Select-Object SamAccountName, Name, PasswordLastSet, LastLogonDate, PasswordNotRequired, Description |
    Sort-Object PasswordLastSet

$rapport | Format-Table -AutoSize

# Aparte controle op PasswordNotRequired (ook als PasswordNeverExpires uitstaat)
Get-ADUser -Filter "Enabled -eq `$true -and PasswordNotRequired -eq `$true" |
    Select-Object SamAccountName, DistinguishedName
```

Exporteer het overzicht naar een CSV-bestand voor verdere beoordeling met applicatiebeheerders.

```powershell safe
$rapport | Export-Csv -Path "C:\Temp\AD-PasswordNeverExpires-Audit.csv" -NoTypeInformation -Encoding UTF8
```

Schakel `PasswordNeverExpires` uit voor gewone gebruikersaccounts waarvoor geen uitzondering geldt. Voeg `-ChangePasswordAtLogon $true` alleen toe als je wilt dat de gebruiker bij de eerstvolgende aanmelding direct een nieuw wachtwoord kiest.

```powershell change admin
$doelAccounts = @("j.devries", "m.jansen")

foreach ($account in $doelAccounts) {
    Set-ADUser -Identity $account -PasswordNeverExpires $false -WhatIf
}
```

Verwijder `-WhatIf` nadat je hebt geverifieerd dat geen enkel account in `$doelAccounts` als serviceaccount of geplande taak draait.

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` toont drie actieve accounts met `PasswordNeverExpires`, waaronder een gewoon gebruikersaccount met een bijna drie jaar oud wachtwoord.

```text output
PS C:\> $rapport | Format-Table -AutoSize

SamAccountName Name           PasswordLastSet     LastLogonDate       PasswordNotRequired Description
-------------- ----           ---------------     -------------       ------------------- -----------
svc-backup     Backup Service 12-01-2023 09:14:22 08-12-2026 02:00:05               False Veeam serviceaccount
j.devries      Jan de Vries   18-03-2024 14:32:10 09-12-2026 08:41:12               False Medewerker Financiën
adm-beheer     Beheer Account 05-06-2025 11:05:44 07-12-2026 16:20:01               False Noodbeheeraccount
```

## Veelvoorkomende fouten

- **Blind uitschakelen op serviceaccounts:** Als je `PasswordNeverExpires` uitzet op een account zoals `svc-backup` waarvan het wachtwoord ouder is dan de maximale wachtwoordleeftijd (bijv. 90 dagen), verloopt het wachtwoord **direct** en vallen afhankelijke services of geplande taken uit.
- **Alleen op `Search-ADAccount` vertrouwen zonder `Enabled`-filter:** `Search-ADAccount -PasswordNeverExpires -UsersOnly` toont ook uitgeschakelde accounts, waardoor het rapport onnodig vervuild raakt.
- **Vergeten van `PasswordNotRequired`:** Zelfs zonder `PasswordNeverExpires` vormt een account met `PasswordNotRequired = $true` een groot risico; corrigeer dit met `Set-ADUser -PasswordNotRequired $false`.
- **Geen aandacht voor `krbtgt` of ingebouwde accounts:** Filter beoordelingslijsten zorgvuldig zodat je geen speciale AD-systeemaccounts onbedoeld wijzigt.

## Controle achteraf

Verifieer na de opschoning hoeveel actieve accounts nog op `PasswordNeverExpires` staan en dat de aangepaste gebruikersaccounts nu correct onder het wachtwoordbeleid vallen.

```powershell safe
Get-ADUser -Identity "j.devries" -Properties PasswordNeverExpires, PasswordLastSet, msDS-UserPasswordExpiryTimeComputed |
    Select-Object SamAccountName, PasswordNeverExpires, PasswordLastSet,
        @{Name="Verloopdatum";Expression={[datetime]::FromFileTime($_."msDS-UserPasswordExpiryTimeComputed")}}
```

Controleer dat `PasswordNeverExpires` op `False` staat en dat `Verloopdatum` een geldige toekomstige datum toont op basis van het actieve wachtwoordbeleid.
---
id: wsrv-ad-service-accounts-inventariseren
title: Gewone gebruikersaccounts die als Windows-service draaien opsporen op domeinservers
category: windows-server
subcategory: Active Directory
description: Inventariseer domeinbreed welke Windows-services draaien onder gewone AD-gebruikersaccounts zodat je risico's en gMSA-migraties gericht kunt plannen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, CIM]
tags: [service accounts, active directory, get-ciminstance, win32_service, gmsa, security audit, kerberoasting, powershell, domeinservers]
wp: [B1-K2-W2, P2-K2-W2]
related: [ad-gmsa-gebruik-beheren, wsrv-ad-password-never-expires-audit, ad-verouderde-accounts-computers-opruimen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel omgevingen draaien applicatieservices op Windows-servers onder gewone Active Directory-gebruikersaccounts (bijvoorbeeld `CONTOSO\svc-sql` of zelfs een persoonlijk beheerdersaccount). Zulke accounts hebben vaak een niet-verlopend wachtwoord, soms onnodig hoge rechten en — zodra er een Service Principal Name (SPN) aan hangt — vormen ze een aantrekkelijk doelwit voor Kerberoasting-aanvallen.

Door met PowerShell en CIM (`Get-CimInstance`) alle Windows-servers in het domein uit te lezen, breng je snel in kaart welke services onder een domeinaccount draaien. Dat overzicht is onmisbaar voordat je wachtwoorden roteert, beheerrechten intrekt of diensten overzet naar een Group Managed Service Account (gMSA).

| Accounttype in `StartName` | Voorbeeld | Actie bij inventarisatie |
| --- | --- | --- |
| Ingebouwde Windows-accounts | `LocalSystem`, `NT AUTHORITY\NetworkService`, `NT SERVICE\...` | Uitfilteren (standaard OS-accounts) |
| Group Managed Service Account | `CONTOSO\gmsa-sql$` (eindigt op `$`) | Goede praktijk; apart markeren als beheerd |
| Regulier AD-gebruikersaccount | `CONTOSO\svc-backup`, `svc-app@contoso.local` | Opnemen in rapport; beoordelen voor gMSA-migratie |
| Lokaal serveraccount | `.\appuser` | Apart controleren op lokaal wachtwoordbeheer |

Combineer de service-inventarisatie met een controle op AD-accounts met een ingestelde `ServicePrincipalName` om ook web- en applicatiepools (zoals IIS) niet te missen.

## Stappenplan

Haal eerst alle actieve Windows-servers op uit Active Directory en vraag via WinRM/CIM de services op die niet onder een standaard ingebouwd Windows-account draaien.

```powershell safe
Import-Module ActiveDirectory

$servers = Get-ADComputer -Filter "OperatingSystem -like '*Server*' -and Enabled -eq `$true" |
    Select-Object -ExpandProperty DNSHostName

$resultaten = foreach ($server in $servers) {
    if (-not (Test-Connection -ComputerName $server -Count 1 -Quiet)) {
        Write-Warning "Server niet bereikbaar: $server"
        continue
    }

    try {
        Get-CimInstance -ClassName Win32_Service -ComputerName $server -ErrorAction Stop |
            Where-Object {
                $_.StartName -and
                $_.StartName -notmatch '^(LocalSystem|NT AUTHORITY\\|NT SERVICE\\)' -and
                $_.StartName -notmatch '\$$'
            } |
            Select-Object @{Name='Server';Expression={$server}}, Name, DisplayName, State, StartMode, StartName
    }
    catch {
        Write-Warning "Kan CIM-query niet uitvoeren op $server : $($_.Exception.Message)"
    }
}

$resultaten | Format-Table -AutoSize
$resultaten | Export-Csv -Path "C:\Temp\Domein-ServiceAccounts.csv" -NoTypeInformation -Encoding UTF8
```

Controleer daarnaast in Active Directory welke gewone gebruikersaccounts een `ServicePrincipalName` (SPN) hebben, omdat die vaak worden gebruikt door SQL, IIS of externe applicaties.

```powershell safe
Get-ADUser -Filter "ServicePrincipalName -like '*' -and Enabled -eq `$true" `
    -Properties ServicePrincipalName, PasswordLastSet, PasswordNeverExpires |
    Select-Object SamAccountName, PasswordLastSet, PasswordNeverExpires,
        @{Name='SPNs';Expression={$_.ServicePrincipalName -join '; '}}
```

## Voorbeeld

Onderstaande uitvoer toont het resultaat van de scan op twee domeinservers (`SRV-SQL01` en `SRV-APP01`) en één gebruikersaccount met een geregistreerde SPN.

```text output
Server                 Name         DisplayName               State   StartMode StartName
------                 ----         -----------               -----   --------- ---------
SRV-SQL01.contoso.local MSSQLSERVER  SQL Server (MSSQLSERVER)  Running Auto      CONTOSO\svc-sql
SRV-APP01.contoso.local BackupAgent  Contoso Backup Agent      Running Auto      svc-backup@contoso.local

PS C:\> Get-ADUser -Filter "ServicePrincipalName -like '*'" -Properties ServicePrincipalName, PasswordLastSet |
>> Select-Object SamAccountName, PasswordLastSet, @{Name='SPNs';Expression={$_.ServicePrincipalName -join '; '}}

SamAccountName PasswordLastSet     SPNs
-------------- ---------------     ----
svc-sql        14-05-2024 10:12:03 MSSQLSvc/SRV-SQL01.contoso.local:1433
```

## Veelvoorkomende fouten

- **WinRM niet bereikbaar op oudere of afgeschermde servers:** `Get-CimInstance -ComputerName` gebruikt standaard WS-Man (TCP 5985). Controleer of de Windows Firewall-regel voor WinRM actief is binnen het beheernetwerk.
- **Geplande taken en IIS Application Pools over het hoofd zien:** `Win32_Service` toont alleen Windows-services. Inventariseer op applicatieservers aanvullend geplande taken (`Get-ScheduledTask`) en IIS AppPools (`Get-IISAppPool`).
- **Onvoldoende rechten op doelservers:** Voer het inventarisatiescript uit met een account dat leesrechten via CIM/WMI heeft op de beheerde domeinservers.
- **Verkeerde interpretatie van `StartName`-notatie:** Services kunnen zowel `CONTOSO\gebruiker` als `gebruiker@contoso.local` gebruiken; normaliseer de naam als je de lijst automatisch wilt koppelen aan `Get-ADUser`.

## Controle achteraf

Tel het aantal unieke gewone gebruikersaccounts dat als service draait en controleer of elk gevonden account een gedocumenteerde eigenaar of gMSA-migratieplan heeft.

```powershell safe
Import-Csv -Path "C:\Temp\Domein-ServiceAccounts.csv" |
    Group-Object StartName |
    Select-Object Count, Name |
    Sort-Object Count -Descending
```

Controleer in het overzicht dat geen persoonlijke beheerdersaccounts of `Domain Admins`-accounts voorkomen als `StartName`.
---
id: wsrv-ad-sysvol-netlogon-rechten-herstellen
title: SYSVOL- en NETLOGON-share en NTFS-machtigingen controleren en herstellen bij GPO-fouten
category: windows-server
subcategory: Active Directory
description: Diagnoseer en herstel ontbrekende of beschadigde SMB-share- en NTFS-machtigingen op SYSVOL en NETLOGON wanneer Group Policy-verwerking op clients faalt.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Group Policy, NTFS]
tags: [sysvol, netlogon, ntfs, smb share, gpo, icacls, get-smbshareaccess, active directory, troubleshooting, machtigingen]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-sysvol-netlogon-dfsr-troubleshooting, gpo-troubleshooting-loopback-wmi-filters, wsrv-ad-gpo-loopback-merge-vs-replace]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer werkstations of servers geen Group Policy Objects meer kunnen ophalen (vaak zichtbaar als Event ID `1058` of `1030` in het System-logboek met melding *Access is denied* op `gpt.ini`), ligt de oorzaak regelmatig bij beschadigde share- of NTFS-machtigingen op `SYSVOL` of `NETLOGON`. Ook na het verwijderen van `Authenticated Users` uit een GPO zonder `Domain Computers` leesrechten te geven, mislukt het uitlezen van de Group Policy Template (GPT) in `SYSVOL`.

Een correcte werking vereist dat zowel de SMB-sharemachtigingen als de onderliggende NTFS-machtigingen op elke domeincontroller kloppen, omdat Windows de meest restrictieve combinatie van beide toepast.

| Locatie | Vereiste standaardmachtigingen (kern) | Gevolg bij ontbreken |
| --- | --- | --- |
| Share `SYSVOL` | `Administrators` (Full), `Authenticated Users` (Full), `Everyone` (Read) | Clients kunnen `\\domein\SYSVOL` niet benaderen |
| Share `NETLOGON` | `Administrators` (Full), `Authenticated Users` (Read), `Everyone` (Read) | Aanmeldscripts worden niet uitgevoerd |
| NTFS `...\SYSVOL\sysvol\<domein>\Policies` | `Authenticated Users` (RX), `Domain Admins` / `Enterprise Admins` / `SYSTEM` (F), `Server Operators` (RX) | `gpupdate` faalt met `Access Denied` op `gpt.ini` |
| Individuele GPO-map (`{GUID}`) | Minimaal `Read` voor `Authenticated Users` of `Domain Computers` | Specifieke GPO wordt overgeslagen op clients |

Let op: herstel rechten bij voorkeur eerst op de PDC Emulator zodat DFSR de gecorrigeerde NTFS-ACL's consistent naar de overige domeincontrollers repliceert.

## Stappenplan

Controleer eerst op de domeincontroller of de shares `SYSVOL` en `NETLOGON` bestaan en welke SMB-sharemachtigingen en NTFS-ACL's zijn ingesteld.

```powershell safe
Get-SmbShare -Name "SYSVOL", "NETLOGON" | Select-Object Name, Path, Description
Get-SmbShareAccess -Name "SYSVOL", "NETLOGON" | Format-Table Name, AccountName, AccessControlType, AccessRight -AutoSize
```

Inspecteer daarna de NTFS-machtigingen op de `Policies`-map en controleer met `dcdiag` of de SYSVOL-check slaagt.

```cmd safe
icacls C:\Windows\SYSVOL\sysvol\contoso.local\Policies
dcdiag /test:sysvolcheck /test:netlogons
```

Als een specifieke GPO geen leesrechten meer heeft voor `Domain Computers` (na aangepaste Security Filtering), herstel dan de GPO-machtiging netjes via PowerShell zodat zowel AD (GPC) als `SYSVOL` (GPT) gesynchroniseerd blijven.

```powershell change admin
Import-Module GroupPolicy

# Herstel leesrechten voor Domain Computers op een gefilterde GPO
Set-GPPermission -Name "Werkstation-Beveiliging" `
    -TargetName "Domain Computers" `
    -TargetType Group `
    -PermissionLevel GpoRead
```

Ontbreekt op de `SYSVOL`-share zelf de standaardtoegang voor `Authenticated Users` of `Everyone`, voeg die dan gericht terug zonder bestaande beheerdersrechten te verwijderen.

```powershell change admin
Grant-SmbShareAccess -Name "SYSVOL" -AccountName "Authenticated Users" -AccessRight Full -Force
Grant-SmbShareAccess -Name "SYSVOL" -AccountName "Everyone" -AccessRight Read -Force
Grant-SmbShareAccess -Name "NETLOGON" -AccountName "Authenticated Users" -AccessRight Read -Force
```

Zijn de NTFS-rechten op de map `Policies` zelf beschadigd (bijvoorbeeld overerving uitgeschakeld of `Authenticated Users` verwijderd), maak eerst een ACL-back-up en herstel de lees- en uitvoerrechten.

```cmd admin
icacls C:\Windows\SYSVOL\sysvol\contoso.local\Policies /save C:\Temp\sysvol-policies-acl.txt /t
icacls C:\Windows\SYSVOL\sysvol\contoso.local\Policies /grant "Authenticated Users:(OI)(CI)(RX)"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` laat gezonde share-machtigingen zien en een geslaagde `dcdiag`-controle na herstel.

```text output
PS C:\> Get-SmbShareAccess -Name "SYSVOL", "NETLOGON" | Format-Table Name, AccountName, AccessControlType, AccessRight -AutoSize

Name     AccountName           AccessControlType AccessRight
----     -----------           ----------------- -----------
NETLOGON Everyone              Allow             Read
NETLOGON BUILTIN\Administrators Allow            Full
NETLOGON NT AUTHORITY\Authenticated Users Allow  Read
SYSVOL   Everyone              Allow             Read
SYSVOL   BUILTIN\Administrators Allow            Full
SYSVOL   NT AUTHORITY\Authenticated Users Allow  Full

C:\> dcdiag /test:sysvolcheck /test:netlogons
Doing primary tests
   Testing server: Default-First-Site-Name\SRV-DC01
      Starting test: NetLogons
         ......................... SRV-DC01 passed test NetLogons
      Starting test: SysVolCheck
         ......................... SRV-DC01 passed test SysVolCheck
```

## Veelvoorkomende fouten

- **`icacls /reset` uitvoeren op heel `SYSVOL`:** Een blinde reset overschrijft aangepaste Security Filtering-rechten van alle individuele GPO-mappen. Pas alleen gerichte aanpassingen toe en maak altijd eerst een ACL-back-up.
- **Alleen NTFS corrigeren en de SMB-share vergeten:** Als de SMB-share `SYSVOL` verkeerd is afgeschermd, helpt het herstellen van NTFS-rechten niet. Controleer beide lagen.
- **Alleen op een secundaire DC wijzigen terwijl DFSR stuk is:** Controleer bij meerdere domeincontrollers altijd de DFSR-replicatiestatus zodat de gecorrigeerde rechten ook op alle andere DC's terechtkomen.
- **Vergeten dat computers sinds MS16-072 leesrechten op GPO's nodig hebben:** Zelfs voor gebruikers-GPO's haalt het computeraccount het beleid op; geef bij aangepaste Security Filtering altijd minimaal `Read` aan `Domain Computers` of `Authenticated Users`.

## Controle achteraf

Test op een domeinclient of het pad naar `Policies` leesbaar is en voer een geforceerde GPO-update uit.

```powershell safe
Test-Path "\\contoso.local\SYSVOL\contoso.local\Policies"
```

```cmd safe
gpupdate /force
```

Verifieer dat `Test-Path` `True` teruggeeft, dat `gpupdate /force` foutloos afrondt en dat er geen nieuwe GroupPolicy-fouten (`Event ID 1058`) verschijnen in het System-logboek.
---
id: wsrv-ad-csvde-ldifde-bulk-export-import
title: Active Directory-objecten exporteren en importeren met csvde en ldifde versus PowerShell
category: windows-server
subcategory: Active Directory
description: Vergelijk csvde, ldifde en PowerShell voor bulkexport en -import in Active Directory en voer betrouwbare LDAP-exports en domeinmigraties uit.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Active Directory, CMD, PowerShell]
tags: [csvde, ldifde, active directory, bulk import, bulk export, ldap, powershell, migratie, ldif]
wp: [B1-K2-W1, P2-K1-W2]
related: [ad-gebruikers-groepen-powershell, wsrv-ad-upn-suffix-toevoegen-m365, wsrv-ad-ou-bescherming-tegen-verwijderen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor het in bulk exporteren, analyseren of importeren van Active Directory-objecten biedt Windows Server naast de moderne PowerShell-module `ActiveDirectory` ook de klassieke LDAP-hulpprogramma's `csvde` en `ldifde`. Hoewel PowerShell voor dagelijks gebruikersbeheer de voorkeur heeft, blijven `csvde` en vooral `ldifde` waardevol bij het overzetten van een volledige OU-structuur tussen forests, het vergelijken van ruwe LDAP-attributen of het inspecteren van schema-extensies.

Elke tool heeft duidelijke mogelijkheden en beperkingen. Een verkeerde keuze leidt al snel tot mislukte imports of ontbrekende wachtwoorden.

| Eigenschap | `csvde` | `ldifde` | PowerShell (`ActiveDirectory`) |
| --- | --- | --- | --- |
| Bestandsformaat | CSV (komma-gescheiden) | LDIF (LDAP Data Interchange Format) | CSV, JSON, XML of objecten in geheugen |
| Nieuwe objecten aanmaken | Ja | Ja | Ja (`New-ADUser`, `New-ADOrganizationalUnit`) |
| Bestaande objecten wijzigen/verwijderen | Nee | Ja (`changetype: modify` / `delete`) | Ja (`Set-ADUser`, `Remove-ADObject`) |
| Wachtwoorden instellen | Nee | Alleen over LDAPS (poort 636, `unicodePwd`) | Ja (`-AccountPassword` met `SecureString`) |
| DN automatisch herschrijven bij import | Nee | Ja (`-c "OudeDN" "NieuweDN"`) | Zelf te programmeren met `-replace` |

Gebruik `ldifde` wanneer je een schone OU-structuur van productie naar een testdomein wilt kopiëren. Gebruik PowerShell zodra je voorwaardelijke logica, wachtwoorden of validatie nodig hebt.

## Stappenplan

Exporteer eerst gebruikers uit een specifieke OU naar CSV met `csvde` (read-only). Met `-l` beperk je de uitvoer tot de gewenste LDAP-attributen.

```cmd safe
csvde -f C:\Temp\gebruikers-export.csv -d "OU=Gebruikers,DC=contoso,DC=local" -r "(&(objectClass=user)(objectCategory=person))" -l "DN,sAMAccountName,givenName,sn,userPrincipalName,department"
```

Exporteer een volledige OU-structuur met `ldifde` zodat je deze in een testdomein kunt hergebruiken. De schakeloptie `-m` laat domeinspecifieke attributen zoals `objectGUID` en `objectSID` weg.

```cmd safe
ldifde -f C:\Temp\ou-structuur.ldf -d "DC=contoso,DC=local" -r "(objectClass=organizationalUnit)" -l "dn,objectClass,ou,description" -m
```

Importeer de OU-structuur in een testdomein (`test.local`) met `-i` (import), `-c` (vervang bron-DN door doel-DN) en `-k` (negeer fouten als een OU al bestaat).

```cmd admin
ldifde -i -f C:\Temp\ou-structuur.ldf -c "DC=contoso,DC=local" "DC=test,DC=local" -k
```

Voor het in bulk aanmaken van gebruikers inclusief wachtwoord in PowerShell gebruik je een veilig ingevoerd initieel wachtwoord en een CSV-bestand.

```powershell change admin
Import-Module ActiveDirectory
$initieelWachtwoord = Read-Host -AsSecureString -Prompt "Geef tijdelijk wachtwoord op voor nieuwe accounts"

Import-Csv -Path "C:\Temp\nieuwe-gebruikers.csv" | ForEach-Object {
    New-ADUser -Name $_.Name `
        -SamAccountName $_.SamAccountName `
        -UserPrincipalName $_.UserPrincipalName `
        -Path "OU=Gebruikers,DC=contoso,DC=local" `
        -AccountPassword $initieelWachtwoord `
        -ChangePasswordAtLogon $true `
        -Enabled $true `
        -WhatIf
}
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` toont een geslaagde `ldifde`-export van OU's en een fragment van het gegenereerde `.ldf`-bestand.

```text output
C:\> ldifde -f C:\Temp\ou-structuur.ldf -d "DC=contoso,DC=local" -r "(objectClass=organizationalUnit)" -l "dn,objectClass,ou,description" -m
Connecting to "SRV-DC01.contoso.local"
Logging in as current user using SSPI
Exporting directory to file C:\Temp\ou-structuur.ldf
Searching for entries...
Writing out entries...............
15 entries exported

The command has completed successfully

--- Fragment uit C:\Temp\ou-structuur.ldf ---
dn: OU=Gebruikers,DC=contoso,DC=local
changetype: add
objectClass: top
objectClass: organizationalUnit
ou: Gebruikers
description: Medewerkers Contoso
```

## Veelvoorkomende fouten

- **`csvde` gebruiken om bestaande gebruikers te updaten:** `csvde` ondersteunt uitsluitend het aanmaken van nieuwe objecten. Bij bestaande DN's stopt de import met `Entry Already Exists`.
- **Geëxporteerde `objectGUID` of `whenCreated` proberen te importeren:** Zonder `-m` (of `-o` om systeemattributen over te slaan) weigert Active Directory de import omdat systeemattributen alleen-lezen zijn.
- **Accounts blijven uitgeschakeld na `csvde`-import:** Omdat `csvde` geen wachtwoorden kan zetten, worden nieuwe gebruikers standaard uitgeschakeld aangemaakt (`userAccountControl = 514`).
- **Verkeerde tekenreeks in `-c` bij `ldifde`:** De vervanging met `-c` is gevoelig voor exacte DN-opmaak; controleer de eerste regels van het `.ldf`-bestand voordat je importeert.

## Controle achteraf

Controleer het logbestand van `ldifde` en verifieer in Active Directory of de geïmporteerde OU's aanwezig zijn.

```powershell safe
Get-ADOrganizationalUnit -Filter * | Select-Object Name, DistinguishedName | Sort-Object DistinguishedName
```

Controleer dat alle verwachte OU's op het juiste niveau zijn aangemaakt en dat `ldifde.err` geen onverwachte fouten bevat.
---
id: wsrv-ad-deleted-objects-reanimatie-attributen
title: Behoud van AD-attributen bij herstel via AD Recycle Bin versus tombstone reanimatie
category: windows-server
subcategory: Active Directory
description: Begrijp welke Active Directory-attributen en groepslidmaatschappen behouden blijven bij herstel via de AD Recycle Bin vergeleken met klassieke tombstone-reanimatie.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory]
tags: [active directory, ad recycle bin, tombstone, reanimatie, deleted objects, restore-adobject, linked attributes, disaster recovery, powershell]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-recycle-bin-objecten-herstellen, wsrv-ad-ou-bescherming-tegen-verwijderen, ad-gebruikers-groepen-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een object in Active Directory wordt verwijderd, verdwijnt het niet direct uit de NTDS-database. Het object verhuist eerst naar de verborgen container `CN=Deleted Objects` en doorloopt een levenscyclus. Wat er precies met de attributen en groepslidmaatschappen gebeurt, hangt volledig af van één cruciale instelling: of de **Active Directory Recycle Bin** op forest-niveau is ingeschakeld.

Zonder AD Recycle Bin wordt een verwijderd object direct een **tombstone**. Daarbij verwijdert Active Directory vrijwel alle attributen én alle gekoppelde attributen (`member`, `memberOf`). Met AD Recycle Bin blijft het object eerst in de **Deleted**-status (standaard 180 dagen via `msDS-deletedObjectLifetime`), waarin alle attributen en links volledig intact blijven tot het pas daarna wordt omgezet in een **Recycled**-object.

| Aspect | Herstel via AD Recycle Bin (`Deleted`) | Tombstone reanimatie (zonder Recycle Bin) |
| --- | --- | --- |
| Statusvlaggen op object | `isDeleted=TRUE`, `isRecycled` niet gezet | `isDeleted=TRUE` (direct gestript) |
| `objectGUID` en `objectSID` | Behouden | Behouden |
| `sAMAccountName` en `lastKnownParent` | Behouden | Behouden |
| Overige attributen (`mail`, `UPN`, `department`, `description`) | Volledig behouden | Verwijderd (tenzij `searchFlags` bit `0x8`) |
| Groepslidmaatschappen (`member` / `memberOf`) | Volledig behouden | Verwijderd (moeten handmatig of uit back-up terug) |
| Accountstatus na herstel | Direct hersteld in oorspronkelijke staat | Uitgeschakeld; nieuw wachtwoord vaak vereist |

Let op: zodra een object met AD Recycle Bin de `Deleted Object Lifetime` overschrijdt en de status `isRecycled=TRUE` krijgt, is het ook met de Recycle Bin niet meer herstelbaar via `Restore-ADObject`.

## Stappenplan

Controleer eerst of de AD Recycle Bin in het forest is ingeschakeld en wat de huidige waarden zijn voor `tombstoneLifetime` en `msDS-deletedObjectLifetime`.

```powershell safe
Import-Module ActiveDirectory

# Status van AD Recycle Bin controleren
Get-ADOptionalFeature -Filter 'Name -like "Recycle Bin Feature"' |
    Select-Object Name, EnabledScopes

# Levensduurinstellingen in de Configuration-partitie opvragen
$configDN = (Get-ADRootDSE).configurationNamingContext
Get-ADObject -Identity "CN=Directory Service,CN=Windows NT,CN=Services,$configDN" `
    -Properties tombstoneLifetime, msDS-deletedObjectLifetime |
    Select-Object tombstoneLifetime, msDS-deletedObjectLifetime
```

Inspecteer daarna een verwijderd object in `CN=Deleted Objects` om te zien of attributen zoals `userPrincipalName`, `mail` en `isRecycled` nog aanwezig zijn.

```powershell safe
$domainDN = (Get-ADRootDSE).defaultNamingContext

Get-ADObject -SearchBase "CN=Deleted Objects,$domainDN" `
    -IncludeDeletedObjects `
    -Filter "ObjectClass -eq 'user' -and Name -like '*j.devries*'" `
    -Properties isDeleted, isRecycled, lastKnownParent, sAMAccountName, userPrincipalName, mail |
    Select-Object Name, sAMAccountName, userPrincipalName, mail, isDeleted, isRecycled, lastKnownParent
```

Herstel het object met `Restore-ADObject` zolang `isRecycled` leeg of `False` is.

```powershell change admin
$verwijderdObject = Get-ADObject -SearchBase "CN=Deleted Objects,DC=contoso,DC=local" `
    -IncludeDeletedObjects `
    -Filter "sAMAccountName -eq 'j.devries'"

Restore-ADObject -Identity $verwijderdObject.ObjectGUID
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` laat zien dat de Recycle Bin actief is (`EnabledScopes` gevuld) en dat het verwijderde account `j.devries` zijn `userPrincipalName` en `mail`-attribuut nog volledig bezit.

```text output
PS C:\> Get-ADOptionalFeature -Filter 'Name -like "Recycle Bin Feature"' | Select-Object Name, EnabledScopes

Name                EnabledScopes
----                -------------
Recycle Bin Feature {CN=Partitions,CN=Configuration,DC=contoso,DC=local}

PS C:\> Get-ADObject -SearchBase "CN=Deleted Objects,DC=contoso,DC=local" -IncludeDeletedObjects `
>> -Filter "sAMAccountName -eq 'j.devries'" -Properties isDeleted, isRecycled, userPrincipalName, mail, lastKnownParent |
>> Select-Object sAMAccountName, userPrincipalName, mail, isDeleted, isRecycled, lastKnownParent

sAMAccountName    : j.devries
userPrincipalName : j.devries@contoso.nl
mail              : j.devries@contoso.nl
isDeleted         : True
isRecycled        :
lastKnownParent   : OU=Gebruikers,DC=contoso,DC=local
```

## Veelvoorkomende fouten

- **AD Recycle Bin pas inschakelen ná het incident:** Objecten die al vóór het activeren van de Recycle Bin zijn verwijderd, zijn al gestript als tombstone en krijgen hun attributen niet met terugwerkende kracht terug.
- **Bovenliggende OU was ook verwijderd:** Als de OU in `lastKnownParent` eveneens is verwijderd, faalt `Restore-ADObject` totdat je eerst de bovenliggende OU herstelt (of `-TargetPath` meegeeft).
- **Verwachten dat `isRecycled=TRUE` nog herstelbaar is:** Een gerecycled object is uitsluitend bedoeld om de verwijdering via AD-replicatie af te ronden en kan niet meer via `Restore-ADObject` worden teruggezet; daarvoor is een System State-back-up nodig.
- **Vergeten dat het activeren van AD Recycle Bin onomkeerbaar is:** Eenmaal ingeschakeld kan de Recycle Bin niet meer worden uitgezet; houd rekening met een beperkte toename van de `ntds.dit`-grootte.

## Controle achteraf

Controleer na het herstellen of het gebruikersaccount weer actief is en of alle groepslidmaatschappen en kernattributen zijn teruggekeerd.

```powershell safe
Get-ADUser -Identity "j.devries" -Properties Enabled, UserPrincipalName, mail, MemberOf |
    Select-Object SamAccountName, Enabled, UserPrincipalName, mail,
        @{Name='AantalGroepen';Expression={$_.MemberOf.Count}}
```

Controleer dat `Enabled` weer op `True` staat, dat `UserPrincipalName` en `mail` kloppen en dat `AantalGroepen` overeenkomt met de situatie vóór verwijdering.
---
id: wsrv-ad-computer-password-reset-interval
title: Machineaccount-wachtwoordrotatie (30 dagen) en Netlogon-beleid in Active Directory
category: windows-server
subcategory: Active Directory
description: Begrijp en controleer de automatische 30-dagen wachtwoordrotatie van computeraccounts in Active Directory en los verbroken trustrelaties na VM-snapshots op.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, Group Policy]
tags: [machineaccount, computer password, netlogon, secure channel, test-computersecurechannel, passwordlastset, active directory, gpo, powershell]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-secure-channel-diagnose, ad-verouderde-accounts-computers-opruimen, wsrv-ad-dc-promo-ifm-install-from-media]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke aan een domein gekoppelde Windows-computer of -server bezit een eigen machineaccount in Active Directory met een sterk, willekeurig wachtwoord van 120 tekens. De lokale `Netlogon`-service initieert standaard elke **30 dagen** automatisch een wachtwoordwissel met een schrijfbare domeincontroller. Active Directory bewaart daarbij het huidige én het vorige wachtwoord, zodat kleine vertragingen in AD-replicatie geen directe aanmeldproblemen veroorzaken.

Problemen ontstaan wanneer een VM wordt teruggezet naar een snapshot ouder dan 30 dagen (of nadat het wachtwoord tweemaal is gewijzigd), of wanneer een server langdurig offline is geweest. De client meldt dan bij inloggen: *"The trust relationship between this workstation and the primary domain failed"*.

| Registerwaarde (`...\Netlogon\Parameters`) | Standaard | GPO-instelling (*Security Options*) | Functie |
| --- | --- | --- | --- |
| `MaximumPasswordAge` | `30` (dagen) | Domain member: Maximum machine account password age | Interval in dagen tussen automatische rotaties |
| `DisablePasswordChange` | `0` (uit) | Domain member: Disable machine account password changes | Schakelt automatische rotatie op de client uit (`1` = afgeraden) |
| `RefusePasswordChange` | `0` (uit, op DC) | Domain controller: Refuse machine account password changes | Weigert rotatieverzoeken op een DC (`1` = alleen bij nooddiagnose) |

Het verhogen van `MaximumPasswordAge` is zelden een echte oplossing; gebruik liever actuele back-ups in plaats van oude VM-snapshots en herstel een verbroken secure channel met `Test-ComputerSecureChannel`.

## Stappenplan

Controleer eerst in Active Directory welke computeraccounts hun wachtwoord al langer dan 45 dagen niet hebben vernieuwd — een sterke aanwijzing voor offline systemen of geblokkeerde rotatie.

```powershell safe
Import-Module ActiveDirectory

$grensDatum = (Get-Date).AddDays(-45)
Get-ADComputer -Filter "Enabled -eq `$true" -Properties PasswordLastSet, OperatingSystem |
    Where-Object { $_.PasswordLastSet -lt $grensDatum } |
    Select-Object Name, OperatingSystem, PasswordLastSet |
    Sort-Object PasswordLastSet
```

Controleer op een specifieke server de lokale Netlogon-registerwaarden en de status van het beveiligde kanaal met het domein.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Netlogon\Parameters" |
    Select-Object MaximumPasswordAge, DisablePasswordChange

Test-ComputerSecureChannel -Verbose
```

Als `Test-ComputerSecureChannel` `False` teruggeeft, herstel het machineaccount-wachtwoord dan direct op de betreffende server zonder deze uit het domein te hoeven halen. Meld zo nodig lokaal als administrator aan en geef domeinbeheerrechten op bij de prompt.

```powershell change admin
Test-ComputerSecureChannel -Repair -Credential (Get-Credential) -Verbose
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP02.contoso.local` toont eerst een verbroken secure channel na een teruggezette VM-snapshot en daarna het succesvolle herstel met `-Repair`.

```text output
PS C:\> Test-ComputerSecureChannel -Verbose
VERBOSE: Performing the operation "Test-ComputerSecureChannel" on target "SRV-APP02".
False

PS C:\> Test-ComputerSecureChannel -Repair -Credential (Get-Credential) -Verbose
VERBOSE: Performing the operation "Test-ComputerSecureChannel" on target "SRV-APP02".
VERBOSE: The secure channel between 'SRV-APP02' and 'contoso.local' was repaired.
True

PS C:\> (Get-ADComputer -Identity "SRV-APP02" -Properties PasswordLastSet).PasswordLastSet
9-12-2026 16:42:18
```

## Veelvoorkomende fouten

- **`DisablePasswordChange` op `1` zetten als 'oplossing' voor VM-snapshots:** Het uitschakelen van wachtwoordrotatie verlaagt de beveiliging van het domein en voorkomt dat je met `PasswordLastSet` nog betrouwbaar verouderde computers kunt opsporen.
- **Computer uit en weer in het domein zetten terwijl `-Repair` volstaat:** Een rejoin vereist twee herstarts en kan SID- of rechtenproblemen veroorzaken bij lokale services; `Test-ComputerSecureChannel -Repair` herstelt de trust zonder herstart.
- **Tijdsverschil (Kerberos clock skew) verwarren met wachtwoordfout:** Als de klok van de server meer dan 5 minuten afwijkt van de domeincontroller, faalt Kerberos-authenticatie met vergelijkbare foutmeldingen. Controleer tijd altijd eerst met `w32tm /query /status`.
- **Alleen op een Read-Only Domain Controller (RODC) testen:** Wachtwoordwijzigingen van machineaccounts vereisen bereikbaarheid van een schrijfbare domeincontroller.

## Controle achteraf

Verifieer op de herstelde server met zowel PowerShell als `nltest` dat het secure channel gezond is en dat de domeincontroller het nieuwe `PasswordLastSet`-tijdstip toont.

```powershell safe
Test-ComputerSecureChannel -Verbose
```

```cmd safe
nltest /sc_verify:contoso.local
```

De uitvoer van `nltest` moet eindigen op `The command completed successfully` met `Trusted DC Name` gevuld en `Trust Verification Status = 0`.
---
id: wsrv-ad-dc-promo-ifm-install-from-media
title: Extra domeincontroller installeren met Install From Media (IFM) over trage WAN-verbindingen
category: windows-server
subcategory: Active Directory
description: Maak IFM-installatiemedia met ntdsutil en promoveer een extra domeincontroller op een externe locatie met minimale initiële WAN-replicatie.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, NTDSUtil]
tags: [ifm, install from media, domeincontroller, ntdsutil, install-addsdomaincontroller, active directory, wan, replicatie, powershell]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-extra-domeincontroller-toevoegen, ad-sysvol-netlogon-dfsr-troubleshooting, wsrv-ad-computer-password-reset-interval]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het installeren van een extra domeincontroller repliceert Windows normaal gesproken de volledige Active Directory-database (`ntds.dit`) en `SYSVOL` over het netwerk vanaf een bestaande domeincontroller. In grote omgevingen of op vestigingen met een trage of kostbare WAN-verbinding kan dat uren duren en de lijn zwaar belasten.

Met **Install From Media (IFM)** maak je op een bestaande domeincontroller met `ntdsutil` een consistente offline kopie van de AD-database (en optioneel `SYSVOL`). Je transporteert deze media fysiek of buiten kantooruren naar de nieuwe server, waarna `Install-ADDSDomainController` de lokale bestanden inleest en alleen nog de recente wijzigingen (delta's) over het WAN hoeft te repliceren.

| `ntdsutil`-commando | Inhoud van IFM-map | Doelserver |
| --- | --- | --- |
| `create sysvol full C:\IFM` | Volledige `ntds.dit` + `SYSVOL` | Schrijfbare extra DC (meest gebruikt) |
| `create full C:\IFM` | Alleen volledige `ntds.dit` (zonder `SYSVOL`) | Schrijfbare extra DC wanneer `SYSVOL` klein is |
| `create sysvol rodc C:\IFM` | Gefilterde `ntds.dit` (zonder wachtwoordhashes) + `SYSVOL` | Read-Only Domain Controller (RODC) |
| `create rodc C:\IFM` | Alleen gefilterde `ntds.dit` | RODC zonder `SYSVOL`-voorvulling |

De bron-DC en de nieuwe DC moeten exact dezelfde Windows Server-versie en architectuur draaien (bijvoorbeeld Windows Server 2022 64-bit naar Windows Server 2022 64-bit). Daarnaast moeten de IFM-media ruim binnen de `tombstoneLifetime` (standaard 180 dagen) worden gebruikt.

## Stappenplan

Maak eerst op een gezonde, schrijfbare domeincontroller (`SRV-DC01`) met voldoende vrije schijfruimte de IFM-media aan met `ntdsutil`.

```cmd admin
mkdir C:\IFM
ntdsutil "activate instance ntds" "ifm" "create sysvol full C:\IFM" quit quit
```

Kopieer de map `C:\IFM` veilig (bijvoorbeeld via een met BitLocker versleutelde schijf) naar `C:\IFM` op de nieuwe server (`SRV-DC02`) op de externe vestiging. Installeer op `SRV-DC02` eerst de rol Active Directory Domain Services.

```powershell change admin
Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools
```

Promoveer `SRV-DC02` vervolgens tot extra domeincontroller met de parameter `-InstallationMediaPath`. De server herstart automatisch na afronding.

```powershell change admin
Import-Module ADDSDeployment

$dsrmWachtwoord = Read-Host -AsSecureString -Prompt "Geef DSRM-herstelwachtwoord op"
$domeinCred     = Get-Credential -Message "Geef Domain Admin-gegevens op voor contoso.local"

Install-ADDSDomainController `
    -DomainName "contoso.local" `
    -InstallationMediaPath "C:\IFM" `
    -SiteName "Vestiging-Zuid" `
    -InstallDns:$true `
    -Credential $domeinCred `
    -SafeModeAdministratorPassword $dsrmWachtwoord `
    -Force:$true
```

Verwijder na een geslaagde promotie de tijdelijke `C:\IFM`-map op zowel de bron-DC als de nieuwe DC, omdat deze een volledige kopie van `ntds.dit` bevat.

## Voorbeeld

Onderstaande uitvoer toont het aanmaken van de IFM-set op `SRV-DC01.contoso.local` met `ntdsutil`.

```text output
C:\> ntdsutil "activate instance ntds" "ifm" "create sysvol full C:\IFM" quit quit
ntdsutil: activate instance ntds
Active instance set to "ntds".
ntdsutil: ifm
ifm: create sysvol full C:\IFM
Creating snapshot...
Snapshot set {a4c9120e-5b11-4c22-8f33-91a0d2e47710} generated successfully.
Snapshot {7c11e3a0-92b4-41d1-a011-3d44f00b1921} mounted as C:\$SNAP_202612091645_VOLUMEC$\
Initiating DEFRAGMENTATION mode...
    Source Database: C:\$SNAP_202612091645_VOLUMEC$\Windows\NTDS\ntds.dit
    Target Database: C:\IFM\Active Directory\ntds.dit
Defragmentation completed successfully.
IFM media created successfully in C:\IFM
```

## Veelvoorkomende fouten

- **Verschil in Windows Server-versie tussen bron en doel:** Een IFM-set die op Windows Server 2019 is gemaakt, wordt geweigerd tijdens promotie van een Windows Server 2022- of 2025-DC. Gebruik altijd een bron-DC met dezelfde OS-versie.
- **IFM-bestanden niet versleuteld transporteren of laten staan:** De map `C:\IFM\Active Directory\ntds.dit` bevat wachtwoordhashes van het hele domein. Gebruik BitLocker tijdens transport en verwijder de map direct na de promotie.
- **Vergeten van een bestaand AD-siteobject:** Als `-SiteName` niet overeenkomt met een bestaande site in Active Directory Sites and Services, breekt `Install-ADDSDomainController` af.
- **Verouderde IFM-media gebruiken:** Als de media ouder zijn dan de `tombstoneLifetime`, weigert Active Directory de promotie om lingering objects te voorkomen. Maak de media altijd zo kort mogelijk voor de uitrol aan.

## Controle achteraf

Controleer na het herstarten van `SRV-DC02` of de delta-replicatie foutloos verloopt en alle basiscontroles slagen.

```cmd safe
repadmin /replsummary
dcdiag /q
```

```powershell safe
Get-ADDomainController -Identity "SRV-DC02" | Select-Object HostName, Site, OperatingSystem, IsGlobalCatalog
```

De uitvoer van `repadmin /replsummary` moet `0` fouten tonen, `dcdiag /q` mag geen foutregels opleveren en `Get-ADDomainController` moet de nieuwe DC in de juiste AD-site tonen.
