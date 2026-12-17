---
id: win-acc-microsoft-account-vs-lokaal-vs-entra
title: Accounttypen op Windows 11 vergeleken: Lokaal account, Microsoft-account, AD-domeinaccount en Entra ID
category: windows
subcategory: Windows 11 Beheer
description: Begrijp de technische verschillen tussen lokale accounts, Microsoft-accounts, Active Directory-domeinaccounts en Microsoft Entra ID-accounts op Windows 11-werkplekken.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Active Directory, Microsoft Entra ID]
tags: [gebruikersaccounts, lokaal account, microsoft-account, active directory, entra id, authenticatie, sam, kerberos, dsregcmd, windows 11]
wp: [B1-K1-W1, B1-K1-W3]
related: [lokale-gebruikers-groepen, windows-cmd-whoami-rechten-sid-groepen-lezen, win-acc-cached-logons-offline-aanmelden]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows 11 kun je met vier fundamenteel verschillende typen gebruikersaccounts inloggen. Elk accounttype gebruikt een eigen identiteitsbron, authenticatieprotocol en beheermodel. Als werkplekbeheerder moet je direct kunnen vaststellen met welk accounttype een gebruiker is aangemeld, omdat dit bepaalt hoe wachtwoordresets, Single Sign-On (SSO), netwerkshares en beleidsinstellingen werken.

## Belangrijkste onderdelen en vergelijking

De tabel hieronder zet de vier accounttypen op Windows 11 naast elkaar op basis van identiteitsbron, aanmeldformaat en beheer.

| Accounttype | Identiteitsbron | Aanmeldformaat | Authenticatie | Typisch gebruik |
| --- | --- | --- | --- | --- |
| Lokaal account | Lokale SAM-database | `.\gebruiker` of `PCNAAM\gebruiker` | NTLM lokaal | Beheeraccount (LAPS), kiosk, standalone pc |
| Microsoft-account (MSA) | Consumentencloud Microsoft | `naam@outlook.com` | OAuth 2.0 / OpenID Connect | Thuisgebruik, consumentenapparaten |
| AD-domeinaccount | On-premises Active Directory | `DOMEIN\gebruiker` of `gebruiker@domein.local` | Kerberos / NTLM | Traditioneel bedrijfsnetwerk met GPO |
| Microsoft Entra ID-account | Microsoft Entra ID (cloud) | `AzureAD\VoornaamAchternaam` of `gebruiker@bedrijf.nl` | OAuth 2.0 / OIDC + PRT | Moderne werkplek met Microsoft Intune |

Een hybride gekoppeld apparaat (*Microsoft Entra hybrid joined*) combineert een on-premises AD-domeinaccount met een cloud-identiteit in Entra ID, zodat zowel lokale Kerberos-toegang als cloud-SSO via een Primary Refresh Token (PRT) werkt.

## Stappenplan en commando's

Controleer eerst met welk accounttype en welke SID de huidige sessie is aangemeld.

```cmd safe
whoami /user
whoami /upn
```

Controleer vervolgens de apparaatkoppeling met Active Directory en Microsoft Entra ID om vast te stellen of het toestel lokaal, AD-joined, Entra-joined of Hybrid-joined is.

```cmd safe
dsregcmd /status
```

Met PowerShell kun je in één overzicht de domeinstatus van de client en de lokaal gedefinieerde accounts uit de SAM-database opvragen.

```powershell safe
# Domeinlidmaatschap controleren
Get-CimInstance -ClassName Win32_ComputerSystem |
    Select-Object Name, Domain, PartOfDomain, UserName

# Lokale accounts in de SAM-database inventariseren
Get-LocalUser | Select-Object Name, Enabled, PrincipalSource, LastLogon
```

## Voorbeeld

Hieronder zie je de verkorte uitvoer van `whoami /user` en `dsregcmd /status` op een Entra ID-gekoppeld Windows 11-werkstation.

```text output
USER INFORMATION
----------------
User Name                  SID
========================== ================================================
azuread\sanne.de.vries     S-1-12-1-2491827364-1198234120-3819204112-982311

+----------------------------------------------------------------------+
| Device State                                                         |
+----------------------------------------------------------------------+
             AzureAdJoined : YES
          EnterpriseJoined : NO
              DomainJoined : NO
```

Een SID die begint met `S-1-12-1-` hoort altijd bij een Microsoft Entra ID-account. Een SID die begint met `S-1-5-21-` hoort bij een lokaal account of een on-premises Active Directory-account.

## Veelvoorkomende fouten

- **Microsoft-account verwarren met Entra ID-account**: beide gebruiken een e-mailadres als login, maar een consumentenaccount (MSA) valt niet onder bedrijfsbeheer of Intune. Controleer altijd `AzureAdJoined` in `dsregcmd /status`.
- **Verkeerd prefix bij lokale aanmelding op een domein-pc**: wanneer een pc in een domein of Entra ID zit, moet je voor een lokaal account expliciet `.\gebruikersnaam` typen om te voorkomen dat Windows tegen het domein probeert te authenticeren.
- **Lokaal account gebruiken voor zakelijke werkplekken**: lokale accounts ondersteunen geen centrale wachtwoordpolicy, geen Entra ID Conditional Access en geen automatische toegang tot bedrijfsresources.

## Controle achteraf

Verifieer dat de gerapporteerde aanmeldnaam en apparaatstatus overeenkomen met het ontwerp van de werkplek:

```powershell safe
# Controleer of de huidige gebruiker via Entra ID, AD of lokaal is aangemeld
[System.Security.Principal.WindowsIdentity]::GetCurrent() |
    Select-Object Name, User, AuthenticationType
```

---
id: win-acc-sid-profielmap-profilelist-register
title: Koppeling tussen SID en profielmap in ProfileList onderzoeken en een .bak-profiel veilig herstellen
category: windows
subcategory: Register en Beleid
description: Onderzoek hoe Windows via het register de SID aan een gebruikersprofielmap koppelt en herstel een tijdelijk profiel met een .bak-sleutel zonder gegevensverlies.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, Register]
tags: [profilelist, sid, bak-profiel, tijdelijk profiel, register, ntuser.dat, user profile service, gebruikersprofiel, herstel, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-tijdelijk-profiel-signin, windows-user-profile-service-logboeken, win-acc-profiel-opschonen-delprof2-cim]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker op Windows 11 inlogt en de melding krijgt dat het profiel niet kan worden geladen, maakt de User Profile Service een tijdelijk profiel aan (`C:\Users\TEMP`). In het register hernoemt Windows de oorspronkelijke SID-sleutel van de gebruiker door er `.bak` achter te zetten. Door de koppeling in `ProfileList` te inspecteren en de `.bak`-sleutel gecontroleerd te herstellen, krijgt de gebruiker zijn oorspronkelijke bureaublad, documenten en instellingen terug.

## Belangrijkste onderdelen en registerwaarden

Alle lokale profielkoppelingen staan onder `HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList`. Elke subkey heeft de SID van de gebruiker als naam.

| Registerwaarde | Type | Betekenis |
| --- | --- | --- |
| `ProfileImagePath` | `REG_EXPAND_SZ` | Pad naar de profielmap, bijvoorbeeld `C:\Users\j.bakker` |
| `State` | `REG_DWORD` | Statusvlag van het profiel (`0` betekent normaal/gezond geladen) |
| `RefCount` | `REG_DWORD` | Aantal actieve sessies dat dit profiel gebruikt (hoort `0` te zijn na afmelden) |
| `Flags` | `REG_DWORD` | Interne vlaggen voor profieltype en status |
| `.bak`-suffix | Sleutelnaam | Tijdelijke back-upnaam die Windows toekent zodra het profiel niet geladen kon worden |

