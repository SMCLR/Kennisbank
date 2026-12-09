---
id: wsrv-ad-gmsa-wachtwoord-interval-controleren
title: Group Managed Service Accounts (gMSA) aanmaken, KDS Root Key instellen en wachtwoordinterval beheren
category: windows-server
subcategory: Active Directory
description: Maak een Group Managed Service Account (gMSA) aan, configureer de KDS Root Key en beheer het automatische wachtwoordinterval via PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, Kerberos]
tags: [gmsa, kds root key, service account, wachtwoordinterval, active directory, powershell, new-adserviceaccount, kerberos, beveiliging]
wp: [B1-K2-W1, P2-K1-W2]
related: [ad-gmsa-gebruik-beheren, wsrv-ad-dmsa-windows-server-2025, ad-gezondheidscheck-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele gebruikersaccounts voor Windows-services vormen een groot beveiligingsrisico omdat beheerders het wachtwoord zelden roteren uit angst voor uitval. Een Group Managed Service Account (gMSA) lost dit op door Active Directory automatisch een cryptografisch sterk wachtwoord van 240 bytes te laten genereren en beheren, zonder dat een beheerder dit wachtwoord ooit kent of handmatig hoeft in te vullen.

Het wachtwoord van een gMSA wordt berekend door de Key Distribution Service (KDS) op basis van een KDS Root Key in het forest en kan door meerdere geautoriseerde servers tegelijk worden opgehaald. Standaard roteert het wachtwoord elke 30 dagen, maar met de parameter `-ManagedPasswordIntervalInDays` kun je dit interval aanpassen aan het beveiligingsbeleid van de organisatie.

| Onderdeel of parameter | Functie | Standaardwaarde | Aandachtspunt |
| --- | --- | --- | --- |
| `Add-KdsRootKey` | Maakt een KDS Root Key aan in het forest | Niet aanwezig | In productie 10 uur wachten voor replicatie |
| `-PrincipalsAllowedToRetrieveManagedPassword` | Bepaalt welke computers of groepen het wachtwoord mogen ophalen | Leeg | Gebruik bij voorkeur een beveiligingsgroep |
| `-ManagedPasswordIntervalInDays` | Bepaalt na hoeveel dagen het wachtwoord roteert | `30` | Alleen bij aanmaken instelbaar (1 t/m 1024 dagen) |
| `Test-ADServiceAccount` | Controleert of de lokale server het wachtwoord kan ophalen | N.v.t. | Draai op de doelserver na herstart of Kerberos-vernieuwing |

## Stappenplan

Controleer eerst op een domeincontroller of er al een KDS Root Key in het forest bestaat en bekijk bestaande gMSA-accounts.

```powershell safe
Import-Module ActiveDirectory
Get-KdsRootKey | Select-Object KeyId, EffectiveTime, CreationTime
Get-ADServiceAccount -Filter * -Properties ManagedPasswordIntervalInDays |
    Select-Object Name, SamAccountName, ManagedPasswordIntervalInDays, Enabled
```

Als `Get-KdsRootKey` geen uitvoer geeft, maak dan een KDS Root Key aan. Gebruik `-EffectiveImmediately` in productie zodat alle domeincontrollers 10 uur de tijd krijgen om te repliceren. Alleen in een labomgeving met een enkele domeincontroller gebruik je een tijdstip in het verleden.

```powershell change admin
# Productieomgeving: laat replicatie eerst voltooien (effectief na 10 uur)
Add-KdsRootKey -EffectiveImmediately

# Alleen voor test- of labomgeving: direct effectief
# Add-KdsRootKey -EffectiveTime ((Get-Date).AddHours(-10))
```

Maak een beveiligingsgroep voor de servers die de gMSA mogen gebruiken en maak daarna het gMSA-account aan met een aangepast wachtwoordinterval van 14 dagen.

```powershell change admin
New-ADGroup -Name "GG-SRV-IIS-gMSA" -GroupScope Global -GroupCategory Security -Path "OU=Groups,DC=contoso,DC=local"
Add-ADGroupMember -Identity "GG-SRV-IIS-gMSA" -Members "SRV-WEB01$", "SRV-WEB02$"

New-ADServiceAccount -Name "gmsa-iis-app" `
    -DNSHostName "gmsa-iis-app.contoso.local" `
    -PrincipalsAllowedToRetrieveManagedPassword "GG-SRV-IIS-gMSA" `
    -ManagedPasswordIntervalInDays 14 `
    -KerberosEncryptionType AES128, AES256
```

Voer op elke lidserver (`SRV-WEB01` en `SRV-WEB02`) na het vernieuwen van het Kerberos-ticket (via herstart of `klist -li 0x3e7 purge`) de installatie van de gMSA uit.

```powershell change admin
Install-WindowsFeature -Name RSAT-AD-PowerShell
Install-ADServiceAccount -Identity "gmsa-iis-app"
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont het controleren van de KDS Root Key en de gMSA-eigenschappen op domeincontroller `SRV-DC01.contoso.local`.

```text output
PS C:\> Get-KdsRootKey | Select-Object KeyId, EffectiveTime

KeyId                                EffectiveTime
-----                                -------------
7b4c2d19-6e11-4a83-9c24-0f82c1d4a912 9-12-2026 08:00:00

PS C:\> Get-ADServiceAccount -Identity "gmsa-iis-app" -Properties ManagedPasswordIntervalInDays, PrincipalsAllowedToRetrieveManagedPassword |
>> Select-Object Name, DNSHostName, ManagedPasswordIntervalInDays, PrincipalsAllowedToRetrieveManagedPassword

Name                                     : gmsa-iis-app
DNSHostName                              : gmsa-iis-app.contoso.local
ManagedPasswordIntervalInDays            : 14
PrincipalsAllowedToRetrieveManagedPassword : {CN=GG-SRV-IIS-gMSA,OU=Groups,DC=contoso,DC=local}
```

## Veelvoorkomende fouten

- **Foutmelding "Key does not exist" bij `New-ADServiceAccount`:** De KDS Root Key bestaat nog niet of de `EffectiveTime` ligt nog in de toekomst. Controleer met `Get-KdsRootKey` of de wachttijd van 10 uur is verstreken.
- **`Test-ADServiceAccount` geeft `False` na toevoegen aan de groep:** Een computeraccount krijgt nieuwe groepslidmaatschappen pas in zijn Kerberos-ticket na een herstart of na het leegmaken van het SYSTEM-ticket met `klist -li 0x3e7 purge`.
- **Wachtwoordinterval achteraf proberen te wijzigen:** Het attribuut `msDS-ManagedPasswordInterval` kan niet via `Set-ADServiceAccount` worden aangepast nadat het object is gemaakt. Maak een nieuw gMSA-account aan als een ander interval vereist is.
- **Vergeten van het `$`-teken bij serviceconfiguratie:** Wanneer je de gMSA koppelt aan een Windows-service of geplande taak, moet je altijd het dollarteken opgeven (`CONTOSO\gmsa-iis-app$`) en het wachtwoordveld leeg laten.

## Controle achteraf

Verifieer op zowel de domeincontroller als op een geautoriseerde lidserver dat de gMSA actief is, het juiste interval heeft en het wachtwoord succesvol kan worden opgehaald.

```powershell safe
# Op de domeincontroller
Get-ADServiceAccount -Identity "gmsa-iis-app" -Properties ManagedPasswordIntervalInDays, KerberosEncryptionType |
    Format-List Name, Enabled, ManagedPasswordIntervalInDays, KerberosEncryptionType

# Op de lidserver (bijv. SRV-WEB01)
Test-ADServiceAccount -Identity "gmsa-iis-app"
```

Controleer dat `Enabled` op `True` staat, `ManagedPasswordIntervalInDays` de ingestelde waarde (`14`) toont en `Test-ADServiceAccount` op de lidserver `True` retourneert.
---
id: wsrv-ad-dmsa-windows-server-2025
title: Delegated Managed Service Accounts (dMSA) in Windows Server 2025: concept en migratie
category: windows-server
subcategory: Active Directory
description: Begrijp hoe Delegated Managed Service Accounts (dMSA) in Windows Server 2025 werken en migreer bestaande legacy service-accounts veilig naar dMSA.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Kerberos]
tags: [dmsa, delegated managed service account, windows server 2025, gmsa, migratie, kerberos, service account, active directory, beveiliging]
wp: [P2-K1-W1, P2-K1-W2]
related: [wsrv-ad-gmsa-wachtwoord-interval-controleren, ad-gmsa-gebruik-beheren, windows-server-ad-kerberos-armoring-fast-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Delegated Managed Service Accounts (dMSA) zijn geintroduceerd in Windows Server 2025 als opvolger van zowel traditionele gebruikersaccounts voor services als gMSA's. Waar een gMSA nog steeds authenticatie vanaf elke geautoriseerde host toestaat zonder strikte machinebinding, bindt een dMSA de authenticatie cryptografisch aan specifieke computeraccounts via Active Directory. Hierdoor zijn gestolen service-account-credentials onbruikbaar op niet-geautoriseerde systemen.

Een belangrijk voordeel van dMSA is de ingebouwde migratiemodus voor bestaande legacy service-accounts. Via de cmdlet `Start-ADServiceAccountMigration` koppel je een oud service-account aan een nieuw dMSA-object: de KDC op Windows Server 2025 neemt de rechten en SID-historie van het oude account over in het Kerberos-ticket van de dMSA, zodat applicaties en ACL's blijven werken zonder dat je direct alle machtigingen hoeft om te zetten.

| Eigenschap | Legacy Service Account | gMSA | dMSA (Windows Server 2025) |
| --- | --- | --- | --- |
| Wachtwoordbeheer | Handmatig door beheerder | Automatisch via KDS | Automatisch via KDS |
| Authenticatie gebonden aan host | Nee | Alleen ophalen beperkt | Ja, afgedwongen door KDC |
| Ingebouwde migratie van legacy account | N.v.t. | Nee | Ja (`Start-ADServiceAccountMigration`) |
| Minimale DC-versie | Alle versies | Windows Server 2012 | Windows Server 2025 |

## Stappenplan

Controleer eerst of het Active Directory-schema is bijgewerkt naar Windows Server 2025, of er een Windows Server 2025 domeincontroller beschikbaar is en of er een actieve KDS Root Key bestaat.

```powershell safe
Import-Module ActiveDirectory
Get-ADDomainController -Filter * | Select-Object Name, OperatingSystem, Site
Get-KdsRootKey | Select-Object KeyId, EffectiveTime
Get-ADObject (Get-ADRootDSE).schemaNamingContext -Property objectVersion | Select-Object objectVersion
```

Zorg dat op de doelservers (Windows Server 2025) via Group Policy de instelling `Computer Configuration > Policies > Administrative Templates > System > Kerberos > Enable Delegated Managed Service Account logons` is ingeschakeld. Maak vervolgens het dMSA-account aan en koppel het computeraccount van de doelserver.

```powershell change admin
New-ADServiceAccount -Name "dmsa-sql-legacy" `
    -DNSHostName "dmsa-sql-legacy.contoso.local" `
    -CreateDelegatedServiceAccount `
    -PrincipalsAllowedToRetrieveManagedPassword "SRV-APP01$"
```

Start de migratie vanuit het bestaande gebruikersaccount (`svc-sql-oud`). Tijdens deze fase koppelt Active Directory het oude account aan de dMSA (`msDS-DelegatedMSAState = 1`), zodat je de service op `SRV-APP01` kunt overzetten naar `CONTOSO\dmsa-sql-legacy$` en kunt testen.

```powershell change admin
Start-ADServiceAccountMigration -Identity "dmsa-sql-legacy" -SupersededAccount "svc-sql-oud"
```

Wanneer de service op `SRV-APP01` stabiel draait onder de dMSA, rond je de migratie af. Hiermee wordt het oude gebruikersaccount uitgeschakeld (`msDS-DelegatedMSAState = 2`) en verlopen alle Kerberos-aanvragen exclusief via de dMSA.

```powershell change admin
Complete-ADServiceAccountMigration -Identity "dmsa-sql-legacy" -SupersededAccount "svc-sql-oud"
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont het opvragen van de migratiestatus van een dMSA op domeincontroller `SRV-DC01.contoso.local` (Windows Server 2025).

```text output
PS C:\> Get-ADServiceAccount -Identity "dmsa-sql-legacy" -Properties msDS-DelegatedMSAState, msDS-ManagedAccountPrecededByLink, PrincipalsAllowedToRetrieveManagedPassword |
>> Format-List Name, SamAccountName, msDS-DelegatedMSAState, msDS-ManagedAccountPrecededByLink, PrincipalsAllowedToRetrieveManagedPassword

Name                                     : dmsa-sql-legacy
SamAccountName                           : dmsa-sql-legacy$
msDS-DelegatedMSAState                   : 2
msDS-ManagedAccountPrecededByLink        : CN=svc-sql-oud,OU=ServiceAccounts,DC=contoso,DC=local
PrincipalsAllowedToRetrieveManagedPassword : {CN=SRV-APP01,OU=Servers,DC=contoso,DC=local}
```

## Veelvoorkomende fouten

- **Geen Windows Server 2025 DC bereikbaar:** Als een lidserver contact maakt met een oudere domeincontroller (2019/2022) die dMSA niet ondersteunt, mislukt de ticketuitgifte. Zorg dat de AD-site van de server een Windows Server 2025 DC bevat.
- **GPO voor dMSA-aanmelding niet actief op de lidserver:** Zonder de Kerberos-GPO "Enable Delegated Managed Service Account logons" weigert Windows Server 2025 het aanmelden van de service met het dMSA-account.
- **Te vroeg `Complete-ADServiceAccountMigration` uitvoeren:** Zodra je de migratie afrondt, wordt het oude account uitgeschakeld. Test eerst alle afhankelijkheden en gebruik bij problemen `Undo-ADServiceAccountMigration` om terug te vallen.
- **Vergeten van SPN-overdracht of applicatietests:** Hoewel de KDC rechten meeneemt uit het superseded account, vereisen sommige oudere applicaties dat de Service Principal Name (SPN) expliciet op de dMSA wordt geverifieerd.

## Controle achteraf

Controleer op de domeincontroller de uiteindelijke dMSA-status en verifieer dat het vervangen legacy account is uitgeschakeld.

```powershell safe
Get-ADServiceAccount -Identity "dmsa-sql-legacy" -Properties msDS-DelegatedMSAState, Enabled |
    Select-Object Name, Enabled, msDS-DelegatedMSAState

Get-ADUser -Identity "svc-sql-oud" | Select-Object Name, SamAccountName, Enabled
```

Controleer in de uitvoer dat `msDS-DelegatedMSAState` de waarde `2` (voltooid) heeft, dat `dmsa-sql-legacy` `Enabled = True` toont en dat `svc-sql-oud` op `Enabled = False` staat.
---
id: wsrv-ad-auth-policies-silos-configureren
title: Authentication Policies en Authentication Policy Silos configureren tegen credential theft
category: windows-server
subcategory: Active Directory
description: Beperk waar beheerdersaccounts zich mogen aanmelden en verkort Kerberos TGT-levensduren met Authentication Policies en Authentication Policy Silos.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Kerberos]
tags: [authentication policy, authentication policy silo, credential theft, kerberos, fast, armoring, tier 0, active directory, beveiliging]
wp: [P2-K1-W2, P2-K2-W2]
related: [windows-server-ad-kerberos-armoring-fast-concept, windows-server-ad-protected-users-kerberos-effect, wsrv-ad-privileged-access-tiering-model]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aanvallers gebruiken technieken zoals Pass-the-Hash en Pass-the-Ticket om gestolen beheerderscredentials vanaf een gecompromitteerd werkstation te hergebruiken op andere servers. Met Authentication Policies en Authentication Policy Silos in Active Directory leg je op KDC-niveau vast vanaf welke specifieke computers een hooggeprivilegieerd account een Kerberos-ticket mag aanvragen en hoe lang dat Ticket Granting Ticket (TGT) geldig blijft.

Een Authentication Policy bevat de regels (zoals een korte TGT-levensduur van 240 minuten en toegestane apparaten), terwijl een Authentication Policy Silo de container is die gebruikers, computers en service-accounts aan elkaar koppelt. Voor het afdwingen van deze silo's moet het domein minimaal op Domain Functional Level Windows Server 2012 R2 draaien en moet Kerberos Armoring (FAST) met Claims zijn ingeschakeld op domeincontrollers en betrokken clients.

| Onderdeel | Cmdlet | Functie |
| --- | --- | --- |
| Authentication Policy | `New-ADAuthenticationPolicy` | Definieert TGT-levensduur en toegestane bronapparaten |
| Authentication Policy Silo | `New-ADAuthenticationPolicySilo` | Koppelt gebruikers, computers en beleid in een logische grens |
| Toegang verlenen | `Grant-ADAuthenticationPolicySiloAccess` | Voegt een gebruiker of computer toe aan de toegestane leden van een silo |
| Silo toewijzen | `Set-ADAccountAuthenticationPolicySilo` | Bindt een account daadwerkelijk aan de silo zodat het beleid geldt |

## Stappenplan

Controleer eerst het Domain Functional Level en bekijk of er al Authentication Policies of Silos aanwezig zijn in het domein.

```powershell safe
Import-Module ActiveDirectory
Get-ADDomain | Select-Object DNSRoot, DomainMode
Get-ADAuthenticationPolicy -Filter * | Select-Object Name, Enforce, UserTGTLifetimeMins
Get-ADAuthenticationPolicySilo -Filter * | Select-Object Name, Enforce
```

Maak een nieuwe Authentication Policy aan voor Tier 0-beheerders. Start eerst zonder `-Enforce` (auditmodus) zodat je via Event ID's in het `AuthenticationPolicyFailures-DomainController`-logboek kunt testen zonder jezelf buiten te sluiten. De SDDL-voorwaarde in `-UserAllowedToAuthenticateFrom` dwingt af dat de gebruiker alleen mag aanmelden vanaf computers in de silo `Silo-Tier0`.

```powershell change admin
New-ADAuthenticationPolicy -Name "AuthPol-Tier0" `
    -Description "Beperkt Tier 0 beheerders tot PAW en DC" `
    -UserTGTLifetimeMins 240 `
    -UserAllowedToAuthenticateFrom "O:SYG:SYD:(XA;OICI;CR;;;WD;(@USER.ad://ext/AuthenticationSilo == `"Silo-Tier0`"))"

