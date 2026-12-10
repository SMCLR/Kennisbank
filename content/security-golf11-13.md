---
id: ransomware-voorboden-herkennen-schaduwkopieen
title: Voorboden van ransomware herkennen: gewiste schaduwkopieën, gestopte back-ups en massale hernoemingen
category: security
subcategory: detectie
description: Signalen die vaak vlak vóór of tijdens versleuteling optreden en de logbronnen waarmee je ze op tijd opmerkt.
kind: reference
platform: Windows Server en Windows 11
difficulty: gemiddeld
tech: [Windows Event Log, Microsoft Defender]
tags: [ransomware, schaduwkopieën, vssadmin, detectie, back-up, event 4688]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aanvallers saboteren meestal eerst het herstel en versleutelen daarna. Wie dat eerste deel ziet, kan een systeem nog isoleren voordat de schade compleet is.

## Signalen en logbronnen

| Signaal | Waaraan je het ziet | Logbron |
|---|---|---|
| Schaduwkopieën wissen | `vssadmin delete shadows`, `wmic shadowcopy delete` | Security 4688, Sysmon 1 |
| Back-upcatalogus wissen | `wbadmin delete catalog` | Security 4688, Sysmon 1 |
| Herstelopties uitzetten | `bcdedit /set {default} recoveryenabled no` | Security 4688, Sysmon 1 |
| Back-up- of databaseservices stoppen | Meerdere services kort na elkaar gestopt | System 7036, back-upconsole |
| Sporen wissen | Auditlog leeggemaakt | Security 1102, System 104 |
| Massale hernoemingen | Veel bestanden met nieuwe, onbekende extensie | EDR, FSRM-bestandsscreening |
| Geblokkeerde schrijfactie | Controlled folder access grijpt in | Defender Operational 1123 |

## Logging aanzetten

Zonder opdrachtregel in event 4688 zie je alleen dat `vssadmin.exe` startte. Zet in een GPO aan:

1. Geavanceerd auditbeleid: **Detailed Tracking > Audit Process Creation** (Success).
2. **Computer Configuration > Administrative Templates > System > Audit Process Creation > Include command line in process creation events**.

## Zoeken

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4688; StartTime=(Get-Date).AddDays(-1)} |
  Where-Object Message -match 'delete\s+shadows|shadowcopy\s+delete|delete\s+catalog|recoveryenabled\s+no' |
  Select-Object TimeCreated, MachineName, Message
```

Stuur de events centraal door (SIEM of Windows Event Forwarding): een aanvaller kan lokale logs wissen.

## Reageren

- Isoleer het systeem van het netwerk (EDR-isolatie of kabel eruit); niet uitzetten zonder overleg.
- Controleer of de back-ups en de back-upserver intact zijn en scherm ze af.
- Blokkeer het gebruikte account en meld het als security-incident.

> [!WAARSCHUWING] Sommige beheer- en back-upsoftware ruimt zelf schaduwkopieën op. Leg die uitzonderingen vast op proces en account, niet door de hele detectie uit te zetten.

## Controle achteraf

1. Een testproces (bijvoorbeeld `vssadmin list shadows`) verschijnt met volledige opdrachtregel in event 4688.
2. De alertregel heeft een eigenaar en is ook buiten kantoortijd belegd.
3. Events van servers komen aantoonbaar binnen op het centrale logplatform.

---
id: teams-phishing-externe-tenants-beperken
title: Phishing via Microsoft Teams-chats van externe organisaties beperken
category: security
subcategory: microsoft 365
description: Hoe aanvallers via externe Teams-chats een nep-helpdesk spelen en hoe je externe toegang en gebruikersgedrag daarop inricht.
kind: procedure
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Teams, PowerShell]
tags: [teams phishing, externe toegang, federatie, nep helpdesk, quick assist, social engineering]
wp: [P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat onbekende externe accounts medewerkers vrij kunnen benaderen. Een bekend scenario: de aanvaller noemt zich "IT Helpdesk", belt of chat via Teams en vraagt de gebruiker om Quick Assist of een ander hulpprogramma te starten, of om een MFA-verzoek goed te keuren. Vaak gaat daar een golf spammail aan vooraf, zodat de "hulp" welkom is.

## Instellingen kiezen

In het Teams-beheercentrum onder **Users > External access** (Externe toegang):

| Keuze | Effect | Wanneer |
|---|---|---|
| Alleen toegestane domeinen | Chat alleen met vooraf opgegeven partners | Vaste samenwerkingspartners |
| Specifieke domeinen blokkeren | Alles open behalve de lijst | Beperkte bescherming |
| Alle externe domeinen blokkeren | Geen federatiechat | Geen externe chat nodig |

Zet daarnaast contact met niet-beheerde (persoonlijke) Teams-accounts uit als de organisatie dat niet nodig heeft.

## Via PowerShell

```powershell
Connect-MicrosoftTeams
Get-CsTenantFederationConfiguration |
  Format-List AllowFederatedUsers, AllowedDomains, BlockedDomains, AllowTeamsConsumer, AllowTeamsConsumerInbound