Zorg altijd dat de getroffen gebruiker volledig is afgemeld en log in met een ander lokaal beheeraccount voordat je aanpassingen doet in `ProfileList`.

## Stappenplan en commando's

Inventariseer eerst alle SID-sleutels in `ProfileList` en let specifiek op dubbele SID's waarvan één op `.bak` eindigt en de ander naar `TEMP` wijst.

```powershell safe
# Alle profielkoppelingen in ProfileList overzichtelijk uitlezen
$pad = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList"
Get-ChildItem -Path $pad | ForEach-Object {
    $props = Get-ItemProperty -Path $_.PSPath
    [PSCustomObject]@{
        Sleutel          = $_.PSChildName
        ProfileImagePath = $props.ProfileImagePath
        State            = $props.State
        RefCount         = $props.RefCount
    }
} | Format-Table -AutoSize
```

Maak altijd eerst een export (back-up) van de volledige `ProfileList`-sleutel voordat je iets wijzigt.

```cmd admin
reg export "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList" "C:\Temp\ProfileList-backup.reg" /y
```

Verwijder daarna de tijdelijke SID-sleutel (die naar `C:\Users\TEMP` wijst), hernoem de `.bak`-sleutel terug naar de oorspronkelijke SID en zet `State` en `RefCount` op `0`.

```powershell change admin
# Pas $sid aan naar de exacte SID uit de inventarisatie
$sid = "S-1-5-21-3623811015-3361044348-30300820-1013"
$basis = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList"
$tempSleutel = Join-Path $basis $sid
$bakSleutel  = Join-Path $basis "$sid.bak"

# Controleer dat de sleutel zonder .bak echt naar TEMP wijst voordat je verwijdert
if ((Get-ItemPropertyValue -Path $tempSleutel -Name ProfileImagePath) -like "*TEMP*") {
    Remove-Item -Path $tempSleutel -Recurse -Force
    Rename-Item -Path $bakSleutel -NewName $sid
    Set-ItemProperty -Path $tempSleutel -Name State -Value 0 -Type DWord
    Set-ItemProperty -Path $tempSleutel -Name RefCount -Value 0 -Type DWord
}
```

Herstart de computer na deze wijziging voordat de gebruiker zich opnieuw aanmeldt.

## Voorbeeld

Hieronder zie je een typische `ProfileList`-uitvoer waarbij gebruiker `j.bakker` in een tijdelijk profiel is beland.

```text output
Sleutel                                          ProfileImagePath  State RefCount
-------                                          ----------------  ----- --------
S-1-5-21-3623811015-3361044348-30300820-1013     C:\Users\TEMP       128        1
S-1-5-21-3623811015-3361044348-30300820-1013.bak C:\Users\j.bakker     0        0
```

De waarde `State = 128` en het pad `C:\Users\TEMP` bevestigen dat Windows het originele profiel tijdelijk opzij heeft gezet als `.bak`.

## Veelvoorkomende fouten

- **De verkeerde sleutel verwijderen**: verwijder nooit de `.bak`-sleutel als die naar de echte gebruikersmap wijst. Controleer altijd eerst `ProfileImagePath` van beide sleutels.
- **Herstellen terwijl de gebruiker nog aangemeld is**: als de sessie nog actief is, zijn bestanden en registerhives vergrendeld en overschrijft Windows je wijzigingen bij afmelden.
- **Corrupte `NTUSER.DAT` negeren**: als het profiel direct na herstart opnieuw een `.bak`-sleutel krijgt, is `NTUSER.DAT` zelf beschadigd of geblokkeerd door een antivirusscanner. Controleer dan het toepassingslogboek op Event ID 1500-1515.

## Controle achteraf

Controleer na het herstarten en opnieuw aanmelden van de gebruiker of het profiel zonder `.bak` en met `State = 0` actief is:

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList\S-1-5-21-3623811015-3361044348-30300820-1013" |
    Select-Object ProfileImagePath, State, RefCount
```

---
id: win-acc-cached-logons-offline-aanmelden
title: Cached domain logons op laptops: hoe offline aanmelden werkt en waarom het misgaat na wachtwoordreset
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp hoe Windows gecachte domeinaanmeldingen opslaat voor offline laptops en hoe je wachtwoordproblemen na een externe wachtwoordreset direct oplost.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Active Directory, PowerShell]
tags: [cached logons, offline aanmelden, wachtwoordreset, active directory, vpn, winlogon, cachedlogonscount, domeincontroller, laptop, authenticatie]
wp: [B1-K2-W2, P2-K1-W2]
related: [win-acc-microsoft-account-vs-lokaal-vs-entra, win-acc-web-account-manager-wam-sso-cache, windows-prt-problemen-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een domeingekoppelde laptop kan buiten het bedrijfsnetwerk geen domeincontroller bereiken tijdens het inloggen op het aanmeldscherm. Toch kan de gebruiker aanmelden dankzij *cached domain logons*. Wanneer de servicedesk echter het wachtwoord reset terwijl de gebruiker thuis werkt, accepteert Windows het nieuwe wachtwoord op het aanmeldscherm nog niet. In dit artikel lees je hoe deze cache werkt en hoe je het nieuwe wachtwoord veilig synchroniseert.

## Belangrijkste onderdelen en parameters

Windows bewaart een beveiligde hash (DCC2/MSCacheV2) van de laatst succesvol aangemelde domeingebruikers in de lokale `SECURITY`-registerhive. Het aantal opgeslagen gebruikers wordt bepaald door het groepsbeleid *Interactive logon: Number of previous logons to cache*.

| Instelling / Onderdeel | Locatie of waarde | Werking |
| --- | --- | --- |
| `CachedLogonsCount` | `HKLM:\...\Winlogon` | Aantal gecachte domeinaccounts (standaard `10`, maximaal `50`) |
| Waarde `0` | GPO / Register | Schakelt offline aanmelden volledig uit; DC is altijd vereist |
| Wachtwoordreset op afstand | Alleen in AD gewijzigd | Laptop kent nog alleen de oude gecachte hash tot er DC-contact is |
| VPN + `Win+L` ontgrendelen | Actieve VPN-tunnel | Laat Windows het nieuwe wachtwoord bij de DC verifiëren en de cache bijwerken |

Zonder Pre-Logon VPN kan de laptop tijdens het opstartscherm geen domeincontroller bereiken. De gebruiker moet dan eerst aanmelden met het *oude* wachtwoord (of via een VPN-optie op het aanmeldscherm), daarna VPN verbinden, het scherm vergrendelen met `Win+L` en ontgrendelen met het *nieuwe* wachtwoord.

## Stappenplan en commando's

Controleer eerst hoeveel gecachte aanmeldingen op de client zijn toegestaan.

```powershell safe
# Huidige instelling voor CachedLogonsCount opvragen
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" -Name CachedLogonsCount |
    Select-Object CachedLogonsCount