New-ADAuthenticationPolicySilo -Name "Silo-Tier0" `
    -Description "Authentication Silo voor Tier 0 beheer" `
    -UserAuthenticationPolicy "AuthPol-Tier0" `
    -ComputerAuthenticationPolicy "AuthPol-Tier0" `
    -ServiceAuthenticationPolicy "AuthPol-Tier0"
```

Geef de betreffende beheerdersaccounts en Privileged Access Workstations (of domeincontrollers) toegang tot de silo en wijs de silo vervolgens aan de accounts toe.

```powershell change admin
Grant-ADAuthenticationPolicySiloAccess -Identity "Silo-Tier0" -Account "adm.jansen"
Grant-ADAuthenticationPolicySiloAccess -Identity "Silo-Tier0" -Account "SRV-DC01$"
Grant-ADAuthenticationPolicySiloAccess -Identity "Silo-Tier0" -Account "PAW-01$"

Set-ADAccountAuthenticationPolicySilo -Identity "adm.jansen" -AuthenticationPolicySilo "Silo-Tier0"
Set-ADAccountAuthenticationPolicySilo -Identity "SRV-DC01$" -AuthenticationPolicySilo "Silo-Tier0"
Set-ADAccountAuthenticationPolicySilo -Identity "PAW-01$" -AuthenticationPolicySilo "Silo-Tier0"
```

Nadat je in auditmodus hebt geverifieerd dat legitieme aanmeldingen vanaf `PAW-01` naar `SRV-DC01` slagen, schakel je handhaving (`-Enforce`) in op zowel het beleid als de silo.

```powershell change admin
Set-ADAuthenticationPolicy -Identity "AuthPol-Tier0" -Enforce $true
Set-ADAuthenticationPolicySilo -Identity "Silo-Tier0" -Enforce $true
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont de geconfigureerde Authentication Policy Silo op `SRV-DC01.contoso.local`.