# Persoonlijke Teams-accounts weren
Set-CsTenantFederationConfiguration -AllowTeamsConsumer $false -AllowTeamsConsumerInbound $false

# Alleen deze partnerdomeinen toestaan
Set-CsTenantFederationConfiguration -AllowedDomainsAsAList @('partner.example','leverancier.example')
```

> [!WAARSCHUWING] Een toegestane-domeinenlijst verbreekt chats met alle andere organisaties. Inventariseer eerst met de afdelingen welke partners nodig zijn.

## Gebruikers en werkplek

- Spreek af hoe de eigen helpdesk contact opneemt en dat die nooit vanuit een externe tenant chat.
- Leer gebruikers de markering **Extern** herkennen en bij twijfel op een bekend nummer terug te bellen.
- Laat verdachte chats melden en blokkeren.
- Beperk hulpprogramma's voor overname op afstand die niet worden gebruikt, bijvoorbeeld met applicatiebeheer via Intune of AppLocker.
- Met Defender for Office 365 zijn extra beveiligingen voor Teams-berichten en -links beschikbaar; controleer wat in je licentie zit.

## Controle achteraf

1. Een testaccount uit een niet-toegestane tenant kan geen chat starten.
2. Een toegestane partner kan dat nog wel (wijzigingen kunnen enkele uren duren).
3. De helpdeskprocedure is gepubliceerd en bekend bij gebruikers.

---
id: online-vergaderingen-beveiligen-lobby-opname
title: Online vergaderingen beveiligen: lobby, deelnemersrechten en opnames
category: security
subcategory: microsoft 365
description: Vergaderinstellingen in Teams tegen ongenode gasten, ongewenst scherm delen en onbedoeld gedeelde opnames.
kind: procedure
platform: Microsoft 365
difficulty: beginner
tech: [Microsoft Teams, PowerShell]
tags: [lobby, vergaderbeleid, scherm delen, opname, anonieme deelnemers, presentator]
wp: [P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Alleen de bedoelde mensen komen binnen, alleen aangewezen personen presenteren en opnames blijven bij de juiste doelgroep.

## Aanbevolen uitgangspunten

| Instelling | Veilige standaard |
|---|---|
| Wie de lobby mag overslaan | Mensen in de organisatie, zonder gasten |
| Inbellers lobby overslaan | Uit |
| Wie mag presenteren | Alleen organisator, die zelf kan verruimen |
| Externen besturing geven of vragen | Uit |
| Anonieme deelname | Alleen als webinars of klantgesprekken dit vragen |
| Vervaltermijn opnames | Passend bij het bewaarbeleid |

## Beleid instellen

In het Teams-beheercentrum onder **Meetings > Meeting policies**, of met PowerShell:

```powershell
Connect-MicrosoftTeams
Set-CsTeamsMeetingPolicy -Identity Global `
  -AutoAdmittedUsers 'EveryoneInCompanyExcludingGuests' `
  -AllowPSTNUsersToBypassLobby $false `
  -DesignatedPresenterRoleMode 'OrganizerOnlyUserOverride' `
  -AllowExternalParticipantGiveRequestControl $false `
  -NewMeetingRecordingExpirationDays 60
```