```

Controleer vervolgens of de client op dit moment een domeincontroller kan bereiken en of het computeraccount een geldig beveiligd kanaal (secure channel) heeft.

```cmd safe
nltest /dsgetdc:%USERDNSDOMAIN%
```

```powershell safe
# Beveiligd kanaal met de domeincontroller testen (alleen lezen)
Test-ComputerSecureChannel -Verbose
```

Als een gebruiker op kantoor of via een actieve VPN zit, controleer dan of Kerberos-tickets worden uitgegeven en laat de gebruiker daarna de werkplek vergrendelen (`Win+L`) en met het nieuwe wachtwoord ontgrendelen.

```cmd safe
klist
```

## Voorbeeld

Hieronder zie je de uitvoer wanneer `CachedLogonsCount` op de standaardwaarde staat en de laptop via VPN weer een domeincontroller bereikt.

```text output
CachedLogonsCount
-----------------
10

           DC: \\DC01.bedrijf.local
      Address: \\10.20.1.10
     Dom Guid: 9a4f2c11-8e23-4b10-91a2-7c8d3e4f5a6b
     Dom Name: bedrijf.local
  Forest Name: bedrijf.local
 Dc Site Name: Hoofdkantoor
Our Site Name: VPN-Clients
        Flags: PDC GC DS LDAP KDC TIMESERV WRITABLE DNS_DC DNS_DOMAIN DNS_FOREST
The command completed successfully
```

Zodra `nltest` een geldige DC toont en de gebruiker één keer met `Win+L` vergrendelt en ontgrendelt met het nieuwe wachtwoord, werkt het nieuwe wachtwoord daarna ook volledig offline.

## Veelvoorkomende fouten

- **Direct het nieuwe wachtwoord proberen op een offline laptop**: de laptop heeft nog geen contact met de domeincontroller gehad en geeft een foutmelding over onjuiste aanmeldgegevens. Meld eerst aan met het oude wachtwoord en maak verbinding met VPN.
- **`CachedLogonsCount` op `0` instellen voor laptops**: dit wordt soms gedaan uit beveiligingsoverwegingen, maar zorgt ervoor dat thuiswerkers zonder Pre-Logon VPN helemaal niet meer kunnen inloggen.
- **Gebruiker laten herstarten zonder schermvergrendeling**: als de VPN wegvalt bij herstart voordat de gebruiker met het nieuwe wachtwoord heeft ontgrendeld, blijft de oude hash in de lokale cache staan.

## Controle achteraf

Verifieer na het ontgrendelen via VPN dat het Kerberos-ticket actueel is en er geen authenticatiefouten in het systeemlogboek staan:

```powershell safe
# Recente Netlogon-gebeurtenissen controleren
Get-WinEvent -FilterHashtable @{LogName = 'System'; ProviderName = 'NETLOGON'} -MaxEvents 5 |
    Select-Object TimeCreated, Id, Message
```

---
id: win-acc-windows-hello-biometrie-fido2-key
title: FIDO2-beveiligingssleutel (YubiKey) configureren voor wachtwoordloos inloggen op Windows 11
category: windows
subcategory: Beveiliging en Endpoint
description: Configureer en controleer FIDO2-beveiligingssleutels op Windows 11 voor phishingbestendig, wachtwoordloos aanmelden bij Microsoft Entra ID en hybride werkplekken.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft Entra ID, FIDO2]
tags: [fido2, yubikey, wachtwoordloos, windows hello, webauthn, entra id, authenticatie, mfa, beveiligingssleutel, clientbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-acc-microsoft-account-vs-lokaal-vs-entra, windows-prt-problemen-diagnose, win-acc-web-account-manager-wam-sso-cache]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een FIDO2-beveiligingssleutel zoals een YubiKey maakt phishingbestendig en wachtwoordloos inloggen mogelijk op Windows 11. In plaats van een wachtwoord of sms-code bewijst de fysieke sleutel met een cryptografisch sleutelpaar en pincode (of vingerafdruk) de identiteit van de gebruiker. Op zakelijke werkplekken moet Windows 11 expliciet worden geconfigureerd om FIDO2 als aanmeldoptie op het vergrendelscherm te tonen.

## Belangrijkste onderdelen en vereisten

Voordat FIDO2-aanmelding werkt op het Windows 11-aanmeldscherm, moeten zowel de cloudomgeving als het lokale apparaat aan een aantal voorwaarden voldoen.

| Onderdeel | Vereiste | Controlepunt |
| --- | --- | --- |
| Apparaatkoppeling | Entra ID-joined of Hybrid Entra ID-joined | `dsregcmd /status` (`AzureAdJoined : YES`) |
| Entra ID-beleid | FIDO2-beveiligingssleutel ingeschakeld voor gebruiker | Entra ID Authentication Methods |
| Clientbeleid | FIDO-apparaataanmelding inschakelen | `EnableFIDODeviceLogon = 1` via Intune of GPO |
| FIDO2-sleutel | Geregistreerd op het gebruikersaccount met pincode | `https://mysignins.microsoft.com` |
| Netwerk tijdens logon | Internettoegang naar Microsoft Entra ID | Vereist voor eerste FIDO2-logon en tokenuitgifte |

Voor hybride omgevingen met toegang tot on-premises file shares is aanvullend Microsoft Entra Kerberos nodig zodat de FIDO2-aanmelding ook een Kerberos TGT oplevert.

## Stappenplan en commando's

Controleer eerst of het apparaat correct gekoppeld is aan Microsoft Entra ID en of de FIDO2-aanmeldpolicy op de client actief is.

```cmd safe
dsregcmd /status
```

```powershell safe
# Controleren of FIDO2-aanmelding via beleid is ingeschakeld
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Fido" -ErrorAction SilentlyContinue |
    Select-Object EnableFIDODeviceLogon
```

Als je de instelling lokaal wilt testen op een beheerwerkstation (buiten Intune om), schakel je de registerpolicy als volgt in:

```powershell change admin
# FIDO2-aanmelding op het aanmeldscherm inschakelen (voor lokale test of standalone GPO-equivalent)
$pad = "HKLM:\SOFTWARE\Policies\Microsoft\Fido"
if (-not (Test-Path $pad)) {
    New-Item -Path $pad -Force | Out-Null
}
Set-ItemProperty -Path $pad -Name "EnableFIDODeviceLogon" -Value 1 -Type DWord
```

Controleer daarna of Windows de aangesloten USB- of NFC-beveiligingssleutel herkent en inspecteer het WebAuthN-logboek op fouten.

```powershell safe
# Aangesloten FIDO/HID-beveiligingssleutels tonen
Get-PnpDevice -Class HIDClass -Status OK |
    Where-Object { $_.FriendlyName -match "FIDO|YubiKey|Security Key" } |
    Select-Object Status, Class, FriendlyName

# Recente WebAuthN-gebeurtenissen uitlezen
Get-WinEvent -LogName "Microsoft-Windows-WebAuthN/Operational" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

## Voorbeeld

Hieronder zie je een geslaagde controle van het beleid en het gedetecteerde FIDO2-apparaat op een Windows 11-werkstation.

```text output
EnableFIDODeviceLogon
---------------------
                    1