```text output
PS C:\> Get-ADAuthenticationPolicySilo -Identity "Silo-Tier0" |
>> Format-List Name, Enforce, UserAuthenticationPolicy, ComputerAuthenticationPolicy, Members

Name                         : Silo-Tier0
Enforce                      : True
UserAuthenticationPolicy     : CN=AuthPol-Tier0,CN=AuthN Policies,CN=AuthN Policy Configuration,CN=Services,CN=Configuration,DC=contoso,DC=local
ComputerAuthenticationPolicy : CN=AuthPol-Tier0,CN=AuthN Policies,CN=AuthN Policy Configuration,CN=Services,CN=Configuration,DC=contoso,DC=local
Members                      : {CN=adm.jansen,OU=Tier0-Admins,DC=contoso,DC=local,
                                CN=SRV-DC01,OU=Domain Controllers,DC=contoso,DC=local,
                                CN=PAW-01,OU=Tier0-PAW,DC=contoso,DC=local}
```

## Veelvoorkomende fouten

- **Kerberos Armoring (FAST) niet ingeschakeld:** Zonder de GPO "KDC support for claims, compound authentication and Kerberos armoring" op de DC's en "Kerberos client support for claims, compound authentication and Kerberos armoring" op de clients worden apparaatclaims niet meegestuurd en faalt de silocontrole.
- **Direct `-Enforce $true` zonder auditfase:** Een typfout in de SDDL-regel of een vergeten computeraccount kan ervoor zorgen dat een beheerder zich nergens meer kan aanmelden. Test altijd eerst in auditmodus en houd een noodaccount (break-glass) buiten de silo.
- **Alleen `Grant-ADAuthenticationPolicySiloAccess` uitvoeren:** Alleen toegang verlenen maakt het account nog niet actief lid van de silo. Je moet altijd ook `Set-ADAccountAuthenticationPolicySilo` uitvoeren.
- **NTLM blijft mogelijk buiten Kerberos:** Authentication Policies werken op Kerberos. Combineer silo's daarom altijd met lidmaatschap van de groep `Protected Users` zodat NTLM-authenticatie voor die accounts volledig wordt geblokkeerd.

## Controle achteraf

Controleer de status van het beleid, de silo-koppeling op het gebruikersaccount en eventuele geweigerde aanmeldingen in het Windows-gebeurtenislogboek.

```powershell safe
Get-ADUser -Identity "adm.jansen" -Properties AuthenticationPolicy, AuthenticationPolicySilo |
    Select-Object SamAccountName, AuthenticationPolicySilo

Get-WinEvent -LogName "Microsoft-Windows-Authentication/AuthenticationPolicyFailures-DomainController" -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Controleer dat `AuthenticationPolicySilo` verwijst naar `Silo-Tier0` en dat het gebeurtenislogboek geen onverwachte weigeringen toont voor legitieme beheersessies vanaf `PAW-01`.
---
id: wsrv-ad-ldap-signing-channel-binding
title: LDAP Signing en LDAP Channel Binding afdwingen op domeincontrollers
category: windows-server
subcategory: Active Directory
description: Bescherm Active Directory tegen Man-in-the-Middle- en LDAP-relay-aanvallen door LDAP Signing en LDAP Channel Binding gecontroleerd af te dwingen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, Group Policy, LDAP]
tags: [ldap signing, ldap channel binding, event 2889, event 3039, domeincontroller, hardening, relay attack, active directory, gpo]
wp: [B1-K2-W2, P2-K2-W2]
related: [wsrv-ad-ldaps-certificaat-testen, ad-gezondheidscheck-procedure, kerberos-ntlm-authenticatie-klist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onbeveiligde LDAP-verbindingen op poort 389 zonder integriteitscontrole (signing) en LDAPS-verbindingen zonder Channel Binding Tokens (CBT) zijn kwetsbaar voor Man-in-the-Middle- en NTLM-relay-aanvallen. Een aanvaller kan daarbij een onderschepte authenticatie doorsturen naar een domeincontroller en bijvoorbeeld rechten in Active Directory aanpassen.

Door LDAP Signing (`LDAPServerIntegrity`) en LDAP Channel Binding (`LdapEnforceChannelBinding`) af te dwingen op alle domeincontrollers, weigert Active Directory ongetekende simple binds en LDAPS-verbindingen zonder geldig channel binding token. Omdat oudere netwerkapparaten, printers of Linux-applicaties soms nog onbeveiligde LDAP-binds gebruiken, schakel je eerst uitgebreide diagnostische logging in voordat je handhaving via de Default Domain Controllers Policy activeert.

| Registerwaarde (`NTDS\Parameters`) | Waarde | Betekenis | Aanbevolen fase |
| --- | --- | --- | --- |
| `LDAPServerIntegrity` | `1` | Geen verplichting (standaard) | Auditfase |
| `LDAPServerIntegrity` | `2` | Require signing (verplicht) | Productie-hardening |
| `LdapEnforceChannelBinding` | `0` | Uitgeschakeld | Niet aanbevolen |
| `LdapEnforceChannelBinding` | `1` | Afdwingen wanneer client ondersteunt | Overgangsfase |
| `LdapEnforceChannelBinding` | `2` | Altijd verplicht | Productie-hardening |

## Stappenplan

Controleer eerst op de domeincontroller de huidige waarden voor LDAP Signing, Channel Binding en de diagnostische logging voor LDAP-interfacegebeurtenissen.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters" `
    -Name "LDAPServerIntegrity", "LdapEnforceChannelBinding" -ErrorAction SilentlyContinue

Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Diagnostics" `
    -Name "16 LDAP Interface Events" -ErrorAction SilentlyContinue
```

Zet tijdens de inventarisatiefase de diagnostische logging `16 LDAP Interface Events` op niveau `2`. Hierdoor logt de domeincontroller voor elke ongetekende LDAP-bind Event ID `2889` (inclusief IP-adres en gebruikersnaam van de client) en bij Channel Binding-problemen Event ID `3039`.

```powershell change admin
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Diagnostics" `
    -Name "16 LDAP Interface Events" -Value 2 -Type DWord
```

Analyseer na enkele dagen het `Directory Service`-logboek op alle domeincontrollers om alle clients te vinden die nog onbeveiligde LDAP-binds uitvoeren.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName = 'Directory Service'
    Id      = 2887, 2889, 3039, 3040
} -MaxEvents 25 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message | Format-List
```

Zodra alle clients zijn omgezet naar LDAPS of getekende SASL/Kerberos-binds, dwing je beide instellingen af op alle domeincontrollers via de Default Domain Controllers Policy (`Computer Configuration > Policies > Windows Settings > Security Settings > Local Policies > Security Options`):
- `Domain controller: LDAP server signing requirements` = `Require signing`
- `Domain controller: LDAP server channel binding token requirements` = `Always`

Voor een directe test op een enkele test-DC kun je de registerwaarden ook via PowerShell instellen (de wijziging werkt direct zonder herstart, maar een GPO overschrijft handmatige waarden bij de volgende beleidsvernieuwing).

```powershell change admin
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters" `
    -Name "LDAPServerIntegrity" -Value 2 -Type DWord
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters" `
    -Name "LdapEnforceChannelBinding" -Value 2 -Type DWord
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont Event ID `2889` in het `Directory Service`-logboek op `SRV-DC01.contoso.local` tijdens de inventarisatiefase.