`Global` geldt voor iedereen zonder eigen beleid. Controleer met `Get-CsTeamsMeetingPolicy` of groepen een afwijkend beleid hebben.

## Per gevoelige vergadering

- Controleer vooraf de vergaderopties: lobby, presentatoren, chat en opnemen.
- Stuur de deelnamelink niet door naar openbare kanalen of websites.
- Laat in de lobby alleen herkenbare namen toe.
- Vergrendel de vergadering zodra iedereen aanwezig is.
- Verwijder een ongenode deelnemer direct en meld het.

## Opnames en transcripten

Een opname van een gewone vergadering komt in OneDrive van degene die de vergadering organiseert; bij een kanaalvergadering in de SharePoint-site van het team. Kanaalleden kunnen die laatste dus ook zien. Neem alleen op met een doel, meld dit aan deelnemers en deel via specifieke personen in plaats van een brede koppeling.

## Controle achteraf

1. Een externe testdeelnemer belandt in de lobby en kan niet presenteren.
2. Een nieuwe testopname toont de juiste vervaldatum.
3. De rechten op de opname bevatten alleen de bedoelde personen.

---
id: entra-beheerrollen-global-admin-beperken
title: Beheerrollen in Microsoft Entra: Global Administrators beperken en rollen fijnmazig toewijzen
category: security
subcategory: identiteit en toegang
description: Waarom je weinig Global Administrators wilt en welke ingebouwde rollen je voor dagelijkse taken gebruikt.
kind: reference
platform: Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Graph PowerShell]
tags: [global administrator, rollen, least privilege, pim, break glass, rbac]
wp: [P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Global Administrator kan vrijwel alles in de tenant, inclusief het toekennen van rechten en het aanpassen van beveiligingsbeleid. Eén gephisht account raakt dan de hele omgeving. Microsoft adviseert minder dan vijf Global Administrators.

## Taak en passende rol

| Taak | Rol |
|---|---|
| Gebruikers en groepen beheren | User Administrator |
| Wachtwoordreset voor gewone gebruikers | Helpdesk Administrator |
| MFA-methoden van niet-beheerders resetten | Authentication Administrator |
| Licenties toewijzen | License Administrator |
| Postbussen en mailstroom | Exchange Administrator |
| Apparaten en beleid | Intune Administrator |
| Conditional Access | Conditional Access Administrator |
| Rollen toekennen | Privileged Role Administrator |
| Alleen meekijken | Global Reader |

## Aanpak

1. Inventariseer wie nu Global Administrator is, inclusief serviceaccounts en applicaties.
2. Bepaal per persoon de werkelijke taken en wijs de kleinste passende rol toe.
3. Gebruik aparte, cloud-only beheeraccounts zonder mailbox voor dagelijks werk.
4. Houd twee noodaccounts (break glass) met sterke, phishingbestendige aanmelding en bewaak elke aanmelding daarvan.
5. Maak rollen met Privileged Identity Management tijdelijk activeerbaar (vereist Entra ID P2 of Entra ID Governance).
6. Verwijder pas daarna de overbodige toewijzingen.

## Huidige leden opvragen

```powershell
Connect-MgGraph -Scopes 'RoleManagement.Read.Directory','User.Read.All'
$rol = Get-MgDirectoryRole -Filter "roleTemplateId eq '62e90394-69f5-4237-9190-012177145e10'"
Get-MgDirectoryRoleMember -DirectoryRoleId $rol.Id |
  ForEach-Object { $_.AdditionalProperties['userPrincipalName'] }
```

Dit toont actieve leden. Controleer in aanmerking komende (eligible) toewijzingen apart in PIM. Een lege regel kan een groep of applicatie zijn; zoek die op via **Roles & admins** in het Entra-beheercentrum.

> [!WAARSCHUWING] Verwijder nooit de laatste werkende beheertoegang. Test de noodaccounts voordat je rechten afbouwt.

## Controle achteraf

1. Het aantal Global Administrators is lager dan vijf en elk heeft een reden.
2. Beheerders kunnen hun dagelijkse taken met de nieuwe rol uitvoeren.
3. Er staat een terugkerende rollenreview in de agenda.

---
id: entra-authentication-strengths-phishingbestendig
title: Authentication strengths in Entra: phishingbestendige MFA afdwingen voor gevoelige toegang
category: security
subcategory: identiteit en toegang
description: Met authentication strengths in Conditional Access bepalen welke MFA-methoden voor beheerders of gevoelige apps gelden.
kind: procedure
platform: Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, Conditional Access]
tags: [authentication strength, phishingbestendig, fido2, conditional access, mfa, beheerders]
wp: [P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De gewone eis "MFA verplicht" accepteert ook sms of een pushmelding, die via een nagemaakte aanmeldpagina of door misleiding te misbruiken zijn. Een authentication strength legt vast welke methodecombinaties voldoen. Hiervoor is minimaal Entra ID P1 nodig.

## Ingebouwde sterktes

| Sterkte | Voorbeelden van toegestane methoden |
|---|---|
| Multifactor authentication | Wachtwoord plus sms, spraak of Authenticator; ook sterkere methoden |
| Passwordless MFA | Telefoonaanmelding met Authenticator en phishingbestendige methoden |
| Phishing-resistant MFA | FIDO2-sleutel of passkey, Windows Hello for Business, certificaatverificatie (multifactor) |

Een eigen sterkte maak je onder **Authentication methods > Authentication strengths**, bijvoorbeeld alleen FIDO2-sleutels.

## Stappen

1. Zet de benodigde methoden aan in het beleid voor authenticatiemethoden.
2. Laat de doelgroep de methode registreren; gebruik zo nodig een Temporary Access Pass.
3. Maak een Conditional Access-beleid voor de beheerrollen of de gevoelige app.
4. Sluit de noodaccounts uit volgens je break-glassprocedure en beveilig die apart.
5. Kies bij **Grant** de optie **Require authentication strength** en selecteer **Phishing-resistant MFA**.
6. Start in **Report-only** en bekijk de aanmeldlogboeken.
7. Zet het beleid op **On**.

## Aandachtspunten

- **Require multifactor authentication** en **Require authentication strength** kun je niet samen in één beleid gebruiken.
- Controleer of werkstations, mobiele apparaten en beheertools de gekozen methode ondersteunen.
- Gasten voldoen niet automatisch; dat hangt af van de methode en de cross-tenant vertrouwensinstellingen.
- Regel een tweede sleutel per beheerder voor verlies of defect.

> [!WAARSCHUWING] Zet je de eis aan voordat iedereen een geschikte methode heeft, dan sluit je beheerders buiten.

## Controle achteraf

1. Een testbeheerder met alleen pushmelding wordt geweigerd of moet registreren.
2. Aanmelden met een FIDO2-sleutel lukt.
3. De aanmeldlogboeken tonen het beleid als geslaagd bij echte aanmeldingen.

---
id: entra-continuous-access-evaluation-tokens
title: Continuous Access Evaluation en tokenlevensduur in Microsoft Entra
category: security
subcategory: identiteit en toegang
description: Hoe CAE toegang snel intrekt na blokkeren of wachtwoordwijziging en wat dit betekent voor tokens en apps.
kind: concept
platform: Microsoft Entra ID
difficulty: gevorderd
tech: [Microsoft Entra ID, Microsoft Graph PowerShell]
tags: [cae, access token, tokenlevensduur, sessie intrekken, conditional access, offboarding]
wp: [P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een geblokkeerd account soms nog even toegang houdt, en wat CAE daaraan verandert.

## Het probleem

Een access token is een toegangsbewijs dat de dienst zelf controleert, zonder steeds bij Entra na te vragen. Zonder CAE blijft het geldig tot het verloopt, standaard ongeveer 60 tot 90 minuten. Intrekken van het refresh token voorkomt alleen nieuwe access tokens.

## Wat CAE doet

Bij CAE houden client en dienst rekening met signalen van Entra. De dienst kan een nog niet verlopen token weigeren, waarna de client opnieuw moet aanmelden. Omdat dit kan, mogen deze tokens langer geldig zijn (tot ongeveer 28 uur).

| Gebeurtenis | Gevolg |
|---|---|
| Account uitgeschakeld of verwijderd | Toegang wordt ingetrokken |
| Wachtwoord gewijzigd of gereset | Opnieuw aanmelden |
| MFA ingeschakeld voor de gebruiker | Opnieuw aanmelden |
| Beheerder trekt sessies in | Opnieuw aanmelden |
| Hoog gebruikersrisico | Intrekking bij ondersteunende diensten |
| Netwerklocatie wijzigt | Locatiebeleid wordt opnieuw toegepast |

De doorwerking van kritieke gebeurtenissen is bijna direct, maar kan tot ongeveer 15 minuten duren.

## Ondersteuning

Onder meer Exchange Online, SharePoint Online, Teams en Microsoft Graph, met recente Office-, Outlook-, Teams- en OneDrive-clients. Niet elke gebeurtenis werkt bij elke dienst. Apps van derden doen alleen mee als ze CAE ondersteunen; anders geldt de gewone tokenlevensduur of de eigen sessie van de app.

## Account snel afsluiten

```powershell
Connect-MgGraph -Scopes 'User.ReadWrite.All'
Update-MgUser -UserId 'j.jansen@contoso.nl' -AccountEnabled:$false
Revoke-MgUserSignInSession -UserId 'j.jansen@contoso.nl'
```

Bij gesynchroniseerde accounts schakel je het account ook in Active Directory uit, anders kan de synchronisatie je wijziging terugzetten.

## Instellen

CAE staat standaard aan. Onder de sessie-instellingen van Conditional Access kun je het aanpassen, bijvoorbeeld locatiebeleid strikt afdwingen. Wil je gebruikers vaker laten aanmelden, gebruik dan **Sign-in frequency**; verwar dat niet met de levensduur van een access token.

## Controle achteraf

1. Aanmeldlogboeken tonen bij ondersteunde clients dat een CAE-token is uitgegeven.
2. Na het intrekken van een testaccount vraagt Outlook binnen enkele minuten om aanmelding.
3. Apps zonder CAE staan in de offboardingprocedure met hun eigen afmeldstap.

---
id: entra-connect-server-tier0-beveiligen
title: De Entra Connect-server beveiligen als tier 0-systeem
category: security
subcategory: identiteit en toegang
description: Waarom de synchronisatieserver net zo gevoelig is als een domeincontroller en welke hardening daarbij hoort.
kind: procedure
platform: Windows Server, Microsoft Entra Connect Sync
difficulty: gevorderd
tech: [Microsoft Entra Connect, Active Directory]
tags: [entra connect, tier 0, hardening, dcsync, hybride identiteit, msol account]
wp: [P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De server met Entra Connect Sync verbindt on-premises AD met de cloud. Bij wachtwoordhashsynchronisatie mag het AD-connectoraccount mapwijzigingen repliceren, inclusief geheimen. Wie lokaal beheerder op deze server is, kan de opgeslagen aanmeldgegevens misbruiken en daarmee het domein en gekoppelde cloudobjecten raken.

## Maatregelen

1. Gebruik een eigen server zonder andere rollen of software.
2. Plaats het computerobject in een tier 0-OU met dezelfde GPO-bescherming als domeincontrollers.
3. Beperk lokale Administrators en **ADSyncAdmins** tot tier 0-beheerders.
4. Sta beheer alleen toe vanaf een beheerwerkstation (PAW).
5. Geen webbrowsen of mail; beperk uitgaand verkeer tot de door Microsoft gedocumenteerde eindpunten.
6. Houd Windows en Entra Connect actueel en installeer EDR.
7. Behandel back-ups, snapshots en de hypervisor van deze VM ook als tier 0.
8. Bescherm een staging server op dezelfde manier.

## Controleren wie rechten heeft

```powershell
Get-LocalGroupMember -Group 'Administrators'
Get-LocalGroupMember -Group 'ADSyncAdmins'
Get-ADUser -LDAPFilter '(sAMAccountName=MSOL_*)' -Properties Description, whenCreated
dsacls 'DC=contoso,DC=local' | Select-String 'Replicating Directory Changes'
```

`MSOL_`-accounts worden bij een snelle installatie aangemaakt; bij een aangepaste installatie kan een andere naam gebruikt zijn. Ruim oude connectoraccounts met replicatierechten op nadat je zeker weet dat ze niet meer in gebruik zijn.

## RDP beperken

Beperk de ingebouwde regels tot het beheersubnet (naam geldt voor Engelstalige Windows):

```powershell
Set-NetFirewallRule -DisplayGroup 'Remote Desktop' -RemoteAddress '10.0.10.0/24'
```

Andere toestaanregels voor poort 3389 blijven gelden, dus controleer die ook.

> [!WAARSCHUWING] Test de firewallwijziging met consoletoegang achter de hand, zodat je jezelf niet buitensluit.

## Controle achteraf

1. RDP lukt vanaf het beheerwerkstation en niet vanaf een gewone werkplek.
2. `Get-ADSyncScheduler` toont een actieve synchronisatiecyclus en de laatste runs slagen.
3. Alleen verwachte accounts hebben lokale beheer- en replicatierechten.

---
id: machineaccountquota-domein-join-beperken
title: MachineAccountQuota verlagen: bepalen wie computers aan het domein toevoegt
category: security
subcategory: active directory
description: Waarom gewone gebruikers standaard tien computers mogen toevoegen, welk risico dat geeft en hoe je dit beperkt.
kind: procedure
platform: Active Directory Domain Services
difficulty: gemiddeld
tech: [Active Directory, PowerShell]
tags: [machineaccountquota, domain join, computeraccount, delegatie, rbcd, hardening]
wp: [P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Alleen aangewezen beheerders of een join-account maken computeraccounts aan.

## Het risico

Het domeinattribuut `ms-DS-MachineAccountQuota` staat standaard op 10 en het gebruikersrecht **Add workstations to domain** is standaard toegekend aan Authenticated Users. Iedere gebruiker, dus ook een aanvaller met een gestolen account, kan een computeraccount met zelfgekozen wachtwoord aanmaken. Zo'n account is een bouwsteen voor onder meer misbruik van resource-based constrained delegation.

## Huidige situatie

```powershell
$dn = (Get-ADDomain).DistinguishedName
Get-ADObject -Identity $dn -Properties 'ms-DS-MachineAccountQuota' |
  Select-Object 'ms-DS-MachineAccountQuota'

# Computers die via het quotum zijn aangemaakt
Get-ADComputer -LDAPFilter '(ms-DS-CreatorSID=*)' -Properties 'ms-DS-CreatorSID', whenCreated |
  Select-Object Name, whenCreated, @{n='Maker';e={$_.'ms-DS-CreatorSID'}}
```

Zoek uit wie en welke processen (imaging, deployment) hier gebruik van maken.

## Beperken

1. Maak een groep, bijvoorbeeld `GG-DomainJoin`.
2. Delegeer die groep het aanmaken van computerobjecten op de doel-OU:

```powershell
dsacls 'OU=Werkplekken,DC=contoso,DC=local' /I:T /G 'CONTOSO\GG-DomainJoin:CC;computer'
```

3. Zet het quotum op 0:

```powershell
Set-ADDomain -Identity (Get-ADDomain) -Replace @{'ms-DS-MachineAccountQuota'='0'}
```

4. Beperk eventueel ook het gebruikersrecht in de **Default Domain Controllers Policy** onder User Rights Assignment.

## Aandachtspunten

- Delegatie op de OU staat los van het quotum en blijft dus werken.
- Join in de juiste OU, bijvoorbeeld met `Add-Computer -DomainName contoso.local -OUPath 'OU=Werkplekken,DC=contoso,DC=local'`.
- Hergebruik van een bestaand computeraccount is sinds recente Windows-updates extra beperkt. Alleen het aanmaakrecht is daarvoor niet altijd genoeg.

## Controle achteraf

1. Een gewone testgebruiker kan geen computer meer toevoegen.
2. Een lid van `GG-DomainJoin` kan dat wel in de doel-OU.
3. Nieuwe computeraccounts (event 4741 op de DC) zijn alleen door verwachte accounts aangemaakt.

---
id: ad-wachtwoordaudit-dsinternals-gedeelde-wachtwoorden
title: Wachtwoordkwaliteit in AD auditen met DSInternals
category: security
subcategory: active directory
description: Gedeelde, lege en zwakke wachtwoorden en accounts zonder wachtwoordverloop zorgvuldig opsporen in een eigen domein.
kind: procedure
platform: Active Directory Domain Services
difficulty: gevorderd
tech: [DSInternals, PowerShell]
tags: [dsinternals, wachtwoordaudit, test-passwordquality, gedeelde wachtwoorden, zwakke wachtwoorden, nt hash]
wp: [P2-K2-W1]
status: general
source: DSInternals | https://github.com/MichaelGrafnetter/DSInternals | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zichtbaar maken welke accounts risico lopen, zonder wachtwoorden te achterhalen of te verspreiden. De module vergelijkt de wachtwoordhashes in AD onderling en met een lijst verboden wachtwoorden.

## Voorwaarden

> [!GEVAAR] Deze audit leest de wachtwoordhashes van het hele domein. Voer haar alleen uit met schriftelijke toestemming, in een eigen domein. Ongeautoriseerd gebruik is strafbaar.

- Een account met replicatierechten (bijvoorbeeld Domain Admin).
- Een vertrouwde tier 0-beheerserver; geen gewone werkplek.
- Vooraf gemeld bij het securityteam: replicatie vanaf een niet-DC lijkt op een DCSync-aanval en geeft terecht alarm.
- Afspraak over wie het rapport ziet en wanneer het wordt vernietigd.

## Uitvoeren

```powershell
Install-Module DSInternals
Import-Module DSInternals, ActiveDirectory

Get-ADReplAccount -All -Server 'dc01.contoso.local' -NamingContext 'DC=contoso,DC=local' |
  Test-PasswordQuality -WeakPasswordsFile 'C:\Audit\verboden.txt'
```

Het bestand bevat per regel een te weren wachtwoord, zoals organisatienaam met jaartal of seizoen. Bewaar de ruwe uitvoer van `Get-ADReplAccount` nooit; leid alleen door naar de test.

## Uitkomsten opvolgen

| Bevinding | Actie |
|---|---|
| Leeg of niet verplicht wachtwoord | Direct instellen en vlag verwijderen |
| Wachtwoord op de verboden lijst | Wijziging afdwingen |
| Groepen met hetzelfde wachtwoord | Eerst beheer- en serviceaccounts scheiden |
| Wachtwoord verloopt nooit | Reden vastleggen; serviceaccounts naar gMSA |
| LM-hashes aanwezig | Opslag uitschakelen en wachtwoord wijzigen |

## Zonder hashes te lezen

Voor alleen de accountvlaggen is geen replicatie nodig:

```powershell
Get-ADUser -Filter 'Enabled -eq $true -and (PasswordNeverExpires -eq $true -or PasswordNotRequired -eq $true)' `
  -Properties PasswordNeverExpires, PasswordNotRequired, PasswordLastSet |
  Select-Object SamAccountName, PasswordNeverExpires, PasswordNotRequired, PasswordLastSet
```

## Controle achteraf

1. Het rapport bevat alleen accountnamen en bevindingen en staat afgeschermd.
2. Gevonden accounts hebben een eigenaar en deadline.
3. Een herhaalde meting laat minder bevindingen zien.

---
id: pingcastle-ad-beveiligingscheck
title: Een Active Directory-beveiligingscheck uitvoeren met PingCastle
category: security
subcategory: active directory
description: Een PingCastle-rapport draaien, de risicoscores lezen en de belangrijkste bevindingen prioriteren.
kind: procedure
platform: Active Directory Domain Services
difficulty: gemiddeld
tech: [PingCastle, Active Directory]
tags: [pingcastle, ad audit, healthcheck, risicoscore, hardening, rapportage]
wp: [P2-K2-W1]
status: general
source: PingCastle | https://www.pingcastle.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In korte tijd een overzicht krijgen van zwakke plekken in AD, als nulmeting en om verbetering te volgen.

## Voorbereiding

- Vraag toestemming van de eigenaar van het domein en meld de scan bij het securityteam.
- Download alleen van de officiële website en controleer de licentievoorwaarden; commercieel gebruik, zoals audits voor klanten, vraagt een betaalde licentie.
- Een gewoon domeinaccount is voor het basisrapport meestal voldoende.

## Rapport maken

Voer uit vanuit de uitgepakte map op een domeinlid:

```powershell
.\PingCastle.exe --healthcheck --server contoso.local
```

Zonder parameters start een menu met dezelfde mogelijkheid. Het resultaat is een HTML-rapport en een XML-bestand met de domeinnaam in de bestandsnaam.

## Scores lezen

Hoe lager de score, hoe beter. Er zijn vier onderdelen van 0 tot 100:

| Onderdeel | Gaat over |
|---|---|
| Stale Objects | Verouderde accounts, computers en protocollen |
| Privileged Accounts | Omvang en bescherming van beheerrechten |
| Trusts | Risico's van vertrouwensrelaties |
| Anomalies | Afwijkende of onveilige configuratie |

De totaalscore is de hoogste van de vier, geen gemiddelde. Eén slecht onderdeel bepaalt dus het beeld.

## Prioriteren

1. Eerst bevindingen waarmee een gewone gebruiker beheerrechten kan krijgen.
2. Daarna onnodige leden van beheergroepen en zwak beschermde beheeraccounts.
3. Vervolgens verouderde protocollen, na meting wie ze nog gebruikt.
4. Als laatste opschoning met weinig risico.

Leg per bevinding een eigenaar, actie, risico van de wijziging en terugvalplan vast. Pas niet alles tegelijk aan: een instelling uitzetten kan oude applicaties breken.

> [!WAARSCHUWING] Het rapport is een routekaart voor een aanvaller. Bewaar het versleuteld of met strikte rechten en mail het niet breed rond.

## Controle achteraf

1. Het rapport hoort bij het juiste domein en heeft een datum.
2. De top van de bevindingen staat als wijziging of ticket geregistreerd.
3. Na het doorvoeren laat een nieuwe scan de bevinding niet meer zien.