Status Class    FriendlyName
------ -----    ------------
OK     HIDClass YubiKey FIDO+CCID
```

Na het inschakelen verschijnt op het Windows-aanmeldscherm onder *Aanmeldingsopties* het pictogram van de beveiligingssleutel.

## Veelvoorkomende fouten

- **Geen sleutelpictogram op het aanmeldscherm**: meestal ontbreekt de Intune- of GPO-instelling `EnableFIDODeviceLogon = 1` of is het apparaat niet Entra-joined.
- **Sleutel wel geregistreerd maar aanmelding geweigerd**: controleer of de gebruiker lid is van de doelgroep binnen het FIDO2-authenticatiebeleid in Microsoft Entra ID en of de sleutel geen niet-toegestane AAGUID gebruikt.
- **Offline proberen in te loggen met een nieuwe sleutel**: FIDO2-aanmelding op Windows vereist netwerkverbinding met Entra ID om de authenticatie te voltooien. Voor volledig offline werken blijft een eerder ingestelde Windows Hello-pincode als terugval nuttig.

## Controle achteraf

Test na een herstart het inloggen via het pictogram voor beveiligingssleutels en controleer daarna of er een geldige PRT is uitgegeven:

```cmd safe
dsregcmd /status | findstr /I "AzureAdPrt"
```

---
id: win-acc-builtin-administrator-guest-status
title: Ingebouwde Administrator- en Guest-accounts controleren, hernoemen en uitgeschakeld houden
category: windows
subcategory: Beveiliging en Endpoint
description: Controleer de status van de ingebouwde Administrator- en Guest-accounts op Windows 11 via hun vaste RID en houd ze volgens beveiligingsrichtlijnen uitgeschakeld.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [administrator, guest, ingebouwde accounts, rid 500, rid 501, hardening, lokale accounts, get-localuser, beveiliging, clientbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [lokale-gebruikers-groepen, windows-cmd-net-user-net-localgroup-cli-beheer, windows-powershell-get-localgroupmember-audit-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke Windows-installatie bevat twee ingebouwde lokale accounts: `Administrator` en `Guest` (op Nederlandstalige systemen soms `Gast`). Aanvallers richten zich vaak als eerste op deze bekende accounts. Omdat accountnamen kunnen verschillen per taal of hernoemd kunnen zijn, controleer je deze accounts als beheerder altijd op basis van hun vaste Relative Identifier (RID) en zorg je dat ze uitgeschakeld blijven.

## Belangrijkste onderdelen en RID-overzicht

Windows herkent ingebouwde lokale accounts niet aan hun naam, maar aan het laatste deel van hun Security Identifier (SID), de zogenaamde RID.

| Ingebouwd account | Vaste RID | Aanbevolen status | Beheeradvies |
| --- | --- | --- | --- |
| Built-in Administrator | `-500` | Uitgeschakeld (`False`) | Gebruik bij voorkeur een apart, door Windows LAPS beheerd lokaal beheeraccount |
| Built-in Guest | `-501` | Uitgeschakeld (`False`) | Altijd uitgeschakeld houden; nooit lid maken van extra groepen |
| DefaultAccount | `-503` | Uitgeschakeld (`False`) | Systeemaccount beheerd door Windows; niet handmatig inschakelen |
| WDAGUtilityAccount | `-504` | Uitgeschakeld (`False`) | Alleen actief wanneer Application Guard wordt gebruikt |

Het hernoemen van het `-500`-account is een aanvullende vertragingsmaatregel, maar biedt op zichzelf geen volledige bescherming omdat de RID `-500` altijd opvraagbaar blijft. Het uitschakelen of beheren met een uniek, automatisch roterend wachtwoord (LAPS) is daarom essentieel.

## Stappenplan en commando's

Vraag eerst alle lokale accounts op en filter specifiek op de vaste RID's `-500` en `-501`, ongeacht de taal of huidige naam.

```powershell safe
# Ingebouwde Administrator (-500) en Guest (-501) betrouwbaar identificeren
Get-LocalUser | Where-Object { $_.SID.Value -match '-500$|-501$' } |
    Select-Object Name, Enabled, Description, SID, LastLogon
```

Als een van beide accounts onbedoeld actief is, schakel je het account direct uit. Zorg er wel voor dat er een ander werkend beheeraccount of Entra ID-beheerder aanwezig is voordat je `-500` uitschakelt.

```powershell change admin
# Ingebouwde Administrator en Guest uitschakelen op basis van RID
$admin = Get-LocalUser | Where-Object { $_.SID.Value -like '*-500' }
$guest = Get-LocalUser | Where-Object { $_.SID.Value -like '*-501' }

if ($admin.Enabled) { Disable-LocalUser -SID $admin.SID }
if ($guest.Enabled) { Disable-LocalUser -SID $guest.SID }
```

Wil je op een standalone werkstation het ingebouwde Administrator-account aanvullend hernoemen volgens een interne naamgevingsconventie, gebruik dan `Rename-LocalUser`:

```powershell change admin
# Ingebouwde Administrator (-500) hernoemen zonder op taalafhankelijke naam te vertrouwen
$admin = Get-LocalUser | Where-Object { $_.SID.Value -like '*-500' }
Rename-LocalUser -SID $admin.SID -NewName "LokaalBeheer-500"
```

## Voorbeeld

Hieronder zie je de gewenste status op een gehardend Windows 11-werkstation.

```text output
Name             Enabled SID                                            LastLogon
----             ------- ---                                            ---------
LokaalBeheer-500   False S-1-5-21-2891034412-1920411823-3910421190-500
Guest              False S-1-5-21-2891034412-1920411823-3910421190-501
```

Beide accounts staan op `Enabled = False` en zijn direct herkenbaar aan hun eindcijfers `-500` en `-501`.

## Veelvoorkomende fouten

- **Op naam filteren in scripts (`-Name "Guest"`)**: op Nederlandstalige Windows-installaties heet het account `Gast` en op hernoemde systemen heeft het een andere naam. Filter altijd op `SID.Value -like '*-500'` of `*-501`.
- **Het enige actieve beheeraccount uitschakelen**: schakel het `-500`-account nooit uit op een standalone pc zonder eerst te testen dat een ander lid van de groep `Administrators` werkt.
- **Lokaal hernoemen terwijl GPO of Intune dit beheert**: op zakelijke werkplekken overschrijft beleid (zoals *Accounts: Rename administrator account*) lokale wijzigingen bij de volgende beleidsverversing.

## Controle achteraf

Controleer na de wijziging welke accounts er nog wel actief zijn in de lokale groep `Administrators` zodat je zeker weet dat beheertoegang behouden blijft:

```powershell safe
Get-LocalGroupMember -SID "S-1-5-32-544" | Select-Object Name, ObjectClass, PrincipalSource
```

---
id: win-acc-user-rights-assignment-privileges
title: Gebruikersrechten (SeDebugPrivilege, SeBackupPrivilege, SeInteractiveLogonRight) controleren met whoami /priv
category: windows
subcategory: Opdrachtprompt
description: Inspecteer toegekende privileges en aanmeldrechten op Windows 11 met whoami /priv en secedit om rechtenproblemen en beveiligingsrisico's te analyseren.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD, PowerShell]
tags: [whoami, privileges, user rights assignment, sedebugprivilege, sebackupprivilege, seinteractivelogonright, secedit, access token, beveiliging, cmd]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-cmd-whoami-rechten-sid-groepen-lezen, win-acc-uac-elevation-over-the-shoulder, windows-powershell-get-localgroupmember-audit-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Windows bepalen *User Rights Assignment* (gebruikersrechten) welke systeemhandelingen een gebruiker of service mag uitvoeren, los van NTFS-machtigingen op bestanden. Deze rechten vallen uiteen in *privileges* (zoals `SeDebugPrivilege` en `SeBackupPrivilege`) en *logon rights* (zoals `SeInteractiveLogonRight`). Met `whoami /priv` en `secedit` controleer je snel welke rechten actief zijn in een sessie en welke groepen ze via beleid ontvangen.

## Belangrijkste onderdelen en gebruikersrechten

De tabel hieronder toont veelvoorkomende privileges en aanmeldrechten die je bij beheer en troubleshooting tegenkomt.

| Recht / Privilege | Categorie | Betekenis en impact |
| --- | --- | --- |
| `SeDebugPrivilege` | Privilege | Mag geheugen van andere processen inspecteren (hoog risico op credential theft) |
| `SeBackupPrivilege` | Privilege | Mag bestanden lezen voor back-ups, ongeacht NTFS-leesrechten |
| `SeRestorePrivilege` | Privilege | Mag bestanden terugzetten en eigendom toewijzen tijdens herstel |
| `SeShutdownPrivilege` | Privilege | Mag het lokale systeem afsluiten of herstarten |
| `SeInteractiveLogonRight` | Logon Right | Mag lokaal op het apparaat inloggen (toetsenbord/console) |
| `SeRemoteInteractiveLogonRight` | Logon Right | Mag inloggen via Extern bureaublad (RDP) |
| `SeDenyInteractiveLogonRight` | Logon Right | Blokkeert lokaal aanmelden (heeft voorrang boven toestaan) |

Een privilege met status `Disabled` in `whoami /priv` betekent niet dat de gebruiker het recht mist, maar dat het proces het recht eerst expliciet moet activeren via de Windows API voordat het wordt gebruikt.

## Stappenplan en commando's

Bekijk eerst de privileges van je huidige sessie in een normale opdrachtprompt en vergelijk die met een verhoogde opdrachtprompt (Als administrator uitvoeren).

```cmd safe
whoami /priv
```

Voor een volledig overzicht van je gebruikers-SID, groepslidmaatschappen en privileges tegelijk gebruik je `/all`:

```cmd safe
whoami /all
```

Omdat `whoami /priv` alleen *privileges* toont en geen *logon rights* zoals `SeInteractiveLogonRight`, exporteer je de sectie `USER_RIGHTS` uit het lokale beveiligingsbeleid met `secedit`.

```cmd admin
secedit /export /areas USER_RIGHTS /cfg C:\Temp\user-rights.inf
```

Lees het geëxporteerde bestand daarna overzichtelijk uit met PowerShell om specifieke aanmeldrechten te controleren.

```powershell safe
# Specifieke gebruikersrechten uit de secedit-export filteren
Select-String -Path "C:\Temp\user-rights.inf" -Pattern "SeInteractiveLogonRight|SeRemoteInteractiveLogonRight|SeDebugPrivilege|SeBackupPrivilege"
```

## Voorbeeld

Hieronder zie je het verschil tussen een standaardgebruikerssessie (of UAC-gefilterde sessie) en de relevante regels uit de `secedit`-export.

```text output
PRIVILEGES INFORMATION
----------------------