```text output
TimeCreated : 9-12-2026 14:22:10
Id          : 2889
Message     : The following client performed a SASL (Negotiate/Kerberos/NTLM/Digest) LDAP bind without
              requesting signing (integrity verification), or performed a simple bind over a clear text
              (non-SSL/TLS) LDAP connection.

              Client IP address:
              10.20.30.45:51422
              Identity the client attempted to authenticate as:
              CONTOSO\svc-scanner
              Binding Type:
              1
```

## Veelvoorkomende fouten

- **Uitval van printers, firewalls of Linux-servers:** Apparaten die een simple bind over poort 389 uitvoeren, kunnen na het inschakelen van `LDAPServerIntegrity = 2` niet meer inloggen. Configureer deze apparaten eerst voor LDAPS op poort 636.
- **Event ID 2889 niet zichtbaar in het logboek:** Zonder `16 LDAP Interface Events = 2` logt Windows elke 24 uur alleen de samenvatting (Event ID `2887`) met het totaal aantal onveilige binds, zonder IP-adressen.
- **Vergeten van diagnostische logging terug te zetten:** Zet `16 LDAP Interface Events` na de migratie weer op `0` om onnodige vulling van het `Directory Service`-logboek op drukke domeincontrollers te voorkomen.
- **Channel Binding op `2` terwijl LDAPS-clients geen CBT ondersteunen:** Sommige oudere niet-Windows LDAP-clients sturen geen Channel Binding Token mee binnen TLS. Gebruik tijdelijk waarde `1` (`When supported`) terwijl je die clients bijwerkt.

## Controle achteraf

Verifieer dat de juiste waarden actief zijn op de domeincontroller en dat er geen nieuwe foutmeldingen (Event ID `2888` of `3039`) optreden na het afdwingen.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters" `
    -Name "LDAPServerIntegrity", "LdapEnforceChannelBinding" |
    Select-Object LDAPServerIntegrity, LdapEnforceChannelBinding

Get-WinEvent -FilterHashtable @{
    LogName   = 'Directory Service'
    Id        = 2888, 2889, 3039
    StartTime = (Get-Date).AddHours(-1)
} -ErrorAction SilentlyContinue | Measure-Object | Select-Object Count
```

Controleer dat zowel `LDAPServerIntegrity` als `LdapEnforceChannelBinding` op `2` staan en dat het aantal nieuwe weigeringen in het afgelopen uur `0` is.
---
id: wsrv-ad-ldaps-certificaat-testen
title: LDAPS (poort 636) configureren en certificaatbinding testen op domeincontrollers
category: windows-server
subcategory: Active Directory
description: Configureer een geldig servercertificaat voor LDAPS op poort 636 en test de TLS-handshake en certificaatketen op domeincontrollers.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, AD CS, TLS]
tags: [ldaps, poort 636, certificaat, tls, ad cs, domeincontroller, sslstream, active directory, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [wsrv-ad-ldap-signing-channel-binding, adcs-enterprise-ca-concept-installatie, ad-gezondheidscheck-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

LDAP over SSL/TLS (LDAPS) versleutelt het volledige LDAP-verkeer op TCP-poort 636 (en poort 3269 voor de Global Catalog). Active Directory activeert LDAPS automatisch zodra de domeincontroller beschikt over een geldig X.509-certificaat dat voldoet aan de Microsoft-vereisten. Er is dus geen aparte rol of schakelaar nodig: een juiste certificaatconfiguratie is voldoende.

Een domeincontroller selecteert bij het opstarten van de NTDS-service automatisch een certificaat uit de persoonlijke certificaatopslag van de lokale computer (`Cert:\LocalMachine\My`) of specifiek uit de service-opslag `NTDS\Personal`. Wanneer meerdere geschikte certificaten aanwezig zijn, kiest Windows degene met de verste vervaldatum, tenzij een specifiek certificaat in `NTDS\Personal` staat.

| Certificaatvereiste | Verplichte waarde | Controlepunt |
| --- | --- | --- |
| Enhanced Key Usage (EKU) | Server Authentication (`1.3.6.1.5.5.7.3.1`) | Moet aanwezig zijn in extensies |
| Subject Alternative Name (SAN) | FQDN van de DC (bijv. `SRV-DC01.contoso.local`) | Exacte overeenkomst met DNS-naam |
| Private Key | Aanwezig (`HasPrivateKey = True`) en toegankelijk voor `SYSTEM` | Controleer sleutelmachtigingen |
| Vertrouwensketen | Uitgegeven door een vertrouwde (Enterprise) CA | Geen verlopen of ingetrokken keten |

## Stappenplan

Controleer eerst welke certificaten op de domeincontroller aanwezig zijn in `Cert:\LocalMachine\My` en of ze geschikt zijn voor Server Authentication.

```powershell safe
Get-ChildItem -Path Cert:\LocalMachine\My | Where-Object {
    $_.HasPrivateKey -and ($_.EnhancedKeyUsageList.ObjectId -contains "1.3.6.1.5.5.7.3.1")
} | Select-Object Subject, Thumbprint, NotAfter, @{Name='SAN';Expression={($_.Extensions | Where-Object {$_.Oid.FriendlyName -eq 'Subject Alternative Name'}).Format($false)}}
```

Als er een Enterprise CA (AD CS) in het domein aanwezig is, forceer dan auto-enrollment op de domeincontroller zodat deze automatisch een certificaat aanvraagt op basis van het sjabloon `Kerberos Authentication` of `Domain Controller Authentication`.

```cmd admin
certutil -pulse
```

Controleer of TCP-poort 636 bereikbaar is en voer vervolgens een daadwerkelijke TLS-handshake uit met PowerShell (`SslStream`) om te zien welk certificaat de domeincontroller aanbiedt en welk TLS-protocol wordt onderhandeld.

```powershell safe
$dc = "SRV-DC01.contoso.local"
Test-NetConnection -ComputerName $dc -Port 636

$tcp = New-Object System.Net.Sockets.TcpClient($dc, 636)
$ssl = New-Object System.Net.Security.SslStream($tcp.GetStream(), $false)
$ssl.AuthenticateAsClient($dc)
$cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($ssl.RemoteCertificate)

[PSCustomObject]@{
    Server      = $dc
    SslProtocol = $ssl.SslProtocol
    Subject     = $cert.Subject
    Issuer      = $cert.Issuer
    Thumbprint  = $cert.Thumbprint
    NotAfter    = $cert.NotAfter
}

$ssl.Close()
$tcp.Close()
```

Wil je de volledige LDAP-bind over LDAPS interactief testen, gebruik dan het ingebouwde hulpprogramma `ldp.exe` (via `Connection > Connect`, vul de FQDN van de DC in, poort `636` en vink `SSL` aan).

## Voorbeeld

Onderstaande voorbeelduitvoer toont een geslaagde LDAPS-verbinding en TLS-inspectie tegen `SRV-DC01.contoso.local`.

```text output
ComputerName     : SRV-DC01.contoso.local
RemoteAddress    : 10.10.0.10
RemotePort       : 636
TcpTestSucceeded : True

Server      : SRV-DC01.contoso.local
SslProtocol : Tls13
Subject     : CN=SRV-DC01.contoso.local
Issuer      : CN=contoso-SRV-CA01-CA, DC=contoso, DC=local
Thumbprint  : 9F4A1E2C8B7D0155E44C3210AB99F8E12D44C10A
NotAfter    : 9-12-2027 12:15:00
```

## Veelvoorkomende fouten

- **Verkeerde certificaatkeuze bij meerdere certificaten:** Als er zowel een oud zelfondertekend certificaat als een Enterprise CA-certificaat in `LocalMachine\My` staat, kan de DC het verkeerde certificaat kiezen. Verwijder overbodige certificaten of plaats het gewenste certificaat expliciet in de store `NTDS\Personal`.
- **Verbinding op IP-adres of korte hostnaam faalt:** TLS-validatie controleert de aangesproken naam tegen de SAN in het certificaat. Verbind altijd met de volledige FQDN (`SRV-DC01.contoso.local`) en niet met `10.10.0.10` of `SRV-DC01`.
- **Event ID 1220 of 36870 in het logboek:** Dit duidt op een ontbrekend geldig LDAPS-certificaat of een fout in de private key. Controleer met `certutil -verify` of de keten en CRL-bereikbaarheid in orde zijn.
- **Firewall blokkeert poort 636 of 3269:** Zorg dat zowel Windows Defender Firewall (regel `Active Directory Domain Controller - LDAP over SSL`) als eventuele netwerkfirewalls TCP 636 toestaan.

## Controle achteraf

Controleer in het `Directory Service`- en `System`-logboek of de domeincontroller geen LDAPS- of Schannel-fouten meldt en verifieer de certificaatketen.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName   = 'Directory Service'
    Id        = 1220, 1221
    StartTime = (Get-Date).AddHours(-24)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, Message

Get-NetTCPConnection -LocalPort 636, 3269 -State Listen | Select-Object LocalAddress, LocalPort, State
```

Controleer dat poort `636` (en op Global Catalog-servers ook `3269`) in status `Listen` staat en dat Event ID `1220` (geen geldig certificaat gevonden) niet voorkomt.
---
id: wsrv-ad-rid-pool-beheer-uitputting
title: Active Directory RID-pool controleren, uitputting voorkomen en ongeldige RID-allocaties diagnosticeren
category: windows-server
subcategory: Active Directory
description: Controleer de resterende Active Directory RID-pool, spoor abnormaal RID-verbruik op en voorkom uitputting van het globale RID-bereik.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, FSMO]
tags: [rid pool, rid master, fsmo, dcdiag, uitputting, active directory, sid, troubleshooting, event 16645]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-fsmo-rollen-netdom-ntdsutil, ad-replicatie-repadmin-dcdiag, ad-gezondheidscheck-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elk beveiligingsobject in Active Directory (gebruikers, groepen en computers) krijgt een unieke Security Identifier (SID) die bestaat uit de domein-SID plus een Relative Identifier (RID). De RID Master (een van de vijf FSMO-rollen) deelt blokken van standaard 500 RID's uit aan elke schrijfbare domeincontroller uit een wereldwijd bereik van ongeveer 1 miljard RID's (standaard 30-bits, uitbreidbaar naar 31-bits in nieuwere versies).

Wanneer de globale RID-pool uitgeput raakt — bijvoorbeeld door een foutief script dat continu objecten aanmaakt en verwijdert, een foutief verhoogde `RID Block Size` of herhaalde niet-ondersteunde VM-snapshots — kunnen er geen nieuwe gebruikers of computers meer worden aangemaakt. Door tijdig de RID-poolstatus en RID-allocaties per domeincontroller te monitoren voorkom je een onomkeerbare storing in het domein.

| Attribuut of waarde | Locatie | Betekenis |
| --- | --- | --- |
| `rIDAvailablePool` | `CN=RID Manager$,CN=System,DC=...` | 64-bits getal met onderste 32 bits = volgende vrije RID, bovenste 32 bits = bovengrens |
| `rIDAllocationPool` | `CN=RID Set,CN=<DC>,OU=Domain Controllers,...` | Huidige RID-blok dat aan de domeincontroller is toegewezen |
| `rIDNextRID` | `CN=RID Set` van de DC | Laatst uitgegeven RID door deze domeincontroller |
| `RID Block Size` | `HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\RID Values` | Aantal RID's per aanvraag (standaard 500; niet onnodig verhogen) |

## Stappenplan

Controleer eerst welke domeincontroller de RID Master-rol bezit en voer de ingebouwde RID Manager-test van `dcdiag` uit.

```cmd safe
netdom query fsmo
dcdiag /test:ridmanager /v
```

Lees met PowerShell het attribuut `rIDAvailablePool` uit en bereken direct hoeveel RID's er al zijn uitgegeven en hoeveel procent van de globale pool nog beschikbaar is.

```powershell safe
Import-Module ActiveDirectory
$domainDN = (Get-ADDomain).DistinguishedName
$ridManager = Get-ADObject -Identity "CN=RID Manager$,CN=System,$domainDN" -Properties rIDAvailablePool
$pool = $ridManager.rIDAvailablePool

$maxRID = [int32]($pool -shr 32)
$nextFreeRID = [int32]($pool -band 0xFFFFFFFF)
$remaining = $maxRID - $nextFreeRID
$pctUsed = [math]::Round(($nextFreeRID / $maxRID) * 100, 4)

[PSCustomObject]@{
    NextFreeRID     = $nextFreeRID
    MaxRID          = $maxRID
    RemainingRIDs   = $remaining
    PercentUsed     = "$pctUsed %"
}
```

Controleer vervolgens op alle domeincontrollers of er afwijkende `RID Block Size`-registerwaarden zijn ingesteld en bekijk de RID-gerelateerde waarschuwingen in het `Directory Service`- en `System`-logboek (Event ID's `16645`, `16650` en `16656`).

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\RID Values" `
    -Name "RID Block Size" -ErrorAction SilentlyContinue

Get-WinEvent -FilterHashtable @{
    LogName = 'System'
    Id      = 16645, 16646, 16647, 16650, 16656
} -MaxEvents 20 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Als een domeincontroller een foutieve `RID Block Size` heeft (bijvoorbeeld handmatig verhoogd naar 100.000), verwijder of verlaag deze registerwaarde dan direct zodat bij de volgende RID-aanvraag weer het standaardblok van 500 wordt gebruikt.

```powershell change admin
Remove-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\RID Values" `
    -Name "RID Block Size" -ErrorAction SilentlyContinue
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont de uitvoer van `dcdiag /test:ridmanager /v` en het PowerShell-overzicht op `SRV-DC01.contoso.local`.

```text output
Starting test: RidManager
   * Available RID Pool for the Domain is 3602 to 1073741823
   * SRV-DC01.contoso.local is the RID Master
   * DsBind with RID Master was successful
   * rIDAllocationPool is 3102 to 3601
   * rIDPreviousAllocationPool is 2602 to 3101
   * rIDNextRID: 3245
   ......................... SRV-DC01 passed test RidManager

NextFreeRID   : 3602
MaxRID        : 1073741823
RemainingRIDs : 1073738221
PercentUsed   : 0.0003 %
```

## Veelvoorkomende fouten

- **RID Master langdurig offline of onbereikbaar:** Zodra een domeincontroller 50% van zijn lokale blok van 500 RID's heeft verbruikt, vraagt hij een nieuw blok aan bij de RID Master. Bij onbereikbaarheid verschijnt Event ID `16650` en kunnen er uiteindelijk geen objecten meer op die DC worden gemaakt.
- **Ongecontroleerde automatisering of IAM-scripts:** Een defect provisioning-script dat elke minuut testaccounts aanmaakt en verwijdert, kan miljoenen RID's verbruiken omdat verwijderde RID's nooit worden hergebruikt.
- **Onveilige herstelacties met VM-snapshots:** Het terugzetten van een oude VM-snapshot op een domeincontroller zonder ondersteuning voor `VM-GenerationID` veroorzaakt een USN-rollback en ongeldige RID-allocaties, waardoor Active Directory de RID-pool kan ongeldig verklaren.
- **Vergeten van de 80%-waarschuwing (Event ID 16645):** Negeer waarschuwingen over RID-verbruik niet; onderzoek direct met `Get-ADObject` welke processen of DC's grote aantallen objecten aanmaken.

## Controle achteraf

Voer `dcdiag /test:ridmanager` opnieuw uit op elke domeincontroller en controleer de `rIDNextRID`-waarde per DC om te verifiëren dat het verbruik stabiel is.

```powershell safe
Get-ADDomainController -Filter * | ForEach-Object {
    $ridSetDN = "CN=RID Set,$($_.ComputerObjectDN)"
    $ridSet = Get-ADObject -Identity $ridSetDN -Properties rIDNextRID, rIDAllocationPool -ErrorAction SilentlyContinue
    [PSCustomObject]@{
        DC         = $_.HostName
        NextRID    = $ridSet.rIDNextRID
        PoolLow    = [int32]($ridSet.rIDAllocationPool -band 0xFFFFFFFF)
        PoolHigh   = [int32]($ridSet.rIDAllocationPool -shr 32)
    }
}
```

Controleer dat elke DC een geldige `PoolLow`/`PoolHigh`-reeks van 500 RID's heeft en dat `NextRID` netjes binnen dat bereik valt zonder onverklaarbare sprongen.
---
id: wsrv-ad-universal-group-membership-caching
title: Universal Group Membership Caching (UGMC) inschakelen voor nevenvestigingen zonder Global Catalog
category: windows-server
subcategory: Active Directory
description: Schakel Universal Group Membership Caching (UGMC) in op Active Directory-sites zodat nevenvestigingen zonder Global Catalog snel en betrouwbaar kunnen aanmelden.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory]
tags: [ugmc, universal group membership caching, global catalog, active directory sites, nevenvestiging, wan, aanmelden, powershell]
wp: [B1-K2-W1, B1-K2-W2]
related: [ad-global-catalog-beheer, ad-sites-and-services-subnetten, ad-replicatie-repadmin-dcdiag]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een multi-domain Active Directory-forest moet een domeincontroller bij elke gebruikersaanmelding een Global Catalog (GC) raadplegen om het lidmaatschap van Universal Groups te bepalen. Wanneer een nevenvestiging wel een eigen lokale domeincontroller heeft, maar om bandbreedte- of opslagredenen geen Global Catalog draait, moet elke aanmelding over de WAN-verbinding naar het hoofdkantoor. Valt die WAN-lijn weg, dan kunnen gebruikers op de nevenvestiging niet meer inloggen.

Universal Group Membership Caching (UGMC) lost dit op door de lokale domeincontroller in de nevenvestiging het Universal Group-lidmaatschap van aanmeldende gebruikers lokaal te laten cachen. Standaard ververst de domeincontroller deze cache elke 8 uur bij een Global Catalog in de ingestelde refresh-site, waardoor aanmeldingen razendsnel blijven en zelfs bij een tijdelijke WAN-storing gewoon doorgaan.