Privilege Name                Description                          State
============================= ==================================== ========
SeShutdownPrivilege           Shut down the system                 Disabled
SeChangeNotifyPrivilege       Bypass traverse checking             Enabled
SeUndockPrivilege             Remove computer from docking station Disabled
SeIncreaseWorkingSetPrivilege Increase a process working set       Disabled
SeTimeZonePrivilege           Change the time zone                 Disabled

C:\Temp\user-rights.inf:14:SeBackupPrivilege = *S-1-5-32-544,*S-1-5-32-551
C:\Temp\user-rights.inf:18:SeDebugPrivilege = *S-1-5-32-544
C:\Temp\user-rights.inf:31:SeInteractiveLogonRight = *S-1-5-32-544,*S-1-5-32-545
```

In deze uitvoer heeft alleen de groep `Administrators` (`S-1-5-32-544`) het recht `SeDebugPrivilege`, terwijl zowel `Administrators` als `Users` (`S-1-5-32-545`) lokaal mogen aanmelden.

## Veelvoorkomende fouten

- **Verwachten dat een beheerder in een normale prompt alle privileges ziet**: door UAC krijgt een beheerder standaard een gefilterd token met slechts enkele basisprivileges. Start de prompt verhoogd om het volledige admin-token te zien.
- **SID's in `secedit`-export niet vertalen**: `secedit` toont ingebouwde groepen vaak als `*S-1-5-32-544` in plaats van namen. Gebruik `[System.Security.Principal.SecurityIdentifier]` in PowerShell om een SID om te zetten naar een leesbare groepsnaam.
- **Een `Deny`-recht over het hoofd zien**: als een gebruiker zowel in `SeInteractiveLogonRight` als in `SeDenyInteractiveLogonRight` staat, wint de weigering altijd.

## Controle achteraf

Vertaal onbekende SID's uit het `secedit`-bestand direct naar leesbare namen en ruim het tijdelijke exportbestand op:

```powershell safe
# Voorbeeld: bekende SID vertalen naar leesbare accountnaam
(New-Object System.Security.Principal.SecurityIdentifier("S-1-5-32-544")).Translate([System.Security.Principal.NTAccount]).Value
```

---
id: win-acc-profiel-opschonen-delprof2-cim
title: Verouderde lokale gebruikersprofielen op gedeelde pc's veilig verwijderen via Win32_UserProfile in PowerShell
category: windows
subcategory: PowerShell op de client
description: Verwijder ongebruikte lokale gebruikersprofielen op gedeelde Windows 11-werkplekken veilig via Win32_UserProfile zonder de registerkoppelingen in ProfileList te beschadigen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, CIM]
tags: [win32_userprofile, gebruikersprofielen, opschonen, gedeelde pc, remove-ciminstance, schijfruimte, profilelist, powershell, cim, clientbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-gebruikersprofiel-grootte-opruimen-appdata, win-acc-sid-profielmap-profilelist-register, windows-user-profile-service-logboeken]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op gedeelde pc's in klaslokalen, balies of flexwerkplekken verzamelen zich na verloop van tijd tientallen lokale gebruikersprofielen. Die profielen nemen gigabytes aan schijfruimte in beslag. Het handmatig weggooien van een map onder `C:\Users` is gevaarlijk omdat de bijbehorende registerverwijzing in `ProfileList` achterblijft, wat bij een volgende aanmelding tot een tijdelijk profiel leidt. Met `Win32_UserProfile` in PowerShell verwijder je zowel de map als de registerkoppeling netjes in één actie.

## Belangrijkste onderdelen en eigenschappen

De CIM-klasse `Win32_UserProfile` biedt directe toegang tot alle geregistreerde profielen op het systeem en beschermt tegen het per ongeluk verwijderen van systeem- of actieve profielen.

| Eigenschap | Type | Betekenis en gebruik bij filteren |
| --- | --- | --- |
| `LocalPath` | String | Volledig pad naar de profielmap, zoals `C:\Users\p.jansen` |
| `Special` | Boolean | `True` voor systeemprofielen (`LocalService`, `NetworkService`, `systemprofile`); altijd uitsluiten |
| `Loaded` | Boolean | `True` als het profiel momenteel actief in gebruik is; kan niet worden verwijderd |
| `LastUseTime` | DateTime | Laatste gebruikstijdstip van het profiel (let op: Windows-updates kunnen deze datum soms bijwerken) |
| `SID` | String | Security Identifier van het gekoppelde account |

Voor structureel beheer op domein- of Intune-werkplekken kun je aanvullend het beleid *Delete user profiles older than a specified number of days on system restart* configureren, zodat Windows oude profielen automatisch bij het herstarten opruimt.

## Stappenplan en commando's

Inventariseer eerst alle niet-speciale, momenteel niet-geladen gebruikersprofielen en sorteer op `LastUseTime`.

```powershell safe
# Alle reguliere, niet-geladen gebruikersprofielen inventariseren
Get-CimInstance -ClassName Win32_UserProfile |
    Where-Object { -not $_.Special -and -not $_.Loaded } |
    Select-Object LocalPath, SID, LastUseTime |
    Sort-Object LastUseTime