| Scenario in nevenvestiging | Aanbevolen oplossing | Replicatieverkeer over WAN | Aanmelding bij WAN-uitval |
| --- | --- | --- | --- |
| Multi-domain forest, lage WAN-bandbreedte | UGMC inschakelen op de site | Zeer laag (alleen cache-verversing) | Blijft werken voor gecachete gebruikers |
| Multi-domain forest, voldoende bandbreedte en schijfruimte | Lokale Global Catalog plaatsen | Hoger (partial attribute set van hele forest) | Werkt altijd voor alle gebruikers |
| Single-domain forest | Alle DC's Global Catalog maken | Geen extra replicatieverkeer | Werkt altijd |

## Stappenplan

Controleer eerst alle Active Directory-sites, welke domeincontrollers een Global Catalog zijn en op welke sites UGMC momenteel al is ingeschakeld.

```powershell safe
Import-Module ActiveDirectory
Get-ADDomainController -Filter * | Select-Object Name, Site, IsGlobalCatalog | Sort-Object Site
Get-ADReplicationSite -Filter * |
    Select-Object Name, UniversalGroupCachingEnabled, UniversalGroupCachingRefreshSite
```

Schakel UGMC in op de gewenste nevenvestiging (bijvoorbeeld `Site-Rotterdam`) en wijs de site van het hoofdkantoor (`Site-Amsterdam`) aan als refresh-site waar een Global Catalog staat.

```powershell change admin
Set-ADReplicationSite -Identity "Site-Rotterdam" `
    -UniversalGroupCachingEnabled $true `
    -UniversalGroupCachingRefreshSite "Site-Amsterdam"
```

Controleer eventueel ook op de onderliggende `NTDS Site Settings` in de configuratiepartitie of het bitmask-attribuut `options` nu vlag `32` (`0x20`, NTDSSETTINGS_OPT_IS_GROUP_CACHING_ENABLED) bevat.

```powershell safe
$configNC = (Get-ADRootDSE).configurationNamingContext
Get-ADObject -Identity "CN=NTDS Site Settings,CN=Site-Rotterdam,CN=Sites,$configNC" `
    -Properties options, msDS-Preferred-GC-Site |
    Select-Object Name, options, msDS-Preferred-GC-Site
```

Wil je de standaard verversingstijd (480 minuten = 8 uur) of de levensduur van gecachete vermeldingen (standaard 7 dagen) aanpassen voor een specifieke DC, dan kan dat via het register onder `HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters` met de DWORD-waarden `Cached Membership Refresh Interval` en `Cached Membership Site Refresh Limit`. In de meeste omgevingen is de standaardwaarde van 8 uur optimaal.

## Voorbeeld

Onderstaande voorbeelduitvoer toont het resultaat na het inschakelen van UGMC voor `Site-Rotterdam` met `Site-Amsterdam` als refresh-site op `SRV-DC01.contoso.local`.

```text output
PS C:\> Get-ADReplicationSite -Identity "Site-Rotterdam" |
>> Format-List Name, UniversalGroupCachingEnabled, UniversalGroupCachingRefreshSite

Name                             : Site-Rotterdam
UniversalGroupCachingEnabled     : True
UniversalGroupCachingRefreshSite : CN=Site-Amsterdam,CN=Sites,CN=Configuration,DC=contoso,DC=local

PS C:\> Get-ADObject -Identity "CN=NTDS Site Settings,CN=Site-Rotterdam,CN=Sites,CN=Configuration,DC=contoso,DC=local" -Properties options |
>> Select-Object Name, options

Name               options
----               -------
NTDS Site Settings      32
```

## Veelvoorkomende fouten

- **UGMC inschakelen in een site die al een Global Catalog bevat:** Hoewel Active Directory dit toestaat, heeft UGMC geen nut als er lokaal een GC staat; lokale GC's gebruiken hun eigen database direct.
- **Refresh-site bevat zelf geen Global Catalog:** Als je een `UniversalGroupCachingRefreshSite` instelt zonder actieve Global Catalog, mislukt het verversen van de cache en zie je foutmeldingen in het `Directory Service`-logboek.
- **Vertraagde verwerking van gewijzigde Universal Group-rechten:** Omdat de cache standaard elke 8 uur ververst, kan het na het toevoegen of verwijderen van een gebruiker uit een Universal Group enige tijd duren voordat de wijziging op de nevenvestiging actief is.
- **Eerste aanmelding van een nieuwe gebruiker tijdens WAN-uitval:** UGMC kan alleen lidmaatschappen uit de cache gebruiken als de gebruiker zich eerder al eens in die site heeft aangemeld terwijl de WAN-verbinding actief was.

## Controle achteraf

Verifieer dat de site-instellingen correct zijn gerepliceerd naar de domeincontroller in de nevenvestiging en controleer of de site-koppelingen gezond zijn.

```powershell safe
Get-ADReplicationSite -Identity "Site-Rotterdam" -Server "SRV-DC-RTM01.contoso.local" |
    Select-Object Name, UniversalGroupCachingEnabled, UniversalGroupCachingRefreshSite

Get-ADReplicationSiteLink -Filter * | Select-Object Name, SitesIncluded, Cost, ReplicationFrequencyInMinutes
```

Controleer op de lokale DC (`SRV-DC-RTM01`) dat `UniversalGroupCachingEnabled` op `True` staat en dat `UniversalGroupCachingRefreshSite` naar de juiste site met een Global Catalog wijst.
---
id: wsrv-ad-strict-replication-consistency
title: Strict Replication Consistency inschakelen en lingering objects met repadmin verwijderen
category: windows-server
subcategory: Active Directory
description: Voorkom dat verwijderde Active Directory-objecten terugkeren als lingering objects door Strict Replication Consistency in te schakelen en opschoning uit te voeren met repadmin.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, repadmin]
tags: [strict replication consistency, lingering objects, repadmin, tombstone lifetime, event 1988, active directory, replicatie, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-tombstone-lingering-objects, ad-replicatie-repadmin-dcdiag, ad-gezondheidscheck-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een domeincontroller langer offline is geweest dan de Tombstone Lifetime (standaard 180 dagen) en daarna weer online komt, bezit deze mogelijk nog Active Directory-objecten die op alle andere domeincontrollers al permanent zijn verwijderd. Zulke achtergebleven objecten heten lingering objects. Zonder bescherming kan de verouderde domeincontroller deze verwijderde gebruikers of groepen opnieuw verspreiden door het hele forest.

Strict Replication Consistency voorkomt dit door inkomende replicatie direct te blokkeren zodra een domeincontroller een update voor een onbekend (lingering) object ontvangt (Event ID `1988`). Op nieuw ingerichte Windows Server-forests staat deze beveiliging standaard aan, maar in geupgrade omgevingen ontbreekt de instelling soms nog op een of meer domeincontrollers. Met `repadmin` schakel je Strict Replication Consistency uniform in en verwijder je bestaande lingering objects veilig.

| Commando of waarde | Functie | Impact |
| --- | --- | --- |
| `repadmin /regkey * strict` | Controleert de status van Strict Replication Consistency op alle DC's | Alleen-lezen |
| `repadmin /regkey * +strict` | Zet `Strict Replication Consistency = 1` op alle bereikbare DC's | Wijzigt register op alle DC's |
| `repadmin /removelingeringobjects ... /advisory_mode` | Inventariseert lingering objects zonder iets te verwijderen | Alleen-lezen (logt Event ID 1946) |
| `repadmin /removelingeringobjects ...` | Verwijdert lingering objects daadwerkelijk op de doel-DC | Verwijdert objecten permanent |

## Stappenplan

Controleer eerst op alle domeincontrollers of Strict Replication Consistency actief is en of er replicatiefouten (zoals fout 8606 of Event ID 1988) aanwezig zijn.

```cmd safe
repadmin /regkey * strict
repadmin /replsummary
```

Schakel Strict Replication Consistency in op alle domeincontrollers in het forest als een of meer servers `0` of `not set` rapporteren.

```cmd admin
repadmin /regkey * +strict
```

Als Event ID `1988` aangeeft dat er lingering objects zijn op een doel-DC (bijvoorbeeld `SRV-DC02`), zoek dan eerst de DSA ObjectGUID van een gezonde, gezaghebbende bron-DC (bijvoorbeeld `SRV-DC01`) op met PowerShell.

```powershell safe
Import-Module ActiveDirectory
$bronDC = Get-ADDomainController -Identity "SRV-DC01"
Get-ADObject -Identity $bronDC.NTDSSettingsObjectDN | Select-Object Name, ObjectGUID
```

Voer `repadmin /removelingeringobjects` altijd eerst uit met `/advisory_mode` zodat je in het `Directory Service`-logboek (Event ID's `1938`, `1946` en `1942`) kunt controleren welke objecten geraakt zouden worden.

```cmd safe
repadmin /removelingeringobjects SRV-DC02.contoso.local a1b2c3d4-5e6f-7890-abcd-ef1234567890 DC=contoso,DC=local /advisory_mode
```

Nadat je in het logboek hebt bevestigd dat de gedetecteerde objecten inderdaad lingering objects zijn, voer je hetzelfde commando zonder `/advisory_mode` uit om ze op te ruimen.

```cmd admin
repadmin /removelingeringobjects SRV-DC02.contoso.local a1b2c3d4-5e6f-7890-abcd-ef1234567890 DC=contoso,DC=local
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont het controleren en inschakelen van Strict Replication Consistency en het uitvoeren van de advisory-scan op `SRV-DC01.contoso.local`.