```

Controleer daarna met een droge selectie welke profielen ouder zijn dan bijvoorbeeld 90 dagen (en sluit eventuele vaste beheer- of kioskaccounts expliciet uit).

```powershell safe
# Profielen ouder dan 90 dagen selecteren voor controle (alleen lezen)
$grens = (Get-Date).AddDays(-90)
$uitgesloten = @("C:\Users\Administrator", "C:\Users\LokaalBeheer")

Get-CimInstance -ClassName Win32_UserProfile |
    Where-Object {
        -not $_.Special -and
        -not $_.Loaded -and
        $_.LastUseTime -lt $grens -and
        $_.LocalPath -notin $uitgesloten
    } |
    Select-Object LocalPath, LastUseTime
```

Verwijder na controle de geselecteerde profielen veilig via `Remove-CimInstance`. Gebruik eerst `-WhatIf` om de exacte lijst te bevestigen.

```powershell change admin
# Verouderde profielen veilig verwijderen inclusief ProfileList-vermelding
$grens = (Get-Date).AddDays(-90)
$uitgesloten = @("C:\Users\Administrator", "C:\Users\LokaalBeheer")

Get-CimInstance -ClassName Win32_UserProfile |
    Where-Object {
        -not $_.Special -and
        -not $_.Loaded -and
        $_.LocalPath -notin $uitgesloten -and
        $_.LastUseTime -lt $grens
    } |
    Remove-CimInstance -Confirm:$false
```

## Voorbeeld

Hieronder zie je de inventarisatie van verouderde profielen op een gedeeld lokaal werkstation voordat `Remove-CimInstance` wordt gedraaid.

```text output
LocalPath          SID                                             LastUseTime
---------          ---                                             -----------
C:\Users\s.kramer  S-1-5-21-1982736451-2093847123-3918273645-2104  14-06-2026 15:42:10
C:\Users\m.deboer  S-1-5-21-1982736451-2093847123-3918273645-2189  02-07-2026 09:18:44
C:\Users\a.visser  S-1-5-21-1982736451-2093847123-3918273645-2241  11-12-2026 11:05:22
```

De profielen van `s.kramer` en `m.deboer` zijn langer dan 90 dagen niet gebruikt en worden veilig verwijderd, terwijl `a.visser` behouden blijft.

## Veelvoorkomende fouten

- **Mappen rechtstreeks met `Remove-Item C:\Users\naam` verwijderen**: hierdoor blijft de SID-sleutel in `ProfileList` staan en krijgt de gebruiker bij terugkeer een tijdelijk profiel.
- **`Special` niet uitsluiten**: het verwijderen van systeemprofielen kan Windows-services en geplande taken ernstig verstoren.
- **Vertrouwen op `LastUseTime` na een grote Windows-update**: sommige cumulatieve updates of antivirusscanners raken `NTUSER.DAT` aan, waardoor `LastUseTime` tijdelijk recenter lijkt dan de laatste echte aanmelding.

## Controle achteraf

Controleer na het opschonen de vrijgekomen schijfruimte op station `C:` en verifieer dat de verwijderde profielen niet meer in `Win32_UserProfile` voorkomen:

```powershell safe
Get-PSDrive C | Select-Object Name, @{N='VrijGB';E={[math]::Round($_.Free / 1GB, 2)}}
Get-CimInstance -ClassName Win32_UserProfile | Where-Object { -not $_.Special } | Select-Object LocalPath, Loaded
```

---
id: win-acc-uac-elevation-over-the-shoulder
title: Over-the-shoulder (OTS) UAC-verhoging voor beheerders en waarom dagelijks werken als standaardgebruiker werkt
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp hoe Over-the-shoulder UAC-verhoging werkt wanneer je dagelijks als standaardgebruiker werkt en hoe je het UAC-beleid op Windows 11 controleert.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, UAC, PowerShell]
tags: [uac, over-the-shoulder, elevation, least privilege, standaardgebruiker, consentpromptbehavioruser, beveiliging, secure desktop, admin, clientbeheer]
wp: [B1-K1-W1, P2-K1-W2]
related: [windows-uac-prompt-controleren, win-acc-user-rights-assignment-privileges, lokale-gebruikers-groepen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dagelijks werken met een account dat lokaal administrator is, vormt een groot beveiligingsrisico: malware of een gecompromitteerde browser kan met een eenvoudige klik of UAC-bypass volledige systeemrechten verkrijgen. Door dagelijks als standaardgebruiker te werken en alleen bij beheertaken via *Over-the-shoulder (OTS)* UAC-verhoging in te loggen met een apart beheeraccount, pas je het principe van *least privilege* praktisch toe zonder productiviteit te verliezen.

## Belangrijkste onderdelen en UAC-instellingen

Gebruikersaccountbeheer (UAC) kent twee hoofdmechanismen: *Admin Approval Mode* (gesplitst token met ja/nee-prompt voor lokale admins) en *Over-the-shoulder elevation* (wachtwoordprompt voor standaardgebruikers waarbij een beheerder zijn gegevens invoert). De instellingen staan onder `HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System`.

| Registerwaarde | Aanbevolen waarde | Betekenis |
| --- | --- | --- |
| `EnableLUA` | `1` | Schakelt UAC en Admin Approval Mode in (nooit op `0` zetten) |
| `ConsentPromptBehaviorUser` | `1` of `3` | `1` = vragen om referenties op Secure Desktop; `3` = vragen om referenties; `0` = automatisch weigeren |
| `ConsentPromptBehaviorAdmin` | `1` of `2` | `1` = referenties op Secure Desktop; `2` = toestemming op Secure Desktop |
| `PromptOnSecureDesktop` | `1` | Toont de UAC-prompt op een afgeschermd bureaublad tegen UI-spoofing |

Wanneer `ConsentPromptBehaviorUser` op `0` (*Automatically deny elevation requests*) staat, is Over-the-shoulder-verhoging uitgeschakeld. Dat is gebruikelijk op streng beheerde werkplekken waar gebruikers geen eigen software mogen installeren en beheerders via Intune of een apart beheeraccount werken.

## Stappenplan en commando's

Controleer eerst de huidige UAC-configuratie op het Windows 11-werkstation.

```powershell safe
# Huidige UAC-beleidsinstellingen uitlezen
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" |
    Select-Object EnableLUA, ConsentPromptBehaviorAdmin, ConsentPromptBehaviorUser, PromptOnSecureDesktop
```

Controleer of je huidige sessie als standaardgebruiker of met verhoogde rechten draait.

```powershell safe
# Controleren of het huidige proces met Administrator-rechten draait
$identiteit = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal  = [Security.Principal.WindowsPrincipal]$identiteit
[PSCustomObject]@{
    Gebruiker = $identiteit.Name
    IsAdmin   = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}