```text output
C:\> repadmin /regkey * strict
SRV-DC01.contoso.local: Strict Replication Consistency is 1 (0x1)
SRV-DC02.contoso.local: Strict Replication Consistency is 0 (0x0)

C:\> repadmin /regkey * +strict
SRV-DC01.contoso.local: Strict Replication Consistency is 1 (0x1)
SRV-DC02.contoso.local: Strict Replication Consistency is 1 (0x1)

C:\> repadmin /removelingeringobjects SRV-DC02.contoso.local a1b2c3d4-5e6f-7890-abcd-ef1234567890 DC=contoso,DC=local /advisory_mode
RemoveLingeringObjects Success.
```

## Veelvoorkomende fouten

- **Verkeerde GUID opgegeven (Computer ObjectGUID in plaats van NTDS Settings GUID):** Voor `repadmin /removelingeringobjects` heb je de `ObjectGUID` van het `NTDS Settings`-object (`nTDSDSA`) van de bron-DC nodig, niet de GUID van het computeraccount.
- **Bron-DC en doel-DC omwisselen:** De eerste parameter is de **doel-DC** (waar de lingering objects op staan) en de tweede parameter is de **DSA GUID van de gezonde bron-DC**. Omwisselen kan legitieme objecten op de verkeerde server verwijderen.
- **Alleen de domeinpartitie scannen en Global Catalog of Configuration vergeten:** Lingering objects kunnen ook in read-only Global Catalog-partities of de `CN=Configuration`-partitie voorkomen. Controleer per foutmelding welke Naming Context is getroffen.
- **Strict Replication Consistency uitschakelen als snelle oplossing voor Event ID 1988:** Het uitschakelen van Strict Replication Consistency maskeert het probleem en zorgt ervoor dat verwijderde objecten zich alsnog over alle DC's verspreiden.

## Controle achteraf

Controleer op de opgeschoonde domeincontroller het `Directory Service`-logboek op Event ID `1942` (afronding van de opschoning) en verifieer dat inkomende replicatie weer foutloos werkt.

```powershell safe
Get-WinEvent -ComputerName "SRV-DC02.contoso.local" -FilterHashtable @{
    LogName   = 'Directory Service'
    Id        = 1938, 1942, 1946, 1988
    StartTime = (Get-Date).AddHours(-2)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, Message
```

```cmd safe
repadmin /showrepl SRV-DC02.contoso.local /errorsonly
```

Controleer dat `repadmin /showrepl /errorsonly` geen uitvoer (dus geen fouten) teruggeeft en dat Event ID `1942` de succesvolle afronding van het verwijderen van lingering objects bevestigt.
---
id: wsrv-ad-privileged-access-tiering-model
title: Active Directory Tiering-model (Tier 0, 1 en 2) inrichten met OU's en aanmeldbeperkingen
category: windows-server
subcategory: Active Directory
description: Richt het Active Directory Tiering-model (Tier 0, Tier 1 en Tier 2) in met een strakke OU-structuur, gescheiden beheergroepen en GPO-aanmeldbeperkingen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Group Policy]
tags: [tiering model, tier 0, tier 1, tier 2, ou structuur, aanmeldbeperkingen, credential theft, privileged access, gpo]
wp: [P2-K1-W1, P2-K1-W2]
related: [wsrv-ad-auth-policies-silos-configureren, windows-server-ad-protected-users-kerberos-effect, ad-adminsdholder-admincount]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een van de effectiefste maatregelen tegen laterale beweging en domeinovername is het Active Directory Tiering-model. Het kernprincipe is strikte scheiding van rechten: een beheerder uit een hogere laag (zoals een Domain Admin in Tier 0) mag zich nooit aanmelden op een systeem uit een lagere laag (zoals een applicatieserver in Tier 1 of een werkstation in Tier 2), omdat zijn credentials anders uit het geheugen (LSASS) kunnen worden gestolen.

Om dit technisch af te dwingen richt je in Active Directory een overzichtelijke OU-structuur in voor Tier 0, Tier 1 en Tier 2, maak je per laag gescheiden beheerdersaccounts en groepen aan, en koppel je Group Policy Objects (GPO's) met expliciete `Deny`-aanmeldrechten (`User Rights Assignment`) aan de lagere lagen.

| Laag | Voorbeelden van systemen en rollen | Beheeraccounts | Verboden aanmeldingen (Deny GPO) |
| --- | --- | --- | --- |
| Tier 0 | Domeincontrollers, AD CS (PKI), Entra Connect, PAW's | `t0.jansen` (lid van `GG-Tier0-Admins`) | Mag niet aanmelden op Tier 1 en Tier 2 |
| Tier 1 | Bestands-, database-, web- en applicatieservers | `t1.jansen` (lid van `GG-Tier1-Admins`) | Mag niet aanmelden op Tier 0 en Tier 2 |
| Tier 2 | Werkstations, laptops en eindgebruikersapparaten | `t2.jansen` (lid van `GG-Tier2-Admins`) | Mag niet aanmelden op Tier 0 en Tier 1 |

## Stappenplan

Controleer eerst de huidige top-level OU-structuur in het domein zodat je naamconflicten voorkomt.

```powershell safe
Import-Module ActiveDirectory
Import-Module GroupPolicy
Get-ADOrganizationalUnit -Filter * -SearchScope OneLevel | Select-Object Name, DistinguishedName
```

Maak de basis-OU-structuur aan voor het beheer (`Admin`) en de drie lagen (`Tier0`, `Tier1` en `Tier2`), inclusief sub-OU's voor accounts, groepen en computers.

```powershell change admin
$domainDN = (Get-ADDomain).DistinguishedName
New-ADOrganizationalUnit -Name "Admin" -Path $domainDN -ProtectedFromAccidentalDeletion $true

foreach ($tier in @("Tier0", "Tier1", "Tier2")) {
    New-ADOrganizationalUnit -Name $tier -Path "OU=Admin,$domainDN" -ProtectedFromAccidentalDeletion $true
    foreach ($sub in @("Accounts", "Groups", "Devices")) {
        New-ADOrganizationalUnit -Name $sub -Path "OU=$tier,OU=Admin,$domainDN" -ProtectedFromAccidentalDeletion $true
    }
}
```

Maak de centrale beheergroepen per laag aan en plaats Tier 0-beheerders in de ingebouwde groep `Protected Users` voor extra Kerberos-bescherming.

```powershell change admin
New-ADGroup -Name "GG-Tier0-Admins" -GroupScope Global -GroupCategory Security -Path "OU=Groups,OU=Tier0,OU=Admin,$domainDN"
New-ADGroup -Name "GG-Tier1-Admins" -GroupScope Global -GroupCategory Security -Path "OU=Groups,OU=Tier1,OU=Admin,$domainDN"
New-ADGroup -Name "GG-Tier2-Admins" -GroupScope Global -GroupCategory Security -Path "OU=Groups,OU=Tier2,OU=Admin,$domainDN"
```

Maak GPO's aan voor de aanmeldbeperkingen op Tier 1-servers en Tier 2-werkstations en koppel ze aan de juiste computer-OU's.

```powershell change admin
New-GPO -Name "SEC-Tier1-Deny-Tier0-Logon" | New-GPLink -Target "OU=Servers,$domainDN" -LinkEnabled Yes
New-GPO -Name "SEC-Tier2-Deny-Tier0-Tier1-Logon" | New-GPLink -Target "OU=Workstations,$domainDN" -LinkEnabled Yes
```

Configureer vervolgens in GPMC onder `Computer Configuration > Policies > Windows Settings > Security Settings > Local Policies > User Rights Assignment` de volgende vijf rechten:
- `Deny access to this computer from the network`
- `Deny log on as a batch job`
- `Deny log on as a service`
- `Deny log on locally`
- `Deny log on through Remote Desktop Services`

Voeg in `SEC-Tier1-Deny-Tier0-Logon` de groepen `Domain Admins`, `Enterprise Admins` en `GG-Tier0-Admins` toe. Voeg in `SEC-Tier2-Deny-Tier0-Tier1-Logon` zowel de Tier 0-groepen als `GG-Tier1-Admins` toe.

## Voorbeeld

Onderstaande voorbeelduitvoer toont de aangemaakte OU-structuur en GPO-koppelingen op `SRV-DC01.contoso.local`.

```text output
PS C:\> Get-ADOrganizationalUnit -SearchBase "OU=Admin,DC=contoso,DC=local" -Filter * |
>> Select-Object Name, DistinguishedName

Name     DistinguishedName
----     -----------------
Admin    OU=Admin,DC=contoso,DC=local
Tier0    OU=Tier0,OU=Admin,DC=contoso,DC=local
Accounts OU=Accounts,OU=Tier0,OU=Admin,DC=contoso,DC=local
Groups   OU=Groups,OU=Tier0,OU=Admin,DC=contoso,DC=local
Devices  OU=Devices,OU=Tier0,OU=Admin,DC=contoso,DC=local
Tier1    OU=Tier1,OU=Admin,DC=contoso,DC=local
Accounts OU=Accounts,OU=Tier1,OU=Admin,DC=contoso,DC=local
Groups   OU=Groups,OU=Tier1,OU=Admin,DC=contoso,DC=local
Devices  OU=Devices,OU=Tier1,OU=Admin,DC=contoso,DC=local
Tier2    OU=Tier2,OU=Admin,DC=contoso,DC=local
```

## Veelvoorkomende fouten

- **Tier 0-beheerder toch op een Tier 1-server aanmelden voor "even snel":** Dit doorbreekt het volledige model. Gebruik altijd een apart Tier 1-account (`t1.jansen`) voor applicatieservers en beheer Tier 0 uitsluitend vanaf een geharde Privileged Access Workstation (PAW).
- **Vergeten van verborgen Tier 0-systemen:** Niet alleen domeincontrollers horen in Tier 0; ook PKI/AD CS-servers, Microsoft Entra Connect, back-upservers die DC's back-uppen en hypervisor-beheer van DC's vallen onder Tier 0.
- **Lokale `Administrator` of service-accounts per ongeluk blokkeren:** Voeg nooit `BUILTIN\Administrators` toe aan een `Deny log on`-beleid; gebruik altijd specifieke domeingroepen zoals `GG-Tier0-Admins` en `Domain Admins`.
- **GPO-blokkade op een verkeerde OU testen:** Koppel de Deny-GPO's eerst aan een test-OU met een testserver en testwerkstation voordat je ze uitrolt naar productie-OU's.

## Controle achteraf

Controleer op een Tier 1-server of Tier 2-werkstation of de GPO is toegepast en verifieer dat een Tier 0-account daadwerkelijk wordt geweigerd.

```powershell safe
Get-GPInheritance -Target "OU=Servers,DC=contoso,DC=local" |
    Select-Object -ExpandProperty GpoLinks | Select-Object DisplayName, Enabled, Enforced
```

```cmd safe
gpresult /r /scope computer
```

Controleer dat `SEC-Tier1-Deny-Tier0-Logon` in de toegepaste GPO-lijst staat en dat een RDP- of netwerkaanmelding met een Tier 0-account op een Tier 1-server direct wordt geweigerd met een melding over aanmeldbeperkingen.
---
id: wsrv-ad-claim-based-access-cbac
title: Dynamic Access Control en Kerberos Claims (CBAC) in Active Directory
category: windows-server
subcategory: Active Directory
description: Configureer Claim-Based Access Control (CBAC) en Dynamic Access Control (DAC) in Active Directory voor toegangsbeheer op basis van gebruikers- en apparaatclaims.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Kerberos, File Server]
tags: [cbac, dynamic access control, kerberos claims, central access policy, active directory, file server, fast, beveiliging]
wp: [P2-K1-W1, P2-K1-W2]
related: [windows-server-ad-kerberos-armoring-fast-concept, wsrv-ad-auth-policies-silos-configureren, kerberos-ntlm-authenticatie-klist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditioneel toegangsbeheer op Windows-bestandsservers werkt uitsluitend met Active Directory-beveiligingsgroepen (RBAC). In grotere organisaties leidt dit vaak tot "group bloat": honderden overlappende groepen en te grote Kerberos-tokens (token bloat). Claim-Based Access Control (CBAC) en Dynamic Access Control (DAC) breiden dit uit door Active Directory-attributen (zoals `Department` of `Company`) direct als ondertekende Kerberos Claims in het ticket van de gebruiker op te nemen.

Hierdoor kun je in centrale toegangsregels (Central Access Policies) expressies gebruiken zoals: "Geef alleen lees- en schrijfrechten als de claim `Department` van de gebruiker gelijk is aan `Finance` EN de bestandsclassificatie op de server overeenkomt". Voor CBAC moeten zowel de domeincontrollers (KDC) als de clients en bestandsservers via Group Policy zijn geconfigureerd voor Claims, Compound Authentication en Kerberos Armoring (FAST).

| Onderdeel | Cmdlet | Functie |
| --- | --- | --- |
| Claim Type | `New-ADClaimType` | Koppelt een AD-attribuut (bijv. `department`) aan een Kerberos Claim |
| Resource Property | `Enable-ADResourceProperty` | Maakt een bestandsclassificatie-eigenschap beschikbaar voor File Servers |
| Central Access Rule | `New-ADCentralAccessRule` | Definieert de toegangsvoorwaarde op basis van gebruikers- en resourceclaims |
| Central Access Policy | `New-ADCentralAccessPolicy` | Bundelt een of meer regels om via GPO op bestandsservers uit te rollen |

## Stappenplan

Schakel eerst via Group Policy op de domeincontrollers de instelling `Computer Configuration > Policies > Administrative Templates > System > KDC > KDC support for claims, compound authentication and Kerberos armoring` in (op `Supported` of `Always provide claims`). Schakel op de clients en bestandsservers `Computer Configuration > Policies > Administrative Templates > System > Kerberos > Kerberos client support for claims, compound authentication and Kerberos armoring` in.

Controleer daarna op de domeincontroller welke Claim Types en Central Access Policies al in het domein bestaan.

```powershell safe
Import-Module ActiveDirectory
Get-ADClaimType -Filter * | Select-Object Name, DisplayName, SourceAttribute, Enabled
Get-ADCentralAccessPolicy -Filter * | Select-Object Name, Description
```

Maak een nieuw gebruikers-Claim Type aan voor het Active Directory-attribuut `department` en schakel de ingebouwde Resource Property `Department_MS` in.

```powershell change admin
New-ADClaimType -DisplayName "Afdeling" `
    -SourceAttribute "department" `
    -AppliesToClasses "user" `
    -ID "ad://ext/Afdeling" `
    -IsSingleValued $true

Enable-ADResourceProperty -Identity "Department_MS"
```

Maak een Central Access Rule en Central Access Policy aan die toegang verleent wanneer de gebruiker in de afdeling `Finance` zit. Koppel de policy vervolgens via GPO (`Computer Configuration > Policies > Windows Settings > Security Settings > File System > Central Access Policy`) aan de OU met bestandsservers.

```powershell change admin
New-ADCentralAccessRule -Name "CAR-Finance-Documenten" `
    -Description "Alleen gebruikers met Afdeling = Finance mogen bij Finance-bestanden" `
    -CurrentAcl "O:SYG:SYD:(A;;FA;;;OW)(A;;FA;;;BA)(A;;0x1301bf;;;AU;(@USER.ad://ext/Afdeling == `"Finance`"))" `
    -ResourceCondition "(@Resource.Department_MS Contains `"Finance`")"

New-ADCentralAccessPolicy -Name "CAP-Afdelingsdata" -Description "Centraal toegangsbeleid voor afdelingsmappen"
Add-ADCentralAccessPolicyMember -Identity "CAP-Afdelingsdata" -Members "CAR-Finance-Documenten"
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont het opvragen van het aangemaakte Claim Type op `SRV-DC01.contoso.local` en het controleren van de ontvangen Kerberos Claims op een werkstation met `whoami /claims`.

```text output
PS C:\> Get-ADClaimType -Filter "DisplayName -eq 'Afdeling'" | Format-List Name, DisplayName, ID, SourceAttribute, Enabled

Name            : ad://ext/Afdeling
DisplayName     : Afdeling
ID              : ad://ext/Afdeling
SourceAttribute : department
Enabled         : True

C:\> whoami /claims

USER CLAIMS INFORMATION
-----------------------
User claims unknown? No

Claim ID                       Value
============================== ============================
ad://ext/Afdeling              Finance
```

## Veelvoorkomende fouten

- **`whoami /claims` toont geen claims:** Meestal is de KDC- of Kerberos-client-GPO nog niet toegepast of heeft de gebruiker nog een oud TGT zonder claims. Voer `gpupdate /force` uit, meld de gebruiker opnieuw aan of vernieuw het ticket met `klist purge`.
- **Attribuut in Active Directory is leeg of inconsistent gespeld:** Omdat CBAC exact vergelijkt (`"Finance"` is niet gelijk aan `"Financien"`), moeten AD-attributen strak worden beheerd via HR-koppelingen of vaste waardenlijsten (`SuggestedValues`).
- **Central Access Policy wordt niet zichtbaar op de bestandsserver:** Zorg dat de GPO met de Central Access Policy aan de computer-OU van de bestandsserver is gekoppeld en dat de bestandsserver de nieuwste beleidsinstellingen heeft opgehaald.
- **Direct handhaven zonder Proposed Permissions te testen:** Gebruik bij bestaande productieshares eerst `-ProposedAcl` op de Central Access Rule om toegangsweigeringen te loggen (Event ID `4818`) voordat je `-CurrentAcl` definitief activeert.

## Controle achteraf

Verifieer op de domeincontroller dat de Central Access Policy actief is en controleer op een client of de gebruiker de verwachte claim in zijn Kerberos-token ontvangt.

```powershell safe
Get-ADCentralAccessPolicy -Identity "CAP-Afdelingsdata" |
    Select-Object Name, CapID, @{Name='Rules';Expression={$_.Members -join ', '}}
```

```cmd safe
whoami /claims
```

Controleer dat `CAP-Afdelingsdata` de regel `CAR-Finance-Documenten` bevat en dat `whoami /claims` op het werkstation de claim `ad://ext/Afdeling` met de juiste waarde (`Finance`) weergeeft.