```

Wanneer je als standaardgebruiker een beheertool wilt starten met OTS-verhoging, roep je het proces aan met `-Verb RunAs` zodat Windows op de Secure Desktop om het aparte beheeraccount vraagt.

```powershell safe
# PowerShell verhoogd starten via Over-the-shoulder UAC-prompt
Start-Process -FilePath "powershell.exe" -Verb RunAs
```

## Voorbeeld

Hieronder zie je de uitvoer van een veilig geconfigureerde werkplek waar de gebruiker dagelijks zonder adminrechten werkt en OTS-verhoging via de Secure Desktop is toegestaan.

```text output
EnableLUA                  : 1
ConsentPromptBehaviorAdmin : 2
ConsentPromptBehaviorUser  : 1
PromptOnSecureDesktop      : 1

Gebruiker            IsAdmin
---------            -------
BEDRIJF\l.vermeer      False
```

Zodra `l.vermeer` een systeemwijziging start, vraagt Windows op het gedimde beveiligde bureaublad om de gebruikersnaam en het wachtwoord van een beheeraccount (zoals een LAPS-account of apart tier-2 werkplekbeheeraccount).

## Veelvoorkomende fouten

- **Inloggen met een Domain Admin-account in een OTS-prompt op een gebruikers-pc**: hierdoor worden gevoelige kerberos- of NTLM-referenties in het geheugen van het werkstation geladen. Gebruik op werkstations uitsluitend een werkplekbeheeraccount of LAPS.
- **`EnableLUA` op `0` zetten om prompts kwijt te raken**: dit schakelt UAC volledig uit en breekt bovendien moderne Windows-apps (UWP/MSIX) die de AppContainer-isolatie van UAC nodig hebben.
- **Vergeten dat netwerkschijven niet zichtbaar zijn in een verhoogde sessie**: een OTS-sessie draait onder een ander gebruikersaccount met een eigen netwerkcontext, waardoor gekoppelde schijfletters van de standaardgebruiker niet zichtbaar zijn.

## Controle achteraf

Controleer na het toepassen van UAC-beleid in het beveiligingslogboek of verhoogde aanmeldingen correct worden geregistreerd (Event ID 4648 bij aanmelden met expliciete referenties):

```powershell safe
Get-WinEvent -FilterHashtable @{LogName = 'Security'; Id = 4648} -MaxEvents 5 |
    Select-Object TimeCreated, Id, Message
```

---
id: win-acc-web-account-manager-wam-sso-cache
title: Web Account Manager (WAM) en Entra ID SSO-tokens op Windows 11 diagnosticeren en herstellen
category: windows
subcategory: Diagnostiek en Herstel
description: Diagnosticeer en herstel vastgelopen Single Sign-On en Microsoft 365-aanmeldlussen op Windows 11 door de Web Account Manager (WAM), TokenBroker en AAD BrokerPlugin te controleren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Microsoft Entra ID, PowerShell]
tags: [wam, web account manager, tokenbroker, aad brokerplugin, sso, prt, entra id, microsoft 365, dsregcmd, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-prt-problemen-diagnose, win-acc-microsoft-account-vs-lokaal-vs-entra, win-acc-cached-logons-offline-aanmelden]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows 11 regelt de Web Account Manager (WAM) de Single Sign-On (SSO) voor Microsoft 365-apps zoals Outlook, Teams en OneDrive. Wanneer WAM of de bijbehorende `Microsoft.AAD.BrokerPlugin` beschadigd raakt, blijven gebruikers hangen in eindeloze aanmeldschermen, krijgen ze foutmeldingen over ontbrekende tokens of werkt Conditional Access niet meer. Met een gerichte diagnose van de `TokenBroker`-service, de PRT-status en de BrokerPlugin herstel je SSO zonder het hele gebruikersprofiel opnieuw aan te maken.

## Belangrijkste onderdelen en componenten

WAM bestaat uit meerdere samenwerkende Windows-onderdelen die elk een eigen controlepunt hebben.

| Onderdeel | Functie | Controlecommando |
| --- | --- | --- |
| `TokenBroker` service | Windows-service die tokenaanvragen tussen apps en identiteitsproviders afhandelt | `Get-Service TokenBroker` |
| `Microsoft.AAD.BrokerPlugin` | Systeem-app die Entra ID-authenticatie en WAM-vensters verzorgt | `Get-AppxPackage Microsoft.AAD.BrokerPlugin` |
| Primary Refresh Token (PRT) | Hoofdtoken voor naadloze SSO en apparaatclaims richting Entra ID | `dsregcmd /status` |
| AAD Operational-logboek | Detailmeldingen bij mislukte tokenvernieuwing of netwerkfouten | `Microsoft-Windows-AAD/Operational` |

Controleer altijd eerst of de klok van het apparaat gelijkloopt en of er geen TLS-inspectie op Microsoft-authenticatie-eindpunten plaatsvindt voordat je lokale pakketten opnieuw registreert.

## Stappenplan en commando's

Controleer eerst de status van het apparaat, de PRT en de `TokenBroker`-service in de context van de getroffen gebruiker.

```cmd safe
dsregcmd /status
```

```powershell safe
# Controleren of de TokenBroker-service draait en de AAD BrokerPlugin aanwezig is
Get-Service -Name TokenBroker | Select-Object Name, Status, StartType
Get-AppxPackage -Name Microsoft.AAD.BrokerPlugin | Select-Object Name, Version, Status
```

Inspecteer daarna de meest recente foutmeldingen in het Microsoft Entra ID-logboek op de client.

```powershell safe
# Recente waarschuwingen en fouten uit het AAD-logboek ophalen
Get-WinEvent -LogName "Microsoft-Windows-AAD/Operational" -MaxEvents 15 |
    Where-Object { $_.LevelDisplayName -in @("Error", "Warning") } |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Als `Microsoft.AAD.BrokerPlugin` ontbreekt, beschadigd is of WAM geen aanmeldvenster meer toont, registreer je de plugin opnieuw binnen de sessie van de getroffen gebruiker en forceer je een PRT-vernieuwing. Sluit eerst Outlook, Teams en OneDrive volledig af.

```powershell change admin
# AAD BrokerPlugin opnieuw registreren in het huidige gebruikersprofiel
$manifest = "$env:windir\SystemApps\Microsoft.AAD.BrokerPlugin_cw5n1h2txyewy\AppxManifest.xml"
if (Test-Path $manifest) {
    Add-AppxPackage -Register $manifest -DisableDevelopmentMode
}
```

```cmd safe
dsregcmd /refreshprt
```

## Voorbeeld

Hieronder zie je een gezonde status van de SSO-componenten na het opnieuw registreren van de plugin en verversen van de PRT.

```text output
Name        Status  StartType
----        ------  ---------
TokenBroker Running Manual

Name                       Version          Status
----                       -------          ------
Microsoft.AAD.BrokerPlugin 1000.19580.1000.0 Ok

AzureAdPrt : YES
AzureAdPrtUpdateTime : 2026-12-15 08:41:12.000 UTC
```

Zowel `TokenBroker` als `Microsoft.AAD.BrokerPlugin` zijn gezond en `AzureAdPrt : YES` bevestigt dat SSO-tokens weer actief worden uitgegeven.

## Veelvoorkomende fouten

- **`Add-AppxPackage` uitvoeren onder een ander beheeraccount**: de herregistratie van `Microsoft.AAD.BrokerPlugin` werkt per gebruikersprofiel. Voer het commando uit in de sessie van de getroffen gebruiker (niet onder het profiel van een los adminaccount).
- **WAM uitschakelen via registerhacks in Office**: het uitschakelen van WAM (`DisableADALatopWAMOverride`) omzeilt moderne beveiliging en zorgt er vaak voor dat Conditional Access het apparaat niet meer als compliant herkent.
- **Vergeten Office-apps eerst te sluiten**: zolang Teams, Outlook of OneDrive nog op de achtergrond draaien, blijven bestanden in de lokale TokenBroker-cache vergrendeld.

## Controle achteraf

Start Microsoft Teams of Outlook opnieuw en controleer of de gebruiker zonder herhaalde wachtwoordprompt wordt aangemeld. Verifieer daarna met `dsregcmd /status` dat `AzureAdPrtUpdateTime` een recent tijdstip toont en dat er geen nieuwe fouten in `Microsoft-Windows-AAD/Operational` verschijnen.

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-AAD/Operational" -MaxEvents 5 |
    Select-Object TimeCreated, Id, LevelDisplayName
```

---
id: win-acc-kiosk-multi-app-assigned-access
title: Multi-app kioskmodus op Windows 11 configureren met Assigned Access XML en Shell Launcher
category: windows
subcategory: Apparaatbeheer en Intune
description: Configureer een afgeschermde multi-app kiosk op Windows 11 met Assigned Access XML of Shell Launcher en controleer de actieve kioskconfiguratie met PowerShell.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Assigned Access, PowerShell]
tags: [kiosk, multi-app kiosk, assigned access, shell launcher, xml, mdm, intune, autologon, windows 11, apparaatbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-assigned-access-kiosk-plannen, lokale-gebruikers-groepen, win-acc-builtin-administrator-guest-status]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard Windows 11-werkplek biedt gebruikers toegang tot Instellingen, Verkenner, de opdrachtprompt en het configuratiescherm. Voor informatiezuilen, balie-pc's of gedeelde winkelterminals wil je een *multi-app kiosk* inrichten waarbij uitsluitend vooraf goedgekeurde applicaties beschikbaar zijn. Op Windows 11 gebruik je hiervoor een Assigned Access XML-configuratie (voor een beperkt Startmenu met meerdere apps) of Shell Launcher (voor een eigen Win32-shell).

## Belangrijkste onderdelen en keuzecriteria

Kies het juiste kioskmechanisme op basis van het type applicatie en de Windows 11-editie.

| Mechanisme | Geschikt voor | Windows 11-editie | Belangrijkste kenmerk |
| --- | --- | --- | --- |
| Multi-app Assigned Access | Meerdere UWP- en Win32-apps in een afgeschermd Startmenu | Pro, Enterprise, Education | Gebruikt Assigned Access XML (v2-schema voor Windows 11) via Intune of WMI Bridge |
| Shell Launcher v2 | Eén eigen Win32- of UWP-applicatie als volledige vervanging van `explorer.exe` | Enterprise, Education | Vereist het optionele Windows-onderdeel `Client-EmbeddedShellLauncher` |
| AutoLogonAccount | Onbeheerde kiosken zonder wachtwoordinvoer | Alle ondersteunde edities | Maakt automatisch een lokaal standaardaccount (`KioskUser0`) aan |

Let op: het Windows 10-XML-schema met `StartLayout` werkt niet op Windows 11. Op Windows 11 gebruik je het v2-schema met `PinnedList` en de namespace `http://schemas.microsoft.com/AssignedAccess/2020/config`.

## Stappenplan en commando's

Hieronder zie je de kernstructuur van een Windows 11 Multi-App Assigned Access XML-configuratie die Microsoft Edge en Kladblok toestaat met een automatisch aanmeldend kioskaccount.

```text
<AssignedAccessConfiguration
  xmlns="http://schemas.microsoft.com/AssignedAccess/2017/config"
  xmlns:win11="http://schemas.microsoft.com/AssignedAccess/2020/config">
  <Profiles>
    <Profile Id="{9A2A490F-10F6-4764-974A-43B19E722C23}">
      <AllAppsList>
        <AllowedApps>
          <App DesktopAppPath="%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" />
          <App DesktopAppPath="%windir%\system32\notepad.exe" />
        </AllowedApps>
      </AllAppsList>
      <win11:StartPins>
        <![CDATA[{"pinnedList":[{"desktopAppLink":"%ALLUSERSPROFILE%\\Microsoft\\Windows\\Start Menu\\Programs\\Microsoft Edge.lnk"}]}]]>
      </win11:StartPins>
      <Taskbar ShowTaskbar="true" />
    </Profile>
  </Profiles>
  <Configs>
    <Config>
      <AutoLogonAccount win11:DisplayName="Balie Kiosk" />
      <DefaultProfile Id="{9A2A490F-10F6-4764-974A-43B19E722C23}" />
    </Config>
  </Configs>
</AssignedAccessConfiguration>
```

Op een uitgerolde Windows 11-client controleer je via CIM of de Assigned Access-configuratie correct is ontvangen via Intune/MDM.

```powershell safe
# Actieve Assigned Access MDM-configuratie uitlezen
Get-CimInstance -Namespace "root\cimv2\mdm\dmmap" -ClassName "MDM_AssignedAccess" |
    Select-Object InstanceID, Configuration
```

Gebruik je in plaats daarvan Shell Launcher v2 op Windows 11 Enterprise/Education, controleer dan eerst of het vereiste Windows-onderdeel is ingeschakeld.

```powershell safe
# Controleren of Shell Launcher is geïnstalleerd
Get-WindowsOptionalFeature -Online -FeatureName "Client-EmbeddedShellLauncher" |
    Select-Object FeatureName, State
```

```powershell change admin
# Shell Launcher inschakelen op Windows 11 Enterprise/Education
Enable-WindowsOptionalFeature -Online -FeatureName "Client-EmbeddedShellLauncher" -All -NoRestart
```

## Voorbeeld

Hieronder zie je de uitvoer van de controle op een Windows 11 Enterprise-kiosk waarop Assigned Access via Intune is toegepast.

```text output
InstanceID     Configuration
----------     -------------
AssignedAccess <AssignedAccessConfiguration xmlns="http://schemas.microsoft.com/AssignedAccess/2017/config"...

FeatureName                    State
-----------                    -----
Client-EmbeddedShellLauncher   Enabled
```

Zodra `Configuration` gevuld is en het apparaat herstart, meldt Windows automatisch aan met het kioskaccount en worden alleen de toegestane apps getoond.

## Veelvoorkomende fouten

- **Windows 10 XML gebruiken op Windows 11**: het oude `<StartLayout>`-element wordt op Windows 11 genegeerd of afgekeurd, waardoor het Startmenu leeg blijft of de hele kioskconfiguratie faalt. Gebruik altijd `<win11:StartPins>`.
- **Ongeldig pad of ontbrekende `.lnk`-snelkoppeling**: als het pad in `AllowedApps` of `desktopAppLink` niet exact bestaat op het doelsysteem, verschijnt de app niet in het kiosk-Startmenu.
- **Shell Launcher proberen te activeren op Windows 11 Pro**: `Client-EmbeddedShellLauncher` is alleen beschikbaar op Windows 11 Enterprise, Education en IoT Enterprise.

## Controle achteraf

Inspecteer na het uitrollen en herstarten de Assigned Access-logboeken om te bevestigen dat de XML zonder schema- of rechtenfouten is toegepast:

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-AssignedAccess/Admin" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```
